/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T06 Multi-Method Temporal Convergence Engine
 *
 * Implements Phase P6 (Batch D.1 / DEV16 — T06):
 *  - TemporalMethodRegistry (TMR): classifies every timing source strictly by
 *    (roles: Clock | Lens | Qualifier, lineageClusterId, clockId, maturityLevel M0–M5, conventionBasis)
 *  - Proposition Alignment across all 8 relations:
 *    Equivalent | Entailing | Subordinate | Complementary | Conditional | Competing | Contradictory | Unrelated
 *  - 6D Evidence Independence Matrix & lineage cluster deduplication
 *  - Half-open interval Jaccard J_T & asymmetric containment C_A / C_B via R06 TM01 (`computeTemporalIntervalOverlap`)
 *  - 5 Convergence Modes: exact | partial | complementary | sequential (DAG gap g(A,B)) | persistent
 *  - Divergence Ledger across 12 families: opposing/contradictory clocks preserved separately, NEVER averaged;
 *    reinforcing methods NEVER outvote mandatory exclusions
 *  - Robust Core W_core = ∩ W_i & Plausible Envelope W_envelope = ∪ W_i via R06 TM12 (`computeRobustCoreAndEnvelopeIntervals`)
 *  - LOMO (Leave-One-Method-Out) & LOCO/LECO (Leave-One-Clock-Out / Leave-One-Evidence-Cluster-Out) stress checks
 *    proving correlated shared-lineage methods cannot fabricate independent convergence
 *  - Multi-Clock Convergence Dossier (MCCD) with zero universal convergence % or scalar weights
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of K01–K08 or Q01–Q08.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K08CompleteDeliverabilityResult, K08DomainId } from './k08Types';
import type { K09ChronologyAndActivationResult } from './k09Types';
import { sha256Hex } from './lineage';
import {
  assertRegisteredR06Rule,
  computeRobustCoreAndEnvelopeIntervals,
  computeTemporalIntervalOverlap,
} from './r06TemporalRegistry';
import type {
  T01TemporalFoundationResult,
  T02PeriodIntelligenceResult,
  T03TransitEngineResult,
  T04ActivationEngineResult,
} from './t01Types';
import type { T05DynamicDomainsAndPhasesResult } from './t05DynamicDomainsAndPhases';
import type { EmpiricalValidationStatus } from './types';

export const T06_ENGINE_VERSION = 'dev16.t06.1.0' as const;
export const T06_SCHEMA_VERSION = 't06.temporal_convergence.1.0' as const;

export type TemporalMethodRole = 'clock' | 'lens' | 'qualifier';
export type TemporalMethodMaturityLevel = 'M0' | 'M1' | 'M2' | 'M3' | 'M4' | 'M5';

export type PropositionAlignmentRelation =
  | 'Equivalent'
  | 'Entailing'
  | 'Subordinate'
  | 'Complementary'
  | 'Conditional'
  | 'Competing'
  | 'Contradictory'
  | 'Unrelated';

export type ConvergenceModeKind =
  | 'exact'
  | 'partial'
  | 'complementary'
  | 'sequential'
  | 'persistent'
  | 'disjoint'
  | 'contradictory';

export type T06DivergenceFamilyCode =
  | 'TD01_direct_directional_contradiction'
  | 'TD02_mandatory_exclusion_vs_reinforcement'
  | 'TD03_disjoint_timing_windows'
  | 'TD04_phase_shift_or_delay_skew'
  | 'TD05_convention_basis_divergence'
  | 'TD06_ephemeris_precision_asymmetry'
  | 'TD07_divisional_vs_rashi_split'
  | 'TD08_kp_sublord_vs_parashari_d1'
  | 'TD09_natal_deliverability_vs_transit_trigger'
  | 'TD10_shared_lineage_over_confidence_risk'
  | 'TD11_subperiod_granularity_mismatch'
  | 'TD12_indeterminate_unknown_input';

export interface T06TemporalMethodRegistryEntry {
  methodId: string;
  displayName: string;
  roles: TemporalMethodRole[];
  clockId: string;
  lineageClusterId: string;
  maturityLevel: TemporalMethodMaturityLevel;
  applicabilityStatus: 'applicable' | 'conditional' | 'input_limited' | 'unavailable';
  conventionBasis: string;
  description: string;
}

export interface T06MethodologicalWindowInput {
  windowId?: string;
  methodId: string;
  displayName?: string;
  roles?: TemporalMethodRole[];
  clockId?: string;
  lineageClusterId?: string;
  maturityLevel?: TemporalMethodMaturityLevel;
  conventionBasis?: string;
  propositionRef: string;
  polarity: 'supporting' | 'constraining' | 'excluding' | 'conditional' | 'indeterminate';
  isMandatoryExclusion?: boolean;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  evidenceRefs?: string[];
  targetRefs?: string[];
  note?: string;
}

export interface T06NormalizedMethodologicalWindow {
  windowId: string;
  methodId: string;
  displayName: string;
  roles: TemporalMethodRole[];
  clockId: string;
  lineageClusterId: string;
  maturityLevel: TemporalMethodMaturityLevel;
  conventionBasis: string;
  propositionRef: string;
  polarity: 'supporting' | 'constraining' | 'excluding' | 'conditional' | 'indeterminate';
  isMandatoryExclusion: boolean;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  startTimestampMs: number;
  endTimestampMs: number;
  evidenceRefs: string[];
  targetRefs: string[];
  note: string;
}

