/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q05 (YSI) & Q06 (DSI) Contracts
 *
 * Shared Configuration Measurement Foundation & YSI/DSI Quantitative Contracts (DEV06 / Q05–Q06 v1.0).
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01–Q04.
 *
 * Enforces all 20 Governing Laws (`YD-L01`..`YD-L20`, §40) and 30 Acceptance Criteria (`YD-A01`..`YD-A30`, §41):
 *  - Shared configuration-level projection consuming K05/K06/K07 & Q01–Q04 without duplicating engines
 *  - Canonical composite YSI & DSI strictly null (`compositeAuthorized: false`) until empirical validation
 *  - Separate preservation of existence, qualification, purity, potency, integrity, structural significance,
 *    functional orientation, reinforcement, constraint, modification, residual condition, deliverability (K08),
 *    temporal activation (K09), and dependability
 *  - Three-valued qualification (`true | false | 'indeterminate'`) + 7 §5 qualification states
 *  - 8 role-specific participant bindings (`defining`, `mandatory`, `enabling`, `reinforcing`,
 *    `compensating`, `constraining`, `contextual`, `external_dependency`)
 */

import type {
  Q01AggregationMethodId,
  Q01ChannelBalanceRecord,
  Q01CompletenessProfile,
  Q01ContributionTrace,
  Q01DependabilityProfile,
  Q01GatingAuditRecord,
  Q01MeasurementProperty,
  Q01MeasurementState,
  Q01NormalizationMethodId,
  Q01RankingModeId,
  Q01RankingResult,
  Q01ScaleContract,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  Q01WeightingPolicyId,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { Q02ClassicalPlanet, Q02DimensionId, Q02LunarNode } from './q02Types';
import type { Q03DimensionId } from './q03Types';
import type { Q04DimensionId } from './q04Types';
import type { K05MechanismId, ThreeValuedLogicValue } from './k05Types';
import type { NigChartFrame, NigEdgeMethodology, NigEdgeQualificationStatus } from './k04Types';
import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';
import type { TemporalScope } from '../v2Engine/types';

export const Q05_ENGINE_VERSION = 'q05.1.0' as const;
export const Q06_ENGINE_VERSION = 'q06.1.0' as const;
export const Q05_Q06_PIPELINE_VERSION = 'q05_q06.pipeline.1.0' as const;
export const Q05_Q06_SCHEMA_VERSION = 'q05_q06.schema.1.0' as const;
export const Q05_YSI_IMD_ID = 'q05_ysi_v1' as const;
export const Q06_DSI_IMD_ID = 'q06_dsi_v1' as const;

// ============================================================================
// 1. Q05 (YS-D01..YS-D07, §17) & Q06 (DS-D01..DS-D07, §21) Logical Dimensions
// ============================================================================

export const Q05_DIMENSION_IDS = [
  'YS-D01',
  'YS-D02',
  'YS-D03',
  'YS-D04',
  'YS-D05',
  'YS-D06',
  'YS-D07',
] as const;

export type Q05DimensionId = (typeof Q05_DIMENSION_IDS)[number];

export const Q06_DIMENSION_IDS = [
  'DS-D01',
  'DS-D02',
  'DS-D03',
  'DS-D04',
  'DS-D05',
  'DS-D06',
  'DS-D07',
] as const;

export type Q06DimensionId = (typeof Q06_DIMENSION_IDS)[number];

export const Q05_DIMENSION_KEYS = [
  'qualification_and_defining_purity',
  'participant_and_mechanism_potency',
  'configuration_integrity',
  'dependency_and_divisional_support',
  'structural_significance',
  'reinforcement_and_modification',
  'residual_configuration_condition',
] as const;

export type Q05DimensionKey = (typeof Q05_DIMENSION_KEYS)[number];

export const Q06_DIMENSION_KEYS = [
  'qualification_and_afflicting_mechanism',
  'original_affliction_potency',
  'mechanism_integrity_and_persistence',
  'dependency_and_structural_exposure',
  'reinforcement_and_compounding_constraints',
  'mitigation_cancellation_and_transformation',
  'residual_affliction_condition',
] as const;

export type Q06DimensionKey = (typeof Q06_DIMENSION_KEYS)[number];

export const Q05_DIMENSION_TO_Q01_DIM_ID: Readonly<Record<Q05DimensionId, string>> =
  Object.freeze({
    'YS-D01': 'ys_d01_qualification_and_defining_purity',
    'YS-D02': 'ys_d02_participant_and_mechanism_potency',
    'YS-D03': 'ys_d03_configuration_integrity',
    'YS-D04': 'ys_d04_dependency_and_divisional_support',
    'YS-D05': 'ys_d05_structural_significance',
    'YS-D06': 'ys_d06_reinforcement_and_modification',
    'YS-D07': 'ys_d07_residual_configuration_condition',
  });

export const Q06_DIMENSION_TO_Q01_DIM_ID: Readonly<Record<Q06DimensionId, string>> =
  Object.freeze({
    'DS-D01': 'ds_d01_qualification_and_afflicting_mechanism',
    'DS-D02': 'ds_d02_original_affliction_potency',
    'DS-D03': 'ds_d03_mechanism_integrity_and_persistence',
    'DS-D04': 'ds_d04_dependency_and_structural_exposure',
    'DS-D05': 'ds_d05_reinforcement_and_compounding_constraints',
    'DS-D06': 'ds_d06_mitigation_cancellation_and_transformation',
    'DS-D07': 'ds_d07_residual_affliction_condition',
  });

export const Q05_DIMENSION_TO_Q01_PROPERTY: Readonly<Record<Q05DimensionId, Q01MeasurementProperty>> =
  Object.freeze({
    'YS-D01': 'existence',
    'YS-D02': 'potency',
    'YS-D03': 'integrity',
    'YS-D04': 'resilience',
    'YS-D05': 'authority',
    'YS-D06': 'resilience',
    'YS-D07': 'potency',
  });

export const Q06_DIMENSION_TO_Q01_PROPERTY: Readonly<Record<Q06DimensionId, Q01MeasurementProperty>> =
  Object.freeze({
    'DS-D01': 'existence',
    'DS-D02': 'potency',
    'DS-D03': 'integrity',
    'DS-D04': 'authority',
    'DS-D05': 'potency',
    'DS-D06': 'resilience',
    'DS-D07': 'potency',
  });

// ============================================================================
// 2. Governing Laws (YD-L01..YD-L20, §40) & Acceptance Criteria (YD-A01..YD-A30, §41)
// ============================================================================

export const Q05_Q06_GOVERNING_LAWS = [
  'YD-L01', 'YD-L02', 'YD-L03', 'YD-L04', 'YD-L05',
  'YD-L06', 'YD-L07', 'YD-L08', 'YD-L09', 'YD-L10',
  'YD-L11', 'YD-L12', 'YD-L13', 'YD-L14', 'YD-L15',
  'YD-L16', 'YD-L17', 'YD-L18', 'YD-L19', 'YD-L20',
] as const;

export type Q05Q06GoverningLawId = (typeof Q05_Q06_GOVERNING_LAWS)[number];

export const Q05_Q06_ACCEPTANCE_CRITERIA = [
  'YD-A01', 'YD-A02', 'YD-A03', 'YD-A04', 'YD-A05', 'YD-A06',
  'YD-A07', 'YD-A08', 'YD-A09', 'YD-A10', 'YD-A11', 'YD-A12',
  'YD-A13', 'YD-A14', 'YD-A15', 'YD-A16', 'YD-A17', 'YD-A18',
  'YD-A19', 'YD-A20', 'YD-A21', 'YD-A22', 'YD-A23', 'YD-A24',
  'YD-A25', 'YD-A26', 'YD-A27', 'YD-A28', 'YD-A29', 'YD-A30',
] as const;

export type Q05Q06AcceptanceCriterionId = (typeof Q05_Q06_ACCEPTANCE_CRITERIA)[number];

export interface Q05Q06GovernanceRuleSpec {
  id: string;
  title: string;
  enforcedInvariant: string;
}

// ============================================================================
// 3. Qualification States (§5), Coverage (§6), Participant Roles (§10)
// ============================================================================

export const Q05_Q06_QUALIFICATION_STATES = [
  'qualified',
  'not_qualified',
  'conditionally_qualified',
  'indeterminate',
  'method_dependent',
  'not_evaluated',
  'unsupported_by_current_registry',
] as const;

export type Q05Q06QualificationState = (typeof Q05_Q06_QUALIFICATION_STATES)[number];

export const Q05_Q06_COVERAGE_CATEGORIES = [
  'fully_supported',
  'partially_supported',
  'provider_detected_locally_unverified',
  'requires_additional_evidence',
  'requires_additional_rule_implementation',
  'methodological_variant',
  'unsupported',
] as const;

export type Q05Q06CoverageCategory = (typeof Q05_Q06_COVERAGE_CATEGORIES)[number];

export const Q05_Q06_PARTICIPANT_ROLES = [
  'defining',
  'mandatory',
  'enabling',
  'reinforcing',
  'compensating',
  'constraining',
  'contextual',
  'external_dependency',
] as const;

export type Q05Q06ParticipantRole = (typeof Q05_Q06_PARTICIPANT_ROLES)[number];

export type Q05Q06ConfigurationPolarClass = 'yoga' | 'dosha' | 'neutral_or_mixed';

export type Q05Q06ConfigurationKind =
  | 'parashari_yoga'
  | 'jaimini_yoga'
  | 'parivartana_exchange'
  | 'neecha_bhanga'
  | 'neecha_bhanga_raja_yoga'
  | 'dosha'
  | 'western_aspect_configuration'
  | 'western_stellium'
  | 'other_configuration';

// ============================================================================
// 4. Analytical Fingerprints (§20 Yoga = 14, §26 Dosha = 13) & Projections (§35)
// ============================================================================

export const Q05_YOGA_FINGERPRINTS = [
  'fully_qualified_configuration',
  'conditionally_qualified_configuration',
  'high_defining_purity',
  'substantial_participant_capacity',
  'potent_but_constrained_configuration',
  'intact_but_limited_configuration',
  'independently_reinforced_configuration',
  'shared_dependency_configuration',
  'foundationally_significant_configuration',
  'structurally_significant_but_constrained_configuration',
  'divisional_contrast',
  'modified_configuration',
  'residual_limitation',
  'indeterminate_configuration_condition',
] as const;

export type Q05YogaFingerprintId = (typeof Q05_YOGA_FINGERPRINTS)[number];

export const Q06_DOSHA_FINGERPRINTS = [
  'qualified_afflicting_mechanism',
  'conditionally_qualified_dosha',
  'substantial_original_affliction',
  'limited_original_potency',
  'compounded_constraint',
  'shared_structural_exposure',
  'partially_mitigated_condition',
  'qualified_cancellation',
  'transformed_mechanism',
  'independently_compensated_condition',
  'residual_affliction',
  'divisional_contrast',
  'indeterminate_residual_condition',
] as const;

export type Q06DoshaFingerprintId = (typeof Q06_DOSHA_FINGERPRINTS)[number];

export const Q05_Q06_BACKEND_PROJECTION_IDS = [
  // Yoga Intelligence (8)
  'yi01_qualified_yoga_inventory',
  'yi02_top_yogas_by_declared_measurement',
  'yi03_yoga_purity_and_potency_breakdown',
  'yi04_participant_health_and_role_breakdown',
  'yi05_yoga_structural_significance',
  'yi06_reinforcement_and_limitation_explorer',
  'yi07_yoga_dependency_and_cluster_explorer',
  'yi08_yoga_analytical_trace',
  // Dosha Intelligence (8)
  'di01_qualified_dosha_inventory',
  'di02_original_vs_residual_dosha_condition',
  'di03_most_significant_doshas_by_declared_measurement',
  'di04_afflicting_mechanism_breakdown',
  'di05_participant_and_structural_exposure',
  'di06_mitigation_and_cancellation_explorer',
  'di07_independent_compensation_explorer',
  'di08_dosha_analytical_trace',
  // Shared Products (4)
  'yd01_yoga_dosha_interaction_matrix',
  'yd02_configuration_overlap_explorer',
  'yd03_configuration_dependability',
  'yd04_experimental_ysi_dsi_model_laboratory',
] as const;

export type Q05Q06BackendProjectionId = (typeof Q05_Q06_BACKEND_PROJECTION_IDS)[number];

// ============================================================================
// 5. Rule Registry, Coverage Inventory & Expansion Register Contracts (§§5–7)
// ============================================================================

export interface Q05Q06RulePathwayResult {
  pathwayId: string;
  label: string;
  satisfied: ThreeValuedLogicValue;
  evidenceIds: string[];
  missingInputs: string[];
  reason: string;
}

export interface Q05Q06RuleEvaluationOutcome {
  ruleId: string;
  ruleVersion: string;
  localVerificationStatus:
    | 'verified_qualified'
    | 'verified_not_qualified'
    | 'verified_indeterminate'
    | 'unverified_provider_only'
    | 'method_dependent';
  qualificationState: Q05Q06QualificationState;
  threeValuedResult: ThreeValuedLogicValue;
  definingConditions: Q05Q06DefiningConditionRecord[];
  pathwayMatches: Q05Q06RulePathwayResult[];
  participantRoleHints: Record<string, Q05Q06ParticipantRole[]>;
  notes: string[];
  sourceEvidenceIds: string[];
}

export interface Q05Q06RuleDefinition {
  ruleId: string;
  version: string;
  title: string;
  polarClass: Q05Q06ConfigurationPolarClass;
  configurationKind: Q05Q06ConfigurationKind;
  configurationFamily: string;
  allowedFrames: readonly CanonicalEvidenceFrame[];
  methodology: NigEdgeMethodology;
  coverageCategory: Q05Q06CoverageCategory;
  classicalCitation: string;
  methodologicalNotes: string[];
  empiricalStatus: EmpiricalValidationStatus;
}

export interface Q05Q06ExpansionRegisterEntry {
  familyKey: string;
  title: string;
  polarClass: Q05Q06ConfigurationPolarClass;
  coverageCategory: Q05Q06CoverageCategory;
  missingCapability:
    | 'classical_rule_specification'
    | 'required_chart_evidence'
    | 'methodological_harmonization'
    | 'kp_or_jaimini_rule_registry';
  rationale: string;
  targetFuturePackage: string;
}

export interface Q05Q06CoverageInventoryEntry {
  configurationId: string;
  name: string;
  polarClass: Q05Q06ConfigurationPolarClass;
  configurationKind: Q05Q06ConfigurationKind;
  configurationFamily: string;
  methodology: NigEdgeMethodology;
  chartFrame: NigChartFrame | CanonicalEvidenceFrame;
  coverageCategory: Q05Q06CoverageCategory;
  qualificationState: Q05Q06QualificationState;
  providerReportedPresent: boolean | null;
  locallyVerified: boolean;
  ruleId: string | null;
  missingEvidenceOrRuleReason: string | null;
}

export interface Q05Q06CoverageInventoryReport {
  totalConfigurationsInspected: number;
  countsByCategory: Record<Q05Q06CoverageCategory, number>;
  countsByQualificationState: Record<Q05Q06QualificationState, number>;
  countsByFamily: Record<string, number>;
  entries: Q05Q06CoverageInventoryEntry[];
  exhaustiveCoverageClaimed: false;
  limitations: string[];
}

export interface Q05Q06CatalogSpecEntry {
  indicatorKey: string;
  dimensionId: Q05DimensionId | Q06DimensionId;
  property: Q01MeasurementProperty;
  label: string;
  scale: Q01ScaleContract;
  normalizationMethodId: Q01NormalizationMethodId;
  requiredFrame: CanonicalEvidenceFrame;
  temporalScope: TemporalScope;
  observationCodes: readonly string[];
  mandatory: boolean;
  optionalRedistributable: boolean;
  empiricalStatus: EmpiricalValidationStatus;
}

// ============================================================================
// 6. Shared Configuration Foundation Profile Contracts (§§4, 8–16, 33)
// ============================================================================

export interface Q05Q06DefiningConditionRecord {
  conditionId: string;
  label: string;
  conditionRole:
    | 'mandatory'
    | 'optional_reinforcing'
    | 'alternative_sufficient'
    | 'conditional'
    | 'disqualifying';
  satisfied: ThreeValuedLogicValue;
  pathwayId: string | null;
  evidenceIds: string[];
  missingInputs: string[];
  reason: string;
}

export interface Q05Q06ParticipantHealthSnapshotRef {
  subject: PlanetaryStateSubjectName;
  entityId: string;
  isClassicalPlanet: boolean;
  isNode: boolean;
  isAscendant: boolean;
  q02HealthRef: {
    kind: 'classical_phi_vector' | 'nodal_nci_vector' | 'non_planetary_ascendant';
    canonicalCompositePhi: null;
    canonicalCompositeNci: null;
    dimensionStates:
      | Partial<Record<Q02DimensionId, Q01MeasurementState>>
      | Record<string, Q01MeasurementState>;
    shadbalaRequirementRatio: number | null;
    d1DignityClass: string | null;
    operatingConditionModifiers: string[];
    d9DignityOrVargottamaNote: string | null;
    nodalConditionSummary: string | null;
    residualConstraints: string[];
    trustCeiling: PropagatedTrustLevel;
  };
  q03FoundationalRef: {
    isLagnesh: boolean;
    relatesToAscendant: boolean;
    dimensionStates: Partial<Record<Q03DimensionId, Q01MeasurementState>>;
  } | null;
  q04AuthorityRef: {
    governedHouseCount: number;
    governedHouses: number[];
    inCollectiveCore: boolean;
    activeAuthorityPropositions: string[];
    dimensionStates: Partial<Record<Q04DimensionId, Q01MeasurementState>>;
  } | null;
}

export interface Q05Q06ParticipantRoleBinding {
  entityId: string;
  name: string;
  subject: PlanetaryStateSubjectName | null;
  isNode: boolean;
  isAscendant: boolean;
  roles: Q05Q06ParticipantRole[];
  primaryRole: Q05Q06ParticipantRole;
  k04SourceRoleLabel: string | null;
  healthSnapshot: Q05Q06ParticipantHealthSnapshotRef | null;
  isConstrained: boolean;
  constrainedReasons: string[];
  isSupporting: boolean;
  supportingReasons: string[];
  trustCeiling: PropagatedTrustLevel;
  authorityNote: string | null;
}

export interface Q05Q06RequiredRelationshipRecord {
  relationshipId: string;
  relationshipType: string;
  sourceEntityId: string;
  targetEntityId: string;
  chartFrame: NigChartFrame;
  methodology: NigEdgeMethodology;
  qualificationStatus: NigEdgeQualificationStatus | 'k01_direct';
  originalEvidenceIds: string[];
  orbDeg: number | null;
  drishtiType: string | null;
}

export interface Q05Q06PotencyProfile {
  status: 'measured' | 'categorical_only' | 'indeterminate' | 'not_applicable';
  participantShadbalaRatios: Array<{
    subject: Q02ClassicalPlanet;
    role: Q05Q06ParticipantRole;
    ratio: number | null;
    state: Q01MeasurementState;
  }>;
  mandatoryParticipantMinShadbalaRatio: number | null;
  meanQualifiedParticipantShadbalaRatio: number | null;
  definingRelationshipCount: number;
  tightestConjunctionOrAspectOrbDeg: number | null;
  divisionalContinuityCount: number;
  supportingMechanismRefs: string[];
  nonClassicalOrNodalParticipantsPresent: boolean;
  scalarAggregationAuthorized: false;
  notes: string[];
}

export interface Q05Q06IntegrityProfile {
  status: 'intact' | 'partially_compromised_preserved' | 'failed_qualification' | 'indeterminate';
  requiredParticipantConditionIntact: ThreeValuedLogicValue;
  requiredRelationshipContinuityIntact: ThreeValuedLogicValue;
  dependencyIntegrityIntact: boolean;
  competingRelationshipCount: number;
  crossDivisionalContrastDetected: boolean;
  compromisedParticipantIds: string[];
  internalConstraints: string[];
  externalConstraints: string[];
  constituentCancellationNeverAutoCancelsWhole: true;
  constraintsDoNotAutoCancel: true;
}

export interface Q05Q06StructuralSignificanceProfile {
  relevantHouses: number[];
  foundationalRelations: string[];
  governanceResponsibilities: string[];
  structuralDependencies: string[];
  sccIds: string[];
  inCycleBasin: boolean;
  clusterId: string | null;
  sharedMechanismId: string;
  mandatoryParticipantIds: string[];
  exclusiveResponsibilities: string[];
  alternativeSupportPathways: string[];
  contextualRelevance: string;
  authorityCountInvolved: number;
  multipliesPotencyByAuthority: false;
}

export interface Q05Q06FoundationalRelevanceProfile {
  hasQualifiedFoundationalRelevance: boolean;
  relatesToAscendant: boolean;
  relatesToLagnesh: boolean;
  relatesToFirstHouse: boolean;
  relatesToKendraNetwork: boolean;
  relatesToTrikonaNetwork: boolean;
  relatesToFoundationalDependencies: boolean;
  qualifiedTargetProperties: string[];
  evidenceIds: string[];
  circularFeedbackIntoQ03Blocked: true;
}

export interface Q05Q06ModificationTransitionRecord {
  modificationId: string;
  ruleId: string;
  targetEntityId: string;
  targetProperty: string;
  modifyingMechanism: K05MechanismId | 'K07_RECONCILIATION' | string;
  operation:
    | 'reinforcement'
    | 'attenuation'
    | 'cancellation'
    | 'compensation'
    | 'transformation'
    | 'limitation'
    | 'conditional_activation'
    | 'dependency_transmission'
    | 'competition'
    | 'synergy';
  originalCondition: string;
  qualification: ThreeValuedLogicValue;
  modifiedCondition: string;
  residualCondition: string;
  independentCompensation: string[];
  isTargetSpecific: true;
  alreadyAppliedK05OrderKey: string | null;
  doubleApplicationBlocked: true;
  evidenceIds: string[];
  conflictRefIds: string[];
}

export interface Q05Q06ClusterMembershipRecord {
  clusterId: string | null;
  sharedMechanismId: string;
  isPrimaryRepresentative: boolean;
  coMemberConfigurationIds: string[];
  coMemberNames: string[];
  sharedCoreEntities: string[];
  overlapType:
    | 'independent_mechanism'
    | 'shared_mechanism_cluster'
    | 'alternative_pathway'
    | 'exact_duplicate_merged';
  repeatedNameInflationBlocked: true;
}

export interface Q05Q06TemporalAndDeliverabilityRef {
  temporal: {
    natalInvariant: true;
    activationSubjects: string[];
    potentialTemporalEvidenceIds: string[];
    activationPrerequisites: string[];
    mutatedByCurrentDashaOrTransit: false;
    deferredTo: 'K09';
  };
  deliverability: {
    deferredTo: 'K08';
    potencyDoesNotEstablishDeliverability: true;
    notes: string[];
  };
}

export interface Q05Q06DependabilityRef {
  overallDependabilityCeiling: PropagatedTrustLevel;
  boundarySensitive: boolean;
  birthTimeSensitive: boolean;
  provisionalEvidenceIds: string[];
  unaffectedVerifiedEvidenceIds: string[];
  q01DependabilityProfileId: string;
  limitations: string[];
}

export interface Q05Q06ConfigurationFoundationProfile {
  configurationId: string;
  canonicalKey: string;
  name: string;
  alternativeNames: string[];
  polarClass: Q05Q06ConfigurationPolarClass;
  configurationKind: Q05Q06ConfigurationKind;
  configurationFamily: string;
  chartFrame: NigChartFrame | CanonicalEvidenceFrame;
  methodology: NigEdgeMethodology;
  ruleId: string;
  ruleVersion: string;
  coverageCategory: Q05Q06CoverageCategory;

  // Qualification (§5)
  qualificationState: Q05Q06QualificationState;
  threeValuedResult: ThreeValuedLogicValue;
  providerObservation: {
    present: boolean | null;
    cancelled: boolean | null;
    severityOrGrade: string | null;
    evidenceIds: string[];
    insufficientAsClassicalProof: true;
  };
  localVerification: {
    status: Q05Q06RuleEvaluationOutcome['localVerificationStatus'];
    ruleId: string;
    pathwayMatches: Q05Q06RulePathwayResult[];
    duplicatePathwayContributionsBlocked: true;
    sourceEvidenceIds: string[];
  };
  highStrengthOverrideBlocked: boolean;

  // Purity & Defining Coverage (§8)
  definingConditions: Q05Q06DefiningConditionRecord[];
  establishedApplicableConditionsCount: number;
  totalApplicableConditionsCount: number;
  conditionCoverageRatio: number | null;
  mandatoryConditionsSatisfied: ThreeValuedLogicValue;
  purityClass:
    | 'high_direct'
    | 'partial_or_conditional'
    | 'alternative_pathway'
    | 'disqualified'
    | 'unverified_or_indeterminate';
  purityIsNotManifestationProbability: true;

  // Participants & Relationships (§§4, 9, 10)
  participants: Q05Q06ParticipantRoleBinding[];
  mandatoryParticipantIds: string[];
  optionalParticipantIds: string[];
  requiredRelationships: Q05Q06RequiredRelationshipRecord[];

  // Evidence & Dependencies (§4)
  supportingEvidenceIds: string[];
  contradictoryEvidenceIds: string[];
  sharedDependencies: string[];
  sccIds: string[];
  inCycleBasin: boolean;

  // Potency, Integrity, Structural, Foundational (§§11–14)
  potencyProfile: Q05Q06PotencyProfile;
  integrityProfile: Q05Q06IntegrityProfile;
  structuralSignificance: Q05Q06StructuralSignificanceProfile;
  foundationalRelevance: Q05Q06FoundationalRelevanceProfile;

  // Original -> Modifications -> Residual + Compensation + Overlap + Conflicts (§§15–16, 22–27)
  originalConditionSummary: string;
  applicableModifications: Q05Q06ModificationTransitionRecord[];
  residualConditionSummary: string;
  independentCompensationRecords: Array<{
    recordId: string;
    ruleId: string;
    targetEntityId: string;
    description: string;
    evidenceIds: string[];
    distinctFromCancellation: true;
  }>;
  clusterMembership: Q05Q06ClusterMembershipRecord;
  conflictReferences: string[];

  // Quarantine & Dependability (§§32–33)
  temporalAndDeliverability: Q05Q06TemporalAndDeliverabilityRef;
  dependability: Q05Q06DependabilityRef;

  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q05Q06ClusterSummary {
  clusterId: string;
  sharedMechanismId: string;
  polarClass: Q05Q06ConfigurationPolarClass;
  sharedCoreEntities: string[];
  memberConfigurationIds: string[];
  memberNames: string[];
  primaryRepresentativeId: string | null;
  independentMechanismCount: number;
  repeatedNameInflationBlocked: true;
}

export interface Q05Q06SharedFoundationResult {
  schemaVersion: typeof Q05_Q06_SCHEMA_VERSION;
  chartVersion: string;
  sourceInputFingerprint: string;
  strictNonProvisional: boolean;
  q02R01ResolvedViaK04AspectLineage: boolean;
  coverageInventory: Q05Q06CoverageInventoryReport;
  expansionRegister: readonly Q05Q06ExpansionRegisterEntry[];
  configurations: Q05Q06ConfigurationFoundationProfile[];
  clusters: Q05Q06ClusterSummary[];
  excludedOrUnqualifiedConfigurationIds: string[];
  executionTimeMs: number;
  sourceChartImmutabilityVerified: true;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 7. Registered Residual & Experimental Policy Contracts (§§25, 28, 30)
// ============================================================================

export interface Q05Q06RegisteredResidualPolicy {
  policyId: string;
  label: string;
  applicableMechanism: 'I04_partial_mitigation' | 'I05_qualified_cancellation' | 'I06_compensation';
  formula: 'Residual = Original * (1 - m)' | 'categorical_only';
  parameterM: number | null;
  parameterProvenance: string;
  authorizedForCanonicalDefault: false;
  empiricalStatus: 'not_validated';
}

export interface Q05Q06ExperimentalPolicySpec {
  policyId: string;
  indexTarget: 'YSI' | 'DSI';
  label: string;
  intendedProperty: Q01MeasurementProperty;
  applicableFamily: string;
  aggregationMethodId: Extract<Q01AggregationMethodId, 'A01' | 'A02' | 'A03' | 'A04' | 'A05' | 'A06' | 'A07' | 'A08'>;
  requiresExplicitCompatibleInputs: true;
  canonicalDefaultWeights: null;
  authorizedForProduction: false;
  empiricalStatus: 'not_validated';
  notes: string;
}

export interface Q05Q06NormalizedDimensionSlot<DimId extends string = string> {
  dimensionId: DimId;
  q01DimensionId: string;
  property: Q01MeasurementProperty;
  measurementState: Q01MeasurementState;
  scalarValue: number | null;
  trustCeiling: PropagatedTrustLevel;
  summary: string;
}

export interface Q05Q06QuantitativeBundleStub {
  indicatorRecords: QuantitativeIndicatorRecord[];
  dimensionRecords: QuantitativeDimensionRecord[];
  channelBalances: Q01ChannelBalanceRecord[];
  dependabilityProfiles: Q01DependabilityProfile[];
  usagePolicyTier: Q01UsagePolicyTier;
}

// ============================================================================
// 8. Phase 2 Contracts: YSI 7D (§17–§20) & DSI 7D (§21–§26)
// ============================================================================

export interface Q05YogaDimensionEntry {
  dimensionId: Q05DimensionId;
  dimensionKey: Q05DimensionKey;
  q01DimensionId: string;
  property: Q01MeasurementProperty;
  measurementState: Q01MeasurementState;
  scalarValue: number | null;
  categoryLabel: string | null;
  trustCeiling: PropagatedTrustLevel;
  q01IndicatorRecord: QuantitativeIndicatorRecord;
  q01DimensionRecord: QuantitativeDimensionRecord;
  gatingAudit: Q01GatingAuditRecord;
  limitations: string[];
}

export interface Q05YogaDimensionProfile {
  configurationId: string;
  canonicalKey: string;
  name: string;
  configurationKind: Q05Q06ConfigurationKind;
  configurationFamily: string;
  chartFrame: NigChartFrame | CanonicalEvidenceFrame;
  indexId: typeof Q05_YSI_IMD_ID;
  canonicalCompositeYsi: null;
  compositeAuthorized: false;
  nonCompositeReason: string;
  qualificationState: Q05Q06QualificationState;
  threeValuedResult: ThreeValuedLogicValue;
  conditionCoverageRatio: number | null;
  purityClass: Q05Q06ConfigurationFoundationProfile['purityClass'];
  dimensions: Record<Q05DimensionId, Q05YogaDimensionEntry>;
  indicatorRecords: QuantitativeIndicatorRecord[];
  dimensionRecords: QuantitativeDimensionRecord[];
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  reinforcementSummary: {
    divisionalSupportCount: number;
    reinforcementChannelCount: number;
    appliedModificationsCount: number;
    constraintCount: number;
    d9SupportDoesNotAutoCancelD1Constraint: true;
  };
  residualSummary: {
    residualStatus: 'unconstrained' | 'modified_retained' | 'constrained_preserved' | 'disqualified' | 'indeterminate';
    residualRetentionRatio: number | null;
    summary: string;
  };
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface Q06DoshaOriginalCondition {
  qualificationState: Q05Q06QualificationState;
  definingMechanism: string;
  definingConditionCoverageRatio: number | null;
  originalAfflictionPotencyRatio: number | null;
  originalIntegrityStatus: Q05Q06IntegrityProfile['status'];
  structuralExposureHouseCount: number;
  exposedHouses: number[];
  originalConditionSummary: string;
  preservedPreMitigationBaseline: true;
}

export interface Q06DoshaReinforcementProfile {
  compoundingConstraintCount: number;
  reinforcementRefs: string[];
  compoundingReasons: string[];
}

export interface Q06DoshaMitigationProfile {
  qualifiedCancellationApplied: boolean;
  qualifiedCancellationMechanismRefs: string[];
  partialMitigationPolicyId: string | null;
  partialMitigationM: number | null;
  transformationApplied: boolean;
  transformationRefs: string[];
  mitigationChannelCount: number;
  targetSpecificModifications: Q05Q06ModificationTransitionRecord[];
  idempotentOrderKeysApplied: string[];
  cancellationNeverAutoZeroesOriginalBaseline: true;
}

export interface Q06DoshaResidualCondition {
  residualStatus:
    | 'full_unmitigated'
    | 'partially_mitigated_categorical'
    | 'partially_mitigated_proportional_experimental'
    | 'qualified_cancellation_target_specific'
    | 'transformed_mechanism'
    | 'disqualified'
    | 'indeterminate';
  residualAfflictionScalar: number | null;
  proportionalFormulaApplied: boolean;
  unquantifiedResidualNotEquatedToZero: true;
  residualSummary: string;
}

export interface Q06DoshaIndependentCompensation {
  hasIndependentCompensation: boolean;
  compensationChannelCount: number;
  compensationRecords: Q05Q06ConfigurationFoundationProfile['independentCompensationRecords'];
  distinctFromI05Cancellation: true;
  compensatingEntities: string[];
}

export interface Q06DoshaDimensionEntry {
  dimensionId: Q06DimensionId;
  dimensionKey: Q06DimensionKey;
  q01DimensionId: string;
  property: Q01MeasurementProperty;
  measurementState: Q01MeasurementState;
  scalarValue: number | null;
  categoryLabel: string | null;
  trustCeiling: PropagatedTrustLevel;
  q01IndicatorRecord: QuantitativeIndicatorRecord;
  q01DimensionRecord: QuantitativeDimensionRecord;
  gatingAudit: Q01GatingAuditRecord;
  limitations: string[];
}

export interface Q06DoshaDimensionProfile {
  configurationId: string;
  canonicalKey: string;
  name: string;
  configurationKind: Q05Q06ConfigurationKind;
  configurationFamily: string;
  chartFrame: NigChartFrame | CanonicalEvidenceFrame;
  indexId: typeof Q06_DSI_IMD_ID;
  canonicalCompositeDsi: null;
  compositeAuthorized: false;
  nonCompositeReason: string;
  qualificationState: Q05Q06QualificationState;
  threeValuedResult: ThreeValuedLogicValue;
  dimensions: Record<Q06DimensionId, Q06DoshaDimensionEntry>;
  indicatorRecords: QuantitativeIndicatorRecord[];
  dimensionRecords: QuantitativeDimensionRecord[];
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  originalCondition: Q06DoshaOriginalCondition;
  reinforcementAndCompounding: Q06DoshaReinforcementProfile;
  mitigationCancellationTransformation: Q06DoshaMitigationProfile;
  residualCondition: Q06DoshaResidualCondition;
  independentCompensation: Q06DoshaIndependentCompensation;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 9. Phase 2 Contracts: Fingerprints (§20 Yoga = 14, §26 Dosha = 13)
// ============================================================================

export interface Q05YogaFingerprintEntry {
  fingerprintId: Q05YogaFingerprintId;
  title: string;
  propositionStatement: string;
  qualificationState: ThreeValuedLogicValue;
  requiredConditions: string[];
  evidenceIds: string[];
  dependabilityCeiling: PropagatedTrustLevel;
  unvalidatedNumericThresholdUsed: false;
}

export interface Q05YogaFingerprintEvaluation {
  configurationId: string;
  name: string;
  entries: Q05YogaFingerprintEntry[];
  activeFingerprintIds: Q05YogaFingerprintId[];
  indeterminateFingerprintIds: Q05YogaFingerprintId[];
  empiricalStatus: 'not_validated';
}

export interface Q06DoshaFingerprintEntry {
  fingerprintId: Q06DoshaFingerprintId;
  title: string;
  propositionStatement: string;
  qualificationState: ThreeValuedLogicValue;
  requiredConditions: string[];
  evidenceIds: string[];
  dependabilityCeiling: PropagatedTrustLevel;
  unvalidatedNumericThresholdUsed: false;
}

export interface Q06DoshaFingerprintEvaluation {
  configurationId: string;
  name: string;
  entries: Q06DoshaFingerprintEntry[];
  activeFingerprintIds: Q06DoshaFingerprintId[];
  indeterminateFingerprintIds: Q06DoshaFingerprintId[];
  cancellationVsCompensationSeparated: true;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 10. Phase 2 Contracts: Yoga–Dosha Coexistence (§27), Rankings (§31), Dependability (§32), Lab (§30)
// ============================================================================

export const Q05_Q06_COEXISTENCE_MECHANISMS = [
  'independent_coexistence',
  'shared_participant_roles',
  'shared_defining_mechanisms',
  'competing_influences',
  'conditional_opposition',
  'qualified_modification',
  'independent_compensation',
  'unresolved_conflict',
] as const;

export type Q05Q06CoexistenceMechanism = (typeof Q05_Q06_COEXISTENCE_MECHANISMS)[number];

export interface Q05Q06CoexistenceInteractionRecord {
  interactionId: string;
  yogaConfigurationId: string;
  yogaName: string;
  doshaConfigurationId: string;
  doshaName: string;
  mechanisms: Q05Q06CoexistenceMechanism[];
  sharedEntityIds: string[];
  sharedMechanismRefs: string[];
  k07ConflictIds: string[];
  k05ModificationIds: string[];
  channelBalanceStatus: 'quantified_compatible' | 'categorical_only_incompatible_or_unquantified';
  channelBalance: Q01ChannelBalanceRecord | null;
  blockedReason: string | null;
  summary: string;
  yogaMinusDoshaForbidden: true;
  empiricalStatus: 'not_validated';
}

export interface Q05Q06CoexistenceSummary {
  totalYogaCount: number;
  totalDoshaCount: number;
  interactionRecords: Q05Q06CoexistenceInteractionRecord[];
  channelBalances: Q01ChannelBalanceRecord[];
  quantifiedPairCount: number;
  unquantifiedPairCount: number;
  k07ConflictRefsConsumed: string[];
  chartQualityYogaMinusDoshaForbidden: true;
  empiricalStatus: 'not_validated';
}

export type Q05Q06CompatibleRankingBasis =
  | 'condition_coverage'
  | 'participant_capacity'
  | 'structural_significance'
  | 'dependency_exposure'
  | 'original_dosha_potency'
  | 'residual_dosha_potency'
  | 'experimental_composite';

export interface Q05Q06ComparativeRankingProfile {
  rankingProfileId: string;
  polarScope: 'yoga' | 'dosha';
  basis: Q05Q06CompatibleRankingBasis;
  actualMeasuredDefinition: string;
  modeId: Q01RankingModeId;
  q01RankingResult: Q01RankingResult;
  missingOrIndeterminateConfigIds: string[];
  excludedCrossFamilyConfigIds: string[];
  tiesRetained: true;
  universalCompositeRankingBlocked: true;
  empiricalStatus: 'not_validated';
}

export interface Q05Q06IncompatibleComparisonRejection {
  rejectionId: string;
  candidateConfigIds: string[];
  attemptedModeOrBasis: string;
  reasonCode:
    | 'mixed_yoga_and_dosha'
    | 'incompatible_frame_or_family'
    | 'incompatible_measurement_property'
    | 'missing_required_scalar_input';
  message: string;
}

export interface Q05Q06ComparativeRankingBundle {
  yogaRankings: Q05Q06ComparativeRankingProfile[];
  doshaRankings: Q05Q06ComparativeRankingProfile[];
  rejectedComparisons: Q05Q06IncompatibleComparisonRejection[];
  paretoTradeoffRankings: Q05Q06ComparativeRankingProfile[];
  empiricalStatus: 'not_validated';
}

export interface Q05Q06ConfigurationDependabilityRecord {
  configurationId: string;
  name: string;
  polarClass: Q05Q06ConfigurationPolarClass;
  q01DependabilityProfile: Q01DependabilityProfile;
  strictViewQualificationState: Q05Q06QualificationState;
  comprehensiveViewQualificationState: Q05Q06QualificationState;
  affectedByProvisionalEvidence: boolean;
  provisionalEvidenceIds: string[];
  unaffectedVerifiedEvidenceIds: string[];
  dependabilityNeverScalesPotency: true;
}

export interface Q05Q06DependabilityAndDualViewSummary {
  recordsByConfigurationId: Record<string, Q05Q06ConfigurationDependabilityRecord>;
  strictViewEligibleIds: string[];
  strictViewExcludedProvisionalIds: string[];
  comprehensiveViewIds: string[];
  provisionalEvidenceIsolated: boolean;
  affectedConfigurationsCount: number;
  unaffectedConfigurationsCount: number;
  empiricalStatus: 'not_validated';
}

export interface Q05Q06ExperimentalPolicyRequest {
  experimentRunLabel?: string;
  indexTarget: 'YSI' | 'DSI';
  policyId: string;
  configurationId: string;
  weightingPolicyId?: Q01WeightingPolicyId | null;
  explicitWeights?: Readonly<Record<string, number>> | null;
  weightsProvenance?: string;
  partialMitigationM?: number | null;
  mitigationMProvenance?: string | null;
  includeContributionTrace?: boolean;
  includeSensitivity?: boolean;
  strictNonProvisional?: boolean;
}

export interface Q05Q06ExperimentalPolicyResult {
  experimentRunId: string;
  indexTarget: 'YSI' | 'DSI';
  policyId: string;
  configurationId: string;
  configurationName: string;
  aggregationMethodId: Q01AggregationMethodId;
  executed: boolean;
  blockedReason: string | null;
  experimentalCompositeValue: number | null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  compositeAuthorized: false;
  authorizedForProduction: false;
  underlyingVectorsPreserved: true;
  dimensionScalarsUsed: Readonly<Record<string, number | null>>;
  contributionTrace: Q01ContributionTrace | null;
  sensitivityScenarios: Q01SensitivityScenarioRecord[];
  completeness: Q01CompletenessProfile | null;
  dependability: Q01DependabilityProfile | null;
  empiricalStatus: 'not_validated';
}

export interface Q05Q06DimensionsAndComparisonResult {
  schemaVersion: typeof Q05_Q06_SCHEMA_VERSION;
  chartVersion: string;
  strictNonProvisional: boolean;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  compositeAuthorized: false;
  yogaProfiles: Record<string, Q05YogaDimensionProfile>;
  doshaProfiles: Record<string, Q06DoshaDimensionProfile>;
  yogaFingerprints: Record<string, Q05YogaFingerprintEvaluation>;
  doshaFingerprints: Record<string, Q06DoshaFingerprintEvaluation>;
  coexistenceSummary: Q05Q06CoexistenceSummary;
  rankings: Q05Q06ComparativeRankingBundle;
  dependabilityAndDualViews: Q05Q06DependabilityAndDualViewSummary;
  experimentalEvaluations: Q05Q06ExperimentalPolicyResult[];
  allIndicatorRecords: QuantitativeIndicatorRecord[];
  allDimensionRecords: QuantitativeDimensionRecord[];
  executionTimeMs: number;
  empiricalStatus: 'not_validated';
}

