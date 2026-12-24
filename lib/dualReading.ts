/**
 * Shared Phase 09 Dual-Reading (Simple | Detailed) helpers.
 * Pure Web/Node-compatible (zero Node built-ins) so both browser UI and Workers can import it safely.
 */

export type ReadingMode = 'simple' | 'detailed';

export const SIMPLE_READING_START_TAG = '<<<SIMPLE_READING>>>';
export const SIMPLE_READING_END_TAG = '<<<END_SIMPLE_READING>>>';

export const DEFAULT_READING_MODE: ReadingMode = 'detailed';

/** Minimum non-whitespace character count for a parsed Simple reading to be trusted as genuine. */
export const MIN_SIMPLE_READING_CHARS = 60;

/**
 * Unambiguous regex matching the start delimiter (allows optional whitespace/case variance).
 * Safe for streaming holdback detection.
 */
export const SIMPLE_READING_TAG_DETECT_RE = /<<<\s*SIMPLE_READING/i;

const SIMPLE_READING_BLOCK_RE =
  /<<<\s*SIMPLE_READING\s*>>>([\s\S]*?)<<<\s*END_SIMPLE_READING\s*>>>/i;

const STRAY_SIMPLE_READING_TAIL_RE = /<<<\s*(?:END_)?SIMPLE_READING\b[\s\S]*$/i;
const STRAY_SIMPLE_READING_TOKEN_RE = /<<<\s*(?:END_)?SIMPLE_READING\s*>>>/gi;

export interface ParsedDualReading {
  detailedContent: string;
  simpleContent: string | null;
  parsed: boolean;
  fallbackUsed: boolean;
  fallbackReason: string | null;
}

export interface DualReadingTelemetry {
  detailedChars: number;
  detailedWords: number;
  detailedApproxTokens: number;
  simpleChars: number;
  simpleWords: number;
  simpleApproxTokens: number;
  simpleToDetailedRatio: number | null;
  delimiterOverheadTokens: number;
  incrementalOutputTokensEstimate: number;
  incrementalOutputPct: number | null;
  parsed: boolean;
  fallbackUsed: boolean;
}

export function normalizeReadingMode(value: unknown, fallback: ReadingMode = DEFAULT_READING_MODE): ReadingMode {
  if (value === 'simple' || value === 'detailed') return value;
  return fallback;
}

/**
 * Builds the single-completion dual-reading instruction block.
 * Coordinates cleanly with `enable_fluency_instructions`: the Detailed layer remains the
 * full authoritative consultation, and the Simple companion layer is generated from the
 * EXACT same investigation (zero contradiction, zero separate LLM call).
 */
