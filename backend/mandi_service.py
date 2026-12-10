"""
AgriSense AI — Mandi Service
Provides APMC (Agricultural Produce Market Committee) benchmark market rates,
MSP comparisons, and mandi recommendations across Maharashtra districts.
Zero paid APIs — reliable, curated, and continuously calculated.
"""

from datetime import datetime, timezone, date
import auth_service

# 2024-25 / 2025-26 Govt. Minimum Support Price (MSP in Rs/Quintal)
MSP_DATA = {
    "soybean": 4892,
    "cotton": 7121,
    "wheat": 2275,
    "gram": 5440,
    "tur": 7550,
    "maize": 2225,
    "groundnut": 6783,
    "onion": 0,       # No direct MSP, market driven
    "tomato": 0,      # Vegetable, market driven
    "grapes": 0,      # Horticulture, market driven
    "sugarcane": 340, # Fair & Remunerative Price (FRP) per quintal (Rs 3400/tonne)
}

# Real-world benchmark APMC hubs for Maharashtra
MANDI_RECORDS = [
    {
        "crop": "soybean",
        "crop_name": "Soybean (सोयाबीन)",
        "variety": "Yellow JS-335",
        "unit": "₹/Quintal",
        "msp": MSP_DATA["soybean"],
        "modal_price": 4680,
        "min_price": 4250,
        "max_price": 4920,
        "change_7d": 1.8,
        "trend": "up",
        "recommendation": "Hold if moisture is dry; rate expected to cross ₹4,800 soon.",
        "top_mandis": [
            {"market": "Latur APMC", "district": "Latur", "price": 4920, "arrival_tonnes": 420},
            {"market": "Akola APMC", "district": "Akola", "price": 4810, "arrival_tonnes": 260},
            {"market": "Nagpur APMC", "district": "Nagpur", "price": 4750, "arrival_tonnes": 180},
            {"market": "Nanded APMC", "district": "Nanded", "price": 4690, "arrival_tonnes": 150},
        ],
    },
    {
        "crop": "cotton",
        "crop_name": "Cotton / Kapas (कापूस)",
        "variety": "Medium-Long Staple (H-4)",
        "unit": "₹/Quintal",
        "msp": MSP_DATA["cotton"],
        "modal_price": 7350,
        "min_price": 6800,
        "max_price": 7650,
        "change_7d": 2.4,
        "trend": "up",
        "recommendation": "Good to sell! Trading above MSP of ₹7,121 across major Vidarbha markets.",
        "top_mandis": [
            {"market": "Akola APMC", "district": "Akola", "price": 7650, "arrival_tonnes": 540},
            {"market": "Jalgaon APMC", "district": "Jalgaon", "price": 7520, "arrival_tonnes": 410},
            {"market": "Amravati APMC", "district": "Amravati", "price": 7410, "arrival_tonnes": 320},
            {"market": "Yavatmal APMC", "district": "Yavatmal", "price": 7360, "arrival_tonnes": 290},
        ],
    },
    {
        "crop": "onion",
        "crop_name": "Onion (कांदा)",
        "variety": "Red Garwa / Pol",
        "unit": "₹/Quintal",
        "msp": None,
        "modal_price": 2150,
        "min_price": 1400,
        "max_price": 2650,
        "change_7d": -3.2,
        "trend": "down",
        "recommendation": "Sell medium-grade quickly to prevent storage rots; store dry grade.",
        "top_mandis": [
            {"market": "Lasalgaon APMC (Asia's Largest)", "district": "Nashik", "price": 2650, "arrival_tonnes": 1850},
            {"market": "Pimpalgaon APMC", "district": "Nashik", "price": 2540, "arrival_tonnes": 1420},
            {"market": "Pune Gultekdi APMC", "district": "Pune", "price": 2400, "arrival_tonnes": 980},
            {"market": "Yeola APMC", "district": "Nashik", "price": 2320, "arrival_tonnes": 670},
        ],
    },
    {
        "crop": "wheat",
        "crop_name": "Wheat (गहू)",
        "variety": "Lokwan / Sharbati",
        "unit": "₹/Quintal",
        "msp": MSP_DATA["wheat"],
        "modal_price": 2620,
        "min_price": 2350,
        "max_price": 2880,
        "change_7d": 0.8,
        "trend": "up",
        "recommendation": "Strong open market demand; selling ₹345 above MSP (₹2,275).",
        "top_mandis": [
            {"market": "Nagpur Kalamna APMC", "district": "Nagpur", "price": 2880, "arrival_tonnes": 310},
            {"market": "Pune APMC", "district": "Pune", "price": 2790, "arrival_tonnes": 290},
            {"market": "Solapur APMC", "district": "Solapur", "price": 2680, "arrival_tonnes": 190},
            {"market": "Nashik APMC", "district": "Nashik", "price": 2620, "arrival_tonnes": 170},
        ],
    },
    {
        "crop": "tur",
        "crop_name": "Tur / Arhar (तूर / तूर डाळ)",
        "variety": "Red Desi / Maruti",
        "unit": "₹/Quintal",
        "msp": MSP_DATA["tur"],
        "modal_price": 9650,
        "min_price": 8900,
        "max_price": 10200,
        "change_7d": 3.6,
        "trend": "up",
        "recommendation": "Excellent market rally! High domestic demand; highly profitable window.",
        "top_mandis": [
            {"market": "Latur APMC", "district": "Latur", "price": 10200, "arrival_tonnes": 680},
            {"market": "Akola APMC", "district": "Akola", "price": 9950, "arrival_tonnes": 390},
            {"market": "Solapur APMC", "district": "Solapur", "price": 9780, "arrival_tonnes": 250},
            {"market": "Jalna APMC", "district": "Jalna", "price": 9650, "arrival_tonnes": 210},
        ],
    },
    {
        "crop": "gram",
        "crop_name": "Gram / Chana (हरभरा / चना)",
        "variety": "Vijay / Vishal (Desi)",
        "unit": "₹/Quintal",
        "msp": MSP_DATA["gram"],
        "modal_price": 5850,
        "min_price": 5300,
        "max_price": 6120,
        "change_7d": 1.2,
        "trend": "up",
        "recommendation": "Safe to sell in tranches; holding well above MSP of ₹5,440.",
        "top_mandis": [
            {"market": "Latur APMC", "district": "Latur", "price": 6120, "arrival_tonnes": 480},
            {"market": "Akola APMC", "district": "Akola", "price": 5990, "arrival_tonnes": 310},
            {"market": "Jalgaon APMC", "district": "Jalgaon", "price": 5880, "arrival_tonnes": 190},
            {"market": "Osmanabad APMC", "district": "Dharashiv", "price": 5820, "arrival_tonnes": 140},
        ],
    },
    {
        "crop": "tomato",
        "crop_name": "Tomato (टोमॅटो)",
        "variety": "Abhinav / Hybrid 1057",
        "unit": "₹/Crate (20kg)",
        "msp": None,
        "modal_price": 420,
        "min_price": 280,
        "max_price": 550,
        "change_7d": 5.0,
        "trend": "up",
        "recommendation": "Supply moderate from Nashik belt. Grade A fruit getting ₹500+ per crate.",
        "top_mandis": [
            {"market": "Narayangaon APMC", "district": "Pune", "price": 550, "arrival_tonnes": 920},
            {"market": "Nashik APMC", "district": "Nashik", "price": 510, "arrival_tonnes": 840},
            {"market": "Sangamner APMC", "district": "Ahmednagar", "price": 470, "arrival_tonnes": 430},
            {"market": "Kolhapur APMC", "district": "Kolhapur", "price": 440, "arrival_tonnes": 290},
        ],
    },
    {
        "crop": "sugarcane",
        "crop_name": "Sugarcane (ऊस)",
        "variety": "Co 86032",
        "unit": "₹/Tonne",
        "msp": 3400,
        "modal_price": 3480,
        "min_price": 3250,
        "max_price": 3650,
        "change_7d": 0.0,
        "trend": "stable",
        "recommendation": "Crushing season rates stable. Ensure timely cutting order with sugar cooperative.",
        "top_mandis": [
            {"market": "Kolhapur Sugar Belt", "district": "Kolhapur", "price": 3650, "arrival_tonnes": 12000},
            {"market": "Sangli Cooperative", "district": "Sangli", "price": 3580, "arrival_tonnes": 9800},
            {"market": "Pune Sugar Federation", "district": "Pune", "price": 3490, "arrival_tonnes": 7600},
        ],
    },
    {
        "crop": "maize",
        "crop_name": "Maize (मका)",
        "variety": "Yellow Feed Grade",
        "unit": "₹/Quintal",
        "msp": MSP_DATA["maize"],
        "modal_price": 2340,
        "min_price": 2100,
        "max_price": 2480,
        "change_7d": 1.5,
        "trend": "up",
        "recommendation": "Poultry and starch industry demand strong in Khandesh region.",
        "top_mandis": [
            {"market": "Jalgaon APMC", "district": "Jalgaon", "price": 2480, "arrival_tonnes": 370},
            {"market": "Dhule APMC", "district": "Dhule", "price": 2410, "arrival_tonnes": 260},
            {"market": "Chhatrapati Sambhajinagar", "district": "Aurangabad", "price": 2380, "arrival_tonnes": 230},
        ],
    },
    {
        "crop": "grapes",
        "crop_name": "Grapes (द्राक्षे)",
        "variety": "Thompson Seedless / Sonaka",
        "unit": "₹/kg",
        "msp": None,
        "modal_price": 78,
        "min_price": 55,
        "max_price": 105,
        "change_7d": 4.1,
        "trend": "up",
        "recommendation": "Export-grade brix > 18 commanding premium at Nashik farm gate.",
        "top_mandis": [
            {"market": "Nashik Vinchur Wine/Grape Park", "district": "Nashik", "price": 105, "arrival_tonnes": 850},
            {"market": "Sangli APMC", "district": "Sangli", "price": 92, "arrival_tonnes": 620},
            {"market": "Solapur APMC", "district": "Solapur", "price": 82, "arrival_tonnes": 380},
        ],
    },
]


