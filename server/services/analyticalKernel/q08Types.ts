/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q08 Types & Contracts
 * Phase 2 (DEV06 / Q08): Evidence Dependability, Birth-Data Integrity, Plausible Scenarios,
 * Boundary Sensitivity Mapping & Robust Natal Core Intelligence.
 *
 * Pure TypeScript / Web-standard contracts (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of natal charts
 * or K01–K07 / Q01–Q07 outputs. `empiricalStatus` remains strictly `'not_validated'`.
 */

import type {
  BirthTimePrecision,
  CanonicalBirthInstant,
  CompiledV2FoundationalChartResult,
  TimezoneResolutionMethod,
} from '../v2Engine/types';
import type { IndependentAstroReference } from '../v2Engine/verifier';
import type { K06DimensionId } from './k06Types';
import type { Q01MeasurementState, Q01UsagePolicyTier } from './q01Types';
import type { Q02ClassicalPlanet, Q02DimensionId, Q02LunarNode } from './q02Types';
import type { Q03DimensionId } from './q03Types';
import type { Q04DimensionId } from './q04Types';
import type { Q05DimensionId, Q05Q06QualificationState, Q06DimensionId } from './q05q06Types';
import type { Q07HouseNumber, Q07IndexFamilyKey, Q07OptionalQ08OverlayInput } from './q07Types';
import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Versions, Governing Laws (QC-L08..L14, L16) & Criteria (QC-A14..A25)
// ============================================================================

export const Q08_ENGINE_VERSION = 'q08.1.0' as const;
export const Q08_SCHEMA_VERSION = 'q08.schema.1.0' as const;
export const Q08_PIPELINE_VERSION = 'q08.pipeline.1.0' as const;

export const Q08_GOVERNING_LAWS = [
  'QC-L08',
  'QC-L09',
  'QC-L10',
  'QC-L11',
  'QC-L12',
  'QC-L13',
  'QC-L14',
  'QC-L16',
] as const;

export type Q08GoverningLawId = (typeof Q08_GOVERNING_LAWS)[number];

export const Q08_ACCEPTANCE_CRITERIA = [
  'QC-A14',
  'QC-A15',
  'QC-A16',
  'QC-A17',
  'QC-A18',
  'QC-A19',
  'QC-A20',
  'QC-A21',
  'QC-A22',
  'QC-A23',
  'QC-A24',
  'QC-A25',
] as const;

export type Q08AcceptanceCriterionId = (typeof Q08_ACCEPTANCE_CRITERIA)[number];

export interface Q08GovernanceSpec {
  id: Q08GoverningLawId | Q08AcceptanceCriterionId;
  title: string;
  specRef: string;
  enforcedInvariant: string;
}

// ============================================================================
// 2. 7-Dimension Dependability & Evidence-Specific Lineage (Q02-R05, §§18–19)
// ============================================================================

export const Q08_DEPENDABILITY_DIMENSIONS = [
  'computational_integrity',
  'input_stability',
  'boundary_stability',
  'methodological_stability',
  'dependency_integrity',
  'source_agreement',
  'empirical_support',
] as const;

export type Q08DependabilityDimensionId = (typeof Q08_DEPENDABILITY_DIMENSIONS)[number];

export type Q08DimensionAssessmentStatus =
  | 'verified'
  | 'provisional'
  | 'contested'
  | 'unbounded'
  | 'indeterminate'
  | 'not_validated';

export interface Q08DependabilityDimensionValue {
  dimensionId: Q08DependabilityDimensionId;
  score: number | null; // bounded [0, 1] descriptive diagnostic or null if unbounded/not_validated
  status: Q08DimensionAssessmentStatus;
  reason: string;
  issueRefs: number[];
}

export interface Q08LineagePropagationStep {
  rootEvidenceId: string;
  issueOrCaveatCode: string;
  propagationPath: string[];
  reason: string;
  downgradedTo: PropagatedTrustLevel;
}

export interface Q08LineageDependabilityRecord {
  recordId: string;
  findingId: string;
  targetSubject: string;
  indexFamily: Q07IndexFamilyKey | 'D1_COORDINATES' | 'K06_STRUCTURAL' | 'CONFIGURATION' | 'HOUSE_PROFILES';
  sevenDimensions: Record<Q08DependabilityDimensionId, Q08DependabilityDimensionValue>;
  universalConfidencePercentageBlocked: true; // QC-L08 / confidence = mag*rel forbidden
  lineageTrustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
  taintedSourceEvidenceIds: string[];
  cleanSourceEvidenceIds: string[];
  propagationPaths: Q08LineagePropagationStep[];
  isolatedFromGlobalContamination: true;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface Q08EvidenceLineageDependabilityReport {
  carryForwardRequirementId: 'Q02-R05';
  recordsByFindingId: Record<string, Q08LineageDependabilityRecord>;
  provisionalRootEvidenceIds: string[];
  downgradedDependentFindingIds: string[];
  unaffectedIndependentFindingIds: string[];
  independentD1LongitudesPreservedUsable: boolean;
  globalTaintBlocked: true;
  summaryNotes: string[];
  empiricalStatus: EmpiricalValidationStatus;
}

// ============================================================================
// 3. Birth Data Integrity Profile (§20, QC-A16, QC-L10)
// ============================================================================

export type Q08BirthTimeSource =
  | 'birth_certificate'
  | 'hospital_record'
  | 'parental_recollection'
  | 'rectified'
  | 'approximate_estimate'
  | 'astrologer_notes'
  | 'unknown';

export type Q08KnownRounding =
  | 'none'
  | 'nearest_5m'
  | 'nearest_10m'
  | 'nearest_15m'
  | 'nearest_30m'
  | 'hourly'
  | 'unknown';

export type Q08RectificationStatus =
  | 'not_rectified'
  | 'self_rectified'
  | 'astrologer_rectified'
  | 'contested_rectification'
  | 'unknown';

export interface Q08BirthDataIntegrityMetadata {
  birthTimeSource?: Q08BirthTimeSource;
  recordedPrecision?: BirthTimePrecision;
  knownRounding?: Q08KnownRounding;
  userDeclaredUncertaintyMinutes?: number | null;
  rectificationStatus?: Q08RectificationStatus;
  plausibleTimeInterval?: {
    minusMinutes: number;
    plusMinutes: number;
    basisLabel: string;
  } | null;
  locationUncertainty?: {
    radiusKm: number | null;
    status: 'verified_coordinates' | 'city_centroid' | 'approximate' | 'unknown';
    note?: string;
  } | null;
  applicableConventions?: {
    ayanamsa?: string;
    nodeConvention?: 'mean' | 'true';
    houseSystem?: string;
    calendarConvention?: string;
  } | null;
  /**
   * Optional explicit exploratory interval when birth time uncertainty is 'unknown'.
   * Strictly marked exploratoryOnly: true (QC-L10).
   */
  exploratoryIntervalMinutes?: number | null;
}

export interface Q08BirthDataIntegrityProfile {
  profileId: string;
  recordedBirthDate: string;
  recordedBirthTime: string;
  originalLocalTime: {
    date: string;
    time: string;
    hasSecondsComponent: boolean;
    secondsValue: number;
    secondsDoNotImplyVerifiedAccuracy: true;
  };
  canonicalUtcInstant: {
    iso: string;
    timestampMs: number;
    julianDayUt: number;
    lmstDeg: number;
    inputFingerprint: string;
  };
  timezoneAndOffsetProvenance: {
    ianaTimezone: string | null;
    resolutionMethod: TimezoneResolutionMethod | 'from_k01_telemetry';
    historicalUtcOffsetHours: number;
    isDst: boolean;
    dstTransitionNote: string | null;
  };
  locationAndCoordinateProvenance: {
    latitude: number;
    longitude: number;
    city: string;
    state: string | null;
    country: string;
  };
  birthTimeSource: Q08BirthTimeSource;
  recordedPrecision: BirthTimePrecision;
  knownRounding: Q08KnownRounding;
  userDeclaredUncertainty: {
    minutes: number | null;
    status: 'declared' | 'not_declared' | 'unknown';
  };
  rectificationStatus: Q08RectificationStatus;
  plausibleTimeInterval: {
    status: 'verified_exact_zero' | 'bounded_interval' | 'unknown';
    known: boolean;
    minusMinutes: number | null;
    plusMinutes: number | null;
    basis: string;
    exploratoryIntervalMinutes: number | null;
    exploratoryOnly: boolean;
  };
  locationUncertainty: {
    radiusKm: number | null;
    status: 'verified_coordinates' | 'city_centroid' | 'approximate' | 'unknown';
    note: string;
  };
  applicableConventions: {
    ayanamsa: string;
    nodeConvention: 'mean' | 'true';
    houseSystem: string;
    calendarConvention: string;
  };
  unknownUncertaintyPreserved: boolean;
  diagnosticNotes: string[];
}

// ============================================================================
// 4. Offline Plausible Scenario Generation Interface (§21, QC-A17, QC-L16)
// ============================================================================

export type Q08MethodologicalAlternativeId =
  | 'house_system_whole_sign'
  | 'house_system_sripati_bhava'
  | 'house_system_kp_placidus'
  | 'house_system_astroway_placidus_midpoint'
  | 'node_true_vs_mean'
  | 'sun_min_5_0_vs_6_5_rupas'
  | 'luminary_cheshta_ayana_vs_zero';

export interface Q08CompiledScenarioFixtureInput {
  scenarioId: string;
  label: string;
  kind: 'time_offset_compiled' | 'methodological_compiled' | 'location_offset_compiled';
  timeDeltaMinutes?: number | null;
  methodologyId?: Q08MethodologicalAlternativeId | null;
  compiledResult: CompiledV2FoundationalChartResult;
  exploratoryOnly?: boolean;
}

export interface Q08ScenarioBudget {
  maxScenarios: number;
  includeExploratoryOnUnknownTime?: boolean;
  allowSpeedExtrapolatedDiagnosticProbe?: boolean;
}

export interface Q08ScenarioGenerationInput {
  explicitTimeOffsetsMinutes?: readonly number[];
  compiledScenarioFixtures?: readonly Q08CompiledScenarioFixtureInput[];
  methodologicalAlternatives?: readonly Q08MethodologicalAlternativeId[];
  budget?: Q08ScenarioBudget;
}

export type Q08ScenarioKind =
  | 'baseline'
  | 'birth_time_offset_recalculated'
  | 'compiled_fixture'
  | 'methodological_alternative'
  | 'exploratory_time_probe';

export type Q08EphemerisRecalculationMode =
  | 'baseline_canonical'
  | 'independent_angles_and_luminaries_only'
  | 'full_compiled_fixture'
  | 'speed_extrapolated_diagnostic_probe'
  | 'methodological_reinterpretation';

export interface Q08ScenarioAstronomicalSnapshot {
  utcIso: string | null;
  julianDayUt: number | null;
  lahiriAscendantDeg: number | null;
  lahiriAscendantSign: string | null;
  lahiriMcDeg: number | null;
  kpAscendantDeg: number | null;
  kpPlacidusCuspsDeg: number[] | null;
  sripatiBhavaMadhyasDeg: number[] | null;
  lahiriSunLonDeg: number | null;
  lahiriMoonLonDeg: number | null;
  /** Unrecalculated planets stay null unless compiled fixture or explicit diagnostic probe */
  planetLongitudesDeg: Partial<Record<PlanetaryStateSubjectName, number | null>>;
  recalculatedBodies: string[];
  unrecalculatedHeldAtBaselineBodies: string[];
  independentRef: IndependentAstroReference | null;
}

export interface Q08ScenarioRecord {
  scenarioId: string;
  label: string;
  kind: Q08ScenarioKind;
  recalculationMode: Q08EphemerisRecalculationMode;
  timeDeltaMinutes: number | null;
  methodologyAlternativeId: Q08MethodologicalAlternativeId | null;
  exploratoryOnly: boolean;
  astronomicalCapabilityGapDisclosed: boolean;
  capabilityGapCode: 'full_offline_planetary_ephemeris_unavailable' | null;
  snapshot: Q08ScenarioAstronomicalSnapshot;
  notes: string[];
}

export interface Q08ScenarioGenerationResult {
  scenarios: Q08ScenarioRecord[];
  budgetApplied: {
    maxScenarios: number;
    scenariosRequested: number;
    scenariosExecuted: number;
    scenariosTruncated: number;
    budgetExhausted: boolean;
  };
  capabilityDisclosure: {
    fullOfflinePlanetaryEphemerisAvailable: false;
    capabilityGapCode: 'full_offline_planetary_ephemeris_unavailable';
    recalculatedOfflineBodies: readonly ['Ascendant', 'MC', 'Placidus_Cusps', 'Sripati_Cusps', 'Sun_Meeus', 'Moon_Meeus'];
    unrecalculatedBodiesWithoutFixture: readonly ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
    liveApiCalled: false;
    llmCalled: false;
    dbWritten: false;
    fabricatedPlanetaryLongitudes: false;
    statement: string;
  };
  originalNatalInputsMutated: false;
}

// ============================================================================
// 5. Boundary Sensitivity Map (§22, QC-A18)
// ============================================================================

export type Q08BoundaryDomain =
  | 'd1_sign'
  | 'd1_whole_sign_house'
  | 'sripati_bhava_sandhi'
  | 'kp_placidus_cusp'
  | 'gandanta_junction'
  | 'nakshatra'
  | 'pada'
  | 'varga_d9'
  | 'varga_d10'
  | 'kp_star_lord'
  | 'kp_sub_lord'
  | 'combustion_threshold'
  | 'planetary_war'
  | 'aspect_boundary'
  | 'configuration_prerequisite';

export type Q08BoundaryMarginClassification =
  | 'positive_margin_within_scope'
  | 'boundary_exposed'
  | 'unbounded_unknown_uncertainty';

export interface Q08BoundarySensitivityEntry {
  entryId: string;
  subject: PlanetaryStateSubjectName | string;
  entityId: string;
  boundaryDomain: Q08BoundaryDomain;
  currentValue: string | number | null;
  currentLongitudeDeg: number | null;
  nearestBoundaryDeg: number | null;
  boundaryLabel: string;
  circularDistanceDeg: number | null;
  uncertaintyBoundDeg: number | null;
  uncertaintyBoundSource:
    | 'recalculated_time_interval_arc'
    | 'explicit_angular_bound'
    | 'methodological_node_convention_delta'
    | 'unavailable_unknown_time'
    | 'unrecalculated_offline_ephemeris';
  boundaryMarginDeg: number | null;
  classification: Q08BoundaryMarginClassification;
  universalTimeToDegFactorBlocked: true;
  sourceEvidenceIds: string[];
  notes: string[];
}

export interface Q08BoundarySensitivityMap {
  entries: Q08BoundarySensitivityEntry[];
  countsByClassification: Record<Q08BoundaryMarginClassification, number>;
  countsByDomain: Partial<Record<Q08BoundaryDomain, number>>;
  exposedSubjects: string[];
  unboundedSubjects: string[];
  positiveMarginSubjects: string[];
  universalTimeToDegFactorBlocked: true;
}

// ============================================================================
// 6. Stress Testing, Coverage & Safeguards (§§23–25, QC-A19..A20, QC-L11)
// ============================================================================

export const Q08_DEPENDABILITY_CLASSES = [
  'invariant',
  'stable',
  'conditional',
  'sensitive',
  'indeterminate',
] as const;

export type Q08DependabilityClass = (typeof Q08_DEPENDABILITY_CLASSES)[number];

export const Q08_COVERAGE_LEVELS = [
  'exact_or_bounded_verification',
  'boundary_aware_interval',
  'sampled_scenario_stability',
  'incomplete_scenario_coverage',
  'unresolved_sensitivity',
] as const;

export type Q08CoverageLevel = (typeof Q08_COVERAGE_LEVELS)[number];

export interface Q08ScenarioDeltaRecord {
  scenarioId: string;
  scenarioLabel: string;
  scenarioKind: Q08ScenarioKind;
  exploratoryOnly: boolean;
  /** Input-level coordinate/time shifts cleanly separated from analytical propositions */
  inputShifts: {
    timeDeltaMinutes: number | null;
    ascendantShiftDeg: number | null;
    sunShiftDeg: number | null;
    moonShiftDeg: number | null;
    maxPlanetShiftDeg: number | null;
  };
  analyticalChanges: {
    changedSignPlacements: Array<{ subject: string; baselineSign: string; scenarioSign: string }>;
    changedHouses: Array<{ subject: string; frame: string; baselineHouse: number; scenarioHouse: number }>;
    changedNakshatraOrPada: Array<{ subject: string; baseline: string; scenario: string }>;
    changedVargas: Array<{ subject: string; division: 'D9' | 'D10'; baselineSign: string; scenarioSign: string }>;
    changedConfigurations: Array<{ configId: string; name: string; baselineState: string; scenarioImpact: string }>;
    changedRankingPositions: Array<{ entityId: string; family: string; baselineRank: number | null; scenarioRank: number | null }>;
    totalPropositionChanges: number;
  };
  affectedDomains: string[];
  unaffectedDomainsCached: string[];
}

export interface Q08StressTestEvaluation {
  sharedBaselineCacheFingerprint: string;
  scenariosEvaluatedCount: number;
  scenarioDeltas: Q08ScenarioDeltaRecord[];
  propositionStabilityById: Record<
    string,
    {
      propositionId: string;
      dependabilityClass: Q08DependabilityClass;
      coverageLevel: Q08CoverageLevel;
      inputDegreesShifted: boolean;
      analyticalPropositionChanged: boolean;
      flippedInScenarioIds: string[];
      sensitivityReasons: string[];
      smallSampleInvarianceBlocked: true;
    }
  >;
  budgetRespected: true;
  continuousInvarianceClaimBlockedWithoutBoundedProof: true;
  empiricalStatus: EmpiricalValidationStatus;
}

// ============================================================================
// 7. Dependency-Aware Reliability & Methodological Stability (§§26–27, QC-A21..A22)
// ============================================================================

export type Q08DependencyEdgeKind =
  | 'mandatory_conjunctive'
  | 'sufficient_alternative'
  | 'optional_or_unrelated';

export interface Q08DependencyEdgeAssessment {
  prerequisiteId: string;
  prerequisiteLabel: string;
  edgeKind: Q08DependencyEdgeKind;
  dependabilityClass: Q08DependabilityClass;
  coverageLevel: Q08CoverageLevel;
  satisfied: boolean | 'indeterminate';
  reason: string;
}

export interface Q08DependencyReliabilityRecord {
  targetId: string;
  targetName: string;
  targetKind: 'configuration' | 'foundational_structure' | 'planetary_profile' | 'house_profile';
  logicStructure: 'conjunctive_and' | 'disjunctive_or' | 'mixed_and_or' | 'unrelated';
  prerequisites: Q08DependencyEdgeAssessment[];
  outcomeDependabilityClass: Q08DependabilityClass;
  preservedByRobustAlternative: boolean;
  activeRobustAlternativeIds: string[];
  downgradedBySensitiveMandatoryIds: string[];
  optionalOrUnrelatedIsolatedIds: string[];
  recursiveScalarMultiplicationBlocked: true;
  rationale: string;
}

export type Q08DiscrepancyCategory =
  | 'mathematical_disagreement'
  | 'convention'
  | 'coordinate_frame'
  | 'classical_rule_variant'
  | 'analytical_methodology';

export interface Q08MethodologicalVsComputationalRecord {
  recordId: string;
  topic: string;
  category: Q08DiscrepancyCategory;
  affectedEntities: string[];
  affectedDimensions: string[];
  canonicalStrengthIssueNumbers: number[];
  observedVariants: Array<{
    variantLabel: string;
    sourceOrRule: string;
    valueSummary: string;
  }>;
  flipsClassificationOrThreshold: boolean;
  isComputationalError: boolean;
  caveatPreserved: string;
}

export interface Q08MethodologicalVsComputationalReport {
  records: Q08MethodologicalVsComputationalRecord[];
  countsByCategory: Record<Q08DiscrepancyCategory, number>;
  issueRegisterCaveatsPreserved: number[];
  unaveragedVariantsPreserved: true;
  empiricalStatus: EmpiricalValidationStatus;
}

// ============================================================================
// 8. Robust Natal Core, Dual Views & Cross-Index Overlay (§§28–30, QC-A23..A25)
// ============================================================================

export type Q08RobustCoreBucketId =
  | 'A_robust_core'
  | 'B_stable_and_conditional'
  | 'C_sensitive'
  | 'D_indeterminate';

export interface Q08RobustCoreProposition {
  propositionId: string;
  title: string;
  domain: string;
  indexFamily: Q07IndexFamilyKey | 'D1_COORDINATES' | 'K06_STRUCTURAL' | 'CONFIGURATION';
  subjectEntityId: string;
  statement: string;
  bucket: Q08RobustCoreBucketId;
  dependabilityClass: Q08DependabilityClass;
  coverageLevel: Q08CoverageLevel;
  methodology: {
    frame: CanonicalEvidenceFrame | string;
    conventionTags: string[];
    ruleVariant: string;
  };
  evidenceIds: string[];
  sevenDimDependability: Record<Q08DependabilityDimensionId, Q08DependabilityDimensionValue>;
  conditions: string[];
  sensitivityReasons: string[];
  dependencyRefs: {
    mandatoryRefs: string[];
    alternativeRefs: string[];
    unaffectedRefs: string[];
  };
  eligibility: {
    analyticalAllowed: boolean;
    consumerCaveatedOnly: boolean;
    requiresExplicitCaveat: boolean;
    empiricalStatus: EmpiricalValidationStatus;
  };
}

export interface Q08RobustNatalCore {
  coreId: string;
  chartVersion: string;
  replacesNatalChart: false;
  bucketA_robust_core: Q08RobustCoreProposition[];
  bucketB_stable_and_conditional: Q08RobustCoreProposition[];
  bucketC_sensitive: Q08RobustCoreProposition[];
  bucketD_indeterminate: Q08RobustCoreProposition[];
  countsByBucket: Record<Q08RobustCoreBucketId, number>;
  allPropositionsById: Record<string, Q08RobustCoreProposition>;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface Q08ViewDivergenceRecord {
  propositionId: string;
  title: string;
  inRobustView: boolean;
  inComprehensiveView: boolean;
  bucket: Q08RobustCoreBucketId;
  divergenceReason: string;
  autoOverrideApplied: false;
  bothViewsPreserved: true;
}

export interface Q08DualAnalyticalViews {
  robustView: {
    viewId: 'q08_robust_view';
    inclusionPolicy: 'bucket_A_and_verified_B_only';
    includedPropositionIds: string[];
    withheldFromPrimaryClaimIds: string[];
    propositions: Q08RobustCoreProposition[];
    withheldSummaryReasons: Record<string, string>;
  };
  comprehensiveView: {
    viewId: 'q08_comprehensive_view';
    inclusionPolicy: 'all_A_B_C_D_with_explicit_dependability';
    includedPropositionIds: string[];
    propositions: Q08RobustCoreProposition[];
  };
  divergences: Q08ViewDivergenceRecord[];
  autoOverrideBlocked: true;
  empiricalStatus: EmpiricalValidationStatus;
}

export type Q08OverlayTargetFamily =
  | 'PHI'
  | 'NCI'
  | 'AHI'
  | 'PAI'
  | 'YSI'
  | 'DSI'
  | 'HOUSE_PROFILES'
  | 'RANKINGS'
  | 'COMPOSITE_CANDIDATES'
  | 'K06_STRUCTURAL';

export interface Q08OverlaySubjectAnnotation {
  overlayId: string;
  family: Q08OverlayTargetFamily;
  subjectId: string;
  lineageTrustCeiling: PropagatedTrustLevel;
  dependabilityClass: Q08DependabilityClass;
  coverageLevel: Q08CoverageLevel;
  robustCoreBucket: Q08RobustCoreBucketId;
  boundaryExposed: boolean;
  methodologicalCaveatIds: number[];
  caveats: string[];
  q08Tag: string;
  /** Strictly read-only: never multiplies or rescales upstream numeric values */
  originalNumericScoresUnscaled: true;
  canonicalCompositeValuePreservedNull: boolean;
}

export interface Q08CrossIndexDependabilityOverlay {
  overlayRunId: string;
  readOnly: true;
  originalNumericValuesScaledOrMutated: false;
  confidenceEqualsMagTimesRelBlocked: true;
  familiesCovered: readonly Q08OverlayTargetFamily[];
  byFamily: Record<Q08OverlayTargetFamily, Q08OverlaySubjectAnnotation[]>;
  q07OverlayBridge: Q07OptionalQ08OverlayInput;
  empiricalStatus: EmpiricalValidationStatus;
}

// ============================================================================
// 9. Top-Level Q08 Output Contract
// ============================================================================

export interface Q08DependabilityAndScenariosResult {
  schemaVersion: typeof Q08_SCHEMA_VERSION;
  engineVersion: typeof Q08_ENGINE_VERSION;
  pipelineVersion: typeof Q08_PIPELINE_VERSION;
  q08RunId: string;
  chartId: string;
  chartVersion: string;
  sourceInputFingerprint: string;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;

  // Non-negotiable canonical composite & empirical guards
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';

  // Seven core Q08 analytical deliverables
  evidenceLineageDependability: Q08EvidenceLineageDependabilityReport;
  birthDataIntegrityProfile: Q08BirthDataIntegrityProfile;
  scenarioGeneration: Q08ScenarioGenerationResult;
  boundarySensitivityMap: Q08BoundarySensitivityMap;
  stressTesting: Q08StressTestEvaluation;
  dependencyReliability: Q08DependencyReliabilityRecord[];
  methodologicalVsComputational: Q08MethodologicalVsComputationalReport;
  robustNatalCore: Q08RobustNatalCore;
  dualViews: Q08DualAnalyticalViews;
  crossIndexOverlay: Q08CrossIndexDependabilityOverlay;

  // Guarantees & immutability verification
  upstreamImmutabilityVerified: true;
  upstreamPreHash: string;
  upstreamPostHash: string;
  zeroNodeBuiltins: true;
  zeroLlmCalls: true;
  zeroLiveApiCalls: true;
  zeroDatabaseWrites: true;
  synchronousChatRecomputationBlocked: true;
  confidenceEqualsMagTimesRelBlocked: true;
  governingLawsEnforced: readonly Q08GoverningLawId[];
  acceptanceCriteriaCovered: readonly Q08AcceptanceCriterionId[];
  upstreamReferences: {
    q02DimsCount: number;
    q03DimsCount: number;
    q04DimsCount: number;
    q05DimsCount: number;
    q06DimsCount: number;
    q07HousesChecked: Q07HouseNumber[];
    k06DimsCount: number;
    k05QualStatesIncluded: Q05Q06QualificationState[];
  };
}