export function buildDualReadingPromptInstruction(opts?: {
  fluencyInstructionsEnabled?: boolean;
  languageSlug?: string | null;
}): string {
  const languageLine =
    opts?.languageSlug && opts.languageSlug.trim() && opts.languageSlug.trim().toLowerCase() !== 'english'
      ? `Write BOTH the Detailed consultation and the Simple companion reading in ${opts.languageSlug.trim()}.`
      : '';
  const fluencyCoordination = opts?.fluencyInstructionsEnabled
    ? 'Coordinate seamlessly with the active fluency adaptation rules above: do NOT repeat boilerplate disclaimers between sections.'
    : '';

  return [
    'DUAL READING OUTPUT LAYER (SINGLE INVESTIGATION — ZERO CONTRADICTION):',
    'Complete ONE authoritative astrological investigation first, then present TWO synchronized views inside this single response:',
    '1. FIRST, write the full authoritative **Detailed** consultation directly as normal markdown prose (keep all classical depth, placements, houses, yogas, dashas, transits, timing windows, citations, and analytical rigor intact). Do NOT wrap this Detailed text in any tag.',
    `2. IMMEDIATELY AFTER finishing the Detailed consultation (and before any <<<TECH_BREAKDOWN>>>, <<<SUGGESTIONS_JSON>>>, or <<<REFERRAL>>> block), append a companion **Simple** reading wrapped EXACTLY between ${SIMPLE_READING_START_TAG} and ${SIMPLE_READING_END_TAG}.`,
    'RULES FOR THE SIMPLE COMPANION READING:',
    '- Derive 100% of claims, timing windows, and conclusions from the EXACT same investigation above. ZERO contradiction, ZERO new placements, ZERO new predictions.',
    '- Aim for roughly 20–30% longer than a brief final summary (~25–40% of your Detailed reading length as a flexible editorial guideline — typically 2–4 warm, focused paragraphs or concise scannable sections).',
    '- Write in calm, warm, mature, accessible language suitable for everyday readers. Keep meaningful astrological explanations intact by pairing key classical terms (e.g., Mahadasha, Gochar, Saturn transit, 10th house) with quiet plain-English explanations.',
    '- Cover clearly: (a) what is happening right now, (b) why it is happening astrologically in plain English, (c) how it may show up in lived experience, and (d) grounded practical guidance respecting real-world agency and Desh-Kaal-Patra.',
    '- Strictly uphold CosmicCouncil ethics: zero fear-mongering, zero fatalism, zero fabricated probabilities/percentages, zero composite scores, zero medical/legal diagnoses, and zero ritual/gemstone upsells.',
    '- Never mention these tags or explain that you are generating two modes.',
    fluencyCoordination,
    languageLine,
    `Exact format example:\n${SIMPLE_READING_START_TAG}\n[Warm, accessible astrological reading here]\n${SIMPLE_READING_END_TAG}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Strips any dangling or complete Simple reading delimiter block before streaming
 * or displaying Detailed text so raw tags never flicker in the UI.
 */
export function stripSimpleReadingBlock(rawText: string): string {
  if (!rawText) return '';
  return rawText
    .replace(SIMPLE_READING_BLOCK_RE, '')
    .replace(STRAY_SIMPLE_READING_TAIL_RE, '')
    .replace(STRAY_SIMPLE_READING_TOKEN_RE, '')
    .trimEnd();
}

/**
 * Finds the earliest index where the Simple reading delimiter begins (or returns -1).
 */
export function findSimpleReadingTagIndex(text: string): number {
  if (!text) return -1;
  return text.search(SIMPLE_READING_TAG_DETECT_RE);
}

/**
 * Safely parses a single LLM completion into `{ detailedContent, simpleContent }`.
 * GUARANTEES:
 *  - Never drops the authoritative Detailed consultation.
 *  - Never slices the last paragraph to fake a Simple reading.
 *  - Returns `simpleContent: null, fallbackUsed: true` whenever delimiters are missing,
 *    unclosed, malformed, or produce an empty/too-short companion reading.
 */
export function parseDualReadingOutput(rawText: string): ParsedDualReading {
  const input = typeof rawText === 'string' ? rawText.trim() : '';
  if (!input) {
    return {
      detailedContent: '',
      simpleContent: null,
      parsed: false,
      fallbackUsed: true,
      fallbackReason: 'empty_output',
    };
  }

  const hasStartTag = SIMPLE_READING_TAG_DETECT_RE.test(input);
  const blockMatch = SIMPLE_READING_BLOCK_RE.exec(input);

  if (!blockMatch) {
    const cleaned = stripSimpleReadingBlock(input).trim();
    return {
      detailedContent: cleaned,
      simpleContent: null,
      parsed: false,
      fallbackUsed: true,
      fallbackReason: hasStartTag ? 'malformed_or_unclosed_delimiter' : 'delimiter_missing',
    };
  }

  const candidateSimple = blockMatch[1]
    .replace(STRAY_SIMPLE_READING_TOKEN_RE, '')
    .trim();

  const detailedWithoutBlock = input
    .replace(SIMPLE_READING_BLOCK_RE, '')
    .replace(STRAY_SIMPLE_READING_TAIL_RE, '')
    .replace(STRAY_SIMPLE_READING_TOKEN_RE, '')
    .trim();

  // Safety guard: never allow Detailed to disappear if the model put everything inside the block.
  if (!detailedWithoutBlock) {
    return {
      detailedContent: candidateSimple,
      simpleContent: null,
      parsed: false,
      fallbackUsed: true,
      fallbackReason: 'detailed_missing_outside_delimiter',
    };
  }

  // Reject empty or trivially tiny companion text (avoid fake/stub Simple views).
  if (candidateSimple.length < MIN_SIMPLE_READING_CHARS) {
    return {
      detailedContent: detailedWithoutBlock,
      simpleContent: null,
      parsed: false,
      fallbackUsed: true,
      fallbackReason: 'simple_too_short',
    };
  }

  // Guard against degenerate verbatim duplication.
  if (candidateSimple === detailedWithoutBlock) {
    return {
      detailedContent: detailedWithoutBlock,
      simpleContent: null,
      parsed: false,
      fallbackUsed: true,
      fallbackReason: 'simple_identical_to_detailed',
    };
  }

  return {
    detailedContent: detailedWithoutBlock,
    simpleContent: candidateSimple,
    parsed: true,
    fallbackUsed: false,
    fallbackReason: null,
  };
}

function countApproxWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

function approxTokens(chars: number): number {
  if (chars <= 0) return 0;
  return Math.ceil(chars / 4);
}

/**
 * Estimates incremental output-token cost of the companion Simple reading relative to Detailed.
 * Used strictly for honest telemetry logging — billing weights remain unchanged.
 */
export function estimateDualReadingTelemetry(
  detailedContent: string,
  simpleContent: string | null,
  meta?: { parsed?: boolean; fallbackUsed?: boolean }
): DualReadingTelemetry {
  const detailedChars = detailedContent.length;
  const detailedWords = countApproxWords(detailedContent);
  const detailedApproxTokens = approxTokens(detailedChars);
  const simpleChars = simpleContent ? simpleContent.length : 0;
  const simpleWords = simpleContent ? countApproxWords(simpleContent) : 0;
  const simpleApproxTokens = approxTokens(simpleChars);
  const delimiterOverheadTokens = simpleContent ? 12 : 0;
  const incrementalOutputTokensEstimate = simpleApproxTokens + delimiterOverheadTokens;
  const simpleToDetailedRatio =
    simpleContent && detailedChars > 0
      ? Number((simpleChars / detailedChars).toFixed(3))
      : null;
  const incrementalOutputPct =
    simpleContent && detailedApproxTokens > 0
      ? Number(((incrementalOutputTokensEstimate / detailedApproxTokens) * 100).toFixed(1))
      : null;

  return {
    detailedChars,
    detailedWords,
    detailedApproxTokens,
    simpleChars,
    simpleWords,
    simpleApproxTokens,
    simpleToDetailedRatio,
    delimiterOverheadTokens,
    incrementalOutputTokensEstimate,
    incrementalOutputPct,
    parsed: meta?.parsed ?? Boolean(simpleContent),
    fallbackUsed: meta?.fallbackUsed ?? !simpleContent,
  };
}

/**
 * Pure UI helper resolving what content a message should show for a selected mode.
 * Historical/fallback messages without `simple_content` NEVER fake a Simple reading by slicing prose.
 */
export function resolveDisplayedReading(opts: {
  detailedContent: string;
  simpleContent?: string | null;
  requestedMode: ReadingMode;
}): {
  effectiveMode: ReadingMode;
  text: string;
  hasSimpleReading: boolean;
  showUnavailableNotice: boolean;
} {
  const hasSimpleReading =
    typeof opts.simpleContent === 'string' &&
    opts.simpleContent.trim().length >= MIN_SIMPLE_READING_CHARS;

  if (opts.requestedMode === 'simple') {
    if (hasSimpleReading) {
      return {
        effectiveMode: 'simple',
        text: opts.simpleContent!.trim(),
        hasSimpleReading: true,
        showUnavailableNotice: false,
      };
    }
    return {
      effectiveMode: 'detailed',
      text: opts.detailedContent,
      hasSimpleReading: false,
      showUnavailableNotice: true,
    };
  }

  return {
    effectiveMode: 'detailed',
    text: opts.detailedContent,
    hasSimpleReading,
    showUnavailableNotice: false,
  };
}
