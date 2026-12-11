"""
AgriSense AI — Admin RBAC, Mandi CRUD & Read-Only Database Viewer Tests
Uses an isolated temporary SQLite DB so local/production databases are never touched.
"""

import unittest
import tempfile
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import auth_service
import mandi_service


class TestAdminDbViewerAndRbac(unittest.TestCase):
    def setUp(self):
        self._orig_db = auth_service.DB_PATH
        self._orig_db_url = os.environ.pop("DATABASE_URL", None)
        self._tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self._tmp.close()
        auth_service.DB_PATH = self._tmp.name
        auth_service.init_db()

        # Seed Pune farmer + Nashik farmer
        self.pune_farmer = auth_service.register_user("Ramesh Pune", "ramesh@pune.in", "FarmerPass123", region="Pune")
        self.nashik_farmer = auth_service.register_user("Suresh Nashik", "suresh@nashik.in", "FarmerPass123", region="Nashik")

        auth_service.save_prediction(self.pune_farmer["id"], "crop", "Recommended Soybean (91%)")
        auth_service.save_prediction(self.pune_farmer["id"], "soil_ocr", "Soil Card OCR: pH=7.4, N=210 kg/ha")
        auth_service.save_prediction(self.nashik_farmer["id"], "crop", "Recommended Grapes (88%)")

        auth_service.add_expense(self.pune_farmer["id"], "Seeds", 3200.0, "Soybean JS-335", "2026-12-10")
        auth_service.add_expense(self.nashik_farmer["id"], "Fertilizer", 1800.0, "DAP", "2026-12-10")

        # Seed Pune-only admin (non-wildcard)
        self.pune_admin = auth_service.ensure_admin_user(
            "pune.admin@agrisense.in",
            "AdminPass123!",
            name="Pune APMC Admin",
            districts=["Pune"],
        )

        # Create a Pune mandi rate via mandi_service
        mandi_service.create_mandi_rate(
            {
                "crop": "soybean",
                "crop_name": "Soybean (सोयाबीन)",
                "variety": "JS-335",
                "state": "Maharashtra",
                "district": "Pune",
                "market": "Pune Gultekdi APMC",
                "min_price": 4400,
                "max_price": 4900,
                "modal_price": 4700,
                "unit": "₹/Quintal",
                "market_date": "2026-12-11",
                "source": "APMC Official Bulletin",
                "verified": True,
            },
            self.pune_admin,
        )

    def tearDown(self):
        auth_service.DB_PATH = self._orig_db
        if self._orig_db_url is not None:
            os.environ["DATABASE_URL"] = self._orig_db_url
        try:
            os.unlink(self._tmp.name)
        except OSError:
            pass

    def test_pune_admin_cannot_create_nashik_mandi(self):
        with self.assertRaises(PermissionError):
            mandi_service.create_mandi_rate(
                {
                    "crop": "onion",
                    "crop_name": "Onion",
                    "district": "Nashik",
                    "market": "Lasalgaon APMC",
                    "min_price": 1800,
                    "max_price": 2400,
                    "modal_price": 2100,
                    "market_date": "2026-12-11",
                    "source": "APMC",
                },
                self.pune_admin,
            )

    def test_db_overview_and_records_rbac_and_no_secrets(self):
        overview = auth_service.get_db_storage_status(self.pune_admin["assigned_districts"])
        self.assertEqual(overview["engine"], "SQLite")
        self.assertEqual(overview["counts"]["users"], 1)  # Only Pune farmer (Pune admin has region 'Maharashtra')
        self.assertEqual(overview["counts"]["predictions"], 1)
        self.assertEqual(overview["counts"]["soil_ocr"], 1)
        self.assertEqual(overview["counts"]["expenses"], 1)
        self.assertEqual(overview["counts"]["mandi_rates"], 1)
        self.assertEqual(overview["counts"]["mandi_audit_log"], 1)

        for tbl in ("users", "predictions", "soil_ocr", "expenses", "mandi_rates", "mandi_audit_log"):
            res = auth_service.query_admin_db_records(tbl, assigned_districts=["Pune"])
            self.assertEqual(res["total"], 1, f"Expected 1 Pune-scoped row in {tbl}")
            row = res["rows"][0]
            self.assertNotIn("password_hash", row)
            self.assertNotIn("salt", row)


if __name__ == "__main__":
    unittest.main()
