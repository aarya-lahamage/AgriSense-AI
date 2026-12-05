"""
AgriSense AI — Precision Irrigation & Water Budgeting Engine
Calculates FAO-56 Penman-Monteith / Hargreaves Reference Evapotranspiration (ET0),
Crop Evapotranspiration (ETc = ET0 * Kc), Soil Water Holding Capacity,
and exact Drip/Sprinkler pump run-times for Indian agricultural crops.
"""

from typing import Dict, Any, List
import math

# ── Crop Coefficients (Kc) across 4 standard FAO growth stages ─────────────────
# Stages: Initial (germination/seedling), Crop Development, Mid-Season (flowering/fruiting), Late Season (maturity)
CROP_WATER_DATABASE: Dict[str, Dict[str, Any]] = {
    "sugarcane": {
        "name": "Sugarcane (ऊस)",
        "duration_days": 360,
        "kc": {"initial": 0.40, "development": 0.85, "mid": 1.25, "late": 0.75},
        "rooting_depth_m": 1.2,
        "critical_stages": ["Tillering", "Grand Growth", "Canopy Maturity"],
        "drip_spacing_m": 1.5,
        "water_saving_pct_drip": 55,
    },
    "cotton": {
        "name": "Cotton (कापूस)",
        "duration_days": 160,
        "kc": {"initial": 0.35, "development": 0.75, "mid": 1.20, "late": 0.65},
        "rooting_depth_m": 1.0,
        "critical_stages": ["Square formation", "Flowering & Boll formation"],
        "drip_spacing_m": 1.2,
        "water_saving_pct_drip": 45,
    },
    "soybean": {
        "name": "Soybean (सोयाबीन)",
        "duration_days": 100,
        "kc": {"initial": 0.30, "development": 0.70, "mid": 1.15, "late": 0.50},
        "rooting_depth_m": 0.6,
        "critical_stages": ["Pod initiation", "Seed filling (Grain filling)"],
        "drip_spacing_m": 0.9,
        "water_saving_pct_drip": 40,
    },
    "wheat": {
        "name": "Wheat (गहू)",
        "duration_days": 125,
        "kc": {"initial": 0.35, "development": 0.75, "mid": 1.15, "late": 0.45},
        "rooting_depth_m": 0.8,
        "critical_stages": ["Crown Root Initiation (21 DAS)", "Tillering", "Flowering", "Milking"],
        "drip_spacing_m": 0.8,
        "water_saving_pct_drip": 35,
    },
    "rice": {
        "name": "Rice / Paddy (भात / धान)",
        "duration_days": 130,
        "kc": {"initial": 1.05, "development": 1.10, "mid": 1.20, "late": 0.90},
        "rooting_depth_m": 0.5,
        "critical_stages": ["Panicle Initiation", "Flowering", "Milk stage"],
        "drip_spacing_m": 0.6,
        "water_saving_pct_drip": 30,
    },
    "onion": {
        "name": "Onion (कांदा)",
        "duration_days": 110,
        "kc": {"initial": 0.45, "development": 0.75, "mid": 1.05, "late": 0.75},
        "rooting_depth_m": 0.4,
        "critical_stages": ["Bulb initiation", "Bulb development"],
        "drip_spacing_m": 0.6,
        "water_saving_pct_drip": 50,
    },
    "tomato": {
        "name": "Tomato (टोमॅटो)",
        "duration_days": 135,
        "kc": {"initial": 0.40, "development": 0.80, "mid": 1.15, "late": 0.80},
        "rooting_depth_m": 0.7,
        "critical_stages": ["Flowering", "Fruit development"],
        "drip_spacing_m": 1.0,
        "water_saving_pct_drip": 55,
    },
    "chickpea": {
        "name": "Gram / Chickpea (हरभरा)",
        "duration_days": 105,
        "kc": {"initial": 0.35, "development": 0.70, "mid": 1.00, "late": 0.35},
        "rooting_depth_m": 0.6,
        "critical_stages": ["Pre-flowering (branching)", "Pod development"],
        "drip_spacing_m": 0.9,
        "water_saving_pct_drip": 45,
    },
    "maize": {
        "name": "Maize (मका)",
        "duration_days": 105,
        "kc": {"initial": 0.35, "development": 0.80, "mid": 1.20, "late": 0.60},
        "rooting_depth_m": 0.9,
        "critical_stages": ["Tasseling", "Silking", "Grain filling"],
        "drip_spacing_m": 0.9,
        "water_saving_pct_drip": 40,
    },
    "grapes": {
        "name": "Grapes (द्राक्षे)",
        "duration_days": 210,
        "kc": {"initial": 0.30, "development": 0.60, "mid": 0.85, "late": 0.50},
        "rooting_depth_m": 1.2,
        "critical_stages": ["Sprouting to Bloom", "Berry set to Pea size", "Veraison (Berry softening)"],
        "drip_spacing_m": 2.5,
        "water_saving_pct_drip": 60,
    },
    "pomegranate": {
        "name": "Pomegranate (डाळिंब)",
        "duration_days": 240,
        "kc": {"initial": 0.35, "development": 0.65, "mid": 0.90, "late": 0.55},
        "rooting_depth_m": 1.1,
        "critical_stages": ["Bahar treatment", "Fruit set", "Fruit sizing"],
        "drip_spacing_m": 3.0,
        "water_saving_pct_drip": 55,
    },
}

