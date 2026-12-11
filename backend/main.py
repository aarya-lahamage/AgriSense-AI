import sys
from pathlib import Path
backend_dir = str(Path(__file__).resolve().parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import Depends, FastAPI, HTTPException, Header, Request, Response, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import joblib
import numpy as np
import os
import requests
from datetime import date, timedelta
import fertilizer_service
import shop_service
import yield_service
import auth_service
import assistant_service
import mandi_service
import disease_service
import irrigation_service
import rotation_service
import pest_calendar_service
import crop_compare_service
import growth_tracker_service
import farming_tips_service
import storage_service
import weather_service
from soil_data import AGRO_CLIMATIC_ZONES, DISTRICT_TO_ZONE, DISTRICT_ALIASES, MAHARASHTRA_CITIES

app = FastAPI(
    title="AgriSense AI API",
    description="Intelligent Agricultural Decision Support System with Adaptive Intelligence",
    version="1.1.0"
)

auth_service.init_db()
if os.getenv("ADMIN_EMAIL") and os.getenv("ADMIN_PASSWORD"):
    try:
        raw_districts = os.getenv("ADMIN_DISTRICTS", "*")
        env_districts = [d.strip() for d in raw_districts.split(",") if d.strip()] or ["*"]
        auth_service.ensure_admin_user(
            os.getenv("ADMIN_EMAIL"),
            os.getenv("ADMIN_PASSWORD"),
            os.getenv("ADMIN_NAME", "AgriSense Admin"),
            districts=env_districts,
        )
    except Exception as _admin_err:
        print(f"[admin_init] Skipped admin bootstrap: {_admin_err}")

# Explicit origins required when allow_credentials=True for HttpOnly session cookies
DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "https://frontend-sigma-snowy-14.vercel.app",
    "https://agrisense-ai.vercel.app",
]
cors_env = os.getenv("ALLOWED_ORIGINS", "")
allowed_origins = [o.strip() for o in cors_env.split(",") if o.strip() and o.strip() != "*"] if cors_env else DEFAULT_ORIGINS

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "models", "crop_model.pkl")
crop_model = joblib.load(MODEL_PATH)

FEATURE_NAMES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]

MAHARASHTRA_BOUNDS = {
    "lat_min": 15.6, "lat_max": 22.1,
    "lon_min": 72.6, "lon_max": 80.9,
}


# --- Auth helpers (HttpOnly session cookie + optional Bearer fallback) ---

SESSION_COOKIE_NAME = "agrisense_session"
ADMIN_SESSION_COOKIE_NAME = "agrisense_admin_session"


def _set_session_cookie(response: Response, request: Request, token: str, cookie_name: str = SESSION_COOKIE_NAME):
    is_https = (
        request.url.scheme == "https"
        or request.headers.get("x-forwarded-proto") == "https"
        or os.getenv("COOKIE_SECURE", "").lower() == "true"
    )
    response.set_cookie(
        key=cookie_name,
        value=token,
        httponly=True,
        secure=is_https,
        samesite="none" if is_https else "lax",
        max_age=auth_service.TOKEN_EXPIRE_DAYS * 24 * 3600,
        path="/",
    )


def _clear_session_cookie(response: Response, request: Request, cookie_name: str = SESSION_COOKIE_NAME):
    is_https = (
        request.url.scheme == "https"
        or request.headers.get("x-forwarded-proto") == "https"
        or os.getenv("COOKIE_SECURE", "").lower() == "true"
    )
    response.delete_cookie(
        key=cookie_name,
        httponly=True,
        secure=is_https,
        samesite="none" if is_https else "lax",
        path="/",
    )


def _extract_token(request: Request, authorization: str | None, prefer_admin: bool = False) -> str | None:
    if prefer_admin:
        if authorization and authorization.startswith("Bearer "):
            return authorization.replace("Bearer ", "", 1)
        admin_cookie = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)
        if admin_cookie:
            return admin_cookie
    cookie_token = request.cookies.get(SESSION_COOKIE_NAME)
    if cookie_token:
        return cookie_token
    if authorization and authorization.startswith("Bearer "):
        return authorization.replace("Bearer ", "", 1)
    return None


