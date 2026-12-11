"""
AgriSense AI — Resilient Live Weather Service
Fetches live weather & 4-day forecast using Open-Meteo (primary) with automatic
live fallbacks to MET Norway (api.met.no) and wttr.in when shared cloud IPs
experience upstream rate-limiting. Never fabricates weather data.
"""

from datetime import datetime, timedelta, timezone
import time
from typing import Any, Dict, Tuple
import requests

_CACHE_TTL_SECONDS = 600  # 10 minutes
_WEATHER_CACHE: Dict[Tuple[float, float], Tuple[float, Dict[str, Any]]] = {}

IST = timezone(timedelta(hours=5, minutes=30))


def _fetch_open_meteo(lat: float, lon: float) -> Dict[str, Any]:
    url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        f"&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m"
        f"&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,relative_humidity_2m_mean"
        f"&wind_speed_unit=kmh&forecast_days=4&timezone=auto"
    )
    res = requests.get(url, headers={"User-Agent": "AgriSenseAI-OpenMeteo/1.1"}, timeout=8)
    if res.status_code != 200:
        raise RuntimeError(f"Open-Meteo HTTP {res.status_code}")

    data = res.json()
    current = data.get("current") or {}
    daily = data.get("daily") or {}
    if "temperature_2m" not in current:
        raise RuntimeError("Open-Meteo response missing temperature_2m")

    return {
        "current": current,
        "daily": daily,
        "source": "Open-Meteo Live Forecast API",
    }


def _fetch_met_no(lat: float, lon: float) -> Dict[str, Any]:
    url = f"https://api.met.no/weatherapi/locationforecast/2.0/compact?lat={lat:.4f}&lon={lon:.4f}"
    headers = {"User-Agent": "AgriSenseAI/1.1 (https://github.com/aarya-lahamage/AgriSense-AI)"}
    res = requests.get(url, headers=headers, timeout=10)
    if res.status_code != 200:
        raise RuntimeError(f"MET Norway HTTP {res.status_code}")

    timeseries = res.json().get("properties", {}).get("timeseries") or []
    if not timeseries:
        raise RuntimeError("MET Norway returned empty timeseries")

    first = timeseries[0]
    inst = first.get("data", {}).get("instant", {}).get("details", {})
    if "air_temperature" not in inst:
        raise RuntimeError("MET Norway missing air_temperature")

    wind_ms = float(inst.get("wind_speed") or 0.0)
    wind_kmh = round(wind_ms * 3.6, 1)
    gust_ms = inst.get("wind_speed_of_gust")
    gust_kmh = round(float(gust_ms) * 3.6, 1) if gust_ms is not None else None

    current = {
        "temperature_2m": round(float(inst["air_temperature"]), 1),
        "relative_humidity_2m": round(float(inst.get("relative_humidity", 50.0)), 1),
        "wind_speed_10m": wind_kmh,
        "wind_gusts_10m": gust_kmh,
        "wind_direction_10m": inst.get("wind_from_direction"),
        "time": first.get("time"),
    }

    # Aggregate 4-day daily forecast in IST
    by_day: Dict[str, Dict[str, Any]] = {}
    for entry in timeseries:
        t_str = entry.get("time")
        if not t_str:
            continue
        dt_utc = datetime.fromisoformat(t_str.replace("Z", "+00:00"))
        day_key = dt_utc.astimezone(IST).strftime("%Y-%m-%d")

        details = entry.get("data", {}).get("instant", {}).get("details", {})
        t_val = details.get("air_temperature")
        rh_val = details.get("relative_humidity")
        w_val = details.get("wind_speed")

        next_1h = entry.get("data", {}).get("next_1_hours", {}).get("details", {})
        next_6h = entry.get("data", {}).get("next_6_hours", {}).get("details", {})
        precip = next_1h.get("precipitation_amount")
        if precip is None:
            precip = next_6h.get("precipitation_amount") or 0.0

        bucket = by_day.setdefault(day_key, {"temps": [], "rhs": [], "winds": [], "precip": 0.0})
        if t_val is not None:
            bucket["temps"].append(float(t_val))
        if rh_val is not None:
            bucket["rhs"].append(float(rh_val))
        if w_val is not None:
            bucket["winds"].append(float(w_val) * 3.6)
        bucket["precip"] += float(precip or 0.0)

    sorted_days = sorted(by_day.keys())[:4]
    daily = {
        "time": sorted_days,
        "temperature_2m_max": [round(max(by_day[d]["temps"]), 1) if by_day[d]["temps"] else current["temperature_2m"] for d in sorted_days],
        "temperature_2m_min": [round(min(by_day[d]["temps"]), 1) if by_day[d]["temps"] else current["temperature_2m"] for d in sorted_days],
        "precipitation_sum": [round(by_day[d]["precip"], 1) for d in sorted_days],
        "wind_speed_10m_max": [round(max(by_day[d]["winds"]), 1) if by_day[d]["winds"] else wind_kmh for d in sorted_days],
        "relative_humidity_2m_mean": [round(sum(by_day[d]["rhs"]) / len(by_day[d]["rhs"]), 1) if by_day[d]["rhs"] else current["relative_humidity_2m"] for d in sorted_days],
    }

    return {
        "current": current,
        "daily": daily,
        "source": "MET Norway Live Forecast API",
    }


