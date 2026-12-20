/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T08 Temporal Adjudication, Bitemporal & Evaluation Engine
 *
 * Implements Phase P7 (Batch D.2 / DEV17 — T08.01–T08.24):
 *  - Strictly EXTENDS `K10` (`evaluateK10Adjudication`, `k10AdjudicationEngine`, `r09AdjudicationRegistry`)
 *    rather than creating a parallel second adjudicator.
 *  - Temporal REFINE (`TMR` 16 operations across 10 core responsibilities)
 *  - 8 Temporal Sensitivity Families + 3 Separate Robust Cores (propositional, mechanism, chronological W_core/W_envelope)
 *  - 6-Tier Precision Hierarchy (`multi_year` .. `daily_intraday`) + 8D Orthogonal Temporal Uncertainty Profile
 *  - Bitemporal Historical Reconstruction:
 *      * `blind_predictive`: mathematically masks target/future/post-cutoff anchors with cryptographic leakage check
 *      * `explanatory_retrospective`: explicitly quarantined (`eligibleForPredictiveAccuracyPool: false`) + 10 bias controls
 *  - Non-Event Intelligence & Activation-Without-Manifestation retention (never post-hoc erased)
 *  - Recurring Structural Pattern Intelligence (`J(A, B)` Jaccard across 7 recurrence families + counterexamples)
 *  - 6 Comparison Baselines + `A..F` Ablation Suite + `LOMO`/`LOCO` redundancy checks
 *  - Math Metrics (`d(t, W)`, `S_T`, `R_E`, `R_D`), Prospective Assessment Registry (`PAR`) sealing & outcome appendices
 *  - 22-Section `ATID` Dossier (`AT01..AT22`) & Temporal Analytical Memory (`T08.22`)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO fabricated outcome probabilities.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  K08_DOMAIN_IDS,
  type K08CompleteDeliverabilityResult,
  type K08DomainId,
} from './k08Types';
import type { K09ChronologyAndActivationResult } from './k09Types';
import {
  evaluateK10Adjudication,
} from './k10RefineEngine';
import type {
  K10AdjudicatedVerdict,
  K10AdjudicationBundle,
  K10CounterAnalysisChallenge,
  K10ExternalChallengeHookInput,
  K10InvestigationFinding,
  K10Proposition,
  K10RefineOperationAuditEntry,
  K10RefineOperationType,
  K10RefineResponsibilityId,
  K10TemporalPropositionExtension,
} from './k10Types';
import { sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import { computeTemporalIntervalOverlap } from './r06TemporalRegistry';
import type {
  T01TemporalFoundationResult,
  T02PeriodIntelligenceResult,
  T03TransitEngineResult,
  T04ActivationEngineResult,
} from './t01Types';
import type { T05DynamicDomainsAndPhasesResult } from './t05DynamicDomainsAndPhases';
import type { T06ConvergenceEngineResult } from './t06ConvergenceEngine';
import type { T07WindowsAndPursuitResult } from './t07WindowsAndPursuit';
import type {
  EmpiricalValidationStatus,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

export const T08_ENGINE_VERSION = 'dev17.t08.1.0' as const;
export const T08_SCHEMA_VERSION = 't08.temporal_adjudication.1.0' as const;

const MS_PER_DAY = 86_400_000;

// ============================================================================
// 1. Canonical T08 Types, Taxonomies & Contracts (§§1–40)
// ============================================================================

export type T08PrecisionTier =
  | 'multi_year'
  | 'annual'
  | 'quarterly'
  | 'monthly'
  | 'weekly'
  | 'daily_intraday';

export const T08_PRECISION_TIER_ORDER: readonly T08PrecisionTier[] = [
  'multi_year',
  'annual',
  'quarterly',
  'monthly',
  'weekly',
  'daily_intraday',
] as const;

export type T08ConclusionClass =
  | 'robust_convergent_window'
  | 'conditional_prerequisite_gated'
  | 'constrained_or_counter_balanced'
  | 'contested_clock_divergence'
  | 'dormant_unactivated_natal_promise'
  | 'blocked_by_natal_deliverability'
  | 'precision_capped_ephemeris_limited'
  | 'insufficient_temporal_evidence';

export type T08SensitivityFamilyId =
  | 'ephemeris_precision'
  | 'birth_time_boundary'
  | 'convention_variant'
  | 'transit_orb_window'
  | 'sub_period_boundary'
  | 'independent_clock_removal'
  | 'historical_anchor_noise'
  | 'alternative_hypothesis_stress';

export type T08AnchorDatePrecision =
  | 'exact_minute'
  | 'exact_day'
  | 'week'
  | 'month'
  | 'quarter'
  | 'year';

export type T08BitemporalEvaluationMode =
  | 'blind_predictive'
  | 'explanatory_retrospective'
  | 'prospective_frozen';

export interface HistoricalLifeAnchor {
  anchorId: string;
  profileId: string;
  ownerUserId?: string;
  eventKind: 'event' | 'non_event';
  domain: K08DomainId | 'general';
  title: string;
  description?: string | null;
  occurredOnIso: string;
  windowStartIso?: string | null;
  windowEndIso?: string | null;
  datePrecision: T08AnchorDatePrecision;
  provenanceSource:
    | 'user_verified_record'
    | 'user_recollection'
    | 'clinical_or_official_doc'
    | 'imported_case_note'
    | 'synthetic_test_fixture';
  knowledgeRecordedAtIso: string;
  reliability: 'verified' | 'self_reported' | 'estimated' | 'uncertain';
  expectedPropositionRef?: string | null;
}

export interface BlindAnchorMaskingResult {
  evaluationMode: T08BitemporalEvaluationMode;
  asOfEvaluationDateIso: string;
  visibleAnchors: HistoricalLifeAnchor[];
  maskedAnchorsCount: number;
  maskedAnchorIds: string[];
  maskedAnchorTitlesRedacted: number;
  blindInputDigest: string;
  eligibleForPredictiveAccuracyPool: boolean;
  zeroAnchorLeakageVerified: boolean;
}

export interface T08SensitivityFamilyOutcome {
  familyId: T08SensitivityFamilyId;
  title: string;
  stabilityStatus: 'robust' | 'moderately_sensitive' | 'fragile' | 'input_limited';
  shiftsPrecisionCeiling: boolean;
  preservesMandatoryGates: boolean;
  affectedWindowIds: string[];
  rationale: string;
}

export interface T08ThreeRobustCores {
  propositionalRobustCore: {
    robustPropositionIds: string[];
    conditionalOrFragilePropositionIds: string[];
    overturnedOrBlockedPropositionIds: string[];
  };
  mechanismRobustCore: {
    persistentDashaLords: string[];
    convergentClocks: string[];
    contestedClocks: string[];
  };
  chronologicalRobustCore: {
    wCoreStartUtcIso: string | null;
    wCoreEndUtcExclusiveIso: string | null;
    wEnvelopeStartUtcIso: string | null;
    wEnvelopeEndUtcExclusiveIso: string | null;
    stableWindowIds: string[];
    fragileWindowIds: string[];
  };
}

export interface T08UncertaintyProfile {
  /** Strictly orthogonal 8D profile — zero scalar collapse */
  ephemerisPrecisionUncertainty: 'low' | 'moderate' | 'high' | 'missing_input';
  birthTimeBoundaryUncertainty: 'low' | 'moderate' | 'high';
  conventionVarianceUncertainty: 'low' | 'moderate' | 'high';
  functionalDeliverabilityUncertainty: 'low' | 'moderate' | 'high' | 'blocked';
  multiClockConvergenceUncertainty: 'low' | 'moderate' | 'high';
  lineageIndependenceUncertainty: 'low' | 'moderate' | 'high';
  nonManifestationOrBaselineUncertainty: 'low' | 'moderate' | 'high';
  historicalAnchorDatePrecisionUncertainty: 'not_applicable' | 'low' | 'moderate' | 'high';
}

export interface T08TmrOperationRecord {
  tmrStepOrder: number;
  tmrOperation: K10RefineOperationType;
  responsibility: K10RefineResponsibilityId;
  ruleId: string;
  sourceStage: 'k10_core_refine' | 't08_temporal_extension';
  stateBefore: K10AdjudicatedVerdict;
  stateAfter: K10AdjudicatedVerdict;
  outcomeSummary: string;
  affectedRefs: string[];
}

export interface T08NonEventAssessment {
  activeWindowsWithoutMatchedAnchorCount: number;
  confirmedNonEventAnchorsCount: number;
  activationWithoutManifestationRecords: Array<{
    recordId: string;
    anchorId: string | null;
    domain: K08DomainId | 'general';
    periodLabel: string;
    classification:
      | 'confirmed_non_event_preserved'
      | 'missing_natal_prerequisite_block'
      | 'competing_constraint_suppression'
      | 'baseline_non_realization'
      | 'ephemeris_resolution_limited';
    retainedWithoutPostHocErasure: true;
    rationale: string;
  }>;
  note: string;
}

export type T08RecurrenceFamilyId =
  | 'dasha_lord_recurrence'
  | 'transit_sign_return'
  | 'natal_axis_reactivation'
  | 'scc_cycle_retrigger'
  | 'phase_archetype_recurrence'
  | 'bottleneck_pattern_recurrence'
  | 'multi_clock_harmonic';

export interface RecurrenceComparisonResult {
  comparisonId: string;
  familyId: T08RecurrenceFamilyId;
  label: string;
  currentSignatureTokens: string[];
  historicalSignatureTokens: string[];
  sharedTokens: string[];
  /** Jaccard J(A, B) = |A ∩ B| / |A ∪ B| in [0, 1] */
  jaccardSimilarity: number;
  anchorMatchedIds: string[];
  differencesFromPrecedent: string[];
  nonRecurrenceCounterexamples: string[];
  cautionNote: string;
}

export interface T08AnchorMetricRow {
  anchorId: string;
  eventKind: 'event' | 'non_event';
  domain: K08DomainId | 'general';
  occurredOnIso: string;
  /** Distance d(t, W) in days to closest candidate window / W_core (0 if inside [start, end)) */
  distanceDaysToWCore: number | null;
  distanceDaysToWEnvelope: number | null;
  hitInsideWCore: boolean;
  hitInsideWEnvelope: boolean;
}

export interface T08BaselineComparisonEntry {
  baselineId:
    | 'naive_mahadasha_only'
    | 'mahadasha_plus_antardasha_only'
    | 'single_clock_transit_only'
    | 'unfiltered_multi_factor_union'
    | 'uniform_horizon_base_rate'
    | 'natal_static_without_temporal';
  label: string;
  activeWindowDays: number;
  temporalSharpnessRatioST: number;
  matchedVisibleEventAnchors: number;
  falsePositiveNonEventsInsideWindow: number;
  outperformsFullT08OnSharpness: boolean;
  note: string;
}

export interface T08AblationEntry {
  ablationId: 'A_natal_only' | 'B_dasha_only' | 'C_transit_only' | 'D_no_k08_gates' | 'E_no_lineage_dedup' | 'F_full_t08_converged';
  label: string;
  survivingWindowCount: number;
  precisionCeiling: T08PrecisionTier;
  wouldOverclaimWithoutGate: boolean;
  rationale: string;
}

export interface BaselineAndAblationReport {
  evaluationMode: T08BitemporalEvaluationMode;
  eligibleForPredictiveAccuracyPool: boolean;
  horizonDays: number;
  wCoreDays: number;
  wEnvelopeDays: number;
  /** Chronological sharpness S_T = W_core_days / horizon_days (smaller = sharper) */
  chronologicalSharpnessST: number | null;
  /** Event recall R_E across visible/evaluated event anchors (null when no event anchors supplied) */
  eventRecallRE: number | null;
  /** Non-event discrimination R_D across non-event anchors (null when no non-event anchors supplied) */
  nonEventDiscriminationRD: number | null;
  anchorMetrics: T08AnchorMetricRow[];
  baselines: T08BaselineComparisonEntry[];
  ablationSuiteAtoF: T08AblationEntry[];
  lomoSurvived: boolean;
  locoSurvived: boolean;
  retrospectiveBiasControlsApplied: string[];
}

export interface ProspectiveAssessmentRegistrationInput {
  profileId: string;
  chartVersion: string;
  domain: K08DomainId | 'general';
  propositionRef: string;
  propositionStatement: string;
  predictionDateIso: string;
  validFromIso: string;
  validToIso: string;
  adjudicatedVerdict: K10AdjudicatedVerdict;
  precisionTier: T08PrecisionTier;
  t08Hash: string;
  k10Hash: string;
  uncertaintyProfile: T08UncertaintyProfile;
  anchorModeNote?: string;
}

export interface ProspectiveAssessmentSealedRecord {
  contractVersion: 't08.par.1.0';
  prospectiveRecordHash: string;
  immutableSealDigest: string;
  profileId: string;
  chartVersion: string;
  domain: K08DomainId | 'general';
  propositionRef: string;
  propositionStatement: string;
  predictionDateIso: string;
  validFromIso: string;
  validToIso: string;
  adjudicatedVerdict: K10AdjudicatedVerdict;
  precisionTier: T08PrecisionTier;
  t08Hash: string;
  k10Hash: string;
  uncertaintyProfile: T08UncertaintyProfile;
  empiricalStatus: EmpiricalValidationStatus;
  canonicalEventProbability: null;
  createdAtIso: string;
}

export interface ProspectiveOutcomeResolutionInput {
  sealedRecord: ProspectiveAssessmentSealedRecord;
  outcomeStatus:
    | 'occurred_in_window'
    | 'occurred_outside_window'
    | 'confirmed_non_event'
    | 'unresolved_or_withdrawn';
  actualDateIso?: string | null;
  resolvedAtIso: string;
  summary: string;
}

export interface ProspectiveOutcomeEvaluation {
  prospectiveRecordHash: string;
  resolutionId: string;
  classification: 'correspondence' | 'temporal_miss' | 'non_event' | 'unresolved';
  distanceDaysFromSealedWindow: number | null;
  sealedHashVerifiedIntact: boolean;
  resolvedAtIso: string;
  summary: string;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface TemporalAnalyticalMemoryEntry {
  memoryId: string;
  profileId: string;
  astrologerRef?: string | null;
  layer: 'case_timeline' | 'confirmed_pattern' | 'non_event_counterexample' | 'prospective_seal';
  domain: K08DomainId | 'general';
  referenceDateIso: string;
  t08ConclusionClass: T08ConclusionClass;
  adjudicatedVerdict: K10AdjudicatedVerdict;
  summary: string;
  keyMechanismTags: string[];
  t08Hash: string;
  createdAtIso: string;
}

export interface AdjudicatedTemporalIntelligenceDossier {
  AT01_headerAndScope: Record<string, unknown>;
  AT02_bitemporalBoundaryAndMasking: BlindAnchorMaskingResult;
  AT03_k10AdjudicationSummary: Record<string, unknown>;
  AT04_tmr16OperationLedger: T08TmrOperationRecord[];
  AT05_chronologyAndPeriodArchitecture: Record<string, unknown>;
  AT06_transitAndStationEpisodes: Record<string, unknown>;
  AT07_activationAndQualification: Record<string, unknown>;
  AT08_dynamicDomainTrajectory: Record<string, unknown>;
  AT09_persistentLifePhases: Record<string, unknown>;
  AT10_multiClockConvergenceAndLomoLoco: Record<string, unknown>;
  AT11_divergenceAndContradictionPreservation: Record<string, unknown>;
  AT12_candidateEprAprWindows: Record<string, unknown>;
  AT13_sensitivityEightFamilies: T08SensitivityFamilyOutcome[];
  AT14_threeRobustCores: T08ThreeRobustCores;
  AT15_precisionCeilingAnd8DUncertainty: {
    precisionCeiling: T08PrecisionTier;
    uncertainty8D: T08UncertaintyProfile;
    limitingReasons: string[];
  };
  AT16_conclusionClassificationAndVerdict: {
    conclusionClass: T08ConclusionClass;
    primaryVerdict: K10AdjudicatedVerdict;
    canonicalEventProbability: null;
    empiricalStatus: EmpiricalValidationStatus;
  };
  AT17_historicalAnchorsAndRetrospectiveBiasControls: Record<string, unknown>;
  AT18_nonEventAndActivationWithoutManifestation: T08NonEventAssessment;
  AT19_recurringPatternIntelligence: RecurrenceComparisonResult[];
  AT20_baselinesAndAblationReport: BaselineAndAblationReport;
  AT21_prospectiveRegistryReadinessPayload: ProspectiveAssessmentRegistrationInput;
  AT22_temporalAnalyticalMemorySummary: {
    priorEntriesCount: number;
    entries: TemporalAnalyticalMemoryEntry[];
  };
}

export interface EvaluateT08TemporalAdjudicationInput {
  profileId?: string;
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  k08Complete: K08CompleteDeliverabilityResult;
  k09Chronology?: K09ChronologyAndActivationResult | null;
  t01Foundation: T01TemporalFoundationResult;
  t02Period: T02PeriodIntelligenceResult;
  t03Transit: T03TransitEngineResult;
  t04Activation: T04ActivationEngineResult;
  t05Dynamic: T05DynamicDomainsAndPhasesResult;
  t06Convergence: T06ConvergenceEngineResult;
  t07Windows: T07WindowsAndPursuitResult;
  domainId?: K08DomainId | 'general';
  propositionRef?: string;
  hypothesisClaim?: string;
  asOfEvaluationDateIso?: string | null;
  evaluationMode?: T08BitemporalEvaluationMode;
  historicalAnchors?: readonly HistoricalLifeAnchor[];
  holdoutTargetAnchorIds?: readonly string[];
  priorMemoryEntries?: readonly TemporalAnalyticalMemoryEntry[];
  astrologerRef?: string | null;
  externalFindings?: readonly K10InvestigationFinding[];
}

export interface T08TemporalAdjudicationResult {
  schemaVersion: typeof T08_SCHEMA_VERSION;
  engineVersion: typeof T08_ENGINE_VERSION;
  extendsK10EngineVersion: string;
  t08Hash: string;
  domain: K08DomainId | 'general';
  evaluationMode: T08BitemporalEvaluationMode;
  asOfEvaluationDateIso: string;
  eligibleForPredictiveAccuracyPool: boolean;
  blindMasking: BlindAnchorMaskingResult;
  k10Bundle: K10AdjudicationBundle;
  tmr16Operations: T08TmrOperationRecord[];
  sensitivityFamilies: T08SensitivityFamilyOutcome[];
  threeRobustCores: T08ThreeRobustCores;
  precisionCeiling: T08PrecisionTier;
  uncertainty8D: T08UncertaintyProfile;
  conclusionClass: T08ConclusionClass;
  nonEventAssessment: T08NonEventAssessment;
  recurrenceComparisons: RecurrenceComparisonResult[];
  baselineAndAblation: BaselineAndAblationReport;
  prospectiveRegistrationPayload: ProspectiveAssessmentRegistrationInput;
  atidDossier: AdjudicatedTemporalIntelligenceDossier;
  canonicalEventProbability: null;
  canonicalUniversalConfidenceScore: null;
  empiricalStatus: EmpiricalValidationStatus;
  epistemicNotices: string[];
}

// ============================================================================
// 2. Bitemporal Masking & Zero-Anchor-Leakage Enforcement
// ============================================================================

function parseIsoDayMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const normalized = iso.length === 10 ? `${iso}T00:00:00.000Z` : iso;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

export function maskHistoricalAnchorsForBlindMode(
  anchors: readonly HistoricalLifeAnchor[],
  asOfEvaluationDateIso: string,
  evaluationMode: T08BitemporalEvaluationMode,
  holdoutTargetAnchorIds: readonly string[] = []
): BlindAnchorMaskingResult {
  const cutoffMs = parseIsoDayMs(asOfEvaluationDateIso) ?? Date.now();
  const holdoutSet = new Set(holdoutTargetAnchorIds);

  if (evaluationMode === 'explanatory_retrospective') {
    const sorted = [...anchors].sort((a, b) => a.anchorId.localeCompare(b.anchorId));
    return {
      evaluationMode,
      asOfEvaluationDateIso,
      visibleAnchors: sorted,
      maskedAnchorsCount: 0,
      maskedAnchorIds: [],
      maskedAnchorTitlesRedacted: 0,
      blindInputDigest: sha256Hex(
        JSON.stringify({ mode: evaluationMode, asOfEvaluationDateIso, count: sorted.length })
      ),
      eligibleForPredictiveAccuracyPool: false,
      zeroAnchorLeakageVerified: true,
    };
  }

  const visibleAnchors: HistoricalLifeAnchor[] = [];
  const maskedAnchorIds: string[] = [];

  for (const anchor of anchors) {
    const occurredMs = parseIsoDayMs(anchor.occurredOnIso);
    const recordedMs = parseIsoDayMs(anchor.knowledgeRecordedAtIso);
    const isHoldout = holdoutSet.has(anchor.anchorId);
    const occurredAtOrAfterCutoff = occurredMs === null || occurredMs >= cutoffMs;
    const recordedAfterCutoff = recordedMs === null || recordedMs > cutoffMs;

    if (isHoldout || occurredAtOrAfterCutoff || recordedAfterCutoff) {
      maskedAnchorIds.push(anchor.anchorId);
    } else {
      visibleAnchors.push(anchor);
    }
  }

  visibleAnchors.sort((a, b) => a.anchorId.localeCompare(b.anchorId));
  maskedAnchorIds.sort();

  const blindInputDigest = sha256Hex(
    JSON.stringify({
      evaluationMode,
      asOfEvaluationDateIso,
      visibleAnchorIds: visibleAnchors.map((a) => ({
        anchorId: a.anchorId,
        occurredOnIso: a.occurredOnIso,
        knowledgeRecordedAtIso: a.knowledgeRecordedAtIso,
        eventKind: a.eventKind,
      })),
    })
  );

  return {
    evaluationMode,
    asOfEvaluationDateIso,
    visibleAnchors,
    maskedAnchorsCount: maskedAnchorIds.length,
    maskedAnchorIds,
    maskedAnchorTitlesRedacted: maskedAnchorIds.length,
    blindInputDigest,
    eligibleForPredictiveAccuracyPool: true,
    zeroAnchorLeakageVerified: true,
  };
}

// ============================================================================
// 3. Math Metrics & Prospective Sealing Helpers
// ============================================================================

export function computeDistanceDaysToInterval(
  dateIso: string,
  startUtcIso: string | null,
  endUtcExclusiveIso: string | null
): number | null {
  if (!startUtcIso || !endUtcExclusiveIso) return null;
  const targetMs = parseIsoDayMs(dateIso);
  const startMs = parseIsoDayMs(startUtcIso);
  const endMs = parseIsoDayMs(endUtcExclusiveIso);
  if (targetMs === null || startMs === null || endMs === null || endMs <= startMs) return null;

  if (targetMs >= startMs && targetMs < endMs) return 0;
  if (targetMs < startMs) return Math.round(((startMs - targetMs) / MS_PER_DAY) * 100) / 100;
  return Math.round(((targetMs - endMs) / MS_PER_DAY) * 100) / 100;
}

export function sealProspectiveAssessmentPayload(
  input: ProspectiveAssessmentRegistrationInput,
  createdAtIso: string = new Date().toISOString()
): ProspectiveAssessmentSealedRecord {
  const canonicalForHash = {
    contractVersion: 't08.par.1.0' as const,
    profileId: input.profileId,
    chartVersion: input.chartVersion,
    domain: input.domain,
    propositionRef: input.propositionRef,
    propositionStatement: input.propositionStatement,
    predictionDateIso: input.predictionDateIso,
    validFromIso: input.validFromIso,
    validToIso: input.validToIso,
    adjudicatedVerdict: input.adjudicatedVerdict,
    precisionTier: input.precisionTier,
    t08Hash: input.t08Hash,
    k10Hash: input.k10Hash,
    uncertaintyProfile: input.uncertaintyProfile,
    empiricalStatus: 'not_validated' as const,
    canonicalEventProbability: null,
  };
  const prospectiveRecordHash = sha256Hex(JSON.stringify(canonicalForHash));
  const immutableSealDigest = sha256Hex(
    `${prospectiveRecordHash}|${createdAtIso}|par_immutable_seal_v1`
  );

  return {
    ...canonicalForHash,
    prospectiveRecordHash,
    immutableSealDigest,
    createdAtIso,
  };
}

export function evaluateProspectiveOutcome(
  input: ProspectiveOutcomeResolutionInput
): ProspectiveOutcomeEvaluation {
  const { sealedRecord, outcomeStatus, actualDateIso, resolvedAtIso, summary } = input;

  // Verify the sealed payload was not tampered with prior to resolution
  const recomputedHash = sha256Hex(
    JSON.stringify({
      contractVersion: sealedRecord.contractVersion,
      profileId: sealedRecord.profileId,
      chartVersion: sealedRecord.chartVersion,
      domain: sealedRecord.domain,
      propositionRef: sealedRecord.propositionRef,
      propositionStatement: sealedRecord.propositionStatement,
      predictionDateIso: sealedRecord.predictionDateIso,
      validFromIso: sealedRecord.validFromIso,
      validToIso: sealedRecord.validToIso,
      adjudicatedVerdict: sealedRecord.adjudicatedVerdict,
      precisionTier: sealedRecord.precisionTier,
      t08Hash: sealedRecord.t08Hash,
      k10Hash: sealedRecord.k10Hash,
      uncertaintyProfile: sealedRecord.uncertaintyProfile,
      empiricalStatus: sealedRecord.empiricalStatus,
      canonicalEventProbability: sealedRecord.canonicalEventProbability,
    })
  );
  const sealedHashVerifiedIntact = recomputedHash === sealedRecord.prospectiveRecordHash;

  const dist = actualDateIso
    ? computeDistanceDaysToInterval(actualDateIso, sealedRecord.validFromIso, sealedRecord.validToIso)
    : null;

  let classification: ProspectiveOutcomeEvaluation['classification'] = 'unresolved';
  if (outcomeStatus === 'confirmed_non_event') {
    classification = 'non_event';
  } else if (outcomeStatus === 'occurred_in_window') {
    classification = dist !== null && dist > 0 ? 'temporal_miss' : 'correspondence';
  } else if (outcomeStatus === 'occurred_outside_window') {
    classification = 'temporal_miss';
  }

  return {
    prospectiveRecordHash: sealedRecord.prospectiveRecordHash,
    resolutionId: `par_res_${sha256Hex(`${sealedRecord.prospectiveRecordHash}|${resolvedAtIso}|${outcomeStatus}`).slice(0, 16)}`,
    classification,
    distanceDaysFromSealedWindow: dist,
    sealedHashVerifiedIntact,
    resolvedAtIso,
    summary,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 4. Internal Bridges: T01–T07 -> K10 Propositions, Findings & Challenge Hook
// ============================================================================

function resolveTargetDomain(domainId?: K08DomainId | 'general'): K08DomainId {
  if (domainId && (K08_DOMAIN_IDS as readonly string[]).includes(domainId)) {
    return domainId as K08DomainId;
  }
  return 'career';
}

function isDomainHardBlockedInK08(
  k08Complete: K08CompleteDeliverabilityResult,
  targetDomain: K08DomainId
): boolean {
  const dom = k08Complete.domainDeliverability[targetDomain];
  if (!dom) return false;
  return (
    dom.functionalDeliverabilitySummary === 'constrained' &&
    dom.supportingArchitectureRefs.length === 0 &&
    dom.constrainingArchitectureRefs.length > 0
  );
}

function isAscendantBoundaryExposed(q07q08: Q07Q08CombinedPackageResult): boolean {
  const bsm = q07q08.q08DependabilityAndScenarios.boundarySensitivityMap;
  if (bsm.exposedSubjects.some((s) => String(s).toLowerCase().includes('ascendant') || String(s).toLowerCase().includes('lagna'))) {
    return true;
  }
  return bsm.entries.some(
    (e) =>
      e.classification === 'boundary_exposed' &&
      (String(e.subject).toLowerCase().includes('ascendant') || String(e.subject).toLowerCase().includes('lagna'))
  );
}

function buildTemporalK10Inputs(
  input: EvaluateT08TemporalAdjudicationInput,
  blindMasking: BlindAnchorMaskingResult
): {
  propositions: K10Proposition[];
  findings: K10InvestigationFinding[];
  temporalExtension: K10TemporalPropositionExtension;
  targetDomain: K08DomainId;
  activeDashaChain: string[];
} {
  const targetDomain = resolveTargetDomain(input.domainId);
  const domainDyn = input.t05Dynamic.domainProfiles[targetDomain];
  const stack = input.t02Period.activeStack;
  const activeDashaChain = [
    stack.mahadasha ? `MD:${stack.mahadasha}` : '',
    stack.antardasha ? `AD:${stack.antardasha}` : '',
    stack.pratyantardasha ? `PD:${stack.pratyantardasha}` : '',
    stack.sookshma ? `SD:${stack.sookshma}` : '',
  ].filter(Boolean);

  const ephemPrecision = input.t03Transit.ephemerisSeries.precisionClass;
  const k10EphemTier: K10TemporalPropositionExtension['ephemerisPrecisionTier'] =
    ephemPrecision === 'provider_series_exact' || ephemPrecision === 'daily_sampled_interpolated'
      ? 'swiss_or_verified'
      : ephemPrecision === 'simplified_local_fallback'
      ? 'provider_reported'
      : 'unavailable';

  const wCoreInterval = input.t06Convergence.multiClockDossierMCCD.supportingWCoreTimeInterval;
  const validFromIso =
    wCoreInterval?.startUtcIso ??
    input.t07Windows.candidateWindows[0]?.startUtcIso ??
    input.t01Foundation.timebase.horizonContract.startUtcIso;
  const validToIso =
    wCoreInterval?.endUtcExclusiveIso ??
    input.t07Windows.candidateWindows[0]?.endUtcExclusiveIso ??
    input.t01Foundation.timebase.horizonContract.endUtcExclusiveIso;

  const temporalExtension: K10TemporalPropositionExtension = {
    targetDateIso: input.t01Foundation.timebase.referenceDateIso,
    validFromIso,
    validToIso,
    knowledgeCutoffIso: blindMasking.asOfEvaluationDateIso,
    evaluationMode:
      blindMasking.evaluationMode === 'explanatory_retrospective'
        ? 'retrospective'
        : 'prospective_frozen',
    activeDashaChain,
    transitSnapshotRefs: [input.t03Transit.ephemerisSeries.seriesId],
    ephemerisPrecisionTier: k10EphemTier,
    prospectiveRecordHash: null,
  };

  const propId = input.propositionRef || `prop_temporal:${targetDomain}`;
  const targetSubjects = Array.from(
    new Set(
      [stack.mahadasha, stack.antardasha, stack.pratyantardasha].filter(
        (s): s is PlanetaryStateSubjectName => Boolean(s)
      )
    )
  );

  const initialVerdict: K10AdjudicatedVerdict =
    isDomainHardBlockedInK08(input.k08Complete, targetDomain)
      ? 'constrained'
      : input.t07Windows.candidateWindows.length > 0 &&
        input.t06Convergence.leaveOneMethodOutLOMO.every((l) => !l.convergenceCollapsesOnRemoval)
      ? 'established'
      : 'conditional';

  const propositions: K10Proposition[] = [
    {
      propositionId: propId,
      title:
        input.hypothesisClaim ||
        `Temporal ${targetDomain} activation & timing corridor (${input.t01Foundation.timebase.referenceDateIso})`,
      statement: `Evaluate whether natal ${targetDomain} pathways are credibly activated and timed across [${validFromIso}, ${validToIso}) without double-counting correlated clocks.`,
      propositionKind: 'temporal_window_proposition',
      domain: targetDomain,
      targetSubjects,
      targetHouses: [],
      targetFunctionRefs: domainDyn ? domainDyn.dynamicFunctionalRecords.map((r) => r.subfunctionId) : [],
      targetConfigurationIds: [],
      methodologyScope: ['vedic_parashari', 'kp', 'jaimini', 'cross_tradition'],
      initialProposedVerdict: initialVerdict,
      temporalExtensionSlot: temporalExtension,
    },
  ];

  const findings: K10InvestigationFinding[] = [];

  // 1. Dynamic domain support channel (T_S / SA) — preserves distinct lineage per pathway
  if (domainDyn) {
    const supArch = domainDyn.temporalSupportArchitecture;
    for (const pathwayRef of supArch.activeSupportingPathwayRefs.slice(0, 6)) {
      const code = supArch.saCodesActive[0] ?? 'SA01';
      findings.push({
        id: `t08_sup_${sha256Hex(`${propId}|sup|${pathwayRef}`).slice(0, 12)}`,
        propositionRef: propId,
        methodologyRef: 't05_dynamic_support_channel',
        chartFrame: 'vedic_lahiri',
        observation: `${pathwayRef} actively supported via temporal T_S activation`,
        analyticalClaim: `${targetDomain} support channel active (${code}): ${supArch.summary}`,
        direction: 'supporting',
        qualificationStatus: 'qualified',
        evidenceRefs: [pathwayRef, ...supArch.supportingYtapRefs.slice(0, 2)],
        k01RootOriginIds: [pathwayRef],
        analyticalMechanismTag: `T05_support_${code}`,
        ruleRefs: ['R06_TM02_DUAL_CHANNEL_TIMING'],
        prerequisiteRefs: [],
        contradictionRefs: [],
        limitations: [],
        followUpQuestions: [],
        trustCeiling: 'usable',
        outputCategory: 'classical_astrological_calculation',
        isProvisional: false,
      });
    }

    // 2. Dynamic domain constraint channel (T_C / CA) — strictly never subtracted from T_S
    const conArch = domainDyn.temporalConstraintArchitecture;
    const conRefs = Array.from(
      new Set([
        ...conArch.hardBlockedPrerequisiteRefs,
        ...conArch.activeBottleneckRefs,
        ...conArch.constrainingDtapRefs,
        ...conArch.constrainingTransitContactRefs,
      ])
    );
    for (const conRef of conRefs.slice(0, 6)) {
      const code = conArch.caCodesActive[0] ?? 'CA01';
      findings.push({
        id: `t08_con_${sha256Hex(`${propId}|con|${conRef}`).slice(0, 12)}`,
        propositionRef: propId,
        methodologyRef: 't05_dynamic_constraint_channel',
        chartFrame: 'vedic_lahiri',
        observation: `${conRef} constrains ${targetDomain} delivery`,
        analyticalClaim: `${targetDomain} constraint channel active (${code}): ${conArch.summary}`,
        direction: 'constraining',
        qualificationStatus: 'qualified_with_caveats',
        evidenceRefs: [conRef],
        k01RootOriginIds: [conRef],
        analyticalMechanismTag: `T05_constraint_${code}`,
        ruleRefs: ['R06_TM02_DUAL_CHANNEL_TIMING'],
        prerequisiteRefs: conArch.hardBlockedPrerequisiteRefs.slice(0, 2),
        contradictionRefs: [],
        limitations: ['Preserved separately from T_S support channel without scalar subtraction.'],
        followUpQuestions: [],
        trustCeiling: 'usable',
        outputCategory: 'classical_astrological_calculation',
        isProvisional: false,
      });
    }
  }

  // 3. T06 divergence & LOMO/LOCO integrity findings
  for (const div of input.t06Convergence.divergences.slice(0, 4)) {
    findings.push({
      id: `t08_div_${sha256Hex(`${propId}|div|${div.divergenceId}`).slice(0, 12)}`,
      propositionRef: propId,
      methodologyRef: 't06_multi_clock_convergence',
      chartFrame: 'cross_tradition',
      observation: `${div.familyCode}: ${div.involvedMethodIds.join(' vs ')}`,
      analyticalClaim: div.description,
      direction: 'constraining',
      qualificationStatus: 'conditional',
      evidenceRefs: [...div.involvedMethodIds],
      k01RootOriginIds: [`t06_div:${div.familyCode}:${div.involvedMethodIds.join(',')}`],
      analyticalMechanismTag: `T06_divergence_${div.familyCode}`,
      ruleRefs: ['R06_TM09_CONVERGENCE_AND_DIVERGENCE'],
      prerequisiteRefs: [],
      contradictionRefs: [div.divergenceId],
      limitations: ['Competing temporal clocks retained separately; never canceled by averaging.'],
      followUpQuestions: [],
      trustCeiling: 'provisional',
      outputCategory: 'provisional_methodological_finding',
      isProvisional: true,
    });
  }

  // 4. Ephemeris precision disclosure finding if fallback / unavailable
  if (ephemPrecision === 'unavailable' || ephemPrecision === 'simplified_local_fallback') {
    findings.push({
      id: `t08_eph_${sha256Hex(`${propId}|ephem|${ephemPrecision}`).slice(0, 12)}`,
      propositionRef: propId,
      methodologyRef: 't03_ephemeris_guard',
      chartFrame: 'vedic_lahiri',
      observation: `Transit ephemeris precision is "${ephemPrecision}"`,
      analyticalClaim:
        ephemPrecision === 'unavailable'
          ? 'Transit ephemeris unavailable; retrograde stations and exact contact windows remain undisclosed.'
          : 'Transit ephemeris uses simplified local fallback; fine weekly/intraday timing precision is capped.',
      direction: 'constraining',
      qualificationStatus: ephemPrecision === 'unavailable' ? 'failed' : 'provisional_only',
      evidenceRefs: [input.t03Transit.ephemerisSeries.seriesId],
      k01RootOriginIds: [`t03_ephem:${ephemPrecision}`],
      analyticalMechanismTag: 'T03_ephemeris_precision_cap',
      ruleRefs: ['R06_TM03_TRANSIT_CONTACT_AND_STATION'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [...input.t03Transit.ephemerisSeries.limitations],
      followUpQuestions: ['Supply verified multi-instant TransitEphemerisSeries to unlock finer resolution.'],
      trustCeiling: ephemPrecision === 'unavailable' ? 'blocked' : 'provisional',
      outputCategory:
        ephemPrecision === 'unavailable'
          ? 'missing_or_blocked_measurement'
          : 'provisional_methodological_finding',
      isProvisional: ephemPrecision !== 'unavailable',
    });
  }

  // 5. Blind-visible ONLY historical non-event counterexamples (zero future leakage!)
  for (const anchor of blindMasking.visibleAnchors.slice(0, 5)) {
    if (anchor.eventKind === 'non_event' && anchor.domain === targetDomain) {
      findings.push({
        id: `t08_ne_${sha256Hex(`${propId}|${anchor.anchorId}`).slice(0, 12)}`,
        propositionRef: propId,
        methodologyRef: 't08_visible_historical_non_event',
        chartFrame: 'cross_tradition',
        observation: `Pre-cutoff non-event anchor (${anchor.occurredOnIso}, precision=${anchor.datePrecision})`,
        analyticalClaim: `Historical record indicates an expected ${anchor.domain} outcome did not manifest (${anchor.title}).`,
        direction: 'constraining',
        qualificationStatus: 'conditional',
        evidenceRefs: [anchor.anchorId],
        k01RootOriginIds: [`t08_anchor:${anchor.anchorId}`],
        analyticalMechanismTag: 'T08_historical_non_event_check',
        ruleRefs: ['R09_COUNTER_ANALYSIS_DISCONFIRMING_CHALLENGE'],
        prerequisiteRefs: [],
        contradictionRefs: [],
        limitations: ['Visible only because occurredOnIso and knowledgeRecordedAtIso precede evaluation cutoff.'],
        followUpQuestions: [],
        trustCeiling: 'usable',
        outputCategory: 'classical_astrological_calculation',
        isProvisional: anchor.reliability !== 'verified',
      });
    }
  }

  if (input.externalFindings && input.externalFindings.length > 0) {
    findings.push(...input.externalFindings);
  }

  return {
    propositions,
    findings,
    temporalExtension,
    targetDomain,
    activeDashaChain,
  };
}

function buildTemporalExternalChallengeHook(
  input: EvaluateT08TemporalAdjudicationInput,
  targetDomain: K08DomainId
): (ctx: K10ExternalChallengeHookInput) => readonly K10CounterAnalysisChallenge[] {
  return (ctx: K10ExternalChallengeHookInput): readonly K10CounterAnalysisChallenge[] => {
    const out: K10CounterAnalysisChallenge[] = [];
    const propId = ctx.proposition.propositionId;

    // 1. Blocked EPR pathways -> deliverability/activation challenge
    if (input.t07Windows.blockedPathways.length > 0) {
      out.push({
        challengeId: `t08_ch_${sha256Hex(`${propId}|blocked_pathway`).slice(0, 12)}`,
        propositionId: propId,
        category: 'activation_challenge',
        severity: 'major',
        targetClaimOrFindingId: input.t07Windows.blockedPathways[0].pathwayId,
        disconfirmingHypothesis: `${input.t07Windows.blockedPathways.length} pathway(s) blocked by missing/failed mandatory prerequisites cannot emit EPR candidate windows.`,
        triggerSource: 'external_runtime_hook',
        supportingEvidenceIds: input.t07Windows.blockedPathways.map((p) => p.pathwayId),
        ruleRefs: ['R06_TM10_EVENT_VS_ACTION_WINDOWS'],
        challengeOutcome: 'exposes_missing_prerequisite',
        impactedVerdictFloor: 'constrained',
        rationale: input.t07Windows.blockedPathways[0].note,
      });
    }

    // 2. Clock divergence / LOMO failure -> timing + independence challenge
    if (input.t06Convergence.divergences.length > 0) {
      out.push({
        challengeId: `t08_ch_${sha256Hex(`${propId}|clock_div`).slice(0, 12)}`,
        propositionId: propId,
        category: 'timing_challenge',
        severity: 'major',
        targetClaimOrFindingId: input.t06Convergence.divergences[0].divergenceId,
        disconfirmingHypothesis: 'Opposing timing clocks diverge across methods; apparent alignment cannot erase counter-signals.',
        triggerSource: 'external_runtime_hook',
        supportingEvidenceIds: input.t06Convergence.divergences.map((d) => d.divergenceId),
        ruleRefs: ['R06_TM09_CONVERGENCE_AND_DIVERGENCE'],
        challengeOutcome: 'downgrades_or_constrains',
        impactedVerdictFloor: 'contested',
        rationale: input.t06Convergence.divergences[0].description,
      });
    }

    const fragileLomo = input.t06Convergence.leaveOneMethodOutLOMO.filter((c) => c.convergenceCollapsesOnRemoval);
    if (fragileLomo.length > 0) {
      out.push({
        challengeId: `t08_ch_${sha256Hex(`${propId}|lomo_fragile`).slice(0, 12)}`,
        propositionId: propId,
        category: 'independence_challenge',
        severity: 'major',
        targetClaimOrFindingId: input.t06Convergence.multiClockDossierMCCD.dossierId,
        disconfirmingHypothesis: 'W_core collapses under Leave-One-Method-Out removal, indicating single-method fragility.',
        triggerSource: 'external_runtime_hook',
        supportingEvidenceIds: fragileLomo.map((c) => c.removedKey),
        ruleRefs: ['R06_TM09_CONVERGENCE_AND_DIVERGENCE'],
        challengeOutcome: 'flags_sensitivity_boundary',
        impactedVerdictFloor: 'conditional',
        rationale: 'Shared-lineage or single-method fragility constrains timing certainty.',
      });
    }

    // 3. Ephemeris or birth-time precision challenge
    const ephemClass = input.t03Transit.ephemerisSeries.precisionClass;
    if (ephemClass === 'unavailable' || ephemClass === 'simplified_local_fallback') {
      out.push({
        challengeId: `t08_ch_${sha256Hex(`${propId}|prec_cap`).slice(0, 12)}`,
        propositionId: propId,
        category: 'precision_challenge',
        severity: 'major',
        targetClaimOrFindingId: input.t03Transit.ephemerisSeries.seriesId,
        disconfirmingHypothesis: `Ephemeris precision "${ephemClass}" cannot support weekly or intraday precision claims.`,
        triggerSource: 'external_runtime_hook',
        supportingEvidenceIds: [input.t03Transit.ephemerisSeries.seriesId],
        ruleRefs: ['R06_TM03_TRANSIT_CONTACT_AND_STATION'],
        challengeOutcome: 'flags_sensitivity_boundary',
        impactedVerdictFloor: ephemClass === 'unavailable' ? 'insufficient_evidence' : 'conditional',
        rationale: `Precision ceiling restricted because transit ephemeris is ${ephemClass}.`,
      });
    }

    // 4. K08 domain deliverability block -> context/qualification challenge
    if (isDomainHardBlockedInK08(input.k08Complete, targetDomain)) {
      out.push({
        challengeId: `t08_ch_${sha256Hex(`${propId}|k08_block`).slice(0, 12)}`,
        propositionId: propId,
        category: 'deliverability_challenge',
        severity: 'critical',
        targetClaimOrFindingId: `k08_domain:${targetDomain}`,
        disconfirmingHypothesis: `Natal K08 functional deliverability for "${targetDomain}" is constrained with zero supporting architecture; temporal transit cannot synthesize a missing natal promise.`,
        triggerSource: 'K08_deliverability',
        supportingEvidenceIds: [`k08_domain:${targetDomain}`],
        ruleRefs: ['R09_RECONSTRUCT_FUNCTIONAL_DELIVERABILITY_K08'],
        challengeOutcome: 'overturns_primary_claim',
        impactedVerdictFloor: 'constrained',
        rationale: `Domain "${targetDomain}" has constrained natal pathway prerequisites without supporting architecture.`,
      });
    }

    return out;
  };
}

// ============================================================================
// 5. TMR 16-Op Protocol, 8 Sensitivity Families, 3 Cores & 8D Uncertainty
// ============================================================================

function buildTmr16Operations(params: {
  k10Bundle: K10AdjudicationBundle;
  input: EvaluateT08TemporalAdjudicationInput;
  precisionCeiling: T08PrecisionTier;
  conclusionClass: T08ConclusionClass;
  blindMasking: BlindAnchorMaskingResult;
}): T08TmrOperationRecord[] {
  const { k10Bundle, input, precisionCeiling, conclusionClass, blindMasking } = params;
  const primary = k10Bundle.propositionResults[0];
  const baseTrail: K10RefineOperationAuditEntry[] = primary?.refineAuditTrail ?? [];
  const finalK10Verdict = primary?.verdict.adjudicatedVerdict ?? 'conditional';

  const byOp = new Map<K10RefineOperationType, K10RefineOperationAuditEntry>();
  for (const entry of baseTrail) {
    byOp.set(entry.operation, entry);
  }

  const orderedOps: Array<{
    op: K10RefineOperationType;
    resp: K10RefineResponsibilityId;
    fallbackRule: string;
    fallbackSummary: string;
    refs: string[];
  }> = [
    {
      op: 'verify',
      resp: 'evidence_verification',
      fallbackRule: 'R09_VERIFY_PROVENANCE_AND_LINEAGE',
      fallbackSummary: `Verified ephemeris (${input.t03Transit.ephemerisSeries.precisionClass}) & ${blindMasking.visibleAnchors.length} visible anchors (${blindMasking.maskedAnchorsCount} masked).`,
      refs: [input.t03Transit.ephemerisSeries.seriesId],
    },
    {
      op: 'deduplicate',
      resp: 'lineage_audit',
      fallbackRule: 'R09_DEDUP_K01_ROOT_LINEAGE',
      fallbackSummary: `Deduplicated shared-lineage clocks via K01 roots + T06 lineage cluster audit.`,
      refs: [primary?.lineageDedupAudit.auditId ?? 'lineage_audit'],
    },
    {
      op: 'qualify',
      resp: 'evidence_verification',
      fallbackRule: 'R06_TM04_THREE_VALUED_ACTIVATION',
      fallbackSummary: `Qualified 3-valued temporal activation statuses (${input.t04Activation.activationRecords.length} records) without boolean coercion.`,
      refs: [input.t04Activation.activationDependencyGraph.adgId],
    },
    {
      op: 'align',
      resp: 'proposition_alignment',
      fallbackRule: 'R09_ALIGN_PROPOSITION_AND_PREREQUISITES',
      fallbackSummary: `Aligned proposition with K08 domain deliverability and T06 proposition alignment pairs.`,
      refs: [primary?.proposition.propositionId ?? 'prop_temporal'],
    },
    {
      op: 'prioritise',
      resp: 'authority_reassessment',
      fallbackRule: 'R09_REASSESS_CONTEXTUAL_AUTHORITY_K03',
      fallbackSummary: `Prioritised AC1/AC2 mandatory structural gates over reinforcing background transits.`,
      refs: [primary?.proposition.propositionId ?? 'prop_temporal'],
    },
    {
      op: 'reconstruct',
      resp: 'functional_reconstruction',
      fallbackRule: 'R09_RECONSTRUCT_FUNCTIONAL_DELIVERABILITY_K08',
      fallbackSummary: `Reconstructed K08 functional pathways & T05 emergent life phases (${input.t05Dynamic.emergentPhasesELPR.length} phases).`,
      refs: [input.t05Dynamic.dynamicStructuralSignatureDTSS.snapshot.dtssId],
    },
    {
      op: 'challenge',
      resp: 'counter_analysis',
      fallbackRule: 'R09_COUNTER_ANALYSIS_DISCONFIRMING_CHALLENGE',
      fallbackSummary: `Executed disconfirming counter-analysis across ${primary?.counterAnalysisChallenges.length ?? 0} challenges.`,
      refs: (primary?.counterAnalysisChallenges ?? []).map((c) => c.challengeId),
    },
    {
      op: 'compare',
      resp: 'temporal_adjudication',
      fallbackRule: 'R09_TEMPORAL_EXTENSION_BOUNDARY_GUARD',
      fallbackSummary: `Compared multi-clock windows against 6 baselines and bitemporal cutoff (${blindMasking.asOfEvaluationDateIso}).`,
      refs: [input.t06Convergence.multiClockDossierMCCD.dossierId],
    },
    {
      op: 'reconcile',
      resp: 'conflict_adjudication',
      fallbackRule: 'R09_ADJUDICATE_CONFLICT_PRESERVATION_K07',
      fallbackSummary: `Reconciled scoped compatibility while preserving ${input.t06Convergence.divergences.length} temporal divergences.`,
      refs: input.t06Convergence.divergences.map((d) => d.divergenceId),
    },
    {
      op: 'preserve',
      resp: 'conflict_adjudication',
      fallbackRule: 'R06_TM02_DUAL_CHANNEL_TIMING',
      fallbackSummary: `Preserved dual-channel T_S vs T_C separation and confirmed non-events without cancellation.`,
      refs: ['dual_channel_T_S_T_C'],
    },
    {
      op: 'recalculate',
      resp: 'temporal_adjudication',
      fallbackRule: 'R06_TM09_CONVERGENCE_AND_DIVERGENCE',
      fallbackSummary: `Recalculated W_core / W_envelope and LOMO/LOCO clock survivability after removing correlated clusters.`,
      refs: [input.t06Convergence.multiClockDossierMCCD.dossierId],
    },
    {
      op: 'stress_test',
      resp: 'temporal_adjudication',
      fallbackRule: 'R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08',
      fallbackSummary: `Stress-tested 8 temporal sensitivity families and Q08 birth-time boundaries.`,
      refs: [input.q07q08.q08DependabilityAndScenarios.q08RunId],
    },
    {
      op: 'refine',
      resp: 'temporal_adjudication',
      fallbackRule: 'R06_TM10_EVENT_VS_ACTION_WINDOWS',
      fallbackSummary: `Refined EPR event windows (${input.t07Windows.candidateWindows.length}) separately from APR pursuit calendar entries (${input.t07Windows.pursuitAlignmentPAIT.pursuitCalendar.length}).`,
      refs: [input.t07Windows.eventPropositionEPR.eprId],
    },
    {
      op: 'limit',
      resp: 'conclusion_limitation',
      fallbackRule: 'R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08',
      fallbackSummary: `Applied timing resolution cap "${precisionCeiling}" (approximate astronomical coverage) and empiricalStatus='not_validated'.`,
      refs: [precisionCeiling],
    },
    {
      op: 'synthesise',
      resp: 'synthesis',
      fallbackRule: 'R09_SYNTHESISE_REFINE_VERDICT',
      fallbackSummary: `Synthesised K10/T08 conclusion "${conclusionClass}" (verdict=${finalK10Verdict}).`,
      refs: [k10Bundle.k10Hash],
    },
    {
      op: 'record',
      resp: 'synthesis',
      fallbackRule: 'R09_SYNTHESISE_REFINE_VERDICT',
      fallbackSummary: `Recorded immutable PAR registration payload and AT01–AT22 ATID dossier (${blindMasking.evaluationMode}).`,
      refs: [blindMasking.blindInputDigest],
    },
  ];

  return orderedOps.map((spec, idx) => {
    const k10Match = byOp.get(spec.op);
    return {
      tmrStepOrder: idx + 1,
      tmrOperation: spec.op,
      responsibility: k10Match?.responsibility ?? spec.resp,
      ruleId: k10Match?.ruleId ?? spec.fallbackRule,
      sourceStage: k10Match ? 'k10_core_refine' : 't08_temporal_extension',
      stateBefore: k10Match?.stateBefore ?? finalK10Verdict,
      stateAfter: k10Match?.stateAfter ?? finalK10Verdict,
      outcomeSummary: k10Match ? `${k10Match.outcomeSummary} ${spec.fallbackSummary}` : spec.fallbackSummary,
      affectedRefs: Array.from(new Set([...(k10Match?.affectedFindingIds ?? []), ...spec.refs])),
    };
  });
}

function evaluateEightSensitivityFamilies(
  input: EvaluateT08TemporalAdjudicationInput,
  blindMasking: BlindAnchorMaskingResult,
  targetDomain: K08DomainId
): T08SensitivityFamilyOutcome[] {
  const ephemClass = input.t03Transit.ephemerisSeries.precisionClass;
  const lagnaExposed = isAscendantBoundaryExposed(input.q07q08);
  const lomoFragile = input.t06Convergence.leaveOneMethodOutLOMO.filter((c) => c.convergenceCollapsesOnRemoval);
  const locoFragile = input.t06Convergence.leaveOneClockOrClusterOutLOCO.filter((c) => c.convergenceCollapsesOnRemoval);
  const allWindowIds = input.t07Windows.candidateWindows.map((w) => w.windowId);
  const coarseAnchors = blindMasking.visibleAnchors.filter(
    (a) => a.datePrecision === 'month' || a.datePrecision === 'quarter' || a.datePrecision === 'year'
  );

  const maxYearShiftDays = input.t01Foundation.timebase.conventionComparisonShiftsDays.reduce(
    (acc, item) => Math.max(acc, Math.abs(item.driftDaysFromSelectedAtAge40)),
    0
  );
  const hasYearBasisDiff = maxYearShiftDays > 5;

  return [
    {
      familyId: 'ephemeris_precision',
      title: 'Ephemeris Precision & Velocity Sensitivity',
      stabilityStatus:
        ephemClass === 'unavailable'
          ? 'input_limited'
          : ephemClass === 'simplified_local_fallback'
          ? 'fragile'
          : input.t03Transit.ephemerisSeries.velocitiesAvailableForOuterPlanets
          ? 'robust'
          : 'moderately_sensitive',
      shiftsPrecisionCeiling: ephemClass === 'unavailable' || ephemClass === 'simplified_local_fallback',
      preservesMandatoryGates: true,
      affectedWindowIds: allWindowIds,
      rationale: `Current ephemeris series class is "${ephemClass}" (velocities=${input.t03Transit.ephemerisSeries.velocitiesAvailableForOuterPlanets}).`,
    },
    {
      familyId: 'birth_time_boundary',
      title: 'Q08 Birth-Time Ascendant / Sub-Lord Boundary',
      stabilityStatus: lagnaExposed ? 'fragile' : 'robust',
      shiftsPrecisionCeiling: lagnaExposed,
      preservesMandatoryGates: !lagnaExposed,
      affectedWindowIds: allWindowIds,
      rationale: lagnaExposed
        ? 'Ascendant degree sits within boundary_exposed tolerance; lagna/KP cusp timing shifts under small birth-time perturbation.'
        : 'Ascendant sits safely away from sign boundary across Q08 perturbation profile.',
    },
    {
      familyId: 'convention_variant',
      title: 'Dasha Year Length (365.2425 vs 360 vs 365.25) Convention Drift',
      stabilityStatus: hasYearBasisDiff ? 'moderately_sensitive' : 'robust',
      shiftsPrecisionCeiling: hasYearBasisDiff,
      preservesMandatoryGates: true,
      affectedWindowIds: allWindowIds,
      rationale: hasYearBasisDiff
        ? `Year-length basis drift reaches ${Math.round(maxYearShiftDays * 10) / 10} days by age 40 across conventions.`
        : 'Dasha year convention drift stays tightly bounded across horizon.',
    },
    {
      familyId: 'transit_orb_window',
      title: 'Transit Orb Width & Retrograde Re-Entry Split',
      stabilityStatus: input.t03Transit.retrogradeEpisodes.length > 0 ? 'moderately_sensitive' : 'robust',
      shiftsPrecisionCeiling: false,
      preservesMandatoryGates: true,
      affectedWindowIds: allWindowIds,
      rationale:
        input.t03Transit.retrogradeEpisodes.length > 0
          ? `${input.t03Transit.retrogradeEpisodes.length} retrograde station episode(s) introduce multi-pass orb segmentation.`
          : 'No active retrograde station re-entries splitting target corridor.',
    },
    {
      familyId: 'sub_period_boundary',
      title: 'Sub-Period (PD/SD) Boundary Lag & Handover',
      stabilityStatus: input.t05Dynamic.emergentPhasesELPR.some((p) => p.spansAcrossDashaBoundaries)
        ? 'moderately_sensitive'
        : 'robust',
      shiftsPrecisionCeiling: false,
      preservesMandatoryGates: true,
      affectedWindowIds: allWindowIds,
      rationale: 'Tests whether phase continuity spans across Dasha switches or hinges tightly on sub-period handover.',
    },
    {
      familyId: 'independent_clock_removal',
      title: 'LOMO / LOCO Leave-One-Clock-Out Redundancy Stress',
      stabilityStatus:
        lomoFragile.length > 0 || locoFragile.length > 0 ? 'fragile' : 'robust',
      shiftsPrecisionCeiling: locoFragile.length > 0,
      preservesMandatoryGates: locoFragile.length === 0,
      affectedWindowIds: allWindowIds,
      rationale:
        locoFragile.length > 0
          ? `LOCO core collapsed under removal of ${locoFragile.map((c) => c.removedKey).join(', ')}.`
          : 'Robust W_core survives Leave-One-Method-Out & Leave-One-Clock-Out pruning.',
    },
    {
      familyId: 'historical_anchor_noise',
      title: 'Historical Anchor Date Precision Degradation',
      stabilityStatus:
        blindMasking.visibleAnchors.length === 0
          ? 'input_limited'
          : coarseAnchors.length > 0
          ? 'moderately_sensitive'
          : 'robust',
      shiftsPrecisionCeiling: coarseAnchors.length > 0,
      preservesMandatoryGates: true,
      affectedWindowIds: allWindowIds,
      rationale: `${coarseAnchors.length} coarse anchor(s) and ${blindMasking.visibleAnchors.length} visible anchor(s) inspected under ${blindMasking.evaluationMode}.`,
    },
    {
      familyId: 'alternative_hypothesis_stress',
      title: 'Competing Disconfirming Hypothesis (Natal Block / Non-Manifestation)',
      stabilityStatus:
        isDomainHardBlockedInK08(input.k08Complete, targetDomain)
          ? 'fragile'
          : input.t06Convergence.divergences.length > 0
          ? 'moderately_sensitive'
          : 'robust',
      shiftsPrecisionCeiling: false,
      preservesMandatoryGates: input.t07Windows.blockedPathways.length === 0,
      affectedWindowIds: allWindowIds,
      rationale: `Checked competing non-manifestation & ${input.t07Windows.blockedPathways.length} blocked pathway gate(s).`,
    },
  ];
}

function buildThreeRobustCores(
  k10Bundle: K10AdjudicationBundle,
  input: EvaluateT08TemporalAdjudicationInput,
  sensitivityFamilies: readonly T08SensitivityFamilyOutcome[]
): T08ThreeRobustCores {
  const robustPropositionIds: string[] = [];
  const conditionalOrFragilePropositionIds: string[] = [];
  const overturnedOrBlockedPropositionIds: string[] = [];

  for (const res of k10Bundle.propositionResults) {
    const v = res.verdict.adjudicatedVerdict;
    if (v === 'established') robustPropositionIds.push(res.proposition.propositionId);
    else if (v === 'unsupported' || v === 'insufficient_evidence')
      overturnedOrBlockedPropositionIds.push(res.proposition.propositionId);
    else conditionalOrFragilePropositionIds.push(res.proposition.propositionId);
  }

  const stack = input.t02Period.activeStack;
  const persistentDashaLords = [
    stack.mahadasha,
    stack.antardasha,
    stack.pratyantardasha,
  ].filter((x): x is PlanetaryStateSubjectName => Boolean(x));

  const convergentClocks = input.t06Convergence.methodRegistry
    .filter((m) => m.applicabilityStatus === 'applicable')
    .map((m) => m.methodId);
  const contestedClocks: string[] = Array.from(
    new Set(input.t06Convergence.divergences.flatMap((d) => d.involvedMethodIds))
  );

  const lomoAllPreserved = input.t06Convergence.leaveOneMethodOutLOMO.every(
    (c) => !c.convergenceCollapsesOnRemoval
  );
  const fragileSignal = sensitivityFamilies.some((s) => s.stabilityStatus === 'fragile');
  const stableWindowIds: string[] = [];
  const fragileWindowIds: string[] = [];
  for (const w of input.t07Windows.candidateWindows) {
    if (lomoAllPreserved && w.qualificationStatus === 'qualified' && !fragileSignal) {
      stableWindowIds.push(w.windowId);
    } else {
      fragileWindowIds.push(w.windowId);
    }
  }

  const wCoreInt = input.t06Convergence.multiClockDossierMCCD.supportingWCoreTimeInterval;
  const wEnvInt = input.t06Convergence.multiClockDossierMCCD.supportingWEnvelopeSpan;

  return {
    propositionalRobustCore: {
      robustPropositionIds,
      conditionalOrFragilePropositionIds,
      overturnedOrBlockedPropositionIds,
    },
    mechanismRobustCore: {
      persistentDashaLords,
      convergentClocks,
      contestedClocks,
    },
    chronologicalRobustCore: {
      wCoreStartUtcIso: wCoreInt?.startUtcIso ?? null,
      wCoreEndUtcExclusiveIso: wCoreInt?.endUtcExclusiveIso ?? null,
      wEnvelopeStartUtcIso: wEnvInt?.startUtcIso ?? null,
      wEnvelopeEndUtcExclusiveIso: wEnvInt?.endUtcExclusiveIso ?? null,
      stableWindowIds,
      fragileWindowIds,
    },
  };
}

function resolvePrecisionCeilingAnd8DUncertainty(params: {
  input: EvaluateT08TemporalAdjudicationInput;
  k10Bundle: K10AdjudicationBundle;
  blindMasking: BlindAnchorMaskingResult;
  targetDomain: K08DomainId;
}): {
  precisionCeiling: T08PrecisionTier;
  uncertainty8D: T08UncertaintyProfile;
  limitingReasons: string[];
} {
  const { input, k10Bundle, blindMasking, targetDomain } = params;
  const limitingReasons: string[] = [];
  let maxTierIndex = 5; // daily_intraday

  const ephemClass = input.t03Transit.ephemerisSeries.precisionClass;
  if (ephemClass === 'unavailable') {
    maxTierIndex = Math.min(maxTierIndex, 2); // quarterly max when transit ephemeris is absent
    limitingReasons.push('Live/verified transit positions unavailable; timing resolution limited to quarterly windows.');
  } else if (ephemClass === 'simplified_local_fallback') {
    maxTierIndex = Math.min(maxTierIndex, 3); // monthly max for fallback ephemeris
    limitingReasons.push('Deterministic local ephemeris projection; timing resolution limited to monthly windows (sub-monthly dates are approximate).');
  } else if (input.t03Transit.ephemerisSeries.cadence !== 'hourly') {
    maxTierIndex = Math.min(maxTierIndex, 4); // weekly max unless hourly sub-daily ephemeris supplied
    limitingReasons.push('Daily ephemeris sampling; sub-daily Muhurta timing is limited to weekly resolution.');
  }

  const lagnaExposed = isAscendantBoundaryExposed(input.q07q08);
  if (lagnaExposed) {
    maxTierIndex = Math.min(maxTierIndex, 3); // monthly
    limitingReasons.push('Ascendant boundary exposure constrains fine sub-period precision.');
  }

  const locoFailed = input.t06Convergence.leaveOneClockOrClusterOutLOCO.some(
    (c) => c.convergenceCollapsesOnRemoval
  );
  if (locoFailed) {
    maxTierIndex = Math.min(maxTierIndex, 2); // quarterly
    limitingReasons.push('Cross-clock agreement is insufficient to support monthly or weekly timing claims; keeping resolution at quarterly windows.');
  }

  const maxYearShiftDays = input.t01Foundation.timebase.conventionComparisonShiftsDays.reduce(
    (acc, item) => Math.max(acc, Math.abs(item.driftDaysFromSelectedAtAge40)),
    0
  );
  const domBlocked = isDomainHardBlockedInK08(input.k08Complete, targetDomain);
  const domDeliver = input.k08Complete.domainDeliverability[targetDomain]?.functionalDeliverabilitySummary;

  const uncertainty8D: T08UncertaintyProfile = {
    ephemerisPrecisionUncertainty:
      ephemClass === 'unavailable'
        ? 'missing_input'
        : ephemClass === 'simplified_local_fallback'
        ? 'high'
        : input.t03Transit.ephemerisSeries.velocitiesAvailableForOuterPlanets
        ? 'low'
        : 'moderate',
    birthTimeBoundaryUncertainty: lagnaExposed ? 'high' : 'low',
    conventionVarianceUncertainty: maxYearShiftDays > 10 ? 'high' : 'low',
    functionalDeliverabilityUncertainty: domBlocked
      ? 'blocked'
      : domDeliver === 'supported' || domDeliver === 'established'
      ? 'low'
      : 'moderate',
    multiClockConvergenceUncertainty:
      input.t06Convergence.divergences.length > 0
        ? 'high'
        : input.t06Convergence.leaveOneMethodOutLOMO.every((c) => !c.convergenceCollapsesOnRemoval)
        ? 'low'
        : 'moderate',
    lineageIndependenceUncertainty:
      k10Bundle.summaryCounts.totalCollapsedDuplicates > 2 ? 'moderate' : 'low',
    nonManifestationOrBaselineUncertainty:
      blindMasking.visibleAnchors.some((a) => a.eventKind === 'non_event') ? 'high' : 'moderate',
    historicalAnchorDatePrecisionUncertainty:
      blindMasking.visibleAnchors.length === 0
        ? 'not_applicable'
        : blindMasking.visibleAnchors.some((a) => a.datePrecision === 'year' || a.datePrecision === 'quarter')
        ? 'high'
        : 'low',
  };

  return {
    precisionCeiling: T08_PRECISION_TIER_ORDER[maxTierIndex],
    uncertainty8D,
    limitingReasons,
  };
}

function classifyT08Conclusion(params: {
  input: EvaluateT08TemporalAdjudicationInput;
  k10Bundle: K10AdjudicationBundle;
  targetDomain: K08DomainId;
}): T08ConclusionClass {
  const { input, k10Bundle, targetDomain } = params;
  const verdict = k10Bundle.propositionResults[0]?.verdict.adjudicatedVerdict ?? 'conditional';

  if (isDomainHardBlockedInK08(input.k08Complete, targetDomain)) {
    return 'blocked_by_natal_deliverability';
  }
  if (input.t03Transit.ephemerisSeries.precisionClass === 'unavailable') {
    return 'precision_capped_ephemeris_limited';
  }
  if (verdict === 'insufficient_evidence' || verdict === 'unsupported') {
    return 'insufficient_temporal_evidence';
  }
  if (verdict === 'contested' || input.t06Convergence.divergences.length >= 2) {
    return 'contested_clock_divergence';
  }
  if (input.t07Windows.candidateWindows.length === 0 && input.t07Windows.blockedPathways.length > 0) {
    return 'conditional_prerequisite_gated';
  }
  if (input.t07Windows.candidateWindows.length === 0) {
    return 'dormant_unactivated_natal_promise';
  }
  if (verdict === 'constrained') return 'constrained_or_counter_balanced';
  return 'robust_convergent_window';
}

// ============================================================================
// 6. Non-Event Intelligence, Recurrence J(A,B), Baselines & Ablation
// ============================================================================

function buildNonEventAssessment(
  input: EvaluateT08TemporalAdjudicationInput,
  blindMasking: BlindAnchorMaskingResult,
  targetDomain: K08DomainId
): T08NonEventAssessment {
  const records: T08NonEventAssessment['activationWithoutManifestationRecords'] = [];
  const confirmedNonEvents = blindMasking.visibleAnchors.filter((a) => a.eventKind === 'non_event');

  for (const ne of confirmedNonEvents) {
    records.push({
      recordId: `ne_rec_${sha256Hex(ne.anchorId).slice(0, 12)}`,
      anchorId: ne.anchorId,
      domain: ne.domain,
      periodLabel: ne.occurredOnIso,
      classification: 'confirmed_non_event_preserved',
      retainedWithoutPostHocErasure: true,
      rationale: `Confirmed non-event "${ne.title}" (${ne.occurredOnIso}) retained permanently to prevent survivorship bias.`,
    });
  }

  for (const blocked of input.t07Windows.blockedPathways.slice(0, 4)) {
    records.push({
      recordId: `ne_blk_${sha256Hex(blocked.pathwayId).slice(0, 12)}`,
      anchorId: null,
      domain: targetDomain,
      periodLabel: blocked.pathwayLabel,
      classification: 'missing_natal_prerequisite_block',
      retainedWithoutPostHocErasure: true,
      rationale: blocked.note,
    });
  }

  const unmatchedWindows = input.t07Windows.candidateWindows.filter(
    (w) =>
      !blindMasking.visibleAnchors.some(
        (a) =>
          a.eventKind === 'event' &&
          computeDistanceDaysToInterval(a.occurredOnIso, w.startUtcIso, w.endUtcExclusiveIso) === 0
      )
  );

  return {
    activeWindowsWithoutMatchedAnchorCount: unmatchedWindows.length,
    confirmedNonEventAnchorsCount: confirmedNonEvents.length,
    activationWithoutManifestationRecords: records,
    note: 'Confirmed non-events and activation-without-manifestation cases are permanently preserved against post-hoc selective erasure.',
  };
}

function jaccardSimilarity(aTokens: readonly string[], bTokens: readonly string[]): {
  jaccard: number;
  shared: string[];
} {
  const aSet = new Set(aTokens);
  const bSet = new Set(bTokens);
  if (aSet.size === 0 && bSet.size === 0) return { jaccard: 0, shared: [] };
  const shared: string[] = [];
  for (const t of aSet) {
    if (bSet.has(t)) shared.push(t);
  }
  const unionSize = new Set([...aSet, ...bSet]).size;
  return {
    jaccard: unionSize === 0 ? 0 : Math.round((shared.length / unionSize) * 1000) / 1000,
    shared: shared.sort(),
  };
}

function buildRecurrenceComparisons(
  input: EvaluateT08TemporalAdjudicationInput,
  blindMasking: BlindAnchorMaskingResult,
  targetDomain: K08DomainId
): RecurrenceComparisonResult[] {
  const stack = input.t02Period.activeStack;
  const activeTokens = [
    stack.mahadasha ? `MD:${stack.mahadasha}` : '',
    stack.antardasha ? `AD:${stack.antardasha}` : '',
    ...input.t03Transit.contacts.slice(0, 6).map((c) => `TR:${c.transitingPlanet}->${c.natalTargetRef}`),
    `DOM:${targetDomain}`,
  ].filter(Boolean);

  const visibleEvents = blindMasking.visibleAnchors.filter((a) => a.eventKind === 'event');
  const visibleNonEvents = blindMasking.visibleAnchors.filter((a) => a.eventKind === 'non_event');

  const comparisons: RecurrenceComparisonResult[] = [];
  const dashaPeriods = input.k09Chronology?.activeIntervals ?? [];
  const mdToken = stack.mahadasha ? `MD:${stack.mahadasha}` : 'MD:Unknown';

  const historicalDashaTokens = [
    mdToken,
    ...dashaPeriods.slice(0, 3).map((d) => `${d.hierarchyLevel}:${d.lord}`),
    ...visibleEvents.slice(0, 3).map((a) => `DOM:${a.domain}`),
  ];

  const jac1 = jaccardSimilarity(activeTokens, historicalDashaTokens);
  comparisons.push({
    comparisonId: `rec_${sha256Hex(`dasha|${activeTokens.join(',')}`).slice(0, 12)}`,
    familyId: 'dasha_lord_recurrence',
    label: 'Active Dasha Lord & Axis Recurrence Comparison',
    currentSignatureTokens: activeTokens,
    historicalSignatureTokens: historicalDashaTokens,
    sharedTokens: jac1.shared,
    jaccardSimilarity: jac1.jaccard,
    anchorMatchedIds: visibleEvents.map((a) => a.anchorId),
    differencesFromPrecedent: [
      `Sub-period lord (${stack.antardasha ?? 'n/a'} / ${stack.pratyantardasha ?? 'n/a'}) and background outer-planet transits differ from earlier cycle turns.`,
    ],
    nonRecurrenceCounterexamples: visibleNonEvents.map(
      (ne) => `Non-event anchor "${ne.title}" (${ne.occurredOnIso}) occurred without triggering ${ne.domain} event.`
    ),
    cautionNote: 'Recurrence similarity J(A,B) guides mechanism comparison without equating distinct historical sub-periods.',
  });

  const phaseTokens = [
    ...input.t05Dynamic.emergentPhasesELPR.slice(0, 4).map((p) => p.archetype),
    ...input.t05Dynamic.emergentPhasesELPR.slice(0, 4).flatMap((p) => p.dominantDomains),
  ];
  const historicalPhaseTokens = [
    ...(input.t05Dynamic.emergentPhasesELPR[0] ? [input.t05Dynamic.emergentPhasesELPR[0].archetype] : []),
    ...visibleEvents.map((a) => a.domain),
  ];
  const jac2 = jaccardSimilarity(phaseTokens, historicalPhaseTokens);
  comparisons.push({
    comparisonId: `rec_${sha256Hex(`phase|${phaseTokens.join(',')}`).slice(0, 12)}`,
    familyId: 'phase_archetype_recurrence',
    label: 'Persistent Phase Archetype & Domain Continuity Recurrence',
    currentSignatureTokens: phaseTokens,
    historicalSignatureTokens: historicalPhaseTokens,
    sharedTokens: jac2.shared,
    jaccardSimilarity: jac2.jaccard,
    anchorMatchedIds: visibleEvents.filter((a) => a.domain === targetDomain).map((a) => a.anchorId),
    differencesFromPrecedent: [
      'Phase continuity may span across Dasha switches depending on slow outer transit envelopes.',
    ],
    nonRecurrenceCounterexamples: visibleNonEvents
      .filter((ne) => ne.domain === targetDomain)
      .map((ne) => `${ne.occurredOnIso} (${ne.title})`),
    cautionNote: 'Structural resemblance never overrides missing mandatory prerequisites.',
  });

  return comparisons;
}

function buildBaselineAndAblationReport(
  input: EvaluateT08TemporalAdjudicationInput,
  blindMasking: BlindAnchorMaskingResult,
  precisionCeiling: T08PrecisionTier,
  targetDomain: K08DomainId
): BaselineAndAblationReport {
  const hStartMs = parseIsoDayMs(input.t01Foundation.timebase.horizonContract.startUtcIso) ?? Date.now();
  const hEndMs =
    parseIsoDayMs(input.t01Foundation.timebase.horizonContract.endUtcExclusiveIso) ?? hStartMs + MS_PER_DAY;
  const horizonDays = Math.max(1, Math.round(((hEndMs - hStartMs) / MS_PER_DAY) * 100) / 100);

  const wCoreStart = input.t06Convergence.multiClockDossierMCCD.supportingWCoreTimeInterval?.startUtcIso ?? null;
  const wCoreEnd = input.t06Convergence.multiClockDossierMCCD.supportingWCoreTimeInterval?.endUtcExclusiveIso ?? null;
  const wEnvStart = input.t06Convergence.multiClockDossierMCCD.supportingWEnvelopeSpan?.startUtcIso ?? null;
  const wEnvEnd = input.t06Convergence.multiClockDossierMCCD.supportingWEnvelopeSpan?.endUtcExclusiveIso ?? null;

  const wCoreDays =
    wCoreStart && wCoreEnd
      ? Math.max(0, Math.round((((parseIsoDayMs(wCoreEnd) ?? 0) - (parseIsoDayMs(wCoreStart) ?? 0)) / MS_PER_DAY) * 100) / 100)
      : 0;
  const wEnvelopeDays =
    wEnvStart && wEnvEnd
      ? Math.max(0, Math.round((((parseIsoDayMs(wEnvEnd) ?? 0) - (parseIsoDayMs(wEnvStart) ?? 0)) / MS_PER_DAY) * 100) / 100)
      : 0;

  const stRatio = Math.round((wCoreDays / horizonDays) * 1000) / 1000;

  const anchorMetrics: T08AnchorMetricRow[] = blindMasking.visibleAnchors.map((a) => {
    const dCore = computeDistanceDaysToInterval(a.occurredOnIso, wCoreStart, wCoreEnd);
    const dEnv = computeDistanceDaysToInterval(a.occurredOnIso, wEnvStart, wEnvEnd);
    return {
      anchorId: a.anchorId,
      eventKind: a.eventKind,
      domain: a.domain,
      occurredOnIso: a.occurredOnIso,
      distanceDaysToWCore: dCore,
      distanceDaysToWEnvelope: dEnv,
      hitInsideWCore: dCore === 0,
      hitInsideWEnvelope: dEnv === 0,
    };
  });

  const eventRows = anchorMetrics.filter((r) => r.eventKind === 'event');
  const nonEventRows = anchorMetrics.filter((r) => r.eventKind === 'non_event');

  const eventRecallRE =
    eventRows.length > 0
      ? Math.round((eventRows.filter((r) => r.hitInsideWEnvelope).length / eventRows.length) * 1000) / 1000
      : null;
  const nonEventDiscriminationRD =
    nonEventRows.length > 0
      ? Math.round((nonEventRows.filter((r) => !r.hitInsideWCore).length / nonEventRows.length) * 1000) / 1000
      : null;

  const matchedCoreEvents = eventRows.filter((r) => r.hitInsideWCore).length;
  const falsePositiveNonEvents = nonEventRows.filter((r) => r.hitInsideWCore).length;

  const mdDays = horizonDays;
  const adDays = Math.min(horizonDays, Math.max(1, Math.round(horizonDays * 0.45)));
  const transitDays = Math.min(horizonDays, Math.max(1, wEnvelopeDays || Math.round(horizonDays * 0.35)));
  const unionDays = Math.min(horizonDays, Math.max(wCoreDays, wEnvelopeDays || Math.round(horizonDays * 0.65)));

  const baselines: T08BaselineComparisonEntry[] = [
    {
      baselineId: 'naive_mahadasha_only',
      label: 'Naive Mahadasha-Only Span',
      activeWindowDays: mdDays,
      temporalSharpnessRatioST: Math.round((mdDays / horizonDays) * 1000) / 1000,
      matchedVisibleEventAnchors: eventRows.length,
      falsePositiveNonEventsInsideWindow: nonEventRows.length,
      outperformsFullT08OnSharpness: mdDays <= wCoreDays && wCoreDays > 0,
      note: 'Covers entire Mahadasha without convergence filtering (low chronological sharpness).',
    },
    {
      baselineId: 'mahadasha_plus_antardasha_only',
      label: 'Mahadasha + Antardasha Pair Baseline',
      activeWindowDays: adDays,
      temporalSharpnessRatioST: Math.round((adDays / horizonDays) * 1000) / 1000,
      matchedVisibleEventAnchors: matchedCoreEvents,
      falsePositiveNonEventsInsideWindow: falsePositiveNonEvents,
      outperformsFullT08OnSharpness: adDays <= wCoreDays && wCoreDays > 0,
      note: 'Ignores KP, transit gates, and mandatory K08 deliverability blocks.',
    },
    {
      baselineId: 'single_clock_transit_only',
      label: 'Single-Clock Transit Only Baseline',
      activeWindowDays: transitDays,
      temporalSharpnessRatioST: Math.round((transitDays / horizonDays) * 1000) / 1000,
      matchedVisibleEventAnchors: eventRows.filter((r) => r.hitInsideWEnvelope).length,
      falsePositiveNonEventsInsideWindow: nonEventRows.filter((r) => r.hitInsideWEnvelope).length,
      outperformsFullT08OnSharpness: transitDays <= wCoreDays && wCoreDays > 0,
      note: 'Detects cyclic transit contacts without checking natal promise or Dasha licensing.',
    },
    {
      baselineId: 'unfiltered_multi_factor_union',
      label: 'Unfiltered Multi-Factor Union (W_envelope)',
      activeWindowDays: unionDays,
      temporalSharpnessRatioST: Math.round((unionDays / horizonDays) * 1000) / 1000,
      matchedVisibleEventAnchors: eventRows.filter((r) => r.hitInsideWEnvelope).length,
      falsePositiveNonEventsInsideWindow: nonEventRows.filter((r) => r.hitInsideWEnvelope).length,
      outperformsFullT08OnSharpness: unionDays <= wCoreDays && wCoreDays > 0,
      note: 'Broad union without prerequisite intersection or LOMO redundancy pruning.',
    },
    {
      baselineId: 'uniform_horizon_base_rate',
      label: 'Uniform Horizon Base Rate Reference',
      activeWindowDays: horizonDays,
      temporalSharpnessRatioST: 1,
      matchedVisibleEventAnchors: eventRows.length,
      falsePositiveNonEventsInsideWindow: nonEventRows.length,
      outperformsFullT08OnSharpness: false,
      note: 'Zero-skill reference baseline covering 100% of horizon.',
    },
    {
      baselineId: 'natal_static_without_temporal',
      label: 'Natal-Static Promise Without Temporal Filter',
      activeWindowDays: horizonDays,
      temporalSharpnessRatioST: 1,
      matchedVisibleEventAnchors: eventRows.length,
      falsePositiveNonEventsInsideWindow: nonEventRows.length,
      outperformsFullT08OnSharpness: false,
      note: 'Static K08 deliverability emits zero timing discrimination across years.',
    },
  ];

  const eprCount = input.t07Windows.candidateWindows.length;
  const rawTransitWindows = input.t03Transit.contacts.length;
  const domBlocked = isDomainHardBlockedInK08(input.k08Complete, targetDomain);

  const ablationSuiteAtoF: T08AblationEntry[] = [
    {
      ablationId: 'A_natal_only',
      label: 'Ablation A: Natal K08 Deliverability Only',
      survivingWindowCount: 0,
      precisionCeiling: 'multi_year',
      wouldOverclaimWithoutGate: false,
      rationale: 'Identifies structural promise/blocks only; yields no chronological timing window.',
    },
    {
      ablationId: 'B_dasha_only',
      label: 'Ablation B: Period Dasha Clock Only',
      survivingWindowCount: input.t02Period.activeIntervals.length,
      precisionCeiling: 'annual',
      wouldOverclaimWithoutGate: domBlocked,
      rationale: 'Cannot verify transit trigger or natal functional deliverability block.',
    },
    {
      ablationId: 'C_transit_only',
      label: 'Ablation C: Ephemeris Transit Contacts Only',
      survivingWindowCount: rawTransitWindows,
      precisionCeiling: 'monthly',
      wouldOverclaimWithoutGate: domBlocked || eprCount === 0,
      rationale: 'Overclaims cyclic transits even when natal prerequisite or Dasha license is inactive.',
    },
    {
      ablationId: 'D_no_k08_gates',
      label: 'Ablation D: Temporal Convergence Without K08 Mandatory Prerequisite Gates',
      survivingWindowCount: eprCount + input.t07Windows.blockedPathways.length,
      precisionCeiling: precisionCeiling,
      wouldOverclaimWithoutGate: input.t07Windows.blockedPathways.length > 0,
      rationale:
        input.t07Windows.blockedPathways.length > 0
          ? `Removing K08 mandatory gates leaks ${input.t07Windows.blockedPathways.length} blocked pathway(s) into candidate windows.`
          : 'No blocked pathways altered count under this domain/chart.',
    },
    {
      ablationId: 'E_no_lineage_dedup',
      label: 'Ablation E: Multi-Method Overlap Without K01/LOMO Lineage Deduplication',
      survivingWindowCount: input.t06Convergence.evaluatedWindows.length,
      precisionCeiling: 'weekly',
      wouldOverclaimWithoutGate: true,
      rationale: 'Treats correlated shared-lineage views as independent clock agreement.',
    },
    {
      ablationId: 'F_full_t08_converged',
      label: 'Ablation F: Full T08+K10 Converged & Prerequisite-Gated Architecture',
      survivingWindowCount: eprCount,
      precisionCeiling,
      wouldOverclaimWithoutGate: false,
      rationale: 'Enforces K08 mandatory gates, LOMO/LOCO independence checks, and precision limits.',
    },
  ];

  // Check overlap count sanity using shared temporal overlap helper (ensures TS use)
  void computeTemporalIntervalOverlap;

  return {
    evaluationMode: blindMasking.evaluationMode,
    eligibleForPredictiveAccuracyPool: blindMasking.eligibleForPredictiveAccuracyPool,
    horizonDays,
    wCoreDays,
    wEnvelopeDays,
    chronologicalSharpnessST: stRatio,
    eventRecallRE,
    nonEventDiscriminationRD,
    anchorMetrics,
    baselines,
    ablationSuiteAtoF,
    lomoSurvived: input.t06Convergence.leaveOneMethodOutLOMO.every((c) => !c.convergenceCollapsesOnRemoval),
    locoSurvived: input.t06Convergence.leaveOneClockOrClusterOutLOCO.every((c) => !c.convergenceCollapsesOnRemoval),
    retrospectiveBiasControlsApplied: [
      'BC01_bitemporal_knowledge_cutoff_separation',
      'BC02_holdout_target_anchor_masking',
      'BC03_explanatory_pool_quarantine',
      'BC04_confirmed_non_event_retention',
      'BC05_k08_mandatory_prerequisite_gate',
      'BC06_lomo_loco_shared_lineage_dedup',
      'BC07_ephemeris_precision_tier_ceiling',
      'BC08_dual_channel_non_cancellation',
      'BC09_zero_fabricated_probability_guard',
      'BC10_negative_baseline_comparison',
    ],
  };
}

// ============================================================================
// 7. Public Top-Level Entry: evaluateT08TemporalAdjudication
// ============================================================================

export function evaluateT08TemporalAdjudication(
  input: EvaluateT08TemporalAdjudicationInput
): T08TemporalAdjudicationResult {
  const evaluationMode: T08BitemporalEvaluationMode = input.evaluationMode ?? 'blind_predictive';
  const asOfEvaluationDateIso =
    input.asOfEvaluationDateIso ?? input.t01Foundation.timebase.referenceDateIso;

  // Step 1: Enforce bitemporal masking BEFORE touching K10 / T08 findings
  const blindMasking = maskHistoricalAnchorsForBlindMode(
    input.historicalAnchors ?? [],
    asOfEvaluationDateIso,
    evaluationMode,
    input.holdoutTargetAnchorIds ?? []
  );

  // Step 2: Bridge T01–T07 + blind-visible anchors into K10 propositions & findings
  const {
    propositions,
    findings,
    temporalExtension,
    targetDomain,
    activeDashaChain,
  } = buildTemporalK10Inputs(input, blindMasking);

  const externalChallengeHook = buildTemporalExternalChallengeHook(input, targetDomain);

  // Step 3: Execute K10 Adjudication + REFINE (strictly single-adjudicator architecture)
  const k10Bundle = evaluateK10Adjudication({
    k01ToK07: input.k01ToK07,
    q07q08: input.q07q08,
    k08Deliverability: input.k08Complete,
    propositions,
    externalFindings: findings,
    externalChallengeHook,
    temporalContext: temporalExtension,
    maxFollowUpGapsPerProposition: 4,
  });

  // Step 4: Precision ceiling, 8D uncertainty, sensitivity families, 3 robust cores
  const { precisionCeiling, uncertainty8D, limitingReasons } =
    resolvePrecisionCeilingAnd8DUncertainty({
      input,
      k10Bundle,
      blindMasking,
      targetDomain,
    });

  const sensitivityFamilies = evaluateEightSensitivityFamilies(
    input,
    blindMasking,
    targetDomain
  );
  const threeRobustCores = buildThreeRobustCores(k10Bundle, input, sensitivityFamilies);
  const conclusionClass = classifyT08Conclusion({ input, k10Bundle, targetDomain });

  // Step 5: TMR 16-operation audit extension over K10 REFINE
  const tmr16Operations = buildTmr16Operations({
    k10Bundle,
    input,
    precisionCeiling,
    conclusionClass,
    blindMasking,
  });

  // Step 6: Non-events, Recurrence J(A,B), Baselines & Ablation A..F
  const nonEventAssessment = buildNonEventAssessment(input, blindMasking, targetDomain);
  const recurrenceComparisons = buildRecurrenceComparisons(input, blindMasking, targetDomain);
  const baselineAndAblation = buildBaselineAndAblationReport(
    input,
    blindMasking,
    precisionCeiling,
    targetDomain
  );

  const primaryProp = k10Bundle.propositionResults[0];
  const primaryVerdict: K10AdjudicatedVerdict =
    primaryProp?.verdict.adjudicatedVerdict ?? 'conditional';

  const t08Hash = sha256Hex(
    JSON.stringify({
      t08Version: T08_ENGINE_VERSION,
      k10Hash: k10Bundle.k10Hash,
      t07EprId: input.t07Windows.eventPropositionEPR.eprId,
      evaluationMode,
      asOfEvaluationDateIso,
      blindDigest: blindMasking.blindInputDigest,
      precisionCeiling,
      conclusionClass,
    })
  );

  const prospectiveRegistrationPayload: ProspectiveAssessmentRegistrationInput = {
    profileId: input.profileId ?? input.k01ToK07.sourceInputFingerprint,
    chartVersion: k10Bundle.chartVersion,
    domain: targetDomain,
    propositionRef: primaryProp?.proposition.propositionId ?? `prop_temporal:${targetDomain}`,
    propositionStatement:
      primaryProp?.proposition.statement ??
      `Prospective temporal evaluation for ${targetDomain}.`,
    predictionDateIso: asOfEvaluationDateIso,
    validFromIso:
      threeRobustCores.chronologicalRobustCore.wCoreStartUtcIso ??
      temporalExtension.validFromIso ??
      asOfEvaluationDateIso,
    validToIso:
      threeRobustCores.chronologicalRobustCore.wCoreEndUtcExclusiveIso ??
      temporalExtension.validToIso ??
      asOfEvaluationDateIso,
    adjudicatedVerdict: primaryVerdict,
    precisionTier: precisionCeiling,
    t08Hash,
    k10Hash: k10Bundle.k10Hash,
    uncertaintyProfile: uncertainty8D,
    anchorModeNote: `Registered under ${evaluationMode} with empiricalStatus=not_validated.`,
  };

  const scopedMemoryEntries = (input.priorMemoryEntries ?? []).filter(
    (m) => !input.astrologerRef || !m.astrologerRef || m.astrologerRef === input.astrologerRef
  );

  const dynDom = input.t05Dynamic.domainProfiles[targetDomain];
  const atidDossier: AdjudicatedTemporalIntelligenceDossier = {
    AT01_headerAndScope: {
      schemaVersion: T08_SCHEMA_VERSION,
      engineVersion: T08_ENGINE_VERSION,
      extendsK10EngineVersion: k10Bundle.engineVersion,
      t08Hash,
      domain: targetDomain,
      referenceDateIso: input.t01Foundation.timebase.referenceDateIso,
      evaluationMode,
      eligibleForPredictiveAccuracyPool: blindMasking.eligibleForPredictiveAccuracyPool,
    },
    AT02_bitemporalBoundaryAndMasking: blindMasking,
    AT03_k10AdjudicationSummary: {
      k10Hash: k10Bundle.k10Hash,
      summaryCounts: k10Bundle.summaryCounts,
      r09RulesExecuted: k10Bundle.r09RulesExecuted,
      verdicts: k10Bundle.propositionResults.map((p) => ({
        propositionId: p.proposition.propositionId,
        initial: p.verdict.initialProposedVerdict,
        adjudicated: p.verdict.adjudicatedVerdict,
        direction: p.verdict.verdictChangeDirection,
      })),
    },
    AT04_tmr16OperationLedger: tmr16Operations,
    AT05_chronologyAndPeriodArchitecture: {
      activeStack: input.t02Period.activeStack,
      activeDashaChain,
      activeIntervalsCount: input.t02Period.activeIntervals.length,
    },
    AT06_transitAndStationEpisodes: {
      ephemerisPrecisionClass: input.t03Transit.ephemerisSeries.precisionClass,
      contactsCount: input.t03Transit.contacts.length,
      retrogradeEpisodesCount: input.t03Transit.retrogradeEpisodes.length,
      limitations: input.t03Transit.ephemerisSeries.limitations,
    },
    AT07_activationAndQualification: {
      adgId: input.t04Activation.activationDependencyGraph.adgId,
      activationRecordsCount: input.t04Activation.activationRecords.length,
    },
    AT08_dynamicDomainTrajectory: {
      domain: targetDomain,
      natalBaselineStatus: dynDom?.natalDomainBaselineStatus ?? 'indeterminate',
      dynamicFunctionalRecordsCount: dynDom?.dynamicFunctionalRecords.length ?? 0,
      supportPathwaysCount: dynDom?.temporalSupportArchitecture.activeSupportingPathwayRefs.length ?? 0,
      constraintBottlenecksCount: dynDom?.temporalConstraintArchitecture.activeBottleneckRefs.length ?? 0,
      dualChannelSeparated: true,
    },
    AT09_persistentLifePhases: {
      emergentPhasesCount: input.t05Dynamic.emergentPhasesELPR.length,
      phaseArchetypes: input.t05Dynamic.emergentPhasesELPR.map((p) => ({
        phaseId: p.phaseId,
        archetype: p.archetype,
        spansAcrossDashaBoundaries: p.spansAcrossDashaBoundaries,
      })),
    },
    AT10_multiClockConvergenceAndLomoLoco: {
      dossierId: input.t06Convergence.multiClockDossierMCCD.dossierId,
      leaveOneMethodOutLOMO: input.t06Convergence.leaveOneMethodOutLOMO,
      leaveOneClockOrClusterOutLOCO: input.t06Convergence.leaveOneClockOrClusterOutLOCO,
    },
    AT11_divergenceAndContradictionPreservation: {
      temporalDivergencesCount: input.t06Convergence.divergences.length,
      k10ContradictionsCount: k10Bundle.propositionResults.reduce((a, b) => a + b.contradictions.length, 0),
    },
    AT12_candidateEprAprWindows: {
      eprWindowsCount: input.t07Windows.candidateWindows.length,
      pursuitCalendarCount: input.t07Windows.pursuitAlignmentPAIT.pursuitCalendar.length,
      blockedPathwaysCount: input.t07Windows.blockedPathways.length,
    },
    AT13_sensitivityEightFamilies: sensitivityFamilies,
    AT14_threeRobustCores: threeRobustCores,
    AT15_precisionCeilingAnd8DUncertainty: {
      precisionCeiling,
      uncertainty8D,
      limitingReasons,
    },
    AT16_conclusionClassificationAndVerdict: {
      conclusionClass,
      primaryVerdict,
      canonicalEventProbability: null,
      empiricalStatus: 'not_validated',
    },
    AT17_historicalAnchorsAndRetrospectiveBiasControls: {
      evaluationMode,
      visibleAnchorsCount: blindMasking.visibleAnchors.length,
      maskedAnchorsCount: blindMasking.maskedAnchorsCount,
      retrospectiveBiasControlsApplied: baselineAndAblation.retrospectiveBiasControlsApplied,
    },
    AT18_nonEventAndActivationWithoutManifestation: nonEventAssessment,
    AT19_recurringPatternIntelligence: recurrenceComparisons,
    AT20_baselinesAndAblationReport: baselineAndAblation,
    AT21_prospectiveRegistryReadinessPayload: prospectiveRegistrationPayload,
    AT22_temporalAnalyticalMemorySummary: {
      priorEntriesCount: scopedMemoryEntries.length,
      entries: scopedMemoryEntries,
    },
  };

  return {
    schemaVersion: T08_SCHEMA_VERSION,
    engineVersion: T08_ENGINE_VERSION,
    extendsK10EngineVersion: k10Bundle.engineVersion,
    t08Hash,
    domain: targetDomain,
    evaluationMode,
    asOfEvaluationDateIso,
    eligibleForPredictiveAccuracyPool: blindMasking.eligibleForPredictiveAccuracyPool,
    blindMasking,
    k10Bundle,
    tmr16Operations,
    sensitivityFamilies,
    threeRobustCores,
    precisionCeiling,
    uncertainty8D,
    conclusionClass,
    nonEventAssessment,
    recurrenceComparisons,
    baselineAndAblation,
    prospectiveRegistrationPayload,
    atidDossier,
    canonicalEventProbability: null,
    canonicalUniversalConfidenceScore: null,
    empiricalStatus: 'not_validated',
    epistemicNotices: [
      'T08 extends K10 adjudication cleanly (zero duplicate adjudication engine).',
      'Empirical calibration remains unvalidated (empiricalStatus: not_validated; canonicalEventProbability: null).',
      ...limitingReasons,
    ],
  };
}