def get_current_user(request: Request, authorization: str = Header(None)):
    token = _extract_token(request, authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = auth_service.decode_token(token)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    user = auth_service.get_user_by_id(payload["user_id"])
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def get_current_user_optional(request: Request, authorization: str = Header(None)):
    """Like get_current_user, but returns None instead of raising."""
    token = _extract_token(request, authorization)
    if not token:
        return None
    try:
        payload = auth_service.decode_token(token)
    except ValueError:
        return None
    return auth_service.get_user_by_id(payload["user_id"])


def require_admin(request: Request, authorization: str = Header(None)):
    token = _extract_token(request, authorization, prefer_admin=True)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = auth_service.decode_token(token)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    current_user = auth_service.get_user_by_id(payload["user_id"])
    if not current_user:
        raise HTTPException(status_code=401, detail="User not found")
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


class CropInput(BaseModel):
    N: float
    P: float
    K: float
    temperature: float
    humidity: float
    ph: float
    rainfall: float


@app.get("/")
def root():
    return {"message": "AgriSense AI API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/zones")
def get_zones():
    return {
        zone_id: {"label": z["label"], "confidence": z["confidence"]}
        for zone_id, z in AGRO_CLIMATIC_ZONES.items()
    }


@app.get("/soil-lookup/{zone_id}")
def soil_lookup(zone_id: str):
    if zone_id not in AGRO_CLIMATIC_ZONES:
        raise HTTPException(status_code=404, detail="Zone not found")
    return AGRO_CLIMATIC_ZONES[zone_id]


@app.get("/city-search")
def city_search(query: str):
    q = query.strip()
    if len(q) < 2:
        return {"results": []}

    results = []

    # 1. Match local popular Maharashtra cities first
    q_lower = q.lower()
    local_matches = [
        {"name": c["name"], "district": c["district"], "lat": c["lat"], "lon": c["lon"]}
        for c in MAHARASHTRA_CITIES
        if q_lower in c["name"].lower() or q_lower in c["district"].lower()
    ]
    results.extend(local_matches)

    # 2. Real-time Live Geocoding via Nominatim for ANY village, taluka, town, or 6-digit Pincode
    try:
        search_query = f"{q}, Maharashtra, India" if not q.isdigit() else f"{q}, India"
        geo_url = "https://nominatim.openstreetmap.org/search"
        params = {
            "format": "json",
            "q": search_query,
            "addressdetails": 1,
            "limit": 6,
        }
        headers = {"User-Agent": "AgriSenseAI-LocationSearch/1.2 (contact@agrisense.ai)"}
        res = requests.get(geo_url, params=params, headers=headers, timeout=5)
        if res.status_code == 200:
            for item in res.json():
                lat = float(item.get("lat", 0))
                lon = float(item.get("lon", 0))
                if not (15.0 <= lat <= 23.0 and 72.0 <= lon <= 81.5):
                    continue

                addr = item.get("address", {})
                place_name = (
                    addr.get("village")
                    or addr.get("town")
                    or addr.get("suburb")
                    or addr.get("city")
                    or addr.get("hamlet")
                    or item.get("name")
                    or q.capitalize()
                )
                district_name = _normalize_district(
                    addr.get("state_district")
                    or addr.get("county")
                    or addr.get("city")
                    or "Maharashtra"
                )

                # Avoid duplicate places by proximity OR identical name+district
                is_dup = any(
                    (abs(r["lat"] - lat) < 0.05 and abs(r["lon"] - lon) < 0.05)
                    or (r["name"].strip().lower() == place_name.strip().lower() and r["district"].strip().lower() == district_name.strip().lower())
                    for r in results
                )
                if not is_dup:
                    results.append({
                        "name": place_name,
                        "district": district_name,
                        "lat": round(lat, 4),
                        "lon": round(lon, 4),
                    })
    except Exception as e:
        print(f"[city-search] Nominatim search warning: {e}")

    return {"results": results[:12]}


def _get_annual_rainfall(lat, lon):
    """Approximate annual rainfall by summing the last 365 days of rain."""
    try:
        end = date.today() - timedelta(days=1)
        start = end - timedelta(days=365)
        url = (
            f"https://archive-api.open-meteo.com/v1/archive"
            f"?latitude={lat}&longitude={lon}"
            f"&start_date={start}&end_date={end}"
            f"&daily=precipitation_sum&timezone=auto"
        )
        res = requests.get(url, headers={"User-Agent": "AgriSenseAI/1.0"}, timeout=6)
        data = res.json()
        values = data.get("daily", {}).get("precipitation_sum", [])
        values = [v for v in values if v is not None]
        return round(sum(values), 1) if values else 750.0
    except Exception:
        return 750.0


def _normalize_district(raw):
    """Resolve a raw district string from Nominatim to a canonical DISTRICT_TO_ZONE key."""
    if not raw:
        return raw
    name = raw.strip()
    # 1. Direct match
    if name in DISTRICT_TO_ZONE:
        return name
    # 2. Check alias table (handles renamed districts and " District" suffix)
    if name in DISTRICT_ALIASES:
        return DISTRICT_ALIASES[name]
    # 3. Strip common suffixes and retry
    for suffix in (" District", " district"):
        if name.endswith(suffix):
            stripped = name[: -len(suffix)].strip()
            if stripped in DISTRICT_TO_ZONE:
                return stripped
            if stripped in DISTRICT_ALIASES:
                return DISTRICT_ALIASES[stripped]
    return name


def _match_zone(district_name, place_name):
    """Try to match a district (or fallback to place name) to a known zone."""
    for key in (district_name, place_name):
        if not key:
            continue
        canonical = _normalize_district(key)
        if canonical in DISTRICT_TO_ZONE:
            zone_id = DISTRICT_TO_ZONE[canonical]
            return zone_id, AGRO_CLIMATIC_ZONES[zone_id]
    return None, None


@app.get("/resolve-location")
def resolve_location(lat: float = None, lon: float = None, place: str = None, district: str = None):
    if lat is None or lon is None:
        raise HTTPException(status_code=400, detail="lat and lon are required")

    if not (MAHARASHTRA_BOUNDS["lat_min"] <= lat <= MAHARASHTRA_BOUNDS["lat_max"] and
            MAHARASHTRA_BOUNDS["lon_min"] <= lon <= MAHARASHTRA_BOUNDS["lon_max"]):
        raise HTTPException(status_code=400, detail="This app currently supports Maharashtra locations only")

    if place and district:
        place_name, district_name = place, _normalize_district(district)
    else:
        try:
            geo_url = "https://nominatim.openstreetmap.org/reverse"
            # zoom=16 gives neighbourhood-level precision (better than zoom=14)
            geo_params = {"format": "json", "lat": lat, "lon": lon, "zoom": 16, "addressdetails": 1}
            geo_headers = {"User-Agent": "AgriSenseAI-LocationService/1.2 (contact@agrisense.ai)"}
            geo_res = requests.get(geo_url, params=geo_params, headers=geo_headers, timeout=6)
            address = geo_res.json().get("address", {}) if geo_res.status_code == 200 else {}
            
            # Prefer specific village/town/suburb first
            place_name = (
                address.get("village")
                or address.get("town")
                or address.get("suburb")
                or address.get("city")
                or address.get("hamlet")
                or address.get("neighbourhood")
                or address.get("municipality")
                or address.get("county")
                or "Current Farm Location"
            )
            raw_district = (
                address.get("state_district")
                or address.get("county")
                or address.get("city")
                or place_name
            )
            district_name = _normalize_district(raw_district)
        except Exception as e:
            print(f"[resolve-location] Reverse geocode error: {e}")
            place_name, district_name = None, None

        # Fallback 1: BigDataCloud free reverse geocoder (no API key, cloud-friendly)
        if not place_name or place_name == "Current Farm Location":
            try:
                bdc_url = (
                    f"https://api.bigdatacloud.net/data/reverse-geocode-client"
                    f"?latitude={lat}&longitude={lon}&localityLanguage=en"
                )
                bdc_res = requests.get(bdc_url, timeout=6)
                if bdc_res.status_code == 200:
                    bdc = bdc_res.json()
                    bdc_place = bdc.get("locality") or bdc.get("city") or bdc.get("principalSubdivision")
                    bdc_district = bdc.get("city") or bdc.get("locality") or bdc_place
                    if bdc_place:
                        place_name = bdc_place
                    if bdc_district:
                        district_name = _normalize_district(bdc_district)
            except Exception as bdc_err:
                print(f"[resolve-location] BigDataCloud fallback error: {bdc_err}")

        # Fallback 2: Nearest Maharashtra city from local catalog
        if not place_name or place_name == "Current Farm Location":
            nearest = min(
                MAHARASHTRA_CITIES,
                key=lambda c: (c["lat"] - lat) ** 2 + (c["lon"] - lon) ** 2,
            )
            place_name = nearest["name"]
            district_name = _normalize_district(nearest["district"])

    zone_id, zone_data = _match_zone(district_name, place_name)

    try:
        weather_res = weather_service.fetch_live_weather(lat, lon)
        current_w = weather_res.get("current") or {}
        temperature = current_w.get("temperature_2m")
        humidity = current_w.get("relative_humidity_2m")
        rainfall = _get_annual_rainfall(lat, lon)
    except Exception as exc:
        print(f"[resolve-location] Weather fetch warning: {exc}")
        temperature, humidity, rainfall = None, None, None

    return {
        "place": place_name,
        "district": district_name,
        "zone_id": zone_id,
        "zone": zone_data,
        "weather": {"temperature": temperature, "humidity": humidity, "rainfall": rainfall},
    }


@app.post("/predict/crop")
def predict_crop(data: CropInput, current_user: dict = Depends(get_current_user_optional)):
    input_array = np.array([[
        data.N, data.P, data.K,
        data.temperature, data.humidity,
        data.ph, data.rainfall
    ]])

    probabilities = crop_model.predict_proba(input_array)[0]
    classes = crop_model.classes_
    ranked = sorted(zip(classes, probabilities), key=lambda x: x[1], reverse=True)
    top_3 = ranked[:3]

    importances = crop_model.feature_importances_
    feature_importance = sorted(
        zip(FEATURE_NAMES, importances),
        key=lambda x: x[1],
        reverse=True
    )
    top_reasons = [
        f"{name} ({round(score * 100, 1)}% influence)"
        for name, score in feature_importance[:3]
    ]

    suggestions = []
    for crop, prob in top_3:
        sugg = {"crop": crop, "confidence": round(float(prob) * 100, 1)}
        crop_key = crop.lower()
        if crop_key in CROP_PROFILES:
            sugg["water_need"] = CROP_PROFILES[crop_key]["water_need"]
            sugg["heat_limit"] = CROP_PROFILES[crop_key]["heat_limit"]
        suggestions.append(sugg)

    if current_user:
        top = suggestions[0]
        summary = f"Recommended {top['crop'].title()} ({top['confidence']}% confidence)"
        auth_service.save_prediction(current_user["id"], "crop", summary)

    return {"suggestions": suggestions, "top_factors": top_reasons}


CROP_PROFILES = {
    "rice": {"label": "Rice", "heat_limit": 35, "humid_disease": 80, "water_need": "high"},
    "wheat": {"label": "Wheat", "heat_limit": 32, "humid_disease": 75, "water_need": "medium"},
    "cotton": {"label": "Cotton", "heat_limit": 40, "humid_disease": 75, "water_need": "medium"},
    "sugarcane": {"label": "Sugarcane", "heat_limit": 38, "humid_disease": 80, "water_need": "high"},
    "soybean": {"label": "Soybean", "heat_limit": 35, "humid_disease": 78, "water_need": "medium"},
    "onion": {"label": "Onion", "heat_limit": 33, "humid_disease": 70, "water_need": "medium"},
    "grapes": {"label": "Grapes", "heat_limit": 36, "humid_disease": 70, "water_need": "low"},
    "tomato": {"label": "Tomato", "heat_limit": 32, "humid_disease": 75, "water_need": "medium"},
    "general": {"label": "General / Not sure", "heat_limit": 38, "humid_disease": 80, "water_need": "medium"},
}

from crop_calendar_data import CROP_CALENDAR
from rotation_data import ROTATION_DATA, DEFAULT_ROTATION

@app.get("/crop-calendar/{crop}")
def get_crop_calendar(crop: str):
    crop_key = crop.lower()
    if crop_key in CROP_CALENDAR:
        return CROP_CALENDAR[crop_key]
    # Return a generic or empty calendar if crop not found
    return {
        "sowing": "Varies by season",
        "fertilizer": "Follow general recommended practices",
        "harvest": "Depends on crop duration"
    }


@app.get("/rotation-suggestion/{crop}")
def get_rotation_suggestion(crop: str):
    """Agronomic crop rotation suggestions for the following season.
    Returns suggestions for known crops; otherwise returns empty list with a message.
    """
    crop_key = crop.strip().lower()
    suggestions = ROTATION_DATA.get(crop_key)
    if suggestions is None:
        return {
            "crop": crop,
            "suggestions": [],
            "message": f"No rotation data found for '{crop}'. Provide a valid crop name."
        }
    return {
        "crop": crop,
        "suggestions": suggestions,
    }


def _spray_score(rainfall, wind, temp):
    """Score 0-100 for how suitable a day is for spraying."""
    score = 100
    if rainfall >= 10:
        score -= 70
    elif rainfall >= 5:
        score -= 50
    elif rainfall >= 2:
        score -= 30
    elif rainfall >= 0.5:
        score -= 10

    if wind > 20:
        score -= 40
    elif wind > 15:
        score -= 25
    elif wind > 10:
        score -= 10

    if temp > 35:
        score -= 20
    elif temp > 32:
        score -= 10

    return max(0, min(100, score))


def _generate_advisories(temp, humidity, wind, rainfall_today, forecast, crop_key):
    """Actionable, crop-aware farming advice."""
    crop = CROP_PROFILES.get(crop_key, CROP_PROFILES["general"])
    crop_name = crop["label"]
    advisories = []

    rain_days = [(i, f["rainfall"]) for i, f in enumerate(forecast)]
    rain_next_3days = round(sum(r for i, r in rain_days[1:4]), 1)
    day_names = ["today", "tomorrow", "in 2 days", "in 3 days"]

    # --- SPRAYING ---
    if rain_days[0][1] >= 2:
        next_dry = next((i for i, r in rain_days if i > 0 and r < 2), None)
        advisories.append({
            "type": "spraying", "level": "danger",
            "title": "Do not spray today",
            "message": f"About {rain_days[0][1]}mm rain is expected today. Pesticides and foliar sprays will wash off before the plant absorbs them — you lose both the chemical and the cost."
                       + (f" Wait until {day_names[next_dry]}, which looks dry." if next_dry is not None else " Wait for a dry day."),
            "action": "Postpone spraying",
        })
    elif wind > 15:
        advisories.append({
            "type": "spraying", "level": "warning",
            "title": "Too windy to spray",
            "message": f"Wind is {wind} km/h. Above 15 km/h, spray drifts away from the target and can damage neighbouring fields. Spray early morning when wind is usually calmest.",
            "action": "Wait for calmer wind",
        })
    elif rain_next_3days > 5:
        advisories.append({
            "type": "spraying", "level": "warning",
            "title": "Spray today if due",
            "message": f"Today is dry with manageable wind, but {rain_next_3days}mm rain is forecast over the next 3 days. If spraying is due, do it today and allow 4-6 hours before any rain.",
            "action": "Spray early today",
        })
    else:
        advisories.append({
            "type": "spraying", "level": "ok",
            "title": "Good spraying conditions",
            "message": f"Low rain risk and wind at {wind} km/h. Spray during early morning or late evening to minimise evaporation and drift.",
            "action": "Safe to spray",
        })

    # --- IRRIGATION (crop-aware) ---
    water_need = crop["water_need"]
    rain_threshold = {"high": 15, "medium": 20, "low": 25}[water_need]

    if rain_next_3days > rain_threshold:
        advisories.append({
            "type": "irrigation", "level": "info",
            "title": "Skip irrigation",
            "message": f"Around {rain_next_3days}mm rain is forecast over 3 days — enough for {crop_name} at this stage. Irrigating now risks waterlogging and root rot.",
            "action": "Save water this cycle",
        })
    elif rainfall_today < 1 and temp > 32:
        advisories.append({
            "type": "irrigation", "level": "warning",
            "title": "Irrigate soon",
            "message": f"{temp}°C with no rain today. {crop_name} has {water_need} water needs — irrigate before 8 AM or after 6 PM, since midday watering loses up to 30% to evaporation.",
            "action": "Irrigate early morning",
        })
    else:
        advisories.append({
            "type": "irrigation", "level": "ok",
            "title": f"Normal watering for {crop_name}",
            "message": f"{crop_name} has {water_need} water need. Conditions are moderate — check soil 5cm deep before watering; if damp, wait a day.",
            "action": "Check soil moisture",
        })

    # --- DISEASE RISK (crop-aware threshold) ---
    disease_threshold = crop["humid_disease"]
    if humidity > disease_threshold and 20 <= temp <= 30:
        advisories.append({
            "type": "disease", "level": "danger",
            "title": f"High disease risk for {crop_name}",
            "message": f"Humidity {humidity}% at {temp}°C is above {crop_name}'s {disease_threshold}% threshold for blight, mildew, and leaf spot. Check the underside of leaves today.",
            "action": "Inspect leaves today",
        })
    elif humidity > disease_threshold - 10:
        advisories.append({
            "type": "disease", "level": "warning",
            "title": f"Moderate disease risk for {crop_name}",
            "message": f"Humidity at {humidity}% is approaching {crop_name}'s {disease_threshold}% disease threshold. Keep rows clear for airflow and avoid overhead watering.",
            "action": "Improve airflow",
        })
    else:
        advisories.append({
            "type": "disease", "level": "ok",
            "title": f"Low disease risk for {crop_name}",
            "message": f"Humidity ({humidity}%) is below {crop_name}'s fungal risk threshold ({disease_threshold}%). Good conditions for routine field checks.",
            "action": "Routine monitoring",
        })

    # --- HEAT STRESS (crop-aware limit) ---
    if temp > crop["heat_limit"]:
        advisories.append({
            "type": "heat", "level": "danger",
            "title": "Heat stress warning",
            "message": f"{temp}°C is above the comfortable limit for {crop_name} ({crop['heat_limit']}°C). Flowering and fruit-set can fail. Apply mulch around plants and consider light evening irrigation to cool the canopy.",
            "action": "Mulch and cool the field",
        })

    order = {"danger": 0, "warning": 1, "info": 2, "ok": 3}
    advisories.sort(key=lambda a: order.get(a["level"], 9))
    return advisories


@app.get("/crops")
def get_crops():
    """Crop list for the weather advisory dropdown."""
    return {k: v["label"] for k, v in CROP_PROFILES.items()}


@app.get("/weather-advisory")
def weather_advisory(lat: float, lon: float, crop: str = "general"):
    """Current weather plus crop-aware, actionable farming advisories."""
    if not (MAHARASHTRA_BOUNDS["lat_min"] <= lat <= MAHARASHTRA_BOUNDS["lat_max"] and
            MAHARASHTRA_BOUNDS["lon_min"] <= lon <= MAHARASHTRA_BOUNDS["lon_max"]):
        raise HTTPException(status_code=400, detail="This app currently supports Maharashtra locations only")

    try:
        weather_payload = weather_service.fetch_live_weather(lat, lon)
        current = weather_payload.get("current") or {}
        daily = weather_payload.get("daily") or {}
        weather_source = weather_payload.get("source", "Live Weather API")
        if "temperature_2m" not in current:
            raise HTTPException(status_code=503, detail="Live weather data could not be retrieved right now. Please try again.")

        temp = current.get("temperature_2m")
        humidity = current.get("relative_humidity_2m")
        wind = current.get("wind_speed_10m", 0.0)
        gusts = current.get("wind_gusts_10m")
        wind_dir_deg = current.get("wind_direction_10m")
        wind_dir_cardinal = None
        if wind_dir_deg is not None:
            dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
            wind_dir_cardinal = dirs[int((float(wind_dir_deg) + 22.5) // 45) % 8]
        rainfall_today = (daily.get("precipitation_sum") or [0])[0] or 0

        crop_profile = CROP_PROFILES.get(crop, CROP_PROFILES["general"])
        disease_threshold = crop_profile["humid_disease"]

        forecast = []
        daily_times = daily.get("time") or [str(date.today() + timedelta(days=i)) for i in range(4)]
        precip_sums = daily.get("precipitation_sum") or [0] * len(daily_times)
        wind_maxs = daily.get("wind_speed_10m_max") or [12] * len(daily_times)
        temp_maxs = daily.get("temperature_2m_max") or [temp] * len(daily_times)
        temp_mins = daily.get("temperature_2m_min") or [temp - 8] * len(daily_times)
        humidity_series = daily.get("relative_humidity_2m_mean") or [humidity] * len(daily_times)

        for i in range(len(daily_times)):
            day_rain = precip_sums[i] if i < len(precip_sums) and precip_sums[i] is not None else 0
            day_wind = wind_maxs[i] if i < len(wind_maxs) and wind_maxs[i] is not None else 10
            day_temp = temp_maxs[i] if i < len(temp_maxs) and temp_maxs[i] is not None else temp
            day_min_temp = temp_mins[i] if i < len(temp_mins) and temp_mins[i] is not None else temp - 8
            day_mean_temp = (day_temp + day_min_temp) / 2

            if i < len(humidity_series) and humidity_series[i] is not None:
                day_humidity = humidity_series[i]
            else:
                day_humidity = humidity

            # Disease risk logic matching crop thresholds
            if day_humidity > disease_threshold and (20 <= day_mean_temp <= 32 or (day_min_temp <= 30 and day_temp >= 20)):
                day_risk = "high"
                day_risk_score = 85
            elif day_humidity > disease_threshold - 10:
                day_risk = "moderate"
                day_risk_score = 55
            else:
                day_risk = "low"
                day_risk_score = 25

            forecast.append({
                "date": daily_times[i],
                "max_temp": day_temp,
                "min_temp": day_min_temp,
                "rainfall": day_rain,
                "max_wind": day_wind,
                "humidity": round(float(day_humidity), 1),
                "disease_risk": day_risk,
                "disease_score": day_risk_score,
                "spray_score": _spray_score(day_rain, day_wind, day_temp),
            })

        best_day = max(forecast, key=lambda d: d["spray_score"])
        best_spray_day = best_day["date"] if best_day["spray_score"] >= 50 else None

        advisories = _generate_advisories(temp, humidity, wind, rainfall_today, forecast, crop)

        return {
            "current": {
                "temperature": temp,
                "humidity": humidity,
                "wind_speed": wind,
                "wind_gusts": gusts,
                "wind_direction_deg": wind_dir_deg,
                "wind_direction_cardinal": wind_dir_cardinal,
                "rainfall_today": rainfall_today,
                "observed_at": current.get("time"),
            },
            "forecast": forecast,
            "advisories": advisories,
            "best_spray_day": best_spray_day,
            "best_spray_score": best_day["spray_score"],
            "crop": CROP_PROFILES.get(crop, CROP_PROFILES["general"])["label"],
            "source": weather_source,
        }
    except HTTPException:
        raise
    except Exception as exc:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=503, detail=f"Weather service unavailable: {exc}")


class FertilizerInput(BaseModel):
    nitrogen: float
    phosphorus: float
    potassium: float
    ph: float
    rainfall: float
    temperature: float
    soil_color: str
    crop: str


class YieldInput(BaseModel):
    crop: str
    rainfall: float
    avg_temp: float
    land_area_acres: float
    price_per_quintal: float
    cultivation_cost: float


@app.get("/fertilizer-options")
def fertilizer_options():
    return {
        "soil_types": fertilizer_service.SOIL_TYPES,
        "crop_types": fertilizer_service.CROP_TYPES,
    }


@app.post("/predict/fertilizer")
def predict_fertilizer_endpoint(data: FertilizerInput, current_user: dict = Depends(get_current_user_optional)):
    try:
        results = fertilizer_service.top_fertilizers(
            data.nitrogen, data.phosphorus, data.potassium,
            data.ph, data.rainfall, data.temperature,
            data.soil_color, data.crop,
        )

        if current_user:
            top = results[0]
            summary = f"Recommended {top['fertilizer']} ({round(top['confidence'] * 100, 1)}%) for {data.crop} on {data.soil_color} soil"
            auth_service.save_prediction(current_user["id"], "fertilizer", summary)

        return {
            "suggestions": results,
            "note": "Based on Western Maharashtra soil & crop records (Kolhapur, Satara, Sangli, Solapur, Pune). Please confirm exact quantity with your local Krishi Kendra or soil lab before applying.",
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


@app.get("/yield-crops")
def yield_crops():
    return {"crops": yield_service.CROP_TYPES}


@app.get("/yield-seasonal-estimate")
def yield_seasonal_estimate(lat: float, lon: float, crop: str):
    """Estimate seasonal rainfall and temperature over growing cycle for yield modeling."""
    try:
        return yield_service.get_seasonal_climate_estimate(lat, lon, crop)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to calculate seasonal estimate: {str(e)}")


@app.get("/nearby-shops")
def nearby_shops(lat: float, lon: float, radius_km: float = 15.0):
    """Return nearby agrarian/farm shops using OpenStreetMap Overpass API."""
    try:
        return shop_service.find_nearby_shops(lat, lon)
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))




@app.post("/predict/yield")
def predict_yield_endpoint(data: YieldInput, current_user: dict = Depends(get_current_user_optional)):
    try:
        yield_hg, yield_tonnes = yield_service.predict_yield(
            data.crop, data.rainfall, data.avg_temp,
        )
        profit = yield_service.compute_profit(
            yield_tonnes, data.land_area_acres, data.price_per_quintal, data.cultivation_cost,
        )

        if current_user:
            summary = f"Predicted {yield_tonnes} tonnes/ha for {data.crop} — est. profit \u20b9{profit['estimated_profit']:,.0f}"
            auth_service.save_prediction(current_user["id"], "yield", summary)

        return {
            "predicted_yield_hg_per_ha": yield_hg,
            "predicted_yield_tonnes_per_ha": yield_tonnes,
            "pesticide_used_tonnes": yield_service.INDIA_PESTICIDE_TONNES_DEFAULT,
            "profit": profit,
            "disclaimer": "This model considers only crop type, rainfall, temperature and national pesticide-use trends. It does not account for soil quality, farm management, seed variety or irrigation method — treat it as a rough estimate.",
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


class RegisterInput(BaseModel):
    name: str
    email: str
    password: str
    region: str | None = None


class LoginInput(BaseModel):
    email: str
    password: str


@app.post("/register")
def register(data: RegisterInput, request: Request, response: Response):
    try:
        user = auth_service.register_user(data.name, data.email, data.password, data.region)
        token = auth_service.create_token(user["id"], user["email"], user["role"])
        _set_session_cookie(response, request, token)
        return {"user": user}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/login")
def login(data: LoginInput, request: Request, response: Response):
    try:
        user = auth_service.authenticate_user(data.email, data.password)
        token = auth_service.create_token(user["id"], user["email"], user["role"])
        _set_session_cookie(response, request, token)
        return {"user": user}
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))


