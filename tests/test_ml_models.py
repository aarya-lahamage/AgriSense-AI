"""
AgriSense AI — Machine Learning Model Unit Tests
Validates Crop Recommendation Random Forest, Fertilizer ExtraTrees,
and Agro-Climatic Yield & Profit prediction engines.
"""

import unittest
import os
import sys
from pathlib import Path
import numpy as np

# Ensure backend directory is in python path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import joblib
import fertilizer_service
import yield_service


class TestCropRecommendationModel(unittest.TestCase):
    def setUp(self):
        self.model_path = ROOT / "models" / "crop_model.pkl"
        self.assertTrue(self.model_path.is_file(), f"Model not found at {self.model_path}")
        self.model = joblib.load(self.model_path)

    def test_model_loaded(self):
        self.assertIsNotNone(self.model)
        self.assertEqual(len(self.model.classes_), 22)

    def test_prediction_output(self):
        # Sample features: N, P, K, temp, humidity, ph, rainfall
        sample = np.array([[90, 42, 43, 20.8, 82.0, 6.5, 202.9]])
        pred = self.model.predict(sample)
        self.assertEqual(len(pred), 1)
        self.assertIsInstance(pred[0], str)
        # Rice is typical for high rainfall & humidity
        self.assertEqual(pred[0].lower(), "rice")

    def test_predict_proba(self):
        sample = np.array([[90, 42, 43, 20.8, 82.0, 6.5, 202.9]])
        probas = self.model.predict_proba(sample)[0]
        self.assertEqual(len(probas), 22)
        self.assertAlmostEqual(float(sum(probas)), 1.0, places=4)


class TestFertilizerPrescriptionModel(unittest.TestCase):
    def test_fertilizer_prediction(self):
        # Sample for sugarcane in black soil with high nitrogen requirement
        res = fertilizer_service.top_fertilizers(
            nitrogen=120,
            phosphorus=45,
            potassium=50,
            ph=7.2,
            rainfall=850,
            temperature=30.0,
            soil_color="Black",
            crop="Sugarcane",
            top_n=3
        )
        self.assertIsInstance(res, list)
        self.assertGreater(len(res), 0)
        self.assertIn("fertilizer", res[0])
        self.assertIn("confidence", res[0])
        self.assertIn("description", res[0])


class TestAgroClimaticYieldEngine(unittest.TestCase):
    def test_yield_estimate(self):
        yield_hg, yield_tonnes = yield_service.predict_yield(
            crop="Maize",
            rainfall=750,
            avg_temp=25.0,
        )
        self.assertGreater(yield_hg, 0)
        self.assertGreater(yield_tonnes, 0)

        profit = yield_service.compute_profit(
            yield_tonnes_per_ha=yield_tonnes,
            land_area_acres=2.0,
            price_per_quintal=2200,
            cultivation_cost=25000,
        )
        self.assertIn("total_production_tonnes", profit)
        self.assertIn("estimated_revenue", profit)
        self.assertIn("estimated_profit", profit)
        self.assertGreater(profit["total_production_tonnes"], 0)


if __name__ == "__main__":
    unittest.main()
