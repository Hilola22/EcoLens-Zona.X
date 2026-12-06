import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Columns2,
  Copy,
  FileText,
  Info,
  Map as MapIcon,
  MapPin,
  Navigation,
  Play,
  PlusCircle,
  Send,
  Trash2,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { ForestMap, MapMarkerOverlay } from '../components/ForestMap';
import { isTaskOverdue } from '../data/inspectorDemoData';
import { isPointInTerritory } from '../services/territoryService';
import { formatCoords, getGeometryCentroid } from '../utils/geo';
import { FieldPhoto, InspectorAvailability, ProbableCause } from '../types/forest';
import { NewIssueReportView } from '../components/inspector/NewIssueReportView';
import { InspectorProfileView } from '../components/inspector/InspectorProfileView';

function buildDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function getCauseLabel(
  cause: ProbableCause | undefined,
  ui: ReturnType<typeof useForestGuard>['t']['workflowUi']
): string {
  switch (cause) {
    case 'possible_logging':
      return ui.causeLogging;
    case 'possible_wildfire':
      return ui.causeFire;
    case 'possible_construction':
      return ui.causeConstruction;
    case 'possible_natural_degradation':
      return ui.causeNatural;
    default:
      return ui.causeUnknown;
  }
}

export const InspectorWorkspace: React.FC = () => {
  const {
    inspectorPage,
    setInspectorPage,
    activeInspector,
    activeInspectorTerritory,
    activeInspectorBoundaryGeoJson,
    territoryIncidents,
    workflowInspectors,
    setActiveInspectorId,
    updateInspectorAvailability,
    tasks,
    independentReports,
    getInspectorGamification,
    openBeforeAfter,
    acceptTask,
    startTask,
    submitTaskReport,
    activeTaskForSubmitId,
    setActiveTaskForSubmitId,
    t,
  } = useForestGuard();

  const ui = t.workflowUi;
  const portal = t.inspectorPortal;

  const [taskFilter, setTaskFilter] = useState<'active' | 'revision' | 'completed' | 'all'>('active');
  const [copiedTaskId, setCopiedTaskId] = useState<string | null>(null);
  const [mapFocusIncidentId, setMapFocusIncidentId] = useState<string | null>(null);
  const [reportPrefillCoords, setReportPrefillCoords] = useState<[number, number] | null>(null);

  // Task field inspection submission drawer/panel state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<
    'verified_forest_loss' | 'false_alert' | 'requires_follow_up'
  >('verified_forest_loss');
  const [observedCause, setObservedCause] = useState<ProbableCause>('possible_logging');
  const [visitedAt, setVisitedAt] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [findings, setFindings] = useState('');
  const [envRecommendation, setEnvRecommendation] = useState('');
  const [fieldAreaHa, setFieldAreaHa] = useState('');
  const [photos, setPhotos] = useState<FieldPhoto[]>([]);
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState<string | null>(null);

  // Strict territory & inspector record filtering
  const myTasks = useMemo(
    () =>
      tasks.filter(
        (tk) =>
          tk.inspectorId === activeInspector.id &&
          (!tk.territoryId ||
            tk.territoryId === activeInspectorTerritory.id ||
            isPointInTerritory(tk.coordinates, activeInspectorTerritory.id))
      ),
    [tasks, activeInspector.id, activeInspectorTerritory.id]
  );

  const activeTasks = useMemo(
    () =>
      myTasks.filter((tk) =>
        ['assigned', 'accepted', 'in_progress', 'revision_required'].includes(tk.stage)
      ),
    [myTasks]
  );

  const completedOrSubmittedTasks = useMemo(
    () =>
      myTasks.filter((tk) =>
        ['report_submitted', 'approved', 'completed'].includes(tk.stage)
      ),
    [myTasks]
  );

  const myTerritoryReports = useMemo(
    () =>
      independentReports.filter(
        (rep) =>
          rep.inspectorId === activeInspector.id &&
          rep.territoryId === activeInspectorTerritory.id
      ),
    [independentReports, activeInspector.id, activeInspectorTerritory.id]
  );

  const gamification = getInspectorGamification(activeInspector.id);

  const dashboardCounts = useMemo(() => {
    const assigned = myTasks.filter((tk) => tk.stage === 'assigned').length;
    const inProgress = myTasks.filter((tk) =>
      ['accepted', 'in_progress'].includes(tk.stage)
    ).length;
    const revision = myTasks.filter((tk) => tk.stage === 'revision_required').length;
    const approved = myTasks.filter((tk) =>
      ['approved', 'completed'].includes(tk.stage)
    ).length;
    return { assigned, inProgress, revision, approved };
  }, [myTasks]);

  const mapMarkerOverlays = useMemo<MapMarkerOverlay[]>(() => {
    const taskMarkers: MapMarkerOverlay[] = myTasks.map((tk) => {
      const isCompleted = ['approved', 'completed', 'report_submitted'].includes(tk.stage);
      return {
        id: `MK-${tk.id}`,
        coords: tk.coordinates,
        label: `${tk.incidentId} (${tk.id})`,
        subtitle: t.workflowStages[tk.stage],
        color: isCompleted ? '#287A4B' : '#F97316',
        radius: 6.5,
        incidentId: tk.incidentId,
      };
    });
    const reportMarkers: MapMarkerOverlay[] = myTerritoryReports.map((rep) => ({
      id: `MK-${rep.id}`,
      coords: rep.coordinates,
      label: rep.id,
      subtitle: portal.reportStatuses[rep.status],
      color: '#D97706',
      radius: 6.5,
    }));
    return [...taskMarkers, ...reportMarkers];
  }, [myTasks, myTerritoryReports, t.workflowStages, portal.reportStatuses]);

  const focusedMapIncident = useMemo(
    () =>
      territoryIncidents.find((i) => i.feature.properties.id === mapFocusIncidentId) ||
      territoryIncidents[0] ||
      null,
    [territoryIncidents, mapFocusIncidentId]
  );

  const focusedMapTask = useMemo(
    () =>
      myTasks.find((tk) => tk.incidentId === mapFocusIncidentId) ||
      activeTasks[0] ||
      myTasks[0] ||
      null,
    [myTasks, activeTasks, mapFocusIncidentId]
  );

  const activeTaskForForm =
    myTasks.find((tk) => tk.id === (editingTaskId || activeTaskForSubmitId)) || null;

  const handleCopyCoords = (taskId: string, coords: [number, number]) => {
    navigator.clipboard?.writeText(`${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}`);
    setCopiedTaskId(taskId);
    setTimeout(() => setCopiedTaskId(null), 1500);
  };

  const handlePhotoUpload = (fileList: FileList | null) => {
    if (!fileList) return;
    Array.from(fileList).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setPhotos((prev) => [
          ...prev,
          {
            id: `PH-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            dataUrl: String(reader.result || ''),
            capturedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
            storedInIdb: true,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const openTaskInspectionForm = (taskId: string) => {
    const tk = myTasks.find((x) => x.id === taskId);
    if (!tk) return;
    if (tk.stage === 'assigned') {
      acceptTask(tk.id);
      startTask(tk.id);
    } else if (tk.stage === 'accepted') {
      startTask(tk.id);
    }
    if (tk.report) {
      setOutcome(tk.report.outcome);
      setObservedCause(tk.report.observedCause || 'unknown');
      setVisitedAt(tk.report.visitedAt || new Date().toISOString().slice(0, 10));
      setFindings(tk.report.findings);
      setEnvRecommendation(tk.report.environmentalRecommendation || '');
      setFieldAreaHa(
        tk.report.fieldAreaEstimateHa !== null ? String(tk.report.fieldAreaEstimateHa) : ''
      );
      setPhotos(tk.report.photos);
    } else {
      setOutcome('verified_forest_loss');
      setObservedCause('possible_logging');
      setVisitedAt(new Date().toISOString().slice(0, 10));
      setFindings('');
      setEnvRecommendation('');
      setFieldAreaHa(tk.areaHa != null ? String(tk.areaHa) : '');
      setPhotos([]);
    }
    setActiveTaskForSubmitId(taskId);
    setEditingTaskId(taskId);
    setInspectorPage('inspector_tasks');
  };

  const handleTaskReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTaskForForm || !findings.trim()) return;
    submitTaskReport(activeTaskForForm.id, {
      outcome,
      observedCause,
      visitedAt,
      findings: findings.trim(),
      environmentalRecommendation: envRecommendation.trim() || undefined,
      fieldAreaEstimateHa: fieldAreaHa ? Number(fieldAreaHa) : null,
      photos,
    });
    setSubmitSuccessMsg(
      `${activeTaskForForm.incidentId} — ${t.workflowStages.report_submitted}`
    );
    setEditingTaskId(null);
    setFindings('');
    setEnvRecommendation('');
    setFieldAreaHa('');
    setPhotos([]);
    setTimeout(() => setSubmitSuccessMsg(null), 4000);
  };

  const openMapForIncident = (incidentId: string) => {
    setMapFocusIncidentId(incidentId);
    setInspectorPage('inspector_map');
  };

  const handleReportAtCoords = (coords: [number, number]) => {
    setReportPrefillCoords(coords);
    setInspectorPage('inspector_reports');
  };

  const visibleTasks = myTasks.filter((tk) => {
    if (taskFilter === 'active')
      return ['assigned', 'accepted', 'in_progress', 'revision_required'].includes(tk.stage);
    if (taskFilter === 'revision') return tk.stage === 'revision_required';
    if (taskFilter === 'completed')
      return ['report_submitted', 'approved', 'completed'].includes(tk.stage);
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Compact Inspector Context Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121D17]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#287A4B] dark:text-[#74C69D]">
            <span>{activeInspectorTerritory.sectorLabel}</span>
            {activeInspector.isDemo && (
              <span className="text-amber-700 dark:text-amber-300">· {ui.demoRecordBadge}</span>
            )}
          </div>
          <h1 className="mt-0.5 font-display text-lg font-bold text-[#17251D] dark:text-white">
            {t.inspectorNav[inspectorPage]}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={activeInspector.id}
            onChange={(e) => {
              setActiveInspectorId(e.target.value);
              setMapFocusIncidentId(null);
              setEditingTaskId(null);
              setReportPrefillCoords(null);
            }}
            aria-label={ui.inspectorCol}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-[#F7F8F7] px-2.5 py-1.5 font-medium dark:border-slate-700 dark:bg-[#192820] dark:text-white"
          >
            {workflowInspectors.map((insp) => (
              <option key={insp.id} value={insp.id}>
                {insp.name}
                {insp.isDemo ? ` (${ui.demoRecordBadge})` : ''}
              </option>
            ))}
          </select>
          <select
            value={activeInspector.availability}
            onChange={(e) =>
              updateInspectorAvailability(
                activeInspector.id,
                e.target.value as InspectorAvailability
              )
            }
            aria-label={ui.statusCol}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-[#E8F5EC] px-2.5 py-1.5 font-medium text-[#163D2B] dark:border-slate-700 dark:bg-[#1E3B2B] dark:text-[#9CE0B6]"
          >
            <option value="available">{t.availability.available}</option>
            <option value="field_duty">{t.availability.field_duty}</option>
            <option value="busy">{t.availability.busy}</option>
            <option value="off_duty">{t.availability.off_duty}</option>
          </select>
        </div>
      </div>

      {/* Explicit Local MVP Territory Disclosure */}
      <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-[#121D17] dark:text-slate-300">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#287A4B]" />
        <span>{portal.localMvpDisclosure}</span>
      </div>

      {/* 1. OVERVIEW */}
      {inspectorPage === 'inspector_dashboard' && (
        <div className="space-y-5">
          {/* Territory & Action Hero Strip */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <div>
              <div className="text-[11px] font-medium text-[#287A4B] dark:text-[#74C69D]">
                {portal.assignedTerritoryLabel}
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#17251D] dark:text-white">
                {activeInspectorTerritory.sectorLabel}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {portal.territoryPolygonsLabel}:{' '}
                <strong className="font-mono tabular-nums">{territoryIncidents.length}</strong> ·{' '}
                {portal.territoryRestrictedHint}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setInspectorPage('inspector_map')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <MapIcon className="h-4 w-4 text-[#287A4B]" />
                <span>{t.inspectorNav.inspector_map}</span>
              </button>
              <button
                type="button"
                onClick={() => setInspectorPage('inspector_reports')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#287A4B] whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4" />
                <span>{portal.newIssueBtn}</span>
              </button>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                setTaskFilter('active');
                setInspectorPage('inspector_tasks');
              }}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
            >
              <div className="text-xs text-[#64748B]">{ui.activeTasksMetric}</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#17251D] dark:text-white">
                {activeTasks.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTaskFilter('revision');
                setInspectorPage('inspector_tasks');
              }}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
            >
              <div className="text-xs text-[#64748B]">{t.workflowStages.revision_required}</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#D97706]">
                {dashboardCounts.revision}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setInspectorPage('inspector_reports')}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
            >
              <div className="text-xs text-[#64748B]">{portal.mySubmittedIssuesTab}</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#287A4B]">
                {myTerritoryReports.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setInspectorPage('inspector_profile')}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-colors hover:border-[#287A4B] dark:border-slate-800 dark:bg-[#121D17]"
            >
              <div className="flex items-center gap-1 text-xs text-[#64748B]">
                <Award className="h-3.5 w-3.5 text-[#287A4B]" />
                <span>{portal.totalPointsLabel}</span>
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#163D2B] dark:text-[#9CE0B6]">
                {gamification.totalPoints}
              </div>
            </button>
          </div>

          {/* Active Tasks Strictly Scoped to Inspector & Territory */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#121D17]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                {t.inspectorNav.inspector_tasks} ({activeTasks.length})
              </h2>
              <button
                type="button"
                onClick={() => setInspectorPage('inspector_tasks')}
                className="text-xs font-medium text-[#287A4B] hover:underline"
              >
                {t.common.all} →
              </button>
            </div>

            {activeTasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">{ui.noActiveTasks}</p>
            ) : (
              <div className="space-y-3">
                {activeTasks.map((tk) => {
                  const overdue = isTaskOverdue(tk);
                  return (
                    <div
                      key={tk.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 p-4 text-xs sm:flex-row sm:items-center dark:border-slate-800"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-[#17251D] dark:text-white">
                            {tk.incidentId}
                          </span>
                          <span className="font-semibold text-[#287A4B]">
                            {t.workflowStages[tk.stage]}
                          </span>
                          {overdue && (
                            <span className="font-semibold text-[#DC2626]">
                              · {t.common.overdue}
                            </span>
                          )}
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">{tk.instructions}</div>
                        <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {formatCoords(tk.coordinates[0], tk.coordinates[1])} · {ui.deadlineLabel}:{' '}
                          {tk.deadline}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openMapForIncident(tk.incidentId)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 dark:border-slate-700"
                        >
                          <MapIcon className="h-4 w-4 text-[#287A4B]" />
                          <span>{ui.viewOnMap}</span>
                        </button>
                        <a
                          href={buildDirectionsUrl(tk.coordinates[0], tk.coordinates[1])}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 dark:border-slate-700"
                        >
                          <Navigation className="h-4 w-4 text-[#287A4B]" />
                          <span>{ui.openDirections}</span>
                        </a>
                        {tk.stage === 'assigned' && (
                          <button
                            type="button"
                            onClick={() => acceptTask(tk.id)}
                            className="min-h-[44px] rounded-xl bg-[#163D2B] px-4 py-2 font-medium text-white hover:bg-[#287A4B]"
                          >
                            {ui.acceptTask}
                          </button>
                        )}
                        {tk.stage === 'accepted' && (
                          <button
                            type="button"
                            onClick={() => startTask(tk.id)}
                            className="min-h-[44px] rounded-xl bg-[#287A4B] px-4 py-2 font-medium text-white hover:bg-[#163D2B]"
                          >
                            {ui.startInspection}
                          </button>
                        )}
                        {(tk.stage === 'in_progress' || tk.stage === 'revision_required') && (
                          <button
                            type="button"
                            onClick={() => openTaskInspectionForm(tk.id)}
                            className="min-h-[44px] rounded-xl bg-[#163D2B] px-4 py-2 font-medium text-white hover:bg-[#287A4B]"
                          >
                            {ui.submitReport}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. MY TERRITORY (STRICTLY SCOPED MAP + TERRITORY POLYGONS) */}
      {inspectorPage === 'inspector_map' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <ForestMap
              heightClass="h-[340px] sm:h-[400px] lg:h-[520px]"
              incidentsOverride={territoryIncidents}
              focusIncidentId={mapFocusIncidentId}
              pilotBostanlykOnly={activeInspectorTerritory.regionId === 'bostanlyk'}
              boundaryOverrideGeoJson={activeInspectorBoundaryGeoJson}
              lockToBoundary={true}
              markerOverlays={mapMarkerOverlays}
              legendVariant="inspector"
              onIncidentSelect={(id) => {
                setMapFocusIncidentId(id);
                const found = myTasks.find((tk) => tk.incidentId === id);
                if (found) setActiveTaskForSubmitId(found.id);
              }}
            />

            {focusedMapIncident && (() => {
              const fp = focusedMapIncident.feature.properties;
              const coords = getGeometryCentroid(focusedMapIncident.feature.geometry);
              const matchedTask = myTasks.find((tk) => tk.incidentId === fp.id);
              const isHist = fp.data_source.includes('Hansen');
              return (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#121D17]">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#17251D] dark:text-white">
                        {fp.id}
                      </span>
                      {fp.area_ha != null && (
                        <span className="font-mono text-slate-500">
                          · {fp.area_ha.toFixed(isHist ? 4 : 2)} {t.common.hectares}
                        </span>
                      )}
                      {fp.loss_year != null && (
                        <span className="font-mono text-slate-500">· {fp.loss_year}</span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatCoords(coords[0], coords[1])} · {fp.data_source}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={buildDirectionsUrl(coords[0], coords[1])}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Navigation className="h-4 w-4 text-[#287A4B]" />
                      <span>{ui.openDirections}</span>
                    </a>
                    {matchedTask ? (
                      <button
                        type="button"
                        onClick={() => openTaskInspectionForm(matchedTask.id)}
                        className="min-h-[42px] rounded-xl bg-[#163D2B] px-3.5 py-2 font-medium text-white hover:bg-[#287A4B]"
                      >
                        {ui.submitReport}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleReportAtCoords(coords)}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-3.5 py-2 font-medium text-white hover:bg-[#287A4B]"
                      >
                        <PlusCircle className="h-4 w-4" />
                        <span>{portal.reportIssueHereBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Right Panel: Territory Loss Polygons & Assigned Tasks List */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#121D17] lg:col-span-4">
            <div>
              <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
                {portal.territoryPolygonsListTitle} ({territoryIncidents.length})
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">{portal.territoryRestrictedHint}</p>
            </div>

            <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
              {territoryIncidents.length === 0 ? (
                <p className="py-6 text-center text-slate-500">{ui.noActiveTasks}</p>
              ) : (
                territoryIncidents.map(({ feature }) => {
                  const fp = feature.properties;
                  const isH = fp.data_source.includes('Hansen');
                  const isFocused = (mapFocusIncidentId || focusedMapIncident?.feature.properties.id) === fp.id;
                  const linkedTask = myTasks.find((tk) => tk.incidentId === fp.id);
                  return (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() => setMapFocusIncidentId(fp.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        isFocused
                          ? 'border-[#287A4B] bg-[#E8F5EC]/60 dark:bg-[#1E3B2B]/50'
                          : 'border-slate-200/80 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#17251D] dark:text-white">
                          {fp.id}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {fp.loss_year ?? '—'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                        {fp.area_ha !== null
                          ? `${fp.area_ha.toFixed(isH ? 4 : 2)} ${t.common.hectares}`
                          : t.notAvailable}
                        {linkedTask && ` · ${t.workflowStages[linkedTask.stage]}`}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. MY TASKS (FULL FIELD WORKFLOW + ENVIRONMENTAL RECOMMENDATION SUBMISSION) */}
      {inspectorPage === 'inspector_tasks' && (
        <div className="space-y-4">
          {submitSuccessMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-[#E8F5EC] p-3 text-xs font-medium text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{submitSuccessMsg}</span>
            </div>
          )}

          {/* Field Inspection Report & Recommendation Form when active */}
          {activeTaskForForm && editingTaskId === activeTaskForForm.id && (
            <form
              onSubmit={handleTaskReportSubmit}
              className="space-y-4 rounded-2xl border border-[#287A4B]/50 bg-white p-4 sm:p-5 text-xs dark:bg-[#121D17]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h2 className="text-sm font-bold text-[#17251D] dark:text-white">
                    {ui.submitReport}: {activeTaskForForm.incidentId} ({activeTaskForForm.id})
                  </h2>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {formatCoords(
                      activeTaskForForm.coordinates[0],
                      activeTaskForForm.coordinates[1]
                    )}{' '}
                    · {ui.deadlineLabel}: {activeTaskForForm.deadline}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTaskId(null)}
                  className="min-h-[38px] rounded-xl border border-slate-200 px-3 py-1.5 font-medium dark:border-slate-700"
                >
                  {t.common.cancel}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300">
                    {ui.verificationDecisionLabel}
                  </label>
                  <select
                    value={outcome}
                    onChange={(e) =>
                      setOutcome(
                        e.target.value as
                          | 'verified_forest_loss'
                          | 'false_alert'
                          | 'requires_follow_up'
                      )
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                  >
                    <option value="verified_forest_loss">{ui.confirmLossOption}</option>
                    <option value="false_alert">{ui.rejectLossOption}</option>
                    <option value="requires_follow_up">{ui.followUpOption}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300">
                    {ui.observedCauseLabel}
                  </label>
                  <select
                    value={observedCause}
                    onChange={(e) => setObservedCause(e.target.value as ProbableCause)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                  >
                    <option value="possible_logging">{ui.causeLogging}</option>
                    <option value="possible_wildfire">{ui.causeFire}</option>
                    <option value="possible_construction">{ui.causeConstruction}</option>
                    <option value="possible_natural_degradation">{ui.causeNatural}</option>
                    <option value="unknown">{ui.causeUnknown}</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-slate-700 dark:text-slate-300">
                      {portal.visitedDateLabel}
                    </label>
                    <input
                      type="date"
                      value={visitedAt}
                      onChange={(e) => setVisitedAt(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 dark:text-slate-300">
                      {ui.areaLabel} ({t.common.hectares})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="1.50"
                      value={fieldAreaHa}
                      onChange={(e) => setFieldAreaHa(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-2.5 py-2 font-mono dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300">
                  {ui.inspectionNotesLabel}
                </label>
                <textarea
                  rows={3}
                  required
                  value={findings}
                  onChange={(e) => setFindings(e.target.value)}
                  placeholder={ui.notesPlaceholder}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300">
                  {portal.envRecommendationLabel}
                </label>
                <textarea
                  rows={2}
                  value={envRecommendation}
                  onChange={(e) => setEnvRecommendation(e.target.value)}
                  placeholder={portal.envRecommendationPlaceholder}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                />
              </div>

              <div>
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F7F8F7] px-4 py-2 font-medium hover:bg-slate-100 dark:border-slate-700 dark:bg-[#192820]">
                  <Camera className="h-4 w-4 text-[#287A4B]" />
                  <span>{ui.uploadPhotos}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handlePhotoUpload(e.target.files)}
                    className="hidden"
                  />
                </label>
                <span className="ml-3 text-[11px] text-slate-500">{ui.photosStoredIdbNote}</span>

                {photos.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {photos.map((ph) => (
                      <div
                        key={ph.id}
                        className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                      >
                        <img src={ph.dataUrl} alt={ph.name} className="h-24 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((x) => x.id !== ph.id))}
                          className="absolute top-1 right-1 flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-white"
                          aria-label={t.common.close}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#163D2B] px-5 py-2.5 font-semibold text-white hover:bg-[#287A4B]"
              >
                <Send className="h-4 w-4" />
                <span>{ui.submitReport}</span>
              </button>
            </form>
          )}

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'active' as const, label: `${ui.activeTasksMetric} (${activeTasks.length})` },
              {
                id: 'revision' as const,
                label: `${t.workflowStages.revision_required} (${dashboardCounts.revision})`,
              },
              {
                id: 'completed' as const,
                label: `${portal.taskCompletedHistoryTab} (${completedOrSubmittedTasks.length})`,
              },
              { id: 'all' as const, label: `${t.common.all} (${myTasks.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTaskFilter(f.id)}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-medium ${
                  taskFilter === f.id
                    ? 'bg-[#163D2B] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-[#121D17] dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Single Collapsible Historical Reference Caveat for Task List */}
          {visibleTasks.some((tk) => tk.isHistoricalReference) && (
            <details className="group rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17]">
              <summary className="flex min-h-[38px] cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-[#17251D] dark:text-white">
                <span className="flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-[#287A4B]" />
                  <span>{ui.historicalObservationBadge}</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    · {t.common.technicalDetails}
                  </span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-t border-slate-100 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                {ui.historicalObservationNote}
              </div>
            </details>
          )}

          {visibleTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
              {ui.noActiveTasks}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleTasks.map((tk) => {
                const overdue = isTaskOverdue(tk);
                const inc = territoryIncidents.find(
                  (i) => i.feature.properties.id === tk.incidentId
                );
                const areaVal = tk.areaHa ?? inc?.feature.properties.area_ha ?? null;
                const yearVal = tk.lossYear ?? inc?.feature.properties.loss_year ?? null;
                const isHistorical =
                  tk.isHistoricalReference ||
                  Boolean(inc?.feature.properties.data_source.includes('Hansen'));
                const dataSource =
                  tk.dataSource || inc?.feature.properties.data_source || t.notAvailable;

                return (
                  <div
                    key={tk.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#121D17]"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-base font-bold text-[#17251D] dark:text-white">
                              {tk.incidentId}
                            </span>
                            {tk.isDemo && (
                              <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                · {ui.demoRecordBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500">
                            {tk.id} · {tk.district}
                          </div>
                        </div>
                        <span
                          className={`font-semibold ${
                            tk.stage === 'revision_required'
                              ? 'text-[#DC2626]'
                              : tk.stage === 'completed' || tk.stage === 'approved'
                                ? 'text-[#287A4B]'
                                : 'text-[#163D2B] dark:text-[#9CE0B6]'
                          }`}
                        >
                          {t.workflowStages[tk.stage]}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F8F7] p-2.5 dark:bg-[#192820]">
                        <span className="flex items-center gap-1 font-mono tabular-nums">
                          <MapPin className="h-3.5 w-3.5 text-[#287A4B]" />
                          {formatCoords(tk.coordinates[0], tk.coordinates[1])}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyCoords(tk.id, tk.coordinates)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] shadow-xs dark:bg-[#121D17]"
                          >
                            {copiedTaskId === tk.id ? (
                              <Check className="h-3 w-3 text-[#22C55E]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedTaskId === tk.id ? t.common.copied : 'GPS'}
                          </button>
                          <a
                            href={buildDirectionsUrl(tk.coordinates[0], tk.coordinates[1])}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#163D2B] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#287A4B]"
                          >
                            <Navigation className="h-3 w-3" />
                            {ui.openDirections}
                          </a>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="rounded-xl bg-[#F7F8F7] p-2 dark:bg-[#192820]">
                          <div className="text-[10px] text-slate-500">{ui.areaLabel}</div>
                          <div className="font-mono font-semibold tabular-nums">
                            {areaVal !== null
                              ? `${areaVal.toFixed(isHistorical ? 4 : 2)} ${t.common.hectares}`
                              : t.notAvailable}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#F7F8F7] p-2 dark:bg-[#192820]">
                          <div className="text-[10px] text-slate-500">{ui.yearLabel}</div>
                          <div className="font-mono font-semibold tabular-nums">
                            {yearVal ?? t.notAvailable}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#F7F8F7] p-2 dark:bg-[#192820]">
                          <div className="text-[10px] text-slate-500">{ui.priorityLabel}</div>
                          <div
                            className={`font-semibold ${
                              tk.priorityCategory === 'high'
                                ? 'text-[#DC2626]'
                                : tk.priorityCategory === 'medium'
                                  ? 'text-[#D97706]'
                                  : 'text-[#287A4B]'
                            }`}
                          >
                            {t.priorities[tk.priorityCategory] || tk.priorityCategory}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#F7F8F7] p-2 dark:bg-[#192820]">
                          <div className="text-[10px] text-slate-500">{ui.deadlineLabel}</div>
                          <div
                            className={`font-mono font-semibold tabular-nums ${
                              overdue ? 'text-[#DC2626]' : ''
                            }`}
                          >
                            {tk.deadline}
                          </div>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-500">
                        <strong>{ui.dataSourceLabel}:</strong> {dataSource}
                      </div>

                      <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                        <strong>{ui.instructionsLabel}:</strong> {tk.instructions}
                      </p>

                      {tk.report && (
                        <div className="space-y-1.5 rounded-xl bg-[#F7F8F7] p-3 text-slate-700 dark:bg-[#192820] dark:text-slate-300">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <FileText className="h-3.5 w-3.5 text-[#287A4B]" />
                            <span>{getCauseLabel(tk.report.observedCause, ui)}</span>
                          </div>
                          <p>{tk.report.findings}</p>
                          {tk.report.environmentalRecommendation && (
                            <p className="text-[#163D2B] dark:text-[#9CE0B6]">
                              <strong>{portal.envRecommendationLabel}:</strong>{' '}
                              {tk.report.environmentalRecommendation}
                            </p>
                          )}
                          {tk.report.photos.length > 0 && (
                            <div className="grid grid-cols-3 gap-1.5 pt-1">
                              {tk.report.photos.map((ph) =>
                                ph.dataUrl ? (
                                  <img
                                    key={ph.id}
                                    src={ph.dataUrl}
                                    alt={ph.name}
                                    className="h-14 w-full rounded-lg object-cover"
                                  />
                                ) : null
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {tk.stage === 'revision_required' && tk.reviewComment && (
                        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            <strong>{t.workflowStages.revision_required}:</strong> {tk.reviewComment}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => openMapForIncident(tk.incidentId)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 dark:border-slate-700"
                      >
                        <MapIcon className="h-4 w-4 text-[#287A4B]" />
                        <span>{ui.viewOnMap}</span>
                      </button>

                      {!isHistorical && inc && (
                        <button
                          type="button"
                          onClick={() => openBeforeAfter(tk.incidentId)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 font-medium hover:bg-slate-50 dark:border-slate-700"
                        >
                          <Columns2 className="h-4 w-4 text-[#287A4B]" />
                          <span>{t.common.viewBeforeAfter}</span>
                        </button>
                      )}

                      {tk.stage === 'assigned' && (
                        <button
                          type="button"
                          onClick={() => acceptTask(tk.id)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-2 font-medium text-white hover:bg-[#287A4B]"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{ui.acceptTask}</span>
                        </button>
                      )}

                      {tk.stage === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => startTask(tk.id)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#287A4B] px-3 py-2 font-medium text-white hover:bg-[#163D2B]"
                        >
                          <Play className="h-4 w-4" />
                          <span>{ui.startInspection}</span>
                        </button>
                      )}

                      {(tk.stage === 'in_progress' || tk.stage === 'revision_required') && (
                        <button
                          type="button"
                          onClick={() => openTaskInspectionForm(tk.id)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#163D2B] px-3 py-2 font-medium text-white hover:bg-[#287A4B]"
                        >
                          <Send className="h-4 w-4" />
                          <span>{ui.submitReport}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. NEW REPORT ("Yangi muammo haqida xabar") */}
      {inspectorPage === 'inspector_reports' && (
        <NewIssueReportView
          prefillCoords={reportPrefillCoords}
          onClearPrefill={() => setReportPrefillCoords(null)}
        />
      )}

      {/* 5. MY PROFILE (GAMIFICATION + COMING SOON + NOTIFICATIONS) */}
      {inspectorPage === 'inspector_profile' && <InspectorProfileView />}
    </div>
  );
};
