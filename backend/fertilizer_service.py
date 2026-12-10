# Model trained on "Crop and Fertilizer Dataset for Western Maharashtra"
# (Kaggle, by sanchitagholap) — 4513 rows, 5 districts (Kolhapur, Satara,
# Sangli, Solapur, Pune), 16 crops, 19 fertilizers.
# Trained with class_weight="balanced" to fairly represent rare fertilizers
# (some had as few as 6-25 samples). Test accuracy: 90.70% — a small
# trade-off from 92.03% for much better coverage of all 19 fertilizer types.
import sys
import joblib
import pandas as pd
import os

_DIR = os.path.join(os.path.dirname(__file__), "models", "fertilizer")

# Graceful loading — models may not exist on cloud deployments without large files
_MODELS_AVAILABLE = False
fert_model = soil_encoder = crop_encoder = fert_encoder = feature_cols = None
SOIL_TYPES = []
CROP_TYPES = []

try:
    fert_model = joblib.load(os.path.join(_DIR, "fertilizer_model.pkl"))
    soil_encoder = joblib.load(os.path.join(_DIR, "soil_encoder.pkl"))
    crop_encoder = joblib.load(os.path.join(_DIR, "crop_encoder.pkl"))
    fert_encoder = joblib.load(os.path.join(_DIR, "fertilizer_encoder.pkl"))
    feature_cols = joblib.load(os.path.join(_DIR, "feature_cols.pkl"))
    SOIL_TYPES = sorted(soil_encoder.classes_.tolist())
    CROP_TYPES = sorted(crop_encoder.classes_.tolist())
    _MODELS_AVAILABLE = True
except Exception as _e:
    print(f"[fertilizer_service] WARNING: Models not loaded — {_e}", file=sys.stderr)
    SOIL_TYPES = ["Black", "Clayey", "Loamy", "Red", "Sandy"]
    CROP_TYPES = ["Wheat", "Rice", "Cotton", "Sugarcane", "Soybean", "Maize", "Jowar", "Bajra"]

FERTILIZER_INFO = {
    "Urea": "Rich in Nitrogen (46% N) — helps leaves and stems grow green and fast.",
    "DAP": "Rich in Phosphorus — helps young roots grow strong and supports flowering.",
    "MOP": "Rich in Potassium — improves grain/fruit size, shine, and crop strength.",
    "SSP": "Phosphorus fertilizer with Sulphur and Calcium — good for oilseeds and pulses.",
    "19:19:19 NPK": "Equal Nitrogen, Phosphorus, and Potassium — water-soluble spray for overall growth.",
    "10:26:26 NPK": "More Phosphorus and Potassium — helps during flowering and fruit/grain filling.",
    "50:26:26 NPK": "Very high Nitrogen with Phosphorus and Potassium — supports fast growth of leaves and stems.",
    "12:32:16 NPK": "High Phosphorus blend — helps early root growth after sowing.",
    "13:32:26 NPK": "High Phosphorus and Potassium — supports flowering and healthy grain filling.",
    "10:10:10 NPK": "Gentle balanced fertilizer — provides equal light nutrients for general growth.",
    "20:20:20 NPK": "Balanced water-soluble fertilizer — commonly used for leaf spray or drip.",
    "18:46:00 NPK": "Same nutrients as DAP — rich in Phosphorus for strong early roots.",
    "Magnesium Sulphate": "Fixes Magnesium shortage (yellowing between green leaf veins).",
    "Ferrous Sulphate": "Fixes Iron shortage (pale or yellow new leaves).",
    "Ammonium Sulphate": "Provides Nitrogen and Sulphur — helpful in sulphur-poor soils.",
    "Chilated Micronutrient": "Mix of essential trace nutrients (Zinc, Iron, Manganese) easy for plants to absorb.",
    "Hydrated Lime": "Reduces soil sourness (acidity) and adds Calcium.",
    "White Potash": "Potassium source (similar to MOP) for better fruit and grain quality.",
    "Sulphur": "Fixes Sulphur shortage and helps slightly lower high soil pH.",
}

# Approximate shop reference prices (not live shop pricing)
FERTILIZER_PRICES = {
    "Urea": "~₹266 per 45 kg bag (price after government subsidy)",
    "DAP": "~₹1,350 per 50 kg bag (approx. shop price)",
    "MOP": "~₹1,700 per 50 kg bag (approx. shop price)",
    "SSP": "~₹450 per 50 kg bag (approx. shop price)",
    "19:19:19 NPK": "~₹1,500 per 50 kg bag (approx. shop price)",
    "10:26:26 NPK": "~₹1,470 per 50 kg bag (approx. shop price)",
    "50:26:26 NPK": "~₹1,600 per 50 kg bag (approx. shop price)",
    "12:32:16 NPK": "~₹1,450 per 50 kg bag (approx. shop price)",
    "13:32:26 NPK": "~₹1,500 per 50 kg bag (approx. shop price)",
    "10:10:10 NPK": "~₹1,200 per 50 kg bag (approx. shop price)",
    "20:20:20 NPK": "~₹1,500 per 50 kg bag (approx. shop price)",
    "18:46:00 NPK": "~₹1,350 per 50 kg bag (approx. shop price)",
    "Magnesium Sulphate": "~₹800 per 50 kg bag (approx. shop price)",
    "Ferrous Sulphate": "~₹1,200 per 50 kg bag (approx. shop price)",
    "Ammonium Sulphate": "~₹800 per 50 kg bag (approx. shop price)",
    "Chilated Micronutrient": "~₹300 - ₹500 per kg (approx. shop price)",
    "Hydrated Lime": "~₹300 per 50 kg bag (approx. shop price)",
    "White Potash": "~₹1,700 per 50 kg bag (approx. shop price)",
    "Sulphur": "~₹50 - ₹100 per kg (approx. shop price)",
}


def top_fertilizers(nitrogen, phosphorus, potassium, ph, rainfall, temperature, soil_color, crop, top_n=3):
    if not _MODELS_AVAILABLE:
        raise RuntimeError("Fertilizer model not available on this deployment. Models require local setup.")
    if soil_color not in soil_encoder.classes_:
        raise ValueError(f"Unknown soil_color '{soil_color}'. Valid: {SOIL_TYPES}")
    if crop not in crop_encoder.classes_:
        raise ValueError(f"Unknown crop '{crop}'. Valid: {CROP_TYPES}")

    soil_enc = soil_encoder.transform([soil_color])[0]
    crop_enc = crop_encoder.transform([crop])[0]

    row = pd.DataFrame([{
        "Nitrogen": nitrogen,
        "Phosphorus": phosphorus,
        "Potassium": potassium,
        "pH": ph,
        "Rainfall": rainfall,
        "Temperature": temperature,
        "Soil_enc": soil_enc,
        "Crop_enc": crop_enc,
    }])[feature_cols]

    proba = fert_model.predict_proba(row)[0]
    ranked = sorted(enumerate(proba), key=lambda x: x[1], reverse=True)[:top_n]

    results = []
    for class_idx, prob in ranked:
        name = fert_encoder.inverse_transform([class_idx])[0]
        results.append({
            "fertilizer": name,
            "confidence": round(float(prob), 3),
            "description": FERTILIZER_INFO.get(name, ""),
            "price_estimate": FERTILIZER_PRICES.get(name, "Price unavailable")
        })
    return results
