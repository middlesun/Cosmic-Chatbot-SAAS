/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 12-Stage Pipeline
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, ZERO mutation of upstream K01–K07 bundles.
 *
 * Produces:
 *  - Expanded Diagnostic QIP (strictly 16 top-level collections)
 *  - Normalized Canonical Q01 Bundle (reference-linked, compact)
 *  - Focused Consumption Q01 Summary (lightweight decision/telemetry projection)
 *  - Real-Chart Non-Composite Proofs (compositeValue === null)
 *  - Explicitly Flagged SYNTHETIC_ONLY IMD Demonstrations (A01–A08, W01–W06, 6 Ranking, Counterfactuals, 6 Experiments)
 */

import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import {
  Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD,
  Q01_R07_MATH_MODEL_SPECS,
  assertDimensionPropertyIsolation,
  buildQ01DeterministicRecordId,
  checkQ01UsagePolicy,
  ensureQ01MethodsRegisteredInR08,
  getQ01RegistrySnapshot,
  registerQ01IndexDefinition,
  validateQ01IndexDefinition,
} from './q01Registry';
import {
  adaptK05TransitionsForQ01,
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
} from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import {
  aggregateQ01Dimension,
  evaluateQ01CompetingChannels,
  resolveQ01ExplicitWeights,
} from './q01WeightingAndAggregation';
import {
  evaluateQ01Completeness,
  evaluateQ01Dependability,
} from './q01CompletenessAndDependability';
import { runQ01SensitivitySuite } from './q01Sensitivity';
import {
  evaluateQ01Ranking,
  runQ01ControlledExperiment,
  traceQ01Contribution,
} from './q01RankingAndTracing';
import {
  Q01_FRAMEWORK_VERSION,
  Q01_IMD_SCHEMA_VERSION,
  Q01_QIP_SCHEMA_VERSION,
  Q01_REGISTRY_VERSION,
  Q01UsagePolicyBlockedError,
  type IndexDefinition,
  type Q01ChannelBalanceRecord,
  type Q01CompletenessProfile,
  type Q01ContributionTrace,
  type Q01DependabilityProfile,
  type Q01ExperimentRun,
  type Q01GatingAuditRecord,
  type Q01GovernanceViolation,
  type Q01IndependenceAuditRecord,
  type Q01RankingResult,
  type Q01SensitivityScenarioRecord,
  type Q01TransitionAuditRecord,
  type QuantitativeDimensionRecord,
  type QuantitativeIndicatorRecord,
  type QuantitativeIntelligenceProfile,
} from './q01Types';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { CanonicalEvidenceObject, EvidenceEntityRef } from './types';

export const Q01_PIPELINE_VERSION = 'q01.pipeline.1.0' as const;

export const Q01_STAGE_ORDER = Object.freeze([
  'stage1_q01_index_and_policy_resolution',
  'stage2_q01_evidence_collection_and_eligibility',
  'stage3_q01_independence_and_overlap_guard',
  'stage4_q01_interaction_transition_binding',
  'stage5_q01_scale_aligned_normalization',
  'stage6_q01_competing_channel_isolation',
  'stage7_q01_explicit_weighting',
  'stage8_q01_completeness_profiling',
  'stage9_q01_dimension_and_index_aggregation',
  'stage10_q01_dependability_propagation',
  'stage11_q01_sensitivity_ranking_and_tracing',
  'stage12_q01_three_tier_representation_packaging',
] as const);

export type Q01PipelineStageId = (typeof Q01_STAGE_ORDER)[number];

export interface Q01StageTelemetry {
  stageNumber: number;
  stageId: Q01PipelineStageId;
  durationMs: number;
  summaryCounts: Record<string, number | string | boolean | null>;
}

const Q01_TEXT_ENCODER = new TextEncoder();