@app.post("/logout")
def logout(request: Request, response: Response):
    _clear_session_cookie(response, request, SESSION_COOKIE_NAME)
    _clear_session_cookie(response, request, ADMIN_SESSION_COOKIE_NAME)
    return {"message": "Logged out successfully"}


@app.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    return current_user


@app.get("/history")
def history(current_user: dict = Depends(get_current_user)):
    return {"history": auth_service.get_user_history(current_user["id"])}


@app.get("/farm-report")
def farm_report(current_user: Optional[dict] = Depends(get_current_user_optional)):
    """Return user's single most-recent prediction per module (crop, fertilizer, yield)."""
    report = {"crop": None, "fertilizer": None, "yield": None}
    if not current_user:
        return report

    try:
        conn = auth_service.get_db()
        for module in ["crop", "fertilizer", "yield"]:
            row = conn.execute(
                "SELECT summary, created_at FROM predictions WHERE user_id = ? AND module = ? ORDER BY id DESC LIMIT 1",
                (current_user["id"], module)
            ).fetchone()
            if row:
                report[module] = {"summary": row["summary"], "created_at": row["created_at"]}
            else:
                report[module] = None
        conn.close()
    except Exception as e:
        print(f"[farm-report] Database read error: {e}")
    return report


class AssistantInput(BaseModel):
    message: str
    history: list[dict] = []


