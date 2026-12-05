"""
AgriSense AI — Crop Growth Stage Tracker & Harvest Countdown
Tracks crop lifecycle from sowing to harvest with stage-by-stage milestones,
real-time progress, and stage-specific agronomic advice.
"""

from datetime import date, timedelta

# Growth stages for each crop: list of (stage_name, duration_days, advice, icon)
CROP_GROWTH_STAGES = {
    "rice": {
        "label": "Rice (Paddy)",
        "total_days": 130,
        "stages": [
            {"name": "Nursery & Seedbed", "days": 25, "icon": "🌱", "advice": "Maintain 2-3 cm water in nursery. Apply DAP @ 100 g/sq.m as basal dose. Seed treat with Carbendazim."},
            {"name": "Transplanting", "days": 10, "icon": "🌿", "advice": "Transplant 20-25 day old seedlings. Space 20×15 cm. Maintain thin layer of water. Apply pre-emergence herbicide."},
            {"name": "Tillering", "days": 30, "icon": "🪴", "advice": "Critical nitrogen stage — apply 1st top-dress urea. Watch for blast, BPH. Maintain 5 cm standing water."},
            {"name": "Panicle Initiation", "days": 15, "icon": "🌾", "advice": "2nd top-dress urea. No water stress! This stage decides grain number. Scout for stem borer."},
            {"name": "Flowering & Grain Fill", "days": 25, "icon": "🏵️", "advice": "Keep field moist. Avoid pesticide spray during flowering. Watch for neck blast and false smut."},
            {"name": "Maturity & Harvest", "days": 25, "icon": "🌾", "advice": "Drain field 10 days before harvest. Harvest when 80% grains turn golden. Moisture should be 20-22%."},
        ],
    },
    "wheat": {
        "label": "Wheat",
        "total_days": 130,
        "stages": [
            {"name": "Germination", "days": 10, "icon": "🌱", "advice": "Pre-sowing irrigation (paleva) essential. Seed treat with Carboxin + Thiram. Sow at 3-4 cm depth."},
            {"name": "Seedling & CRI", "days": 20, "icon": "🌿", "advice": "Crown Root Initiation — most critical irrigation! Apply 1st irrigation at 21 DAS. Weed control with isoproturon."},
            {"name": "Tillering", "days": 25, "icon": "🪴", "advice": "1st top-dress urea @ 65 kg/ha. 2nd irrigation at tillering. Scout for aphids and termites."},
            {"name": "Booting & Heading", "days": 20, "icon": "🌾", "advice": "3rd irrigation at boot stage. Watch for yellow rust — spray Propiconazole immediately if spotted."},
            {"name": "Flowering & Grain Fill", "days": 30, "icon": "🏵️", "advice": "4th irrigation at milking. Avoid water stress. Hot winds (loo) can cause shriveling — irrigate evening."},
            {"name": "Maturity & Harvest", "days": 25, "icon": "🌾", "advice": "Harvest when grains are hard and golden. Moisture below 14%. Thresh within 2-3 days to avoid shattering."},
        ],
    },
    "cotton": {
        "label": "Cotton",
        "total_days": 180,
        "stages": [
            {"name": "Germination", "days": 15, "icon": "🌱", "advice": "Sow after adequate monsoon rain. Seed treatment with Imidacloprid. Space 90×60 cm for Bt hybrid."},
            {"name": "Vegetative Growth", "days": 40, "icon": "🌿", "advice": "Thin to 1 plant/hill. Apply DAP basal. Intercultivation at 30 DAS. Scout for jassids and sucking pests."},
            {"name": "Square Formation", "days": 25, "icon": "🪴", "advice": "1st top-dress urea. Install pheromone traps for bollworm (8-10/acre). Nipping of terminal buds at 90 DAS."},
            {"name": "Flowering", "days": 25, "icon": "🌸", "advice": "Peak water demand. Apply 2nd dose potash. Watch for bacterial blight. No moisture stress during this stage!"},
            {"name": "Boll Development", "days": 40, "icon": "☁️", "advice": "Critical bollworm stage. Apply Chlorantraniliprole if ETL crossed. Avoid late nitrogen application."},
            {"name": "Boll Opening & Picking", "days": 35, "icon": "🧶", "advice": "Pick kapas when bolls fully open. Grade separately. Destroy crop residue by January to break pink bollworm cycle."},
        ],
    },
    "soybean": {
        "label": "Soybean",
        "total_days": 100,
        "stages": [
            {"name": "Germination", "days": 10, "icon": "🌱", "advice": "Rhizobium + PSB seed inoculation essential. Sow after first good monsoon shower. 45×5 cm spacing."},
            {"name": "Vegetative Growth", "days": 25, "icon": "🌿", "advice": "Pre-emergence herbicide within 2 DAS. Intercultivation at 20-25 DAS. Watch for girdle beetle."},
            {"name": "Flowering (R1-R2)", "days": 15, "icon": "🌸", "advice": "No water stress! Apply 2% DAP foliar spray. Scout for caterpillars — Spodoptera and tobacco caterpillar."},
            {"name": "Pod Formation (R3-R4)", "days": 20, "icon": "🫘", "advice": "Watch for rust on lower leaves. Spray Hexaconazole if pustules appear. This stage decides seed number."},
            {"name": "Seed Fill (R5-R6)", "days": 15, "icon": "🫘", "advice": "Pods filling with seed. No pesticide spray. Adequate moisture needed. Watch for pod-borer."},
            {"name": "Maturity & Harvest (R7-R8)", "days": 15, "icon": "🌾", "advice": "Harvest when 95% pods brown and leaves shed. Thresh at 12-13% moisture. Avoid heaping wet bundles."},
        ],
    },
    "sugarcane": {
        "label": "Sugarcane",
        "total_days": 365,
        "stages": [
            {"name": "Sett Planting", "days": 20, "icon": "🌱", "advice": "Treat setts with Carbendazim. Use 3-bud setts from healthy certified seed cane. Furrow spacing 120 cm."},
            {"name": "Germination", "days": 30, "icon": "🌿", "advice": "Maintain soil moisture. Apply pre-emergence Atrazine for weeds. Gap filling within 30 days."},
            {"name": "Tillering", "days": 60, "icon": "🪴", "advice": "Maximum tillers form now. Apply 1st urea top-dress. Earthing up at 45 DAS. Watch for early shoot borer."},
            {"name": "Grand Growth", "days": 120, "icon": "🎋", "advice": "Peak water and nutrient demand. Apply 2nd urea. Trash mulching. Propping tall canes to prevent lodging."},
            {"name": "Maturity", "days": 90, "icon": "🎋", "advice": "Withhold irrigation 3-4 weeks before harvest. Apply KCl for sucrose enrichment. Test Brix reading weekly."},
            {"name": "Harvest", "days": 45, "icon": "🌾", "advice": "Harvest at peak Brix (18-20%). Cut at ground level. Send to factory within 24 hrs for best sugar recovery."},
        ],
    },
    "onion": {
        "label": "Onion",
        "total_days": 150,
        "stages": [
            {"name": "Nursery", "days": 40, "icon": "🌱", "advice": "Raised nursery beds 15 cm high. Seed rate 8-10 kg/ha. Light irrigation daily. Cover with paddy straw mulch."},
            {"name": "Transplanting", "days": 10, "icon": "🌿", "advice": "Transplant 6-8 week old seedlings. Space 15×10 cm. Dip roots in Carbendazim solution. Irrigate immediately."},
            {"name": "Vegetative Growth", "days": 30, "icon": "🪴", "advice": "2 hand weedings or Oxyfluorfen spray. Apply 50% nitrogen + full P & K as basal. Irrigate every 7-10 days."},
            {"name": "Bulb Initiation", "days": 25, "icon": "🧅", "advice": "Critical stage — no water stress! Apply remaining nitrogen. Watch for thrips on inner leaves. Spray Fipronil."},
            {"name": "Bulb Development", "days": 25, "icon": "🧅", "advice": "Stop nitrogen. Watch for purple blotch — spray Mancozeb + sticker. Reduce irrigation frequency gradually."},
            {"name": "Maturity & Harvest", "days": 20, "icon": "🌾", "advice": "Stop irrigation 10 days before harvest. Harvest when 50% neck fall. Cure in shade for 3-4 days before storage."},
        ],
    },
    "tomato": {
        "label": "Tomato",
        "total_days": 120,
        "stages": [
            {"name": "Nursery", "days": 25, "icon": "🌱", "advice": "Raised seedbeds with FYM. Seed treat with Trichoderma. Shade net nursery preferred. Harden seedlings before transplant."},
            {"name": "Transplanting", "days": 10, "icon": "🌿", "advice": "Transplant 3-4 leaf seedlings. Space 60×45 cm. Drip installation. Mulch with black plastic for weed suppression."},
            {"name": "Vegetative Growth", "days": 20, "icon": "🪴", "advice": "Staking/trellising for determinate varieties. Apply NPK through drip. Watch for leaf curl virus — yellow sticky traps."},
            {"name": "Flowering", "days": 15, "icon": "🌸", "advice": "Avoid water stress. Spray 2% Boron for better fruit set. Install pheromone traps for Helicoverpa (fruit borer)."},
            {"name": "Fruiting & Ripening", "days": 30, "icon": "🍅", "advice": "Harvest at breaker stage for distant market, red ripe for local. Spray Calcium for blossom end rot prevention."},
            {"name": "Late Harvest & Termination", "days": 20, "icon": "🌾", "advice": "Pick remaining fruits. Remove mulch. Uproot and destroy plants to break disease cycle. Soil solarization if possible."},
        ],
    },
    "grapes": {
        "label": "Grapes",
        "total_days": 150,
        "stages": [
            {"name": "Foundation Pruning", "days": 10, "icon": "✂️", "advice": "April foundation pruning for vine structure. Apply FYM 20 kg/vine + NPK. Bordeaux paste on cut wounds."},
            {"name": "Fruit Pruning & Bud Break", "days": 15, "icon": "🌱", "advice": "October fruit pruning for Rabi harvest. Hydrogen cyanamide for uniform bud break. Start growth regulators."},
            {"name": "Shoot Growth", "days": 25, "icon": "🌿", "advice": "GA3 spray for berry elongation. Canopy management — remove laterals. Preventive Downy Mildew spray before rains."},
            {"name": "Flowering & Fruit Set", "days": 15, "icon": "🌸", "advice": "Critical period — no water stress or pesticide. Berry thinning for table grapes. Apply micronutrients."},
            {"name": "Berry Development", "days": 50, "icon": "🍇", "advice": "Ethephon for uniform coloring. Bagging bunches for export quality. Regular Powdery Mildew management."},
            {"name": "Veraison & Harvest", "days": 35, "icon": "🌾", "advice": "Test TSS with refractometer (16-18° Brix for table). Pre-cooling within 4 hrs for export. Grade A/B separation."},
        ],
    },
}