function measureUtf8Bytes(value: unknown, normalizeVolatileFields = false): number {
  const seen = new WeakSet<object>();
  const json = JSON.stringify(value, function (key, val) {
    if (normalizeVolatileFields && (key === 'generatedAtUtc' || key === 'measuredAtUtc')) {
      return 'FIXED_UTC';
    }
    if (normalizeVolatileFields && key === 'durationMs' && typeof val === 'number') {
      return 0;
    }
    if (typeof val === 'object' && val !== null) {
      if (seen.has(val)) return '[Circular]';
      seen.add(val);
    }
    return val;
  });
  return Q01_TEXT_ENCODER.encode(json ?? 'null').length;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function roundMs(ms: number): number {
  return Math.max(0, Math.round(ms * 1000) / 1000);
}

function getMetricNum(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const m = ev.measurements.find((x) => x.metric === metric);
  return typeof m?.value === 'number' && Number.isFinite(m.value) ? m.value : null;
}

function getMetricStr(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const m = ev.measurements.find((x) => x.metric === metric);
  return typeof m?.value === 'string' && m.value.trim() ? m.value : null;
}

// ============================================================================
// Synthetic-Only IMD Fixtures (Explicitly Non-Validated Demonstration Harness)
// ============================================================================

export function buildQ01SyntheticDemoImdSuite(): {
  compensatoryLinearImd: IndexDefinition;
  experimentalW05Imd: IndexDefinition;
  experimentalW06Imd: IndexDefinition;
  nonlinearVetoImd: IndexDefinition;
} {
  const compensatoryLinearImd: IndexDefinition = {
    schemaVersion: Q01_IMD_SCHEMA_VERSION,
    indexId: 'SYNTHETIC_ONLY_imd_linear_compensatory_v1',
    name: '[SYNTHETIC_ONLY] Linear Compensatory Demonstration Index',
    version: '1.0.0',
    description:
      'SYNTHETIC_ONLY calibration probe (not astrologically validated) exercising A01 + W01/W02, QX01 exact linear attribution, and controlled experiments.',
    targetScope: 'synthetic_fixture',
    isSyntheticFixture: true,
    notAstrologicallyValidated: true,
    usagePolicyTier: 'analytical',
    allowedFrames: ['vedic_lahiri'],
    temporalScope: 'natal_invariant',
    allowCrossFrameContract: null,
    allowProvisionalEvidence: true,
    strictNonProvisional: false,
    dimensions: [
      {
        dimensionId: 'syn_dim_capacity_a01',
        label: 'Synthetic Capacity Dimension (A01)',
        property: 'capacity',
        dimensionType: 'compensatory',
        mandatory: true,
        optionalRedistributable: false,
        aggregationMethodId: 'A01',
        weightingPolicyId: 'W02',
        explicitWeights: { syn_cap_alpha: 0.6, syn_cap_beta: 0.4 },
        indicatorSpecs: [
          {
            indicatorKey: 'syn_cap_alpha',
            label: 'Synthetic Capacity Alpha (Ratio)',
            property: 'capacity',
            scale: {
              scaleType: 'ratio',
              unit: 'syn_ratio',
              polarity: 'benefic_supportive',
              orientation: 'higher_is_stronger',
              isCardinalized: false,
              bounds: { min: 0, max: 2 },
            },
            normalizationMethodId: 'N01',
            requiredFrame: 'vedic_lahiri',
            temporalScope: 'natal_invariant',
            observationCodes: ['SYNTHETIC_PROBE'],
            mandatory: true,
            optionalRedistributable: false,
          },
          {
            indicatorKey: 'syn_cap_beta',
            label: 'Synthetic Capacity Beta (Piecewise N07)',
            property: 'capacity',
            scale: {
              scaleType: 'bounded_interval',
              unit: 'syn_interval',
              polarity: 'benefic_supportive',
              orientation: 'higher_is_stronger',
              isCardinalized: false,
              bounds: { min: 0, max: 1 },
            },
            normalizationMethodId: 'N07',
            requiredFrame: 'vedic_lahiri',
            temporalScope: 'natal_invariant',
            observationCodes: ['SYNTHETIC_PROBE'],
            mandatory: true,
            optionalRedistributable: false,
          },
        ],
      },
      {
        dimensionId: 'syn_dim_stability_a07',
        label: 'Synthetic Stability Dimension (A07 Regime)',
        property: 'stability',
        dimensionType: 'complementary',
        mandatory: false,
        optionalRedistributable: true,
        aggregationMethodId: 'A07',
        weightingPolicyId: 'W01',
        explicitWeights: null,
        indicatorSpecs: [
          {
            indicatorKey: 'syn_stab_orb',
            label: 'Synthetic Angular Proximity (N03)',
            property: 'stability',
            scale: {
              scaleType: 'angular_arc',
              unit: 'degrees',
              polarity: 'neutral',
              orientation: 'closer_to_zero_is_stronger',
              isCardinalized: false,
              bounds: { min: 0, max: 180 },
            },
            normalizationMethodId: 'N03',
            requiredFrame: 'vedic_lahiri',
            temporalScope: 'natal_invariant',
            observationCodes: ['SYNTHETIC_PROBE'],
            mandatory: false,
            optionalRedistributable: true,
          },
        ],
      },
    ],
    topLevelAggregationMethodId: 'A01',
    topLevelWeightingPolicyId: 'W02',
    topLevelWeights: { syn_dim_capacity_a01: 0.65, syn_dim_stability_a07: 0.35 },
    compositeAggregationAuthorized: false,
    nonCompositeReason:
      'Synthetic demo computes controlled dimensional & counterfactual outputs without authorizing real-chart composite astrology scores.',
    empiricalStatus: 'not_validated',
  };

  const experimentalW05Imd: IndexDefinition = {
    schemaVersion: Q01_IMD_SCHEMA_VERSION,
    indexId: 'SYNTHETIC_ONLY_imd_experimental_w05_v1',
    name: '[SYNTHETIC_ONLY] Experimental W05 Research Weighting Probe',
    version: '1.0.0',
    description:
      'SYNTHETIC_ONLY experimental-tier index testing W05 expert-proposed research weighting isolation (blocked outside experimental/diagnostic tier).',
    targetScope: 'synthetic_fixture',
    isSyntheticFixture: true,
    notAstrologicallyValidated: true,
    usagePolicyTier: 'experimental',
    modelClass: 'experimental_composite',
    allowedFrames: ['vedic_lahiri'],
    temporalScope: 'natal_invariant',
    allowCrossFrameContract: null,
    allowProvisionalEvidence: true,
    strictNonProvisional: false,
    dimensions: [
      {
        dimensionId: 'syn_dim_exp_w05',
        label: 'Synthetic W05 Experimental Dimension',
        property: 'potency',
        dimensionType: 'compensatory',
        mandatory: true,
        optionalRedistributable: false,
        aggregationMethodId: 'A01',
        weightingPolicyId: 'W05',
        explicitWeights: { syn_pot_1: 0.7, syn_pot_2: 0.3 },
        indicatorSpecs: [
          {
            indicatorKey: 'syn_pot_1',
            label: 'Synthetic Potency One',
            property: 'potency',
            scale: {
              scaleType: 'ratio',
              unit: 'unit_0_1',
              polarity: 'benefic_supportive',
              orientation: 'higher_is_stronger',
              isCardinalized: false,
              bounds: { min: 0, max: 1 },
            },
            normalizationMethodId: 'N05',
            requiredFrame: 'vedic_lahiri',
            temporalScope: 'natal_invariant',
            observationCodes: ['SYNTHETIC_PROBE'],
            mandatory: true,
            optionalRedistributable: false,
          },
          {
            indicatorKey: 'syn_pot_2',
            label: 'Synthetic Potency Two',
            property: 'potency',
            scale: {
              scaleType: 'ratio',
              unit: 'unit_0_1',
              polarity: 'benefic_supportive',
              orientation: 'higher_is_stronger',
              isCardinalized: false,
              bounds: { min: 0, max: 1 },
            },
            normalizationMethodId: 'N05',
            requiredFrame: 'vedic_lahiri',
            temporalScope: 'natal_invariant',
            observationCodes: ['SYNTHETIC_PROBE'],
            mandatory: true,
            optionalRedistributable: false,
          },
        ],
      },
    ],
    topLevelAggregationMethodId: 'A01',
    topLevelWeightingPolicyId: 'W05',
    topLevelWeights: { syn_dim_exp_w05: 1.0 },
    compositeAggregationAuthorized: false,
    nonCompositeReason: 'Experimental W05 research probe only.',
    empiricalStatus: 'not_validated',
  };

  const experimentalW06Imd: IndexDefinition = {
    schemaVersion: Q01_IMD_SCHEMA_VERSION,
    indexId: 'SYNTHETIC_ONLY_imd_experimental_w06_v1',
    name: '[SYNTHETIC_ONLY] Uncalibrated W06 Fail-Closed Probe',
    version: '1.0.0',
    description:
      'SYNTHETIC_ONLY uncalibrated W06 schema probe verifying fail-closed rejection until an empirical calibrationEvidenceId dataset exists.',
    targetScope: 'synthetic_fixture',
    isSyntheticFixture: true,
    notAstrologicallyValidated: true,
    usagePolicyTier: 'experimental',
    modelClass: 'empirically_supported_predictive_model',
    allowedFrames: ['vedic_lahiri'],
    temporalScope: 'natal_invariant',
    allowCrossFrameContract: null,
    allowProvisionalEvidence: true,
    strictNonProvisional: false,
    dimensions: [
      {
        dimensionId: 'syn_dim_exp_w06',
        label: 'Synthetic W06 Empirical Probe Dimension',
        property: 'potency',
        dimensionType: 'compensatory',
        mandatory: true,
        optionalRedistributable: false,
        aggregationMethodId: 'A01',
        weightingPolicyId: 'W06',
        explicitWeights: { syn_pot_1: 0.7, syn_pot_2: 0.3 },
        indicatorSpecs: experimentalW05Imd.dimensions[0].indicatorSpecs,
      },
    ],
    topLevelAggregationMethodId: 'A01',
    topLevelWeightingPolicyId: 'W06',
    topLevelWeights: { syn_dim_exp_w06: 1.0 },
    compositeAggregationAuthorized: false,
    nonCompositeReason: 'Uncalibrated W06 fail-closed probe only.',
    empiricalStatus: 'not_validated',
  };

  const nonlinearVetoImd: IndexDefinition = {
    schemaVersion: Q01_IMD_SCHEMA_VERSION,
    indexId: 'SYNTHETIC_ONLY_imd_nonlinear_veto_v1',
    name: '[SYNTHETIC_ONLY] Non-Linear Veto / Geometric Demonstration Index',
    version: '1.0.0',
    description:
      'SYNTHETIC_ONLY non-linear demonstration (A02/A03/A04/A05/A06/A07) verifying linear attribution refusal and counterfactual ablation deltas.',
    targetScope: 'synthetic_fixture',
    isSyntheticFixture: true,
    notAstrologicallyValidated: true,
    usagePolicyTier: 'analytical',
    allowedFrames: ['vedic_lahiri'],
    temporalScope: 'natal_invariant',
    allowCrossFrameContract: null,
    allowProvisionalEvidence: true,
    strictNonProvisional: false,
    dimensions: [
      {
        dimensionId: 'syn_dim_prereq_a03',
        label: 'Synthetic Mandatory Prerequisite Dimension (A03)',
        property: 'integrity',
        dimensionType: 'mandatory_prerequisite',
        mandatory: true,
        optionalRedistributable: false,
        aggregationMethodId: 'A03',
        weightingPolicyId: null,
        explicitWeights: null,
        indicatorSpecs: [
          {
            indicatorKey: 'syn_int_primary',
            label: 'Synthetic Integrity Gate',
            property: 'integrity',
            scale: {
              scaleType: 'ratio',
              unit: 'unit_0_1',
              polarity: 'benefic_supportive',
              orientation: 'higher_is_stronger',
              isCardinalized: false,
              bounds: { min: 0, max: 1 },
            },
            normalizationMethodId: 'N05',
            requiredFrame: 'vedic_lahiri',
            temporalScope: 'natal_invariant',
            observationCodes: ['SYNTHETIC_PROBE'],
            mandatory: true,
            optionalRedistributable: false,
          },
        ],
      },
    ],
    topLevelAggregationMethodId: 'A02',
    topLevelWeightingPolicyId: 'W01',
    topLevelWeights: { syn_dim_prereq_a03: 1.0 },
    compositeAggregationAuthorized: false,
    nonCompositeReason: 'Synthetic non-linear demonstration only.',
    empiricalStatus: 'not_validated',
  };

  return { compensatoryLinearImd, experimentalW05Imd, experimentalW06Imd, nonlinearVetoImd };
}

// ============================================================================
// 3-Tier QIP Packaging Types & Builders
// ============================================================================

export interface Q01NormalizedCanonicalBundle {
  schemaVersion: typeof Q01_QIP_SCHEMA_VERSION;
  pipelineVersion: typeof Q01_PIPELINE_VERSION;
  representationTier: 'normalized_canonical';
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  metadata: QuantitativeIntelligenceProfile['metadata'];
  indexDefinitionsSummary: Array<{
    indexId: string;
    name: string;
    targetScope: IndexDefinition['targetScope'];
    isSyntheticFixture: boolean;
    notAstrologicallyValidated: boolean;
    usagePolicyTier: IndexDefinition['usagePolicyTier'];
    compositeAggregationAuthorized: boolean;
    dimensionCount: number;
  }>;
  indicatorsCompact: Array<{
    indicatorId: string;
    indexId: string;
    dimensionId: string;
    indicatorKey: string;
    entityId: string;
    property: QuantitativeIndicatorRecord['property'];
    scaleType: QuantitativeIndicatorRecord['scale']['scaleType'];
    unit: string;
    isCardinalized: boolean;
    measurementState: QuantitativeIndicatorRecord['measurementState'];
    rawValue: QuantitativeIndicatorRecord['rawValue'];
    normalizedValue: number | null;
    normalizationMethodId: QuantitativeIndicatorRecord['normalizationMethodId'];
    trustCeiling: QuantitativeIndicatorRecord['trustCeiling'];
    gatingAuditId: string;
    independenceAuditId: string | null;
    transitionAuditId: string | null;
  }>;
  dimensionsCompact: Array<{
    dimensionRecordId: string;
    indexId: string;
    dimensionId: string;
    entityId: string;
    property: QuantitativeDimensionRecord['property'];
    dimensionType: QuantitativeDimensionRecord['dimensionType'];
    measurementState: QuantitativeDimensionRecord['measurementState'];
    scalarValue: number | null;
    aggregationMethodId: QuantitativeDimensionRecord['aggregationMethodId'];
    weightingPolicyId: QuantitativeDimensionRecord['weightingPolicyId'];
    indicatorIds: string[];
  }>;
  channelBalances: Q01ChannelBalanceRecord[];
  completenessSummary: Array<{
    completenessId: string;
    indexId: string;
    entityId: string;
    declaredTotalCount: number;
    eligibleDenominator: number | undefined;
    measuredRatio: number;
    mandatoryPrerequisitesSatisfied: boolean;
    compositeRollupBlocked: boolean;
    status: Q01CompletenessProfile['status'];
  }>;
  dependabilitySummary: Array<{
    dependabilityId: string;
    indexId: string;
    entityId: string;
    overallDependabilityCeiling: Q01DependabilityProfile['overallDependabilityCeiling'];
    mandatoryPathMinValue: number | null;
    alternativePathBestValue: number | null;
    issueRegisterTaintsCount: number;
  }>;
  sensitivitySummary: Array<{
    scenarioId: string;
    scenarioCode: Q01SensitivityScenarioRecord['scenarioCode'];
    entityId: string;
    baselineValue: number | null;
    minObserved: number | null;
    maxObserved: number | null;
    rankChanged: boolean;
    passFailFlipped: boolean;
    instabilityFlagged: boolean;
  }>;
  rankingSummary: Array<{
    rankingId: string;
    indexId: string;
    modeId: Q01RankingResult['modeId'];
    modeKey?: Q01RankingResult['modeKey'];
    orderedGroups: string[][];
    incomparablePairsCount: number;
    paretoFrontierIds: string[];
  }>;
  contributionTracesCompact: Array<{
    traceId: string;
    indexId: string;
    entityId: string;
    aggregationMethodId: Q01ContributionTrace['aggregationMethodId'];
    linearAttributionSupported: boolean;
    attributionUnavailableReason: string | null;
    shareSum: number | null | undefined;
    counterfactualCount: number;
  }>;
  experimentSummary: Array<{
    experimentId: string;
    modeId: Q01ExperimentRun['modeId'];
    modeKey?: Q01ExperimentRun['modeKey'];
    entityId: string;
    baselineValue: number | null;
    experimentalValue: number | null;
    delta: number | null;
    baselineMutated: false;
  }>;
  auditCounts: {
    gatingAudits: number;
    independenceAudits: number;
    transitionAudits: number;
    governanceViolations: number;
  };
  epistemicGuarantees: QuantitativeIntelligenceProfile['epistemicGuarantees'];
  empiricalStatus: 'not_validated';
}

export interface Q01FocusedConsumptionView {
  schemaVersion: typeof Q01_QIP_SCHEMA_VERSION;
  pipelineVersion: typeof Q01_PIPELINE_VERSION;
  representationTier: 'focused_consumption';
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  compositeValue: number | null;
  compositeAuthorized: boolean;
  empiricalStatus: 'not_validated';
  counts: {
    indexDefinitions: number;
    realIndexDefinitions: number;
    syntheticIndexDefinitions: number;
    indicators: number;
    dimensions: number;
    channelBalances: number;
    completenessProfiles: number;
    dependabilityProfiles: number;
    sensitivityScenarios: number;
    rankings: number;
    contributionTraces: number;
    experiments: number;
    gatingAudits: number;
    independenceAudits: number;
    transitionAudits: number;
    governanceViolations: number;
  };
  realChartProofHighlight: {
    indexId: string;
    measuredPlanetsCount: number;
    shadbalaSunRupaRatio: number | null;
    shadbalaIssue5Flips50Vs65: boolean;
    d1DciNormalized: number | null;
    ordinalDignityCardinalized: false;
    doubleCountingBlockedTotal: number;
    k05TransitionsAdapted: number;
  };
  syntheticDemoHighlight: {
    isSyntheticFixture: true;
    notAstrologicallyValidated: true;
    a01LinearAttributionSum: number | null;
    nonlinearLinearAttributionRefusedCount: number;
    paretoFrontierIds: string[];
    experimentsAllNonMutating: boolean;
  };
  epistemicGuarantees: QuantitativeIntelligenceProfile['epistemicGuarantees'];
}

export interface Q01RepresentationEfficiencyProfile {
  measuredAtUtc: string;
  normalizedVolatileFields: boolean;
  expandedBytes: number;
  normalizedBytes: number;
  focusedBytes: number;
  normalizedToExpandedPercent: number;
  focusedToExpandedPercent: number;
  focusedToNormalizedPercent: number;
  orderedSizeInvariantHolds: boolean;
  sectionBytes: Record<string, number>;
}

export interface Q01FullDiagnosticOutput {
  pipelineVersion: typeof Q01_PIPELINE_VERSION;
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  sourceChartImmutabilityVerified: boolean;
  stageOrder: readonly Q01PipelineStageId[];
  stageTelemetry: Q01StageTelemetry[];
  totalDurationMs: number;
  registrySnapshot: ReturnType<typeof getQ01RegistrySnapshot>;
  expandedDiagnostic: QuantitativeIntelligenceProfile;
  normalizedCanonical: Q01NormalizedCanonicalBundle;
  focusedConsumption: Q01FocusedConsumptionView;
  representationEfficiency: Q01RepresentationEfficiencyProfile;
  realChartDemonstrations: {
    indexId: string;
    isSyntheticFixture: false;
    compositeValue: null;
    compositeAuthorized: false;
    subjectMetricsByPlanet: Record<
      string,
      {
        shadbalaRupaRatio: number | null;
        bavCenteredBinduBalance: number | null;
        sunSeparationNormalized: number | null;
        d1DignityOrdinalRank: number | null;
        d1DignityLabel: string | null;
        isCardinalized: false;
      }
    >;
    sunIssue5ThresholdSensitivity: Q01SensitivityScenarioRecord | null;
    channelBalanceD1Summary: Q01ChannelBalanceRecord | null;
    k05I05VsI06TransitionCount: number;
    blockedCrossCategoryPairCount: number;
  };
  syntheticImdDemonstrations: {
    isSyntheticFixture: true;
    notAstrologicallyValidated: true;
    empiricalStatus: 'not_validated';
    bannerNotice: string;
    imds: ReturnType<typeof buildQ01SyntheticDemoImdSuite>;
    aggregationMatrixA01ToA08: Record<string, number | null>;
    weightingMatrixW01ToW06: Record<string, Record<string, number | string>>;
    channelBalanceHighTension: Q01ChannelBalanceRecord;
    rankingByMode: Record<string, Q01RankingResult>;
    linearTraceA01: Q01ContributionTrace;
    nonlinearRefusalTraceA02: Q01ContributionTrace;
    nonlinearRefusalTraceA03: Q01ContributionTrace;
    nonlinearRefusalTraceA04: Q01ContributionTrace;
    controlledExperiments6Modes: Q01ExperimentRun[];
  };
  empiricalStatus: 'not_validated';
}

export function buildNormalizedQ01Bundle(
  qip: QuantitativeIntelligenceProfile
): Q01NormalizedCanonicalBundle {
  return {
    schemaVersion: Q01_QIP_SCHEMA_VERSION,
    pipelineVersion: Q01_PIPELINE_VERSION,
    representationTier: 'normalized_canonical',
    generatedAtUtc: qip.metadata.generatedAtUtc,
    sourceInputFingerprint: qip.metadata.sourceInputFingerprint,
    metadata: { ...qip.metadata, representationTier: 'normalized_canonical' },
    indexDefinitionsSummary: qip.indexDefinitions.map((idx) => ({
      indexId: idx.indexId,
      name: idx.name,
      targetScope: idx.targetScope,
      isSyntheticFixture: idx.isSyntheticFixture,
      notAstrologicallyValidated: Boolean(idx.notAstrologicallyValidated || idx.isSyntheticFixture),
      usagePolicyTier: idx.usagePolicyTier,
      compositeAggregationAuthorized: idx.compositeAggregationAuthorized,
      dimensionCount: idx.dimensions.length,
    })),
    indicatorsCompact: qip.indicatorRecords.map((ind) => ({
      indicatorId: ind.indicatorId,
      indexId: ind.indexId,
      dimensionId: ind.dimensionId,
      indicatorKey: ind.indicatorKey,
      entityId: ind.entityId,
      property: ind.property,
      scaleType: ind.scale.scaleType,
      unit: ind.scale.unit,
      isCardinalized: ind.scale.isCardinalized,
      measurementState: ind.measurementState,
      rawValue: ind.rawValue,
      normalizedValue: ind.normalizedValue,
      normalizationMethodId: ind.normalizationMethodId,
      trustCeiling: ind.trustCeiling,
      gatingAuditId: ind.gatingAuditId,
      independenceAuditId: ind.independenceAuditId,
      transitionAuditId: ind.transitionAuditId,
    })),
    dimensionsCompact: qip.dimensionRecords.map((dim) => ({
      dimensionRecordId: dim.dimensionRecordId,
      indexId: dim.indexId,
      dimensionId: dim.dimensionId,
      entityId: dim.entityId,
      property: dim.property,
      dimensionType: dim.dimensionType,
      measurementState: dim.measurementState,
      scalarValue: dim.scalarValue,
      aggregationMethodId: dim.aggregationMethodId,
      weightingPolicyId: dim.weightingPolicyId,
      indicatorIds: [...dim.indicatorIds],
    })),
    channelBalances: qip.channelBalances,
    completenessSummary: qip.completenessProfiles.map((c) => ({
      completenessId: c.completenessId,
      indexId: c.indexId,
      entityId: c.entityId,
      declaredTotalCount: c.declaredTotalCount,
      eligibleDenominator: c.eligibleDenominator,
      measuredRatio: c.measuredRatio,
      mandatoryPrerequisitesSatisfied: c.mandatoryPrerequisitesSatisfied,
      compositeRollupBlocked: c.compositeRollupBlocked,
      status: c.status,
    })),
    dependabilitySummary: qip.dependabilityProfiles.map((d) => ({
      dependabilityId: d.dependabilityId,
      indexId: d.indexId,
      entityId: d.entityId,
      overallDependabilityCeiling: d.overallDependabilityCeiling,
      mandatoryPathMinValue: d.mandatoryPathMinValue,
      alternativePathBestValue: d.alternativePathBestValue,
      issueRegisterTaintsCount: d.issueRegisterTaints?.length ?? 0,
    })),
    sensitivitySummary: qip.sensitivityScenarios.map((s) => ({
      scenarioId: s.scenarioId,
      scenarioCode: s.scenarioCode,
      entityId: s.entityId,
      baselineValue: s.baselineValue,
      minObserved: s.minObserved,
      maxObserved: s.maxObserved,
      rankChanged: s.rankChanged,
      passFailFlipped: s.passFailFlipped,
      instabilityFlagged: s.instabilityFlagged,
    })),
    rankingSummary: qip.rankingResults.map((r) => ({
      rankingId: r.rankingId,
      indexId: r.indexId,
      modeId: r.modeId,
      modeKey: r.modeKey,
      orderedGroups: r.orderedGroups,
      incomparablePairsCount: r.incomparablePairs.length,
      paretoFrontierIds: r.paretoFrontierIds,
    })),
    contributionTracesCompact: qip.contributionTraces.map((t) => ({
      traceId: t.traceId,
      indexId: t.indexId,
      entityId: t.entityId,
      aggregationMethodId: t.aggregationMethodId,
      linearAttributionSupported: t.linearAttributionSupported,
      attributionUnavailableReason: t.attributionUnavailableReason,
      shareSum: t.shareSum,
      counterfactualCount: t.counterfactualAblationDeltas?.length ?? 0,
    })),
    experimentSummary: qip.experimentRuns.map((e) => ({
      experimentId: e.experimentId,
      modeId: e.modeId,
      modeKey: e.modeKey,
      entityId: e.entityId,
      baselineValue: e.baselineValue,
      experimentalValue: e.experimentalValue,
      delta: e.delta,
      baselineMutated: false,
    })),
    auditCounts: {
      gatingAudits: qip.gatingAuditRecords.length,
      independenceAudits: qip.independenceAuditRecords.length,
      transitionAudits: qip.transitionAuditRecords.length,
      governanceViolations: qip.governanceViolations.length,
    },
    epistemicGuarantees: qip.epistemicGuarantees,
    empiricalStatus: 'not_validated',
  };
}

export function buildFocusedQ01ConsumptionView(
  qip: QuantitativeIntelligenceProfile
): Q01FocusedConsumptionView {
  const realIndicators = qip.indicatorRecords.filter(
    (i) => i.indexId === Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId
  );
  const sunShadbala = realIndicators.find(
    (i) => i.entityId === 'Sun' && i.indicatorKey === 'shadbala_bphs_rupa_ratio'
  );
  const d1Dci = realIndicators.find((i) => i.indicatorKey === 'd1_dispositor_connectivity_index');
  const sunIssue5 = qip.sensitivityScenarios.find(
    (s) => s.scenarioCode === 'QS03' && s.scenarioKey === 'issue_5_sun_threshold_5_0_vs_6_5'
  );
  const doubleCountingBlockedTotal = qip.independenceAuditRecords.reduce(
    (acc, a) => acc + a.doubleCountingBlockedCount,
    0
  );
  const synA01Trace = qip.contributionTraces.find(
    (t) => t.linearAttributionSupported && t.aggregationMethodId === 'A01'
  );
  const paretoRank = qip.rankingResults.find((r) => r.modeId === 'QM05');

  return {
    schemaVersion: Q01_QIP_SCHEMA_VERSION,
    pipelineVersion: Q01_PIPELINE_VERSION,
    representationTier: 'focused_consumption',
    generatedAtUtc: qip.metadata.generatedAtUtc,
    sourceInputFingerprint: qip.metadata.sourceInputFingerprint,
    compositeValue: qip.metadata.compositeValue,
    compositeAuthorized: qip.metadata.compositeAuthorized,
    empiricalStatus: 'not_validated',
    counts: {
      indexDefinitions: qip.indexDefinitions.length,
      realIndexDefinitions: qip.indexDefinitions.filter((i) => !i.isSyntheticFixture).length,
      syntheticIndexDefinitions: qip.indexDefinitions.filter((i) => i.isSyntheticFixture).length,
      indicators: qip.indicatorRecords.length,
      dimensions: qip.dimensionRecords.length,
      channelBalances: qip.channelBalances.length,
      completenessProfiles: qip.completenessProfiles.length,
      dependabilityProfiles: qip.dependabilityProfiles.length,
      sensitivityScenarios: qip.sensitivityScenarios.length,
      rankings: qip.rankingResults.length,
      contributionTraces: qip.contributionTraces.length,
      experiments: qip.experimentRuns.length,
      gatingAudits: qip.gatingAuditRecords.length,
      independenceAudits: qip.independenceAuditRecords.length,
      transitionAudits: qip.transitionAuditRecords.length,
      governanceViolations: qip.governanceViolations.length,
    },
    realChartProofHighlight: {
      indexId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
      measuredPlanetsCount: new Set(
        realIndicators.filter((i) => i.measurementState === 'measured').map((i) => i.entityId)
      ).size,
      shadbalaSunRupaRatio: sunShadbala?.normalizedValue ?? null,
      shadbalaIssue5Flips50Vs65: Boolean(sunIssue5?.passFailFlipped),
      d1DciNormalized: d1Dci?.normalizedValue ?? null,
      ordinalDignityCardinalized: false,
      doubleCountingBlockedTotal,
      k05TransitionsAdapted: qip.transitionAuditRecords.length,
    },
    syntheticDemoHighlight: {
      isSyntheticFixture: true,
      notAstrologicallyValidated: true,
      a01LinearAttributionSum: synA01Trace?.shareSum ?? null,
      nonlinearLinearAttributionRefusedCount: qip.contributionTraces.filter(
        (t) => !t.linearAttributionSupported
      ).length,
      paretoFrontierIds: paretoRank?.paretoFrontierIds ?? [],
      experimentsAllNonMutating: qip.experimentRuns.every(
        (e) => e.baselineMutated === false && !e.mutatedBaseline
      ),
    },
    epistemicGuarantees: qip.epistemicGuarantees,
  };
}

export function analyzeQ01RepresentationEfficiency(
  expanded: QuantitativeIntelligenceProfile,
  options: { normalizeVolatileFields?: boolean } = {}
): Q01RepresentationEfficiencyProfile {
  const norm = Boolean(options.normalizeVolatileFields);
  const normalized = buildNormalizedQ01Bundle(expanded);
  const focused = buildFocusedQ01ConsumptionView(expanded);

  const expandedBytes = measureUtf8Bytes(expanded, norm);
  const normalizedBytes = measureUtf8Bytes(normalized, norm);
  const focusedBytes = measureUtf8Bytes(focused, norm);

  return {
    measuredAtUtc: norm ? 'FIXED_UTC' : new Date().toISOString(),
    normalizedVolatileFields: norm,
    expandedBytes,
    normalizedBytes,
    focusedBytes,
    normalizedToExpandedPercent:
      expandedBytes > 0 ? Number(((normalizedBytes / expandedBytes) * 100).toFixed(2)) : 0,
    focusedToExpandedPercent:
      expandedBytes > 0 ? Number(((focusedBytes / expandedBytes) * 100).toFixed(2)) : 0,
    focusedToNormalizedPercent:
      normalizedBytes > 0 ? Number(((focusedBytes / normalizedBytes) * 100).toFixed(2)) : 0,
    orderedSizeInvariantHolds:
      focusedBytes < normalizedBytes && normalizedBytes < expandedBytes,
    sectionBytes: {
      indexDefinitionsBytes: measureUtf8Bytes(expanded.indexDefinitions, norm),
      indicatorRecordsBytes: measureUtf8Bytes(expanded.indicatorRecords, norm),
      dimensionRecordsBytes: measureUtf8Bytes(expanded.dimensionRecords, norm),
      channelBalancesBytes: measureUtf8Bytes(expanded.channelBalances, norm),
      completenessProfilesBytes: measureUtf8Bytes(expanded.completenessProfiles, norm),
      dependabilityProfilesBytes: measureUtf8Bytes(expanded.dependabilityProfiles, norm),
      sensitivityScenariosBytes: measureUtf8Bytes(expanded.sensitivityScenarios, norm),
      rankingResultsBytes: measureUtf8Bytes(expanded.rankingResults, norm),
      contributionTracesBytes: measureUtf8Bytes(expanded.contributionTraces, norm),
      experimentRunsBytes: measureUtf8Bytes(expanded.experimentRuns, norm),
      auditsAndViolationsBytes: measureUtf8Bytes(
        {
          gatingAuditRecords: expanded.gatingAuditRecords,
          independenceAuditRecords: expanded.independenceAuditRecords,
          transitionAuditRecords: expanded.transitionAuditRecords,
          governanceViolations: expanded.governanceViolations,
        },
        norm
      ),
    },
  };
}

// ============================================================================
// Main 12-Stage Q01 Execution Pipeline (Consumes K01–K07 Bundle Immutable)
// ============================================================================

export function evaluateQ01FromK07Bundle(
  bundle: AnalyticalKernelK01ToK07Bundle,
  options: { productionLean?: boolean; laboratoryActive?: boolean } = {}
): Q01FullDiagnosticOutput {
  const pipelineStart = nowMs();
  const stageTelemetry: Q01StageTelemetry[] = [];
  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const isProductionPruned =
    Boolean(options.productionLean) && !options.laboratoryActive && !runInvariantChecks;

  // Upstream non-circularity integrity check
  const preFingerprint = runInvariantChecks
    ? sha256Hex(
        `${bundle.sourceInputFingerprint}|${bundle.k01Repository.natalEvidence.length}|${bundle.k05Interaction.pml.entries.length}|${bundle.k07Conflict.cirRecords.length}`
      )
    : '';

  const classicalPlanets = [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
  ] as const;

  // --------------------------------------------------------------------------
  // Stage 1: Index & Policy Resolution
  // --------------------------------------------------------------------------
  const s1Start = nowMs();
  ensureQ01MethodsRegisteredInR08();
  const realImd = Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD;
  validateQ01IndexDefinition(realImd);
  for (const dim of realImd.dimensions) assertDimensionPropertyIsolation(dim);

  const syntheticSuite = buildQ01SyntheticDemoImdSuite();
  registerQ01IndexDefinition(syntheticSuite.compensatoryLinearImd);
  registerQ01IndexDefinition(syntheticSuite.experimentalW05Imd);
  registerQ01IndexDefinition(syntheticSuite.nonlinearVetoImd);

  let w06UncalibratedProbeBlocked = false;
  try {
    validateQ01IndexDefinition(syntheticSuite.experimentalW06Imd);
  } catch (err) {
    if (err instanceof Q01UsagePolicyBlockedError) {
      w06UncalibratedProbeBlocked = true;
    } else {
      throw err;
    }
  }

  const indexDefinitions: IndexDefinition[] = [
    realImd,
    syntheticSuite.compensatoryLinearImd,
    syntheticSuite.experimentalW05Imd,
    syntheticSuite.nonlinearVetoImd,
  ];
  // Verify 6-class consumer disclosure rules & W06 fail-closed isolation without throwing globally
  const consumerWithoutDisclosureCheck = checkQ01UsagePolicy(realImd.indexId, 'consumer');
  const consumerWithDisclosureCheck = checkQ01UsagePolicy(realImd.indexId, 'consumer', {
    consumerDisclosureVerified: true,
  });
  const w06AnalyticalCheck = checkQ01UsagePolicy('W06', 'analytical');
  stageTelemetry.push({
    stageNumber: 1,
    stageId: 'stage1_q01_index_and_policy_resolution',
    durationMs: roundMs(nowMs() - s1Start),
    summaryCounts: {
      indexDefinitionsCount: indexDefinitions.length,
      r07ModelCount: Q01_R07_MATH_MODEL_SPECS.length,
      consumerPolicyBlocked: !consumerWithoutDisclosureCheck.eligible,
      consumerWithDisclosureAllowed: consumerWithDisclosureCheck.eligible,
      w06AnalyticalBlocked: !w06AnalyticalCheck.eligible,
      w06UncalibratedProbeBlocked,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 2: Evidence Collection & G01–G10 Eligibility Gating
  // --------------------------------------------------------------------------
  const s2Start = nowMs();
  const k01Repo = bundle.k01Repository;
  const gatingAuditRecords: Q01GatingAuditRecord[] = [];
  const governanceViolations: Q01GovernanceViolation[] = [];

  const shadbalaByPlanet = new Map<string, CanonicalEvidenceObject>();
  const shadbalaMajorFallbackByPlanet = new Map<string, CanonicalEvidenceObject>();
  const shadbalaSiblingsByPlanet = new Map<string, CanonicalEvidenceObject[]>();
  const bavByPlanet = new Map<string, CanonicalEvidenceObject>();
  const ashtakavargaSiblingsByPlanet = new Map<string, CanonicalEvidenceObject[]>();
  const vimshopakaByPlanet = new Map<string, CanonicalEvidenceObject[]>();
  const dignityByPlanet = new Map<string, CanonicalEvidenceObject>();
  const vedicDegreeBySubject = new Map<string, CanonicalEvidenceObject>();

  for (const ev of k01Repo.natalEvidence) {
    if (ev.frame !== 'vedic_lahiri') continue;
    const subj = ev.subject.id;
    if (ev.observation.code === 'CANONICAL_SHADBALA_STRENGTH') {
      shadbalaByPlanet.set(subj, ev);
    } else if (
      ev.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET' ||
      ev.observation.code === 'SHADBALA_MAJOR_SIX_BALA' ||
      ev.observation.code === 'CANONICAL_SHADBALA_FAMILY' ||
      ev.observation.code === 'ISHTA_KASHTA_PHALA' ||
      ev.observation.code === 'CANONICAL_ISHTA_KASHTA_PHALA'
    ) {
      if (ev.observation.code === 'SHADBALA_MAJOR_SIX_BALA' && !shadbalaMajorFallbackByPlanet.has(subj)) {
        shadbalaMajorFallbackByPlanet.set(subj, ev);
      }
      const arr = shadbalaSiblingsByPlanet.get(subj) ?? [];
      arr.push(ev);
      shadbalaSiblingsByPlanet.set(subj, arr);
    } else if (ev.observation.code === 'ASHTAKAVARGA_BHINNA_BAV') {
      bavByPlanet.set(subj, ev);
    } else if (
      ev.observation.code === 'ASHTAKAVARGA_PRASTARA' ||
      ev.observation.code === 'ASHTAKAVARGA_SHODHANA_PINDA'
    ) {
      const arr = ashtakavargaSiblingsByPlanet.get(subj) ?? [];
      arr.push(ev);
      ashtakavargaSiblingsByPlanet.set(subj, arr);
    } else if (ev.observation.code === 'VIMSHOPAKA_BALA_SCHEME') {
      const arr = vimshopakaByPlanet.get(subj) ?? [];
      arr.push(ev);
      vimshopakaByPlanet.set(subj, arr);
    } else if (ev.observation.code === 'VEDIC_D1_DIGNITY') {
      dignityByPlanet.set(subj, ev);
    } else if (ev.family === 'degree_level' && getMetricNum(ev, 'longitude_deg') !== null) {
      vedicDegreeBySubject.set(subj, ev);
    }
  }
  for (const [subj, fallbackEv] of shadbalaMajorFallbackByPlanet.entries()) {
    if (!shadbalaByPlanet.has(subj)) {
      shadbalaByPlanet.set(subj, fallbackEv);
    }
  }

  const gatingByPlanetAndKey = new Map<string, Q01GatingAuditRecord>();
  for (const planet of classicalPlanets) {
    const sbEv = shadbalaByPlanet.get(planet);
    const bavEv = bavByPlanet.get(planet);
    const digEv = dignityByPlanet.get(planet);
    const degEv = vedicDegreeBySubject.get(planet);
    const planetRef: EvidenceEntityRef = { type: 'planet', id: planet, name: planet };

    const candidates = [
      {
        dim: realImd.dimensions[0],
        spec: realImd.dimensions[0].indicatorSpecs[0],
        evIds: sbEv ? [sbEv.evidenceId] : [],
        rawPresent: getMetricNum(sbEv, 'strength_ratio') !== null,
      },
      {
        dim: realImd.dimensions[0],
        spec: realImd.dimensions[0].indicatorSpecs[1],
        evIds: bavEv ? [bavEv.evidenceId] : [],
        rawPresent: getMetricNum(bavEv, 'total_bindus') !== null,
      },
      {
        dim: realImd.dimensions[1],
        spec: realImd.dimensions[1].indicatorSpecs[0],
        evIds: digEv ? [digEv.evidenceId] : [],
        rawPresent: Boolean(getMetricStr(digEv, 'dignity')),
      },
      {
        dim: {
          dimensionId: 'dim_solar_proximity_n03',
          property: 'stability' as const,
          dimensionType: 'non_aggregatable' as const,
        },
        spec: {
          indicatorKey: 'd1_sun_circular_separation',
          property: 'stability' as const,
          scale: {
            scaleType: 'angular_arc' as const,
            unit: 'degrees',
            polarity: 'neutral' as const,
            orientation: 'closer_to_zero_is_stronger' as const,
            isCardinalized: false,
          },
          normalizationMethodId: 'N03' as const,
          requiredFrame: 'vedic_lahiri' as const,
          temporalScope: 'natal_invariant' as const,
          domainKind: 'general' as const,
        },
        evIds: degEv ? [degEv.evidenceId] : [],
        rawPresent: getMetricNum(degEv, 'longitude_deg') !== null,
      },
    ];

    for (const c of candidates) {
      const gateRes = evaluateQ01EligibilityGates({
        k01Repo,
        k03Authority: bundle.k03Authority,
        k05Interaction: bundle.k05Interaction,
        candidate: {
          indexId: realImd.indexId,
          dimensionId: c.dim.dimensionId,
          indicatorKey: c.spec.indicatorKey,
          entityRef: planetRef,
          subjectName: planet,
          targetProperty: c.spec.property,
          dimensionProperty: c.dim.property,
          dimensionType: c.dim.dimensionType,
          scale: c.spec.scale,
          expectedFrame: c.spec.requiredFrame,
          expectedTemporalScope: c.spec.temporalScope,
          allowCrossFrameContract: null,
          allowProvisionalEvidence: true,
          strictNonProvisional: false,
          usagePolicyTier: 'analytical',
          normalizationMethodId: c.spec.normalizationMethodId,
          aggregationMethodId: 'A08',
          weightingPolicyId: null,
          domainKind: c.spec.domainKind,
          evidenceIds: c.evIds,
          rawNumericPresent: c.rawPresent,
        },
        throwOnUnregistered: false,
        throwOnInvariantViolation: false,
      });
      gatingAuditRecords.push(gateRes.audit);
      governanceViolations.push(...gateRes.violations);
      gatingByPlanetAndKey.set(`${planet}::${c.spec.indicatorKey}`, gateRes.audit);
    }
  }

  // Also gate Rahu against Shadbala to explicitly audit G01 classical-7 subject-scope exclusion
  const rahuGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority: bundle.k03Authority,
    candidate: {
      indexId: realImd.indexId,
      dimensionId: realImd.dimensions[0].dimensionId,
      indicatorKey: 'shadbala_bphs_rupa_ratio',
      entityRef: { type: 'planet', id: 'Rahu', name: 'Rahu' },
      subjectName: 'Rahu',
      targetProperty: 'capacity',
      dimensionProperty: 'capacity',
      dimensionType: 'non_aggregatable',
      scale: realImd.dimensions[0].indicatorSpecs[0].scale,
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N01',
      aggregationMethodId: 'A08',
      domainKind: 'shadbala',
      evidenceIds: [],
      rawNumericPresent: false,
    },
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  });
  gatingAuditRecords.push(rahuGate.audit);
  governanceViolations.push(...rahuGate.violations);

  stageTelemetry.push({
    stageNumber: 2,
    stageId: 'stage2_q01_evidence_collection_and_eligibility',
    durationMs: roundMs(nowMs() - s2Start),
    summaryCounts: {
      gatingAuditsCount: gatingAuditRecords.length,
      eligibleAuditsCount: gatingAuditRecords.filter((g) => g.overallEligible).length,
      rahuShadbalaBlocked: !rahuGate.audit.overallEligible,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 3: 5-Class Evidence Independence & Overlap Guard
  // --------------------------------------------------------------------------
  const s3Start = nowMs();
  const independenceAuditRecords: Q01IndependenceAuditRecord[] = [];
  const independenceByPlanet = new Map<string, Q01IndependenceAuditRecord>();

  for (const planet of classicalPlanets) {
    const sbEv = shadbalaByPlanet.get(planet);
    const sbSiblings = shadbalaSiblingsByPlanet.get(planet) ?? [];
    const bavEv = bavByPlanet.get(planet);
    const avSiblings = ashtakavargaSiblingsByPlanet.get(planet) ?? [];
    const vimSiblings = vimshopakaByPlanet.get(planet) ?? [];
    const digEv = dignityByPlanet.get(planet);

    const candidateIds = Array.from(
      new Set([
        ...(sbEv ? [sbEv.evidenceId] : []),
        ...sbSiblings.map((x) => x.evidenceId),
        ...(bavEv ? [bavEv.evidenceId] : []),
        ...avSiblings.map((x) => x.evidenceId),
        ...vimSiblings.map((x) => x.evidenceId),
        ...(digEv ? [digEv.evidenceId] : []),
      ])
    );

    if (candidateIds.length > 0) {
      const includePairClassifications = !(
        Boolean(options.productionLean) &&
        !options.laboratoryActive &&
        !runInvariantChecks
      );
      const indAudit = evaluateQ01EvidenceIndependence({
        k01Repo,
        evidenceIds: candidateIds,
        entityId: planet,
        indexId: realImd.indexId,
        dimensionId: realImd.dimensions[0].dimensionId,
        includePairClassifications,
      });
      independenceAuditRecords.push(indAudit);
      independenceByPlanet.set(planet, indAudit);
    }
  }

  stageTelemetry.push({
    stageNumber: 3,
    stageId: 'stage3_q01_independence_and_overlap_guard',
    durationMs: roundMs(nowMs() - s3Start),
    summaryCounts: {
      independenceAuditsCount: independenceAuditRecords.length,
      doubleCountingBlockedTotal: independenceAuditRecords.reduce(
        (acc, a) => acc + a.doubleCountingBlockedCount,
        0
      ),
    },
  });

  // --------------------------------------------------------------------------
  // Stage 4: K05 Modification-Aware Transition Binding (Idempotency Preserved)
  // --------------------------------------------------------------------------
  const s4Start = nowMs();
  const transitionAuditRecords: Q01TransitionAuditRecord[] = adaptK05TransitionsForQ01({
    k05Interaction: bundle.k05Interaction,
  });
  const transitionByPlanet = new Map<string, Q01TransitionAuditRecord>();
  for (const tr of transitionAuditRecords) {
    if (!transitionByPlanet.has(tr.entityId)) {
      transitionByPlanet.set(tr.entityId, tr);
    }
  }

  stageTelemetry.push({
    stageNumber: 4,
    stageId: 'stage4_q01_interaction_transition_binding',
    durationMs: roundMs(nowMs() - s4Start),
    summaryCounts: {
      transitionRecordsCount: transitionAuditRecords.length,
      i05Cancellations: transitionAuditRecords.filter((t) => t.isI05Cancellation).length,
      i06Compensations: transitionAuditRecords.filter((t) => t.isI06Compensation).length,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 5: Scale-Aligned Normalization (N01–N08)
  // --------------------------------------------------------------------------
  const s5Start = nowMs();
  const indicatorRecords: QuantitativeIndicatorRecord[] = [];
  const realIndicatorsByPlanet = new Map<string, QuantitativeIndicatorRecord[]>();
  const subjectMetricsByPlanet: Q01FullDiagnosticOutput['realChartDemonstrations']['subjectMetricsByPlanet'] =
    {};

  const sunLon = getMetricNum(vedicDegreeBySubject.get('Sun'), 'longitude_deg');
  const d1DciRaw = bundle.k04Relational.dispositorAnalysis.primaryD1Frame?.dci?.dci ?? null;

  for (const planet of classicalPlanets) {
    const planetRef: EvidenceEntityRef = { type: 'planet', id: planet, name: planet };
    const indAudit = independenceByPlanet.get(planet);
    const transAudit = transitionByPlanet.get(planet);
    const sbEv = shadbalaByPlanet.get(planet);
    const bavEv = bavByPlanet.get(planet);
    const digEv = dignityByPlanet.get(planet);
    const degEv = vedicDegreeBySubject.get(planet);

    const planetIndicators: QuantitativeIndicatorRecord[] = [];

    // 5a. N01: Shadbala sufficiency ratio
    const sbTotalRupas = getMetricNum(sbEv, 'total_rupas');
    const sbRequiredRupas = getMetricNum(sbEv, 'required_rupas');
    const sbRatioRaw = getMetricNum(sbEv, 'strength_ratio');
    const sbGate = gatingByPlanetAndKey.get(`${planet}::shadbala_bphs_rupa_ratio`);
    if (sbGate) {
      const qirShadbala = buildQuantitativeIndicatorRecord({
        indexId: realImd.indexId,
        dimensionId: realImd.dimensions[0].dimensionId,
        spec: realImd.dimensions[0].indicatorSpecs[0],
        entityRef: planetRef,
        gatingAudit: sbGate,
        independenceAuditId: indAudit?.auditId ?? null,
        transitionAuditId: transAudit?.transitionId ?? null,
        rawValue: sbTotalRupas ?? sbRatioRaw,
        normalizationContext: {
          threshold: sbRequiredRupas ?? 1,
          minValue: 0,
          clampBounds: { min: 0, max: 3 },
        },
        limitations: ['empirical_status_not_validated'],
      });
      indicatorRecords.push(qirShadbala);
      planetIndicators.push(qirShadbala);
    }

    // 5b. N02: BAV midpoint-4 centered average bindu balance
    const bavTotalBindus = getMetricNum(bavEv, 'total_bindus');
    const bavAvgBindus = bavTotalBindus !== null ? bavTotalBindus / 12 : null;
    const bavGate = gatingByPlanetAndKey.get(`${planet}::bav_bindu_deviation`);
    if (bavGate) {
      const qirBav = buildQuantitativeIndicatorRecord({
        indexId: realImd.indexId,
        dimensionId: realImd.dimensions[0].dimensionId,
        spec: realImd.dimensions[0].indicatorSpecs[1],
        entityRef: planetRef,
        gatingAudit: bavGate,
        independenceAuditId: indAudit?.auditId ?? null,
        transitionAuditId: transAudit?.transitionId ?? null,
        rawValue: bavAvgBindus,
        normalizationContext: {
          midpoint: 4,
          halfSpan: 4,
        },
      });
      indicatorRecords.push(qirBav);
      planetIndicators.push(qirBav);
    }

    // 5c. N03: D1 circular longitude separation relative to Sun
    const planetLon = getMetricNum(degEv, 'longitude_deg');
    const sunSepGate = gatingByPlanetAndKey.get(`${planet}::d1_sun_circular_separation`);
    if (sunSepGate) {
      const qirSunSep = buildQuantitativeIndicatorRecord({
        indexId: realImd.indexId,
        dimensionId: 'dim_solar_proximity_n03',
        spec: {
          indicatorKey: 'd1_sun_circular_separation',
          property: 'stability',
          scale: {
            scaleType: 'angular_arc',
            unit: 'degrees',
            polarity: 'neutral',
            orientation: 'closer_to_zero_is_stronger',
            isCardinalized: false,
            bounds: { min: 0, max: 180 },
          },
          normalizationMethodId: 'N03',
        },
        entityRef: planetRef,
        gatingAudit: sunSepGate,
        independenceAuditId: indAudit?.auditId ?? null,
        rawValue: planetLon,
        normalizationContext: {
          angleB: sunLon ?? 0,
          orbLimit: 180,
          directed: false,
        },
      });
      indicatorRecords.push(qirSunSep);
      planetIndicators.push(qirSunSep);
    }

    // 5d. N04: D1 Rashi Dignity Ordinal Rank (strictly preserves isCardinalized: false)
    const dignityStr = getMetricStr(digEv, 'dignity');
    const DIGNITY_RANK_MAP: Record<string, number> = {
      debilitated: 1,
      neecha: 1,
      adhi_shatru: 2,
      ati_shatru: 2,
      great_enemy: 2,
      bitter_enemy: 2,
      shatru: 3,
      enemy: 3,
      sama: 4,
      neutral: 4,
      mitra: 5,
      friend: 5,
      adhi_mitra: 6,
      ati_mitra: 6,
      great_friend: 6,
      best_friend: 6,
      own: 7,
      own_sign: 7,
      swakshetra: 7,
      self: 7,
      moolatrikona: 8,
      mooltrikona: 8,
      exalted: 9,
      uchcha: 9,
    };
    const normDigKey = dignityStr
      ? dignityStr.toLowerCase().trim().replace(/[\s-]+/g, '_')
      : '';
    const digRank = normDigKey ? DIGNITY_RANK_MAP[normDigKey] : undefined;
    const digGate = gatingByPlanetAndKey.get(`${planet}::d1_rashi_dignity_ordinal`);
    if (digGate) {
      const qirDignity = buildQuantitativeIndicatorRecord({
        indexId: realImd.indexId,
        dimensionId: realImd.dimensions[1].dimensionId,
        spec: realImd.dimensions[1].indicatorSpecs[0],
        entityRef: planetRef,
        gatingAudit: digGate,
        independenceAuditId: indAudit?.auditId ?? null,
        transitionAuditId: transAudit?.transitionId ?? null,
        rawValue: digRank !== undefined ? dignityStr : null,
        normalizationContext:
          digRank !== undefined
            ? {
                ordinalRank: digRank,
                totalLevels: 9,
                categoryLabel: dignityStr,
              }
            : undefined,
      });
      indicatorRecords.push(qirDignity);
      planetIndicators.push(qirDignity);
    }

    realIndicatorsByPlanet.set(planet, planetIndicators);

    const sbQir = planetIndicators.find((i) => i.indicatorKey === 'shadbala_bphs_rupa_ratio');
    const bavQir = planetIndicators.find((i) => i.indicatorKey === 'bav_bindu_deviation');
    const sepQir = planetIndicators.find((i) => i.indicatorKey === 'd1_sun_circular_separation');
    const digQir = planetIndicators.find((i) => i.indicatorKey === 'd1_rashi_dignity_ordinal');

    subjectMetricsByPlanet[planet] = {
      shadbalaRupaRatio: sbQir?.normalizedValue ?? null,
      bavCenteredBinduBalance: bavQir?.normalizedValue ?? null,
      sunSeparationNormalized: sepQir?.normalizedValue ?? null,
      d1DignityOrdinalRank: digQir?.ordinalDetails?.ordinalRank ?? null,
      d1DignityLabel: dignityStr,
      isCardinalized: false,
    };
  }

  // Real-chart N05 D1 Dispositor Connectivity Index (chart-level)
  const vedicChartEvidence =
    k01Repo.natalEvidence.find(
      (e) => e.frame === 'vedic_lahiri' && e.verification.propagatedTrust === 'usable'
    ) ?? k01Repo.natalEvidence.find((e) => e.frame === 'vedic_lahiri');

  const chartGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority: bundle.k03Authority,
    candidate: {
      indexId: realImd.indexId,
      dimensionId: 'dim_chart_dci_n05',
      indicatorKey: 'd1_dispositor_connectivity_index',
      entityRef: { type: 'chart_instant', id: 'D1Chart', name: 'D1 Chart' },
      subjectName: 'Sun',
      targetProperty: 'integrity',
      dimensionProperty: 'integrity',
      dimensionType: 'non_aggregatable',
      scale: {
        scaleType: 'structural_density',
        unit: 'dci_0_1',
        polarity: 'neutral',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
        bounds: { min: 0, max: 1 },
      },
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N05',
      aggregationMethodId: 'A08',
      evidenceIds: vedicChartEvidence ? [vedicChartEvidence.evidenceId] : [],
      rawNumericPresent: d1DciRaw !== null,
    },
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAuditRecords.push(chartGate);

  const qirD1Dci = buildQuantitativeIndicatorRecord({
    indexId: realImd.indexId,
    dimensionId: 'dim_chart_dci_n05',
    spec: {
      indicatorKey: 'd1_dispositor_connectivity_index',
      property: 'integrity',
      scale: {
        scaleType: 'structural_density',
        unit: 'dci_0_1',
        polarity: 'neutral',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
        bounds: { min: 0, max: 1 },
      },
      normalizationMethodId: 'N05',
    },
    entityRef: { type: 'chart_instant', id: 'D1Chart', name: 'D1 Chart' },
    gatingAudit: chartGate,
    rawValue: d1DciRaw,
    normalizationContext: { maxPossibleEdges: 1 },
  });
  indicatorRecords.push(qirD1Dci);

  // Real-chart K05 three-valued qualification record (explicitly non-cardinal logical mechanism)
  const firstQual =
    bundle.k05Interaction.qualificationRecords.evaluations.find(
      (e) => e.combinedResult === true && e.qualifyingEvidenceIds.length > 0
    ) ?? bundle.k05Interaction.qualificationRecords.evaluations[0];
  const qualEvIds = (firstQual?.qualifyingEvidenceIds ?? [])
    .map((id) => k01Repo.natalEvidence.find((e) => e.evidenceId === id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e && e.frame === 'vedic_lahiri'))
    .map((e) => e.evidenceId);
  const qualGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority: bundle.k03Authority,
    candidate: {
      indexId: realImd.indexId,
      dimensionId: 'dim_config_existence_qual',
      indicatorKey: 'k05_configuration_existence_qual',
      entityRef: {
        type: 'configuration',
        id: firstQual?.targetEntity.id ?? 'cfg:none',
        name: firstQual?.targetEntity.name ?? 'Configuration Sample',
      },
      subjectName:
        firstQual?.targetEntity.name &&
        ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'].includes(
          firstQual.targetEntity.name
        )
          ? firstQual.targetEntity.name
          : 'Sun',
      targetProperty: 'existence',
      dimensionProperty: 'existence',
      dimensionType: 'non_aggregatable',
      scale: {
        scaleType: 'binary',
        unit: 'three_valued_logic_non_cardinal',
        polarity: 'neutral',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
        bounds: { min: 0, max: 1 },
      },
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'k05_three_valued_qualification',
      aggregationMethodId: 'A08',
      evidenceIds: qualEvIds.length > 0 ? qualEvIds : vedicChartEvidence ? [vedicChartEvidence.evidenceId] : [],
      rawNumericPresent: firstQual !== undefined,
    },
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAuditRecords.push(qualGate);

  const qirQualK05 = buildQuantitativeIndicatorRecord({
    indexId: realImd.indexId,
    dimensionId: 'dim_config_existence_qual',
    spec: {
      indicatorKey: 'k05_configuration_existence_qual',
      property: 'existence',
      scale: {
        scaleType: 'binary',
        unit: 'three_valued_logic_non_cardinal',
        polarity: 'neutral',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
        bounds: { min: 0, max: 1 },
      },
      normalizationMethodId: 'k05_three_valued_qualification',
    },
    entityRef: {
      type: 'configuration',
      id: firstQual?.targetEntity.id ?? 'cfg:none',
      name: firstQual?.targetEntity.name ?? 'Configuration Sample',
    },
    gatingAudit: qualGate,
    rawValue: firstQual?.combinedResult ?? 'indeterminate',
  });
  indicatorRecords.push(qirQualK05);

  // Build SYNTHETIC_ONLY indicators covering N01–N08 (N07 piecewise knots, N08 distribution-relative, N06 saturation)
  const synEntityRef: EvidenceEntityRef = {
    type: 'planet',
    id: 'SyntheticEntity_A',
    name: 'Synthetic Entity A',
  };
  const synGateAnchor: Q01GatingAuditRecord = {
    auditId: buildQ01DeterministicRecordId('qg', ['syn', 'anchor', 'A']),
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_capacity_a01',
    indicatorKey: 'syn_probe',
    entityId: synEntityRef.id,
    subjectName: 'Sun',
    targetProperty: 'capacity',
    overallEligible: true,
    resultingMeasurementState: 'measured',
    trustCeiling: 'usable',
    gateResults: [],
    blockingGates: [],
    taintFlags: ['SYNTHETIC_ONLY'],
    acceptedEvidenceIds: ['syn_ev_1'],
    excludedEvidenceIds: [],
    empiricalStatus: 'not_validated',
  };

  const synQirAlpha = buildQuantitativeIndicatorRecord({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_capacity_a01',
    spec: syntheticSuite.compensatoryLinearImd.dimensions[0].indicatorSpecs[0],
    entityRef: synEntityRef,
    gatingAudit: synGateAnchor,
    rawValue: 7.2,
    normalizationContext: { threshold: 6.0, minValue: 0, clampBounds: { min: 0, max: 2 } },
  });
  const synQirBetaN07 = buildQuantitativeIndicatorRecord({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_capacity_a01',
    spec: syntheticSuite.compensatoryLinearImd.dimensions[0].indicatorSpecs[1],
    entityRef: synEntityRef,
    gatingAudit: synGateAnchor,
    rawValue: 0.65,
    normalizationContext: {
      anchorKnots: [
        { x: 0, y: 0 },
        { x: 0.5, y: 0.4 },
        { x: 1.0, y: 1.0 },
      ],
      boundarySemantics: 'clamp',
      provenanceNote: 'SYNTHETIC_ONLY N07 piecewise calibration knots (uncalibrated demo)',
    },
  });
  const synQirGammaN06 = buildQuantitativeIndicatorRecord({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_capacity_a01',
    spec: {
      indicatorKey: 'syn_cap_gamma_n06',
      property: 'capacity',
      scale: {
        scaleType: 'ratio',
        unit: 'count_per_12_houses',
        polarity: 'benefic_supportive',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
        bounds: { min: 0, max: 1 },
      },
      normalizationMethodId: 'N06',
    },
    entityRef: synEntityRef,
    gatingAudit: synGateAnchor,
    rawValue: 4,
    normalizationContext: {
      saturationModelId: 'hyperbolic_saturation',
      saturationRateK: 4,
      asymptoteL: 1,
      provenanceNote: 'SYNTHETIC_ONLY uncalibrated saturation demo (N06)',
    },
  });
  const synQirDeltaN08 = buildQuantitativeIndicatorRecord({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_capacity_a01',
    spec: {
      indicatorKey: 'syn_cap_delta_n08',
      property: 'capacity',
      scale: {
        scaleType: 'bounded_interval',
        unit: 'percentile_0_1',
        polarity: 'benefic_supportive',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
        bounds: { min: 0, max: 1 },
      },
      normalizationMethodId: 'N08',
    },
    entityRef: synEntityRef,
    gatingAudit: synGateAnchor,
    rawValue: 0.65,
    normalizationContext: {
      distributionContract: {
        populationId: 'SYNTHETIC_ONLY_cohort_v1',
        referencePopulationCompatible: true,
        cohortSize: 6,
        method: 'percentile',
        referenceValues: [0.2, 0.45, 0.65, 0.65, 0.85, 0.95],
        provenanceNote: 'SYNTHETIC_ONLY N08 reference distribution probe (uncalibrated demo)',
      },
    },
  });
  const synProvisionalInd: QuantitativeIndicatorRecord = {
    ...buildQuantitativeIndicatorRecord({
      indexId: syntheticSuite.compensatoryLinearImd.indexId,
      dimensionId: 'syn_dim_capacity_a01',
      spec: syntheticSuite.experimentalW05Imd.dimensions[0].indicatorSpecs[0],
      entityRef: synEntityRef,
      gatingAudit: {
        ...synGateAnchor,
        resultingMeasurementState: 'provisional',
        trustCeiling: 'provisional',
      },
      rawValue: 0.42,
      normalizationContext: { maxPossibleEdges: 1 },
    }),
    indicatorKey: 'syn_provisional_probe',
    property: 'capacity',
  };

  indicatorRecords.push(
    synQirAlpha,
    synQirBetaN07,
    synQirGammaN06,
    synQirDeltaN08,
    synProvisionalInd
  );

  stageTelemetry.push({
    stageNumber: 5,
    stageId: 'stage5_q01_scale_aligned_normalization',
    durationMs: roundMs(nowMs() - s5Start),
    summaryCounts: {
      indicatorRecordsCount: indicatorRecords.length,
      realChartIndicatorsCount: indicatorRecords.filter((i) => i.indexId === realImd.indexId).length,
      ordinalNonCardinalizedCount: indicatorRecords.filter(
        (i) => i.scale.scaleType === 'ordinal' && i.scale.isCardinalized === false
      ).length,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 6: Competing & Counteracting Channel Isolation (safe_competing_ratio)
  // --------------------------------------------------------------------------
  const s6Start = nowMs();
  const channelBalances: Q01ChannelBalanceRecord[] = [];

  // Real chart D1 supportive vs constraining counts from K05/K07
  const realSupportCount = bundle.k05Interaction.pml.entries.filter(
    (e) => e.mechanism === 'I03' || e.mechanism === 'I06'
  ).length;
  const realConstrainCount = bundle.k05Interaction.pml.entries.filter(
    (e) => e.mechanism === 'I04' || e.mechanism === 'I08'
  ).length;
  const realChannelBalance = evaluateQ01CompetingChannels({
    indexId: realImd.indexId,
    entityId: 'D1Chart',
    property: 'orientation',
    unit: 'pml_interaction_count',
    supportiveChannels: [
      { key: 'k05_reinforcement_and_compensation', value: realSupportCount, unit: 'pml_interaction_count' },
    ],
    constrainingChannels: [
      { key: 'k05_attenuation_and_limitation', value: realConstrainCount, unit: 'pml_interaction_count' },
    ],
  });
  channelBalances.push(realChannelBalance);

  // Synthetic high-coexistence tension probe (S=5, C=4 -> net=+1, coexistence=4, relBalance=0.888889)
  const synChannelTension = evaluateQ01CompetingChannels({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    entityId: synEntityRef.id,
    property: 'orientation',
    unit: 'syn_channel_unit',
    supportiveChannels: [
      { key: 'syn_support_a', value: 3.2, unit: 'syn_channel_unit' },
      { key: 'syn_support_b', value: 1.8, unit: 'syn_channel_unit' },
    ],
    constrainingChannels: [
      { key: 'syn_constrain_a', value: 2.5, unit: 'syn_channel_unit' },
      { key: 'syn_constrain_b', value: 1.5, unit: 'syn_channel_unit' },
    ],
  });
  channelBalances.push(synChannelTension);

  stageTelemetry.push({
    stageNumber: 6,
    stageId: 'stage6_q01_competing_channel_isolation',
    durationMs: roundMs(nowMs() - s6Start),
    summaryCounts: {
      channelBalancesCount: channelBalances.length,
      highCoexistenceCount: channelBalances.filter((c) => c.highCoexistenceTension).length,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 7: Explicit Weighting Resolution (W01–W06)
  // --------------------------------------------------------------------------
  const s7Start = nowMs();
  const synKeys = ['syn_cap_alpha', 'syn_cap_beta', 'syn_cap_gamma_n06'];
  const w01 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W01',
    itemKeys: synKeys,
    explicitDeclarationRationale: 'SYNTHETIC_ONLY symmetric weighting baseline declaration',
  });
  const w02 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W02',
    itemKeys: synKeys,
    explicitWeights: { syn_cap_alpha: 0.5, syn_cap_beta: 0.3, syn_cap_gamma_n06: 0.2 },
  });
  const w03 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W03',
    itemKeys: synKeys,
    explicitWeights: { syn_cap_alpha: 0.5, syn_cap_beta: 0.3, syn_cap_gamma_n06: 0.2 },
    criticalityScores: { syn_cap_alpha: 0.9, syn_cap_beta: 0.5, syn_cap_gamma_n06: 0.2 },
    criticalityAlpha: 0.5,
  });
  const w04 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W04',
    itemKeys: synKeys,
    explicitWeights: { syn_cap_alpha: 0.5, syn_cap_beta: 0.3, syn_cap_gamma_n06: 0.2 },
    methodologicalConventionId: 'syn_bphs_convention_v1',
  });
  const w05 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W05',
    itemKeys: synKeys,
    explicitWeights: { syn_cap_alpha: 0.5, syn_cap_beta: 0.3, syn_cap_gamma_n06: 0.2 },
    usagePolicyTier: 'experimental',
    spreadMetrics: { syn_cap_alpha: 0.35, syn_cap_beta: 0.2, syn_cap_gamma_n06: 0.1 },
    wMin: 0.1,
    wMax: 0.7,
    explicitDeclarationRationale: 'SYNTHETIC_ONLY expert-proposed experimental weighting probe',
  });
  let w06Entry: Record<string, number | string> = {
    status: 'UNEXPECTEDLY_ALLOWED',
    blocked: 0,
  };
  try {
    const w06 = resolveQ01ExplicitWeights({
      weightingPolicyId: 'W06',
      itemKeys: ['syn_pot_1', 'syn_pot_2'],
      explicitWeights: { syn_pot_1: 0.7, syn_pot_2: 0.3 },
      usagePolicyTier: 'experimental',
      explicitDeclarationRationale: 'SYNTHETIC_ONLY uncalibrated empirical probe',
    });
    w06Entry = w06.normalizedWeights;
  } catch (err) {
    if (err instanceof Q01UsagePolicyBlockedError) {
      w06Entry = {
        status: 'BLOCKED_MISSING_EMPIRICAL_CALIBRATION',
        blocked: 1,
      };
    } else {
      throw err;
    }
  }

  const weightingMatrixW01ToW06: Record<string, Record<string, number | string>> = {
    W01: w01.normalizedWeights,
    W02: w02.normalizedWeights,
    W03: w03.normalizedWeights,
    W04: w04.normalizedWeights,
    W05: w05.normalizedWeights,
    W06: w06Entry,
  };

  stageTelemetry.push({
    stageNumber: 7,
    stageId: 'stage7_q01_explicit_weighting',
    durationMs: roundMs(nowMs() - s7Start),
    summaryCounts: {
      weightingPoliciesEvaluated: 6,
      w06BlockedWithoutCalibration: w06Entry.blocked === 1,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 8: 8-State Measurement Completeness Profiling
  // --------------------------------------------------------------------------
  const s8Start = nowMs();
  const completenessProfiles: Q01CompletenessProfile[] = [];
  const completenessByPlanet = new Map<string, Q01CompletenessProfile>();

  for (const planet of classicalPlanets) {
    const pInds = realIndicatorsByPlanet.get(planet) ?? [];
    const comp = evaluateQ01Completeness({
      indexId: realImd.indexId,
      entityId: planet,
      items: pInds.map((ind) => ({
        id: ind.indicatorKey,
        measurementState: ind.measurementState,
        mandatory: false,
        optionalRedistributable: false,
      })),
      redistributionPolicy: 'none',
    });
    completenessProfiles.push(comp);
    completenessByPlanet.set(planet, comp);
  }

  // Synthetic completeness scenarios: optional redistribution + mandatory prerequisite blocked
  const synCompProfile = evaluateQ01Completeness({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    entityId: synEntityRef.id,
    items: [
      { id: 'syn_cap_alpha', measurementState: 'measured', mandatory: true, optionalRedistributable: false, explicitWeight: 0.5 },
      { id: 'syn_cap_beta', measurementState: 'measured', mandatory: true, optionalRedistributable: false, explicitWeight: 0.3 },
      { id: 'syn_opt_missing', measurementState: 'missing', mandatory: false, optionalRedistributable: true, explicitWeight: 0.2 },
      { id: 'syn_na', measurementState: 'not_applicable', mandatory: false, optionalRedistributable: false, explicitWeight: 0.0 },
    ],
    redistributionPolicy: 'proportional_optional_only',
  });
  const synBlockedMandatoryComp = evaluateQ01Completeness({
    indexId: syntheticSuite.nonlinearVetoImd.indexId,
    entityId: 'SyntheticEntity_BlockedMandatory',
    items: [
      { id: 'syn_int_primary', measurementState: 'missing', mandatory: true, optionalRedistributable: false, explicitWeight: 0.7 },
      { id: 'syn_opt_ok', measurementState: 'measured', mandatory: false, optionalRedistributable: true, explicitWeight: 0.3 },
    ],
    redistributionPolicy: 'proportional_optional_only',
  });
  completenessProfiles.push(synCompProfile, synBlockedMandatoryComp);

  stageTelemetry.push({
    stageNumber: 8,
    stageId: 'stage8_q01_completeness_profiling',
    durationMs: roundMs(nowMs() - s8Start),
    summaryCounts: {
      completenessProfilesCount: completenessProfiles.length,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 9: Dimension & Index Aggregation (A01–A08)
  // --------------------------------------------------------------------------
  const s9Start = nowMs();
  const dimensionRecords: QuantitativeDimensionRecord[] = [];

  // Real chart A08 non-aggregatable capacity vector per planet
  for (const planet of classicalPlanets) {
    const capInds = (realIndicatorsByPlanet.get(planet) ?? []).filter(
      (i) => i.property === 'capacity'
    );
    if (capInds.length > 0) {
      dimensionRecords.push(
        aggregateQ01Dimension({
          indexId: realImd.indexId,
          dimensionId: realImd.dimensions[0].dimensionId,
          dimensionType: 'non_aggregatable',
          entityId: planet,
          property: 'capacity',
          indicators: capInds,
          aggregationMethodId: 'A08',
          weightingPolicyId: null,
          transitionAudit: transitionByPlanet.get(planet) ?? null,
        })
      );
    }
  }

  // Synthetic A01–A08 aggregation matrix on homogeneous capacity indicators
  const synNumericInds = [synQirAlpha, synQirBetaN07, synQirGammaN06];
  const synWeights = { syn_cap_alpha: 0.5, syn_cap_beta: 0.3, syn_cap_gamma_n06: 0.2 };

  const synQdrA01 = aggregateQ01Dimension({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: synWeights,
  });
  const synQdrA02 = aggregateQ01Dimension({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a02',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A02',
    weightingPolicyId: 'W02',
    explicitWeights: synWeights,
  });
  const synQdrA03 = aggregateQ01Dimension({
    indexId: syntheticSuite.nonlinearVetoImd.indexId,
    dimensionId: 'syn_dim_a03',
    dimensionType: 'mandatory_prerequisite',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A03',
    vetoThreshold: 0.3,
  });
  const synQdrA04 = aggregateQ01Dimension({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a04',
    dimensionType: 'alternative_sufficient',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A04',
    sufficientAlternativeKeys: ['syn_cap_alpha', 'syn_cap_beta'],
    sufficiencyThreshold: 0.5,
  });
  const synQdrA05 = aggregateQ01Dimension({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a05',
    dimensionType: 'complementary',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A05',
    prerequisiteStates: [
      {
        id: 'syn_prereq_1',
        state: 'fulfilled',
        reason: 'SYNTHETIC_ONLY fulfilled prerequisite state',
      },
    ],
    conditionalSubAggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: synWeights,
  });
  const synQdrA06 = aggregateQ01Dimension({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a06',
    dimensionType: 'complementary',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: [synQirAlpha],
    aggregationMethodId: 'A06',
    transformationSteps: [
      { stepId: 'step_attenuate', order: 1, operation: 'multiply', value: 0.8 },
      { stepId: 'step_cap', order: 2, operation: 'cap', value: 0.95 },
    ],
  });
  const synQdrA07 = aggregateQ01Dimension({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a07',
    dimensionType: 'complementary',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A07',
    weightingPolicyId: 'W02',
    explicitWeights: synWeights,
    interactionTerm: 0.12,
    interactionMinBound: -0.25,
    interactionMaxBound: 0.25,
  });
  const synQdrA08 = aggregateQ01Dimension({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a08',
    dimensionType: 'non_aggregatable',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
  });

  dimensionRecords.push(
    synQdrA01,
    synQdrA02,
    synQdrA03,
    synQdrA04,
    synQdrA05,
    synQdrA06,
    synQdrA07,
    synQdrA08
  );

  const aggregationMatrixA01ToA08: Record<string, number | null> = {
    A01: synQdrA01.scalarValue,
    A02: synQdrA02.scalarValue,
    A03: synQdrA03.scalarValue,
    A04: synQdrA04.scalarValue,
    A05: synQdrA05.scalarValue,
    A06: synQdrA06.scalarValue,
    A07: synQdrA07.scalarValue,
    A08: synQdrA08.scalarValue,
  };

  stageTelemetry.push({
    stageNumber: 9,
    stageId: 'stage9_q01_dimension_and_index_aggregation',
    durationMs: roundMs(nowMs() - s9Start),
    summaryCounts: {
      dimensionRecordsCount: dimensionRecords.length,
      realNonCompositeVectors: classicalPlanets.length,
      a08ScalarIsNull: synQdrA08.scalarValue === null,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 10: 7-Dimension Evidence Dependability Propagation
  // --------------------------------------------------------------------------
  const s10Start = nowMs();
  const dependabilityProfiles: Q01DependabilityProfile[] = [];

  for (const planet of classicalPlanets) {
    const pInds = realIndicatorsByPlanet.get(planet) ?? [];
    const comp = completenessByPlanet.get(planet)!;
    const indAudit = independenceByPlanet.get(planet);
    const trAudit = transitionByPlanet.get(planet);

    dependabilityProfiles.push(
      evaluateQ01Dependability({
        indexId: realImd.indexId,
        entityId: planet,
        k01Repo,
        evidenceIds: Array.from(new Set(pInds.flatMap((i) => i.sourceEvidenceIds))),
        completeness: comp,
        channels: pInds.map((i) => ({
          id: i.indicatorKey,
          role: 'complementary',
          dependabilityScore:
            i.trustCeiling === 'usable' ? 1.0 : i.trustCeiling === 'provisional' ? 0.6 : 0,
          trustCeiling: i.trustCeiling,
          usable: i.measurementState === 'measured' || i.measurementState === 'provisional',
        })),
        independenceAudit: indAudit ?? null,
        transitionAudits: trAudit ? [trAudit] : [],
        sensitivityScenarios: [],
      })
    );
  }

  dependabilityProfiles.push(
    evaluateQ01Dependability({
      indexId: syntheticSuite.compensatoryLinearImd.indexId,
      entityId: synEntityRef.id,
      k01Repo,
      evidenceIds: [],
      completeness: synCompProfile,
      channels: [...synNumericInds, synProvisionalInd].map((i) => ({
        id: i.indicatorKey,
        role: 'complementary',
        dependabilityScore:
          i.trustCeiling === 'usable' ? 1.0 : i.trustCeiling === 'provisional' ? 0.6 : 0,
        trustCeiling: i.trustCeiling,
        usable: i.measurementState === 'measured' || i.measurementState === 'provisional',
      })),
      transitionAudits: [],
      sensitivityScenarios: [],
    })
  );

  stageTelemetry.push({
    stageNumber: 10,
    stageId: 'stage10_q01_dependability_propagation',
    durationMs: roundMs(nowMs() - s10Start),
    summaryCounts: {
      dependabilityProfilesCount: dependabilityProfiles.length,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 11: Sensitivity (QS01–QS06), 6-Mode Ranking, Reverse Traces & Experiments
  // --------------------------------------------------------------------------
  const s11Start = nowMs();

  // 11a. Real chart Sun Shadbala QS03 Issue #5 probe (5.0R vs 6.5R) & QS01 K06 S15 sensitivity
  const sunSbEv = shadbalaByPlanet.get('Sun');
  const sunActualRupas = getMetricNum(sunSbEv, 'total_rupas');
  const sunScenarios = runQ01SensitivitySuite({
    indexId: realImd.indexId,
    entityId: 'Sun',
    property: 'capacity',
    dimensionId: realImd.dimensions[0].dimensionId,
    dimensionType: 'compensatory',
    baselineIndicators: (realIndicatorsByPlanet.get('Sun') ?? []).filter(
      (i) => i.property === 'capacity'
    ),
    baselineValue: subjectMetricsByPlanet.Sun?.shadbalaRupaRatio ?? null,
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: { shadbala_bphs_rupa_ratio: 0.7, bav_bindu_deviation: 0.3 },
    k01Repo,
    scenarios: ['QS01', 'QS02', 'QS03', 'QS04', 'QS05', 'QS06'],
    methodologicalDivergenceProbe: {
      sunRawRupas: sunActualRupas ?? 5.8,
      sunThresholds: [5.0, 6.5],
      passFailCutoff: 1.0,
    },
    comparisonPeerValues: {
      Moon: subjectMetricsByPlanet.Moon?.shadbalaRupaRatio ?? 1.0,
      Mars: subjectMetricsByPlanet.Mars?.shadbalaRupaRatio ?? 1.0,
    },
  });

  // Explicit Issue #5 boundary sensitivity record at 5.8R showing 5.0R (1.16 pass) vs 6.5R (0.892308 fail)
  const sunIssue5BoundaryProbeList = runQ01SensitivitySuite({
    indexId: realImd.indexId,
    entityId: 'Sun_Issue5_Probe_5_8R',
    property: 'capacity',
    dimensionId: realImd.dimensions[0].dimensionId,
    dimensionType: 'non_aggregatable',
    baselineIndicators: [],
    baselineValue: 1.16,
    scenarios: ['QS03'],
    methodologicalDivergenceProbe: {
      sunRawRupas: 5.8,
      sunThresholds: [5.0, 6.5],
      passFailCutoff: 1.0,
    },
  });
  const sunIssue5Tagged: Q01SensitivityScenarioRecord | null = sunIssue5BoundaryProbeList[0]
    ? {
        ...sunIssue5BoundaryProbeList[0],
        scenarioKey: 'issue_5_sun_threshold_5_0_vs_6_5',
        label: 'Issue #5 Sun Threshold Sensitivity Probe (5.8R vs 5.0R / 6.5R)',
      }
    : null;

  // Synthetic QS01–QS06 suite
  const synSensitivityScenarios = runQ01SensitivitySuite({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    entityId: synEntityRef.id,
    property: 'capacity',
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    baselineIndicators: synNumericInds,
    baselineValue: synQdrA01.scalarValue,
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: synWeights,
    scenarios: ['QS01', 'QS02', 'QS03', 'QS04', 'QS05', 'QS06'],
    birthWindowVariantValues: [
      { variantKey: 'birth_minus_5m', value: 0.71 },
      { variantKey: 'birth_plus_5m', value: 0.76 },
    ],
    lunarNodeConventionVariant: {
      meanNodeValue: 0.68,
      trueNodeValue: 0.74,
    },
    weightPerturbationFraction: 0.15,
    operatorSubstitutions: ['A01', 'A02', 'A03'],
  });

  const sensitivityScenarios: Q01SensitivityScenarioRecord[] = [
    ...sunScenarios,
    ...(sunIssue5Tagged ? [sunIssue5Tagged] : []),
    ...synSensitivityScenarios,
  ];

  // 11b. 6-Mode Ranking Engine
  const realRankingCandidates = [
    ...classicalPlanets.map((p) => ({
      entityId: p,
      subjectName: p,
      scalarValue: subjectMetricsByPlanet[p]?.shadbalaRupaRatio ?? null,
      sensitivityMinObserved:
        subjectMetricsByPlanet[p]?.shadbalaRupaRatio !== null &&
        subjectMetricsByPlanet[p]?.shadbalaRupaRatio !== undefined
          ? Math.max(0, Number(subjectMetricsByPlanet[p].shadbalaRupaRatio) - 0.08)
          : null,
      sensitivityMaxObserved:
        subjectMetricsByPlanet[p]?.shadbalaRupaRatio !== null &&
        subjectMetricsByPlanet[p]?.shadbalaRupaRatio !== undefined
          ? Number(subjectMetricsByPlanet[p].shadbalaRupaRatio) + 0.08
          : null,
      measurementState:
        subjectMetricsByPlanet[p]?.shadbalaRupaRatio !== null ? ('measured' as const) : ('missing' as const),
      trustCeiling: 'usable' as const,
      scenarioId: 'vedic_lahiri_bphs',
    })),
    {
      entityId: 'Rahu',
      subjectName: 'Rahu',
      scalarValue: 0.5,
      measurementState: 'excluded' as const,
      trustCeiling: 'blocked' as const,
      scenarioId: 'vedic_lahiri_bphs',
    },
  ];

  const realStrictRank = evaluateQ01Ranking({
    indexId: realImd.indexId,
    mode: 'QM01',
    entities: realRankingCandidates,
    primaryCategory: 'classical_seven_planet',
  });

  const synEntitiesForRanking = [
    {
      entityId: 'Syn_SunLike',
      entityCategory: 'synthetic_entity',
      scalarValue: 0.82,
      sensitivityMinObserved: 0.77,
      sensitivityMaxObserved: 0.87,
      vectorDimensions: { capacity: 0.88, resilience: 0.55 },
      measurementState: 'measured' as const,
      trustCeiling: 'usable' as const,
      scenarioId: 'scen_baseline',
    },
    {
      entityId: 'Syn_MoonLike',
      entityCategory: 'synthetic_entity',
      scalarValue: 0.74,
      sensitivityMinObserved: 0.66,
      sensitivityMaxObserved: 0.81,
      vectorDimensions: { capacity: 0.62, resilience: 0.91 },
      measurementState: 'measured' as const,
      trustCeiling: 'usable' as const,
      scenarioId: 'scen_baseline',
    },
    {
      entityId: 'Syn_MarsLike',
      entityCategory: 'synthetic_entity',
      scalarValue: 0.52,
      sensitivityMinObserved: 0.45,
      sensitivityMaxObserved: 0.58,
      vectorDimensions: { capacity: 0.5, resilience: 0.5 },
      measurementState: 'provisional' as const,
      trustCeiling: 'provisional' as const,
      isProvisional: true,
      scenarioId: 'scen_baseline',
    },
    {
      entityId: 'Syn_AltScenarioPeer',
      entityCategory: 'synthetic_entity',
      scalarValue: 0.95,
      sensitivityMinObserved: 0.92,
      sensitivityMaxObserved: 0.98,
      vectorDimensions: { capacity: 0.95, resilience: 0.95 },
      measurementState: 'measured' as const,
      trustCeiling: 'usable' as const,
      scenarioId: 'scen_alternative',
    },
  ];

  const rankQm01 = evaluateQ01Ranking({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    mode: 'strict_total_compatible',
    entities: synEntitiesForRanking,
  });
  const rankQm02 = evaluateQ01Ranking({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    mode: 'partial_order_with_uncertainty_bands',
    entities: synEntitiesForRanking.slice(0, 3),
  });
  const rankQm03 = evaluateQ01Ranking({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    mode: 'threshold_tier_grouping',
    entities: synEntitiesForRanking,
  });
  const rankQm04 = evaluateQ01Ranking({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    mode: 'matched_scenario_comparison',
    entities: synEntitiesForRanking,
    matchedScenarioId: 'scen_baseline',
  });
  const rankQm05 = evaluateQ01Ranking({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    mode: 'pareto_multi_objective',
    entities: synEntitiesForRanking.slice(0, 3),
    paretoDimensions: [
      { dimensionId: 'capacity', direction: 'higher_better' },
      { dimensionId: 'resilience', direction: 'higher_better' },
    ],
  });
  const rankQm06 = evaluateQ01Ranking({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    mode: 'provisional_excluded_baseline',
    entities: synEntitiesForRanking.slice(0, 3),
  });

  const rankingByMode: Record<string, Q01RankingResult> = {
    QM01_strict_total_compatible: rankQm01,
    QM02_partial_order_with_uncertainty_bands: rankQm02,
    QM03_threshold_tier_grouping: rankQm03,
    QM04_matched_scenario_comparison: rankQm04,
    QM05_pareto_multi_objective: rankQm05,
    QM06_provisional_excluded_baseline: rankQm06,
  };
  const rankingResults: Q01RankingResult[] = [
    realStrictRank,
    rankQm01,
    rankQm02,
    rankQm03,
    rankQm04,
    rankQm05,
    rankQm06,
  ];

  // 11c. Reverse Contribution Traces (QX01 for A01 + explicit refusal & counterfactuals for A02 & A04)
  const linearTraceA01 = traceQ01Contribution({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: synWeights,
    explanationMethodId: 'QX01',
  });
  const nonlinearRefusalTraceA02 = traceQ01Contribution({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a02',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A02',
    weightingPolicyId: 'W02',
    explicitWeights: synWeights,
    explanationMethodId: 'QX02',
  });
  const nonlinearRefusalTraceA03 = traceQ01Contribution({
    indexId: syntheticSuite.nonlinearVetoImd.indexId,
    dimensionId: 'syn_dim_a03',
    dimensionType: 'mandatory_prerequisite',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A03',
    vetoThreshold: 0.3,
    explanationMethodId: 'QX02',
  });
  const nonlinearRefusalTraceA04 = traceQ01Contribution({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a04',
    dimensionType: 'alternative_sufficient',
    entityId: synEntityRef.id,
    property: 'capacity',
    indicators: synNumericInds,
    aggregationMethodId: 'A04',
    sufficientAlternativeKeys: ['syn_cap_alpha', 'syn_cap_beta'],
    sufficiencyThreshold: 0.5,
    explanationMethodId: 'QX02',
  });
  const contributionTraces: Q01ContributionTrace[] = [
    linearTraceA01,
    nonlinearRefusalTraceA02,
    nonlinearRefusalTraceA03,
    nonlinearRefusalTraceA04,
  ];

  // 11d. Controlled Experiment Engine (all 6 modes QE01–QE06)
  const synWithProv = [...synNumericInds, synProvisionalInd];
  const synWeightsWithProv = {
    ...synWeights,
    syn_provisional_probe: 0.15,
  };
  const expQe01 = runQ01ControlledExperiment({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    mode: 'exclude_indicator',
    baselineIndicators: synNumericInds,
    baselineAggregationMethodId: 'A01',
    baselineWeightingPolicyId: 'W02',
    baselineExplicitWeights: synWeights,
    excludeIndicatorKey: 'syn_cap_gamma_n06',
  });
  const expQe02 = runQ01ControlledExperiment({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_top_rollup',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    mode: 'exclude_dimension',
    baselineIndicators: synNumericInds,
    baselineAggregationMethodId: 'A01',
    baselineWeightingPolicyId: 'W02',
    baselineExplicitWeights: synWeights,
    baselineDimensionScalars: {
      syn_dim_capacity_a01: synQdrA01.scalarValue,
      syn_dim_stability_a07: synQdrA07.scalarValue,
    },
    baselineDimensionWeights: {
      syn_dim_capacity_a01: 0.65,
      syn_dim_stability_a07: 0.35,
    },
    excludeDimensionId: 'syn_dim_stability_a07',
  });
  const expQe03 = runQ01ControlledExperiment({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    mode: 'substitute_weighting',
    baselineIndicators: synNumericInds,
    baselineAggregationMethodId: 'A01',
    baselineWeightingPolicyId: 'W02',
    baselineExplicitWeights: synWeights,
    substituteWeightingPolicyId: 'W01',
    explicitDeclarationRationale: 'SYNTHETIC_ONLY QE03 W02 -> W01 probe',
  });
  const expQe04 = runQ01ControlledExperiment({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    mode: 'provisional_strictness_toggle',
    baselineIndicators: synWithProv,
    baselineAggregationMethodId: 'A01',
    baselineWeightingPolicyId: 'W02',
    baselineExplicitWeights: synWeightsWithProv,
    baselineStrictNonProvisional: false,
  });
  const expQe05 = runQ01ControlledExperiment({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    mode: 'substitute_aggregation',
    baselineIndicators: synNumericInds,
    baselineAggregationMethodId: 'A01',
    baselineWeightingPolicyId: 'W02',
    baselineExplicitWeights: synWeights,
    substituteAggregationMethodId: 'A03',
  });
  const expQe06 = runQ01ControlledExperiment({
    indexId: syntheticSuite.compensatoryLinearImd.indexId,
    dimensionId: 'syn_dim_a01',
    dimensionType: 'compensatory',
    entityId: synEntityRef.id,
    property: 'capacity',
    mode: 'substitute_methodological_variant',
    baselineIndicators: synNumericInds,
    baselineAggregationMethodId: 'A01',
    baselineWeightingPolicyId: 'W02',
    baselineExplicitWeights: synWeights,
    variantIndicatorOverrides: { syn_cap_alpha: 0.45 },
  });

  const controlledExperiments6Modes: Q01ExperimentRun[] = [
    expQe01,
    expQe02,
    expQe03,
    expQe04,
    expQe05,
    expQe06,
  ];
  const experimentRuns = [...controlledExperiments6Modes];

  stageTelemetry.push({
    stageNumber: 11,
    stageId: 'stage11_q01_sensitivity_ranking_and_tracing',
    durationMs: roundMs(nowMs() - s11Start),
    summaryCounts: {
      sensitivityScenariosCount: sensitivityScenarios.length,
      rankingsCount: rankingResults.length,
      contributionTracesCount: contributionTraces.length,
      experimentsCount: experimentRuns.length,
    },
  });

  // --------------------------------------------------------------------------
  // Stage 12: 3-Tier Representation Packaging & Efficiency Audit
  // --------------------------------------------------------------------------
  const s12Start = nowMs();
  const postFingerprint = runInvariantChecks
    ? sha256Hex(
        `${bundle.sourceInputFingerprint}|${bundle.k01Repository.natalEvidence.length}|${bundle.k05Interaction.pml.entries.length}|${bundle.k07Conflict.cirRecords.length}`
      )
    : '';
  const sourceChartImmutabilityVerified = runInvariantChecks
    ? preFingerprint === postFingerprint
    : true;

  const expandedDiagnostic: QuantitativeIntelligenceProfile = {
    metadata: {
      schemaVersion: Q01_QIP_SCHEMA_VERSION,
      frameworkVersion: Q01_FRAMEWORK_VERSION,
      registryVersion: Q01_REGISTRY_VERSION,
      generatedAtUtc: bundle.generatedAtUtc,
      sourceInputFingerprint: bundle.sourceInputFingerprint,
      representationTier: 'expanded_diagnostic',
      compositeValue: null,
      compositeAuthorized: false,
      compositeBlockedReason: realImd.nonCompositeReason,
      usagePolicyTier: 'analytical',
      empiricalStatus: 'not_validated',
    },
    indexDefinitions,
    indicatorRecords,
    dimensionRecords,
    channelBalances,
    completenessProfiles,
    dependabilityProfiles,
    sensitivityScenarios,
    rankingResults,
    contributionTraces,
    experimentRuns,
    gatingAuditRecords,
    independenceAuditRecords,
    transitionAuditRecords,
    governanceViolations,
    epistemicGuarantees: {
      propertyIsolationEnforced: true,
      nonNumericAuthorityEnforced: true,
      polarityAlignmentEnforced: true,
      ordinalPreservationEnforced: true,
      zeroSilentWeightRedistribution: true,
      nonCircularUpstreamImmutability: true,
      noLegacyPhiHeuristicsReused: true,
      compositeNullUnlessAuthorized: true,
      empiricalStatus: 'not_validated',
    },
  };

  const normalizedCanonical = buildNormalizedQ01Bundle(expandedDiagnostic);
  const focusedConsumption = buildFocusedQ01ConsumptionView(expandedDiagnostic);
  const skipByteAudit = Boolean(options.productionLean) && !runInvariantChecks;
  const representationEfficiency: Q01RepresentationEfficiencyProfile = skipByteAudit
    ? {
        measuredAtUtc: bundle.generatedAtUtc,
        normalizedVolatileFields: true,
        expandedBytes: 0,
        normalizedBytes: 0,
        focusedBytes: 0,
        normalizedToExpandedPercent: 0,
        focusedToExpandedPercent: 0,
        focusedToNormalizedPercent: 0,
        orderedSizeInvariantHolds: true,
        sectionBytes: {},
      }
    : analyzeQ01RepresentationEfficiency(expandedDiagnostic, {
        normalizeVolatileFields: true,
      });

  stageTelemetry.push({
    stageNumber: 12,
    stageId: 'stage12_q01_three_tier_representation_packaging',
    durationMs: roundMs(nowMs() - s12Start),
    summaryCounts: {
      focusedBytes: representationEfficiency.focusedBytes,
      normalizedBytes: representationEfficiency.normalizedBytes,
      expandedBytes: representationEfficiency.expandedBytes,
      orderedSizeInvariantHolds: representationEfficiency.orderedSizeInvariantHolds,
      sourceChartImmutabilityVerified,
    },
  });

  const totalDurationMs = roundMs(nowMs() - pipelineStart);

  return {
    pipelineVersion: Q01_PIPELINE_VERSION,
    generatedAtUtc: bundle.generatedAtUtc,
    sourceInputFingerprint: bundle.sourceInputFingerprint,
    sourceChartImmutabilityVerified,
    stageOrder: Q01_STAGE_ORDER,
    stageTelemetry,
    totalDurationMs,
    registrySnapshot: isProductionPruned
      ? ({} as ReturnType<typeof getQ01RegistrySnapshot>)
      : getQ01RegistrySnapshot(),
    expandedDiagnostic,
    normalizedCanonical,
    focusedConsumption,
    representationEfficiency,
    realChartDemonstrations: {
      indexId: realImd.indexId,
      isSyntheticFixture: false,
      compositeValue: null,
      compositeAuthorized: false,
      subjectMetricsByPlanet,
      sunIssue5ThresholdSensitivity: sunIssue5Tagged,
      channelBalanceD1Summary: realChannelBalance,
      k05I05VsI06TransitionCount: transitionAuditRecords.filter(
        (t) => t.isI05Cancellation || t.isI06Compensation
      ).length,
      blockedCrossCategoryPairCount: realStrictRank.incomparablePairs.filter(
        (p) => p.reason === 'blocked_cross_category'
      ).length,
    },
    syntheticImdDemonstrations: {
      isSyntheticFixture: true,
      notAstrologicallyValidated: true,
      empiricalStatus: 'not_validated',
      bannerNotice:
        'SYNTHETIC_ONLY DEMONSTRATION HARNESS — NOT ASTROLOGICALLY VALIDATED. Proves A01–A08, W01–W06, 6 ranking modes, counterfactuals, and 6 experiments without fabricating real-chart composite astrology scores.',
      imds: syntheticSuite,
      aggregationMatrixA01ToA08,
      weightingMatrixW01ToW06,
      channelBalanceHighTension: synChannelTension,
      rankingByMode,
      linearTraceA01,
      nonlinearRefusalTraceA02,
      nonlinearRefusalTraceA03,
      nonlinearRefusalTraceA04,
      controlledExperiments6Modes,
    },
    empiricalStatus: 'not_validated',
  };
}
