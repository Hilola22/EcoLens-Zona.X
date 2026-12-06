import {
  AdvisorAnalysisEnvelope,
  AdvisorChatMessage,
  DeterministicAdvisorBundle,
} from '../../types/aiAdvisor';
import { AI_ADVISOR_CONFIG } from './aiConfig';
import {
  buildRuleBasedChatFallback,
  buildRuleBasedFallbackRecommendation,
} from './advisorCalculations';

export interface AiHealthStatus {
  geminiConfigured: boolean;
  model: string;
  capabilities: string[];
}

function buildCompactContextPayload(bundle: DeterministicAdvisorBundle) {
  const vf = bundle.verifiedFacts;
  const wl = bundle.waterAndLand;
  return {
    targetId: vf.targetId,
    targetType: vf.targetType,
    district: vf.district,
    polygonCount: vf.polygonCount,
    areaHa: vf.areaHa,
    lossYears: vf.lossYears,
    coordinates: vf.coordinatesFormatted,
    insideBostanlykAdm2: vf.insideBostanlykAdm2,
    insideUgamChatkalSchematic: vf.insideUgamChatkalSchematic,
    dataSource: vf.dataSource,
    spatialResolution: vf.spatialResolution,
    ndviBefore: vf.ndviBefore,
    ndviAfter: vf.ndviAfter,
    slopeDeg: vf.slopeDeg,
    inspectionStatus: vf.inspectionStatusLabel,
    latestTaskSummary: vf.latestTaskSummary,
    smartAnalysis: vf.smartAnalysis
      ? {
          completenessPct: vf.smartAnalysis.completenessPct,
          scientificAccuracyValidated: vf.smartAnalysis.scientificMetrics.validated,
          recommendation: vf.smartAnalysis.recommendationTitle,
          reasons: vf.smartAnalysis.recommendationReasons,
        }
      : null,
    waterAndLand: {
      nearestWaterSources: wl.nearestWaterSources.map((w) => ({
        name: w.name,
        distanceMeters: w.distanceMeters,
        distanceKm: w.distanceKm,
        isSchematicReference: w.isSchematicReference,
      })),
      nearestRoad: wl.nearestRoad
        ? { name: wl.nearestRoad.name, distanceKm: wl.nearestRoad.distanceKm }
        : null,
      irrigationDemandTier: wl.irrigationDemandTier,
      soilDataAvailable: wl.soilDataAvailable,
      landCoverPixelClassAvailable: wl.landCoverPixelClassAvailable,
    },
    programmaticPlantingPlan: {
      spacing: bundle.planting.spacingMetersLabel,
      effectiveAreaHa: bundle.planting.effectiveAreaHa,
      baseDensityPerHa: bundle.planting.baseDensityPerHa,
      mortalityBufferPct: bundle.planting.mortalityBufferPct,
      totalSeedlings: bundle.planting.totalSeedlings,
    },
    programmaticBudgetUzs: {
      totalBudgetUzs: bundle.budget.totalBudgetUzs,
      costPerHectareUzs: bundle.budget.costPerHectareUzs,
      lineItems: bundle.budget.lineItems.map((li) => ({
        label: li.label,
        subtotalUzs: li.subtotalUzs,
      })),
    },
    missingOrUnavailableData: bundle.missingData.map((m) => ({
      label: m.label,
      status: m.status,
      reason: m.reason,
    })),
  };
}

export const aiAdvisorService = {
  async checkHealth(): Promise<AiHealthStatus> {
    try {
      const res = await fetch(`${AI_ADVISOR_CONFIG.apiBasePath}/health`);
      if (!res.ok) {
        return { geminiConfigured: false, model: AI_ADVISOR_CONFIG.modelDisplayName, capabilities: [] };
      }
      return (await res.json()) as AiHealthStatus;
    } catch {
      return { geminiConfigured: false, model: AI_ADVISOR_CONFIG.modelDisplayName, capabilities: [] };
    }
  },

  async generateRecommendations(
    bundle: DeterministicAdvisorBundle
  ): Promise<AdvisorAnalysisEnvelope> {
    try {
      const res = await fetch(`${AI_ADVISOR_CONFIG.apiBasePath}/advisor/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: bundle.language,
          contextPayload: buildCompactContextPayload(bundle),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.recommendation) {
        const reason = data?.error || `HTTP ${res.status}`;
        return buildRuleBasedFallbackRecommendation(bundle, reason);
      }

      return {
        provider: 'gemini',
        model: data.model || AI_ADVISOR_CONFIG.modelDisplayName,
        generatedAt: data.generatedAt || new Date().toISOString(),
        recommendation: data.recommendation,
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Network error';
      return buildRuleBasedFallbackRecommendation(bundle, reason);
    }
  },

  async sendChatMessage(params: {
    message: string;
    history: AdvisorChatMessage[];
    bundle: DeterministicAdvisorBundle;
  }): Promise<{ reply: string; provider: 'gemini' | 'rule_based_fallback'; errorNote?: string }> {
    const { message, history, bundle } = params;
    try {
      const res = await fetch(`${AI_ADVISOR_CONFIG.apiBasePath}/advisor/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: bundle.language,
          message,
          history: history.map((h) => ({ role: h.role, content: h.content })),
          contextPayload: buildCompactContextPayload(bundle),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.reply) {
        const reason = data?.error || `HTTP ${res.status}`;
        return {
          reply: buildRuleBasedChatFallback(message, bundle, reason),
          provider: 'rule_based_fallback',
          errorNote: reason,
        };
      }

      return {
        reply: data.reply,
        provider: 'gemini',
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Network error';
      return {
        reply: buildRuleBasedChatFallback(message, bundle, reason),
        provider: 'rule_based_fallback',
        errorNote: reason,
      };
    }
  },
};
