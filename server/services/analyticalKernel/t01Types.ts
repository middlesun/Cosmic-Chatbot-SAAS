/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — P5 (DEV15: T01–T04) Contracts
 *
 * Covers:
 *  - T01: Temporal Foundation, Explicit Year Conventions, Allen Interval Relations & ATIG
 *  - Provider-Independent TransitEphemerisSeries Adapter (extending frozen P2 T01 stub)
 *  - T02: Planetary Period Intelligence (TPAP, Footprints PF01–PF12, CPI Dedup, PAC, PS01–PS14, Turnover, PP01–PP20)
 *  - T03: Dynamic Transit & Ephemeris Engine (Applying/Exact/Separating, Retrograde/Shadow Episodes,
 *         Persistence, BAV/SAV Lineage, NT01–NT14 Susceptibility, TPAM, & 10 Deferred §93 Mechanisms)
 *  - T04: Three-Valued Activation & Residual Pathways (QualificationExpression, AP01–AP08, ADG/Tarjan SCC,
 *         6-Stage IX01–IX12 Ordering, YTAP/DTAP/TFEP, ES01–ES12 Counterfactuals, TR01–TR12)
 *
 * Pure TypeScript / Web-standard contracts (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO K01–K08 / Q01–Q08 mutation.
 */

import type {
  T01EphemerisPrecisionClass,
  T01TemporalIntervalContract,
  T01TransitEphemerisSeriesStub,
} from '../analyticalToolkit/types';
import type { DeliverabilityOrientation, DeliverabilityStatus, K08DomainId } from './k08Types';
import type {
  CoPeriodInteractionType,
  DashaHierarchyLevel,
  TemporalAuthorityCode,
  TemporalClockId,
  TemporalIntervalRecord,
  TransitNatalInteractionCode,
} from './k09Types';
import type { EmpiricalValidationStatus, PlanetaryStateSubjectName, PropagatedTrustLevel } from './types';

export const T01_T04_ENGINE_VERSION = 'dev15.t01_t04.1.0' as const;
export const T01_T04_SCHEMA_VERSION = 't01_t04.dynamic_temporal.1.0' as const;

// ============================================================================
// 1. T01 Temporal Foundation Contracts (Timebase, Conventions, Intervals, ATIG)
// ============================================================================

export type DashaYearConventionId =
  | 'gregorian_365_2425'
  | 'mean_tropical_365_2422'
  | 'mean_tropical_legacy_365_24219'
  | 'savana_360'
  | 'sidereal_365_25636'
  | 'julian_365_25';

export interface DashaYearConventionSpec {
  conventionId: DashaYearConventionId;
  yearLengthDays: number;
  displayLabel: string;
  methodologicalNote: string;
}

export const DASHA_YEAR_CONVENTIONS: Readonly<Record<DashaYearConventionId, DashaYearConventionSpec>> =
  Object.freeze({
    gregorian_365_2425: {
      conventionId: 'gregorian_365_2425',
      yearLengthDays: 365.2425,
      displayLabel: 'Gregorian Civil Year (365.2425d)',
      methodologicalNote: 'Explicit civil calendar basis; never silently mixed with Savana/Sidereal/Mean Tropical.',
    },
    mean_tropical_365_2422: {
      conventionId: 'mean_tropical_365_2422',
      yearLengthDays: 365.2422,
      displayLabel: 'Mean Tropical Year (365.2422d)',
      methodologicalNote: 'Astronomical mean tropical year; Issue #8 sensitivity disclosed explicitly.',
    },
    mean_tropical_legacy_365_24219: {
      conventionId: 'mean_tropical_legacy_365_24219',
      yearLengthDays: 365.24219,
      displayLabel: 'K09 Legacy Mean Tropical Year (365.24219d)',
      methodologicalNote: 'Backwards-compatible K09 baseline year length; explicitly flagged when selected.',
    },
    savana_360: {
      conventionId: 'savana_360',
      yearLengthDays: 360,
      displayLabel: 'Classical Savana Year (360d)',
      methodologicalNote: 'BPHS 360-day year; diverges monotonically (~5.24d/yr) from solar calendar years.',
    },
    sidereal_365_25636: {
      conventionId: 'sidereal_365_25636',
      yearLengthDays: 365.25636,
      displayLabel: 'Sidereal Orbital Year (365.25636d)',
      methodologicalNote: 'Fixed-star Earth orbital period; distinct from Gregorian and Savana conventions.',
    },
    julian_365_25: {
      conventionId: 'julian_365_25',
      yearLengthDays: 365.25,
      displayLabel: 'Julian Astronomical Year (365.25d)',
      methodologicalNote: 'Fixed 365.25-day Julian year.',
    },
  });

export type AllenIntervalRelation =
  | 'equals'
  | 'before'
  | 'after'
  | 'meets'
  | 'met_by'
  | 'overlaps'
  | 'overlapped_by'
  | 'during'
  | 'contains'
  | 'starts'
  | 'started_by'
  | 'finishes'
  | 'finished_by';

export interface T01CanonicalTimebase {
  referenceDateIso: string;
  targetUtcIso: string;
  targetTimestampMs: number;
  julianDayUt: number;
  ianaTimezone: string;
  localDateTimeIso: string;
  localOffsetMinutes: number | null;
  convention: DashaYearConventionSpec;
  horizonContract: T01TemporalIntervalContract;
  conventionComparisonShiftsDays: Array<{
    conventionId: DashaYearConventionId;
    yearLengthDays: number;
    driftDaysFromSelectedAtAge40: number;
  }>;
}

export type AtigOriginLayer = 'inherited_TI01' | 'acquired_TI02' | 'emergent_TI03';

export type AtigNodeKind =
  | 'natal_planet'
  | 'natal_house'
  | 'natal_configuration'
  | 'natal_scc_core'
  | 'period_interval'
  | 'period_lord_authority'
  | 'transit_body'
  | 'emergent_activation_nexus';

export interface AtigNode {
  nodeId: string;
  canonicalEntityId: string;
  layer: AtigOriginLayer;
  nodeKind: AtigNodeKind;
  label: string;
  metadata: Record<string, unknown>;
}

export type AtigRelationType =
  | 'TR01_governs_period'
  | 'TR02_triggers_natal_house'
  | 'TR03_triggers_natal_planet'
  | 'TR04_co_period_interaction'
  | 'TR05_dispositor_relay'
  | 'TR06_transit_contacts_natal'
  | 'TR07_transit_aligns_period'
  | 'TR08_scc_cycle_constraint'
  | 'TR09_bottleneck_gate'
  | 'TR10_configuration_co_activation'
  | 'TR11_domain_projection'
  | 'TR12_inherited_k04_edge';

export interface AtigEdge {
  edgeId: string;
  canonicalEdgeId: string;
  fromNodeId: string;
  toNodeId: string;
  layer: AtigOriginLayer;
  relationType: AtigRelationType;
  mechanismRef: string;
  provenanceIds: string[];
  deduplicatedAliasCount: number;
}

export interface ActiveTemporalIntelligenceGraph {
  atigId: string;
  k04NigGraphId: string;
  k08BaselineChartHash: string;
  natalImmutabilityVerified: true;
  nodeCountByLayer: Record<AtigOriginLayer, number>;
  edgeCountByLayer: Record<AtigOriginLayer, number>;
  deduplicatedAliasCount: number;
  nodes: AtigNode[];
  edges: AtigEdge[];
}

export type T01BoundaryEventCode =
  | 'TB01_mahadasha_transition'
  | 'TB02_antardasha_transition'
  | 'TB03_pratyantardasha_transition'
  | 'TB04_sookshma_transition'
  | 'TB05_prana_transition'
  | 'TB06_transit_sign_ingress'
  | 'TB07_transit_nakshatra_ingress'
  | 'TB08_transit_station_retrograde'
  | 'TB09_transit_station_direct'
  | 'TB10_transit_orb_entry'
  | 'TB11_transit_exact_contact'
  | 'TB12_transit_orb_exit'
  | 'TB13_retrograde_shadow_entry'
  | 'TB14_retrograde_shadow_exit'
  | 'TB15_convention_boundary_shift'
  | 'TB16_birth_time_sensitivity_edge';

export interface T01BoundaryEventRecord {
  boundaryId: string;
  code: T01BoundaryEventCode;
  instantUtcIso: string;
  instantMs: number;
  subjectRef: string;
  description: string;
  affectsCacheScopes: Array<'C3_chronology' | 'C3_transit' | 'C3_activation'>;
}

export interface T01SelectiveInvalidationKeys {
  cacheA_natalHash: string;
  cacheB_ephemerisSeriesHash: string;
  cacheC_periodChronologyHash: string;
  cacheD_referenceInstantHash: string;
  compositeTemporalKey: string;
}

export interface T01TemporalFoundationResult {
  schemaVersion: typeof T01_T04_SCHEMA_VERSION;
  timebase: T01CanonicalTimebase;
  natalSeparation: {
    k08BaselineChartHash: string;
    k08CompleteHash: string;
    k04NigGraphId: string;
    natalImmutabilityVerified: true;
  };
  atig: ActiveTemporalIntelligenceGraph;
  boundaryEvents: T01BoundaryEventRecord[];
  invalidationKeys: T01SelectiveInvalidationKeys;
  limitations: string[];
}

// ============================================================================
// 2. Provider-Independent TransitEphemerisSeries Contracts
// ============================================================================

export type EphemerisProvenanceKind =
  | 'live_ephemeris'
  | 'fixture_verified'
  | 'synthetic_test'
  | 'unavailable';

export type EphemerisVelocityStatus =
  | 'velocity_available'
  | 'velocity_derived_adjacent_sample'
  | 'velocity_unavailable';

export interface NormalizedEphemerisBodySample {
  planet: PlanetaryStateSubjectName;
  longitudeDeg: number | null;
  signIndex: number | null;
  signName: string | null;
  degreeInSign: number | null;
  nakshatra: string | null;
  nakshatraLord: string | null;
  subLord: string | null;
  speedDegPerDay: number | null;
  velocityStatus: EphemerisVelocityStatus;
  isRetrograde: boolean | null;
  isStationaryCandidate: boolean | null;
  ayanamsa: string;
  nodeConvention: 'mean' | 'true' | 'unspecified';
  precisionClass: T01EphemerisPrecisionClass;
}

export interface NormalizedEphemerisInstant {
  instantUtcIso: string;
  timestampMs: number;
  julianDayUt: number;
  bodies: Partial<Record<PlanetaryStateSubjectName, NormalizedEphemerisBodySample>>;
}

export interface NormalizedTransitEphemerisSeries {
  seriesId: string;
  seriesHash: string;
  provenance: EphemerisProvenanceKind;
  providerSource: string;
  ayanamsa: string;
  nodeConvention: 'mean' | 'true' | 'unspecified';
  precisionClass: T01EphemerisPrecisionClass;
  cadence: T01TransitEphemerisSeriesStub['cadence'];
  rangeStartUtcIso: string;
  rangeEndUtcExclusiveIso: string;
  instants: NormalizedEphemerisInstant[];
  outerPlanetsSupported: boolean;
  velocitiesAvailableForOuterPlanets: boolean;
  capabilityTags: string[];
  limitations: string[];
}

// ============================================================================
// 3. T02 Period Intelligence Contracts
// ============================================================================

export type PeriodInfluenceFootprintDimension =
  | 'PF01_houses_governed'
  | 'PF02_house_occupied'
  | 'PF03_natal_planets_conjoined'
  | 'PF04_aspects_cast_and_received'
  | 'PF05_dispositor_chain_reach'
  | 'PF06_tarjan_scc_basin_membership'
  | 'PF07_natural_and_jaimini_karakatva'
  | 'PF08_kp_star_sub_significations'
  | 'PF09_configurations_participated'
  | 'PF10_residual_bottlenecks_constraints'
  | 'PF11_domain_footprint'
  | 'PF12_divisional_d9_d10_corroboration';

export interface T02TemporalPlanetaryAuthorityProfile {
  tpapId: string;
  planet: PlanetaryStateSubjectName;
  activeLevels: DashaHierarchyLevel[];
  intervalIds: string[];
  /** Scale role descriptors without arbitrary fixed percentages (e.g. NO 50/30/20 weights) */
  scaleRoles: Array<{
    level: DashaHierarchyLevel;
    scaleHorizonClass: 'macro_era' | 'sub_chapter' | 'operational_phase' | 'tactical_window' | 'micro_trigger';
    authorityCodes: TemporalAuthorityCode[];
    remainingDays: number;
    progressFraction: number;
  }>;
  hierarchyWeightsAuthorized: false;
  perResponsibilityDeliverabilities: Array<{
    responsibilityId: string;
    kind: string;
    targetFunctionRef: string;
    governedHouseNumber: number | null;
    k08Status: DeliverabilityStatus;
    orientation: DeliverabilityOrientation;
    residualConstraints: string[];
  }>;
  footprint: Record<PeriodInfluenceFootprintDimension, string[]>;
  repeatedLordOccurrences: number;
  deduplicatedDistinctMechanismCount: number;
  deduplicatedMechanismIds: string[];
}

export interface T02DeduplicatedCoPeriodCell {
  cpiId: string;
  higherLevel: DashaHierarchyLevel;
  lowerLevel: DashaHierarchyLevel;
  higherLord: PlanetaryStateSubjectName;
  lowerLord: PlanetaryStateSubjectName;
  isSamePlanetSelfPeriod: boolean;
  interactionTypes: CoPeriodInteractionType[];
  parivartanaExchangeDetected: boolean;
  conjunctionDetected: boolean;
  mutualAspectDetected: boolean;
  orientation: DeliverabilityOrientation;
  sharedHouseNumbers: number[];
  sharedConfigurationIds: string[];
  deduplicatedEvidenceCount: number;
  rawEvidenceCount: number;
  rationales: string[];
}

export type T02PeriodStructuralSignatureId =
  | 'PS01_concentrated_authority'
  | 'PS02_repeated_self_lord_resonance'
  | 'PS03_parivartana_exchange_corridor'
  | 'PS04_scc_cycle_entrainment'
  | 'PS05_bottleneck_gated_period'
  | 'PS06_dual_lordship_polarity_split'
  | 'PS07_nodal_dispositor_redirect'
  | 'PS08_multi_level_yoga_co_activation'
  | 'PS09_dosha_burdened_stack'
  | 'PS10_transition_imminent_boundary'
  | 'PS11_dispersed_multi_domain_footprint'
  | 'PS12_yogakaraka_structural_corridor'
  | 'PS13_conditional_unlock_dependency'
  | 'PS14_convention_sensitive_subperiod';

export interface T02PeriodStructuralTurnover {
  horizonDescription: string;
  currentHouseSignature: string[];
  nextTransitionHouseSignature: string[];
  jaccardSimilarityJ: number;
  structuralTurnoverU: number;
  enteringEntities: string[];
  exitingEntities: string[];
  persistentEntities: string[];
}

export interface T02PeriodIntelligenceResult {
  schemaVersion: typeof T01_T04_SCHEMA_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  convention: DashaYearConventionSpec;
  hierarchyWeightsAuthorized: false;
  canonicalCompositePeriodScore: null;
  activeIntervals: TemporalIntervalRecord[];
  activeStack: Record<DashaHierarchyLevel, PlanetaryStateSubjectName | null>;
  tpapProfiles: T02TemporalPlanetaryAuthorityProfile[];
  coPeriodInteractions: T02DeduplicatedCoPeriodCell[];
  deduplicationAudit: {
    rawAuthorityCount: number;
    deduplicatedMechanismCount: number;
    repeatedLordsDetected: PlanetaryStateSubjectName[];
    collapsedDuplicateMechanismCount: number;
  };
  /** Descriptive Herfindahl concentration across deduplicated domain/house responsibilities (no weights) */
  periodAuthorityConcentrationPac: number;
  structuralSignatures: Array<{
    signatureId: T02PeriodStructuralSignatureId;
    active: boolean;
    evidenceRefs: string[];
    summary: string;
  }>;
  structuralTurnover: T02PeriodStructuralTurnover | null;
  preservedResidualConstraints: string[];
  /** Canonical 20-collection T02 Period Dossier summary index (PP01–PP20) */
  dossierCollectionIndexPP01ToPP20: ReadonlyArray<{
    code: string;
    name: string;
    populatedCount: number;
  }>;
  limitations: string[];
}

// ============================================================================
// 4. T03 Dynamic Transit & Ephemeris Engine Contracts
// ============================================================================

export type TransitContactPhase =
  | 'applying'
  | 'exact'
  | 'separating'
  | 'stationary'
  | 'velocity_unavailable';

export type RetrogradeEpisodePhase =
  | 'pre_shadow'
  | 'station_retrograde'
  | 'retrograde_pass'
  | 'station_direct'
  | 'post_shadow';

export interface T03RetrogradeStationEpisode {
  episodeId: string;
  planet: PlanetaryStateSubjectName;
  retrogradeStationUtcIso: string | null;
  retrogradeStationLonDeg: number | null;
  directStationUtcIso: string | null;
  directStationLonDeg: number | null;
  shadowBandStartLonDeg: number | null;
  shadowBandEndLonDeg: number | null;
  preShadowStartUtcIso: string | null;
  postShadowEndUtcIso: string | null;
  phaseAtTargetInstant: RetrogradeEpisodePhase | 'outside_retrograde_zone' | 'unavailable';
  segments: Array<{
    phase: RetrogradeEpisodePhase;
    startUtcIso: string;
    endUtcExclusiveIso: string;
    passNumber: number;
  }>;
  provenance: EphemerisProvenanceKind;
  disclosureNote: string;
}

export interface T03ExactContactPass {
  passId: string;
  parentEpisodeId: string;
  passNumber: number;
  totalPassesInEpisode: number;
  contactKind: 'root_crossing' | 'non_crossing_closest_approach' | 'instant_orb_sample';
  peakUtcIso: string;
  peakOrbOffsetDeg: number;
  phaseAtTarget: TransitContactPhase;
  retrogradeDuringPass: boolean;
}

export interface T03TransitContactRecord {
  contactId: string;
  parentEpisodeId: string;
  transitingPlanet: PlanetaryStateSubjectName;
  natalTargetRef: string;
  natalTargetLonDeg: number | null;
  interactionCode: TransitNatalInteractionCode;
  targetAngleDeg: number;
  orbModelRef: string;
  orbLimitDeg: number;
  currentAngularSepDeg: number | null;
  currentOrbOffsetDeg: number | null;
  withinOrbAtTarget: boolean;
  phaseAtTarget: TransitContactPhase;
  relativeSpeedDegPerDay: number | null;
  velocityStatus: EphemerisVelocityStatus;
  passes: T03ExactContactPass[];
  multiPassRecurrenceCount: number;
  deduplicatedFromParentEpisode: boolean;
  persistence: {
    durationHoursInOrb: number;
    uninterruptedSpanHours: number;
    gapCount: number;
    horizonCoverageFraction: number;
  };
  /** Doctrinal isolation metadata separating classical whole-sign Parashari drishti from degree-orb proximity */
  tradition?: 'vedic_parashari' | 'western_geometric';
  aspectDoctrine?: 'parashari_whole_sign_drishti' | 'parashari_conjunction' | 'western_geometric_orb';
  wholeSignDrishtiActive?: boolean;
  wholeSignHouseOffset?: number | null;
  directedForwardAngleDeg?: number | null;
  degreeOrbActive?: boolean;
  aspectLabel?: string;
  ruleRefs: string[];
}

export interface T03AshtakavargaBindingRecord {
  planet: PlanetaryStateSubjectName;
  transitSignName: string | null;
  transitSignIndex: number | null;
  bavBindus: number | null;
  savTotalBindus: number | null;
  contributorPlanetsPresent: PlanetaryStateSubjectName[];
  contributorLineagePreserved: true;
  dataStatus: 'available' | 'unavailable';
}

export type NatalSusceptibilityDimensionId =
  | 'NT01_natal_intrinsic_capacity'
  | 'NT02_k08_deliverability_status'
  | 'NT03_scc_cycle_exposure'
  | 'NT04_bottleneck_vulnerability'
  | 'NT05_dispositor_centrality'
  | 'NT06_configuration_hub_role'
  | 'NT07_dual_lordship_tension'
  | 'NT08_ashubha_or_malefic_pressure'
  | 'NT09_varga_d9_d10_divergence'
  | 'NT10_nodal_axis_sensitivity'
  | 'NT11_maraka_or_dusthana_governance'
  | 'NT12_period_lord_active_sensitivity'
  | 'NT13_kp_significator_coupling'
  | 'NT14_birth_time_boundary_fragility';

export interface T03NatalSusceptibilityProfile {
  targetRef: string;
  planet: PlanetaryStateSubjectName | null;
  importanceTag: 'structural_hub' | 'standard_node' | 'peripheral';
  fragilityTag: 'bottleneck_exposed' | 'scc_entrained' | 'conditional_gated' | 'resilient';
  activeDimensions: NatalSusceptibilityDimensionId[];
  automaticSusceptibilityPercentAuthorized: false;
  rationale: string;
}

export interface T03PeriodLordTransitAlignment {
  alignmentId: string;
  transitingPlanet: PlanetaryStateSubjectName;
  layers: {
    L1_dashaLordSelfTransit: boolean;
    L2_sharedTargetConvergence: boolean;
    L3_nakshatraOrDomainResonance: boolean;
    L4_sustainedSlowPlanetCorridor: boolean;
  };
  alignmentTier: 'multi_layer_anchored' | 'single_layer_resonance' | 'unanchored_transient';
  alignedDashaLevels: DashaHierarchyLevel[];
  sharedTargetRefs: string[];
  note: string;
}

export interface T03DeferredMechanismSpec {
  mechanismName: string;
  status: 'deferred';
  reason: string;
  specSection: 'MasterSpec_§93';
}

export const T03_DEFERRED_MECHANISMS_REGISTRY: readonly T03DeferredMechanismSpec[] = Object.freeze([
  { mechanismName: 'Universal Transit Strength Index', status: 'deferred', reason: 'Requires defensible aggregation', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Universal transit orb model', status: 'deferred', reason: 'Methodological differences across traditions', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Fixed planetary speed weights', status: 'deferred', reason: 'Duration and significance are distinct', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Automatic susceptibility percentage', status: 'deferred', reason: 'Requires justified empirical measurement', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Universal transit favourability score', status: 'deferred', reason: 'Conceals functional distinctions', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Numerical transmission coefficients', status: 'deferred', reason: 'Require specific dependency models', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Automatic event-trigger thresholds', status: 'deferred', reason: 'Requires qualification and evaluation', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Universal retrograde interpretation', status: 'deferred', reason: 'Astronomical phases do not establish life outcomes', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Automatic structural signature thresholds', status: 'deferred', reason: 'Requires empirical testing', specSection: 'MasterSpec_§93' },
  { mechanismName: 'Event probability percentages', status: 'deferred', reason: 'Requires empirical calibration', specSection: 'MasterSpec_§93' },
]);

export interface T03TransitEngineResult {
  schemaVersion: typeof T01_T04_SCHEMA_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  ephemerisSeries: NormalizedTransitEphemerisSeries;
  transitBodiesAtTarget: NormalizedEphemerisBodySample[];
  contacts: T03TransitContactRecord[];
  retrogradeEpisodes: T03RetrogradeStationEpisode[];
  ashtakavargaBindings: T03AshtakavargaBindingRecord[];
  natalSusceptibilities: T03NatalSusceptibilityProfile[];
  periodAlignments: T03PeriodLordTransitAlignment[];
  deferredMechanisms: readonly T03DeferredMechanismSpec[];
  compositeTransitScoreAuthorized: false;
  limitations: string[];
}

// ============================================================================
// 5. T04 Three-Valued Activation & Residual Pathways Contracts
// ============================================================================

export type ThreeValuedQualificationValue = 'true' | 'false' | 'unknown';

export type QualificationExpression =
  | { op: 'predicate'; prerequisiteRef: string }
  | { op: 'and' | 'or'; operands: QualificationExpression[] }
  | { op: 'not'; operand: QualificationExpression };

export type T04PrerequisiteFamilyCode =
  | 'AP01_natal_k08_deliverability'
  | 'AP02_r01_rule_eligibility'
  | 'AP03_period_lord_authority'
  | 'AP04_transit_geometric_contact'
  | 'AP05_transit_period_alignment'
  | 'AP06_scc_dependency_clearance'
  | 'AP07_ephemeris_precision_sufficiency'
  | 'AP08_conflict_reconciliation_gate';

export type T04PrerequisiteRole =
  | 'Mandatory'
  | 'Alternative'
  | 'Enabling'
  | 'Reinforcing'
  | 'Limiting'
  | 'Excluding'
  | 'Contextual';

export interface T04PrerequisiteEvaluation {
  prerequisiteRef: string;
  family: T04PrerequisiteFamilyCode;
  role: T04PrerequisiteRole;
  value: ThreeValuedQualificationValue;
  sourceRuleRef: string;
  rationale: string;
}

export type T04ActivationQualificationStatus =
  | 'qualified'
  | 'conditional'
  | 'not_qualified'
  | 'blocked_by_natal_prerequisite'
  | 'indeterminate';

export type T04TemporalInteractionClass =
  | 'IX01_independent_contribution'
  | 'IX02_shared_mechanism_reinforcement'
  | 'IX03_period_transit_lock'
  | 'IX04_supporting_yoga_co_activation'
  | 'IX05_constraining_dosha_friction'
  | 'IX06_bottleneck_gating'
  | 'IX07_scc_cycle_damping'
  | 'IX08_natal_cancellation_preserved'
  | 'IX09_temporal_mitigation_relief'
  | 'IX10_temporal_compensation_route'
  | 'IX11_competing_dual_channel'
  | 'IX12_ephemeris_indeterminacy';

export interface T04TemporalActivationRecord {
  activationId: string;
  subjectRef: string;
  subjectType: 'planet_responsibility' | 'configuration' | 'domain_subfunction' | 'pathway';
  qualificationExpression: QualificationExpression;
  expressionResult: ThreeValuedQualificationValue;
  activationStatus: T04ActivationQualificationStatus;
  blockedNaiveContactOnly: boolean;
  blockedPeriodOwnershipOnly: boolean;
  prerequisites: T04PrerequisiteEvaluation[];
  k08BaselineStatus: DeliverabilityStatus;
  inheritedMechanismRefs: string[];
  periodEvidenceRefs: string[];
  transitEvidenceRefs: string[];
  ruleRefs: string[];
  unresolvedConditions: string[];
  trustCeiling: PropagatedTrustLevel;
}

export interface T04OrderedModificationEntry {
  modificationId: string;
  stage: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  targetRef: string;
  interactionClass: T04TemporalInteractionClass;
  distinctionKind: 'natal_cancellation' | 'temporal_mitigation' | 'temporal_compensation' | 'suppression' | 'bottleneck_gate';
  supportingImpactRefs: string[];
  constrainingImpactRefs: string[];
  ruleRef: string;
  rationale: string;
}

export interface T04TemporalFunctionalExpressionPathway {
  tfepId: string;
  natalPathwayId: string;
  domain: K08DomainId;
  architectureKind: 'serial' | 'parallel' | 'hybrid';
  prerequisiteGateValue: ThreeValuedQualificationValue;
  activationStatus: T04ActivationQualificationStatus;
  supportingActiveRefs: string[];
  constrainingResidualRefs: string[];
  bottleneckLimitingRef: string | null;
  cycleDamped: boolean;
}

export interface T04ConfigurationActivationProfile {
  profileId: string;
  kind: 'YTAP' | 'DTAP';
  configurationEntityId: string;
  name: string;
  k08NatalStatus: DeliverabilityStatus;
  qualificationValue: ThreeValuedQualificationValue;
  activationStatus: T04ActivationQualificationStatus;
  activatingPeriodLords: PlanetaryStateSubjectName[];
  activatingTransitPlanets: PlanetaryStateSubjectName[];
  mitigationOrCancellationKind: 'none' | 'natal_cancellation' | 'temporal_mitigation' | 'temporal_compensation';
  residualConstraints: string[];
  ruleRefs: string[];
}

export interface T04EmergentTemporalStructureRecord {
  structureId: string;
  structureClassCode: `ES${string}`;
  label: string;
  participatingEntityRefs: string[];
  counterfactualVerified: boolean;
  counterfactualNote: string;
  orientation: DeliverabilityOrientation;
}

export interface T04TemporalResidualRecord {
  residualId: string;
  code: `TR${string}`;
  targetRef: string;
  remainingSupportRefs: string[];
  remainingConstraintRefs: string[];
  unresolvedConditions: string[];
  summary: string;
}

export interface T04ActivationEngineResult {
  schemaVersion: typeof T01_T04_SCHEMA_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  k08BaselineChartHash: string;
  k08ImmutabilityVerified: true;
  stageOrderExecuted: readonly [0, 1, 2, 3, 4, 5, 6];
  activationRecords: T04TemporalActivationRecord[];
  activationDependencyGraph: {
    adgId: string;
    nodeCount: number;
    edgeCount: number;
    sccComponentsDetected: string[][];
    cyclicNonAmplificationEnforced: true;
  };
  orderedInteractionsAndModifications: T04OrderedModificationEntry[];
  yogaTemporalProfilesYTAP: T04ConfigurationActivationProfile[];
  doshaTemporalProfilesDTAP: T04ConfigurationActivationProfile[];
  temporalFunctionalPathwaysTFEP: T04TemporalFunctionalExpressionPathway[];
  emergentStructuresES: T04EmergentTemporalStructureRecord[];
  residualRecordsTR: T04TemporalResidualRecord[];
  canonicalUniversalActivationScore: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  r01RulesReferenced: string[];
  r03RulesReferenced: string[];
  r05RulesReferenced: string[];
  r06RulesReferenced: string[];
  limitations: string[];
}
