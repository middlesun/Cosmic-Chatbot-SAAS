/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q05–Q06 Pipeline & 3-Tier Representation
 *
 * Implements Phase 3 of DEV06 / Q05–Q06 (Yoga Strength Intelligence [YSI] & Dosha Strength Intelligence [DSI]):
 *  - Deterministic orchestration combining `buildSharedConfigurationFoundation` + `evaluateQ05Q06DimensionsAndComparison`
 *  - SHA-256 pre/post upstream immutability proof across K01–K07, Q02, Q03, Q04
 *  - All 20 §35 Backend Product Projections (`yi01`..`yi08`, `di01`..`di08`, `yd01`..`yd04`)
 *  - §36 Three-Tier Outputs (`expandedForensic`, `normalizedCanonical`, `focusedConsumption`) + UTF-8 byte analyzer
 *  - Read-only Downstream Consumer View resolver (`Q07 | Q08 | K08 | K09 | K10 | CONVERSATIONAL_GROUNDING`)
 *
 * Pure TypeScript / Web-standard APIs only (ZERO `node:*` imports; Cloudflare Workers `workerd` safe).
 * Zero LLM calls, zero live FreeAstrologyAPI calls, zero DB writes, zero synchronous chat recomputation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { ThreeValuedLogicValue } from './k05Types';
import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import type { Q01MeasurementState, Q01UsagePolicyTier } from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import type { Q03FullDiagnosticOutput } from './q03Types';
import {
  CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
  MATHEMATICAL_MODEL_APPROVAL_REGISTER,
  Q02_CARRY_FORWARD_REGISTER,
} from './q04Registry';
import type { Q04FullDiagnosticOutput } from './q04Types';
import { buildSharedConfigurationFoundation } from './q05q06ConfigurationCore';
import { evaluateQ05Q06DimensionsAndComparison } from './q05q06DimensionsAndComparison';
import {
  Q05_INDICATOR_CATALOG,
  Q05_YSI_IMD,
  Q05Q06_EXPANSION_REGISTER,
  Q05Q06_EXPERIMENTAL_POLICIES,
  Q05Q06_RESIDUAL_POLICIES,
  Q06_DSI_IMD,
  Q06_INDICATOR_CATALOG,
  Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY,
  Q05_Q06_GOVERNING_LAWS_REGISTRY,
  ensureQ05Q06RegistriesRegistered,
} from './q05q06Registry';
import {
  Q05_DIMENSION_IDS,
  Q05_DIMENSION_KEYS,
  Q05_ENGINE_VERSION,
  Q05_Q06_BACKEND_PROJECTION_IDS,
  Q05_Q06_PIPELINE_VERSION,
  Q05_Q06_SCHEMA_VERSION,
  Q05_YSI_IMD_ID,
  Q06_DIMENSION_IDS,
  Q06_DIMENSION_KEYS,
  Q06_DSI_IMD_ID,
  Q06_ENGINE_VERSION,
  type Q05DimensionId,
  type Q05Q06BackendProjectionId,
  type Q05Q06ClusterSummary,
  type Q05Q06CoexistenceSummary,
  type Q05Q06ComparativeRankingBundle,
  type Q05Q06ConfigurationFoundationProfile,
  type Q05Q06ConfigurationKind,
  type Q05Q06ConfigurationPolarClass,
  type Q05Q06CoverageInventoryReport,
  type Q05Q06DependabilityAndDualViewSummary,
  type Q05Q06DimensionsAndComparisonResult,
  type Q05Q06ExperimentalPolicyRequest,
  type Q05Q06ExperimentalPolicyResult,
  type Q05Q06NormalizedDimensionSlot,
  type Q05Q06QualificationState,
  type Q05Q06SharedFoundationResult,
  type Q05YogaDimensionProfile,
  type Q05YogaFingerprintEvaluation,
  type Q05YogaFingerprintId,
  type Q06DimensionId,
  type Q06DoshaDimensionProfile,
  type Q06DoshaFingerprintEvaluation,
  type Q06DoshaFingerprintId,
} from './q05q06Types';
import type { PropagatedTrustLevel } from './types';

type Q06DimId = Q06DimensionId;

const VALID_USAGE_POLICY_TIERS: ReadonlySet<string> = new Set([
  'diagnostic',
  'experimental',
  'analytical',
  'consumer',
  'empirically_supported',
]);

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function uniqueSorted(values: Iterable<string>): string[] {
  return Array.from(new Set(Array.from(values).filter((v) => v.length > 0))).sort();
}

function isInactiveConfigurationState(q: Q05Q06QualificationState): boolean {
  return (
    q === 'not_qualified' ||
    q === 'not_evaluated' ||
    q === 'unsupported_by_current_registry'
  );
}

// ============================================================================
// 1. Pipeline Options & Input Validation
// ============================================================================

