"""
AgriSense AI — Unit & Integration Tests for Innovative Services
Tests Pest Radar, Multi-Crop Comparison, Growth Stage Tracker, and Farming Tips.
"""

import unittest
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import pest_calendar_service
import crop_compare_service
import growth_tracker_service
import farming_tips_service
import mandi_service


class TestInnovativeServices(unittest.TestCase):
    def test_pest_radar_supported_crops(self):
        crops = pest_calendar_service.get_supported_crops()
        self.assertIsInstance(crops, list)
        self.assertIn("cotton", crops)
        self.assertIn("rice", crops)
        self.assertIn("soybean", crops)

    def test_pest_radar_calculation(self):
        radar = pest_calendar_service.get_pest_calendar(
            crop_key="cotton",
            current_month=9,
            temperature=32.0,
            humidity=85.0
        )
        self.assertTrue(radar["found"])
        self.assertEqual(radar["crop"], "Cotton")
        self.assertIn("pests", radar)
        self.assertGreater(len(radar["pests"]), 0)
        top_pest = radar["pests"][0]
        self.assertIn("adjusted_risk", top_pest)
        self.assertIn("action", top_pest)
        self.assertIn("monthly_data", top_pest)
        self.assertEqual(len(top_pest["monthly_data"]), 12)

    def test_pest_radar_unknown_crop(self):
        radar = pest_calendar_service.get_pest_calendar(crop_key="avocado")
        self.assertFalse(radar["found"])
        self.assertIn("supported_crops", radar)

    def test_crop_compare_options(self):
        options = crop_compare_service.get_supported_crops()
        self.assertIsInstance(options, dict)
        self.assertIn("soybean", options)
        self.assertIn("wheat", options)

    def test_crop_compare_two_crops(self):
        res = crop_compare_service.compare_crops(
            crop_keys=["soybean", "cotton"],
            weather={"temperature": 29.0, "rainfall": 750.0}
        )
        self.assertIn("crops", res)
        self.assertEqual(len(res["crops"]), 2)
        self.assertIn("winners", res)
        self.assertIn("dimensions", res)
        for crop in res["crops"]:
            self.assertIn("scores", crop)
            self.assertIn("overall_score", crop)
            self.assertGreater(crop["overall_score"], 0)

    def test_growth_tracker_supported_crops(self):
        crops = growth_tracker_service.get_supported_crops()
        self.assertIsInstance(crops, dict)
        self.assertIn("wheat", crops)
        self.assertIn("tomato", crops)

    def test_growth_tracker_timeline(self):
        res = growth_tracker_service.get_growth_stages(
            crop_key="wheat",
            sowing_date_str="2026-10-15"
        )
        self.assertTrue(res["found"])
        self.assertEqual(res["total_days"], 130)
        self.assertIn("stages", res)
        self.assertGreater(len(res["stages"]), 3)
        self.assertTrue(res["has_sowing_date"])
        self.assertIn("days_since_sowing", res)
        self.assertIn("days_to_harvest", res)

    def test_farming_tips_count_and_categories(self):
        tips_data = farming_tips_service.get_tips(count=4)
        self.assertIn("tips", tips_data)
        self.assertEqual(len(tips_data["tips"]), 4)
        self.assertIn("categories", tips_data)
        self.assertGreater(len(tips_data["categories"]), 4)

    def test_daily_farming_tip(self):
        daily = farming_tips_service.get_tip_of_the_day()
        self.assertIn("tip", daily)
        self.assertIn("title", daily["tip"])
        self.assertIn("source", daily["tip"])
        self.assertIn("date", daily)

    def test_mandi_arbitrage_calculation(self):
        arb = mandi_service.calculate_mandi_arbitrage(
            crop="soybean",
            user_lat=18.5204,
            user_lon=73.8567,
            quantity_quintals=50.0
        )
        self.assertIn("crop", arb)
        self.assertEqual(arb["crop"], "soybean")
        self.assertIn("recommended_market", arb)
        self.assertIn("market_options", arb)
        self.assertGreater(len(arb["market_options"]), 0)
        self.assertIn("net_revenue", arb["market_options"][0])
        self.assertIn("transport_freight_cost", arb["market_options"][0])


if __name__ == "__main__":
    unittest.main()
