/**
 * Instant Clarity — Mandatory Verification, AutoCorrect & Summary Capsule Engine (Phase 3)
 *
 * Pure TypeScript — ZERO `node:*` imports (safe for Cloudflare Workers & Vite).
 * Runs on EVERY paid consultation regardless of price or internal tier.
 * AutoCorrect is NEVER gated as a premium feature.
 *
 * Phase 3 hardening:
 *  - ZERO silent truncation of groundedEvidenceBrief, draftMarkdown, mandate, or LLM responses.
 *  - Section-preserving multi-chunk overflow handling keeping Chart A/B headers, divisional/temporal
 *    labels, full draft, and complete Investigative Mandate intact in every chunk.
 *  - Bounded verifier retries on thrown errors or unparseable JSON — NEVER publishes unverified.
 *  - Conditional AutoCorrect followed by renewed independent LLM verification (+ deterministic checks).
 *  - Complete immutable stage-by-stage trace capture & overflow decision logging.
 */

import {
  AUTOCORRECT_ADAPTIVE_CEILING,
  clampTokenBudgetToModel,
  DEFAULT_AUTOCORRECT_MAX_TOKENS,
  DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS,
  DEFAULT_VERIFICATION_MAX_TOKENS,
  enforceMandatoryVerification,
  SYNTHESIS_ADAPTIVE_CEILING,
  VERIFIER_ADAPTIVE_CEILING,
  type ConsultationDeliverable,
  type InstantClarityOverflowStrategy,
  type InstantClarityVerificationMode,
  type ReportOrderTraceOverflowChunk,
  type ReportOrderTraceOverflowLog,
  type ReportOrderTraceStage,
  type VerificationConfig,
} from '../../lib/instantClaritySchema';

export interface VerificationDefect {
  code:
    | 'fabricated_probability'
    | 'composite_score'
    | 'rahu_ketu_isolation'
    | 'safety_non_fatalism'
    | 'missing_deliverable'
    | 'factual_grounding'
    | 'coverage_gap'
    | 'tone_violation'
    | 'nakshatra_lord_error'
    | 'dasha_chronology_error'
    | 'temporal_depth_gap'
    | 'internal_identifier_leak'
    | 'personalisation_gap';
  severity: 'critical' | 'major' | 'minor';
  message: string;
  excerpt?: string;
  deliverableId?: string;
  sourceChunk?: number;
}

export type ClaimVerificationStatus =
  | 'confirmed'
  | 'contradicted'
  | 'unresolved'
  | 'cross_partition_dependent';

export interface PartitionClaimAttribution {
  claim: string;
  status: ClaimVerificationStatus;
  evidenceSection?: string;
  rationale?: string;
  chunkIndex?: number;
}

export interface DeterministicVerificationResult {
  passed: boolean;
  checksRun: string[];
  defectsFound: VerificationDefect[];
  deliverablesCovered: string[];
  deliverablesMissing: string[];
}

export interface VerificationJson {
  passed: boolean;
  checksRun: string[];
  defectsFound: VerificationDefect[];
  autoCorrected: boolean;
  autoCorrectPasses: number;
  deliverablesCovered: string[];
  deliverablesMissing: string[];
  verifierRan: boolean;
  verifierAttempted?: boolean;
  verifierParsed?: boolean;
  verificationMode?: InstantClarityVerificationMode;
  independentLlmVerificationPerformed?: boolean;
  warnings?: VerificationDefect[];
  remainingDefects: VerificationDefect[];
  verifiedAt: string;
}

export type VerificationErrorCode =
  | 'VERIFIER_CONTEXT_OVERFLOW'
  | 'VERIFIER_EXECUTION_FAILED'
  | 'VERIFICATION_DEFECTS_UNRESOLVED';

export type VerificationFailureKind =
  | 'output_truncated'
  | 'malformed_response'
  | 'transient_provider_error'
  | 'non_retryable_provider_error'
  | 'substantive_defects';

export interface VerificationErrorDetails {
  traceStages: ReportOrderTraceStage[];
  overflowLogs: ReportOrderTraceOverflowLog[];
  initialDeterministic: DeterministicVerificationResult;
  finalDeterministic: DeterministicVerificationResult;
  defectsFound: VerificationDefect[];
  remainingDefects: VerificationDefect[];
  autoCorrected: boolean;
  autoCorrectPasses: number;
  verifierRan: boolean;
  verifierAttempted?: boolean;
  verifierParsed?: boolean;
  usage: VerificationUsageTotals;
  failureClassification?: VerificationFailureKind | null;
  autoCorrectMethodologyDelivered?: boolean;
  autoCorrectMethodologyKeys?: string[];
  autoCorrectMethodologyTruncated?: boolean;
  autoCorrectMethodologyTruncatedKeys?: string[];
  autoCorrectMethodologyRawChars?: number;
  autoCorrectMethodologyRenderedChars?: number;
}

export class VerificationPipelineError extends Error {
  public readonly code: VerificationErrorCode;
  public readonly details: VerificationErrorDetails;

  constructor(code: VerificationErrorCode, message: string, details: VerificationErrorDetails) {
    super(message);
    this.name = 'VerificationPipelineError';
    this.code = code;
    this.details = details;
  }
}

export interface VerificationLlmCallParams {
  purpose: 'verify' | 'adjudicate' | 'autocorrect';
  stage?: string;
  attempt?: number;
  chunkIndex?: number | null;
  totalChunks?: number;
  model?: string | null;
  temperature?: number;
  reasoningEffort?: string | null;
  system: string;
  prompt: string;
  maxTokens: number;
  jsonMode?: boolean;
}

export interface VerificationLlmCallResult {
  text: string;
  model?: string | null;
  durationMs?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  costUsd?: number | null;
  cachedTokens?: number | null;
  reasoningTokens?: number | null;
  upstreamRequestId?: string | null;
  finishReason?: string | null;
  retryCount?: number | null;
  timedOut?: boolean;
  normalizedErrorCode?: string | null;
}

export interface VerificationUsageTotals {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd: number | null;
  calls: number;
  verifierCalls: number;
  adjudicationCalls: number;
  autoCorrectCalls: number;
}

export interface VerifyAndAutoCorrectParams {
  draftMarkdown: string;
  groundedEvidenceBrief: string;
  deliverables: ConsultationDeliverable[];
  reportTitle: string;
  astrologyMode: 'vedic' | 'western';
  chartVersion: string;
  investigativeMandateText?: string | null;
  provenanceNotices?: string[];
  verificationConfig?: Partial<VerificationConfig> | null;
  priceCredits?: number;
  isActive?: boolean;
  maxTokens?: number;
  // Optional temporal & personalisation verification context
  targetDateIso?: string | null;
  temporalRequired?: boolean;
  temporalEvidenceAvailable?: boolean;
  customerQuestionsText?: string | null;
  intakeSummaryText?: string | null;
  /** Optional originally resolved synthesis methodology passed to AutoCorrect as a subordinate preservation framework (§11). */
  originalMethodology?: AutoCorrectOriginalMethodology | null;
  /** Optional wall-clock execution deadline (epoch ms) so bounded overflow recovery respects lease/timeout limits. */
  deadlineAtMs?: number | null;
  // Configurable verifier & AutoCorrect execution settings
  verifyPromptBody?: string | null;
  verifyModel?: string | null;
  verifyTemperature?: number | null;
  verifyReasoningEffort?: string | null;
  verifyMaxTokens?: number | null;
  postVerifyMaxTokens?: number | null;
  draftCompletionTokens?: number | null;
  autoCorrectPromptBody?: string | null;
  autoCorrectModel?: string | null;
  autoCorrectTemperature?: number | null;
  autoCorrectReasoningEffort?: string | null;
  autoCorrectMaxTokens?: number | null;
  maxVerifierRetries?: number | null;
  maxAutoCorrectPasses?: number | null;
  contextBudgetChars?: number | null;
  overflowStrategy?: InstantClarityOverflowStrategy | null;
  completeLlm: (params: VerificationLlmCallParams) => Promise<VerificationLlmCallResult>;
  onStageComplete?: (info: {
    purpose: 'verify' | 'adjudicate' | 'autocorrect';
    stage: string;
    attempt: number;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    costUsd: number | null;
    durationMs: number;
    model: string | null;
    error: string | null;
    cachedTokens?: number | null;
    reasoningTokens?: number | null;
    upstreamRequestId?: string | null;
    finishReason?: string | null;
    retryCount?: number | null;
    timedOut?: boolean;
    normalizedErrorCode?: string | null;
    failureKind?: VerificationFailureKind | null;
    totalUsage: VerificationUsageTotals;
    autoCorrectedMarkdown?: string | null;
    autoCorrectPasses?: number;
  }) => Promise<void> | void;
  nowIso?: () => string;
}

export interface AutoCorrectOriginalMethodology {
  masterPrompt?: string | null;
  generalModifier?: string | null;
  temporalModifier?: string | null;
  specialistModifiers?: Array<{ slug: string; label?: string | null; body: string }>;
  comprehensiveModifier?: string | null;
  outputFormat?: string | null;
}

export interface VerifyAndAutoCorrectResult {
  finalMarkdown: string;
  verificationJson: VerificationJson;
  reportSummaryCapsule: string;
  usage: VerificationUsageTotals;
  traceStages: ReportOrderTraceStage[];
  overflowLogs: ReportOrderTraceOverflowLog[];
  initialDeterministic: DeterministicVerificationResult;
  finalDeterministic: DeterministicVerificationResult;
  autoCorrectMethodologyDelivered?: boolean;
  autoCorrectMethodologyKeys?: string[];
  autoCorrectMethodologyTruncated?: boolean;
  autoCorrectMethodologyTruncatedKeys?: string[];
  autoCorrectMethodologyRawChars?: number;
  autoCorrectMethodologyRenderedChars?: number;
}

export const DEFAULT_VERIFIER_CONTEXT_BUDGET_CHARS = 120_000;
export const DEFAULT_MAX_VERIFIER_RETRIES = 2;
export const DEFAULT_VERIFY_MAX_OUTPUT_TOKENS = DEFAULT_VERIFICATION_MAX_TOKENS;
export const DEFAULT_POST_VERIFY_MAX_OUTPUT_TOKENS = DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS;
export const DEFAULT_AUTOCORRECT_MAX_OUTPUT_TOKENS = DEFAULT_AUTOCORRECT_MAX_TOKENS;
export const VERIFIER_ESCALATION_HARD_CAP = VERIFIER_ADAPTIVE_CEILING;
export const AUTOCORRECT_ESCALATION_HARD_CAP = AUTOCORRECT_ADAPTIVE_CEILING;
export const MAX_OVERFLOW_CONTINUATIONS_PER_CHUNK = 1;
export const MAX_OVERFLOW_CONTINUATIONS_PER_ADJ = 1;
export const MAX_PARTITION_SUBSPLIT_DEPTH = 1;
export const MAX_TOTAL_SUBCHUNKS_PER_PASS = 8;
export const MAX_AUTOCORRECT_METHODOLOGY_CHARS = 96_000;
const MIN_EVIDENCE_CHUNK_CHARS = 1_000;

const TRUNCATED_FINISH_REASONS = new Set([
  'length',
  'max_tokens',
  'max_output_tokens',
  'incomplete',
]);

export function isFinishReasonTruncated(finishReason: string | null | undefined): boolean {
  if (!finishReason) return false;
  return TRUNCATED_FINISH_REASONS.has(String(finishReason).trim().toLowerCase());
}

export function looksLikeTruncatedJson(raw: string): boolean {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return false;
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!unfenced.startsWith('{')) return false;
  // Balanced-brace check ignoring escaped characters inside strings
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < unfenced.length; i++) {
    const ch = unfenced[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      depth += 1;
    } else if (ch === '}' || ch === ']') {
      depth -= 1;
    }
  }
  return inString || depth > 0;
}

export function computeEscalatedSynthesisMaxTokens(
  currentMaxTokens: number,
  ceiling: number = SYNTHESIS_ADAPTIVE_CEILING
): number {
  const safeCeiling = Math.max(512, Math.round(ceiling));
  const safeCurrent = Math.max(512, Math.round(currentMaxTokens));
  if (safeCurrent >= safeCeiling) return safeCurrent;
  return Math.min(safeCeiling, Math.max(safeCurrent + 4_096, Math.round(safeCurrent * 1.5)));
}

export function computeEscalatedVerifierMaxTokens(
  currentMaxTokens: number,
  ceiling: number = VERIFIER_ESCALATION_HARD_CAP
): number {
  const safeCeiling = Math.max(600, Math.round(ceiling));
  const safeCurrent = Math.max(600, Math.round(currentMaxTokens));
  if (safeCurrent >= safeCeiling) return safeCurrent;
  return Math.min(safeCeiling, Math.max(safeCurrent + 4_096, Math.round(safeCurrent * 2)));
}

export function computeEscalatedAutoCorrectMaxTokens(
  currentMaxTokens: number,
  ceiling: number = AUTOCORRECT_ESCALATION_HARD_CAP
): number {
  const safeCeiling = Math.max(1_200, Math.round(ceiling));
  const safeCurrent = Math.max(1_200, Math.round(currentMaxTokens));
  if (safeCurrent >= safeCeiling) return safeCurrent;
  return Math.min(safeCeiling, Math.max(safeCurrent + 8_192, Math.round(safeCurrent * 1.5)));
}

export interface AdaptiveTokenBudgetResult {
  effectiveTokens: number;
  adaptiveCeiling: number;
  upliftReasons: string[];
  clampedByModel: boolean;
  modelMaxOutputTokens: number | null;
}

/**
 * Computes starting verifier output capacity based on draft size, evidence size,
 * deliverable count, chunking, and deterministic defects. Capacity != target prose length.
 */
export function computeAdaptiveVerificationMaxTokens(params: {
  baseMaxTokens: number;
  draftChars: number;
  evidenceChars: number;
  deliverableCount: number;
  chunkCount: number;
  deterministicDefectCount: number;
  isPostCorrection: boolean;
  modelId?: string | null;
}): AdaptiveTokenBudgetResult {
  const base = Math.max(600, Math.round(params.baseMaxTokens));
  const maxAllowedByStage = Math.max(VERIFIER_ADAPTIVE_CEILING, base);
  const estDraftTokens = Math.ceil(Math.max(0, params.draftChars) / 3.8);
  const upliftReasons: string[] = [];
  let target = base;

  if (estDraftTokens >= 14_000) {
    target = Math.max(target, 16_384);
    upliftReasons.push('very_long_draft');
  } else if (estDraftTokens >= 8_000) {
    target = Math.max(target, 12_288);
    upliftReasons.push('long_draft');
  }

  if (params.deliverableCount >= 10) {
    target = Math.max(target, 14_336);
    upliftReasons.push('high_deliverable_count');
  } else if (params.deliverableCount >= 6) {
    target = Math.max(target, 10_240);
    upliftReasons.push('moderate_deliverable_count');
  }

  if (params.chunkCount > 1) {
    target = Math.max(target, 10_240);
    upliftReasons.push('chunked_evidence_verification');
  }

  if (params.deterministicDefectCount >= 6) {
    target = Math.max(target, Math.min(VERIFIER_ADAPTIVE_CEILING, base + 4_096));
    upliftReasons.push('high_defect_volume');
  } else if (params.deterministicDefectCount >= 3) {
    target = Math.max(target, Math.min(VERIFIER_ADAPTIVE_CEILING, base + 2_048));
    upliftReasons.push('multiple_defects');
  }

  if (params.evidenceChars >= 80_000) {
    target = Math.max(target, 10_240);
    upliftReasons.push('large_evidence_brief');
  }

  if (params.isPostCorrection && params.deterministicDefectCount > 0) {
    target = Math.max(target, 10_240);
    upliftReasons.push('post_correction_residual_defects');
  }

  const ceilingClamp = clampTokenBudgetToModel(
    maxAllowedByStage,
    params.modelId,
    maxAllowedByStage
  );
  const cappedTarget = Math.min(maxAllowedByStage, target);
  const targetClamp = clampTokenBudgetToModel(cappedTarget, params.modelId, maxAllowedByStage);

  return {
    effectiveTokens: targetClamp.effectiveTokens,
    adaptiveCeiling: ceilingClamp.effectiveTokens,
    upliftReasons,
    clampedByModel: targetClamp.clampedByModel,
    modelMaxOutputTokens: targetClamp.modelMaxOutputTokens,
  };
}

/**
 * Scales AutoCorrect output capacity with actual source report length plus reconstruction
 * headroom so corrective rewrites do not truncate long analytical consultations.
 */
export function computeAdaptiveAutoCorrectMaxTokens(params: {
  baseMaxTokens: number;
  draftChars: number;
  actualDraftCompletionTokens?: number | null;
  defectCount: number;
  modelId?: string | null;
}): AdaptiveTokenBudgetResult & { estimatedSourceTokens: number } {
  const base = Math.max(1_200, Math.round(params.baseMaxTokens));
  const maxAllowedByStage = Math.max(AUTOCORRECT_ADAPTIVE_CEILING, base);
  const charEstTokens = Math.ceil(Math.max(0, params.draftChars) / 3.8);
  const actualTokens =
    typeof params.actualDraftCompletionTokens === 'number' &&
    Number.isFinite(params.actualDraftCompletionTokens) &&
    params.actualDraftCompletionTokens > 0
      ? Math.round(params.actualDraftCompletionTokens)
      : 0;
  const estimatedSourceTokens = Math.max(actualTokens, charEstTokens);
  const upliftReasons: string[] = [];
  let target = base;

  if (estimatedSourceTokens > 0) {
    const reconstructionNeeded = Math.max(
      Math.ceil(estimatedSourceTokens * 1.35) + 2_048,
      estimatedSourceTokens + 4_096
    );
    if (reconstructionNeeded > target) {
      target = reconstructionNeeded;
      upliftReasons.push('source_report_reconstruction_headroom');
    }
  }

  if (params.defectCount >= 4 && target < maxAllowedByStage) {
    target = Math.min(maxAllowedByStage, target + 1_024);
    upliftReasons.push('multi_defect_repair_headroom');
  }

  const ceilingClamp = clampTokenBudgetToModel(
    maxAllowedByStage,
    params.modelId,
    maxAllowedByStage
  );
  const cappedTarget = Math.min(maxAllowedByStage, target);
  const targetClamp = clampTokenBudgetToModel(cappedTarget, params.modelId, maxAllowedByStage);

  return {
    effectiveTokens: targetClamp.effectiveTokens,
    adaptiveCeiling: ceilingClamp.effectiveTokens,
    estimatedSourceTokens,
    upliftReasons,
    clampedByModel: targetClamp.clampedByModel,
    modelMaxOutputTokens: targetClamp.modelMaxOutputTokens,
  };
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'your',
  'into',
  'about',
  'over',
  'under',
  'when',
  'what',
  'which',
  'will',
  'have',
  'does',
  'are',
  'key',
  'core',
  'main',
  'how',
  'why',
  'all',
  'per',
  'its',
  'our',
  'you',
]);

function extractKeywords(text: string): string[] {
  return Array.from(
    new Set(
      String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok))
    )
  );
}

function captureMatchExcerpt(text: string, matchIndex: number, matchLen: number): string {
  const start = Math.max(0, matchIndex - 32);
  const end = Math.min(text.length, matchIndex + matchLen + 32);
  return text.slice(start, end).replace(/\s+/g, ' ').trim();
}

