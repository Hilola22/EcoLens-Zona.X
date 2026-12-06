import geePipelineScript from '../../gee-processing/sentinel2_ndvi_forest_loss.js?raw';

export const GEE_CODE_EDITOR_URL = 'https://code.earthengine.google.com/';

export const OFFICIAL_GEE_DATASETS = [
  {
    id: 'COPERNICUS/S2_SR_HARMONIZED',
    label: 'Sentinel-2 SR Harmonized',
    resolution: '10 m',
    role: 'Surface reflectance (B4, B8 NDVI; B11, B12 NBR/NDBI)',
    url: 'https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED',
  },
  {
    id: 'GOOGLE/DYNAMICWORLD/V1',
    label: 'Dynamic World V1',
    resolution: '10 m',
    role: 'Baseline forest / trees mask',
    url: 'https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_DYNAMICWORLD_V1',
  },
  {
    id: 'GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED',
    label: 'Cloud Score+ S2',
    resolution: '10 m',
    role: 'Cloud & cloud-shadow quality masking (cs_cdf)',
    url: 'https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED',
  },
  {
    id: 'COPERNICUS/DEM/GLO30',
    label: 'Copernicus DEM GLO-30',
    resolution: '30 m',
    role: 'Slope, aspect & solar illumination terrain-shadow correction',
    url: 'https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_DEM_GLO30',
  },
] as const;

export function getGeeScriptContent(): string {
  return geePipelineScript;
}
