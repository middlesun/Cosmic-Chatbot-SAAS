/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T07 Event vs Action Windows & Pursuit Calendar
 *
 * Implements Phase P6 (Batch D.1 / DEV16 — T07):
 *  - Strict separation between Event-Proposition Readiness (EPR) and Action-Proposition Readiness (APR)
 *  - Event Activation Ladder (L0–L5) & 5 Prerequisite Roles (Mandatory, Enabling, Reinforcing, Limiting, Excluding)
 *  - CandidateTimingWindow construction via intersection (∩) of mandatory prerequisites and union (∪)
 *    of alternative non-blocked pathways (W_q = (∪ W_j) \ I_E), preserving fragmented gaps
 *  - STRICT GATE: Missing/failed/unknown mandatory prerequisite MUST BLOCK EPR CandidateTimingWindow formation;
 *    reinforcing/support mechanisms never override missing mandatory prerequisites
 *  - 14D TimingWindowFingerprint + Pareto non-dominated multi-objective window comparison (no universal weights)
 *  - Strategic vs Tactical window separation, 10D PursuitAlignmentProfile (PAI-T), & Pursuit Calendar
 *    separating practicalReadiness from astrological alignment
 *  - 3-Layer Personalised Muhurta Intelligence (G_q, N_q, D_q, R_q) + Multi-participant preservation:
 *      * Safety / Medical / Legal necessity & practical deadlines strictly override astrological delays
 *      * Missing fine-resolution (hourly/sub-daily verified) ephemeris strictly degrades to `input_limited` / `unavailable`
 *        with ZERO fabricated intraday electional dates
 *  - ZERO arbitrary event probability percentages (`canonicalEventProbability: null`, `empiricalStatus: 'not_validated'`)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of K01–K08 or Q01–Q08.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  K08_DOMAIN_IDS,
  type DeliverabilityStatus,
  type K08CompleteDeliverabilityResult,
  type K08DomainId,
} from './k08Types';
import { sha256Hex } from './lineage';
import {
  assertRegisteredR06Rule,
  computeTemporalIntervalOverlap,
} from './r06TemporalRegistry';
import type {
  T01TemporalFoundationResult,
  T02PeriodIntelligenceResult,
  T03TransitEngineResult,
  T04ActivationEngineResult,
  ThreeValuedQualificationValue,
} from './t01Types';
import type { T05DynamicDomainsAndPhasesResult } from './t05DynamicDomainsAndPhases';
import type { T06ConvergenceEngineResult } from './t06ConvergenceEngine';
import type { EmpiricalValidationStatus, PlanetaryStateSubjectName } from './types';

export const T07_ENGINE_VERSION = 'dev16.t07.1.0' as const;
export const T07_SCHEMA_VERSION = 't07.windows_pursuit.1.0' as const;

export type T07EventActivationLadderLevel =
  | 'L0_not_applicable'
  | 'L1_natal_blocked'
  | 'L2_natal_ready_dormant'
  | 'L3_partially_activated_missing_mandatory'
  | 'L4_conditionally_qualified'
  | 'L5_multi_clock_qualified';

export type T07WindowHorizonScale = 'strategic' | 'tactical';

export interface T07PathwayPrerequisiteInput {
  pathwayId: string;
  label: string;
  isAlternativePathway: boolean;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  mandatoryPrerequisites: Array<{
    prerequisiteRef: string;
    label: string;
    value: ThreeValuedQualificationValue;
  }>;
  reinforcingMechanismRefs?: string[];
  exclusionIntervals?: Array<{ startUtcIso: string; endUtcExclusiveIso: string; reason: string }>;
}

export interface T07PracticalConstraintsInput {
  earliestFeasibleDateIso?: string;
  latestFeasibleDateIso?: string;
  safetyOrCriticalObligation?: boolean;
  medicalOrLegalNecessity?: boolean;
  practicalReadiness?:
    | 'aligned_and_ready'
    | 'aligned_but_unprepared'
    | 'ready_but_constrained'
    | 'both_unresolved'
    | 'not_supplied';
  contextNote?: string;
  participantLabels?: string[];
}

export interface T07TimingWindowFingerprint14D {
  /** 14-dimensional descriptive vector without universal scalar weighting */
  supportBreadth: number;
  constraintBurden: number;
  independentLineageCount: number;
  mandatoryGatesCleared: boolean;
  transitContactCount: number;
  phaseContinuityPreserved: boolean;
  durabilityDays: number;
  boundaryFragilityLevel: 'low' | 'moderate' | 'high';
  sccCycleExposure: boolean;
  alternativeRedundancyCount: number;
  residualConstraintsCount: number;
  ephemerisPrecisionTier: string;
  horizonScale: T07WindowHorizonScale;
  contradictionsPresent: boolean;
}

