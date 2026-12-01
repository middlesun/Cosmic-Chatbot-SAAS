/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q04 (PAI) Contracts
 *
 * Planetary Authority Intelligence (PAI) & Authority Distribution Contracts (DEV06 / Q04 v1.0).
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 *
 * Also hosts the shared DEV06 governance contracts:
 *  - Q02 Carry-Forward Requirements Register (`Q02-R01`..`Q02-R06`, §162)
 *  - Canonical Strength Issue Register Bridge (`#1`..`#8`, §163)
 *  - Consolidated Mathematical Model Approval Register (`PHI`, `NCI`, `AHI`, `PAI`, §164)
 *  - Shared Acceptance Criteria (`AP-A01`..`AP-A15`, §161)
 *
 * Strictly enforces:
 *  - 10-dimensional vector P(p) = [G, F, I, D, R, C, V, H, K, X] (`PA-D01`..`PA-D10`)
 *  - Canonical composite PAI strictly null (`compositeAuthorized: false`)
 *  - Structural authority != planetary health != favourable influence != deliverability (`PAL01`..`PAL03`)
 *  - Nodes Rahu/Ketu permitted relational/dispositional/configurational/contextual authority without fabricated sign governance (`PAL20`)
 *  - Ascendant excluded from classical planetary PAI (`§64`)
 *  - K03 AC1–AC6 authority classes never coerced into numeric multipliers (`PAL19`)
 */

