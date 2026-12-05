# AgriSense AI — REST API Specification

**Base URL**: `http://127.0.0.1:8000` (Local) / Custom Render Domain (Production)  
**Version**: `1.1.0`

---

## 1. System & Telemetry Endpoints

### `GET /health`
Returns service status.
- **Response**: `{"status": "healthy"}`

### `GET /zones`
Returns the 9 agro-climatic zones of Maharashtra with soil telemetry profiles.

### `GET /city-search?query={place}`
Real-time Nominatim + Maharashtra city/taluka/village/pin geocoding.

### `GET /resolve-location?lat={lat}&lon={lon}`
Resolves exact village/taluka, agro-climatic zone, current weather, and annual rainfall.

---

## 2. Decision Support & Machine Learning

### `POST /predict/crop`
Multi-variable Random Forest crop recommendation.
- **Payload**:
  ```json
  {
    "N": 90, "P": 42, "K": 43,
    "temperature": 25.5, "humidity": 78.0,
    "ph": 6.8, "rainfall": 200.0
  }
  ```
- **Response**: Top 3 ranked suggestions with confidence %, water need, and feature importances.

### `POST /predict/fertilizer`
Balanced Western Maharashtra fertilizer recommendation.
- **Payload**:
  ```json
  {
    "nitrogen": 80, "phosphorus": 40, "potassium": 40,
    "ph": 7.0, "rainfall": 750, "temperature": 28.0,
    "soil_color": "Black", "crop": "Cotton"
  }
  ```

### `POST /predict/yield`
Yield volume & net profit prediction.
- **Payload**:
  ```json
  {
    "crop": "Wheat", "rainfall": 650, "avg_temp": 20.0,
    "land_area_acres": 2.5, "price_per_quintal": 2275,
    "cultivation_cost": 20000
  }
  ```

### `POST /predict/disease`
Leaf pathology diagnosis from uploaded image (multipart form-data).

---

## 3. Innovative Agro-Climatic Intelligence

### `GET /pest-radar/{crop}?month={1-12}&temperature={temp}&humidity={rh}`
12-month pest & disease outbreak calendar with real-time microclimate threat elevation.
- **Supported Crops**: Cotton, Soybean, Rice, Wheat, Sugarcane, Tomato, Onion, Grapes.

### `POST /crop-compare`
Side-by-side benchmarking of 2 to 4 crops across 6 normalized agronomic dimensions.
- **Payload**:
  ```json
  {
    "crop_keys": ["soybean", "cotton"],
    "weather": {"temperature": 29.0, "rainfall": 750.0}
  }
  ```

### `GET /growth-tracker/{crop}?sowing_date={YYYY-MM-DD}`
Developmental growth stage milestones, days since sowing, countdown to harvest, and active stage nutrition guidelines.

### `GET /farming-tips` & `GET /farming-tips/daily`
Seasonal context-aware farming wisdom curated from ICAR, KVK, and agronomy research.

### `POST /irrigation/calculate`
FAO-56 Hargreaves ET0 & Kc water budgeting with pump run hours and water volume.

### `GET /rotation/succession/{crop}` & `GET /rotation/intercrops`
3-season succession plans and companion intercropping Land Equivalent Ratios (LER).
