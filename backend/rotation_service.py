"""
AgriSense AI — Advanced Crop Succession & Companion Intercropping Studio
Provides agronomic succession planning across seasons (Kharif -> Rabi -> Zaid),
calculates biological Land Equivalent Ratios (LER), Soil Nitrogen Credits,
and natural pest-barrier companion associations.
"""

from typing import Dict, Any, List

# ── Companion Intercropping Database with Land Equivalent Ratios (LER) ─────────
INTERCROPPING_PAIRS: List[Dict[str, Any]] = [
    {
        "main_crop": "Sugarcane",
        "companion_crop": "Chickpea / Onion / Potato",
        "row_ratio": "1 : 2 (1 Sugarcane row : 2 Intercrop rows)",
        "ler": 1.38,
        "yield_advantage_pct": 38,
        "nutrient_benefit": "Legume intercrop fixes ~45 kg N/ha in early cane tillering stage.",
        "pest_benefit": "Onion root exudates suppress soil-borne fungal pathogens and stem borer larvae.",
        "economic_note": "Generates cash income in 90-100 days while main sugarcane crop establishes canopy.",
    },
    {
        "main_crop": "Cotton",
        "companion_crop": "Pigeonpea / Green Gram (Moong)",
        "row_ratio": "4 : 1 (4 Cotton rows : 1 Pigeonpea row) or 1 : 1 Green Gram",
        "ler": 1.28,
        "yield_advantage_pct": 28,
        "nutrient_benefit": "Moong adds ~35 kg N/ha and serves as live organic mulch to suppress weeds.",
        "pest_benefit": "Pigeonpea border acts as a trap crop for Helicoverpa armigera (American bollworm).",
        "economic_note": "Buffers farmer against erratic monsoon dry spells and cotton market volatility.",
    },
    {
        "main_crop": "Maize",
        "companion_crop": "Cowpea / Soybean",
        "row_ratio": "2 : 2 (Paired row planting)",
        "ler": 1.32,
        "yield_advantage_pct": 32,
        "nutrient_benefit": "Legume nodules fix atmospheric nitrogen directly feeding high nitrogen feeder maize.",
        "pest_benefit": "Dense cowpea canopy shades out persistent weeds like Cyperus rotundus.",
        "economic_note": "High protein fodder for cattle alongside high starch maize grains.",
    },
    {
        "main_crop": "Tomato",
        "companion_crop": "African Marigold (झेंडू)",
        "row_ratio": "16 : 1 (1 Marigold row every 16 Tomato rows / border trap)",
        "ler": 1.22,
        "yield_advantage_pct": 22,
        "nutrient_benefit": "Improves organic matter and stimulates rhizosphere mycorrhizal activity.",
        "pest_benefit": "Alpha-terthienyl emitted by Marigold roots kills Root-Knot Nematodes (Meloidogyne spp.); flowers trap fruit borer moths.",
        "economic_note": "High festival market demand for marigold flowers during Dussehra & Diwali.",
    },
    {
        "main_crop": "Soybean",
        "companion_crop": "Pigeonpea (Tur)",
        "row_ratio": "4 : 2 (4 Soybean : 2 Pigeonpea)",
        "ler": 1.35,
        "yield_advantage_pct": 35,
        "nutrient_benefit": "Complementary root zones: shallow soybean roots (0-30 cm) and deep pigeonpea taproots (up to 1.5 m).",
        "pest_benefit": "Breaks monoculture fungal build-up and harbors beneficial ladybird beetles.",
        "economic_note": "Premier proven Kharif pulse cropping sequence recommended by MPKV & VNMKV.",
    },
    {
        "main_crop": "Sorghum (Jowar)",
        "companion_crop": "Soybean / Black Gram (Urad)",
        "row_ratio": "2 : 1",
        "ler": 1.25,
        "yield_advantage_pct": 25,
        "nutrient_benefit": "Urad supplies nitrogen and rapid ground cover to conserve soil moisture.",
        "pest_benefit": "Significantly reduces sorghum shoot fly and stem borer infestation.",
        "economic_note": "Ensures dual food grain and pulse security for dryland farming.",
    },
]

