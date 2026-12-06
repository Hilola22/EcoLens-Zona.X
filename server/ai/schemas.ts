import { Type } from './geminiClient.ts';

/**
 * Structured Gemini Response Schema for EcoLens AI Advisor.
 * Strictly enforces separation of recommendations, caveats, species rationale,
 * water/land suitability assessment, prevention, and phased action plan.
 */
export const ADVISOR_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description:
        'Concise 2-3 sentence summary tailored for government forestry officials in Bostanlyk District, grounded strictly in the provided verified facts and programmatic calculations.',
    },
    suitabilityAssessment: {
      type: Type.OBJECT,
      properties: {
        verdict: {
          type: Type.STRING,
          description:
            'Must be one of: verification_required_before_planting, conditional_restoration_candidate, natural_regeneration_preferred, not_recommended_without_survey',
        },
        rationale: {
          type: Type.STRING,
          description:
            'Honest explanation of why the site cannot be blindly planted without field ecological, slope, and soil verification.',
        },
        ecologicalPrerequisites: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 to 4 concrete pre-planting field checks required in Bostanlyk.',
        },
      },
      required: ['verdict', 'rationale', 'ecologicalPrerequisites'],
    },
    forestRestoration: {
      type: Type.OBJECT,
      properties: {
        strategy: {
          type: Type.STRING,
          description: 'Location-specific restoration approach suitable for Bostanlyk mountain/foothill terrain.',
        },
        speciesRecommendations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              latinName: { type: Type.STRING },
              localName: { type: Type.STRING },
              roleInEcosystem: { type: Type.STRING },
              suitabilityNote: { type: Type.STRING },
            },
            required: ['latinName', 'localName', 'roleInEcosystem', 'suitabilityNote'],
          },
          description: '3 to 4 native Western Tien Shan / Bostanlyk tree or shrub species.',
        },
        plantingSeasonAdvice: { type: Type.STRING },
        maintenanceGuidance: { type: Type.STRING },
      },
      required: [
        'strategy',
        'speciesRecommendations',
        'plantingSeasonAdvice',
        'maintenanceGuidance',
      ],
    },
    waterAndLandGuidance: {
      type: Type.OBJECT,
      properties: {
        waterAccessInterpretation: {
          type: Type.STRING,
          description:
            'Honest assessment referencing ONLY the calculated distances to verified/reference Bostanlyk water bodies without inventing unmapped streams.',
        },
        irrigationStrategy: { type: Type.STRING },
        terrainAndSoilCaution: { type: Type.STRING },
      },
      required: ['waterAccessInterpretation', 'irrigationStrategy', 'terrainAndSoilCaution'],
    },
    deforestationPrevention: {
      type: Type.OBJECT,
      properties: {
        monitoringRecommendations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        preventiveMeasures: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        verificationPriorities: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        'monitoringRecommendations',
        'preventiveMeasures',
        'verificationPriorities',
      ],
    },
    environmentalDevelopment: {
      type: Type.OBJECT,
      properties: {
        expansionOpportunity: { type: Type.STRING },
        expectedBenefits: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        actionPlan: {
          type: Type.OBJECT,
          properties: {
            shortTerm: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '0-3 months immediate verification and protection actions.',
            },
            mediumTerm: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3-12 months seasonal site prep, nursery sourcing, and pilot planting.',
            },
            longTerm: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '1-3 years maintenance, survival audit, and sustainable expansion.',
            },
          },
          required: ['shortTerm', 'mediumTerm', 'longTerm'],
        },
      },
      required: ['expansionOpportunity', 'expectedBenefits', 'actionPlan'],
    },
    honestyCaveats: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Key data gaps and disclaimers reminding officials not to act without field confirmation.',
    },
  },
  required: [
    'executiveSummary',
    'suitabilityAssessment',
    'forestRestoration',
    'waterAndLandGuidance',
    'deforestationPrevention',
    'environmentalDevelopment',
    'honestyCaveats',
  ],
};
