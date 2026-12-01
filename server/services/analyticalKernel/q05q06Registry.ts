/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q05 (YSI) & Q06 (DSI) Registry
 *
 * Registers `Q05_YSI_IMD` (`q05_ysi_v1`, `targetScope: 'configuration'`) and
 * `Q06_DSI_IMD` (`q06_dsi_v1`, `targetScope: 'configuration'`) in the immutable Q01 IMD / R08
 * registries, enforces `YD-L01`..`YD-L20` & `YD-A01`..`YD-A30`, provides narrowly scoped local
 * configuration verification rules (§5–§7), maintains the explicit §6 configuration expansion register,
 * and defines experimental YSI/DSI & registered residual policy catalogs with zero unapproved weights.
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes.
 */

import { SIGN_LORDS, SIGNS } from '../jyotishMath';
import {
  BPHS_EXALTATION_DEGREES,
} from '../v2Engine/canonicalStrength/shadbala/sthanaBala';
import type { K05NeechaBhangaAuditRecord, ThreeValuedLogicValue } from './k05Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import {
  registerQ01IndexDefinition,
  validateQ01IndexDefinition,
} from './q01Registry';
import {
  Q01_IMD_SCHEMA_VERSION,
  type IndexDefinition,
  type Q01DimensionDefinition,
  type Q01IndicatorSpec,
} from './q01Types';
import {
  Q05_DIMENSION_IDS,
  Q05_DIMENSION_TO_Q01_DIM_ID,
  Q05_DIMENSION_TO_Q01_PROPERTY,
  Q05_YSI_IMD_ID,
  Q06_DIMENSION_IDS,
  Q06_DIMENSION_TO_Q01_DIM_ID,
  Q06_DIMENSION_TO_Q01_PROPERTY,
  Q06_DSI_IMD_ID,
  type Q05DimensionId,
  type Q06DimensionId,
  type Q05Q06AcceptanceCriterionId,
  type Q05Q06CatalogSpecEntry,
  type Q05Q06ConfigurationKind,
  type Q05Q06DefiningConditionRecord,
  type Q05Q06ExpansionRegisterEntry,
  type Q05Q06ExperimentalPolicySpec,
  type Q05Q06GovernanceRuleSpec,
  type Q05Q06GoverningLawId,
  type Q05Q06ParticipantRole,
  type Q05Q06RegisteredResidualPolicy,
  type Q05Q06RuleDefinition,
  type Q05Q06RuleEvaluationOutcome,
  type Q05Q06RulePathwayResult,
} from './q05q06Types';
import type {
  AnalyticalEvidenceRepository,
  PlanetaryStateSubjectName,
} from './types';

// ============================================================================
// 1. Q05 (YS-D01..07) & Q06 (DS-D01..07) Indicator Catalogs & IMD Registration
// ============================================================================

const Q05_DIMENSION_LABELS: Readonly<Record<Q05DimensionId, string>> = Object.freeze({
  'YS-D01': 'YS-D01 Qualification and Defining Purity',
  'YS-D02': 'YS-D02 Participant and Mechanism Potency',
  'YS-D03': 'YS-D03 Configuration Integrity',
  'YS-D04': 'YS-D04 Dependency and Divisional Support',
  'YS-D05': 'YS-D05 Structural Significance',
  'YS-D06': 'YS-D06 Reinforcement and Modification',
  'YS-D07': 'YS-D07 Residual Configuration Condition',
});

const Q06_DIMENSION_LABELS: Readonly<Record<Q06DimensionId, string>> = Object.freeze({
  'DS-D01': 'DS-D01 Qualification and Afflicting Mechanism',
  'DS-D02': 'DS-D02 Original Affliction Potency',
  'DS-D03': 'DS-D03 Mechanism Integrity and Persistence',
  'DS-D04': 'DS-D04 Dependency and Structural Exposure',
  'DS-D05': 'DS-D05 Reinforcement and Compounding Constraints',
  'DS-D06': 'DS-D06 Mitigation, Cancellation and Transformation',
  'DS-D07': 'DS-D07 Residual Affliction Condition',
});

