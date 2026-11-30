/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 (CQIF) Contracts
 *
 * Common Quantitative Intelligence Framework (CQIF, Spec v1.0).
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 *
 * Sits strictly downstream of K01–K07 and upstream of future Q02–Q08 / K08–K10 modules.
 * Enforces:
 *  - Closed 12-property epistemic taxonomy (QI01)
 *  - Scale compatibility, polarity alignment (QI03), and ordinal preservation (QI04)
 *  - Non-numeric AC1–AC6 authority isolation (QI02)
 *  - Non-fabrication (QI05) and non-circularity/independence (QI06)
 *  - Empirical honesty (`empiricalStatus: 'not_validated'`, nullable `compositeValue: null`, QI07)
 */

import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  EvidenceEntityRef,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';
import type { TemporalScope } from '../v2Engine/types';
import type {
  InteractionOperationClass,
  InteractionInputDependencyMode,
  InteractionTargetProperty,
  K05MechanismId,
  ThreeValuedLogicValue,
} from './k05Types';

export const Q01_FRAMEWORK_VERSION = 'q01.1.0' as const;
export const Q01_REGISTRY_VERSION = 'q01.registry.1.0' as const;
export const Q01_QIP_SCHEMA_VERSION = 'q01.qip.1.0' as const;
export const Q01_IMD_SCHEMA_VERSION = 'q01.imd.1.0' as const;

// ============================================================================
// 1. Closed 12-Property Taxonomy & 8 Measurement States
// ============================================================================

export const Q01_MEASUREMENT_PROPERTIES = [
  'existence',
  'capacity',
  'integrity',
  'potency',
  'stability',
  'authority',
  'influence',
  'orientation',
  'resilience',
  'deliverability',
  'activation',
  'dependability',
] as const;

export type Q01MeasurementProperty = (typeof Q01_MEASUREMENT_PROPERTIES)[number];

export const Q01_MEASUREMENT_PROPERTY_DESCRIPTIONS: Readonly<
  Record<Q01MeasurementProperty, string>
> = Object.freeze({
  existence: 'Presence, formation qualification, or binary/three-valued structural existence.',
  capacity: 'Intrinsic quantitative resource or strength capacity (e.g., Shadbala ratio, Ashtakavarga bindus).',
  integrity: 'Positional, divisional, or structural soundness free of compromise.',
  potency: 'Effective intensity or expression capability when qualified.',
  stability: 'Kinematic, boundary, or cross-frame steadiness against perturbation.',
  authority: 'Contextual governance, lordship, or objective-scoped structural weight (non-numeric AC* isolated).',
  influence: 'Directional relational or aspectual reach across chart entities.',
  orientation: 'Polarity, benefic/malefic inclination, or functional alignment.',
  resilience: 'Resistance, mitigation, or independent compensation capacity under stress.',
  deliverability: 'Structural pathway readiness for downstream manifestation (deferred to K08).',
  activation: 'Temporal readiness or dasha/transit triggering state (quarantined to K09).',
  dependability: 'Epistemic trustworthiness, completeness, sensitivity stability, and verification ceiling.',
});

export const Q01_MEASUREMENT_STATES = [
  'measured',
  'provisional',
  'not_applicable',
  'missing',
  'indeterminate',
  'excluded',
  'deferred',
  'conflicting',
] as const;

export type Q01MeasurementState = (typeof Q01_MEASUREMENT_STATES)[number];

// ============================================================================
// 2. Scale Compatibility, Polarity, & Dimensionality Contracts
// ============================================================================

export const Q01_SCALE_TYPES = [
  'binary',
  'ordinal',
  'bounded_interval',
  'ratio',
  'signed_balance',
  'angular_arc',
  'structural_density',
  'rate_per_horizon',
] as const;

export type Q01ScaleType = (typeof Q01_SCALE_TYPES)[number];

export type Q01Polarity =
  | 'benefic_supportive'
  | 'malefic_constraining'
  | 'neutral'
  | 'bidirectional_signed';

export type Q01DirectionalOrientation =
  | 'higher_is_stronger'
  | 'lower_is_stronger'
  | 'closer_to_zero_is_stronger'
  | 'signed_polarity_preserved'
  | 'non_directional';

export interface Q01CardinalizationPolicy {
  policyId: string;
  name: string;
  scaleType: 'ordinal';
  justification: string;
  levelMapping: Readonly<Record<string, number>>;
  monotonicityVerified: true;
  empiricalStatus: 'not_validated';
}

export interface Q01ScaleContract {
  scaleType: Q01ScaleType;
  unit: string;
  polarity: Q01Polarity;
  orientation: Q01DirectionalOrientation;
  /**
   * QI04: Ordinal scales MUST default to `isCardinalized: false` and cannot
   * silently be added or averaged as cardinal integers unless converted under
   * an explicit registered `N04` `Q01CardinalizationPolicy`.
   */
  isCardinalized: boolean;
  explicitConversionMethodId?: Q01NormalizationMethodId | null;
  cardinalizationPolicyId?: string | null;
  bounds?: { min: number; max: number } | null;
  compatibleWithUnits?: readonly string[];
}

