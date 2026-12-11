"""
AgriSense AI — Post-Harvest Storage, Spoilage Risk & Sell-vs-Hold Arbitrage Engine
Models safe storage duration, fungal/aflatoxin/sprouting spoilage risk from
grain moisture & ambient weather, and compares Sell-Now vs. Store-and-Sell economics.
"""

from typing import Dict, Any, List

STORAGE_PROFILES: Dict[str, Dict[str, Any]] = {
    "onion": {
        "name": "Onion (कांदा - Rabi/Kharif)",
        "category": "Perishable Bulb",
        "safe_moisture_pct": 12.0,
        "optimal_temp_c": 25.0,
        "optimal_rh_pct": 65.0,
        "max_safe_days_ambient": 90,
        "max_safe_days_improved": 160,
        "default_price_per_qtl": 2200,
        "storage_cost_per_qtl_month": 65,
        "monthly_shrinkage_pct": 3.5,
        "expected_gain_30d_pct": 14.0,
        "expected_gain_60d_pct": 28.0,
        "threats": [
            "Black Mold (Aspergillus niger) in high humidity (>75% RH)",
            "Premature sprouting when temperature drops below 15°C or fluctuates",
            "Neck rot from incomplete field curing",
        ],
        "protocol": [
            "Cure harvested bulbs in shade for 10–14 days until necks are tight and dry.",
            "Store in ventilated bamboo/wire-mesh Kanda Chawl (raised 30 cm off ground).",
            "Maintain 60–70% RH; avoid plastic bags which trap condensation.",
        ],
    },
    "soybean": {
        "name": "Soybean (सोयाबीन)",
        "category": "Oilseed",
        "safe_moisture_pct": 11.0,
        "optimal_temp_c": 20.0,
        "optimal_rh_pct": 55.0,
        "max_safe_days_ambient": 150,
        "max_safe_days_improved": 270,
        "default_price_per_qtl": 4680,
        "storage_cost_per_qtl_month": 45,
        "monthly_shrinkage_pct": 0.8,
        "expected_gain_30d_pct": 6.0,
        "expected_gain_60d_pct": 12.5,
        "threats": [
            "Rapid seed coat cracking and oil rancidity above 12.5% moisture",
            "Aflatoxin / fungal heating in unventilated gunny stacks",
            "Bruchid beetle infestation during monsoon humidity",
        ],
        "protocol": [
            "Sun-dry grain on tarpaulin to ≤11% moisture before bagging.",
            "Use triple-layer hermetic PICS bags or WDRA-registered godown stacks on wooden pallets.",
            "Keep 50 cm aisle gap from godown walls for air circulation.",
        ],
    },
    "wheat": {
        "name": "Wheat (गहू)",
        "category": "Cereal Grain",
        "safe_moisture_pct": 12.0,
        "optimal_temp_c": 22.0,
        "optimal_rh_pct": 55.0,
        "max_safe_days_ambient": 210,
        "max_safe_days_improved": 365,
        "default_price_per_qtl": 2450,
        "storage_cost_per_qtl_month": 35,
        "monthly_shrinkage_pct": 0.5,
        "expected_gain_30d_pct": 4.5,
        "expected_gain_60d_pct": 9.5,
        "threats": [
            "Khapra beetle (Trogoderma granarium) & Rice weevil",
            "Musty odor and gluten degradation if stored above 13% moisture",
        ],
        "protocol": [
            "Ensure moisture is ≤12% (teeth-bite test: grain cracks sharply).",
            "Mix dried neem leaves (1 kg per quintal) in farm-level metal bins (Pusa Bin).",
            "For commercial lots, use e-NWR (electronic Negotiable Warehouse Receipt) godowns.",
        ],
    },
    "gram": {
        "name": "Chickpea / Gram (हरभरा)",
        "category": "Pulse",
        "safe_moisture_pct": 10.5,
        "optimal_temp_c": 22.0,
        "optimal_rh_pct": 55.0,
        "max_safe_days_ambient": 180,
        "max_safe_days_improved": 330,
        "default_price_per_qtl": 5650,
        "storage_cost_per_qtl_month": 40,
        "monthly_shrinkage_pct": 0.6,
        "expected_gain_30d_pct": 5.5,
        "expected_gain_60d_pct": 11.0,
        "threats": [
            "Pulse beetle (Callosobruchus chinensis / Dhora) — can destroy 30% lot in 60 days",
            "Seed discoloration under damp floor contact",
        ],
        "protocol": [
            "Coat seed-purpose gram with food-grade mustard/castor oil (5 ml/kg) or store in hermetic bags.",
            "Clean and sun-dry old gunny bags before reuse to eliminate hidden insect eggs.",
        ],
    },
    "cotton": {
        "name": "Cotton / Kapas (कापूस)",
        "category": "Fiber",
        "safe_moisture_pct": 8.5,
        "optimal_temp_c": 25.0,
        "optimal_rh_pct": 55.0,
        "max_safe_days_ambient": 150,
        "max_safe_days_improved": 240,
        "default_price_per_qtl": 7350,
        "storage_cost_per_qtl_month": 55,
        "monthly_shrinkage_pct": 1.0,
        "expected_gain_30d_pct": 5.0,
        "expected_gain_60d_pct": 10.0,
        "threats": [
            "Yellow staining & fiber strength loss if picked with morning dew (>10% moisture)",
            "Spontaneous combustion risk in tightly pressed damp heaps",
        ],
        "protocol": [
            "Dry raw kapas in shade/sun for 1–2 days to bring moisture below 8.5%.",
            "Store in dry, elevated rooms away from sparks; separate clean first-picking from stained bolls.",
        ],
    },
    "potato": {
        "name": "Potato (बटाटा)",
        "category": "Cold-Chain Tuber",
        "safe_moisture_pct": 78.0,
        "optimal_temp_c": 4.0,
        "optimal_rh_pct": 90.0,
        "max_safe_days_ambient": 25,
        "max_safe_days_improved": 180,
        "default_price_per_qtl": 1800,
        "storage_cost_per_qtl_month": 110,
        "monthly_shrinkage_pct": 1.5,
        "expected_gain_30d_pct": 15.0,
        "expected_gain_60d_pct": 32.0,
        "threats": [
            "Soft rot (Erwinia) and greening under light exposure",
            "Rapid weight loss and sprouting above 12°C in ambient rooms",
        ],
        "protocol": [
            "Cure tubers for 10 days at 15–20°C in dark ventilated shed for skin suberization.",
            "Move to 2–4°C, 90% RH cold storage for long-term holding.",
        ],
    },
    "tomato": {
        "name": "Tomato (टोमॅटो)",
        "category": "Highly Perishable",
        "safe_moisture_pct": 92.0,
        "optimal_temp_c": 13.0,
        "optimal_rh_pct": 90.0,
        "max_safe_days_ambient": 5,
        "max_safe_days_improved": 18,
        "default_price_per_qtl": 1600,
        "storage_cost_per_qtl_month": 150,
        "monthly_shrinkage_pct": 12.0,
        "expected_gain_30d_pct": 0.0,
        "expected_gain_60d_pct": 0.0,
        "threats": [
            "Chilling injury if stored below 10°C",
            "Anthracnose & bacterial soft rot within 72 hours at >30°C",
        ],
        "protocol": [
            "Harvest at breaker/turning stage for distant mandi transport.",
            "Use perforated plastic crates (20 kg) instead of gunny sacks; sell immediately or pre-cool to 13°C.",
        ],
    },
}


