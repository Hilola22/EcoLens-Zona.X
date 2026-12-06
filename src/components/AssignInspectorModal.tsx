import React, { useEffect, useMemo, useState } from 'react';
import { X, MapPin, Calendar, UserCheck, Info } from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { recommendInspectors } from '../data/inspectorDemoData';
import { resolveTerritoryIdForPoint } from '../services/territoryService';
import { formatCoords, getGeometryCentroid } from '../utils/geo';
import { PriorityCategory } from '../types/forest';

export const AssignInspectorModal: React.FC = () => {
  const {
    assignModalIncidentId,
    assignModalInspectorId,
    closeAssignModal,
    workflowIncidents,
    bostanlykInspectors,
    tasks,
    assignInspectionTask,
    t,
  } = useForestGuard();

  const [chosenIncidentId, setChosenIncidentId] = useState<string>('');
  const [selectedInspectorId, setSelectedInspectorId] = useState<string>('');
  const [priorityCategory, setPriorityCategory] = useState<PriorityCategory>('medium');
  const [deadline, setDeadline] = useState<string>('2026-12-12');
  const [instructions, setInstructions] = useState<string>('');

  const isOpen = assignModalIncidentId !== null || assignModalInspectorId !== null;

  const bostanlykPolygons = useMemo(
    () =>
      workflowIncidents.filter(
        (i) => i.feature.properties.region_id === 'bostanlyk'
      ),
    [workflowIncidents]
  );

  useEffect(() => {
    if (!isOpen) return;
    const defaultIncId =
      (assignModalIncidentId &&
      bostanlykPolygons.some((i) => i.feature.properties.id === assignModalIncidentId)
        ? assignModalIncidentId
        : bostanlykPolygons[0]?.feature.properties.id) || '';
    setChosenIncidentId(defaultIncId);
    setSelectedInspectorId(assignModalInspectorId || '');
    setInstructions('');
  }, [isOpen, assignModalIncidentId, assignModalInspectorId, bostanlykPolygons]);

  const incident = useMemo(
    () =>
      bostanlykPolygons.find((i) => i.feature.properties.id === chosenIncidentId) ||
      bostanlykPolygons[0] ||
      null,
    [bostanlykPolygons, chosenIncidentId]
  );

  const recommendations = useMemo(() => {
    const coords = incident
      ? getGeometryCentroid(incident.feature.geometry)
      : ([41.68, 70.05] as [number, number]);
    const targetTerritory = resolveTerritoryIdForPoint(coords, 'bostanlyk');
    return recommendInspectors(bostanlykInspectors, tasks, 'bostanlyk', targetTerritory);
  }, [bostanlykInspectors, tasks, incident]);

  useEffect(() => {
    if (!incident) return;
    const cat = incident.priority.category;
    setPriorityCategory(cat === 'incomplete' ? 'medium' : cat);
  }, [incident]);

  if (!isOpen || !incident) return null;

  const p = incident.feature.properties;
  const centroid = getGeometryCentroid(incident.feature.geometry);
  const isHansenHistorical = p.data_source.includes('Hansen');
  const effectiveInspectorId =
    selectedInspectorId || recommendations[0]?.inspector.id || bostanlykInspectors[0]?.id || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveInspectorId) return;
    assignInspectionTask({
      incidentId: p.id,
      inspectorId: effectiveInspectorId,
      deadline,
      instructions:
        instructions.trim() ||
        'Verify coordinates on site, capture field photographs, and record observed land-cover condition.',
      priorityCategory,
    });
    closeAssignModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.common.assignInspection}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#121D17]">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
          <div>
            <div className="text-xs font-medium text-[#64748B] dark:text-slate-400">
              {t.roles.government} · {t.common.assignInspection}
            </div>
            <h2 className="mt-0.5 font-mono text-lg font-bold text-[#17251D] dark:text-white">
              {p.id}
            </h2>
          </div>
          <button
            onClick={closeAssignModal}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t.common.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Polygon selector when opened from Inspectors page */}
          {!assignModalIncidentId && (
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                {t.workflowUi.selectPolygonLabel}
              </label>
              <select
                value={p.id}
                onChange={(e) => setChosenIncidentId(e.target.value)}
                className="mt-1.5 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              >
                {bostanlykPolygons.map(({ feature }) => {
                  const fp = feature.properties;
                  const isH = fp.data_source.includes('Hansen');
                  return (
                    <option key={fp.id} value={fp.id}>
                      {fp.id} · {fp.loss_year ?? '—'} ·{' '}
                      {fp.area_ha !== null
                        ? `${fp.area_ha.toFixed(isH ? 4 : 2)} ${t.common.hectares}`
                        : t.notAvailable}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {isHansenHistorical && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>{t.workflowUi.historicalObservationBadge}:</strong>{' '}
                {t.workflowUi.historicalObservationNote}
              </span>
            </div>
          )}

          {/* Actual Polygon Metadata */}
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F7] p-3.5 sm:grid-cols-4 dark:bg-[#192820]">
            <div>
              <div className="text-[11px] text-slate-500">{t.workflowUi.areaLabel}</div>
              <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                {p.area_ha !== null
                  ? `${p.area_ha.toFixed(isHansenHistorical ? 4 : 2)} ${t.common.hectares}`
                  : t.notAvailable}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">{t.workflowUi.yearLabel}</div>
              <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#17251D] dark:text-white">
                {p.loss_year ?? t.notAvailable}
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-[11px] text-slate-500">{t.workflowUi.coordinatesLabel}</div>
              <div className="mt-0.5 flex items-center gap-1 font-mono tabular-nums text-[#17251D] dark:text-white">
                <MapPin className="h-3 w-3 shrink-0 text-[#287A4B]" />
                {formatCoords(centroid[0], centroid[1])}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-4 border-t border-slate-200/70 pt-2 dark:border-slate-700/70">
              <div className="text-[11px] text-slate-500">{t.workflowUi.dataSourceLabel}</div>
              <div className="mt-0.5 font-medium text-[#17251D] dark:text-white">{p.data_source}</div>
            </div>
          </div>

          {/* Inspector Selection */}
          <div>
            <div className="mb-2 font-semibold text-[#17251D] dark:text-white">
              {t.workflowUi.selectInspectorStep}
            </div>
            <div className="space-y-1.5">
              {recommendations.map((rec, idx) => {
                const isSelected = effectiveInspectorId === rec.inspector.id;
                return (
                  <label
                    key={rec.inspector.id}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                      isSelected
                        ? 'border-[#287A4B] bg-[#E8F5EC]/60 dark:bg-[#1E3B2B]/60'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="assignInspector"
                        checked={isSelected}
                        onChange={() => setSelectedInspectorId(rec.inspector.id)}
                        className="accent-[#287A4B]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#17251D] dark:text-white">
                          <span>{rec.inspector.name}</span>
                          {idx === 0 && (
                            <span className="text-[11px] font-medium text-[#287A4B]">
                              · {t.workflowUi.recommendedMatch}
                            </span>
                          )}
                          {rec.inspector.isDemo && (
                            <span className="text-[11px] font-normal text-amber-700 dark:text-amber-300">
                              · {t.workflowUi.demoRecordBadge}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {t.availability[rec.inspector.availability]} · {rec.activeWorkload}{' '}
                          {t.inspectorsUi.activeAssignments.toLowerCase()}
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                {t.workflowUi.priorityLabel}
              </label>
              <select
                value={priorityCategory}
                onChange={(e) => setPriorityCategory(e.target.value as PriorityCategory)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              >
                <option value="high">{t.priorities.high}</option>
                <option value="medium">{t.priorities.medium}</option>
                <option value="low">{t.priorities.low}</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-[#287A4B]" />
                {t.workflowUi.deadlineLabel}
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 dark:text-slate-300">
              {t.workflowUi.instructionsLabel}
            </label>
            <textarea
              rows={3}
              value={instructions}
              placeholder={t.workflowUi.notesPlaceholder}
              onChange={(e) => setInstructions(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
            <button
              type="button"
              onClick={closeAssignModal}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 font-medium transition-colors hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-4 py-2 font-medium text-white transition-colors hover:bg-[#287A4B]"
            >
              <UserCheck className="h-4 w-4" />
              {t.workflowUi.dispatchButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
