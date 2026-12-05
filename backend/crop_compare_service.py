"""
AgriSense AI — Crop Comparison Engine
Side-by-side multi-crop comparison on 8 agronomic dimensions.
Helps farmers make data-driven decisions about which crops to plant.
"""

CROP_DATABASE = {
    "rice": {
        "label": "Rice (Paddy)", "emoji": "🌾",
        "season": "Kharif", "season_months": "Jun–Oct",
        "duration_days": 130, "water_need": 1200,
        "water_category": "Very High",
        "ideal_temp": {"min": 22, "max": 32},
        "ideal_rainfall": {"min": 800, "max": 1500},
        "ideal_ph": {"min": 5.5, "max": 7.0},
        "avg_yield_tonnes_ha": 3.8,
        "avg_msp_per_quintal": 2300,
        "input_cost_per_acre": 18000,
        "disease_risk": 72,
        "labor_intensity": 85,
        "soil_types": ["Clay", "Clay Loam", "Alluvial"],
        "irrigation_method": "Flood / Puddled",
        "market_demand": "Very High",
        "fun_fact": "India is the world's 2nd largest rice producer. 1 kg of rice needs ~3,000 litres of water.",
    },
    "wheat": {
        "label": "Wheat", "emoji": "🌾",
        "season": "Rabi", "season_months": "Oct–Mar",
        "duration_days": 130, "water_need": 450,
        "water_category": "Medium",
        "ideal_temp": {"min": 10, "max": 25},
        "ideal_rainfall": {"min": 400, "max": 700},
        "ideal_ph": {"min": 6.0, "max": 7.5},
        "avg_yield_tonnes_ha": 3.5,
        "avg_msp_per_quintal": 2275,
        "input_cost_per_acre": 14000,
        "disease_risk": 55,
        "labor_intensity": 50,
        "soil_types": ["Loam", "Clay Loam", "Alluvial"],
        "irrigation_method": "Sprinkler / Border",
        "market_demand": "Very High",
        "fun_fact": "Punjab & Haryana contribute 50% of India's wheat. Rabi wheat needs cool winters for proper grain filling.",
    },
    "cotton": {
        "label": "Cotton (Kapas)", "emoji": "☁️",
        "season": "Kharif", "season_months": "Jun–Dec",
        "duration_days": 180, "water_need": 700,
        "water_category": "Medium-High",
        "ideal_temp": {"min": 25, "max": 40},
        "ideal_rainfall": {"min": 600, "max": 1000},
        "ideal_ph": {"min": 6.0, "max": 8.0},
        "avg_yield_tonnes_ha": 1.8,
        "avg_msp_per_quintal": 7020,
        "input_cost_per_acre": 25000,
        "disease_risk": 78,
        "labor_intensity": 75,
        "soil_types": ["Black Cotton Soil", "Deep Black", "Medium Black"],
        "irrigation_method": "Drip / Furrow",
        "market_demand": "High",
        "fun_fact": "Maharashtra's Vidarbha is the cotton belt of India. Bt cotton covers 95% of India's cotton area.",
    },
    "soybean": {
        "label": "Soybean", "emoji": "🫘",
        "season": "Kharif", "season_months": "Jun–Oct",
        "duration_days": 100, "water_need": 500,
        "water_category": "Medium",
        "ideal_temp": {"min": 20, "max": 32},
        "ideal_rainfall": {"min": 600, "max": 1000},
        "ideal_ph": {"min": 6.0, "max": 7.5},
        "avg_yield_tonnes_ha": 1.3,
        "avg_msp_per_quintal": 4892,
        "input_cost_per_acre": 12000,
        "disease_risk": 60,
        "labor_intensity": 45,
        "soil_types": ["Black Soil", "Loam", "Clay Loam"],
        "irrigation_method": "Rainfed / Sprinkler",
        "market_demand": "High",
        "fun_fact": "Maharashtra + Madhya Pradesh produce 85% of India's soybean. It fixes atmospheric nitrogen, improving soil health.",
    },
    "sugarcane": {
        "label": "Sugarcane (Oos)", "emoji": "🎋",
        "season": "Annual", "season_months": "Oct–Oct (12-14 months)",
        "duration_days": 365, "water_need": 2000,
        "water_category": "Very High",
        "ideal_temp": {"min": 20, "max": 38},
        "ideal_rainfall": {"min": 1200, "max": 2000},
        "ideal_ph": {"min": 6.0, "max": 8.0},
        "avg_yield_tonnes_ha": 70.0,
        "avg_msp_per_quintal": 315,
        "input_cost_per_acre": 55000,
        "disease_risk": 55,
        "labor_intensity": 90,
        "soil_types": ["Deep Black", "Alluvial", "Clay Loam"],
        "irrigation_method": "Drip / Flood",
        "market_demand": "Very High",
        "fun_fact": "Maharashtra has 200+ sugar factories. FRP (Fair & Remunerative Price) is set by the central government.",
    },
    "onion": {
        "label": "Onion (Kanda)", "emoji": "🧅",
        "season": "Rabi / Late Kharif", "season_months": "Oct–Apr",
        "duration_days": 150, "water_need": 400,
        "water_category": "Medium",
        "ideal_temp": {"min": 15, "max": 30},
        "ideal_rainfall": {"min": 350, "max": 700},
        "ideal_ph": {"min": 6.0, "max": 7.5},
        "avg_yield_tonnes_ha": 18.0,
        "avg_msp_per_quintal": 1200,
        "input_cost_per_acre": 35000,
        "disease_risk": 65,
        "labor_intensity": 80,
        "soil_types": ["Loam", "Sandy Loam", "Red Soil"],
        "irrigation_method": "Drip / Sprinkler",
        "market_demand": "Very High (volatile)",
        "fun_fact": "Nashik, Pune, and Ahmednagar are India's onion capitals. Prices can swing 500% in a single season!",
    },
    "tomato": {
        "label": "Tomato", "emoji": "🍅",
        "season": "Year-Round", "season_months": "All seasons (polyhouse/open)",
        "duration_days": 120, "water_need": 500,
        "water_category": "Medium",
        "ideal_temp": {"min": 18, "max": 32},
        "ideal_rainfall": {"min": 400, "max": 700},
        "ideal_ph": {"min": 6.0, "max": 7.0},
        "avg_yield_tonnes_ha": 25.0,
        "avg_msp_per_quintal": 800,
        "input_cost_per_acre": 40000,
        "disease_risk": 75,
        "labor_intensity": 85,
        "soil_types": ["Loam", "Sandy Loam", "Red Soil"],
        "irrigation_method": "Drip",
        "market_demand": "Very High (perishable)",
        "fun_fact": "India is the 2nd largest tomato producer globally. Cold chain logistics can double the farmer's margin.",
    },
    "grapes": {
        "label": "Grapes (Draksh)", "emoji": "🍇",
        "season": "Perennial", "season_months": "Pruning Oct → Harvest Feb-Apr",
        "duration_days": 150, "water_need": 500,
        "water_category": "Medium",
        "ideal_temp": {"min": 15, "max": 36},
        "ideal_rainfall": {"min": 500, "max": 800},
        "ideal_ph": {"min": 6.5, "max": 7.5},
        "avg_yield_tonnes_ha": 25.0,
        "avg_msp_per_quintal": 3500,
        "input_cost_per_acre": 120000,
        "disease_risk": 70,
        "labor_intensity": 95,
        "soil_types": ["Sandy Loam", "Red Laterite", "Light Black"],
        "irrigation_method": "Drip (mandated)",
        "market_demand": "Export + Domestic High",
        "fun_fact": "Nashik produces 75% of India's grapes and 90% of grape exports. Table grapes earn ₹1-3 lakh/acre profit.",
    },
}