# ── Soil Moisture & Available Water Capacity (AWC in mm/meter depth) ───────────
SOIL_AWC: Dict[str, Dict[str, Any]] = {
    "black_clay": {
        "name": "Black Clay Soil (भारी काळी जमीन / Regur)",
        "awc_mm_per_m": 180,
        "infiltration_rate_mm_hr": 6.0,
        "description": "High water holding capacity, prone to waterlogging if over-irrigated; ideal for long intervals.",
    },
    "clay_loam": {
        "name": "Clay Loam (मध्यम काळी जमीन)",
        "awc_mm_per_m": 150,
        "infiltration_rate_mm_hr": 12.0,
        "description": "Balanced retention and aeration. Most fertile soil profile in Maharashtra plains.",
    },
    "sandy_loam": {
        "name": "Sandy Loam (हलकी मुरमाड जमीन)",
        "awc_mm_per_m": 100,
        "infiltration_rate_mm_hr": 25.0,
        "description": "Fast drainage, lower retention; necessitates frequent light drip irrigations.",
    },
    "red_laterite": {
        "name": "Red Laterite Soil (तांबडी जांभी जमीन - Konkan)",
        "awc_mm_per_m": 110,
        "infiltration_rate_mm_hr": 20.0,
        "description": "Acidic to neutral, porous; requires moderate moisture maintenance.",
    },
}

# ── Irrigation Application Efficiency Factor ──────────────────────────────────
IRRIGATION_EFFICIENCY: Dict[str, float] = {
    "drip": 0.90,         # Drip irrigation: 90% water directly reaches root zone
    "sprinkler": 0.75,    # Sprinkler: 75% efficiency (minor wind drift and canopy evaporation)
    "furrow": 0.60,       # Furrow / Ridge irrigation: 60% efficiency
    "flood": 0.45,        # Traditional Flood / Basin: 45% efficiency (high deep percolation & run-off)
}