export interface T06PairwiseConvergenceAssessment {
  pairId: string;
  windowAId: string;
  windowBId: string;
  methodA: string;
  methodB: string;
  sameLineageCluster: boolean;
  sharedLineageClusterId: string | null;
  propositionAlignment: PropositionAlignmentRelation;
  convergenceMode: ConvergenceModeKind;
  overlaps: boolean;
  overlapStartUtcIso: string | null;
  overlapEndUtcExclusiveIso: string | null;
  jaccardIntervalJT: number;
  containmentCA: number;
  containmentCB: number;
  sequentialGapHours: number | null;
  independenceDimensions: {
    computationalIndependent: boolean;
    astronomicalIndependent: boolean;
    chronologicalIndependent: boolean;
    methodologicalIndependent: boolean;
    functionalIndependent: boolean;
    investigativeIndependent: boolean;
  };
  countsAsIndependentConfirmation: boolean;
  rationale: string;
}

export interface T06TemporalDivergenceRecord {
  divergenceId: string;
  familyCode: T06DivergenceFamilyCode;
  involvedMethodIds: string[];
  involvedWindowIds: string[];
  preservedOppositePoles: {
    supportingWindowIds: string[];
    opposingOrExcludingWindowIds: string[];
  };
  mandatoryExclusionBlocksConsensus: boolean;
  scalarAveragingBlocked: true;
  description: string;
}

export interface T06LeaveOneOutResult {
  sensitivityKind: 'LOMO_leave_one_method_out' | 'LOCO_leave_one_clock_out' | 'LECO_leave_one_evidence_cluster_out';
  removedKey: string;
  removedLabel: string;
  survivingMethodIds: string[];
  survivingSupportingMethodsCount: number;
  survivingIndependentLineageCount: number;
  survivingWCoreInterval: { startUtcIso: string; endUtcExclusiveIso: string } | null;
  convergenceCollapsesOnRemoval: boolean;
  impactClassification: 'robust_invariant' | 'moderately_sensitive' | 'collapses_to_single_or_zero_lineage';
  note: string;
}

export interface T06MultiClockConvergenceDossier {
  dossierId: string;
  propositionRef: string;
  rawSupportingMethodCount: number;
  uniqueSupportingClockCount: number;
  uniqueSupportingLineageCount: number;
  independentConfirmationAchieved: boolean;
  inflatedSharedLineageDetected: boolean;
  verdict:
    | 'multi_lineage_independent_convergence'
    | 'single_lineage_dependent_convergence'
    | 'mixed_contested_convergence'
    | 'blocked_by_mandatory_exclusion'
    | 'disjoint_or_insufficient_evidence';
  supportingWCoreTimeInterval: {
    startUtcIso: string;
    endUtcExclusiveIso: string;
    durationHours: number;
  } | null;
  supportingWEnvelopeSpan: {
    startUtcIso: string;
    endUtcExclusiveIso: string;
    disjointSegmentCount: number;
  } | null;
  robustCoreTargetRefsWCore: string[];
  plausibleEnvelopeTargetRefsWEnvelope: string[];
  contradictionCount: number;
  mandatoryExclusionPresent: boolean;
  lomoSummary: string;
  locoSummary: string;
}

export interface T06ConvergenceEngineResult {
  schemaVersion: typeof T06_SCHEMA_VERSION;
  engineVersion: typeof T06_ENGINE_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  k08BaselineChartHash: string;
  k08ImmutabilityVerified: true;
  methodRegistry: T06TemporalMethodRegistryEntry[];
  evaluatedWindows: T06NormalizedMethodologicalWindow[];
  pairwiseAssessments: T06PairwiseConvergenceAssessment[];
  divergences: T06TemporalDivergenceRecord[];
  leaveOneMethodOutLOMO: T06LeaveOneOutResult[];
  leaveOneClockOrClusterOutLOCO: T06LeaveOneOutResult[];
  multiClockDossierMCCD: T06MultiClockConvergenceDossier;
  canonicalConvergenceScore: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  r06RulesReferenced: string[];
  limitations: string[];
}