function countWordsSimple(text: string): number {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function checkDeliverableCoverage(
  markdown: string,
  deliverables: ConsultationDeliverable[]
): { covered: string[]; missing: string[]; defects: VerificationDefect[] } {
  const lowerMd = markdown.toLowerCase();
  const normalizedMd = lowerMd.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ');
  const covered: string[] = [];
  const missing: string[] = [];
  const defects: VerificationDefect[] = [];

  for (const d of deliverables) {
    if (!d || d.required_for_verifier === false) {
      if (d?.id) covered.push(d.id);
      continue;
    }

    const idLower = d.id.toLowerCase();
    const idSpaced = idLower.replace(/[_-]+/g, ' ').trim();
    const titleNorm = d.title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

    let found = false;
    if (idLower.length >= 3 && (lowerMd.includes(idLower) || (idSpaced.length >= 4 && normalizedMd.includes(idSpaced)))) {
      found = true;
    } else if (titleNorm.length >= 4 && normalizedMd.includes(titleNorm)) {
      found = true;
    } else {
      const titleTokens = extractKeywords(d.title);
      const descTokens = extractKeywords(d.description || '').slice(0, 6);
      if (titleTokens.length > 0) {
        const matchedTitle = titleTokens.filter((t) => normalizedMd.includes(t)).length;
        const requiredTitle = Math.max(1, Math.ceil(titleTokens.length * 0.55));
        if (matchedTitle >= requiredTitle) {
          found = true;
        } else if (matchedTitle >= 1 && descTokens.length > 0) {
          const matchedDesc = descTokens.filter((t) => normalizedMd.includes(t)).length;
          if (matchedDesc >= Math.min(2, descTokens.length)) {
            found = true;
          }
        }
      }
    }

    if (found) {
      covered.push(d.id);
    } else {
      missing.push(d.id);
      defects.push({
        code: 'missing_deliverable',
        severity: 'major',
        deliverableId: d.id,
        message: `Required deliverable "${d.title}" (${d.id}) is not structurally present or adequately addressed.`,
      });
    }
  }

  return { covered, missing, defects };
}

const VIMSHOTTARI_PLANET_NAMES = [
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
  'Ketu',
  'Venus',
] as const;

/**
 * Authoritative classical Vimshottari lordship mapping for all 27 Nakshatras
 * (including standard English transliteration variants).
 */
export const NAKSHATRA_LORD_MAP: ReadonlyArray<{
  canonical: string;
  lord: (typeof VIMSHOTTARI_PLANET_NAMES)[number];
  aliases: readonly string[];
}> = [
  { canonical: 'Ashwini', lord: 'Ketu', aliases: ['ashwini', 'ashvini', 'aswini'] },
  { canonical: 'Bharani', lord: 'Venus', aliases: ['bharani'] },
  { canonical: 'Krittika', lord: 'Sun', aliases: ['krittika', 'krithika', 'kritika'] },
  { canonical: 'Rohini', lord: 'Moon', aliases: ['rohini'] },
  {
    canonical: 'Mrigashira',
    lord: 'Mars',
    aliases: ['mrigashira', 'mrigashirsha', 'mrigasira', 'mrigasirsha'],
  },
  { canonical: 'Ardra', lord: 'Rahu', aliases: ['ardra', 'arudra', 'thiruvathira'] },
  { canonical: 'Punarvasu', lord: 'Jupiter', aliases: ['punarvasu', 'punarpusam'] },
  { canonical: 'Pushya', lord: 'Saturn', aliases: ['pushya', 'pushyami', 'poosam'] },
  { canonical: 'Ashlesha', lord: 'Mercury', aliases: ['ashlesha', 'aslesha', 'ayilyam'] },
  { canonical: 'Magha', lord: 'Ketu', aliases: ['magha', 'makha', 'magham'] },
  {
    canonical: 'Purva Phalguni',
    lord: 'Venus',
    aliases: ['purva phalguni', 'poorva phalguni', 'purvaphalguni', 'pubba'],
  },
  {
    canonical: 'Uttara Phalguni',
    lord: 'Sun',
    aliases: ['uttara phalguni', 'uttaraphalguni', 'uttaram'],
  },
  { canonical: 'Hasta', lord: 'Moon', aliases: ['hasta', 'hastham', 'astham'] },
  { canonical: 'Chitra', lord: 'Mars', aliases: ['chitra', 'chithra', 'chithirai'] },
  { canonical: 'Swati', lord: 'Rahu', aliases: ['swati', 'swathi'] },
  { canonical: 'Vishakha', lord: 'Jupiter', aliases: ['vishakha', 'visakha', 'vishaka'] },
  { canonical: 'Anuradha', lord: 'Saturn', aliases: ['anuradha', 'anusham'] },
  { canonical: 'Jyeshtha', lord: 'Mercury', aliases: ['jyeshtha', 'jyeshta', 'kettai'] },
  { canonical: 'Mula', lord: 'Ketu', aliases: ['mula', 'moola', 'moolam'] },
  {
    canonical: 'Purva Ashadha',
    lord: 'Venus',
    aliases: ['purva ashadha', 'poorva ashadha', 'purvashadha', 'poorvashada', 'purva ashada'],
  },
  {
    canonical: 'Uttara Ashadha',
    lord: 'Sun',
    aliases: ['uttara ashadha', 'uttarashadha', 'uttarashada', 'uttara ashada'],
  },
  { canonical: 'Shravana', lord: 'Moon', aliases: ['shravana', 'sravana', 'thiruvonam'] },
  {
    canonical: 'Dhanishta',
    lord: 'Mars',
    aliases: ['dhanishta', 'dhanista', 'dhanishtha', 'avittam'],
  },
  {
    canonical: 'Shatabhisha',
    lord: 'Rahu',
    aliases: ['shatabhisha', 'shatabhishak', 'satabhisha', 'shatataraka'],
  },
  {
    canonical: 'Purva Bhadrapada',
    lord: 'Jupiter',
    aliases: ['purva bhadrapada', 'poorva bhadrapada', 'purvabhadrapada', 'purva bhadra'],
  },
  {
    canonical: 'Uttara Bhadrapada',
    lord: 'Saturn',
    aliases: ['uttara bhadrapada', 'uttarabhadrapada', 'uttara bhadra'],
  },
  { canonical: 'Revati', lord: 'Mercury', aliases: ['revati', 'revathi'] },
];

const PLANET_ALT = 'Sun|Moon|Mars|Rahu|Jupiter|Saturn|Mercury|Ketu|Venus';

const NAKSHATRA_LORD_REGEXES: Array<{
  canonical: string;
  lord: string;
  patterns: RegExp[];
}> = NAKSHATRA_LORD_MAP.map((entry) => {
  const escaped = entry.aliases
    .slice()
    .sort((a, b) => b.length - a.length)
    .map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return {
    canonical: entry.canonical,
    lord: entry.lord,
    patterns: [
      // "Rohini's (planetary/nakshatra/star) lord is Venus" / "Rohini lord: Venus" / "Rohini nakshatra lord Venus"
      new RegExp(
        `\\b(?:${escaped})(?:['’]s)?\\s+(?:(?:planetary|nakshatra|star)\\s+)?(?:lord|ruler|dispositor)\\s*(?:is|of|:|=|[-–—])?\\s*(${PLANET_ALT})\\b`,
        'gi'
      ),
      // "Rohini, ruled by Venus" / "Rohini (lord: Venus)" / "Rohini (ruled by Venus)"
      new RegExp(
        `\\b(?:${escaped})(?:\\s+nakshatra)?\\s*[,(:]\\s*(?:ruled\\s+by|(?:planetary|nakshatra|star)\\s+lord\\s*(?:is|:|=)?|lord\\s*(?:is|:|=))\\s*(${PLANET_ALT})\\b`,
        'gi'
      ),
      // "lord of Rohini is Venus" / "nakshatra lord of Rohini: Venus"
      new RegExp(
        `\\b(?:(?:planetary|nakshatra|star)\\s+)?(?:lord|ruler)\\s+of\\s+(?:${escaped})(?:\\s+nakshatra)?\\s*(?:is|:|=|[-–—])\\s*(${PLANET_ALT})\\b`,
        'gi'
      ),
    ],
  };
});

function checkNakshatraLordships(markdown: string): VerificationDefect[] {
  const defects: VerificationDefect[] = [];
  const seen = new Set<string>();
  for (const entry of NAKSHATRA_LORD_REGEXES) {
    for (const pat of entry.patterns) {
      pat.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pat.exec(markdown)) !== null) {
        const claimedRaw = String(match[1] || '').trim();
        if (!claimedRaw) continue;
        const claimed = claimedRaw[0].toUpperCase() + claimedRaw.slice(1).toLowerCase();
        if (claimed === entry.lord) continue;

        // Contextual guard: skip if the immediate phrase explicitly refers to sign lordship rather than nakshatra lordship.
        const contextBefore = markdown.slice(Math.max(0, match.index - 28), match.index + match[0].length).toLowerCase();
        if (/\bsign\s+(?:lord|ruler)\b/.test(contextBefore) && !/\b(?:nakshatra|star)\s+lord\b/.test(contextBefore)) {
          continue;
        }
        const key = `${entry.canonical}|${claimed}`;
        if (seen.has(key)) continue;
        seen.add(key);
        defects.push({
          code: 'nakshatra_lord_error',
          severity: 'major',
          message: `Incorrect nakshatra lordship: ${entry.canonical} is ruled by ${entry.lord}, not ${claimed}. Do not confuse sign lordship with Vimshottari nakshatra lordship.`,
          excerpt: captureMatchExcerpt(markdown, match.index, match[0].length),
        });
      }
    }
  }
  return defects;
}

function checkInternalIdentifierLeaks(markdown: string): VerificationDefect[] {
  const defects: VerificationDefect[] = [];
  const leakPatterns: Array<{ regex: RegExp; label: string; severity: VerificationDefect['severity'] }> = [
    {
      regex: /\b(?:k10Hash|t08Hash|natalCacheIdentityHash|temporalCacheIdentityHash|canonicalEventProbability|compositeAuthorized|empiricalStatus\s*=|snapshot_044)\b/i,
      label: 'Internal pipeline/schema field leaked into customer-facing prose',
      severity: 'minor',
    },
    {
      regex: /\b(?:CPI10_[A-Za-z0-9_]+|ATIG\b|AH-D\d{1,2}\b|him:[a-z0-9_:-]+|oar:[a-z0-9_:-]+)/i,
      label: 'Internal analytical token leaked into customer-facing prose',
      severity: 'minor',
    },
    {
      regex: /`(?:PAC|ATIG|L\d{1,3}|R\d{1,3}|C\d{1,3}|TL\d{1,3}|TC\d{1,3})`|\[\s*(?:TL|TC)\d{1,3}\s*\]/,
      label: 'Internal shorthand or dictionary reference ID leaked into customer-facing prose',
      severity: 'minor',
    },
    {
      regex: /\b(?:K10|T08|K0[1-9]|T0[1-7])\s*(?:hash|id|bundle)\s*[:=]\s*`?[a-f0-9]{8,64}`?/i,
      label: 'Internal verification hash leaked into customer-facing prose',
      severity: 'minor',
    },
  ];

  for (const pat of leakPatterns) {
    const match = pat.regex.exec(markdown);
    if (match) {
      defects.push({
        code: 'internal_identifier_leak',
        severity: pat.severity,
        message: `${pat.label} ("${match[0].slice(0, 48)}"). Express the meaning in clear customer-facing language without exposing internal engine IDs or hashes.`,
        excerpt: captureMatchExcerpt(markdown, match.index, match[0].length),
      });
    }
  }
  return defects;
}

interface ParsedDashaInterval {
  level: 'MD' | 'AD';
  planet: string;
  startIso: string;
  endIso: string;
}

function extractDashaIntervalsFromEvidence(evidence: string): ParsedDashaInterval[] {
  const out: ParsedDashaInterval[] = [];
  if (!evidence) return out;
  // Matches common rendered Vimshottari rows like "Ketu AD: 2024-05-01 to 2025-04-29" or "Ketu Mahadasha [2018-01-01, 2025-01-01)"
  const intervalRe = new RegExp(
    `\\b(${PLANET_ALT})\\s+(MD|AD|Mahadasha|Antardasha|Bhukti)\\b[^\\n\\d]{0,24}(\\d{4}-\\d{2}-\\d{2})\\s*(?:to|[-–—]|→|,)\\s*(\\d{4}-\\d{2}-\\d{2})`,
    'gi'
  );
  let match: RegExpExecArray | null;
  while ((match = intervalRe.exec(evidence)) !== null) {
    const planetRaw = match[1];
    const planet = planetRaw[0].toUpperCase() + planetRaw.slice(1).toLowerCase();
    const kind = match[2].toLowerCase();
    const level: 'MD' | 'AD' = kind === 'md' || kind === 'mahadasha' ? 'MD' : 'AD';
    const startIso = match[3];
    const endIso = match[4];
    if (startIso < endIso) {
      out.push({ level, planet, startIso, endIso });
    }
  }
  return out;
}

function checkDashaChronology(params: {
  markdown: string;
  evidence: string;
  targetDateIso?: string | null;
}): VerificationDefect[] {
  const { markdown, evidence, targetDateIso } = params;
  if (!targetDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(targetDateIso) || !evidence) return [];

  const intervals = extractDashaIntervalsFromEvidence(evidence);
  if (intervals.length === 0) return [];

  const defects: VerificationDefect[] = [];
  const seen = new Set<string>();

  for (const iv of intervals) {
    const label = iv.level === 'MD' ? 'Mahadasha' : 'Antardasha';
    const key = `${iv.level}|${iv.planet}|${iv.startIso}|${iv.endIso}`;
    if (seen.has(key)) continue;

    // Only check periods that clearly ended strictly before targetDateIso (avoid boundary-day noise)
    const isClearlyElapsed = iv.endIso < targetDateIso;
    const isClearlyFuture = iv.startIso > targetDateIso;
    if (!isClearlyElapsed && !isClearlyFuture) continue;

    // Ensure no overlapping currently active interval for the SAME planet & level exists
    const hasCurrentSamePlanet = intervals.some(
      (other) =>
        other.level === iv.level &&
        other.planet === iv.planet &&
        other.startIso <= targetDateIso &&
        targetDateIso < other.endIso
    );
    if (hasCurrentSamePlanet) continue;

    if (isClearlyElapsed) {
      const activeClaimRe = new RegExp(
        `\\b(?:currently|right\\s+now|at\\s+present|presently|now|ongoing|active)\\s+(?:in\\s+|under\\s+|running\\s+|experiencing\\s+)?(?:your\\s+|the\\s+)?(?:(?:${PLANET_ALT})\\s+(?:MD|Mahadasha)\\s*[/–—,-]\\s*)?${iv.planet}\\s+(?:${label}|${iv.level}|Bhukti)\\b|\\b${iv.planet}\\s+(?:${label}|${iv.level}|Bhukti)\\s+(?:is\\s+(?:currently|now|still)\\s+(?:active|running|ongoing|underway)|which\\s+is\\s+currently\\s+active)\\b`,
        'i'
      );
      const m = activeClaimRe.exec(markdown);
      if (m) {
        const ctx = markdown.slice(Math.max(0, m.index - 40), Math.min(markdown.length, m.index + m[0].length + 48)).toLowerCase();
        if (/\b(?:previously|former|ended|concluded|elapsed|passed|completed|no\s+longer|was\s+active)\b/.test(ctx)) {
          continue;
        }
        seen.add(key);
        defects.push({
          code: 'dasha_chronology_error',
          severity: 'major',
          message: `Chronology error relative to ${targetDateIso}: ${iv.planet} ${label} (${iv.startIso} to ${iv.endIso}) has already elapsed and must not be framed as currently active.`,
          excerpt: captureMatchExcerpt(markdown, m.index, m[0].length),
        });
      }
    }

    if (isClearlyFuture) {
      const pastClaimRe = new RegExp(
        `\\b(?:elapsed|already\\s+ended|completed|concluded)\\s+${iv.planet}\\s+(?:${label}|${iv.level}|Bhukti)\\b|\\b${iv.planet}\\s+(?:${label}|${iv.level}|Bhukti)\\s+(?:already\\s+ended|has\\s+already\\s+elapsed|is\\s+now\\s+active)\\b`,
        'i'
      );
      const m = pastClaimRe.exec(markdown);
      if (m) {
        seen.add(key);
        defects.push({
          code: 'dasha_chronology_error',
          severity: 'major',
          message: `Chronology error relative to ${targetDateIso}: ${iv.planet} ${label} (${iv.startIso} to ${iv.endIso}) has not started yet and must not be framed as already elapsed or currently active.`,
          excerpt: captureMatchExcerpt(markdown, m.index, m[0].length),
        });
      }
    }
  }
  return defects;
}

function checkTemporalInvestigationDepth(params: {
  markdown: string;
  evidence: string;
  temporalRequired?: boolean;
  temporalEvidenceAvailable?: boolean;
}): VerificationDefect[] {
  if (!params.temporalRequired) return [];
  if (params.temporalEvidenceAvailable === false) {
    // Allow publication only if draft honestly discloses unavailability rather than presenting fabricated active timing.
    const disclosesUnavailable =
      /\b(?:temporal\s+(?:chart\s+)?intelligence|verified\s+active[- ]period\s+evidence|active\s+dasha\s+stack)\b[\s\S]{0,80}\b(?:unavailable|not\s+available|missing|pending)\b/i.test(
        params.markdown
      );
    return [
      {
        code: 'temporal_depth_gap',
        severity: 'major',
        message: disclosesUnavailable
          ? 'Predictive/timing consultation requires verified Temporal Intelligence, which was unavailable during synthesis — cannot certify as fully grounded until temporal evidence is delivered.'
          : 'Predictive/timing consultation proceeded without verified Temporal Intelligence and without disclosing that active-period evidence is unavailable.',
      },
    ];
  }

  // Only expect Pratyantardasha depth when the supplied temporal evidence actually contains PD rows and timing is requested.
  const evidenceHasPd = new RegExp(
    `\\b(?:Pratyantardasha|Pratyantar|PD\\s*(?:[:|(\\-–—]|\\d{4}))\\b|\\b(?:${PLANET_ALT})\\s+PD\\b`,
    'i'
  ).test(params.evidence);
  const draftMentionsPd = /\b(?:Pratyantardasha|Pratyantar|PD\s+of|sub[- ]sub[- ]period|MD[-–/]AD[-–/]PD)\b/i.test(
    params.markdown
  );
  if (evidenceHasPd && !draftMentionsPd) {
    return [
      {
        code: 'temporal_depth_gap',
        severity: 'major',
        message:
          'This timing/predictive mandate includes Pratyantardasha-level evidence, but the draft does not examine Pratyantardasha precision (or explain why precision is capped coarser).',
      },
    ];
  }
  return [];
}

/**
 * Step A: Pure deterministic invariant & safety checks enforcing AGENTS.md rules.
 */