import type {
  Q01AggregationMethodId,
  Q01CompletenessProfile,
  Q01DependabilityProfile,
  Q01GatingAuditRecord,
  Q01IndependenceAuditRecord,
  Q01IndicatorSpec,
  Q01MeasurementProperty,
  Q01MeasurementState,
  Q01NormalizationMethodId,
  Q01RankingResult,
  Q01ScaleContract,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  Q01WeightingPolicyId,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { Q02ClassicalPlanet, Q02LunarNode } from './q02Types';
import type { Q03DimensionId } from './q03Types';
import type { AuthorityClassification } from './k03Types';
import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  EvidenceEntityRef,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';
import type { TemporalScope } from '../v2Engine/types';

export const Q04_ENGINE_VERSION = 'q04.1.0' as const;
export const Q04_PIPELINE_VERSION = 'q04.pipeline.1.0' as const;
export const Q04_PAI_IMD_ID = 'q04_pai_v1' as const;
export const Q04_QIP_SCHEMA_VERSION = 'q04.qip.1.0' as const;

// ============================================================================
// 1. Eligible Planetary Subjects, Dimensions (PA-D01..PA-D10) & Families
// ============================================================================

export const Q04_ELIGIBLE_PLANETARY_SUBJECTS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

export type Q04PlanetarySubject = (typeof Q04_ELIGIBLE_PLANETARY_SUBJECTS)[number];

export const Q04_EXCLUDED_CLASSICAL_PAI_SUBJECTS = ['Ascendant'] as const;

export const Q04_DIMENSION_IDS = [
  'PA-D01',
  'PA-D02',
  'PA-D03',
  'PA-D04',
  'PA-D05',
  'PA-D06',
  'PA-D07',
  'PA-D08',
  'PA-D09',
  'PA-D10',
] as const;

export type Q04DimensionId = (typeof Q04_DIMENSION_IDS)[number];

export const Q04_VECTOR_KEYS = ['G', 'F', 'I', 'D', 'R', 'C', 'V', 'H', 'K', 'X'] as const;
export type Q04VectorKey = (typeof Q04_VECTOR_KEYS)[number];

export const Q04_DIMENSION_KEYS = [
  'governance_authority',
  'foundational_authority',
  'positional_and_direct_influence',
  'dispositional_authority',
  'indirect_influence_and_reach',
  'configuration_authority',
  'cross_divisional_authority',
  'structural_centrality',
  'structural_criticality_and_exclusivity',
  'contextual_planetary_significance',
] as const;

export type Q04DimensionKey = (typeof Q04_DIMENSION_KEYS)[number];

export const Q04_DIMENSION_ID_TO_KEY: Readonly<Record<Q04DimensionId, Q04DimensionKey>> =
  Object.freeze({
    'PA-D01': 'governance_authority',
    'PA-D02': 'foundational_authority',
    'PA-D03': 'positional_and_direct_influence',
    'PA-D04': 'dispositional_authority',
    'PA-D05': 'indirect_influence_and_reach',
    'PA-D06': 'configuration_authority',
    'PA-D07': 'cross_divisional_authority',
    'PA-D08': 'structural_centrality',
    'PA-D09': 'structural_criticality_and_exclusivity',
    'PA-D10': 'contextual_planetary_significance',
  });

export const Q04_DIMENSION_TO_VECTOR_SYMBOL: Readonly<Record<Q04DimensionId, Q04VectorKey>> =
  Object.freeze({
    'PA-D01': 'G',
    'PA-D02': 'F',
    'PA-D03': 'I',
    'PA-D04': 'D',
    'PA-D05': 'R',
    'PA-D06': 'C',
    'PA-D07': 'V',
    'PA-D08': 'H',
    'PA-D09': 'K',
    'PA-D10': 'X',
  });

export const Q04_DIMENSION_TO_Q01_DIM_ID: Readonly<Record<Q04DimensionId, string>> =
  Object.freeze({
    'PA-D01': 'pa_d01_governance_authority',
    'PA-D02': 'pa_d02_foundational_authority',
    'PA-D03': 'pa_d03_positional_and_direct_influence',
    'PA-D04': 'pa_d04_dispositional_authority',
    'PA-D05': 'pa_d05_indirect_influence_and_reach',
    'PA-D06': 'pa_d06_configuration_authority',
    'PA-D07': 'pa_d07_cross_divisional_authority',
    'PA-D08': 'pa_d08_structural_centrality',
    'PA-D09': 'pa_d09_structural_criticality_and_exclusivity',
    'PA-D10': 'pa_d10_contextual_planetary_significance',
  });

export const Q04_DIMENSION_TO_Q01_PROPERTY: Readonly<
  Record<Q04DimensionId, Q01MeasurementProperty>
> = Object.freeze({
  'PA-D01': 'authority',
  'PA-D02': 'authority',
  'PA-D03': 'influence',
  'PA-D04': 'authority',
  'PA-D05': 'influence',
  'PA-D06': 'authority',
  'PA-D07': 'authority',
  'PA-D08': 'influence',
  'PA-D09': 'resilience',
  'PA-D10': 'authority',
});

export const Q04_INDICATOR_FAMILY_IDS = [
  'PA-F01',
  'PA-F02',
  'PA-F03',
  'PA-F04',
  'PA-F05',
  'PA-F06',
  'PA-F07',
  'PA-F08',
  'PA-F09',
  'PA-F10',
] as const;

export type Q04IndicatorFamilyId = (typeof Q04_INDICATOR_FAMILY_IDS)[number];

export interface Q04IndicatorCatalogEntry {
  indicatorKey: string;
  familyId: Q04IndicatorFamilyId;
  dimensionId: Q04DimensionId;
  q01DimensionId: string;
  label: string;
  description: string;
  property: Q01MeasurementProperty;
  scale: Q01ScaleContract;
  normalizationMethodId: Q01NormalizationMethodId | 'k05_three_valued_qualification';
  graphProjection: string;
  relationshipTypes: readonly string[];
  requiredFrame: CanonicalEvidenceFrame;
  temporalScope: TemporalScope;
  observationCodes: readonly string[];
  mandatory: boolean;
  optionalRedistributable: boolean;
  domainKind: NonNullable<Q01IndicatorSpec['domainKind']>;
  overlapGroup:
    | 'IG_GOVERNANCE_MULTI_ROLE_OVERLAP'
    | 'IG_DIRECT_VS_INDIRECT_REACH_OVERLAP'
    | 'IG_CONFIG_SHARED_MECHANISM'
    | 'IG_VARGAS_NON_INFLATION'
    | 'IG_COLLECTIVE_CORE_NON_DUP'
    | null;
  includedInQ01ImdDimensions: boolean;
  applicableSubjects: readonly Q04PlanetarySubject[];
  excludedSubjects: readonly PlanetaryStateSubjectName[];
  nodalNonLordshipEnforced: boolean;
  provisionalByConvention: boolean;
  isDescriptiveOnly: boolean;
  releaseEligibilityTier: Q01UsagePolicyTier;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 2. Q04 Governing Laws (PAL01–PAL26) & Acceptance Criteria (PA-A01–PA-A35, AP-A01–AP-A15)
// ============================================================================

export const Q04_GOVERNING_LAWS = [
  'PAL01', 'PAL02', 'PAL03', 'PAL04', 'PAL05', 'PAL06', 'PAL07', 'PAL08', 'PAL09',
  'PAL10', 'PAL11', 'PAL12', 'PAL13', 'PAL14', 'PAL15', 'PAL16', 'PAL17', 'PAL18',
  'PAL19', 'PAL20', 'PAL21', 'PAL22', 'PAL23', 'PAL24', 'PAL25', 'PAL26',
] as const;

export type Q04GoverningLawId = (typeof Q04_GOVERNING_LAWS)[number];

export const Q04_ACCEPTANCE_CRITERIA = [
  'PA-A01', 'PA-A02', 'PA-A03', 'PA-A04', 'PA-A05', 'PA-A06', 'PA-A07', 'PA-A08',
  'PA-A09', 'PA-A10', 'PA-A11', 'PA-A12', 'PA-A13', 'PA-A14', 'PA-A15', 'PA-A16',
  'PA-A17', 'PA-A18', 'PA-A19', 'PA-A20', 'PA-A21', 'PA-A22', 'PA-A23', 'PA-A24',
  'PA-A25', 'PA-A26', 'PA-A27', 'PA-A28', 'PA-A29', 'PA-A30', 'PA-A31', 'PA-A32',
  'PA-A33', 'PA-A34', 'PA-A35',
] as const;

export type Q04AcceptanceCriterionId = (typeof Q04_ACCEPTANCE_CRITERIA)[number];

export const Q04_SHARED_ACCEPTANCE_CRITERIA = [
  'AP-A01', 'AP-A02', 'AP-A03', 'AP-A04', 'AP-A05',
  'AP-A06', 'AP-A07', 'AP-A08', 'AP-A09', 'AP-A10',
  'AP-A11', 'AP-A12', 'AP-A13', 'AP-A14', 'AP-A15',
] as const;

export type Q04SharedAcceptanceCriterionId = (typeof Q04_SHARED_ACCEPTANCE_CRITERIA)[number];

export interface Q04GovernanceRuleSpec {
  id: Q04GoverningLawId | Q04AcceptanceCriterionId | Q04SharedAcceptanceCriterionId;
  title: string;
  enforcedInvariant: string;
}

// ============================================================================
// 3. Dimension Contracts (PA-D01 through PA-D10) & Influence Footprint
// ============================================================================

export type Q04HouseClassificationRole =
  | 'lagnesh'
  | 'kendra_lord'
  | 'trikona_lord'
  | 'dusthana_lord'
  | 'upachaya_lord'
  | 'maraka_related_lord'
  | 'yogakaraka';

export interface Q04GovernanceInventoryEntry {
  planet: Q04PlanetarySubject;
  houseNumber: number;
  sign: string;
  governanceConvention: string;
  chartFrame: CanonicalEvidenceFrame;
  coexistingClassifications: Q04HouseClassificationRole[];
  evidenceIds: string[];
  additionalResponsibilities: string[];
  methodologicalAlternatives: string[];
}

export interface Q04GovernanceAuthorityDimension {
  dimensionId: 'PA-D01';
  vectorSymbol: 'G';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  isClassicalLordshipApplicable: boolean;
  nodalNonLordshipGuardApplied: boolean;
  governanceInventory: Q04GovernanceInventoryEntry[];
  coexistingRolesPreserved: Q04HouseClassificationRole[];
  descriptiveCounts: {
    distinctGovernedHousesCount: number;
    distinctFoundationalGovernanceRolesCount: number;
    relevantConfigurationResponsibilitiesCount: number;
    governanceRelationshipsInSelectedFrameCount: number;
  };
  objectiveHouseRelevanceEvaluations: Array<{
    objective: string;
    relevantHouses: number[];
    ruleId: string;
    context: string;
    method: string;
    qualificationState: 'true' | 'false' | 'indeterminate';
    structuralConsequence: string;
  }>;
  universalHouseRankingBlocked: true;
  equalAuthorityPointsBlocked: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q04FoundationalAuthorityDimension {
  dimensionId: 'PA-D02';
  vectorSymbol: 'F';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  holdsAscendantLordship: boolean;
  firstHouseRelationshipRefs: string[];
  kendraGovernanceHouses: number[];
  trikonaGovernanceHouses: number[];
  foundationalDependencyResponsibilities: string[];
  chandraReferenceRoles: string[];
  solarReferenceRoles: string[];
  d9FoundationalResponsibilities: string[];
  foundationalConfigurationRefs: string[];
  primaryVsAlternativeFramesSeparated: true;
  authorityIndependentOfPhi: true;
  multipliedByPhiBlocked: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export type Q04DirectInfluenceMechanismKind =
  | 'occupancy'
  | 'governance'
  | 'association'
  | 'aspect'
  | 'dependency'
  | 'modification';

export interface Q04DirectInfluenceRelationshipRecord {
  relationshipId: string;
  sourceEntityId: string;
  targetEntityId: string;
  direction: 'directed' | 'reciprocal' | 'collective';
  mechanismKind: Q04DirectInfluenceMechanismKind;
  frame: CanonicalEvidenceFrame;
  applicableConditionSummary: string;
  methodology: string;
  evidenceIds: string[];
}

export interface Q04DirectInfluenceDimension {
  dimensionId: 'PA-D03';
  vectorSymbol: 'I';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  occupiedHouses: Array<{ house: number; frame: CanonicalEvidenceFrame }>;
  directRelationships: Q04DirectInfluenceRelationshipRecord[];
  semanticBreakdownByMechanism: Record<Q04DirectInfluenceMechanismKind, number>;
  reciprocalInferredMerelyFromConnectivityBlocked: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q04DispositionalAuthorityDimension {
  dimensionId: 'PA-D04';
  vectorSymbol: 'D';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  signDispositionalGraph: {
    directDependents: string[];
    distinctIndirectDependents: string[];
    maxQualifiedDepth: number | null;
    terminalBasinMembership: boolean;
    terminalBasinSize: number | null;
    collectiveCoreMembership: {
      inCollectiveCore: boolean;
      sccId: string | null;
      coreMembers: string[];
      internalDependencies: string[];
      externalIncomingDependencies: string[];
      externalOutgoingDependencies: string[];
    };
  };
  stellarDispositionalGraph: {
    directStellarDependents: string[];
    distinctIndirectStellarDependents: string[];
    maxQualifiedStellarDepth: number | null;
  };
  directionConventionExplicit: 'planet_to_dispositor_vs_reverse_authority_projection';
  collectiveAuthorityNotDuplicatedAcrossMembers: true;
  constraintOnDispositorDoesNotAutoReduceAuthority: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export type Q04FootprintRelationshipFamily =
  | 'houses_occupied'
  | 'houses_governed'
  | 'houses_aspected'
  | 'planets_associated'
  | 'planets_disposed'
  | 'planets_depending_indirectly'
  | 'stellar_relationships'
  | 'configuration_participation'
  | 'divisional_responsibilities'
  | 'foundational_roles'
  | 'qualified_modifications'
  | 'domain_relevance_refs'
  | 'temporal_non_natal_refs';

export interface Q04InfluenceFootprintRecord {
  footprintId: string;
  sourcePlanet: Q04PlanetarySubject;
  targetEntityId: string;
  relationshipFamily: Q04FootprintRelationshipFamily;
  direction: 'outgoing' | 'incoming' | 'reciprocal' | 'collective';
  reachKind: 'direct' | 'indirect';
  frame: CanonicalEvidenceFrame;
  mechanism: string;
  pathwayRefs: string[];
  evidenceIds: string[];
  qualificationState: 'true' | 'false' | 'indeterminate';
  dependabilityCeiling: PropagatedTrustLevel;
  applicableModificationRefs: string[];
  contextualRelevanceSummary: string | null;
}

export interface Q04ReachabilityRecord {
  projectionId: string;
  frame: CanonicalEvidenceFrame;
  direction: 'outgoing_authority_projection' | 'incoming_dependency_projection';
  eligibleEdgeTypes: string[];
  maxDepthK: number;
  directTargetsR1: string[];
  boundedTargetsWithinKRleK: string[];
  indirectTargetsRIndirect: string[];
  declaredUniverseSizeU: number | null;
  sourceIncludedInUniverse: boolean;
  reachRatio: number | null;
  truncated: boolean;
  truncationReason: string | null;
  topologicalReachNotAstrologicalEffectMagnitude: true;
}

export interface Q04IndirectInfluenceDimension {
  dimensionId: 'PA-D05';
  vectorSymbol: 'R';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  footprintRecords: Q04InfluenceFootprintRecord[];
  reachabilityByProjection: Q04ReachabilityRecord[];
  semanticFootprintCounts: {
    totalTypedEdges: number;
    uniqueConnectedEntities: number;
    d1OnlyRelationships: number;
    distinctMechanismFamilies: number;
    unapprovedAuthorityMultiplierBlocked: true;
  };
  propagationBoundaries: {
    connectivityNotQualifiedTransmission: true;
    universalGraphHopDecayBlocked: true;
  };
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export type Q04ConfigurationParticipantRole =
  | 'mandatory_participant'
  | 'enabling_participant'
  | 'reinforcing_participant'
  | 'compensating_participant'
  | 'contextual_participant';

export interface Q04ConfigurationAuthorityDimension {
  dimensionId: 'PA-D06';
  vectorSymbol: 'C';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  participations: Array<{
    configurationId: string;
    configurationName: string;
    participantRole: Q04ConfigurationParticipantRole;
    definingRelationship: string;
    mandatoryOrOptional: 'mandatory' | 'optional';
    sharedMechanismId: string;
    internalDependencies: string[];
    externalDependencies: string[];
    applicableModifications: string[];
    qualificationState: 'true' | 'false' | 'indeterminate';
  }>;
  metrics: {
    qualifiedConfigurationMembershipCount: number;
    distinctConfigurationMechanismCount: number;
    mandatoryParticipantRoleCount: number;
    distinctSharedDependencyCount: number;
    independentConfigurationClusterCount: number;
    structuralConsequences: string[];
  };
  unqualifiedConfigurationsExcluded: true;
  configurationPotencyScoresBlocked: true;
  q02R01AspectEvidenceSafeguard: {
    carryForwardId: 'Q02-R01';
    missingAspectEvidenceNotFailed: true;
    status: 'resolved_in_q05_q06';
  };
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q04DivisionalAuthorityDimension {
  dimensionId: 'PA-D07';
  vectorSymbol: 'V';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  perFrameAuthority: Array<{
    division: string;
    frame: CanonicalEvidenceFrame;
    governedHouses: number[];
    foundationalRoles: string[];
    dispositionalDependents: string[];
    configurationRoles: string[];
    domainRelevanceNote: string | null;
  }>;
  crossDivisionalComparison: {
    repeatedGovernanceRoles: string[];
    repeatedFoundationalRoles: string[];
    repeatedDependencyMechanisms: string[];
    distinctVargaSpecificAuthority: string[];
    authorityReinforcedAcrossFrames: string[];
    authorityChangingAcrossFrames: string[];
  };
  vargaEdgesExcludedFromD1Total: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q04CentralityModelSpec {
  modelId: string;
  status: 'evaluated' | 'deferred';
  graphProjection: string;
  direction: 'directed_out' | 'directed_in' | 'undirected_projection';
  edgeEligibility: string;
  weightSemantics: string;
  disconnectedNodeHandling: string;
  mathematicalConvention: string;
  computationalComplexity: string;
  value: number | null;
  limitations: string[];
}

export interface Q04StructuralCentralityDimension {
  dimensionId: 'PA-D08';
  vectorSymbol: 'H';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  k06EffectiveHubProfileRef: string | null;
  degreeMeasurements: {
    declaredProjectionId: string;
    inDegree: number;
    outDegree: number;
    uniqueNeighbourDegree: number;
    eligibleGraphUniverseSize: number | null;
    normalizedDegree: number | null;
    multigraphBlindNormalizationBlocked: true;
  };
  relationshipFamilyDiversityCount: number;
  additionalCentralityModels: Q04CentralityModelSpec[];
  centralityNotAuthorityOrCriticality: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q04CounterfactualCriticalityExperimentRecord {
  experimentId: string;
  maskedEntityId: string;
  maskedRelationshipId: string | null;
  baselineProjectionId: string;
  scenarioProjectionId: string;
  propertyF:
    | 'reachable_entity_count'
    | 'qualified_pathway_count'
    | 'retained_governance_connectivity'
    | 'independent_support_group_count'
    | 'qualified_configuration_connectivity';
  baselineValueFG: number | null;
  perturbedValueFGPrime: number | null;
  deltaFGMinusFGPrime: number | null;
  relativeConsequence: number | null;
  unclampedNegativePreserved: true;
  affectedStructures: string[];
  unaffectedStructures: string[];
  alternativePathwaysAvailable: string[];
  sourceChartMutated: false;
  notEventProbability: true;
  limitations: string[];
}

export interface Q04CriticalityAndExclusivityDimension {
  dimensionId: 'PA-D09';
  vectorSymbol: 'K';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  mandatoryDependencies: Array<{
    originEntityId: string;
    targetStructureId: string;
    mandatoryRole: string;
    requiredConditions: string[];
    alternativePathways: string[];
    sharedPrerequisites: string[];
    qualificationState: 'true' | 'false' | 'indeterminate';
    isTopologicalDominator: boolean;
  }>;
  exclusivityClassifications: Array<
    | 'exclusive_responsibility'
    | 'shared_responsibility'
    | 'mandatory_pathway'
    | 'alternative_qualified_pathway'
    | 'partial_replacement'
    | 'unresolved_replacement_availability'
  >;
  bottleneckCategories: Array<
    | 'candidate_bottleneck'
    | 'topological_bottleneck'
    | 'shared_dependency_constraint'
    | 'mandatory_structural_dependency'
    | 'role_specific_limitation'
    | 'alternative_pathway_available'
    | 'functional_bottleneck_deferred_to_k08'
  >;
  counterfactualExperiments: Q04CounterfactualCriticalityExperimentRecord[];
  bottleneckSafeguards: {
    dciLowPhiCycleAloneBlocked: true;
    topologicalNotFunctionalIndispensability: true;
    functionalCriticalityDeferredToK08: true;
    empiricalCriticalityNotEstablished: true;
  };
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q04ContextualSignificanceDimension {
  dimensionId: 'PA-D10';
  vectorSymbol: 'X';
  q01DimensionId: string;
  subject: Q04PlanetarySubject;
  propositionTraces: Array<{
    objective:
      | 'foundational_integrity'
      | 'general_natal_structure'
      | 'house_specific_investigation'
      | 'configuration_specific_investigation'
      | 'existing_domain_proposition';
    proposition: string;
    relevantEvidenceIds: string[];
    applicableRole: string;
    methodology: 'parashari' | 'kp' | 'jaimini' | 'stellar' | 'registered_other';
    k03AuthorityClass: AuthorityClassification;
    structuralConsequence: string;
    qualificationState: 'true' | 'false' | 'indeterminate';
    limitations: string[];
  }>;
  k03PreservedAxes: {
    validity: string;
    reliability: string;
    methodologicalSignificance: string;
    contextualRelevance: string;
    potency: string;
    independence: string;
    reinforcement: string;
    modification: string;
    structuralCriticality: string;
    temporalRelevanceRefsSeparated: string[];
  };
  temporalSeparatedFromNatalPai: true;
  authorityClassNumericMultiplierBlocked: true;
  averagingAuthorityClassesBlocked: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 4. Authority Overlays (§67), Distribution (ACI = Σ pᵢ², §109–112, §127), Health Comparison & Fingerprints
// ============================================================================

export interface Q04AuthorityOverlaysRecord {
  q02PlanetaryHealthRef: string | null;
  q02NodalConditionRef: string | null;
  functionalOrientationSummary: string[];
  dependencyQualitySummary: string[];
  supportingInfluenceRefs: string[];
  constrainingInfluenceRefs: string[];
  vulnerabilitySummary: string[];
  resilienceSummary: string[];
  conflictRefs: string[];
  dependabilityRef: string | null;
  temporalRelevanceRefs: string[];
  temporalActivationDoesNotAlterNatalPai: true;
}

export const Q04_DISTRIBUTION_UNIVERSES = [
  'house_governance',
  'foundational_responsibilities',
  'dispositor_dependencies',
  'configuration_responsibilities',
  'direct_influence',
  'indirect_reach',
  'contextual_significance',
  'collective_core_responsibilities',
] as const;

export type Q04DistributionUniverseId = (typeof Q04_DISTRIBUTION_UNIVERSES)[number];

export interface Q04AuthorityDistributionUniverseRecord {
  universeId: Q04DistributionUniverseId;
  responsibilityUniverseDescription: string;
  allocationPolicy: string;
  allocationDefined: boolean;
  denominator: number | null;
  authorityHolders: string[];
  individualShares: Record<string, number>;
  sharedAssignments: Array<{ responsibilityId: string; holders: string[]; policy: string }>;
  collectiveCoreAssignments: Array<{ sccId: string; members: string[]; coreShare: number | null }>;
  sharesSumToOneWithinTolerance: boolean | null;
  aciHerfindahl: number | null;
  effectiveAuthorityHolderCount: number | null;
  interpretationClass:
    | 'concentrated_authority'
    | 'distributed_authority'
    | 'shared_authority'
    | 'collective_core_authority'
    | 'method_specific_authority_distribution'
    | 'unresolved_allocation';
  duplicateInflationBlocked: true;
  aciNotHealthWeaknessOrProbability: true;
  dependabilityCeiling: PropagatedTrustLevel;
  limitations: string[];
}

export interface Q04AuthorityDistributionProfile {
  chartVersion: string;
  byUniverse: Record<Q04DistributionUniverseId, Q04AuthorityDistributionUniverseRecord>;
  singleCommonUniverseAssumed: false;
  empiricalStatus: 'not_validated';
}

export interface Q04HealthAuthorityComparisonRow {
  subject: Q04PlanetarySubject;
  q02CapacityMeasurements: {
    shadbalaUncappedRatio: number | null;
    bavBindus: number | null;
    applicableToSubject: boolean;
  };
  q02HealthOrNciDimensionRefs: string[];
  q04GovernanceMeasurements: {
    distinctGovernedHousesCount: number;
    coexistingRoles: Q04HouseClassificationRole[];
  };
  q04FootprintMeasurements: {
    totalTypedEdges: number;
    uniqueConnectedEntities: number;
    indirectReachCount: number;
  };
  q04DependencyResponsibilities: {
    directDependentsCount: number;
    indirectDependentsCount: number;
    inCollectiveCore: boolean;
  };
  q04CriticalityFindings: string[];
  comparativePatternNotes: string[];
  dependabilityCeiling: PropagatedTrustLevel;
  materialConflictIds: string[];
  canonicalCompositePhi: null;
  canonicalCompositePai: null;
}

export interface Q04HealthAuthorityComparisonMatrix {
  chartVersion: string;
  rowsBySubject: Record<Q04PlanetarySubject, Q04HealthAuthorityComparisonRow>;
  requiresApprovedCutoffsForLabels: false;
  manufacturedScalarAxisBlocked: true;
  k08DeliverabilityNotImplemented: true;
  empiricalStatus: 'not_validated';
}

export const Q04_FINGERPRINT_PROPOSITIONS = [
  'foundational_authority_holder',
  'extensive_house_governor',
  'direct_influence_hub',
  'dispositional_authority_hub',
  'collective_dependency_core_member',
  'configuration_anchor',
  'shared_structural_dependency',
  'narrow_but_exclusive_responsibility',
  'extensive_but_replaceable_connectivity',
  'high_authority_with_constrained_condition',
  'cross_divisional_authority_contrast',
  'context_specific_authority',
  'indeterminate_authority',
] as const;

export type Q04FingerprintPropositionId = (typeof Q04_FINGERPRINT_PROPOSITIONS)[number];

export interface Q04AuthorityFingerprintEntry {
  classificationId: string;
  propositionId: Q04FingerprintPropositionId;
  title: string;
  propositionStatement: string;
  requiredConditions: string[];
  evidenceReferences: string[];
  qualificationState: 'true' | 'false' | 'indeterminate';
  dependabilityCeiling: PropagatedTrustLevel;
  limitations: string[];
  undocumentedGraphThresholdBlocked: true;
  empiricalStatus: 'not_validated';
}

export interface Q04PlanetaryAuthorityFingerprintProfile {
  subject: Q04PlanetarySubject;
  indexId: typeof Q04_PAI_IMD_ID;
  entries: Q04AuthorityFingerprintEntry[];
  activePropositionIds: Q04FingerprintPropositionId[];
  indeterminatePropositionIds: Q04FingerprintPropositionId[];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 5. Experimental PAI, Rankings (§122–124), 22-Collection Profile (§126), Projections (§128) & Shared Registers
// ============================================================================

export interface Q04ExperimentalPaiModelRequest {
  experimentModelId: string;
  label: string;
  measurementObjective: string;
  usagePolicyTier: 'experimental' | 'diagnostic';
  graphProjection: string;
  includedDimensionIds: Q04DimensionId[];
  aggregationMethodId: 'A01' | 'A02' | 'A03' | 'A05' | 'A08';
  weightingPolicyId: Q01WeightingPolicyId | null;
  explicitWeights: Record<string, number> | null;
  weightsProvenance: string;
  independencePolicy: string;
  completenessPolicy: 'none' | 'proportional_optional_only';
  strictNonProvisional: boolean;
  authorizedForProduction: false;
}

export interface Q04ExperimentalPaiEvaluationRecord {
  experimentRunId: string;
  subject: Q04PlanetarySubject;
  request: Q04ExperimentalPaiModelRequest;
  experimentalCompositeValue: number | null;
  canonicalCompositePai: null;
  compositeAuthorized: false;
  authorizedForProduction: false;
  blockedReason: string | null;
  underlyingVectorPreserved: true;
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  sensitivity: Q01SensitivityScenarioRecord[];
  empiricalStatus: 'not_validated';
}

export type Q04CompatibleRankingDimensionId =
  | 'distinct_governed_houses'
  | 'foundational_responsibilities'
  | 'direct_influence_reach'
  | 'indirect_influence_reach'
  | 'dispositional_dependency_count'
  | 'configuration_responsibility'
  | 'effective_hub_measurements'
  | 'defined_structural_consequence'
  | 'context_specific_significance'
  | 'explicit_experimental_pai';

export interface Q04CompatibleRankingProfile {
  rankingDimensionId: Q04CompatibleRankingDimensionId;
  measurementUniverseId: string;
  tiesRetained: true;
  missingOrIneligibleSubjectsPreserved: PlanetaryStateSubjectName[];
  nodalVsClassicalIncompatibleBlocked: boolean;
  q01RankingResult: Q01RankingResult;
  universalCompositeAuthorityRankingBlocked: true;
}

export const Q04_BACKEND_PROJECTION_IDS = [
  'pa01_most_influential_planets',
  'pa02_planetary_governance_matrix',
  'pa03_planetary_influence_footprint',
  'pa04_direct_and_indirect_influence_explorer',
  'pa05_dispositor_authority_map',
  'pa06_collective_dependency_core_explorer',
  'pa07_foundational_authority_profile',
  'pa08_configuration_authority_explorer',
  'pa09_cross_divisional_authority_comparison',
  'pa10_effective_hub_profile',
  'pa11_critical_dependency_explorer',
  'pa12_structural_impact_analysis',
  'pa13_authority_distribution_dashboard',
  'pa14_health_authority_comparison',
  'pa15_contextual_authority_explorer',
  'pa16_planetary_authority_analytical_trace',
  'pa17_pai_experimental_model_laboratory',
] as const;

export type Q04BackendProjectionId = (typeof Q04_BACKEND_PROJECTION_IDS)[number];

export interface Q04BackendProjectionRecord<T = Record<string, unknown>> {
  projectionId: Q04BackendProjectionId;
  title: string;
  actualMeasurementDefinition: string;
  backendProjectionOnly: true;
  canonicalCompositePai: null;
  connectivityNotComprehensiveAuthority: true;
  payload: T;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export type Q04BackendProductProjections = Record<
  Q04BackendProjectionId,
  Q04BackendProjectionRecord
>;

export interface Q04PlanetaryAuthorityProfile {
  schemaVersion: typeof Q04_QIP_SCHEMA_VERSION;
  engineVersion: typeof Q04_ENGINE_VERSION;
  indexId: typeof Q04_PAI_IMD_ID;
  // 22 logical §126 collections
  subjectIdentityAndChartVersion: {
    subject: Q04PlanetarySubject;
    entityId: string;
    entityRef: EvidenceEntityRef;
    chartId: string;
    chartVersion: string;
    isNode: boolean;
  };
  governanceInventory: Q04GovernanceAuthorityDimension;
  foundationalResponsibilities: Q04FoundationalAuthorityDimension;
  directInfluence: Q04DirectInfluenceDimension;
  dispositionalResponsibilities: Q04DispositionalAuthorityDimension;
  indirectReach: Q04ReachabilityRecord[];
  completeInfluenceFootprint: Q04IndirectInfluenceDimension;
  configurationResponsibilities: Q04ConfigurationAuthorityDimension;
  divisionalAuthority: Q04DivisionalAuthorityDimension;
  structuralCentrality: Q04StructuralCentralityDimension;
  criticality: Q04CriticalityAndExclusivityDimension;
  exclusivityAndAlternatives: Q04CriticalityAndExclusivityDimension['exclusivityClassifications'];
  contextualSignificance: Q04ContextualSignificanceDimension;
  authorityConcentrationRefs: {
    distributionUniverseIds: Q04DistributionUniverseId[];
    aciByUniverse: Record<string, number | null>;
  };
  collectiveCoreResponsibilities: {
    inCollectiveCore: boolean;
    sccIds: string[];
    coreMemberSets: string[][];
    notDuplicatedAcrossMembers: true;
  };
  healthAndOrientationOverlays: Q04AuthorityOverlaysRecord;
  supportingAndConstrainingInfluences: {
    supportingRefs: string[];
    constrainingRefs: string[];
  };
  conflictsAndModifications: {
    k07CirIds: string[];
    k05PmlRecordIds: string[];
  };
  evidenceAndMathematicalTraces: {
    sourceEvidenceIds: string[];
    indicatorRecordIds: string[];
    dimensionRecordIds: Record<Q04DimensionId, string>;
  };
  dependabilityAndSensitivity: {
    dependability: Q01DependabilityProfile;
    completeness: Q01CompletenessProfile;
    sensitivityRecords: Q01SensitivityScenarioRecord[];
    independenceAudits: Q01IndependenceAuditRecord[];
  };
  rankingEligibility: {
    eligibleRankingDimensions: Q04CompatibleRankingDimensionId[];
    incompatibleNodalRankingsBlocked: boolean;
  };
  compositePaiAndReleaseEligibility: {
    canonicalCompositePai: null;
    compositeAuthorized: false;
    nonCompositeReason: string;
    releaseEligibilityTier: Q01UsagePolicyTier;
    experimentalEvaluations: Q04ExperimentalPaiEvaluationRecord[];
    empiricalStatus: EmpiricalValidationStatus;
  };
  fingerprints: Q04PlanetaryAuthorityFingerprintProfile;
}

export interface Q04FocusedConsumptionProfile {
  tier: 'focused_consumption';
  chartVersion: string;
  indexId: typeof Q04_PAI_IMD_ID;
  canonicalCompositePai: null;
  compositeAuthorized: false;
  subjectsSummarized: Q04PlanetarySubject[];
  materialConstraintsBySubject: Record<Q04PlanetarySubject, string[]>;
  significantModificationsBySubject: Record<Q04PlanetarySubject, string[]>;
  importantConflictsBySubject: Record<Q04PlanetarySubject, string[]>;
  dependabilityCeilingsBySubject: Record<Q04PlanetarySubject, PropagatedTrustLevel>;
  missingDataStatusBySubject: Record<Q04PlanetarySubject, string[]>;
  evidenceRetrievalRefsBySubject: Record<Q04PlanetarySubject, string[]>;
  empiricalStatus: 'not_validated';
}

export interface Q04NormalizedCanonicalProfile {
  tier: 'normalized_canonical';
  chartVersion: string;
  indexId: typeof Q04_PAI_IMD_ID;
  canonicalCompositePai: null;
  compositeAuthorized: false;
  vectorsBySubject: Record<
    Q04PlanetarySubject,
    Record<Q04VectorKey, {
      dimensionId: Q04DimensionId;
      measurementState: Q01MeasurementState;
      scalarValue: number | null;
      trustCeiling: PropagatedTrustLevel;
    }>
  >;
  authorityDistribution: Q04AuthorityDistributionProfile;
  healthAuthorityComparison: Q04HealthAuthorityComparisonMatrix;
  fingerprintsBySubject: Record<Q04PlanetarySubject, Q04PlanetaryAuthorityFingerprintProfile>;
  empiricalStatus: 'not_validated';
}

export interface Q04FullDiagnosticOutput {
  engineVersion: typeof Q04_ENGINE_VERSION;
  pipelineVersion: typeof Q04_PIPELINE_VERSION;
  indexId: typeof Q04_PAI_IMD_ID;
  canonicalCompositePai: null;
  compositeAuthorized: false;
  strictView: Q04NormalizedCanonicalProfile;
  comprehensiveView: Q04NormalizedCanonicalProfile;
  focusedConsumption: Q04FocusedConsumptionProfile;
  normalizedCanonical: Q04NormalizedCanonicalProfile;
  expandedForensic: {
    planetaryAuthorityProfiles: Record<Q04PlanetarySubject, Q04PlanetaryAuthorityProfile>;
    authorityDistribution: Q04AuthorityDistributionProfile;
    healthAuthorityComparison: Q04HealthAuthorityComparisonMatrix;
    compatibleRankings: Q04CompatibleRankingProfile[];
    backendProjections: Q04BackendProductProjections;
  };
  sourceChartImmutabilityVerified: true;
  empiricalStatus: 'not_validated';
}

export type Q04DownstreamConsumerId =
  | 'Q05'
  | 'Q06'
  | 'Q07'
  | 'Q08'
  | 'K08'
  | 'K09'
  | 'K10'
  | 'analytical_toolkit'
  | 'chart_intelligence_dashboard';

export interface Q04DownstreamConsumerView {
  consumerId: Q04DownstreamConsumerId;
  chartVersion: string;
  indexId: typeof Q04_PAI_IMD_ID;
  requiresScalarCompositePai: false;
  canonicalCompositePai: null;
  compositeAuthorized: false;
  eligibleSubjects: readonly Q04PlanetarySubject[];
  dimensionStatesBySubject: Record<Q04PlanetarySubject, Record<Q04DimensionId, Q01MeasurementState>>;
  activeFingerprintsBySubject: Record<Q04PlanetarySubject, Q04FingerprintPropositionId[]>;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 6. Shared Governance Registers (§162 Carry-Forward, §163 Issue Register Bridge, §164 Model Approval)
// ============================================================================

export type Q02CarryForwardId =
  | 'Q02-R01'
  | 'Q02-R02'
  | 'Q02-R03'
  | 'Q02-R04'
  | 'Q02-R05'
  | 'Q02-R06';

export interface Q02CarryForwardRequirementEntry {
  requirementId: Q02CarryForwardId;
  title: string;
  specSectionRef: string;
  status:
    | 'resolved_in_q03_q04_phase1'
    | 'resolved_in_q05_q06'
    | 'resolved_in_q07'
    | 'resolved_in_q08'
    | 'evaluated_in_q07_q08_composite_null_pending_dev22'
    | 'retained_for_q05'
    | 'retained_for_q07'
    | 'retained_for_q07_q08'
    | 'applied_in_q03_q04_owned_q08'
    | 'retained_for_external_empirical_dev22';
  primaryOwner: string;
  summary: string;
  affectedFiles: string[];
  verificationEvidence: string;
}

export interface CanonicalStrengthIssueBridgeEntry {
  issueNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  title: string;
  dispositionInCanonicalStrength:
    | 'RESOLVED_WITH_DOCUMENTED_VARIANTS'
    | 'PARTIALLY_RESOLVED'
    | 'DEFERRED_WITH_JUSTIFICATION';
  q03ImpactDimensions: Q03DimensionId[];
  q04ImpactDimensions: Q04DimensionId[];
  r08ConsumerGatingEnforced: true;
  neverPromoteProvisionalToDecisive: true;
  handlingSummary: string;
}

export interface MathematicalModelApprovalEntry {
  modelKey: 'PHI' | 'NCI' | 'AHI' | 'PAI' | 'YSI' | 'DSI';
  indexId: string;
  intendedProperty: string;
  currentMaturity: 'L1_vector_foundation' | 'L4_uncalibrated_experimental_composite';
  availableMeasurements: string[];
  candidateAggregationModels: Array<'A01' | 'A02' | 'A03' | 'A04' | 'A05' | 'A08'>;
  unapprovedParameters: string[];
  verificationRequirements: string[];
  releaseEligibility: Q01UsagePolicyTier;
  approvalStatus: 'unapproved_composite_null';
  canonicalCompositeAuthorized: false;
  descriptiveApprovalStatus?: 'pending_explicit_descriptive_owner_signoff' | 'vector_only_no_scalar_composite';
  descriptiveReleaseRequirements?: readonly string[];
  empiricalValidationGate?: 'DEV22_blocking_predictive_and_empirically_supported_claims';
  ownerBeforeDev08:
    | 'Q07_Q08_model_evaluation_and_approval'
    | 'DEV22_empirical_validation_and_owner_signoff';
  empiricalStatus: 'not_validated';
}