// ============================================================================
// 3. Seven Epistemic Invariants (QI01–QI07) & Typed Error / Violation Contracts
// ============================================================================

export const Q01_INVARIANT_IDS = [
  'QI01',
  'QI02',
  'QI03',
  'QI04',
  'QI05',
  'QI06',
  'QI07',
] as const;

export type Q01InvariantId = (typeof Q01_INVARIANT_IDS)[number];

export interface Q01InvariantSpec {
  invariantId: Q01InvariantId;
  title: string;
  rule: string;
}

export const Q01_INVARIANT_CATALOG: Readonly<Record<Q01InvariantId, Q01InvariantSpec>> =
  Object.freeze({
    QI01: {
      invariantId: 'QI01',
      title: 'Property Isolation',
      rule: 'Incompatible measurement properties must never be mixed in a single indicator or compensatory dimension.',
    },
    QI02: {
      invariantId: 'QI02',
      title: 'Non-Numeric Authority Isolation',
      rule: 'K03 authority classifications (AC1–AC6) must never be coerced into numeric weights or multipliers.',
    },
    QI03: {
      invariantId: 'QI03',
      title: 'Directionality & Polarity Alignment',
      rule: 'Signed polarity (benefic/supportive vs malefic/constraining) must never invert or collapse silently.',
    },
    QI04: {
      invariantId: 'QI04',
      title: 'Ordinal Preservation & Explicit Weighting',
      rule: 'Ordinal scales cannot be treated as cardinal numbers without explicit N04 policy; omitted weights never default to silent equal weights.',
    },
    QI05: {
      invariantId: 'QI05',
      title: 'Non-Fabrication',
      rule: 'Missing baseline measurements or denominators are never fabricated or silently coerced to zero.',
    },
    QI06: {
      invariantId: 'QI06',
      title: 'Non-Circularity & Evidence Independence',
      rule: 'Overlapping mathematical siblings (e.g., Shadbala total + subcomponents, BAV + Prastara) are deduplicated and upstream K01–K07 layers remain immutable.',
    },
    QI07: {
      invariantId: 'QI07',
      title: 'Empirical Honesty & Usage Policy Governance',
      rule: 'All Q01 artifacts remain empiricalStatus="not_validated", consumer/empirically_supported tiers remain blocked, and compositeValue stays null unless authorized by a valid IMD.',
    },
  });

export interface Q01GovernanceViolation {
  violationId: string;
  invariantId: Q01InvariantId;
  severity: 'blocking' | 'warning';
  code: string;
  message: string;
  entityId: string | null;
  dimensionId: string | null;
  indexId: string | null;
  evidenceIds: string[];
}

export class Q01PropertyIsolationError extends Error {
  readonly invariantId = 'QI01' as const;
  readonly expectedProperty: Q01MeasurementProperty;
  readonly actualProperties: Q01MeasurementProperty[];

  constructor(
    message: string,
    expectedProperty: Q01MeasurementProperty,
    actualProperties: Q01MeasurementProperty[]
  ) {
    super(message);
    this.name = 'Q01PropertyIsolationError';
    this.expectedProperty = expectedProperty;
    this.actualProperties = actualProperties;
  }
}

export class Q01AuthorityMultiplierError extends Error {
  readonly invariantId = 'QI02' as const;
  readonly offendingToken: string;

  constructor(offendingToken: string, detail?: string) {
    super(
      detail ||
        `QI02 violation: Authority code "${offendingToken}" cannot be used as a numeric weight multiplier or scalar factor.`
    );
    this.name = 'Q01AuthorityMultiplierError';
    this.offendingToken = offendingToken;
  }
}

export class Q01ScaleCompatibilityError extends Error {
  readonly invariantId: 'QI03' | 'QI04';
  readonly scaleType: Q01ScaleType;

  constructor(invariantId: 'QI03' | 'QI04', scaleType: Q01ScaleType, message: string) {
    super(message);
    this.name = 'Q01ScaleCompatibilityError';
    this.invariantId = invariantId;
    this.scaleType = scaleType;
  }
}

export class Q01NonFabricationError extends Error {
  readonly invariantId = 'QI05' as const;
  constructor(message: string) {
    super(message);
    this.name = 'Q01NonFabricationError';
  }
}

export class Q01IndependenceViolationError extends Error {
  readonly invariantId = 'QI06' as const;
  readonly overlapGroupId: string | null;

  constructor(message: string, overlapGroupId: string | null = null) {
    super(message);
    this.name = 'Q01IndependenceViolationError';
    this.overlapGroupId = overlapGroupId;
  }
}

