"""
AgriSense AI — Agri-Carbon Credit & Soil Sustainability Estimator
Quantifies greenhouse gas sequestration & emission reductions (tCO2e/yr)
from regenerative farming practices (no-till, drip irrigation, mulching,
legume rotation, organic inputs, agroforestry) and estimates Indian Carbon
Market revenue potential.
"""

from typing import Dict, Any, List


PRACTICE_WEIGHTS = {
    "zero_tillage": {
        "label": "Zero / Minimum Tillage (Conservation Tillage)",
        "tco2e_per_acre_yr": 0.48,
        "soc_gain_pct_yr": 0.04,
        "diesel_saved_l_acre": 18.0,
        "detail": "Prevents soil organic matter oxidation and saves tractor diesel passes.",
    },
    "drip_irrigation": {
        "label": "Drip / Micro-Irrigation",
        "tco2e_per_acre_yr": 0.35,
        "soc_gain_pct_yr": 0.01,
        "diesel_saved_l_acre": 12.0,
        "detail": "Cuts groundwater pumping energy by ~45% and lowers nitrous oxide (N2O) emissions.",
    },
    "no_stubble_burning": {
        "label": "Residue Mulching (Zero Stubble Burning)",
        "tco2e_per_acre_yr": 0.92,
        "soc_gain_pct_yr": 0.06,
        "diesel_saved_l_acre": 0.0,
        "detail": "Incorporating crop residue avoids CH4/N2O smoke emissions and builds humus.",
    },
    "organic_compost": {
        "label": "Organic Compost / Bio-Fertilizer Substitution",
        "tco2e_per_acre_yr": 0.42,
        "soc_gain_pct_yr": 0.05,
        "diesel_saved_l_acre": 0.0,
        "detail": "Replaces synthetic urea manufacturing footprint and boosts soil microbial carbon.",
    },
    "legume_rotation": {
        "label": "Legume Crop Rotation / Intercropping",
        "tco2e_per_acre_yr": 0.30,
        "soc_gain_pct_yr": 0.03,
        "diesel_saved_l_acre": 0.0,
        "detail": "Biological nitrogen fixation reduces synthetic N fertilizer demand by 25–40 kg/ha.",
    },
}

CARBON_PRICE_CONSERVATIVE_INR = 1200  # ₹1,200 per tCO2e (Indian VCM baseline)
CARBON_PRICE_PREMIUM_INR = 2100       # ₹2,100 per tCO2e (Verified regenerative / agroforestry)


def calculate_carbon_credits(
    area_acres: float = 3.0,
    zero_tillage: bool = True,
    drip_irrigation: bool = True,
    no_stubble_burning: bool = True,
    organic_compost: bool = False,
    legume_rotation: bool = True,
    boundary_trees: int = 20,
    current_soc_pct: float = 0.45,
) -> Dict[str, Any]:
    """
    Calculates total tCO2e sequestered/avoided per year, credit earnings in INR,
    5-year Soil Organic Carbon (SOC) projection, and sustainability score.
    """
    area = max(0.1, float(area_acres))
    trees = max(0, int(boundary_trees))

    active_flags = {
        "zero_tillage": zero_tillage,
        "drip_irrigation": drip_irrigation,
        "no_stubble_burning": no_stubble_burning,
        "organic_compost": organic_compost,
        "legume_rotation": legume_rotation,
    }

    breakdown: List[Dict[str, Any]] = []
    total_tco2e = 0.0
    total_soc_gain_yr = 0.0
    total_diesel_saved = 0.0
    active_count = 0

    for key, meta in PRACTICE_WEIGHTS.items():
        enabled = active_flags[key]
        if enabled:
            active_count += 1
            co2 = round(meta["tco2e_per_acre_yr"] * area, 2)
            soc_g = meta["soc_gain_pct_yr"]
            diesel = round(meta["diesel_saved_l_acre"] * area, 1)
        else:
            co2 = 0.0
            soc_g = 0.0
            diesel = 0.0

        total_tco2e += co2
        total_soc_gain_yr += soc_g
        total_diesel_saved += diesel

        breakdown.append({
            "key": key,
            "practice": meta["label"],
            "enabled": enabled,
            "tco2e_yr": co2,
            "potential_tco2e_yr": round(meta["tco2e_per_acre_yr"] * area, 2),
            "detail": meta["detail"],
        })

    # Boundary Agroforestry: ~21 kg CO2 = 0.021 tCO2e per mature/growing farm tree per year
    tree_tco2e = round(trees * 0.021, 2)
    total_tco2e = round(total_tco2e + tree_tco2e, 2)
    breakdown.append({
        "key": "agroforestry",
        "practice": f"Farm Boundary Agroforestry ({trees} trees)",
        "enabled": trees > 0,
        "tco2e_yr": tree_tco2e,
        "potential_tco2e_yr": round(max(trees, 25) * 0.021, 2),
        "detail": "Bund plantation (Neem, Teak, Subabul, Drumstick) sequesters woody biomass & shields wind.",
    })

    # Financial value
    est_value_conservative = round(total_tco2e * CARBON_PRICE_CONSERVATIVE_INR)
    est_value_premium = round(total_tco2e * CARBON_PRICE_PREMIUM_INR)

    # Sustainability Score (0-100)
    tree_bonus = min(15, int((trees / max(area * 10, 1)) * 15))
    score = min(100, int((active_count / len(PRACTICE_WEIGHTS)) * 85) + tree_bonus)

    if score >= 85:
        grade = "A+"
        tier = "Regenerative Pioneer"
    elif score >= 65:
        grade = "A"
        tier = "Climate-Smart Farm"
    elif score >= 45:
        grade = "B"
        tier = "Transitioning Farm"
    else:
        grade = "C"
        tier = "Conventional Baseline"

    # 5-Year Soil Organic Carbon (SOC %) Trajectory
    soc_projection = []
    soc = round(current_soc_pct, 2)
    for yr in range(0, 6):
        soc_projection.append({
            "year": f"Year {yr}",
            "soc_pct": round(min(1.5, soc + (total_soc_gain_yr * yr)), 2),
        })

    # Next best action for improvement
    missing = [b for b in breakdown if not b["enabled"]]
    if missing:
        top_missing = max(missing, key=lambda x: x["potential_tco2e_yr"])
        next_step = f"Adopt '{top_missing['practice']}' to unlock +{top_missing['potential_tco2e_yr']} tCO2e/year (~+₹{round(top_missing['potential_tco2e_yr'] * CARBON_PRICE_CONSERVATIVE_INR):,}/yr)."
    else:
        next_step = "All core regenerative practices active! Register your plot with an FPO / carbon aggregator (e.g., Varaha / Boomitra) for MRV verification."

    return {
        "area_acres": area,
        "total_tco2e_yr": total_tco2e,
        "credits_earned": total_tco2e,
        "estimated_value_min_inr": est_value_conservative,
        "estimated_value_max_inr": est_value_premium,
        "sustainability_score": score,
        "grade": grade,
        "tier": tier,
        "diesel_saved_litres_yr": round(total_diesel_saved, 1),
        "equivalent_cars_offset": round(total_tco2e / 4.6, 2),
        "soc_projection": soc_projection,
        "breakdown": breakdown,
        "next_recommendation": next_step,
    }
