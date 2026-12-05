"""
AgriSense AI — Smart Farming Tips Engine
Contextual, rotating farming wisdom based on season, weather, and best practices.
Curated from ICAR, KVK, and traditional Maharashtra farming knowledge.
"""

from datetime import date
import random

TIPS_DATABASE = [
    # === SOIL HEALTH ===
    {"id": 1, "category": "Soil Health", "icon": "🌍", "season": ["kharif", "rabi", "zaid"],
     "title": "Green Manure Revolution",
     "tip": "Sow Dhaincha (Sesbania) or Sunhemp 45 days before your main crop and plough it in. It adds 25-30 kg nitrogen/acre FREE and improves soil organic carbon by 0.3% in just one season.",
     "source": "ICAR-IISR Indore"},
    {"id": 2, "category": "Soil Health", "icon": "🧪", "season": ["rabi", "zaid"],
     "title": "pH Correction Saves Fertilizer Money",
     "tip": "If your soil pH is below 5.5, apply agricultural lime @ 2 tonnes/ha. For pH above 8.5, use gypsum @ 2.5 tonnes/ha. Correct pH alone can improve fertilizer efficiency by 30-40%.",
     "source": "MPKV Rahuri"},
    {"id": 3, "category": "Soil Health", "icon": "🪱", "season": ["kharif", "rabi", "zaid"],
     "title": "Vermicompost: Black Gold",
     "tip": "Just 2 tonnes/acre of vermicompost per year can replace 50% of chemical fertilizers. Set up a pit with Eisenia fetida earthworms — 1 kg worms produce 10 kg vermicompost per month.",
     "source": "VNMKV Parbhani"},

    # === WATER MANAGEMENT ===
    {"id": 4, "category": "Water Saving", "icon": "💧", "season": ["kharif", "rabi", "zaid"],
     "title": "Drip Irrigation Saves 40% Water",
     "tip": "Switching from flood to drip saves 35-45% water and increases yield by 20-30%. Maharashtra's Magel Tyala Drip Yojana gives 55-80% subsidy. Total investment recovery in 2 seasons!",
     "source": "MWRRA Maharashtra"},
    {"id": 5, "category": "Water Saving", "icon": "🌊", "season": ["kharif"],
     "title": "Rainwater Harvesting in Farm Ponds",
     "tip": "A 30×30×3 m farm pond captures 2,700 cubic meters of monsoon runoff — enough for 2 supplemental irrigations of 2 acres. Jalyukt Shivar scheme provides government support for construction.",
     "source": "Soil & Water Conservation Dept, MH"},
    {"id": 6, "category": "Water Saving", "icon": "⏰", "season": ["rabi", "zaid"],
     "title": "Night Irrigation = 30% Less Evaporation",
     "tip": "Irrigating between 6 PM and 6 AM reduces evaporation losses by 25-35% compared to midday watering. Your pump runs at the same cost but more water reaches the root zone.",
     "source": "ICAR-IARI"},

    # === PEST & DISEASE ===
    {"id": 7, "category": "Pest Management", "icon": "🐛", "season": ["kharif"],
     "title": "Pheromone Traps: 90% Bollworm Reduction",
     "tip": "Install 8-10 pheromone traps per acre at canopy height for cotton/tomato. Replace lures every 3 weeks. This alone can reduce bollworm damage by 85-90% and cut pesticide costs by ₹3,000/acre.",
     "source": "CICR Nagpur"},
    {"id": 8, "category": "Pest Management", "icon": "🐞", "season": ["kharif", "rabi"],
     "title": "Preserve Natural Predators",
     "tip": "One ladybird beetle eats 50 aphids per day. One spider can consume 100+ pests per week. Avoid broad-spectrum pyrethroids that kill these free bio-control agents!",
     "source": "NBAIR Bangalore"},
    {"id": 9, "category": "Pest Management", "icon": "🌿", "season": ["kharif", "rabi", "zaid"],
     "title": "Dashparni Ark: 10-Leaf Organic Pesticide",
     "tip": "Ferment neem + karanj + custard apple + tobacco + chilli + garlic + ginger + lantana + calotropis leaves in cow urine for 15 days. Dilute 25 ml/L — effective against 80% of sucking pests!",
     "source": "ZBNF (Zero Budget Natural Farming)"},

    # === MARKET INTELLIGENCE ===
    {"id": 10, "category": "Market Smart", "icon": "📊", "season": ["rabi"],
     "title": "Stagger Your Onion Harvest",
     "tip": "Don't sell all onion at once during November glut when prices crash. Store 60% in well-ventilated chambers (kanda chawl) and sell in March-April when prices peak — often 3-4× higher!",
     "source": "NHRDF Nashik"},
    {"id": 11, "category": "Market Smart", "icon": "🏪", "season": ["kharif", "rabi"],
     "title": "Sell on eNAM for Better Prices",
     "tip": "Register on eNAM (enam.gov.in) — India's electronic agricultural marketplace. Farmers selling on eNAM get 5-15% more than local APMC because they access buyers from 1,000+ mandis nationwide.",
     "source": "Ministry of Agriculture"},
    {"id": 12, "category": "Market Smart", "icon": "📦", "season": ["kharif", "rabi", "zaid"],
     "title": "Grading & Packaging = 20% More Margin",
     "tip": "Simply grading your produce into A/B/C quality and packaging in branded gunny bags or crates can earn 15-25% more at the mandi. First impression matters for traders!",
     "source": "MSAMB Maharashtra"},

    # === TECHNOLOGY ===
    {"id": 13, "category": "Smart Tech", "icon": "📱", "season": ["kharif", "rabi", "zaid"],
     "title": "Soil Test Before Every Season",
     "tip": "Free soil testing at any government Soil Testing Lab (STL). Just submit samples from 5 spots in your field (V-pattern, 15 cm depth). Results within 15 days tell exactly how much NPK you need.",
     "source": "Dept. of Agriculture, MH"},
    {"id": 14, "category": "Smart Tech", "icon": "🛰️", "season": ["kharif", "rabi"],
     "title": "NDVI Maps from Your Phone",
     "tip": "Use free apps like Farmonaut or Plantix to get satellite NDVI maps of your field. Green areas are healthy; yellow-red areas need attention. Catch nutrient deficiency 2 weeks before it's visible!",
     "source": "ISRO / Bhuvan"},
    {"id": 15, "category": "Smart Tech", "icon": "🤖", "season": ["kharif", "rabi", "zaid"],
     "title": "Weather-Based Spray Scheduling",
     "tip": "Never spray when wind > 15 km/h or rain is expected within 6 hours. Use AgriSense AI Weather Advisory to find the best spray window — saves 30% pesticide waste from wash-off and drift!",
     "source": "AgriSense AI"},

    # === FINANCIAL ===
    {"id": 16, "category": "Money Saving", "icon": "💰", "season": ["kharif", "rabi"],
     "title": "Neem-Coated Urea = 10% More Efficient",
     "tip": "Neem-coated urea releases nitrogen slowly over 4-6 weeks (vs 2 weeks for regular). It costs the same but reduces nitrogen loss by 10-15%. Split into 3 applications for maximum absorption.",
     "source": "Indian Fertilizer Industry"},
    {"id": 17, "category": "Money Saving", "icon": "🏦", "season": ["kharif"],
     "title": "₹1 Crop Insurance — Don't Skip It",
     "tip": "Maharashtra's ₹1 Pik Vima covers crop loss from drought, flood, hailstorm, and unseasonal rain. For just ₹1, you get full sum insured. Last date for Kharif: July 31. Report damage within 72 hours!",
     "source": "PMFBY Maharashtra"},
    {"id": 18, "category": "Money Saving", "icon": "☀️", "season": ["kharif", "rabi", "zaid"],
     "title": "Solar Pump = Zero Electricity Bills Forever",
     "tip": "A 5 HP solar pump costs ₹3-4 lakh but with 90-95% PM-KUSUM subsidy, you pay only ₹15,000-30,000. It runs for 25 years, saving ₹20,000-40,000/year in diesel/electricity. Total ROI in 1 season!",
     "source": "MNRE / MSEDCL"},

    # === ORGANIC FARMING ===
    {"id": 19, "category": "Organic", "icon": "🌱", "season": ["kharif", "rabi", "zaid"],
     "title": "Jeevamrit: Living Soil Booster",
     "tip": "Mix 10 kg fresh cow dung + 10 L cow urine + 2 kg jaggery + 2 kg gram flour + a handful of soil from under a Banyan tree in 200 L water. Ferment 7 days. Apply to 1 acre via drip/drench.",
     "source": "Subhash Palekar ZBNF"},
    {"id": 20, "category": "Organic", "icon": "🌻", "season": ["kharif", "rabi"],
     "title": "Trap Crops Save Your Main Crop",
     "tip": "Plant 2 rows of marigold around your tomato field — it traps Helicoverpa moths. Plant mustard borders around cabbage to trap aphids. Pests attack the trap crop, sparing your cash crop!",
     "source": "ICAR-NBAIR"},

    # === HARVEST & POST-HARVEST ===
    {"id": 21, "category": "Post-Harvest", "icon": "🏠", "season": ["kharif", "rabi"],
     "title": "Hermetic Bags Prevent 100% Storage Loss",
     "tip": "Store grains in GrainPro or PICS hermetic bags — they seal airtight, killing insects without chemicals. Reduces storage loss from 10-15% to nearly 0%. Bags cost ₹100-200 each and are reusable 3-4 times.",
     "source": "ICAR-CIPHET"},
    {"id": 22, "category": "Post-Harvest", "icon": "❄️", "season": ["kharif", "rabi", "zaid"],
     "title": "Pre-Cooling Doubles Shelf Life",
     "tip": "Remove field heat from tomatoes, grapes, and leafy vegetables within 4 hours of harvest. Even dipping in cold water reduces temperature from 35°C to 10°C, extending shelf life from 3 to 10 days.",
     "source": "ICAR-IIHR Bangalore"},

    # === MAHARASHTRA SPECIFIC ===
    {"id": 23, "category": "Maharashtra Special", "icon": "🏔️", "season": ["kharif"],
     "title": "Broad Bed Furrow (BBF) for Heavy Rainfall",
     "tip": "In Konkan and Western Ghats regions with >2000mm rain, use BBF system (1.2m bed + 0.3m furrow). It prevents waterlogging, improves root aeration, and increases soybean yield by 25% in heavy-rain zones.",
     "source": "ICAR-IISR Indore"},
    {"id": 24, "category": "Maharashtra Special", "icon": "🏜️", "season": ["rabi", "zaid"],
     "title": "Drought-Proofing with Mulching",
     "tip": "In Marathwada's dry zones, spread sugarcane trash or black plastic mulch between rows. Reduces soil temperature by 5-8°C, retains 40% more moisture, and suppresses weeds. Works for every crop!",
     "source": "VNMKV Parbhani"},
]