export const Q05_INDICATOR_CATALOG: readonly Q05Q06CatalogSpecEntry[] = Object.freeze([
  {
    indicatorKey: 'yoga_defining_condition_coverage',
    dimensionId: 'YS-D01',
    property: 'existence',
    label: 'Yoga Defining Condition Coverage Ratio (established / total)',
    scale: {
      scaleType: 'ratio',
      unit: 'defining_condition_coverage_ratio',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_YOGA_CONFIGURATION', 'PARIVARTANA_MUTUAL_EXCHANGE'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'yoga_participant_capacity_ratio',
    dimensionId: 'YS-D02',
    property: 'potency',
    label: 'Qualified Participant Shadbala Requirement Ratio (Role-Weighted / Limiting)',
    scale: {
      scaleType: 'ratio',
      unit: 'bphs_minimum_ratio_uncapped',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 3 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['CANONICAL_SHADBALA_STRENGTH', 'SHADBALA_MAJOR_SIX_BALA'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'yoga_integrity_class_ordinal',
    dimensionId: 'YS-D03',
    property: 'integrity',
    label: 'Yoga Structural & Participant Integrity Classification (Ordinal Preserved)',
    scale: {
      scaleType: 'ordinal',
      unit: 'configuration_integrity_class',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'N04',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_YOGA_CONFIGURATION', 'VEDIC_D1_DIGNITY'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'yoga_divisional_support_count',
    dimensionId: 'YS-D04',
    property: 'resilience',
    label: 'Qualified Divisional Continuity & Dependency Support Count',
    scale: {
      scaleType: 'ratio',
      unit: 'supporting_divisional_channels',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 6 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_VARGA_PLACEMENT', 'MODIFIER_VARGOTTAMA'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'yoga_structural_houses_governed_count',
    dimensionId: 'YS-D05',
    property: 'authority',
    label: 'Distinct Structural Houses & Foundational Anchors Touched (Non-Additive)',
    scale: {
      scaleType: 'ratio',
      unit: 'distinct_houses_touched',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 12 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_HOUSE_LORDSHIP', 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'yoga_reinforcement_channel_count',
    dimensionId: 'YS-D06',
    property: 'resilience',
    label: 'Qualified Independent Reinforcement Channels Count',
    scale: {
      scaleType: 'ratio',
      unit: 'qualified_reinforcement_channels',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 6 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_YOGA_CONFIGURATION'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'yoga_residual_potency_state',
    dimensionId: 'YS-D07',
    property: 'potency',
    label: 'Residual Yoga Potency Retention State (Non-Composite)',
    scale: {
      scaleType: 'ratio',
      unit: 'residual_retention_ratio',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_YOGA_CONFIGURATION'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
]);

export const Q06_INDICATOR_CATALOG: readonly Q05Q06CatalogSpecEntry[] = Object.freeze([
  {
    indicatorKey: 'dosha_defining_condition_coverage',
    dimensionId: 'DS-D01',
    property: 'existence',
    label: 'Dosha Defining Affliction Condition Coverage Ratio',
    scale: {
      scaleType: 'ratio',
      unit: 'defining_condition_coverage_ratio',
      polarity: 'malefic_constraining',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['DOSHA_EVALUATION'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dosha_original_affliction_potency_ratio',
    dimensionId: 'DS-D02',
    property: 'potency',
    label: 'Original Unmitigated Dosha Affliction Potency (Pre-Mitigation Baseline)',
    scale: {
      scaleType: 'ratio',
      unit: 'bphs_minimum_ratio_uncapped',
      polarity: 'malefic_constraining',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 3 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['DOSHA_EVALUATION', 'CANONICAL_SHADBALA_STRENGTH'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dosha_mechanism_integrity_ordinal',
    dimensionId: 'DS-D03',
    property: 'integrity',
    label: 'Dosha Mechanism Integrity & Persistence Classification (Ordinal Preserved)',
    scale: {
      scaleType: 'ordinal',
      unit: 'dosha_persistence_class',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'N04',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['DOSHA_EVALUATION'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dosha_structural_exposure_house_count',
    dimensionId: 'DS-D04',
    property: 'authority',
    label: 'Distinct Structural Houses & Governance Channels Exposed to Dosha',
    scale: {
      scaleType: 'ratio',
      unit: 'distinct_exposed_houses',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 12 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['DOSHA_EVALUATION', 'VEDIC_HOUSE_LORDSHIP'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dosha_compounding_constraint_potency',
    dimensionId: 'DS-D05',
    property: 'potency',
    label: 'Independent Compounding Constraint Mechanism Count',
    scale: {
      scaleType: 'ratio',
      unit: 'independent_compounding_mechanisms',
      polarity: 'malefic_constraining',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 6 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['DOSHA_EVALUATION'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dosha_mitigation_or_compensation_channels',
    dimensionId: 'DS-D06',
    property: 'resilience',
    label: 'Qualified Mitigation / Cancellation / Independent Compensation Channels',
    scale: {
      scaleType: 'ratio',
      unit: 'mitigation_and_compensation_channels',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 6 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['DOSHA_EVALUATION'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dosha_residual_affliction_state',
    dimensionId: 'DS-D07',
    property: 'potency',
    label: 'Residual Dosha Affliction After Applicable Modification (Pre-Compensation)',
    scale: {
      scaleType: 'ratio',
      unit: 'residual_affliction_ratio',
      polarity: 'malefic_constraining',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 3 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['DOSHA_EVALUATION'],
    mandatory: false,
    optionalRedistributable: false,
    empiricalStatus: 'not_validated',
  },
]);

function toQ01IndicatorSpec(entry: Q05Q06CatalogSpecEntry): Q01IndicatorSpec {
  return {
    indicatorKey: entry.indicatorKey,
    label: entry.label,
    property: entry.property,
    scale: entry.scale,
    normalizationMethodId: entry.normalizationMethodId,
    requiredFrame: entry.requiredFrame,
    temporalScope: entry.temporalScope,
    observationCodes: entry.observationCodes,
    mandatory: entry.mandatory,
    optionalRedistributable: entry.optionalRedistributable,
    domainKind: 'general',
  };
}

function buildQ05Dimensions(): Q01DimensionDefinition[] {
  return Q05_DIMENSION_IDS.map((dimId) => ({
    dimensionId: Q05_DIMENSION_TO_Q01_DIM_ID[dimId],
    label: Q05_DIMENSION_LABELS[dimId],
    property: Q05_DIMENSION_TO_Q01_PROPERTY[dimId],
    dimensionType: 'non_aggregatable',
    mandatory: false,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    explicitWeights: null,
    indicatorSpecs: Q05_INDICATOR_CATALOG.filter((c) => c.dimensionId === dimId).map(
      toQ01IndicatorSpec
    ),
    interactionBounds: null,
  }));
}

function buildQ06Dimensions(): Q01DimensionDefinition[] {
  return Q06_DIMENSION_IDS.map((dimId) => ({
    dimensionId: Q06_DIMENSION_TO_Q01_DIM_ID[dimId],
    label: Q06_DIMENSION_LABELS[dimId],
    property: Q06_DIMENSION_TO_Q01_PROPERTY[dimId],
    dimensionType: 'non_aggregatable',
    mandatory: false,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    explicitWeights: null,
    indicatorSpecs: Q06_INDICATOR_CATALOG.filter((c) => c.dimensionId === dimId).map(
      toQ01IndicatorSpec
    ),
    interactionBounds: null,
  }));
}

export const Q05_YSI_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q05_YSI_IMD_ID,
  name: 'Q05 Yoga Strength Intelligence Vector (YSI)',
  version: '1.0.0',
  description:
    'Seven-dimensional non-composite Yoga Strength Intelligence profile (YS-D01..YS-D07) preserving qualification, purity, potency, integrity, structural significance, modification, and residual condition.',
  targetScope: 'configuration',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'transparent_deterministic_structural_measurement',
  allowedFrames: ['vedic_lahiri', 'kp_placidus', 'western_tropical'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: buildQ05Dimensions(),
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'No production YSI weights are approved (YD-L19, §30). Canonical composite YSI remains strictly null.',
  empiricalStatus: 'not_validated',
});

export const Q06_DSI_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q06_DSI_IMD_ID,
  name: 'Q06 Dosha Strength Intelligence Vector (DSI)',
  version: '1.0.0',
  description:
    'Seven-dimensional non-composite Dosha Strength Intelligence profile (DS-D01..DS-D07) preserving original affliction, compounding constraints, mitigation/cancellation/transformation, independent compensation, and residual condition.',
  targetScope: 'configuration',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'transparent_deterministic_structural_measurement',
  allowedFrames: ['vedic_lahiri', 'kp_placidus', 'western_tropical'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: buildQ06Dimensions(),
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'No production DSI weights are approved (YD-L19, §30). Canonical composite DSI remains strictly null.',
  empiricalStatus: 'not_validated',
});

// ============================================================================
// 2. Registered Configuration Rule Registry & Narrow Local Evaluators (§§5–7)
// ============================================================================

export const Q05Q06_CONFIGURATION_RULE_REGISTRY: Readonly<Record<string, Q05Q06RuleDefinition>> =
  Object.freeze({
    RULE_CFG_NEECHA_BHANGA: {
      ruleId: 'RULE_CFG_NEECHA_BHANGA',
      version: '1.0.0',
      title: 'Classical Neecha Bhanga (BPHS / Phaladeepika NB1–NB4 Alternative Pathways)',
      polarClass: 'yoga',
      configurationKind: 'neecha_bhanga',
      configurationFamily: 'neecha_bhanga',
      allowedFrames: ['vedic_lahiri'],
      methodology: 'vedic_parashari',
      coverageCategory: 'fully_supported',
      classicalCitation: 'BPHS / Phaladeepika Neecha Bhanga NB1–NB4 (Q02-R01 K04 aspect lineage enabled)',
      methodologicalNotes: [
        'Preserves original D1 debilitation.',
        'Evaluates NB1–NB4 via alternative_qualification without stacking cancellation bonuses.',
        'Keeps Neecha Bhanga distinct from Neecha Bhanga Raja Yoga.',
      ],
      empiricalStatus: 'not_validated',
    },
    RULE_CFG_NEECHA_BHANGA_RAJA_YOGA: {
      ruleId: 'RULE_CFG_NEECHA_BHANGA_RAJA_YOGA',
      version: '1.0.0',
      title: 'Classical Neecha Bhanga Raja Yoga (Kendra/Trikona Conditional Tier)',
      polarClass: 'yoga',
      configurationKind: 'neecha_bhanga_raja_yoga',
      configurationFamily: 'neecha_bhanga_raja_yoga',
      allowedFrames: ['vedic_lahiri'],
      methodology: 'vedic_parashari',
      coverageCategory: 'fully_supported',
      classicalCitation: 'Phaladeepika Ch. 7 Neecha Bhanga Raja Yoga',
      methodologicalNotes: [
        'Requires Neecha Bhanga qualification AND Kendra/Trikona conditional placement.',
        'Does not duplicate I05 positional cancellation.',
      ],
      empiricalStatus: 'not_validated',
    },
    RULE_CFG_PANCHA_MAHAPURUSHA: {
      ruleId: 'RULE_CFG_PANCHA_MAHAPURUSHA',
      version: '1.0.0',
      title: 'Pancha Mahapurusha Yoga (Ruchaka, Bhadra, Hamsa, Malavya, Sasa)',
      polarClass: 'yoga',
      configurationKind: 'parashari_yoga',
      configurationFamily: 'pancha_mahapurusha',
      allowedFrames: ['vedic_lahiri'],
      methodology: 'vedic_parashari',
      coverageCategory: 'fully_supported',
      classicalCitation: 'BPHS Ch. 75 Pancha Mahapurusha Yoga (non-luminary Tara Graha in own/exaltation sign & Kendra from Lagna)',
      methodologicalNotes: [
        'Checks Mars, Mercury, Jupiter, Venus, or Saturn strictly in D1 Kendra {1,4,7,10} AND own/moolatrikona/exalted dignity.',
      ],
      empiricalStatus: 'not_validated',
    },
    RULE_CFG_GAJAKESARI: {
      ruleId: 'RULE_CFG_GAJAKESARI',
      version: '1.0.0',
      title: 'Gajakesari Yoga (Jupiter in Kendra from Moon)',
      polarClass: 'yoga',
      configurationKind: 'parashari_yoga',
      configurationFamily: 'gajakesari',
      allowedFrames: ['vedic_lahiri'],
      methodology: 'vedic_parashari',
      coverageCategory: 'fully_supported',
      classicalCitation: 'BPHS / Phaladeepika Gajakesari Yoga (Jupiter in 1, 4, 7, 10 signs from Moon)',
      methodologicalNotes: [
        'Qualifies based on D1 whole-sign separation between Moon and Jupiter in {1, 4, 7, 10}; affliction or weak dignity lowers purity/integrity without erasing formation.',
      ],
      empiricalStatus: 'not_validated',
    },
    RULE_CFG_PARIVARTANA: {
      ruleId: 'RULE_CFG_PARIVARTANA',
      version: '1.0.0',
      title: 'Parivartana Mutual Sign Exchange (Maha / Kahala / Dainya Classification)',
      polarClass: 'yoga',
      configurationKind: 'parivartana_exchange',
      configurationFamily: 'parivartana',
      allowedFrames: ['vedic_lahiri'],
      methodology: 'vedic_parashari',
      coverageCategory: 'fully_supported',
      classicalCitation: 'BPHS / Phaladeepika Anyonya/Parivartana Sambandha',
      methodologicalNotes: [
        'Verifies mutually occupied classical sign lordships in D1.',
        'Retains Maha/Kahala/Dainya functional distinction without fabricating scalar bonus.',
      ],
      empiricalStatus: 'not_validated',
    },
    RULE_CFG_MANGAL_DOSHA_PARASHARI: {
      ruleId: 'RULE_CFG_MANGAL_DOSHA_PARASHARI',
      version: '1.0.0',
      title: 'Mangal / Kuja Dosha (Mars House Placement & Classical Exception Audit)',
      polarClass: 'dosha',
      configurationKind: 'dosha',
      configurationFamily: 'mangal_dosha',
      allowedFrames: ['vedic_lahiri', 'kp_placidus'],
      methodology: 'vedic_parashari',
      coverageCategory: 'methodological_variant',
      classicalCitation: 'Classical Kuja Dosha (Mars in {1,2,4,7,8,12} from Lagna/Moon/Venus; House 2 inclusion is school/convention dependent)',
      methodologicalNotes: [
        'Checks Mars D1 house against classical Kuja Dosha houses {1,2,4,7,8,12}; preserves H2 methodological variant explicitly.',
        'Preserves original Mars placement separately from any classical exception/mitigation or Jupiter Drishti.',
      ],
      empiricalStatus: 'not_validated',
    },
    RULE_CFG_WESTERN_STELLIUM: {
      ruleId: 'RULE_CFG_WESTERN_STELLIUM',
      version: '1.0.0',
      title: 'Western Tropical Stellium (3+ Bodies Concentrated in Sign or House)',
      polarClass: 'neutral_or_mixed',
      configurationKind: 'western_stellium',
      configurationFamily: 'western_stellium',
      allowedFrames: ['western_tropical'],
      methodology: 'western_tropical',
      coverageCategory: 'fully_supported',
      classicalCitation: 'Western Tropical Chart Concentration Convention (>= 3 bodies in same sign or house)',
      methodologicalNotes: ['Evaluated strictly inside western_tropical frame.'],
      empiricalStatus: 'not_validated',
    },
    RULE_CFG_PROVIDER_UNVERIFIED: {
      ruleId: 'RULE_CFG_PROVIDER_UNVERIFIED',
      version: '1.0.0',
      title: 'Provider-Reported Configuration (Locally Unverified Placeholder)',
      polarClass: 'neutral_or_mixed',
      configurationKind: 'other_configuration',
      configurationFamily: 'provider_unverified',
      allowedFrames: ['vedic_lahiri', 'kp_placidus', 'western_tropical'],
      methodology: 'vedic_parashari',
      coverageCategory: 'provider_detected_locally_unverified',
      classicalCitation: 'Upstream Provider Payload Observation (Insufficient as Classical Proof per §5)',
      methodologicalNotes: [
        'Preserves provider label separately without promoting it to locally verified classical qualification (§5).',
      ],
      empiricalStatus: 'not_validated',
    },
  });

export const Q05Q06_EXPANSION_REGISTER: readonly Q05Q06ExpansionRegisterEntry[] = Object.freeze([
  {
    familyKey: 'parashari_raja_dhana_dharma_karmadhipati_yogas',
    title: 'Parashari Raja, Dhana, Dharma-Karmadhipati, Adhi & Nabhasa Yogas',
    polarClass: 'yoga',
    coverageCategory: 'provider_detected_locally_unverified',
    missingCapability: 'classical_rule_specification',
    rationale:
      'Detected in upstream provider payloads; full multi-house lordship + sambandha classical rule matrix intentionally scoped out of DEV06 §6/§42 exhaustive library.',
    targetFuturePackage: 'Post-DEV06 Classical Rule Expansion Pack',
  },
  {
    familyKey: 'jaimini_yogas_and_karakamsa',
    title: 'Jaimini Raja, Dhana, Daridra, Viparita & Karakamsa Yogas',
    polarClass: 'yoga',
    coverageCategory: 'requires_additional_rule_implementation',
    missingCapability: 'kp_or_jaimini_rule_registry',
    rationale:
      'Jaimini Chara Karaka and Jaimini Rashi Drishti formal rule checks require dedicated Jaimini rule registry beyond K04/K05 Parashari Graha Drishti.',
    targetFuturePackage: 'Jaimini Analytical Rule Extension',
  },
  {
    familyKey: 'parashari_kp_extended_doshas',
    title: 'Kaal Sarp, Pitra, Kemadruma, Guru Chandal, Shrapit & KP Dosha Variants',
    polarClass: 'dosha',
    coverageCategory: 'methodological_variant',
    missingCapability: 'methodological_harmonization',
    rationale:
      'Classical exceptions, nodal half-arc vs full-hemisphere rules (Kaal Sarp), and KP sub-lord Dosha overrides exhibit school divergence and remain flagged explicitly.',
    targetFuturePackage: 'Post-DEV06 Classical & KP Dosha Rule Pack',
  },
  {
    familyKey: 'western_aspect_configurations',
    title: 'Western Grand Trine, T-Square, Yod & Grand Cross Patterns',
    polarClass: 'neutral_or_mixed',
    coverageCategory: 'requires_additional_rule_implementation',
    missingCapability: 'classical_rule_specification',
    rationale:
      'Geometric orb tolerance and out-of-sign pattern rules in western_tropical remain provider-detected / unverified pending dedicated Western pattern registry.',
    targetFuturePackage: 'Western Pattern Geometry Module',
  },
]);

function canonicalSubjectFromEntityId(id: string): PlanetaryStateSubjectName | null {
  const clean = id.replace(/^planet:|^ascendant:/, '') as PlanetaryStateSubjectName;
  const allowed: readonly string[] = [
    'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant',
  ];
  return allowed.includes(clean) ? clean : null;
}

function getD1PlanetPlacement(
  repo: AnalyticalEvidenceRepository,
  subject: PlanetaryStateSubjectName
): { sign: string | null; house: number | null; dignity: string | null; evidenceIds: string[] } {
  const placeEv = repo.natalEvidence.find(
    (e) =>
      e.subject.id === subject &&
      e.frame === 'vedic_lahiri' &&
      e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
      e.verification.propagatedTrust !== 'blocked'
  );
  const digEv = repo.natalEvidence.find(
    (e) =>
      e.subject.id === subject &&
      e.frame === 'vedic_lahiri' &&
      e.observation.code === 'VEDIC_D1_DIGNITY' &&
      e.verification.propagatedTrust !== 'blocked'
  );
  const signM = placeEv?.measurements.find((m) => m.metric === 'sign')?.value;
  const houseM = placeEv?.measurements.find((m) => m.metric === 'house')?.value;
  const digM = digEv?.measurements.find((m) => m.metric === 'dignity')?.value;
  const evidenceIds = [
    ...(placeEv ? [placeEv.evidenceId] : []),
    ...(digEv ? [digEv.evidenceId] : []),
  ];
  return {
    sign: typeof signM === 'string' ? signM : null,
    house: typeof houseM === 'number' && Number.isFinite(houseM) ? houseM : null,
    dignity: typeof digM === 'string' ? digM : null,
    evidenceIds,
  };
}

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const TRIKONA_HOUSES = new Set([1, 5, 9]);
const PANCHA_MAHAPURUSHA_ELIGIBLE = new Set<PlanetaryStateSubjectName>([
  'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn',
]);

/**
 * Narrowly scoped local verifier (§5–§7) for existing core chart families.
 * Never promotes a provider label alone to verified qualification (§5).
 */
export function evaluateLocalConfigurationRule(params: {
  name: string;
  configurationKind: Q05Q06ConfigurationKind;
  chartFrame: string;
  methodology: string;
  participantIds: string[];
  providerPresent: boolean | null;
  providerEvidenceIds: string[];
  k01Repo: AnalyticalEvidenceRepository;
  k04Relational: K04RelationalIntelligenceResult;
  neechaBhangaAudit?: K05NeechaBhangaAuditRecord | null;
}): Q05Q06RuleEvaluationOutcome | null {
  const {
    name,
    configurationKind,
    chartFrame,
    participantIds,
    providerPresent,
    k01Repo,
    k04Relational,
    neechaBhangaAudit,
  } = params;
  const normName = name.toLowerCase();

  // 1. Neecha Bhanga (consumes K05 audit with Q02-R01 K04 Parashari aspect fix)
  if (configurationKind === 'neecha_bhanga' && neechaBhangaAudit) {
    const rule = Q05Q06_CONFIGURATION_RULE_REGISTRY.RULE_CFG_NEECHA_BHANGA;
    const pathwayMatches: Q05Q06RulePathwayResult[] = neechaBhangaAudit.ruleEvaluations.map((r) => ({
      pathwayId: r.ruleCode,
      label: r.label,
      satisfied: r.satisfied,
      evidenceIds: [...r.evidenceIds],
      missingInputs: r.satisfied === 'indeterminate' ? ['sidereal_or_parashari_aspect_or_placement'] : [],
      reason: r.reason,
    }));
    const anyTrue = pathwayMatches.some((p) => p.satisfied === true);
    const anyIndet = pathwayMatches.some((p) => p.satisfied === 'indeterminate');
    const threeVal: ThreeValuedLogicValue = anyTrue ? true : anyIndet ? 'indeterminate' : false;
    const definingConditions: Q05Q06DefiningConditionRecord[] = [
      {
        conditionId: 'nb_debilitation_baseline',
        label: `Planet ${neechaBhangaAudit.subject} debilitated in D1 (${neechaBhangaAudit.d1Sign})`,
        conditionRole: 'mandatory',
        satisfied: true,
        pathwayId: null,
        evidenceIds: [...neechaBhangaAudit.sourceEvidenceIds],
        missingInputs: [],
        reason: `Original D1 debilitation confirmed in ${neechaBhangaAudit.d1Sign}.`,
      },
      ...pathwayMatches.map((p) => ({
        conditionId: p.pathwayId.toLowerCase(),
        label: p.label,
        conditionRole: 'alternative_sufficient' as const,
        satisfied: p.satisfied,
        pathwayId: p.pathwayId,
        evidenceIds: p.evidenceIds,
        missingInputs: p.missingInputs,
        reason: p.reason,
      })),
    ];
    return {
      ruleId: rule.ruleId,
      ruleVersion: rule.version,
      localVerificationStatus:
        threeVal === true
          ? 'verified_qualified'
          : threeVal === false
          ? 'verified_not_qualified'
          : 'verified_indeterminate',
      qualificationState:
        threeVal === true
          ? 'qualified'
          : threeVal === false
          ? 'not_qualified'
          : 'indeterminate',
      threeValuedResult: threeVal,
      definingConditions,
      pathwayMatches,
      participantRoleHints: {
        [`planet:${neechaBhangaAudit.subject}`]: ['defining', 'mandatory'],
      },
      notes: [
        'Alternative NB1–NB4 pathways evaluated without stacking cancellation contributions (§7, YD-L06).',
      ],
      sourceEvidenceIds: [...neechaBhangaAudit.sourceEvidenceIds],
    };
  }

  // 2. Neecha Bhanga Raja Yoga (distinct conditional tier from Neecha Bhanga)
  if (configurationKind === 'neecha_bhanga_raja_yoga' && neechaBhangaAudit) {
    const rule = Q05Q06_CONFIGURATION_RULE_REGISTRY.RULE_CFG_NEECHA_BHANGA_RAJA_YOGA;
    const nbQual = neechaBhangaAudit.neechaBhangaQualifies;
    const nbRajaQual = neechaBhangaAudit.neechaBhangaRajaYogaQualifies;
    const debPlace = getD1PlanetPlacement(k01Repo, neechaBhangaAudit.subject);
    const debSignIdx = (SIGNS as readonly string[]).indexOf(neechaBhangaAudit.d1Sign);
    const debLord = (debSignIdx >= 0 ? SIGN_LORDS[debSignIdx] : null) as PlanetaryStateSubjectName | null;
    const lordPlace = debLord ? getD1PlanetPlacement(k01Repo, debLord) : null;
    const inKendraTrikona =
      (debPlace.house !== null && (KENDRA_HOUSES.has(debPlace.house) || TRIKONA_HOUSES.has(debPlace.house))) ||
      (lordPlace?.house !== null &&
        lordPlace?.house !== undefined &&
        (KENDRA_HOUSES.has(lordPlace.house) || TRIKONA_HOUSES.has(lordPlace.house)));
    const threeVal: ThreeValuedLogicValue = nbRajaQual
      ? true
      : nbQual && debPlace.house === null && lordPlace?.house === null
      ? 'indeterminate'
      : false;
    return {
      ruleId: rule.ruleId,
      ruleVersion: rule.version,
      localVerificationStatus:
        threeVal === true
          ? 'verified_qualified'
          : threeVal === false
          ? 'verified_not_qualified'
          : 'verified_indeterminate',
      qualificationState:
        threeVal === true
          ? 'qualified'
          : threeVal === false
          ? 'not_qualified'
          : 'indeterminate',
      threeValuedResult: threeVal,
      definingConditions: [
        {
          conditionId: 'nb_raja_prereq_neecha_bhanga',
          label: 'Neecha Bhanga prerequisite satisfied',
          conditionRole: 'mandatory',
          satisfied: nbQual ? true : neechaBhangaAudit.ruleEvaluations.some((r) => r.satisfied === 'indeterminate') ? 'indeterminate' : false,
          pathwayId: 'NB_PREREQ',
          evidenceIds: [...neechaBhangaAudit.sourceEvidenceIds],
          missingInputs: [],
          reason: nbQual ? 'Neecha Bhanga prerequisite satisfied.' : 'Neecha Bhanga prerequisite not established.',
        },
        {
          conditionId: 'nb_raja_kendra_trikona',
          label: 'Debilitated planet or debilitation-sign lord in Kendra/Trikona',
          conditionRole: 'conditional',
          satisfied: debPlace.house === null && lordPlace?.house === null ? 'indeterminate' : inKendraTrikona,
          pathwayId: 'NB_RAJA_KENDRA_TRIKONA',
          evidenceIds: [...debPlace.evidenceIds, ...(lordPlace?.evidenceIds ?? [])],
          missingInputs: debPlace.house === null && lordPlace?.house === null ? ['d1_house'] : [],
          reason: inKendraTrikona
            ? `${neechaBhangaAudit.subject} (H${debPlace.house ?? '?'}) or dispositor ${debLord ?? '?'} (H${lordPlace?.house ?? '?'}) occupies Kendra/Trikona.`
            : 'Neither debilitated planet nor dispositor occupies Kendra/Trikona.',
        },
      ],
      pathwayMatches: [
        {
          pathwayId: 'NEECHA_BHANGA_RAJA_YOGA_CONDITIONAL',
          label: 'Neecha Bhanga + Kendra/Trikona placement',
          satisfied: threeVal,
          evidenceIds: [...neechaBhangaAudit.sourceEvidenceIds, ...debPlace.evidenceIds],
          missingInputs: [],
          reason: threeVal === true ? 'Neecha Bhanga Raja Yoga tier verified separately from positional I05 cancellation.' : 'Neecha Bhanga Raja Yoga condition not met.',
        },
      ],
      participantRoleHints: {
        [`planet:${neechaBhangaAudit.subject}`]: ['defining', 'mandatory'],
        ...(debLord ? { [`planet:${debLord}`]: ['enabling'] } : {}),
      },
      notes: ['Kept distinct from base Neecha Bhanga (§7, §38).'],
      sourceEvidenceIds: [...neechaBhangaAudit.sourceEvidenceIds, ...debPlace.evidenceIds],
    };
  }

  // 3. Parivartana Mutual Exchange
  if (configurationKind === 'parivartana_exchange') {
    const rule = Q05Q06_CONFIGURATION_RULE_REGISTRY.RULE_CFG_PARIVARTANA;
    const subjects = participantIds
      .map(canonicalSubjectFromEntityId)
      .filter((s): s is PlanetaryStateSubjectName => Boolean(s));
    if (subjects.length >= 2) {
      const pA = subjects[0];
      const pB = subjects[1];
      const posA = getD1PlanetPlacement(k01Repo, pA);
      const posB = getD1PlanetPlacement(k01Repo, pB);
      const signAIdx = posA.sign ? (SIGNS as readonly string[]).indexOf(posA.sign) : -1;
      const signBIdx = posB.sign ? (SIGNS as readonly string[]).indexOf(posB.sign) : -1;
      const lordOfA = signAIdx >= 0 ? SIGN_LORDS[signAIdx] : null;
      const lordOfB = signBIdx >= 0 ? SIGN_LORDS[signBIdx] : null;
      const mutual =
        lordOfA !== null && lordOfB !== null
          ? lordOfA === pB && lordOfB === pA
          : null;
      const threeVal: ThreeValuedLogicValue = mutual === null ? 'indeterminate' : mutual;
      const evIds = [...posA.evidenceIds, ...posB.evidenceIds];
      return {
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        localVerificationStatus:
          threeVal === true ? 'verified_qualified' : threeVal === false ? 'verified_not_qualified' : 'verified_indeterminate',
        qualificationState: threeVal === true ? 'qualified' : threeVal === false ? 'not_qualified' : 'indeterminate',
        threeValuedResult: threeVal,
        definingConditions: [
          {
            conditionId: 'parivartana_mutual_sign_lordship',
            label: `${pA} occupies ${pB}'s sign and ${pB} occupies ${pA}'s sign`,
            conditionRole: 'mandatory',
            satisfied: threeVal,
            pathwayId: 'PARIVARTANA_SIGN_EXCHANGE',
            evidenceIds: evIds,
            missingInputs: mutual === null ? ['d1_sign'] : [],
            reason:
              threeVal === true
                ? `${pA} in ${posA.sign} (lord ${lordOfA}) & ${pB} in ${posB.sign} (lord ${lordOfB}).`
                : 'Mutual sign-lordship occupancy not verified.',
          },
        ],
        pathwayMatches: [
          {
            pathwayId: 'PARIVARTANA_SIGN_EXCHANGE',
            label: 'Mutual Rashi Parivartana',
            satisfied: threeVal,
            evidenceIds: evIds,
            missingInputs: [],
            reason: threeVal === true ? 'Verified mutual Rashi sign exchange.' : 'Not verified as mutual Rashi sign exchange.',
          },
        ],
        participantRoleHints: {
          [`planet:${pA}`]: ['defining', 'mandatory'],
          [`planet:${pB}`]: ['defining', 'mandatory'],
        },
        notes: ['Evaluated directly from D1 sign placements and canonical sign lordships.'],
        sourceEvidenceIds: evIds,
      };
    }
  }

  // 4. Gajakesari Yoga (Jupiter in 1, 4, 7, 10 from Moon)
  if (normName.includes('gajakesari') && chartFrame === 'vedic_lahiri') {
    const rule = Q05Q06_CONFIGURATION_RULE_REGISTRY.RULE_CFG_GAJAKESARI;
    const jup = getD1PlanetPlacement(k01Repo, 'Jupiter');
    const moon = getD1PlanetPlacement(k01Repo, 'Moon');
    const jIdx = jup.sign ? (SIGNS as readonly string[]).indexOf(jup.sign) : -1;
    const mIdx = moon.sign ? (SIGNS as readonly string[]).indexOf(moon.sign) : -1;
    const houseFromMoon = jIdx >= 0 && mIdx >= 0 ? ((jIdx - mIdx + 12) % 12) + 1 : null;
    const qualified = houseFromMoon !== null ? KENDRA_HOUSES.has(houseFromMoon) : null;
    const threeVal: ThreeValuedLogicValue = qualified === null ? 'indeterminate' : qualified;
    const evIds = [...jup.evidenceIds, ...moon.evidenceIds];
    return {
      ruleId: rule.ruleId,
      ruleVersion: rule.version,
      localVerificationStatus:
        threeVal === true ? 'verified_qualified' : threeVal === false ? 'verified_not_qualified' : 'verified_indeterminate',
      qualificationState: threeVal === true ? 'qualified' : threeVal === false ? 'not_qualified' : 'indeterminate',
      threeValuedResult: threeVal,
      definingConditions: [
        {
          conditionId: 'gajakesari_jupiter_kendra_from_moon',
          label: 'Jupiter in Kendra (1, 4, 7, 10 signs) from natal Moon',
          conditionRole: 'mandatory',
          satisfied: threeVal,
          pathwayId: 'GAJAKESARI_SIGN_KENDRA',
          evidenceIds: evIds,
          missingInputs: qualified === null ? ['moon_d1_sign', 'jupiter_d1_sign'] : [],
          reason:
            houseFromMoon !== null
              ? `Jupiter (${jup.sign}) is ${houseFromMoon}th sign from Moon (${moon.sign}).`
              : 'Moon or Jupiter D1 sign unavailable.',
        },
      ],
      pathwayMatches: [
        {
          pathwayId: 'GAJAKESARI_SIGN_KENDRA',
          label: 'Jupiter-from-Moon Kendra Placement',
          satisfied: threeVal,
          evidenceIds: evIds,
          missingInputs: [],
          reason:
            houseFromMoon !== null
              ? `Gajakesari separation = H${houseFromMoon} from Moon (${qualified ? 'Kendra' : 'non-Kendra'}).`
              : 'Sign placement missing.',
        },
      ],
      participantRoleHints: {
        'planet:Jupiter': ['defining', 'mandatory'],
        'planet:Moon': ['defining', 'mandatory'],
      },
      notes: ['Participant dignity/debilitation affects integrity/purity separately without negating existence.'],
      sourceEvidenceIds: evIds,
    };
  }

  // 5. Pancha Mahapurusha (Ruchaka / Bhadra / Hamsa / Malavya / Sasa / Sasha)
  if (
    (normName.includes('ruchaka') ||
      normName.includes('bhadra') ||
      normName.includes('hamsa') ||
      normName.includes('malavya') ||
      normName.includes('sasa') ||
      normName.includes('sasha') ||
      normName.includes('mahapurusha')) &&
    chartFrame === 'vedic_lahiri'
  ) {
    const rule = Q05Q06_CONFIGURATION_RULE_REGISTRY.RULE_CFG_PANCHA_MAHAPURUSHA;
    const inferredPlanet: PlanetaryStateSubjectName | null = normName.includes('ruchaka')
      ? 'Mars'
      : normName.includes('bhadra')
      ? 'Mercury'
      : normName.includes('hamsa')
      ? 'Jupiter'
      : normName.includes('malavya')
      ? 'Venus'
      : normName.includes('sasa') || normName.includes('sasha')
      ? 'Saturn'
      : participantIds.map(canonicalSubjectFromEntityId).find((s) => s && PANCHA_MAHAPURUSHA_ELIGIBLE.has(s)) ?? null;
    if (inferredPlanet && PANCHA_MAHAPURUSHA_ELIGIBLE.has(inferredPlanet)) {
      const pos = getD1PlanetPlacement(k01Repo, inferredPlanet);
      const inKendra = pos.house !== null ? KENDRA_HOUSES.has(pos.house) : null;
      const sIdx = pos.sign ? (SIGNS as readonly string[]).indexOf(pos.sign) : -1;
      const exaltSign = SIGNS[Math.floor(BPHS_EXALTATION_DEGREES[inferredPlanet] / 30) % 12];
      const ownOrExalted =
        pos.sign !== null && sIdx >= 0
          ? SIGN_LORDS[sIdx] === inferredPlanet || pos.sign === exaltSign
          : null;
      const c1: ThreeValuedLogicValue = inKendra === null ? 'indeterminate' : inKendra;
      const c2: ThreeValuedLogicValue = ownOrExalted === null ? 'indeterminate' : ownOrExalted;
      const threeVal: ThreeValuedLogicValue =
        c1 === false || c2 === false ? false : c1 === true && c2 === true ? true : 'indeterminate';
      return {
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        localVerificationStatus:
          threeVal === true ? 'verified_qualified' : threeVal === false ? 'verified_not_qualified' : 'verified_indeterminate',
        qualificationState: threeVal === true ? 'qualified' : threeVal === false ? 'not_qualified' : 'indeterminate',
        threeValuedResult: threeVal,
        definingConditions: [
          {
            conditionId: 'pm_kendra_from_lagna',
            label: `${inferredPlanet} placed in D1 Kendra (H1, H4, H7, H10) from Lagna`,
            conditionRole: 'mandatory',
            satisfied: c1,
            pathwayId: 'PM_PRIMARY',
            evidenceIds: pos.evidenceIds,
            missingInputs: c1 === 'indeterminate' ? ['d1_house'] : [],
            reason: pos.house !== null ? `${inferredPlanet} in D1 H${pos.house}.` : 'D1 house unavailable.',
          },
          {
            conditionId: 'pm_own_or_exalt_sign',
            label: `${inferredPlanet} in own or exalted sign in D1`,
            conditionRole: 'mandatory',
            satisfied: c2,
            pathwayId: 'PM_PRIMARY',
            evidenceIds: pos.evidenceIds,
            missingInputs: c2 === 'indeterminate' ? ['d1_sign'] : [],
            reason: pos.sign !== null ? `${inferredPlanet} in ${pos.sign} (own/exalted=${String(ownOrExalted)}).` : 'D1 sign unavailable.',
          },
        ],
        pathwayMatches: [
          {
            pathwayId: 'PM_PRIMARY',
            label: 'Kendra + Own/Exalted Sign',
            satisfied: threeVal,
            evidenceIds: pos.evidenceIds,
            missingInputs: [],
            reason: `Pancha Mahapurusha local check for ${inferredPlanet}.`,
          },
        ],
        participantRoleHints: {
          [`planet:${inferredPlanet}`]: ['defining', 'mandatory'],
        },
        notes: [],
        sourceEvidenceIds: pos.evidenceIds,
      };
    }
  }

  // 6. Mangal / Kuja Dosha (classical check + H2 methodological variant awareness)
  if ((normName.includes('mangal') || normName.includes('kuja')) && configurationKind === 'dosha') {
    const rule = Q05Q06_CONFIGURATION_RULE_REGISTRY.RULE_CFG_MANGAL_DOSHA_PARASHARI;
    const mars = getD1PlanetPlacement(k01Repo, 'Mars');
    const strictHouses = new Set([1, 4, 7, 8, 12]);
    const extendedHouses = new Set([1, 2, 4, 7, 8, 12]);
    const inStrict = mars.house !== null ? strictHouses.has(mars.house) : null;
    const inExtended = mars.house !== null ? extendedHouses.has(mars.house) : null;
    const isH2Variant = mars.house === 2;
    const threeVal: ThreeValuedLogicValue =
      inExtended === null ? 'indeterminate' : inExtended;
    const qualState = isH2Variant
      ? 'method_dependent'
      : threeVal === true
      ? 'qualified'
      : threeVal === false
      ? 'not_qualified'
      : 'indeterminate';

    // Check Jupiter Graha Drishti on Mars as classical cancellation/mitigation check (K04 edge)
    const jupAspectsMars = k04Relational.nig.edges.some(
      (e) =>
        e.relationshipType === 'parashari_graha_drishti' &&
        e.chartFrame === 'vedic_lahiri' &&
        e.sourceEntityId === 'planet:Jupiter' &&
        e.targetEntityId === 'planet:Mars' &&
        e.qualificationStatus !== 'blocked'
    );

    return {
      ruleId: rule.ruleId,
      ruleVersion: rule.version,
      localVerificationStatus: isH2Variant
        ? 'method_dependent'
        : threeVal === true
        ? 'verified_qualified'
        : threeVal === false
        ? 'verified_not_qualified'
        : 'verified_indeterminate',
      qualificationState: qualState,
      threeValuedResult: threeVal,
      definingConditions: [
        {
          conditionId: 'kuja_mars_d1_house',
          label: 'Mars placed in Kuja Dosha houses {1, (2), 4, 7, 8, 12} from Lagna',
          conditionRole: 'mandatory',
          satisfied: threeVal,
          pathwayId: isH2Variant ? 'KUJA_H2_VARIANT' : 'KUJA_LAGNA_CLASSICAL',
          evidenceIds: mars.evidenceIds,
          missingInputs: mars.house === null ? ['mars_d1_house'] : [],
          reason:
            mars.house !== null
              ? `Mars in D1 H${mars.house} (strict={1,4,7,8,12}: ${String(inStrict)}; extended w/ H2: ${String(inExtended)}).`
              : 'Mars D1 house unavailable.',
        },
        ...(jupAspectsMars
          ? [
              {
                conditionId: 'kuja_jupiter_drishti_mitigation_factor',
                label: 'Benefic Jupiter Parashari Drishti on Mars (mitigation candidate)',
                conditionRole: 'conditional' as const,
                satisfied: true as const,
                pathwayId: 'KUJA_MITIGATION',
                evidenceIds: mars.evidenceIds,
                missingInputs: [],
                reason: 'Jupiter aspects Mars via K04 Parashari Graha Drishti (mitigation separate from original Mars placement).',
              },
            ]
          : []),
      ],
      pathwayMatches: [
        {
          pathwayId: isH2Variant ? 'KUJA_H2_VARIANT' : 'KUJA_LAGNA_CLASSICAL',
          label: isH2Variant ? 'Mars in House 2 (School-Dependent Variant)' : 'Classical Lagna Kuja Houses',
          satisfied: threeVal,
          evidenceIds: mars.evidenceIds,
          missingInputs: [],
          reason:
            mars.house !== null
              ? `Mars in H${mars.house}${isH2Variant ? ' (H2 Kuja Dosha is school-dependent)' : ''}.`
              : 'Mars D1 house unavailable.',
        },
      ],
      participantRoleHints: {
        'planet:Mars': ['defining', 'mandatory'],
        ...(jupAspectsMars ? { 'planet:Jupiter': ['compensating'] } : {}),
      },
      notes: [
        'Original Mars Kuja placement preserved prior to any classical cancellation/mitigation (§22, §24).',
      ],
      sourceEvidenceIds: mars.evidenceIds,
    };
  }

  // 7. Western Tropical Stellium
  if (configurationKind === 'western_stellium' && chartFrame === 'western_tropical') {
    const rule = Q05Q06_CONFIGURATION_RULE_REGISTRY.RULE_CFG_WESTERN_STELLIUM;
    const hasEnough = participantIds.length >= 3;
    const threeVal: ThreeValuedLogicValue = hasEnough ? true : participantIds.length === 0 ? 'indeterminate' : false;
    return {
      ruleId: rule.ruleId,
      ruleVersion: rule.version,
      localVerificationStatus:
        threeVal === true ? 'verified_qualified' : threeVal === false ? 'verified_not_qualified' : 'verified_indeterminate',
      qualificationState: threeVal === true ? 'qualified' : threeVal === false ? 'not_qualified' : 'indeterminate',
      threeValuedResult: threeVal,
      definingConditions: [
        {
          conditionId: 'western_stellium_3_bodies',
          label: 'At least 3 planetary bodies clustered in Western tropical sign/house',
          conditionRole: 'mandatory',
          satisfied: threeVal,
          pathwayId: 'WEST_STELLIUM_CONCENTRATION',
          evidenceIds: [...params.providerEvidenceIds],
          missingInputs: participantIds.length === 0 ? ['stellium_bodies'] : [],
          reason: `${participantIds.length} tropical participant(s) recorded.`,
        },
      ],
      pathwayMatches: [
        {
          pathwayId: 'WEST_STELLIUM_CONCENTRATION',
          label: 'Western Tropical 3+ Body Stellium',
          satisfied: threeVal,
          evidenceIds: [...params.providerEvidenceIds],
          missingInputs: [],
          reason: `Stellium body count = ${participantIds.length}.`,
        },
      ],
      participantRoleHints: {},
      notes: ['Evaluated strictly within western_tropical frame.'],
      sourceEvidenceIds: [...params.providerEvidenceIds],
    };
  }

  // Fallback for provider-detected configurations without local classical verifier (§5, §6):
  // Never treat provider label alone as verified classical proof!
  if (providerPresent !== null) {
    return null;
  }
  return null;
}

// ============================================================================
// 3. Registered Proportional Residual Policies (§25) & Experimental Lab (§30)
// ============================================================================

export const Q05Q06_RESIDUAL_POLICIES: Readonly<Record<string, Q05Q06RegisteredResidualPolicy>> =
  Object.freeze({
    RES_PROPORTIONAL_PARTIAL_MITIGATION_UNVALIDATED: {
      policyId: 'RES_PROPORTIONAL_PARTIAL_MITIGATION_UNVALIDATED',
      label: 'Experimental Proportional Residual Attenuation (Residual = Original * (1 - m))',
      applicableMechanism: 'I04_partial_mitigation',
      formula: 'Residual = Original * (1 - m)',
      parameterM: null,
      parameterProvenance:
        'Caller must supply explicitly justified parameter m in [0, 1] inside experimental lab runs; never assigned from undocumented intuition (§25).',
      authorizedForCanonicalDefault: false,
      empiricalStatus: 'not_validated',
    },
    RES_QUALIFIED_CANCELLATION_STRUCTURAL_RETENTION: {
      policyId: 'RES_QUALIFIED_CANCELLATION_STRUCTURAL_RETENTION',
      label: 'Qualified Defining-Condition Cancellation (Original Baseline Preserved)',
      applicableMechanism: 'I05_qualified_cancellation',
      formula: 'categorical_only',
      parameterM: null,
      parameterProvenance:
        'Classical I05 cancellation applies specifically to targeted defining mechanism while keeping original Dosha/constraint baseline inspectable (§24–§25).',
      authorizedForCanonicalDefault: false,
      empiricalStatus: 'not_validated',
    },
    RES_INDEPENDENT_COMPENSATION_SEPARATE: {
      policyId: 'RES_INDEPENDENT_COMPENSATION_SEPARATE',
      label: 'Independent Compensation Track (Never Auto-Zeroes Residual Affliction)',
      applicableMechanism: 'I06_compensation',
      formula: 'categorical_only',
      parameterM: null,
      parameterProvenance:
        'I06 independent compensation coexists separately from residual affliction magnitude (YD-L11, §24).',
      authorizedForCanonicalDefault: false,
      empiricalStatus: 'not_validated',
    },
  });

export const Q05Q06_EXPERIMENTAL_POLICIES: readonly Q05Q06ExperimentalPolicySpec[] = Object.freeze([
  {
    policyId: 'ysi_exp_limiting_factor_a03',
    indexTarget: 'YSI',
    label: 'Experimental Limiting-Factor YSI (A03 across Mandatory Participant Capacities)',
    intendedProperty: 'potency',
    applicableFamily: 'serial_mandatory_yoga',
    aggregationMethodId: 'A03',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Serial mandatory configuration potency gated by minimum qualified mandatory capacity; strictly experimental.',
  },
  {
    policyId: 'ysi_exp_weighted_arithmetic_a01',
    indexTarget: 'YSI',
    label: 'Experimental Weighted Arithmetic YSI (A01 — requires explicit caller weights)',
    intendedProperty: 'potency',
    applicableFamily: 'explicit_compatible_yoga_dimensions',
    aggregationMethodId: 'A01',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Requires explicit caller weights and compatible cardinal dimensions; fails closed if omitted.',
  },
  {
    policyId: 'ysi_exp_non_aggregatable_a08',
    indexTarget: 'YSI',
    label: 'Canonical Multidimensional Non-Aggregation Yoga Vector (A08)',
    intendedProperty: 'potency',
    applicableFamily: 'all_yoga_families',
    aggregationMethodId: 'A08',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Preserves YS-D01..YS-D07 independently without scalar collapse.',
  },
  {
    policyId: 'dsi_exp_proportional_residual_a06',
    indexTarget: 'DSI',
    label: 'Experimental Proportional Residual DSI (A06: Residual = Original * (1 - m))',
    intendedProperty: 'potency',
    applicableFamily: 'registered_compatible_dosha',
    aggregationMethodId: 'A06',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Applies explicit caller-supplied m in [0, 1] sequentially without double-applying modifications.',
  },
  {
    policyId: 'dsi_exp_proportional_residual_bounded_a06',
    indexTarget: 'DSI',
    label: 'Experimental Bounded Proportional Residual DSI (A06: min(1, Original / 1.5) * (1 - m))',
    intendedProperty: 'potency',
    applicableFamily: 'registered_compatible_dosha',
    aggregationMethodId: 'A06',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Caps DS-D02 into [0, 1] via /1.50 without altering raw DS-D02 ratios, reflects I05 cancellation (m=1) and fails closed on unquantified partial mitigation (m=null).',
  },
  {
    policyId: 'dsi_exp_weighted_arithmetic_a01',
    indexTarget: 'DSI',
    label: 'Experimental Weighted Arithmetic DSI (A01 — requires explicit caller weights)',
    intendedProperty: 'potency',
    applicableFamily: 'explicit_compatible_dosha_dimensions',
    aggregationMethodId: 'A01',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Requires explicit caller weights and compatible cardinal inputs; canonicalCompositeDsi remains null.',
  },
  {
    policyId: 'dsi_exp_non_aggregatable_a08',
    indexTarget: 'DSI',
    label: 'Canonical Multidimensional Non-Aggregation Dosha Vector (A08)',
    intendedProperty: 'potency',
    applicableFamily: 'all_dosha_families',
    aggregationMethodId: 'A08',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Preserves DS-D01..DS-D07 and Original vs Residual vs Independent Compensation separately.',
  },
]);

// ============================================================================
// 4. Governing Laws (`YD-L01..YD-L20`, §40) & Acceptance Criteria (`YD-A01..YD-A30`, §41)
// ============================================================================

export const Q05_Q06_GOVERNING_LAWS_REGISTRY: Readonly<
  Record<Q05Q06GoverningLawId, Q05Q06GovernanceRuleSpec>
> = Object.freeze({
  'YD-L01': { id: 'YD-L01', title: 'Configuration existence is not potency', enforcedInvariant: 'Existence/qualification never implies high potency or manifestation magnitude.' },
  'YD-L02': { id: 'YD-L02', title: 'Qualification, purity and integrity remain distinct', enforcedInvariant: 'YS-D01 purity, qualificationState, and YS-D03/DS-D03 integrity stay separate.' },
  'YD-L03': { id: 'YD-L03', title: 'Participant condition must be role-specific', enforcedInvariant: 'Evaluates Q02/NCI profiles per participant role (defining/mandatory vs optional/constraining).' },
  'YD-L04': { id: 'YD-L04', title: 'Authority is not potency or favourable influence', enforcedInvariant: 'Never multiplies configuration potency by Q04 authority or AC* tokens.' },
  'YD-L05': { id: 'YD-L05', title: 'Missing evidence is not failed qualification', enforcedInvariant: 'Three-valued logic preserves indeterminate when required evidence is missing.' },
  'YD-L06': { id: 'YD-L06', title: 'Alternative qualification pathways must not duplicate contributions', enforcedInvariant: 'NB1–NB4 and multi-pathway yogas qualify once under canonical ID without stacking bonuses.' },
  'YD-L07': { id: 'YD-L07', title: 'Mandatory conditions cannot be replaced by optional coverage', enforcedInvariant: 'High optional condition coverage cannot override failed/missing mandatory defining condition.' },
  'YD-L08': { id: 'YD-L08', title: 'Shared mechanisms must not inflate configuration strength', enforcedInvariant: 'S09 clusters deduplicate named configurations sharing one planetary mechanism.' },
  'YD-L09': { id: 'YD-L09', title: 'Divisional reinforcement is not automatic cancellation', enforcedInvariant: 'D9/Vargottama support never auto-cancels D1 constraint or Dosha.' },
  'YD-L10': { id: 'YD-L10', title: 'Modifications remain target-specific and idempotent', enforcedInvariant: 'PML order keys prevent double-application across participant and configuration layers.' },
  'YD-L11': { id: 'YD-L11', title: 'Cancellation and compensation remain distinct', enforcedInvariant: 'I05 cancellation vs I06 independent compensation never receive identical classification.' },
  'YD-L12': { id: 'YD-L12', title: 'Original and residual conditions remain inspectable', enforcedInvariant: 'Pre-mitigation Original Dosha condition preserved alongside Residual condition.' },
  'YD-L13': { id: 'YD-L13', title: 'Support and constraint remain separate', enforcedInvariant: 'Q01 S/C/Net/Intensity/Overlap preserved cleanly without overall chart quality = Yoga - Dosha.' },
  'YD-L14': { id: 'YD-L14', title: 'Dependency concentration does not establish vulnerability', enforcedInvariant: 'SCC/DCI topology exposed without automatic weakness assignment.' },
  'YD-L15': { id: 'YD-L15', title: 'Configuration potency does not establish deliverability', enforcedInvariant: 'Functional deliverability strictly quarantined to K08.' },
  'YD-L16': { id: 'YD-L16', title: 'Natal measurements remain independent of temporal activation', enforcedInvariant: 'Dasha/Gochar events quarantined to K09 and never mutate natal YSI/DSI.' },
  'YD-L17': { id: 'YD-L17', title: 'Dependability is not magnitude', enforcedInvariant: '7-axis dependability never scales potency or severity.' },
  'YD-L18': { id: 'YD-L18', title: 'Incompatible measurements must not be aggregated or ranked together', enforcedInvariant: 'QM01–QM06 reject incompatible cross-family or cross-property aggregation/ranking.' },
  'YD-L19': { id: 'YD-L19', title: 'No unapproved production weights or thresholds', enforcedInvariant: 'canonicalCompositeYsi === null and canonicalCompositeDsi === null everywhere.' },
  'YD-L20': { id: 'YD-L20', title: 'Mathematical verification is not empirical predictive validation', enforcedInvariant: 'All outputs carry empiricalStatus: "not_validated".' },
});

export const Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY: Readonly<
  Record<Q05Q06AcceptanceCriterionId, Q05Q06GovernanceRuleSpec>
> = Object.freeze({
  'YD-A01': { id: 'YD-A01', title: 'Existing configuration intelligence reused', enforcedInvariant: 'Consumes K01–K07 and Q01–Q04 without duplicating graph/PML/qualification engines.' },
  'YD-A02': { id: 'YD-A02', title: 'Configuration coverage inventory available', enforcedInvariant: '7-bucket coverage inventory + explicit expansion register emitted.' },
  'YD-A03': { id: 'YD-A03', title: 'Q02-R01 resolved or explicitly blocked with verified reason', enforcedInvariant: 'K04 parashari_graha_drishti wired into K05 NB3 preserving indeterminate on missing aspect everywhere.' },
  'YD-A04': { id: 'YD-A04', title: 'Qualification and alternative pathways correctly represented', enforcedInvariant: '7 qualification states + separate provider vs local verification + pathwayMatches.' },
  'YD-A05': { id: 'YD-A05', title: 'Purity and condition coverage distinguished', enforcedInvariant: 'Condition coverage ratio separated from mandatory integrity and manifestation probability.' },
  'YD-A06': { id: 'YD-A06', title: 'Role-specific participant health correctly consumed', enforcedInvariant: '8 participant roles bound to Q02 5D vector + Q03/Q04 refs without averaging PHI/AHI/PAI.' },
  'YD-A07': { id: 'YD-A07', title: 'Nodal condition correctly handled', enforcedInvariant: 'Rahu/Ketu consume Q02 NCI profiles without fabricated Shadbala/BAV.' },
  'YD-A08': { id: 'YD-A08', title: 'Configuration potency and integrity independently represented', enforcedInvariant: 'Multidimensional potencyProfile kept separate from integrityProfile.' },
  'YD-A09': { id: 'YD-A09', title: 'Structural significance correctly consumes existing K06/Q04 intelligence', enforcedInvariant: 'Consumes S09/S03/Q04 without multiplying potency by authority.' },
  'YD-A10': { id: 'YD-A10', title: 'Foundational relevance correctly consumes Q03', enforcedInvariant: 'Qualified Ascendant/Lagnesh/H1/Kendra/Trikona links without feeding back into Q03.' },
  'YD-A11': { id: 'YD-A11', title: 'Configuration overlap and clusters correctly represented', enforcedInvariant: 'Named configurations grouped by S09/sharedMechanismId without count inflation.' },
  'YD-A12': { id: 'YD-A12', title: 'All seven YSI dimensions functional', enforcedInvariant: 'YS-D01..YS-D07 emitted cleanly.' },
  'YD-A13': { id: 'YD-A13', title: 'All seven DSI dimensions functional', enforcedInvariant: 'DS-D01..DS-D07 emitted cleanly.' },
  'YD-A14': { id: 'YD-A14', title: 'Original and residual conditions correctly preserved', enforcedInvariant: 'Pre-mitigation Original Dosha condition preserved separately from Residual condition.' },
  'YD-A15': { id: 'YD-A15', title: 'Reinforcement, mitigation, cancellation and compensation distinguished', enforcedInvariant: 'I03/I04/I05/I06/I07 cleanly separated across Yoga and Dosha profiles.' },
  'YD-A16': { id: 'YD-A16', title: 'No duplicate modification application', enforcedInvariant: 'Idempotent K05 order keys tracked across participant & configuration layers.' },
  'YD-A17': { id: 'YD-A17', title: 'Yoga–Dosha coexistence and conflict correctly represented', enforcedInvariant: 'Consumes K07 CIRs/competing pairs + Q01 S/C/Net/Intensity/Overlap without Chart = Yoga - Dosha.' },
  'YD-A18': { id: 'YD-A18', title: 'Q01 mathematical contracts preserved', enforcedInvariant: 'Q05_YSI_IMD & Q06_DSI_IMD registered in Q01/R08; QIR/QDR/Q01 invariants enforced.' },
  'YD-A19': { id: 'YD-A19', title: 'Experimental models executable without unapproved production composites', enforcedInvariant: 'Experimental YSI/DSI lab runs cleanly while canonical composites stay null.' },
  'YD-A20': { id: 'YD-A20', title: 'Compatible rankings and partial comparisons available', enforcedInvariant: 'QM01–QM06 rankings with ties, missing guards, and cross-family rejection.' },
  'YD-A21': { id: 'YD-A21', title: 'Evidence-specific dependability correctly represented', enforcedInvariant: '7-axis dependability + strict vs comprehensive views without tainting unaffected findings.' },
  'YD-A22': { id: 'YD-A22', title: 'Three-tier outputs and stable references available', enforcedInvariant: 'focused <= normalized <= expanded byte invariant + 20 backend projections.' },
  'YD-A23': { id: 'YD-A23', title: 'Administrative laboratory integration functional', enforcedInvariant: 'Admin API route & V2ChartEngineLaboratory Q05/Q06 tabs wired cleanly.' },
  'YD-A24': { id: 'YD-A24', title: 'Downstream interfaces documented', enforcedInvariant: 'resolveQ05Q06DownstreamConsumerView + docs/QUANTITATIVE_KERNEL_Q05_Q06.md complete.' },
  'YD-A25': { id: 'YD-A25', title: 'Real-chart verification successful', enforcedInvariant: 'Chris 4 AstroWay & FreeAstroAPI real fixtures including Jupiter NB1–NB4 verified.' },
  'YD-A26': { id: 'YD-A26', title: 'Essential synthetic scenarios verified', enforcedInvariant: 'All 25 §39 scenarios executed and verified.' },
  'YD-A27': { id: 'YD-A27', title: 'Determinism and upstream immutability preserved', enforcedInvariant: 'Repeat runs identical; K01–K07 & Q01–Q04 inputs untouched.' },
  'YD-A28': { id: 'YD-A28', title: 'Existing regression suites successful', enforcedInvariant: 'Q01–Q04, K05–K07, and V2 engine verification suites pass.' },
  'YD-A29': { id: 'YD-A29', title: 'TypeScript, production build and Worker dry-run successful', enforcedInvariant: 'npm run lint, npm run build, and wrangler deploy --dry-run pass.' },
  'YD-A30': { id: 'YD-A30', title: 'Requirements traceability, model approval register and carry-forward register updated', enforcedInvariant: 'RTM + Approval Register (YSI, DSI) + Carry-Forward Register (Q02-R01) updated.' },
});

let q05q06RegistriesInitialized = false;

export function ensureQ05Q06RegistriesRegistered(): {
  ysiImd: Readonly<IndexDefinition>;
  dsiImd: Readonly<IndexDefinition>;
} {
  if (!q05q06RegistriesInitialized) {
    validateQ01IndexDefinition(Q05_YSI_IMD);
    registerQ01IndexDefinition(Q05_YSI_IMD);
    validateQ01IndexDefinition(Q06_DSI_IMD);
    registerQ01IndexDefinition(Q06_DSI_IMD);
    q05q06RegistriesInitialized = true;
  }
  return {
    ysiImd: Q05_YSI_IMD,
    dsiImd: Q06_DSI_IMD,
  };
}

ensureQ05Q06RegistriesRegistered();