@app.post("/assistant/query")
def assistant_query(data: AssistantInput):
    return assistant_service.get_response(data.message, data.history)


# ── PUT /me — update profile ────────────────────────────────────

class UpdateProfileInput(BaseModel):
    name: Optional[str] = None
    region: Optional[str] = None


@app.put("/me")
def update_me(data: UpdateProfileInput, current_user: dict = Depends(get_current_user)):
    updated = auth_service.update_user(current_user["id"], name=data.name, region=data.region)
    return updated


# ── DELETE /history — wipe all predictions history ──────────────

@app.delete("/history")
def delete_history(current_user: dict = Depends(get_current_user)):
    auth_service.delete_all_history(current_user["id"])
    return {"message": "All prediction history deleted"}


# ── Expenses endpoints ──────────────────────────────────────────

class ExpenseInput(BaseModel):
    category: str
    amount: float
    note: Optional[str] = None
    date: str  # YYYY-MM-DD


@app.get("/expenses")
def list_expenses(current_user: dict = Depends(get_current_user)):
    expenses, total = auth_service.get_expenses(current_user["id"])
    return {"expenses": expenses, "total": total}


@app.post("/expenses")
def add_expense(data: ExpenseInput, current_user: dict = Depends(get_current_user)):
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be greater than 0")
    auth_service.add_expense(
        current_user["id"], data.category, data.amount, data.note, data.date,
    )
    return {"message": "Expense added successfully"}