def _fetch_wttr(lat: float, lon: float) -> Dict[str, Any]:
    url = f"https://wttr.in/{lat:.4f},{lon:.4f}?format=j1"
    res = requests.get(url, headers={"User-Agent": "AgriSenseAI/1.1"}, timeout=10)
    if res.status_code != 200:
        raise RuntimeError(f"wttr.in HTTP {res.status_code}")

    data = res.json()
    cc_list = data.get("current_condition") or []
    if not cc_list:
        raise RuntimeError("wttr.in missing current_condition")
    cc = cc_list[0]

    current = {
        "temperature_2m": float(cc["temp_C"]),
        "relative_humidity_2m": float(cc["humidity"]),
        "wind_speed_10m": float(cc.get("windspeedKmph", 0.0)),
        "wind_gusts_10m": None,
        "wind_direction_10m": float(cc["winddirDegree"]) if cc.get("winddirDegree") else None,
        "time": cc.get("localObsDateTime"),
    }

    weather_days = data.get("weather") or []
    daily = {
        "time": [],
        "temperature_2m_max": [],
        "temperature_2m_min": [],
        "precipitation_sum": [],
        "wind_speed_10m_max": [],
        "relative_humidity_2m_mean": [],
    }
    for day in weather_days[:4]:
        hourly = day.get("hourly") or []
        precip = sum(float(h.get("precipMM") or 0.0) for h in hourly)
        winds = [float(h.get("windspeedKmph") or 0.0) for h in hourly]
        rhs = [float(h.get("humidity") or current["relative_humidity_2m"]) for h in hourly]
        daily["time"].append(day.get("date"))
        daily["temperature_2m_max"].append(float(day.get("maxtempC", current["temperature_2m"])))
        daily["temperature_2m_min"].append(float(day.get("mintempC", current["temperature_2m"])))
        daily["precipitation_sum"].append(round(precip, 1))
        daily["wind_speed_10m_max"].append(round(max(winds), 1) if winds else current["wind_speed_10m"])
        daily["relative_humidity_2m_mean"].append(round(sum(rhs) / len(rhs), 1) if rhs else current["relative_humidity_2m"])

    return {
        "current": current,
        "daily": daily,
        "source": "wttr.in Live Weather API",
    }


def fetch_live_weather(lat: float, lon: float) -> Dict[str, Any]:
    """
    Fetch live weather with short-lived caching and multi-provider fallback.
    Raises RuntimeError if all live providers fail (never fabricates weather).
    """
    cache_key = (round(float(lat), 2), round(float(lon), 2))
    now = time.monotonic()
    cached = _WEATHER_CACHE.get(cache_key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1]

    errors = []
    for name, fetcher in (
        ("Open-Meteo", _fetch_open_meteo),
        ("MET Norway", _fetch_met_no),
        ("wttr.in", _fetch_wttr),
    ):
        try:
            result = fetcher(lat, lon)
            _WEATHER_CACHE[cache_key] = (now, result)
            return result
        except Exception as exc:
            errors.append(f"{name}: {exc}")
            print(f"[weather_service] {name} failed for ({lat}, {lon}): {exc}")

    raise RuntimeError("All live weather providers failed: " + " | ".join(errors))