export class Q01UsagePolicyBlockedError extends Error {
  readonly invariantId = 'QI07' as const;
  readonly entityId: string;
  readonly requestedTier: Q01UsagePolicyTier;
  readonly empiricalStatus: EmpiricalValidationStatus;

  constructor(
    entityId: string,
    requestedTier: Q01UsagePolicyTier,
    empiricalStatus: EmpiricalValidationStatus,
    reason: string
  ) {
    super(reason);
    this.name = 'Q01UsagePolicyBlockedError';
    this.entityId = entityId;
    this.requestedTier = requestedTier;
    this.empiricalStatus = empiricalStatus;
  }
}

export class Q01EligibilityGateError extends Error {
  readonly gateId: Q01GateId;
  readonly reasonCode: string;

  constructor(gateId: Q01GateId, reasonCode: string, message: string) {
    super(message);
    this.name = 'Q01EligibilityGateError';
    this.gateId = gateId;
    this.reasonCode = reasonCode;
  }
}

// ============================================================================
// 4. Method IDs, Usage Policies & 5 Dimension Types
// ============================================================================

export const Q01_USAGE_POLICY_TIERS = [
  'experimental',
  'diagnostic',
  'analytical',
  'consumer',
  'empirically_supported',
] as const;

export type Q01UsagePolicyTier = (typeof Q01_USAGE_POLICY_TIERS)[number];

export const Q01_MEASUREMENT_MODEL_CLASSES = [
  'verified_mathematical_measurement',
  'established_classical_calculation',
  'transparent_deterministic_structural_measurement',
  'provisional_proprietary_analytical_model',
  'experimental_composite',
  'empirically_supported_predictive_model',
] as const;

export type Q01MeasurementModelClass = (typeof Q01_MEASUREMENT_MODEL_CLASSES)[number];

export type Q01SaturationModelId = 'hyperbolic_saturation' | 'exponential_saturation';

export type Q01PiecewiseBoundarySemantics = 'clamp' | 'reject_out_of_range' | 'extrapolate';

export interface Q01DistributionContract {
  populationId: string;
  referencePopulationCompatible: boolean;
  cohortSize: number;
  method: 'percentile' | 'z_score';
  referenceValues?: readonly number[];
  referenceMean?: number;
  referenceSd?: number;
  tieHandling?: 'midrank' | 'minrank' | 'maxrank';
  chartPopulationCalibrationAttempt?: boolean;
  provenanceNote: string;
}

export interface Q01PrerequisiteState {
  id: string;
  state: 'fulfilled' | 'failed' | 'indeterminate';
  reason?: string;
}

export interface Q01SequentialTransformationStep {
  stepId: string;
  order: number;
  operation: 'multiply' | 'add' | 'cap' | 'floor' | 'scale_clamp';
  value: number;
  minBound?: number;
  maxBound?: number;
  k05OrderKey?: string;
  provenanceNote?: string;
}

export const Q01_DIMENSION_TYPES = [
  'compensatory',
  'complementary',
  'mandatory_prerequisite',
  'alternative_sufficient',
  'non_aggregatable',
] as const;

export type Q01DimensionType = (typeof Q01_DIMENSION_TYPES)[number];

export const Q01_NORMALIZATION_METHOD_IDS = [
  'N01',
  'N02',
  'N03',
  'N04',
  'N05',
  'N06',
  'N07',
  'N08',
] as const;
export type Q01NormalizationMethodId = (typeof Q01_NORMALIZATION_METHOD_IDS)[number];

export const Q01_AGGREGATION_METHOD_IDS = [
  'A01',
  'A02',
  'A03',
  'A04',
  'A05',
  'A06',
  'A07',
  'A08',
] as const;
export type Q01AggregationMethodId = (typeof Q01_AGGREGATION_METHOD_IDS)[number];

export const Q01_WEIGHTING_POLICY_IDS = [
  'W01',
  'W02',
  'W03',
  'W04',
  'W05',
  'W06',
] as const;
export type Q01WeightingPolicyId = (typeof Q01_WEIGHTING_POLICY_IDS)[number];

export const Q01_SENSITIVITY_SCENARIO_IDS = [
  'QS01',
  'QS02',
  'QS03',
  'QS04',
  'QS05',
  'QS06',
] as const;
export type Q01SensitivityScenarioId = (typeof Q01_SENSITIVITY_SCENARIO_IDS)[number];

export const Q01_RANKING_MODE_IDS = [
  'QM01',
  'QM02',
  'QM03',
  'QM04',
  'QM05',
  'QM06',
] as const;
export type Q01RankingModeId = (typeof Q01_RANKING_MODE_IDS)[number];