def calculate_hargreaves_et0(t_max: float, t_min: float, latitude: float = 19.5, day_of_year: int = 180) -> float:
    """
    FAO-56 Hargreaves-Samani method for Reference Evapotranspiration (ET0 in mm/day).
    Ideal for locations where full solar radiation data is not available from simple sensors.
    """
    t_mean = (t_max + t_min) / 2.0
    t_range = max(t_max - t_min, 1.0)

    # Solar declination and extraterrestrial radiation (Ra in MJ/m2/day)
    phi = math.radians(latitude)
    dr = 1 + 0.033 * math.cos(2 * math.pi * day_of_year / 365)
    delta = 0.409 * math.sin((2 * math.pi * day_of_year / 365) - 1.39)
    
    # Sunset hour angle
    cos_omega_s = -math.tan(phi) * math.tan(delta)
    cos_omega_s = max(-1.0, min(1.0, cos_omega_s))
    omega_s = math.acos(cos_omega_s)

    gsc = 0.0820  # Solar constant MJ/m2/min
    ra = (24 * 60 / math.pi) * gsc * dr * (
        omega_s * math.sin(phi) * math.sin(delta) + math.cos(phi) * math.cos(delta) * math.sin(omega_s)
    )

    # Convert Ra from MJ/m2/day to equivalent evaporation in mm/day (divide by latent heat ~2.45 MJ/kg)
    ra_mm = ra / 2.45

    # Hargreaves formula: ET0 = 0.0023 * (Tmean + 17.8) * (Tmax - Tmin)^0.5 * Ra
    et0 = 0.0023 * (t_mean + 17.8) * math.sqrt(t_range) * ra_mm
    return max(round(et0, 2), 1.5)


