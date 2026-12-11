"""
AgriSense AI — Post-Harvest Storage Unit Tests
Validates spoilage risk scoring and Sell-vs-Hold arbitrage math.
"""

import unittest
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import storage_service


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


if __name__ == "__main__":
    unittest.main()
