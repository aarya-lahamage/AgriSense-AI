"""
AgriSense AI — Irrigation & Crop Succession Unit Tests
Validates FAO-56 Hargreaves ET0 formula, crop water requirement,
pump run duration, succession plans, and Land Equivalent Ratios (LER).
"""

import unittest
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import irrigation_service
import rotation_service


class TestIrrigationEngine(unittest.TestCase):
    def test_hargreaves_et0_calculation(self):
        et0 = irrigation_service.calculate_hargreaves_et0(t_max=35.0, t_min=20.0, latitude=19.5, day_of_year=150)
        self.assertGreater(et0, 2.0)
        self.assertLess(et0, 12.0)

    def test_compute_irrigation_schedule_drip(self):
        res = irrigation_service.compute_irrigation_schedule(
            crop_key="cotton",
            stage="mid",
            area_acres=2.0,
            soil_type="clay_loam",
            method="drip",
            temp_max=34.0,
            temp_min=22.0,
            pump_hp=5.0,
        )
        self.assertIn("pump_run_hours", res)
        self.assertIn("total_litres_day", res)
        self.assertIn("savings", res)
        self.assertGreater(res["total_litres_day"], 5000)
        self.assertGreater(res["pump_run_hours"], 0.1)
        self.assertEqual(res["efficiency_pct"], 90)
        self.assertIn("water_saved_litres_day", res["savings"])

    def test_irrigation_meta(self):
        meta = irrigation_service.get_irrigation_meta()
        self.assertIn("crops", meta)
        self.assertIn("soils", meta)
        self.assertIn("methods", meta)
        self.assertGreater(len(meta["crops"]), 5)


class TestCropSuccessionAndIntercropping(unittest.TestCase):
    def test_succession_plan_retrieval(self):
        plan = rotation_service.get_succession_plan("soybean")
        self.assertIn("kharif", plan)
        self.assertIn("rabi", plan)
        self.assertIn("zaid", plan)
        self.assertIn("soil_health_score", plan)
        self.assertGreaterEqual(plan["soil_health_score"], 80)

    def test_intercropping_ler(self):
        pairs = rotation_service.get_intercrop_recommendations("sugarcane")
        self.assertGreater(len(pairs), 0)
        first_pair = pairs[0]
        self.assertIn("ler", first_pair)
        self.assertGreater(first_pair["ler"], 1.0, "LER must be > 1.0 for biological advantage")
        self.assertIn("yield_advantage_pct", first_pair)


if __name__ == "__main__":
    unittest.main()
