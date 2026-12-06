import React, { useState } from 'react';
import {
  ChevronDown,
  Database,
  Sliders,
  RotateCcw,
  Trash2,
  Globe,
  Sun,
  Moon,
  FileCode2,
  ExternalLink,
  Satellite,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { parseAndValidateIncidentGeoJson } from '../utils/geo';
import { downloadTextFile } from '../utils/geo';
import { buildDataSourcesCatalog } from '../services/dataCatalog';
import { DEFAULT_DETECTION_PARAMS } from '../services/localStorageService';
import { GEE_CODE_EDITOR_URL, getGeeScriptContent } from '../data/geeScriptExport';
import {
  InspectorProfile,
  Language,
  MonitoringAnalysisStatus,
  PeriodAnalysisRecord,
} from '../types/forest';

export const SettingsPage: React.FC = () => {
  const {
    mode,
    setMode,
    language,
    setLanguage,
    theme,
    toggleTheme,
    realIncidents,
    importRealIncidents,
    importPeriodAnalysis,
    clearRealIncidents,
    resetDemoData,
    detectionParams,
    setDetectionParams,
    geotiffs,
    lastImportDate,
    importRealInspectors,
    t,
  } = useForestGuard();

  const [geoJsonMsg, setGeoJsonMsg] = useState<string | null>(null);
  const [geoJsonWarnings, setGeoJsonWarnings] = useState<string[]>([]);
  const [geoJsonError, setGeoJsonError] = useState<string | null>(null);
  const [importMetadataFile, setImportMetadataFile] = useState<Record<string, unknown> | null>(null);
  const [inspectorMsg, setInspectorMsg] = useState<string | null>(null);
  const [inspectorError, setInspectorError] = useState<string | null>(null);

  const dataSources = buildDataSourcesCatalog({
    mode,
    hasRealGeoJson: realIncidents.length > 0,
    geotiffs,
    lastImportDate,
  });

  const handleDownloadGeeScript = () => {
    downloadTextFile(
      'ecolens_bostanlyk_gee.js',
      getGeeScriptContent(),
      'application/javascript;charset=utf-8'
    );
  };

  const handleMetadataUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as Record<string, unknown>;
        if (
          parsed.type === 'FeatureCollection' &&
          Array.isArray(parsed.features) &&
          parsed.features[0]?.properties
        ) {
          setImportMetadataFile(parsed.features[0].properties as Record<string, unknown>);
        } else {
          setImportMetadataFile(parsed);
        }
        setGeoJsonError(null);
        setGeoJsonMsg(`${file.name}`);
      } catch {
        setGeoJsonError(`Invalid JSON: ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  const handleGeoJsonUpload = (file: File | null) => {
    setGeoJsonMsg(null);
    setGeoJsonError(null);
    setGeoJsonWarnings([]);
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const res = parseAndValidateIncidentGeoJson(parsed, `GEE Import (${file.name})`, {
          restrictToBostanlyk: true,
        });
        if (res.error) {
          setGeoJsonError(res.error);
          return;
        }

        const meta = { ...(res.collectionMetadata || {}), ...(importMetadataFile || {}) };
        const validImgCount =
          typeof meta.validImageCount === 'number' ? meta.validImageCount : null;
        const baselineHa =
          typeof meta.baselineForestAreaHa === 'number' ? meta.baselineForestAreaHa : null;

        let status: MonitoringAnalysisStatus = 'candidate_loss_detected';
        if (res.features.length === 0) status = 'completed_zero_loss';
        if (meta.analysisStatus === 'insufficient_data' || (validImgCount !== null && validImgCount < 2)) {
          status = 'insufficient_data';
        }

        const rec: PeriodAnalysisRecord = {
          periodKey: '2018_2025',
          periodLabel: '2018–2025',
          analysisStatus: status,
          datasetName:
            typeof meta.datasetName === 'string'
              ? meta.datasetName
              : 'COPERNICUS/S2_SR_HARMONIZED + GOOGLE/DYNAMICWORLD/V1',
          datasetSourceUrl:
            typeof meta.datasetSourceUrl === 'string'
              ? meta.datasetSourceUrl
              : 'https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED',
          spatialResolution:
            typeof meta.spatialResolution === 'string' ? meta.spatialResolution : '10 m',
          observationDates:
            typeof meta.observationDates === 'string' ? meta.observationDates : '2018–2025',
          validImageCount: validImgCount,
          lastImportedDate: new Date().toISOString().slice(0, 10),
          baselineForestAreaHa: baselineHa,
          ndviThreshold: Math.abs(detectionParams.ndviLossThreshold),
          statusNote:
            typeof meta.statusNote === 'string'
              ? meta.statusNote
              : `Imported ${res.features.length} Bostanlyk feature(s) from ${file.name}.`,
          features: res.features,
          insufficientDataZones: null,
        };

        importPeriodAnalysis(rec);
        importRealIncidents(res.features, true);
        setGeoJsonWarnings(res.warnings);
        setGeoJsonMsg(`${file.name} (${res.features.length})`);
      } catch {
        setGeoJsonError('Invalid GeoJSON FeatureCollection.');
      }
    };
    reader.readAsText(file);
  };

  const handleRealInspectorsUpload = (file: File | null) => {
    if (!file) return;
    setInspectorError(null);
    setInspectorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '[]'));
        if (!Array.isArray(parsed)) {
          setInspectorError('Expected JSON array.');
          return;
        }
        const valid: InspectorProfile[] = parsed
          .filter((item) => item && typeof item.name === 'string' && typeof item.id === 'string')
          .map((item) => {
            const districts: Array<'bostanlyk' | 'zaamin'> = Array.isArray(item.assignedDistricts)
              ? item.assignedDistricts
              : ['bostanlyk'];
            return {
              id: String(item.id),
              name: String(item.name),
              roleTitle: String(item.roleTitle || 'Forestry Inspector'),
              assignedDistricts: districts,
              territoryId:
                item.territoryId ||
                (districts.includes('bostanlyk') ? 'bostanlyk_charvak_west' : 'zaamin_sector'),
              availability:
                item.availability === 'available' ||
                item.availability === 'busy' ||
                item.availability === 'field_duty' ||
                item.availability === 'off_duty'
                  ? item.availability
                  : 'available',
              phone: String(item.phone || '—'),
            };
          });
        if (valid.length === 0) {
          setInspectorError('No valid inspector records found.');
          return;
        }
        importRealInspectors(valid);
        setInspectorMsg(`${valid.length}`);
      } catch {
        setInspectorError('Invalid JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#17251D] dark:text-white">
          {t.settingsUi.title}
        </h1>
        <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
          {t.settingsUi.subtitle}
        </p>
      </div>

      {/* Language, Theme & Data Mode */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#17251D] dark:text-white">
            <Globe className="h-4 w-4 text-[#287A4B]" />
            <span>{t.settingsUi.appearanceTitle}</span>
          </h2>

          <div className="mt-4 space-y-4 text-xs">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {t.settingsUi.languageLabel}
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { code: 'uz', label: 'O‘zbekcha (UZ)' },
                    { code: 'ru', label: 'Русский (RU)' },
                    { code: 'en', label: 'English (EN)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLanguage(item.code as Language)}
                    className={`min-h-[38px] rounded-xl border px-3 py-2 font-medium transition-colors ${
                      language === item.code
                        ? 'border-[#163D2B] bg-[#163D2B] text-white'
                        : 'border-slate-200 bg-[#F7F8F7] text-slate-700 hover:border-[#287A4B] dark:border-slate-700 dark:bg-[#192820] dark:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {t.settingsUi.themeLabel}
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => theme === 'dark' && toggleTheme()}
                  className={`flex min-h-[38px] items-center justify-center gap-2 rounded-xl border px-3 py-2 font-medium transition-colors ${
                    theme === 'light'
                      ? 'border-[#163D2B] bg-[#E8F5EC] text-[#163D2B]'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  <span>{t.settingsUi.lightMode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => theme === 'light' && toggleTheme()}
                  className={`flex min-h-[38px] items-center justify-center gap-2 rounded-xl border px-3 py-2 font-medium transition-colors ${
                    theme === 'dark'
                      ? 'border-[#287A4B] bg-[#1E3B2B] text-[#9CE0B6]'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>{t.settingsUi.darkMode}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#121D17]">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#17251D] dark:text-white">
            <Database className="h-4 w-4 text-[#287A4B]" />
            <span>{t.settingsUi.dataModeTitle}</span>
          </h2>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            {t.settingsUi.dataModeSub}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode('real')}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                mode === 'real'
                  ? 'border-[#287A4B] bg-[#E8F5EC] dark:bg-[#1E3B2B]'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold text-[#17251D] dark:text-white">
                {t.settingsUi.realModeTitle}
              </div>
              <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                {t.settingsUi.realModeSub}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                mode === 'demo'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold text-[#17251D] dark:text-white">
                {t.settingsUi.demoModeTitle}
              </div>
              <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                {t.settingsUi.demoModeSub}
              </div>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.settingsUi.resetDemoBtn}</span>
            </button>
            {realIncidents.length > 0 && (
              <button
                type="button"
                onClick={clearRealIncidents}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-red-50 dark:border-red-900/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>GeoJSON ({realIncidents.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Technical Details: GEE Tools, Detection Thresholds & Data Sources Catalog */}
      <details className="group rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[#17251D] dark:text-white">
          <div className="flex items-center gap-2">
            <Satellite className="h-4 w-4 text-[#287A4B]" />
            <span>{t.settingsUi.geeToolsTitle}</span>
            <span className="text-xs font-normal text-[#64748B] dark:text-slate-400">
              · {t.common.technicalDetails}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>

        <div className="border-t border-slate-100 p-5 dark:border-slate-800">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {t.settingsUi.geeToolsSub}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadGeeScript}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 py-1.5 text-xs font-medium text-[#17251D] hover:border-[#287A4B] dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              >
                <FileCode2 className="h-3.5 w-3.5 text-[#287A4B]" />
                <span>{t.settingsUi.downloadGeeScript}</span>
              </button>
              <a
                href={GEE_CODE_EDITOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#287A4B]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{t.settingsUi.openGeeEditor}</span>
              </a>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-700">
              <label className="block font-semibold text-[#17251D] dark:text-white">
                {t.settingsUi.importMetadataLabel}
              </label>
              <input
                type="file"
                accept=".json,.geojson,application/json"
                onChange={(e) => handleMetadataUpload(e.target.files?.[0] || null)}
                className="mt-2.5 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#E8F5EC] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#163D2B] dark:text-slate-300"
              />
            </div>

            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-700">
              <label className="block font-semibold text-[#17251D] dark:text-white">
                {t.settingsUi.importGeoJsonLabel}
              </label>
              <input
                type="file"
                accept=".geojson,.json"
                onChange={(e) => handleGeoJsonUpload(e.target.files?.[0] || null)}
                className="mt-2.5 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#163D2B] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-white dark:text-slate-300"
              />
            </div>

            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-700">
              <label className="block font-semibold text-[#17251D] dark:text-white">
                {t.settingsUi.importInspectorsLabel}
              </label>
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => handleRealInspectorsUpload(e.target.files?.[0] || null)}
                className="mt-2.5 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#E8F5EC] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#163D2B] dark:text-slate-300"
              />
              {inspectorMsg && <div className="mt-1 text-[#287A4B]">+{inspectorMsg}</div>}
              {inspectorError && <div className="mt-1 text-[#DC2626]">{inspectorError}</div>}
            </div>
          </div>

          {geoJsonMsg && (
            <div className="mt-3 rounded-xl bg-[#E8F5EC] px-3.5 py-2 text-xs font-medium text-[#163D2B]">
              {geoJsonMsg}
            </div>
          )}
          {geoJsonError && (
            <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-[#DC2626]">
              {geoJsonError}
            </div>
          )}
          {geoJsonWarnings.length > 0 && (
            <div className="mt-2 space-y-1 text-[11px] text-amber-700">
              {geoJsonWarnings.map((w, idx) => (
                <div key={idx}>• {w}</div>
              ))}
            </div>
          )}
        </div>
      </details>

      {/* Detection Parameters */}
      <details className="group rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[#17251D] dark:text-white">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#287A4B]" />
            <span>{t.settingsUi.thresholdsTitle}</span>
            <span className="text-xs font-normal text-[#64748B] dark:text-slate-400">
              · {t.common.technicalDetails}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>

        <div className="border-t border-slate-100 p-5 dark:border-slate-800">
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => setDetectionParams(DEFAULT_DETECTION_PARAMS)}
              className="text-xs font-medium text-[#287A4B] hover:underline"
            >
              {t.settingsUi.resetDefaults}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {t.settingsUi.ndviThresholdLabel}
              </label>
              <input
                type="number"
                step="0.05"
                value={detectionParams.ndviLossThreshold}
                onChange={(e) =>
                  setDetectionParams({
                    ...detectionParams,
                    ndviLossThreshold: Number(e.target.value),
                  })
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 font-mono dark:border-slate-700 dark:bg-[#192820]"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {t.settingsUi.mmuLabel}
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={detectionParams.minMappingUnitHa}
                onChange={(e) =>
                  setDetectionParams({
                    ...detectionParams,
                    minMappingUnitHa: Number(e.target.value),
                  })
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 font-mono dark:border-slate-700 dark:bg-[#192820]"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300">
                {t.settingsUi.cloudMaxLabel}
              </label>
              <input
                type="number"
                step="5"
                value={detectionParams.cloudMaskMaxPct}
                onChange={(e) =>
                  setDetectionParams({
                    ...detectionParams,
                    cloudMaskMaxPct: Number(e.target.value),
                  })
                }
                className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 font-mono dark:border-slate-700 dark:bg-[#192820]"
              />
            </div>
          </div>
        </div>
      </details>

      {/* Data Sources Catalog */}
      <details className="group rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 text-sm font-semibold text-[#17251D] dark:text-white">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#287A4B]" />
            <span>{t.monitoringUi.sourceLabel}</span>
            <span className="text-xs font-normal text-[#64748B] dark:text-slate-400">
              · {t.common.technicalDetails} ({dataSources.length})
            </span>
          </div>
          <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>
        <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F7F8F7] text-[#64748B] dark:border-slate-800 dark:bg-[#192820] dark:text-slate-300">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t.monitoringUi.sourceLabel}</th>
                <th className="px-4 py-2.5 font-medium">Resolution</th>
                <th className="px-4 py-2.5 font-medium">{t.workflowUi.statusCol}</th>
                <th className="px-4 py-2.5 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dataSources.map((ds) => (
                <tr key={ds.id}>
                  <td className="px-4 py-2.5 font-medium text-[#17251D] dark:text-white">
                    <div>{ds.name}</div>
                    <div className="text-[11px] text-slate-400">{ds.source}</div>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{ds.spatialResolution}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        ds.importStatus === 'imported' || ds.importStatus === 'configured_tiles'
                          ? 'text-[#287A4B]'
                          : ds.importStatus === 'demo_fixture'
                            ? 'text-amber-600'
                            : 'text-slate-400'
                      }`}
                    >
                      {ds.importStatus.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[11px] text-slate-500">{ds.limitations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};