@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int, current_user: dict = Depends(get_current_user)):
    deleted = auth_service.delete_expense(current_user["id"], expense_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Expense not found or not yours")
    return {"message": "Expense deleted"}


# ── POST /ocr/soil-card — OCR soil health card ──────────────────

try:
    import ocr_service
    _OCR_AVAILABLE = True
except ImportError:
    _OCR_AVAILABLE = False


@app.post("/ocr/soil-card")
async def ocr_soil_card(file: UploadFile = File(...), current_user: Optional[dict] = Depends(get_current_user_optional)):
    if not _OCR_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail="OCR service not available. Install pytesseract and Pillow: pip install pytesseract Pillow",
        )
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Maximum allowed size is 10 MB.")
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    try:
        import io
        result = ocr_service.ocr_soil_card(io.BytesIO(content))
        if current_user:
            detected_parts = [
                f"{p['key']}={p['value']}{' ' + p['unit'] if p['unit'] else ''}"
                for p in result.get("parameters", [])
                if p.get("value") is not None
            ]
            summary = f"Soil Card OCR ({result.get('image_sha256', '')}): " + (", ".join(detected_parts[:6]) if detected_parts else "No values")
            auth_service.save_prediction(current_user["id"], "soil_ocr", summary)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


# ── GET /mandi-prices — APMC market rates ───────────────────────

