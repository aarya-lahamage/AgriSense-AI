"""
AgriSense AI — Pest & Disease Risk Radar
Monthly pest/disease risk intelligence for Maharashtra crops.
Uses current weather + seasonal phenology to compute real-time risk scores.
"""

# Pest activity data: crop → list of pest records
# Each record has: name, hindi, type, months (1-12 risk 0-100), triggers (weather conditions that elevate risk)
PEST_CALENDAR = {
    "rice": [
        {
            "name": "Rice Blast",
            "hindi": "धान का ब्लास्ट",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 5, 2: 5, 3: 10, 4: 10, 5: 15, 6: 45, 7: 85, 8: 90, 9: 75, 10: 40, 11: 10, 12: 5},
            "triggers": {"humidity_above": 85, "temp_range": [20, 30]},
            "critical_stage": "Tillering to Panicle",
            "action": "Spray Tricyclazole 75% WP @ 0.6 g/L at first symptom",
        },
        {
            "name": "Brown Plant Hopper (BPH)",
            "hindi": "भूरा फुदका",
            "type": "Pest",
            "icon": "🦗",
            "months": {1: 0, 2: 0, 3: 5, 4: 10, 5: 15, 6: 30, 7: 55, 8: 80, 9: 85, 10: 60, 11: 15, 12: 0},
            "triggers": {"humidity_above": 80, "temp_range": [25, 32]},
            "critical_stage": "Booting to Grain Filling",
            "action": "Avoid excess nitrogen; spray Pymetrozine 50% WG @ 0.6 g/L",
        },
        {
            "name": "Bacterial Leaf Blight",
            "hindi": "जीवाणु पत्ती झुलसा",
            "type": "Bacterial",
            "icon": "🦠",
            "months": {1: 5, 2: 5, 3: 5, 4: 10, 5: 20, 6: 40, 7: 70, 8: 75, 9: 65, 10: 30, 11: 10, 12: 5},
            "triggers": {"humidity_above": 80, "temp_range": [25, 35]},
            "critical_stage": "Transplanting to Flowering",
            "action": "Drain excess water; spray Streptocycline + COC",
        },
    ],
    "cotton": [
        {
            "name": "Pink Bollworm",
            "hindi": "गुलाबी सुंडी",
            "type": "Pest",
            "icon": "🐛",
            "months": {1: 10, 2: 5, 3: 5, 4: 5, 5: 10, 6: 20, 7: 35, 8: 60, 9: 85, 10: 90, 11: 70, 12: 30},
            "triggers": {"humidity_above": 60, "temp_range": [25, 35]},
            "critical_stage": "Square to Boll Formation",
            "action": "Install pheromone traps; spray Chlorantraniliprole 18.5% SC @ 0.3 ml/L",
        },
        {
            "name": "Whitefly",
            "hindi": "सफेद मक्खी",
            "type": "Pest",
            "icon": "🪰",
            "months": {1: 5, 2: 5, 3: 10, 4: 15, 5: 20, 6: 30, 7: 50, 8: 70, 9: 80, 10: 65, 11: 30, 12: 10},
            "triggers": {"humidity_above": 70, "temp_range": [28, 38]},
            "critical_stage": "Vegetative to Flowering",
            "action": "Yellow sticky traps; spray Flonicamid 50% WG @ 0.4 g/L",
        },
        {
            "name": "Bacterial Blight",
            "hindi": "जीवाणु झुलसा",
            "type": "Bacterial",
            "icon": "🦠",
            "months": {1: 5, 2: 5, 3: 5, 4: 10, 5: 15, 6: 35, 7: 65, 8: 80, 9: 70, 10: 40, 11: 15, 12: 5},
            "triggers": {"humidity_above": 85, "temp_range": [25, 35]},
            "critical_stage": "Seedling to Boll Development",
            "action": "Seed treatment with Streptocycline; spray COC @ 2.5 g/L",
        },
    ],
    "soybean": [
        {
            "name": "Soybean Rust",
            "hindi": "सोयाबीन गेरुआ",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 0, 2: 0, 3: 0, 4: 5, 5: 10, 6: 25, 7: 55, 8: 80, 9: 85, 10: 50, 11: 10, 12: 0},
            "triggers": {"humidity_above": 80, "temp_range": [18, 28]},
            "critical_stage": "Flowering to Pod Fill",
            "action": "Spray Hexaconazole 5% EC @ 1 ml/L at first pustule",
        },
        {
            "name": "Girdle Beetle",
            "hindi": "गर्डल बीटल (चक्र भुंगा)",
            "type": "Pest",
            "icon": "🪲",
            "months": {1: 0, 2: 0, 3: 0, 4: 5, 5: 10, 6: 20, 7: 60, 8: 85, 9: 70, 10: 30, 11: 5, 12: 0},
            "triggers": {"humidity_above": 70, "temp_range": [25, 32]},
            "critical_stage": "Vegetative (30-45 DAS)",
            "action": "Spray Thiamethoxam 12.6% + Lambda-cyhalothrin 9.5% ZC @ 0.5 ml/L",
        },
        {
            "name": "Yellow Mosaic Virus",
            "hindi": "पीला मोज़ेक रोग",
            "type": "Viral",
            "icon": "🧬",
            "months": {1: 0, 2: 0, 3: 5, 4: 10, 5: 15, 6: 35, 7: 65, 8: 80, 9: 60, 10: 25, 11: 5, 12: 0},
            "triggers": {"humidity_above": 75, "temp_range": [28, 36]},
            "critical_stage": "Seedling to Flowering",
            "action": "Rogue infected plants; control whitefly vector with Imidacloprid",
        },
    ],
    "wheat": [
        {
            "name": "Yellow Rust",
            "hindi": "पीला रतुआ",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 70, 2: 85, 3: 60, 4: 20, 5: 5, 6: 0, 7: 0, 8: 0, 9: 0, 10: 5, 11: 25, 12: 50},
            "triggers": {"humidity_above": 70, "temp_range": [10, 20]},
            "critical_stage": "Tillering to Heading",
            "action": "Spray Propiconazole 25% EC @ 1 ml/L immediately on appearance",
        },
        {
            "name": "Aphids",
            "hindi": "माहू / चेंपा",
            "type": "Pest",
            "icon": "🐜",
            "months": {1: 50, 2: 80, 3: 85, 4: 40, 5: 5, 6: 0, 7: 0, 8: 0, 9: 0, 10: 5, 11: 15, 12: 30},
            "triggers": {"humidity_above": 60, "temp_range": [15, 25]},
            "critical_stage": "Ear Emergence to Grain Fill",
            "action": "Spray Dimethoate 30% EC @ 1.5 ml/L or release Coccinellid predators",
        },
        {
            "name": "Powdery Mildew",
            "hindi": "चूर्णी फफूंद",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 60, 2: 75, 3: 50, 4: 15, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 5, 11: 20, 12: 40},
            "triggers": {"humidity_above": 65, "temp_range": [15, 25]},
            "critical_stage": "Booting to Grain Fill",
            "action": "Spray Sulfur 80% WP @ 2.5 g/L or Azoxystrobin @ 1 ml/L",
        },
    ],
    "sugarcane": [
        {
            "name": "Early Shoot Borer",
            "hindi": "तना छेदक (अगेती)",
            "type": "Pest",
            "icon": "🐛",
            "months": {1: 10, 2: 25, 3: 55, 4: 80, 5: 85, 6: 60, 7: 30, 8: 15, 9: 10, 10: 10, 11: 10, 12: 10},
            "triggers": {"humidity_above": 60, "temp_range": [30, 40]},
            "critical_stage": "Germination to Tillering",
            "action": "Apply Chlorantraniliprole 0.4% GR in leaf whorl @ 7.5 kg/acre",
        },
        {
            "name": "Red Rot",
            "hindi": "लाल सड़न रोग",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 10, 2: 10, 3: 15, 4: 20, 5: 30, 6: 45, 7: 70, 8: 80, 9: 85, 10: 60, 11: 25, 12: 10},
            "triggers": {"humidity_above": 85, "temp_range": [25, 32]},
            "critical_stage": "Grand Growth to Maturity",
            "action": "Use disease-free setts; soak in Carbendazim 50% WP @ 1 g/L",
        },
        {
            "name": "Woolly Aphid",
            "hindi": "ऊनी माहू",
            "type": "Pest",
            "icon": "🐜",
            "months": {1: 5, 2: 10, 3: 15, 4: 20, 5: 25, 6: 35, 7: 55, 8: 70, 9: 75, 10: 55, 11: 25, 12: 10},
            "triggers": {"humidity_above": 75, "temp_range": [22, 30]},
            "critical_stage": "Vegetative to Grand Growth",
            "action": "Release Dipha aphidivora predator; spray Imidacloprid 17.8% SL @ 0.5 ml/L",
        },
    ],
    "tomato": [
        {
            "name": "Early Blight",
            "hindi": "अगेती झुलसा",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 40, 2: 50, 3: 60, 4: 35, 5: 15, 6: 25, 7: 50, 8: 65, 9: 70, 10: 55, 11: 45, 12: 35},
            "triggers": {"humidity_above": 75, "temp_range": [20, 30]},
            "critical_stage": "Flowering to Fruiting",
            "action": "Spray Mancozeb 75% WP @ 2.5 g/L every 10-12 days",
        },
        {
            "name": "Tomato Leaf Curl Virus",
            "hindi": "पत्ती मरोड़ रोग",
            "type": "Viral",
            "icon": "🧬",
            "months": {1: 20, 2: 25, 3: 40, 4: 55, 5: 65, 6: 50, 7: 40, 8: 55, 9: 70, 10: 75, 11: 45, 12: 25},
            "triggers": {"humidity_above": 65, "temp_range": [25, 38]},
            "critical_stage": "Seedling to Vegetative",
            "action": "Yellow sticky traps + Neem Oil 10000 ppm @ 3 ml/L weekly",
        },
        {
            "name": "Fruit Borer (Helicoverpa)",
            "hindi": "फल छेदक सुंडी",
            "type": "Pest",
            "icon": "🐛",
            "months": {1: 35, 2: 40, 3: 50, 4: 55, 5: 40, 6: 30, 7: 45, 8: 60, 9: 75, 10: 70, 11: 50, 12: 35},
            "triggers": {"humidity_above": 60, "temp_range": [22, 35]},
            "critical_stage": "Flowering to Harvest",
            "action": "Install pheromone traps; spray Emamectin Benzoate 5% SG @ 0.5 g/L",
        },
    ],
    "onion": [
        {
            "name": "Purple Blotch",
            "hindi": "बैंगनी धब्बा रोग",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 50, 2: 60, 3: 55, 4: 30, 5: 15, 6: 25, 7: 50, 8: 65, 9: 70, 10: 60, 11: 55, 12: 45},
            "triggers": {"humidity_above": 80, "temp_range": [20, 30]},
            "critical_stage": "Bulb Development",
            "action": "Spray Difenoconazole 25% EC @ 1 ml/L with sticker",
        },
        {
            "name": "Thrips",
            "hindi": "थ्रिप्स (रस चूसक)",
            "type": "Pest",
            "icon": "🦗",
            "months": {1: 55, 2: 70, 3: 85, 4: 80, 5: 60, 6: 30, 7: 25, 8: 35, 9: 50, 10: 60, 11: 55, 12: 45},
            "triggers": {"humidity_above": 50, "temp_range": [25, 38]},
            "critical_stage": "Vegetative to Bulb Initiation",
            "action": "Spray Fipronil 5% SC @ 2 ml/L or Spinetoram 11.7% SC @ 0.5 ml/L",
        },
    ],
    "grapes": [
        {
            "name": "Downy Mildew",
            "hindi": "डाउनी मिल्ड्यू",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 20, 2: 15, 3: 20, 4: 35, 5: 45, 6: 70, 7: 85, 8: 80, 9: 65, 10: 50, 11: 30, 12: 20},
            "triggers": {"humidity_above": 80, "temp_range": [18, 28]},
            "critical_stage": "Post-Pruning to Harvest",
            "action": "Spray Dimethomorph 50% WP @ 1 g/L before evening rains",
        },
        {
            "name": "Powdery Mildew",
            "hindi": "भुरी / चूर्णी फफूंद",
            "type": "Fungal",
            "icon": "🍄",
            "months": {1: 35, 2: 50, 3: 65, 4: 55, 5: 30, 6: 15, 7: 20, 8: 25, 9: 40, 10: 55, 11: 45, 12: 30},
            "triggers": {"humidity_above": 60, "temp_range": [20, 32]},
            "critical_stage": "Flowering to Berry Development",
            "action": "Spray Sulfur 80% WP @ 2 g/L or Myclobutanil 10% WP @ 0.5 g/L",
        },
    ],
}

MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def get_pest_calendar(crop_key: str, current_month: int = None, temperature: float = None, humidity: float = None):
    """
    Returns the full pest calendar for a crop with optional weather-based risk adjustment.
    """
    from datetime import date
    if current_month is None or not (1 <= current_month <= 12):
        current_month = date.today().month

    crop_clean = crop_key.strip().lower()
    pests = PEST_CALENDAR.get(crop_clean, [])

    if not pests:
        return {
            "crop": crop_clean,
            "found": False,
            "message": f"No pest data for '{crop_key}'. Supported: {', '.join(sorted(PEST_CALENDAR.keys()))}",
            "supported_crops": sorted(PEST_CALENDAR.keys()),
            "pests": [],
            "current_month": current_month,
            "month_name": MONTH_NAMES[current_month - 1],
        }

    result_pests = []
    for pest in pests:
        base_risk = pest["months"].get(current_month, 0)

        # Weather-based risk adjustment
        weather_boost = 0
        weather_factors = []
        triggers = pest.get("triggers", {})

        if humidity is not None and "humidity_above" in triggers:
            if humidity > triggers["humidity_above"]:
                weather_boost += 15
                weather_factors.append(f"Humidity {humidity}% exceeds threshold ({triggers['humidity_above']}%)")
            elif humidity > triggers["humidity_above"] - 10:
                weather_boost += 7
                weather_factors.append(f"Humidity {humidity}% approaching threshold ({triggers['humidity_above']}%)")

        if temperature is not None and "temp_range" in triggers:
            t_min, t_max = triggers["temp_range"]
            if t_min <= temperature <= t_max:
                weather_boost += 10
                weather_factors.append(f"Temperature {temperature}°C within pest-active range ({t_min}-{t_max}°C)")
            elif abs(temperature - t_min) < 3 or abs(temperature - t_max) < 3:
                weather_boost += 5

        adjusted_risk = min(100, base_risk + weather_boost)

        if adjusted_risk >= 70:
            risk_level = "critical"
        elif adjusted_risk >= 45:
            risk_level = "high"
        elif adjusted_risk >= 20:
            risk_level = "moderate"
        else:
            risk_level = "low"

        # Monthly heatmap data
        monthly_data = []
        for m in range(1, 13):
            r = pest["months"].get(m, 0)
            monthly_data.append({
                "month": m,
                "month_name": MONTH_NAMES[m - 1],
                "risk": r,
                "is_current": m == current_month,
            })

        result_pests.append({
            "name": pest["name"],
            "hindi": pest["hindi"],
            "type": pest["type"],
            "icon": pest["icon"],
            "base_risk": base_risk,
            "adjusted_risk": adjusted_risk,
            "risk_level": risk_level,
            "weather_boost": weather_boost,
            "weather_factors": weather_factors,
            "critical_stage": pest["critical_stage"],
            "action": pest["action"],
            "monthly_data": monthly_data,
        })

    # Sort by adjusted risk (most dangerous first)
    result_pests.sort(key=lambda p: p["adjusted_risk"], reverse=True)

    # Overall field risk
    max_risk = max(p["adjusted_risk"] for p in result_pests) if result_pests else 0
    if max_risk >= 70:
        overall_level = "critical"
    elif max_risk >= 45:
        overall_level = "high"
    elif max_risk >= 20:
        overall_level = "moderate"
    else:
        overall_level = "low"

    return {
        "crop": crop_clean.capitalize(),
        "found": True,
        "current_month": current_month,
        "month_name": MONTH_NAMES[current_month - 1],
        "overall_risk": max_risk,
        "overall_level": overall_level,
        "active_threats": sum(1 for p in result_pests if p["adjusted_risk"] >= 45),
        "pests": result_pests,
        "supported_crops": sorted(PEST_CALENDAR.keys()),
    }


def get_supported_crops():
    return sorted(PEST_CALENDAR.keys())
