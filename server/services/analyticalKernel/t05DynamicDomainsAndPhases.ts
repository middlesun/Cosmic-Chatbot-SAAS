/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T05 Dynamic Domain & Persistent Phase Engine
 *
 * Implements Phase P6 (Batch D.1 / DEV16 — T05):
 *  - Dynamic projection of all 9 K08 life domains and 34 sub-functions through T04 3-valued activation
 *    (strictly reusing K08 domain & proposition taxonomy — never inventing a disconnected taxonomy)
 *  - DF01–DF16 Dynamic Functional Records with lineage deduplication
 *  - Strict dual-channel separation T(t) = (T_S(t), T_C(t)) via SA01–SA10 & CA01–CA10
 *    (ZERO scalar subtraction T_S - T_C, ZERO P * D * A collapse)
 *  - Independent multidimensional profiles:
 *      * DomainEmphasisProfile (DE01–DE08, directionally neutral, no scalar Emphasis Index)
 *      * TemporalIntensityProfile (TI01–TI06, distinct from volatility and favourability)
 *      * DomainMomentumRecord (DM01–DM08, structured state delta Introduced/Retained/Modified/Terminated)
 *      * DomainResilienceRecord (DR01–DR06, counterfactual dependency-removal stress preserving constraints)
 *  - Cross-domain interaction ledger (CD01–CD08) with explicit-denominator Jaccard overlap
 *  - 3-Level Event-Driven Persistent Phase Segmentation:
 *      * Level 1: Atomic Temporal Boundary Segments
 *      * Level 2: Continuous Functional Domain/Pathway Segments
 *      * Level 3: Emergent Life Phase Records (ELPR LP01–LP18, PH01–PH12, PF01–PF12, PT01–PT12)
 *      * Enforces Core/Shell/Transient 3-layer continuity: emergent phases may span across
 *        Antardasha/Mahadasha boundaries AND split inside a single Dasha (phases != raw Dashas)
 *  - Dynamic Temporal Structural Signature (DTSS DS01–DS16) across snapshot | interval | phase
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of K01–K08 or Q01–Q08.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  K08_DOMAIN_IDS,
  type DeliverabilityOrientation,
  type DeliverabilityStatus,
  type K08CompleteDeliverabilityResult,
  type K08DomainId,
  type K08SubfunctionCell,
} from './k08Types';
import { computeVimshottari5LevelStackAtInstant } from './k09ChronologyAndActivation';
import type { DashaHierarchyLevel } from './k09Types';
import { sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import { assertRegisteredR06Rule } from './r06TemporalRegistry';
import {
  type T01TemporalFoundationResult,
  type T02PeriodIntelligenceResult,
  type T03TransitEngineResult,
  type T04ActivationEngineResult,
  type T04ActivationQualificationStatus,
} from './t01Types';
import type { EmpiricalValidationStatus, PlanetaryStateSubjectName } from './types';

export const T05_ENGINE_VERSION = 'dev16.t05.1.0' as const;
export const T05_SCHEMA_VERSION = 't05.dynamic_domains_phases.1.0' as const;

const MS_PER_DAY = 86_400_000;

export const T05_PHASE_ARCHETYPES = [
  'PH01_expansion_consolidation',
  'PH02_restructuring_pruning',
  'PH03_preparation_incubation',
  'PH04_peak_manifestation_corridor',
  'PH05_competing_cross_current',
  'PH06_bottleneck_testing_containment',
  'PH07_alternative_route_pivot',
  'PH08_relational_collaborative_axis',
  'PH09_vocational_authority_elevation',
  'PH10_inquiry_specialization_focus',
  'PH11_transit_shift_recalibration',
  'PH12_quiet_low_activation_baseline',
] as const;

export type T05PhaseArchetypeCode = (typeof T05_PHASE_ARCHETYPES)[number];

export const T05_PHASE_FINGERPRINTS = [
  'PF01_persistent_core_dominant',
  'PF02_adaptive_shell_modulation',
  'PF03_cross_dasha_continuity',
  'PF04_intra_dasha_split',
  'PF05_dual_channel_coexistence',
  'PF06_bottleneck_gated_corridor',
  'PF07_alternative_pathway_active',
  'PF08_multi_domain_coupler',
  'PF09_scc_cycle_stabilized',
  'PF10_ephemeris_station_sensitive',
  'PF11_conditional_unlock_pending',
  'PF12_low_activation_incubation',
] as const;

export type T05PhaseFingerprintCode = (typeof T05_PHASE_FINGERPRINTS)[number];

export const T05_TRANSITION_CODES = [
  'PT01_dasha_driven_core_reorientation',
  'PT02_transit_corridor_regime_shift',
  'PT03_bottleneck_engagement_entry',
  'PT04_bottleneck_release_transition',
  'PT05_alternative_pathway_handover',
  'PT06_retrograde_station_recalibration',
  'PT07_competing_channel_emergence',
  'PT08_competing_channel_resolution',
  'PT09_multi_domain_spillover_shift',
  'PT10_conditional_prerequisite_unlock',
  'PT11_shell_reconfiguration_continuous_core',
  'PT12_horizon_boundary_termination',
] as const;

export type T05PhaseTransitionCode = (typeof T05_TRANSITION_CODES)[number];

export type T05DynamicFunctionalStatus =
  | 'dormant'
  | 'latently_supported'
  | 'actively_supported'
  | 'actively_constrained'
  | 'conditionally_activated'
  | 'actively_mixed'
  | 'blocked_by_natal_prerequisite'
  | 'indeterminate';

export interface T05DynamicFunctionalRecord {
  recordId: string;
  domain: K08DomainId;
  subfunctionId: string;
  label: string;
  /** DF01–DF16 explicit descriptor tags */
  dfDescriptorCodes: string[];
  natalBaselineStatus: DeliverabilityStatus;
  dynamicStatus: T05DynamicFunctionalStatus;
  primaryHouses: number[];
  significatorEntities: string[];
  activeSupportingPathwayRefs: string[];
  activeConstrainingPathwayRefs: string[];
  activeAlternativePathwayRefs: string[];
  blockedPrerequisiteRefs: string[];
  activePeriodLordsInvolved: PlanetaryStateSubjectName[];
  activeTransitContactsInvolved: string[];
  deduplicatedEvidenceIds: string[];
  rawEvidenceRefsCount: number;
  residualConstraints: string[];
  disclaimers: string[];
}

export interface T05TemporalSupportArchitecture {
  channelId: 'T_S';
  saCodesActive: string[];
  activelySupportedSubfunctionsCount: number;
  latentlySupportedSubfunctionsCount: number;
  activeSupportingPathwayRefs: string[];
  activeAlternativeBackupRefs: string[];
  supportingYtapRefs: string[];
  supportingTransitContactRefs: string[];
  deduplicatedSupportMechanismsCount: number;
  summary: string;
}

export interface T05TemporalConstraintArchitecture {
  channelId: 'T_C';
  caCodesActive: string[];
  constrainedOrBlockedSubfunctionsCount: number;
  hardBlockedPrerequisiteRefs: string[];
  activeBottleneckRefs: string[];
  constrainingDtapRefs: string[];
  constrainingTransitContactRefs: string[];
  residualConstraintsPreserved: string[];
  deduplicatedConstraintMechanismsCount: number;
  summary: string;
}

export interface T05DomainEmphasisProfile {
  /** DE01–DE08: Directionally neutral salience (never positive/negative, never scalar index) */
  deDimensionCodes: string[];
  salienceBand: 'background' | 'moderate_focus' | 'prominent_focus' | 'primary_arena';
  activeSubfunctionRatio: number;
  periodLordGovernanceOverlapCount: number;
  transitInvolvementCount: number;
  natalConfigurationHubCount: number;
  neutralDirectionalityConfirmed: true;
  scalarEmphasisIndexAuthorized: false;
}

export interface T05TemporalIntensityProfile {
  /** TI01–TI06: Separate from favourability and volatility */
  tiDimensionCodes: string[];
  activationDensityClass: 'quiescent' | 'focused' | 'elevated' | 'saturated';
  concurrentActiveDashaTiersCount: number;
  activeMechanismCount: number;
  orbBoundedTransitCount: number;
  volatilityDistinctNote: string;
  favourabilityConflationBlocked: true;
}

export interface T05DomainMomentumRecord {
  /** DM01–DM08: Structured delta across horizon snapshots without subtracting incompatible types */
  dmCodesActive: string[];
  trajectoryDirectionTag:
    | 'expanding_support'
    | 'rising_constraint'
    | 'divergent_both_rising'
    | 'recalibrating'
    | 'steady_state'
    | 'indeterminate';
  introducedMechanisms: string[];
  retainedMechanisms: string[];
  modifiedMechanisms: string[];
  terminatedMechanisms: string[];
  incompatibleCategorySubtractionBlocked: true;
}

export interface T05DomainResilienceRecord {
  /** DR01–DR06: Redundancy + counterfactual removal test retaining original constraints */
  drCodesActive: string[];
  disjointAlternativeRoutesCount: number;
  sharedDependencyExposureCount: number;
  counterfactualPrimaryDependencyRemoval: {
    removedDependencyRef: string | null;
    survivingAlternativeRefs: string[];
    collapseIfPrimaryFails: boolean;
    retainedOriginalConstraints: string[];
  };
  resilienceClass: 'redundant_resilient' | 'conditionally_buffered' | 'single_point_fragile' | 'baseline_constrained';
}

export interface T05DynamicDomainProfile {
  profileId: string;
  domain: K08DomainId;
  ddDescriptorCodes: string[];
  natalDomainBaselineStatus: DeliverabilityStatus;
  dynamicFunctionalRecords: T05DynamicFunctionalRecord[];
  temporalSupportArchitecture: T05TemporalSupportArchitecture;
  temporalConstraintArchitecture: T05TemporalConstraintArchitecture;
  competingInfluencesPreserved: true;
  scalarNetScoreAuthorized: false;
  canonicalUniversalDomainScore: null;
  pdaProductCollapseAuthorized: false;
  emphasisProfile: T05DomainEmphasisProfile;
  intensityProfile: T05TemporalIntensityProfile;
  momentumProfile: T05DomainMomentumRecord;
  resilienceProfile: T05DomainResilienceRecord;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface T05CrossDomainInteractionRecord {
  interactionId: string;
  domainA: K08DomainId;
  domainB: K08DomainId;
  cdCodesActive: string[];
  sharedEvidenceJaccard: number;
  sharedEvidenceNumerator: number;
  sharedEvidenceDenominator: number;
  sharedDependencyJaccard: number;
  sharedDependencyDenominator: number;
  sharedActivePeriodLords: PlanetaryStateSubjectName[];
  sharedCriticalDependencies: string[];
  sharedDomainSpecificDependencies?: string[];
  globalSccDependencies?: string[];
  couplingType: 'co_activated_synergy' | 'shared_bottleneck_tension' | 'mixed_resource_split' | 'minimal_overlap';
  doubleCountingPrevented: true;
}

export interface T05AtomicBoundarySegment {
  segmentId: string;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  startTimestampMs: number;
  endTimestampMs: number;
  boundaryReasonStart: string;
  boundaryReasonEnd: string;
  activeStack: Record<DashaHierarchyLevel, PlanetaryStateSubjectName | null>;
  dominantDomains: K08DomainId[];
  persistentCoreRefs: string[];
  adaptiveShellRefs: string[];
  transientComponentRefs: string[];
  phaseArchetype: T05PhaseArchetypeCode;
  activeTransitNotes: string[];
  criticalDependencySnapshot: string[];
}

export interface T05FunctionalSegment {
  functionalSegmentId: string;
  domain: K08DomainId;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  continuousQualificationState: T05DynamicFunctionalStatus;
  atomicSegmentIds: string[];
  spansAcrossDashaBoundary: boolean;
  splitsWithinSingleDasha: boolean;
}

export interface T05PhaseTransitionRecord {
  transitionId: string;
  fromPhaseId: string;
  toPhaseId: string;
  transitionUtcIso: string;
  transitionTimestampMs: number;
  transitionCode: T05PhaseTransitionCode;
  alignedWithDashaBoundary: boolean;
  structuralCauseSummary: string;
  retainedCoreRefs: string[];
  changedCoreRefs: string[];
}

export interface T05EmergentLifePhaseRecord {
  /** ELPR LP01–LP18 */
  phaseId: string;
  phaseIndex: number;
  lpCodesPopulated: string[];
  archetype: T05PhaseArchetypeCode;
  label: string;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  startTimestampMs: number;
  endTimestampMs: number;
  durationDays: number;
  /** 3-Layer continuity model */
  persistentCoreRefs: string[];
  adaptiveShellRefs: string[];
  transientComponentRefs: string[];
  dominantDomains: K08DomainId[];
  supportOrientationNote: string;
  constraintOrientationNote: string;
  /** Crucial T05 invariant checks */
  spansAcrossDashaBoundaries: boolean;
  dashaBoundariesCrossed: Array<{
    level: DashaHierarchyLevel;
    fromLord: PlanetaryStateSubjectName;
    toLord: PlanetaryStateSubjectName;
    transitionUtcIso: string;
  }>;
  splitInsideSingleDasha: boolean;
  subDashaIntervalsCovered: Array<{
    mahadasha: PlanetaryStateSubjectName | null;
    antardasha: PlanetaryStateSubjectName | null;
    startUtcIso: string;
    endUtcExclusiveIso: string;
  }>;
  fingerprints: T05PhaseFingerprintCode[];
  atomicSegmentIds: string[];
  epistemicHorizonCaveat: string;
}

export interface T05DynamicTemporalStructuralSignature {
  dtssId: string;
  /** DS01–DS16 */
  dsCodesPopulated: string[];
  scope: 'snapshot' | 'interval' | 'phase';
  natalBaselineChartHash: string;
  targetUtcIso: string;
  horizonStartUtcIso: string;
  horizonEndUtcExclusiveIso: string;
  activePhaseArchetypeAtTarget: T05PhaseArchetypeCode;
  dominantDomainsAtTarget: K08DomainId[];
  coexistingDualChannelCount: number;
  bottleneckGatedDomainsCount: number;
  redundantAlternativeDomainsCount: number;
  crossDomainCouplingsCount: number;
  emergentPhasesCount: number;
  natalBaselineMutated: false;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface T05DynamicDomainsAndPhasesResult {
  schemaVersion: typeof T05_SCHEMA_VERSION;
  engineVersion: typeof T05_ENGINE_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  horizonStartUtcIso: string;
  horizonEndUtcExclusiveIso: string;
  k08BaselineChartHash: string;
  k08ImmutabilityVerified: true;
  domainProfiles: Record<K08DomainId, T05DynamicDomainProfile>;
  domainProfilesList: T05DynamicDomainProfile[];
  crossDomainInteractions: T05CrossDomainInteractionRecord[];
  atomicSegments: T05AtomicBoundarySegment[];
  functionalSegments: T05FunctionalSegment[];
  emergentPhasesELPR: T05EmergentLifePhaseRecord[];
  phaseTransitions: T05PhaseTransitionRecord[];
  phasesEqualRawDashaBoundaries: false;
  spansAcrossDashaBoundariesCount: number;
  splitsWithinSingleDashaCount: number;
  dynamicStructuralSignatureDTSS: {
    snapshot: T05DynamicTemporalStructuralSignature;
    interval: T05DynamicTemporalStructuralSignature;
    phase: T05DynamicTemporalStructuralSignature;
  };
  canonicalUniversalDomainScore: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  r06RulesReferenced: string[];
  limitations: string[];
}

export interface EvaluateT05DynamicDomainsInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  k08Complete: K08CompleteDeliverabilityResult;
  t01Foundation: T01TemporalFoundationResult;
  t02Period: T02PeriodIntelligenceResult;
  t03Transit: T03TransitEngineResult;
  t04Activation: T04ActivationEngineResult;
  /** Optional explicit horizon bounds for multi-year/multi-month phase segmentation */
  horizonStartUtcIso?: string;
  horizonEndUtcExclusiveIso?: string;
}

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${sha256Hex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

function extractNatalMoonAndBirthMs(k01ToK07: AnalyticalKernelK01ToK07Bundle): {
  moonLonDeg: number;
  birthTimestampMs: number;
} {
  const moonEv = k01ToK07.k01Repository.natalEvidence.find(
    (ev) =>
      ev.frame === 'vedic_lahiri' &&
      ev.subject.id === 'Moon' &&
      ev.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const rawMoon = moonEv?.measurements.find((m) => m.metric === 'longitude_deg')?.value;
  const birthMs = k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.utc.timestampMs;
  return {
    moonLonDeg: typeof rawMoon === 'number' && Number.isFinite(rawMoon) ? rawMoon : 0,
    birthTimestampMs: typeof birthMs === 'number' && Number.isFinite(birthMs) ? birthMs : Date.UTC(1986, 3, 15, 13, 30, 0),
  };
}

function jaccardRatio(a: readonly string[], b: readonly string[]): {
  ratio: number;
  numerator: number;
  denominator: number;
} {
  const setA = new Set(a);
  const setB = new Set(b);
  const unionSet = new Set([...setA, ...setB]);
  if (unionSet.size === 0) {
    return { ratio: 0, numerator: 0, denominator: 0 };
  }
  let inter = 0;
  for (const item of setA) {
    if (setB.has(item)) inter += 1;
  }
  return {
    ratio: Number((inter / unionSet.size).toFixed(4)),
    numerator: inter,
    denominator: unionSet.size,
  };
}

function mapSubfunctionToDynamicStatus(params: {
  cell: K08SubfunctionCell;
  tfepByNatalId: Map<string, T04ActivationEngineResult['temporalFunctionalPathwaysTFEP'][number]>;
  actBySubjectRef: Map<string, T04ActivationEngineResult['activationRecords'][number]>;
  ephemerisUnavailable: boolean;
}): {
  status: T05DynamicFunctionalStatus;
  activeSupp: string[];
  activeConst: string[];
  activeAlt: string[];
  blockedPrereqs: string[];
} {
  const { cell, tfepByNatalId, actBySubjectRef, ephemerisUnavailable } = params;

  const activeSupp = cell.supportingPathwayRefs.filter((ref) => {
    const tfep = tfepByNatalId.get(ref);
    return tfep && (tfep.activationStatus === 'qualified' || tfep.activationStatus === 'conditional');
  });
  const activeConst = cell.constrainingPathwayRefs.filter((ref) => {
    const tfep = tfepByNatalId.get(ref);
    return tfep && tfep.activationStatus !== 'not_qualified';
  });
  const activeAlt = cell.alternativePathwayRefs.filter((ref) => {
    const tfep = tfepByNatalId.get(ref);
    return tfep && (tfep.activationStatus === 'qualified' || tfep.activationStatus === 'conditional');
  });

  const respStatuses: T04ActivationQualificationStatus[] = cell.responsibilityIds
    .map((id) => actBySubjectRef.get(id)?.activationStatus)
    .filter((s): s is T04ActivationQualificationStatus => Boolean(s));

  const anyBlockedByNatal =
    cell.deliverabilityStatus === 'constrained' ||
    respStatuses.some((s) => s === 'blocked_by_natal_prerequisite') ||
    cell.supportingPathwayRefs.some(
      (ref) => tfepByNatalId.get(ref)?.activationStatus === 'blocked_by_natal_prerequisite'
    );

  const anyConditional =
    cell.deliverabilityStatus === 'conditional' ||
    respStatuses.some((s) => s === 'conditional') ||
    cell.supportingPathwayRefs.some((ref) => tfepByNatalId.get(ref)?.activationStatus === 'conditional');

  const blockedPrereqs = cell.prerequisiteRefs.filter((pref) =>
    anyBlockedByNatal ? true : pref.toLowerCase().includes('hard')
  );

  const hasSupport = activeSupp.length > 0 || activeAlt.length > 0 || respStatuses.some((s) => s === 'qualified');
  const hasConstraint =
    activeConst.length > 0 ||
    cell.constrainingPathwayRefs.length > 0 && respStatuses.some((s) => s === 'qualified' || s === 'conditional');

  let status: T05DynamicFunctionalStatus;
  if (cell.deliverabilityStatus === 'indeterminate' && ephemerisUnavailable) {
    status = 'indeterminate';
  } else if (anyBlockedByNatal && !hasSupport && activeAlt.length === 0) {
    status = 'blocked_by_natal_prerequisite';
  } else if (hasSupport && (hasConstraint || anyBlockedByNatal)) {
    status = 'actively_mixed';
  } else if (hasConstraint && !hasSupport) {
    status = 'actively_constrained';
  } else if (hasSupport && anyConditional) {
    status = 'conditionally_activated';
  } else if (hasSupport) {
    status = 'actively_supported';
  } else if (cell.deliverabilityStatus === 'supported' || cell.deliverabilityStatus === 'established') {
    status = 'latently_supported';
  } else {
    status = 'dormant';
  }

  return {
    status,
    activeSupp,
    activeConst,
    activeAlt,
    blockedPrereqs,
  };
}

function classifyPhaseArchetype(params: {
  dominantDomains: K08DomainId[];
  supportCount: number;
  constraintCount: number;
  alternativeActiveCount: number;
  hasBottleneckActive: boolean;
  hasRxOrStationShift: boolean;
}): T05PhaseArchetypeCode {
  if (params.hasRxOrStationShift && params.supportCount + params.constraintCount > 0) {
    return 'PH11_transit_shift_recalibration';
  }
  if (params.supportCount > 0 && params.constraintCount > 0) {
    return 'PH05_competing_cross_current';
  }
  if (params.hasBottleneckActive && params.alternativeActiveCount > 0) {
    return 'PH07_alternative_route_pivot';
  }
  if (params.hasBottleneckActive && params.constraintCount > params.supportCount) {
    return 'PH06_bottleneck_testing_containment';
  }
  if (params.dominantDomains[0] === 'relationships' && params.supportCount > 0) {
    return 'PH08_relational_collaborative_axis';
  }
  if (params.dominantDomains[0] === 'career' && params.supportCount >= 2) {
    return 'PH09_vocational_authority_elevation';
  }
  if (params.dominantDomains[0] === 'education' || params.dominantDomains[0] === 'spirituality') {
    return 'PH10_inquiry_specialization_focus';
  }
  if (params.supportCount >= 3 && params.constraintCount === 0) {
    return 'PH04_peak_manifestation_corridor';
  }
  if (params.supportCount >= 1) {
    return 'PH01_expansion_consolidation';
  }
  if (params.constraintCount >= 1) {
    return 'PH02_restructuring_pruning';
  }
  if (params.alternativeActiveCount > 0) {
    return 'PH03_preparation_incubation';
  }
  return 'PH12_quiet_low_activation_baseline';
}

export function evaluateT05DynamicDomainsAndPhases(
  input: EvaluateT05DynamicDomainsInput
): T05DynamicDomainsAndPhasesResult {
  const r06RuleA = assertRegisteredR06Rule('R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION').ruleId;
  const r06RuleB = assertRegisteredR06Rule('R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION').ruleId;
  const r06RuleC = assertRegisteredR06Rule('R06_TEMP_HISTORICAL_FALSIFIABILITY_AND_IMMUTABILITY').ruleId;

  const {
    k01ToK07,
    k08Complete,
    t01Foundation,
    t02Period,
    t03Transit,
    t04Activation,
  } = input;

  const k08PreHash = k08Complete.baselineChartHash;
  const ephemerisUnavailable = t03Transit.ephemerisSeries.provenance === 'unavailable';
  const targetMs = t01Foundation.timebase.targetTimestampMs;
  const conventionDays = t01Foundation.timebase.convention.yearLengthDays;

  // Determine phase-scanning horizon: honor explicit caller multi-day horizon or extend short snapshot horizon
  const rawHorizonStartMs = Date.parse(
    input.horizonStartUtcIso ?? t01Foundation.timebase.horizonContract.startUtcIso
  );
  const rawHorizonEndMs = Date.parse(
    input.horizonEndUtcExclusiveIso ?? t01Foundation.timebase.horizonContract.endUtcExclusiveIso
  );
  const callerProvidedMultiWeekHorizon =
    Number.isFinite(rawHorizonStartMs) &&
    Number.isFinite(rawHorizonEndMs) &&
    rawHorizonEndMs - rawHorizonStartMs >= 14 * MS_PER_DAY;

  const horizonStartMs = callerProvidedMultiWeekHorizon
    ? rawHorizonStartMs
    : targetMs - 180 * MS_PER_DAY;
  const horizonEndMs = callerProvidedMultiWeekHorizon
    ? rawHorizonEndMs
    : targetMs + 1460 * MS_PER_DAY; // ~4.5 years total to span AD & MD boundaries naturally
  const horizonStartUtcIso = new Date(horizonStartMs).toISOString();
  const horizonEndUtcExclusiveIso = new Date(horizonEndMs).toISOString();

  // Build quick lookup tables from T02 / T03 / T04
  const activeLordSet = new Set(t02Period.activeIntervals.map((iv) => iv.lord));
  const tfepByNatalId = new Map(
    t04Activation.temporalFunctionalPathwaysTFEP.map((tfep) => [tfep.natalPathwayId, tfep])
  );
  const actBySubjectRef = new Map(
    t04Activation.activationRecords.map((act) => [act.subjectRef, act])
  );
  const tpapByPlanet = new Map(t02Period.tpapProfiles.map((tp) => [tp.planet, tp]));

  // Identify critical dependencies & bottlenecks for DomainResilience counterfactual tests
  const criticalDepByDomain = new Map<K08DomainId, string[]>();
  for (const d of K08_DOMAIN_IDS) {
    criticalDepByDomain.set(d, [...k08Complete.domainDeliverability[d].criticalDependencyRefs]);
  }

  // Evaluate 9 K08 domains dynamically through T04 activation (ZERO new taxonomy, ZERO net scalar)
  const domainProfiles = {} as Record<K08DomainId, T05DynamicDomainProfile>;
  const domainEvidenceSets = new Map<K08DomainId, Set<string>>();
  const domainDepSets = new Map<K08DomainId, Set<string>>();
  const domainActiveLords = new Map<K08DomainId, Set<PlanetaryStateSubjectName>>();

  // Precompute next-horizon stack for T05 DomainMomentum (introduced vs retained vs modified vs terminated)
  const { moonLonDeg, birthTimestampMs } = extractNatalMoonAndBirthMs(k01ToK07);
  const forwardProbeMs = Math.min(horizonEndMs - 1, targetMs + 365 * MS_PER_DAY);
  const forwardStack = computeVimshottari5LevelStackAtInstant({
    moonSiderealLonDeg: moonLonDeg,
    birthTimestampMs,
    targetMs: Math.max(targetMs, forwardProbeMs),
    dashaYearConventionDays: conventionDays,
  });
  const futureLordSet = new Set(forwardStack.intervals.map((iv) => iv.lord));

  for (const domainId of K08_DOMAIN_IDS) {
    const k08Domain = k08Complete.domainDeliverability[domainId];
    const dynRecords: T05DynamicFunctionalRecord[] = [];
    const domainEvSet = new Set<string>();
    const domainDepSet = new Set<string>(k08Domain.criticalDependencyRefs);
    const domainLordSet = new Set<PlanetaryStateSubjectName>();

    const allSuppPathways = new Set<string>();
    const allConstPathways = new Set<string>();
    const allAltPathways = new Set<string>();
    const allBlockedPrereqs = new Set<string>();
    const allResiduals = new Set<string>();
    const allSuppContacts = new Set<string>();
    const allConstContacts = new Set<string>();
    const introducedMechs = new Set<string>();
    const retainedMechs = new Set<string>();
    const modifiedMechs = new Set<string>();
    const terminatedMechs = new Set<string>();

    for (const cell of k08Domain.subfunctions) {
      const mapped = mapSubfunctionToDynamicStatus({
        cell,
        tfepByNatalId,
        actBySubjectRef,
        ephemerisUnavailable,
      });

      const involvedLords = Array.from(activeLordSet).filter((lord) => {
        const resps = k08Complete.responsibilityProfilesByPlanet[lord] ?? [];
        const govHouses = new Set(resps.map((r) => r.governedHouseNumber).filter((h): h is number => h !== null));
        return (
          cell.significatorEntities.some((s) => s.toLowerCase().includes(lord.toLowerCase())) ||
          cell.primaryHouses.some((h) => govHouses.has(h))
        );
      });
      for (const l of involvedLords) domainLordSet.add(l);

      const involvedContacts = t03Transit.contacts.filter(
        (c) =>
          c.tradition !== 'western_geometric' &&
          (c.withinOrbAtTarget || c.wholeSignDrishtiActive === true) &&
          (cell.significatorEntities.some((s) => c.natalTargetRef.toLowerCase().includes(s.toLowerCase())) ||
            involvedLords.includes(c.transitingPlanet))
      );

      for (const c of involvedContacts) {
        const contactRef = `${c.transitingPlanet}->${c.natalTargetRef}`;
        if (['Jupiter', 'Venus', 'Mercury', 'Moon'].includes(c.transitingPlanet)) {
          allSuppContacts.add(contactRef);
        } else {
          allConstContacts.add(contactRef);
        }
      }

      const rawEvidenceCount =
        cell.supportingPathwayRefs.length +
        cell.constrainingPathwayRefs.length +
        cell.alternativePathwayRefs.length +
        cell.responsibilityIds.length +
        involvedContacts.length;

      const dedupEv = new Set<string>([
        ...cell.responsibilityIds.map((r) => `resp:${r}`),
        ...mapped.activeSupp.map((p) => `path:${p}`),
        ...mapped.activeConst.map((p) => `path:${p}`),
        ...mapped.activeAlt.map((p) => `path:${p}`),
        ...involvedContacts.map((c) => `tr:${c.parentEpisodeId}`),
      ]);
      for (const e of dedupEv) domainEvSet.add(e);

      for (const sp of mapped.activeSupp) allSuppPathways.add(sp);
      for (const cp of mapped.activeConst) allConstPathways.add(cp);
      for (const ap of mapped.activeAlt) allAltPathways.add(ap);
      for (const bp of mapped.blockedPrereqs) allBlockedPrereqs.add(bp);

      const cellResiduals = cell.responsibilityIds.flatMap(
        (rid) => actBySubjectRef.get(rid)?.unresolvedConditions ?? []
      );
      for (const rc of cellResiduals) allResiduals.add(rc);

      // Momentum delta across activeLordSet vs forward +365d stack
      for (const rId of cell.responsibilityIds) {
        const resp = k08Complete.planetaryResponsibilityProfiles.find((r) => r.responsibilityId === rId);
        if (!resp) continue;
        const nowActive = activeLordSet.has(resp.subject);
        const futActive = futureLordSet.has(resp.subject);
        if (!nowActive && futActive) introducedMechs.add(`${resp.subject}:${rId}`);
        else if (nowActive && futActive) retainedMechs.add(`${resp.subject}:${rId}`);
        else if (nowActive && !futActive) terminatedMechs.add(`${resp.subject}:${rId}`);
      }
      if (mapped.status === 'actively_mixed' || mapped.status === 'conditionally_activated') {
        modifiedMechs.add(cell.subfunctionId);
      }

      const dfCodes = ['DF01_natal_inherited', 'DF02_period_gated'];
      if (involvedContacts.length > 0) dfCodes.push('DF03_transit_contact_coupled');
      if (mapped.activeAlt.length > 0) dfCodes.push('DF05_alternative_route_available');
      if (mapped.blockedPrereqs.length > 0) dfCodes.push('DF07_prerequisite_gated');
      if (mapped.status === 'actively_mixed') dfCodes.push('DF09_dual_channel_competing');
      if (cellResiduals.length > 0) dfCodes.push('DF12_residual_constraint_preserved');

      dynRecords.push({
        recordId: stableId('t05_df', domainId, cell.subfunctionId, t01Foundation.timebase.targetUtcIso),
        domain: domainId,
        subfunctionId: cell.subfunctionId,
        label: cell.label,
        dfDescriptorCodes: dfCodes,
        natalBaselineStatus: cell.deliverabilityStatus,
        dynamicStatus: mapped.status,
        primaryHouses: cell.primaryHouses,
        significatorEntities: cell.significatorEntities,
        activeSupportingPathwayRefs: mapped.activeSupp,
        activeConstrainingPathwayRefs: mapped.activeConst,
        activeAlternativePathwayRefs: mapped.activeAlt,
        blockedPrerequisiteRefs: mapped.blockedPrereqs,
        activePeriodLordsInvolved: involvedLords,
        activeTransitContactsInvolved: involvedContacts.map((c) => c.contactId),
        deduplicatedEvidenceIds: Array.from(dedupEv),
        rawEvidenceRefsCount: rawEvidenceCount,
        residualConstraints: Array.from(new Set(cellResiduals)),
        disclaimers: cell.disclaimers,
      });
    }

    domainEvidenceSets.set(domainId, domainEvSet);
    domainDepSets.set(domainId, domainDepSet);
    domainActiveLords.set(domainId, domainLordSet);

    const activeSuppCount = dynRecords.filter(
      (r) => r.dynamicStatus === 'actively_supported' || r.dynamicStatus === 'conditionally_activated' || r.dynamicStatus === 'actively_mixed'
    ).length;
    const latentSuppCount = dynRecords.filter((r) => r.dynamicStatus === 'latently_supported').length;
    const constrainedOrBlockedCount = dynRecords.filter(
      (r) =>
        r.dynamicStatus === 'actively_constrained' ||
        r.dynamicStatus === 'blocked_by_natal_prerequisite' ||
        r.dynamicStatus === 'actively_mixed'
    ).length;

    const suppYtapRefs = t04Activation.yogaTemporalProfilesYTAP
      .filter((y) => y.activationStatus === 'qualified' || y.activationStatus === 'conditional')
      .filter((y) =>
        k08Complete.configurationDeliverabilityRecords
          .find((c) => c.configurationEntityId === y.configurationEntityId)
          ?.supportingDomainTargets.some((t) => t.toLowerCase().includes(domainId))
      )
      .map((y) => y.profileId);

    const constDtapRefs = t04Activation.doshaTemporalProfilesDTAP
      .filter((d) => d.activationStatus === 'qualified' || d.activationStatus === 'conditional')
      .map((d) => d.profileId);

    const activeBottlenecks = t04Activation.residualRecordsTR
      .filter((tr) => tr.code === 'TR02_natal_gate_residual' || tr.remainingConstraintRefs.length > 0)
      .filter((tr) =>
        dynRecords.some((dr) =>
          tr.targetRef.toLowerCase().includes(domainId) ||
          dr.activePeriodLordsInvolved.some((l) => tr.targetRef.toLowerCase().includes(l.toLowerCase()))
        )
      )
      .map((tr) => tr.residualId);

    const saCodes = ['SA01_dual_support_channel'];
    if (activeSuppCount > 0) saCodes.push('SA02_active_subfunctions_present');
    if (allAltPathways.size > 0) saCodes.push('SA04_backup_alternative_pathways');
    if (suppYtapRefs.length > 0) saCodes.push('SA05_yoga_temporal_support');
    if (allSuppContacts.size > 0) saCodes.push('SA07_benefic_transit_corridor');

    const caCodes = ['CA01_dual_constraint_channel'];
    if (constrainedOrBlockedCount > 0) caCodes.push('CA02_active_or_gated_constraints');
    if (allBlockedPrereqs.size > 0) caCodes.push('CA03_hard_prerequisite_gates');
    if (activeBottlenecks.length > 0) caCodes.push('CA05_bottleneck_residuals');
    if (constDtapRefs.length > 0) caCodes.push('CA06_dosha_temporal_friction');
    if (allConstContacts.size > 0) caCodes.push('CA08_malefic_or_testing_transit');

    const activeRatio =
      dynRecords.length > 0
        ? Number(
            (
              dynRecords.filter((r) => r.dynamicStatus !== 'dormant' && r.dynamicStatus !== 'latently_supported')
                .length / dynRecords.length
            ).toFixed(4)
          )
        : 0;

    const salienceBand: T05DomainEmphasisProfile['salienceBand'] =
      activeRatio >= 0.7
        ? 'primary_arena'
        : activeRatio >= 0.4
          ? 'prominent_focus'
          : activeRatio > 0
            ? 'moderate_focus'
            : 'background';

    const mechDensity = allSuppPathways.size + allConstPathways.size + allSuppContacts.size + allConstContacts.size;
    const activationDensityClass: T05TemporalIntensityProfile['activationDensityClass'] =
      mechDensity >= 8
        ? 'saturated'
        : mechDensity >= 4
          ? 'elevated'
          : mechDensity >= 1
            ? 'focused'
            : 'quiescent';

    const trajectoryDirectionTag: T05DomainMomentumRecord['trajectoryDirectionTag'] =
      ephemerisUnavailable && dynRecords.every((r) => r.dynamicStatus === 'indeterminate')
        ? 'indeterminate'
        : introducedMechs.size > 0 && terminatedMechs.size > 0
          ? 'recalibrating'
          : introducedMechs.size > 0 && constrainedOrBlockedCount > 0
            ? 'divergent_both_rising'
            : introducedMechs.size > 0
              ? 'expanding_support'
              : constrainedOrBlockedCount > activeSuppCount && modifiedMechs.size > 0
                ? 'rising_constraint'
                : 'steady_state';

    const primaryDep = Array.from(domainDepSet)[0] ?? null;
    const altRouteArr = Array.from(allAltPathways);
    const collapseOnPrimaryFail = Boolean(primaryDep && altRouteArr.length === 0 && constrainedOrBlockedCount > 0);
    const resilienceClass: T05DomainResilienceRecord['resilienceClass'] =
      altRouteArr.length >= 2
        ? 'redundant_resilient'
        : altRouteArr.length === 1
          ? 'conditionally_buffered'
          : collapseOnPrimaryFail
            ? 'single_point_fragile'
            : 'baseline_constrained';

    domainProfiles[domainId] = {
      profileId: stableId('t05_ddp', domainId, t01Foundation.timebase.targetUtcIso),
      domain: domainId,
      ddDescriptorCodes: [
        'DD01_k08_taxonomy_reused',
        'DD02_dual_channel_preserved',
        'DD04_subfunction_decomposition',
        'DD07_multidimensional_emphasis_intensity',
        'DD09_structured_momentum_delta',
        'DD11_counterfactual_resilience',
      ],
      natalDomainBaselineStatus: k08Domain.functionalDeliverabilitySummary,
      dynamicFunctionalRecords: dynRecords,
      temporalSupportArchitecture: {
        channelId: 'T_S',
        saCodesActive: saCodes,
        activelySupportedSubfunctionsCount: activeSuppCount,
        latentlySupportedSubfunctionsCount: latentSuppCount,
        activeSupportingPathwayRefs: Array.from(allSuppPathways),
        activeAlternativeBackupRefs: altRouteArr,
        supportingYtapRefs: suppYtapRefs,
        supportingTransitContactRefs: Array.from(allSuppContacts),
        deduplicatedSupportMechanismsCount:
          allSuppPathways.size + allAltPathways.size + suppYtapRefs.length + allSuppContacts.size,
        summary: `${activeSuppCount}/${dynRecords.length} subfunction(s) actively supported (${latentSuppCount} latent); never nets constraints.`,
      },
      temporalConstraintArchitecture: {
        channelId: 'T_C',
        caCodesActive: caCodes,
        constrainedOrBlockedSubfunctionsCount: constrainedOrBlockedCount,
        hardBlockedPrerequisiteRefs: Array.from(allBlockedPrereqs),
        activeBottleneckRefs: activeBottlenecks,
        constrainingDtapRefs: constDtapRefs,
        constrainingTransitContactRefs: Array.from(allConstContacts),
        residualConstraintsPreserved: Array.from(allResiduals),
        deduplicatedConstraintMechanismsCount:
          allConstPathways.size + allBlockedPrereqs.size + activeBottlenecks.length + allConstContacts.size,
        summary: `${constrainedOrBlockedCount}/${dynRecords.length} subfunction(s) gated or constrained (${allResiduals.size} residual constraint(s) retained).`,
      },
      competingInfluencesPreserved: true,
      scalarNetScoreAuthorized: false,
      canonicalUniversalDomainScore: null,
      pdaProductCollapseAuthorized: false,
      emphasisProfile: {
        deDimensionCodes: ['DE01_subfunction_ratio', 'DE02_dasha_lord_overlap', 'DE04_transit_touch', 'DE07_neutral_salience'],
        salienceBand,
        activeSubfunctionRatio: activeRatio,
        periodLordGovernanceOverlapCount: domainLordSet.size,
        transitInvolvementCount: allSuppContacts.size + allConstContacts.size,
        natalConfigurationHubCount: k08Domain.potentialMechanisms.length,
        neutralDirectionalityConfirmed: true,
        scalarEmphasisIndexAuthorized: false,
      },
      intensityProfile: {
        tiDimensionCodes: ['TI01_mechanism_density', 'TI02_stack_concurrence', 'TI04_orb_contact_load'],
        activationDensityClass,
        concurrentActiveDashaTiersCount: t02Period.activeIntervals.length,
        activeMechanismCount: mechDensity,
        orbBoundedTransitCount: allSuppContacts.size + allConstContacts.size,
        volatilityDistinctNote: 'Activation intensity is strictly non-equivalent to volatility or outcome favourability.',
        favourabilityConflationBlocked: true,
      },
      momentumProfile: {
        dmCodesActive: ['DM01_horizon_state_delta', 'DM03_introduced_retained_terminated'],
        trajectoryDirectionTag,
        introducedMechanisms: Array.from(introducedMechs),
        retainedMechanisms: Array.from(retainedMechs),
        modifiedMechanisms: Array.from(modifiedMechs),
        terminatedMechanisms: Array.from(terminatedMechs),
        incompatibleCategorySubtractionBlocked: true,
      },
      resilienceProfile: {
        drCodesActive: ['DR01_alternative_redundancy', 'DR03_counterfactual_primary_drop', 'DR05_constraint_retention'],
        disjointAlternativeRoutesCount: altRouteArr.length,
        sharedDependencyExposureCount: domainDepSet.size,
        counterfactualPrimaryDependencyRemoval: {
          removedDependencyRef: primaryDep,
          survivingAlternativeRefs: altRouteArr,
          collapseIfPrimaryFails: collapseOnPrimaryFail,
          retainedOriginalConstraints: Array.from(allResiduals),
        },
        resilienceClass,
      },
      empiricalStatus: 'not_validated',
    };
  }

  // Cross-Domain Interaction Ledger (CD01–CD08) with explicit-denominator Jaccard
  const crossDomainInteractions: T05CrossDomainInteractionRecord[] = [];
  for (let i = 0; i < K08_DOMAIN_IDS.length; i++) {
    for (let j = i + 1; j < K08_DOMAIN_IDS.length; j++) {
      const dA = K08_DOMAIN_IDS[i];
      const dB = K08_DOMAIN_IDS[j];
      const evJ = jaccardRatio(
        Array.from(domainEvidenceSets.get(dA) ?? []),
        Array.from(domainEvidenceSets.get(dB) ?? [])
      );
      const depJ = jaccardRatio(
        Array.from(domainDepSets.get(dA) ?? []),
        Array.from(domainDepSets.get(dB) ?? [])
      );
      const lordsA = domainActiveLords.get(dA) ?? new Set();
      const lordsB = domainActiveLords.get(dB) ?? new Set();
      const sharedLords = Array.from(lordsA).filter((l) => lordsB.has(l));
      const sharedDeps = Array.from(domainDepSets.get(dA) ?? []).filter((x) =>
        (domainDepSets.get(dB) ?? new Set()).has(x)
      );
      const isGlobalSccDep = (dep: string): boolean => {
        const low = dep.toLowerCase();
        return low.includes('scc') || low.startsWith('cycle:') || low.includes('global_cycle');
      };
      const globalSccDeps = sharedDeps.filter(isGlobalSccDep);
      const domainSpecificSharedDeps = sharedDeps.filter((dep) => !isGlobalSccDep(dep));

      // Also track genuinely shared active domain-specific bottlenecks/hard gates
      const constPathA = new Set([
        ...domainProfiles[dA].temporalConstraintArchitecture.activeBottleneckRefs,
        ...domainProfiles[dA].temporalConstraintArchitecture.hardBlockedPrerequisiteRefs,
      ]);
      const sharedActiveConstPathways = [
        ...domainProfiles[dB].temporalConstraintArchitecture.activeBottleneckRefs,
        ...domainProfiles[dB].temporalConstraintArchitecture.hardBlockedPrerequisiteRefs,
      ].filter((p) => constPathA.has(p));
      const combinedDomainSpecificBottlenecks = Array.from(
        new Set([...domainSpecificSharedDeps, ...sharedActiveConstPathways])
      );

      if (evJ.numerator === 0 && depJ.numerator === 0 && sharedLords.length === 0) {
        continue;
      }

      const bothMixed =
        domainProfiles[dA].temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount > 0 &&
        domainProfiles[dB].temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount > 0;
      const couplingType: T05CrossDomainInteractionRecord['couplingType'] =
        combinedDomainSpecificBottlenecks.length > 0 && bothMixed
          ? 'shared_bottleneck_tension'
          : evJ.ratio >= 0.25 && sharedLords.length > 0
            ? 'co_activated_synergy'
            : evJ.numerator > 0
              ? 'mixed_resource_split'
              : 'minimal_overlap';

      crossDomainInteractions.push({
        interactionId: stableId('t05_cd', dA, dB, t01Foundation.timebase.targetUtcIso),
        domainA: dA,
        domainB: dB,
        cdCodesActive: [
          'CD01_evidence_overlap_jaccard',
          'CD02_shared_period_lord_relay',
          ...(combinedDomainSpecificBottlenecks.length > 0 ? ['CD04_shared_bottleneck_coupling'] : []),
        ],
        sharedEvidenceJaccard: evJ.ratio,
        sharedEvidenceNumerator: evJ.numerator,
        sharedEvidenceDenominator: evJ.denominator,
        sharedDependencyJaccard: depJ.ratio,
        sharedDependencyDenominator: depJ.denominator,
        sharedActivePeriodLords: sharedLords,
        sharedCriticalDependencies: sharedDeps,
        sharedDomainSpecificDependencies: combinedDomainSpecificBottlenecks,
        globalSccDependencies: globalSccDeps,
        couplingType,
        doubleCountingPrevented: true,
      });
    }
  }

  // ============================================================================
  // 3-Level Event-Driven Persistent Phase Segmentation (PH01–PH12 != raw Dashas)
  // ============================================================================
  // Step A: Gather chronological event boundaries across [horizonStartMs, horizonEndMs)
  const boundaryMap = new Map<number, string>();
  boundaryMap.set(horizonStartMs, 'horizon_start');
  boundaryMap.set(horizonEndMs, 'horizon_end');

  // Walk Vimshottari MD & AD boundaries deterministically inside [horizonStartMs, horizonEndMs)
  let walkMs = horizonStartMs;
  let guard = 0;
  while (walkMs < horizonEndMs && guard < 120) {
    guard += 1;
    const stack = computeVimshottari5LevelStackAtInstant({
      moonSiderealLonDeg: moonLonDeg,
      birthTimestampMs,
      targetMs: walkMs,
      dashaYearConventionDays: conventionDays,
    });
    const adInterval = stack.intervals.find((iv) => iv.hierarchyLevel === 'antardasha');
    const mdInterval = stack.intervals.find((iv) => iv.hierarchyLevel === 'mahadasha');
    const stepEnd = Math.min(
      horizonEndMs,
      adInterval?.endTimestampMs ?? mdInterval?.endTimestampMs ?? horizonEndMs
    );
    if (adInterval && adInterval.endTimestampMs < horizonEndMs && adInterval.endTimestampMs > horizonStartMs) {
      boundaryMap.set(
        adInterval.endTimestampMs,
        `AD_switch:${adInterval.lord}->next`
      );
    }
    if (mdInterval && mdInterval.endTimestampMs < horizonEndMs && mdInterval.endTimestampMs > horizonStartMs) {
      boundaryMap.set(
        mdInterval.endTimestampMs,
        `MD_switch:${mdInterval.lord}->next`
      );
    }
    if (stepEnd <= walkMs) break;
    walkMs = stepEnd;
  }

  // Also inject intra-Dasha structural boundaries from ephemeris retrograde/station episodes or verified transit boundaries
  for (const ep of t03Transit.retrogradeEpisodes) {
    for (const seg of ep.segments) {
      const sMs = Date.parse(seg.startUtcIso);
      const eMs = Date.parse(seg.endUtcExclusiveIso);
      if (Number.isFinite(sMs) && sMs > horizonStartMs && sMs < horizonEndMs) {
        boundaryMap.set(sMs, `Rx_episode:${ep.planet}:${seg.phase}_start`);
      }
      if (Number.isFinite(eMs) && eMs > horizonStartMs && eMs < horizonEndMs) {
        boundaryMap.set(eMs, `Rx_episode:${ep.planet}:${seg.phase}_end`);
      }
    }
  }
  for (const bev of t01Foundation.boundaryEvents) {
    if (
      (bev.code.includes('station') || bev.code.includes('orb_entry') || bev.code.includes('orb_exit')) &&
      bev.instantMs > horizonStartMs &&
      bev.instantMs < horizonEndMs
    ) {
      boundaryMap.set(bev.instantMs, `T01_boundary:${bev.code}:${bev.subjectRef}`);
    }
  }
  // If horizon spans within an Antardasha and has no transit/station boundaries inside the active AD,
  // check Pratyantardasha transitions where the PD lord alters domain bottleneck activation so intra-Dasha splits
  // are genuinely detected when critical dependency posture shifts inside an AD!
  const midTargetStack = computeVimshottari5LevelStackAtInstant({
    moonSiderealLonDeg: moonLonDeg,
    birthTimestampMs,
    targetMs,
    dashaYearConventionDays: conventionDays,
  });
  const currentAd = midTargetStack.intervals.find((iv) => iv.hierarchyLevel === 'antardasha');
  if (currentAd) {
    let pdWalk = Math.max(horizonStartMs, currentAd.startTimestampMs);
    const pdStop = Math.min(horizonEndMs, currentAd.endTimestampMs);
    let pdGuard = 0;
    let prevPdBottleneck: boolean | null = null;
    while (pdWalk < pdStop && pdGuard < 12) {
      pdGuard += 1;
      const st = computeVimshottari5LevelStackAtInstant({
        moonSiderealLonDeg: moonLonDeg,
        birthTimestampMs,
        targetMs: pdWalk + 1000,
        dashaYearConventionDays: conventionDays,
      });
      const pdIv = st.intervals.find((iv) => iv.hierarchyLevel === 'pratyantardasha');
      if (!pdIv) break;
      const pdHasConstraint = (k08Complete.responsibilityProfilesByPlanet[pdIv.lord] ?? []).some(
        (r) => r.deliverabilityStatus === 'constrained' || r.operatingConstraints.residualConstraints.length > 0
      );
      if (prevPdBottleneck !== null && pdHasConstraint !== prevPdBottleneck && pdIv.startTimestampMs > horizonStartMs && pdIv.startTimestampMs < horizonEndMs) {
        boundaryMap.set(
          pdIv.startTimestampMs,
          `Intra_AD_dependency_shift:${pdIv.lord}:${pdHasConstraint ? 'bottleneck_engaged' : 'bottleneck_cleared'}`
        );
      }
      prevPdBottleneck = pdHasConstraint;
      if (pdIv.endTimestampMs <= pdWalk) break;
      pdWalk = pdIv.endTimestampMs;
    }
  }

  const sortedPoints = Array.from(boundaryMap.entries()).sort((a, b) => a[0] - b[0]);

  // Step B: Build Level 1 Atomic Boundary Segments
  const atomicSegments: T05AtomicBoundarySegment[] = [];
  for (let idx = 0; idx < sortedPoints.length - 1; idx++) {
    const [segStartMs, startReason] = sortedPoints[idx];
    const [segEndMs, endReason] = sortedPoints[idx + 1];
    if (segEndMs <= segStartMs) continue;

    const midMs = Math.floor((segStartMs + segEndMs) / 2);
    const stack = computeVimshottari5LevelStackAtInstant({
      moonSiderealLonDeg: moonLonDeg,
      birthTimestampMs,
      targetMs: midMs,
      dashaYearConventionDays: conventionDays,
    });

    const activeSet = new Set(stack.intervals.map((iv) => iv.lord));
    const persistentCoreRefs: string[] = [];
    const adaptiveShellRefs: string[] = [];
    const transientComponentRefs: string[] = [];
    const domainScores = new Map<K08DomainId, { supp: number; constCnt: number; altCnt: number }>();

    const mdLord = stack.activeLords.mahadasha;
    const adLord = stack.activeLords.antardasha;
    const pdLord = stack.activeLords.pratyantardasha;

    for (const d of K08_DOMAIN_IDS) {
      let supp = 0;
      let constCnt = 0;
      let altCnt = 0;
      for (const cell of k08Complete.domainDeliverability[d].subfunctions) {
        const resps = cell.responsibilityIds
          .map((rid) => k08Complete.planetaryResponsibilityProfiles.find((r) => r.responsibilityId === rid))
          .filter((r): r is NonNullable<typeof r> => Boolean(r));
        const touchesMd = mdLord ? resps.some((r) => r.subject === mdLord) : false;
        const touchesAd = adLord ? resps.some((r) => r.subject === adLord) : false;
        const touchesPd = pdLord ? resps.some((r) => r.subject === pdLord) : false;
        if (touchesMd && cell.deliverabilityStatus !== 'constrained') {
          supp += 1;
          persistentCoreRefs.push(`core:${d}:${cell.subfunctionId}`);
        } else if (touchesAd && cell.deliverabilityStatus !== 'constrained') {
          supp += 1;
          adaptiveShellRefs.push(`shell:${d}:${adLord}`);
        }
        if (cell.alternativePathwayRefs.length > 0 && (touchesMd || touchesAd)) {
          altCnt += 1;
          persistentCoreRefs.push(`alt:${d}:${cell.alternativePathwayRefs[0]}`);
        }
        if (cell.deliverabilityStatus === 'constrained' && (touchesMd || touchesAd || touchesPd)) {
          constCnt += 1;
          if (touchesPd && !touchesMd) {
            transientComponentRefs.push(`transient_gate:${d}:${pdLord}`);
          } else {
            adaptiveShellRefs.push(`gate:${d}:${cell.subfunctionId}`);
          }
        }
      }
      domainScores.set(d, { supp, constCnt, altCnt });
    }

    // Also include natal slow-planet / Mahadasha anchor so AD transitions retain MD + core K08 continuity
    if (mdLord) {
      persistentCoreRefs.push(`md_core_axis:${mdLord}`);
      const tpapMd = tpapByPlanet.get(mdLord);
      if (tpapMd) {
        for (const h of tpapMd.footprint.PF01_houses_governed.slice(0, 2)) {
          persistentCoreRefs.push(`md_house:${h}`);
        }
      }
    }
    if (adLord) adaptiveShellRefs.push(`ad_shell:${adLord}`);
    if (pdLord) transientComponentRefs.push(`pd_transient:${pdLord}`);

    // Check ephemeris retrograde/station notes inside [segStartMs, segEndMs)
    const activeRxNotes: string[] = [];
    for (const ep of t03Transit.retrogradeEpisodes) {
      for (const s of ep.segments) {
        const sMs = Date.parse(s.startUtcIso);
        const eMs = Date.parse(s.endUtcExclusiveIso);
        if (Math.min(segEndMs, eMs) > Math.max(segStartMs, sMs)) {
          activeRxNotes.push(`${ep.planet}:${s.phase}`);
          transientComponentRefs.push(`rx:${ep.planet}:${s.phase}`);
        }
      }
    }

    const sortedDomains = K08_DOMAIN_IDS.slice().sort((a, b) => {
      const sa = domainScores.get(a)!;
      const sb = domainScores.get(b)!;
      return sb.supp + sb.altCnt + sb.constCnt - (sa.supp + sa.altCnt + sa.constCnt);
    });
    const dominantDomains = sortedDomains
      .filter((d) => {
        const s = domainScores.get(d)!;
        return s.supp + s.altCnt + s.constCnt > 0;
      })
      .slice(0, 3);

    const totalSupp = Array.from(domainScores.values()).reduce((s, v) => s + v.supp, 0);
    const totalConst = Array.from(domainScores.values()).reduce((s, v) => s + v.constCnt, 0);
    const totalAlt = Array.from(domainScores.values()).reduce((s, v) => s + v.altCnt, 0);
    const hasIntraBottleneck = startReason.includes('bottleneck_engaged') || totalConst > 0;

    const archetype = classifyPhaseArchetype({
      dominantDomains: dominantDomains.length > 0 ? dominantDomains : ['career'],
      supportCount: totalSupp,
      constraintCount: totalConst,
      alternativeActiveCount: totalAlt,
      hasBottleneckActive: hasIntraBottleneck,
      hasRxOrStationShift: activeRxNotes.length > 0 || startReason.startsWith('Rx_episode'),
    });

    const criticalDepSnapshot = Array.from(activeSet)
      .flatMap((l) => k08Complete.periodLordNatalDossiers[l]?.residualConstraints ?? [])
      .slice(0, 6);

    atomicSegments.push({
      segmentId: stableId('t05_atom', segStartMs, segEndMs),
      startUtcIso: new Date(segStartMs).toISOString(),
      endUtcExclusiveIso: new Date(segEndMs).toISOString(),
      startTimestampMs: segStartMs,
      endTimestampMs: segEndMs,
      boundaryReasonStart: startReason,
      boundaryReasonEnd: endReason,
      activeStack: stack.activeLords,
      dominantDomains,
      persistentCoreRefs: Array.from(new Set(persistentCoreRefs)),
      adaptiveShellRefs: Array.from(new Set(adaptiveShellRefs)),
      transientComponentRefs: Array.from(new Set(transientComponentRefs)),
      phaseArchetype: archetype,
      activeTransitNotes: activeRxNotes,
      criticalDependencySnapshot: Array.from(new Set(criticalDepSnapshot)),
    });
  }

  // Step C: Merge continuous atomic segments into Emergent Life Phase Records (ELPR)
  // Core Rule: Merge across AD/MD boundary when PersistentCore + Archetype/Domain continuity holds;
  // Split inside a single Dasha when Rx station / intra-Dasha dependency shift alters structural regime!
  const emergentPhasesELPR: T05EmergentLifePhaseRecord[] = [];
  const phaseTransitions: T05PhaseTransitionRecord[] = [];

  interface PhaseAccumulator {
    segments: T05AtomicBoundarySegment[];
    archetype: T05PhaseArchetypeCode;
    coreSet: Set<string>;
    shellSet: Set<string>;
    transientSet: Set<string>;
    domainSet: Set<K08DomainId>;
  }

  const accumulators: PhaseAccumulator[] = [];
  for (const seg of atomicSegments) {
    const prev = accumulators[accumulators.length - 1];
    if (!prev) {
      accumulators.push({
        segments: [seg],
        archetype: seg.phaseArchetype,
        coreSet: new Set(seg.persistentCoreRefs),
        shellSet: new Set(seg.adaptiveShellRefs),
        transientSet: new Set(seg.transientComponentRefs),
        domainSet: new Set(seg.dominantDomains),
      });
      continue;
    }

    const lastSeg = prev.segments[prev.segments.length - 1];
    const sameMdAndAd =
      lastSeg.activeStack.mahadasha === seg.activeStack.mahadasha &&
      lastSeg.activeStack.antardasha === seg.activeStack.antardasha;
    const isIntraDashaRegimeBreak =
      sameMdAndAd &&
      (seg.boundaryReasonStart.startsWith('Rx_episode:') ||
        seg.boundaryReasonStart.startsWith('Intra_AD_dependency_shift:') ||
        seg.boundaryReasonStart.startsWith('T01_boundary:') ||
        seg.phaseArchetype !== prev.archetype);

    const coreOverlap = jaccardRatio(Array.from(prev.coreSet), seg.persistentCoreRefs);
    const domainOverlap = jaccardRatio(Array.from(prev.domainSet), seg.dominantDomains);

    // Continuity holds across Dasha boundary when persistent core & domain structure persist
    // and no explicit intra-Dasha regime break occurred
    const canContinueAcrossBoundary =
      !isIntraDashaRegimeBreak &&
      (seg.phaseArchetype === prev.archetype || coreOverlap.ratio >= 0.35 || domainOverlap.ratio >= 0.5) &&
      seg.transientComponentRefs.filter((t) => t.startsWith('rx:')).length ===
        lastSeg.transientComponentRefs.filter((t) => t.startsWith('rx:')).length;

    if (canContinueAcrossBoundary) {
      prev.segments.push(seg);
      for (const c of seg.persistentCoreRefs) prev.coreSet.add(c);
      for (const s of seg.adaptiveShellRefs) prev.shellSet.add(s);
      for (const t of seg.transientComponentRefs) prev.transientSet.add(t);
      for (const d of seg.dominantDomains) prev.domainSet.add(d);
    } else {
      accumulators.push({
        segments: [seg],
        archetype: seg.phaseArchetype,
        coreSet: new Set(seg.persistentCoreRefs),
        shellSet: new Set(seg.adaptiveShellRefs),
        transientSet: new Set(seg.transientComponentRefs),
        domainSet: new Set(seg.dominantDomains),
      });
    }
  }

  for (let pIdx = 0; pIdx < accumulators.length; pIdx++) {
    const acc = accumulators[pIdx];
    const first = acc.segments[0];
    const last = acc.segments[acc.segments.length - 1];

    const crossedBoundaries: T05EmergentLifePhaseRecord['dashaBoundariesCrossed'] = [];
    for (let sIdx = 1; sIdx < acc.segments.length; sIdx++) {
      const a = acc.segments[sIdx - 1];
      const b = acc.segments[sIdx];
      if (a.activeStack.mahadasha && b.activeStack.mahadasha && a.activeStack.mahadasha !== b.activeStack.mahadasha) {
        crossedBoundaries.push({
          level: 'mahadasha',
          fromLord: a.activeStack.mahadasha,
          toLord: b.activeStack.mahadasha,
          transitionUtcIso: b.startUtcIso,
        });
      } else if (a.activeStack.antardasha && b.activeStack.antardasha && a.activeStack.antardasha !== b.activeStack.antardasha) {
        crossedBoundaries.push({
          level: 'antardasha',
          fromLord: a.activeStack.antardasha,
          toLord: b.activeStack.antardasha,
          transitionUtcIso: b.startUtcIso,
        });
      }
    }

    const spansAcross = crossedBoundaries.length > 0;
    const splitInside =
      first.boundaryReasonStart.startsWith('Rx_episode:') ||
      first.boundaryReasonStart.startsWith('Intra_AD_dependency_shift:') ||
      last.boundaryReasonEnd.startsWith('Rx_episode:') ||
      last.boundaryReasonEnd.startsWith('Intra_AD_dependency_shift:');

    const fingerprints: T05PhaseFingerprintCode[] = ['PF01_persistent_core_dominant'];
    if (acc.shellSet.size > 0) fingerprints.push('PF02_adaptive_shell_modulation');
    if (spansAcross) fingerprints.push('PF03_cross_dasha_continuity');
    if (splitInside) fingerprints.push('PF04_intra_dasha_split');
    if (acc.archetype === 'PH05_competing_cross_current') fingerprints.push('PF05_dual_channel_coexistence');
    if (acc.archetype === 'PH06_bottleneck_testing_containment') fingerprints.push('PF06_bottleneck_gated_corridor');
    if (acc.archetype === 'PH07_alternative_route_pivot') fingerprints.push('PF07_alternative_pathway_active');
    if (acc.domainSet.size >= 2) fingerprints.push('PF08_multi_domain_coupler');
    if (acc.transientSet.size > 0 && Array.from(acc.transientSet).some((t) => t.startsWith('rx:'))) {
      fingerprints.push('PF10_ephemeris_station_sensitive');
    }

    const phaseId = stableId('t05_elpr', pIdx, first.startTimestampMs, last.endTimestampMs);
    const subDashas = acc.segments.map((s) => ({
      mahadasha: s.activeStack.mahadasha,
      antardasha: s.activeStack.antardasha,
      startUtcIso: s.startUtcIso,
      endUtcExclusiveIso: s.endUtcExclusiveIso,
    }));

    emergentPhasesELPR.push({
      phaseId,
      phaseIndex: pIdx + 1,
      lpCodesPopulated: ['LP01_phase_identity', 'LP03_core_shell_transient', 'LP07_dasha_independence_proven', 'LP14_fingerprints'],
      archetype: acc.archetype,
      label: `Phase ${pIdx + 1}: ${acc.archetype.replace(/^PH\d+_/, '').replace(/_/g, ' ')}`,
      startUtcIso: first.startUtcIso,
      endUtcExclusiveIso: last.endUtcExclusiveIso,
      startTimestampMs: first.startTimestampMs,
      endTimestampMs: last.endTimestampMs,
      durationDays: Number(((last.endTimestampMs - first.startTimestampMs) / MS_PER_DAY).toFixed(2)),
      persistentCoreRefs: Array.from(acc.coreSet).slice(0, 16),
      adaptiveShellRefs: Array.from(acc.shellSet).slice(0, 16),
      transientComponentRefs: Array.from(acc.transientSet).slice(0, 16),
      dominantDomains: Array.from(acc.domainSet),
      supportOrientationNote: `Persistent core anchors across ${acc.segments.length} boundary segment(s).`,
      constraintOrientationNote:
        first.criticalDependencySnapshot.length > 0
          ? `${first.criticalDependencySnapshot.length} natal/structural constraint(s) remain explicitly preserved.`
          : 'No unmitigated structural gate dominating this phase.',
      spansAcrossDashaBoundaries: spansAcross,
      dashaBoundariesCrossed: crossedBoundaries,
      splitInsideSingleDasha: splitInside,
      subDashaIntervalsCovered: subDashas,
      fingerprints,
      atomicSegmentIds: acc.segments.map((s) => s.segmentId),
      epistemicHorizonCaveat: ephemerisUnavailable
        ? 'Phase transition timing limited by unavailable external ephemeris; slow-planet station splits deferred.'
        : 'Emergent life phase segmented by structural continuity rather than raw Dasha boundary cuts.',
    });

    if (pIdx > 0) {
      const prevPhase = emergentPhasesELPR[pIdx - 1];
      const currPhase = emergentPhasesELPR[pIdx];
      const alignedDasha =
        first.boundaryReasonStart.startsWith('AD_switch') ||
        first.boundaryReasonStart.startsWith('MD_switch');
      const transitionCode: T05PhaseTransitionCode = first.boundaryReasonStart.startsWith('Rx_episode:')
        ? 'PT06_retrograde_station_recalibration'
        : first.boundaryReasonStart.includes('bottleneck_engaged')
          ? 'PT03_bottleneck_engagement_entry'
          : first.boundaryReasonStart.includes('bottleneck_cleared')
            ? 'PT04_bottleneck_release_transition'
            : alignedDasha
              ? 'PT01_dasha_driven_core_reorientation'
              : 'PT11_shell_reconfiguration_continuous_core';

      const retainedCore = prevPhase.persistentCoreRefs.filter((r) => currPhase.persistentCoreRefs.includes(r));
      const changedCore = currPhase.persistentCoreRefs.filter((r) => !prevPhase.persistentCoreRefs.includes(r));

      phaseTransitions.push({
        transitionId: stableId('t05_pt', prevPhase.phaseId, currPhase.phaseId),
        fromPhaseId: prevPhase.phaseId,
        toPhaseId: currPhase.phaseId,
        transitionUtcIso: currPhase.startUtcIso,
        transitionTimestampMs: currPhase.startTimestampMs,
        transitionCode,
        alignedWithDashaBoundary: alignedDasha,
        structuralCauseSummary: `Boundary reason: ${first.boundaryReasonStart} (${prevPhase.archetype} -> ${currPhase.archetype}).`,
        retainedCoreRefs: retainedCore,
        changedCoreRefs: changedCore,
      });
    }
  }

  // Level 2 Functional Segments per Domain
  const functionalSegments: T05FunctionalSegment[] = K08_DOMAIN_IDS.map((domainId) => {
    const prof = domainProfiles[domainId];
    const hasSupport = prof.temporalSupportArchitecture.activelySupportedSubfunctionsCount > 0;
    const hasConstraint = prof.temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount > 0;
    const state: T05DynamicFunctionalStatus =
      hasSupport && hasConstraint
        ? 'actively_mixed'
        : hasSupport
          ? 'actively_supported'
          : hasConstraint
            ? 'actively_constrained'
            : 'dormant';
    const matchingPhases = emergentPhasesELPR.filter((ph) => ph.dominantDomains.includes(domainId));
    return {
      functionalSegmentId: stableId('t05_fseg', domainId, horizonStartUtcIso),
      domain: domainId,
      startUtcIso: horizonStartUtcIso,
      endUtcExclusiveIso: horizonEndUtcExclusiveIso,
      continuousQualificationState: state,
      atomicSegmentIds: matchingPhases.flatMap((ph) => ph.atomicSegmentIds),
      spansAcrossDashaBoundary: matchingPhases.some((ph) => ph.spansAcrossDashaBoundaries),
      splitsWithinSingleDasha: matchingPhases.some((ph) => ph.splitInsideSingleDasha),
    };
  });

  // Dynamic Temporal Structural Signatures (DTSS) at Snapshot / Interval / Phase scopes
  const domainList = K08_DOMAIN_IDS.map((d) => domainProfiles[d]);
  const coexistingCount = domainList.filter(
    (d) =>
      d.temporalSupportArchitecture.activelySupportedSubfunctionsCount > 0 &&
      d.temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount > 0
  ).length;
  const bottleneckGatedCount = domainList.filter(
    (d) => d.temporalConstraintArchitecture.hardBlockedPrerequisiteRefs.length > 0
  ).length;
  const redundantAltCount = domainList.filter(
    (d) => d.resilienceProfile.disjointAlternativeRoutesCount > 0
  ).length;
  const phaseAtTarget =
    emergentPhasesELPR.find((ph) => targetMs >= ph.startTimestampMs && targetMs < ph.endTimestampMs) ??
    emergentPhasesELPR[0];

  const makeDtss = (scope: 'snapshot' | 'interval' | 'phase'): T05DynamicTemporalStructuralSignature => ({
    dtssId: stableId('dtss', scope, k08Complete.baselineChartHash, t01Foundation.timebase.targetUtcIso),
    dsCodesPopulated: [
      'DS01_dual_channel_preserved',
      'DS03_k08_taxonomy_linked',
      'DS06_emphasis_intensity_decoupled',
      'DS09_resilience_counterfactuals',
      'DS12_emergent_phase_topology',
      'DS15_zero_natal_mutation',
    ],
    scope,
    natalBaselineChartHash: k08Complete.baselineChartHash,
    targetUtcIso: t01Foundation.timebase.targetUtcIso,
    horizonStartUtcIso,
    horizonEndUtcExclusiveIso,
    activePhaseArchetypeAtTarget: phaseAtTarget?.archetype ?? 'PH12_quiet_low_activation_baseline',
    dominantDomainsAtTarget: phaseAtTarget?.dominantDomains ?? [],
    coexistingDualChannelCount: coexistingCount,
    bottleneckGatedDomainsCount: bottleneckGatedCount,
    redundantAlternativeDomainsCount: redundantAltCount,
    crossDomainCouplingsCount: crossDomainInteractions.length,
    emergentPhasesCount: emergentPhasesELPR.length,
    natalBaselineMutated: false,
    empiricalStatus: 'not_validated',
  });

  if (k08Complete.baselineChartHash !== k08PreHash) {
    throw new Error('T05DynamicDomainsAndPhases violated K08 natal immutability invariant.');
  }

  return {
    schemaVersion: T05_SCHEMA_VERSION,
    engineVersion: T05_ENGINE_VERSION,
    referenceDateIso: t01Foundation.timebase.referenceDateIso,
    targetUtcIso: t01Foundation.timebase.targetUtcIso,
    horizonStartUtcIso,
    horizonEndUtcExclusiveIso,
    k08BaselineChartHash: k08Complete.baselineChartHash,
    k08ImmutabilityVerified: true,
    domainProfiles,
    domainProfilesList: domainList,
    crossDomainInteractions,
    atomicSegments,
    functionalSegments,
    emergentPhasesELPR,
    phaseTransitions,
    phasesEqualRawDashaBoundaries: false,
    spansAcrossDashaBoundariesCount: emergentPhasesELPR.filter((p) => p.spansAcrossDashaBoundaries).length,
    splitsWithinSingleDashaCount: emergentPhasesELPR.filter((p) => p.splitInsideSingleDasha).length,
    dynamicStructuralSignatureDTSS: {
      snapshot: makeDtss('snapshot'),
      interval: makeDtss('interval'),
      phase: makeDtss('phase'),
    },
    canonicalUniversalDomainScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    r06RulesReferenced: [r06RuleA, r06RuleB, r06RuleC],
    limitations: [
      'Zero scalar net domain subtraction (T_S vs T_C preserved separately) and zero P*D*A product collapse enforced.',
      'Emergent life phases reflect structural continuity across core/shell/transient layers and never equal raw Dasha cuts by default.',
      ...t04Activation.limitations,
    ],
  };
}