@app.get("/mandi-prices")
def get_mandi_prices(crop: Optional[str] = None, district: Optional[str] = None):
    """APMC market prices, MSP benchmarks, and top markets across Maharashtra."""
    return mandi_service.get_all_mandi_prices(crop=crop, district=district)


@app.get("/mandi-prices/{crop}")
def get_crop_mandi_price(crop: str):
    """Mandi price details and selling recommendation for a single crop."""
    data = mandi_service.get_single_crop_mandi(crop)
    if not data:
        raise HTTPException(status_code=404, detail="Crop not found in APMC database")
    return data


@app.get("/mandi-arbitrage")
def get_mandi_arbitrage(
    crop: str,
    lat: float = 18.5204,
    lon: float = 73.8567,
    quantity: float = 50.0
):
    """Calculates transport vs price arbitrage to find the most profitable APMC market."""
    res = mandi_service.calculate_mandi_arbitrage(
        crop=crop,
        user_lat=lat,
        user_lon=lon,
        quantity_quintals=quantity
    )
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res


# ── POST /predict/disease — Leaf Disease Detection ─────────────

@app.post("/predict/disease")
async def predict_disease_endpoint(
    file: UploadFile = File(...),
    crop: Optional[str] = "general",
    current_user: dict = Depends(get_current_user_optional)
):
    """Diagnose crop leaf diseases from image with validation and chemical/organic remedies."""
    try:
        if file.content_type and not file.content_type.startswith("image/"):
            raise HTTPException(
                status_code=400,
                detail="Unsupported file format. Please upload a JPG, PNG, or WEBP leaf image.",
            )
        content = await file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Uploaded image is empty.")
        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image too large. Maximum allowed size is 10 MB.")
        res = disease_service.analyze_leaf_image(content, crop=crop)
        if current_user and res.get("valid") and not res.get("is_healthy") and res.get("disease_name"):
            summary = f"Detected {res['disease_name']} on {res['crop']} ({res['severity']})"
            auth_service.save_prediction(current_user["id"], "disease", summary)
        return res
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to process the uploaded image right now. Please try another clear leaf photo.",
        )