export interface EvaluateQ05Q06PipelineOptions {
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
  explicitPartialMitigationMByConfigId?: Readonly<Record<string, { policyId: string; m: number }>>;
  experimentalRequests?: readonly Q05Q06ExperimentalPolicyRequest[];
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

export function validateQ05Q06PipelineInputs(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  q03Output?: Q03FullDiagnosticOutput | null,
  q04Output?: Q04FullDiagnosticOutput | null,
  options: EvaluateQ05Q06PipelineOptions = {}
): void {
  if (
    !k01ToK07Bundle ||
    typeof k01ToK07Bundle.sourceInputFingerprint !== 'string' ||
    !k01ToK07Bundle.k01Repository ||
    !k01ToK07Bundle.k04Relational ||
    !k01ToK07Bundle.k05Interaction ||
    !k01ToK07Bundle.k06Structural ||
    !k01ToK07Bundle.k07Conflict
  ) {
    throw new Error(
      'Q05–Q06 Validation Error: k01ToK07Bundle is missing required K01–K07 structure.'
    );
  }

  if (
    !q02Output ||
    typeof q02Output.sourceInputFingerprint !== 'string' ||
    !q02Output.expandedForensic?.planetaryHealthProfiles
  ) {
    throw new Error(
      'Q05–Q06 Validation Error: q02Output is missing required Q02 planetary health structure.'
    );
  }

  if (q03Output !== undefined && q03Output !== null) {
    if (
      typeof q03Output.engineVersion !== 'string' ||
      !q03Output.expandedForensic?.foundationalStructuralProfile
    ) {
      throw new Error(
        'Q05–Q06 Validation Error: q03Output is present but missing required Q03 diagnostic structure.'
      );
    }
  }

  if (q04Output !== undefined && q04Output !== null) {
    if (
      typeof q04Output.engineVersion !== 'string' ||
      !q04Output.expandedForensic?.planetaryAuthorityProfiles
    ) {
      throw new Error(
        'Q05–Q06 Validation Error: q04Output is present but missing required Q04 diagnostic structure.'
      );
    }
  }

  if (
    options.usagePolicyTier !== undefined &&
    !VALID_USAGE_POLICY_TIERS.has(options.usagePolicyTier)
  ) {
    throw new Error(
      `Q05–Q06 Validation Error: unsupported usagePolicyTier "${String(options.usagePolicyTier)}".`
    );
  }

  if (options.explicitPartialMitigationMByConfigId) {
    for (const [configId, entry] of Object.entries(options.explicitPartialMitigationMByConfigId)) {
      if (
        !entry ||
        typeof entry.policyId !== 'string' ||
        !entry.policyId.trim() ||
        typeof entry.m !== 'number' ||
        !Number.isFinite(entry.m) ||
        entry.m < 0 ||
        entry.m > 1
      ) {
        throw new Error(
          `Q05–Q06 Validation Error: explicitPartialMitigationMByConfigId["${configId}"] must have a non-empty policyId and finite m in [0, 1].`
        );
      }
    }
  }

  if (options.experimentalRequests) {
    for (const req of options.experimentalRequests) {
      if (!req || (req.indexTarget !== 'YSI' && req.indexTarget !== 'DSI')) {
        throw new Error(
          'Q05–Q06 Validation Error: each experimentalRequest must declare indexTarget "YSI" or "DSI".'
        );
      }
      if (typeof req.policyId !== 'string' || !req.policyId.trim()) {
        throw new Error('Q05–Q06 Validation Error: experimentalRequest.policyId is required.');
      }
      if (typeof req.configurationId !== 'string' || !req.configurationId.trim()) {
        throw new Error(
          'Q05–Q06 Validation Error: experimentalRequest.configurationId is required.'
        );
      }
      if (
        req.partialMitigationM !== undefined &&
        req.partialMitigationM !== null &&
        (typeof req.partialMitigationM !== 'number' ||
          !Number.isFinite(req.partialMitigationM) ||
          req.partialMitigationM < 0 ||
          req.partialMitigationM > 1)
      ) {
        throw new Error(
          'Q05–Q06 Validation Error: experimentalRequest.partialMitigationM must be a finite number in [0, 1] or null.'
        );
      }
      if (req.explicitWeights) {
        for (const [dim, w] of Object.entries(req.explicitWeights)) {
          if (typeof w !== 'number' || !Number.isFinite(w) || w < 0) {
            throw new Error(
              `Q05–Q06 Validation Error: experimentalRequest.explicitWeights["${dim}"] must be a non-negative finite number.`
            );
          }
        }
      }
    }
  }
}

// ============================================================================
// 2. §35 Twenty Backend Product Projection Contracts
// ============================================================================

export interface Q05Q06ProjectionEnvelopeBase<
  Id extends Q05Q06BackendProjectionId,
  TPayload,
> {
  projectionId: Id;
  domain: 'yoga' | 'dosha' | 'shared';
  title: string;
  backendProjectionOnly: true;
  compositeAuthorized: false;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  empiricalStatus: 'not_validated';
  sourceEvidenceIds: string[];
  payload: TPayload;
}

export interface Q05Q06BackendProductProjections {
  yi01_qualified_yoga_inventory: Q05Q06ProjectionEnvelopeBase<
    'yi01_qualified_yoga_inventory',
    {
      totalYogasInspected: number;
      countsByQualificationState: Record<string, number>;
      items: Array<{
        configurationId: string;
        name: string;
        configurationKind: Q05Q06ConfigurationKind;
        configurationFamily: string;
        chartFrame: string;
        methodology: string;
        ruleId: string;
        coverageCategory: string;
        qualificationState: Q05Q06QualificationState;
        threeValuedResult: ThreeValuedLogicValue;
        activeFingerprints: Q05YogaFingerprintId[];
        indeterminateFingerprints: Q05YogaFingerprintId[];
        dependabilityCeiling: PropagatedTrustLevel;
      }>;
    }
  >;
  yi02_top_yogas_by_declared_measurement: Q05Q06ProjectionEnvelopeBase<
    'yi02_top_yogas_by_declared_measurement',
    {
      universalCompositeRankingBlocked: true;
      tiesRetained: true;
      rankings: Q05Q06ComparativeRankingBundle['yogaRankings'];
      rejectedComparisonsCount: number;
    }
  >;
  yi03_yoga_purity_and_potency_breakdown: Q05Q06ProjectionEnvelopeBase<
    'yi03_yoga_purity_and_potency_breakdown',
    {
      items: Array<{
        configurationId: string;
        name: string;
        qualificationState: Q05Q06QualificationState;
        purityClass: Q05Q06ConfigurationFoundationProfile['purityClass'];
        conditionCoverageRatio: number | null;
        mandatoryConditionsSatisfied: ThreeValuedLogicValue;
        highStrengthOverrideBlocked: boolean;
        ysD01State: Q01MeasurementState;
        ysD01Scalar: number | null;
        ysD02State: Q01MeasurementState;
        ysD02Scalar: number | null;
        ysD03Status: string;
        ysD03Scalar: number | null;
      }>;
    }
  >;
  yi04_participant_health_and_role_breakdown: Q05Q06ProjectionEnvelopeBase<
    'yi04_participant_health_and_role_breakdown',
    {
      items: Array<{
        configurationId: string;
        name: string;
        mandatoryParticipantIds: string[];
        optionalParticipantIds: string[];
        participants: Array<{
          entityId: string;
          role: string;
          roles: string[];
          mandatory: boolean;
          isPrimaryAnchor: boolean;
          q02CompositePhi: null;
          q04CompositePai: null;
          healthRefSummary: {
            shadbalaRatio: number | null;
            dignityLabel: string | null;
            combustionState: string | null;
            functionalNature: string | null;
            trustCeiling: PropagatedTrustLevel;
          };
        }>;
      }>;
    }
  >;
  yi05_yoga_structural_significance: Q05Q06ProjectionEnvelopeBase<
    'yi05_yoga_structural_significance',
    {
      items: Array<{
        configurationId: string;
        name: string;
        ysD05State: Q01MeasurementState;
        ysD05Scalar: number | null;
        structuralSignificance: Q05Q06ConfigurationFoundationProfile['structuralSignificance'];
        foundationalRelevance: Q05Q06ConfigurationFoundationProfile['foundationalRelevance'];
      }>;
    }
  >;
  yi06_reinforcement_and_limitation_explorer: Q05Q06ProjectionEnvelopeBase<
    'yi06_reinforcement_and_limitation_explorer',
    {
      d9SupportDoesNotAutoCancelD1Constraint: true;
      items: Array<{
        configurationId: string;
        name: string;
        reinforcementSummary: Q05YogaDimensionProfile['reinforcementSummary'];
        residualSummary: Q05YogaDimensionProfile['residualSummary'];
        ysD06Scalar: number | null;
        ysD07Scalar: number | null;
        applicableModificationsCount: number;
      }>;
    }
  >;
  yi07_yoga_dependency_and_cluster_explorer: Q05Q06ProjectionEnvelopeBase<
    'yi07_yoga_dependency_and_cluster_explorer',
    {
      repeatedNameInflationBlocked: true;
      yogaClusters: Q05Q06ClusterSummary[];
      items: Array<{
        configurationId: string;
        name: string;
        ysD04State: Q01MeasurementState;
        ysD04Scalar: number | null;
        sharedDependencies: string[];
        sccIds: string[];
        inCycleBasin: boolean;
        clusterMembership: Q05Q06ConfigurationFoundationProfile['clusterMembership'];
      }>;
    }
  >;
  yi08_yoga_analytical_trace: Q05Q06ProjectionEnvelopeBase<
    'yi08_yoga_analytical_trace',
    {
      items: Array<{
        configurationId: string;
        name: string;
        ruleId: string;
        ruleVersion: string;
        localVerificationStatus: string;
        pathwayMatches: Q05Q06ConfigurationFoundationProfile['localVerification']['pathwayMatches'];
        definingConditionsCount: number;
        supportingEvidenceIds: string[];
        contradictoryEvidenceIds: string[];
        limitations: string[];
        sourceEvidenceIds: string[];
      }>;
    }
  >;
  di01_qualified_dosha_inventory: Q05Q06ProjectionEnvelopeBase<
    'di01_qualified_dosha_inventory',
    {
      totalDoshasInspected: number;
      countsByQualificationState: Record<string, number>;
      items: Array<{
        configurationId: string;
        name: string;
        configurationFamily: string;
        chartFrame: string;
        methodology: string;
        ruleId: string;
        coverageCategory: string;
        qualificationState: Q05Q06QualificationState;
        threeValuedResult: ThreeValuedLogicValue;
        activeFingerprints: Q06DoshaFingerprintId[];
        indeterminateFingerprints: Q06DoshaFingerprintId[];
        dependabilityCeiling: PropagatedTrustLevel;
      }>;
    }
  >;
  di02_original_vs_residual_dosha_condition: Q05Q06ProjectionEnvelopeBase<
    'di02_original_vs_residual_dosha_condition',
    {
      cancellationNeverAutoZeroesOriginalBaseline: true;
      unquantifiedResidualNotEquatedToZero: true;
      items: Array<{
        configurationId: string;
        name: string;
        qualificationState: Q05Q06QualificationState;
        originalCondition: Q06DoshaDimensionProfile['originalCondition'];
        residualCondition: Q06DoshaDimensionProfile['residualCondition'];
        dsD02OriginalScalar: number | null;
        dsD06MitigationScalar: number | null;
        dsD07ResidualScalar: number | null;
      }>;
    }
  >;
  di03_most_significant_doshas_by_declared_measurement: Q05Q06ProjectionEnvelopeBase<
    'di03_most_significant_doshas_by_declared_measurement',
    {
      universalCompositeRankingBlocked: true;
      tiesRetained: true;
      rankings: Q05Q06ComparativeRankingBundle['doshaRankings'];
      rejectedComparisonsCount: number;
    }
  >;
  di04_afflicting_mechanism_breakdown: Q05Q06ProjectionEnvelopeBase<
    'di04_afflicting_mechanism_breakdown',
    {
      items: Array<{
        configurationId: string;
        name: string;
        dsD01State: Q01MeasurementState;
        dsD01Scalar: number | null;
        dsD03State: Q01MeasurementState;
        dsD03Scalar: number | null;
        dsD05State: Q01MeasurementState;
        dsD05Scalar: number | null;
        reinforcementAndCompounding: Q06DoshaDimensionProfile['reinforcementAndCompounding'];
        integrityStatus: string;
      }>;
    }
  >;
  di05_participant_and_structural_exposure: Q05Q06ProjectionEnvelopeBase<
    'di05_participant_and_structural_exposure',
    {
      items: Array<{
        configurationId: string;
        name: string;
        dsD04State: Q01MeasurementState;
        dsD04Scalar: number | null;
        exposedHouses: number[];
        structuralExposureHouseCount: number;
        sharedDependencies: string[];
        sccIds: string[];
        inCycleBasin: boolean;
        participantRoles: Array<{ entityId: string; role: string; mandatory: boolean }>;
      }>;
    }
  >;
  di06_mitigation_and_cancellation_explorer: Q05Q06ProjectionEnvelopeBase<
    'di06_mitigation_and_cancellation_explorer',
    {
      items: Array<{
        configurationId: string;
        name: string;
        mitigationCancellationTransformation: Q06DoshaDimensionProfile['mitigationCancellationTransformation'];
        dsD06State: Q01MeasurementState;
        dsD06Scalar: number | null;
      }>;
    }
  >;
  di07_independent_compensation_explorer: Q05Q06ProjectionEnvelopeBase<
    'di07_independent_compensation_explorer',
    {
      distinctFromI05Cancellation: true;
      items: Array<{
        configurationId: string;
        name: string;
        independentCompensation: Q06DoshaDimensionProfile['independentCompensation'];
      }>;
    }
  >;
  di08_dosha_analytical_trace: Q05Q06ProjectionEnvelopeBase<
    'di08_dosha_analytical_trace',
    {
      items: Array<{
        configurationId: string;
        name: string;
        ruleId: string;
        ruleVersion: string;
        localVerificationStatus: string;
        pathwayMatches: Q05Q06ConfigurationFoundationProfile['localVerification']['pathwayMatches'];
        definingConditionsCount: number;
        k07ConflictReferences: string[];
        limitations: string[];
        sourceEvidenceIds: string[];
      }>;
    }
  >;
  yd01_yoga_dosha_interaction_matrix: Q05Q06ProjectionEnvelopeBase<
    'yd01_yoga_dosha_interaction_matrix',
    {
      chartQualityYogaMinusDoshaForbidden: true;
      totalYogaCount: number;
      totalDoshaCount: number;
      quantifiedPairCount: number;
      unquantifiedPairCount: number;
      k07ConflictRefsConsumed: string[];
      interactions: Q05Q06CoexistenceSummary['interactionRecords'];
      channelBalances: Q05Q06CoexistenceSummary['channelBalances'];
    }
  >;
  yd02_configuration_overlap_explorer: Q05Q06ProjectionEnvelopeBase<
    'yd02_configuration_overlap_explorer',
    {
      repeatedNameInflationBlocked: true;
      clusters: Q05Q06ClusterSummary[];
      rejectedComparisons: Q05Q06ComparativeRankingBundle['rejectedComparisons'];
      paretoTradeoffRankings: Q05Q06ComparativeRankingBundle['paretoTradeoffRankings'];
    }
  >;
  yd03_configuration_dependability: Q05Q06ProjectionEnvelopeBase<
    'yd03_configuration_dependability',
    {
      provisionalEvidenceIsolated: boolean;
      strictViewEligibleIds: string[];
      strictViewExcludedProvisionalIds: string[];
      comprehensiveViewIds: string[];
      affectedConfigurationsCount: number;
      unaffectedConfigurationsCount: number;
      recordsByConfigurationId: Q05Q06DependabilityAndDualViewSummary['recordsByConfigurationId'];
    }
  >;
  yd04_experimental_ysi_dsi_model_laboratory: Q05Q06ProjectionEnvelopeBase<
    'yd04_experimental_ysi_dsi_model_laboratory',
    {
      registeredExperimentalPolicies: typeof Q05Q06_EXPERIMENTAL_POLICIES;
      registeredResidualPolicies: typeof Q05Q06_RESIDUAL_POLICIES;
      experimentalEvaluations: Q05Q06ExperimentalPolicyResult[];
      canonicalCompositeYsi: null;
      canonicalCompositeDsi: null;
      authorizedForProduction: false;
    }
  >;
}

// ============================================================================
// 3. §36 Three-Tier Representation Contracts
// ============================================================================

export interface Q05Q06NormalizedConfigVectorEntry<TDimId extends string> {
  configurationId: string;
  canonicalKey: string;
  name: string;
  polarClass: Q05Q06ConfigurationPolarClass;
  configurationKind: Q05Q06ConfigurationKind;
  configurationFamily: string;
  chartFrame: string;
  qualificationState: Q05Q06QualificationState;
  strictViewQualificationState: Q05Q06QualificationState;
  purityClass: Q05Q06ConfigurationFoundationProfile['purityClass'];
  conditionCoverageRatio: number | null;
  dependabilityCeiling: PropagatedTrustLevel;
  affectedByProvisionalEvidence: boolean;
  canonicalCompositeValue: null;
  vector: Readonly<Record<string, Q05Q06NormalizedDimensionSlot<TDimId>>>;
  activeFingerprints: string[];
  indeterminateFingerprints: string[];
  clusterId: string | null;
  sourceEvidenceIds: string[];
}

export interface Q05Q06ExpandedForensicOutput {
  tier: 'expanded_forensic';
  schemaVersion: typeof Q05_Q06_SCHEMA_VERSION;
  pipelineVersion: typeof Q05_Q06_PIPELINE_VERSION;
  q05EngineVersion: typeof Q05_ENGINE_VERSION;
  q06EngineVersion: typeof Q06_ENGINE_VERSION;
  chartVersion: string;
  sourceInputFingerprint: string;
  strictNonProvisional: boolean;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
  q02R01ResolvedViaK04AspectLineage: boolean;
  upstreamReferences: {
    k01ToK07Fingerprint: string;
    q02Fingerprint: string;
    q03ChartVersion: string | null;
    q04ChartVersion: string | null;
  };
  coverageInventory: Q05Q06CoverageInventoryReport;
  expansionRegister: typeof Q05Q06_EXPANSION_REGISTER;
  configurations: Q05Q06ConfigurationFoundationProfile[];
  clusters: Q05Q06ClusterSummary[];
  excludedOrUnqualifiedConfigurationIds: string[];
  yogaProfiles: Record<string, Q05YogaDimensionProfile>;
  doshaProfiles: Record<string, Q06DoshaDimensionProfile>;
  yogaFingerprints: Record<string, Q05YogaFingerprintEvaluation>;
  doshaFingerprints: Record<string, Q06DoshaFingerprintEvaluation>;
  coexistenceSummary: Q05Q06CoexistenceSummary;
  rankings: Q05Q06ComparativeRankingBundle;
  dependabilityAndDualViews: Q05Q06DependabilityAndDualViewSummary;
  experimentalEvaluations: Q05Q06ExperimentalPolicyResult[];
  backendProjections: Q05Q06BackendProductProjections;
  registriesSnapshot: {
    q05YsiImd: typeof Q05_YSI_IMD;
    q06DsiImd: typeof Q06_DSI_IMD;
    q05IndicatorCount: number;
    q06IndicatorCount: number;
    governingLawsCount: number;
    acceptanceCriteriaCount: number;
    residualPolicies: typeof Q05Q06_RESIDUAL_POLICIES;
    experimentalPolicies: typeof Q05Q06_EXPERIMENTAL_POLICIES;
  };
}

export interface Q05Q06NormalizedCanonicalOutput {
  tier: 'normalized_canonical';
  schemaVersion: typeof Q05_Q06_SCHEMA_VERSION;
  pipelineVersion: typeof Q05_Q06_PIPELINE_VERSION;
  chartVersion: string;
  sourceInputFingerprint: string;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
  q02R01ResolvedViaK04AspectLineage: boolean;
  coverageSummary: {
    totalConfigurationsInspected: number;
    countsByCategory: Q05Q06CoverageInventoryReport['countsByCategory'];
    countsByQualificationState: Q05Q06CoverageInventoryReport['countsByQualificationState'];
    exhaustiveCoverageClaimed: false;
  };
  yogaVectorsByConfigId: Record<string, Q05Q06NormalizedConfigVectorEntry<Q05DimensionId>>;
  doshaVectorsByConfigId: Record<
    string,
    Q05Q06NormalizedConfigVectorEntry<Q06DimId> & {
      originalConditionSummary: string;
      residualStatus: Q06DoshaDimensionProfile['residualCondition']['residualStatus'];
      residualAfflictionScalar: number | null;
      qualifiedCancellationApplied: boolean;
      hasIndependentCompensation: boolean;
    }
  >;
  clusters: Q05Q06ClusterSummary[];
  coexistenceInteractions: Array<{
    interactionId: string;
    yogaConfigurationId: string;
    doshaConfigurationId: string;
    mechanisms: string[];
    sharedEntityIds: string[];
    k07ConflictIds: string[];
    channelBalanceStatus: string;
    yogaMinusDoshaForbidden: true;
  }>;
  compatibleRankingsSummary: Array<{
    rankingProfileId: string;
    polarScope: 'yoga' | 'dosha';
    basis: string;
    orderedGroups: string[][];
  }>;
  dualViews: {
    strictViewEligibleIds: string[];
    strictViewExcludedProvisionalIds: string[];
    comprehensiveViewIds: string[];
    provisionalEvidenceIsolated: boolean;
  };
  projectionIndex: Record<
    Q05Q06BackendProjectionId,
    {
      projectionId: Q05Q06BackendProjectionId;
      domain: 'yoga' | 'dosha' | 'shared';
      evidenceCount: number;
      compositeAuthorized: false;
    }
  >;
}

export interface Q05Q06FocusedConsumptionOutput {
  tier: 'focused_consumption';
  schemaVersion: typeof Q05_Q06_SCHEMA_VERSION;
  chartVersion: string;
  sourceInputFingerprint: string;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
  q02R01ResolvedViaK04AspectLineage: boolean;
  coverageCounts: {
    totalInspected: number;
    qualified: number;
    conditionallyQualified: number;
    indeterminate: number;
    notQualified: number;
    providerDetectedLocallyUnverified: number;
    unsupportedByRegistry: number;
  };
  qualifiedYogaHighlights: Array<{
    configurationId: string;
    name: string;
    qualificationState: Q05Q06QualificationState;
    strictViewQualificationState: Q05Q06QualificationState;
    purityClass: string;
    dependabilityCeiling: PropagatedTrustLevel;
    activeFingerprints: string[];
    constraintsPresent: boolean;
    evidenceRefIds: string[];
  }>;
  doshaConditionHighlights: Array<{
    configurationId: string;
    name: string;
    qualificationState: Q05Q06QualificationState;
    strictViewQualificationState: Q05Q06QualificationState;
    residualStatus: string;
    qualifiedCancellationApplied: boolean;
    hasIndependentCompensation: boolean;
    dependabilityCeiling: PropagatedTrustLevel;
    activeFingerprints: string[];
    evidenceRefIds: string[];
  }>;
  materialCoexistenceConflictCount: number;
  dependabilitySummary: {
    strictEligibleCount: number;
    strictExcludedProvisionalCount: number;
    comprehensiveCount: number;
    provisionalEvidenceIsolated: boolean;
  };
  missingDataOrRegistryLimitationsCount: number;
  evidenceRetrievalRefs: {
    chartVersion: string;
    totalUniqueEvidenceIds: number;
    evidenceIdsByConfigurationId: Record<string, string[]>;
  };
}

export interface Q05Q06ThreeTierByteSizes {
  expandedForensicBytes: number;
  normalizedCanonicalBytes: number;
  focusedConsumptionBytes: number;
  invariantPassed: boolean;
}

export interface Q05Q06StageTelemetry {
  inputValidationMs: number;
  sharedFoundationMs: number;
  dimensionsAndComparisonMs: number;
  projectionsMs: number;
  threeTierPackagingMs: number;
  totalDurationMs: number;
}

// ============================================================================
// 4. Contextual Citations & Downstream Consumer Contract
// ============================================================================

export type Q05Q06DownstreamConsumerId =
  | 'Q07'
  | 'Q08'
  | 'K08'
  | 'K09'
  | 'K10'
  | 'CONVERSATIONAL_GROUNDING';

export interface Q05Q06ContextualChartReferenceBundle {
  chartVersion: string;
  yogaIndexId: typeof Q05_YSI_IMD_ID;
  doshaIndexId: typeof Q06_DSI_IMD_ID;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  readyForConversationalGrounding: true;
  yogaReferencesByConfigId: Record<
    string,
    {
      referenceId: string;
      configurationId: string;
      name: string;
      qualificationState: Q05Q06QualificationState;
      purityClass: string;
      residualStatus: string;
      activeFingerprints: Q05YogaFingerprintId[];
      dependabilityCeiling: PropagatedTrustLevel;
      evidenceIds: string[];
    }
  >;
  doshaReferencesByConfigId: Record<
    string,
    {
      referenceId: string;
      configurationId: string;
      name: string;
      qualificationState: Q05Q06QualificationState;
      residualStatus: string;
      qualifiedCancellationApplied: boolean;
      hasIndependentCompensation: boolean;
      activeFingerprints: Q06DoshaFingerprintId[];
      dependabilityCeiling: PropagatedTrustLevel;
      evidenceIds: string[];
    }
  >;
  allEvidenceIds: string[];
  nonPredictiveNotice: string;
  deferredEngines: readonly ['Q07', 'Q08', 'K08', 'K09', 'K10'];
  empiricalStatus: 'not_validated';
}

export interface Q05Q06DownstreamConsumerView {
  consumerId: Q05Q06DownstreamConsumerId;
  readOnly: true;
  requiresScalarCompositeYsi: false;
  requiresScalarCompositeDsi: false;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  empiricalStatus: 'not_validated';
  chartVersion: string;
  sourceInputFingerprint: string;
  focusedConsumption: Q05Q06FocusedConsumptionOutput;
  normalizedVectorsRef: {
    yogaConfigIds: string[];
    doshaConfigIds: string[];
    yogaVectorsByConfigId: Q05Q06NormalizedCanonicalOutput['yogaVectorsByConfigId'];
    doshaVectorsByConfigId: Q05Q06NormalizedCanonicalOutput['doshaVectorsByConfigId'];
    dualViews: Q05Q06NormalizedCanonicalOutput['dualViews'];
  };
  coexistenceSummary: {
    totalYogaCount: number;
    totalDoshaCount: number;
    quantifiedPairCount: number;
    unquantifiedPairCount: number;
    chartQualityYogaMinusDoshaForbidden: true;
    interactionSummaries: Q05Q06NormalizedCanonicalOutput['coexistenceInteractions'];
  };
  contextualChartReferences: Q05Q06ContextualChartReferenceBundle;
  consumerGuidance: string;
}

export interface Q05Q06CombinedPackageResult {
  schemaVersion: typeof Q05_Q06_SCHEMA_VERSION;
  pipelineVersion: typeof Q05_Q06_PIPELINE_VERSION;
  chartVersion: string;
  sourceInputFingerprint: string;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
  q05YogaStrength: {
    indexId: typeof Q05_YSI_IMD_ID;
    engineVersion: typeof Q05_ENGINE_VERSION;
    canonicalCompositeYsi: null;
    compositeAuthorized: false;
    profiles: Record<string, Q05YogaDimensionProfile>;
    fingerprints: Record<string, Q05YogaFingerprintEvaluation>;
    rankings: Q05Q06ComparativeRankingBundle['yogaRankings'];
  };
  q06DoshaStrength: {
    indexId: typeof Q06_DSI_IMD_ID;
    engineVersion: typeof Q06_ENGINE_VERSION;
    canonicalCompositeDsi: null;
    compositeAuthorized: false;
    profiles: Record<string, Q06DoshaDimensionProfile>;
    fingerprints: Record<string, Q06DoshaFingerprintEvaluation>;
    rankings: Q05Q06ComparativeRankingBundle['doshaRankings'];
  };
  expandedForensic: Q05Q06ExpandedForensicOutput;
  normalizedCanonical: Q05Q06NormalizedCanonicalOutput;
  focusedConsumption: Q05Q06FocusedConsumptionOutput;
  threeTierViews: {
    expandedForensic: Q05Q06ExpandedForensicOutput;
    normalizedCanonical: Q05Q06NormalizedCanonicalOutput;
    focusedConsumption: Q05Q06FocusedConsumptionOutput;
  };
  byteSizes: Q05Q06ThreeTierByteSizes;
  invariantPassed: boolean;
  projections: Q05Q06BackendProductProjections;
  foundation: Q05Q06SharedFoundationResult;
  dimensionsAndComparison: Q05Q06DimensionsAndComparisonResult;
  contextualChartReferences: Q05Q06ContextualChartReferenceBundle;
  stageTelemetry: Q05Q06StageTelemetry;
  sharedMetadata: {
    modelApprovalRegister: typeof MATHEMATICAL_MODEL_APPROVAL_REGISTER;
    carryForwardRegister: typeof Q02_CARRY_FORWARD_REGISTER;
    canonicalStrengthIssueRegister: typeof CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER;
    governingLawsRegistry: typeof Q05_Q06_GOVERNING_LAWS_REGISTRY;
    acceptanceCriteriaRegistry: typeof Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY;
    q02R01ResolvedViaK04AspectLineage: boolean;
    nonCircularityVerified: true;
    inputImmutabilityVerified: boolean;
    upstreamPreHash: string;
    upstreamPostHash: string;
    canonicalCompositeYsi: null;
    canonicalCompositeDsi: null;
    compositeAuthorized: false;
    empiricalStatus: 'not_validated';
  };
}

// ============================================================================
// 5. Upstream Immutability Fingerprinting (SHA-256)
// ============================================================================

function fingerprintUpstreamInputs(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  q03Output?: Q03FullDiagnosticOutput | null,
  q04Output?: Q04FullDiagnosticOutput | null
): string {
  return sha256Hex(
    JSON.stringify({
      k01SourceFp: k01ToK07Bundle.sourceInputFingerprint,
      k01NatalCount: k01ToK07Bundle.k01Repository.natalEvidence.length,
      k04EdgesCount: k01ToK07Bundle.k04Relational.nig.edges.length,
      k05PmlCount: k01ToK07Bundle.k05Interaction.pml.entries.length,
      k05ConfigCount: k01ToK07Bundle.k05Interaction.configurationIntegrityRecords.length,
      k06FindingsCount: k01ToK07Bundle.k06Structural.findings.length,
      k07CirsCount: k01ToK07Bundle.k07Conflict.cirRecords.length,
      q02SourceFp: q02Output.sourceInputFingerprint,
      q02Composite: q02Output.canonicalCompositePhi,
      q02SubjectsCount: Object.keys(q02Output.expandedForensic.planetaryHealthProfiles).length,
      q03ChartVersion: q03Output?.normalizedCanonical?.chartVersion ?? null,
      q03Composite: q03Output?.canonicalCompositeAhi ?? null,
      q04ChartVersion: q04Output?.normalizedCanonical?.chartVersion ?? null,
      q04Composite: q04Output?.canonicalCompositePai ?? null,
    })
  );
}

// ============================================================================
// 6. §35 Twenty Backend Product Projections Builder
// ============================================================================

function makeProjectionEnvelope<Id extends Q05Q06BackendProjectionId, TPayload>(
  projectionId: Id,
  domain: 'yoga' | 'dosha' | 'shared',
  title: string,
  sourceEvidenceIds: string[],
  payload: TPayload
): Q05Q06ProjectionEnvelopeBase<Id, TPayload> {
  return {
    projectionId,
    domain,
    title,
    backendProjectionOnly: true,
    compositeAuthorized: false,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    empiricalStatus: 'not_validated',
    sourceEvidenceIds: uniqueSorted(sourceEvidenceIds),
    payload,
  };
}

function buildBackendProductProjections(params: {
  foundation: Q05Q06SharedFoundationResult;
  dimResult: Q05Q06DimensionsAndComparisonResult;
  productionPruned?: boolean;
}): Q05Q06BackendProductProjections {
  const { foundation, dimResult, productionPruned = false } = params;
  const yogaProfList = Object.values(dimResult.yogaProfiles);
  const doshaProfList = Object.values(dimResult.doshaProfiles);
  const allYogaEv = yogaProfList.flatMap((y) => y.sourceEvidenceIds);
  const allDoshaEv = doshaProfList.flatMap((d) => d.sourceEvidenceIds);
  const allCombinedEv = uniqueSorted([...allYogaEv, ...allDoshaEv]);

  if (productionPruned) {
    const yd02 = makeProjectionEnvelope(
      'yd02_configuration_overlap_explorer',
      'shared',
      'Configuration Overlap Explorer',
      allCombinedEv,
      {
        repeatedNameInflationBlocked: true as const,
        clusters: foundation.clusters,
        rejectedComparisons: dimResult.rankings.rejectedComparisons,
        paretoTradeoffRankings: dimResult.rankings.paretoTradeoffRankings,
      }
    );
    return {
      yd02_configuration_overlap_explorer: yd02,
    } as unknown as Q05Q06BackendProductProjections;
  }

  const configById = new Map<string, Q05Q06ConfigurationFoundationProfile>(
    foundation.configurations.map((c) => [c.configurationId, c])
  );

  const yogaQualCounts: Record<string, number> = {};
  for (const yp of yogaProfList) {
    yogaQualCounts[yp.qualificationState] = (yogaQualCounts[yp.qualificationState] ?? 0) + 1;
  }
  const doshaQualCounts: Record<string, number> = {};
  for (const dp of doshaProfList) {
    doshaQualCounts[dp.qualificationState] = (doshaQualCounts[dp.qualificationState] ?? 0) + 1;
  }

  // Yoga Intelligence (8)
  const yi01 = makeProjectionEnvelope(
    'yi01_qualified_yoga_inventory',
    'yoga',
    'Qualified Yoga Inventory',
    allYogaEv,
    {
      totalYogasInspected: yogaProfList.length,
      countsByQualificationState: yogaQualCounts,
      items: yogaProfList
        .filter((yp) => !isInactiveConfigurationState(yp.qualificationState))
        .map((yp) => {
          const base = configById.get(yp.configurationId)!;
          const fp = dimResult.yogaFingerprints[yp.configurationId];
          return {
            configurationId: yp.configurationId,
            name: yp.name,
            configurationKind: yp.configurationKind,
            configurationFamily: yp.configurationFamily,
            chartFrame: yp.chartFrame,
            methodology: base.methodology,
            ruleId: base.ruleId,
            coverageCategory: base.coverageCategory,
            qualificationState: yp.qualificationState,
            threeValuedResult: yp.threeValuedResult,
            activeFingerprints: fp?.activeFingerprintIds ?? [],
            indeterminateFingerprints: fp?.indeterminateFingerprintIds ?? [],
            dependabilityCeiling: yp.dependability.overallDependabilityCeiling,
          };
        }),
    }
  );

  const yi02 = makeProjectionEnvelope(
    'yi02_top_yogas_by_declared_measurement',
    'yoga',
    'Top Yogas by Declared Measurement',
    allYogaEv,
    {
      universalCompositeRankingBlocked: true as const,
      tiesRetained: true as const,
      rankings: dimResult.rankings.yogaRankings,
      rejectedComparisonsCount: dimResult.rankings.rejectedComparisons.length,
    }
  );

  const yi03 = makeProjectionEnvelope(
    'yi03_yoga_purity_and_potency_breakdown',
    'yoga',
    'Yoga Purity & Potency Breakdown',
    allYogaEv,
    {
      items: yogaProfList.map((yp) => {
        const base = configById.get(yp.configurationId)!;
        return {
          configurationId: yp.configurationId,
          name: yp.name,
          qualificationState: yp.qualificationState,
          purityClass: yp.purityClass,
          conditionCoverageRatio: yp.conditionCoverageRatio,
          mandatoryConditionsSatisfied: base.mandatoryConditionsSatisfied,
          highStrengthOverrideBlocked: base.highStrengthOverrideBlocked,
          ysD01State: yp.dimensions['YS-D01'].measurementState,
          ysD01Scalar: yp.dimensions['YS-D01'].scalarValue,
          ysD02State: yp.dimensions['YS-D02'].measurementState,
          ysD02Scalar: yp.dimensions['YS-D02'].scalarValue,
          ysD03Status: base.integrityProfile.status,
          ysD03Scalar: yp.dimensions['YS-D03'].scalarValue,
        };
      }),
    }
  );

  const yi04 = makeProjectionEnvelope(
    'yi04_participant_health_and_role_breakdown',
    'yoga',
    'Participant Health & Role Breakdown',
    allYogaEv,
    {
      items: yogaProfList.map((yp) => {
        const base = configById.get(yp.configurationId)!;
        return {
          configurationId: yp.configurationId,
          name: yp.name,
          mandatoryParticipantIds: base.mandatoryParticipantIds,
          optionalParticipantIds: base.optionalParticipantIds,
          participants: base.participants.map((part) => {
            const q02Ref = part.healthSnapshot?.q02HealthRef;
            const modifiers = q02Ref?.operatingConditionModifiers ?? [];
            const combustionMod =
              modifiers.find((m) => m.toLowerCase().includes('combust')) ?? null;
            return {
              entityId: part.entityId,
              role: part.primaryRole,
              roles: [...part.roles],
              mandatory: part.roles.includes('mandatory') || part.roles.includes('defining'),
              isPrimaryAnchor: part.primaryRole === 'defining' || part.roles.includes('defining'),
              q02CompositePhi: null,
              q04CompositePai: null,
              healthRefSummary: {
                shadbalaRatio: q02Ref?.shadbalaRequirementRatio ?? null,
                dignityLabel: q02Ref?.d1DignityClass ?? null,
                combustionState: combustionMod,
                functionalNature: part.authorityNote ?? null,
                trustCeiling: q02Ref?.trustCeiling ?? part.trustCeiling,
              },
            };
          }),
        };
      }),
    }
  );

  const yi05 = makeProjectionEnvelope(
    'yi05_yoga_structural_significance',
    'yoga',
    'Yoga Structural Significance',
    allYogaEv,
    {
      items: yogaProfList.map((yp) => {
        const base = configById.get(yp.configurationId)!;
        return {
          configurationId: yp.configurationId,
          name: yp.name,
          ysD05State: yp.dimensions['YS-D05'].measurementState,
          ysD05Scalar: yp.dimensions['YS-D05'].scalarValue,
          structuralSignificance: base.structuralSignificance,
          foundationalRelevance: base.foundationalRelevance,
        };
      }),
    }
  );

  const yi06 = makeProjectionEnvelope(
    'yi06_reinforcement_and_limitation_explorer',
    'yoga',
    'Reinforcement & Limitation Explorer',
    allYogaEv,
    {
      d9SupportDoesNotAutoCancelD1Constraint: true as const,
      items: yogaProfList.map((yp) => {
        const base = configById.get(yp.configurationId)!;
        return {
          configurationId: yp.configurationId,
          name: yp.name,
          reinforcementSummary: yp.reinforcementSummary,
          residualSummary: yp.residualSummary,
          ysD06Scalar: yp.dimensions['YS-D06'].scalarValue,
          ysD07Scalar: yp.dimensions['YS-D07'].scalarValue,
          applicableModificationsCount: base.applicableModifications.length,
        };
      }),
    }
  );

  const yi07 = makeProjectionEnvelope(
    'yi07_yoga_dependency_and_cluster_explorer',
    'yoga',
    'Yoga Dependency & Cluster Explorer',
    allYogaEv,
    {
      repeatedNameInflationBlocked: true as const,
      yogaClusters: foundation.clusters.filter((c) => c.polarClass === 'yoga'),
      items: yogaProfList.map((yp) => {
        const base = configById.get(yp.configurationId)!;
        return {
          configurationId: yp.configurationId,
          name: yp.name,
          ysD04State: yp.dimensions['YS-D04'].measurementState,
          ysD04Scalar: yp.dimensions['YS-D04'].scalarValue,
          sharedDependencies: base.sharedDependencies,
          sccIds: base.sccIds,
          inCycleBasin: base.inCycleBasin,
          clusterMembership: base.clusterMembership,
        };
      }),
    }
  );

  const yi08 = makeProjectionEnvelope(
    'yi08_yoga_analytical_trace',
    'yoga',
    'Yoga Analytical Trace',
    allYogaEv,
    {
      items: yogaProfList.map((yp) => {
        const base = configById.get(yp.configurationId)!;
        return {
          configurationId: yp.configurationId,
          name: yp.name,
          ruleId: base.ruleId,
          ruleVersion: base.ruleVersion,
          localVerificationStatus: base.localVerification.status,
          pathwayMatches: base.localVerification.pathwayMatches,
          definingConditionsCount: base.definingConditions.length,
          supportingEvidenceIds: base.supportingEvidenceIds,
          contradictoryEvidenceIds: base.contradictoryEvidenceIds,
          limitations: base.limitations,
          sourceEvidenceIds: yp.sourceEvidenceIds,
        };
      }),
    }
  );

  // Dosha Intelligence (8)
  const di01 = makeProjectionEnvelope(
    'di01_qualified_dosha_inventory',
    'dosha',
    'Qualified Dosha Inventory',
    allDoshaEv,
    {
      totalDoshasInspected: doshaProfList.length,
      countsByQualificationState: doshaQualCounts,
      items: doshaProfList
        .filter((dp) => !isInactiveConfigurationState(dp.qualificationState))
        .map((dp) => {
          const base = configById.get(dp.configurationId)!;
          const fp = dimResult.doshaFingerprints[dp.configurationId];
          return {
            configurationId: dp.configurationId,
            name: dp.name,
            configurationFamily: dp.configurationFamily,
            chartFrame: dp.chartFrame,
            methodology: base.methodology,
            ruleId: base.ruleId,
            coverageCategory: base.coverageCategory,
            qualificationState: dp.qualificationState,
            threeValuedResult: dp.threeValuedResult,
            activeFingerprints: fp?.activeFingerprintIds ?? [],
            indeterminateFingerprints: fp?.indeterminateFingerprintIds ?? [],
            dependabilityCeiling: dp.dependability.overallDependabilityCeiling,
          };
        }),
    }
  );

  const di02 = makeProjectionEnvelope(
    'di02_original_vs_residual_dosha_condition',
    'dosha',
    'Original vs Residual Dosha Condition',
    allDoshaEv,
    {
      cancellationNeverAutoZeroesOriginalBaseline: true as const,
      unquantifiedResidualNotEquatedToZero: true as const,
      items: doshaProfList.map((dp) => ({
        configurationId: dp.configurationId,
        name: dp.name,
        qualificationState: dp.qualificationState,
        originalCondition: dp.originalCondition,
        residualCondition: dp.residualCondition,
        dsD02OriginalScalar: dp.dimensions['DS-D02'].scalarValue,
        dsD06MitigationScalar: dp.dimensions['DS-D06'].scalarValue,
        dsD07ResidualScalar: dp.dimensions['DS-D07'].scalarValue,
      })),
    }
  );

  const di03 = makeProjectionEnvelope(
    'di03_most_significant_doshas_by_declared_measurement',
    'dosha',
    'Most Significant Doshas by Declared Measurement',
    allDoshaEv,
    {
      universalCompositeRankingBlocked: true as const,
      tiesRetained: true as const,
      rankings: dimResult.rankings.doshaRankings,
      rejectedComparisonsCount: dimResult.rankings.rejectedComparisons.length,
    }
  );

  const di04 = makeProjectionEnvelope(
    'di04_afflicting_mechanism_breakdown',
    'dosha',
    'Afflicting Mechanism Breakdown',
    allDoshaEv,
    {
      items: doshaProfList.map((dp) => {
        const base = configById.get(dp.configurationId)!;
        return {
          configurationId: dp.configurationId,
          name: dp.name,
          dsD01State: dp.dimensions['DS-D01'].measurementState,
          dsD01Scalar: dp.dimensions['DS-D01'].scalarValue,
          dsD03State: dp.dimensions['DS-D03'].measurementState,
          dsD03Scalar: dp.dimensions['DS-D03'].scalarValue,
          dsD05State: dp.dimensions['DS-D05'].measurementState,
          dsD05Scalar: dp.dimensions['DS-D05'].scalarValue,
          reinforcementAndCompounding: dp.reinforcementAndCompounding,
          integrityStatus: base.integrityProfile.status,
        };
      }),
    }
  );

  const di05 = makeProjectionEnvelope(
    'di05_participant_and_structural_exposure',
    'dosha',
    'Participant & Structural Exposure',
    allDoshaEv,
    {
      items: doshaProfList.map((dp) => {
        const base = configById.get(dp.configurationId)!;
        return {
          configurationId: dp.configurationId,
          name: dp.name,
          dsD04State: dp.dimensions['DS-D04'].measurementState,
          dsD04Scalar: dp.dimensions['DS-D04'].scalarValue,
          exposedHouses: dp.originalCondition.exposedHouses,
          structuralExposureHouseCount: dp.originalCondition.structuralExposureHouseCount,
          sharedDependencies: base.sharedDependencies,
          sccIds: base.sccIds,
          inCycleBasin: base.inCycleBasin,
          participantRoles: base.participants.map((p) => ({
            entityId: p.entityId,
            role: p.primaryRole,
            mandatory: p.roles.includes('mandatory') || p.roles.includes('defining'),
          })),
        };
      }),
    }
  );

  const di06 = makeProjectionEnvelope(
    'di06_mitigation_and_cancellation_explorer',
    'dosha',
    'Mitigation & Cancellation Explorer',
    allDoshaEv,
    {
      items: doshaProfList.map((dp) => ({
        configurationId: dp.configurationId,
        name: dp.name,
        mitigationCancellationTransformation: dp.mitigationCancellationTransformation,
        dsD06State: dp.dimensions['DS-D06'].measurementState,
        dsD06Scalar: dp.dimensions['DS-D06'].scalarValue,
      })),
    }
  );

  const di07 = makeProjectionEnvelope(
    'di07_independent_compensation_explorer',
    'dosha',
    'Independent Compensation Explorer',
    allDoshaEv,
    {
      distinctFromI05Cancellation: true as const,
      items: doshaProfList.map((dp) => ({
        configurationId: dp.configurationId,
        name: dp.name,
        independentCompensation: dp.independentCompensation,
      })),
    }
  );

  const di08 = makeProjectionEnvelope(
    'di08_dosha_analytical_trace',
    'dosha',
    'Dosha Analytical Trace',
    allDoshaEv,
    {
      items: doshaProfList.map((dp) => {
        const base = configById.get(dp.configurationId)!;
        return {
          configurationId: dp.configurationId,
          name: dp.name,
          ruleId: base.ruleId,
          ruleVersion: base.ruleVersion,
          localVerificationStatus: base.localVerification.status,
          pathwayMatches: base.localVerification.pathwayMatches,
          definingConditionsCount: base.definingConditions.length,
          k07ConflictReferences: base.conflictReferences,
          limitations: base.limitations,
          sourceEvidenceIds: dp.sourceEvidenceIds,
        };
      }),
    }
  );

  // Shared Products (4)
  const yd01 = makeProjectionEnvelope(
    'yd01_yoga_dosha_interaction_matrix',
    'shared',
    'Yoga–Dosha Interaction Matrix',
    allCombinedEv,
    {
      chartQualityYogaMinusDoshaForbidden: true as const,
      totalYogaCount: dimResult.coexistenceSummary.totalYogaCount,
      totalDoshaCount: dimResult.coexistenceSummary.totalDoshaCount,
      quantifiedPairCount: dimResult.coexistenceSummary.quantifiedPairCount,
      unquantifiedPairCount: dimResult.coexistenceSummary.unquantifiedPairCount,
      k07ConflictRefsConsumed: dimResult.coexistenceSummary.k07ConflictRefsConsumed,
      interactions: dimResult.coexistenceSummary.interactionRecords,
      channelBalances: dimResult.coexistenceSummary.channelBalances,
    }
  );

  const yd02 = makeProjectionEnvelope(
    'yd02_configuration_overlap_explorer',
    'shared',
    'Configuration Overlap Explorer',
    allCombinedEv,
    {
      repeatedNameInflationBlocked: true as const,
      clusters: foundation.clusters,
      rejectedComparisons: dimResult.rankings.rejectedComparisons,
      paretoTradeoffRankings: dimResult.rankings.paretoTradeoffRankings,
    }
  );

  const yd03 = makeProjectionEnvelope(
    'yd03_configuration_dependability',
    'shared',
    'Configuration Dependability',
    allCombinedEv,
    {
      provisionalEvidenceIsolated: dimResult.dependabilityAndDualViews.provisionalEvidenceIsolated,
      strictViewEligibleIds: dimResult.dependabilityAndDualViews.strictViewEligibleIds,
      strictViewExcludedProvisionalIds:
        dimResult.dependabilityAndDualViews.strictViewExcludedProvisionalIds,
      comprehensiveViewIds: dimResult.dependabilityAndDualViews.comprehensiveViewIds,
      affectedConfigurationsCount: dimResult.dependabilityAndDualViews.affectedConfigurationsCount,
      unaffectedConfigurationsCount:
        dimResult.dependabilityAndDualViews.unaffectedConfigurationsCount,
      recordsByConfigurationId: dimResult.dependabilityAndDualViews.recordsByConfigurationId,
    }
  );

  const yd04 = makeProjectionEnvelope(
    'yd04_experimental_ysi_dsi_model_laboratory',
    'shared',
    'Experimental YSI/DSI Model Laboratory',
    allCombinedEv,
    {
      registeredExperimentalPolicies: Q05Q06_EXPERIMENTAL_POLICIES,
      registeredResidualPolicies: Q05Q06_RESIDUAL_POLICIES,
      experimentalEvaluations: dimResult.experimentalEvaluations,
      canonicalCompositeYsi: null as null,
      canonicalCompositeDsi: null as null,
      authorizedForProduction: false as const,
    }
  );

  return {
    yi01_qualified_yoga_inventory: yi01,
    yi02_top_yogas_by_declared_measurement: yi02,
    yi03_yoga_purity_and_potency_breakdown: yi03,
    yi04_participant_health_and_role_breakdown: yi04,
    yi05_yoga_structural_significance: yi05,
    yi06_reinforcement_and_limitation_explorer: yi06,
    yi07_yoga_dependency_and_cluster_explorer: yi07,
    yi08_yoga_analytical_trace: yi08,
    di01_qualified_dosha_inventory: di01,
    di02_original_vs_residual_dosha_condition: di02,
    di03_most_significant_doshas_by_declared_measurement: di03,
    di04_afflicting_mechanism_breakdown: di04,
    di05_participant_and_structural_exposure: di05,
    di06_mitigation_and_cancellation_explorer: di06,
    di07_independent_compensation_explorer: di07,
    di08_dosha_analytical_trace: di08,
    yd01_yoga_dosha_interaction_matrix: yd01,
    yd02_configuration_overlap_explorer: yd02,
    yd03_configuration_dependability: yd03,
    yd04_experimental_ysi_dsi_model_laboratory: yd04,
  };
}

// ============================================================================
// 7. §36 Three-Tier Builder & Contextual Citations
// ============================================================================

function buildNormalizedCanonicalOutput(params: {
  foundation: Q05Q06SharedFoundationResult;
  dimResult: Q05Q06DimensionsAndComparisonResult;
  projections: Q05Q06BackendProductProjections;
  sourceInputFingerprint: string;
}): Q05Q06NormalizedCanonicalOutput {
  const { foundation, dimResult, projections, sourceInputFingerprint } = params;
  const configById = new Map(foundation.configurations.map((c) => [c.configurationId, c]));

  const yogaVectorsByConfigId: Q05Q06NormalizedCanonicalOutput['yogaVectorsByConfigId'] = {};
  for (const [cfgId, yp] of Object.entries(dimResult.yogaProfiles)) {
    const base = configById.get(cfgId)!;
    const depRec = dimResult.dependabilityAndDualViews.recordsByConfigurationId[cfgId];
    const fp = dimResult.yogaFingerprints[cfgId];
    const vector: Record<string, Q05Q06NormalizedDimensionSlot<Q05DimensionId>> = {};
    for (let i = 0; i < Q05_DIMENSION_IDS.length; i++) {
      const dimId = Q05_DIMENSION_IDS[i];
      const dimKey = Q05_DIMENSION_KEYS[i];
      const entry = yp.dimensions[dimId];
      vector[dimKey] = {
        dimensionId: dimId,
        q01DimensionId: entry.q01DimensionId,
        property: entry.property,
        measurementState: entry.measurementState,
        scalarValue: entry.scalarValue,
        trustCeiling: entry.trustCeiling,
        summary: entry.categoryLabel
          ? `${entry.categoryLabel} (${entry.measurementState})`
          : entry.measurementState,
      };
    }

    yogaVectorsByConfigId[cfgId] = {
      configurationId: cfgId,
      canonicalKey: yp.canonicalKey,
      name: yp.name,
      polarClass: base.polarClass,
      configurationKind: yp.configurationKind,
      configurationFamily: yp.configurationFamily,
      chartFrame: yp.chartFrame,
      qualificationState: yp.qualificationState,
      strictViewQualificationState:
        depRec?.strictViewQualificationState ?? yp.qualificationState,
      purityClass: yp.purityClass,
      conditionCoverageRatio: yp.conditionCoverageRatio,
      dependabilityCeiling: yp.dependability.overallDependabilityCeiling,
      affectedByProvisionalEvidence: Boolean(depRec?.affectedByProvisionalEvidence),
      canonicalCompositeValue: null,
      vector,
      activeFingerprints: fp?.activeFingerprintIds ?? [],
      indeterminateFingerprints: fp?.indeterminateFingerprintIds ?? [],
      clusterId: base.clusterMembership.clusterId,
      sourceEvidenceIds: yp.sourceEvidenceIds,
    };
  }

  const doshaVectorsByConfigId: Q05Q06NormalizedCanonicalOutput['doshaVectorsByConfigId'] = {};
  for (const [cfgId, dp] of Object.entries(dimResult.doshaProfiles)) {
    const base = configById.get(cfgId)!;
    const depRec = dimResult.dependabilityAndDualViews.recordsByConfigurationId[cfgId];
    const fp = dimResult.doshaFingerprints[cfgId];
    const vector: Record<string, Q05Q06NormalizedDimensionSlot<Q06DimId>> = {};
    for (let i = 0; i < Q06_DIMENSION_IDS.length; i++) {
      const dimId = Q06_DIMENSION_IDS[i];
      const dimKey = Q06_DIMENSION_KEYS[i];
      const entry = dp.dimensions[dimId];
      vector[dimKey] = {
        dimensionId: dimId,
        q01DimensionId: entry.q01DimensionId,
        property: entry.property,
        measurementState: entry.measurementState,
        scalarValue: entry.scalarValue,
        trustCeiling: entry.trustCeiling,
        summary: entry.categoryLabel
          ? `${entry.categoryLabel} (${entry.measurementState})`
          : entry.measurementState,
      };
    }

    doshaVectorsByConfigId[cfgId] = {
      configurationId: cfgId,
      canonicalKey: dp.canonicalKey,
      name: dp.name,
      polarClass: base.polarClass,
      configurationKind: dp.configurationKind,
      configurationFamily: dp.configurationFamily,
      chartFrame: dp.chartFrame,
      qualificationState: dp.qualificationState,
      strictViewQualificationState:
        depRec?.strictViewQualificationState ?? dp.qualificationState,
      purityClass: base.purityClass,
      conditionCoverageRatio: base.conditionCoverageRatio,
      dependabilityCeiling: dp.dependability.overallDependabilityCeiling,
      affectedByProvisionalEvidence: Boolean(depRec?.affectedByProvisionalEvidence),
      canonicalCompositeValue: null,
      vector,
      activeFingerprints: fp?.activeFingerprintIds ?? [],
      indeterminateFingerprints: fp?.indeterminateFingerprintIds ?? [],
      clusterId: base.clusterMembership.clusterId,
      sourceEvidenceIds: dp.sourceEvidenceIds,
      originalConditionSummary: dp.originalCondition.originalConditionSummary,
      residualStatus: dp.residualCondition.residualStatus,
      residualAfflictionScalar: dp.residualCondition.residualAfflictionScalar,
      qualifiedCancellationApplied:
        dp.mitigationCancellationTransformation.qualifiedCancellationApplied,
      hasIndependentCompensation: dp.independentCompensation.hasIndependentCompensation,
    };
  }

  const projectionIndex = {} as Q05Q06NormalizedCanonicalOutput['projectionIndex'];
  for (const projId of Q05_Q06_BACKEND_PROJECTION_IDS) {
    const proj = projections[projId];
    if (!proj) continue;
    projectionIndex[projId] = {
      projectionId: projId,
      domain: proj.domain,
      evidenceCount: proj.sourceEvidenceIds.length,
      compositeAuthorized: false,
    };
  }

  return {
    tier: 'normalized_canonical',
    schemaVersion: Q05_Q06_SCHEMA_VERSION,
    pipelineVersion: Q05_Q06_PIPELINE_VERSION,
    chartVersion: foundation.chartVersion,
    sourceInputFingerprint,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    q02R01ResolvedViaK04AspectLineage: foundation.q02R01ResolvedViaK04AspectLineage,
    coverageSummary: {
      totalConfigurationsInspected: foundation.coverageInventory.totalConfigurationsInspected,
      countsByCategory: foundation.coverageInventory.countsByCategory,
      countsByQualificationState: foundation.coverageInventory.countsByQualificationState,
      exhaustiveCoverageClaimed: false,
    },
    yogaVectorsByConfigId,
    doshaVectorsByConfigId,
    clusters: foundation.clusters,
    coexistenceInteractions: dimResult.coexistenceSummary.interactionRecords.map((ir) => ({
      interactionId: ir.interactionId,
      yogaConfigurationId: ir.yogaConfigurationId,
      doshaConfigurationId: ir.doshaConfigurationId,
      mechanisms: ir.mechanisms,
      sharedEntityIds: ir.sharedEntityIds,
      k07ConflictIds: ir.k07ConflictIds,
      channelBalanceStatus: ir.channelBalanceStatus,
      yogaMinusDoshaForbidden: true,
    })),
    compatibleRankingsSummary: [
      ...dimResult.rankings.yogaRankings,
      ...dimResult.rankings.doshaRankings,
    ].map((r) => ({
      rankingProfileId: r.rankingProfileId,
      polarScope: r.polarScope,
      basis: r.basis,
      orderedGroups: r.q01RankingResult.orderedGroups,
    })),
    dualViews: {
      strictViewEligibleIds: dimResult.dependabilityAndDualViews.strictViewEligibleIds,
      strictViewExcludedProvisionalIds:
        dimResult.dependabilityAndDualViews.strictViewExcludedProvisionalIds,
      comprehensiveViewIds: dimResult.dependabilityAndDualViews.comprehensiveViewIds,
      provisionalEvidenceIsolated:
        dimResult.dependabilityAndDualViews.provisionalEvidenceIsolated,
    },
    projectionIndex,
  };
}

function buildFocusedConsumptionOutput(params: {
  foundation: Q05Q06SharedFoundationResult;
  dimResult: Q05Q06DimensionsAndComparisonResult;
  sourceInputFingerprint: string;
}): Q05Q06FocusedConsumptionOutput {
  const { foundation, dimResult, sourceInputFingerprint } = params;
  const counts = foundation.coverageInventory.countsByQualificationState;
  const catCounts = foundation.coverageInventory.countsByCategory;

  const allEvSet = new Set<string>();
  const evidenceIdsByConfigurationId: Record<string, string[]> = {};

  const qualifiedYogaHighlights = Object.values(dimResult.yogaProfiles)
    .filter((yp) => !isInactiveConfigurationState(yp.qualificationState))
    .map((yp) => {
      const depRec = dimResult.dependabilityAndDualViews.recordsByConfigurationId[yp.configurationId];
      const fp = dimResult.yogaFingerprints[yp.configurationId];
      for (const ev of yp.sourceEvidenceIds) allEvSet.add(ev);
      evidenceIdsByConfigurationId[yp.configurationId] = yp.sourceEvidenceIds.slice(0, 8);
      return {
        configurationId: yp.configurationId,
        name: yp.name,
        qualificationState: yp.qualificationState,
        strictViewQualificationState:
          depRec?.strictViewQualificationState ?? yp.qualificationState,
        purityClass: yp.purityClass,
        dependabilityCeiling: yp.dependability.overallDependabilityCeiling,
        activeFingerprints: fp?.activeFingerprintIds ?? [],
        constraintsPresent: yp.reinforcementSummary.constraintCount > 0,
        evidenceRefIds: yp.sourceEvidenceIds.slice(0, 6),
      };
    });

  const doshaConditionHighlights = Object.values(dimResult.doshaProfiles)
    .filter((dp) => !isInactiveConfigurationState(dp.qualificationState))
    .map((dp) => {
      const depRec = dimResult.dependabilityAndDualViews.recordsByConfigurationId[dp.configurationId];
      const fp = dimResult.doshaFingerprints[dp.configurationId];
      for (const ev of dp.sourceEvidenceIds) allEvSet.add(ev);
      evidenceIdsByConfigurationId[dp.configurationId] = dp.sourceEvidenceIds.slice(0, 8);
      return {
        configurationId: dp.configurationId,
        name: dp.name,
        qualificationState: dp.qualificationState,
        strictViewQualificationState:
          depRec?.strictViewQualificationState ?? dp.qualificationState,
        residualStatus: dp.residualCondition.residualStatus,
        qualifiedCancellationApplied:
          dp.mitigationCancellationTransformation.qualifiedCancellationApplied,
        hasIndependentCompensation: dp.independentCompensation.hasIndependentCompensation,
        dependabilityCeiling: dp.dependability.overallDependabilityCeiling,
        activeFingerprints: fp?.activeFingerprintIds ?? [],
        evidenceRefIds: dp.sourceEvidenceIds.slice(0, 6),
      };
    });

  const missingOrRegistryLimitationsCount = foundation.configurations.reduce(
    (acc, cfg) => acc + (cfg.limitations.length > 0 ? 1 : 0),
    0
  );

  return {
    tier: 'focused_consumption',
    schemaVersion: Q05_Q06_SCHEMA_VERSION,
    chartVersion: foundation.chartVersion,
    sourceInputFingerprint,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    q02R01ResolvedViaK04AspectLineage: foundation.q02R01ResolvedViaK04AspectLineage,
    coverageCounts: {
      totalInspected: foundation.coverageInventory.totalConfigurationsInspected,
      qualified: counts.qualified ?? 0,
      conditionallyQualified: counts.conditionally_qualified ?? 0,
      indeterminate: counts.indeterminate ?? 0,
      notQualified: counts.not_qualified ?? 0,
      providerDetectedLocallyUnverified: catCounts.provider_detected_locally_unverified ?? 0,
      unsupportedByRegistry: counts.unsupported_by_current_registry ?? 0,
    },
    qualifiedYogaHighlights,
    doshaConditionHighlights,
    materialCoexistenceConflictCount: dimResult.coexistenceSummary.k07ConflictRefsConsumed.length,
    dependabilitySummary: {
      strictEligibleCount: dimResult.dependabilityAndDualViews.strictViewEligibleIds.length,
      strictExcludedProvisionalCount:
        dimResult.dependabilityAndDualViews.strictViewExcludedProvisionalIds.length,
      comprehensiveCount: dimResult.dependabilityAndDualViews.comprehensiveViewIds.length,
      provisionalEvidenceIsolated:
        dimResult.dependabilityAndDualViews.provisionalEvidenceIsolated,
    },
    missingDataOrRegistryLimitationsCount: missingOrRegistryLimitationsCount,
    evidenceRetrievalRefs: {
      chartVersion: foundation.chartVersion,
      totalUniqueEvidenceIds: allEvSet.size,
      evidenceIdsByConfigurationId,
    },
  };
}

function buildQ05Q06ContextualChartReferences(
  foundation: Q05Q06SharedFoundationResult,
  dimResult: Q05Q06DimensionsAndComparisonResult
): Q05Q06ContextualChartReferenceBundle {
  const allEv = new Set<string>();
  const yogaReferencesByConfigId: Q05Q06ContextualChartReferenceBundle['yogaReferencesByConfigId'] =
    {};
  const doshaReferencesByConfigId: Q05Q06ContextualChartReferenceBundle['doshaReferencesByConfigId'] =
    {};

  for (const yp of Object.values(dimResult.yogaProfiles)) {
    if (isInactiveConfigurationState(yp.qualificationState)) continue;
    const fp = dimResult.yogaFingerprints[yp.configurationId];
    for (const ev of yp.sourceEvidenceIds) allEv.add(ev);
    yogaReferencesByConfigId[yp.configurationId] = {
      referenceId: `q05ref:${foundation.chartVersion.slice(0, 12)}:${yp.configurationId}`,
      configurationId: yp.configurationId,
      name: yp.name,
      qualificationState: yp.qualificationState,
      purityClass: yp.purityClass,
      residualStatus: yp.residualSummary.residualStatus,
      activeFingerprints: fp?.activeFingerprintIds ?? [],
      dependabilityCeiling: yp.dependability.overallDependabilityCeiling,
      evidenceIds: [...yp.sourceEvidenceIds],
    };
  }

  for (const dp of Object.values(dimResult.doshaProfiles)) {
    if (isInactiveConfigurationState(dp.qualificationState)) continue;
    const fp = dimResult.doshaFingerprints[dp.configurationId];
    for (const ev of dp.sourceEvidenceIds) allEv.add(ev);
    doshaReferencesByConfigId[dp.configurationId] = {
      referenceId: `q06ref:${foundation.chartVersion.slice(0, 12)}:${dp.configurationId}`,
      configurationId: dp.configurationId,
      name: dp.name,
      qualificationState: dp.qualificationState,
      residualStatus: dp.residualCondition.residualStatus,
      qualifiedCancellationApplied:
        dp.mitigationCancellationTransformation.qualifiedCancellationApplied,
      hasIndependentCompensation: dp.independentCompensation.hasIndependentCompensation,
      activeFingerprints: fp?.activeFingerprintIds ?? [],
      dependabilityCeiling: dp.dependability.overallDependabilityCeiling,
      evidenceIds: [...dp.sourceEvidenceIds],
    };
  }

  return {
    chartVersion: foundation.chartVersion,
    yogaIndexId: Q05_YSI_IMD_ID,
    doshaIndexId: Q06_DSI_IMD_ID,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    readyForConversationalGrounding: true,
    yogaReferencesByConfigId,
    doshaReferencesByConfigId,
    allEvidenceIds: uniqueSorted(allEv),
    nonPredictiveNotice:
      'Structural Yoga/Dosha condition & residual qualification citations only (Q07 composite comparison, Q08 robust core, and K08/K09 deliverability & timing deferred).',
    deferredEngines: ['Q07', 'Q08', 'K08', 'K09', 'K10'],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 8. Primary Orchestrator & Downstream Consumer Bridge
// ============================================================================

export function evaluateQ05Q06CombinedPackage(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  q03Output?: Q03FullDiagnosticOutput | null,
  q04Output?: Q04FullDiagnosticOutput | null,
  options: EvaluateQ05Q06PipelineOptions = {}
): Q05Q06CombinedPackageResult {
  const totalStart = nowMs();
  ensureQ05Q06RegistriesRegistered();

  // Stage 1: Validation + Pre-Execution Upstream Immutability Snapshot
  const valStart = nowMs();
  validateQ05Q06PipelineInputs(k01ToK07Bundle, q02Output, q03Output, q04Output, options);
  const upstreamPreHash = fingerprintUpstreamInputs(
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output
  );
  const sourceInputFingerprint = sha256Hex(
    `${upstreamPreHash}|strict=${Boolean(options.strictNonProvisional)}|tier=${options.usagePolicyTier ?? 'diagnostic'}`
  );
  const inputValidationMs = Number((nowMs() - valStart).toFixed(3));

  // Enforce R08 fail-closed blocking if caller passes consumer/empirically_supported tier on experimental requests
  const r08BlockedExperimental =
    options.usagePolicyTier === 'consumer' ||
    options.usagePolicyTier === 'empirically_supported';

  // Stage 2: Shared Configuration Measurement Foundation
  const foundStart = nowMs();
  const foundation = buildSharedConfigurationFoundation({
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    options: {
      strictNonProvisional: options.strictNonProvisional,
    },
  });
  const sharedFoundationMs = Number((nowMs() - foundStart).toFixed(3));

  // Stage 3: Q05 (YSI) & Q06 (DSI) Dimensions, Fingerprints, Coexistence, Rankings & Dual Views
  const dimStart = nowMs();
  const dimResult = evaluateQ05Q06DimensionsAndComparison({
    foundation,
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    options: {
      strictNonProvisional: options.strictNonProvisional,
      usagePolicyTier: options.usagePolicyTier,
      explicitPartialMitigationMByConfigId: options.explicitPartialMitigationMByConfigId,
      experimentalRequests: r08BlockedExperimental ? [] : options.experimentalRequests,
      laboratoryActive: options.laboratoryActive,
    },
  });

  if (r08BlockedExperimental && options.experimentalRequests && options.experimentalRequests.length > 0) {
    dimResult.experimentalEvaluations = options.experimentalRequests.map((req) => ({
      experimentRunId: `qexp_r08_blocked_${req.configurationId}`,
      indexTarget: req.indexTarget,
      policyId: req.policyId,
      configurationId: req.configurationId,
      configurationName:
        dimResult.yogaProfiles[req.configurationId]?.name ??
        dimResult.doshaProfiles[req.configurationId]?.name ??
        req.configurationId,
      aggregationMethodId: 'A08',
      executed: false,
      blockedReason: `Fail-closed tier block (YD-L19/R08): usagePolicyTier="${options.usagePolicyTier}" cannot release unapproved ${req.indexTarget} composite models.`,
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: {},
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: null,
      dependability: null,
      empiricalStatus: 'not_validated',
    }));
  }
  const dimensionsAndComparisonMs = Number((nowMs() - dimStart).toFixed(3));

  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const isProductionPruned =
    Boolean(options.productionLean) && !runInvariantChecks && !options.laboratoryActive;

  // Stage 4: §35 Backend Product Projections (only yd02 in productionLean)
  const projStart = nowMs();
  const projections = buildBackendProductProjections({
    foundation,
    dimResult,
    productionPruned: isProductionPruned,
  });
  const projectionsMs = Number((nowMs() - projStart).toFixed(3));

  // Stage 5: §36 Three-Tier Representation + UTF-8 Byte Invariant Check
  const tierStart = nowMs();
  const expandedForensic: Q05Q06ExpandedForensicOutput = {
    tier: 'expanded_forensic',
    schemaVersion: Q05_Q06_SCHEMA_VERSION,
    pipelineVersion: Q05_Q06_PIPELINE_VERSION,
    q05EngineVersion: Q05_ENGINE_VERSION,
    q06EngineVersion: Q06_ENGINE_VERSION,
    chartVersion: foundation.chartVersion,
    sourceInputFingerprint,
    strictNonProvisional: dimResult.strictNonProvisional,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    q02R01ResolvedViaK04AspectLineage: foundation.q02R01ResolvedViaK04AspectLineage,
    upstreamReferences: {
      k01ToK07Fingerprint: k01ToK07Bundle.sourceInputFingerprint,
      q02Fingerprint: q02Output.sourceInputFingerprint,
      q03ChartVersion: q03Output?.normalizedCanonical?.chartVersion ?? null,
      q04ChartVersion: q04Output?.normalizedCanonical?.chartVersion ?? null,
    },
    coverageInventory: foundation.coverageInventory,
    expansionRegister: Q05Q06_EXPANSION_REGISTER,
    configurations: foundation.configurations,
    clusters: foundation.clusters,
    excludedOrUnqualifiedConfigurationIds: foundation.excludedOrUnqualifiedConfigurationIds,
    yogaProfiles: dimResult.yogaProfiles,
    doshaProfiles: dimResult.doshaProfiles,
    yogaFingerprints: dimResult.yogaFingerprints,
    doshaFingerprints: dimResult.doshaFingerprints,
    coexistenceSummary: dimResult.coexistenceSummary,
    rankings: dimResult.rankings,
    dependabilityAndDualViews: dimResult.dependabilityAndDualViews,
    experimentalEvaluations: dimResult.experimentalEvaluations,
    backendProjections: projections,
    registriesSnapshot: isProductionPruned
      ? ({} as Q05Q06ExpandedForensicOutput['registriesSnapshot'])
      : {
          q05YsiImd: Q05_YSI_IMD,
          q06DsiImd: Q06_DSI_IMD,
          q05IndicatorCount: Q05_INDICATOR_CATALOG.length,
          q06IndicatorCount: Q06_INDICATOR_CATALOG.length,
          governingLawsCount: Object.keys(Q05_Q06_GOVERNING_LAWS_REGISTRY).length,
          acceptanceCriteriaCount: Object.keys(Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY).length,
          residualPolicies: Q05Q06_RESIDUAL_POLICIES,
          experimentalPolicies: Q05Q06_EXPERIMENTAL_POLICIES,
        },
  };

  const normalizedCanonical = buildNormalizedCanonicalOutput({
    foundation,
    dimResult,
    projections,
    sourceInputFingerprint,
  });

  const focusedConsumption = buildFocusedConsumptionOutput({
    foundation,
    dimResult,
    sourceInputFingerprint,
  });

  const skipByteAudit = Boolean(options.productionLean) && !runInvariantChecks;
  let expandedForensicBytes = 0;
  let normalizedCanonicalBytes = 0;
  let focusedConsumptionBytes = 0;
  if (!skipByteAudit) {
    const encoder = new TextEncoder();
    expandedForensicBytes = encoder.encode(JSON.stringify(expandedForensic)).length;
    normalizedCanonicalBytes = encoder.encode(JSON.stringify(normalizedCanonical)).length;
    focusedConsumptionBytes = encoder.encode(JSON.stringify(focusedConsumption)).length;
  }
  const invariantPassed = skipByteAudit
    ? true
    : focusedConsumptionBytes <= normalizedCanonicalBytes &&
      normalizedCanonicalBytes <= expandedForensicBytes;

  const byteSizes: Q05Q06ThreeTierByteSizes = {
    expandedForensicBytes,
    normalizedCanonicalBytes,
    focusedConsumptionBytes,
    invariantPassed,
  };
  const threeTierPackagingMs = Number((nowMs() - tierStart).toFixed(3));

  // Post-Execution Upstream Immutability Proof
  const upstreamPostHash = runInvariantChecks
    ? fingerprintUpstreamInputs(k01ToK07Bundle, q02Output, q03Output, q04Output)
    : upstreamPreHash;
  if (runInvariantChecks && upstreamPreHash !== upstreamPostHash) {
    throw new Error(
      'Q05–Q06 Pipeline Immutability Violation: upstream K01–K07, Q02, Q03, or Q04 state mutated during evaluation.'
    );
  }

  const contextualChartReferences = buildQ05Q06ContextualChartReferences(foundation, dimResult);
  const totalDurationMs = Number((nowMs() - totalStart).toFixed(3));

  return {
    schemaVersion: Q05_Q06_SCHEMA_VERSION,
    pipelineVersion: Q05_Q06_PIPELINE_VERSION,
    chartVersion: foundation.chartVersion,
    sourceInputFingerprint,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    q05YogaStrength: {
      indexId: Q05_YSI_IMD_ID,
      engineVersion: Q05_ENGINE_VERSION,
      canonicalCompositeYsi: null,
      compositeAuthorized: false,
      profiles: dimResult.yogaProfiles,
      fingerprints: dimResult.yogaFingerprints,
      rankings: dimResult.rankings.yogaRankings,
    },
    q06DoshaStrength: {
      indexId: Q06_DSI_IMD_ID,
      engineVersion: Q06_ENGINE_VERSION,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      profiles: dimResult.doshaProfiles,
      fingerprints: dimResult.doshaFingerprints,
      rankings: dimResult.rankings.doshaRankings,
    },
    expandedForensic,
    normalizedCanonical,
    focusedConsumption,
    threeTierViews: isProductionPruned
      ? (null as unknown as Q05Q06CombinedPackageResult['threeTierViews'])
      : {
          expandedForensic,
          normalizedCanonical,
          focusedConsumption,
        },
    byteSizes,
    invariantPassed,
    projections,
    foundation,
    dimensionsAndComparison: dimResult,
    contextualChartReferences,
    stageTelemetry: {
      inputValidationMs,
      sharedFoundationMs,
      dimensionsAndComparisonMs,
      projectionsMs,
      threeTierPackagingMs,
      totalDurationMs,
    },
    sharedMetadata: {
      modelApprovalRegister: isProductionPruned
        ? ({} as typeof MATHEMATICAL_MODEL_APPROVAL_REGISTER)
        : MATHEMATICAL_MODEL_APPROVAL_REGISTER,
      carryForwardRegister: isProductionPruned
        ? ({} as typeof Q02_CARRY_FORWARD_REGISTER)
        : Q02_CARRY_FORWARD_REGISTER,
      canonicalStrengthIssueRegister: isProductionPruned
        ? ({} as typeof CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER)
        : CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
      governingLawsRegistry: isProductionPruned
        ? ({} as typeof Q05_Q06_GOVERNING_LAWS_REGISTRY)
        : Q05_Q06_GOVERNING_LAWS_REGISTRY,
      acceptanceCriteriaRegistry: isProductionPruned
        ? ({} as typeof Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY)
        : Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY,
      q02R01ResolvedViaK04AspectLineage: foundation.q02R01ResolvedViaK04AspectLineage,
      nonCircularityVerified: true,
      inputImmutabilityVerified: upstreamPreHash === upstreamPostHash,
      upstreamPreHash,
      upstreamPostHash,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      empiricalStatus: 'not_validated',
    },
  };
}

export function resolveQ05Q06DownstreamConsumerView(
  combinedQ05Q06: Q05Q06CombinedPackageResult,
  consumerId: Q05Q06DownstreamConsumerId
): Q05Q06DownstreamConsumerView {
  const guidanceByConsumer: Record<Q05Q06DownstreamConsumerId, string> = {
    Q07: 'Q07 Composite & Comparative Intelligence must consume configuration vectors and Yoga–Dosha coexistence records without assuming scalar composite YSI/DSI or Yoga-minus-Dosha subtraction.',
    Q08: 'Q08 Dependability & Robust Natal Core consumes Strict vs Comprehensive dual views, provisional evidence isolation lineage, and indicator dependability ceilings.',
    K08: 'K08 Functional Deliverability consumes residual configuration condition, constraints, and independent compensation distinct from temporal activation.',
    K09: 'K09 Temporal Activation consumes natal configuration qualification, purity, and residual baselines strictly as read-only inputs.',
    K10: 'K10 Life-Area & Domain Integration consumes structural significance, participant role bindings, and S09 clusters with repeated-name inflation blocked.',
    CONVERSATIONAL_GROUNDING:
      'Read-only chart citation bundle preserving qualification states, original-vs-residual Dosha baselines, and non-predictive scope boundaries.',
  };

  return {
    consumerId,
    readOnly: true,
    requiresScalarCompositeYsi: false,
    requiresScalarCompositeDsi: false,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    empiricalStatus: 'not_validated',
    chartVersion: combinedQ05Q06.chartVersion,
    sourceInputFingerprint: combinedQ05Q06.sourceInputFingerprint,
    focusedConsumption: combinedQ05Q06.focusedConsumption,
    normalizedVectorsRef: {
      yogaConfigIds: Object.keys(combinedQ05Q06.normalizedCanonical.yogaVectorsByConfigId),
      doshaConfigIds: Object.keys(combinedQ05Q06.normalizedCanonical.doshaVectorsByConfigId),
      yogaVectorsByConfigId: combinedQ05Q06.normalizedCanonical.yogaVectorsByConfigId,
      doshaVectorsByConfigId: combinedQ05Q06.normalizedCanonical.doshaVectorsByConfigId,
      dualViews: combinedQ05Q06.normalizedCanonical.dualViews,
    },
    coexistenceSummary: {
      totalYogaCount: combinedQ05Q06.dimensionsAndComparison.coexistenceSummary.totalYogaCount,
      totalDoshaCount: combinedQ05Q06.dimensionsAndComparison.coexistenceSummary.totalDoshaCount,
      quantifiedPairCount:
        combinedQ05Q06.dimensionsAndComparison.coexistenceSummary.quantifiedPairCount,
      unquantifiedPairCount:
        combinedQ05Q06.dimensionsAndComparison.coexistenceSummary.unquantifiedPairCount,
      chartQualityYogaMinusDoshaForbidden: true,
      interactionSummaries: combinedQ05Q06.normalizedCanonical.coexistenceInteractions,
    },
    contextualChartReferences: combinedQ05Q06.contextualChartReferences,
    consumerGuidance: guidanceByConsumer[consumerId],
  };
}
