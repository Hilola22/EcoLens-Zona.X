# ForestGuard AI — Detect. Explain. Prioritize.

**Uzspace Hackathon 2026 · Deforestation Detection Challenge (Uzbekistan)**

ForestGuard AI is an environmental intelligence and GIS decision-support platform designed for forestry and ecology agencies in Uzbekistan, focusing on **Bostanlyk District (Tashkent Region)** as the primary pilot region and **Zaamin District (Jizzakh Region)** for expansion (2018–2025).

Rather than merely plotting vegetation declines on a map, ForestGuard AI converts satellite observations into **explainable probable-cause assessments** and **prioritized field inspection queues**.

---

## 1. Running the Application

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. No paid API keys are required to run or explore the application.

---

## 2. Implemented Features

- **Overview Dashboard**: Dynamic KPI cards (clickable to filtered pages), interactive Leaflet GIS map, annual forest loss chart, probable causes distribution, high-priority inspection queue, recent activity, and hackathon deliverables tracker.
- **Forest Monitoring GIS Workspace**: Full-width interactive Leaflet map with free Satellite/OpenStreetMap/Terrain basemaps (and automatic tile fallback), layer availability controls, color legend, live coordinate readout, distance/area measurement tool, GeoJSON export, 2018–2025 timeline selector, and slide-over Incident Side Panel.
- **Before/After Satellite Comparison**: MapBiomas Alerta-inspired draggable comparison slider and synchronized dual-view modal with zoom controls, polygon overlay, and an honest empty state when historical imagery has not yet been imported.
- **Loss Incidents Management**: Search, multi-attribute filtering (year, district, minimum area, cause, priority, inspection status), table/card views, and detailed printable incident reports.
- **Explainable Probable Cause Engine**: Multi-sensor rules combining NDVI change, dNBR, NASA FIRMS thermal detections, NDBI built-up shift, road proximity, and multi-year trajectory (`Possible logging`, `Possible wildfire`, `Possible construction-related loss`, `Possible natural degradation`, `Unknown`) with explicit scientific caveats.
- **Inspection Priority Engine**: Configurable 0–100 priority formula (`0.25 × Area + 0.25 × ProtectedArea + 0.20 × Slope + 0.15 × WaterProximity + 0.15 × Recency`), documented normalization rules, explicit incomplete-score handling when inputs are missing, score breakdown chart, and inspection dispatch.
- **Field Inspections Workflow**: Mobile-friendly local-storage prototype supporting status transitions, inspector notes, GPS copy, and local field photograph uploads.
- **Analytics Dashboard**: 7 interactive Recharts visualizations computed dynamically from deduplicated incident polygons.
- **Validation & Accuracy Dashboard**: Supports >=50 manually validated reference points, CSV/GeoJSON import, interactive validation point map, dynamic TP/FP/FN/TN confusion matrix, Precision/Recall/F1-score, and separate Hansen Global Forest Change benchmark comparison.
- **Reports & Export**: GeoJSON polygon export, CSV incident/annual/validation exports, genuine `.tif`/`.tiff` GeoTIFF archive, and printable district summary report.
- **Multilingual & Theme Support**: English (default), Uzbek Latin (`UZ`), and Russian (`RU`), plus Light/Dark mode.

---

## 3. Importing Real Satellite Processing Outputs

1. Run `/gee-processing/sentinel2_ndvi_forest_loss.js` in Google Earth Engine.
2. In ForestGuard AI, open **Settings**:
   - Upload the exported `.geojson` under **Import Forest Loss GeoJSON**. The app automatically switches to **Real Data Mode**.
   - Stage exported `.tif`/`.tiff` rasters under **Reports & Export -> GeoTIFF Archive**.
   - Import stratified validation reference points (`.csv` or `.geojson`) under **Validation**.

### Expected GeoJSON Properties

Each Feature in the `FeatureCollection` supports:
`id`, `district`, `area_ha`, `detection_start`, `detection_end`, `loss_year` (nullable), `ndvi_before`, `ndvi_after`, `ndvi_change`, `dnbr`, `ndbi_change`, `firms_match_count`, `presumed_cause`, `cause_evidence`, `evidence_quality`, `slope_deg`, `distance_to_water_m`, `distance_to_road_m`, `protected_area_overlap`, `inspection_status`, `data_source`.

### Expected Validation CSV Columns

`id,lat,lng,district,reference_label,predicted_label,reference_source,notes`

---

## 4. Data Modes & Features Requiring Real Data

- **Demo Mode (`DEMO DATA` banner)**: Loads 12 synthetic Uzbekistan fixtures and 24 starter demo validation points to test every workflow immediately. Never presented as verified official forest loss.
- **Real Data Mode**: Starts clean and computes all statistics solely from imported GeoJSON, GeoTIFFs, and validation CSVs.
- **Items requiring external GEE/GIS inputs**: Official cadastral reserve shapefiles, raster GeoTIFF tree-cover masks, historical Before/After RGB image chips, and >=50 independently photo-interpreted reference validation points.

---

## 5. Algorithms, Scoring Rules & Known Limitations

- **NDVI Formula**: `NDVI = (NIR - RED) / (NIR + RED)` using Sentinel-2 B8 and B4 (10 m); `NDVI_loss = NDVI_2018 - NDVI_2025`.
- **Priority Formula**: `0.25 × AreaScore + 0.25 × ProtectedAreaScore + 0.20 × SlopeScore + 0.15 × WaterProximityScore + 0.15 × RecencyScore`. Missing inputs are never silently coerced to zero.
- **Limitations**:
  - NDVI declines alone do not prove illegal deforestation (drought, orchard pruning, or mountain terrain shadows can reduce NDVI).
  - Priority scores are heuristic inspection triage aids, not calibrated landslide predictions or legal probabilities.
  - Field inspection state persists in browser `localStorage` for hackathon prototyping rather than a multi-user database backend.