# ── Precision Irrigation & Water Budgeting ──────────────────────────────────

class IrrigationInput(BaseModel):
    crop: str
    stage: str
    area_acres: float = 1.0
    soil_type: str = "clay_loam"
    method: str = "drip"
    temp_max: float = 32.0
    temp_min: float = 22.0
    pump_hp: float = 5.0
    rainfall_forecast_mm: float = 0.0


@app.get("/irrigation/meta")
def get_irrigation_metadata():
    """Returns supported crops, growth stages, soil types, and irrigation methods."""
    return irrigation_service.get_irrigation_meta()


@app.post("/irrigation/calculate")
def calculate_irrigation(data: IrrigationInput):
    """Calculates ET0, ETc, pump run hours, water volume, and power savings."""
    return irrigation_service.compute_irrigation_schedule(
        crop_key=data.crop,
        stage=data.stage,
        area_acres=data.area_acres,
        soil_type=data.soil_type,
        method=data.method,
        temp_max=data.temp_max,
        temp_min=data.temp_min,
        pump_hp=data.pump_hp,
        rainfall_forecast_mm=data.rainfall_forecast_mm,
    )


# ── Multi-Season Crop Succession & Companion Intercropping ───────────────────

@app.get("/rotation/succession/{crop}")
def get_crop_succession(crop: str):
    """Returns 3-season Kharif-Rabi-Zaid rotation succession and soil health metrics."""
    return rotation_service.get_succession_plan(crop)


@app.get("/rotation/intercrops")
def get_companion_intercrops(crop: Optional[str] = None):
    """Returns companion intercropping pairs with Land Equivalent Ratio (LER)."""
    return rotation_service.get_intercrop_recommendations(crop)


# ── Pest & Disease Risk Radar ────────────────────────────────────────────────

@app.get("/pest-radar/crops")
def get_pest_radar_crops():
    """List of crops supported by the pest & disease calendar."""
    return {"crops": pest_calendar_service.get_supported_crops()}


@app.get("/pest-radar/{crop}")
def get_pest_radar(
    crop: str,
    month: Optional[int] = None,
    temperature: Optional[float] = None,
    humidity: Optional[float] = None
):
    """Monthly pest risk calendar with real-time weather risk elevation."""
    return pest_calendar_service.get_pest_calendar(
        crop_key=crop,
        current_month=month,
        temperature=temperature,
        humidity=humidity
    )


# ── Multi-Crop Comparison Engine ─────────────────────────────────────────────

class CropCompareInput(BaseModel):
    crop_keys: list[str]
    weather: Optional[dict] = None


@app.get("/crop-compare/options")
def get_crop_compare_options():
    """List of crops and basic meta available for side-by-side comparison."""
    return {"crops": crop_compare_service.get_supported_crops()}


@app.post("/crop-compare")
def compare_crops_endpoint(data: CropCompareInput):
    """Side-by-side comparative analysis of 2-4 crops across 8 agronomic dimensions."""
    return crop_compare_service.compare_crops(
        crop_keys=data.crop_keys,
        weather=data.weather
    )