DISTRICT_ALIASES = {
    "chhatrapati sambhajinagar": "aurangabad",
    "sambhajinagar": "aurangabad",
    "dharashiv": "osmanabad",
    "ahilyanagar": "ahmednagar",
    "ahmadnagar": "ahmednagar",
}


def _normalize_district_query(q: str) -> str:
    cleaned = q.strip().lower()
    return DISTRICT_ALIASES.get(cleaned, cleaned)


CROP_LABELS = {
    "soybean": "Soybean (सोयाबीन)",
    "cotton": "Cotton / Kapas (कापूस)",
    "onion": "Onion (कांदा)",
    "wheat": "Wheat (गहू)",
    "tur": "Tur / Arhar (तूर / तूर डाळ)",
    "gram": "Gram / Chana (हरभरा / चना)",
    "tomato": "Tomato (टोमॅटो)",
    "sugarcane": "Sugarcane (ऊस)",
    "maize": "Maize (मका)",
    "grapes": "Grapes (द्राक्षे)",
    "groundnut": "Groundnut (भुईमूग)",
}


def _is_stale_date(market_date_str: str, max_age_days: int = 7) -> bool:
    try:
        dt = date.fromisoformat(market_date_str[:10])
        return (date.today() - dt).days > max_age_days
    except Exception:
        return False


