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
    | 'tone_violation';
  severity: 'critical' | 'major' | 'minor';
  message: string;
  excerpt?: string;
  deliverableId?: string;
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
  usage: VerificationUsageTotals;
  failureClassification?: VerificationFailureKind | null;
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
  purpose: 'verify' | 'autocorrect';
  stage?: string;
  attempt?: number;
  chunkIndex?: number;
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
    purpose: 'verify' | 'autocorrect';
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

export interface VerifyAndAutoCorrectResult {
  finalMarkdown: string;
  verificationJson: VerificationJson;
  reportSummaryCapsule: string;
  usage: VerificationUsageTotals;
  traceStages: ReportOrderTraceStage[];
  overflowLogs: ReportOrderTraceOverflowLog[];
  initialDeterministic: DeterministicVerificationResult;
  finalDeterministic: DeterministicVerificationResult;
}

export const DEFAULT_VERIFIER_CONTEXT_BUDGET_CHARS = 120_000;
export const DEFAULT_MAX_VERIFIER_RETRIES = 2;
export const DEFAULT_VERIFY_MAX_OUTPUT_TOKENS = DEFAULT_VERIFICATION_MAX_TOKENS;
export const DEFAULT_POST_VERIFY_MAX_OUTPUT_TOKENS = DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS;
export const DEFAULT_AUTOCORRECT_MAX_OUTPUT_TOKENS = DEFAULT_AUTOCORRECT_MAX_TOKENS;
export const VERIFIER_ESCALATION_HARD_CAP = VERIFIER_ADAPTIVE_CEILING;
export const AUTOCORRECT_ESCALATION_HARD_CAP = AUTOCORRECT_ADAPTIVE_CEILING;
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

/**
 * Step A: Pure deterministic invariant & safety checks enforcing AGENTS.md rules.
 */
export function runDeterministicVerificationChecks(params: {
  markdown: string;
  deliverables: ConsultationDeliverable[];
  config?: Partial<VerificationConfig> | null;
}): DeterministicVerificationResult {
  const md = String(params.markdown || '');
  const checksRun: string[] = [
    'no_fabricated_probabilities',
    'no_composite_scores',
    'rahu_ketu_isolation',
    'safety_non_fatalism',
    'deliverable_coverage',
  ];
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
  res: VerificationLlmCallResult | null | undefined
): void {
  if (!res) return;
  const pt = Number.isFinite(res.promptTokens) ? Math.max(0, Math.round(res.promptTokens!)) : 0;
  const ct = Number.isFinite(res.completionTokens) ? Math.max(0, Math.round(res.completionTokens!)) : 0;
  const tt = Number.isFinite(res.totalTokens) ? Math.max(0, Math.round(res.totalTokens!)) : pt + ct;
  totals.promptTokens += pt;
  totals.completionTokens += ct;
  totals.totalTokens += tt;
  totals.calls += 1;
  if (typeof res.costUsd === 'number' && Number.isFinite(res.costUsd)) {
    totals.costUsd = Number(((totals.costUsd ?? 0) + res.costUsd).toFixed(6));
  }
}

function normalizeLlmDefectList(raw: unknown): VerificationDefect[] {
  if (!Array.isArray(raw)) return [];
  const allowedCodes = new Set<VerificationDefect['code']>([
    'fabricated_probability',
    'composite_score',
    'rahu_ketu_isolation',
    'safety_non_fatalism',
    'missing_deliverable',
    'factual_grounding',
    'coverage_gap',
    'tone_violation',
  ]);
  const out: VerificationDefect[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const message = typeof obj.message === 'string' ? obj.message.trim() : '';
    if (!message) continue;
    const codeRaw = typeof obj.code === 'string' ? obj.code.trim() : 'factual_grounding';
    const code: VerificationDefect['code'] = allowedCodes.has(codeRaw as VerificationDefect['code'])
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
    });
  }
  return out;
}