# ── Crop Growth Stage Tracker & Harvest Countdown ────────────────────────────

@app.get("/growth-tracker/crops")
def get_growth_tracker_crops():
    """List of supported crops for growth stage tracking."""
    return {"crops": growth_tracker_service.get_supported_crops()}


@app.get("/growth-tracker/{crop}")
def get_growth_stages_endpoint(crop: str, sowing_date: Optional[str] = None):
    """Complete lifecycle stage milestones and current harvest countdown."""
    return growth_tracker_service.get_growth_stages(
        crop_key=crop,
        sowing_date_str=sowing_date
    )


# ── Smart Contextual Farming Wisdom & Tips ───────────────────────────────────

@app.get("/farming-tips")
def get_farming_tips_endpoint(
    season: Optional[str] = None,
    category: Optional[str] = None,
    count: int = 6
):
    """Curated seasonal farming tips from ICAR, KVK, and agronomy research."""
    return farming_tips_service.get_tips(
        season=season,
        category=category,
        count=count
    )


@app.get("/farming-tips/daily")
def get_daily_tip_endpoint():
    """Contextual Tip of the Day that rotates each morning."""
    return farming_tips_service.get_tip_of_the_day()


# ── Admin Mandi Rate Management (RBAC: admin role required) ──────────────────

class AdminMandiRateInput(BaseModel):
    crop: str
    crop_name: Optional[str] = None
    variety: Optional[str] = ""
    state: str = "Maharashtra"
    district: str
    market: str
    min_price: float
    max_price: float
    modal_price: float
    unit: str = "₹/Quintal"
    market_date: str
    source: str
    verified: bool = False


@app.post("/admin/login")
def admin_login(data: LoginInput, request: Request, response: Response):
    try:
        user = auth_service.authenticate_user(data.email, data.password)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin account required for this portal")
    token = auth_service.create_token(user["id"], user["email"], user["role"])
    _set_session_cookie(response, request, token, ADMIN_SESSION_COOKIE_NAME)
    return {"user": user, "token": token}


@app.get("/admin/mandi-rates")
def admin_list_mandi_rates(district: Optional[str] = None, admin_user: dict = Depends(require_admin)):
    try:
        rates = mandi_service.list_admin_mandi_rates(
            assigned_districts=admin_user.get("assigned_districts", []),
            district_filter=district,
        )
        return {"rates": rates, "assigned_districts": admin_user.get("assigned_districts", [])}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@app.post("/admin/mandi-rates")
def admin_create_mandi_rate(data: AdminMandiRateInput, admin_user: dict = Depends(require_admin)):
    try:
        created = mandi_service.create_mandi_rate(data.model_dump(), admin_user)
        return {"rate": created}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.put("/admin/mandi-rates/{rate_id}")
def admin_update_mandi_rate(rate_id: int, data: AdminMandiRateInput, admin_user: dict = Depends(require_admin)):
    try:
        updated = mandi_service.update_mandi_rate(rate_id, data.model_dump(), admin_user)
        if not updated:
            raise HTTPException(status_code=404, detail="Mandi rate record not found")
        return {"rate": updated}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/admin/mandi-rates/{rate_id}")
def admin_delete_mandi_rate(rate_id: int, admin_user: dict = Depends(require_admin)):
    try:
        deleted = mandi_service.delete_mandi_rate(rate_id, admin_user)
        if not deleted:
            raise HTTPException(status_code=404, detail="Mandi rate record not found")
        return {"message": "Mandi rate deleted"}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@app.get("/admin/mandi-audit")
def admin_mandi_audit(admin_user: dict = Depends(require_admin)):
    return {"audit": mandi_service.list_mandi_audit_log(assigned_districts=admin_user.get("assigned_districts", []))}


# ── Read-Only Admin Database Viewer (Teacher Demonstration) ──────────────────

@app.get("/admin/db/overview")
def admin_db_overview(admin_user: dict = Depends(require_admin)):
    """Return SQLite storage path, persistence status, and RBAC-scoped table counts."""
    return auth_service.get_db_storage_status(assigned_districts=admin_user.get("assigned_districts", []))


@app.get("/admin/db/records")
def admin_db_records(
    table: str = "users",
    search: str = "",
    district: str = "",
    module: str = "",
    page: int = 1,
    limit: int = 20,
    admin_user: dict = Depends(require_admin),
):
    """Read-only, RBAC-scoped database records viewer (no secrets/hashes/tokens)."""
    try:
        return auth_service.query_admin_db_records(
            table=table,
            assigned_districts=admin_user.get("assigned_districts", []),
            search=search,
            district_filter=district,
            module_filter=module,
            page=page,
            limit=limit,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ── Post-Harvest Storage, Spoilage Risk & Sell-vs-Hold Arbitrage ─────────────

class StorageAnalysisInput(BaseModel):
    crop: str
    quantity_quintals: float = 25.0
    moisture_pct: float = 12.0
    ambient_temp_c: float = 30.0
    ambient_rh_pct: float = 65.0
    current_price_per_qtl: Optional[float] = None
    storage_type: str = "ambient"


@app.get("/storage/meta")
def get_storage_metadata():
    """Returns supported crops and safe moisture targets for storage analysis."""
    return {"crops": storage_service.get_storage_meta()}


@app.post("/storage/analyze")
def analyze_storage(data: StorageAnalysisInput):
    """Calculates spoilage risk, safe storage window, and Sell-vs-Hold economics."""
    return storage_service.analyze_storage_and_arbitrage(
        crop_key=data.crop,
        quantity_quintals=data.quantity_quintals,
        moisture_pct=data.moisture_pct,
        ambient_temp_c=data.ambient_temp_c,
        ambient_rh_pct=data.ambient_rh_pct,
        current_price_per_qtl=data.current_price_per_qtl,
        storage_type=data.storage_type,
    )





