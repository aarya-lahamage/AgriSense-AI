"""
AgriSense AI — FastAPI Endpoint Integration Tests
Validates routing, request validation, response schemas, and HTTP status codes.
"""

import unittest
import sys
from pathlib import Path
from starlette.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import main


class TestApiEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(main.app)

    def test_health_check(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data.get("status"), "healthy")

    def test_agro_climatic_zones(self):
        res = self.client.get("/zones")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIsInstance(data, dict)
        self.assertGreater(len(data), 5)

    def test_predict_crop_endpoint(self):
        payload = {
            "N": 90,
            "P": 42,
            "K": 43,
            "temperature": 25.0,
            "humidity": 80.0,
            "ph": 6.5,
            "rainfall": 200.0,
        }
        res = self.client.post("/predict/crop", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("suggestions", data)
        self.assertIn("top_factors", data)
        self.assertGreater(len(data["suggestions"]), 0)

    def test_predict_fertilizer_endpoint(self):
        payload = {
            "nitrogen": 80,
            "phosphorus": 40,
            "potassium": 40,
            "ph": 7.0,
            "rainfall": 700,
            "temperature": 28.0,
            "soil_color": "Black",
            "crop": "Cotton",
        }
        res = self.client.post("/predict/fertilizer", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("suggestions", data)

    def test_predict_yield_endpoint(self):
        payload = {
            "crop": "Wheat",
            "rainfall": 650,
            "avg_temp": 20.0,
            "land_area_acres": 2.5,
            "price_per_quintal": 2275,
            "cultivation_cost": 20000,
        }
        res = self.client.post("/predict/yield", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("predicted_yield_tonnes_per_ha", data)
        self.assertIn("profit", data)

    def test_mandi_prices_endpoint(self):
        res = self.client.get("/mandi-prices")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("crops", data)

    def test_irrigation_metadata_endpoint(self):
        res = self.client.get("/irrigation/meta")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("crops", data)
        self.assertIn("methods", data)

    def test_irrigation_calculation_endpoint(self):
        payload = {
            "crop": "sugarcane",
            "stage": "mid",
            "area_acres": 3.0,
            "soil_type": "black_clay",
            "method": "drip",
            "temp_max": 33.0,
            "temp_min": 21.0,
            "pump_hp": 5.0,
            "rainfall_forecast_mm": 0.0,
        }
        res = self.client.post("/irrigation/calculate", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("pump_run_hours", data)
        self.assertIn("total_litres_day", data)

    def test_crop_succession_endpoint(self):
        res = self.client.get("/rotation/succession/cotton")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("kharif", data)
        self.assertIn("soil_health_score", data)

    def test_intercrops_endpoint(self):
        res = self.client.get("/rotation/intercrops?crop=maize")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIsInstance(data, list)
        self.assertGreater(len(data), 0)


if __name__ == "__main__":
    unittest.main()
