import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Download,
  FileJson,
  FileSpreadsheet,
  HardDrive,
  MapPin,
  Plus,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useForestGuard } from '../context/ForestGuardContext';
import { ForestMap, MapMarkerOverlay } from '../components/ForestMap';
import {
  HANSEN_ANNUAL_CHART_DATA,
  HANSEN_BOSTANLYK_BOUNDARY,
  HANSEN_METADATA,
} from '../data/hansenBostanlykAdapter';
import { buildSample52ValidationCsv } from '../data/uzbekistanDemoData';
import {
  exportCsvRows,
  exportIncidentsAsGeoJson,
  getGeometryCentroid,
  parseValidationCsv,
} from '../utils/geo';
import { ImportedGeoTiffRecord, ReferenceLabel, ValidationPoint } from '../types/forest';

export const ReportsPage: React.FC = () => {
  const {
    mode,
    getPeriodAnalysis,
    validationPoints,
    validationMetrics,
    importValidationPoints,
    addValidationPoint,
    geotiffs,
    addGeoTiff,
    removeGeoTiff,
    setMethodologyOpen,
    tasks,
    t,
  } = useForestGuard();

  const { enrichedIncidents, record } = useMemo(
    () => getPeriodAnalysis('2018_2025'),
    [getPeriodAnalysis]
  );

  const isHansenActive = Boolean(
    mode === 'real' && record.datasetName?.includes('Hansen Global Forest Change')
  );

  const totalMappedHa = useMemo(
    () =>
      enrichedIncidents.reduce(
        (sum, i) => sum + (i.feature.properties.area_ha ?? 0),
        0
      ),
    [enrichedIncidents]
  );

  const annualRows = useMemo(() => {
    if (isHansenActive) {
      return HANSEN_ANNUAL_CHART_DATA.map((row) => ({
        ...row,
        sharePct:
          HANSEN_METADATA.mapped_loss_area_ha > 0
            ? (row.lossHa / HANSEN_METADATA.mapped_loss_area_ha) * 100
            : 0,
      }));
    }
    const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
    return years.map((yr) => {
      const matching = enrichedIncidents.filter(
        (i) => i.feature.properties.annual_date_supported && i.feature.properties.loss_year === yr
      );
      const lossHa = Number(
        matching.reduce((s, i) => s + (i.feature.properties.area_ha ?? 0), 0).toFixed(2)
      );
      return {
        year: yr,
        yearLabel: String(yr),
        lossHa,
        polygonCount: matching.length,
        sharePct: totalMappedHa > 0 ? (lossHa / totalMappedHa) * 100 : 0,
      };
    });
  }, [isHansenActive, enrichedIncidents, totalMappedHa]);

  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [newLat, setNewLat] = useState('41.7150');
  const [newLng, setNewLng] = useState('70.1250');
  const [newRef, setNewRef] = useState<ReferenceLabel>('forest_loss');
  const [newPred, setNewPred] = useState<ReferenceLabel>('forest_loss');
  const [newSource, setNewSource] = useState('High-res satellite / GPS field check');

  // GeoTIFF staging
  const [tiffLayerType, setTiffLayerType] =
    useState<ImportedGeoTiffRecord['layerType']>('ndvi_diff');
  const [tiffError, setTiffError] = useState<string | null>(null);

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

  const handleExportPolygonsCsv = () => {
    exportCsvRows(
      'ecolens_bostanlyk_polygons.csv',
      ['id', 'district', 'lat', 'lng', 'area_ha', 'loss_year', 'data_source'],
      enrichedIncidents.map(({ feature }) => {
        const p = feature.properties;
        const [lat, lng] = getGeometryCentroid(feature.geometry);
        return [
          p.id,
          p.district,
          lat.toFixed(5),
          lng.toFixed(5),
          p.area_ha,
          p.loss_year,
          p.data_source,
        ];
      })
    );
  };

  const handleExportAnnualCsv = () => {
    exportCsvRows(
      'ecolens_bostanlyk_annual_2018_2025.csv',
      ['year', 'polygon_count', 'loss_ha', 'share_pct'],
      annualRows.map((r) => [
        r.year,
        r.polygonCount,
        r.lossHa.toFixed(isHansenActive ? 4 : 2),
        r.sharePct.toFixed(1),
      ])
    );
  };

  const handleValidationUpload = (file: File | null) => {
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
                  referenceSource: String(pr.reference_source || 'GeoJSON import'),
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
            setImportMsg(`${pts.length} pts`);
          } else {
            setImportError('Invalid GeoJSON FeatureCollection.');
          }
        } catch {
          setImportError('Invalid JSON/GeoJSON file.');
        }
      } else {
        const res = parseValidationCsv(text);
        if (res.error) setImportError(res.error);
        else {
          importValidationPoints(res.points, true);
          setImportMsg(`${res.points.length} pts`);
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
      id: `MAN-${String(validationPoints.length + 1).padStart(3, '0')}`,
      lat,
      lng,
      district: 'Bostanlyk District',
      referenceLabel: newRef,
      predictedLabel: newPred,
      referenceSource: newSource,
      notes: '',
      validatedAt: new Date().toISOString().slice(0, 10),
      isDemo: false,
    });
  };

  const handleGeoTiffUpload = (file: File | null) => {
    setTiffError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.tif') && !file.name.toLowerCase().endsWith('.tiff')) {
      setTiffError('Only .tif / .tiff GeoTIFF files are supported.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      addGeoTiff({
        id: `TIF-${Date.now()}`,
        fileName: file.name,
        layerType: tiffLayerType,
        regionId: 'bostanlyk',
        sizeBytes: file.size,
        importedAt: new Date().toISOString().slice(0, 10),
        dataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const pct = (v: number | null) => (v !== null ? `${(v * 100).toFixed(1)}%` : t.notAvailable);
  const approvedInspections = tasks.filter(
    (tk) => tk.stage === 'approved' || tk.stage === 'completed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#287A4B] dark:text-[#74C69D]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{t.pilotBadge}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
            {t.reportsUi.title}
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            {t.reportsUi.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMethodologyOpen(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#17251D] transition-colors hover:border-[#287A4B] dark:border-slate-700 dark:bg-[#121D17] dark:text-white"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#287A4B]" />
          <span>{t.reportsUi.openMethodologyBtn}</span>
        </button>
      </div>

      {/* Export Action Grid */}
      <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() =>
            exportIncidentsAsGeoJson(
              enrichedIncidents.map((i) => i.feature),
              'ecolens_bostanlyk_2018_2025.geojson'
            )
          }
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
        >
          <FileJson className="h-5 w-5 shrink-0 text-[#287A4B]" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#17251D] dark:text-white">
              {t.reportsUi.exportGeoJsonTitle}
            </div>
            <div className="truncate text-[11px] text-slate-500">
              {t.reportsUi.exportGeoJsonSub}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleExportPolygonsCsv}
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
        >
          <FileSpreadsheet className="h-5 w-5 shrink-0 text-[#287A4B]" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#17251D] dark:text-white">
              {t.reportsUi.exportCsvTitle}
            </div>
            <div className="truncate text-[11px] text-slate-500">
              {t.reportsUi.exportCsvSub}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleExportAnnualCsv}
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
        >
          <Download className="h-5 w-5 shrink-0 text-[#287A4B]" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#17251D] dark:text-white">
              {t.reportsUi.exportAnnualCsvTitle}
            </div>
            <div className="truncate text-[11px] text-slate-500">
              {t.reportsUi.exportAnnualCsvSub}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
        >
          <Printer className="h-5 w-5 shrink-0 text-[#163D2B] dark:text-[#9CE0B6]" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#17251D] dark:text-white">
              {t.reportsUi.printReportTitle}
            </div>
            <div className="truncate text-[11px] text-slate-500">
              {t.reportsUi.printReportSub}
            </div>
          </div>
        </button>
      </div>

      {/* District Summary + 2018-2025 Annual Statistics */}
      <article className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-[#17251D] dark:text-white">
              {t.reportsUi.summaryTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.reportsUi.historicalRefNote}</p>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {new Date().toISOString().slice(0, 10)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.overviewUi.mappedLossLabel}</div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#DC2626]">
              {totalMappedHa.toFixed(isHansenActive ? 4 : 2)} {t.common.hectares}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.overviewUi.mappedPolygonsLabel}</div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#17251D] dark:text-white">
              {enrichedIncidents.length}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.kpi.completedInspections}</div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#287A4B]">
              {approvedInspections}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.reportsUi.f1Score}</div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#17251D] dark:text-white">
              {pct(validationMetrics.f1)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="mb-3 text-xs font-semibold text-[#17251D] dark:text-white">
              {t.reportsUi.annualBreakdownTitle}
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={annualRows} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} opacity={0.6} />
                  <XAxis dataKey="yearLabel" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit={` ${t.common.hectares}`} />
                  <Tooltip
                    formatter={(val) => [
                      `${Number(val ?? 0).toFixed(isHansenActive ? 4 : 2)} ${t.common.hectares}`,
                      t.reportsUi.areaCol,
                    ]}
                    contentStyle={{ borderRadius: 10, fontSize: 12 }}
                  />
                  <Bar dataKey="lossHa" fill="#287A4B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800 lg:col-span-5">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-[#F7F8F7] text-[#64748B] dark:border-slate-800 dark:bg-[#192820]">
                <tr>
                  <th className="px-3 py-2 font-medium">{t.reportsUi.yearCol}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.reportsUi.polygonsCol}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.reportsUi.areaCol}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.reportsUi.shareCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums dark:divide-slate-800">
                {annualRows.map((r) => (
                  <tr key={r.year}>
                    <td className="px-3 py-2 font-semibold text-[#17251D] dark:text-white">{r.year}</td>
                    <td className="px-3 py-2 text-right">{r.polygonCount}</td>
                    <td className="px-3 py-2 text-right">{r.lossHa.toFixed(isHansenActive ? 4 : 2)}</td>
                    <td className="px-3 py-2 text-right text-slate-500">{r.sharePct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </article>

      {/* Scientific Validation & Accuracy Assessment Section */}
      <section className="no-print space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-[#17251D] dark:text-white">
              {t.reportsUi.validationTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
              {t.reportsUi.validationSub}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#287A4B]">
              <Upload className="h-3.5 w-3.5" />
              <span>{t.reportsUi.importValidation}</span>
              <input
                type="file"
                accept=".csv,.json,.geojson"
                onChange={(e) => handleValidationUpload(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const res = parseValidationCsv(buildSample52ValidationCsv());
                importValidationPoints(
                  res.points.map((p) => ({ ...p, isDemo: true })),
                  true
                );
                setImportMsg('52');
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium hover:border-[#287A4B] dark:border-slate-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#287A4B]" />
              <span>{t.reportsUi.loadDemoValidation}</span>
            </button>
            <button
              type="button"
              disabled={validationPoints.length === 0}
              onClick={() =>
                exportCsvRows(
                  'ecolens_validation_points.csv',
                  ['id', 'lat', 'lng', 'district', 'reference_label', 'predicted_label', 'notes'],
                  validationPoints.map((v) => [
                    v.id,
                    v.lat,
                    v.lng,
                    v.district,
                    v.referenceLabel,
                    v.predictedLabel,
                    v.notes,
                  ])
                )
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.reportsUi.exportValidationCsv}</span>
            </button>
          </div>
        </div>

        {/* Honest Validation Status Banner */}
        {!validationMetrics.meetsFiftyPointTarget ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{t.reportsUi.validationNotValidated}</span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-[#E8F5EC] p-3.5 text-xs text-[#163D2B] dark:border-emerald-900/50 dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#287A4B]" />
            <span>{t.reportsUi.validationTargetMet}</span>
          </div>
        )}

        {importError && <div className="text-xs text-[#DC2626]">{importError}</div>}
        {importMsg && <div className="text-xs text-[#287A4B]">+{importMsg}</div>}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.reportsUi.sampleCount}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums">
              {validationMetrics.total} <span className="text-xs font-normal text-slate-400">/ 50</span>
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.reportsUi.precision}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#287A4B]">
              {pct(validationMetrics.precision)}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.reportsUi.recall}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#287A4B]">
              {pct(validationMetrics.recall)}
            </div>
          </div>
          <div className="rounded-xl bg-[#F7F8F7] p-3.5 dark:bg-[#192820]">
            <div className="text-[11px] text-[#64748B]">{t.reportsUi.f1Score}</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#163D2B] dark:text-[#9CE0B6]">
              {pct(validationMetrics.f1)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
              <h3 className="mb-3 text-xs font-semibold text-[#17251D] dark:text-white">
                {t.reportsUi.confusionMatrix}
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div />
                <div className="font-medium text-slate-500">Pred +</div>
                <div className="font-medium text-slate-500">Pred −</div>
                <div className="flex items-center justify-end pr-2 font-medium text-slate-500">
                  Ref +
                </div>
                <div className="rounded-lg bg-[#E8F5EC] p-2.5 dark:bg-[#1E3B2B]">
                  <div className="text-[10px] text-slate-500">TP</div>
                  <div className="font-mono text-lg font-bold tabular-nums">{validationMetrics.tp}</div>
                </div>
                <div className="rounded-lg bg-amber-50 p-2.5 dark:bg-amber-950/30">
                  <div className="text-[10px] text-slate-500">FN</div>
                  <div className="font-mono text-lg font-bold tabular-nums">{validationMetrics.fn}</div>
                </div>
                <div className="flex items-center justify-end pr-2 font-medium text-slate-500">
                  Ref −
                </div>
                <div className="rounded-lg bg-red-50 p-2.5 dark:bg-red-950/30">
                  <div className="text-[10px] text-slate-500">FP</div>
                  <div className="font-mono text-lg font-bold tabular-nums text-[#DC2626]">
                    {validationMetrics.fp}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F7F8F7] p-2.5 dark:bg-[#192820]">
                  <div className="text-[10px] text-slate-500">TN</div>
                  <div className="font-mono text-lg font-bold tabular-nums">{validationMetrics.tn}</div>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleAddManualPoint}
              className="rounded-xl border border-slate-200/80 p-4 text-xs dark:border-slate-800"
            >
              <div className="mb-2.5 flex items-center gap-1.5 font-semibold text-[#17251D] dark:text-white">
                <Plus className="h-4 w-4 text-[#287A4B]" />
                <span>+ Point</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newLat}
                  onChange={(e) => setNewLat(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-[#192820]"
                />
                <input
                  type="text"
                  value={newLng}
                  onChange={(e) => setNewLng(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-[#192820]"
                />
                <select
                  value={newRef}
                  onChange={(e) => setNewRef(e.target.value as ReferenceLabel)}
                  className="rounded-lg border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-[#192820]"
                >
                  <option value="forest_loss">Ref: Loss</option>
                  <option value="no_loss">Ref: No Loss</option>
                </select>
                <select
                  value={newPred}
                  onChange={(e) => setNewPred(e.target.value as ReferenceLabel)}
                  className="rounded-lg border border-slate-200 px-2 py-1.5 dark:border-slate-700 dark:bg-[#192820]"
                >
                  <option value="forest_loss">Pred: Loss</option>
                  <option value="no_loss">Pred: No Loss</option>
                </select>
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-[#192820]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#163D2B] px-3.5 py-1.5 font-medium text-white hover:bg-[#287A4B]"
                >
                  +
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-7">
            <ForestMap
              heightClass="h-[290px] sm:h-[320px]"
              incidentsOverride={[]}
              pilotBostanlykOnly={true}
              boundaryOverrideGeoJson={HANSEN_BOSTANLYK_BOUNDARY}
              markerOverlays={validationMarkerOverlays}
              legendVariant="validation"
              compactDefault={true}
              showFullControls={false}
            />
          </div>
        </div>
      </section>

      {/* GeoTIFF Archive & Scientific Limitations (Expandable Technical Details) */}
      <details className="no-print group rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[#17251D] dark:text-white">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[#287A4B]" />
            <span>
              {t.reportsUi.geotiffArchiveTitle} &amp; {t.reportsUi.limitationsTitle}
            </span>
            <span className="text-xs font-normal text-[#64748B] dark:text-slate-400">
              · {t.common.technicalDetails}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>

        <div className="grid grid-cols-1 gap-5 border-t border-slate-100 p-5 dark:border-slate-800 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#17251D] dark:text-white">
                  <HardDrive className="h-4 w-4 text-[#287A4B]" />
                  {t.reportsUi.geotiffArchiveTitle}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">{t.reportsUi.geotiffArchiveSub}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={tiffLayerType}
                  onChange={(e) =>
                    setTiffLayerType(e.target.value as ImportedGeoTiffRecord['layerType'])
                  }
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#192820]"
                >
                  <option value="ndvi_diff">NDVI Diff</option>
                  <option value="forest_cover_2018">Forest 2018</option>
                  <option value="forest_cover_2025">Forest 2025</option>
                  <option value="tree_cover_raster">Tree Cover</option>
                </select>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#287A4B]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t.reportsUi.stageGeotiff}</span>
                  <input
                    type="file"
                    accept=".tif,.tiff"
                    onChange={(e) => handleGeoTiffUpload(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            {tiffError && <p className="mt-2 text-xs text-[#DC2626]">{tiffError}</p>}
            <div className="mt-3">
              {geotiffs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800">
                  {t.reportsUi.noGeotiff}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                  {geotiffs.map((g) => (
                    <div key={g.id} className="flex items-center justify-between py-2">
                      <div className="min-w-0">
                        <span className="font-mono font-semibold">{g.fileName}</span>
                        <span className="ml-2 text-slate-500">
                          ({(g.sizeBytes / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={g.dataUrl}
                          download={g.fileName}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#E8F5EC] px-2.5 py-1 font-medium text-[#163D2B]"
                        >
                          <Download className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => removeGeoTiff(g.id)}
                          className="p-1 text-slate-400 hover:text-[#DC2626]"
                          aria-label={t.common.close}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 p-4 text-xs dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-[#17251D] dark:text-white">
                {t.reportsUi.limitationsTitle}
              </h3>
              <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">
                {t.reportsUi.limitationsBody}
              </p>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800">
              Hansen Global Forest Change v1.13 · ESA WorldCover 2021 (10 m) · Copernicus Sentinel-2
            </div>
          </div>
        </div>
      </details>
    </div>
  );
};