# ── 3-Season Multi-Year Succession Database ────────────────────────────────────
SUCCESSION_SYSTEMS: Dict[str, Dict[str, Any]] = {
    "soybean": {
        "kharif": "Soybean (Kharif)",
        "rabi": "Wheat or Chickpea (Rabi)",
        "zaid": "Moong or Fodder Maize (Summer / Zaid)",
        "soil_n_balance_kg_ha": "+40 kg N/ha (Net Nitrogen Positive)",
        "soil_health_score": 92,
        "break_cycle": "Breaks weed seed banks and prevents gram pod borer carry-over.",
        "water_footprint": "Moderate (fits well with canal or tubewell irrigation).",
        "recommendation": "Follow soybean with chickpea in medium soils, or wheat if assured irrigation is available in Rabi.",
    },
    "cotton": {
        "kharif": "Cotton (Kharif)",
        "rabi": "Summer Green Manure (Sunnhemp / Dhaincha) or Late Wheat",
        "zaid": "Short Fallow / Early Sowing Prep",
        "soil_n_balance_kg_ha": "+15 kg N/ha (With green manure incorporated)",
        "soil_health_score": 85,
        "break_cycle": "Essential to terminate cotton crop by January to break pink bollworm life cycle.",
        "water_footprint": "Moderate-High.",
        "recommendation": "Strictly avoid ratoon cotton. Incorporate biomass into soil before next kharif.",
    },
    "sugarcane": {
        "kharif": "Planted Cane -> Ratoon 1 -> Ratoon 2",
        "rabi": "Green Manure (Dhaincha) after ratoon eradication",
        "zaid": "Short duration Soybean / Vegetable break",
        "soil_n_balance_kg_ha": "-60 kg N/ha (Heavy nutrient consumer; requires replenishment)",
        "soil_health_score": 78,
        "break_cycle": "Breaks red rot and sugarcane root grub habitat.",
        "water_footprint": "High (requires drip scheduling).",
        "recommendation": "Never cultivate cane continuously beyond 2 ratoons without a legume break crop.",
    },
    "rice": {
        "kharif": "Rice / Paddy (Monsoon)",
        "rabi": "Chickpea / Mustard / Groundnut",
        "zaid": "Green Gram / Sesame",
        "soil_n_balance_kg_ha": "+25 kg N/ha",
        "soil_health_score": 88,
        "break_cycle": "Mustard taproot fractures hard puddled soil layer, improving subsoil drainage.",
        "water_footprint": "High in Kharif, Low-Moderate in Rabi.",
        "recommendation": "Direct seeded chickpea into standing rice stubble (Zero Tillage / Para Cropping).",
    },
    "onion": {
        "kharif": "Kharif Onion",
        "rabi": "Rabi Onion or Wheat",
        "zaid": "Groundnut or Cowpea",
        "soil_n_balance_kg_ha": "+30 kg N/ha",
        "soil_health_score": 90,
        "break_cycle": "Breaks thrips and purple blotch fungus buildup.",
        "water_footprint": "Moderate.",
        "recommendation": "Rotate alliums (onion/garlic) with legumes every second cycle to prevent basal rot.",
    },
}


def get_succession_plan(crop_name: str) -> Dict[str, Any]:
    """Retrieves agronomic 3-season crop cycle plan with soil health metrics."""
    c_clean = crop_name.strip().lower()
    for key, data in SUCCESSION_SYSTEMS.items():
        if key in c_clean or c_clean in key:
            return data
    # Generic agronomic default
    return {
        "kharif": f"{crop_name.capitalize()} (Kharif Season)",
        "rabi": "Chickpea / Bengal Gram (Rabi Legume Break)",
        "zaid": "Green Gram / Cowpea (Summer Soil Enrichment)",
        "soil_n_balance_kg_ha": "+30 kg N/ha",
        "soil_health_score": 88,
        "break_cycle": "Disrupts pest reproduction cycles and improves microbial biomass.",
        "water_footprint": "Optimized across seasonal rainfall.",
        "recommendation": "Adopt legume rotation to maintain cation exchange capacity and biological nitrogen fixation.",
    }


def get_intercrop_recommendations(main_crop: str = None) -> List[Dict[str, Any]]:
    """Returns companion intercropping options, optionally filtered by main crop."""
    if not main_crop:
        return INTERCROPPING_PAIRS
    c_clean = main_crop.strip().lower()
    matched = [
        pair for pair in INTERCROPPING_PAIRS
        if c_clean in pair["main_crop"].lower() or pair["main_crop"].lower() in c_clean
    ]
    return matched if matched else INTERCROPPING_PAIRS[:3]