export const Q01_EXPERIMENT_MODE_IDS = [
  'QE01',
  'QE02',
  'QE03',
  'QE04',
  'QE05',
  'QE06',
] as const;
export type Q01ExperimentModeId = (typeof Q01_EXPERIMENT_MODE_IDS)[number];

export const Q01_EXPLANATION_METHOD_IDS = [
  'QX01',
  'QX02',
  'QX03',
  'QX04',
] as const;
export type Q01ExplanationMethodId = (typeof Q01_EXPLANATION_METHOD_IDS)[number];

// ============================================================================
// 5. Eligibility Gates (G01–G10) Contracts
// ============================================================================

export const Q01_ELIGIBILITY_GATE_IDS = [
  'G01',
  'G02',
  'G03',
  'G04',
  'G05',
  'G06',
  'G07',
  'G08',
  'G09',
  'G10',
] as const;

export type Q01GateId = (typeof Q01_ELIGIBILITY_GATE_IDS)[number];

export type Q01GateAction = 'pass' | 'pass_with_taint' | 'exclude' | 'block';

export interface Q01GateCheckResult {
  gateId: Q01GateId;
  gateName: string;
  passed: boolean;
  action: Q01GateAction;
  reasonCode: string;
  message: string;
  affectedEvidenceIds: string[];
  taintFlags: string[];
}

