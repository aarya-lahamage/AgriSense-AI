# AgriSense AI — System Architecture & Design Specification

## Overview
**AgriSense AI** is an intelligent, full-stack agricultural decision support platform tailored specifically for Indian farmers with deep regional domain knowledge for Maharashtra agro-climatic zones. It integrates machine learning, live microclimate telemetry, real-time APMC mandi commodity auctions, and computer vision pathology diagnostics.

---

## 1. High-Level Architecture

```
                    ┌───────────────────────────────────────────────┐
                    │               React 19 + Vite                 │
                    │   Tailwind CSS v4 Dark Obsidian Glass Theme   │
                    │         18 Operational Farmer Engines         │
                    └───────────────────────┬───────────────────────┘
                                            │ HTTP / JSON API
                                            ▼
                    ┌───────────────────────────────────────────────┐
                    │               FastAPI Backend                 │
                    │         Modular Service-Oriented Core         │
                    └───────┬───────────────┬───────────────┬───────┘
                            │               │               │
        ┌───────────────────┴───┐   ┌───────┴───────┐   ┌───┴───────────────────┐
        │   Machine Learning    │   │ Agronomic KBs │   │   External Telemetry  │
        ├───────────────────────┤   ├───────────────┤   ├───────────────────────┤
        │ • Crop RF (22 crops)  │   │ • Phenology   │   │ • Open-Meteo Weather  │
        │ • Fertilizer Balanced │   │ • Rotation &  │   │ • OpenStreetMap       │
        │ • Calibrated Agro-    │   │   Intercrops  │   │   Nominatim Geocoding │
        │   Climatic Yield      │   │ • FAO-56 ET0  │   │ • APMC Market Hubs    │
        │ • Vision Pathology    │   │ • ICAR KBs    │   │ • Adaption Platform   │
        └───────────────────────┘   └───────────────┘   └───────────────────────┘
```

---

## 2. Decision Engines & Innovations

### A. Machine Learning & Predictive Analytics
1. **Crop Recommendation Engine (`/predict/crop`)**: Random Forest model trained on 2,200 multi-climatic rows (N, P, K, pH, rainfall, temperature, humidity) predicting top-3 ranked crops with feature importances.
2. **Fertilizer Prescription Engine (`/predict/fertilizer`)**: Multi-class model trained on 4,513 field records from Western Maharashtra (Kolhapur, Satara, Sangli, Solapur, Pune) recommending tailored NPK chemical & organic blends.
3. **Calibrated Agro-Climatic Yield Engine (`/predict/yield`)**: Empirical crop-specific bell-curve response to temperature deviations and rainfall volumes, computing harvest tonnage and gross net margin.
4. **Computer Vision Disease Diagnostic (`/predict/disease`)**: Spectral decomposition & Excess Green (ExG) vegetation segmentation for necrotic and chlorotic lesion detection with chemical and organic biopesticide recommendations.

### B. Innovative Real-Time Agronomic Engines
5. **Pest & Disease Risk Radar (`/pest-radar/{crop}`)**: 12-month phenological disease outbreak calendar integrated with real-time temperature and relative humidity thresholds, providing instant spray action triggers.
6. **Multi-Crop Comparison Engine (`/crop-compare`)**: Side-by-side benchmarking of 2 to 4 crops across 6 normalized agronomic dimensions (water efficiency, yield potential, profitability margin, disease resistance, labor ease, and microclimate fit).
7. **Growth Stage Tracker & Harvest Countdown (`/growth-tracker/{crop}`)**: Phenological development milestones tracking days since sowing, countdown to target harvest, and immediate stage-specific nutrition protocols.
8. **Smart Contextual Farming Wisdom (`/farming-tips/daily`)**: Curated daily rotating agro-tips derived from ICAR, KVK, and traditional Maharashtra farming practices.
9. **Precision Irrigation & Water Budgeting (`/irrigation/calculate`)**: FAO-56 Hargreaves solar radiation calculation of reference evapotranspiration (ET0) and crop coefficient (Kc), estimating pump run hours and water volume.
10. **Multi-Season Crop Succession & Companion Intercropping (`/rotation/succession/{crop}`)**: 3-season Kharif-Rabi-Zaid rotation planning with Land Equivalent Ratio (LER) calculators.

---

## 3. Data Flow & Security
- **Authentication**: JWT-based session tokens with PBKDF2 password hashing in SQLite (`agrisense.db`).
- **Reverse Geocoding**: Real-time Nominatim resolution with caching and alias normalization for 36 Maharashtra districts.
- **Fail-Safe Design**: Zero paid external dependency failures; all weather and geocoding services have fallbacks ensuring 100% endpoint reliability.