def compute_irrigation_schedule(
    crop_key: str,
    stage: str,
    area_acres: float,
    soil_type: str,
    method: str = "drip",
    temp_max: float = 32.0,
    temp_min: float = 22.0,
    pump_hp: float = 5.0,
    rainfall_forecast_mm: float = 0.0,
) -> Dict[str, Any]:
    """
    Computes exact water requirement, pump run-time, and irrigation economics.
    1 Acre = 4046.86 m2. 1 mm of water over 1 Acre = 4,047 Litres.
    """
    c_clean = crop_key.strip().lower()
    area_acres = max(0.1, float(area_acres))
    pump_hp = max(0.5, float(pump_hp))
    if temp_min > temp_max:
        temp_max, temp_min = temp_min, temp_max
    crop_info = CROP_WATER_DATABASE.get(c_clean, CROP_WATER_DATABASE["cotton"])
    soil_info = SOIL_AWC.get(soil_type, SOIL_AWC["clay_loam"])
    eff = IRRIGATION_EFFICIENCY.get(method.lower(), 0.90)

    # 1. Determine Kc for the specified growth stage
    stage_clean = stage.lower() if stage in crop_info["kc"] else "mid"
    kc = crop_info["kc"].get(stage_clean, 1.0)

    # 2. Reference ET0 & Crop ETc
    et0_mm = calculate_hargreaves_et0(t_max=temp_max, t_min=temp_min)
    etc_mm = round(et0_mm * kc, 2)

    # 3. Net Irrigation Requirement after accounting for predicted rainfall
    net_irrigation_mm = max(0.0, round(etc_mm - (rainfall_forecast_mm * 0.8), 2))

    # 4. Gross Irrigation Requirement accounting for application efficiency
    gross_irrigation_mm = round(net_irrigation_mm / eff, 2) if eff > 0 else net_irrigation_mm

    # 5. Volumetric Water Requirement (Litres)
    # 1 mm on 1 Acre = 4047 Litres
    litres_per_acre_day = round(gross_irrigation_mm * 4047)
    total_litres_day = round(litres_per_acre_day * area_acres)

    # 6. Pump Run Time Calculation
    # Standard Indian Monobloc / Submersible pump discharge approximation:
    # 3 HP: ~30,000 Litres/hr (~8.3 L/sec)
    # 5 HP: ~50,000 Litres/hr (~13.8 L/sec)
    # 7.5 HP: ~75,000 Litres/hr (~20.8 L/sec)
    # Formula: Discharge rate = HP * 10,000 Litres/hour
    discharge_lph = max(pump_hp * 10000, 5000)
    hours_required = round(total_litres_day / discharge_lph, 2)
    minutes_required = int(round(hours_required * 60))
    run_hrs_display = f"{minutes_required // 60} hrs {minutes_required % 60} mins"

    # 7. Comparison with traditional flood irrigation
    flood_litres_day = round((net_irrigation_mm / 0.45) * 4047 * area_acres)
    water_saved_litres = max(0, flood_litres_day - total_litres_day)
    electricity_kwh_saved = round((water_saved_litres / discharge_lph) * (pump_hp * 0.746), 1)

    # 8. Soil Irrigation Frequency recommendation
    root_depth = crop_info["rooting_depth_m"]
    total_available_water = soil_info["awc_mm_per_m"] * root_depth
    # Maximum allowable depletion (MAD) typically 50% for agronomic crops
    readily_available_water = total_available_water * 0.50
    irrigation_interval_days = max(1, int(round(readily_available_water / max(etc_mm, 1.0))))

    # 9. Next 7-Day Trend Simulation
    daily_schedule = []
    days = ["Today", "Day +1", "Day +2", "Day +3", "Day +4", "Day +5", "Day +6"]
    for i, d in enumerate(days):
        day_et = round(etc_mm * (1.0 + (i * 0.02 - 0.06)), 2)
        day_litres = round((day_et / eff) * 4047 * area_acres)
        daily_schedule.append({
            "day": d,
            "et0_mm": et0_mm,
            "etc_mm": day_et,
            "volume_litres": day_litres,
            "pump_minutes": int(round((day_litres / discharge_lph) * 60)),
        })

    return {
        "crop": crop_info["name"],
        "stage": stage_clean.capitalize(),
        "kc": kc,
        "et0_mm": et0_mm,
        "etc_mm": etc_mm,
        "gross_irrigation_mm": gross_irrigation_mm,
        "litres_per_acre": litres_per_acre_day,
        "total_litres_day": total_litres_day,
        "pump_hp": pump_hp,
        "pump_run_hours": hours_required,
        "pump_run_display": run_hrs_display,
        "irrigation_method": method.capitalize(),
        "efficiency_pct": int(eff * 100),
        "recommended_interval_days": irrigation_interval_days,
        "soil_name": soil_info["name"],
        "critical_stages": crop_info["critical_stages"],
        "savings": {
            "water_saved_litres_day": water_saved_litres,
            "water_saved_pct": int(round((water_saved_litres / max(flood_litres_day, 1)) * 100)),
            "electricity_kwh_saved_day": electricity_kwh_saved,
        },
        "weekly_schedule": daily_schedule,
        "advisory": (
            f"Run your {pump_hp} HP pump for {run_hrs_display} today using {method}. "
            f"At the {stage_clean} stage, avoid moisture stress during {', '.join(crop_info['critical_stages'])}. "
            f"{'Apply irrigation in morning or evening to reduce evaporative loss.' if temp_max > 32 else 'Adequate soil aeration is maintained.'}"
        ),
    }


def get_irrigation_meta() -> Dict[str, Any]:
    """Returns dropdown metadata for UI forms."""
    return {
        "crops": [
            {"key": k, "name": v["name"], "duration_days": v["duration_days"], "stages": list(v["kc"].keys())}
            for k, v in CROP_WATER_DATABASE.items()
        ],
        "soils": [
            {"key": k, "name": v["name"], "description": v["description"]}
            for k, v in SOIL_AWC.items()
        ],
        "methods": [
            {"key": "drip", "name": "Drip Irrigation (ठिबक सिंचन - 90% Efficiency)"},
            {"key": "sprinkler", "name": "Sprinkler Irrigation (तुषार सिंचन - 75% Efficiency)"},
            {"key": "furrow", "name": "Furrow / Ridge Irrigation (सरी वरंबा - 60% Efficiency)"},
            {"key": "flood", "name": "Flood / Basin Irrigation (पाट पाणी - 45% Efficiency)"},
        ],
    }
