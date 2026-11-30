/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 (AHI) Contracts
 *
 * Ascendant Health Intelligence (AHI) & Foundational Structural Profile (DEV06 / Q03 v1.0).
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 *
 * Strictly enforces:
 *  - Multidimensional structured vector A = [P, L, H, R, N, D, V, S] (`AH-D01`..`AH-D08`)
 *  - Canonical composite AHI strictly null (`compositeAuthorized: false`) until explicit empirical approval
 *  - Strict separation from medical health, psychological wellbeing, longevity, and real-world predictions (`AHL01`, `AHL24`)
 *  - Ascendant non-planet applicability: zero Shadbala, combustion, retrogression, planetary war, fabricated dignity (`AHL03`)
 *  - Separate D1 Whole-Sign, Bhava Chalit, Sripati, KP Placidus, Chandra Lagna, and Surya Lagna frames (`AHL06`, `AHL10`)
 *  - Q02-R02 compliance: cyclic dependency or concentration alone never establishes vulnerability (`AHL12`, `AHL13`)
 */

import type {
  Q01AggregationMethodId,
  Q01ChannelBalanceRecord,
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
import type {
  Q02ClassicalPlanet,
  Q02DimensionId,
  Q02PlanetaryHealthProfile,
} from './q02Types';
import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  EvidenceEntityRef,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';
import type { TemporalScope } from '../v2Engine/types';

export const Q03_ENGINE_VERSION = 'q03.1.0' as const;
export const Q03_PIPELINE_VERSION = 'q03.pipeline.1.0' as const;
export const Q03_AHI_IMD_ID = 'q03_ahi_v1' as const;
export const Q03_QIP_SCHEMA_VERSION = 'q03.qip.1.0' as const;

// ============================================================================
// 1. Canonical Q03 Vector, Dimensions (AH-D01..AH-D08) & Families (AH-F01..AH-F08)
// ============================================================================

export const Q03_DIMENSION_IDS = [
  'AH-D01',
  'AH-D02',
  'AH-D03',
  'AH-D04',
  'AH-D05',
  'AH-D06',
  'AH-D07',
  'AH-D08',
] as const;

export type Q03DimensionId = (typeof Q03_DIMENSION_IDS)[number];

export const Q03_VECTOR_KEYS = ['P', 'L', 'H', 'R', 'N', 'D', 'V', 'S'] as const;
export type Q03VectorKey = (typeof Q03_VECTOR_KEYS)[number];

export const Q03_DIMENSION_KEYS = [
  'ascendant_positional_integrity',
  'lagnesh_condition',
  'first_house_structural_condition',
  'ascendant_lagnesh_alignment',
  'foundational_network_condition',
  'foundational_dependency_integrity',
  'divisional_foundation',
  'foundational_resilience',
] as const;

export type Q03DimensionKey = (typeof Q03_DIMENSION_KEYS)[number];

export const Q03_DIMENSION_ID_TO_KEY: Readonly<Record<Q03DimensionId, Q03DimensionKey>> =
  Object.freeze({
    'AH-D01': 'ascendant_positional_integrity',
    'AH-D02': 'lagnesh_condition',
    'AH-D03': 'first_house_structural_condition',
    'AH-D04': 'ascendant_lagnesh_alignment',
    'AH-D05': 'foundational_network_condition',
    'AH-D06': 'foundational_dependency_integrity',
    'AH-D07': 'divisional_foundation',
    'AH-D08': 'foundational_resilience',
  });

export const Q03_DIMENSION_TO_VECTOR_SYMBOL: Readonly<Record<Q03DimensionId, Q03VectorKey>> =
  Object.freeze({
    'AH-D01': 'P',
    'AH-D02': 'L',
    'AH-D03': 'H',
    'AH-D04': 'R',
    'AH-D05': 'N',
    'AH-D06': 'D',
    'AH-D07': 'V',
    'AH-D08': 'S',
  });

export const Q03_DIMENSION_TO_Q01_DIM_ID: Readonly<Record<Q03DimensionId, string>> =
  Object.freeze({
    'AH-D01': 'ah_d01_ascendant_positional_integrity',
    'AH-D02': 'ah_d02_lagnesh_condition',
    'AH-D03': 'ah_d03_first_house_structural_condition',
    'AH-D04': 'ah_d04_ascendant_lagnesh_alignment',
    'AH-D05': 'ah_d05_foundational_network_condition',
    'AH-D06': 'ah_d06_foundational_dependency_integrity',
    'AH-D07': 'ah_d07_divisional_foundation',
    'AH-D08': 'ah_d08_foundational_resilience',
  });

export const Q03_DIMENSION_TO_Q01_PROPERTY: Readonly<
  Record<Q03DimensionId, Q01MeasurementProperty>
> = Object.freeze({
  'AH-D01': 'integrity',
  'AH-D02': 'capacity',
  'AH-D03': 'integrity',
  'AH-D04': 'influence',
  'AH-D05': 'integrity',
  'AH-D06': 'resilience',
  'AH-D07': 'integrity',
  'AH-D08': 'resilience',
});

export const Q03_INDICATOR_FAMILY_IDS = [
  'AH-F01',
  'AH-F02',
  'AH-F03',
  'AH-F04',
  'AH-F05',
  'AH-F06',
  'AH-F07',
  'AH-F08',
] as const;

export type Q03IndicatorFamilyId = (typeof Q03_INDICATOR_FAMILY_IDS)[number];

export interface Q03IndicatorCatalogEntry {
  indicatorKey: string;
  familyId: Q03IndicatorFamilyId;
  dimensionId: Q03DimensionId;
  q01DimensionId: string;
  label: string;
  description: string;
  property: Q01MeasurementProperty;
  scale: Q01ScaleContract;
  normalizationMethodId: Q01NormalizationMethodId | 'k05_three_valued_qualification';
  requiredFrame: CanonicalEvidenceFrame;
  temporalScope: TemporalScope;
  observationCodes: readonly string[];
  mandatory: boolean;
  optionalRedistributable: boolean;
  domainKind: NonNullable<Q01IndicatorSpec['domainKind']>;
  overlapGroup:
    | 'IG_BHAVABALA_LAGNESH_OVERLAP'
    | 'IG_KENDRA_TRIKONA_H1_OVERLAP'
    | 'IG_CHANDRA_SURYA_FRAME_ISOLATION'
    | 'IG_BAV_SAV_OVERLAP'
    | 'IG_DIVISIONAL_ROLE_OVERLAP'
    | null;
  includedInQ01ImdDimensions: boolean;
  applicableSubjects: readonly ('Ascendant' | Q02ClassicalPlanet)[];
  excludedSubjects: readonly PlanetaryStateSubjectName[];
  provisionalByConvention: boolean;
  isDescriptiveOnly: boolean;
  releaseEligibilityTier: Q01UsagePolicyTier;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 2. Q03 Governing Laws (AHL01–AHL24) & Acceptance Criteria (AH-A01–AH-A34)
// ============================================================================

export const Q03_GOVERNING_LAWS = [
  'AHL01', 'AHL02', 'AHL03', 'AHL04', 'AHL05', 'AHL06',
  'AHL07', 'AHL08', 'AHL09', 'AHL10', 'AHL11', 'AHL12',
  'AHL13', 'AHL14', 'AHL15', 'AHL16', 'AHL17', 'AHL18',
  'AHL19', 'AHL20', 'AHL21', 'AHL22', 'AHL23', 'AHL24',
] as const;

export type Q03GoverningLawId = (typeof Q03_GOVERNING_LAWS)[number];

export const Q03_ACCEPTANCE_CRITERIA = [
  'AH-A01', 'AH-A02', 'AH-A03', 'AH-A04', 'AH-A05', 'AH-A06', 'AH-A07', 'AH-A08',
  'AH-A09', 'AH-A10', 'AH-A11', 'AH-A12', 'AH-A13', 'AH-A14', 'AH-A15', 'AH-A16',
  'AH-A17', 'AH-A18', 'AH-A19', 'AH-A20', 'AH-A21', 'AH-A22', 'AH-A23', 'AH-A24',
  'AH-A25', 'AH-A26', 'AH-A27', 'AH-A28', 'AH-A29', 'AH-A30', 'AH-A31', 'AH-A32',
  'AH-A33', 'AH-A34',
] as const;

export type Q03AcceptanceCriterionId = (typeof Q03_ACCEPTANCE_CRITERIA)[number];

export interface Q03GovernanceRuleSpec {
  id: Q03GoverningLawId | Q03AcceptanceCriterionId;
  title: string;
  enforcedInvariant: string;
}

// ============================================================================
// 3. Dimension Contracts (AH-D01 through AH-D08) & Reference Frames
// ============================================================================

export type Q03AscendantConditionClassification =
  | 'stable_positional_condition'
  | 'boundary_sensitive_condition'
  | 'applicable_junction_condition'
  | 'method_dependent_condition'
  | 'mixed_positional_influences'
  | 'indeterminate_condition';

export interface Q03AscendantBoundaryDistanceRecord {
  boundaryKind: 'sign_boundary' | 'nakshatra_boundary' | 'pada_boundary' | 'gandanta_junction';
  ruleConvention: string;
  ascendantLongitudeDeg: number;
  previousBoundaryDeg: number;
  nextBoundaryDeg: number;
  distanceToPreviousDeg: number;
  distanceToNextDeg: number;
  nearestBoundaryDeg: number;
  nearestBoundaryDistanceDeg: number;
  angularUncertaintyEnvelopeDeg: number | null;
  boundaryMarginDeg: number | null;
  stabilityAssessment:
    | 'positive_margin_stable_against_envelope'
    | 'non_positive_margin_possible_boundary_exposure'
    | 'no_uncertainty_envelope_supplied';
  arbitraryCutoffBlocked: true;
  sourceEvidenceIds: string[];
}

export interface Q03AscendantPositionalIntegrityDimension {
  dimensionId: 'AH-D01';
  vectorSymbol: 'P';
  q01DimensionId: string;
  frame: CanonicalEvidenceFrame;
  astronomicalCoordinates: {
    exactLongitudeDeg: number | null;
    sign: string | null;
    signRelativeDegree: number | null;
    nakshatra: string | null;
    pada: number | null;
    signLord: Q02ClassicalPlanet | null;
    nakshatraLord: PlanetaryStateSubjectName | null;
    kpSubLord: PlanetaryStateSubjectName | null;
  };
  boundaryDistances: Q03AscendantBoundaryDistanceRecord[];
  classifications: Q03AscendantConditionClassification[];
  ascendantNonPlanetGuards: {
    shadbalaAssigned: false;
    combustionAssigned: false;
    retrogressionAssigned: false;
    planetaryWarAssigned: false;
    fabricatedDignityScoreAssigned: false;
    artificialNaisargikaBalaAssigned: false;
  };
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export type Q03LagneshConditionRelationClass =
  | 'strong_lagnesh_with_independently_supported_ascendant'
  | 'strong_lagnesh_with_constrained_ascendant'
  | 'constrained_lagnesh_with_independently_supported_ascendant'
  | 'constrained_lagnesh_with_compounded_foundational_constraints'
  | 'mixed_lagnesh_condition'
  | 'indeterminate_lagnesh_condition';

export interface Q03LagneshConditionDimension {
  dimensionId: 'AH-D02';
  vectorSymbol: 'L';
  q01DimensionId: string;
  ascendantSign: string | null;
  lagneshPlanet: Q02ClassicalPlanet | null;
  governanceRuleConvention: string;
  chartFrame: CanonicalEvidenceFrame;
  alternativeRulershipConventions: string[];
  q02LagneshProfileRef: {
    planet: Q02ClassicalPlanet | null;
    q02IndexId: string;
    canonicalCompositePhi: null;
    dimensionRefs: Record<Q02DimensionId, string | null>;
    capacityUncappedRatio: number | null;
    bphsThresholdMet: boolean | null;
    surplusOrDeficitRupas: number | null;
    verificationStatus: PropagatedTrustLevel | 'unavailable';
    missingShadbalaNotSubstituted: true;
  };
  structuralContext: {
    wholeSignHouse: number | null;
    bhavaChalitHouse: number | null;
    sign: string | null;
    dignityLabel: string | null;
    dispositor: Q02ClassicalPlanet | null;
    otherGovernedHouses: number[];
    additionalGovernanceAsAuthorityContextOnly: true;
  };
  lagneshConditionClassifications: Q03LagneshConditionRelationClass[];
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q03FirstHouseBhavabalaContract {
  available: boolean;
  totalVirupas: number | null;
  bhavadhipatiBalaVirupas: number | null;
  bhavaDigBalaVirupas: number | null;
  bhavaDrishtiBalaVirupas: number | null;
  source: 'canonical_strength_engine' | 'provider_observation' | 'unavailable';
  calculationConvention: string | null;
  componentVerification: PropagatedTrustLevel | 'unavailable';
  providerDisagreementDetected: boolean;
  missingComponents: string[];
  issueRegisterRefs: string[];
  relativeHouseCapacityRankAmong12Houses: number | null;
  isRelativeCapacityNotAbsoluteHealth: true;
  arbitraryThresholdOr0To100Blocked: true;
  lagneshOverlapGroupId: 'IG_BHAVABALA_LAGNESH_OVERLAP';
  lagneshOverlapDeduplicated: true;
  sourceEvidenceIds: string[];
}

export interface Q03FirstHouseOccupantRecord {
  planet: PlanetaryStateSubjectName;
  exactLongitudeDeg: number | null;
  sign: string | null;
  wholeSignOccupied: boolean;
  bhavaChalitOccupied: boolean;
  kpPlacidusOccupied: boolean;
  functionalRole: string | null;
  relationshipToLagnesh: string | null;
  supportingMechanisms: string[];
  constrainingMechanisms: string[];
  modificationHistoryRefs: string[];
  phiNotAutoPositiveAhi: true;
  sourceEvidenceIds: string[];
}

export interface Q03FirstHouseAspectRecord {
  sourcePlanet: PlanetaryStateSubjectName;
  target: 'Ascendant' | 'House_1';
  aspectType: string;
  methodology: string;
  exactAngularSeparationDeg: number | null;
  qualificationState: 'true' | 'false' | 'indeterminate';
  direction: 'planet_to_h1' | 'planet_to_ascendant';
  targetProperty: string;
  sourceConditionSummary: string;
  applicableModificationRefs: string[];
  evidenceLineageIds: string[];
}

export interface Q03FirstHouseAshtakavargaRecord {
  savBindus: number | null;
  lagneshBavBindus: number | null;
  ascendantContributionIncluded: boolean | null;
  signMapped: string | null;
  reductionConvention: string | null;
  bavSavOverlapGroupId: 'IG_BAV_SAV_OVERLAP';
  bavSavDeduplicated: true;
  sourceVerification: PropagatedTrustLevel | 'unavailable';
  sourceEvidenceIds: string[];
}

export interface Q03FirstHouseStructuralDimension {
  dimensionId: 'AH-D03';
  vectorSymbol: 'H';
  q01DimensionId: string;
  k06HouseStructuralRecordRef: string | null;
  frameSeparation: {
    wholeSignLord: Q02ClassicalPlanet | null;
    wholeSignOccupants: PlanetaryStateSubjectName[];
    bhavaChalitOccupants: PlanetaryStateSubjectName[];
    sripatiHouse1Range: { startDeg: number | null; madhyaDeg: number | null; endDeg: number | null };
    kpPlacidusHouse1Range: { cusp1Deg: number | null; cusp2Deg: number | null };
    kpPlacidusOccupants: PlanetaryStateSubjectName[];
  };
  bhavabala: Q03FirstHouseBhavabalaContract;
  occupants: Q03FirstHouseOccupantRecord[];
  aspects: Q03FirstHouseAspectRecord[];
  ashtakavarga: Q03FirstHouseAshtakavargaRecord;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q03FoundationalPathwayRecord {
  pathwayId: string;
  originEntityId: string;
  targetFoundationalProperty: string;
  intermediateEntityIds: string[];
  relationshipTypes: string[];
  requiredConditions: string[];
  supportingEvidenceIds: string[];
  modifyingInteractionRefs: string[];
  sharedDependencyIds: string[];
  residualConstraints: string[];
  qualificationState: 'true' | 'false' | 'indeterminate';
}

export interface Q03AscendantLagneshAlignmentDimension {
  dimensionId: 'AH-D04';
  vectorSymbol: 'R';
  q01DimensionId: string;
  lagneshOccupiesFirstHouseWholeSign: boolean | null;
  lagneshOccupiesFirstHouseChalit: boolean | null;
  lagneshAspectsFirstHouseOrAscendant: 'true' | 'false' | 'indeterminate';
  parivartanaExchangeDetected: boolean;
  sharedDispositorChainRefs: string[];
  alignmentPathways: Q03FoundationalPathwayRecord[];
  directSupportMechanisms: string[];
  indirectSupportMechanisms: string[];
  qualifiedConstraints: string[];
  nonAutomaticAlignmentGuards: {
    h1LagneshNotAutoMaxAhi: true;
    aspectNotAutoClearConstraints: true;
    dusthanaNotAutoDestroyAhi: true;
    k08DeliverabilityDeferred: true;
  };
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q03KendraTrikonaNodeRecord {
  houseNumber: 1 | 4 | 5 | 7 | 9 | 10;
  classification: 'kendra_and_trikona' | 'kendra' | 'trikona';
  k06HouseRecordRef: string | null;
  lord: Q02ClassicalPlanet | null;
  bhavabalaTotalVirupas: number | null;
  occupants: PlanetaryStateSubjectName[];
  q02LordHealthProfileRef: string | null;
  relationshipsToAscendantAndLagnesh: string[];
  dependencyRefs: string[];
  supportingMechanisms: string[];
  constrainingMechanisms: string[];
  modificationRefs: string[];
  dependabilityCeiling: PropagatedTrustLevel | 'unavailable';
}

export interface Q03FoundationalNetworkDimension {
  dimensionId: 'AH-D05';
  vectorSymbol: 'N';
  q01DimensionId: string;
  kendraHouses: Q03KendraTrikonaNodeRecord[];
  trikonaHouses: Q03KendraTrikonaNodeRecord[];
  house1DeduplicationRuleApplied: true;
  sharedGovernanceDeduplicated: true;
  kendraTrikonaInterconnections: {
    sharedHouseGovernance: Array<{ planet: Q02ClassicalPlanet; houses: number[] }>;
    exchanges: string[];
    aspectRelationships: string[];
    foundationalConfigurationRefs: string[];
    sharedDispositors: string[];
    independentSupportMechanisms: string[];
    commonDependencyExposures: string[];
  };
  networkProfileSummary: {
    individuallySupportedEntities: string[];
    independentlySupportedStructures: string[];
    sharedDependencyStructures: string[];
    constrainedPathways: string[];
    competingInfluences: string[];
    alternativeSupportPathways: string[];
    unresolvedConditions: string[];
  };
  naiveAveragingBlocked: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export interface Q03ChandraReferenceFoundationRecord {
  referenceFrame: 'chandra_lagna';
  moonSign: string | null;
  moonSignLord: Q02ClassicalPlanet | null;
  moonConditionRef: string | null;
  moonKendraTrikonaHousesFromMoon: number[];
  applicableDependencies: string[];
  divisionalNotes: string[];
  supportingInfluences: string[];
  constrainingInfluences: string[];
  mergedIntoPrimaryAscendantFrame: false;
  entersPrimaryAhiComposite: false;
  sourceEvidenceIds: string[];
}

export interface Q03SolarReferenceFoundationRecord {
  referenceFrame: 'surya_lagna';
  sunSign: string | null;
  sunSignLord: Q02ClassicalPlanet | null;
  solarConditionRef: string | null;
  solarKendraTrikonaHousesFromSun: number[];
  applicableDependencies: string[];
  supportingInfluences: string[];
  constrainingInfluences: string[];
  onlySupportedRegisteredConventions: true;
  mergedIntoPrimaryAscendantFrame: false;
  entersPrimaryAhiComposite: false;
  sourceEvidenceIds: string[];
}

export interface Q03ReferenceFrameworkComparisonRecord {
  sharedMechanisms: string[];
  distinctFindings: string[];
  crossReferenceReinforcements: string[];
  crossReferenceContrasts: string[];
  methodologicalLimitations: string[];
  evidenceOverlapGroups: string[];
  notCountedAsThreeIndependentVotes: true;
  excludedFromPrimaryAhiComposite: true;
}

export interface Q03FoundationalDependencyConcentrationRecord {
  universeId: string;
  universeDescription: string;
  assignmentRule: string;
  denominator: number | null;
  sharesByEntityOrCore: Record<string, number>;
  dciHerfindahl: number | null;
  duplicateCountingPrevented: true;
  compatibleSharesVerified: boolean;
  concentrationNotVulnerabilityNote: string;
}

export interface Q03CollectiveDispositorCoreRecord {
  sccId: string;
  sccType: string;
  members: string[];
  internalDependencies: string[];
  externalIncomingDependencies: string[];
  externalOutgoingDependencies: string[];
  feederEntities: string[];
  memberConditionSummaries: Record<string, string>;
  hasQualifiedCoreConstraint: boolean;
  hasUnknownCoreCondition: boolean;
  alternativePathwaysAvailable: boolean;
  qualifiedVulnerabilityEstablished: boolean;
  fabricatedFinalDispositorBlocked: true;
  recursiveCycleAmplificationBlocked: true;
}

export interface Q03FoundationalDependencyIntegrityDimension {
  dimensionId: 'AH-D06';
  vectorSymbol: 'D';
  q01DimensionId: string;
  lagneshDependencyRef: string | null;
  lagneshDispositorDependencyRef: string | null;
  stellarDependencies: string[];
  firstHouseOccupantDependencies: string[];
  kendraTrikonaLordDependencies: string[];
  sharedFoundationalPrerequisites: string[];
  collectiveDispositorCores: Q03CollectiveDispositorCoreRecord[];
  alternativePathways: string[];
  concentrationMeasurement: Q03FoundationalDependencyConcentrationRecord;
  dependencyAggregationMethodId: 'A03' | 'A04' | 'A05' | 'A08';
  q02R02CycleSafeguardEnforced: true;
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export type Q03DivisionalFoundationClassification =
  | 'd1_and_d9_foundational_continuity'
  | 'd1_support_with_d9_constraint'
  | 'd1_constraint_with_d9_reinforcement'
  | 'mixed_foundational_correspondence'
  | 'divergent_divisional_dependencies'
  | 'boundary_sensitive_divisional_foundation'
  | 'indeterminate_correspondence';

export interface Q03FiveDivisionalSubjectsRecord {
  d1Ascendant: { entityId: string; sign: string | null; longitudeDeg: number | null; boundarySensitive: boolean };
  d1AscendantLord: { entityId: string; planet: Q02ClassicalPlanet | null; d1Sign: string | null; d1House: number | null };
  d9Ascendant: { entityId: string; sign: string | null; longitudeDeg: number | null; vargottama: boolean | null; boundarySensitive: boolean };
  d9AscendantLord: { entityId: string; planet: Q02ClassicalPlanet | null; d9Sign: string | null };
  d1LagneshEvaluatedInD9: { entityId: string; planet: Q02ClassicalPlanet | null; d9Sign: string | null; d9Dignity: string | null };
  samePlanetMultiRoleEvidenceDeduplicated: true;
}

export interface Q03DivisionalFoundationDimension {
  dimensionId: 'AH-D07';
  vectorSymbol: 'V';
  q01DimensionId: string;
  fiveSubjects: Q03FiveDivisionalSubjectsRecord;
  d9FirstHouseOccupants: PlanetaryStateSubjectName[];
  d1D9CorrespondenceClassifications: Q03DivisionalFoundationClassification[];
  additionalVargaObservations: Array<{
    varga: string;
    sign: string | null;
    methodConvention: string;
    keptSeparateFromGeneralNatalAhi: true;
  }>;
  nonAutoCancellationGuards: {
    d9FavourableDoesNotCancelD1Constraint: true;
    vargottamaNotAutoFavourableHealth: true;
    unapprovedVargaWeightsBlocked: true;
  };
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export type Q03ResilienceMechanismKind =
  | 'mitigation'
  | 'cancellation'
  | 'compensation'
  | 'reinforcement'
  | 'redundancy'
  | 'resilience';

export interface Q03SupportConstraintChannelsRecord {
  mode: 'compatible_numeric_triple' | 'qualitative_categorical_only' | 'no_active_channels';
  compatibleChannelBalance: Q01ChannelBalanceRecord | null;
  supportingUnitsOrMechanisms: Array<{
    mechanismId: string;
    kind: Q03ResilienceMechanismKind;
    description: string;
    sharedPrerequisiteIds: string[];
    independentGroupId: string;
    evidenceIds: string[];
  }>;
  constrainingMechanisms: Array<{
    mechanismId: string;
    description: string;
    residualRetained: boolean;
    evidenceIds: string[];
  }>;
  countNotTreatedAsStrength: true;
}

export interface Q03FoundationalCounterfactualExperimentRecord {
  experimentId: string;
  scenarioLabel: string;
  maskedEntityOrPathwayId: string;
  propertyEvaluated: string;
  baselineValueF: number | null;
  perturbedValueFPrime: number | null;
  deltaFMinusFPrime: number | null;
  baselineSupportUnits: number | null;
  retainedSupportUnits: number | null;
  retentionRatio: number | null;
  independenceAssessed: boolean;
  sourceChartMutated: false;
  realWorldRemedyImplied: false;
  limitations: string[];
}

export interface Q03FoundationalResilienceDimension {
  dimensionId: 'AH-D08';
  vectorSymbol: 'S';
  q01DimensionId: string;
  distinguishedMechanismsPreserved: readonly Q03ResilienceMechanismKind[];
  modificationLedgerRefs: string[];
  doubleApplicationPrevented: true;
  positionalCancellationIsolatedFromOtherDims: true;
  supportAndConstraintChannels: Q03SupportConstraintChannelsRecord;
  sharedPrerequisiteSafeguards: Array<{
    sharedPrerequisiteId: string;
    dependentPathwayIds: string[];
    treatedAsNotAutomaticallyIndependent: true;
  }>;
  independentSupportGroupsCount: number;
  counterfactualExperiments: Q03FoundationalCounterfactualExperimentRecord[];
  q01DimensionRecord: QuantitativeDimensionRecord;
  q01IndicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudit: Q01GatingAuditRecord;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  limitations: string[];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 4. Cross-Cutting Overlays (§9), Fingerprints (§59–60), & Experimental AHI
// ============================================================================

export interface Q03CrossCuttingOverlaysRecord {
  foundationalAuthorityRefs: string[];
  structuralCriticalityRefs: string[];
  functionalOrientationSummary: string[];
  supportingInfluenceRefs: string[];
  constrainingInfluenceRefs: string[];
  modificationHistoryRefs: string[];
  residualConditionRefs: string[];
  dependencyConcentrationDci: number | null;
  methodologicalDisagreementRefs: string[];
  inputSensitivityRefs: string[];
  evidenceDependabilityRef: string | null;
  overlaysNeverAutoBecomeHealthBonus: true;
}

export const Q03_FINGERPRINT_PROPOSITIONS = [
  'well_supported_ascendant',
  'constrained_ascendant_with_supported_lagnesh',
  'supported_ascendant_with_constrained_lagnesh',
  'high_first_house_capacity_with_constrained_lord',
  'foundational_dependency_concentration',
  'independently_reinforced_foundation',
  'shared_dependency_exposure',
  'compounded_foundational_constraints',
  'divisional_foundational_contrast',
  'modified_foundational_constraint',
  'residual_foundational_vulnerability',
  'boundary_sensitive_foundation',
  'indeterminate_foundational_condition',
] as const;

export type Q03FingerprintPropositionId = (typeof Q03_FINGERPRINT_PROPOSITIONS)[number];

export interface Q03FoundationalFingerprintEntry {
  classificationId: string;
  propositionId: Q03FingerprintPropositionId;
  title: string;
  propositionStatement: string;
  requiredConditions: string[];
  optionalConditions: string[];
  evidenceReferences: string[];
  qualificationState: 'true' | 'false' | 'indeterminate';
  relevantMethod: string;
  dependabilityCeiling: PropagatedTrustLevel;
  limitations: string[];
  noAdHocScalarCutoff: true;
  empiricalStatus: 'not_validated';
}

export interface Q03FoundationalFingerprintProfile {
  indexId: typeof Q03_AHI_IMD_ID;
  entries: Q03FoundationalFingerprintEntry[];
  activePropositionIds: Q03FingerprintPropositionId[];
  indeterminatePropositionIds: Q03FingerprintPropositionId[];
  threeValuedQualificationUsed: true;
  missingEvidenceNotFalse: true;
  lineageSpecificDependabilityPreserved: true;
  empiricalStatus: 'not_validated';
}

export interface Q03ExperimentalAhiModelRequest {
  experimentModelId: string;
  label: string;
  usagePolicyTier: 'experimental' | 'diagnostic';
  includedDimensionIds: Q03DimensionId[];
  aggregationMethodId: 'A01' | 'A02' | 'A03' | 'A05' | 'A08';
  weightingPolicyId: Q01WeightingPolicyId | null;
  explicitWeights: Record<string, number> | null;
  weightsProvenance: string;
  cardinalizationPolicyIds: Record<string, string>;
  dependencyHandlingPolicy: string;
  modificationHandlingPolicy: string;
  completenessPolicy: 'none' | 'proportional_optional_only';
  strictNonProvisional: boolean;
  authorizedForProduction: false;
}

export interface Q03ExperimentalAhiEvaluationRecord {
  experimentRunId: string;
  request: Q03ExperimentalAhiModelRequest;
  experimentalCompositeValue: number | null;
  canonicalCompositeAhi: null;
  compositeAuthorized: false;
  authorizedForProduction: false;
  blockedReason: string | null;
  underlyingVectorPreserved: true;
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  sensitivity: Q01SensitivityScenarioRecord[];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 5. Foundational Structural Profile (18-Collection §61), Projections (§62), Tiers & Downstream
// ============================================================================

export const Q03_BACKEND_PROJECTION_IDS = [
  'ai01_ascendant_health_overview',
  'ai02_ascendant_degree_and_boundary_explorer',
  'ai03_lagnesh_health_breakdown',
  'ai04_first_house_strength_and_condition',
  'ai05_ascendant_lagnesh_relationship_explorer',
  'ai06_kendra_network',
  'ai07_trikona_network',
  'ai08_foundational_dependency_map',
  'ai09_d1_d9_foundational_comparison',
  'ai10_moon_and_sun_reference_explorer',
  'ai11_foundational_support_and_constraint_map',
  'ai12_foundational_modification_ledger',
  'ai13_foundational_resilience_explorer',
  'ai14_ascendant_analytical_trace',
  'ai15_ahi_experimental_model_laboratory',
] as const;

export type Q03BackendProjectionId = (typeof Q03_BACKEND_PROJECTION_IDS)[number];

export interface Q03BackendProjectionRecord<T = Record<string, unknown>> {
  projectionId: Q03BackendProjectionId;
  title: string;
  backendProjectionOnly: true;
  canonicalCompositeAhi: null;
  payload: T;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export type Q03BackendProductProjections = Record<
  Q03BackendProjectionId,
  Q03BackendProjectionRecord
>;

export interface Q03FoundationalStructuralProfile {
  schemaVersion: typeof Q03_QIP_SCHEMA_VERSION;
  engineVersion: typeof Q03_ENGINE_VERSION;
  indexId: typeof Q03_AHI_IMD_ID;
  // 18 logical §61 collections
  subjectAndChartVersion: {
    subjectEntityId: 'ascendant:Ascendant';
    chartId: string;
    chartVersion: string;
    frame: CanonicalEvidenceFrame;
    ascendantNotClassicalPlanet: true;
    ascendantHealthNotMedicalHealth: true;
  };
  ascendantPositionalCondition: Q03AscendantPositionalIntegrityDimension;
  lagneshIdentityAndHealthRefs: Q03LagneshConditionDimension;
  firstHouseStructuralCondition: Q03FirstHouseStructuralDimension;
  ascendantLagneshAlignment: Q03AscendantLagneshAlignmentDimension;
  kendraNetwork: Q03FoundationalNetworkDimension['kendraHouses'];
  trikonaNetwork: Q03FoundationalNetworkDimension['trikonaHouses'];
  moonReferenceFoundation: Q03ChandraReferenceFoundationRecord;
  sunReferenceFoundation: Q03SolarReferenceFoundationRecord;
  referenceFrameworkComparison: Q03ReferenceFrameworkComparisonRecord;
  divisionalFoundation: Q03DivisionalFoundationDimension;
  dependencyArchitecture: Q03FoundationalDependencyIntegrityDimension;
  supportAndConstraintChannels: Q03SupportConstraintChannelsRecord;
  modificationAndResidualConditions: {
    modificationLedgerRefs: string[];
    residualConstraintRefs: string[];
    doubleApplicationPrevented: true;
  };
  resilienceAndAlternativePathways: Q03FoundationalResilienceDimension;
  foundationalFingerprints: Q03FoundationalFingerprintProfile;
  conflictAndReconciliationRefs: {
    k07CirIds: string[];
    k07RerIds: string[];
    issueRegisterRefs: string[];
    neverAverageContradictions: true;
  };
  dependabilityAndSensitivity: {
    dependability: Q01DependabilityProfile;
    completeness: Q01CompletenessProfile;
    sensitivityRecords: Q01SensitivityScenarioRecord[];
    independenceAudits: Q01IndependenceAuditRecord[];
    lineageSpecificIsolationVerified: true;
  };
  compositeAhiAndReleaseEligibility: {
    canonicalCompositeAhi: null;
    compositeAuthorized: false;
    nonCompositeReason: string;
    releaseEligibilityTier: Q01UsagePolicyTier;
    experimentalEvaluations: Q03ExperimentalAhiEvaluationRecord[];
    empiricalStatus: EmpiricalValidationStatus;
  };
}

export interface Q03FocusedConsumptionProfile {
  tier: 'focused_consumption';
  chartVersion: string;
  indexId: typeof Q03_AHI_IMD_ID;
  canonicalCompositeAhi: null;
  compositeAuthorized: false;
  ascendantSign: string | null;
  ascendantLongitudeDeg: number | null;
  lagneshPlanet: Q02ClassicalPlanet | null;
  activeFingerprintIds: Q03FingerprintPropositionId[];
  // 7 material qualification axes retained strictly
  measurementSemantics: string;
  materialConstraints: string[];
  significantModifications: string[];
  importantConflicts: string[];
  dependabilitySummary: {
    overallCeiling: PropagatedTrustLevel;
    completenessStatus: string;
  };
  missingDataStatus: string[];
  evidenceRetrievalRefs: string[];
  empiricalStatus: 'not_validated';
}

export interface Q03NormalizedCanonicalProfile {
  tier: 'normalized_canonical';
  chartVersion: string;
  indexId: typeof Q03_AHI_IMD_ID;
  canonicalCompositeAhi: null;
  compositeAuthorized: false;
  dimensionVector: Record<Q03VectorKey, {
    dimensionId: Q03DimensionId;
    measurementState: Q01MeasurementState;
    scalarValue: number | null;
    trustCeiling: PropagatedTrustLevel;
  }>;
  crossCuttingOverlays: Q03CrossCuttingOverlaysRecord;
  fingerprints: Q03FoundationalFingerprintProfile;
  lagneshHealthRef: Q02PlanetaryHealthProfile | null;
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  empiricalStatus: 'not_validated';
}

export interface Q03FullDiagnosticOutput {
  engineVersion: typeof Q03_ENGINE_VERSION;
  pipelineVersion: typeof Q03_PIPELINE_VERSION;
  indexId: typeof Q03_AHI_IMD_ID;
  canonicalCompositeAhi: null;
  compositeAuthorized: false;
  strictView: Q03NormalizedCanonicalProfile;
  comprehensiveView: Q03NormalizedCanonicalProfile;
  focusedConsumption: Q03FocusedConsumptionProfile;
  normalizedCanonical: Q03NormalizedCanonicalProfile;
  expandedForensic: {
    foundationalStructuralProfile: Q03FoundationalStructuralProfile;
    backendProjections: Q03BackendProductProjections;
    crossCuttingOverlays: Q03CrossCuttingOverlaysRecord;
    rankings: Q01RankingResult[];
  };
  sourceChartImmutabilityVerified: true;
  empiricalStatus: 'not_validated';
}

export type Q03DownstreamConsumerId =
  | 'Q05'
  | 'Q06'
  | 'Q07'
  | 'Q08'
  | 'K08'
  | 'K09'
  | 'K10'
  | 'analytical_toolkit'
  | 'chart_intelligence_dashboard';

export interface Q03DownstreamConsumerView {
  consumerId: Q03DownstreamConsumerId;
  chartVersion: string;
  indexId: typeof Q03_AHI_IMD_ID;
  requiresScalarCompositeAhi: false;
  canonicalCompositeAhi: null;
  compositeAuthorized: false;
  foundationalReferenceId: string;
  lagneshPlanet: Q02ClassicalPlanet | null;
  dimensionStates: Record<Q03DimensionId, Q01MeasurementState>;
  activeFingerprintIds: Q03FingerprintPropositionId[];
  unresolvedConflictIds: string[];
  dependabilityCeiling: PropagatedTrustLevel;
  empiricalStatus: 'not_validated';
}