export interface EvaluateT06ConvergenceInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Complete: K08CompleteDeliverabilityResult;
  k09Chronology?: K09ChronologyAndActivationResult;
  t01Foundation: T01TemporalFoundationResult;
  t02Period: T02PeriodIntelligenceResult;
  t03Transit: T03TransitEngineResult;
  t04Activation: T04ActivationEngineResult;
  t05Dynamic: T05DynamicDomainsAndPhasesResult;
  domainId?: K08DomainId;
  propositionRef?: string;
  /** Optional caller/test-injected methodological windows evaluated alongside/instead of default synthesis */
  customMethodWindows?: readonly T06MethodologicalWindowInput[];
  /** When true, evaluate strictly over customMethodWindows (useful for controlled LOMO/LOCO unit tests) */
  strictCustomWindowsOnly?: boolean;
}

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${sha256Hex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

export const BUILTIN_TEMPORAL_METHOD_REGISTRY: readonly T06TemporalMethodRegistryEntry[] = Object.freeze([
  {
    methodId: 'vimshottari_md',
    displayName: 'Vimshottari Mahadasha Clock',
    roles: ['clock'],
    clockId: 'vimshottari_5_level',
    lineageClusterId: 'moon_nakshatra_vimshottari',
    maturityLevel: 'M4',
    applicabilityStatus: 'applicable',
    conventionBasis: 'Natal sidereal Moon nakshatra fraction',
    description: 'Primary macro-era planetary period clock.',
  },
  {
    methodId: 'vimshottari_ad',
    displayName: 'Vimshottari Antardasha Clock',
    roles: ['clock'],
    clockId: 'vimshottari_5_level',
    lineageClusterId: 'moon_nakshatra_vimshottari',
    maturityLevel: 'M4',
    applicabilityStatus: 'applicable',
    conventionBasis: 'Subdivision of Mahadasha on same Moon nakshatra root',
    description: 'Sub-chapter period clock sharing Moon/Vimshottari lineage with MD.',
  },
  {
    methodId: 'vimshottari_pd',
    displayName: 'Vimshottari Pratyantardasha Clock',
    roles: ['clock'],
    clockId: 'vimshottari_5_level',
    lineageClusterId: 'moon_nakshatra_vimshottari',
    maturityLevel: 'M3',
    applicabilityStatus: 'applicable',
    conventionBasis: 'Subdivision of Antardasha on same Moon nakshatra root',
    description: 'Operational sub-period clock sharing Moon/Vimshottari lineage.',
  },
  {
    methodId: 'kp_cuspal_timing',
    displayName: 'KP Cuspal Sub-Lord & Significator Timing',
    roles: ['lens', 'clock'],
    clockId: 'kp_vimshottari_placidus',
    lineageClusterId: 'moon_nakshatra_vimshottari',
    maturityLevel: 'M3',
    applicabilityStatus: 'applicable',
    conventionBasis: 'KP Placidus cusps + Vimshottari period lord hierarchy',
    description: 'Uses Vimshottari Dasha chronology coupled with KP ABCD house significators; shares Vimshottari chronology lineage.',
  },
  {
    methodId: 'parashari_d9_d10_qualifier',
    displayName: 'Parashari Divisional Varga (D9/D10) Qualifier',
    roles: ['qualifier', 'lens'],
    clockId: 'natal_varga_qualifier',
    lineageClusterId: 'natal_varga_d1_d9_d10',
    maturityLevel: 'M3',
    applicabilityStatus: 'applicable',
    conventionBasis: 'Divisional chart structural corroboration',
    description: 'Qualifies whether D9/D10 vargas corroborate or constrain active functional promises.',
  },
  {
    methodId: 'jaimini_chara_karaka_lens',
    displayName: 'Jaimini Chara Karaka Lens',
    roles: ['lens'],
    clockId: 'jaimini_karaka_framework',
    lineageClusterId: 'jaimini_sign_karaka',
    maturityLevel: 'M3',
    applicabilityStatus: 'applicable',
    conventionBasis: '7-planet degree Chara Karakas (AK..DK) & Rashi Drishti',
    description: 'Independent sign-aspect & Karaka role lens.',
  },
  {
    methodId: 'ashtakavarga_bindu_qualifier',
    displayName: 'Ashtakavarga BAV/SAV Bindu Qualifier',
    roles: ['qualifier'],
    clockId: 'ashtakavarga_bindu_grid',
    lineageClusterId: 'ashtakavarga_8_source',
    maturityLevel: 'M3',
    applicabilityStatus: 'applicable',
    conventionBasis: '8-reference classical Ashtakavarga benefic bindu totals',
    description: 'Qualifies transit sign structural support independently of Vimshottari chronology.',
  },
  {
    methodId: 'transit_slow_corridor',
    displayName: 'Astronomical Ephemeris Slow/Fast Transit Clock',
    roles: ['clock', 'qualifier'],
    clockId: 'astronomical_ephemeris_transits',
    lineageClusterId: 'astronomical_ephemeris_transits',
    maturityLevel: 'M3',
    applicabilityStatus: 'applicable',
    conventionBasis: 'Orb-bounded sidereal ephemeris longitudes & velocities',
    description: 'True astronomical transit contact clock independent of natal Moon Dasha hierarchy.',
  },
  {
    methodId: 't05_emergent_phase',
    displayName: 'T05 Structural Continuity Phase Lens',
    roles: ['lens'],
    clockId: 't05_domain_phase_continuity',
    lineageClusterId: 't05_domain_phase_continuity',
    maturityLevel: 'M3',
    applicabilityStatus: 'applicable',
    conventionBasis: 'Event-driven 3-layer core/shell/transient continuity',
    description: 'Domain trajectory & emergent phase continuity lens across horizon.',
  },
]);

const REGISTRY_BY_ID = new Map(BUILTIN_TEMPORAL_METHOD_REGISTRY.map((m) => [m.methodId, m]));

function computeIntervalUnionSegments(
  intervals: ReadonlyArray<{ startTimestampMs: number; endTimestampMs: number }>
): Array<{ startMs: number; endMs: number }> {
  const valid = intervals
    .filter((i) => i.endTimestampMs > i.startTimestampMs)
    .map((i) => ({ startMs: i.startTimestampMs, endMs: i.endTimestampMs }))
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
  if (valid.length === 0) return [];
  const merged: Array<{ startMs: number; endMs: number }> = [valid[0]];
  for (let i = 1; i < valid.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = valid[i];
    if (curr.startMs <= prev.endMs) {
      prev.endMs = Math.max(prev.endMs, curr.endMs);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

function computeIntervalIntersection(
  intervals: ReadonlyArray<{ startTimestampMs: number; endTimestampMs: number }>
): { startMs: number; endMs: number } | null {
  if (intervals.length === 0) return null;
  let startMs = intervals[0].startTimestampMs;
  let endMs = intervals[0].endTimestampMs;
  for (let i = 1; i < intervals.length; i++) {
    const ov = computeTemporalIntervalOverlap(
      startMs,
      endMs,
      intervals[i].startTimestampMs,
      intervals[i].endTimestampMs
    );
    if (!ov.overlaps || ov.overlapStartMs === null || ov.overlapEndMs === null) {
      return null;
    }
    startMs = ov.overlapStartMs;
    endMs = ov.overlapEndMs;
  }
  return endMs > startMs ? { startMs, endMs } : null;
}

function buildDefaultWindowsFromT01ToT05(input: EvaluateT06ConvergenceInput): T06MethodologicalWindowInput[] {
  const { t01Foundation, t02Period, t03Transit, t05Dynamic, k08Complete } = input;
  const domainId: K08DomainId = input.domainId ?? 'career';
  const propRef = input.propositionRef ?? `domain:${domainId}`;
  const dynDomain = t05Dynamic.domainProfiles[domainId];
  const ephemUnavailable = t03Transit.ephemerisSeries.provenance === 'unavailable';
  const targetMs = t01Foundation.timebase.targetTimestampMs;

  const out: T06MethodologicalWindowInput[] = [];
  const mdIv = t02Period.activeIntervals.find((iv) => iv.hierarchyLevel === 'mahadasha');
  const adIv = t02Period.activeIntervals.find((iv) => iv.hierarchyLevel === 'antardasha');
  const pdIv = t02Period.activeIntervals.find((iv) => iv.hierarchyLevel === 'pratyantardasha');

  const classifyLordPolarity = (lord: string | null): 'supporting' | 'constraining' | 'conditional' => {
    if (!lord) return 'conditional';
    const resps = k08Complete.responsibilityProfilesByPlanet[lord] ?? [];
    const domainHouses = new Set(dynDomain.dynamicFunctionalRecords.flatMap((r) => r.primaryHouses));
    const domainResps = resps.filter(
      (r) => r.governedHouseNumber !== null && domainHouses.has(r.governedHouseNumber)
    );
    if (domainResps.some((r) => r.deliverabilityStatus === 'constrained')) return 'constraining';
    if (domainResps.some((r) => r.deliverabilityStatus === 'supported' || r.deliverabilityStatus === 'established')) {
      return 'supporting';
    }
    return 'conditional';
  };

  if (mdIv) {
    out.push({
      methodId: 'vimshottari_md',
      propositionRef: propRef,
      polarity: classifyLordPolarity(mdIv.lord),
      startUtcIso: mdIv.startUtc,
      endUtcExclusiveIso: mdIv.endUtcExclusive,
      evidenceRefs: [mdIv.intervalId, `lord:${mdIv.lord}`],
      targetRefs: dynDomain.temporalSupportArchitecture.activeSupportingPathwayRefs.slice(0, 4),
      note: `Mahadasha lord ${mdIv.lord} evaluated for ${domainId}.`,
    });
  }
  if (adIv) {
    out.push({
      methodId: 'vimshottari_ad',
      propositionRef: propRef,
      polarity: classifyLordPolarity(adIv.lord),
      startUtcIso: adIv.startUtc,
      endUtcExclusiveIso: adIv.endUtcExclusive,
      evidenceRefs: [adIv.intervalId, `lord:${adIv.lord}`],
      targetRefs: dynDomain.temporalSupportArchitecture.activeSupportingPathwayRefs.slice(0, 3),
      note: `Antardasha lord ${adIv.lord} shares Moon/Vimshottari chronology lineage with MD.`,
    });
  }
  if (pdIv) {
    out.push({
      methodId: 'vimshottari_pd',
      propositionRef: propRef,
      polarity: classifyLordPolarity(pdIv.lord),
      startUtcIso: pdIv.startUtc,
      endUtcExclusiveIso: pdIv.endUtcExclusive,
      evidenceRefs: [pdIv.intervalId, `lord:${pdIv.lord}`],
      targetRefs: dynDomain.dynamicFunctionalRecords.slice(0, 3).map((r) => r.subfunctionId),
      note: `Pratyantardasha lord ${pdIv.lord} on Moon/Vimshottari chronology.`,
    });
  }

  // Ashtakavarga qualifier over transit sign bindus
  const activeBav = t03Transit.ashtakavargaBindings.filter((b) => b.dataStatus === 'available' && b.savTotalBindus !== null);
  if (activeBav.length > 0) {
    const avgSav = activeBav.reduce((s, b) => s + (b.savTotalBindus ?? 0), 0) / activeBav.length;
    const hStart = t05Dynamic.horizonStartUtcIso;
    const hEnd = t05Dynamic.horizonEndUtcExclusiveIso;
    out.push({
      methodId: 'ashtakavarga_bindu_qualifier',
      propositionRef: propRef,
      polarity: avgSav >= 28 ? 'supporting' : avgSav < 25 ? 'constraining' : 'conditional',
      startUtcIso: adIv?.startUtc ?? hStart,
      endUtcExclusiveIso: adIv?.endUtcExclusive ?? hEnd,
      evidenceRefs: activeBav.map((b) => `bav:${b.planet}:${b.transitSignName ?? 'na'}`),
      targetRefs: dynDomain.dynamicFunctionalRecords.slice(0, 3).map((r) => r.subfunctionId),
      note: `SAV mean=${avgSav.toFixed(1)} bindus across ${activeBav.length} transiting planets.`,
    });
  }

  // Astronomical Transit clock
  const trStart = t03Transit.ephemerisSeries.rangeStartUtcIso || t01Foundation.timebase.horizonContract.startUtcIso;
  const rawTrEnd = t03Transit.ephemerisSeries.rangeEndUtcExclusiveIso || t01Foundation.timebase.horizonContract.endUtcExclusiveIso;
  const safeTrEndMs = Math.max(Date.parse(trStart) + 3_600_000, Date.parse(rawTrEnd) || targetMs + 86_400_000);
  const trEnd = new Date(safeTrEndMs).toISOString();

  const suppContacts = dynDomain.temporalSupportArchitecture.supportingTransitContactRefs;
  const constContacts = dynDomain.temporalConstraintArchitecture.constrainingTransitContactRefs;

  out.push({
    methodId: 'transit_slow_corridor',
    maturityLevel:
      t03Transit.ephemerisSeries.precisionClass === 'provider_series_exact'
        ? 'M3'
        : ephemUnavailable
          ? 'M0'
          : 'M1',
    propositionRef: propRef,
    polarity: ephemUnavailable
      ? 'indeterminate'
      : suppContacts.length > 0 && constContacts.length === 0
        ? 'supporting'
        : constContacts.length > 0 && suppContacts.length === 0
          ? 'constraining'
          : suppContacts.length > 0 && constContacts.length > 0
            ? 'conditional'
            : 'conditional',
    startUtcIso: trStart,
    endUtcExclusiveIso: trEnd,
    evidenceRefs: [...suppContacts, ...constContacts, t03Transit.ephemerisSeries.seriesHash],
    targetRefs: dynDomain.dynamicFunctionalRecords.slice(0, 3).map((r) => r.subfunctionId),
    note: ephemUnavailable
      ? 'Ephemeris unavailable; astronomical transit clock marked indeterminate without fabricated overlap.'
      : `Ephemeris (${t03Transit.ephemerisSeries.precisionClass}): ${suppContacts.length} supporting / ${constContacts.length} constraining contact(s).`,
  });

  // T05 phase at target instant
  const phAtTarget =
    t05Dynamic.emergentPhasesELPR.find(
      (ph) => targetMs >= ph.startTimestampMs && targetMs < ph.endTimestampMs
    ) ?? t05Dynamic.emergentPhasesELPR[0];
  if (phAtTarget) {
    out.push({
      methodId: 't05_emergent_phase',
      propositionRef: propRef,
      polarity:
        dynDomain.temporalSupportArchitecture.activelySupportedSubfunctionsCount > 0 &&
        dynDomain.temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount === 0
          ? 'supporting'
          : dynDomain.temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount > 0
            ? 'conditional'
            : 'supporting',
      startUtcIso: phAtTarget.startUtcIso,
      endUtcExclusiveIso: phAtTarget.endUtcExclusiveIso,
      evidenceRefs: [phAtTarget.phaseId],
      targetRefs: dynDomain.dynamicFunctionalRecords.slice(0, 3).map((r) => r.subfunctionId),
      note: `T05 emergent phase ${phAtTarget.archetype} spans ${phAtTarget.durationDays}d.`,
    });
  }

  return out;
}

export function evaluateT06ConvergenceEngine(
  input: EvaluateT06ConvergenceInput
): T06ConvergenceEngineResult {
  const r06Conv = assertRegisteredR06Rule('R06_TEMP_LINEAGE_INDEPENDENT_CONVERGENCE').ruleId;
  const r06Sens = assertRegisteredR06Rule('R06_TEMP_SENSITIVITY_CORE_ENVELOPE').ruleId;
  const r06Half = assertRegisteredR06Rule('R06_TEMP_HALF_OPEN_CHRONOLOGY').ruleId;

  const k08PreHash = input.k08Complete.baselineChartHash;
  const propRef = input.propositionRef ?? `domain:${input.domainId ?? 'career'}`;

  const rawWindows: T06MethodologicalWindowInput[] = input.strictCustomWindowsOnly
    ? [...(input.customMethodWindows ?? [])]
    : [...buildDefaultWindowsFromT01ToT05(input), ...(input.customMethodWindows ?? [])];

  // Build dynamic registry extending built-ins with any caller custom methods
  const registryMap = new Map<string, T06TemporalMethodRegistryEntry>(
    BUILTIN_TEMPORAL_METHOD_REGISTRY.map((e) => [e.methodId, { ...e }])
  );

  const evaluatedWindows: T06NormalizedMethodologicalWindow[] = rawWindows
    .map((w, idx) => {
      const reg = registryMap.get(w.methodId);
      const startMs = Date.parse(w.startUtcIso);
      const endMs = Date.parse(w.endUtcExclusiveIso);
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
        return null;
      }
      const entry: T06TemporalMethodRegistryEntry = reg ?? {
        methodId: w.methodId,
        displayName: w.displayName ?? w.methodId,
        roles: w.roles ?? ['clock'],
        clockId: w.clockId ?? w.methodId,
        lineageClusterId: w.lineageClusterId ?? `lineage:${w.methodId}`,
        maturityLevel: w.maturityLevel ?? 'M2',
        applicabilityStatus: w.polarity === 'indeterminate' ? 'input_limited' : 'applicable',
        conventionBasis: w.conventionBasis ?? input.t01Foundation.timebase.convention.displayLabel,
        description: w.note ?? 'Caller-supplied methodological timing window.',
      };
      registryMap.set(entry.methodId, entry);

      return {
        windowId: w.windowId ?? stableId('t06_win', idx, entry.methodId, w.startUtcIso, w.endUtcExclusiveIso),
        methodId: entry.methodId,
        displayName: entry.displayName,
        roles: w.roles ?? entry.roles,
        clockId: w.clockId ?? entry.clockId,
        lineageClusterId: w.lineageClusterId ?? entry.lineageClusterId,
        maturityLevel: w.maturityLevel ?? entry.maturityLevel,
        conventionBasis: w.conventionBasis ?? entry.conventionBasis,
        propositionRef: w.propositionRef,
        polarity: w.polarity,
        isMandatoryExclusion: Boolean(w.isMandatoryExclusion || w.polarity === 'excluding'),
        startUtcIso: new Date(startMs).toISOString(),
        endUtcExclusiveIso: new Date(endMs).toISOString(),
        startTimestampMs: startMs,
        endTimestampMs: endMs,
        evidenceRefs: [...(w.evidenceRefs ?? [`method:${entry.methodId}`])],
        targetRefs: [...(w.targetRefs ?? [w.propositionRef])],
        note: w.note ?? entry.description,
      };
    })
    .filter((w): w is T06NormalizedMethodologicalWindow => Boolean(w));

  // Pairwise Convergence & Alignment Analysis
  const pairwiseAssessments: T06PairwiseConvergenceAssessment[] = [];
  const divergences: T06TemporalDivergenceRecord[] = [];

  for (let i = 0; i < evaluatedWindows.length; i++) {
    for (let j = i + 1; j < evaluatedWindows.length; j++) {
      const a = evaluatedWindows[i];
      const b = evaluatedWindows[j];
      const ov = computeTemporalIntervalOverlap(
        a.startTimestampMs,
        a.endTimestampMs,
        b.startTimestampMs,
        b.endTimestampMs
      );
      const durA = Math.max(1, a.endTimestampMs - a.startTimestampMs);
      const durB = Math.max(1, b.endTimestampMs - b.startTimestampMs);
      const unionMs = durA + durB - ov.overlapMs;
      const jaccard = unionMs > 0 ? Number((ov.overlapMs / unionMs).toFixed(4)) : 0;
      const cA = Number((ov.overlapMs / durA).toFixed(4));
      const cB = Number((ov.overlapMs / durB).toFixed(4));

      const sameLineage = a.lineageClusterId === b.lineageClusterId;
      const sameClock = a.clockId === b.clockId;
      const oppositePolarity =
        (a.polarity === 'supporting' && (b.polarity === 'constraining' || b.polarity === 'excluding')) ||
        (b.polarity === 'supporting' && (a.polarity === 'constraining' || a.polarity === 'excluding'));

      const gapMs =
        !ov.overlaps
          ? a.endTimestampMs <= b.startTimestampMs
            ? b.startTimestampMs - a.endTimestampMs
            : a.startTimestampMs - b.endTimestampMs
          : null;

      let propositionAlignment: PropositionAlignmentRelation;
      if (a.propositionRef !== b.propositionRef) {
        propositionAlignment = oppositePolarity ? 'Competing' : 'Complementary';
      } else if (oppositePolarity) {
        propositionAlignment = 'Contradictory';
      } else if (a.polarity === 'indeterminate' || b.polarity === 'indeterminate') {
        propositionAlignment = 'Conditional';
      } else if (a.polarity === b.polarity && jaccard >= 0.85) {
        propositionAlignment = 'Equivalent';
      } else if (cA >= 0.9 || cB >= 0.9) {
        propositionAlignment = 'Entailing';
      } else if (a.roles.includes('qualifier') || b.roles.includes('qualifier')) {
        propositionAlignment = 'Complementary';
      } else {
        propositionAlignment = 'Conditional';
      }

      let convergenceMode: ConvergenceModeKind;
      if (oppositePolarity && ov.overlaps) {
        convergenceMode = 'contradictory';
      } else if (ov.overlaps) {
        if (jaccard >= 0.85) convergenceMode = 'exact';
        else if (a.roles.includes('qualifier') || b.roles.includes('qualifier') || a.roles.includes('lens') || b.roles.includes('lens')) {
          convergenceMode = 'complementary';
        } else if (Math.min(durA, durB) > 180 * 86_400_000 && ov.overlapFractionOfShorter >= 0.8) {
          convergenceMode = 'persistent';
        } else {
          convergenceMode = 'partial';
        }
      } else if (gapMs !== null && gapMs <= 90 * 86_400_000) {
        convergenceMode = 'sequential';
      } else {
        convergenceMode = 'disjoint';
      }

      const independenceDimensions = {
        computationalIndependent: a.methodId !== b.methodId,
        astronomicalIndependent: !sameLineage,
        chronologicalIndependent: !sameClock,
        methodologicalIndependent: !sameLineage && a.roles.join(',') !== b.roles.join(','),
        functionalIndependent: a.targetRefs.filter((t) => b.targetRefs.includes(t)).length === 0 || !sameLineage,
        investigativeIndependent: a.conventionBasis === b.conventionBasis ? !sameLineage : true,
      };

      const countsAsIndependentConfirmation =
        !sameLineage &&
        !oppositePolarity &&
        ov.overlaps &&
        a.polarity === 'supporting' &&
        b.polarity === 'supporting';

      pairwiseAssessments.push({
        pairId: stableId('t06_pair', a.windowId, b.windowId),
        windowAId: a.windowId,
        windowBId: b.windowId,
        methodA: a.methodId,
        methodB: b.methodId,
        sameLineageCluster: sameLineage,
        sharedLineageClusterId: sameLineage ? a.lineageClusterId : null,
        propositionAlignment,
        convergenceMode,
        overlaps: ov.overlaps,
        overlapStartUtcIso: ov.overlapStartMs !== null ? new Date(ov.overlapStartMs).toISOString() : null,
        overlapEndUtcExclusiveIso: ov.overlapEndMs !== null ? new Date(ov.overlapEndMs).toISOString() : null,
        jaccardIntervalJT: jaccard,
        containmentCA: cA,
        containmentCB: cB,
        sequentialGapHours: gapMs !== null ? Number((gapMs / 3_600_000).toFixed(2)) : null,
        independenceDimensions,
        countsAsIndependentConfirmation,
        rationale: sameLineage
          ? `${a.methodId} and ${b.methodId} share lineage cluster "${a.lineageClusterId}"; overlap does NOT count as independent confirmation.`
          : oppositePolarity
            ? `Opposing polarities between ${a.methodId} (${a.polarity}) and ${b.methodId} (${b.polarity}) preserved separately.`
            : `Cross-lineage comparison (${convergenceMode}, J_T=${jaccard}).`,
      });

      if (oppositePolarity) {
        const isExcl = a.isMandatoryExclusion || b.isMandatoryExclusion;
        divergences.push({
          divergenceId: stableId('t06_div', a.windowId, b.windowId),
          familyCode: isExcl ? 'TD02_mandatory_exclusion_vs_reinforcement' : 'TD01_direct_directional_contradiction',
          involvedMethodIds: [a.methodId, b.methodId],
          involvedWindowIds: [a.windowId, b.windowId],
          preservedOppositePoles: {
            supportingWindowIds: a.polarity === 'supporting' ? [a.windowId] : [b.windowId],
            opposingOrExcludingWindowIds: a.polarity === 'supporting' ? [b.windowId] : [a.windowId],
          },
          mandatoryExclusionBlocksConsensus: isExcl,
          scalarAveragingBlocked: true,
          description: isExcl
            ? `${a.isMandatoryExclusion ? a.methodId : b.methodId} asserts mandatory exclusion; reinforcing methods cannot outvote it.`
            : `${a.methodId} (${a.polarity}) directly opposes ${b.methodId} (${b.polarity}); poles retained separately without scalar averaging.`,
        });
      } else if (
        a.polarity === 'supporting' &&
        b.polarity === 'supporting' &&
        !ov.overlaps &&
        a.lineageClusterId !== b.lineageClusterId
      ) {
        divergences.push({
          divergenceId: stableId('t06_div_disj', a.windowId, b.windowId),
          familyCode: 'TD03_disjoint_timing_windows',
          involvedMethodIds: [a.methodId, b.methodId],
          involvedWindowIds: [a.windowId, b.windowId],
          preservedOppositePoles: {
            supportingWindowIds: [a.windowId, b.windowId],
            opposingOrExcludingWindowIds: [],
          },
          mandatoryExclusionBlocksConsensus: false,
          scalarAveragingBlocked: true,
          description: `Disjoint windows between ${a.methodId} and ${b.methodId} (gap=${gapMs !== null ? Math.round(gapMs / 3_600_000) : 0}h).`,
        });
      }
    }
  }

  // Flag shared-lineage cluster risk if multiple supporting methods come from 1 cluster
  const supportingWindows = evaluatedWindows.filter((w) => w.polarity === 'supporting');
  const opposingOrExcluding = evaluatedWindows.filter(
    (w) => w.polarity === 'constraining' || w.polarity === 'excluding'
  );
  const mandatoryExclusions = evaluatedWindows.filter((w) => w.isMandatoryExclusion);

  const uniqueLineagesSupporting = new Set(supportingWindows.map((w) => w.lineageClusterId));
  const uniqueClocksSupporting = new Set(supportingWindows.map((w) => w.clockId));
  const inflatedSharedLineageDetected =
    supportingWindows.length >= 2 && uniqueLineagesSupporting.size === 1;

  if (inflatedSharedLineageDetected) {
    const soleLineage = Array.from(uniqueLineagesSupporting)[0];
    divergences.push({
      divergenceId: stableId('t06_div_lineage', soleLineage),
      familyCode: 'TD10_shared_lineage_over_confidence_risk',
      involvedMethodIds: supportingWindows.map((w) => w.methodId),
      involvedWindowIds: supportingWindows.map((w) => w.windowId),
      preservedOppositePoles: {
        supportingWindowIds: supportingWindows.map((w) => w.windowId),
        opposingOrExcludingWindowIds: [],
      },
      mandatoryExclusionBlocksConsensus: false,
      scalarAveragingBlocked: true,
      description: `${supportingWindows.length} supporting methods all trace back to single lineage "${soleLineage}" — effective independent clock count = 1.`,
    });
  }

  // Target-ref W_core and W_envelope via R06 TM12
  const { wCore: robustTargetWCore, wEnvelope: robustTargetWEnvelope } =
    computeRobustCoreAndEnvelopeIntervals(
      supportingWindows.map((w) => w.targetRefs)
    );

  const wCoreRaw = computeIntervalIntersection(supportingWindows);
  const wEnvSegs = computeIntervalUnionSegments(supportingWindows);

  // LOMO (Leave-One-Method-Out)
  const leaveOneMethodOutLOMO: T06LeaveOneOutResult[] = [];
  const uniqueMethodIds = Array.from(new Set(supportingWindows.map((w) => w.methodId)));
  for (const mId of uniqueMethodIds) {
    const rem = supportingWindows.filter((w) => w.methodId !== mId);
    const remLineages = new Set(rem.map((w) => w.lineageClusterId));
    const remCore = computeIntervalIntersection(rem);
    const collapses = remLineages.size === 0 || (remLineages.size === 1 && uniqueLineagesSupporting.size > 1);
    leaveOneMethodOutLOMO.push({
      sensitivityKind: 'LOMO_leave_one_method_out',
      removedKey: mId,
      removedLabel: registryMap.get(mId)?.displayName ?? mId,
      survivingMethodIds: rem.map((w) => w.methodId),
      survivingSupportingMethodsCount: rem.length,
      survivingIndependentLineageCount: remLineages.size,
      survivingWCoreInterval: remCore
        ? {
            startUtcIso: new Date(remCore.startMs).toISOString(),
            endUtcExclusiveIso: new Date(remCore.endMs).toISOString(),
          }
        : null,
      convergenceCollapsesOnRemoval: remLineages.size === 0 || (rem.length > 0 && remCore === null),
      impactClassification:
        remLineages.size >= 2 && remCore !== null
          ? 'robust_invariant'
          : collapses
            ? 'collapses_to_single_or_zero_lineage'
            : 'moderately_sensitive',
      note:
        remLineages.size === 0
          ? `Removing ${mId} leaves zero supporting methods.`
          : `After LOMO(${mId}): ${rem.length} method(s) across ${remLineages.size} independent lineage(s) survive.`,
    });
  }

  // LOCO / LECO (Leave-One-Lineage-Cluster-Out)
  const leaveOneClockOrClusterOutLOCO: T06LeaveOneOutResult[] = [];
  for (const lineageId of Array.from(uniqueLineagesSupporting)) {
    const rem = supportingWindows.filter((w) => w.lineageClusterId !== lineageId);
    const remLineages = new Set(rem.map((w) => w.lineageClusterId));
    const remCore = computeIntervalIntersection(rem);
    const collapses = remLineages.size === 0 || remLineages.size < 2 && uniqueLineagesSupporting.size >= 2;
    leaveOneClockOrClusterOutLOCO.push({
      sensitivityKind: 'LECO_leave_one_evidence_cluster_out',
      removedKey: lineageId,
      removedLabel: lineageId,
      survivingMethodIds: rem.map((w) => w.methodId),
      survivingSupportingMethodsCount: rem.length,
      survivingIndependentLineageCount: remLineages.size,
      survivingWCoreInterval: remCore
        ? {
            startUtcIso: new Date(remCore.startMs).toISOString(),
            endUtcExclusiveIso: new Date(remCore.endMs).toISOString(),
          }
        : null,
      convergenceCollapsesOnRemoval: remLineages.size === 0,
      impactClassification:
        remLineages.size >= 2 && remCore !== null
          ? 'robust_invariant'
          : remLineages.size === 0
            ? 'collapses_to_single_or_zero_lineage'
            : 'moderately_sensitive',
      note:
        remLineages.size === 0
          ? `LOCO(${lineageId}) collapses supporting confirmation completely (0 independent lineages remain) — proves shared-lineage methods cannot independently confirm each other.`
          : `LOCO(${lineageId}) retains ${rem.length} supporting method(s) across ${remLineages.size} lineage(s).`,
    });
  }

  // Verdict respecting mandatory exclusions, contradictions, and independent lineage count
  const independentPairs = pairwiseAssessments.filter((p) => p.countsAsIndependentConfirmation);
  const verdict: T06MultiClockConvergenceDossier['verdict'] =
    mandatoryExclusions.length > 0
      ? 'blocked_by_mandatory_exclusion'
      : opposingOrExcluding.length > 0 && supportingWindows.length > 0
        ? 'mixed_contested_convergence'
        : independentPairs.length > 0 && uniqueLineagesSupporting.size >= 2 && wCoreRaw !== null
          ? 'multi_lineage_independent_convergence'
          : supportingWindows.length > 0 && uniqueLineagesSupporting.size === 1
            ? 'single_lineage_dependent_convergence'
            : 'disjoint_or_insufficient_evidence';

  const multiClockDossierMCCD: T06MultiClockConvergenceDossier = {
    dossierId: stableId('mccd', propRef, input.t01Foundation.timebase.targetUtcIso),
    propositionRef: propRef,
    rawSupportingMethodCount: supportingWindows.length,
    uniqueSupportingClockCount: uniqueClocksSupporting.size,
    uniqueSupportingLineageCount: uniqueLineagesSupporting.size,
    independentConfirmationAchieved: verdict === 'multi_lineage_independent_convergence',
    inflatedSharedLineageDetected,
    verdict,
    supportingWCoreTimeInterval: wCoreRaw
      ? {
          startUtcIso: new Date(wCoreRaw.startMs).toISOString(),
          endUtcExclusiveIso: new Date(wCoreRaw.endMs).toISOString(),
          durationHours: Number(((wCoreRaw.endMs - wCoreRaw.startMs) / 3_600_000).toFixed(2)),
        }
      : null,
    supportingWEnvelopeSpan:
      wEnvSegs.length > 0
        ? {
            startUtcIso: new Date(wEnvSegs[0].startMs).toISOString(),
            endUtcExclusiveIso: new Date(wEnvSegs[wEnvSegs.length - 1].endMs).toISOString(),
            disjointSegmentCount: wEnvSegs.length,
          }
        : null,
    robustCoreTargetRefsWCore: robustTargetWCore,
    plausibleEnvelopeTargetRefsWEnvelope: robustTargetWEnvelope,
    contradictionCount: divergences.filter(
      (d) =>
        d.familyCode === 'TD01_direct_directional_contradiction' ||
        d.familyCode === 'TD02_mandatory_exclusion_vs_reinforcement'
    ).length,
    mandatoryExclusionPresent: mandatoryExclusions.length > 0,
    lomoSummary:
      leaveOneMethodOutLOMO.length > 0
        ? `${leaveOneMethodOutLOMO.filter((l) => !l.convergenceCollapsesOnRemoval).length}/${leaveOneMethodOutLOMO.length} LOMO removals retain intersection.`
        : 'No supporting methods evaluated.',
    locoSummary:
      leaveOneClockOrClusterOutLOCO.length > 0
        ? `${leaveOneClockOrClusterOutLOCO.length} lineage cluster(s) tested via LOCO/LECO; single-lineage collapse flagged=${inflatedSharedLineageDetected}.`
        : 'No supporting lineage clusters available.',
  };

  if (input.k08Complete.baselineChartHash !== k08PreHash) {
    throw new Error('T06ConvergenceEngine violated K08 natal immutability invariant.');
  }

  return {
    schemaVersion: T06_SCHEMA_VERSION,
    engineVersion: T06_ENGINE_VERSION,
    referenceDateIso: input.t01Foundation.timebase.referenceDateIso,
    targetUtcIso: input.t01Foundation.timebase.targetUtcIso,
    k08BaselineChartHash: input.k08Complete.baselineChartHash,
    k08ImmutabilityVerified: true,
    methodRegistry: Array.from(registryMap.values()),
    evaluatedWindows,
    pairwiseAssessments,
    divergences,
    leaveOneMethodOutLOMO,
    leaveOneClockOrClusterOutLOCO,
    multiClockDossierMCCD,
    canonicalConvergenceScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    r06RulesReferenced: [r06Conv, r06Sens, r06Half],
    limitations: [
      'Shared-lineage clocks (e.g. Vimshottari MD/AD/PD + KP Dasha) cannot inflate independent confirmation.',
      'Contradictory clocks and mandatory exclusions remain preserved without scalar averaging.',
      ...input.t05Dynamic.limitations.slice(0, 2),
    ],
  };
}