def get_current_season():
    month = date.today().month
    if 6 <= month <= 9:
        return "kharif"
    elif month >= 10 or month <= 2:
        return "rabi"
    else:
        return "zaid"


def get_tips(season: str = None, category: str = None, count: int = 6, seed: int = None):
    """
    Returns contextual farming tips filtered by season and/or category.
    Uses date-based seed for 'tip of the day' consistency within a day.
    """
    if season is None:
        season = get_current_season()

    # Filter by season
    filtered = [t for t in TIPS_DATABASE if season in t["season"]]

    # Filter by category if specified
    if category:
        cat_lower = category.strip().lower()
        filtered = [t for t in filtered if cat_lower in t["category"].lower()]

    if not filtered:
        filtered = TIPS_DATABASE  # Fallback to all tips

    # Deterministic daily shuffle using date as seed
    if seed is None:
        today = date.today()
        seed = today.year * 10000 + today.month * 100 + today.day

    rng = random.Random(seed)
    rng.shuffle(filtered)

    tips = filtered[:count]

    # Get available categories
    categories = sorted(set(t["category"] for t in TIPS_DATABASE))

    return {
        "season": season,
        "season_label": {"kharif": "Kharif (Monsoon)", "rabi": "Rabi (Winter)", "zaid": "Zaid (Summer)"}[season],
        "category_filter": category,
        "total_available": len(TIPS_DATABASE),
        "tips": tips,
        "categories": categories,
    }


def get_tip_of_the_day():
    """Returns a single tip that changes daily."""
    today = date.today()
    day_index = (today.year * 365 + today.timetuple().tm_yday) % len(TIPS_DATABASE)
    tip = TIPS_DATABASE[day_index]
    return {
        "tip": tip,
        "date": today.isoformat(),
        "season": get_current_season(),
    }