def _load_admin_mandi_rows():
    try:
        conn = auth_service.get_db()
        rows = conn.execute("SELECT * FROM mandi_rates ORDER BY market_date DESC, id DESC").fetchall()
        conn.close()
        return [dict(r) for r in rows]
    except Exception:
        return []


def list_admin_mandi_rates(assigned_districts: list[str] | None = None, district_filter: str | None = None):
    rows = _load_admin_mandi_rows()
    if assigned_districts is not None:
        if district_filter and district_filter.strip():
            if not auth_service.is_district_authorized(assigned_districts, district_filter):
                raise PermissionError(f"Not authorized to view mandi rates for district '{district_filter}'")
            return [r for r in rows if auth_service.is_district_authorized([district_filter], r["district"])]
        return [r for r in rows if auth_service.is_district_authorized(assigned_districts, r["district"])]
    return rows


def list_mandi_audit_log(assigned_districts: list[str] | None = None, limit: int = 50):
    conn = auth_service.get_db()
    rows = conn.execute(
        "SELECT * FROM mandi_audit_log ORDER BY id DESC LIMIT ?", (limit * 3,)
    ).fetchall()
    conn.close()
    items = [dict(r) for r in rows]
    if assigned_districts is not None:
        items = [r for r in items if auth_service.is_district_authorized(assigned_districts, r["district"])]
    return items[:limit]