export interface T07CandidateTimingWindow {
  windowId: string;
  propositionRef: string;
  domain: K08DomainId;
  windowKind: 'EPR_event_window' | 'APR_action_window';
  horizonScale: T07WindowHorizonScale;
  pathwayId: string;
  pathwayLabel: string;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  startTimestampMs: number;
  endTimestampMs: number;
  durationDays: number;
  qualificationStatus: 'qualified' | 'conditional';
  activationLadder: T07EventActivationLadderLevel;
  supportingMechanismRefs: string[];
  residualConstraintRefs: string[];
  excludedGapReasons: string[];
  fingerprint14D: T07TimingWindowFingerprint14D;
  empiricalProbabilityPercent: null;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface T07BlockedPathwayRecord {
  pathwayId: string;
  pathwayLabel: string;
  propositionRef: string;
  blockingReason: 'missing_or_failed_mandatory_prerequisite' | 'mandatory_exclusion_active' | 'unknown_prerequisite_indeterminate';
  missingOrFailedMandatoryRefs: string[];
  reinforcingMechanismsBlockedFromOverriding: string[];
  eprWindowEmitted: false;
  note: string;
}

export interface T07EventPropositionRecord {
  eprId: string;
  propositionRef: string;
  domain: K08DomainId;
  subfunctionId: string | null;
  ladderLevel: T07EventActivationLadderLevel;
  mandatoryPrerequisitesSatisfied: boolean;
  blockedPathwaysCount: number;
  validCandidateWindowsCount: number;
  fragmentedIntervalsPreserved: true;
  canonicalEventProbability: null;
  probabilityAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface T07ActionPropositionRecord {
  aprId: string;
  propositionRef: string;
  domain: K08DomainId;
  actionMode:
    | 'advance_along_qualified_corridor'
    | 'prepare_and_build_capacity'
    | 'mitigate_constraint_or_use_alternative'
    | 'wait_for_mandatory_gate'
    | 'practical_safety_or_deadline_priority';
  astrologicalReadinessTag: 'supportive' | 'conditional' | 'constrained' | 'indeterminate';
  practicalReadinessTag: NonNullable<T07PracticalConstraintsInput['practicalReadiness']>;
  recommendedFocus: string;
  nonDeterminismNote: string;
}

export interface T07WindowComparisonPair {
  windowAId: string;
  windowBId: string;
  paretoRelation: 'A_dominates_B' | 'B_dominates_A' | 'pareto_incomparable' | 'equivalent_profile';
  dimensionsWhereABetter: string[];
  dimensionsWhereBBetter: string[];
  tradeoffSummary: string;
}

export interface T07PursuitCalendarEntry {
  intervalId: string;
  label: string;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  regime: 'supportive' | 'conditional' | 'constrained' | 'low_emphasis' | 'indeterminate';
  horizonScale: T07WindowHorizonScale;
  activePeriodStackSummary: string;
  supportingAnchors: string[];
  constrainingAnchors: string[];
  temporalOpportunityCostNote: string;
}

export interface T07PursuitAlignmentProfilePAIT {
  /** PAI-T 10D Profile */
  paitId: string;
  propositionRef: string;
  domain: K08DomainId;
  tenDimensions: {
    D01_natalBaselineSupport: DeliverabilityStatus;
    D02_mandatoryGateClearance: boolean;
    D03_strategicPhaseFit: string;
    D04_tacticalWindowAvailability: number;
    D05_independentClockConvergence: number;
    D06_alternativePathwayBuffer: number;
    D07_residualConstraintLoad: number;
    D08_practicalReadinessStatus: string;
    D09_deadlineUrgencyApplied: boolean;
    D10_epistemicPrecisionTier: string;
  };
  strategicWindows: T07CandidateTimingWindow[];
  tacticalWindows: T07CandidateTimingWindow[];
  pursuitCalendar: T07PursuitCalendarEntry[];
}

export interface T07MuhurtaAssessmentResult {
  assessmentId: string;
  propositionRef: string;
  status:
    | 'qualified_slots_found'
    | 'urgent_action_takes_precedence'
    | 'input_limited'
    | 'unavailable'
    | 'no_window_within_deadline';
  practicalSafetyOverrideApplied: boolean;
  practicalConstraintPrecedenceNote: string;
  fineResolutionEphemerisVerified: boolean;
  ephemerisPrecisionDisclosure: string;
  candidateSlots: Array<{
    slotId: string;
    startUtcIso: string;
    endUtcExclusiveIso: string;
    /** 3-layer Muhurta assessment: G_q, N_q, D_q, R_q */
    layerGqGeneralPanchanga: {
      moonNakshatra: string | null;
      moonSign: string | null;
      sunSign: string | null;
      note: string;
    };
    layerNqNatalAlignment: string;
    layerDqDynamicAlignment: string;
    layerRqResidualConstraints: string[];
    multiParticipantAssessments: Array<{
      participantLabel: string;
      alignmentNote: string;
      constraintsPreserved: string[];
    }>;
  }>;
  limitations: string[];
}

export interface T07WindowsAndPursuitResult {
  schemaVersion: typeof T07_SCHEMA_VERSION;
  engineVersion: typeof T07_ENGINE_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  k08BaselineChartHash: string;
  k08ImmutabilityVerified: true;
  eventPropositionEPR: T07EventPropositionRecord;
  actionPropositionAPR: T07ActionPropositionRecord;
  candidateWindows: T07CandidateTimingWindow[];
  blockedPathways: T07BlockedPathwayRecord[];
  windowComparisons: T07WindowComparisonPair[];
  pursuitAlignmentPAIT: T07PursuitAlignmentProfilePAIT;
  muhurtaAssessment: T07MuhurtaAssessmentResult;
  eatdDossierCodesPopulated: string[];
  canonicalEventProbability: null;
  probabilityAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  r06RulesReferenced: string[];
  limitations: string[];
}

export interface EvaluateT07WindowsAndPursuitInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Complete: K08CompleteDeliverabilityResult;
  t01Foundation: T01TemporalFoundationResult;
  t02Period: T02PeriodIntelligenceResult;
  t03Transit: T03TransitEngineResult;
  t04Activation: T04ActivationEngineResult;
  t05Dynamic: T05DynamicDomainsAndPhasesResult;
  t06Convergence: T06ConvergenceEngineResult;
  domainId?: K08DomainId;
  propositionRef?: string;
  practicalConstraints?: T07PracticalConstraintsInput;
  /** Optional custom pathway prerequisites for strict mandatory-gate & alternative union evaluation */
  customPathwaySpecs?: readonly T07PathwayPrerequisiteInput[];
  /** Optional explicit window IDs to compare pairwise */
  compareWindowIds?: readonly string[];
}

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${sha256Hex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

function inferDomainFromProposition(
  domainId?: K08DomainId,
  propositionRef?: string
): K08DomainId {
  if (domainId && (K08_DOMAIN_IDS as readonly string[]).includes(domainId)) {
    return domainId;
  }
  const lower = String(propositionRef || '').toLowerCase();
  for (const d of K08_DOMAIN_IDS) {
    if (lower.includes(d)) return d;
  }
  if (lower.includes('enterprise') || lower.includes('income') || lower.includes('financ')) return 'wealth';
  if (lower.includes('relocat') || lower.includes('property')) return 'residence';
  if (lower.includes('marriage') || lower.includes('partner')) return 'relationships';
  if (lower.includes('study') || lower.includes('learn') || lower.includes('special')) return 'education';
  return 'career';
}

function compareFingerprintsPareto(
  a: T07CandidateTimingWindow,
  b: T07CandidateTimingWindow
): T07WindowComparisonPair {
  const dims: Array<{
    name: string;
    aVal: number;
    bVal: number;
    higherIsBetter: boolean;
  }> = [
    { name: 'independentLineageCount', aVal: a.fingerprint14D.independentLineageCount, bVal: b.fingerprint14D.independentLineageCount, higherIsBetter: true },
    { name: 'supportBreadth', aVal: a.fingerprint14D.supportBreadth, bVal: b.fingerprint14D.supportBreadth, higherIsBetter: true },
    { name: 'alternativeRedundancyCount', aVal: a.fingerprint14D.alternativeRedundancyCount, bVal: b.fingerprint14D.alternativeRedundancyCount, higherIsBetter: true },
    { name: 'durabilityDays', aVal: a.fingerprint14D.durabilityDays, bVal: b.fingerprint14D.durabilityDays, higherIsBetter: true },
    { name: 'constraintBurden', aVal: a.fingerprint14D.constraintBurden, bVal: b.fingerprint14D.constraintBurden, higherIsBetter: false },
    { name: 'residualConstraintsCount', aVal: a.fingerprint14D.residualConstraintsCount, bVal: b.fingerprint14D.residualConstraintsCount, higherIsBetter: false },
  ];

  const aBetter: string[] = [];
  const bBetter: string[] = [];
  for (const d of dims) {
    if (d.aVal === d.bVal) continue;
    const aWins = d.higherIsBetter ? d.aVal > d.bVal : d.aVal < d.bVal;
    if (aWins) aBetter.push(d.name);
    else bBetter.push(d.name);
  }

  let paretoRelation: T07WindowComparisonPair['paretoRelation'];
  if (aBetter.length > 0 && bBetter.length === 0) paretoRelation = 'A_dominates_B';
  else if (bBetter.length > 0 && aBetter.length === 0) paretoRelation = 'B_dominates_A';
  else if (aBetter.length === 0 && bBetter.length === 0) paretoRelation = 'equivalent_profile';
  else paretoRelation = 'pareto_incomparable';

  const tradeoffSummary =
    paretoRelation === 'pareto_incomparable'
      ? `${a.windowId} leads on [${aBetter.join(', ')}] whereas ${b.windowId} leads on [${bBetter.join(', ')}] (no artificial scalar weight collapse).`
      : `Pareto ${paretoRelation} (${aBetter.length} vs ${bBetter.length} dimensions).`;

  return {
    windowAId: a.windowId,
    windowBId: b.windowId,
    paretoRelation,
    dimensionsWhereABetter: aBetter,
    dimensionsWhereBBetter: bBetter,
    tradeoffSummary,
  };
}

function subtractExclusionsFromInterval(
  startMs: number,
  endMs: number,
  exclusions: ReadonlyArray<{ startMs: number; endMs: number; reason: string }>
): {
  fragments: Array<{ startMs: number; endMs: number }>;
  excludedReasons: string[];
} {
  let active = [{ startMs, endMs }];
  const excludedReasons: string[] = [];
  for (const ex of exclusions) {
    if (ex.endMs <= ex.startMs) continue;
    const nextActive: Array<{ startMs: number; endMs: number }> = [];
    for (const seg of active) {
      const ov = computeTemporalIntervalOverlap(seg.startMs, seg.endMs, ex.startMs, ex.endMs);
      if (!ov.overlaps || ov.overlapStartMs === null || ov.overlapEndMs === null) {
        nextActive.push(seg);
        continue;
      }
      excludedReasons.push(ex.reason);
      if (ov.overlapStartMs > seg.startMs) {
        nextActive.push({ startMs: seg.startMs, endMs: ov.overlapStartMs });
      }
      if (ov.overlapEndMs < seg.endMs) {
        nextActive.push({ startMs: ov.overlapEndMs, endMs: seg.endMs });
      }
    }
    active = nextActive;
  }
  return {
    fragments: active.filter((f) => f.endMs > f.startMs),
    excludedReasons: Array.from(new Set(excludedReasons)),
  };
}

export function evaluateT07WindowsAndPursuit(
  input: EvaluateT07WindowsAndPursuitInput
): T07WindowsAndPursuitResult {
  const r06Gate = assertRegisteredR06Rule('R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION').ruleId;
  const r06Dual = assertRegisteredR06Rule('R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION').ruleId;
  const r06Half = assertRegisteredR06Rule('R06_TEMP_HALF_OPEN_CHRONOLOGY').ruleId;

  const {
    k08Complete,
    t01Foundation,
    t02Period,
    t03Transit,
    t04Activation,
    t05Dynamic,
    t06Convergence,
  } = input;

  const k08PreHash = k08Complete.baselineChartHash;
  const domainId = inferDomainFromProposition(input.domainId, input.propositionRef);
  const propRef = input.propositionRef ?? `domain:${domainId}`;
  const dynDomain = t05Dynamic.domainProfiles[domainId];
  const ephemSeries = t03Transit.ephemerisSeries;
  const ephemUnavailable = ephemSeries.provenance === 'unavailable';

  const earliestMs = input.practicalConstraints?.earliestFeasibleDateIso
    ? Date.parse(input.practicalConstraints.earliestFeasibleDateIso)
    : Number.NEGATIVE_INFINITY;
  const latestMs = input.practicalConstraints?.latestFeasibleDateIso
    ? Date.parse(input.practicalConstraints.latestFeasibleDateIso) + 86_400_000
    : Number.POSITIVE_INFINITY;

  // Build pathway specs either from caller/test input OR derived deterministically from K08 + T04 + T05 + T06
  const pathwaySpecs: T07PathwayPrerequisiteInput[] = [];
  if (input.customPathwaySpecs && input.customPathwaySpecs.length > 0) {
    pathwaySpecs.push(...input.customPathwaySpecs);
  } else {
    // Primary domain pathway derived from K08 & T05 emergent phases
    const matchingTfeps = t04Activation.temporalFunctionalPathwaysTFEP.filter(
      (tf) => tf.domain === domainId
    );
    const domainBlockedByNatal =
      dynDomain.temporalConstraintArchitecture.hardBlockedPrerequisiteRefs.length > 0 &&
      dynDomain.temporalSupportArchitecture.activelySupportedSubfunctionsCount === 0;

    const domainSpecificPhases = t05Dynamic.emergentPhasesELPR.filter((ph) =>
      ph.dominantDomains.includes(domainId)
    );
    const usingSharedBackground = domainSpecificPhases.length === 0;
    const phasesToScan = usingSharedBackground
      ? t05Dynamic.emergentPhasesELPR.slice(0, 2)
      : domainSpecificPhases;

    for (const ph of phasesToScan) {
      const mandPrereqs: T07PathwayPrerequisiteInput['mandatoryPrerequisites'] = [
        {
          prerequisiteRef: `K08:${domainId}:natal_baseline`,
          label: `K08 ${domainId} mandatory natal gate`,
          value: domainBlockedByNatal
            ? 'false'
            : ephemUnavailable && dynDomain.natalDomainBaselineStatus === 'indeterminate'
              ? 'unknown'
              : 'true',
        },
        {
          prerequisiteRef: `T04:${domainId}:tfep_gate`,
          label: `T04 3-valued activation gate for ${domainId}`,
          value:
            matchingTfeps.length > 0 &&
            matchingTfeps.every((tf) => tf.activationStatus === 'blocked_by_natal_prerequisite')
              ? 'false'
              : ephemUnavailable && matchingTfeps.some((tf) => tf.activationStatus === 'indeterminate')
                ? 'unknown'
                : 'true',
        },
      ];

      pathwaySpecs.push({
        pathwayId: usingSharedBackground
          ? `shared_bg_${domainId}_${ph.phaseId}`
          : `strategic_${domainId}_${ph.phaseId}`,
        label: usingSharedBackground
          ? `Shared background (${domainId}) — ${ph.label} [chart-wide phase; not independently domain-specific]`
          : `Strategic ${domainId} (${ph.label})`,
        isAlternativePathway: dynDomain.resilienceProfile.disjointAlternativeRoutesCount > 0,
        startUtcIso: ph.startUtcIso,
        endUtcExclusiveIso: ph.endUtcExclusiveIso,
        mandatoryPrerequisites: mandPrereqs,
        reinforcingMechanismRefs: dynDomain.temporalSupportArchitecture.activeSupportingPathwayRefs.slice(0, 4),
      });
    }

    // Add tactical PD/transit corridor window if non-unavailable ephemeris or AD/PD interval exists
    const pdIv = t02Period.activeIntervals.find((iv) => iv.hierarchyLevel === 'pratyantardasha');
    if (pdIv) {
      pathwaySpecs.push({
        pathwayId: `tactical_${domainId}_${pdIv.intervalId}`,
        label: `Tactical ${domainId} (${pdIv.lord} Pratyantardasha)`,
        isAlternativePathway: true,
        startUtcIso: pdIv.startUtc,
        endUtcExclusiveIso: pdIv.endUtcExclusive,
        mandatoryPrerequisites: [
          {
            prerequisiteRef: `K08:${domainId}:tactical_gate`,
            label: `Tactical prerequisite gate for ${pdIv.lord}`,
            value: domainBlockedByNatal ? 'false' : ephemUnavailable ? 'unknown' : 'true',
          },
        ],
        reinforcingMechanismRefs: dynDomain.temporalSupportArchitecture.supportingTransitContactRefs,
      });
    }
  }

  // Evaluate mandatory prerequisites per pathway (missing/failed/unknown blocks EPR window formation!)
  const candidateWindows: T07CandidateTimingWindow[] = [];
  const blockedPathways: T07BlockedPathwayRecord[] = [];
  const exclusions = t06Convergence.evaluatedWindows
    .filter((w) => w.isMandatoryExclusion)
    .map((w) => ({
      startMs: w.startTimestampMs,
      endMs: w.endTimestampMs,
      reason: `Mandatory exclusion by ${w.methodId}: ${w.note}`,
    }));

  for (const spec of pathwaySpecs) {
    const failedOrMissing = spec.mandatoryPrerequisites.filter(
      (m) => m.value === 'false' || m.value === 'unknown'
    );
    if (failedOrMissing.length > 0) {
      const hasHardFalse = failedOrMissing.some((m) => m.value === 'false');
      blockedPathways.push({
        pathwayId: spec.pathwayId,
        pathwayLabel: spec.label,
        propositionRef: propRef,
        blockingReason: hasHardFalse
          ? 'missing_or_failed_mandatory_prerequisite'
          : 'unknown_prerequisite_indeterminate',
        missingOrFailedMandatoryRefs: failedOrMissing.map((m) => m.prerequisiteRef),
        reinforcingMechanismsBlockedFromOverriding: [...(spec.reinforcingMechanismRefs ?? [])],
        eprWindowEmitted: false,
        note: `EPR CandidateTimingWindow strictly blocked: ${failedOrMissing.length} mandatory prerequisite(s) not satisfied (${failedOrMissing.map((m) => `${m.prerequisiteRef}=${m.value}`).join(', ')}). Reinforcing mechanisms cannot override.`,
      });
      continue;
    }

    const rawStart = Date.parse(spec.startUtcIso);
    const rawEnd = Date.parse(spec.endUtcExclusiveIso);
    if (!Number.isFinite(rawStart) || !Number.isFinite(rawEnd) || rawEnd <= rawStart) {
      continue;
    }

    // Clamp cleanly to practical feasibility bounds if provided
    const clampedStart = Number.isFinite(earliestMs) ? Math.max(rawStart, earliestMs) : rawStart;
    const clampedEnd = Number.isFinite(latestMs) ? Math.min(rawEnd, latestMs) : rawEnd;
    if (clampedEnd <= clampedStart) continue;

    const allExcl = [
      ...exclusions,
      ...(spec.exclusionIntervals ?? [])
        .map((e) => ({
          startMs: Date.parse(e.startUtcIso),
          endMs: Date.parse(e.endUtcExclusiveIso),
          reason: e.reason,
        }))
        .filter((e) => Number.isFinite(e.startMs) && Number.isFinite(e.endMs)),
    ];

    const { fragments, excludedReasons } = subtractExclusionsFromInterval(
      clampedStart,
      clampedEnd,
      allExcl
    );
    if (fragments.length === 0) {
      blockedPathways.push({
        pathwayId: spec.pathwayId,
        pathwayLabel: spec.label,
        propositionRef: propRef,
        blockingReason: 'mandatory_exclusion_active',
        missingOrFailedMandatoryRefs: excludedReasons,
        reinforcingMechanismsBlockedFromOverriding: [...(spec.reinforcingMechanismRefs ?? [])],
        eprWindowEmitted: false,
        note: `Pathway interval wholly excluded by mandatory temporal exclusion(s).`,
      });
      continue;
    }

    for (let fIdx = 0; fIdx < fragments.length; fIdx++) {
      const frag = fragments[fIdx];
      const durDays = Number(((frag.endMs - frag.startMs) / 86_400_000).toFixed(2));
      const horizonScale: T07WindowHorizonScale = durDays <= 90 ? 'tactical' : 'strategic';
      const indCount = t06Convergence.multiClockDossierMCCD.uniqueSupportingLineageCount;
      const qualStatus: T07CandidateTimingWindow['qualificationStatus'] =
        indCount >= 2 &&
        dynDomain.temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount === 0
          ? 'qualified'
          : 'conditional';

      candidateWindows.push({
        windowId: stableId('t07_win', domainId, spec.pathwayId, fIdx, frag.startMs, frag.endMs),
        propositionRef: propRef,
        domain: domainId,
        windowKind: 'EPR_event_window',
        horizonScale,
        pathwayId: spec.pathwayId,
        pathwayLabel: spec.label,
        startUtcIso: new Date(frag.startMs).toISOString(),
        endUtcExclusiveIso: new Date(frag.endMs).toISOString(),
        startTimestampMs: frag.startMs,
        endTimestampMs: frag.endMs,
        durationDays: durDays,
        qualificationStatus: qualStatus,
        activationLadder: qualStatus === 'qualified' ? 'L5_multi_clock_qualified' : 'L4_conditionally_qualified',
        supportingMechanismRefs: [
          ...(spec.reinforcingMechanismRefs ?? []),
          ...dynDomain.temporalSupportArchitecture.activeSupportingPathwayRefs.slice(0, 3),
        ],
        residualConstraintRefs: dynDomain.temporalConstraintArchitecture.residualConstraintsPreserved,
        excludedGapReasons: excludedReasons,
        fingerprint14D: {
          supportBreadth: dynDomain.temporalSupportArchitecture.deduplicatedSupportMechanismsCount,
          constraintBurden: dynDomain.temporalConstraintArchitecture.deduplicatedConstraintMechanismsCount,
          independentLineageCount: indCount,
          mandatoryGatesCleared: true,
          transitContactCount: t03Transit.contacts.filter(
            (c) => c.tradition !== 'western_geometric' && (c.withinOrbAtTarget || c.wholeSignDrishtiActive === true)
          ).length,
          phaseContinuityPreserved: t05Dynamic.spansAcrossDashaBoundariesCount > 0,
          durabilityDays: durDays,
          boundaryFragilityLevel: horizonScale === 'tactical' ? 'moderate' : 'low',
          sccCycleExposure: t04Activation.activationDependencyGraph.sccComponentsDetected.length > 0,
          alternativeRedundancyCount: dynDomain.resilienceProfile.disjointAlternativeRoutesCount,
          residualConstraintsCount: dynDomain.temporalConstraintArchitecture.residualConstraintsPreserved.length,
          ephemerisPrecisionTier: ephemSeries.precisionClass,
          horizonScale,
          contradictionsPresent: t06Convergence.multiClockDossierMCCD.contradictionCount > 0,
        },
        empiricalProbabilityPercent: null,
        empiricalStatus: 'not_validated',
      });
    }
  }

  // Pairwise Pareto Comparison (compareTimingWindows)
  const windowsToCompare =
    input.compareWindowIds && input.compareWindowIds.length >= 2
      ? candidateWindows.filter((w) => input.compareWindowIds!.includes(w.windowId))
      : candidateWindows.slice(0, 6);
  const windowComparisons: T07WindowComparisonPair[] = [];
  for (let i = 0; i < windowsToCompare.length; i++) {
    for (let j = i + 1; j < windowsToCompare.length; j++) {
      windowComparisons.push(compareFingerprintsPareto(windowsToCompare[i], windowsToCompare[j]));
    }
  }

  // Event Proposition Record (EPR) vs Action Proposition Record (APR)
  const ladderLevel: T07EventActivationLadderLevel =
    candidateWindows.length > 0
      ? candidateWindows.some((w) => w.activationLadder === 'L5_multi_clock_qualified')
        ? 'L5_multi_clock_qualified'
        : 'L4_conditionally_qualified'
      : blockedPathways.some((b) => b.missingOrFailedMandatoryRefs.some((r) => r.includes('K08')))
        ? 'L1_natal_blocked'
        : blockedPathways.length > 0
          ? 'L3_partially_activated_missing_mandatory'
          : 'L2_natal_ready_dormant';

  const eventPropositionEPR: T07EventPropositionRecord = {
    eprId: stableId('t07_epr', propRef, t01Foundation.timebase.targetUtcIso),
    propositionRef: propRef,
    domain: domainId,
    subfunctionId: dynDomain.dynamicFunctionalRecords[0]?.subfunctionId ?? null,
    ladderLevel,
    mandatoryPrerequisitesSatisfied: candidateWindows.length > 0,
    blockedPathwaysCount: blockedPathways.length,
    validCandidateWindowsCount: candidateWindows.length,
    fragmentedIntervalsPreserved: true,
    canonicalEventProbability: null,
    probabilityAuthorized: false,
    empiricalStatus: 'not_validated',
  };

  const safetyPriority = Boolean(
    input.practicalConstraints?.safetyOrCriticalObligation ||
    input.practicalConstraints?.medicalOrLegalNecessity
  );
  const pracReadiness = input.practicalConstraints?.practicalReadiness ?? 'not_supplied';

  const actionPropositionAPR: T07ActionPropositionRecord = {
    aprId: stableId('t07_apr', propRef, t01Foundation.timebase.targetUtcIso),
    propositionRef: propRef,
    domain: domainId,
    actionMode: safetyPriority
      ? 'practical_safety_or_deadline_priority'
      : candidateWindows.some((w) => w.qualificationStatus === 'qualified')
        ? 'advance_along_qualified_corridor'
        : candidateWindows.length > 0
          ? 'mitigate_constraint_or_use_alternative'
          : blockedPathways.length > 0
            ? 'wait_for_mandatory_gate'
            : 'prepare_and_build_capacity',
    astrologicalReadinessTag: ephemUnavailable
      ? 'indeterminate'
      : candidateWindows.some((w) => w.qualificationStatus === 'qualified')
        ? 'supportive'
        : candidateWindows.length > 0
          ? 'conditional'
          : 'constrained',
    practicalReadinessTag: pracReadiness,
    recommendedFocus: safetyPriority
      ? 'Safety, medical, or legal obligation takes immediate precedence over astrological window optimization.'
      : candidateWindows.length > 0
        ? `Engage ${domainId} via highest Pareto non-dominated corridor while preserving residual constraints.`
        : `Focus on foundational capacity building and prerequisite stabilization rather than forced initiation.`,
    nonDeterminismNote:
      'APR models controllable preparation and agency separately from passive EPR event readiness.',
  };

  // Pursuit Calendar across T05 emergent phases
  const pursuitCalendar: T07PursuitCalendarEntry[] = t05Dynamic.emergentPhasesELPR.map((ph) => {
    const domHit = ph.dominantDomains.includes(domainId);
    const hasConstraints = ph.constraintOrientationNote.includes('preserved') && ph.archetype.includes('bottleneck');
    const regime: T07PursuitCalendarEntry['regime'] = ephemUnavailable
      ? 'indeterminate'
      : !domHit
        ? 'low_emphasis'
        : hasConstraints
          ? 'constrained'
          : ph.archetype === 'PH05_competing_cross_current' || ph.archetype === 'PH07_alternative_route_pivot'
            ? 'conditional'
            : 'supportive';
    return {
      intervalId: stableId('t07_cal', ph.phaseId, domainId),
      label: ph.label,
      startUtcIso: ph.startUtcIso,
      endUtcExclusiveIso: ph.endUtcExclusiveIso,
      regime,
      horizonScale: ph.durationDays <= 90 ? 'tactical' : 'strategic',
      activePeriodStackSummary: ph.subDashaIntervalsCovered
        .map((s) => `${s.mahadasha ?? '?'}/${s.antardasha ?? '?'}`)
        .slice(0, 3)
        .join(' -> '),
      supportingAnchors: ph.persistentCoreRefs.slice(0, 3),
      constrainingAnchors: hasConstraints ? [ph.constraintOrientationNote] : [],
      temporalOpportunityCostNote:
        regime === 'low_emphasis'
          ? `Minimal direct domain pressure on ${domainId}; low opportunity cost for preparatory groundwork.`
          : regime === 'constrained'
            ? `Higher friction cost; favor phased commitments and risk buffers.`
            : `Supportive strategic cadence; avoid assuming certainty.`,
    };
  });

  const pursuitAlignmentPAIT: T07PursuitAlignmentProfilePAIT = {
    paitId: stableId('t07_pait', propRef, t01Foundation.timebase.targetUtcIso),
    propositionRef: propRef,
    domain: domainId,
    tenDimensions: {
      D01_natalBaselineSupport: dynDomain.natalDomainBaselineStatus,
      D02_mandatoryGateClearance: candidateWindows.length > 0,
      D03_strategicPhaseFit:
        t05Dynamic.dynamicStructuralSignatureDTSS.phase.activePhaseArchetypeAtTarget,
      D04_tacticalWindowAvailability: candidateWindows.filter((w) => w.horizonScale === 'tactical').length,
      D05_independentClockConvergence: t06Convergence.multiClockDossierMCCD.uniqueSupportingLineageCount,
      D06_alternativePathwayBuffer: dynDomain.resilienceProfile.disjointAlternativeRoutesCount,
      D07_residualConstraintLoad: dynDomain.temporalConstraintArchitecture.residualConstraintsPreserved.length,
      D08_practicalReadinessStatus: pracReadiness,
      D09_deadlineUrgencyApplied: safetyPriority || Number.isFinite(latestMs),
      D10_epistemicPrecisionTier: ephemSeries.precisionClass,
    },
    strategicWindows: candidateWindows.filter((w) => w.horizonScale === 'strategic'),
    tacticalWindows: candidateWindows.filter((w) => w.horizonScale === 'tactical'),
    pursuitCalendar,
  };

  // Personalised Muhurta Intelligence (Constraint Hierarchy: Safety/Deadline > Ephemeris Precision > 3-Layer Electional)
  const fineResolutionEphemerisVerified =
    !ephemUnavailable &&
    ephemSeries.provenance !== 'unavailable' &&
    ephemSeries.precisionClass === 'provider_series_exact' &&
    (ephemSeries.cadence === 'hourly' ||
      (ephemSeries.cadence === 'arbitrary_series' && ephemSeries.instants.length >= 2));

  let muhurtaStatus: T07MuhurtaAssessmentResult['status'];
  const muhurtaSlots: T07MuhurtaAssessmentResult['candidateSlots'] = [];
  const muhurtaLimits: string[] = [];

  if (safetyPriority) {
    muhurtaStatus = 'urgent_action_takes_precedence';
    muhurtaLimits.push(
      'Practical Safety / Medical / Legal Priority enforced: urgent action takes strict precedence over Muhurta optimization.'
    );
  } else if (ephemUnavailable) {
    muhurtaStatus = 'unavailable';
    muhurtaLimits.push(
      'TransitEphemerisSeries provenance is unavailable; intraday Muhurta Lagna/Tithi/Nakshatra electional calculation cannot execute without fabricating data.'
    );
  } else if (!fineResolutionEphemerisVerified) {
    muhurtaStatus = 'input_limited';
    muhurtaLimits.push(
      `Current ephemeris cadence="${ephemSeries.cadence}" precision="${ephemSeries.precisionClass}" lacks verified sub-daily/hourly exact series required for intraday Personalised Muhurta slots.`
    );
  } else {
    // Evaluate verified fine-resolution instants within optional deadline bounds
    const feasibleInstants = ephemSeries.instants.filter((inst) => {
      if (Number.isFinite(earliestMs) && inst.timestampMs < earliestMs) return false;
      if (Number.isFinite(latestMs) && inst.timestampMs >= latestMs) return false;
      return Boolean(inst.bodies.Moon && inst.bodies.Sun);
    });

    if (feasibleInstants.length === 0) {
      muhurtaStatus = 'no_window_within_deadline';
      muhurtaLimits.push('No verified ephemeris instants fall inside practical earliest/latest deadline window.');
    } else {
      muhurtaStatus = 'qualified_slots_found';
      const participants = input.practicalConstraints?.participantLabels ?? ['Primary Chart Subject'];
      for (const inst of feasibleInstants.slice(0, 6)) {
        const moon = inst.bodies.Moon!;
        const sun = inst.bodies.Sun!;
        muhurtaSlots.push({
          slotId: stableId('t07_muhurta_slot', inst.instantUtcIso, propRef),
          startUtcIso: inst.instantUtcIso,
          endUtcExclusiveIso: new Date(inst.timestampMs + 3_600_000).toISOString(),
          layerGqGeneralPanchanga: {
            moonNakshatra: moon.nakshatra,
            moonSign: moon.signName,
            sunSign: sun.signName,
            note: `Moon in ${moon.nakshatra ?? 'n/a'} (${moon.signName ?? 'n/a'}), Sun in ${sun.signName ?? 'n/a'}.`,
          },
          layerNqNatalAlignment: `Natal K08 ${domainId} status=${dynDomain.natalDomainBaselineStatus}; Nakshatra lord=${moon.nakshatraLord ?? 'n/a'}.`,
          layerDqDynamicAlignment: `Active stack MD=${t02Period.activeStack.mahadasha ?? 'n/a'} / AD=${t02Period.activeStack.antardasha ?? 'n/a'}; candidateWindows=${candidateWindows.length}.`,
          layerRqResidualConstraints: dynDomain.temporalConstraintArchitecture.residualConstraintsPreserved,
          multiParticipantAssessments: participants.map((pLabel) => ({
            participantLabel: pLabel,
            alignmentNote: `Individual slot readiness preserved separately for ${pLabel} (no cross-participant averaging).`,
            constraintsPreserved: dynDomain.temporalConstraintArchitecture.residualConstraintsPreserved.slice(0, 3),
          })),
        });
      }
    }
  }

  const muhurtaAssessment: T07MuhurtaAssessmentResult = {
    assessmentId: stableId('t07_muhurta', propRef, t01Foundation.timebase.targetUtcIso),
    propositionRef: propRef,
    status: muhurtaStatus,
    practicalSafetyOverrideApplied: safetyPriority,
    practicalConstraintPrecedenceNote: safetyPriority
      ? 'Mandatory Constraint Hierarchy enforced: safety/medical/legal necessity overrides delayed astrological timing.'
      : Number.isFinite(latestMs)
        ? `Bounded strictly to practical feasibility window up to ${new Date(latestMs - 86_400_000).toISOString().slice(0, 10)}.`
        : 'No fixed practical deadline supplied.',
    fineResolutionEphemerisVerified,
    ephemerisPrecisionDisclosure: `provenance=${ephemSeries.provenance}, precision=${ephemSeries.precisionClass}, cadence=${ephemSeries.cadence}, instants=${ephemSeries.instants.length}`,
    candidateSlots: muhurtaSlots,
    limitations: muhurtaLimits,
  };

  if (k08Complete.baselineChartHash !== k08PreHash) {
    throw new Error('T07WindowsAndPursuit violated K08 natal immutability invariant.');
  }

  return {
    schemaVersion: T07_SCHEMA_VERSION,
    engineVersion: T07_ENGINE_VERSION,
    referenceDateIso: t01Foundation.timebase.referenceDateIso,
    targetUtcIso: t01Foundation.timebase.targetUtcIso,
    k08BaselineChartHash: k08Complete.baselineChartHash,
    k08ImmutabilityVerified: true,
    eventPropositionEPR: eventPropositionEPR,
    actionPropositionAPR: actionPropositionAPR,
    candidateWindows,
    blockedPathways,
    windowComparisons,
    pursuitAlignmentPAIT,
    muhurtaAssessment,
    eatdDossierCodesPopulated: [
      'EA01_epr_vs_apr_separated',
      'EA03_mandatory_prerequisite_intersection',
      'EA05_alternative_pathway_union',
      'EA08_pareto_window_comparison',
      'EA12_pait_pursuit_calendar',
      'EA15_muhurta_constraint_hierarchy',
      'EA18_zero_probability_epistemic_integrity',
    ],
    canonicalEventProbability: null,
    probabilityAuthorized: false,
    empiricalStatus: 'not_validated',
    r06RulesReferenced: [r06Gate, r06Dual, r06Half],
    limitations: [
      'Empirical event probability percentages are strictly prohibited (`canonicalEventProbability: null`, `empiricalStatus: "not_validated"`).',
      'Missing or unknown mandatory prerequisites strictly block EPR CandidateTimingWindow formation.',
      ...muhurtaLimits,
    ],
  };
}
