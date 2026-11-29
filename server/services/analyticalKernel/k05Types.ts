/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K05 Interaction Intelligence Contracts
 *
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero arbitrary empirical coefficients.
 *
 * Implements Phase 2 contracts (§13–§16, §19):
 *  - 14 distinct InteractionTargetProperty taxonomy (§13)
 *  - I01 Three-Valued Qualification contracts ({ true, false, 'indeterminate' }, §14)
 *  - Non-destructive state transition pipeline (ORIGINAL -> QUALIFYING -> MODIFIED -> RESULTING -> RESIDUAL, §15)
 *  - Planetary Modification Ledger (PML) for planets, nodes, ascendant, houses, yogas, doshas, configurations (§16)
 *  - Dependency-aware Interaction Order Intelligence & non-commutativity preservation (§19)
 */

import type {
  AnalyticalExecutionStatus,
  CalibrationStatus,
  Package05RecordEnvelope,
} from './package05Types';
import type { R07SccNodeGroup } from './ruleRegistry';
import type {
  CanonicalEvidenceFrame,
  ComputationalVerificationStatus,
  EvidenceEntityRef,
  K02ConfidenceCeiling,
  MethodologicalVerificationStatus,
  PlanetaryStateDimensionName,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

export const K05_CORE_ENGINE_VERSION = 'k05.1.0' as const;
export const K05_ENGINE_VERSION = 'k05.2.0' as const;
export const K05_PML_SCHEMA_VERSION = 'k05.pml.1.0' as const;

// ============================================================================
// 1. K05 Interaction Mechanisms (I01–I14) & 14 Target Properties (§13)
// ============================================================================

export const K05_MECHANISM_IDS = [
  'I01',
  'I02',
  'I03',
  'I04',
  'I05',
  'I06',
  'I07',
  'I08',
  'I09',
  'I10',
  'I11',
  'I12',
  'I13',
  'I14',
] as const;

export type K05MechanismId = (typeof K05_MECHANISM_IDS)[number];

export const INTERACTION_TARGET_PROPERTIES = [
  'planetary_capacity',
  'positional_integrity',
  'operating_condition',
  'stability',
  'autonomy',
  'vulnerability',
  'resilience',
  'dependency_condition',
  'divisional_condition',
  'functional_responsibility',
  'structural_authority',
  'configuration_integrity',
  'domain_specific_influence',
  'structural_relationships',
  'conditional_applicability',
  'temporal_relevance',
  'future_deliverability',
] as const;

export type InteractionTargetProperty = (typeof INTERACTION_TARGET_PROPERTIES)[number];

export const K05_TARGET_FAMILY_IDS = [
  'T01',
  'T02',
  'T03',
  'T04',
  'T05',
  'T06',
  'T07',
  'T08',
  'T09',
  'T10',
  'T11',
  'T12',
] as const;

export type K05TargetFamilyId = (typeof K05_TARGET_FAMILY_IDS)[number];

export interface K05TargetFamilyDescriptor {
  familyId: K05TargetFamilyId;
  label: string;
  targetProperties: readonly InteractionTargetProperty[];
  includedInIntrinsicPhiProfile: boolean;
}

export const K05_TARGET_FAMILY_MAP: Readonly<Record<K05TargetFamilyId, K05TargetFamilyDescriptor>> =
  Object.freeze({
    T01: {
      familyId: 'T01',
      label: 'Quantitative capacity',
      targetProperties: ['planetary_capacity'],
      includedInIntrinsicPhiProfile: true,
    },
    T02: {
      familyId: 'T02',
      label: 'Positional integrity',
      targetProperties: ['positional_integrity'],
      includedInIntrinsicPhiProfile: true,
    },
    T03: {
      familyId: 'T03',
      label: 'Operating condition',
      targetProperties: ['operating_condition'],
      includedInIntrinsicPhiProfile: true,
    },
    T04: {
      familyId: 'T04',
      label: 'Dependency condition',
      targetProperties: ['dependency_condition'],
      includedInIntrinsicPhiProfile: true,
    },
    T05: {
      familyId: 'T05',
      label: 'Divisional condition',
      targetProperties: ['divisional_condition'],
      includedInIntrinsicPhiProfile: true,
    },
    T06: {
      familyId: 'T06',
      label: 'Functional orientation',
      targetProperties: ['functional_responsibility'],
      includedInIntrinsicPhiProfile: false,
    },
    T07: {
      familyId: 'T07',
      label: 'Structural authority',
      targetProperties: ['structural_authority'],
      includedInIntrinsicPhiProfile: false,
    },
    T08: {
      familyId: 'T08',
      label: 'Configuration integrity',
      targetProperties: ['configuration_integrity'],
      includedInIntrinsicPhiProfile: false,
    },
    T09: {
      familyId: 'T09',
      label: 'Domain-specific influence',
      targetProperties: ['domain_specific_influence'],
      includedInIntrinsicPhiProfile: false,
    },
    T10: {
      familyId: 'T10',
      label: 'Deliverability',
      targetProperties: ['future_deliverability'],
      includedInIntrinsicPhiProfile: false,
    },
    T11: {
      familyId: 'T11',
      label: 'Temporal activation',
      targetProperties: ['temporal_relevance'],
      includedInIntrinsicPhiProfile: false,
    },
    T12: {
      familyId: 'T12',
      label: 'Structural resilience or exposure',
      targetProperties: [
        'resilience',
        'vulnerability',
        'stability',
        'autonomy',
        'structural_relationships',
        'conditional_applicability',
      ],
      includedInIntrinsicPhiProfile: false,
    },
  });

/**
 * Maps K02 frozen `PLANETARY_STATE_DIMENSIONS` to K05 `InteractionTargetProperty`
 * without mutating `PLANETARY_STATE_DIMENSIONS`.
 */
export const PLANETARY_DIMENSION_TO_INTERACTION_TARGET: Readonly<
  Record<PlanetaryStateDimensionName, InteractionTargetProperty>
> = Object.freeze({
  capacity: 'planetary_capacity',
  integrity: 'positional_integrity',
  stability: 'stability',
  autonomy: 'autonomy',
  authority: 'structural_authority',
  vulnerability: 'vulnerability',
  resilience: 'resilience',
  influenceFootprint: 'structural_relationships',
  functionalOrientation: 'functional_responsibility',
  deliverability: 'future_deliverability',
});

export const INTERACTION_TARGET_TO_PLANETARY_DIMENSION: Readonly<
  Partial<Record<InteractionTargetProperty, PlanetaryStateDimensionName>>
> = Object.freeze({
  planetary_capacity: 'capacity',
  positional_integrity: 'integrity',
  stability: 'stability',
  autonomy: 'autonomy',
  structural_authority: 'authority',
  vulnerability: 'vulnerability',
  resilience: 'resilience',
  functional_responsibility: 'functionalOrientation',
  structural_relationships: 'influenceFootprint',
  future_deliverability: 'deliverability',
});

export const PML_ENTITY_KINDS = [
  'planet',
  'node',
  'ascendant',
  'house',
  'yoga',
  'dosha',
  'configuration',
] as const;

export type PmlEntityKind = (typeof PML_ENTITY_KINDS)[number];

// ============================================================================
// 2. I01 Three-Valued Qualification Contracts (§14)
// ============================================================================

export type ThreeValuedLogicValue = true | false | 'indeterminate';

export type I01QualificationFormulaKind = 'SINGLE' | 'AND_ALL' | 'A_AND_B_OR_C';

export interface I01PrerequisiteEvaluation {
  prerequisiteId: string;
  ruleId: string | null;
  label: string;
  role: 'mandatory' | 'alternative';
  result: ThreeValuedLogicValue;
  evidenceIds: string[];
  excludedByAc6Ids: string[];
  provisionalEvidenceIds: string[];
  missingInputs: string[];
  reason: string;
}

export interface I01QualificationEvaluation {
  qualificationId: string;
  ruleId: string;
  ruleVersion: string;
  targetEntity: EvidenceEntityRef;
  targetEntityKind: PmlEntityKind;
  targetProperty: InteractionTargetProperty;
  formulaKind: I01QualificationFormulaKind;
  mandatoryResults: I01PrerequisiteEvaluation[];
  alternativeResults: I01PrerequisiteEvaluation[];
  combinedResult: ThreeValuedLogicValue;
  executionStatus: AnalyticalExecutionStatus;
  highStrengthOverrideBlocked: boolean;
  highStrengthBlockedReason: string | null;
  provisionalCapped: boolean;
  trustCeiling: PropagatedTrustLevel;
  excludedByAc6Ids: string[];
  sourceEvidenceIds: string[];
  qualifyingEvidenceIds: string[];
  unresolvedPrerequisites: string[];
  limitations: string[];
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface K05QualificationReport {
  engineVersion: typeof K05_CORE_ENGINE_VERSION;
  sourceInputFingerprint: string;
  strictNonProvisional: boolean;
  evaluations: I01QualificationEvaluation[];
  byEntityId: Record<string, I01QualificationEvaluation[]>;
  countsByResult: {
    true: number;
    false: number;
    indeterminate: number;
  };
  highStrengthOverrideAttemptsBlocked: number;
  ac6ExcludedEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 3. Non-Destructive State Transitions & Planetary Modification Ledger (§15–§16)
// ============================================================================

export type InteractionInputDependencyMode =
  | 'requiresOriginalInput'
  | 'requiresModifiedInput';

export type InteractionOperationClass =
  | 'qualification'
  | 'contribution_addition'
  | 'attenuation_suppression'
  | 'limitation_cap'
  | 'contextual_override'
  | 'ledger_recording';

export interface StatePropertySnapshot {
  targetProperty: InteractionTargetProperty;
  applicability: 'applicable' | 'not_applicable' | 'deferred' | 'missing_inputs';
  qualitativeClass: string | null;
  status: string;
  numericValue: number | null;
  unit: string | null;
  trustCeiling: PropagatedTrustLevel;
  activeConditions: string[];
  evidenceIds: string[];
  note: string;
}

export interface OriginalAnalyticalState {
  entityId: string;
  entityRef: EvidenceEntityRef;
  entityKind: PmlEntityKind;
  subjectCategory: 'classical_seven_planet' | 'lunar_node' | 'ascendant' | 'house' | 'configuration';
  shadbalaApplicable: boolean;
  properties: Record<InteractionTargetProperty, StatePropertySnapshot>;
  k02TrustCeiling: PropagatedTrustLevel | null;
  k02ConfidenceCeiling: K02ConfidenceCeiling | null;
  k03Ac6ExcludedEvidenceIds: string[];
  immutableCloneVerified: true;
}

export interface AppliedModificationSummary {
  operationClass: InteractionOperationClass;
  inputDependencyMode: InteractionInputDependencyMode;
  summary: string;
  deltaDescription: string;
  categoricalOutcome: string;
  parameterRef: string | null;
  numericDeltaIfSyntheticOnly: number | null;
}

export interface ResidualStateSummary {
  residualConstraints: string[];
  residualTrustCeiling: PropagatedTrustLevel;
  residualStatus: 'retained' | 'mitigated_partial' | 'unmitigated' | 'unresolved';
  note: string;
}

export interface ResidualConstraintRecord {
  constraintId: string;
  targetProperty: InteractionTargetProperty;
  sourceMechanism: K05MechanismId;
  ruleId: string;
  description: string;
  unresolvedConditions: string[];
  independentCompensation: string[];
  trustCeiling: PropagatedTrustLevel;
}

export interface PMLVerificationMetadata {
  computational: ComputationalVerificationStatus | string;
  methodological: MethodologicalVerificationStatus | string;
  empirical: 'not_validated';
  trustCeiling: PropagatedTrustLevel;
  provisionalCapped: boolean;
  affectedEvidenceIds: string[];
}

export interface PMLModificationRecord {
  schemaVersion: typeof K05_PML_SCHEMA_VERSION;
  modificationId: string;
  sourceEntity: EvidenceEntityRef;
  targetEntity: EvidenceEntityRef;
  targetEntityKind: PmlEntityKind;
  targetProperty: InteractionTargetProperty;
  mechanism: K05MechanismId;
  originalEvidenceIds: string[];
  qualifyingEvidenceIds: string[];
  ruleRef: {
    ruleId: string;
    version: string;
    registry: 'R01' | 'R03';
  };
  mathModelRef: string | null;
  executionOrder: number;
  originalState: StatePropertySnapshot;
  appliedModification: AppliedModificationSummary;
  resultingState: StatePropertySnapshot;
  residualState: ResidualStateSummary;
  independentSupportOrCompensation: string[];
  unresolvedPrerequisites: string[];
  verification: PMLVerificationMetadata;
  methodologicalLimitations: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface EntityModificationLedger {
  entityId: string;
  entityRef: EvidenceEntityRef;
  entityKind: PmlEntityKind;
  entries: PMLModificationRecord[];
  touchedProperties: InteractionTargetProperty[];
  untouchedProperties: InteractionTargetProperty[];
}

export interface CompetingCandidateOutcome {
  candidateId: string;
  orderingVariant: string;
  appliedOrderKeys: string[];
  targetEntityId: string;
  targetProperty: InteractionTargetProperty;
  resultingSnapshot: StatePropertySnapshot;
  orderingStatus: 'unresolvedOrdering' | 'resolved_by_precedence';
  note: string;
}

export interface EntityStateTransitionRecord {
  entityId: string;
  entityRef: EvidenceEntityRef;
  entityKind: PmlEntityKind;
  originalState: OriginalAnalyticalState;
  qualifyingInteractionIds: string[];
  modificationHistory: PMLModificationRecord[];
  resultingState: Record<InteractionTargetProperty, StatePropertySnapshot>;
  residualConstraints: ResidualConstraintRecord[];
  independentCompensation: string[];
  unresolvedConditions: string[];
  competingCandidateStates: CompetingCandidateOutcome[];
}

export interface EntityStateTransitionMap {
  schemaVersion: typeof K05_PML_SCHEMA_VERSION;
  sourceInputFingerprint: string;
  byEntityId: Record<string, EntityStateTransitionRecord>;
  entityIds: string[];
  empiricalStatus: 'not_validated';
}

export interface PlanetaryModificationLedgerBundle {
  schemaVersion: typeof K05_PML_SCHEMA_VERSION;
  engineVersion: typeof K05_CORE_ENGINE_VERSION;
  sourceInputFingerprint: string;
  entries: PMLModificationRecord[];
  ledgersByEntityId: Record<string, EntityModificationLedger>;
  countsByEntityKind: Record<PmlEntityKind, number>;
  countsByTargetProperty: Record<InteractionTargetProperty, number>;
  countsByMechanism: Partial<Record<K05MechanismId, number>>;
  rejectedDuplicateKeys: string[];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 4. Interaction Order Intelligence Contracts (§19)
// ============================================================================

export interface InteractionSyntheticProbeConfig {
  baselineNumericValue: number;
  multiplier?: number;
  attenuationM?: number;
  capC?: number;
}

export interface InteractionCandidateOperation {
  candidateKey: string;
  ruleId: string;
  ruleVersion: string;
  mechanism: K05MechanismId;
  sourceEntity: EvidenceEntityRef;
  targetEntity: EvidenceEntityRef;
  targetEntityKind: PmlEntityKind;
  targetProperty: InteractionTargetProperty;
  phaseRank: number;
  dependencyDepth: number;
  ruleOrder: number;
  inputDependencyMode: InteractionInputDependencyMode;
  operationClass: InteractionOperationClass;
  sourceEvidenceIds: string[];
  qualifyingEvidenceIds: string[];
  mathModelRef: string | null;
  mutuallyExclusiveWith: string[];
  precedenceOver: string[];
  chartFrame: CanonicalEvidenceFrame | 'cross_frame';
  description: string;
  categoricalOutcome: string;
  independentSupportOrCompensation: string[];
  unresolvedPrerequisites: string[];
  syntheticProbeConfig?: InteractionSyntheticProbeConfig;
}

export interface NonCommutativePairNotice {
  pairId: string;
  operationAKey: string;
  operationBKey: string;
  ruleIdA: string;
  ruleIdB: string;
  targetEntityId: string;
  targetProperty: InteractionTargetProperty;
  orderABSignature: string;
  orderBASignature: string;
  hasAuthoritativePrecedence: boolean;
  chosenPrecedenceRuleId: string | null;
  orderingStatus: 'resolved_by_precedence' | 'unresolvedOrdering';
  competingCandidateIds: string[];
  explanation: string;
}

export interface MutuallyExclusiveConflictNotice {
  pairKey: string;
  operationAKey: string;
  operationBKey: string;
  ruleIdA: string;
  ruleIdB: string;
  targetEntityId: string;
  targetProperty: InteractionTargetProperty;
  resolutionStatus: 'unresolvedOrdering' | 'precedence_applied';
  reason: string;
}

export interface DuplicateGuardRejection {
  appliedRuleEntityKey: string;
  ruleId: string;
  sourceEvidenceIds: string[];
  targetEntityId: string;
  targetProperty: InteractionTargetProperty;
  reason: string;
}

export interface InteractionOrderingPlan {
  orderedOperations: InteractionCandidateOperation[];
  appliedRuleEntityKeys: string[];
  duplicateRejections: DuplicateGuardRejection[];
  nonCommutativePairs: NonCommutativePairNotice[];
  competingModifierGroups: Array<{
    groupKey: string;
    targetEntityId: string;
    targetProperty: InteractionTargetProperty;
    operationKeys: string[];
    hasUnresolvedOrdering: boolean;
  }>;
  mutuallyExclusiveModifiers: MutuallyExclusiveConflictNotice[];
  unresolvedOrderingPairs: NonCommutativePairNotice[];
  competingCandidateOutcomes: CompetingCandidateOutcome[];
  inputOrderIndependenceVerified: boolean;
}

// ============================================================================
// 5. Phase 2 Entrypoint Options & Result Contract
// ============================================================================

export interface I01CustomQualificationProbeInput {
  probeId: string;
  ruleId: string;
  targetEntity: EvidenceEntityRef;
  targetEntityKind: PmlEntityKind;
  targetProperty: InteractionTargetProperty;
  formulaKind: I01QualificationFormulaKind;
  mandatoryPrerequisites: Array<{
    prerequisiteId: string;
    label: string;
    result: ThreeValuedLogicValue;
    evidenceIds?: string[];
    missingInputs?: string[];
    reason?: string;
  }>;
  alternativePrerequisites?: Array<{
    prerequisiteId: string;
    label: string;
    result: ThreeValuedLogicValue;
    evidenceIds?: string[];
    missingInputs?: string[];
    reason?: string;
  }>;
  participantHighShadbalaSubjects?: PlanetaryStateSubjectName[];
}

export interface EvaluateK05CoreOptions {
  strictNonProvisional?: boolean;
  /**
   * Optional custom qualification probes for unit verification without mutating K01/K02.
   */
  customQualificationProbes?: readonly I01CustomQualificationProbeInput[];
  /**
   * Optional candidate operations for deterministic ordering, non-commutativity,
   * boundary enforcement, and duplicate-guard verification.
   */
  customCandidateOperations?: readonly InteractionCandidateOperation[];
  /**
   * Optional raw ordering test: if true, reverses or shuffles internal candidate collection
   * before sorting to assert deterministic ordering stability.
   */
  shuffleInputOrderSeed?: number | null;
}

export interface K05CoreResult {
  engineVersion: typeof K05_CORE_ENGINE_VERSION;
  pmlSchemaVersion: typeof K05_PML_SCHEMA_VERSION;
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  strictNonProvisional: boolean;
  qualificationReport: K05QualificationReport;
  pmlBundle: PlanetaryModificationLedgerBundle;
  transitionMap: EntityStateTransitionMap;
  orderingAudit: InteractionOrderingPlan;
  baselineClonesImmutable: true;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 6. Phase 3 Contracts: Mechanisms I02–I14, §17 Degree, §18 Subject Rules, §20 Config, §21 Cycles, §22 Collections
// ============================================================================

export type K05SubjectClass = 'luminary' | 'tara_graha' | 'lunar_node' | 'ascendant';

export interface K05TargetSubjectProfile {
  entityId: string;
  subject: PlanetaryStateSubjectName;
  subjectClass: K05SubjectClass;
  ruleId: string;
  shadbalaApplicable: boolean;
  bavApplicable: boolean;
  combustionApplicable: boolean;
  grahaYuddhaApplicable: boolean;
  retrogressionMode: 'not_applicable' | 'always_retrograde_convention' | 'direct_or_vakra';
  d1Sign: string | null;
  d1House: number | null;
  d1LongitudeDeg: number | null;
  directDispositorSubject: PlanetaryStateSubjectName | null;
  provisionalFlags: string[];
  excludedMetrics: string[];
  interactionNotes: string[];
  trustCeiling: PropagatedTrustLevel;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export type K05DegreeProximityBand =
  | 'tight_exact_conjunction'
  | 'close_conjunction'
  | 'moderate_sign_co_occupancy'
  | 'wide_sign_co_occupancy'
  | 'aspect_tight_orb'
  | 'aspect_wide_orb';

export interface K05DegreePairSensitivityRecord {
  pairId: string;
  ruleId: string;
  interactionKind: 'd1_same_sign_conjunction' | 'sidereal_aspect' | 'western_aspect';
  frame: CanonicalEvidenceFrame;
  entityA: EvidenceEntityRef;
  entityB: EvidenceEntityRef;
  longitudeADeg: number | null;
  longitudeBDeg: number | null;
  shortestCircularArcDeg: number;
  proximityBand: K05DegreeProximityBand;
  sameSign: boolean;
  label: string;
  sourceEvidenceIds: string[];
  numericalScalingStatus: 'applicable_numerically_uncalibrated';
  arbitraryScalingBlocked: true;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface K05BoundarySensitivityRecord {
  boundaryId: string;
  ruleId: string;
  entity: EvidenceEntityRef;
  degreeInSign: number | null;
  signBoundaryRisk: boolean;
  gandantaRisk: boolean;
  divisionalBoundarySensitivity: boolean;
  sandhiKind: 'early_sign_sandhi' | 'late_sign_sandhi' | 'gandanta_junction' | 'divisional_cusp_sensitive' | 'none';
  birthTimeSensitive: boolean;
  reasons: string[];
  sourceEvidenceIds: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface K05DegreeResponseSyntheticProbe {
  probeId: string;
  orbDeg: number;
  orbLimitDeg: number;
  linearValue: number | null;
  quadraticValue: number | null;
  binaryValue: number | null;
  calibrationStatus: 'uncalibrated_synthetic_only';
  formulaTraces: {
    linear: string;
    quadratic: string;
    binary: string;
  };
  empiricalStatus: 'not_validated';
}

export interface K05ExaltationDebilitationDistanceRecord {
  entityId: string;
  subject: PlanetaryStateSubjectName;
  dignityClass: string | null;
  longitudeDeg: number;
  exactExaltationDeg: number;
  distanceFromExaltationDeg: number;
  exactDebilitationDeg: number;
  distanceFromDebilitationDeg: number;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface K05NakshatraBoundaryProximityRecord {
  entityId: string;
  subject: PlanetaryStateSubjectName;
  longitudeDeg: number;
  nakshatraIndex: number;
  nakshatraName: string | null;
  pada: number | null;
  distanceToLowerBoundaryDeg: number;
  distanceToUpperBoundaryDeg: number;
  nearestBoundaryDistanceDeg: number;
  nearNakshatraJunction: boolean;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface K05KinematicAndLunarPhaseRecord {
  entityId: string;
  subject: PlanetaryStateSubjectName;
  speedDegPerDay: number | null;
  isRetrograde: boolean | null;
  isStationaryCandidate: boolean;
  moonPhaseInfo: {
    sunMoonElongationDeg: number;
    paksha: 'Shukla' | 'Krishna';
    lunarDayFraction: number;
  } | null;
  note: string;
  empiricalStatus: 'not_validated';
}

export interface K05DegreeSensitivityBundle {
  pairInteractions: K05DegreePairSensitivityRecord[];
  boundaryRisks: K05BoundarySensitivityRecord[];
  exaltationDebilitationDistances: K05ExaltationDebilitationDistanceRecord[];
  nakshatraBoundaryProximities: K05NakshatraBoundaryProximityRecord[];
  kinematicSpeedProfiles: K05KinematicAndLunarPhaseRecord[];
  syntheticCurveEvaluations: K05DegreeResponseSyntheticProbe[];
  summary: {
    totalPairsEvaluated: number;
    tightConjunctionCount: number;
    wideConjunctionCount: number;
    boundaryRiskEntityCount: number;
    nakshatraBoundaryRiskCount: number;
    stationaryCandidateCount: number;
    canonicalCurveStatus: 'applicable_numerically_uncalibrated';
  };
}

export interface I02RejectedOverlapEntry {
  evidenceId: string;
  observationCode: string;
  rejectionReason:
    | 'partial_mathematical_overlap'
    | 'exact_duplicate'
    | 'k03_ac5_derivative_guard'
    | 'k03_ac6_excluded'
    | 'incompatible_unit';
  overlapsWithEvidenceIds: string[];
  explanation: string;
}

export interface I02IndependentContributionRecord {
  recordId: string;
  ruleId: string;
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  unit: string | null;
  candidateEvidenceIds: string[];
  acceptedIndependentEvidenceIds: string[];
  rejectedOverlapEntries: I02RejectedOverlapEntry[];
  shadbalaSubcomponentDoubleCountBlocked: boolean;
  summationPermitted: boolean;
  executionStatus: AnalyticalExecutionStatus;
  limitations: string[];
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I03ReinforcementRecord {
  recordId: string;
  ruleId: string;
  sourceEntity: EvidenceEntityRef;
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  reinforcementChannel:
    | 'd9_vargottama_alignment'
    | 'parivartana_exchange'
    | 'benefic_drishti'
    | 'panchadha_mitra_channel'
    | 'dignity_positional_corroboration';
  directionNote: string;
  sourceEvidenceIds: string[];
  calibrationStatus: CalibrationStatus;
  syntheticMultiplierRef: 'candidate_reinforcement_multiplier';
  trustCeiling: PropagatedTrustLevel;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I04AttenuationRecord {
  recordId: string;
  ruleId: string;
  sourceEntity: EvidenceEntityRef;
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  attenuationKind:
    | 'solar_combustion_asta'
    | 'planetary_war_loss'
    | 'debilitation_pressure'
    | 'gandanta_boundary_stress'
    | 'enemy_maitri_or_malefic_conjunction';
  planetSpecificRulesApplied: string[];
  sunSeparationDeg: number | null;
  combustionOrbDeg: number | null;
  isRetrogradeDuringCombustion: boolean | null;
  originalStatePreserved: true;
  calibrationStatus: CalibrationStatus;
  syntheticAttenuationRef: 'candidate_attenuation_factor';
  sourceEvidenceIds: string[];
  trustCeiling: PropagatedTrustLevel;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I05CancellationVsI06CompensationRecord {
  recordId: string;
  ruleId: string;
  mechanismClass: 'I05_cancellation' | 'I06_compensation' | 'unresolved_classical_rule';
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  affectedCondition: string;
  originalConditionIntact: true;
  originalConditionLabel: string;
  mitigatingOrCancellingChannel: string;
  residualConstraints: string[];
  calibrationStatus: CalibrationStatus;
  sourceEvidenceIds: string[];
  trustCeiling: PropagatedTrustLevel;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I07TransformationRecord {
  recordId: string;
  ruleId: string;
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  transformationKind: 'parivartana_functional_shift' | 'vargottama_cross_frame_bridge' | 'nodal_dispositor_proxy';
  beforeExpression: string;
  transformedExpression: string;
  sourceEvidenceIds: string[];
  calibrationStatus: CalibrationStatus;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I08LimitationRecord {
  recordId: string;
  ruleId: string;
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  limitationKind:
    | 'non_planetary_metric_exclusion'
    | 'sandhi_gandanta_cap'
    | 'provisional_convention_cap'
    | 'missing_bhavabala_gate';
  capConditionDescription: string;
  preservesUnderlyingBaseline: true;
  syntheticCapRef: 'candidate_limitation_cap';
  sourceEvidenceIds: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I09ConditionalActivationRecord {
  recordId: string;
  ruleId: string;
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  natalReadiness: 'ready' | 'conditional' | 'failed_qualification' | 'indeterminate';
  temporalActivationStatus: 'deferred_to_k09';
  deliverabilityStatus: 'deferred_to_k08';
  requiredActivationChannels: string[];
  sourceEvidenceIds: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I10DependencyTransmissionRecord {
  recordId: string;
  ruleId: string;
  dependentEntity: EvidenceEntityRef;
  dispositorEntity: EvidenceEntityRef;
  channel: 'd1_sign_dispositor' | 'nakshatra_dispositor' | 'bhavesha_house_lord';
  chartFrame: CanonicalEvidenceFrame;
  hopsToTerminalBasin: number | null;
  terminalKind: 'self_disposited' | 'cycle' | 'unresolved' | null;
  sccId: string | null;
  cycleSafeguardApplied: boolean;
  zeroRecursiveAmplification: true;
  dispositorQualitySummary: string;
  transmissionStatus: 'first_order_evaluated' | 'cyclic_safeguarded_unresolved' | 'unresolved';
  sourceEvidenceIds: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface K05CyclicDispositorSafeguardRecord {
  safeguardId: string;
  ruleId: string;
  chartFrame: CanonicalEvidenceFrame | string;
  sccId: string;
  sccType: R07SccNodeGroup['sccType'];
  members: string[];
  isTerminalSink: boolean;
  directCycleEdges: Array<{ fromEntityId: string; toEntityId: string }>;
  upstreamFeedingEntities: string[];
  originalStatesPreserved: true;
  firstOrderOnly: true;
  cycleSafeguardApplied: true;
  zeroRecursiveAmplification: true;
  forbidsPhiPropagation: true;
  collectiveCyclicTransmissionStatus: 'unresolved';
  reason: string;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I11SynergyRecord {
  recordId: string;
  ruleId: string;
  participatingEntities: EvidenceEntityRef[];
  synergyKind: 'qualifying_yoga_joint_effect' | 'parivartana_joint_effect' | 'close_conjunction_joint_effect';
  nonAdditiveExplanation: string;
  syntheticModelRef: 'candidate_synergy_joint_term';
  calibrationStatus: CalibrationStatus;
  sourceEvidenceIds: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I12SaturationRecord {
  recordId: string;
  ruleId: string;
  targetEntity: EvidenceEntityRef;
  targetProperty: InteractionTargetProperty;
  modifierChannelCount: number;
  channelLabels: string[];
  diminishingReturnWarning: string;
  syntheticModelRef: 'candidate_saturation_exponential';
  calibrationStatus: CalibrationStatus;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I13CompetitionChannel {
  channelId: string;
  polarity: 'supporting' | 'constraining';
  sourceMechanism: K05MechanismId;
  ruleId: string;
  description: string;
  unit: string | null;
  numericValueIfCompatible: number | null;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
}

export interface I13CompetitionProfile {
  recordId: string;
  ruleId: string;
  targetEntity: EvidenceEntityRef;
  supportingChannels: I13CompetitionChannel[];
  constrainingChannels: I13CompetitionChannel[];
  hasSimultaneousTension: boolean;
  competingInfluenceTriple: {
    unit: string;
    strengthSumS: number;
    challengeSumC: number;
    netBalance: number;
    combinedIntensity: number;
    sharedIntensity: number;
  } | null;
  tripleStatus: 'computed_compatible_units' | 'categorical_only_incompatible_or_uncalibrated_units' | 'no_competing_channels';
  noScalarArbitraryCombination: true;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface I14EmergentConfigurationRecord {
  emergentId: string;
  ruleId: string;
  emergentKind:
    | 'qualifying_yoga'
    | 'parivartana_exchange'
    | 'collective_dispositor_core'
    | 'shared_dependency_concentration'
    | 'joint_configuration';
  label: string;
  chartFrame: CanonicalEvidenceFrame | string;
  memberEntityIds: string[];
  structuralNotes: string;
  readyForK06StructuralIntelligence: true;
  sourceEvidenceIds: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface K05ConfigurationParticipantCondition {
  entityId: string;
  name: string;
  role: 'required' | 'alternative' | 'supporting' | 'modifying';
  dignityClass: string | null;
  shadbalaStatus: string;
  operatingConditions: string[];
  trustCeiling: PropagatedTrustLevel | 'unavailable';
}

export interface K05ConfigurationIntegrityRecord {
  configurationEntityId: string;
  name: string;
  configurationType: string;
  ruleId: string;
  chartFrame: CanonicalEvidenceFrame | string;
  qualification: {
    qualificationId: string;
    result: ThreeValuedLogicValue;
    formulaKind: I01QualificationFormulaKind;
    highStrengthOverrideBlocked: boolean;
  };
  participantCondition: {
    participants: K05ConfigurationParticipantCondition[];
    allParticipantsVerified: boolean;
    compromisedParticipantIds: string[];
  };
  potency: {
    status: 'applicable_categorical_only' | 'indeterminate' | 'not_applicable';
    supportingStrengthNotes: string[];
    calibrationNote: string;
  };
  purity: {
    status: 'unobstructed' | 'partially_afflicted_by_participant_modifiers' | 'cancelled_or_indeterminate';
    afflictionFlags: string[];
    note: string;
  };
  integrity: {
    status: 'intact' | 'partially_compromised_preserved' | 'failed_qualification' | 'indeterminate';
    constituentCancellationNeverAutoCancelsWhole: true;
    note: string;
  };
  applicableModifications: string[];
  dependencyExposure: {
    sccIds: string[];
    sharedDependencies: string[];
    inCycleBasin: boolean;
  };
  structuralSignificance: {
    participatingCount: number;
    rolesSummary: string;
    emergentCategory: string;
  };
  futureDeliverability: 'deferred_to_k08';
  futureTemporalActivation: 'deferred_to_k09';
  ysiComputed: false;
  dsiComputed: false;
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface K05UnresolvedRequirementRecord {
  requirementId: string;
  category:
    | 'missing_docx_calibration'
    | 'missing_input_data'
    | 'cyclic_dispositor_transmission'
    | 'temporal_quarantine'
    | 'provisional_methodology_gate';
  ruleId: string;
  entityId: string;
  status: Extract<
    AnalyticalExecutionStatus,
    'applicable_categorical_only' | 'applicable_numerically_uncalibrated' | 'unresolved' | 'qualification_indeterminate' | 'deferred_to_subsequent_capability'
  >;
  reason: string;
}

export interface K05NeechaBhangaRuleResult {
  ruleCode: string;
  label: string;
  satisfied: ThreeValuedLogicValue;
  evidenceIds: string[];
  reason: string;
}

export interface K05NeechaBhangaAuditRecord {
  auditId: string;
  entityId: string;
  subject: PlanetaryStateSubjectName;
  d1Sign: string;
  d9Sign: string | null;
  ruleId: string;
  rajaYogaRuleId: string;
  ruleEvaluations: K05NeechaBhangaRuleResult[];
  qualifyingRuleCount: number;
  neechaBhangaQualifies: boolean;
  neechaBhangaRajaYogaQualifies: boolean;
  distinctFromRajaYoga: true;
  originalD1DebilitationPreserved: true;
  equivalentToExaltation: false;
  residualConstraintsPreserved: true;
  combinationPolicy: 'alternative_qualification';
  sourceEvidenceIds: string[];
  executionStatus: AnalyticalExecutionStatus;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

export interface K05ModelSensitivityRecord {
  sensitivityId: string;
  scopeLabel: string;
  entityId: string;
  sampleInputs: number[];
  arithmeticMean: number;
  geometricMean: number;
  minimumValue: number;
  spreadRange: number;
  calibrationStatus: 'uncalibrated_synthetic_only';
  approvedYsiOrPhiFormula: false;
  explanation: string;
  empiricalStatus: 'not_validated';
}

export interface K05PlanetaryHealthProfile {
  profileId: string;
  entityId: string;
  subject: PlanetaryStateSubjectName;
  intrinsicCapacity: StatePropertySnapshot;
  positionalIntegrity: StatePropertySnapshot;
  operatingCondition: StatePropertySnapshot;
  dependencyCondition: StatePropertySnapshot;
  divisionalCondition: StatePropertySnapshot;
  excludesStructuralAuthority: true;
  excludesDomainSpecificInfluence: true;
  excludesTemporalActivation: true;
  compositePhiComputed: false;
  empiricalStatus: 'not_validated';
}

export interface K05FocusedConsumptionView {
  engineVersion: typeof K05_ENGINE_VERSION;
  sourceInputFingerprint: string;
  strictNonProvisional: boolean;
  countsSummary: {
    targetProfiles: number;
    pmlEntries: number;
    i01True: number;
    i01False: number;
    i01Indeterminate: number;
    degreePairRecords: number;
    boundaryRiskCount: number;
    independentContributionChecks: number;
    reinforcements: number;
    attenuations: number;
    cancellationsVsCompensations: number;
    neechaBhangaAudits: number;
    configurationsEvaluated: number;
    cyclicSafeguardsApplied: number;
    emergentStructuresForK06: number;
    unresolvedRequirements: number;
  };
  subjectHighlights: Array<{
    entityId: string;
    subjectClass: K05SubjectClass;
    shadbalaApplicable: boolean;
    supportingChannelCount: number;
    constrainingChannelCount: number;
    inCycleScc: boolean;
    trustCeiling: PropagatedTrustLevel;
  }>;
  tightConjunctions: Array<{ pairId: string; entities: [string, string]; arcDeg: number }>;
  activeCycleSafeguards: Array<{ sccId: string; members: string[]; cycleSafeguardApplied: true }>;
  qualifyingConfigurations: Array<{ id: string; name: string; integrityStatus: string }>;
  empiricalStatus: 'not_validated';
}

export interface EvaluateK05InteractionOptions extends EvaluateK05CoreOptions {
  /**
   * Optional explicit orbs for exercising uncalibrated synthetic degree curves
   * (`degree_response_candidate_linear`, `_quadratic`, `_binary`) in tests.
   */
  syntheticDegreeProbeOrbsDeg?: ReadonlyArray<{ orbDeg: number; orbLimitDeg: number }>;
  /**
   * Optional compatible-unit numeric channels for verifying I13 `competing_influence_triple`
   * without contaminating real chart evaluations with arbitrary units.
   */
  syntheticCompetitionProbes?: ReadonlyArray<{
    targetEntity: EvidenceEntityRef;
    unit: string;
    strengthSumS: number;
    challengeSumC: number;
  }>;
}

export interface AnalyticalKernelK05InteractionResult {
  engineVersion: typeof K05_ENGINE_VERSION;
  pmlSchemaVersion: typeof K05_PML_SCHEMA_VERSION;
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  strictNonProvisional: boolean;
  specGateNotice: {
    companionDocxAvailable: true;
    authoritativeSpecAvailable: true;
    authoritativeSpecFile: 'CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md';
    missingSpecFile: 'CosmicCouncil_K05_Interaction_Intelligence_v1.0.docx';
    policyApplied: 'aligned_with_authoritative_k05_v1_0_spec_uncalibrated_coefficients_kept_categorical';
  };
  targetFamilyMap: Readonly<Record<K05TargetFamilyId, K05TargetFamilyDescriptor>>;
  registrySnapshot: {
    r01RegistryVersion: string;
    r01TotalRules: number;
    r03RegistryVersion: string;
    r03TotalRules: number;
    r07RegistryVersion: string;
    r07TotalModels: number;
    r08RegistryVersion: string;
    r08TotalRecords: number;
  };
  targetProfiles: {
    byEntityId: Record<string, K05TargetSubjectProfile>;
    list: K05TargetSubjectProfile[];
  };
  planetaryHealthProfiles: K05PlanetaryHealthProfile[];
  pml: PlanetaryModificationLedgerBundle;
  stateTransitions: EntityStateTransitionMap;
  qualificationRecords: K05QualificationReport;
  orderingAudit: InteractionOrderingPlan;
  degreeSensitivityRecords: K05DegreeSensitivityBundle;
  independentContributionRecords: I02IndependentContributionRecord[];
  reinforcementRecords: I03ReinforcementRecord[];
  attenuationRecords: I04AttenuationRecord[];
  cancellationVsCompensationRecords: I05CancellationVsI06CompensationRecord[];
  neechaBhangaAudit: K05NeechaBhangaAuditRecord[];
  transformationRecords: I07TransformationRecord[];
  limitationRecords: I08LimitationRecord[];
  conditionalActivationRecords: I09ConditionalActivationRecord[];
  dependencyTransmissionRecords: {
    transmissions: I10DependencyTransmissionRecord[];
    cyclicDispositorSafeguards: K05CyclicDispositorSafeguardRecord[];
  };
  synergyRecords: I11SynergyRecord[];
  saturationRecords: I12SaturationRecord[];
  competitionProfiles: I13CompetitionProfile[];
  modelSensitivityRecords: K05ModelSensitivityRecord[];
  configurationIntegrityRecords: K05ConfigurationIntegrityRecord[];
  emergentConfigurations: I14EmergentConfigurationRecord[];
  unresolvedRequirements: K05UnresolvedRequirementRecord[];
  focusedConsumption: K05FocusedConsumptionView;
  baselineClonesImmutable: true;
  empiricalStatus: 'not_validated';
}