def get_storage_meta() -> List[Dict[str, Any]]:
    """Return metadata for supported crops in the Storage Advisor."""
    return [
        {
            "key": k,
            "name": v["name"],
            "category": v["category"],
            "safe_moisture_pct": v["safe_moisture_pct"],
            "default_price_per_qtl": v["default_price_per_qtl"],
        }
        for k, v in STORAGE_PROFILES.items()
    ]


def analyze_storage_and_arbitrage(
    crop_key: str,
    quantity_quintals: float,
    moisture_pct: float,
    ambient_temp_c: float,
    ambient_rh_pct: float,
    current_price_per_qtl: float | None = None,
    storage_type: str = "ambient",
) -> Dict[str, Any]:
    """
    Calculates spoilage risk score, safe storage days, and Sell-Now vs. Hold-30d vs. Hold-60d financials.
    """
    c_clean = crop_key.strip().lower()
    profile = STORAGE_PROFILES.get(c_clean, STORAGE_PROFILES["soybean"])
    price_now = current_price_per_qtl if (current_price_per_qtl and current_price_per_qtl > 0) else profile["default_price_per_qtl"]

    # 1. Spoilage Risk Score (0-100)
    is_fresh_produce = profile["category"] in ("Highly Perishable", "Cold-Chain Tuber")
    moisture_excess = 0.0 if is_fresh_produce else max(0.0, moisture_pct - profile["safe_moisture_pct"])

    temp_excess = max(0.0, ambient_temp_c - profile["optimal_temp_c"])
    rh_excess = max(0.0, ambient_rh_pct - profile["optimal_rh_pct"])

    if storage_type == "improved":
        # Improved / cold / hermetic storage mitigates ambient temp & RH stress
        risk_score = 12 + (moisture_excess * 10.0) + (temp_excess * 0.6) + (rh_excess * 0.3)
    else:
        risk_score = 15 + (moisture_excess * 14.0) + (temp_excess * 1.6) + (rh_excess * 0.9)

    if c_clean == "tomato" and storage_type == "ambient":
        risk_score = max(risk_score, 72.0)

    risk_score = int(round(max(5.0, min(98.0, risk_score))))

    if risk_score >= 70:
        risk_level = "High"
    elif risk_score >= 40:
        risk_level = "Moderate"
    else:
        risk_level = "Low"

    # 2. Safe Storage Days
    base_days = profile["max_safe_days_improved"] if storage_type == "improved" else profile["max_safe_days_ambient"]
    penalty_factor = max(0.15, 1.0 - (risk_score / 125.0))
    safe_days = max(2, int(round(base_days * penalty_factor)))

    # 3. Sell Now vs. Hold Financial Arbitrage
    gross_now = round(quantity_quintals * price_now)

    def _simulate_hold(days: int, gain_pct: float) -> Dict[str, Any]:
        months = days / 30.0
        shrinkage_factor = max(0.70, 1.0 - ((profile["monthly_shrinkage_pct"] / 100.0) * months))
        if risk_score >= 70 and storage_type == "ambient":
            # Severe spoilage loss penalty if held under high risk
            shrinkage_factor *= 0.85

        effective_qtl = round(quantity_quintals * shrinkage_factor, 2)
        projected_price = round(price_now * (1.0 + (gain_pct / 100.0)))
        storage_cost = round(quantity_quintals * profile["storage_cost_per_qtl_month"] * months)
        net_revenue = round((effective_qtl * projected_price) - storage_cost)
        net_gain = net_revenue - gross_now
        feasible = safe_days >= days

        return {
            "days": days,
            "feasible": feasible,
            "effective_quintals": effective_qtl,
            "projected_price_per_qtl": projected_price,
            "storage_cost_inr": storage_cost,
            "net_revenue_inr": net_revenue,
            "net_gain_vs_sell_now_inr": net_gain,
        }

    hold_30 = _simulate_hold(30, profile["expected_gain_30d_pct"])
    hold_60 = _simulate_hold(60, profile["expected_gain_60d_pct"])

    # 4. Decision Recommendation
    if c_clean == "tomato" or not hold_30["feasible"] or risk_score >= 75:
        decision = "SELL_NOW"
        decision_title = "Sell Immediately at Best Nearby APMC"
        decision_reason = (
            f"High spoilage risk ({risk_score}/100) with only ~{safe_days} safe days. "
            "Dry grain to safe moisture or sell now to prevent quality discounting."
        )
    elif hold_60["feasible"] and hold_60["net_gain_vs_sell_now_inr"] > hold_30["net_gain_vs_sell_now_inr"] and hold_60["net_gain_vs_sell_now_inr"] > 0:
        decision = "HOLD_60_DAYS"
        decision_title = "Store for 60 Days (e-NWR / Improved Storage)"
        decision_reason = (
            f"Safe storage window is {safe_days} days. Storing 60 days yields an estimated "
            f"+₹{hold_60['net_gain_vs_sell_now_inr']:,} net profit over selling today."
        )
    elif hold_30["feasible"] and hold_30["net_gain_vs_sell_now_inr"] > 0:
        decision = "HOLD_30_DAYS"
        decision_title = "Hold for 30 Days to Capture Price Recovery"
        decision_reason = (
            f"Storing for 30 days is safe ({safe_days} days capacity) and projects "
            f"+₹{hold_30['net_gain_vs_sell_now_inr']:,} net gain after storage rent."
        )
    else:
        decision = "SELL_NOW"
        decision_title = "Sell Now — Storage Cost Outweighs Gain"
        decision_reason = "Current market price already offers strong value compared to storage and shrinkage costs."

    return {
        "crop": profile["name"],
        "category": profile["category"],
        "storage_type": "Improved / Cold / Hermetic" if storage_type == "improved" else "Ambient Farm Shed",
        "spoilage_risk_score": risk_score,
        "spoilage_risk_level": risk_level,
        "safe_storage_days": safe_days,
        "safe_moisture_target_pct": profile["safe_moisture_pct"],
        "moisture_status": "Safe" if is_fresh_produce or moisture_pct <= profile["safe_moisture_pct"] else f"Excess (+{round(moisture_pct - profile['safe_moisture_pct'], 1)}% — Dry before storing)",
        "decision": decision,
        "decision_title": decision_title,
        "decision_reason": decision_reason,
        "sell_now_revenue_inr": gross_now,
        "scenarios": [hold_30, hold_60],
        "threats": profile["threats"],
        "protocol": profile["protocol"],
    }
