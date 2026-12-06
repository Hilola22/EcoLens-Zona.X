import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Upload,
  Plus,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { ForestMap, MapMarkerOverlay } from '../components/ForestMap';
import { HANSEN_BOSTANLYK_BOUNDARY } from '../data/hansenBostanlykAdapter';
import { buildSample52ValidationCsv } from '../data/uzbekistanDemoData';
import { exportCsvRows, parseValidationCsv } from '../utils/geo';
import { ReferenceLabel, ValidationPoint } from '../types/forest';

export const ValidationPage: React.FC = () => {
  const {
    validationPoints,
    validationMetrics,
    importValidationPoints,
    addValidationPoint,
    mode,
    t,
  } = useForestGuard();

  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Manual validation point form
  const [newLat, setNewLat] = useState('41.7150');
  const [newLng, setNewLng] = useState('70.1250');
  const [newDistrict, setNewDistrict] = useState('Bostanlyk District');
  const [newRef, setNewRef] = useState<ReferenceLabel>('forest_loss');
  const [newPred, setNewPred] = useState<ReferenceLabel>('forest_loss');
  const [newSource, setNewSource] = useState('High-resolution Google Earth / Planet visual check');
  const [newNotes, setNewNotes] = useState('');

  const validationMarkerOverlays = useMemo<MapMarkerOverlay[]>(() => {
    return validationPoints.map((pt) => {
      const isTP = pt.referenceLabel === 'forest_loss' && pt.predictedLabel === 'forest_loss';
      const isFP = pt.referenceLabel === 'no_loss' && pt.predictedLabel === 'forest_loss';
      const isFN = pt.referenceLabel === 'forest_loss' && pt.predictedLabel === 'no_loss';
      const color = isTP ? '#16A34A' : isFP ? '#DC2626' : isFN ? '#F59E0B' : '#0064C8';
      const outcome = isTP ? 'TP' : isFP ? 'FP' : isFN ? 'FN' : 'TN';
      return {
        id: pt.id,
        coords: [pt.lat, pt.lng],
        label: `${pt.id} (${outcome})`,
        subtitle: pt.referenceSource,
        color,
        radius: 6,
      };
    });
  }, [validationPoints]);

  const handleFileUpload = (file: File | null) => {
    if (!file) return;
    setImportError(null);
    setImportMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      if (file.name.endsWith('.json') || file.name.endsWith('.geojson')) {
        try {
          const parsed = JSON.parse(text);
          if (parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
            const pts: ValidationPoint[] = parsed.features
              .filter((f: GeoJSON.Feature) => f.geometry?.type === 'Point')
              .map((f: GeoJSON.Feature, idx: number) => {
                const coords = (f.geometry as GeoJSON.Point).coordinates;
                const pr = (f.properties || {}) as Record<string, unknown>;
                return {
                  id: String(pr.id || `GEO-VAL-${idx + 1}`),
                  lng: Number(coords[0]),
                  lat: Number(coords[1]),
                  district: String(pr.district || 'Bostanlyk District'),
                  referenceLabel:
                    String(pr.reference_label || pr.referenceLabel) === 'forest_loss'
                      ? 'forest_loss'
                      : 'no_loss',
                  predictedLabel:
                    String(pr.predicted_label || pr.predictedLabel) === 'forest_loss'
                      ? 'forest_loss'
                      : 'no_loss',
                  referenceSource: String(pr.reference_source || 'Imported GeoJSON point'),
                  notes: String(pr.notes || ''),
                  validatedAt: new Date().toISOString().slice(0, 10),
                  isDemo: false,
                };
              });
            if (pts.length === 0) {
              setImportError('No GeoJSON Point features found.');
              return;
            }
            importValidationPoints(pts, true);
            setImportMsg(`Imported ${pts.length} validation points from GeoJSON.`);
          } else {
            setImportError('Expected a GeoJSON FeatureCollection of Point features.');
          }
        } catch {
          setImportError('Invalid JSON/GeoJSON file.');
        }
      } else {
        const res = parseValidationCsv(text);
        if (res.error) setImportError(res.error);
        else {
          importValidationPoints(res.points, true);
          setImportMsg(`Imported ${res.points.length} validation points from CSV.`);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleAddManualPoint = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(newLat);
    const lng = Number(newLng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;
    addValidationPoint({
      id: `MAN-VAL-${String(validationPoints.length + 1).padStart(3, '0')}`,
      lat,
      lng,
      district: newDistrict,
      referenceLabel: newRef,
      predictedLabel: newPred,
      referenceSource: newSource,
      notes: newNotes,
      validatedAt: new Date().toISOString().slice(0, 10),
      isDemo: false,
    });
    setNewNotes('');
  };

  const pct = (v: number | null) => (v !== null ? `${(v * 100).toFixed(1)}%` : t.notAvailable);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.nav.validation} &amp; Accuracy Assessment
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Mandatory competition accuracy dashboard requiring &ge;50 manually validated reference
            points
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#163D2B] px-3 py-2 text-xs font-medium text-white hover:bg-[#287A4B]">
            <Upload className="h-3.5 w-3.5" />
            Import CSV / GeoJSON
            <input
              type="file"
              accept=".csv,.json,.geojson"
              onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
          <button
            onClick={() => {
              const res = parseValidationCsv(buildSample52ValidationCsv());
              importValidationPoints(
                res.points.map((p) => ({ ...p, isDemo: true })),
                true
              );
              setImportMsg('Loaded 52-point synthetic sample fixture for validation testing.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-[#121D17]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#287A4B]" />
            Test 52-Point Fixture
          </button>
          <button
            onClick={() =>
              exportCsvRows(
                'ecolens_validation_points.csv',
                [
                  'id',
                  'lat',
                  'lng',
                  'district',
                  'reference_label',
                  'predicted_label',
                  'reference_source',
                  'notes',
                ],
                validationPoints.map((p) => [
                  p.id,
                  p.lat,
                  p.lng,
                  p.district,
                  p.referenceLabel,
                  p.predictedLabel,
                  p.referenceSource,
                  p.notes,
                ])
              )
            }
            disabled={validationPoints.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium disabled:opacity-40 dark:border-slate-700 dark:bg-[#121D17]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Mandatory 50-Point Target Status */}
      {!validationMetrics.meetsFiftyPointTarget ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <strong>Mandatory Validation Target Incomplete:</strong> Currently{' '}
            <span className="font-mono font-bold tabular-nums">{validationMetrics.total} / 50</span>{' '}
            reference points loaded. Import at least 50 stratified random points (CSV or GeoJSON)
            verified against high-resolution imagery to complete the Uzspace competition requirement.
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-[#E8F5EC] p-4 text-xs text-[#163D2B] dark:border-emerald-900/60 dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#287A4B]" />
          <div>
            <strong>50-Point Sample Count Met:</strong>{' '}
            <span className="font-mono font-bold tabular-nums">{validationMetrics.total}</span>{' '}
            reference points evaluated.
            {mode === 'demo' &&
              ' Note: Demo Mode points are synthetic fixtures; switch to Real Data Mode with verified field/high-res points for official submission.'}
          </div>
        </div>
      )}

      {importMsg && (
        <div className="rounded-lg bg-[#E8F5EC] px-4 py-2 text-xs font-medium text-[#163D2B]">
          {importMsg}
        </div>
      )}
      {importError && (
        <div className="rounded-lg bg-red-50 px-4 py-2 text-xs font-medium text-red-700">
          {importError}
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-xs text-[#64748B]">Sample Count</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {validationMetrics.total} <span className="text-sm font-normal text-slate-400">/ 50</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-xs text-[#64748B]">Precision (TP / (TP + FP))</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#287A4B]">
            {pct(validationMetrics.precision)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-xs text-[#64748B]">Recall (TP / (TP + FN))</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#287A4B]">
            {pct(validationMetrics.recall)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121D17]">
          <div className="text-xs text-[#64748B]">F1-Score</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#163D2B] dark:text-[#9CE0B6]">
            {pct(validationMetrics.f1)}
          </div>
        </div>
      </div>

      {/* Confusion Matrix & Validation Map */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          {/* 2x2 Confusion Matrix */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="mb-3 text-sm font-semibold text-[#17251D] dark:text-white">
              Confusion Matrix
            </h2>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div />
              <div className="font-semibold text-slate-600 dark:text-slate-300">Pred: Loss</div>
              <div className="font-semibold text-slate-600 dark:text-slate-300">Pred: No Loss</div>

              <div className="flex items-center justify-end pr-2 font-semibold text-slate-600 dark:text-slate-300">
                Ref: Loss
              </div>
              <div className="rounded-lg border border-emerald-200 bg-[#E8F5EC] p-3 dark:border-emerald-900 dark:bg-[#1E3B2B]">
                <div className="text-[10px] text-slate-500">True Positive (TP)</div>
                <div className="font-mono text-xl font-bold tabular-nums text-[#163D2B] dark:text-white">
                  {validationMetrics.tp}
                </div>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                <div className="text-[10px] text-slate-500">False Negative (FN)</div>
                <div className="font-mono text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                  {validationMetrics.fn}
                </div>
              </div>

              <div className="flex items-center justify-end pr-2 font-semibold text-slate-600 dark:text-slate-300">
                Ref: No Loss
              </div>
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                <div className="text-[10px] text-slate-500">False Positive (FP)</div>
                <div className="font-mono text-xl font-bold tabular-nums text-[#DC2626]">
                  {validationMetrics.fp}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-[#F5F7F6] p-3 dark:border-slate-700 dark:bg-[#192820]">
                <div className="text-[10px] text-slate-500">True Negative (TN)</div>
                <div className="font-mono text-xl font-bold tabular-nums">
                  {validationMetrics.tn}
                </div>
              </div>
            </div>
          </div>

          {/* Separate Hansen GFC Comparison */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              Comparison Against Hansen Global Forest Change (Separate Benchmark)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
              Hansen GFC (30m) is kept strictly separate from manual ground/high-resolution
              reference validation because global tree-cover products have known omission errors in
              arid mountain juniper woodlands.
            </p>
            <div className="mt-3 rounded-lg bg-[#F5F7F6] p-3 text-xs dark:bg-[#192820]">
              {mode === 'demo' ? (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>Hansen GFC Benchmark Status:</span>
                    <span className="font-medium text-amber-600">Demo Comparison Placeholder</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Real Hansen Zonal Cross-Check:</span>
                    <span>Import GEE Hansen zonal CSV to populate</span>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500">
                  {t.notAvailable} — Import Hansen GFC zonal intersection statistics from Earth
                  Engine to compare spatial agreement.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Map & Manual Entry */}
        <div className="space-y-4 lg:col-span-7">
          <ForestMap
            heightClass="h-[300px]"
            incidentsOverride={[]}
            pilotBostanlykOnly={true}
            boundaryOverrideGeoJson={HANSEN_BOSTANLYK_BOUNDARY}
            markerOverlays={validationMarkerOverlays}
            legendVariant="validation"
            compactDefault={true}
            showFullControls={false}
          />

          <form
            onSubmit={handleAddManualPoint}
            className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#121D17]"
          >
            <div className="mb-2.5 flex items-center gap-1.5 font-semibold text-[#17251D] dark:text-white">
              <Plus className="h-4 w-4 text-[#287A4B]" />
              Log Manual Reference Validation Point
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <input
                type="text"
                value={newLat}
                onChange={(e) => setNewLat(e.target.value)}
                placeholder="Latitude"
                className="rounded border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-[#192820]"
              />
              <input
                type="text"
                value={newLng}
                onChange={(e) => setNewLng(e.target.value)}
                placeholder="Longitude"
                className="rounded border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-[#192820]"
              />
              <select
                value={newRef}
                onChange={(e) => setNewRef(e.target.value as ReferenceLabel)}
                className="rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-[#192820]"
              >
                <option value="forest_loss">Ref: Forest Loss</option>
                <option value="no_loss">Ref: No Loss</option>
              </select>
              <select
                value={newPred}
                onChange={(e) => setNewPred(e.target.value as ReferenceLabel)}
                className="rounded border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-[#192820]"
              >
                <option value="forest_loss">Pred: Forest Loss</option>
                <option value="no_loss">Pred: No Loss</option>
              </select>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <input
                type="text"
                value={newDistrict}
                onChange={(e) => setNewDistrict(e.target.value)}
                placeholder="District"
                className="w-40 rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-[#192820]"
              />
              <input
                type="text"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                placeholder="Reference image / field source"
                className="min-w-[180px] flex-1 rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-[#192820]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#163D2B] px-4 py-1.5 font-medium text-white hover:bg-[#287A4B]"
              >
                Add Point
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Sampling Methodology & Limitations */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#121D17] dark:text-slate-300">
        <strong className="text-[#17251D] dark:text-white">
          Sampling Methodology &amp; Validation Limitations:
        </strong>{' '}
        Use stratified random sampling across predicted loss patches and stable forest strata (at
        least 50 independent points). Reference labels must be interpreted visually from
        high-resolution imagery (Google Earth historical archive, Planet, or field GPS checks) rather
        than the same Sentinel-2 composite used to generate predictions.
      </div>
    </div>
  );
};