def get_growth_stages(crop_key: str, sowing_date_str: str = None):
    """
    Returns growth stage timeline for a crop.
    If sowing_date provided, computes current stage and progress.
    """
    crop_clean = crop_key.strip().lower()
    crop_data = CROP_GROWTH_STAGES.get(crop_clean)

    if not crop_data:
        return {
            "found": False,
            "crop": crop_clean,
            "message": f"No growth data for '{crop_key}'. Supported: {', '.join(sorted(CROP_GROWTH_STAGES.keys()))}",
            "supported_crops": sorted(CROP_GROWTH_STAGES.keys()),
        }

    stages = crop_data["stages"]
    total_days = crop_data["total_days"]

    # Build stage timeline
    timeline = []
    cumulative_day = 0
    for i, stage in enumerate(stages):
        start_day = cumulative_day
        end_day = cumulative_day + stage["days"]
        timeline.append({
            "index": i,
            "name": stage["name"],
            "icon": stage["icon"],
            "start_day": start_day,
            "end_day": end_day,
            "duration_days": stage["days"],
            "advice": stage["advice"],
            "is_current": False,
            "is_completed": False,
            "progress_pct": 0,
        })
        cumulative_day = end_day

    result = {
        "found": True,
        "crop": crop_data["label"],
        "crop_key": crop_clean,
        "total_days": total_days,
        "stages": timeline,
        "supported_crops": sorted(CROP_GROWTH_STAGES.keys()),
        "has_sowing_date": False,
    }

    if sowing_date_str:
        try:
            sowing = date.fromisoformat(sowing_date_str)
            today = date.today()
            days_since_sowing = (today - sowing).days
            harvest_date = sowing + timedelta(days=total_days)
            days_to_harvest = (harvest_date - today).days

            result["has_sowing_date"] = True
            result["sowing_date"] = sowing_date_str
            result["harvest_date"] = harvest_date.isoformat()
            result["days_since_sowing"] = days_since_sowing
            result["days_to_harvest"] = max(0, days_to_harvest)
            result["overall_progress_pct"] = min(100, max(0, round(days_since_sowing / total_days * 100, 1)))

            if days_since_sowing < 0:
                result["status"] = "not_started"
                result["status_label"] = f"Sowing in {abs(days_since_sowing)} days"
            elif days_since_sowing > total_days:
                result["status"] = "harvested"
                result["status_label"] = "Crop cycle complete — harvest window passed"
                for stage in result["stages"]:
                    stage["is_completed"] = True
                    stage["progress_pct"] = 100
            else:
                result["status"] = "growing"
                current_found = False
                for stage in result["stages"]:
                    if days_since_sowing >= stage["end_day"]:
                        stage["is_completed"] = True
                        stage["progress_pct"] = 100
                    elif days_since_sowing >= stage["start_day"] and not current_found:
                        stage["is_current"] = True
                        current_found = True
                        days_in_stage = days_since_sowing - stage["start_day"]
                        stage["progress_pct"] = round(days_in_stage / stage["duration_days"] * 100, 1)
                        stage["days_remaining_in_stage"] = stage["duration_days"] - days_in_stage
                        result["current_stage"] = stage["name"]
                        result["current_stage_icon"] = stage["icon"]
                        result["current_advice"] = stage["advice"]
                        result["status_label"] = f"{stage['name']} — Day {days_in_stage + 1} of {stage['duration_days']}"
        except (ValueError, TypeError):
            result["has_sowing_date"] = False

    return result


def get_supported_crops():
    return {k: v["label"] for k, v in CROP_GROWTH_STAGES.items()}
