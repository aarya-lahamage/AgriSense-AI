"""
AgriSense AI — Weather Service & Soil Card OCR Unit Tests
Validates multi-provider weather fallback, strict no-fabrication on total failure,
and OCR JSON/value parsing.
"""

import unittest
from unittest.mock import patch
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import weather_service
import ocr_service


class TestWeatherService(unittest.TestCase):
    def setUp(self):
        weather_service._WEATHER_CACHE.clear()

    def test_met_no_fallback_when_open_meteo_fails(self):
        sample_met = {
            "current": {"temperature_2m": 29.5, "relative_humidity_2m": 42.0, "wind_speed_10m": 8.2},
            "daily": {"time": ["2026-12-11"], "temperature_2m_max": [31.0], "temperature_2m_min": [18.0], "precipitation_sum": [0.0], "wind_speed_10m_max": [10.0], "relative_humidity_2m_mean": [42.0]},
            "source": "MET Norway Live Forecast API",
        }
        with patch.object(weather_service, "_fetch_open_meteo", side_effect=RuntimeError("Open-Meteo HTTP 429")):
            with patch.object(weather_service, "_fetch_met_no", return_value=sample_met):
                res = weather_service.fetch_live_weather(18.5204, 73.8567)
                self.assertEqual(res["source"], "MET Norway Live Forecast API")
                self.assertEqual(res["current"]["temperature_2m"], 29.5)

    def test_raises_when_all_providers_fail_no_fabrication(self):
        with patch.object(weather_service, "_fetch_open_meteo", side_effect=RuntimeError("fail 1")):
            with patch.object(weather_service, "_fetch_met_no", side_effect=RuntimeError("fail 2")):
                with patch.object(weather_service, "_fetch_wttr", side_effect=RuntimeError("fail 3")):
                    with self.assertRaises(RuntimeError):
                        weather_service.fetch_live_weather(18.5204, 73.8567)


class TestOcrParsing(unittest.TestCase):
    def test_clean_val_handles_float_int_str(self):
        self.assertEqual(ocr_service._clean_val(7.4), 7.4)
        self.assertEqual(ocr_service._clean_val(180), 180.0)
        self.assertEqual(ocr_service._clean_val("24,5"), 24.5)
        self.assertIsNone(ocr_service._clean_val(None))
        self.assertIsNone(ocr_service._clean_val(True))

    def test_parse_vision_json_with_fences(self):
        raw = '```json\n{"raw_text": "pH 7.2 N 190", "extracted": {"pH": 7.2, "N": 190}}\n```'
        parsed = ocr_service._parse_vision_json(raw)
        self.assertEqual(parsed["extracted"]["pH"], 7.2)
        self.assertEqual(parsed["extracted"]["N"], 190)


if __name__ == "__main__":
    unittest.main()
