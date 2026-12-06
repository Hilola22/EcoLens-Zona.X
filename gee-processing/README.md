# Google Earth Engine Processing Directory

This directory contains the reproducible remote sensing pipeline for **ForestGuard AI** (Uzspace Hackathon 2026), focused on the **Bostanlyk District pilot area (`Bo‘stonliq tumani — Pilot hudud`)**.

## Official Datasets

- **Sentinel-2 L2A:** `COPERNICUS/S2_SR_HARMONIZED` (10 m optical bands)
- **Dynamic World:** `GOOGLE/DYNAMICWORLD/V1` (10 m baseline tree-cover probability & label)
- **Cloud Score+:** `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED` (cloud & cloud-shadow quality masking)
- **Copernicus DEM:** `COPERNICUS/DEM/GLO30` (30 m slope/aspect & solar illumination shadow reduction)
- **Consistent 2018 Fallback:** If fewer than 3 valid Sentinel-2 scenes exist for July–August 2018 over Bostanlyk, the script automatically falls back to `LANDSAT/LC08/C02/T1_L2` (30 m) for both historical endpoints and discloses the 30 m spatial resolution.

## Running the Pipeline

1. Open [Google Earth Engine Code Editor](https://code.earthengine.google.com/).
2. Download or copy `sentinel2_ndvi_forest_loss.js` into a new script.
3. Set `CONFIG.periodKey` (`'2018_2025'`, `'30d'`, `'15d'`, or `'custom'`).
4. Run the script and start the export tasks in the **Tasks** tab (`GeoJSON`, `Metadata`, `GeoTIFF`).
5. Import the exported `.geojson` (and optional metadata JSON) directly in **Forest Monitoring → Import Period Analysis Results**.

## Scientific Notes

- **Initial Threshold:** Configurable NDVI decrease threshold defaults to `0.20` (`NDVI_before - NDVI_after >= 0.20`) with `>= 2` valid observations per pixel and Minimum Mapping Unit `>= 0.1 ha`.
- **Accuracy Disclosure:** Automated satellite detections are candidate alerts requiring visual or field inspection; no accuracy rate is guaranteed prior to site validation.
