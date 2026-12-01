/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q07 Types & Contracts
 *
 * Phase 1: Q07 Comparative, House Condition, Mixed-Condition & Composite Evaluation
 * Covers Spec §§4–17, Laws QC-L01..QC-L07, QC-L15, QC-L16, Criteria QC-A01..QC-A13,
 * and Carry-Forward Requirements Q02-R03 (Mixed-Condition Resolution) & Q02-R04 (Composite Dossier).
 *
 * Pure TypeScript / Web-standard definitions (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero production weight invention.
 * All canonical composites (`canonicalCompositePhi/Nci/Ahi/Pai/Ysi/Dsi/House`) remain strictly `null`.
 */

import type {
  Q01AggregationMethodId,
  Q01ChannelBalanceRecord,
  Q01CompletenessProfile,
  Q01ContributionTrace,
  Q01DependabilityProfile,
  Q01ExperimentRun,
  Q01MeasurementProperty,
  Q01MeasurementState,
  Q01RankingModeId,
  Q01RankingResult,
  Q01ScaleType,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { Q02ClassicalPlanet, Q02DimensionId, Q02LunarNode } from './q02Types';
import type { Q03DimensionId } from './q03Types';
import type {
  MathematicalModelApprovalEntry,
  Q04DimensionId,
  Q04PlanetarySubject,
} from './q04Types';
import type {
  Q05DimensionId,
  Q05Q06ConfigurationKind,
  Q05Q06ConfigurationPolarClass,
  Q05Q06QualificationState,
  Q06DimensionId,
} from './q05q06Types';
import type { StrengthApplicabilityStatus } from '../v2Engine/canonicalStrength/types';
import type { K06HouseFacet, K06LifeDomain } from './k06Types';
import type {
  CanonicalEvidenceFrame,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Version, Constants, Laws & Acceptance Registries
// ============================================================================

export const Q07_ENGINE_VERSION = 'q07.1.0' as const;
export const Q07_SCHEMA_VERSION = 'q07.schema.1.0' as const;
export const Q07_PIPELINE_VERSION = 'q07.pipeline.1.0' as const;

export const Q07_HOUSE_STRENGTH_IMD_ID = 'q07_house_strength_v1' as const;
export const Q07_HOUSE_VULNERABILITY_IMD_ID = 'q07_house_vulnerability_v1' as const;

export const Q07_GOVERNING_LAWS = [
  'QC-L01',
  'QC-L02',
  'QC-L03',
  'QC-L04',
  'QC-L05',
  'QC-L06',
  'QC-L07',
  'QC-L15',
  'QC-L16',
] as const;

export type Q07GoverningLawId = (typeof Q07_GOVERNING_LAWS)[number];

export const Q07_ACCEPTANCE_CRITERIA = [
  'QC-A01',
  'QC-A02',
  'QC-A03',
  'QC-A04',
  'QC-A05',
  'QC-A06',
  'QC-A07',
  'QC-A08',
  'QC-A09',
  'QC-A10',
  'QC-A11',
  'QC-A12',
  'QC-A13',
] as const;

export type Q07AcceptanceCriterionId = (typeof Q07_ACCEPTANCE_CRITERIA)[number];

export interface Q07GovernanceSpec {
  id: string;
  title: string;
  enforcedInvariant: string;
}

export type Q07IndexFamilyKey =
  | 'PHI'
  | 'NCI'
  | 'AHI'
  | 'PAI'
  | 'YSI'
  | 'DSI'
  | 'HOUSE_STRENGTH'
  | 'HOUSE_VULNERABILITY';

export type Q07HouseFrameId = 'whole_sign' | 'sripati_bhava' | 'placidus_cusp';

// ============================================================================
// 2. Shared Comparative Foundation (§4)
// ============================================================================

export interface Q07SharedComparisonMissingEntry {
  subjectId: string;
  dimensionOrIndicator: string;
  state: Q01MeasurementState;
  reason: string;
}

export interface Q07SharedComparisonEnvelope {
  comparisonId: string;
  family: Q07IndexFamilyKey;
  title: string;
  comparedProperty: Q01MeasurementProperty | string;
  comparedSubjects: string[];
  measurementDefinition: string;
  compatibleUnitsAndScales: {
    units: string[];
    scales: Q01ScaleType[];
    crossCategoryIsolationEnforced: boolean;
    crossScaleBlocked: boolean;
    compatibilityNotes: string;
  };
  methodology: {
    rankingModeId: Q01RankingModeId;
    rankingModeKey: string;
    tieEpsilon: number;
    frame: CanonicalEvidenceFrame | 'multi_frame_isolated' | 'mixed_compatible';
    usagePolicyTier: Q01UsagePolicyTier;
  };
  rankingEligibility: {
    eligibleSubjectIds: string[];
    excludedSubjectIds: string[];
    exclusionReasons: Record<string, string>;
  };
  missingMeasurements: Q07SharedComparisonMissingEntry[];
  ties: {
    tiesPreserved: true;
    tieGroups: string[][];
    hasTies: boolean;
  };
  dependabilitySummary: {
    overallCeiling: PropagatedTrustLevel;
    bySubject: Record<string, PropagatedTrustLevel>;
    dependabilityDecoupledFromMagnitude: true;
  };
  limitations: string[];
  partialOrderOnly: boolean;
  q01RankingResult: Q01RankingResult;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 3. Planetary Health (§5) & Nodal (§5) Comparisons
// ============================================================================

export interface Q07PlanetaryHealthComparisonRow {
  planet: Q02ClassicalPlanet;
  dimensions: Record<
    Q02DimensionId,
    {
      measurementState: Q01MeasurementState;
      scalarValue: number | null;
      trustCeiling: PropagatedTrustLevel;
    }
  >;
  shadbalaTotalVirupas: number | null;
  shadbalaBphsRatio: number | null;
  shadbalaModernRatio: number | null;
  bavBindus: number | null;
  vimshopakaRatio: number | null;
  originalConstraintsCount: number;
  residualConstraintsCount: number;
  reinforcementChannelCount: number;
  competingChannelBalance: Q01ChannelBalanceRecord | null;
  hasResidualMitigation: boolean;
  divisionalClassification: string;
}

export interface Q07NodalComparisonRow {
  node: Q02LunarNode;
  nodeConvention: 'mean' | 'true' | 'not_applicable';
  shadbalaAndBavFabricated: false;
  crossCategoryRankingWithClassicalBlocked: true;
  reliabilityCeiling: PropagatedTrustLevel;
  dispositorChainExists: boolean;
  signDispositorEntityId: string | null;
  stellarDispositorEntityId: string | null;
  directAssociationsCount: number;
  aspectsReceivedCount: number;
  k05UnresolvedRequirementsCount: number;
  k07ConflictIds: string[];
  compatibleSharedCounts: {
    dispositorAndConstraintChannelCount: number;
    k07ConflictCount: number;
  };
}

export interface Q07PlanetaryHealthAndNodalComparisons {
  classicalRowsByPlanet: Record<Q02ClassicalPlanet, Q07PlanetaryHealthComparisonRow>;
  classicalEnvelopes: {
    rawShadbalaVirupas: Q07SharedComparisonEnvelope;
    bphsRequirementRatio: Q07SharedComparisonEnvelope;
    modernRequirementRatio: Q07SharedComparisonEnvelope;
    bavNatalSignBindus: Q07SharedComparisonEnvelope;
    vimshopakaRatio: Q07SharedComparisonEnvelope;
    byPhiDimension: Record<Q02DimensionId, Q07SharedComparisonEnvelope>;
    residualConstraintExposure: Q07SharedComparisonEnvelope;
    reinforcementChannelSupport: Q07SharedComparisonEnvelope;
    paretoMultiObjectivePhi: Q07SharedComparisonEnvelope;
    uncertaintyBandPartialOrder: Q07SharedComparisonEnvelope;
    experimentalPolicies: Q07SharedComparisonEnvelope[];
  };
  nodalRowsByNode: Record<Q02LunarNode, Q07NodalComparisonRow>;
  nodalIsolatedEnvelopes: {
    crossCategoryClassicalVsNodalBlockCheck: Q07SharedComparisonEnvelope;
    nodalDispositorAndConstraintChannels: Q07SharedComparisonEnvelope;
  };
  sharedPropertyCrossSubjectComparisons: {
    gatingRule: string;
    shadbalaAndLordshipCrossComparisonBlocked: true;
    envelopes: Q07SharedComparisonEnvelope[];
  };
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 4. Mixed-Condition Resolution — Q02-R03 (§6, QC-A04)
// ============================================================================

export const Q07_MIXED_CONDITION_CLASSIFICATIONS = [
  'a_established_capacity_with_constraints',
  'b_established_weakness_with_reinforcement',
  'c_positional_strength_with_operating_constraints',
  'd_divisional_reinforcement_with_natal_weakness',
  'e_strong_authority_with_compromised_health',
  'f_independent_support_and_constraint',
  'g_mixed_condition_unknown_overall_capacity',
  'h_insufficient_evidence',
] as const;

export type Q07MixedConditionClassification =
  (typeof Q07_MIXED_CONDITION_CLASSIFICATIONS)[number];

export interface Q07MixedConditionProfile {
  subject: Q04PlanetarySubject;
  entityId: string;
  isClassicalPlanet: boolean;
  primaryClassification: Q07MixedConditionClassification;
  applicableClassifications: Q07MixedConditionClassification[];
  shadbalaAvailable: boolean;
  capacityClaimsBlocked: boolean;
  capacityClaimBlockReason: string | null;
  establishedSupportChannelsCount: number;
  establishedConstraintChannelsCount: number;
  competingChannelBalance: Q01ChannelBalanceRecord | null;
  synthesizedAxes: {
    capacityStatus: 'established_sufficient' | 'established_weak' | 'unknown_blocked';
    positionalStatus: 'favourable' | 'neutral' | 'constrained' | 'unavailable';
    operatingStatus: 'unconstrained' | 'constrained' | 'unavailable';
    divisionalStatus: string;
    authorityProminence: 'substantial' | 'moderate' | 'narrow' | 'non_lord_nodal';
    k07ConflictCount: number;
    k05ResidualConstraintCount: number;
  };
  activeQ02Fingerprints: string[];
  activeQ04Fingerprints: string[];
  k07ConflictIds: string[];
  arbitraryNumericCutoffUsed: false;
  dependabilityCeiling: PropagatedTrustLevel;
  summary: string;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface Q07MixedConditionResult {
  carryForwardRequirementId: 'Q02-R03';
  bySubject: Record<Q04PlanetarySubject, Q07MixedConditionProfile>;
  arbitraryNumericCutoffUsed: false;
  missingShadbalaBlocksCapacityClaims: true;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 5. Planetary Authority Comparisons (§7)
// ============================================================================

export interface Q07PlanetaryAuthorityComparisons {
  envelopesByDimension: Record<Q04DimensionId, Q07SharedComparisonEnvelope>;
  paretoMultiObjectivePai: Q07SharedComparisonEnvelope;
  experimentalPaiEnvelopes: Q07SharedComparisonEnvelope[];
  nodalVsClassicalIsolationVerified: boolean;
  healthAuthorityOrientationKeptDistinct: true;
  healthAuthorityMultiplicationForbidden: true;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 6. 12-House Strength & Condition Profiles (§8, QC-A06)
// ============================================================================

export type Q07HouseNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface Q07HouseBhavabalaProfile {
  source: 'canonical_strength_engine' | 'provider_observation' | 'unavailable';
  verificationStatus: StrengthApplicabilityStatus | 'UNAVAILABLE';
  houseSystem: string | null;
  conventionId: string | null;
  totalVirupas: number | null;
  totalRupas: number | null;
  knownComponentSubtotalVirupas: number | null;
  components: {
    bhavadhipatiVirupas: number | null;
    bhavaDigVirupas: number | null;
    bhavaDrishtiVirupas: number | null;
  };
  missingOrBlockedComponents: string[];
  astroWayPlacidusComparisonVirupas: number | null;
  sripatiVsAstroWayDeltaVirupas: number | null;
  isHouseHealthIndex: false;
  nonDuplicationGuard: {
    overlapGroupId: 'IG_BHAVABALA_LAGNESH_OVERLAP' | 'IG_BHAVABALA_LORD_OVERLAP';
    secondaryOverlapGroupIds: string[];
    bhavadhipatiVirupasAlreadyIncludesLordShadbala: boolean;
    doubleCountingBlocked: true;
    note: string;
  };
  sourceEvidenceIds: string[];
}

export interface Q07HouseFrameIsolationRecord {
  whole_sign: {
    frameId: 'vedic_lahiri';
    houseSign: string | null;
    houseLord: PlanetaryStateSubjectName | null;
    lordPlacedInHouse: number | null;
    occupants: PlanetaryStateSubjectName[];
  };
  sripati_bhava: {
    frameId: 'bhava_chalit';
    available: boolean;
    bhavaMadhyaDeg: number | null;
    bhavaSandhiStartDeg: number | null;
    bhavaSandhiEndDeg: number | null;
    chalitOccupants: PlanetaryStateSubjectName[];
    shiftedOccupantsFromWholeSign: PlanetaryStateSubjectName[];
  };
  placidus_cusp: {
    frameId: 'kp_placidus';
    available: boolean;
    cuspLongitudeDeg: number | null;
    cuspalSignLord: PlanetaryStateSubjectName | null;
    cuspalStarLord: PlanetaryStateSubjectName | null;
    cuspalSubLord: PlanetaryStateSubjectName | null;
    cuspalSubSubLord: PlanetaryStateSubjectName | null;
    kpOccupants: PlanetaryStateSubjectName[];
    shiftedOccupantsFromWholeSign: PlanetaryStateSubjectName[];
  };
  silentFrameSubstitutionBlocked: true;
}

export interface Q07HouseLordConditionReference {
  lordPlanet: PlanetaryStateSubjectName | null;
  lordPlacedInHouse: number | null;
  lordHealthPhiRefs: {
    available: boolean;
    shadbalaBphsRatio: number | null;
    dignityLabel: string | null;
    residualConstraintsCount: number;
    mixedConditionClassification: Q07MixedConditionClassification | null;
    dimensionRecordIds: string[];
  };
  lordAuthorityPaiRefs: {
    available: boolean;
    distinctGovernedHousesCount: number | null;
    directInfluenceCount: number | null;
    dispositionalDependentsCount: number | null;
    dimensionRecordIds: string[];
  };
  lordShadbalaDoubleCountingGuardedBy: string;
}

export interface Q07HouseConditionProfile {
  houseNumber: Q07HouseNumber;
  entityId: string;
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  houseTags: {
    isLagna: boolean;
    isKendra: boolean;
    isTrikona: boolean;
    isDusthana: boolean;
    isUpachaya: boolean;
    isMaraka: boolean;
  };
  frames: Q07HouseFrameIsolationRecord;
  bhavabala: Q07HouseBhavabalaProfile;
  lordCondition: Q07HouseLordConditionReference;
  occupants: {
    wholeSignOccupants: PlanetaryStateSubjectName[];
    beneficOccupants: PlanetaryStateSubjectName[];
    maleficOrNodeOccupants: PlanetaryStateSubjectName[];
  };
  aspects: {
    aspectingPlanets: string[];
    beneficAspectsCount: number;
    maleficOrNodeAspectsCount: number;
  };
  ashtakavarga: {
    savSignBindus: number | null;
    lordBavBindusInHouseSign: number | null;
    occupantsBavBindus: Record<string, number | null>;
  };
  dispositorDependencies: {
    lordSignDispositor: string | null;
    lordInTarjanCycle: boolean;
    dependentHousesFromLordship: number[];
    incomingLinksFromHouses: number[];
    outgoingLinksToHouses: number[];
  };
  configurations: {
    participatingYogaIds: string[];
    participatingDoshaIds: string[];
    exposingConfigurationNames: string[];
  };
  structuralSignificanceAndDomains: {
    k06Facets: Partial<Record<K06HouseFacet, unknown>>;
    primaryLifeDomains: K06LifeDomain[];
    domainPrimaryWeightPresence: boolean;
  };
  channels: {
    supportiveChannels: string[];
    constrainingChannels: string[];
    residualConstraints: string[];
    compatibleChannelBalance: Q01ChannelBalanceRecord | null;
  };
  candidateDescriptiveIndices: {
    houseStrengthRecord: QuantitativeDimensionRecord;
    houseVulnerabilityRecord: QuantitativeDimensionRecord;
    indicators: QuantitativeIndicatorRecord[];
    universalWeightsApproved: false;
  };
  dependability: Q01DependabilityProfile;
  completeness: Q01CompletenessProfile;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface Q07HouseCollectionResult {
  byHouse: Record<Q07HouseNumber, Q07HouseConditionProfile>;
  envelopes: {
    canonicalBhavabalaVirupas: Q07SharedComparisonEnvelope;
    ashtakavargaSavBindus: Q07SharedComparisonEnvelope;
    lordShadbalaReferenceComparison: Q07SharedComparisonEnvelope;
    houseSupportiveChannelBalance: Q07SharedComparisonEnvelope;
    paretoHouseCondition: Q07SharedComparisonEnvelope;
  };
  houseFramesPreservedSeparately: readonly Q07HouseFrameId[];
  nonDuplicationOverlapGuardsApplied: string[];
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 7. Configuration & Cross-Index Intelligence + Support/Constraint Channels (§§9–11)
// ============================================================================

export interface Q07ConfigurationComparisonSummary {
  yogaEnvelopes: Q07SharedComparisonEnvelope[];
  doshaEnvelopes: Q07SharedComparisonEnvelope[];
  paretoEnvelopes: Q07SharedComparisonEnvelope[];
  excludedInactiveOrUnverifiedDoshaIds: string[];
  excludedInactiveOrUnverifiedYogaIds: string[];
  clusterDeduplicationApplied: true;
  repeatedNameInflationBlocked: true;
  crossFamilyIsolationVerified: true;
  yogaMinusDoshaForbidden: true;
  empiricalStatus: 'not_validated';
}

export interface Q07CrossIndexPropositionRecord {
  propositionId: string;
  sourceFamily: Q07IndexFamilyKey;
  targetFamily: Q07IndexFamilyKey;
  relationshipKind:
    | 'orthogonal_coexistence'
    | 'shared_lordship_overlap_guarded'
    | 'participant_health_constrains_or_supports_configuration'
    | 'authority_hub_amplifies_reach_without_multiplying_health'
    | 'competing_channel_tension_without_subtraction'
    | 'structural_house_vs_occupant_and_lord';
  subjectEntityIds: string[];
  statement: string;
  structuralGuarantee: string;
  arbitraryNumericCutoffUsed: false;
  supportingEvidenceIds: string[];
  dependabilityCeiling: PropagatedTrustLevel;
  empiricalStatus: 'not_validated';
}

export interface Q07CrossIndexRelationshipMatrix {
  matrixId: string;
  familiesCovered: readonly Q07IndexFamilyKey[];
  propositions: Q07CrossIndexPropositionRecord[];
  forbiddenOperationsBlocked: {
    phiTimesPaiForbidden: true;
    yogaMinusDoshaForbidden: true;
    arbitraryCutoffsForbidden: true;
  };
  empiricalStatus: 'not_validated';
}

export interface Q07CompetingChannelComparisonSummary {
  planetaryHealthChannels: Record<Q02ClassicalPlanet, Q01ChannelBalanceRecord>;
  houseChannels: Record<Q07HouseNumber, Q01ChannelBalanceRecord>;
  yogaDoshaCoexistenceChannels: Q01ChannelBalanceRecord[];
  intensityContrastVerificationNote: string;
  empiricalStatus: 'not_validated';
}

export interface Q07ConfigurationAndCrossIndexIntel {
  configurationComparisons: Q07ConfigurationComparisonSummary;
  crossIndexMatrix: Q07CrossIndexRelationshipMatrix;
  competingChannels: Q07CompetingChannelComparisonSummary;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 8. Composite Model Inventory, Evaluation & Approval Dossier — Q02-R04 (§§12–17)
// ============================================================================

export type Q07ConsolidatedModelApprovalEntry = Omit<
  MathematicalModelApprovalEntry,
  'modelKey'
> & {
  modelKey: Q07IndexFamilyKey;
};

export interface Q07CompositeModelInventoryEntry {
  modelKey: Q07IndexFamilyKey;
  indexId: string;
  intendedProperty: string;
  dimensionIds: string[];
  indicatorsCount: number;
  compatibleCardinalInputs: string[];
  missingOrProvisionalInputs: string[];
  candidateAggregationMethods: readonly Q01AggregationMethodId[];
  approvalEntry: Q07ConsolidatedModelApprovalEntry;
  approvalStatus: 'unapproved_composite_null';
  canonicalCompositeAuthorized: false;
  releaseEligibility: Q01UsagePolicyTier;
  blockers: string[];
  empiricalStatus: 'not_validated';
}

export interface Q07CandidateModelEvaluationRecord {
  evaluationId: string;
  modelKey: Q07IndexFamilyKey;
  subjectId: string;
  aggregationMethodId: Q01AggregationMethodId;
  weightingPolicyId: string | null;
  executed: boolean;
  experimentalCompositeValue: number | null;
  canonicalCompositeValue: null;
  compositeAuthorized: false;
  missingMandatoryInputFailClosedBlocked: boolean;
  failClosedBlockReason: string | null;
  contributionTrace: Q01ContributionTrace | null;
  sensitivitySuite: Q01SensitivityScenarioRecord[];
  controlledExperiments: Q01ExperimentRun[];
  empiricalStatus: 'not_validated';
}

export interface Q07CompositeModelRecommendationDossier {
  dossierId: string;
  carryForwardRequirementId: 'Q02-R04';
  generatedForChartVersion: string;
  modelRecommendationByFamily: Record<
    Q07IndexFamilyKey,
    {
      modelKey: Q07IndexFamilyKey;
      descriptiveCompositeReadiness: 'ready_for_descriptive_experimentation' | 'vector_only_a08';
      recommendedVectorPreservation: 'A08';
      candidateExperimentalAggregations: readonly Q01AggregationMethodId[];
      descriptiveApprovalRequirements?: string[];
      empiricalValidationBlockers: string[];
      canonicalCompositeValue: null;
      canonicalCompositeAuthorized: false;
      ownerSignOffRequiredBeforeProduction: true;
    }
  >;
  mandatoryInputFailClosedVerified: boolean;
  allCanonicalCompositesStrictlyNull: true;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 9. Ranking Stability Explorer (§17) + Optional Q08 Read-Only Overlay
// ============================================================================

export const Q07_STABILITY_CLASSES = [
  'stable',
  'tied',
  'conditional',
  'sensitive',
  'incomparable',
  'indeterminate',
] as const;

export type Q07RankingStabilityClass = (typeof Q07_STABILITY_CLASSES)[number];

export interface Q07OptionalQ08OverlayInput {
  q08RunId?: string;
  dependabilityOverridesBySubject?: Readonly<Record<string, PropagatedTrustLevel>>;
  scenarioRankRangeOverrides?: Readonly<
    Record<
      string,
      {
        minRank: number;
        maxRank: number;
        unstableUnderBirthTimePerturbation?: boolean;
        robustCoreTag?: string;
      }
    >
  >;
}

export interface Q07SubjectStabilityEntry {
  subjectId: string;
  comparisonId: string;
  family: Q07IndexFamilyKey;
  stabilityClass: Q07RankingStabilityClass;
  baselineRank: number | null;
  minObservedRank: number | null;
  maxObservedRank: number | null;
  scenariosChecked: number;
  rankFlipCount: number;
  incomparablePeerCount: number;
  tiedPeerIds: string[];
  q08OverlayApplied: boolean;
  notes: string[];
}

export interface Q07RankingStabilityExplorer {
  explorerId: string;
  q08OverlayConsumed: boolean;
  entriesByComparisonId: Record<string, Q07SubjectStabilityEntry[]>;
  summaryCountsByClass: Record<Q07RankingStabilityClass, number>;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 10. Top-Level Q07 Comparative & Composite Output Contract
// ============================================================================

export interface Q07ComparativeAndCompositeOutput {
  schemaVersion: typeof Q07_SCHEMA_VERSION;
  engineVersion: typeof Q07_ENGINE_VERSION;
  pipelineVersion: typeof Q07_PIPELINE_VERSION;
  chartId: string;
  chartVersion: string;
  sourceInputFingerprint: string;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;

  // Non-negotiable composite null guards
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';

  // Core analytical sections
  sharedComparativeFoundation: {
    envelopes: Q07SharedComparisonEnvelope[];
    totalEnvelopeCount: number;
    partialOrderEnvelopeCount: number;
    tiesPreservedEverywhere: true;
  };
  planetaryHealthAndNodalComparisons: Q07PlanetaryHealthAndNodalComparisons;
  mixedConditionResolution: Q07MixedConditionResult;
  planetaryAuthorityComparisons: Q07PlanetaryAuthorityComparisons;
  houseProfiles: Q07HouseCollectionResult;
  configurationAndCrossIndexIntel: Q07ConfigurationAndCrossIndexIntel;
  compositeModelInventory: Q07CompositeModelInventoryEntry[];
  candidateModelEvaluations: Q07CandidateModelEvaluationRecord[];
  recommendationDossier: Q07CompositeModelRecommendationDossier;
  rankingStabilityExplorer: Q07RankingStabilityExplorer;

  // Epistemic & immutability guarantees
  upstreamImmutabilityVerified: true;
  upstreamPreHash: string;
  upstreamPostHash: string;
  governingLawsEnforced: readonly Q07GoverningLawId[];
  acceptanceCriteriaCovered: readonly Q07AcceptanceCriterionId[];
}

// Re-export convenience tuple for typed index families
export type Q07UpstreamTupleRefs = {
  q02Dimensions: readonly Q02DimensionId[];
  q03Dimensions: readonly Q03DimensionId[];
  q04Dimensions: readonly Q04DimensionId[];
  q05Dimensions: readonly Q05DimensionId[];
  q06Dimensions: readonly Q06DimensionId[];
  configurationKinds: readonly Q05Q06ConfigurationKind[];
  polarClasses: readonly Q05Q06ConfigurationPolarClass[];
  qualificationStates: readonly Q05Q06QualificationState[];
};