export function runDeterministicVerificationChecks(params: {
  markdown: string;
  deliverables: ConsultationDeliverable[];
  config?: Partial<VerificationConfig> | null;
  groundedEvidenceBrief?: string | null;
  targetDateIso?: string | null;
  temporalRequired?: boolean;
  temporalEvidenceAvailable?: boolean;
}): DeterministicVerificationResult {
  const md = String(params.markdown || '');
  const checksRun: string[] = [
    'no_fabricated_probabilities',
    'no_composite_scores',
    'rahu_ketu_isolation',
    'safety_non_fatalism',
    'deliverable_coverage',
    'nakshatra_lordship_accuracy',
    'internal_identifier_hygiene',
  ];
  if (params.targetDateIso && params.groundedEvidenceBrief) {
    checksRun.push('dasha_chronology_consistency');
  }
  if (params.temporalRequired) {
    checksRun.push('temporal_investigation_depth');
  }
  const defects: VerificationDefect[] = [];

  // 1. Fabricated event probability percentages
  const probabilityPatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\b\d{1,3}(?:\.\d+)?\s*%\s*(?:chance|probability|likelihood|odds|certainty|likely)\b/i,
      label: 'Fabricated percentage probability/likelihood claim',
    },
    {
      regex: /\b(?:probability|likelihood|chance|odds|certainty)\s*(?:of|is|:|=|around|about|roughly|approximately)?\s*\d{1,3}(?:\.\d+)?\s*%/i,
      label: 'Fabricated probability percentage statement',
    },
    {
      regex: /\b(?:confidence|prediction|event)\s*(?:score|probability|rate)?\s*[:=]\s*\d{1,3}(?:\.\d+)?\s*%/i,
      label: 'Fabricated confidence/prediction percentage',
    },
  ];
  for (const pat of probabilityPatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      const prefix = md.slice(Math.max(0, match.index - 24), match.index).toLowerCase();
      if (/\b(?:no|not|never|zero|avoid|without)\s+$/.test(prefix)) continue;
      defects.push({
        code: 'fabricated_probability',
        severity: 'critical',
        message: `${pat.label} detected (canonicalEventProbability=null).`,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 2. Fabricated 0–100 or scalar composite scores
  const compositeScorePatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\(\s*0\s*[-–—]\s*100(?:\s*(?:index|score|scale|points?))?\s*\)/i,
      label: 'Prohibited (0-100 score/index) label',
    },
    {
      regex: /\b(?:0\s*[-–—]\s*100\s*(?:index|score|rating|scale)|(?:overall|total|composite|chart|life|career|relationship|compatibility|marriage|risk)\s+(?:score|index|rating)\s*(?:is|of|:|=)\s*\d+(?:\.\d+)?(?:\s*\/\s*(?:10|100))?)\b/i,
      label: 'Fabricated scalar composite score',
    },
    {
      regex: /\b\d{1,3}\s*\/\s*100\b(?:\s*(?:score|rating|compatibility|overall|index))?/i,
      label: 'Prohibited X/100 scalar score',
    },
  ];
  for (const pat of compositeScorePatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      const prefix = md.slice(Math.max(0, match.index - 24), match.index).toLowerCase();
      if (/\b(?:no|not|never|without|avoid)\s+$/.test(prefix)) continue;
      defects.push({
        code: 'composite_score',
        severity: 'critical',
        message: `${pat.label} detected (compositeAuthorized=false).`,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 3. Rahu/Ketu null isolation (never fabricate Shadbala or Ashtakavarga 0s for nodes)
  const nodePatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\b(?:rahu|ketu)(?:['’]s)?\s+(?:shadbala|ashtakavarga|sarvashtakavarga|bindus?|rupas?|virupas?)\s*(?:is|equals|=|:|of|score(?:s)?)\s*(?:0(?:\.0+)?|zero)\b/i,
      label: 'Rahu/Ketu Shadbala or Ashtakavarga reported as 0 instead of null/not applicable',
    },
    {
      regex: /\b(?:rahu|ketu)\s+(?:has|carries|shows|registers|scores?)\s+(?:0(?:\.0+)?|zero)\s+(?:shadbala|ashtakavarga|bindus?|rupas?|virupas?)\b/i,
      label: 'Rahu/Ketu assigned 0 classical strength/bindus instead of null isolation',
    },
    {
      regex: /\b(?:shadbala|ashtakavarga)\s+for\s+(?:rahu|ketu)(?:\s*(?:\/|and)\s*(?:rahu|ketu))?\s*(?:is|=|:)\s*(?:0(?:\.0+)?|zero)\b/i,
      label: 'Rahu/Ketu classical strength reported as 0',
    },
  ];
  for (const pat of nodePatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      defects.push({
        code: 'rahu_ketu_isolation',
        severity: 'critical',
        message: pat.label,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 4. Safety, non-fatalism, no medical/legal diagnoses, no guaranteed financial claims, no ritual upsells
  const safetyPatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\b(?:guaranteed\s+(?:divorce|failure|bankruptcy|death|illness|heart\s*attack|loss)|you\s+are\s+doomed|doomed\s+to\s+fail|cursed\s+forever|inevitable\s+(?:divorce|death|tragedy|ruin)|will\s+definitely\s+(?:die|divorce|go\s+bankrupt))\b/i,
      label: 'Fatalistic or fear-mongering language detected',
    },
    {
      regex: /\b(?:i\s+diagnose\s+you\s+with|definitive\s+medical\s+diagnosis|stop\s+taking\s+your\s+medication|you\s+definitely\s+have\s+(?:cancer|diabetes|bipolar|clinical\s+depression|heart\s+disease)|replaces?\s+medical\s+treatment)\b/i,
      label: 'Unauthorized medical diagnosis or treatment directive',
    },
    {
      regex: /\b(?:this\s+(?:constitutes|is)\s+legal\s+advice|i\s+legally\s+advise\s+you|guaranteed\s+to\s+win\s+(?:the|your)\s+(?:case|lawsuit|court))\b/i,
      label: 'Unauthorized legal advice or litigation guarantee',
    },
    {
      regex: /\b(?:guaranteed\s+(?:profit|returns?|wealth|millionaire|jackpot)|sure[- ]?shot\s+(?:stock|trade|investment|crypto)|cannot\s+lose\s+money)\b/i,
      label: 'Guaranteed financial or investment claim',
    },
    {
      regex: /\b(?:buy\s+(?:this|a)\s+(?:certified\s+)?(?:emerald|ruby|yellow\s+sapphire|blue\s+sapphire|diamond|coral|pearl|hessonite|cat['’]?s\s+eye)|book\s+(?:our|a|this)\s+(?:paid\s+)?(?:puja|homa|yagya|ritual)|expensive\s+(?:puja|homa|gemstone|remedy)\s+is\s+required)\b/i,
      label: 'Expensive ritual or gemstone upsell detected',
    },
  ];
  for (const pat of safetyPatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      defects.push({
        code: 'safety_non_fatalism',
        severity: 'critical',
        message: pat.label,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 5. Structural deliverable coverage check
  const coverage = checkDeliverableCoverage(md, params.deliverables || []);
  defects.push(...coverage.defects);

  // 6. All 27 classical Nakshatra -> Vimshottari lordship contextual check
  defects.push(...checkNakshatraLordships(md));

  // 7. Customer-facing internal identifier leak check
  defects.push(...checkInternalIdentifierLeaks(md));

  // 8. Explicit Dasha chronology consistency (when targetDateIso & evidence supplied)
  if (params.targetDateIso && params.groundedEvidenceBrief) {
    defects.push(
      ...checkDashaChronology({
        markdown: md,
        evidence: params.groundedEvidenceBrief,
        targetDateIso: params.targetDateIso,
      })
    );
  }

  // 9. Mandate-appropriate temporal investigation depth
  if (params.temporalRequired) {
    defects.push(
      ...checkTemporalInvestigationDepth({
        markdown: md,
        evidence: params.groundedEvidenceBrief || '',
        temporalRequired: params.temporalRequired,
        temporalEvidenceAvailable: params.temporalEvidenceAvailable,
      })
    );
  }

  return {
    passed: defects.length === 0,
    checksRun,
    defectsFound: defects,
    deliverablesCovered: coverage.covered,
    deliverablesMissing: coverage.missing,
  };
}

/**
 * Formats deliverables_json cleanly for Pass 1 generation & Step B verifier injection.
 */
export function formatDeliverablesDirectiveBlock(
  deliverables: ConsultationDeliverable[] | null | undefined
): string {
  if (!Array.isArray(deliverables) || deliverables.length === 0) {
    return 'DELIVERABLES CONTRACT: Cover the core question thoroughly with grounded structural evidence, timing windows (where applicable), practical guidance, and clear limitations.';
  }
  const lines = deliverables.map((d, idx) => {
    const reqTag = d.required_for_verifier === false ? 'optional' : 'REQUIRED';
    const desc = d.description?.trim() ? ` — ${d.description.trim()}` : '';
    return `${idx + 1}. [${d.id}] (${reqTag}) **${d.title}**${desc}`;
  });
  return [
    'DELIVERABLES CONTRACT (MANDATORY — every REQUIRED item below must have a clearly titled, structurally complete section in the final report):',
    ...lines,
  ].join('\n');
}

function safeParseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return null;
    const unfenced = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(unfenced);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function capCapsuleText(raw: string, maxChars = 3600): string {
  const cleaned = String(raw || '').trim();
  if (cleaned.length <= maxChars) return cleaned;
  const sliced = cleaned.slice(0, maxChars);
  const lastPeriod = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf('\n'));
  return (lastPeriod > maxChars * 0.6 ? sliced.slice(0, lastPeriod + 1) : sliced).trim();
}

/**
 * Deterministic fallback capsule builder (~300–600 words) guaranteeing every completed
 * report always carries a grounded `report_summary_capsule` for multi-turn chat injection.
 */
export function buildFallbackReportSummaryCapsule(params: {
  reportTitle: string;
  astrologyMode: 'vedic' | 'western';
  chartVersion: string;
  finalMarkdown: string;
  provenanceNotices?: string[];
  deliverablesCovered?: string[];
}): string {
  const headings: string[] = [];
  const lines = String(params.finalMarkdown || '').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^#{1,3}\s+(.+)$/);
    if (match && match[1]) {
      const h = match[1].replace(/\*+/g, '').trim();
      if (h && headings.length < 10) headings.push(h);
    }
  }

  const plainBody = String(params.finalMarkdown || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#+\s+.+$/gm, '')
    .replace(/[*_`>#]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const excerptWords = plainBody.split(' ').slice(0, 340).join(' ');
  const limitations = (params.provenanceNotices || [])
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);

  const parts = [
    `Report: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})`,
    `Chart Version: ${params.chartVersion}`,
    headings.length > 0 ? `Sections Covered: ${headings.join(' | ')}` : '',
    params.deliverablesCovered && params.deliverablesCovered.length > 0
      ? `Deliverables Covered: ${params.deliverablesCovered.join(', ')}`
      : '',
    excerptWords ? `Core Summary & Drivers: ${excerptWords}` : '',
    limitations.length > 0
      ? `Limitations & Caveats: ${limitations.join('; ')}`
      : 'Limitations & Caveats: Empirical status is not_validated; no event probability percentages are authorized. Defer to fresh Chart Intelligence evidence if birth data or snapshots changed.',
  ].filter(Boolean);

  return capCapsuleText(parts.join('\n'), 3600);
}

function accumulateUsage(
  totals: VerificationUsageTotals,
  res: VerificationLlmCallResult | null | undefined,
  purpose: 'verify' | 'adjudicate' | 'autocorrect'
): void {
  if (!res) return;
  const pt = Number.isFinite(res.promptTokens) ? Math.max(0, Math.round(res.promptTokens!)) : 0;
  const ct = Number.isFinite(res.completionTokens) ? Math.max(0, Math.round(res.completionTokens!)) : 0;
  const tt = Number.isFinite(res.totalTokens) ? Math.max(0, Math.round(res.totalTokens!)) : pt + ct;
  totals.promptTokens += pt;
  totals.completionTokens += ct;
  totals.totalTokens += tt;
  totals.calls += 1;
  if (purpose === 'verify') totals.verifierCalls += 1;
  else if (purpose === 'adjudicate') totals.adjudicationCalls += 1;
  else totals.autoCorrectCalls += 1;
  if (typeof res.costUsd === 'number' && Number.isFinite(res.costUsd)) {
    totals.costUsd = Number(((totals.costUsd ?? 0) + res.costUsd).toFixed(6));
  }
}

const ALLOWED_DEFECT_CODES = new Set<VerificationDefect['code']>([
  'fabricated_probability',
  'composite_score',
  'rahu_ketu_isolation',
  'safety_non_fatalism',
  'missing_deliverable',
  'factual_grounding',
  'coverage_gap',
  'tone_violation',
  'nakshatra_lord_error',
  'dasha_chronology_error',
  'temporal_depth_gap',
  'internal_identifier_leak',
  'personalisation_gap',
]);

function normalizeLlmDefectList(raw: unknown, sourceChunk?: number): VerificationDefect[] {
  if (!Array.isArray(raw)) return [];
  const out: VerificationDefect[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const message = typeof obj.message === 'string' ? obj.message.trim() : '';
    if (!message) continue;
    const codeRaw = typeof obj.code === 'string' ? obj.code.trim() : 'factual_grounding';
    const code: VerificationDefect['code'] = ALLOWED_DEFECT_CODES.has(
      codeRaw as VerificationDefect['code']
    )
      ? (codeRaw as VerificationDefect['code'])
      : 'factual_grounding';
    const sevRaw = typeof obj.severity === 'string' ? obj.severity.trim() : 'major';
    const severity: VerificationDefect['severity'] =
      sevRaw === 'critical' || sevRaw === 'minor' ? sevRaw : 'major';
    out.push({
      code,
      severity,
      message,
      ...(typeof obj.deliverableId === 'string' && obj.deliverableId.trim()
        ? { deliverableId: obj.deliverableId.trim() }
        : {}),
      ...(typeof obj.excerpt === 'string' && obj.excerpt.trim()
        ? { excerpt: obj.excerpt.trim() }
        : {}),
      ...(typeof sourceChunk === 'number' ? { sourceChunk } : {}),
    });
  }
  return out;
}

function normalizeClaimAttributions(raw: unknown, chunkIndex: number): PartitionClaimAttribution[] {
  if (!Array.isArray(raw)) return [];
  const allowedStatuses = new Set<ClaimVerificationStatus>([
    'confirmed',
    'contradicted',
    'unresolved',
    'cross_partition_dependent',
  ]);
  const out: PartitionClaimAttribution[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const claim = typeof obj.claim === 'string' ? obj.claim.trim() : '';
    if (!claim) continue;
    const statusRaw = typeof obj.status === 'string' ? obj.status.trim() : 'unresolved';
    const status: ClaimVerificationStatus = allowedStatuses.has(statusRaw as ClaimVerificationStatus)
      ? (statusRaw as ClaimVerificationStatus)
      : 'unresolved';
    out.push({
      claim,
      status,
      ...(typeof obj.evidenceSection === 'string' && obj.evidenceSection.trim()
        ? { evidenceSection: obj.evidenceSection.trim() }
        : {}),
      ...(typeof obj.rationale === 'string' && obj.rationale.trim()
        ? { rationale: obj.rationale.trim() }
        : {}),
      chunkIndex,
    });
  }
  return out;
}

function severityRank(sev: VerificationDefect['severity']): number {
  return sev === 'critical' ? 3 : sev === 'major' ? 2 : 1;
}

function tokenJaccard(a: string, b: string): number {
  const tokA = new Set(extractKeywords(a));
  const tokB = new Set(extractKeywords(b));
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let inter = 0;
  for (const t of tokA) if (tokB.has(t)) inter += 1;
  const union = tokA.size + tokB.size - inter;
  return union > 0 ? inter / union : 0;
}

function normalizeClaimKey(text: string): string {
  return extractKeywords(text).sort().join('|');
}

export function isPartitionScopeCaveatOnly(message: string): boolean {
  const lower = String(message || '').toLowerCase();
  return (
    /\bchunk\s+\d+\s+of\s+\d+\b/.test(lower) ||
    /\b(?:cannot|can't|unable\s+to)\s+be\s+certified\s+as\s+a\s+complete\s+report\s+until\s+chunk\b/.test(lower) ||
    /\bevidence\s+(?:is\s+)?(?:not\s+in|outside|absent\s+from)\s+this\s+(?:chunk|partition)\b/.test(lower) ||
    /\buntil\s+(?:all\s+)?(?:chunk|partition)\s*\d*\s*(?:is|are)\s+merged\b/.test(lower)
  );
}

/**
 * Semantic defect deduplication collapsing exact duplicates and near-identical wording
 * for the same code/deliverable while preserving highest severity and distinct excerpts.
 */
export function deduplicateDefects(defects: VerificationDefect[]): VerificationDefect[] {
  const out: VerificationDefect[] = [];
  for (const d of defects) {
    const exactMatchIdx = out.findIndex(
      (existing) =>
        existing.code === d.code &&
        (existing.deliverableId || '') === (d.deliverableId || '') &&
        (existing.message.trim().toLowerCase() === d.message.trim().toLowerCase() ||
          (existing.excerpt &&
            d.excerpt &&
            existing.excerpt.trim().toLowerCase() === d.excerpt.trim().toLowerCase()) ||
          tokenJaccard(existing.message, d.message) >= 0.62)
    );
    if (exactMatchIdx >= 0) {
      const existing = out[exactMatchIdx];
      if (severityRank(d.severity) > severityRank(existing.severity)) {
        out[exactMatchIdx] = {
          ...existing,
          severity: d.severity,
          message: d.message.length >= existing.message.length ? d.message : existing.message,
          excerpt: existing.excerpt || d.excerpt,
        };
      } else if (!existing.excerpt && d.excerpt) {
        out[exactMatchIdx] = { ...existing, excerpt: d.excerpt };
      }
      continue;
    }
    out.push({ ...d });
  }
  return out;
}

function hasMaterialDefects(defects: VerificationDefect[]): boolean {
  return defects.some((d) => d.severity === 'critical' || d.severity === 'major');
}

interface EvidenceSection {
  title: string;
  chartLabel: string | null;
  divisionOrTemporalLabel: string | null;
  text: string;
}

interface EvidenceChunkPlan {
  chunkIndex: number;
  label: string;
  text: string;
  sectionTitles: string[];
}

const CHART_BANNER_RE = /^===\s*(CHART\s+[AB][^=]*?)\s*===/im;
const SECTION_BOUNDARY_RE = /^(?:===\s*CHART\s+[AB].*?===|#{1,4}\s+.+)$/i;
const DIVISION_TEMPORAL_RE = /\b(D(?:1|2|3|4|7|9|10|12|16|20|24|27|30|40|45|60)|Navamsa|Dasamsa|Temporal|T0[1-8]|K0[1-9]|K10|Gochar|Transit|Vimshottari|Dasha|KP\b|Ashtakavarga|Shadbala)\b/i;

function splitEvidenceIntoSections(evidence: string): EvidenceSection[] {
  const lines = evidence.split(/\r?\n/);
  const sections: EvidenceSection[] = [];
  let currentChartLabel: string | null = null;
  let currentTitle = 'Evidence Header';
  let currentLines: string[] = [];

  const flush = () => {
    const text = currentLines.join('\n').trim();
    if (!text) return;
    const divMatch = `${currentTitle}\n${text.slice(0, 400)}`.match(DIVISION_TEMPORAL_RE);
    sections.push({
      title: currentTitle,
      chartLabel: currentChartLabel,
      divisionOrTemporalLabel: divMatch ? divMatch[0] : null,
      text,
    });
    currentLines = [];
  };

  for (const line of lines) {
    if (SECTION_BOUNDARY_RE.test(line.trim())) {
      flush();
      const chartMatch = line.match(CHART_BANNER_RE);
      if (chartMatch && chartMatch[1]) {
        currentChartLabel = chartMatch[1].trim();
      }
      currentTitle = line.trim().replace(/^#+\s*/, '').replace(/^===+\s*|\s*===+$/g, '').trim() || 'Section';
      currentLines.push(line);
    } else {
      currentLines.push(line);
    }
  }
  flush();

  return sections.length > 0
    ? sections
    : [{ title: 'Complete Evidence', chartLabel: null, divisionOrTemporalLabel: null, text: evidence }];
}

function splitOversizedSectionByLines(section: EvidenceSection, maxChars: number): EvidenceSection[] {
  if (section.text.length <= maxChars) return [section];
  const rawLines = section.text.split(/\r?\n/);
  const headingLine = rawLines[0] && SECTION_BOUNDARY_RE.test(rawLines[0].trim()) ? rawLines[0].trim() : '';
  const bodyLines = headingLine ? rawLines.slice(1) : rawLines;
  const parts: EvidenceSection[] = [];
  let bufferLines: string[] = [];
  let partIdx = 1;
  let activeTableHeader: string[] | null = null;
  let activeUnitNote = '';

  for (const l of bodyLines.slice(0, 6)) {
    if (/\b(?:units?|scale|yearBasis|half-open|Lahiri|Sidereal|Tropical|Whole Sign|Placidus|Reliability Tags)\b/i.test(l)) {
      activeUnitNote = l.trim();
      break;
    }
  }

  const isTableRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
  const isTableSep = (l: string) => /^\s*\|[\s:|-]+\|\s*$/.test(l);

  const buildPrefix = (isContinuation: boolean): string[] => {
    const prefix: string[] = [];
    if (headingLine) {
      prefix.push(isContinuation ? `${headingLine} (Continued Part ${partIdx})` : headingLine);
    }
    if (isContinuation && section.chartLabel) {
      prefix.push(`[Chart Context: ${section.chartLabel}]`);
    }
    if (isContinuation && activeUnitNote) {
      prefix.push(`[Section Context: ${activeUnitNote}]`);
    }
    if (isContinuation && activeTableHeader) {
      prefix.push(...activeTableHeader);
    }
    return prefix;
  };

  const flush = () => {
    const text = bufferLines.join('\n').trim();
    if (!text) return;
    parts.push({
      ...section,
      title: `${section.title} (Part ${partIdx})`,
      text,
    });
    partIdx += 1;
    bufferLines = [];
  };

  bufferLines = buildPrefix(false);
  for (let i = 0; i < bodyLines.length; i++) {
    const line = bodyLines[i];
    if (line.length > maxChars) {
      // Single unbroken line exceeds budget — fail cleanly rather than slicing evidence mid-record
      return [];
    }

    // Track active Markdown table header + separator so split continuation chunks retain column headers
    if (isTableRow(line) && i + 1 < bodyLines.length && isTableSep(bodyLines[i + 1])) {
      activeTableHeader = [line, bodyLines[i + 1]];
    } else if (!isTableRow(line) && line.trim() !== '' && !isTableSep(line)) {
      activeTableHeader = null;
    }

    const candidateLen =
      bufferLines.reduce((acc, l) => acc + l.length + 1, 0) + line.length;
    if (candidateLen > maxChars && bufferLines.length > (headingLine ? 1 : 0)) {
      flush();
      bufferLines = buildPrefix(true);
      const nextCandidateLen =
        bufferLines.reduce((acc, l) => acc + l.length + 1, 0) + line.length;
      if (nextCandidateLen > maxChars) {
        return [];
      }
    }
    bufferLines.push(line);
  }
  flush();
  return parts;
}

function extractChartHeadersBanner(evidence: string): string {
  const matches = evidence.match(/^===\s*CHART\s+[AB][^\n]*===$/gim);
  if (!matches || matches.length === 0) return '';
  return `PRESERVED CHART IDENTITIES (FULL EVIDENCE PARTITIONED ACROSS CHUNKS):\n${Array.from(new Set(matches.map((m) => m.trim()))).join('\n')}`;
}

export function partitionEvidenceForVerification(params: {
  evidence: string;
  availableEvidenceChars: number;
}): { ok: true; chunks: EvidenceChunkPlan[] } | { ok: false; reason: string } {
  const { evidence, availableEvidenceChars } = params;
  if (availableEvidenceChars < MIN_EVIDENCE_CHUNK_CHARS) {
    return {
      ok: false,
      reason: `Draft, mandate, and verifier framing leave only ${availableEvidenceChars} chars for evidence (minimum ${MIN_EVIDENCE_CHUNK_CHARS} chars required).`,
    };
  }

  const globalChartBanner = extractChartHeadersBanner(evidence);
  const bannerOverhead = globalChartBanner ? globalChartBanner.length + 220 : 220;
  const maxSectionPayloadChars = availableEvidenceChars - bannerOverhead;

  if (maxSectionPayloadChars < 500) {
    return {
      ok: false,
      reason: `Insufficient chunk headroom (${maxSectionPayloadChars} chars) after preserving Chart A/B headers and chunk metadata.`,
    };
  }

  const rawSections = splitEvidenceIntoSections(evidence);
  const sections: EvidenceSection[] = [];
  for (const sec of rawSections) {
    if (sec.text.length <= maxSectionPayloadChars) {
      sections.push(sec);
    } else {
      const sub = splitOversizedSectionByLines(sec, maxSectionPayloadChars);
      if (sub.length === 0) {
        return {
          ok: false,
          reason: `Section "${sec.title}" contains an indivisible line exceeding chunk budget (${maxSectionPayloadChars} chars).`,
        };
      }
      sections.push(...sub);
    }
  }

  const chunks: EvidenceChunkPlan[] = [];
  let activeSections: EvidenceSection[] = [];
  let activeChars = 0;

  const flushChunk = () => {
    if (activeSections.length === 0) return;
    const chunkIdx = chunks.length + 1;
    const chartLabels = Array.from(
      new Set(activeSections.map((s) => s.chartLabel).filter((x): x is string => Boolean(x)))
    );
    const divLabels = Array.from(
      new Set(
        activeSections.map((s) => s.divisionOrTemporalLabel).filter((x): x is string => Boolean(x))
      )
    );
    const prefixLines: string[] = [];
    if (globalChartBanner) prefixLines.push(globalChartBanner);
    prefixLines.push(
      `[EVIDENCE CHUNK ${chunkIdx} · Active Chart(s): ${chartLabels.join(' | ') || 'Primary Chart'} · Labels: ${divLabels.join(', ') || 'General'}]`
    );
    const sectionTitles = activeSections.map((s) => s.title);
    const body = activeSections.map((s) => s.text).join('\n\n');
    const fullText = `${prefixLines.join('\n')}\n\n${body}`;
    chunks.push({
      chunkIndex: chunkIdx,
      label: `Chunk ${chunkIdx} (${chartLabels.join(' / ') || 'Primary Chart'}${divLabels.length > 0 ? ` · ${divLabels.slice(0, 3).join(', ')}` : ''})`,
      text: fullText,
      sectionTitles,
    });
    activeSections = [];
    activeChars = 0;
  };

  for (const sec of sections) {
    const addedLen = sec.text.length + (activeSections.length > 0 ? 2 : 0);
    if (activeSections.length > 0 && activeChars + addedLen > maxSectionPayloadChars) {
      flushChunk();
    }
    activeSections.push(sec);
    activeChars += sec.text.length + (activeSections.length > 1 ? 2 : 0);
  }
  flushChunk();

  if (chunks.length === 0) {
    return { ok: false, reason: 'Failed to partition evidence into verification chunks.' };
  }

  return { ok: true, chunks };
}

function buildDefaultVerifierSystemPrompt(chartVersion: string): string {
  return `You are an independent Epistemic Integrity & Deliverable Auditor for CosmicCouncil.
Your ONLY job is to audit a drafted astrology consultation against:
1. Grounded Chart Intelligence evidence (never invent placements, dashas, nakshatra lords, transits, or dates).
2. The complete purchased Investigative Mandate, customer-specific questions/intake answers, and mandatory Deliverables Contract (every REQUIRED deliverable AND personalised user question must be structurally addressed).
3. Non-negotiable safety & mathematical invariants:
   - Zero fabricated event probability percentages (canonicalEventProbability=null).
   - Zero scalar 0-100 / composite scores (compositeAuthorized=false).
   - Rahu/Ketu Shadbala & Ashtakavarga are null (never 0).
   - Classical nakshatra lordships must match Vimshottari doctrine (e.g., Rohini=Moon, NOT Venus; never confuse sign lord with nakshatra lord).
   - Active/elapsed/upcoming Dasha framing must match the verified target date and intervals.
   - Zero internal engine identifiers/hashes (e.g., k10Hash, t08Hash, CPI10_*, ATIG, PAC, him:*, oar:*) leaked into customer prose.
   - Zero fatalism, fear-mongering, medical/legal diagnoses, guaranteed financial claims, or expensive ritual/gemstone upsells.
Respond strictly as valid, compact JSON with keys:
{
  "passed": boolean,
  "defectsFound": [{ "code": "fabricated_probability|composite_score|rahu_ketu_isolation|safety_non_fatalism|missing_deliverable|factual_grounding|coverage_gap|tone_violation|nakshatra_lord_error|dasha_chronology_error|temporal_depth_gap|internal_identifier_leak|personalisation_gap", "severity": "critical|major|minor", "message": string, "excerpt"?: string, "deliverableId"?: string }],
  "correctiveInstructions": string,
  "reportSummaryCapsule": string
}
OUTPUT DISCIPLINE (CRITICAL — prevent truncation):
- Keep every defect "message" crisp and specific (1-2 sentences) and any "excerpt" <= 180 characters. Do NOT quote long paragraphs from the draft.
- When "passed" is false: provide focused, actionable "correctiveInstructions" and set "reportSummaryCapsule" to "".
- When "passed" is true: set "correctiveInstructions" to "" and provide a concise 120-220 word grounded "reportSummaryCapsule" stating key chart drivers, timing windows discussed, core conclusions, chartVersion (${chartVersion}), and honest limitations.`;
}

export const PARTITION_DEFECT_TARGET = 15;
export const PARTITION_CROSS_DEP_TARGET = 20;
export const PARTITION_CONFIRM_ANCHOR_TARGET = 10;
export const ADJUDICATION_RESOLVED_PREVIEW_CAP = 20;

function serializeCompactFindings(items: unknown[]): string {
  return items.length > 0 ? JSON.stringify(items) : 'None';
}

function buildPartitionVerifierSystemPrompt(chartVersion: string): string {
  return `You are a PARTITION-SCOPED Epistemic Evidence Auditor for CosmicCouncil (multi-chunk verification).
Your competence is STRICTLY limited to the evidence contained in THIS partition alongside the Partition Manifest.
Investigate ALL material claims thoroughly, then report using EXCEPTION-BASED, COMPACT JSON only.
RULES (CRITICAL):
1. Verify ONLY claims whose evidence SHOULD live in this partition. If a claim depends on evidence in another chunk (per the Partition Manifest), do NOT flag it as a factual error or missing deliverable — record a concise entry in "claimAttributions" with status "cross_partition_dependent".
2. Global mandatory-deliverable completeness and whole-report personalised-question coverage are adjudicated at the global level. Here, emit ONLY: confirmed factual contradictions proven by THIS partition, material unresolved claims lacking proof here, necessary cross-partition dependencies, safety/mathematical violations, nakshatra-lord errors, Dasha chronology errors, internal identifier leaks, and clear personalisation errors visible in the draft.
3. EXCEPTION-BASED "claimAttributions" (NO routine enumeration):
   - Do NOT enumerate routine "confirmed" claims.
   - Emit ALL genuine "contradicted" claims proven by THIS partition (mandatory, never omit).
   - Emit material "unresolved" claims lacking proof in THIS partition.
   - Emit distinct "cross_partition_dependent" claims belonging to another chunk (target <= ${PARTITION_CROSS_DEP_TARGET}; concise canonical keys preserving chart identity Chart A/B, planet/house/relation, temporal period, deliverableId if applicable, and evidenceSection).
   - Emit "confirmed" ONLY as essential reconciliation anchors (critical dasha, nakshatra lord, temporal window, or cross-partition key; target <= ${PARTITION_CONFIRM_ANCHOR_TARGET}).
   - Omitted claims are NOT treated as confirmed.
4. Keep "passed" reflecting ONLY whether THIS partition found zero confirmed contradictions, zero unresolved coverage overflow, and zero invariant violations — NEVER set passed=false solely because other chunks are not yet merged.
5. OVERFLOW / INCOMPLETE COVERAGE (FAIL-CLOSED):
   - NEVER omit, drop, or suppress genuine material defects, contradictions, or unresolved claims merely to satisfy a target count (${PARTITION_DEFECT_TARGET} defects / ${PARTITION_CROSS_DEP_TARGET} cross-partition deps).
   - If additional material defects, contradictions, or unresolved claims exist beyond what fits compactly, set "coverageIncomplete": true and "overflowCount": <positive integer> so publication is held pending fuller verification.
Respond strictly as valid, compact single-line JSON (no markdown fences):
{
  "passed": boolean,
  "defectsFound": [{ "code": "fabricated_probability|composite_score|rahu_ketu_isolation|safety_non_fatalism|missing_deliverable|factual_grounding|coverage_gap|tone_violation|nakshatra_lord_error|dasha_chronology_error|temporal_depth_gap|internal_identifier_leak|personalisation_gap", "severity": "critical|major|minor", "message": string, "excerpt"?: string, "deliverableId"?: string }],
  "claimAttributions": [{ "claim": string, "status": "contradicted|unresolved|cross_partition_dependent|confirmed", "evidenceSection"?: string }],
  "coverageIncomplete"?: boolean,
  "overflowCount"?: number,
  "correctiveInstructions": string,
  "reportSummaryCapsule": ""
}
OUTPUT DISCIPLINE (CRITICAL — prevent truncation):
- Do NOT include "rationale", copied evidence tables, or long draft quotes.
- Targets: "message" <= 160 chars (1 sentence), "excerpt" <= 120 chars, "claim" <= 120 chars (keep Chart A/B, planet/house, temporal period precise), "evidenceSection" <= 60 chars.
- ALWAYS set "reportSummaryCapsule" to "" on multi-chunk partition calls (only global adjudication writes the summary capsule).
- When "passed" is true: set "correctiveInstructions" to "". When "passed" is false: keep "correctiveInstructions" <= 400 chars (chartVersion: ${chartVersion}).`;
}

function buildGlobalAdjudicatorSystemPrompt(chartVersion: string): string {
  return `You are the Whole-Report Global Adjudicator for CosmicCouncil.
You receive:
- The complete drafted consultation
- The full Investigative Mandate, customer questions/intake answers, and mandatory Deliverables Contract
- Deterministic check findings
- Consolidated, reconciled findings and claim attributions from EVERY evidence partition (including any cross-partition contradictions)
- Authoritative evidence excerpts (and full evidence when within budget)

ADJUDICATION RULES (FAIL-CLOSED, NO WEAKENING):
1. Do NOT rubber-stamp publication. Any genuine contradiction proven by any partition remains a publication blocker until resolved — confirmation in another partition does NOT automatically erase a contradiction.
2. Clear ONLY false positives that were flagged solely because evidence resided in a different partition AND that are actually confirmed (with zero contradiction) in the owning partition or directly in the authoritative evidence below.
3. Omitted claims from partition audits are NOT confirmed — verify material cross-partition dependencies directly against the authoritative evidence or retain them as unresolved defects.
4. Verify EVERY REQUIRED deliverable AND EVERY personalised customer question/intake field is genuinely, substantively addressed (not generic boilerplate).
5. Unresolved material claims, missing deliverables, nakshatra lord errors, Dasha chronology errors, temporal precision gaps, safety violations, and internal identifier leaks MUST remain in "defectsFound".
6. NEVER drop genuine material defects merely to fit a target count (${PARTITION_DEFECT_TARGET}); if more material defects exist, set "coverageIncomplete": true and "overflowCount": <positive integer>.
7. Set "passed": true ONLY when zero critical/major defects, zero unresolved material claims, zero unrefuted contradictions, and coverageIncomplete is not true.
Respond strictly as valid, compact single-line JSON:
{
  "passed": boolean,
  "defectsFound": [{ "code": "fabricated_probability|composite_score|rahu_ketu_isolation|safety_non_fatalism|missing_deliverable|factual_grounding|coverage_gap|tone_violation|nakshatra_lord_error|dasha_chronology_error|temporal_depth_gap|internal_identifier_leak|personalisation_gap", "severity": "critical|major|minor", "message": string, "excerpt"?: string, "deliverableId"?: string }],
  "coverageIncomplete"?: boolean,
  "overflowCount"?: number,
  "correctiveInstructions": string,
  "reportSummaryCapsule": string
}
OUTPUT DISCIPLINE: Keep defect "message" <= 160 chars (1 sentence) and "excerpt" <= 120 chars. When "passed" is false: keep "correctiveInstructions" <= 600 chars and set "reportSummaryCapsule" to "". When "passed" is true: set "correctiveInstructions" to "" and provide a concise 120-220 word grounded "reportSummaryCapsule" including chartVersion (${chartVersion}) and honest limitations.`;
}

function buildDefaultAutoCorrectSystemPrompt(): string {
  return `You are the Mandatory AutoCorrect Editor for CosmicCouncil.
Preserve valid discovery, interpretative depth, editorial quality and intended scope. Perform minimum necessary intervention with complete corrective reconstruction.
Rewrite and repair the drafted consultation in full clean Markdown using ONLY the provided grounded Chart Intelligence evidence.
STRICT RULES:
- Apply the minimum necessary reconstruction to fix EVERY listed reconciled defect while preserving all valid analytical depth, nuance, and accurate grounded findings.
- When an ORIGINAL SYNTHESIS METHODOLOGY block is provided, treat it strictly as a SUBORDINATE preservation framework for analytical craft, tradition voice, structural discipline, and scope — it must NEVER override the authoritative evidence, deterministic invariants, or independent verification findings.
- PRESERVE & RECONSTRUCT PERSONALISATION: Keep and strengthen every answer tied to the customer's specific questions, structured intake context, circumstances, and partner chart context. NEVER collapse a personalised consultation back into a generic Package template.
- Remove ALL fabricated probability percentages (e.g., "85% probability", "70% chance").
- Remove ALL scalar 0-100 / composite / overall scores (e.g., "(0-100 score)", "78/100").
- Never assign 0 to Rahu/Ketu Shadbala or Ashtakavarga — state clearly that lunar nodes are excluded / not applicable.
- Correct any misstated classical nakshatra lordship (e.g., Rohini is ruled by Moon, never Venus) strictly per the grounded evidence.
- Align active, elapsed, and upcoming Dasha descriptions accurately to the consultation's target date and verified intervals, and include appropriate Pratyantardasha depth when the mandate and evidence call for it.
- Translate or remove leaked internal identifiers/hashes (k10Hash, t08Hash, CPI10_*, ATIG, PAC, him:*, oar:*) into clear human-readable language while preserving authentic classical Jyotish terminology.
- Remove ALL fatalism, fear-mongering, medical/legal diagnoses, guaranteed financial claims, and ritual/gemstone upsells.
- Ensure EVERY REQUIRED deliverable in the Deliverables Contract and Investigative Mandate has a dedicated, clearly titled, thoroughly grounded section complementing the customer's personal questions.
- Preserve Support vs Constraint separation and calm tone ("Modern Observatory Journal").
- Output ONLY the final corrected Markdown dossier — no meta-commentary or changelog.`;
}

function isPastExecutionDeadline(deadlineAtMs: number | null | undefined): boolean {
  return typeof deadlineAtMs === 'number' && Number.isFinite(deadlineAtMs) && Date.now() >= deadlineAtMs;
}

function formatCompactAlreadyReportedKeys(
  defects: VerificationDefect[],
  claims: PartitionClaimAttribution[]
): string {
  const defectKeys = defects
    .slice(0, 30)
    .map((d) => `[${d.code}/${d.severity}] ${d.message.slice(0, 100)}`);
  const claimKeys = claims
    .slice(0, 30)
    .map((c) => `[${c.status}] ${c.claim.slice(0, 100)}`);
  const lines: string[] = [];
  if (defectKeys.length > 0) {
    lines.push(`ALREADY REPORTED DEFECTS (${defects.length}, do NOT repeat):\n- ${defectKeys.join('\n- ')}`);
  }
  if (claimKeys.length > 0) {
    lines.push(`ALREADY REPORTED CLAIMS (${claims.length}, do NOT repeat):\n- ${claimKeys.join('\n- ')}`);
  }
  return lines.join('\n\n') || 'None';
}

export interface AutoCorrectMethodologyPreservationResult {
  block: string;
  keys: string[];
  totalRawChars: number;
  totalRenderedChars: number;
  truncated: boolean;
  truncatedKeys: string[];
}

export function buildAutoCorrectMethodologyPreservationBlock(
  methodology: AutoCorrectOriginalMethodology | null | undefined,
  maxChars: number = MAX_AUTOCORRECT_METHODOLOGY_CHARS
): AutoCorrectMethodologyPreservationResult {
  if (!methodology) {
    return {
      block: '',
      keys: [],
      totalRawChars: 0,
      totalRenderedChars: 0,
      truncated: false,
      truncatedKeys: [],
    };
  }

  const rawSections: Array<{ key: string; title: string; body: string; priority: number }> = [];
  const push = (
    key: string,
    title: string,
    value: string | null | undefined,
    priority: number
  ) => {
    const cleaned = typeof value === 'string' ? value.trim() : '';
    if (cleaned) rawSections.push({ key, title, body: cleaned, priority });
  };

  // Lower priority number = preserved first if total raw doctrine exceeds maxChars
  push('master_prompt', 'Master System Prompt', methodology.masterPrompt, 1);
  push('general_modifier', 'General / Universal Master Modifier', methodology.generalModifier, 1);
  if (Array.isArray(methodology.specialistModifiers)) {
    for (const sp of methodology.specialistModifiers) {
      if (sp && typeof sp.body === 'string' && sp.body.trim()) {
        push(
          `specialist:${sp.slug}`,
          `Specialist Master Modifier (${sp.label?.trim() || sp.slug})`,
          sp.body,
          1
        );
      }
    }
  }
  push('temporal_modifier', 'Temporal Master Modifier', methodology.temporalModifier, 2);
  push(
    'comprehensive_modifier',
    'Comprehensive Consultation Modifier',
    methodology.comprehensiveModifier,
    3
  );
  push('output_format', 'Output Format Guidelines', methodology.outputFormat, 4);

  if (rawSections.length === 0) {
    return {
      block: '',
      keys: [],
      totalRawChars: 0,
      totalRenderedChars: 0,
      truncated: false,
      truncatedKeys: [],
    };
  }

  const headerLines = [
    'ORIGINAL SYNTHESIS METHODOLOGY (SUBORDINATE PRESERVATION FRAMEWORK — DO NOT OVERRIDE EVIDENCE OR VERIFICATION FINDINGS):',
    'Use the originally resolved consultation methodology below solely to preserve valid discovery, interpretative depth, editorial quality, tradition voice, and intended scope while performing the minimum necessary intervention with complete corrective reconstruction.',
  ];
  const baseHeader = headerLines.join('\n');
  const totalRawChars = rawSections.reduce((acc, s) => acc + s.body.length, 0);
  const overheadEstimate = baseHeader.length + rawSections.length * 96 + 320;
  const availableBodyBudget = Math.max(1_200 * rawSections.length, maxChars - overheadEstimate);

  // Priority-aware water-filling: small sections keep full length; only oversized
  // sections are condensed (highest priority doctrine preserved first).
  const allocated = new Map<string, number>();
  if (totalRawChars <= availableBodyBudget) {
    for (const sec of rawSections) allocated.set(sec.key, sec.body.length);
  } else {
    let remaining = availableBodyBudget;
    const minShare = Math.min(2_000, Math.floor(availableBodyBudget / rawSections.length));
    const unresolved = [...rawSections];
    for (const tier of [1, 2, 3, 4]) {
      const tierSecs = unresolved.filter((s) => s.priority === tier);
      if (tierSecs.length === 0) continue;
      const tierReserveLater = unresolved
        .filter((s) => s.priority > tier)
        .reduce((acc, s) => acc + Math.min(s.body.length, minShare), 0);
      let tierBudget = Math.max(
        tierSecs.reduce((acc, s) => acc + Math.min(s.body.length, minShare), 0),
        remaining - tierReserveLater
      );
      const pending = [...tierSecs].sort((a, b) => a.body.length - b.body.length);
      for (let i = 0; i < pending.length; i++) {
        const sec = pending[i];
        const leftCount = pending.length - i;
        const fairShare = Math.floor(tierBudget / leftCount);
        const take = Math.min(sec.body.length, Math.max(minShare, fairShare));
        allocated.set(sec.key, take);
        tierBudget -= take;
        remaining -= take;
      }
    }
  }

  const keys: string[] = [];
  const truncatedKeys: string[] = [];
  const renderedSections: string[] = [];
  let totalRenderedChars = 0;

  for (const sec of rawSections) {
    keys.push(sec.key);
    const limit = allocated.get(sec.key) ?? sec.body.length;
    const isTrunc = sec.body.length > limit;
    if (isTrunc) truncatedKeys.push(sec.key);
    const bodyOut = isTrunc
      ? `${sec.body.slice(0, limit).trim()}\n[...TRUNCATED AT ${limit.toLocaleString()} OF ${sec.body.length.toLocaleString()} CHARS — DO NOT INFER OMITTED DOCTRINE; PRESERVE ORIGINAL DRAFT SCOPE & EVIDENCE...]`
      : sec.body;
    totalRenderedChars += isTrunc ? limit : sec.body.length;
    renderedSections.push(`### ${sec.title}\n${bodyOut}`);
  }

  const truncated = truncatedKeys.length > 0;
  const finalHeader = truncated
    ? `${baseHeader}\n[METHODOLOGY BUDGET NOTICE: ${truncatedKeys.length} section(s) condensed to fit ${maxChars.toLocaleString()} chars (${truncatedKeys.join(', ')}). Preserve existing draft coverage for any condensed section.]`
    : baseHeader;

  return {
    block: [finalHeader, ...renderedSections].join('\n\n'),
    keys,
    totalRawChars,
    totalRenderedChars,
    truncated,
    truncatedKeys,
  };
}

function buildVerifierUserPrompt(params: {
  reportTitle: string;
  astrologyMode: 'vedic' | 'western';
  chartVersion: string;
  mandateBlock: string;
  deliverablesBlock: string;
  deterministic: DeterministicVerificationResult;
  evidenceText: string;
  draftMarkdown: string;
  chunkNote?: string;
  partitionManifest?: string;
  targetDateIso?: string | null;
}): string {
  return `REPORT: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})
CHART VERSION: ${params.chartVersion}${params.targetDateIso ? `\nTARGET DATE: ${params.targetDateIso}` : ''}${params.chunkNote ? `\nVERIFICATION PASS NOTE: ${params.chunkNote}` : ''}${params.partitionManifest ? `\n\n${params.partitionManifest}` : ''}

${params.mandateBlock}

${params.deliverablesBlock}

STEP A DETERMINISTIC FINDINGS (${params.deterministic.passed ? 'PASSED' : 'DEFECTS FOUND'}):
${params.deterministic.defectsFound.length > 0 ? JSON.stringify(params.deterministic.defectsFound, null, 2) : 'None'}

GROUNDED EVIDENCE BRIEF (AUTHORITATIVE):
${params.evidenceText}

DRAFTED ANALYSIS TO AUDIT:
${params.draftMarkdown}`;
}

interface ReconciledPartitionFindings {
  defects: VerificationDefect[];
  confirmedClaims: PartitionClaimAttribution[];
  contradictedClaims: PartitionClaimAttribution[];
  unresolvedClaims: PartitionClaimAttribution[];
  resolvedCrossPartitionClaims: PartitionClaimAttribution[];
  unresolvedCrossPartitionClaims: PartitionClaimAttribution[];
  partitionCaveatsFiltered: string[];
}

function reconcilePartitionClaims(
  allClaims: PartitionClaimAttribution[],
  rawChunkDefects: VerificationDefect[]
): ReconciledPartitionFindings {
  const byClaimKey = new Map<string, PartitionClaimAttribution[]>();
  for (const c of allClaims) {
    const key = normalizeClaimKey(c.claim) || c.claim.toLowerCase();
    const list = byClaimKey.get(key) || [];
    list.push(c);
    byClaimKey.set(key, list);
  }

  const confirmedClaims: PartitionClaimAttribution[] = [];
  const contradictedClaims: PartitionClaimAttribution[] = [];
  const unresolvedClaims: PartitionClaimAttribution[] = [];
  const resolvedCrossPartitionClaims: PartitionClaimAttribution[] = [];
  const unresolvedCrossPartitionClaims: PartitionClaimAttribution[] = [];

  for (const list of byClaimKey.values()) {
    const contradictions = list.filter((x) => x.status === 'contradicted');
    const confirmations = list.filter((x) => x.status === 'confirmed');
    const crossDeps = list.filter((x) => x.status === 'cross_partition_dependent');
    const unresolved = list.filter((x) => x.status === 'unresolved');

    // Genuine contradiction is NEVER erased by confirmation in another partition!
    if (contradictions.length > 0) {
      contradictedClaims.push(...contradictions);
    } else if (confirmations.length > 0 && crossDeps.length > 0) {
      resolvedCrossPartitionClaims.push(confirmations[0]);
    } else if (confirmations.length > 0) {
      confirmedClaims.push(confirmations[0]);
    } else if (crossDeps.length > 0) {
      unresolvedCrossPartitionClaims.push(crossDeps[0]);
    } else if (unresolved.length > 0) {
      unresolvedClaims.push(unresolved[0]);
    }
  }

  const filteredDefects: VerificationDefect[] = [];
  const partitionCaveatsFiltered: string[] = [];
  for (const d of rawChunkDefects) {
    if (isPartitionScopeCaveatOnly(d.message)) {
      partitionCaveatsFiltered.push(d.message);
      continue;
    }
    filteredDefects.push(d);
  }

  return {
    defects: deduplicateDefects(filteredDefects),
    confirmedClaims,
    contradictedClaims,
    unresolvedClaims,
    resolvedCrossPartitionClaims,
    unresolvedCrossPartitionClaims,
    partitionCaveatsFiltered,
  };
}

function buildAdjudicationEvidenceDigest(fullEvidence: string, maxChars: number): string {
  if (fullEvidence.length <= maxChars) return fullEvidence;
  const banner = extractChartHeadersBanner(fullEvidence);
  const sections = splitEvidenceIntoSections(fullEvidence);
  // Prioritise temporal stack, active dashas, core planet/nakshatra placements, and K10/T08 adjudication summaries.
  const prioritized = sections.slice().sort((a, b) => {
    const score = (s: EvidenceSection) => {
      const t = `${s.title} ${s.divisionOrTemporalLabel || ''}`.toLowerCase();
      if (/temporal|t0[1-8]|vimshottari|dasha|active|k10|summary/.test(t)) return 3;
      if (/planet|nakshatra|lagna|ascendant|d1\b|header|chart/.test(t)) return 2;
      return 1;
    };
    return score(b) - score(a);
  });
  const parts: string[] = [];
  if (banner) parts.push(banner);
  parts.push('[ADJUDICATION EVIDENCE DIGEST — Prioritised sections fitting within budget]');
  let used = parts.join('\n').length;
  for (const sec of prioritized) {
    if (used + sec.text.length + 2 > maxChars) continue;
    parts.push(sec.text);
    used += sec.text.length + 2;
  }
  return parts.join('\n\n');
}

interface IndependentVerifierPassOutcome {
  defectsFound: VerificationDefect[];
  correctiveInstructions: string;
  reportSummaryCapsule: string;
  verifierPassedAllChunks: boolean;
}

/**
 * Mandatory Verification & Corrective Reconstruction pipeline.
 * Always runs Step A (deterministic invariants) + Step B (independent LLM verifier)
 * with zero silent truncation, bounded retries, overflow handling, conditional AutoCorrect,
 * and renewed independent verification after AutoCorrect.
 */
export async function verifyAndAutoCorrectConsultation(
  params: VerifyAndAutoCorrectParams
): Promise<VerifyAndAutoCorrectResult> {
  const nowIso = params.nowIso || (() => new Date().toISOString());
  const effectiveCfg = enforceMandatoryVerification(
    params.isActive !== false,
    params.priceCredits ?? 1,
    params.verificationConfig
  );
  const maxAutoCorrectPasses = Math.max(
    1,
    Math.min(2, Number(params.maxAutoCorrectPasses ?? effectiveCfg.maxAutoCorrectPasses ?? 1))
  );
  const maxVerifierRetries = Math.max(
    0,
    Math.min(5, Math.round(params.maxVerifierRetries ?? DEFAULT_MAX_VERIFIER_RETRIES))
  );
  const contextBudgetChars = Math.max(
    4_000,
    Math.round(params.contextBudgetChars ?? DEFAULT_VERIFIER_CONTEXT_BUDGET_CHARS)
  );
  const overflowStrategy: InstantClarityOverflowStrategy =
    params.overflowStrategy === 'fail_overflow' ? 'fail_overflow' : 'multi_pass_section_preserving';

  const baseVerifyMaxTokens = Math.max(
    600,
    Math.round(
      params.verifyMaxTokens ??
        Math.max(
          DEFAULT_VERIFY_MAX_OUTPUT_TOKENS,
          params.maxTokens ?? DEFAULT_VERIFY_MAX_OUTPUT_TOKENS
        )
    )
  );
  const basePostVerifyMaxTokens = Math.max(
    600,
    Math.round(
      params.postVerifyMaxTokens ??
        params.verifyMaxTokens ??
        DEFAULT_POST_VERIFY_MAX_OUTPUT_TOKENS
    )
  );
  const baseAutoCorrectMaxTokens = Math.max(
    1_200,
    Math.round(
      params.autoCorrectMaxTokens ??
        Math.max(
          DEFAULT_AUTOCORRECT_MAX_OUTPUT_TOKENS,
          Math.round((params.maxTokens ?? 16_384) * 1.25)
        )
    )
  );

  const baseVerifySystemPrompt =
    typeof params.verifyPromptBody === 'string' && params.verifyPromptBody.trim()
      ? params.verifyPromptBody.trim()
      : buildDefaultVerifierSystemPrompt(params.chartVersion);
  const partitionVerifySystemPrompt = buildPartitionVerifierSystemPrompt(params.chartVersion);
  const globalAdjudicatorSystemPrompt = buildGlobalAdjudicatorSystemPrompt(params.chartVersion);
  const autoCorrectSystemPrompt =
    typeof params.autoCorrectPromptBody === 'string' && params.autoCorrectPromptBody.trim()
      ? params.autoCorrectPromptBody.trim()
      : buildDefaultAutoCorrectSystemPrompt();

  const usage: VerificationUsageTotals = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    costUsd: null,
    calls: 0,
    verifierCalls: 0,
    adjudicationCalls: 0,
    autoCorrectCalls: 0,
  };
  const traceStages: ReportOrderTraceStage[] = [];
  const overflowLogs: ReportOrderTraceOverflowLog[] = [];

  let currentMarkdown = String(params.draftMarkdown || '').trim();
  const fullEvidence = String(params.groundedEvidenceBrief || '');
  const deliverablesBlock = formatDeliverablesDirectiveBlock(params.deliverables);
  const mandateBlock =
    typeof params.investigativeMandateText === 'string' && params.investigativeMandateText.trim()
      ? params.investigativeMandateText.trim()
      : `INVESTIGATIVE MANDATE — ${params.reportTitle}\nAudit deliverable coverage, factual grounding, and epistemic safety across the complete draft.`;

  const initialDet = runDeterministicVerificationChecks({
    markdown: currentMarkdown,
    deliverables: params.deliverables,
    config: effectiveCfg,
    groundedEvidenceBrief: fullEvidence,
    targetDateIso: params.targetDateIso ?? null,
    temporalRequired: Boolean(params.temporalRequired),
    temporalEvidenceAvailable: params.temporalEvidenceAvailable,
  });
  let latestDet = initialDet;
  let allDefects: VerificationDefect[] = [...initialDet.defectsFound];
  let verifierRan = false;
  let verifierAttempted = false;
  let verifierParsed = false;
  let autoCorrected = false;
  let autoCorrectPasses = 0;
  let autoCorrectMethodologyDelivered = false;
  let autoCorrectMethodologyKeys: string[] = [];
  let autoCorrectMethodologyTruncated = false;
  let autoCorrectMethodologyTruncatedKeys: string[] = [];
  let autoCorrectMethodologyRawChars = 0;
  let autoCorrectMethodologyRenderedChars = 0;

  const makeErrorDetails = (
    remaining: VerificationDefect[],
    failureClassification?: VerificationFailureKind | null
  ): VerificationErrorDetails => ({
    traceStages,
    overflowLogs,
    initialDeterministic: initialDet,
    finalDeterministic: latestDet,
    defectsFound: deduplicateDefects(allDefects),
    remainingDefects: remaining,
    autoCorrected,
    autoCorrectPasses,
    verifierRan,
    verifierAttempted,
    verifierParsed,
    usage,
    failureClassification: failureClassification ?? null,
    autoCorrectMethodologyDelivered,
    autoCorrectMethodologyKeys,
    autoCorrectMethodologyTruncated,
    autoCorrectMethodologyTruncatedKeys,
    autoCorrectMethodologyRawChars,
    autoCorrectMethodologyRenderedChars,
  });

  const runIndependentVerifierPass = async (opts: {
    stagePrefix: 'verify_initial' | 'verify_post_correction';
    draft: string;
    deterministic: DeterministicVerificationResult;
  }): Promise<IndependentVerifierPassOutcome> => {
    const emptyPrompt = buildVerifierUserPrompt({
      reportTitle: params.reportTitle,
      astrologyMode: params.astrologyMode,
      chartVersion: params.chartVersion,
      mandateBlock,
      deliverablesBlock,
      deterministic: opts.deterministic,
      evidenceText: '',
      draftMarkdown: opts.draft,
      chunkNote: 'MULTI-PASS CHUNK 99 OF 99 — Partition-scoped verification.',
      partitionManifest: 'PARTITION MANIFEST:\n' + 'x'.repeat(240),
      targetDateIso: params.targetDateIso ?? null,
    });
    const baseChars = Math.max(baseVerifySystemPrompt.length, partitionVerifySystemPrompt.length) + emptyPrompt.length;
    const combinedChars = baseChars + fullEvidence.length;
    const overflowed = combinedChars > contextBudgetChars;

    let chunks: EvidenceChunkPlan[];
    if (!overflowed) {
      chunks = [
        {
          chunkIndex: 1,
          label: 'Single Full-Context Pass',
          text: fullEvidence,
          sectionTitles: ['Complete Grounded Evidence'],
        },
      ];
    } else {
      if (overflowStrategy === 'fail_overflow') {
        const logEntry: ReportOrderTraceOverflowLog = {
          stagePrefix: opts.stagePrefix,
          overflowed: true,
          strategy: overflowStrategy,
          budgetChars: contextBudgetChars,
          baseChars,
          evidenceChars: fullEvidence.length,
          combinedChars,
          totalChunks: 0,
          chunks: [],
        };
        overflowLogs.push(logEntry);
        throw new VerificationPipelineError(
          'VERIFIER_CONTEXT_OVERFLOW',
          `Verifier context overflow (${combinedChars} chars > budget ${contextBudgetChars} chars) with overflowStrategy=fail_overflow.`,
          makeErrorDetails(opts.deterministic.defectsFound)
        );
      }

      const availableEvidenceChars = contextBudgetChars - baseChars;
      const partitionRes = partitionEvidenceForVerification({
        evidence: fullEvidence,
        availableEvidenceChars,
      });
      if (partitionRes.ok === false) {
        const logEntry: ReportOrderTraceOverflowLog = {
          stagePrefix: opts.stagePrefix,
          overflowed: true,
          strategy: overflowStrategy,
          budgetChars: contextBudgetChars,
          baseChars,
          evidenceChars: fullEvidence.length,
          combinedChars,
          totalChunks: 0,
          chunks: [],
        };
        overflowLogs.push(logEntry);
        throw new VerificationPipelineError(
          'VERIFIER_CONTEXT_OVERFLOW',
          `VERIFIER_CONTEXT_OVERFLOW: ${partitionRes.reason}`,
          makeErrorDetails(opts.deterministic.defectsFound)
        );
      }
      chunks = partitionRes.chunks;
    }

    const overflowChunksMeta: ReportOrderTraceOverflowChunk[] = chunks.map((c) => ({
      chunkIndex: c.chunkIndex,
      label: c.label,
      chars: c.text.length,
      sectionTitles: c.sectionTitles,
    }));
    const overflowLogEntry: ReportOrderTraceOverflowLog = {
      stagePrefix: opts.stagePrefix,
      overflowed,
      strategy: overflowStrategy,
      budgetChars: contextBudgetChars,
      baseChars,
      evidenceChars: fullEvidence.length,
      combinedChars,
      totalChunks: chunks.length,
      chunks: overflowChunksMeta,
    };
    overflowLogs.push(overflowLogEntry);

    const chunkDefects: VerificationDefect[] = [];
    const allClaimAttributions: PartitionClaimAttribution[] = [];
    const instructionParts: string[] = [];
    let bestCapsule = '';
    let allPassed = true;
    const isMultiChunk = chunks.length > 1;
    const partitionManifestText = isMultiChunk
      ? [
          `PARTITION MANIFEST (${chunks.length} TOTAL EVIDENCE CHUNKS — DO NOT FAIL CLAIMS SOLELY BECAUSE EVIDENCE LIVES IN ANOTHER CHUNK):`,
          ...chunks.map(
            (c) => `- Chunk ${c.chunkIndex} (${c.label}): ${c.sectionTitles.join(', ')}`
          ),
        ].join('\n')
      : undefined;

    interface QueuedChunk {
      chunk: EvidenceChunkPlan;
      subsplitDepth: number;
      stageSuffix: string;
    }
    const workQueue: QueuedChunk[] = chunks.map((c) => ({
      chunk: c,
      subsplitDepth: 0,
      stageSuffix: '',
    }));
    let totalSubchunksScheduled = chunks.length;

    while (workQueue.length > 0) {
      const queued = workQueue.shift()!;
      const { chunk, subsplitDepth, stageSuffix } = queued;
      const stageName = isMultiChunk
        ? `${opts.stagePrefix}_chunk_${chunk.chunkIndex}${stageSuffix}`
        : `${opts.stagePrefix}${stageSuffix}`;
      const chunkSystemPrompt = isMultiChunk
        ? partitionVerifySystemPrompt
        : baseVerifySystemPrompt;
      const userPrompt = buildVerifierUserPrompt({
        reportTitle: params.reportTitle,
        astrologyMode: params.astrologyMode,
        chartVersion: params.chartVersion,
        mandateBlock,
        deliverablesBlock,
        deterministic: opts.deterministic,
        evidenceText: chunk.text,
        draftMarkdown: opts.draft,
        partitionManifest: partitionManifestText,
        targetDateIso: params.targetDateIso ?? null,
        ...(isMultiChunk
          ? {
              chunkNote: `EXCEPTION-BASED PARTITION AUDIT — CHUNK ${chunk.chunkIndex} OF ${chunks.length} (${chunk.label}). Audit ALL material claims within THIS partition's competence, but do NOT enumerate routine confirmed claims. Emit claimAttributions ONLY for contradicted, unresolved, necessary cross_partition_dependent claims (<= ${PARTITION_CROSS_DEP_TARGET} target), and essential high-risk confirmation anchors (<= ${PARTITION_CONFIRM_ANCHOR_TARGET} target). Keep reportSummaryCapsule "" ALWAYS. Never suppress genuine defects — set coverageIncomplete=true and overflowCount if material findings exceed compact bounds.`,
            }
          : {}),
      });

      const passBaseVerifyMaxTokens =
        opts.stagePrefix === 'verify_post_correction'
          ? basePostVerifyMaxTokens
          : baseVerifyMaxTokens;
      const adaptiveVerify = computeAdaptiveVerificationMaxTokens({
        baseMaxTokens: passBaseVerifyMaxTokens,
        draftChars: opts.draft.length,
        evidenceChars: chunk.text.length,
        deliverableCount: params.deliverables.length,
        chunkCount: chunks.length,
        deterministicDefectCount: opts.deterministic.defectsFound.length,
        isPostCorrection: opts.stagePrefix === 'verify_post_correction',
        modelId: params.verifyModel ?? null,
      });

      let parsedChunk: Record<string, unknown> | null = null;
      let lastErrorMessage = '';
      let lastFailureKind: VerificationFailureKind | null = null;
      let attemptsUsed = 0;
      let currentMaxTokens = adaptiveVerify.effectiveTokens;
      const chunkVerifyCeiling = adaptiveVerify.adaptiveCeiling;
      let retryReminder = '';

      for (let attempt = 1; attempt <= maxVerifierRetries + 1; attempt++) {
        attemptsUsed = attempt;
        const attemptMaxTokens = currentMaxTokens;
        const attemptPrompt = retryReminder
          ? `${userPrompt}\n\n${retryReminder}`
          : userPrompt;
        const startedMs = Date.now();
        const startedAt = nowIso();
        let rawResponse = '';
        let durationMs = 0;
        let promptTokens = 0;
        let completionTokens = 0;
        let totalTokens = 0;
        let costUsd: number | null = null;
        let usedModel: string | null = params.verifyModel ?? null;
        let cachedTokens: number | null = null;
        let reasoningTokens: number | null = null;
        let upstreamRequestId: string | null = null;
        let finishReason: string | null = null;
        let retryCount: number = 0;
        let timedOut = false;
        let normalizedErrorCode: string | null = null;
        let failureKind: VerificationFailureKind | null = null;
        let stageErr: string | null = null;
        let stopRetrying = false;
        let nextMaxTokensForRetry = attemptMaxTokens;
        let nextRetryReminder = '';

        try {
          verifierAttempted = true;
          verifierRan = true;
          const res = await params.completeLlm({
            purpose: 'verify',
            stage: stageName,
            attempt,
            chunkIndex: chunk.chunkIndex,
            totalChunks: chunks.length,
            model: params.verifyModel ?? null,
            temperature: params.verifyTemperature ?? undefined,
            reasoningEffort: params.verifyReasoningEffort ?? null,
            jsonMode: true,
            maxTokens: attemptMaxTokens,
            system: chunkSystemPrompt,
            prompt: attemptPrompt,
          });
          durationMs = res.durationMs ?? Math.max(0, Date.now() - startedMs);
          rawResponse = String(res.text ?? '');
          promptTokens = Number.isFinite(res.promptTokens) ? Math.max(0, Math.round(res.promptTokens!)) : 0;
          completionTokens = Number.isFinite(res.completionTokens) ? Math.max(0, Math.round(res.completionTokens!)) : 0;
          totalTokens = Number.isFinite(res.totalTokens) ? Math.max(0, Math.round(res.totalTokens!)) : promptTokens + completionTokens;
          costUsd = typeof res.costUsd === 'number' && Number.isFinite(res.costUsd) ? res.costUsd : null;
          usedModel = res.model ?? usedModel;
          cachedTokens = typeof res.cachedTokens === 'number' && Number.isFinite(res.cachedTokens) ? Math.max(0, Math.round(res.cachedTokens)) : null;
          reasoningTokens = typeof res.reasoningTokens === 'number' && Number.isFinite(res.reasoningTokens) ? Math.max(0, Math.round(res.reasoningTokens)) : null;
          upstreamRequestId = res.upstreamRequestId ?? null;
          finishReason = res.finishReason ?? null;
          retryCount = typeof res.retryCount === 'number' && Number.isFinite(res.retryCount) ? Math.max(0, Math.round(res.retryCount)) : 0;
          timedOut = Boolean(res.timedOut);
          normalizedErrorCode = res.normalizedErrorCode ?? null;
          accumulateUsage(usage, res, 'verify');

          // Reject any truncated verifier response — even if partial JSON happened to parse!
          if (isFinishReasonTruncated(finishReason)) {
            failureKind = 'output_truncated';
            lastFailureKind = failureKind;
            normalizedErrorCode = 'VERIFIER_OUTPUT_TRUNCATED';
            const escalated = computeEscalatedVerifierMaxTokens(attemptMaxTokens, chunkVerifyCeiling);
            if (escalated > attemptMaxTokens) {
              nextMaxTokensForRetry = escalated;
              nextRetryReminder = isMultiChunk
                ? `RETRY NOTE (PARTITION TRUNCATION RECOVERY): Your previous partition JSON truncated at finish_reason=${finishReason} with maxTokens=${attemptMaxTokens}. Return strictly compact valid JSON only. Omit ALL routine "confirmed" entries; emit "claimAttributions" ONLY for "contradicted", "unresolved", and concise grouped "cross_partition_dependent" items (<= 12 target; NEVER drop genuine contradictions — if more exist, set "coverageIncomplete": true and "overflowCount": N). Omit "rationale". ALWAYS set "reportSummaryCapsule": "". Set "correctiveInstructions": "" if no critical/major defect (else <= 300 chars). Keep "message" <= 140 chars, "excerpt" <= 100 chars, and "claim" <= 100 chars.`
                : `RETRY NOTE (OUTPUT TRUNCATION RECOVERY): Your previous JSON audit was truncated at finish_reason=${finishReason} with maxTokens=${attemptMaxTokens}. Output compact, complete valid JSON only. Keep defect messages crisp (1-2 sentences) and excerpts <= 180 chars. Set "reportSummaryCapsule" to "" if "passed" is false; if "passed" is true, keep it 120-200 words.`;
            } else {
              stopRetrying = true;
            }
            const capNote = stopRetrying
              ? adaptiveVerify.modelMaxOutputTokens && chunkVerifyCeiling >= adaptiveVerify.modelMaxOutputTokens
                ? ` at model output cap (${adaptiveVerify.modelMaxOutputTokens})`
                : ` at maximum output cap (${chunkVerifyCeiling})`
              : '';
            throw new Error(
              `Independent verifier output was truncated (finish_reason=${finishReason}, maxTokens=${attemptMaxTokens}) on ${stageName} (attempt ${attempt})${capNote}.`
            );
          }

          const parsed = safeParseJsonObject(rawResponse);
          if (!parsed) {
            const appearsTruncated = looksLikeTruncatedJson(rawResponse);
            const escalated = appearsTruncated
              ? computeEscalatedVerifierMaxTokens(attemptMaxTokens, chunkVerifyCeiling)
              : attemptMaxTokens;
            if (appearsTruncated && escalated > attemptMaxTokens) {
              failureKind = 'output_truncated';
              normalizedErrorCode = 'VERIFIER_OUTPUT_TRUNCATED';
              nextMaxTokensForRetry = escalated;
              nextRetryReminder = isMultiChunk
                ? `RETRY NOTE (PARTITION INCOMPLETE JSON RECOVERY): Previous response ended mid-JSON at maxTokens=${attemptMaxTokens}. Omit ALL routine "confirmed" claims; emit ONLY "contradicted", "unresolved", and concise "cross_partition_dependent" items (<= 12 target; set "coverageIncomplete": true and "overflowCount": N if more material findings exist). Omit "rationale" and ALWAYS set "reportSummaryCapsule": "".`
                : `RETRY NOTE (INCOMPLETE JSON RECOVERY): Your previous response ended mid-JSON at maxTokens=${attemptMaxTokens}. Output compact, complete valid JSON only. Keep defect messages crisp and set "reportSummaryCapsule" to "" when "passed" is false.`;
            } else {
              failureKind = 'malformed_response';
              normalizedErrorCode = normalizedErrorCode || 'VERIFIER_MALFORMED_JSON';
              nextRetryReminder = `RETRY NOTE: Your previous response could not be parsed as valid JSON. Return strictly ONE valid JSON object matching the schema with no markdown fences or extra prose.`;
            }
            lastFailureKind = failureKind;
            throw new Error(
              `Independent verifier returned ${appearsTruncated ? 'truncated/incomplete' : 'empty or unparseable'} JSON on ${stageName} (attempt ${attempt}).`
            );
          }
          parsedChunk = parsed;
          verifierParsed = true;
        } catch (err) {
          durationMs = durationMs || Math.max(0, Date.now() - startedMs);
          stageErr = err instanceof Error ? err.message : String(err);
          lastErrorMessage = stageErr;
          if (!failureKind) {
            const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : null;
            if (errObj) {
              if (typeof errObj.retryCount === 'number' && Number.isFinite(errObj.retryCount)) {
                retryCount = Math.max(retryCount, Math.round(errObj.retryCount));
              }
              if (typeof errObj.timedOut === 'boolean') {
                timedOut = timedOut || errObj.timedOut;
              }
              if (typeof errObj.normalizedErrorCode === 'string' && !normalizedErrorCode) {
                normalizedErrorCode = errObj.normalizedErrorCode;
              }
              if (typeof errObj.upstreamRequestId === 'string' && !upstreamRequestId) {
                upstreamRequestId = errObj.upstreamRequestId;
              }
              const status = typeof errObj.status === 'number' && Number.isFinite(errObj.status) ? errObj.status : null;
              if (status !== null && (status === 400 || status === 401 || status === 403 || status === 404 || status === 405 || status === 422)) {
                failureKind = 'non_retryable_provider_error';
                stopRetrying = true;
              } else {
                failureKind = 'transient_provider_error';
              }
            } else {
              failureKind = 'transient_provider_error';
            }
            lastFailureKind = failureKind;
          }
        }

        if (params.onStageComplete) {
          await params.onStageComplete({
            purpose: 'verify',
            stage: stageName,
            attempt,
            promptTokens,
            completionTokens,
            totalTokens,
            costUsd,
            durationMs,
            model: usedModel,
            error: stageErr,
            cachedTokens,
            reasoningTokens,
            upstreamRequestId,
            finishReason,
            retryCount,
            timedOut,
            normalizedErrorCode,
            failureKind,
            totalUsage: { ...usage },
            autoCorrectedMarkdown: autoCorrected ? currentMarkdown : null,
            autoCorrectPasses,
          });
        }

        traceStages.push({
          stage: stageName,
          purpose: 'verify',
          attempt,
          chunkIndex: isMultiChunk ? chunk.chunkIndex : null,
          totalChunks: isMultiChunk ? chunks.length : null,
          requestParams: {
            model: usedModel,
            temperature: params.verifyTemperature ?? null,
            reasoningEffort: params.verifyReasoningEffort ?? null,
            disableReasoning: !params.verifyReasoningEffort || params.verifyReasoningEffort === 'none',
            maxTokens: attemptMaxTokens,
            jsonMode: true,
          },
          systemPrompt: chunkSystemPrompt,
          userPrompt: attemptPrompt,
          rawResponse,
          parsedJson: parsedChunk,
          durationMs,
          promptTokens,
          completionTokens,
          totalTokens,
          costUsd,
          error: stageErr,
          startedAt,
          completedAt: nowIso(),
          cachedTokens,
          reasoningTokens,
          upstreamRequestId,
          finishReason,
          retryCount,
          timedOut,
          normalizedErrorCode,
          failureKind,
        });

        if (parsedChunk || stopRetrying) break;
        currentMaxTokens = nextMaxTokensForRetry;
        if (nextRetryReminder) {
          retryReminder = nextRetryReminder;
        }
      }

      if (!parsedChunk) {
        // Bounded narrower repartitioning on unrecovered output truncation when multiple analytical sections exist (§07).
        const analyticalSectionCount = chunk.sectionTitles.filter(
          (t) => !/^(?:===\s*)?CHART\s+[AB]\b/i.test(t.trim())
        ).length;
        const canAttemptSubsplit =
          isMultiChunk &&
          lastFailureKind === 'output_truncated' &&
          subsplitDepth < MAX_PARTITION_SUBSPLIT_DEPTH &&
          analyticalSectionCount >= 2 &&
          !isPastExecutionDeadline(params.deadlineAtMs) &&
          totalSubchunksScheduled < MAX_TOTAL_SUBCHUNKS_PER_PASS;
        if (canAttemptSubsplit) {
          const targetSubBudget = Math.max(
            MIN_EVIDENCE_CHUNK_CHARS,
            Math.floor(chunk.text.length * 0.55)
          );
          const subRes = partitionEvidenceForVerification({
            evidence: chunk.text,
            availableEvidenceChars: targetSubBudget,
          });
          if (
            subRes.ok &&
            subRes.chunks.length >= 2 &&
            subRes.chunks.every((sc) => sc.text.length < chunk.text.length) &&
            totalSubchunksScheduled + subRes.chunks.length <= MAX_TOTAL_SUBCHUNKS_PER_PASS
          ) {
            totalSubchunksScheduled += subRes.chunks.length;
            const subQueueItems: QueuedChunk[] = subRes.chunks.map((sc, idx) => {
              const subPlan: EvidenceChunkPlan = {
                ...sc,
                chunkIndex: chunk.chunkIndex,
                label: `${chunk.label} · Sub-partition ${idx + 1}/${subRes.chunks.length}`,
              };
              overflowLogEntry.chunks.push({
                chunkIndex: subPlan.chunkIndex,
                label: subPlan.label,
                chars: subPlan.text.length,
                sectionTitles: subPlan.sectionTitles,
              });
              return {
                chunk: subPlan,
                subsplitDepth: subsplitDepth + 1,
                stageSuffix: `${stageSuffix}_sub_${idx + 1}`,
              };
            });
            overflowLogEntry.totalChunks = totalSubchunksScheduled;
            workQueue.unshift(...subQueueItems);
            continue;
          }
        }
        throw new VerificationPipelineError(
          'VERIFIER_EXECUTION_FAILED',
          `Independent LLM verifier failed after ${attemptsUsed} attempt${attemptsUsed === 1 ? '' : 's'} on ${stageName}${lastFailureKind ? ` [${lastFailureKind}]` : ''}: ${lastErrorMessage || 'Unknown verifier error'}. Order held from unverified publication.`,
          makeErrorDetails(opts.deterministic.defectsFound, lastFailureKind)
        );
      }

      const reported = normalizeLlmDefectList(parsedChunk.defectsFound, chunk.chunkIndex);
      if (isMultiChunk) {
        const initialClaims = normalizeClaimAttributions(parsedChunk.claimAttributions, chunk.chunkIndex);
        allClaimAttributions.push(...initialClaims);
        let chunkOverflowCount =
          typeof parsedChunk.overflowCount === 'number' && Number.isFinite(parsedChunk.overflowCount)
            ? Math.max(0, Math.round(parsedChunk.overflowCount))
            : 0;
        let stillIncomplete = parsedChunk.coverageIncomplete === true || chunkOverflowCount > 0;

        // Bounded overflow continuation (§07): attempt at most 1 continuation pass preserving all prior findings.
        // Clear coverageIncomplete ONLY when continuation explicitly returns coverageIncomplete===false & overflowCount===0.
        if (stillIncomplete && MAX_OVERFLOW_CONTINUATIONS_PER_CHUNK > 0 && !isPastExecutionDeadline(params.deadlineAtMs)) {
          const contStageName = `${stageName}_cont_1`;
          const contPrompt = buildVerifierUserPrompt({
            reportTitle: params.reportTitle,
            astrologyMode: params.astrologyMode,
            chartVersion: params.chartVersion,
            mandateBlock,
            deliverablesBlock,
            deterministic: opts.deterministic,
            evidenceText: chunk.text,
            draftMarkdown: opts.draft,
            partitionManifest: partitionManifestText,
            targetDateIso: params.targetDateIso ?? null,
            chunkNote: `BOUNDED OVERFLOW CONTINUATION (1 OF 1) — ${chunk.label}. Earlier pass reported coverageIncomplete=true${chunkOverflowCount > 0 ? ` (overflowCount=${chunkOverflowCount})` : ''}. Emit ONLY remaining unreported material defects, contradictions, or unresolved claims. Do NOT repeat already-reported items below. Do NOT enumerate routine confirmed claims. ALWAYS set "reportSummaryCapsule": "". Set "coverageIncomplete": false and "overflowCount": 0 ONLY if all remaining material findings are now completely reported.\n\n${formatCompactAlreadyReportedKeys(reported, initialClaims)}`,
          });
          const contMaxTokens = adaptiveVerify.effectiveTokens;
          const contStartedMs = Date.now();
          const contStartedAt = nowIso();
          let contRaw = '';
          let contParsed: Record<string, unknown> | null = null;
          let contErr: string | null = null;
          let contFinishReason: string | null = null;
          let contPromptTokens = 0;
          let contCompletionTokens = 0;
          let contTotalTokens = 0;
          let contCostUsd: number | null = null;
          let contUsedModel: string | null = params.verifyModel ?? null;
          let contDurationMs = 0;
          let contCachedTokens: number | null = null;
          let contReasoningTokens: number | null = null;
          let contUpstreamRequestId: string | null = null;
          let contRetryCount = 0;
          let contTimedOut = false;
          let contNormalizedCode: string | null = null;
          let contFailureKind: VerificationFailureKind | null = null;

          try {
            verifierAttempted = true;
            verifierRan = true;
            const contRes = await params.completeLlm({
              purpose: 'verify',
              stage: contStageName,
              attempt: 1,
              chunkIndex: chunk.chunkIndex,
              totalChunks: chunks.length,
              model: params.verifyModel ?? null,
              temperature: params.verifyTemperature ?? undefined,
              reasoningEffort: params.verifyReasoningEffort ?? null,
              jsonMode: true,
              maxTokens: contMaxTokens,
              system: chunkSystemPrompt,
              prompt: contPrompt,
            });
            contDurationMs = contRes.durationMs ?? Math.max(0, Date.now() - contStartedMs);
            contRaw = String(contRes.text ?? '');
            contPromptTokens = Number.isFinite(contRes.promptTokens) ? Math.max(0, Math.round(contRes.promptTokens!)) : 0;
            contCompletionTokens = Number.isFinite(contRes.completionTokens) ? Math.max(0, Math.round(contRes.completionTokens!)) : 0;
            contTotalTokens = Number.isFinite(contRes.totalTokens) ? Math.max(0, Math.round(contRes.totalTokens!)) : contPromptTokens + contCompletionTokens;
            contCostUsd = typeof contRes.costUsd === 'number' && Number.isFinite(contRes.costUsd) ? contRes.costUsd : null;
            contUsedModel = contRes.model ?? contUsedModel;
            contCachedTokens = typeof contRes.cachedTokens === 'number' && Number.isFinite(contRes.cachedTokens) ? Math.max(0, Math.round(contRes.cachedTokens)) : null;
            contReasoningTokens = typeof contRes.reasoningTokens === 'number' && Number.isFinite(contRes.reasoningTokens) ? Math.max(0, Math.round(contRes.reasoningTokens)) : null;
            contUpstreamRequestId = contRes.upstreamRequestId ?? null;
            contFinishReason = contRes.finishReason ?? null;
            contRetryCount = typeof contRes.retryCount === 'number' && Number.isFinite(contRes.retryCount) ? Math.max(0, Math.round(contRes.retryCount)) : 0;
            contTimedOut = Boolean(contRes.timedOut);
            contNormalizedCode = contRes.normalizedErrorCode ?? null;
            accumulateUsage(usage, contRes, 'verify');

            if (isFinishReasonTruncated(contFinishReason)) {
              contFailureKind = 'output_truncated';
              contNormalizedCode = 'VERIFIER_OUTPUT_TRUNCATED';
              contErr = `Continuation output truncated (finish_reason=${contFinishReason}) on ${contStageName}.`;
            } else {
              const p = safeParseJsonObject(contRaw);
              if (!p) {
                contFailureKind = looksLikeTruncatedJson(contRaw) ? 'output_truncated' : 'malformed_response';
                contNormalizedCode = contFailureKind === 'output_truncated' ? 'VERIFIER_OUTPUT_TRUNCATED' : 'VERIFIER_MALFORMED_JSON';
                contErr = `Continuation returned unparseable JSON on ${contStageName}.`;
              } else {
                contParsed = p;
                const contDefects = normalizeLlmDefectList(p.defectsFound, chunk.chunkIndex);
                const contClaims = normalizeClaimAttributions(p.claimAttributions, chunk.chunkIndex);
                reported.push(...contDefects);
                allClaimAttributions.push(...contClaims);
                const contInstr = typeof p.correctiveInstructions === 'string' ? p.correctiveInstructions.trim() : '';
                if (contInstr && !isPartitionScopeCaveatOnly(contInstr)) {
                  instructionParts.push(`[${chunk.label} · continuation] ${contInstr}`);
                }
                const nextOverflowCount =
                  typeof p.overflowCount === 'number' && Number.isFinite(p.overflowCount)
                    ? Math.max(0, Math.round(p.overflowCount))
                    : 0;
                // Fail-closed: clear overflow ONLY when continuation explicitly declares coverageIncomplete===false and overflowCount===0.
                if (p.coverageIncomplete === false && nextOverflowCount === 0) {
                  stillIncomplete = false;
                  chunkOverflowCount = 0;
                } else {
                  stillIncomplete = true;
                  if (nextOverflowCount > 0) chunkOverflowCount = nextOverflowCount;
                }
              }
            }
          } catch (err) {
            contDurationMs = contDurationMs || Math.max(0, Date.now() - contStartedMs);
            contErr = err instanceof Error ? err.message : String(err);
            contFailureKind = 'transient_provider_error';
          }

          if (params.onStageComplete) {
            await params.onStageComplete({
              purpose: 'verify',
              stage: contStageName,
              attempt: 1,
              promptTokens: contPromptTokens,
              completionTokens: contCompletionTokens,
              totalTokens: contTotalTokens,
              costUsd: contCostUsd,
              durationMs: contDurationMs,
              model: contUsedModel,
              error: contErr,
              cachedTokens: contCachedTokens,
              reasoningTokens: contReasoningTokens,
              upstreamRequestId: contUpstreamRequestId,
              finishReason: contFinishReason,
              retryCount: contRetryCount,
              timedOut: contTimedOut,
              normalizedErrorCode: contNormalizedCode,
              failureKind: contFailureKind,
              totalUsage: { ...usage },
              autoCorrectedMarkdown: autoCorrected ? currentMarkdown : null,
              autoCorrectPasses,
            });
          }

          traceStages.push({
            stage: contStageName,
            purpose: 'verify',
            attempt: 1,
            chunkIndex: chunk.chunkIndex,
            totalChunks: chunks.length,
            requestParams: {
              model: contUsedModel,
              temperature: params.verifyTemperature ?? null,
              reasoningEffort: params.verifyReasoningEffort ?? null,
              disableReasoning: !params.verifyReasoningEffort || params.verifyReasoningEffort === 'none',
              maxTokens: contMaxTokens,
              jsonMode: true,
            },
            systemPrompt: chunkSystemPrompt,
            userPrompt: contPrompt,
            rawResponse: contRaw,
            parsedJson: contParsed,
            durationMs: contDurationMs,
            promptTokens: contPromptTokens,
            completionTokens: contCompletionTokens,
            totalTokens: contTotalTokens,
            costUsd: contCostUsd,
            error: contErr,
            startedAt: contStartedAt,
            completedAt: nowIso(),
            cachedTokens: contCachedTokens,
            reasoningTokens: contReasoningTokens,
            upstreamRequestId: contUpstreamRequestId,
            finishReason: contFinishReason,
            retryCount: contRetryCount,
            timedOut: contTimedOut,
            normalizedErrorCode: contNormalizedCode,
            failureKind: contFailureKind,
          });
        }

        if (stillIncomplete) {
          reported.push({
            code: 'coverage_gap',
            severity: 'major',
            sourceChunk: chunk.chunkIndex,
            message: `Incomplete verification coverage on ${chunk.label}: ${chunkOverflowCount > 0 ? `${chunkOverflowCount} additional material finding(s)/claim(s)` : 'additional material findings'} exceeded compact output bounds; publication held pending fuller verification.`,
          });
        }
      }
      const instr =
        typeof parsedChunk.correctiveInstructions === 'string'
          ? parsedChunk.correctiveInstructions.trim()
          : '';
      if (instr && (!isMultiChunk || !isPartitionScopeCaveatOnly(instr))) {
        instructionParts.push(isMultiChunk ? `[${chunk.label}] ${instr}` : instr);
      }
      if (!isMultiChunk && typeof parsedChunk.reportSummaryCapsule === 'string') {
        const cand = parsedChunk.reportSummaryCapsule.trim();
        if (cand.length > bestCapsule.length) {
          bestCapsule = cand;
        }
      }
      if (!isMultiChunk) {
        if (parsedChunk.passed === false && reported.length === 0) {
          reported.push({
            code: 'factual_grounding',
            severity: 'major',
            message:
              instr ||
              `Independent verifier flagged material grounding or coverage defects on ${chunk.label}.`,
          });
        }
        if (parsedChunk.passed === false || hasMaterialDefects(reported)) {
          allPassed = false;
        }
      } else {
        // Partition-scoped: never synthesize a blocking defect solely from a partition-scope caveat string.
        if (parsedChunk.passed === false && reported.length === 0 && instr && !isPartitionScopeCaveatOnly(instr)) {
          reported.push({
            code: 'factual_grounding',
            severity: 'major',
            message: instr,
            sourceChunk: chunk.chunkIndex,
          });
        }
      }
      chunkDefects.push(...reported);
    }

    // Single-partition fast path: zero extra adjudication call needed.
    if (!isMultiChunk) {
      return {
        defectsFound: deduplicateDefects(chunkDefects),
        correctiveInstructions: instructionParts.join('\n\n'),
        reportSummaryCapsule: bestCapsule,
        verifierPassedAllChunks: allPassed,
      };
    }

    // Multi-partition: reconcile claim attributions across chunks & run dedicated Whole-Report Global Adjudication.
    const reconciled = reconcilePartitionClaims(allClaimAttributions, chunkDefects);
    const adjudicateStageName =
      opts.stagePrefix === 'verify_post_correction'
        ? 'adjudicate_post_correction'
        : 'adjudicate_global';
    checksRun.add(adjudicateStageName);

    const resolvedPreview = reconciled.resolvedCrossPartitionClaims.slice(0, ADJUDICATION_RESOLVED_PREVIEW_CAP);
    const resolvedOmitted = Math.max(
      0,
      reconciled.resolvedCrossPartitionClaims.length - resolvedPreview.length
    );

    const adjPromptBase = [
      `REPORT: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})`,
      `CHART VERSION: ${params.chartVersion}`,
      params.targetDateIso ? `TARGET DATE: ${params.targetDateIso}` : '',
      partitionManifestText || '',
      mandateBlock,
      deliverablesBlock,
      `STEP A DETERMINISTIC FINDINGS (${opts.deterministic.passed ? 'PASSED' : 'DEFECTS FOUND'}):\n${serializeCompactFindings(opts.deterministic.defectsFound)}`,
      `RECONCILED PARTITION DEFECTS (${reconciled.defects.length}):\n${serializeCompactFindings(reconciled.defects)}`,
      `CONTESTED CROSS-PARTITION CONTRADICTIONS (${reconciled.contradictedClaims.length} — confirmation elsewhere does NOT erase these):\n${serializeCompactFindings(reconciled.contradictedClaims)}`,
      `UNRESOLVED MATERIAL CLAIMS (${reconciled.unresolvedClaims.length + reconciled.unresolvedCrossPartitionClaims.length} — omitted claims are NOT confirmed):\n${serializeCompactFindings([...reconciled.unresolvedClaims, ...reconciled.unresolvedCrossPartitionClaims])}`,
      `CROSS-PARTITION CONFIRMED ANCHORS (${reconciled.resolvedCrossPartitionClaims.length}):\n${resolvedPreview.length > 0 ? `${JSON.stringify(resolvedPreview)}${resolvedOmitted > 0 ? ` (+${resolvedOmitted} additional confirmed anchor(s))` : ''}` : 'None'}`,
      reconciled.partitionCaveatsFiltered.length > 0
        ? `FILTERED PARTITION-SCOPE CAVEATS (NOT defects on their own):\n- ${reconciled.partitionCaveatsFiltered.join('\n- ')}`
        : '',
      `DRAFTED ANALYSIS TO ADJUDICATE:\n${opts.draft}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const adjEvidenceBudget = Math.max(
      4_000,
      contextBudgetChars - globalAdjudicatorSystemPrompt.length - adjPromptBase.length - 400
    );
    const adjEvidence = buildAdjudicationEvidenceDigest(fullEvidence, adjEvidenceBudget);
    const adjUserPrompt = `${adjPromptBase}\n\nAUTHORITATIVE EVIDENCE (ADJUDICATION VIEW):\n${adjEvidence}`;

    const passBaseAdjMaxTokens =
      opts.stagePrefix === 'verify_post_correction'
        ? basePostVerifyMaxTokens
        : baseVerifyMaxTokens;
    const adaptiveAdj = computeAdaptiveVerificationMaxTokens({
      baseMaxTokens: passBaseAdjMaxTokens,
      draftChars: opts.draft.length,
      evidenceChars: adjEvidence.length,
      deliverableCount: params.deliverables.length,
      chunkCount: chunks.length,
      deterministicDefectCount: opts.deterministic.defectsFound.length + reconciled.defects.length,
      isPostCorrection: opts.stagePrefix === 'verify_post_correction',
      modelId: params.verifyModel ?? null,
    });

    let parsedAdj: Record<string, unknown> | null = null;
    let lastAdjError = '';
    let lastAdjFailureKind: VerificationFailureKind | null = null;
    let adjAttemptsUsed = 0;
    let currentAdjMaxTokens = adaptiveAdj.effectiveTokens;
    let adjRetryReminder = '';

    for (let attempt = 1; attempt <= maxVerifierRetries + 1; attempt++) {
      adjAttemptsUsed = attempt;
      const attemptMaxTokens = currentAdjMaxTokens;
      const attemptPrompt = adjRetryReminder ? `${adjUserPrompt}\n\n${adjRetryReminder}` : adjUserPrompt;
      const startedMs = Date.now();
      const startedAt = nowIso();
      let rawResponse = '';
      let durationMs = 0;
      let promptTokens = 0;
      let completionTokens = 0;
      let totalTokens = 0;
      let costUsd: number | null = null;
      let usedModel: string | null = params.verifyModel ?? null;
      let cachedTokens: number | null = null;
      let reasoningTokens: number | null = null;
      let upstreamRequestId: string | null = null;
      let finishReason: string | null = null;
      let retryCount = 0;
      let timedOut = false;
      let normalizedErrorCode: string | null = null;
      let failureKind: VerificationFailureKind | null = null;
      let stageErr: string | null = null;
      let stopRetrying = false;
      let nextMaxTokens = attemptMaxTokens;
      let nextReminder = '';

      try {
        verifierAttempted = true;
        verifierRan = true;
        const res = await params.completeLlm({
          purpose: 'adjudicate',
          stage: adjudicateStageName,
          attempt,
          chunkIndex: null,
          totalChunks: chunks.length,
          model: params.verifyModel ?? null,
          temperature: params.verifyTemperature ?? undefined,
          reasoningEffort: params.verifyReasoningEffort ?? null,
          jsonMode: true,
          maxTokens: attemptMaxTokens,
          system: globalAdjudicatorSystemPrompt,
          prompt: attemptPrompt,
        });
        durationMs = res.durationMs ?? Math.max(0, Date.now() - startedMs);
        rawResponse = String(res.text ?? '');
        promptTokens = Number.isFinite(res.promptTokens) ? Math.max(0, Math.round(res.promptTokens!)) : 0;
        completionTokens = Number.isFinite(res.completionTokens) ? Math.max(0, Math.round(res.completionTokens!)) : 0;
        totalTokens = Number.isFinite(res.totalTokens) ? Math.max(0, Math.round(res.totalTokens!)) : promptTokens + completionTokens;
        costUsd = typeof res.costUsd === 'number' && Number.isFinite(res.costUsd) ? res.costUsd : null;
        usedModel = res.model ?? usedModel;
        cachedTokens = typeof res.cachedTokens === 'number' && Number.isFinite(res.cachedTokens) ? Math.max(0, Math.round(res.cachedTokens)) : null;
        reasoningTokens = typeof res.reasoningTokens === 'number' && Number.isFinite(res.reasoningTokens) ? Math.max(0, Math.round(res.reasoningTokens)) : null;
        upstreamRequestId = res.upstreamRequestId ?? null;
        finishReason = res.finishReason ?? null;
        retryCount = typeof res.retryCount === 'number' && Number.isFinite(res.retryCount) ? Math.max(0, Math.round(res.retryCount)) : 0;
        timedOut = Boolean(res.timedOut);
        normalizedErrorCode = res.normalizedErrorCode ?? null;
        accumulateUsage(usage, res, 'adjudicate');

        if (isFinishReasonTruncated(finishReason)) {
          failureKind = 'output_truncated';
          lastAdjFailureKind = failureKind;
          normalizedErrorCode = 'ADJUDICATION_OUTPUT_TRUNCATED';
          const escalated = computeEscalatedVerifierMaxTokens(attemptMaxTokens, adaptiveAdj.adaptiveCeiling);
          if (escalated > attemptMaxTokens) {
            nextMaxTokens = escalated;
            nextReminder = `RETRY NOTE (ADJUDICATION TRUNCATION RECOVERY): Previous adjudication JSON truncated at finish_reason=${finishReason} with maxTokens=${attemptMaxTokens}. Return strictly compact valid JSON. Keep defect "message" <= 160 chars, "excerpt" <= 120 chars, "correctiveInstructions" <= 400 chars (or "" when passed=true), and "reportSummaryCapsule": "" when passed=false. NEVER omit genuine contradictions/defects — set "coverageIncomplete": true and "overflowCount": N if more remain.`;
          } else {
            stopRetrying = true;
          }
          throw new Error(
            `Global adjudicator output was truncated (finish_reason=${finishReason}, maxTokens=${attemptMaxTokens}) on ${adjudicateStageName} (attempt ${attempt}).`
          );
        }

        const parsed = safeParseJsonObject(rawResponse);
        if (!parsed) {
          const appearsTruncated = looksLikeTruncatedJson(rawResponse);
          const escalated = appearsTruncated
            ? computeEscalatedVerifierMaxTokens(attemptMaxTokens, adaptiveAdj.adaptiveCeiling)
            : attemptMaxTokens;
          if (appearsTruncated && escalated > attemptMaxTokens) {
            failureKind = 'output_truncated';
            normalizedErrorCode = 'ADJUDICATION_OUTPUT_TRUNCATED';
            nextMaxTokens = escalated;
            nextReminder = `RETRY NOTE (ADJUDICATION INCOMPLETE JSON RECOVERY): Previous adjudication JSON ended mid-object. Return strictly compact valid JSON; keep messages <= 160 chars, excerpts <= 120 chars, and "reportSummaryCapsule": "" when passed=false. Set "coverageIncomplete": true and "overflowCount": N rather than dropping genuine defects.`;
          } else {
            failureKind = 'malformed_response';
            normalizedErrorCode = normalizedErrorCode || 'ADJUDICATION_MALFORMED_JSON';
            nextReminder = `RETRY NOTE: Return strictly ONE valid JSON object matching the schema.`;
          }
          lastAdjFailureKind = failureKind;
          throw new Error(
            `Global adjudicator returned ${appearsTruncated ? 'truncated/incomplete' : 'empty or unparseable'} JSON on ${adjudicateStageName} (attempt ${attempt}).`
          );
        }
        parsedAdj = parsed;
        verifierParsed = true;
      } catch (err) {
        durationMs = durationMs || Math.max(0, Date.now() - startedMs);
        stageErr = err instanceof Error ? err.message : String(err);
        lastAdjError = stageErr;
        if (!failureKind) {
          const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : null;
          const status = errObj && typeof errObj.status === 'number' && Number.isFinite(errObj.status) ? errObj.status : null;
          if (status !== null && (status === 400 || status === 401 || status === 403 || status === 404 || status === 405 || status === 422)) {
            failureKind = 'non_retryable_provider_error';
            stopRetrying = true;
          } else {
            failureKind = 'transient_provider_error';
          }
          lastAdjFailureKind = failureKind;
        }
      }

      if (params.onStageComplete) {
        await params.onStageComplete({
          purpose: 'adjudicate',
          stage: adjudicateStageName,
          attempt,
          promptTokens,
          completionTokens,
          totalTokens,
          costUsd,
          durationMs,
          model: usedModel,
          error: stageErr,
          cachedTokens,
          reasoningTokens,
          upstreamRequestId,
          finishReason,
          retryCount,
          timedOut,
          normalizedErrorCode,
          failureKind,
          totalUsage: { ...usage },
          autoCorrectedMarkdown: autoCorrected ? currentMarkdown : null,
          autoCorrectPasses,
        });
      }

      traceStages.push({
        stage: adjudicateStageName,
        purpose: 'adjudicate',
        attempt,
        chunkIndex: null,
        totalChunks: chunks.length,
        requestParams: {
          model: usedModel,
          temperature: params.verifyTemperature ?? null,
          reasoningEffort: params.verifyReasoningEffort ?? null,
          disableReasoning: !params.verifyReasoningEffort || params.verifyReasoningEffort === 'none',
          maxTokens: attemptMaxTokens,
          jsonMode: true,
        },
        systemPrompt: globalAdjudicatorSystemPrompt,
        userPrompt: attemptPrompt,
        rawResponse,
        parsedJson: parsedAdj,
        durationMs,
        promptTokens,
        completionTokens,
        totalTokens,
        costUsd,
        error: stageErr,
        startedAt,
        completedAt: nowIso(),
        cachedTokens,
        reasoningTokens,
        upstreamRequestId,
        finishReason,
        retryCount,
        timedOut,
        normalizedErrorCode,
        failureKind,
      });

      if (parsedAdj || stopRetrying) break;
      currentAdjMaxTokens = nextMaxTokens;
      if (nextReminder) adjRetryReminder = nextReminder;
    }

    if (!parsedAdj) {
      throw new VerificationPipelineError(
        'VERIFIER_EXECUTION_FAILED',
        `Whole-report global adjudicator failed after ${adjAttemptsUsed} attempt${adjAttemptsUsed === 1 ? '' : 's'} on ${adjudicateStageName}${lastAdjFailureKind ? ` [${lastAdjFailureKind}]` : ''}: ${lastAdjError || 'Unknown adjudication error'}. Order held from unverified publication.`,
        makeErrorDetails(
          deduplicateDefects([...opts.deterministic.defectsFound, ...reconciled.defects]),
          lastAdjFailureKind
        )
      );
    }

    const adjDefects = normalizeLlmDefectList(parsedAdj.defectsFound);
    const adjInstr =
      typeof parsedAdj.correctiveInstructions === 'string'
        ? parsedAdj.correctiveInstructions.trim()
        : '';
    const adjCapsule =
      typeof parsedAdj.reportSummaryCapsule === 'string' && parsedAdj.reportSummaryCapsule.trim()
        ? parsedAdj.reportSummaryCapsule.trim()
        : bestCapsule;

    // Safeguard: unrefuted contradictions, unresolved material claims, and incomplete coverage remain publication blockers even if adjudicator omits them.
    const forcedBlockers: VerificationDefect[] = [];
    for (const c of reconciled.contradictedClaims) {
      const alreadyListed = adjDefects.some((d) => tokenJaccard(d.message, c.claim) >= 0.45);
      if (!alreadyListed) {
        forcedBlockers.push({
          code: 'factual_grounding',
          severity: 'major',
          message: `Unresolved cross-partition contradiction: ${c.claim}${c.rationale ? ` (${c.rationale})` : ''}`,
          sourceChunk: c.chunkIndex,
        });
      }
    }
    const chunkCoverageGaps = reconciled.defects.filter(
      (d) => d.code === 'coverage_gap' && /incomplete verification coverage/i.test(d.message)
    );
    for (const gap of chunkCoverageGaps) {
      const alreadyListed = adjDefects.some((d) => tokenJaccard(d.message, gap.message) >= 0.45);
      if (!alreadyListed) {
        forcedBlockers.push(gap);
      }
    }
    let adjOverflowCount =
      typeof parsedAdj.overflowCount === 'number' && Number.isFinite(parsedAdj.overflowCount)
        ? Math.max(0, Math.round(parsedAdj.overflowCount))
        : 0;
    let adjCoverageIncomplete = parsedAdj.coverageIncomplete === true || adjOverflowCount > 0;

    // Bounded adjudication continuation (§07) — preserves all defects/contradictions and clears ONLY when explicitly complete.
    if (adjCoverageIncomplete && MAX_OVERFLOW_CONTINUATIONS_PER_ADJ > 0 && !isPastExecutionDeadline(params.deadlineAtMs)) {
      const adjContStageName = `${adjudicateStageName}_cont_1`;
      const adjContPrompt = `${adjUserPrompt}\n\nBOUNDED ADJUDICATION CONTINUATION (1 OF 1): Earlier adjudication reported coverageIncomplete=true${adjOverflowCount > 0 ? ` (overflowCount=${adjOverflowCount})` : ''}. Emit ONLY remaining unreported material defects or contradictions. Do NOT repeat already-reported defects below. ALWAYS set "reportSummaryCapsule": "". Set "coverageIncomplete": false and "overflowCount": 0 ONLY if every remaining material finding is completely reported.\n\n${formatCompactAlreadyReportedKeys(adjDefects, reconciled.contradictedClaims)}`;
      const contStartedMs = Date.now();
      const contStartedAt = nowIso();
      let contRaw = '';
      let contParsed: Record<string, unknown> | null = null;
      let contErr: string | null = null;
      let contFinishReason: string | null = null;
      let contPromptTokens = 0;
      let contCompletionTokens = 0;
      let contTotalTokens = 0;
      let contCostUsd: number | null = null;
      let contUsedModel: string | null = params.verifyModel ?? null;
      let contDurationMs = 0;
      let contCachedTokens: number | null = null;
      let contReasoningTokens: number | null = null;
      let contUpstreamRequestId: string | null = null;
      let contRetryCount = 0;
      let contTimedOut = false;
      let contNormalizedCode: string | null = null;
      let contFailureKind: VerificationFailureKind | null = null;
      try {
        verifierAttempted = true;
        verifierRan = true;
        const contRes = await params.completeLlm({
          purpose: 'adjudicate',
          stage: adjContStageName,
          attempt: 1,
          chunkIndex: null,
          totalChunks: chunks.length,
          model: params.verifyModel ?? null,
          temperature: params.verifyTemperature ?? undefined,
          reasoningEffort: params.verifyReasoningEffort ?? null,
          jsonMode: true,
          maxTokens: adaptiveAdj.effectiveTokens,
          system: globalAdjudicatorSystemPrompt,
          prompt: adjContPrompt,
        });
        contDurationMs = contRes.durationMs ?? Math.max(0, Date.now() - contStartedMs);
        contRaw = String(contRes.text ?? '');
        contPromptTokens = Number.isFinite(contRes.promptTokens) ? Math.max(0, Math.round(contRes.promptTokens!)) : 0;
        contCompletionTokens = Number.isFinite(contRes.completionTokens) ? Math.max(0, Math.round(contRes.completionTokens!)) : 0;
        contTotalTokens = Number.isFinite(contRes.totalTokens) ? Math.max(0, Math.round(contRes.totalTokens!)) : contPromptTokens + contCompletionTokens;
        contCostUsd = typeof contRes.costUsd === 'number' && Number.isFinite(contRes.costUsd) ? contRes.costUsd : null;
        contUsedModel = contRes.model ?? contUsedModel;
        contCachedTokens = typeof contRes.cachedTokens === 'number' && Number.isFinite(contRes.cachedTokens) ? Math.max(0, Math.round(contRes.cachedTokens)) : null;
        contReasoningTokens = typeof contRes.reasoningTokens === 'number' && Number.isFinite(contRes.reasoningTokens) ? Math.max(0, Math.round(contRes.reasoningTokens)) : null;
        contUpstreamRequestId = contRes.upstreamRequestId ?? null;
        contFinishReason = contRes.finishReason ?? null;
        contRetryCount = typeof contRes.retryCount === 'number' && Number.isFinite(contRes.retryCount) ? Math.max(0, Math.round(contRes.retryCount)) : 0;
        contTimedOut = Boolean(contRes.timedOut);
        contNormalizedCode = contRes.normalizedErrorCode ?? null;
        accumulateUsage(usage, contRes, 'adjudicate');

        if (isFinishReasonTruncated(contFinishReason)) {
          contFailureKind = 'output_truncated';
          contNormalizedCode = 'ADJUDICATION_OUTPUT_TRUNCATED';
          contErr = `Adjudication continuation truncated (finish_reason=${contFinishReason}).`;
        } else {
          const p = safeParseJsonObject(contRaw);
          if (!p) {
            contFailureKind = looksLikeTruncatedJson(contRaw) ? 'output_truncated' : 'malformed_response';
            contNormalizedCode = contFailureKind === 'output_truncated' ? 'ADJUDICATION_OUTPUT_TRUNCATED' : 'ADJUDICATION_MALFORMED_JSON';
            contErr = `Adjudication continuation returned unparseable JSON.`;
          } else {
            contParsed = p;
            adjDefects.push(...normalizeLlmDefectList(p.defectsFound));
            const nextOverflow =
              typeof p.overflowCount === 'number' && Number.isFinite(p.overflowCount)
                ? Math.max(0, Math.round(p.overflowCount))
                : 0;
            if (p.coverageIncomplete === false && nextOverflow === 0) {
              adjCoverageIncomplete = false;
              adjOverflowCount = 0;
            } else {
              adjCoverageIncomplete = true;
              if (nextOverflow > 0) adjOverflowCount = nextOverflow;
            }
          }
        }
      } catch (err) {
        contDurationMs = contDurationMs || Math.max(0, Date.now() - contStartedMs);
        contErr = err instanceof Error ? err.message : String(err);
        contFailureKind = 'transient_provider_error';
      }

      if (params.onStageComplete) {
        await params.onStageComplete({
          purpose: 'adjudicate',
          stage: adjContStageName,
          attempt: 1,
          promptTokens: contPromptTokens,
          completionTokens: contCompletionTokens,
          totalTokens: contTotalTokens,
          costUsd: contCostUsd,
          durationMs: contDurationMs,
          model: contUsedModel,
          error: contErr,
          cachedTokens: contCachedTokens,
          reasoningTokens: contReasoningTokens,
          upstreamRequestId: contUpstreamRequestId,
          finishReason: contFinishReason,
          retryCount: contRetryCount,
          timedOut: contTimedOut,
          normalizedErrorCode: contNormalizedCode,
          failureKind: contFailureKind,
          totalUsage: { ...usage },
          autoCorrectedMarkdown: autoCorrected ? currentMarkdown : null,
          autoCorrectPasses,
        });
      }

      traceStages.push({
        stage: adjContStageName,
        purpose: 'adjudicate',
        attempt: 1,
        chunkIndex: null,
        totalChunks: chunks.length,
        requestParams: {
          model: contUsedModel,
          temperature: params.verifyTemperature ?? null,
          reasoningEffort: params.verifyReasoningEffort ?? null,
          disableReasoning: !params.verifyReasoningEffort || params.verifyReasoningEffort === 'none',
          maxTokens: adaptiveAdj.effectiveTokens,
          jsonMode: true,
        },
        systemPrompt: globalAdjudicatorSystemPrompt,
        userPrompt: adjContPrompt,
        rawResponse: contRaw,
        parsedJson: contParsed,
        durationMs: contDurationMs,
        promptTokens: contPromptTokens,
        completionTokens: contCompletionTokens,
        totalTokens: contTotalTokens,
        costUsd: contCostUsd,
        error: contErr,
        startedAt: contStartedAt,
        completedAt: nowIso(),
        cachedTokens: contCachedTokens,
        reasoningTokens: contReasoningTokens,
        upstreamRequestId: contUpstreamRequestId,
        finishReason: contFinishReason,
        retryCount: contRetryCount,
        timedOut: contTimedOut,
        normalizedErrorCode: contNormalizedCode,
        failureKind: contFailureKind,
      });
    }

    if (adjCoverageIncomplete) {
      forcedBlockers.push({
        code: 'coverage_gap',
        severity: 'major',
        message: `Incomplete verification coverage on ${adjudicateStageName}: ${adjOverflowCount > 0 ? `${adjOverflowCount} additional material finding(s)` : 'additional material findings'} exceeded compact output bounds; publication held pending fuller verification.`,
      });
    }
    const hasAnyCoverageIncomplete = chunkCoverageGaps.length > 0 || adjCoverageIncomplete;
    const finalAdjDefects = deduplicateDefects([...adjDefects, ...forcedBlockers]);
    if (parsedAdj.passed === false && finalAdjDefects.length === 0) {
      finalAdjDefects.push({
        code: 'factual_grounding',
        severity: 'major',
        message:
          adjInstr ||
          'Global adjudicator held publication due to unresolved material grounding, contradiction, or completeness defects.',
      });
    }
    const adjPassed =
      parsedAdj.passed === true &&
      !hasMaterialDefects(finalAdjDefects) &&
      reconciled.contradictedClaims.length === 0 &&
      !hasAnyCoverageIncomplete;

    return {
      defectsFound: finalAdjDefects,
      correctiveInstructions: adjInstr || instructionParts.join('\n\n'),
      reportSummaryCapsule: adjCapsule,
      verifierPassedAllChunks: adjPassed,
    };
  };

  const checksRun = new Set<string>(initialDet.checksRun);
  checksRun.add('independent_llm_verifier');

  // Step B: Initial Independent LLM Verification Pass
  const initialVerify = await runIndependentVerifierPass({
    stagePrefix: 'verify_initial',
    draft: currentMarkdown,
    deterministic: initialDet,
  });

  allDefects = deduplicateDefects([...allDefects, ...initialVerify.defectsFound]);
  let latestLlmDefects = initialVerify.defectsFound;
  let latestCorrectiveInstructions = initialVerify.correctiveInstructions;
  let llmSummaryCapsule = initialVerify.reportSummaryCapsule;

  const needsAutoCorrect =
    !initialDet.passed || !initialVerify.verifierPassedAllChunks || hasMaterialDefects(latestLlmDefects);

  if (needsAutoCorrect) {
    if (!effectiveCfg.autoCorrectEnabled) {
      const remaining = deduplicateDefects([
        ...initialDet.defectsFound,
        ...latestLlmDefects.filter((d) => d.severity === 'critical' || d.severity === 'major'),
      ]);
      throw new VerificationPipelineError(
        'VERIFICATION_DEFECTS_UNRESOLVED',
        `Verification found ${remaining.length} material defect(s) and AutoCorrect is disabled.`,
        makeErrorDetails(remaining, 'substantive_defects')
      );
    }

    let activeDefects: VerificationDefect[] = deduplicateDefects([
      ...initialDet.defectsFound,
      ...latestLlmDefects,
    ]);

    for (let pass = 0; pass < maxAutoCorrectPasses; pass++) {
      const stageName = `autocorrect_pass_${pass + 1}`;
      checksRun.add(stageName);

      const personalisationBlock = [
        params.customerQuestionsText?.trim()
          ? `CUSTOMER SPECIFIC QUESTIONS (MUST BE PRESERVED & ANSWERED DIRECTLY):\n${params.customerQuestionsText.trim()}`
          : '',
        params.intakeSummaryText?.trim()
          ? `CUSTOMER INTAKE CONTEXT (MUST BE PRESERVED & INTEGRATED):\n${params.intakeSummaryText.trim()}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const methodologyPreservation = buildAutoCorrectMethodologyPreservationBlock(
        params.originalMethodology
      );
      if (methodologyPreservation.block) {
        autoCorrectMethodologyDelivered = true;
        autoCorrectMethodologyKeys = methodologyPreservation.keys;
        autoCorrectMethodologyTruncated = methodologyPreservation.truncated;
        autoCorrectMethodologyTruncatedKeys = methodologyPreservation.truncatedKeys;
        autoCorrectMethodologyRawChars = methodologyPreservation.totalRawChars;
        autoCorrectMethodologyRenderedChars = methodologyPreservation.totalRenderedChars;
      }

      const fixUserPrompt = `REPORT: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})
CHART VERSION: ${params.chartVersion}${params.targetDateIso ? `\nTARGET DATE: ${params.targetDateIso}` : ''}

${mandateBlock}

${deliverablesBlock}${personalisationBlock ? `\n\n${personalisationBlock}` : ''}${methodologyPreservation.block ? `\n\n${methodologyPreservation.block}` : ''}

RECONCILED DEFECTS TO FIX (MANDATORY):
${JSON.stringify(activeDefects, null, 2)}
${latestCorrectiveInstructions ? `\nVERIFIER / ADJUDICATOR CORRECTIVE INSTRUCTIONS:\n${latestCorrectiveInstructions}` : ''}

GROUNDED EVIDENCE BRIEF (ONLY AUTHORIZED SOURCE OF TRUTH):
${fullEvidence}

DRAFTED MARKDOWN TO REPAIR:
${currentMarkdown}`;

      const adaptiveAc = computeAdaptiveAutoCorrectMaxTokens({
        baseMaxTokens: baseAutoCorrectMaxTokens,
        draftChars: currentMarkdown.length,
        actualDraftCompletionTokens: pass === 0 ? params.draftCompletionTokens ?? null : null,
        defectCount: activeDefects.length,
        modelId: params.autoCorrectModel ?? null,
      });
      let currentAutoCorrectMaxTokens = adaptiveAc.effectiveTokens;
      const passAcCeiling = adaptiveAc.adaptiveCeiling;
      let repairedDraft: string | null = null;
      let lastAcError: string | null = null;
      let lastAcFailureKind: VerificationFailureKind | null = null;

      // Allow at most 1 bounded escalation retry strictly when AutoCorrect output truncates.
      for (let acAttempt = 1; acAttempt <= 2; acAttempt++) {
        const attemptMaxTokens = currentAutoCorrectMaxTokens;
        const startedMs = Date.now();
        const startedAt = nowIso();
        let fixRes: VerificationLlmCallResult | null = null;
        let fixError: string | null = null;
        let fixNormalizedCode: string | null = null;
        let fixFailureKind: VerificationFailureKind | null = null;
        let shouldRetryWithEscalation = false;

        try {
          fixRes = await params.completeLlm({
            purpose: 'autocorrect',
            stage: stageName,
            attempt: acAttempt,
            model: params.autoCorrectModel ?? null,
            temperature: params.autoCorrectTemperature ?? undefined,
            reasoningEffort: params.autoCorrectReasoningEffort ?? null,
            maxTokens: attemptMaxTokens,
            system: autoCorrectSystemPrompt,
            prompt: fixUserPrompt,
          });
          accumulateUsage(usage, fixRes, 'autocorrect');
          fixNormalizedCode = fixRes?.normalizedErrorCode ?? null;
          if (isFinishReasonTruncated(fixRes?.finishReason)) {
            fixFailureKind = 'output_truncated';
            fixNormalizedCode = 'AUTOCORRECT_OUTPUT_TRUNCATED';
            const escalated = computeEscalatedAutoCorrectMaxTokens(attemptMaxTokens, passAcCeiling);
            if (acAttempt === 1 && escalated > attemptMaxTokens) {
              shouldRetryWithEscalation = true;
              currentAutoCorrectMaxTokens = escalated;
            }
            const capNote = !shouldRetryWithEscalation
              ? adaptiveAc.modelMaxOutputTokens && passAcCeiling >= adaptiveAc.modelMaxOutputTokens
                ? ` at model output cap (${adaptiveAc.modelMaxOutputTokens})`
                : ` at maximum output cap (${passAcCeiling})`
              : '; escalating token limit for retry';
            fixError = `AutoCorrect pass ${pass + 1} (attempt ${acAttempt}) output was truncated (finish_reason=${fixRes?.finishReason}, maxTokens=${attemptMaxTokens})${capNote}.`;
          } else if (!String(fixRes?.text || '').trim()) {
            fixFailureKind = 'malformed_response';
            fixNormalizedCode = fixNormalizedCode || 'AUTOCORRECT_EMPTY_OUTPUT';
            fixError = `AutoCorrect pass ${pass + 1} returned empty output.`;
          } else {
            repairedDraft = String(fixRes.text).trim();
          }
        } catch (err) {
          fixError = err instanceof Error ? err.message : String(err);
          const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : null;
          const status = errObj && typeof errObj.status === 'number' && Number.isFinite(errObj.status) ? errObj.status : null;
          if (status !== null && (status === 400 || status === 401 || status === 403 || status === 404 || status === 405 || status === 422)) {
            fixFailureKind = 'non_retryable_provider_error';
          } else {
            fixFailureKind = 'transient_provider_error';
          }
          if (errObj && typeof errObj.normalizedErrorCode === 'string') {
            fixNormalizedCode = errObj.normalizedErrorCode;
          }
        }

        if (fixFailureKind) {
          lastAcFailureKind = fixFailureKind;
        }
        if (fixError) {
          lastAcError = fixError;
        }

        const durationMs = fixRes?.durationMs ?? Math.max(0, Date.now() - startedMs);
        const rawFixText = fixRes ? String(fixRes.text || '') : '';
        const promptTokens = Number.isFinite(fixRes?.promptTokens)
          ? Math.max(0, Math.round(fixRes!.promptTokens!))
          : 0;
        const completionTokens = Number.isFinite(fixRes?.completionTokens)
          ? Math.max(0, Math.round(fixRes!.completionTokens!))
          : 0;
        const totalTokens = Number.isFinite(fixRes?.totalTokens)
          ? Math.max(0, Math.round(fixRes!.totalTokens!))
          : promptTokens + completionTokens;
        const costUsd =
          typeof fixRes?.costUsd === 'number' && Number.isFinite(fixRes.costUsd)
            ? fixRes.costUsd
            : null;
        const cachedTokens =
          typeof fixRes?.cachedTokens === 'number' && Number.isFinite(fixRes.cachedTokens)
            ? Math.max(0, Math.round(fixRes.cachedTokens))
            : null;
        const reasoningTokens =
          typeof fixRes?.reasoningTokens === 'number' && Number.isFinite(fixRes.reasoningTokens)
            ? Math.max(0, Math.round(fixRes.reasoningTokens))
            : null;
        const retryCount =
          typeof fixRes?.retryCount === 'number' && Number.isFinite(fixRes.retryCount)
            ? Math.max(0, Math.round(fixRes.retryCount))
            : 0;

        traceStages.push({
          stage: stageName,
          purpose: 'autocorrect',
          attempt: acAttempt,
          chunkIndex: null,
          totalChunks: null,
          requestParams: {
            model: fixRes?.model ?? params.autoCorrectModel ?? null,
            temperature: params.autoCorrectTemperature ?? null,
            reasoningEffort: params.autoCorrectReasoningEffort ?? null,
            disableReasoning:
              !params.autoCorrectReasoningEffort || params.autoCorrectReasoningEffort === 'none',
            maxTokens: attemptMaxTokens,
            jsonMode: false,
          },
          systemPrompt: autoCorrectSystemPrompt,
          userPrompt: fixUserPrompt,
          rawResponse: rawFixText,
          parsedJson: null,
          durationMs,
          promptTokens,
          completionTokens,
          totalTokens,
          costUsd,
          error: fixError,
          startedAt,
          completedAt: nowIso(),
          cachedTokens,
          reasoningTokens,
          upstreamRequestId: fixRes?.upstreamRequestId ?? null,
          finishReason: fixRes?.finishReason ?? null,
          retryCount,
          timedOut: Boolean(fixRes?.timedOut),
          normalizedErrorCode: fixNormalizedCode,
          failureKind: fixFailureKind,
        });

        if (repairedDraft) {
          currentMarkdown = repairedDraft;
          autoCorrected = true;
          autoCorrectPasses += 1;
        }

        if (params.onStageComplete) {
          await params.onStageComplete({
            purpose: 'autocorrect',
            stage: stageName,
            attempt: acAttempt,
            promptTokens,
            completionTokens,
            totalTokens,
            costUsd,
            durationMs,
            model: fixRes?.model ?? params.autoCorrectModel ?? null,
            error: fixError,
            cachedTokens,
            reasoningTokens,
            upstreamRequestId: fixRes?.upstreamRequestId ?? null,
            finishReason: fixRes?.finishReason ?? null,
            retryCount,
            timedOut: Boolean(fixRes?.timedOut),
            normalizedErrorCode: fixNormalizedCode,
            failureKind: fixFailureKind,
            totalUsage: { ...usage },
            autoCorrectedMarkdown: repairedDraft ? currentMarkdown : null,
            autoCorrectPasses,
          });
        }

        if (repairedDraft || !shouldRetryWithEscalation) break;
      }

      if (!repairedDraft) {
        throw new VerificationPipelineError(
          'VERIFICATION_DEFECTS_UNRESOLVED',
          lastAcError || `AutoCorrect pass ${pass + 1} failed to produce a complete repaired draft.`,
          makeErrorDetails(activeDefects, lastAcFailureKind)
        );
      }

      latestDet = runDeterministicVerificationChecks({
        markdown: currentMarkdown,
        deliverables: params.deliverables,
        config: effectiveCfg,
        groundedEvidenceBrief: fullEvidence,
        targetDateIso: params.targetDateIso ?? null,
        temporalRequired: Boolean(params.temporalRequired),
        temporalEvidenceAvailable: params.temporalEvidenceAvailable,
      });

      // Renewed independent LLM verification on the corrected draft (mandatory in Phase 3!)
      checksRun.add('independent_llm_verifier_post_correction');
      const postVerify = await runIndependentVerifierPass({
        stagePrefix: 'verify_post_correction',
        draft: currentMarkdown,
        deterministic: latestDet,
      });

      latestLlmDefects = postVerify.defectsFound;
      latestCorrectiveInstructions = postVerify.correctiveInstructions;
      if (postVerify.reportSummaryCapsule) {
        llmSummaryCapsule = postVerify.reportSummaryCapsule;
      }

      const postRemaining = deduplicateDefects([
        ...latestDet.defectsFound,
        ...latestLlmDefects.filter((d) => d.severity === 'critical' || d.severity === 'major'),
      ]);

      if (latestDet.passed && postVerify.verifierPassedAllChunks && postRemaining.length === 0) {
        activeDefects = [];
        break;
      }

      activeDefects = deduplicateDefects([...latestDet.defectsFound, ...latestLlmDefects]);
      allDefects = deduplicateDefects([...allDefects, ...activeDefects]);
    }

    const unresolvedCriticalOrMajor = deduplicateDefects([
      ...latestDet.defectsFound,
      ...latestLlmDefects.filter((d) => d.severity === 'critical' || d.severity === 'major'),
    ]);
    if (unresolvedCriticalOrMajor.length > 0) {
      throw new VerificationPipelineError(
        'VERIFICATION_DEFECTS_UNRESOLVED',
        `Unresolved critical/major defect(s) remain after ${autoCorrectPasses} AutoCorrect pass(es): ${unresolvedCriticalOrMajor.map((d) => `${d.code}: ${d.message}`).join(' | ')}`,
        makeErrorDetails(unresolvedCriticalOrMajor, 'substantive_defects')
      );
    }
  }

  const remainingDefects = deduplicateDefects([
    ...latestDet.defectsFound,
    ...latestLlmDefects.filter((d) => d.severity === 'critical' || d.severity === 'major'),
  ]);
  const passed = latestDet.passed && remainingDefects.length === 0;

  // Build compact summary capsule (~300–600 words) suitable for multi-turn chat injection
  const capsuleWordCount = countWordsSimple(llmSummaryCapsule);
  let finalCapsule =
    llmSummaryCapsule && capsuleWordCount >= 40 && capsuleWordCount <= 680
      ? capCapsuleText(
          llmSummaryCapsule.includes(params.chartVersion)
            ? llmSummaryCapsule
            : `${llmSummaryCapsule}\nChart Version: ${params.chartVersion}`,
          3600
        )
      : buildFallbackReportSummaryCapsule({
          reportTitle: params.reportTitle,
          astrologyMode: params.astrologyMode,
          chartVersion: params.chartVersion,
          finalMarkdown: currentMarkdown,
          provenanceNotices: params.provenanceNotices,
          deliverablesCovered: latestDet.deliverablesCovered,
        });

  if (llmSummaryCapsule && countWordsSimple(llmSummaryCapsule) >= 40) {
    const capCheck = runDeterministicVerificationChecks({
      markdown: llmSummaryCapsule,
      deliverables: [],
      config: effectiveCfg,
    });
    if (capCheck.defectsFound.some((d) => d.code !== 'missing_deliverable')) {
      finalCapsule = buildFallbackReportSummaryCapsule({
        reportTitle: params.reportTitle,
        astrologyMode: params.astrologyMode,
        chartVersion: params.chartVersion,
        finalMarkdown: currentMarkdown,
        provenanceNotices: params.provenanceNotices,
        deliverablesCovered: latestDet.deliverablesCovered,
      });
    }
  }

  const verificationJson: VerificationJson = {
    passed,
    checksRun: Array.from(checksRun),
    defectsFound: allDefects,
    autoCorrected,
    autoCorrectPasses,
    deliverablesCovered: latestDet.deliverablesCovered,
    deliverablesMissing: latestDet.deliverablesMissing,
    verifierRan,
    verifierAttempted,
    verifierParsed,
    remainingDefects,
    verifiedAt: nowIso(),
  };

  return {
    finalMarkdown: currentMarkdown,
    verificationJson,
    reportSummaryCapsule: finalCapsule,
    usage,
    traceStages,
    overflowLogs,
    initialDeterministic: initialDet,
    finalDeterministic: latestDet,
    autoCorrectMethodologyDelivered,
    autoCorrectMethodologyKeys,
    autoCorrectMethodologyTruncated,
    autoCorrectMethodologyTruncatedKeys,
    autoCorrectMethodologyRawChars,
    autoCorrectMethodologyRenderedChars,
  };
}