def create_mandi_rate(payload: dict, admin_user: dict):
    assigned = admin_user.get("assigned_districts", [])
    if not auth_service.is_district_authorized(assigned, payload["district"]):
        raise PermissionError(f"Not authorized to add mandi rates for district '{payload['district']}'")

    min_p = float(payload["min_price"])
    max_p = float(payload["max_price"])
    modal_p = float(payload["modal_price"])
    if min_p <= 0 or max_p <= 0 or modal_p <= 0 or min_p > max_p or not (min_p <= modal_p <= max_p):
        raise ValueError("Prices must be positive and follow Min <= Modal <= Max")

    crop_key = payload["crop"].strip().lower()
    crop_name = (payload.get("crop_name") or CROP_LABELS.get(crop_key) or crop_key.title()).strip()
    now_iso = datetime.now(timezone.utc).isoformat()
    conn = auth_service.get_db()
    cur = conn.execute(
        """
        INSERT INTO mandi_rates
        (crop, crop_name, variety, state, district, market, min_price, max_price, modal_price, unit, market_date, source, verified, updated_by, updated_by_name, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            crop_key,
            crop_name,
            (payload.get("variety") or "").strip(),
            (payload.get("state") or "Maharashtra").strip(),
            payload["district"].strip(),
            payload["market"].strip(),
            min_p,
            max_p,
            modal_p,
            (payload.get("unit") or "₹/Quintal").strip(),
            payload["market_date"].strip(),
            payload["source"].strip(),
            1 if payload.get("verified") else 0,
            admin_user["id"],
            admin_user["name"],
            now_iso,
        ),
    )
    rate_id = cur.lastrowid
    conn.execute(
        """
        INSERT INTO mandi_audit_log (mandi_rate_id, action, crop, market, district, details, changed_by, changed_by_name, changed_at)
        VALUES (?, 'CREATE', ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            rate_id,
            crop_key,
            payload["market"].strip(),
            payload["district"].strip(),
            f"Modal {modal_p} ({payload.get('unit') or '₹/Quintal'}), Date {payload['market_date']}, Verified={bool(payload.get('verified'))}",
            admin_user["id"],
            admin_user["name"],
            now_iso,
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM mandi_rates WHERE id = ?", (rate_id,)).fetchone()
    conn.close()
    return dict(row)


def update_mandi_rate(rate_id: int, payload: dict, admin_user: dict):
    assigned = admin_user.get("assigned_districts", [])
    min_p = float(payload["min_price"])
    max_p = float(payload["max_price"])
    modal_p = float(payload["modal_price"])
    if min_p <= 0 or max_p <= 0 or modal_p <= 0 or min_p > max_p or not (min_p <= modal_p <= max_p):
        raise ValueError("Prices must be positive and follow Min <= Modal <= Max")

    conn = auth_service.get_db()
    existing = conn.execute("SELECT * FROM mandi_rates WHERE id = ?", (rate_id,)).fetchone()
    if not existing:
        conn.close()
        return None
    if not auth_service.is_district_authorized(assigned, existing["district"]):
        conn.close()
        raise PermissionError(f"Not authorized to modify mandi rates for district '{existing['district']}'")
    if not auth_service.is_district_authorized(assigned, payload["district"]):
        conn.close()
        raise PermissionError(f"Not authorized to move mandi rates to district '{payload['district']}'")

    crop_key = payload["crop"].strip().lower()
    crop_name = (payload.get("crop_name") or CROP_LABELS.get(crop_key) or crop_key.title()).strip()
    now_iso = datetime.now(timezone.utc).isoformat()
    conn.execute(
        """
        UPDATE mandi_rates
        SET crop = ?, crop_name = ?, variety = ?, state = ?, district = ?, market = ?,
            min_price = ?, max_price = ?, modal_price = ?, unit = ?, market_date = ?,
            source = ?, verified = ?, updated_by = ?, updated_by_name = ?, updated_at = ?
        WHERE id = ?
        """,
        (
            crop_key,
            crop_name,
            (payload.get("variety") or "").strip(),
            (payload.get("state") or "Maharashtra").strip(),
            payload["district"].strip(),
            payload["market"].strip(),
            min_p,
            max_p,
            modal_p,
            (payload.get("unit") or "₹/Quintal").strip(),
            payload["market_date"].strip(),
            payload["source"].strip(),
            1 if payload.get("verified") else 0,
            admin_user["id"],
            admin_user["name"],
            now_iso,
            rate_id,
        ),
    )
    conn.execute(
        """
        INSERT INTO mandi_audit_log (mandi_rate_id, action, crop, market, district, details, changed_by, changed_by_name, changed_at)
        VALUES (?, 'UPDATE', ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            rate_id,
            crop_key,
            payload["market"].strip(),
            payload["district"].strip(),
            f"Updated modal {existing['modal_price']} -> {modal_p} ({payload.get('unit') or '₹/Quintal'}), Verified={bool(payload.get('verified'))}",
            admin_user["id"],
            admin_user["name"],
            now_iso,
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM mandi_rates WHERE id = ?", (rate_id,)).fetchone()
    conn.close()
    return dict(row)


def delete_mandi_rate(rate_id: int, admin_user: dict) -> bool:
    assigned = admin_user.get("assigned_districts", [])
    conn = auth_service.get_db()
    existing = conn.execute("SELECT * FROM mandi_rates WHERE id = ?", (rate_id,)).fetchone()
    if not existing:
        conn.close()
        return False
    if not auth_service.is_district_authorized(assigned, existing["district"]):
        conn.close()
        raise PermissionError(f"Not authorized to delete mandi rates for district '{existing['district']}'")
    now_iso = datetime.now(timezone.utc).isoformat()
    conn.execute("DELETE FROM mandi_rates WHERE id = ?", (rate_id,))
    conn.execute(
        """
        INSERT INTO mandi_audit_log (mandi_rate_id, action, crop, market, district, details, changed_by, changed_by_name, changed_at)
        VALUES (?, 'DELETE', ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            rate_id,
            existing["crop"],
            existing["market"],
            existing["district"],
            f"Deleted record (modal {existing['modal_price']} {existing['unit']}, date {existing['market_date']})",
            admin_user["id"],
            admin_user["name"],
            now_iso,
        ),
    )
    conn.commit()
    conn.close()
    return True


def get_all_mandi_prices(crop: str = None, district: str = None):
    """Merge admin-managed DB rates (priority) with curated benchmark records and filter by crop/district."""
    admin_rows = _load_admin_mandi_rows()
    admin_by_crop = {}
    for row in admin_rows:
        admin_by_crop.setdefault(row["crop"], []).append(row)

    results = []
    seen_crops = set()

    # First merge static benchmark records with any admin-managed rows for the same crop
    for r in MANDI_RECORDS:
        c_key = r["crop"]
        seen_crops.add(c_key)
        item = dict(r)
        db_rows = admin_by_crop.get(c_key, [])
        if db_rows:
            latest = db_rows[0]
            # Merge admin-managed markets first (avoid duplicate market names; admin wins)
            admin_markets = [
                {
                    "market": row["market"],
                    "district": row["district"],
                    "price": row["modal_price"],
                    "min_price": row["min_price"],
                    "max_price": row["max_price"],
                    "arrival_tonnes": None,
                    "market_date": row["market_date"],
                    "source": row["source"],
                    "verified": bool(row["verified"]),
                }
                for row in db_rows
            ]
            admin_market_keys = {(m["market"].lower(), m["district"].lower()) for m in admin_markets}
            fallback_markets = [
                m for m in r["top_mandis"]
                if (m["market"].lower(), m["district"].lower()) not in admin_market_keys
            ]
            item["top_mandis"] = admin_markets + fallback_markets
            item["modal_price"] = latest["modal_price"]
            item["min_price"] = latest["min_price"]
            item["max_price"] = latest["max_price"]
            item["unit"] = latest["unit"]
            item["variety"] = latest["variety"] or item.get("variety", "")
            item["market_date"] = latest["market_date"]
            item["data_source"] = latest["source"]
            item["verified"] = bool(latest["verified"])
            item["is_admin_managed"] = True
            item["is_stale"] = _is_stale_date(latest["market_date"])
        else:
            item["market_date"] = "Benchmark Reference"
            item["data_source"] = "Curated Maharashtra APMC Reference"
            item["verified"] = False
            item["is_admin_managed"] = False
            item["is_stale"] = False
        results.append(item)

    # Include any new crops added solely by admin
    for c_key, db_rows in admin_by_crop.items():
        if c_key in seen_crops:
            continue
        latest = db_rows[0]
        results.append({
            "crop": c_key,
            "crop_name": latest["crop_name"],
            "variety": latest["variety"] or "Standard",
            "unit": latest["unit"],
            "msp": MSP_DATA.get(c_key),
            "modal_price": latest["modal_price"],
            "min_price": latest["min_price"],
            "max_price": latest["max_price"],
            "change_7d": 0.0,
            "trend": "up",
            "recommendation": f"Admin-updated market rate from {latest['market']} ({latest['district']}).",
            "market_date": latest["market_date"],
            "data_source": latest["source"],
            "verified": bool(latest["verified"]),
            "is_admin_managed": True,
            "is_stale": _is_stale_date(latest["market_date"]),
            "top_mandis": [
                {
                    "market": row["market"],
                    "district": row["district"],
                    "price": row["modal_price"],
                    "min_price": row["min_price"],
                    "max_price": row["max_price"],
                    "arrival_tonnes": None,
                    "market_date": row["market_date"],
                    "source": row["source"],
                    "verified": bool(row["verified"]),
                }
                for row in db_rows
            ],
        })

    if crop:
        c_clean = crop.strip().lower()
        results = [
            r for r in results
            if c_clean in r["crop"].lower() or c_clean in r["crop_name"].lower()
        ]

    if district:
        d_raw = district.strip().lower()
        d_norm = _normalize_district_query(d_raw)
        filtered = []
        for r in results:
            matching_mandis = [
                m for m in r["top_mandis"]
                if (
                    d_raw in m["district"].lower()
                    or d_raw in m["market"].lower()
                    or d_norm in m["district"].lower()
                    or d_norm in m["market"].lower()
                )
            ]
            if matching_mandis:
                r_copy = dict(r)
                r_copy["top_mandis"] = matching_mandis
                filtered.append(r_copy)
        results = filtered

    return {
        "updated_at": datetime.now(timezone.utc).strftime("%d %b %Y, %I:%M %p UTC"),
        "total_commodities": len(results),
        "data": results,
    }


def get_single_crop_mandi(crop: str):
    """Get mandi price and recommendations for a specific crop."""
    c_clean = crop.strip().lower()
    for r in MANDI_RECORDS:
        if c_clean in r["crop"] or r["crop"] in c_clean:
            return r
    return None


import math
from soil_data import MAHARASHTRA_CITIES

def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2)**2
    return round(R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)

def _get_coords_for_district(district_name: str):
    d_clean = district_name.strip().lower()
    for c in MAHARASHTRA_CITIES:
        if d_clean in c["district"].lower() or d_clean in c["name"].lower():
            return c["lat"], c["lon"]
    return 19.5, 75.5


def calculate_mandi_arbitrage(crop: str, user_lat: float, user_lon: float, quantity_quintals: float = 50.0):
    """
    Computes real-time market price arbitrage across regional APMC hubs.
    Factors in road freight logistics to recommend whether transporting produce
    to a distant higher-paying mandi yields higher net profit.
    """
    record = get_single_crop_mandi(crop)
    if not record:
        return {
            "error": f"Crop '{crop}' not found in APMC database.",
            "supported_crops": [r["crop"] for r in MANDI_RECORDS],
        }

    mandis = record.get("top_mandis", [])
    if not mandis:
        return {"error": "No regional mandi data available for this crop."}

    analyzed = []
    for m in mandis:
        m_lat, m_lon = _get_coords_for_district(m["district"])
        straight_dist = _haversine_km(user_lat, user_lon, m_lat, m_lon)
        # Rural road distance factor ~1.28
        road_km = max(5.0, round(straight_dist * 1.28, 1))

        # Freight rate: approx Rs 1.80 per quintal per 10 km (typical mini-truck rate)
        # Base loading/unloading minimum Rs 350
        freight_cost = round(350.0 + (road_km * 0.18 * quantity_quintals), 2)
        gross_revenue = round(m["price"] * quantity_quintals, 2)
        net_revenue = round(gross_revenue - freight_cost, 2)

        analyzed.append({
            "market": m["market"],
            "district": m["district"],
            "price_per_quintal": m["price"],
            "estimated_distance_km": road_km,
            "transport_freight_cost": freight_cost,
            "gross_revenue": gross_revenue,
            "net_revenue": net_revenue,
            "arrival_tonnes": m.get("arrival_tonnes", 0),
        })

    # Sort by nearest (local) and by highest net revenue
    nearest = min(analyzed, key=lambda x: x["estimated_distance_km"])
    highest_net = max(analyzed, key=lambda x: x["net_revenue"])
    highest_gross = max(analyzed, key=lambda x: x["price_per_quintal"])

    net_difference = round(highest_net["net_revenue"] - nearest["net_revenue"], 2)
    is_worth_traveling = net_difference >= 750.0 and highest_net["market"] != nearest["market"]

    if is_worth_traveling:
        recommendation = (
            f"Gain +₹{net_difference:,.0f} net profit by selling at {highest_net['market']} "
            f"({highest_net['estimated_distance_km']} km) instead of your nearest {nearest['market']} "
            f"(₹{highest_net['price_per_quintal']}/q vs ₹{nearest['price_per_quintal']}/q), "
            f"even after factoring in ₹{highest_net['transport_freight_cost']:,.0f} in freight charges."
        )
    else:
        recommendation = (
            f"Sell locally at {nearest['market']} ({nearest['estimated_distance_km']} km, ₹{nearest['price_per_quintal']}/q). "
            f"The price difference at distant mandis does not offset the added transportation costs."
        )

    # Sort analyzed mandis by net payout descending
    analyzed.sort(key=lambda x: x["net_revenue"], reverse=True)

    return {
        "crop": record["crop"],
        "crop_name": record["crop_name"],
        "quantity_quintals": quantity_quintals,
        "is_worth_traveling": is_worth_traveling,
        "net_profit_gain": max(0.0, net_difference),
        "recommended_market": highest_net["market"],
        "nearest_market": nearest["market"],
        "recommendation": recommendation,
        "market_options": analyzed,
    }