def compare_crops(crop_keys: list, weather: dict = None):
    """
    Compare 2-4 crops across all agronomic dimensions.
    Returns structured comparison data optimized for frontend visualization.
    """
    if len(crop_keys) < 2:
        return {"error": "Select at least 2 crops to compare", "crops": []}
    if len(crop_keys) > 4:
        crop_keys = crop_keys[:4]

    crops = []
    for key in crop_keys:
        clean = key.strip().lower()
        data = CROP_DATABASE.get(clean)
        if not data:
            continue
        crops.append({"key": clean, **data})

    if len(crops) < 2:
        return {
            "error": "Not enough valid crops found. Supported: " + ", ".join(sorted(CROP_DATABASE.keys())),
            "supported_crops": sorted(CROP_DATABASE.keys()),
            "crops": [],
        }

    # Compute normalized scores (0-100) for radar chart
    dimensions = ["water_efficiency", "yield_potential", "profitability", "disease_resistance", "labor_ease", "climate_fit"]

    for c in crops:
        # Water efficiency (inverse of water_need, normalized)
        c["scores"] = {}
        c["scores"]["water_efficiency"] = max(10, min(95, int(100 - (c["water_need"] / 25))))
        c["scores"]["yield_potential"] = max(10, min(95, int(min(c["avg_yield_tonnes_ha"] * 3.5, 95))))
        
        revenue_per_acre = (c["avg_yield_tonnes_ha"] * 0.4047 * c["avg_msp_per_quintal"] * 10)
        profit_ratio = max(0, revenue_per_acre - c["input_cost_per_acre"]) / max(c["input_cost_per_acre"], 1)
        c["scores"]["profitability"] = max(10, min(95, int(profit_ratio * 30 + 20)))
        
        c["scores"]["disease_resistance"] = max(10, min(95, 100 - c["disease_risk"]))
        c["scores"]["labor_ease"] = max(10, min(95, 100 - c["labor_intensity"]))

        # Climate fit (if weather provided)
        if weather:
            temp = weather.get("temperature", 28)
            rainfall = weather.get("rainfall", 750)
            temp_fit = 100 if c["ideal_temp"]["min"] <= temp <= c["ideal_temp"]["max"] else max(20, 100 - abs(temp - (c["ideal_temp"]["min"] + c["ideal_temp"]["max"]) / 2) * 5)
            rain_fit = 100 if c["ideal_rainfall"]["min"] <= rainfall <= c["ideal_rainfall"]["max"] else max(20, 100 - abs(rainfall - (c["ideal_rainfall"]["min"] + c["ideal_rainfall"]["max"]) / 2) / 10)
            c["scores"]["climate_fit"] = int((temp_fit + rain_fit) / 2)
        else:
            c["scores"]["climate_fit"] = 60

        c["overall_score"] = int(sum(c["scores"].values()) / len(c["scores"]))

    # Winner annotations per dimension
    winners = {}
    for dim in dimensions:
        best = max(crops, key=lambda c: c["scores"][dim])
        winners[dim] = best["key"]

    # Sort crops by overall score
    crops.sort(key=lambda c: c["overall_score"], reverse=True)

    return {
        "crops": crops,
        "dimensions": dimensions,
        "winners": winners,
        "best_overall": crops[0]["key"] if crops else None,
        "supported_crops": sorted(CROP_DATABASE.keys()),
    }


def get_supported_crops():
    return {k: {"label": v["label"], "emoji": v["emoji"], "season": v["season"]} for k, v in CROP_DATABASE.items()}
