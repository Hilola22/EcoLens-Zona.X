import React, { useMemo, useState } from 'react';
import {
  X,
  SlidersHorizontal,
  Columns2,
  Upload,
  AlertCircle,
  Calendar,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { getGeometryCentroid, formatCoords } from '../utils/geo';
import { HistoricalImageryEntry } from '../types/forest';

/**
 * Generates an SVG data-URI representing a clearly labeled SYNTHETIC demo satellite patch
 * (never pretending to be real historical Sentinel-2 imagery) for testing the comparison slider.
 */
function buildSyntheticSatellitePreviewSvg(
  variant: 'before' | 'after',
  incidentId: string,
  ndvi: number | null,
  cause: string
): string {
  const isAfter = variant === 'after';
  const bg = isAfter ? '#2b3428' : '#1b3b24';
  const canopyColor = isAfter ? '#325a36' : '#266334';
  const patchColor =
    cause === 'possible_wildfire'
      ? '#4a261e'
      : cause === 'possible_construction'
        ? '#9c8f7a'
        : '#7a5c3e';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
    <rect width="640" height="400" fill="${bg}"/>
    <g opacity="0.65">
      <circle cx="110" cy="95" r="90" fill="${canopyColor}"/>
      <circle cx="260" cy="140" r="120" fill="#1e4d29"/>
      <circle cx="490" cy="110" r="115" fill="${canopyColor}"/>
      <circle cx="170" cy="300" r="105" fill="#1d4a28"/>
      <circle cx="460" cy="310" r="125" fill="${canopyColor}"/>
    </g>
    <path d="M0,210 Q180,170 350,245 T640,210" fill="none" stroke="#6d786b" stroke-width="5" opacity="0.5"/>
    ${
      isAfter
        ? `<polygon points="245,145 385,138 405,248 265,260 232,195" fill="${patchColor}" stroke="#DC2626" stroke-width="3" stroke-dasharray="6,4"/>`
        : `<polygon points="245,145 385,138 405,248 265,260 232,195" fill="#2b753b" stroke="#22C55E" stroke-width="2" stroke-dasharray="4,4" opacity="0.85"/>`
    }
    <rect x="14" y="14" width="248" height="28" rx="4" fill="rgba(0,0,0,0.68)"/>
    <text x="24" y="33" fill="#FDE68A" font-family="monospace" font-size="12" font-weight="bold">SYNTHETIC DEMO COMPOSITE (${variant.toUpperCase()})</text>
    <rect x="14" y="356" width="265" height="28" rx="4" fill="rgba(0,0,0,0.68)"/>
    <text x="24" y="374" fill="#E2E8F0" font-family="monospace" font-size="11">${incidentId} · Mean NDVI: ${ndvi !== null ? ndvi.toFixed(2) : 'N/A'}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const BeforeAfterModal: React.FC = () => {
  const {
    beforeAfterIncidentId,
    closeBeforeAfter,
    allIncidents,
    historicalImagery,
    saveHistoricalImagery,
    mode,
    t,
  } = useForestGuard();

  const [viewMode, setViewMode] = useState<'slider' | 'side_by_side'>('slider');
  const [sliderPct, setSliderPct] = useState<number>(50);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [showOverlay, setShowOverlay] = useState<boolean>(true);

  const [beforeDateInput, setBeforeDateInput] = useState('2018-08-12');
  const [afterDateInput, setAfterDateInput] = useState('2025-08-15');
  const [beforeUrlInput, setBeforeUrlInput] = useState('');
  const [afterUrlInput, setAfterUrlInput] = useState('');

  const incident = useMemo(
    () => allIncidents.find((i) => i.feature.properties.id === beforeAfterIncidentId) || null,
    [allIncidents, beforeAfterIncidentId]
  );

  if (!beforeAfterIncidentId || !incident) return null;

  const props = incident.feature.properties;
  const centroid = getGeometryCentroid(incident.feature.geometry);
  const storedEntry = historicalImagery.find((h) => h.incidentId === props.id) || null;

  const handleFileUpload = (side: 'before' | 'after', file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (side === 'before') setBeforeUrlInput(dataUrl);
      else setAfterUrlInput(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveImportedPair = (e: React.FormEvent) => {
    e.preventDefault();
    if (!beforeUrlInput || !afterUrlInput) return;
    const entry: HistoricalImageryEntry = {
      incidentId: props.id,
      beforeDate: beforeDateInput,
      afterDate: afterDateInput,
      beforeImageUrl: beforeUrlInput,
      afterImageUrl: afterUrlInput,
      source: 'User-imported georeferenced satellite image pair',
      isSyntheticDemo: false,
    };
    saveHistoricalImagery(entry);
  };

  const handleLoadSyntheticDemoPreview = () => {
    const entry: HistoricalImageryEntry = {
      incidentId: props.id,
      beforeDate: props.detection_start || '2018-07-15',
      afterDate: props.detection_end || '2025-08-20',
      beforeImageUrl: buildSyntheticSatellitePreviewSvg(
        'before',
        props.id,
        props.ndvi_before,
        props.presumed_cause
      ),
      afterImageUrl: buildSyntheticSatellitePreviewSvg(
        'after',
        props.id,
        props.ndvi_after,
        props.presumed_cause
      ),
      source: 'Synthetic Demo Composite Preview (Not real satellite pixels)',
      isSyntheticDemo: true,
    };
    saveHistoricalImagery(entry);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Before and After Satellite Comparison"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#121D17]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold text-[#17251D] dark:text-white">
                Before / After Satellite Comparison · {props.id}
              </h2>
              {storedEntry?.isSyntheticDemo && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                  SYNTHETIC DEMO PREVIEW
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
              <span>{props.district}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {formatCoords(centroid[0], centroid[1])}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {props.area_ha !== null ? `${props.area_ha.toFixed(2)} ha` : t.notAvailable}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-200 bg-[#F5F7F6] p-0.5 dark:border-slate-700 dark:bg-[#192820]">
              <button
                onClick={() => setViewMode('slider')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'slider'
                    ? 'bg-white text-[#163D2B] shadow-sm dark:bg-[#287A4B] dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Slider
              </button>
              <button
                onClick={() => setViewMode('side_by_side')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'side_by_side'
                    ? 'bg-white text-[#163D2B] shadow-sm dark:bg-[#287A4B] dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Synchronized Dual
              </button>
            </div>
            <button
              onClick={closeBeforeAfter}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close comparison"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!storedEntry ? (
            /* Honest Empty State */
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7F6] p-5 dark:border-slate-800 dark:bg-[#17251D] lg:col-span-7">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#17251D] dark:text-white">
                      Historical Georeferenced Imagery Not Imported for {props.id}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      To preserve scientific integrity, EcoLens never duplicates a single
                      current basemap tile and labels it as two different historical years.
                    </p>
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-medium text-[#17251D] dark:text-white">
                        How to attach historical Sentinel-2 / Planet / Maxar imagery:
                      </p>
                      <ol className="list-decimal space-y-1 pl-4">
                        <li>
                          Export July–August RGB or false-color image chips for{' '}
                          <span className="font-mono">{props.detection_start}</span> and{' '}
                          <span className="font-mono">{props.detection_end}</span> from Google Earth
                          Engine.
                        </li>
                        <li>Upload the Before and After PNG/JPG/WebP chips using the form on the right.</li>
                        <li>
                          Or, if testing the UI slider in Demo Mode, load the explicitly marked
                          synthetic composite preview below.
                        </li>
                      </ol>
                    </div>
                    {mode === 'demo' && (
                      <button
                        onClick={handleLoadSyntheticDemoPreview}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#287A4B] bg-[#E8F5EC] px-3.5 py-2 text-xs font-medium text-[#163D2B] hover:bg-[#d7eedf] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Load Synthetic Demo Preview (Test Slider)
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleSaveImportedPair}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#17251D] lg:col-span-5"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#17251D] dark:text-white">
                  <Upload className="h-4 w-4 text-[#287A4B]" />
                  Import Before / After Image Pair
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Before Date
                    </label>
                    <input
                      type="date"
                      value={beforeDateInput}
                      onChange={(e) => setBeforeDateInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      After Date
                    </label>
                    <input
                      type="date"
                      value={afterDateInput}
                      onChange={(e) => setAfterDateInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Before Image (Upload PNG/JPG or paste URL)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload('before', e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-[#E8F5EC] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#163D2B] dark:text-slate-300"
                  />
                  <input
                    type="text"
                    placeholder="Or image URL..."
                    value={beforeUrlInput}
                    onChange={(e) => setBeforeUrlInput(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    After Image (Upload PNG/JPG or paste URL)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload('after', e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-[#E8F5EC] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#163D2B] dark:text-slate-300"
                  />
                  <input
                    type="text"
                    placeholder="Or image URL..."
                    value={afterUrlInput}
                    onChange={(e) => setAfterUrlInput(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!beforeUrlInput || !afterUrlInput}
                  className="w-full rounded-lg bg-[#163D2B] px-4 py-2 text-xs font-medium text-white hover:bg-[#287A4B] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Save &amp; Open Comparison
                </button>
              </form>
            </div>
          ) : (
            /* Loaded Comparison Viewer */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#F5F7F6] px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-[#17251D]">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5 font-medium text-[#17251D] dark:text-white">
                    <Calendar className="h-3.5 w-3.5 text-[#287A4B]" />
                    Before: <span className="font-mono">{storedEntry.beforeDate}</span>
                  </span>
                  <span className="flex items-center gap-1.5 font-medium text-[#17251D] dark:text-white">
                    <Calendar className="h-3.5 w-3.5 text-red-600" />
                    After: <span className="font-mono">{storedEntry.afterDate}</span>
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Source: {storedEntry.source}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={showOverlay}
                      onChange={(e) => setShowOverlay(e.target.checked)}
                      className="rounded border-slate-300 accent-[#287A4B]"
                    />
                    Loss polygon overlay
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-500">Zoom:</span>
                    {[1, 1.5, 2].map((z) => (
                      <button
                        key={z}
                        onClick={() => setZoomLevel(z)}
                        className={`rounded px-2 py-0.5 font-mono text-xs ${
                          zoomLevel === z
                            ? 'bg-[#163D2B] text-white'
                            : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {z}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {viewMode === 'slider' ? (
                <div className="relative h-[380px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950 select-none dark:border-slate-800">
                  {/* After Image (base) */}
                  <img
                    src={storedEntry.afterImageUrl}
                    alt={`After ${storedEntry.afterDate}`}
                    referrerPolicy="no-referrer"
                    style={{ transform: `scale(${zoomLevel})` }}
                    className="h-full w-full object-cover transition-transform duration-150"
                  />
                  {/* Before Image (clipped) */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
                  >
                    <img
                      src={storedEntry.beforeImageUrl}
                      alt={`Before ${storedEntry.beforeDate}`}
                      referrerPolicy="no-referrer"
                      style={{ transform: `scale(${zoomLevel})` }}
                      className="h-full w-full object-cover transition-transform duration-150"
                    />
                  </div>
                  {/* Optional Incident Vector Overlay */}
                  {showOverlay && (
                    <svg
                      viewBox="0 0 640 400"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      style={{ transform: `scale(${zoomLevel})` }}
                    >
                      <polygon
                        points="245,145 385,138 405,248 265,260 232,195"
                        fill="rgba(220,38,38,0.14)"
                        stroke="#EF4444"
                        strokeWidth="2.5"
                      />
                    </svg>
                  )}
                  {/* Divider Line */}
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                    style={{ left: `${sliderPct}%` }}
                  >
                    <div className="absolute top-1/2 -left-3.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-[10px] font-bold text-slate-800 shadow">
                      ⇄
                    </div>
                  </div>
                  {/* Date Badges */}
                  <div className="pointer-events-none absolute top-3 left-3 rounded bg-black/75 px-2.5 py-1 font-mono text-xs text-white">
                    BEFORE · {storedEntry.beforeDate}
                  </div>
                  <div className="pointer-events-none absolute top-3 right-3 rounded bg-black/75 px-2.5 py-1 font-mono text-xs text-white">
                    AFTER · {storedEntry.afterDate}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPct}
                    onChange={(e) => setSliderPct(Number(e.target.value))}
                    aria-label="Comparison slider"
                    className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="relative h-[340px] overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800">
                    <img
                      src={storedEntry.beforeImageUrl}
                      alt={`Before ${storedEntry.beforeDate}`}
                      referrerPolicy="no-referrer"
                      style={{ transform: `scale(${zoomLevel})` }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3 rounded bg-black/75 px-2.5 py-1 font-mono text-xs text-white">
                      BEFORE · {storedEntry.beforeDate}
                    </div>
                  </div>
                  <div className="relative h-[340px] overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800">
                    <img
                      src={storedEntry.afterImageUrl}
                      alt={`After ${storedEntry.afterDate}`}
                      referrerPolicy="no-referrer"
                      style={{ transform: `scale(${zoomLevel})` }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3 rounded bg-black/75 px-2.5 py-1 font-mono text-xs text-white">
                      AFTER · {storedEntry.afterDate}
                    </div>
                  </div>
                </div>
              )}

              {/* Evidence & Spectral Summary Row */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-xs text-[#64748B] dark:text-slate-400">NDVI Before</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#17251D] dark:text-white">
                    {props.ndvi_before !== null ? props.ndvi_before.toFixed(3) : t.notAvailable}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-xs text-[#64748B] dark:text-slate-400">NDVI After</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[#17251D] dark:text-white">
                    {props.ndvi_after !== null ? props.ndvi_after.toFixed(3) : t.notAvailable}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-xs text-[#64748B] dark:text-slate-400">NDVI Change</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-red-600 dark:text-red-400">
                    {props.ndvi_change !== null ? props.ndvi_change.toFixed(3) : t.notAvailable}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-xs text-[#64748B] dark:text-slate-400">Probable Cause</div>
                  <div className="mt-1 text-xs font-semibold text-[#17251D] dark:text-white">
                    {t.causes[props.presumed_cause]}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
