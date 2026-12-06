import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  PlusCircle,
  Send,
  Trash2,
} from 'lucide-react';
import { useForestGuard } from '../../context/ForestGuardContext';
import { getTerritoryCenter, isPointInTerritory } from '../../services/territoryService';
import { formatCoords } from '../../utils/geo';
import { FieldPhoto, IssueReportCategory, IssueUrgency } from '../../types/forest';
import { TerritoryPickerMap } from './TerritoryPickerMap';

interface NewIssueReportViewProps {
  prefillCoords?: [number, number] | null;
  onClearPrefill?: () => void;
}

export const NewIssueReportView: React.FC<NewIssueReportViewProps> = ({
  prefillCoords,
  onClearPrefill,
}) => {
  const {
    activeInspector,
    activeInspectorTerritory,
    independentReports,
    submitIndependentReport,
    supplementIndependentReportEvidence,
    t,
  } = useForestGuard();

  const portal = t.inspectorPortal;
  const ui = t.workflowUi;

  const [subTab, setSubTab] = useState<'create' | 'history'>('create');
  const [category, setCategory] = useState<IssueReportCategory>('deforestation');
  const [urgency, setUrgency] = useState<IssueUrgency>('high');
  const [observedDate, setObservedDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [coords, setCoords] = useState<[number, number]>(() =>
    getTerritoryCenter(activeInspectorTerritory.id)
  );
  const [description, setDescription] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [photos, setPhotos] = useState<FieldPhoto[]>([]);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Additional evidence state when Government requests more evidence
  const [evidenceTargetId, setEvidenceTargetId] = useState<string | null>(null);
  const [extraNotes, setExtraNotes] = useState('');
  const [extraPhotos, setExtraPhotos] = useState<FieldPhoto[]>([]);

  useEffect(() => {
    if (prefillCoords && isPointInTerritory(prefillCoords, activeInspectorTerritory.id)) {
      setCoords(prefillCoords);
      setSubTab('create');
    } else {
      setCoords(getTerritoryCenter(activeInspectorTerritory.id));
    }
    setSubmitError(null);
  }, [activeInspectorTerritory.id, prefillCoords]);

  const myReports = useMemo(
    () =>
      independentReports.filter(
        (rep) =>
          rep.inspectorId === activeInspector.id &&
          rep.territoryId === activeInspectorTerritory.id
      ),
    [independentReports, activeInspector.id, activeInspectorTerritory.id]
  );

  const readPhotos = (
    fileList: FileList | null,
    setter: React.Dispatch<React.SetStateAction<FieldPhoto[]>>
  ) => {
    if (!fileList) return;
    Array.from(fileList).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setter((prev) => [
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!description.trim()) return;

    const result = submitIndependentReport({
      category,
      urgency,
      observedDate,
      coordinates: coords,
      description: description.trim(),
      environmentalRecommendation: recommendation.trim() || undefined,
      photos,
    });

    if (!result.ok) {
      setSubmitError((result as { ok: false; error: string }).error);
      return;
    }

    setDescription('');
    setRecommendation('');
    setPhotos([]);
    onClearPrefill?.();
    setSubmitMessage(`${result.report.id} — ${portal.issueSubmittedSuccess}`);
    setTimeout(() => setSubmitMessage(null), 5000);
  };

  const handleSupplementSubmit = (reportId: string) => {
    if (!extraNotes.trim() && extraPhotos.length === 0) return;
    supplementIndependentReportEvidence(reportId, extraNotes.trim(), extraPhotos);
    setEvidenceTargetId(null);
    setExtraNotes('');
    setExtraPhotos([]);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation between Create Report and My Submitted Issues */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 dark:border-slate-800 dark:bg-[#121D17]">
        <button
          type="button"
          onClick={() => setSubTab('create')}
          className={`inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-center text-[11px] font-medium leading-tight transition-colors sm:text-xs ${
            subTab === 'create'
              ? 'bg-[#163D2B] text-white'
              : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <PlusCircle className="h-4 w-4 shrink-0" />
          <span className="truncate">{portal.submitIssueTab}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('history')}
          className={`inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-center text-[11px] font-medium leading-tight transition-colors sm:text-xs ${
            subTab === 'history'
              ? 'bg-[#163D2B] text-white'
              : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Clock className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {portal.mySubmittedIssuesTab} ({myReports.length})
          </span>
        </button>
      </div>

      {subTab === 'create' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 text-xs dark:border-slate-800 dark:bg-[#121D17] lg:col-span-7"
          >
            <div>
              <h2 className="font-display text-base font-bold text-[#17251D] dark:text-white">
                {portal.newIssueTitle}
              </h2>
              <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                {portal.newIssueSubtitle}
              </p>
            </div>

            {submitMessage && (
              <div className="flex items-start gap-2 rounded-xl bg-[#E8F5EC] p-3 font-medium text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitMessage}</span>
              </div>
            )}

            {submitError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 font-medium text-[#DC2626] dark:border-red-900/50 dark:bg-red-950/30">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300">
                  {portal.issueCategoryLabel}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as IssueReportCategory)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                >
                  <option value="deforestation">{portal.issueCategories.deforestation}</option>
                  <option value="illegal_logging">{portal.issueCategories.illegal_logging}</option>
                  <option value="fire">{portal.issueCategories.fire}</option>
                  <option value="construction">{portal.issueCategories.construction}</option>
                  <option value="degradation">{portal.issueCategories.degradation}</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300">
                  {portal.urgencyLabel}
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as IssueUrgency)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                >
                  <option value="low">{portal.urgencyLevels.low}</option>
                  <option value="medium">{portal.urgencyLevels.medium}</option>
                  <option value="high">{portal.urgencyLevels.high}</option>
                  <option value="critical">{portal.urgencyLevels.critical}</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300">
                  {portal.observedDateLabel}
                </label>
                <input
                  type="date"
                  required
                  value={observedDate}
                  onChange={(e) => setObservedDate(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                {portal.descriptionLabel}
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={portal.descriptionPlaceholder}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                {portal.envRecommendationLabel}
              </label>
              <textarea
                rows={2}
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
                placeholder={portal.envRecommendationPlaceholder}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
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
                  onChange={(e) => readPhotos(e.target.files, setPhotos)}
                  className="hidden"
                />
              </label>
              <p className="mt-1 text-[11px] text-slate-500">{ui.photosStoredIdbNote}</p>

              {photos.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {photos.map((ph) => (
                    <div
                      key={ph.id}
                      className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                    >
                      <img
                        src={ph.dataUrl}
                        alt={ph.name}
                        className="h-24 w-full object-cover"
                      />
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

            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-[11px] text-amber-950 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
              <span>{portal.suspectedUnverifiedNotice}</span>
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#163D2B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#287A4B]"
            >
              <Send className="h-4 w-4" />
              <span>{portal.submitIssueBtn}</span>
            </button>
          </form>

          {/* Right column: Territory-Locked Coordinate Picker */}
          <div className="min-w-0 space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 text-xs dark:border-slate-800 dark:bg-[#121D17] lg:col-span-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#17251D] dark:text-white">
                  {portal.pickLocationLabel}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">{portal.pickLocationHint}</p>
              </div>
              <button
                type="button"
                onClick={() => setCoords(getTerritoryCenter(activeInspectorTerritory.id))}
                className="min-h-[36px] shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                {portal.useSectorCenterBtn}
              </button>
            </div>

            <TerritoryPickerMap
              territoryId={activeInspectorTerritory.id}
              value={coords}
              onChange={(next) => setCoords(next)}
              outsideWarningText={portal.outsideTerritoryError}
            />

            <div className="rounded-xl bg-[#F7F8F7] p-3 dark:bg-[#192820]">
              <div className="text-[11px] text-slate-500">{portal.assignedTerritoryLabel}</div>
              <div className="mt-0.5 font-semibold text-[#163D2B] dark:text-[#9CE0B6]">
                {activeInspectorTerritory.sectorLabel}
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#17251D] dark:text-white">
                <MapPin className="h-3.5 w-3.5 text-[#287A4B]" />
                <span>{formatCoords(coords[0], coords[1])}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'history' && (
        <div className="space-y-3">
          {myReports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#121D17]">
              {portal.noSubmittedReports}
            </div>
          ) : (
            myReports.map((rep) => {
              const needsMoreEvidence = rep.status === 'evidence_requested';
              return (
                <div
                  key={rep.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 text-xs dark:border-slate-800 dark:bg-[#121D17]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#17251D] dark:text-white">
                          {rep.id}
                        </span>
                        <span className="text-slate-500">
                          · {portal.issueCategories[rep.category]}
                        </span>
                        <span className="font-medium text-amber-700 dark:text-amber-300">
                          · {portal.urgencyLevels[rep.urgency]}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatCoords(rep.coordinates[0], rep.coordinates[1])} · {rep.observedDate}
                      </div>
                    </div>
                    <span
                      className={`font-semibold ${
                        rep.status === 'verified_issue'
                          ? 'text-[#287A4B]'
                          : rep.status === 'evidence_requested'
                            ? 'text-[#D97706]'
                            : rep.status === 'rejected'
                              ? 'text-[#DC2626]'
                              : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {portal.reportStatuses[rep.status]}
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-200">
                    {rep.description}
                  </p>

                  {rep.environmentalRecommendation && (
                    <div className="mt-2.5 rounded-xl bg-[#E8F5EC]/60 p-3 text-[#163D2B] dark:bg-[#1E3B2B]/50 dark:text-[#9CE0B6]">
                      <span className="font-semibold">{portal.envRecommendationLabel}: </span>
                      <span>{rep.environmentalRecommendation}</span>
                    </div>
                  )}

                  {rep.photos.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {rep.photos.map((ph) =>
                        ph.dataUrl ? (
                          <img
                            key={ph.id}
                            src={ph.dataUrl}
                            alt={ph.name}
                            className="h-16 w-full rounded-lg object-cover"
                          />
                        ) : null
                      )}
                    </div>
                  )}

                  {rep.reviewComment && (
                    <div className="mt-3 rounded-xl bg-[#F7F8F7] p-3 text-slate-700 dark:bg-[#192820] dark:text-slate-300">
                      <span className="font-semibold">{t.roles.government}: </span>
                      {rep.reviewComment}
                    </div>
                  )}

                  {needsMoreEvidence && (
                    <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {evidenceTargetId !== rep.id ? (
                        <button
                          type="button"
                          onClick={() => setEvidenceTargetId(rep.id)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#163D2B] px-4 py-2 font-medium text-white hover:bg-[#287A4B]"
                        >
                          <Camera className="h-4 w-4" />
                          <span>{portal.addMoreEvidenceTitle}</span>
                        </button>
                      ) : (
                        <div className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                          <textarea
                            rows={2}
                            value={extraNotes}
                            onChange={(e) => setExtraNotes(e.target.value)}
                            placeholder={portal.additionalNotesPlaceholder}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 py-1.5 font-medium dark:border-slate-700 dark:bg-[#192820]">
                              <Camera className="h-4 w-4 text-[#287A4B]" />
                              <span>{ui.uploadPhotos}</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => readPhotos(e.target.files, setExtraPhotos)}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleSupplementSubmit(rep.id)}
                              className="min-h-[40px] rounded-xl bg-[#287A4B] px-4 py-1.5 font-medium text-white hover:bg-[#163D2B]"
                            >
                              {portal.submitAdditionalEvidenceBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEvidenceTargetId(null);
                                setExtraNotes('');
                                setExtraPhotos([]);
                              }}
                              className="min-h-[40px] rounded-xl border border-slate-200 px-3 py-1.5 font-medium dark:border-slate-700"
                            >
                              {t.common.cancel}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