export interface Q01GatingAuditRecord {
  auditId: string;
  indexId: string;
  dimensionId: string;
  indicatorKey: string;
  entityId: string;
  subjectName: PlanetaryStateSubjectName | string;
  targetProperty: Q01MeasurementProperty;
  overallEligible: boolean;
  resultingMeasurementState: Q01MeasurementState;
  trustCeiling: PropagatedTrustLevel;
  gateResults: Q01GateCheckResult[];
  blockingGates: Q01GateId[];
  taintFlags: string[];
  acceptedEvidenceIds: string[];
  excludedEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface Q01EligibilityCandidate {
  indexId: string;
  dimensionId: string;
  indicatorKey: string;
  entityRef: EvidenceEntityRef;
  subjectName: PlanetaryStateSubjectName | string;
  /**
   * Property of this specific indicator measurement.
   */
  targetProperty: Q01MeasurementProperty;
  /**
   * Expected property of the containing dimension (checked by G06 / QI01).
   */
  dimensionProperty?: Q01MeasurementProperty;
  dimensionType?: Q01DimensionType;
  scale: Q01ScaleContract;
  expectedFrame: CanonicalEvidenceFrame;
  expectedTemporalScope: TemporalScope;
  allowCrossFrameContract?: {
    explicitContractId: string;
    frames: readonly CanonicalEvidenceFrame[];
  } | null;
  allowProvisionalEvidence: boolean;
  strictNonProvisional: boolean;
  requirePrimaryAuthority?: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
  normalizationMethodId: string;
  aggregationMethodId: string;
  weightingPolicyId?: string | null;
  ruleId?: string | null;
  domainKind?: 'shadbala' | 'ashtakavarga' | 'operating_condition' | 'dignity' | 'general';
  evidenceIds: string[];
  modelClass?: Q01MeasurementModelClass;
  consumerDisclosureVerified?: boolean;
  calibrationEvidenceId?: string | null;
  /**
   * Optional explicit numeric multiplier token if caller attempted to bind AC* code as weight.
   */
  proposedWeightMultiplierRef?: string | null;
  /**
   * Optional explicit raw numeric value when testing non-fabrication / missing inputs.
   */
  rawNumericPresent?: boolean;
}

// ============================================================================
// 6. 5-Class Evidence Independence & Overlap Adapter Contracts
// ============================================================================

export const Q01_INDEPENDENCE_CLASSES = [
  'independent',
  'shared_upstream_dependency',
  'partial_mathematical_overlap',
  'exact_duplicate',
  'distinct_analytical_significance',
] as const;

export type Q01IndependenceClass = (typeof Q01_INDEPENDENCE_CLASSES)[number];

export interface Q01IndependencePairClassification {
  pairId: string;
  evidenceIdA: string;
  evidenceIdB: string;
  independenceClass: Q01IndependenceClass;
  doubleCountingRisk: boolean;
  distinctAnalyticalLensPreserved: boolean;
  sharedUpstreamIds: string[];
  sharedMetrics: string[];
  rationale: string;
}

export interface Q01OverlapGroupResolution {
  overlapGroupId: string;
  category:
    | 'shadbala_aggregate_vs_subcomponents'
    | 'ashtakavarga_prastara_vs_bav'
    | 'vimshopaka_multi_scheme'
    | 'bhavabala_canonical_vs_provider'
    | 'exact_duplicate_group'
    | 'other_partial_overlap';
  primaryEvidenceId: string;
  excludedSiblingEvidenceIds: string[];
  rationale: string;
}

export interface Q01IndependenceAuditRecord {
  auditId: string;
  entityId: string;
  indexId: string;
  dimensionId: string;
  candidateEvidenceIds: string[];
  acceptedEvidenceIds: string[];
  excludedDoubleCountIds: string[];
  preservedDistinctLensIds: string[];
  pairClassifications: Q01IndependencePairClassification[];
  overlapGroups: Q01OverlapGroupResolution[];
  countsByClass: Record<Q01IndependenceClass, number>;
  doubleCountingBlockedCount: number;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 7. K05 Modification-Aware Transition Adapter Contracts
// ============================================================================

export type Q01TransitionSeparationFlag =
  | 'I05_cancellation'
  | 'I06_independent_compensation'
  | 'I04_attenuation'
  | 'I08_limitation_cap'
  | 'I03_reinforcement'
  | 'I07_transformation'
  | 'mixed_mechanisms'
  | 'unmodified';

export interface Q01AppliedModifierTrace {
  modificationId: string;
  ruleId: string;
  ruleVersion: string;
  mechanism: K05MechanismId;
  executionOrder: number;
  operationClass: InteractionOperationClass;
  inputDependencyMode: InteractionInputDependencyMode;
  summary: string;
  deltaDescription: string;
  categoricalOutcome: string;
  alreadyResolvedInK05: true;
  reapplicationBlocked: boolean;
}

export interface Q01TransitionAuditRecord {
  transitionId: string;
  entityId: string;
  entityRef: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  q01Property: Q01MeasurementProperty | null;
  originalValue: number | null;
  originalStatus: string;
  originalQualitativeClass: string | null;
  appliedModifiers: Q01AppliedModifierTrace[];
  modifiedValue: number | null;
  modifiedStatus: string;
  modifiedQualitativeClass: string | null;
  residualConstraints: string[];
  residualStatus: 'retained' | 'mitigated_partial' | 'unmitigated' | 'unresolved' | 'none';
  independentCompensation: string[];
  separationFlag: Q01TransitionSeparationFlag;
  isI05Cancellation: boolean;
  isI06Compensation: boolean;
  alreadyAppliedK05OrderKeys: string[];
  doubleApplicationPreventedCount: number;
  trustCeiling: PropagatedTrustLevel;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 8. IndexDefinition (IMD), QIR, QDR & Root QIP (16 Collections)
// ============================================================================

export interface Q01IndicatorSpec {
  indicatorKey: string;
  label: string;
  property: Q01MeasurementProperty;
  scale: Q01ScaleContract;
  normalizationMethodId: Q01NormalizationMethodId;
  requiredFrame: CanonicalEvidenceFrame;
  temporalScope: TemporalScope;
  observationCodes: readonly string[];
  mandatory: boolean;
  optionalRedistributable: boolean;
  domainKind?: 'shadbala' | 'ashtakavarga' | 'operating_condition' | 'dignity' | 'general';
}

export interface Q01DimensionDefinition {
  dimensionId: string;
  label: string;
  property: Q01MeasurementProperty;
  dimensionType: Q01DimensionType;
  mandatory: boolean;
  optionalRedistributable: boolean;
  aggregationMethodId: Q01AggregationMethodId;
  weightingPolicyId: Q01WeightingPolicyId | null;
  explicitWeights?: Readonly<Record<string, number>> | null;
  indicatorSpecs: readonly Q01IndicatorSpec[];
  prerequisiteStates?: readonly Q01PrerequisiteState[];
  conditionalSubAggregationMethodId?: 'A01' | 'A02' | 'A03' | 'A04';
  transformationSteps?: readonly Q01SequentialTransformationStep[];
  interactionBounds?: { min: number; max: number } | null;
  sufficientAlternativeKeys?: readonly string[];
  sufficiencyThreshold?: number;
}

export interface IndexDefinition {
  schemaVersion: typeof Q01_IMD_SCHEMA_VERSION;
  indexId: string;
  name: string;
  version: string;
  description: string;
  targetScope: 'planet' | 'lunar_node' | 'house' | 'ascendant' | 'configuration' | 'chart' | 'synthetic_fixture';
  isSyntheticFixture: boolean;
  notAstrologicallyValidated?: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
  modelClass?: Q01MeasurementModelClass;
  consumerDisclosureVerified?: boolean;
  calibrationEvidenceId?: string | null;
  allowedFrames: readonly CanonicalEvidenceFrame[];
  temporalScope: TemporalScope;
  allowCrossFrameContract?: {
    explicitContractId: string;
    frames: readonly CanonicalEvidenceFrame[];
  } | null;
  allowProvisionalEvidence: boolean;
  strictNonProvisional: boolean;
  dimensions: readonly Q01DimensionDefinition[];
  topLevelAggregationMethodId: Q01AggregationMethodId | null;
  topLevelWeightingPolicyId: Q01WeightingPolicyId | null;
  topLevelWeights?: Readonly<Record<string, number>> | null;
  /**
   * Must be `false` for non-composite proofs or any index containing `non_aggregatable`
   * top-level aggregation. When `false`, `compositeValue` MUST remain `null`.
   */
  compositeAggregationAuthorized: boolean;
  nonCompositeReason: string | null;
  empiricalStatus: 'not_validated';
}

export interface QuantitativeIndicatorRecord {
  indicatorId: string;
  indexId: string;
  dimensionId: string;
  indicatorKey: string;
  entityId: string;
  entityRef: EvidenceEntityRef;
  property: Q01MeasurementProperty;
  scale: Q01ScaleContract;
  measurementState: Q01MeasurementState;
  rawValue: number | string | boolean | null;
  normalizedValue: number | null;
  normalizationMethodId: Q01NormalizationMethodId | 'k05_three_valued_qualification';
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  gatingAuditId: string;
  independenceAuditId: string | null;
  transitionAuditId: string | null;
  limitations: string[];
  clamped?: boolean;
  clampBounds?: { min: number; max: number } | null;
  isDescriptiveOnly?: boolean;
  circularDiagnostics?: {
    angleADeg: number;
    angleBDeg: number;
    shortestArcDeg: number;
    directedArcDeg: number;
  } | null;
  distributionDetails?: Record<string, unknown> | null;
  ordinalDetails?: {
    ordinalRank: number;
    totalLevels: number;
    categoryLabel: string | null;
    isCardinalized: boolean;
    cardinalizationPolicyId?: string | null;
  } | null;
  formulaTrace?: string;
  provenanceNote?: string | null;
  empiricalStatus: 'not_validated';
}

export interface QuantitativeDimensionRecord {
  dimensionRecordId: string;
  indexId: string;
  dimensionId: string;
  entityId: string;
  property: Q01MeasurementProperty;
  dimensionType: Q01DimensionType;
  measurementState: Q01MeasurementState;
  scalarValue: number | null;
  vectorValues: Readonly<Record<string, number | null>> | null;
  aggregationMethodId: Q01AggregationMethodId;
  weightingPolicyId: Q01WeightingPolicyId | null;
  indicatorIds: string[];
  blockedReason: string | null;
  trustCeiling: PropagatedTrustLevel;
  zeroCollapseOccurred?: boolean;
  vetoTriggered?: boolean;
  prerequisiteOutcome?: 'fulfilled' | 'failed' | 'indeterminate';
  originalStateValue?: number | null;
  modificationMultiplier?: number | null;
  modifiedStateValue?: number | null;
  appliedStepsTrace?: readonly Record<string, unknown>[];
  resolvedWeights?: Record<string, number> | null;
  formulaTrace?: string;
  empiricalStatus: 'not_validated';
}

// Forward contracts for Phase 2 & Phase 3 QIP collections
export interface Q01ChannelBalanceRecord {
  channelBalanceId: string;
  indexId: string;
  entityId: string;
  property: Q01MeasurementProperty;
  unit: string;
  supportingSumS: number;
  constrainingSumC: number;
  netBalance: number;
  combinedIntensity: number;
  coexistenceMin: number;
  absoluteImbalance: number;
  relativeOrientation: number | null;
  relativeBalance: number | null;
  denominatorZeroGuardApplied: boolean;
  highCoexistenceTension?: boolean;
  tensionNote?: string | null;
  empiricalStatus: 'not_validated';
}

export interface Q01CompletenessProfile {
  completenessId: string;
  indexId: string;
  entityId: string;
  declaredTotalCount: number;
  eligibleDenominator?: number;
  countsByState: Record<Q01MeasurementState, number>;
  measuredRatio: number;
  usableOrProvisionalRatio: number;
  missingOrIndeterminateRatio?: number;
  excludedRatio?: number;
  mandatoryPrerequisitesSatisfied: boolean;
  missingMandatoryDimensionIds: string[];
  redistributedOptionalDimensionIds: string[];
  compositeRollupBlocked: boolean;
  scalarAllowed?: boolean;
  status?:
    | 'complete'
    | 'incomplete_optional_redistributed'
    | 'incomplete_mandatory_blocked'
    | 'empty_all_not_applicable';
  weightRedistribution?: {
    policy: string;
    applied: boolean;
    beforeWeights: Record<string, number>;
    afterWeights: Record<string, number>;
    redistributedSum: number;
  } | null;
  blockReason: string | null;
  empiricalStatus: 'not_validated';
}

export interface Q01DependabilityProfile {
  dependabilityId: string;
  indexId: string;
  entityId: string;
  axes: {
    computationalCertainty: number;
    methodologicalConsensus: number;
    completenessCoverage: number;
    evidenceIndependence: number;
    sensitivityStability: number;
    provisionalExposure: number;
    empiricalValidationReadiness: number;
  };
  epistemicAxes?: {
    computationalReliability: number;
    methodologicalConsensus: number;
    ephemerisAndTimeStability: number;
    independenceIntegrity: number;
    modificationCompleteness: number;
    empiricalValidation: 'not_validated';
    contextualRelevanceConfidence: number;
  };
  overallDependabilityCeiling: PropagatedTrustLevel;
  mandatoryPathMinValue: number | null;
  alternativePathBestValue: number | null;
  issueRegisterTaints?: string[];
  uncertaintySummary?: {
    affectedEvidenceIds: string[];
    unaffectedEvidenceIds: string[];
    inheritedLimitations: string[];
  };
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q01SensitivityScenarioRecord {
  scenarioId: string;
  scenarioCode: Q01SensitivityScenarioId;
  scenarioKey?: string;
  indexId: string;
  entityId: string;
  label: string;
  perturbationDescription: string;
  baselineValue: number | null;
  observedValue: number | null;
  observedValues?: number[];
  minObserved: number | null;
  maxObserved: number | null;
  maxAbsoluteDelta?: number | null;
  rankChanged: boolean;
  rankFlipped?: boolean;
  passFailFlipped: boolean;
  instabilityFlagged: boolean;
  stabilityClass?: 'stable' | 'moderately_sensitive' | 'volatile' | 'blocked';
  reason?: string;
  perturbationDetails?: Record<string, unknown>;
  baselineMutated: false;
  empiricalStatus: 'not_validated';
}

export const Q01_RANKING_MODE_KEYS = [
  'strict_total_compatible',
  'partial_order_with_uncertainty_bands',
  'threshold_tier_grouping',
  'matched_scenario_comparison',
  'pareto_multi_objective',
  'provisional_excluded_baseline',
] as const;
export type Q01RankingModeKey = (typeof Q01_RANKING_MODE_KEYS)[number];

export const Q01_EXPERIMENT_MODE_KEYS = [
  'exclude_indicator',
  'exclude_dimension',
  'substitute_weighting',
  'provisional_strictness_toggle',
  'substitute_aggregation',
  'substitute_methodological_variant',
] as const;
export type Q01ExperimentModeKey = (typeof Q01_EXPERIMENT_MODE_KEYS)[number];

export type Q01ParetoOptimizationDirection = 'higher_better' | 'lower_better';

export interface Q01ParetoDimensionSpec {
  dimensionId: string;
  label?: string;
  direction: Q01ParetoOptimizationDirection;
}

export type Q01RankingPairwiseRelationOutcome =
  | 'strictly_above'
  | 'strictly_below'
  | 'tie'
  | 'incomparable_overlapping_uncertainty'
  | 'blocked_cross_category'
  | 'non_aggregatable'
  | 'insufficient_data';

export interface Q01RankingResult {
  rankingId: string;
  indexId: string;
  modeId: Q01RankingModeId;
  modeKey?: Q01RankingModeKey;
  comparableEntityIds: string[];
  excludedEntityIds?: string[];
  orderedGroups: string[][];
  tierGroups?: Array<{
    tierLabel: string;
    minInclusive: number;
    maxInclusive: number;
    entityIds: string[];
  }>;
  incomparablePairs: Array<{
    entityA: string;
    entityB: string;
    reason: 'incomparable' | 'blocked_cross_category' | 'insufficient_data' | 'non_aggregatable';
    detail: string;
  }>;
  pairwiseRelations?: Array<{
    entityA: string;
    entityB: string;
    outcome: Q01RankingPairwiseRelationOutcome;
    margin: number | null;
    detail: string;
  }>;
  paretoFrontierIds: string[];
  dominatedByMap?: Readonly<Record<string, string[]>>;
  matchedScenarioId?: string | null;
  empiricalStatus: 'not_validated';
}

export interface Q01ContributionTrace {
  traceId: string;
  indexId: string;
  entityId: string;
  aggregationMethodId: Q01AggregationMethodId;
  explanationMethodId: Q01ExplanationMethodId;
  linearAttributionSupported: boolean;
  attributionUnavailableReason: string | null;
  percentageAttributionAllowed?: boolean;
  percentageAttributionBlockedReason?: string | null;
  reconstructionError?: number | null;
  numericalTolerance?: number;
  withinNumericalTolerance?: boolean;
  baselineValue?: number | null;
  linearShares: Array<{
    key: string;
    indicatorId?: string;
    contributingEvidenceIds?: string[];
    weight: number;
    value?: number;
    contribution: number;
    contributionShare?: number | null;
    sharePct: number | null;
  }> | null;
  shareSum?: number | null;
  counterfactualAblationDeltas: Array<{
    key: string;
    indicatorId?: string;
    ablatedValue?: number | null;
    delta: number | null;
    direction?: 'removing_decreases' | 'removing_increases' | 'neutral' | 'blocked';
  }> | null;
  empiricalStatus: 'not_validated';
}

export interface Q01ExperimentRun {
  experimentId: string;
  modeId: Q01ExperimentModeId;
  modeKey?: Q01ExperimentModeKey;
  indexId: string;
  entityId: string;
  description: string;
  baselineValue: number | null;
  experimentalValue: number | null;
  delta: number | null;
  baselineResult?: {
    scalarValue: number | null;
    measurementState: Q01MeasurementState;
    aggregationMethodId?: Q01AggregationMethodId;
    weightingPolicyId?: Q01WeightingPolicyId | null;
    strictNonProvisional?: boolean;
  };
  experimentResult?: {
    scalarValue: number | null;
    measurementState: Q01MeasurementState;
    aggregationMethodId?: Q01AggregationMethodId;
    weightingPolicyId?: Q01WeightingPolicyId | null;
    strictNonProvisional?: boolean;
  };
  deltaSummary?: {
    absoluteDelta: number | null;
    relativeDeltaPct: number | null;
    direction: 'increased' | 'decreased' | 'unchanged' | 'blocked';
    notes: string[];
  };
  mutatedBaseline?: false;
  baselineMutated: false;
  empiricalStatus: 'not_validated';
}

export interface Q01ProfileMetadata {
  schemaVersion: typeof Q01_QIP_SCHEMA_VERSION;
  frameworkVersion: typeof Q01_FRAMEWORK_VERSION;
  registryVersion: typeof Q01_REGISTRY_VERSION;
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  representationTier: 'expanded_diagnostic' | 'normalized_canonical' | 'focused_consumption';
  compositeValue: number | null;
  compositeAuthorized: boolean;
  compositeBlockedReason: string | null;
  usagePolicyTier: Q01UsagePolicyTier;
  empiricalStatus: 'not_validated';
}

export interface Q01EpistemicGuarantees {
  propertyIsolationEnforced: true;
  nonNumericAuthorityEnforced: true;
  polarityAlignmentEnforced: true;
  ordinalPreservationEnforced: true;
  zeroSilentWeightRedistribution: true;
  nonCircularUpstreamImmutability: true;
  noLegacyPhiHeuristicsReused: true;
  compositeNullUnlessAuthorized: true;
  empiricalStatus: 'not_validated';
}

/**
 * Root QuantitativeIntelligenceProfile (QIP) — Strictly 16 Top-Level Collections
 */
export interface QuantitativeIntelligenceProfile {
  metadata: Q01ProfileMetadata;
  indexDefinitions: IndexDefinition[];
  indicatorRecords: QuantitativeIndicatorRecord[];
  dimensionRecords: QuantitativeDimensionRecord[];
  channelBalances: Q01ChannelBalanceRecord[];
  completenessProfiles: Q01CompletenessProfile[];
  dependabilityProfiles: Q01DependabilityProfile[];
  sensitivityScenarios: Q01SensitivityScenarioRecord[];
  rankingResults: Q01RankingResult[];
  contributionTraces: Q01ContributionTrace[];
  experimentRuns: Q01ExperimentRun[];
  gatingAuditRecords: Q01GatingAuditRecord[];
  independenceAuditRecords: Q01IndependenceAuditRecord[];
  transitionAuditRecords: Q01TransitionAuditRecord[];
  governanceViolations: Q01GovernanceViolation[];
  epistemicGuarantees: Q01EpistemicGuarantees;
}

export const INTERACTION_TARGET_TO_Q01_PROPERTY: Readonly<
  Partial<Record<InteractionTargetProperty, Q01MeasurementProperty>>
> = Object.freeze({
  planetary_capacity: 'capacity',
  positional_integrity: 'integrity',
  operating_condition: 'integrity',
  stability: 'stability',
  autonomy: 'resilience',
  vulnerability: 'integrity',
  resilience: 'resilience',
  dependency_condition: 'dependability',
  divisional_condition: 'integrity',
  functional_responsibility: 'orientation',
  structural_authority: 'authority',
  configuration_integrity: 'existence',
  domain_specific_influence: 'influence',
  structural_relationships: 'influence',
  conditional_applicability: 'existence',
  temporal_relevance: 'activation',
  future_deliverability: 'deliverability',
});

export function isClassicalSevenPlanet(subject: PlanetaryStateSubjectName | string): boolean {
  return (
    subject === 'Sun' ||
    subject === 'Moon' ||
    subject === 'Mars' ||
    subject === 'Mercury' ||
    subject === 'Jupiter' ||
    subject === 'Venus' ||
    subject === 'Saturn'
  );
}

export function isLunarNodeOrAscendant(subject: PlanetaryStateSubjectName | string): boolean {
  return subject === 'Rahu' || subject === 'Ketu' || subject === 'Ascendant';
}

export function isAuthorityClassificationToken(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return /^ac[1-6]$/i.test(value.trim());
}