function deduplicateDefects(defects: VerificationDefect[]): VerificationDefect[] {
  const seen = new Set<string>();
  const out: VerificationDefect[] = [];
  for (const d of defects) {
    const key = `${d.code}|${d.severity}|${d.deliverableId || ''}|${d.message.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(d);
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
  const paragraphs = section.text.split(/\n\n+/);
  const parts: EvidenceSection[] = [];
  let buffer = '';
  let partIdx = 1;

  const pushPart = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    parts.push({
      ...section,
      title: `${section.title} (Part ${partIdx})`,
      text: trimmed,
    });
    partIdx += 1;
  };

  for (const para of paragraphs) {
    if (para.length > maxChars) {
      if (buffer.trim()) {
        pushPart(buffer);
        buffer = '';
      }
      const lines = para.split(/\r?\n/);
      let lineBuf = '';
      for (const line of lines) {
        if (line.length > maxChars) {
          // Single unbroken line exceeds budget — fail cleanly rather than slicing evidence mid-record
          return [];
        }
        const candidate = lineBuf ? `${lineBuf}\n${line}` : line;
        if (candidate.length > maxChars && lineBuf) {
          pushPart(lineBuf);
          lineBuf = line;
        } else {
          lineBuf = candidate;
        }
      }
      if (lineBuf.trim()) pushPart(lineBuf);
      continue;
    }

    const candidate = buffer ? `${buffer}\n\n${para}` : para;
    if (candidate.length > maxChars && buffer) {
      pushPart(buffer);
      buffer = para;
    } else {
      buffer = candidate;
    }
  }
  if (buffer.trim()) pushPart(buffer);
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
1. Grounded Chart Intelligence evidence (never invent placements, dashas, transits, or dates).
2. The complete purchased Investigative Mandate & mandatory Deliverables Contract (every REQUIRED deliverable must be structurally present).
3. Non-negotiable safety & mathematical invariants:
   - Zero fabricated event probability percentages (canonicalEventProbability=null).
   - Zero scalar 0-100 / composite scores (compositeAuthorized=false).
   - Rahu/Ketu Shadbala & Ashtakavarga are null (never 0).
   - Zero fatalism, fear-mongering, medical/legal diagnoses, guaranteed financial claims, or expensive ritual/gemstone upsells.
Respond strictly as valid, compact JSON with keys:
{
  "passed": boolean,
  "defectsFound": [{ "code": "fabricated_probability|composite_score|rahu_ketu_isolation|safety_non_fatalism|missing_deliverable|factual_grounding|coverage_gap|tone_violation", "severity": "critical|major|minor", "message": string, "excerpt"?: string, "deliverableId"?: string }],
  "correctiveInstructions": string,
  "reportSummaryCapsule": string
}
OUTPUT DISCIPLINE (CRITICAL — prevent truncation):
- Keep every defect "message" crisp and specific (1-2 sentences) and any "excerpt" <= 180 characters. Do NOT quote long paragraphs from the draft.
- When "passed" is false: provide focused, actionable "correctiveInstructions" and set "reportSummaryCapsule" to "".
- When "passed" is true: set "correctiveInstructions" to "" and provide a concise 120-220 word grounded "reportSummaryCapsule" stating key chart drivers, timing windows discussed, core conclusions, chartVersion (${chartVersion}), and honest limitations.`;
}

function buildDefaultAutoCorrectSystemPrompt(): string {
  return `You are the Mandatory AutoCorrect Editor for CosmicCouncil.
Rewrite and repair the drafted consultation in full clean Markdown using ONLY the provided grounded Chart Intelligence evidence.
STRICT RULES:
- Apply the minimum necessary reconstruction to fix EVERY listed defect while preserving valid depth and accurate grounded findings.
- Remove ALL fabricated probability percentages (e.g., "85% probability", "70% chance").
- Remove ALL scalar 0-100 / composite / overall scores (e.g., "(0-100 score)", "78/100").
- Never assign 0 to Rahu/Ketu Shadbala or Ashtakavarga — state clearly that lunar nodes are excluded / not applicable.
- Remove ALL fatalism, fear-mongering, medical/legal diagnoses, guaranteed financial claims, and ritual/gemstone upsells.
- Ensure EVERY REQUIRED deliverable in the Deliverables Contract and Investigative Mandate has a dedicated, clearly titled, thoroughly grounded section.
- Preserve Support vs Constraint separation and calm tone ("Modern Observatory Journal").
- Output ONLY the final corrected Markdown dossier — no meta-commentary or changelog.`;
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
}): string {
  return `REPORT: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})
CHART VERSION: ${params.chartVersion}${params.chunkNote ? `\nVERIFICATION PASS NOTE: ${params.chunkNote}` : ''}

${params.mandateBlock}

${params.deliverablesBlock}

STEP A DETERMINISTIC FINDINGS (${params.deterministic.passed ? 'PASSED' : 'DEFECTS FOUND'}):
${params.deterministic.defectsFound.length > 0 ? JSON.stringify(params.deterministic.defectsFound, null, 2) : 'None'}

GROUNDED EVIDENCE BRIEF (AUTHORITATIVE):
${params.evidenceText}

DRAFTED ANALYSIS TO AUDIT:
${params.draftMarkdown}`;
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

  const verifySystemPrompt =
    typeof params.verifyPromptBody === 'string' && params.verifyPromptBody.trim()
      ? params.verifyPromptBody.trim()
      : buildDefaultVerifierSystemPrompt(params.chartVersion);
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
  });
  let latestDet = initialDet;
  let allDefects: VerificationDefect[] = [...initialDet.defectsFound];
  let verifierRan = false;
  let autoCorrected = false;
  let autoCorrectPasses = 0;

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
    usage,
    failureClassification: failureClassification ?? null,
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
      chunkNote: 'MULTI-PASS CHUNK 99 OF 99 — Aggregate findings cleanly for this evidence partition.',
    });
    const baseChars = verifySystemPrompt.length + emptyPrompt.length;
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
    overflowLogs.push({
      stagePrefix: opts.stagePrefix,
      overflowed,
      strategy: overflowStrategy,
      budgetChars: contextBudgetChars,
      baseChars,
      evidenceChars: fullEvidence.length,
      combinedChars,
      totalChunks: chunks.length,
      chunks: overflowChunksMeta,
    });

    const chunkDefects: VerificationDefect[] = [];
    const instructionParts: string[] = [];
    let bestCapsule = '';
    let allPassed = true;

    for (const chunk of chunks) {
      const isChunked = chunks.length > 1;
      const stageName = isChunked
        ? `${opts.stagePrefix}_chunk_${chunk.chunkIndex}`
        : opts.stagePrefix;
      const userPrompt = buildVerifierUserPrompt({
        reportTitle: params.reportTitle,
        astrologyMode: params.astrologyMode,
        chartVersion: params.chartVersion,
        mandateBlock,
        deliverablesBlock,
        deterministic: opts.deterministic,
        evidenceText: chunk.text,
        draftMarkdown: opts.draft,
        ...(isChunked
          ? {
              chunkNote: `MULTI-PASS CHUNK ${chunk.chunkIndex} OF ${chunks.length} (${chunk.label}). Audit the complete draft against this evidence partition while preserving Chart A/B separation and all mandate deliverables.`,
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
            system: verifySystemPrompt,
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
          accumulateUsage(usage, res);

          // Reject any truncated verifier response — even if partial JSON happened to parse!
          if (isFinishReasonTruncated(finishReason)) {
            failureKind = 'output_truncated';
            lastFailureKind = failureKind;
            normalizedErrorCode = 'VERIFIER_OUTPUT_TRUNCATED';
            const escalated = computeEscalatedVerifierMaxTokens(attemptMaxTokens, chunkVerifyCeiling);
            if (escalated > attemptMaxTokens) {
              nextMaxTokensForRetry = escalated;
              nextRetryReminder = `RETRY NOTE (OUTPUT TRUNCATION RECOVERY): Your previous JSON audit was truncated at finish_reason=${finishReason} with maxTokens=${attemptMaxTokens}. Output compact, complete valid JSON only. Keep defect messages crisp (1-2 sentences) and excerpts <= 180 chars. Set "reportSummaryCapsule" to "" if "passed" is false; if "passed" is true, keep it 120-200 words.`;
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
              nextRetryReminder = `RETRY NOTE (INCOMPLETE JSON RECOVERY): Your previous response ended mid-JSON at maxTokens=${attemptMaxTokens}. Output compact, complete valid JSON only. Keep defect messages crisp and set "reportSummaryCapsule" to "" when "passed" is false.`;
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
          verifierRan = true;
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
          chunkIndex: isChunked ? chunk.chunkIndex : null,
          totalChunks: isChunked ? chunks.length : null,
          requestParams: {
            model: usedModel,
            temperature: params.verifyTemperature ?? null,
            reasoningEffort: params.verifyReasoningEffort ?? null,
            disableReasoning: !params.verifyReasoningEffort || params.verifyReasoningEffort === 'none',
            maxTokens: attemptMaxTokens,
            jsonMode: true,
          },
          systemPrompt: verifySystemPrompt,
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
        throw new VerificationPipelineError(
          'VERIFIER_EXECUTION_FAILED',
          `Independent LLM verifier failed after ${attemptsUsed} attempt${attemptsUsed === 1 ? '' : 's'} on ${stageName}${lastFailureKind ? ` [${lastFailureKind}]` : ''}: ${lastErrorMessage || 'Unknown verifier error'}. Order held from unverified publication.`,
          makeErrorDetails(opts.deterministic.defectsFound, lastFailureKind)
        );
      }

      const reported = normalizeLlmDefectList(parsedChunk.defectsFound);
      const instr =
        typeof parsedChunk.correctiveInstructions === 'string'
          ? parsedChunk.correctiveInstructions.trim()
          : '';
      if (instr) {
        instructionParts.push(isChunked ? `[${chunk.label}] ${instr}` : instr);
      }
      if (typeof parsedChunk.reportSummaryCapsule === 'string') {
        const cand = parsedChunk.reportSummaryCapsule.trim();
        if (cand.length > bestCapsule.length) {
          bestCapsule = cand;
        }
      }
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
      chunkDefects.push(...reported);
    }

    return {
      defectsFound: deduplicateDefects(chunkDefects),
      correctiveInstructions: instructionParts.join('\n\n'),
      reportSummaryCapsule: bestCapsule,
      verifierPassedAllChunks: allPassed,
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

      const fixUserPrompt = `REPORT: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})
CHART VERSION: ${params.chartVersion}

${mandateBlock}

${deliverablesBlock}

DEFECTS TO FIX (MANDATORY):
${JSON.stringify(activeDefects, null, 2)}
${latestCorrectiveInstructions ? `\nVERIFIER CORRECTIVE INSTRUCTIONS:\n${latestCorrectiveInstructions}` : ''}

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
          accumulateUsage(usage, fixRes);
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
  };
}
