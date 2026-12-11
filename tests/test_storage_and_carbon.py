"""
AgriSense AI — Post-Harvest Storage & Agri-Carbon Credit Unit Tests
Validates spoilage risk scoring, Sell-vs-Hold arbitrage math,
tCO2e carbon sequestration, and 5-year Soil Organic Carbon (SOC) projections.
"""

import unittest
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import storage_service
import carbon_service


class TestStorageAdvisor(unittest.TestCase):
    def test_storage_meta(self):
        meta = storage_service.get_storage_meta()
        self.assertIsInstance(meta, list)
        self.assertGreaterEqual(len(meta), 6)

    def test_high_risk_tomato_sell_now(self):
        res = storage_service.analyze_storage_and_arbitrage(
            crop_key="tomato",
            quantity_quintals=20,
            moisture_pct=92,
            ambient_temp_c=34,
            ambient_rh_pct=80,
            storage_type="ambient",
        )
        self.assertEqual(res["decision"], "SELL_NOW")
        self.assertGreaterEqual(res["spoilage_risk_score"], 70)

    def test_safe_soybean_hold_economics(self):
        res = storage_service.analyze_storage_and_arbitrage(
            crop_key="soybean",
            quantity_quintals=50,
            moisture_pct=10.5,
            ambient_temp_c=22,
            ambient_rh_pct=55,
            current_price_per_qtl=4600,
            storage_type="improved",
        )
        self.assertGreater(res["safe_storage_days"], 100)
        self.assertIn(res["decision"], ("HOLD_30_DAYS", "HOLD_60_DAYS"))
        self.assertEqual(len(res["scenarios"]), 2)
        self.assertGreater(res["scenarios"][1]["net_gain_vs_sell_now_inr"], 0)


class TestCarbonCredits(unittest.TestCase):
    def test_carbon_calculation_all_practices(self):
        res = carbon_service.calculate_carbon_credits(
            area_acres=5.0,
            zero_tillage=True,
            drip_irrigation=True,
            no_stubble_burning=True,
            organic_compost=True,
            legume_rotation=True,
            boundary_trees=30,
            current_soc_pct=0.45,
        )
        self.assertGreater(res["total_tco2e_yr"], 10.0)
        self.assertGreater(res["estimated_value_min_inr"], 10000)
        self.assertEqual(res["grade"], "A+")
        self.assertEqual(len(res["soc_projection"]), 6)
        self.assertGreater(res["soc_projection"][-1]["soc_pct"], res["soc_projection"][0]["soc_pct"])

    def test_carbon_baseline_recommendation(self):
        res = carbon_service.calculate_carbon_credits(
            area_acres=2.0,
            zero_tillage=False,
            drip_irrigation=False,
            no_stubble_burning=False,
            organic_compost=False,
            legume_rotation=False,
            boundary_trees=0,
        )
        self.assertEqual(res["total_tco2e_yr"], 0.0)
        self.assertEqual(res["grade"], "C")
        self.assertIn("Adopt", res["next_recommendation"])


if __name__ == "__main__":
    unittest.main()
