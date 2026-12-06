import React from 'react';
import { X, Satellite, AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';

export const MethodologyModal: React.FC = () => {
  const { methodologyOpen, setMethodologyOpen, detectionParams } = useForestGuard();

  if (!methodologyOpen) return null;

  const steps = [
    'Acquire Sentinel-2 Level-2A surface reflectance imagery (10 m NIR B8, Red B4; 20 m SWIR B11/B12).',
    `Apply SCL / QA60 cloud, cloud shadow, and snow masking (max cloud threshold: ${detectionParams.cloudMaskMaxPct}%).`,
    `Build comparable July–August median summer composites for ${detectionParams.baselineYear} and ${detectionParams.comparisonYear} to minimize seasonal phenology bias.`,
    `Establish a baseline forest/non-forest mask (NDVI >= ${detectionParams.baselineForestNdviMin} cross-checked with ESA WorldCover / Hansen baseline).`,
    'Compute NDVI = (NIR - RED) / (NIR + RED) for both 2018 and 2025 composites.',
    'Compute NDVI loss difference: NDVI_loss = NDVI_2018 - NDVI_2025 (or negative ΔNDVI).',
    `Identify candidate vegetation-loss pixels inside the baseline forest mask exceeding ΔNDVI <= ${detectionParams.ndviLossThreshold}.`,
    'Apply morphological/connected-pixel filtering to remove isolated single-pixel noise.',
    `Group connected pixels into polygon patches and enforce Minimum Mapping Unit (MMU) >= ${detectionParams.minMappingUnitHa} ha.`,
    'Compute geodesic patch area in hectares and extract DEM slope, water/road proximity, and FIRMS intersections.',
    'Export raster masks as GeoTIFF and incident patch polygons as GeoJSON for verification and inspection.',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Remote Sensing Detection Methodology"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8F5EC] text-[#163D2B] dark:bg-[#1C3327] dark:text-[#74C69D]">
              <Satellite className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#17251D] dark:text-white">
                Forest Loss Detection Methodology
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Sentinel-2 L2A Summer Composite Differencing &amp; Patch Vectorization
              </p>
            </div>
          </div>
          <button
            onClick={() => setMethodologyOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close methodology modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-[#F5F7F6] p-3 dark:border-slate-800 dark:bg-[#17251D]">
              <div className="text-xs text-[#64748B] dark:text-slate-400">Primary Sensor</div>
              <div className="mt-1 font-medium text-[#17251D] dark:text-white">
                Sentinel-2 L2A (10 m)
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7F6] p-3 dark:border-slate-800 dark:bg-[#17251D]">
              <div className="text-xs text-[#64748B] dark:text-slate-400">Index Formula</div>
              <div className="mt-1 font-mono text-xs font-medium text-[#17251D] dark:text-white">
                NDVI = (B8 - B4) / (B8 + B4)
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F5F7F6] p-3 dark:border-slate-800 dark:bg-[#17251D]">
              <div className="text-xs text-[#64748B] dark:text-slate-400">Minimum Mapping Unit</div>
              <div className="mt-1 font-mono text-sm font-medium tabular-nums text-[#17251D] dark:text-white">
                {detectionParams.minMappingUnitHa} ha (~10 px)
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#17251D] dark:text-white">
              <Layers className="h-4 w-4 text-[#287A4B]" />
              11-Step Google Earth Engine Processing Pipeline
            </h3>
            <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="font-mono font-semibold text-[#287A4B] tabular-nums">
                    {String(i + 1).padStart(2, '0')}.
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1 text-xs text-amber-900 dark:text-amber-200">
                <div className="font-semibold">Scientific Honesty &amp; Limitations</div>
                <p>
                  NDVI reduction alone does not prove deforestation or illegal logging. Drought
                  stress, seasonal phenology shifts, orchard pruning, mountain terrain shadows, or
                  snowmelt differences can trigger NDVI declines.
                </p>
                <p>
                  Therefore, EcoLens strictly separates <strong>candidate detections</strong>{' '}
                  from <strong>field-validated forest loss</strong>, and does not assign single-year
                  loss dates from two-endpoint (2018 vs. 2025) composites alone.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-[#64748B] dark:border-slate-800 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#287A4B]" />
              Reproducible script available in <code className="font-mono">/gee-processing/</code>
            </span>
            <button
              onClick={() => setMethodologyOpen(false)}
              className="rounded-lg bg-[#163D2B] px-4 py-2 font-medium text-white hover:bg-[#287A4B]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
