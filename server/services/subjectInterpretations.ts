/**
 * Shared service for CosmicCouncil's "What it means" persistent inline interpretations.
 *
 * Reuses:
 *  - `server/services/adaptiveCiConsultation.ts` (`buildAdaptiveCiSystemPrompt`, `resolveMasterPromptFromDb`)
 *  - `server/services/platformSettings.ts` (`getSubjectInterpretationConfig`, `getChatbotConfig`)
 *  - `server/services/chartIntelligenceSnapshotStore.ts` (`loadNatalMarkdownSelectively`, `loadTemporalSnapshotColumns`)
 *  - `server/services/chatTranslation.ts` (`translateChatMessageContent`)
 *  - `server/services/openrouter.ts` (`createOpenRouterCompletion`, `getConsultationModelAsync`)
 *  - `server/lib/backgroundTask.ts` (`scheduleBackgroundTask`)
 *  - Atomic PostgreSQL RPCs from `draft_059_subject_interpretations.sql`
 */

import crypto from 'node:crypto';
import {
  NATAL_TEMPORAL_INTERVAL_SENTINEL,
  isDateInsideHalfOpenInterval,
  normalizeDashaIsoDate,
  parseDashaPeriodIdentity,
  resolveInterpretationLanguage,
  validateCanonicalSubjectIdentity,
  type DashaPeriodSubjectIdentity,
  type SubjectInterpretationAdminConfig,
  type SubjectInterpretationFormat,
  type SubjectInterpretationScope,
  type SubjectInterpretationStatus,
} from '../../lib/subjectInterpretationKey';
import { resolveLanguageMeta } from '../../lib/languageCatalog';
import { scheduleBackgroundTask } from '../lib/backgroundTask';
import { logger } from '../lib/logger';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  buildAdaptiveCiSystemPrompt,
  resolveMasterPromptFromDb,
  type ResolvedMasterPromptRecord,
} from './adaptiveCiConsultation';
import { translateChatMessageContent } from './chatTranslation';
import {
  loadNatalMarkdownSelectively,
  loadTemporalSnapshotColumns,
} from './chartIntelligenceSnapshotStore';
import {
  createOpenRouterCompletion,
  getConsultationModelAsync,
  type OpenRouterReasoningEffort,
} from './openrouter';
import {
  getChatbotConfig,
  getSubjectInterpretationConfig,
  sanitizeAdaptiveCiConfig,
} from './platformSettings';
import type { ConsultationProfileRecord } from './directCiConsultation';

const STATUS_COLUMNS = [
  'id',
  'user_id',
  'profile_id',
  'chart_version',
  'tradition',
  'conventions_hash',
  'canonical_subject_key',
  'scope',
  'temporal_interval_key',
  'subject_label',
  'status',
  'revision',
  'credits_charged',
  'is_admin_test_run',
  'original_language',
  'output_format',
  'temporal_start',
  'temporal_end_excl',
  'life_context_hash',
  'life_context_captured_at',
  'error_code',
  'error_message_safe',
  'refunded_at',
  'created_at',
  'updated_at',
  'completed_at',
].join(', ');

const DETAIL_COLUMNS = [
  STATUS_COLUMNS,
  'subject_summary',
  'content_markdown',
  'model_used',
  'reasoning_effort',
  'master_prompt_slug',
  'master_prompt_version',
  'master_prompt_hash',
  'modifier_versions_json',
  'verification_status',
].join(', ');

const DEFAULT_LEASE_TTL_SEC = 180;
const TRANSLATION_LEASE_TTL_SEC = 90;

export class SubjectInterpretationHttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, message: string, code = 'INTERPRETATION_ERROR') {
    super(message);
    this.name = 'SubjectInterpretationHttpError';
    this.status = status;
    this.code = code;
  }
}

export interface ModifierProvenanceRecord {
  role: 'master_prompt' | 'general_cartridge' | 'natal_modifier' | 'temporal_modifier';
  slug: string | null;
  version: string | number | null;
  contentHash: string | null;
  source: string;
}

export interface VerificationResult {
  passed: boolean;
  notes: string[];
}

export interface SubjectInterpretationRecord {
  id: string;
  user_id: string;
  profile_id: string;
  chart_version: string;
  tradition: string;
  conventions_hash: string;
  canonical_subject_key: string;
  scope: SubjectInterpretationScope;
  temporal_interval_key: string;
  subject_label: string | null;
  subject_summary?: string | null;
  status: SubjectInterpretationStatus;
  revision: number;
  credits_charged: number;
  is_admin_test_run: boolean;
  original_language: string;
  output_format: SubjectInterpretationFormat;
  temporal_start: string | null;
  temporal_end_excl: string | null;
  life_context_hash: string | null;
  life_context_captured_at: string | null;
  error_code: string | null;
  error_message_safe: string | null;
  refunded_at: string | null;
  content_markdown?: string | null;
  applicability_mismatch?: boolean;
  applicability_reason?: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function computeLifeContextHash(lc: unknown): string | null {
  if (!lc || typeof lc !== 'object') return null;
  try {
    const serialized = JSON.stringify(lc);
    if (!serialized || serialized === '{}') return null;
    return sha256Hex(serialized);
  } catch {
    return null;
  }
}

export function extractDashaYearDays(chartData: unknown): string {
  if (!chartData || typeof chartData !== 'object') return '365.2425';
  const root = chartData as {
    meta?: { dashaYearDays?: number | string; dashaYearLength?: number | string };
    vimshottari?: {
      yearDays?: number | string;
      yearLengthDays?: number | string;
      dashaYearConventionDays?: number | string;
    };
  };
  const candidates = [
    root.vimshottari?.yearDays,
    root.vimshottari?.yearLengthDays,
    root.vimshottari?.dashaYearConventionDays,
    root.meta?.dashaYearDays,
    root.meta?.dashaYearLength,
  ];
  for (const c of candidates) {
    if (c !== null && c !== undefined && String(c).trim()) {
      const n = Number(c);
      if (Number.isFinite(n) && n >= 300 && n <= 400) return String(n);
    }
  }
  return '365.2425';
}

/**
 * Computes a deterministic conventions hash from profile chart metadata so ayanamsa,
 * node type, or dasha year-length changes cleanly isolate applicability without mutating old records.
 */
export function computeConventionsHash(params: {
  tradition?: string | null;
  ayanamsha?: string | null;
  nodeType?: string | null;
  dashaYearDays?: number | string | null;
  houseSystem?: string | null;
}): string {
  const canonical = [
    String(params.tradition || 'vedic').trim().toLowerCase(),
    String(params.ayanamsha || 'lahiri').trim().toLowerCase(),
    String(params.nodeType || 'true').trim().toLowerCase(),
    String(params.dashaYearDays ?? '365.2425').trim(),
    String(params.houseSystem || 'whole_sign').trim().toLowerCase(),
  ].join('|');
  return sha256Hex(canonical).slice(0, 24);
}

/**
 * Pure helper selecting the safest `targetDateIso` inside a Dasha period's half-open `[start, end)` window.
 */
export function resolveDashaSnapshotTargetDate(params: {
  dashaIdentity: DashaPeriodSubjectIdentity;
  requestedTargetDateIso?: string | null;
}): { snapshotDateIso: string; requestedInsideWindow: boolean } {
  const requested = normalizeDashaIsoDate(params.requestedTargetDateIso);
  if (
    requested &&
    isDateInsideHalfOpenInterval(
      requested,
      params.dashaIdentity.startIsoDate,
      params.dashaIdentity.endExclIsoDate
    )
  ) {
    return { snapshotDateIso: requested, requestedInsideWindow: true };
  }
  return {
    snapshotDateIso: params.dashaIdentity.startIsoDate,
    requestedInsideWindow: false,
  };
}

/**
 * Pure helper building structured subject mandate text for `scope: 'dasha'` chapters.
 */
export function buildDashaPeriodMandateText(params: {
  dashaIdentity: DashaPeriodSubjectIdentity;
  subjectLabel: string | null;
  subjectSummary: string | null;
  snapshotDateIso: string;
  hasTemporalSnapshot: boolean;
  dashaYearDays: string;
}): string {
  const { dashaIdentity } = params;
  const lines = [
    `Canonical Subject Key: ${dashaIdentity.canonicalSubjectKey}`,
    'Scope: dasha',
    `Dasha Hierarchy Level: ${dashaIdentity.levelLabel} (${dashaIdentity.level.toUpperCase()})`,
    `Active Lords: ${dashaIdentity.lordsDisplay}`,
    `Temporal Interval Key: ${dashaIdentity.temporalIntervalKey}`,
    `Exact Period Window (half-open [start, end)): [${dashaIdentity.startIsoDate}, ${dashaIdentity.endExclIsoDate}) UTC`,
    `Active Dasha Year-Length Convention: ${params.dashaYearDays} days/year`,
    params.subjectLabel ? `Label: ${params.subjectLabel}` : `Label: ${dashaIdentity.subjectLabel}`,
    params.subjectSummary ? `Context: ${params.subjectSummary}` : '',
    params.hasTemporalSnapshot
      ? `Temporal CI/TI Evidence Status: Loaded for date ${params.snapshotDateIso} inside [${dashaIdentity.startIsoDate}, ${dashaIdentity.endExclIsoDate}).`
      : `Temporal CI/TI Evidence Status: UNAVAILABLE for ${params.snapshotDateIso} within [${dashaIdentity.startIsoDate}, ${dashaIdentity.endExclIsoDate}). Anchor interpretation strictly on the selected Vimshottari period lords against verified natal Micro CI promise; do NOT invent or guess missing temporal slices, sub-period transit hits, or daily predictions.`,
    'Period Interpretation Rule: Interpret what this selected MD / MD–AD / MD–AD–PD chapter activates against natal promise (lordships, dignity, dispositors, aspects, yogas, and D9 reinforcement/tension). Do NOT collapse into daily horoscope prose or speculate beyond verified evidence.',
  ];
  return lines.filter(Boolean).join('\n');
}

/**
 * Pure helper building deterministic `modifier_versions_json` entries recording
 * Master Prompt, General Cartridge, Birth Chart Modifier, and (for temporal scopes)
 * Temporal Modifier (`aci_temporal`) versions and content hashes.
 */
export function buildInterpretationProvenanceModifiers(params: {
  masterPrompt: ResolvedMasterPromptRecord | null;
  generalCartridge: ResolvedMasterPromptRecord | null;
  natalModifier: ResolvedMasterPromptRecord | null;
  temporalModifier: ResolvedMasterPromptRecord | null;
  includeTemporal: boolean;
}): ModifierProvenanceRecord[] {
  const out: ModifierProvenanceRecord[] = [];
  const mp = toProvenance('master_prompt', params.masterPrompt);
  const gc = toProvenance('general_cartridge', params.generalCartridge);
  const nm = toProvenance('natal_modifier', params.natalModifier);
  if (mp) out.push(mp);
  if (gc) out.push(gc);
  if (nm) out.push(nm);
  if (params.includeTemporal) {
    const tm = toProvenance('temporal_modifier', params.temporalModifier);
    if (tm) out.push(tm);
  }
  return out;
}

const ZODIAC_SIGNS_CANONICAL = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

const ZODIAC_SIGN_SET = new Map<string, string>(
  ZODIAC_SIGNS_CANONICAL.map((s) => [s.toLowerCase(), s])
);

const SIGN_LORDS_BY_INDEX = [
  'Mars',
  'Venus',
  'Mercury',
  'Moon',
  'Sun',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Saturn',
  'Jupiter',
] as const;

const CLASSICAL_EXALTATION_SIGN: Record<string, string> = {
  Sun: 'Aries',
  Moon: 'Taurus',
  Mars: 'Capricorn',
  Mercury: 'Virgo',
  Jupiter: 'Cancer',
  Venus: 'Pisces',
  Saturn: 'Libra',
};

const CLASSICAL_DEBILITATION_SIGN: Record<string, string> = {
  Sun: 'Libra',
  Moon: 'Scorpio',
  Mars: 'Cancer',
  Mercury: 'Pisces',
  Jupiter: 'Capricorn',
  Venus: 'Virgo',
  Saturn: 'Aries',
};

const PLANET_NAME_MAP = new Map<string, string>([
  ['sun', 'Sun'],
  ['moon', 'Moon'],
  ['mars', 'Mars'],
  ['mercury', 'Mercury'],
  ['jupiter', 'Jupiter'],
  ['venus', 'Venus'],
  ['saturn', 'Saturn'],
  ['rahu', 'Rahu'],
  ['ketu', 'Ketu'],
  ['ascendant', 'Ascendant'],
]);

const CLASSICAL_SEVEN_PLANETS = new Set([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
]);

const SIGN_REGEX_GROUP = ZODIAC_SIGNS_CANONICAL.join('|');
const PLANET_REGEX_GROUP = 'Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu|Ascendant';

// Skip clauses referencing non-D1 vargas, alternate lagnas, transits, conditionals, or negations
const NON_D1_OR_HYPOTHETICAL_CLAUSE_RE =
  /\b(?:d-?(?:[2-9]|[1-5]\d|60)|navam[sś]a|dasam[sś]a|dasham[sś]a|drekkana|saptam[sś]a|dwadasam[sś]a|chaturtham[sś]a|varga|bhava\s+chalit|chalit|kp\b|placidus|moon\s+chart|chandra\s+lagna|sun\s+chart|surya\s+lagna|arudha|karakam[sś]a|transit(?:s|ing)?|gochara|if\b|were\b|would\b|hypothetically|imagine|contrary\s+to|rather\s+than|instead\s+of|not\s+(?:in|placed|posited|exalted|debilitated|lord|ruler)|never\s+in|neither)\b/i;

const PLANET_IN_SIGN_RE = new RegExp(
  `\\b(${PLANET_REGEX_GROUP})\\s+(?:(?:is|sits|stands|falls|resides|placed|posited)\\s+){0,3}in\\s+(?:the\\s+sign\\s+of\\s+|sign\\s+)?(${SIGN_REGEX_GROUP})\\b`,
  'gi'
);

const PLANET_IN_HOUSE_RE = new RegExp(
  `\\b(${PLANET_REGEX_GROUP})\\s+(?:(?:is|sits|stands|falls|resides|occupies|occupying|placed|posited)\\s+){0,3}(?:in\\s+)?(?:the\\s+)?(?:(1[0-2]|[1-9])(?:st|nd|rd|th)\\s+house|house\\s+(1[0-2]|[1-9]))\\b`,
  'gi'
);

const PLANET_LORDSHIP_RE = new RegExp(
  `\\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn)\\s+(?:(?:as|is|being|acts\\s+as)\\s+)?(?:the\\s+)?(?:(1[0-2]|[1-9])(?:st|nd|rd|th)[\\s-]*(?:house\\s+)?lord|lord\\s+of\\s+(?:the\\s+)?(1[0-2]|[1-9])(?:st|nd|rd|th)\\s+house|rules\\s+(?:the\\s+)?(1[0-2]|[1-9])(?:st|nd|rd|th)\\s+house)\\b`,
  'gi'
);

const PLANET_DIGNITY_SIGN_RE = new RegExp(
  `\\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn)\\s+(?:is\\s+|being\\s+)?(exalted|debilitated)\\s+in\\s+(?:the\\s+sign\\s+of\\s+|sign\\s+)?(${SIGN_REGEX_GROUP})\\b`,
  'gi'
);

export interface ExpectedChartFacts {
  placements: Record<string, { sign: string; signIndex: number; house: number }>;
  lordships: Record<string, number[]>;
}

/**
 * Pure helper extracting canonical D1 whole-sign planet placements and lordships
 * from `profiles.chart_json` for deterministic post-generation verification.
 */
export function extractExpectedChartFacts(chartData: unknown): ExpectedChartFacts | null {
  if (!chartData || typeof chartData !== 'object') return null;
  const rawPlanets = (chartData as { planets?: unknown }).planets;
  if (!Array.isArray(rawPlanets) || rawPlanets.length === 0) return null;

  const placements: Record<string, { sign: string; signIndex: number; house: number }> = {};
  let ascSignIndex: number | null = null;

  for (const item of rawPlanets) {
    if (!item || typeof item !== 'object') continue;
    const p = item as {
      name?: unknown;
      sign?: unknown;
      signIndex?: unknown;
      house?: unknown;
    };
    const canonicalName =
      typeof p.name === 'string' ? PLANET_NAME_MAP.get(p.name.trim().toLowerCase()) : undefined;
    if (!canonicalName) continue;

    let signIndex: number | null = null;
    if (typeof p.signIndex === 'number' && Number.isInteger(p.signIndex) && p.signIndex >= 0 && p.signIndex <= 11) {
      signIndex = p.signIndex;
    } else if (typeof p.sign === 'string') {
      const idx = ZODIAC_SIGNS_CANONICAL.findIndex(
        (s) => s.toLowerCase() === p.sign!.toString().trim().toLowerCase()
      );
      if (idx >= 0) signIndex = idx;
    }
    if (signIndex === null) continue;

    const sign = ZODIAC_SIGNS_CANONICAL[signIndex];
    const house =
      typeof p.house === 'number' && Number.isInteger(p.house) && p.house >= 1 && p.house <= 12
        ? p.house
        : null;

    if (canonicalName === 'Ascendant') {
      ascSignIndex = signIndex;
    }
    if (house !== null) {
      placements[canonicalName] = { sign, signIndex, house };
    }
  }

  // Recompute missing houses from whole-sign Ascendant if needed
  if (ascSignIndex !== null) {
    for (const item of rawPlanets) {
      if (!item || typeof item !== 'object') continue;
      const p = item as { name?: unknown; sign?: unknown; signIndex?: unknown };
      const canonicalName =
        typeof p.name === 'string' ? PLANET_NAME_MAP.get(p.name.trim().toLowerCase()) : undefined;
      if (!canonicalName || placements[canonicalName]) continue;
      let signIndex: number | null = null;
      if (typeof p.signIndex === 'number' && Number.isInteger(p.signIndex) && p.signIndex >= 0 && p.signIndex <= 11) {
        signIndex = p.signIndex;
      } else if (typeof p.sign === 'string') {
        const idx = ZODIAC_SIGNS_CANONICAL.findIndex(
          (s) => s.toLowerCase() === p.sign!.toString().trim().toLowerCase()
        );
        if (idx >= 0) signIndex = idx;
      }
      if (signIndex !== null) {
        const house = ((signIndex - ascSignIndex + 12) % 12) + 1;
        placements[canonicalName] = { sign: ZODIAC_SIGNS_CANONICAL[signIndex], signIndex, house };
      }
    }
  }

  if (Object.keys(placements).length === 0) return null;

  const lordships: Record<string, number[]> = {};
  if (ascSignIndex !== null) {
    for (let house = 1; house <= 12; house += 1) {
      const signIndex = (ascSignIndex + house - 1) % 12;
      const lord = SIGN_LORDS_BY_INDEX[signIndex];
      if (!lordships[lord]) lordships[lord] = [];
      lordships[lord].push(house);
    }
  }

  return { placements, lordships };
}

/**
 * Normalizes a language slug or display name (e.g. 'English', 'en', 'english')
 * to a canonical lowercase slug for reliable equality checks.
 */
export function normalizeLanguageSlug(value: string | null | undefined): string {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  const meta = resolveLanguageMeta(trimmed);
  return (meta?.slug || trimmed).trim().toLowerCase();
}

/**
 * Validates and normalizes an optional ISO/date timestamp string before passing it to SQL RPCs.
 * Returns `null` when empty, or `{ ok: false }` when malformed.
 */
export function normalizeOptionalIsoTimestamp(
  raw: string | null | undefined
): { ok: true; value: string | null } | { ok: false; error: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { ok: true, value: null };
  if (!/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(trimmed)) {
    return { ok: false, error: 'Timestamp must be a valid ISO-8601 date or timestamp.' };
  }
  const normalized = trimmed.includes(' ') ? trimmed.replace(' ', 'T') : trimmed;
  const parseTarget = /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? `${normalized}T00:00:00.000Z` : normalized;
  const ms = Date.parse(parseTarget);
  if (!Number.isFinite(ms)) {
    return { ok: false, error: 'Timestamp is out of range or invalid.' };
  }
  // Verify calendar date round-trip for pure YYYY-MM-DD inputs (rejects e.g. 2026-02-30)
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const dt = new Date(ms);
    if (dt.toISOString().slice(0, 10) !== trimmed) {
      return { ok: false, error: 'Calendar date does not exist.' };
    }
  }
  return { ok: true, value: new Date(ms).toISOString() };
}

/**
 * Deterministic pre-persistence factual & epistemic safety gate.
 * Catches fabricated probabilities, composite scores, fatalism/fear-mongering,
 * dual-reading tag leaks, Rahu/Ketu Shadbala numeric fabrication, and explicit
 * D1 sign/house/lordship/exaltation/debilitation contradictions before marking `ready`.
 */
export function verifySubjectInterpretationContent(params: {
  contentMarkdown: string;
  scope: SubjectInterpretationScope;
  canonicalSubjectKey: string;
  chartFacts?: ExpectedChartFacts | null;
}): VerificationResult {
  const text = String(params.contentMarkdown || '').trim();
  const notes: string[] = [];

  if (text.length < 80) {
    return { passed: false, notes: ['Generated interpretation is too short (< 80 chars).'] };
  }

  // Block leaked Chat/Dual-reading tags
  if (/<<<\s*(?:END_)?(?:SIMPLE_READING|TECH_BREAKDOWN|SUGGESTIONS_JSON|REFERRAL)/i.test(text)) {
    notes.push('Output leaked internal structural delimiter tags.');
    return { passed: false, notes };
  }

  // Block fabricated event probabilities / percentages
  if (
    /\b(?:probability|chance|likelihood|odds)\b[^.\n]{0,35}\b\d{1,3}\s*%/i.test(
      text
    )
  ) {
    notes.push('Output contained a fabricated event probability percentage.');
    return { passed: false, notes };
  }

  // Block fabricated composite scores
  if (/\b(?:composite|overall|total)\s+(?:score|rating)\s*[:=]?\s*\d+(?:\.\d+)?\s*(?:\/\s*(?:10|100)|%)/i.test(text)) {
    notes.push('Output contained a fabricated composite scalar score.');
    return { passed: false, notes };
  }

  // Block extreme fatalism / fear-mongering / ritual upsells
  if (
    /\b(?:guaranteed\s+(?:death|divorce|ruin|disaster)|inevitable\s+(?:death|doom|catastrophe)|buy\s+(?:this|a)\s+gemstone|mandatory\s+(?:puja|havan|ritual))\b/i.test(
      text
    )
  ) {
    notes.push('Output violated non-fatalism or anti-upsell safety invariants.');
    return { passed: false, notes };
  }

  // Rahu/Ketu isolation check for classical 7-planet Shadbala scores
  if (
    /(?:rahu|ketu)[^!\n]{0,80}\bshadbala(?:\s+(?:score|value|is|of|at|equals?)|[:=])*\s*\d+(?:\.\d+)?\s*(?:rupas?|virupas?|shashtiamsas?)/i.test(
      text
    )
  ) {
    notes.push('Output attributed a numeric classical Shadbala score to Rahu or Ketu.');
    return { passed: false, notes };
  }

  // Deterministic classical & D1 chart-fact contradiction checks (skip non-D1/hypothetical clauses)
  const clauses = text.split(/[.!?;:\n]+/);
  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    if (!clause || NON_D1_OR_HYPOTHETICAL_CLAUSE_RE.test(clause)) continue;

    // 1. Classical exaltation/debilitation sign contradictions (always valid regardless of chartFacts)
    PLANET_DIGNITY_SIGN_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = PLANET_DIGNITY_SIGN_RE.exec(clause)) !== null) {
      const planet = PLANET_NAME_MAP.get(m[1].toLowerCase());
      const dignity = m[2].toLowerCase();
      const claimedSign = ZODIAC_SIGN_SET.get(m[3].toLowerCase());
      if (!planet || !claimedSign || !CLASSICAL_SEVEN_PLANETS.has(planet)) continue;
      const expected =
        dignity === 'exalted'
          ? CLASSICAL_EXALTATION_SIGN[planet]
          : CLASSICAL_DEBILITATION_SIGN[planet];
      if (expected && expected !== claimedSign) {
        notes.push(
          `Classical dignity mismatch: ${planet} is ${dignity} in ${expected}, not ${claimedSign}.`
        );
        return { passed: false, notes };
      }
    }

    if (!params.chartFacts) continue;

    // 2. D1 planet-in-sign contradiction
    PLANET_IN_SIGN_RE.lastIndex = 0;
    while ((m = PLANET_IN_SIGN_RE.exec(clause)) !== null) {
      const planet = PLANET_NAME_MAP.get(m[1].toLowerCase());
      const claimedSign = ZODIAC_SIGN_SET.get(m[2].toLowerCase());
      if (!planet || !claimedSign) continue;
      const expected = params.chartFacts.placements[planet];
      if (expected && expected.sign !== claimedSign) {
        notes.push(
          `D1 sign mismatch: ${planet} is in ${expected.sign}, output claimed ${claimedSign}.`
        );
        return { passed: false, notes };
      }
    }

    // 3. D1 planet-in-house contradiction
    PLANET_IN_HOUSE_RE.lastIndex = 0;
    while ((m = PLANET_IN_HOUSE_RE.exec(clause)) !== null) {
      const planet = PLANET_NAME_MAP.get(m[1].toLowerCase());
      const houseNum = Number(m[2] || m[3]);
      if (!planet || !Number.isInteger(houseNum) || houseNum < 1 || houseNum > 12) continue;
      const expected = params.chartFacts.placements[planet];
      if (expected && expected.house !== houseNum) {
        notes.push(
          `D1 house mismatch: ${planet} is in house ${expected.house}, output claimed house ${houseNum}.`
        );
        return { passed: false, notes };
      }
    }

    // 4. D1 classical lordship contradiction
    if (!/\b(?:co-?lord|co-?ruler|dispositor|star\s+lord|sub\s+lord|nakshatra\s+lord)\b/i.test(clause)) {
      PLANET_LORDSHIP_RE.lastIndex = 0;
      while ((m = PLANET_LORDSHIP_RE.exec(clause)) !== null) {
        const planet = PLANET_NAME_MAP.get(m[1].toLowerCase());
        const claimedHouse = Number(m[2] || m[3] || m[4]);
        if (!planet || !Number.isInteger(claimedHouse) || claimedHouse < 1 || claimedHouse > 12) continue;
        const ruled = params.chartFacts.lordships[planet];
        if (ruled && ruled.length > 0 && !ruled.includes(claimedHouse)) {
          notes.push(
            `D1 lordship mismatch: ${planet} rules house(s) ${ruled.join(', ')}, output claimed house ${claimedHouse}.`
          );
          return { passed: false, notes };
        }
      }
    }
  }

  // Flag conversational follow-up endings softly (do not fail hard if otherwise solid)
  if (/\?\s*$/.test(text) && /\b(?:would you like|shall we|want me to|let me know)\b/i.test(text.slice(-180))) {
    notes.push('Trailing conversational prompt detected (soft note).');
  }

  return { passed: true, notes };
}

/**
 * Strips any accidental trailing conversational opener/fence cleanly without altering analytical prose.
 */
function cleanEditorialOutput(raw: string): string {
  return String(raw || '')
    .replace(/^```(?:markdown|md)?\s*\n/i, '')
    .replace(/\n```\s*$/, '')
    .trim();
}

function emptyPromptRecord(slug: string, reason: string): ResolvedMasterPromptRecord {
  return {
    status: 'missing',
    slug,
    category: 'master_prompts',
    displayName: slug,
    version: null,
    updatedAt: null,
    modelId: null,
    promptBody: null,
    charCount: 0,
    contentHash: null,
    source: 'missing',
    errorMessage: reason,
  };
}

function toProvenance(
  role: ModifierProvenanceRecord['role'],
  rec: ResolvedMasterPromptRecord | null
): ModifierProvenanceRecord | null {
  if (!rec) return null;
  return {
    role,
    slug: rec.slug,
    version: rec.version,
    contentHash: rec.contentHash,
    source: rec.source,
  };
}

async function loadOwnedProfile(userId: string, profileId: string) {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new SubjectInterpretationHttpError(503, 'Database unavailable.', 'DB_UNAVAILABLE');
  }

  const { data: profile, error } = await supabaseAdmin
    .from('profiles')
    .select(
      'id, user_id, name, short_name, birth_date, birth_time, birth_city, birth_state, birth_country, current_city, current_state, current_country, life_context_json, is_activated, updated_at, analytical_updated_at, chart_json'
    )
    .eq('id', profileId)
    .maybeSingle();

  if (error) {
    logger.error('[subjectInterpretations] Failed to load profile', {
      profileId,
      error: error.message,
    });
    throw new SubjectInterpretationHttpError(500, 'Unable to load birth profile.', 'PROFILE_QUERY_FAILED');
  }
  if (!profile) {
    throw new SubjectInterpretationHttpError(404, 'Birth profile not found.', 'PROFILE_NOT_FOUND');
  }
  if (profile.user_id !== userId) {
    throw new SubjectInterpretationHttpError(403, 'Access denied for this birth profile.', 'PROFILE_FORBIDDEN');
  }

  const chartDataRaw = (profile as Record<string, unknown>).chart_json as
    | {
        meta?: { ayanamsha?: string; nodeType?: string; houseSystem?: string };
        vimshottari?: {
          yearDays?: number;
          yearLengthDays?: number;
          dashaYearConventionDays?: number;
        };
        planets?: unknown[];
      }
    | null
    | undefined;
  const meta = chartDataRaw?.meta;

  // Use Migration 038 analytical_updated_at so metadata/life_context edits never falsely invalidate interpretations
  const chartVersion =
    typeof profile.analytical_updated_at === 'string' && profile.analytical_updated_at.trim()
      ? profile.analytical_updated_at.trim()
      : typeof profile.updated_at === 'string' && profile.updated_at.trim()
        ? profile.updated_at.trim()
        : 'v1';

  const dashaYearDays = extractDashaYearDays(chartDataRaw);

  const conventionsHash = computeConventionsHash({
    tradition: 'vedic',
    ayanamsha: meta?.ayanamsha || 'lahiri',
    nodeType: meta?.nodeType || 'true',
    dashaYearDays,
    houseSystem: meta?.houseSystem || 'whole_sign',
  });

  const chartFacts = extractExpectedChartFacts(chartDataRaw);

  return {
    profile: profile as ConsultationProfileRecord & {
      id: string;
      user_id: string;
      updated_at?: string | null;
      analytical_updated_at?: string | null;
      is_activated?: boolean | null;
    },
    chartVersion,
    conventionsHash,
    dashaYearDays,
    chartFacts,
  };
}

export async function getInterpretationAccessPolicy(params: {
  isAdmin: boolean;
  config?: SubjectInterpretationAdminConfig;
}): Promise<{
  allowed: boolean;
  isAdminTestRun: boolean;
  effectiveCreditCost: number;
  reason?: string;
  config: SubjectInterpretationAdminConfig;
}> {
  const config = params.config ?? (await getSubjectInterpretationConfig());
  if (!config.enabled) {
    if (params.isAdmin && config.admin_only_testing) {
      return {
        allowed: true,
        isAdminTestRun: true,
        effectiveCreditCost: 0,
        config,
      };
    }
    return {
      allowed: false,
      isAdminTestRun: false,
      effectiveCreditCost: 0,
      reason: 'What it means is currently disabled.',
      config,
    };
  }

  if (config.admin_only_testing) {
    if (!params.isAdmin) {
      return {
        allowed: false,
        isAdminTestRun: false,
        effectiveCreditCost: 0,
        reason: 'What it means is currently in internal testing.',
        config,
      };
    }
    return {
      allowed: true,
      isAdminTestRun: true,
      effectiveCreditCost: 0,
      config,
    };
  }

  if (!(config.credit_cost > 0)) {
    return {
      allowed: false,
      isAdminTestRun: false,
      effectiveCreditCost: 0,
      reason: 'What it means pricing is not yet configured.',
      config,
    };
  }

  return {
    allowed: true,
    isAdminTestRun: false,
    effectiveCreditCost: config.credit_cost,
    config,
  };
}

export async function getInterpretationsStatusBatch(params: {
  userId: string;
  profileId: string;
  isAdmin: boolean;
  keys: Array<{
    canonicalSubjectKey: string;
    scope?: string;
    temporalIntervalKey?: string | null;
  }>;
}): Promise<{
  policy: {
    allowed: boolean;
    isAdminTestRun: boolean;
    creditCost: number;
    enabled: boolean;
    adminOnlyTesting: boolean;
  };
  chartVersion: string;
  conventionsHash: string;
  items: Record<string, SubjectInterpretationRecord>;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new SubjectInterpretationHttpError(503, 'Database unavailable.', 'DB_UNAVAILABLE');
  }

  const [{ chartVersion, conventionsHash }, access] = await Promise.all([
    loadOwnedProfile(params.userId, params.profileId),
    getInterpretationAccessPolicy({ isAdmin: params.isAdmin }),
  ]);

  const normalizedKeys = params.keys
    .slice(0, 60)
    .map((k) =>
      validateCanonicalSubjectIdentity({
        canonicalSubjectKey: k.canonicalSubjectKey,
        scope: k.scope || 'natal',
        temporalIntervalKey: k.temporalIntervalKey || NATAL_TEMPORAL_INTERVAL_SENTINEL,
      })
    )
    .filter((r) => r.ok && r.identity)
    .map((r) => r.identity!);

  const items: Record<string, SubjectInterpretationRecord> = {};
  if (normalizedKeys.length === 0) {
    return {
      policy: {
        allowed: access.allowed,
        isAdminTestRun: access.isAdminTestRun,
        creditCost: access.effectiveCreditCost,
        enabled: access.config.enabled,
        adminOnlyTesting: access.config.admin_only_testing,
      },
      chartVersion,
      conventionsHash,
      items,
    };
  }

  const subjectKeys = Array.from(new Set(normalizedKeys.map((k) => k.canonicalSubjectKey)));
  const { data: rows, error } = await supabaseAdmin
    .from('subject_interpretations')
    .select(STATUS_COLUMNS)
    .eq('user_id', params.userId)
    .eq('profile_id', params.profileId)
    .in('canonical_subject_key', subjectKeys)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new SubjectInterpretationHttpError(500, 'Failed to load interpretation statuses.', 'STATUS_QUERY_FAILED');
  }

  const lookupSet = new Set(
    normalizedKeys.map((k) => `${k.scope}|${k.canonicalSubjectKey}|${k.temporalIntervalKey}`)
  );

  for (const raw of (rows || []) as unknown as SubjectInterpretationRecord[]) {
    const mapKey = `${raw.scope}|${raw.canonical_subject_key}|${raw.temporal_interval_key}`;
    if (!lookupSet.has(mapKey)) continue;
    const isMismatch =
      raw.chart_version !== chartVersion || raw.conventions_hash !== conventionsHash;

    // Prefer current-version match over historical mismatch; never hide old paid readings
    const prev = items[mapKey];
    if (prev && !prev.applicability_mismatch && isMismatch) continue;
    items[mapKey] = {
      ...raw,
      applicability_mismatch: isMismatch,
      applicability_reason: isMismatch
        ? raw.chart_version !== chartVersion
          ? 'Generated for an earlier version of this birth chart.'
          : 'Generated under different astrological calculation conventions.'
        : null,
    };
  }

  return {
    policy: {
      allowed: access.allowed,
      isAdminTestRun: access.isAdminTestRun,
      creditCost: access.effectiveCreditCost,
      enabled: access.config.enabled,
      adminOnlyTesting: access.config.admin_only_testing,
    },
    chartVersion,
    conventionsHash,
    items,
  };
}

export async function getInterpretationById(params: {
  userId: string;
  interpretationId: string;
  requestedLanguage?: string | null;
}) {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new SubjectInterpretationHttpError(503, 'Database unavailable.', 'DB_UNAVAILABLE');
  }

  const { data: row, error } = await supabaseAdmin
    .from('subject_interpretations')
    .select(DETAIL_COLUMNS)
    .eq('id', params.interpretationId)
    .maybeSingle();

  if (error || !row) {
    throw new SubjectInterpretationHttpError(404, 'Interpretation not found.', 'NOT_FOUND');
  }
  const rec = row as unknown as SubjectInterpretationRecord;
  if (rec.user_id !== params.userId) {
    throw new SubjectInterpretationHttpError(403, 'Access denied.', 'INTERPRETATION_FORBIDDEN');
  }

  const { data: trRows } = await supabaseAdmin
    .from('subject_interpretation_translations')
    .select('language_slug, status, dir, translated_markdown, updated_at')
    .eq('interpretation_id', rec.id)
    .eq('revision', rec.revision)
    .order('language_slug', { ascending: true });

  const cachedLanguages = (trRows || [])
    .filter((t) => t.status === 'ready')
    .map((t) => String(t.language_slug));

  const targetLangSlug = normalizeLanguageSlug(params.requestedLanguage);
  const originalLangSlug = normalizeLanguageSlug(rec.original_language);
  let activeContent = rec.content_markdown || null;
  let activeLanguage = rec.original_language;
  let activeDir: 'ltr' | 'rtl' = resolveLanguageMeta(rec.original_language)?.dir || 'ltr';

  if (targetLangSlug && targetLangSlug !== originalLangSlug) {
    const hit = (trRows || []).find(
      (t) =>
        t.status === 'ready' &&
        normalizeLanguageSlug(String(t.language_slug)) === targetLangSlug
    );
    if (hit && hit.translated_markdown) {
      activeContent = String(hit.translated_markdown);
      activeLanguage = String(hit.language_slug);
      activeDir = hit.dir === 'rtl' ? 'rtl' : 'ltr';
    }
  }

  return {
    interpretation: rec,
    activeLanguage,
    activeDir,
    activeContent,
    cachedLanguages: Array.from(new Set([rec.original_language, ...cachedLanguages])),
  };
}

async function runInterpretationGenerationJob(params: {
  interpretationId: string;
  userId: string;
  profile: ConsultationProfileRecord & {
    id: string;
    user_id: string;
    updated_at?: string | null;
    analytical_updated_at?: string | null;
  };
  canonicalSubjectKey: string;
  scope: SubjectInterpretationScope;
  temporalIntervalKey: string;
  subjectLabel: string | null;
  subjectSummary: string | null;
  targetDateIso: string;
  dashaIdentity: DashaPeriodSubjectIdentity | null;
  dashaYearDays: string;
  chartFacts?: ExpectedChartFacts | null;
  originalLanguage: string;
  outputFormat: SubjectInterpretationFormat;
  leaseToken: string;
  attemptCount: number;
  config: SubjectInterpretationAdminConfig;
}): Promise<void> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;
  const startedMs = Date.now();

  try {
    const chatbotCfg = await getChatbotConfig();
    const adaptiveConfig = sanitizeAdaptiveCiConfig(chatbotCfg.adaptive_ci_config);
    const masterSlug = (adaptiveConfig.master_prompt_slug || 'aci_master').trim();
    const generalSlug = (adaptiveConfig.general_cartridge_slug || 'aci_general').trim();
    const natalModSlug = params.config.natal_modifier_slug.trim();
    const temporalModSlug = (
      params.config.temporal_modifier_slug ||
      adaptiveConfig.temporal_modifier_slug ||
      'aci_temporal'
    ).trim();

    const shouldLoadTemporal = params.scope === 'dasha' || params.scope === 'transit';

    // Load Master Prompt + General + pinned Birth Chart Modifier + conditional Temporal Modifier in parallel
    const [masterPrompt, generalCartridge, natalModifier, temporalModifier, natalMdRes, temporalSnap] =
      await Promise.all([
        resolveMasterPromptFromDb(masterSlug),
        resolveMasterPromptFromDb(generalSlug),
        natalModSlug
          ? resolveMasterPromptFromDb(natalModSlug)
          : Promise.resolve(null as ResolvedMasterPromptRecord | null),
        shouldLoadTemporal && temporalModSlug
          ? resolveMasterPromptFromDb(temporalModSlug)
          : Promise.resolve(null as ResolvedMasterPromptRecord | null),
        loadNatalMarkdownSelectively(
          params.profile.id,
          params.userId,
          {
            profileUpdatedAt: params.profile.updated_at ?? null,
            analyticalUpdatedAt: params.profile.analytical_updated_at ?? null,
          },
          'micro'
        ),
        shouldLoadTemporal
          ? loadTemporalSnapshotColumns({
              profileId: params.profile.id,
              userId: params.userId,
              targetDateIso: params.targetDateIso,
              columns: 'temporal_md',
            }).catch(() => null)
          : Promise.resolve(null),
      ]);

    const natalMarkdown = natalMdRes?.markdown?.trim() || '';
    if (!natalMarkdown) {
      throw new Error('Verified natal Chart Intelligence snapshot is unavailable for this profile.');
    }

    const scopeInstruction =
      params.config.scope_instructions?.[params.scope] ||
      params.config.scope_instructions?.natal ||
      '';
    const combinedEditorial = [params.config.shared_editorial_instructions, scopeInstruction]
      .filter(Boolean)
      .join('\n\n');

    const hasTemporalSnapshot = Boolean(
      temporalSnap &&
        typeof (temporalSnap as { temporal_md?: unknown }).temporal_md === 'string' &&
        String((temporalSnap as { temporal_md?: string }).temporal_md).trim()
    );

    const structuredSubjectText =
      params.scope === 'dasha' && params.dashaIdentity
        ? buildDashaPeriodMandateText({
            dashaIdentity: params.dashaIdentity,
            subjectLabel: params.subjectLabel,
            subjectSummary: params.subjectSummary,
            snapshotDateIso: params.targetDateIso,
            hasTemporalSnapshot,
            dashaYearDays: params.dashaYearDays,
          })
        : [
            `Canonical Subject Key: ${params.canonicalSubjectKey}`,
            `Scope: ${params.scope}`,
            params.scope !== 'natal' ? `Temporal Interval Key: ${params.temporalIntervalKey}` : '',
            params.subjectLabel ? `Label: ${params.subjectLabel}` : '',
            params.subjectSummary ? `Context: ${params.subjectSummary}` : '',
          ]
            .filter(Boolean)
            .join('\n');

    const dummyOutputFormat = emptyPromptRecord(
      `wim_${params.outputFormat}`,
      'Handled by subjectInterpretationMandate.'
    );
    const built = buildAdaptiveCiSystemPrompt({
      adaptiveConfig,
      masterPrompt,
      generalCartridge,
      temporalModifier,
      specialistCartridges: natalModifier && natalModifier.promptBody?.trim() ? [natalModifier] : [],
      outputFormatPrompt: dummyOutputFormat,
      outputFormatSource: 'missing',
      natalMarkdown,
      natalBundleHash: natalMdRes?.header.natalCacheIdentityHash ?? null,
      natalBundleVersion: natalMdRes?.header.engineBundleVersion ?? null,
      temporalMarkdown:
        temporalSnap && typeof (temporalSnap as { temporal_md?: unknown }).temporal_md === 'string'
          ? String((temporalSnap as { temporal_md?: string }).temporal_md)
          : null,
      includeTemporalRequested: shouldLoadTemporal,
      profile: params.profile,
      languageSlug: params.originalLanguage,
      outputSlug: params.outputFormat,
      responseLength: 'detailed',
      toneMode: 'technical',
      effectiveFluency: 'intermediate',
      legacyIntent: shouldLoadTemporal ? 'TIMING' : 'NATAL',
      targetDateIso: params.targetDateIso,
      turnCount: 0,
      disableDualReading: true,
      subjectInterpretationMandate: {
        canonicalSubjectKey: params.canonicalSubjectKey,
        scope: params.scope,
        temporalIntervalKey: params.temporalIntervalKey,
        subjectLabel: params.subjectLabel,
        structuredSubjectText,
        editorialDeliveryInstructions: combinedEditorial,
        outputFormat: params.outputFormat,
        targetLengthGuidance: params.config.target_length_guidance,
      },
    });

    const selectedModel =
      params.config.model.trim() || (await getConsultationModelAsync());
    const userPrompt = [
      `Interpret "${params.subjectLabel || params.canonicalSubjectKey}" for this birth chart.`,
      params.subjectSummary ? `Subject details: ${params.subjectSummary}` : '',
      `Write strictly in ${params.originalLanguage}.`,
    ]
      .filter(Boolean)
      .join('\n');

    const completion = await createOpenRouterCompletion({
      model: selectedModel,
      system: built.systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
      temperature: params.config.temperature,
      maxTokens: params.config.max_tokens,
      reasoningEffort: params.config.reasoning_effort as OpenRouterReasoningEffort,
    });

    const cleanedContent = cleanEditorialOutput(completion.text);
    const latencyMs = Date.now() - startedMs;

    const verification =
      params.config.verification_mode === 'off'
        ? { passed: true, notes: ['Verification disabled in Admin config.'] }
        : verifySubjectInterpretationContent({
            contentMarkdown: cleanedContent,
            scope: params.scope,
            canonicalSubjectKey: params.canonicalSubjectKey,
            chartFacts: params.chartFacts ?? null,
          });

    const usage = completion.usage;
    const provenanceModifiers = buildInterpretationProvenanceModifiers({
      masterPrompt,
      generalCartridge,
      natalModifier,
      temporalModifier,
      includeTemporal: shouldLoadTemporal,
    });

    const editorialHash = sha256Hex(
      `${params.outputFormat}|${params.config.target_length_guidance}|${combinedEditorial}`
    );

    if (!verification.passed) {
      // Persist cost telemetry BEFORE refunding atomically so cost data is never lost
      const { error: telemetryErr } = await supabaseAdmin
        .from('subject_interpretations')
        .update({
          model_used: selectedModel,
          reasoning_effort: params.config.reasoning_effort,
          master_prompt_slug: masterPrompt.slug,
          master_prompt_version: masterPrompt.version ? String(masterPrompt.version) : null,
          master_prompt_hash: masterPrompt.contentHash,
          modifier_versions_json: provenanceModifiers,
          editorial_instructions_hash: editorialHash,
          prompt_tokens: completion.tokensIn || usage?.promptTokens || 0,
          completion_tokens: completion.tokensOut || usage?.completionTokens || 0,
          total_tokens: usage?.totalTokens || (completion.tokensIn || 0) + (completion.tokensOut || 0),
          cached_tokens: completion.cachedTokens || usage?.cachedTokens || 0,
          reasoning_tokens: completion.reasoningTokens || usage?.reasoningTokens || 0,
          actual_cost_usd:
            typeof usage?.actualCostUsd === 'number' && Number.isFinite(usage.actualCostUsd)
              ? usage.actualCostUsd
              : null,
          latency_ms: latencyMs,
          verification_status: 'failed',
          verification_notes_json: verification.notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', params.interpretationId)
        .eq('lease_token', params.leaseToken);

      if (telemetryErr) {
        logger.warn('[subjectInterpretations] Failed to persist pre-refund telemetry', {
          interpretationId: params.interpretationId,
          error: telemetryErr.message,
        });
      }

      const { error: refundErr } = await supabaseAdmin.rpc('refund_subject_interpretation_atomic', {
        p_interpretation_id: params.interpretationId,
        p_reason: verification.notes.join(' ').slice(0, 350),
        p_error_code: 'VERIFICATION_FAILED',
        p_expected_lease_token: params.leaseToken,
        p_expected_attempt_count: params.attemptCount,
      });
      if (refundErr) {
        logger.error('[subjectInterpretations] Atomic verification refund RPC failed', {
          interpretationId: params.interpretationId,
          error: refundErr.message,
        });
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const { data: readyRow, error: readyErr } = await supabaseAdmin
      .from('subject_interpretations')
      .update({
        status: 'ready',
        content_markdown: cleanedContent,
        model_used: selectedModel,
        reasoning_effort: params.config.reasoning_effort,
        master_prompt_slug: masterPrompt.slug,
        master_prompt_version: masterPrompt.version ? String(masterPrompt.version) : null,
        master_prompt_hash: masterPrompt.contentHash,
        modifier_versions_json: provenanceModifiers,
        editorial_instructions_hash: editorialHash,
        effective_prompt_config_json: {
          outputFormat: params.outputFormat,
          temperature: params.config.temperature,
          maxTokens: params.config.max_tokens,
          reasoningEffort: params.config.reasoning_effort,
          verificationMode: params.config.verification_mode,
          promptChars: built.totalChars,
          promptApproxTokens: built.totalApproxTokens,
          ...(params.scope === 'dasha' && params.dashaIdentity
            ? {
                temporalWindow: {
                  level: params.dashaIdentity.level,
                  start: params.dashaIdentity.temporalStart,
                  endExcl: params.dashaIdentity.temporalEndExcl,
                  intervalKey: params.dashaIdentity.temporalIntervalKey,
                  dashaYearDays: params.dashaYearDays,
                  snapshotDateUsed: params.targetDateIso,
                  hasTemporalSnapshot,
                },
              }
            : {}),
        },
        prompt_tokens: completion.tokensIn || usage?.promptTokens || 0,
        completion_tokens: completion.tokensOut || usage?.completionTokens || 0,
        total_tokens: usage?.totalTokens || (completion.tokensIn || 0) + (completion.tokensOut || 0),
        cached_tokens: completion.cachedTokens || usage?.cachedTokens || 0,
        reasoning_tokens: completion.reasoningTokens || usage?.reasoningTokens || 0,
        actual_cost_usd:
          typeof usage?.actualCostUsd === 'number' && Number.isFinite(usage.actualCostUsd)
            ? usage.actualCostUsd
            : null,
        latency_ms: latencyMs,
        verification_status: params.config.verification_mode === 'off' ? 'skipped' : 'passed',
        verification_notes_json: verification.notes,
        lease_owner: null,
        lease_token: null,
        lease_expires_at: null,
        error_code: null,
        error_message_safe: null,
        completed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', params.interpretationId)
      .eq('lease_token', params.leaseToken)
      .select('id')
      .maybeSingle();

    if (readyErr) {
      logger.error('[subjectInterpretations] Failed to persist ready interpretation', {
        interpretationId: params.interpretationId,
        error: readyErr.message,
      });
      throw new Error(`Failed to save interpretation: ${readyErr.message}`);
    }
    if (!readyRow) {
      logger.warn('[subjectInterpretations] Lease reclaimed before completion write; skipping refund', {
        interpretationId: params.interpretationId,
      });
    }
  } catch (err) {
    const safeMsg =
      err instanceof Error ? err.message.slice(0, 300) : 'Interpretation generation failed.';
    logger.error('[subjectInterpretations] Generation failed; issuing atomic refund', {
      interpretationId: params.interpretationId,
      error: safeMsg,
    });
    await supabaseAdmin.rpc('refund_subject_interpretation_atomic', {
      p_interpretation_id: params.interpretationId,
      p_reason: safeMsg,
      p_error_code: 'GENERATION_ERROR',
      p_expected_lease_token: params.leaseToken,
      p_expected_attempt_count: params.attemptCount,
    });
  }
}

export async function requestSubjectInterpretationGeneration(params: {
  userId: string;
  userDefaultLanguage?: string | null;
  isAdmin: boolean;
  profileId: string;
  expectedChartVersion?: string | null;
  canonicalSubjectKey: string;
  scope: string;
  temporalIntervalKey?: string | null;
  temporalStart?: string | null;
  temporalEndExcl?: string | null;
  subjectLabel?: string | null;
  subjectSummary?: string | null;
  explicitLanguage?: string | null;
  targetDateIso?: string | null;
}) {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new SubjectInterpretationHttpError(503, 'Database unavailable.', 'DB_UNAVAILABLE');
  }

  const access = await getInterpretationAccessPolicy({ isAdmin: params.isAdmin });
  if (!access.allowed) {
    throw new SubjectInterpretationHttpError(
      403,
      access.reason || 'What it means is not available for your account right now.',
      'FEATURE_DISABLED'
    );
  }

  const validated = validateCanonicalSubjectIdentity({
    canonicalSubjectKey: params.canonicalSubjectKey,
    scope: params.scope,
    temporalIntervalKey: params.temporalIntervalKey,
  });
  if (!validated.ok || !validated.identity) {
    throw new SubjectInterpretationHttpError(
      400,
      validated.error || 'Invalid subject identity.',
      'INVALID_SUBJECT_IDENTITY'
    );
  }

  const dashaIdentity =
    validated.identity.scope === 'dasha'
      ? parseDashaPeriodIdentity(
          validated.identity.canonicalSubjectKey,
          validated.identity.temporalIntervalKey
        )
      : null;

  if (validated.identity.scope === 'dasha' && !dashaIdentity) {
    throw new SubjectInterpretationHttpError(
      400,
      'Invalid Vimshottari Dasha period bounds or lord hierarchy.',
      'INVALID_DASHA_PERIOD_IDENTITY'
    );
  }

  let validatedTemporalStart: string | null = dashaIdentity ? dashaIdentity.temporalStart : null;
  let validatedTemporalEndExcl: string | null = dashaIdentity ? dashaIdentity.temporalEndExcl : null;
  if (!dashaIdentity) {
    const startCheck = normalizeOptionalIsoTimestamp(params.temporalStart);
    if (!startCheck.ok) {
      throw new SubjectInterpretationHttpError(400, startCheck.error, 'INVALID_TIMESTAMP');
    }
    const endCheck = normalizeOptionalIsoTimestamp(params.temporalEndExcl);
    if (!endCheck.ok) {
      throw new SubjectInterpretationHttpError(400, endCheck.error, 'INVALID_TIMESTAMP');
    }
    if (startCheck.value && endCheck.value && Date.parse(startCheck.value) >= Date.parse(endCheck.value)) {
      throw new SubjectInterpretationHttpError(
        400,
        'temporalStart must be earlier than temporalEndExcl.',
        'INVALID_TIMESTAMP'
      );
    }
    validatedTemporalStart = startCheck.value;
    validatedTemporalEndExcl = endCheck.value;
  }

  const { profile, chartVersion, conventionsHash, dashaYearDays, chartFacts } = await loadOwnedProfile(
    params.userId,
    params.profileId
  );

  if (
    params.expectedChartVersion &&
    params.expectedChartVersion.trim() &&
    params.expectedChartVersion.trim() !== chartVersion
  ) {
    throw new SubjectInterpretationHttpError(
      409,
      'This birth chart was updated. Refresh to generate an interpretation for the latest version.',
      'CHART_VERSION_MISMATCH'
    );
  }

  const originalLanguage = resolveInterpretationLanguage({
    explicitLanguage: params.explicitLanguage,
    userDefaultLanguage: params.userDefaultLanguage,
    fallbackLanguage: 'English',
  });

  const leaseToken = crypto.randomUUID();
  const leaseOwner = `node-${process.pid || 0}`;
  const lcHash = computeLifeContextHash(profile.life_context_json);
  const nowIso = new Date().toISOString();

  const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc(
    'acquire_subject_interpretation_atomic',
    {
      p_user_id: params.userId,
      p_profile_id: params.profileId,
      p_chart_version: chartVersion,
      p_tradition: validated.identity.tradition,
      p_conventions_hash: conventionsHash,
      p_canonical_subject_key: validated.identity.canonicalSubjectKey,
      p_scope: validated.identity.scope,
      p_temporal_interval_key: validated.identity.temporalIntervalKey,
      p_credits_to_charge: access.effectiveCreditCost,
      p_is_admin_test_run: access.isAdminTestRun,
      p_original_language: originalLanguage,
      p_output_format: access.config.output_format,
      p_lease_owner: leaseOwner,
      p_lease_token: leaseToken,
      p_lease_ttl_sec: DEFAULT_LEASE_TTL_SEC,
      p_meta: {
        subject_label: params.subjectLabel || dashaIdentity?.subjectLabel || null,
        subject_summary: params.subjectSummary || null,
        temporal_start: validatedTemporalStart,
        temporal_end_excl: validatedTemporalEndExcl,
        life_context_hash: lcHash,
        life_context_captured_at: lcHash ? nowIso : null,
      },
    }
  );

  if (rpcError || !rpcData) {
    throw new SubjectInterpretationHttpError(
      500,
      rpcError?.message || 'Unable to acquire interpretation lease.',
      'ACQUIRE_FAILED'
    );
  }

  const res = rpcData as Record<string, unknown>;
  if (!res.ok) {
    const outcome = String(res.outcome || 'acquire_rejected');
    const statusCode =
      outcome === 'profile_forbidden'
        ? 403
        : outcome === 'insufficient_credits'
          ? 402
          : 400;
    throw new SubjectInterpretationHttpError(
      statusCode,
      String(res.error || 'Could not start interpretation generation.'),
      outcome.toUpperCase()
    );
  }

  if (res.should_generate === true) {
    const interpId = String(res.id);
    const attemptCount = Number(res.attempt_count || 1);
    const targetDateIso = dashaIdentity
      ? resolveDashaSnapshotTargetDate({
          dashaIdentity,
          requestedTargetDateIso: params.targetDateIso,
        }).snapshotDateIso
      : params.targetDateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.targetDateIso)
      ? params.targetDateIso
      : nowIso.slice(0, 10);

    scheduleBackgroundTask(async () => {
      await runInterpretationGenerationJob({
        interpretationId: interpId,
        userId: params.userId,
        profile,
        canonicalSubjectKey: validated.identity!.canonicalSubjectKey,
        scope: validated.identity!.scope,
        temporalIntervalKey: validated.identity!.temporalIntervalKey,
        subjectLabel: params.subjectLabel || dashaIdentity?.subjectLabel || null,
        subjectSummary: params.subjectSummary || null,
        targetDateIso,
        dashaIdentity,
        dashaYearDays,
        chartFacts,
        originalLanguage: String(res.original_language || originalLanguage),
        outputFormat:
          res.output_format === 'structured_dossier' ? 'structured_dossier' : 'narrative',
        leaseToken: String(res.lease_token || leaseToken),
        attemptCount,
        config: access.config,
      });
    });
  }

  return res;
}

/**
 * Zero-credit cached translation reusing `translateChatMessageContent()` with
 * concurrency lock (`acquire_interpretation_translation_lock_atomic`).
 * Never mutates `users.default_language` or regenerates the underlying analysis.
 */
export async function translateSubjectInterpretation(params: {
  userId: string;
  interpretationId: string;
  targetLanguageSlug: string;
}) {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new SubjectInterpretationHttpError(503, 'Database unavailable.', 'DB_UNAVAILABLE');
  }

  const targetMeta = resolveLanguageMeta(params.targetLanguageSlug);
  if (!targetMeta) {
    throw new SubjectInterpretationHttpError(400, 'Unsupported target language.', 'UNSUPPORTED_LANGUAGE');
  }

  const { data: row, error } = await supabaseAdmin
    .from('subject_interpretations')
    .select('id, user_id, revision, status, original_language, content_markdown')
    .eq('id', params.interpretationId)
    .maybeSingle();

  if (error || !row) {
    throw new SubjectInterpretationHttpError(404, 'Interpretation not found.', 'NOT_FOUND');
  }
  if (row.user_id !== params.userId) {
    throw new SubjectInterpretationHttpError(403, 'Access denied.', 'INTERPRETATION_FORBIDDEN');
  }
  if (row.status !== 'ready' || !row.content_markdown) {
    throw new SubjectInterpretationHttpError(
      409,
      'Interpretation is not ready to translate yet.',
      'INTERPRETATION_NOT_READY'
    );
  }

  if (targetMeta.slug.toLowerCase() === normalizeLanguageSlug(row.original_language)) {
    return {
      ok: true,
      outcome: 'original',
      languageSlug: row.original_language,
      dir: targetMeta.dir,
      translatedMarkdown: row.content_markdown,
    };
  }

  const leaseToken = crypto.randomUUID();
  const { data: lockData, error: lockErr } = await supabaseAdmin.rpc(
    'acquire_interpretation_translation_lock_atomic',
    {
      p_interpretation_id: row.id,
      p_user_id: params.userId,
      p_revision: row.revision,
      p_language_slug: targetMeta.slug,
      p_lease_token: leaseToken,
      p_lease_ttl_sec: TRANSLATION_LEASE_TTL_SEC,
    }
  );

  if (lockErr || !lockData) {
    throw new SubjectInterpretationHttpError(
      500,
      lockErr?.message || 'Unable to acquire translation lock.',
      'TRANSLATION_LOCK_FAILED'
    );
  }

  const lock = lockData as Record<string, unknown>;
  if (!lock.ok) {
    throw new SubjectInterpretationHttpError(
      lock.outcome === 'forbidden' ? 403 : 400,
      String(lock.error || 'Translation lock rejected.'),
      String(lock.outcome || 'TRANSLATION_LOCK_REJECTED').toUpperCase()
    );
  }

  if (lock.outcome === 'cached') {
    return {
      ok: true,
      outcome: 'cached',
      languageSlug: targetMeta.slug,
      dir: lock.dir === 'rtl' ? 'rtl' : targetMeta.dir,
      translatedMarkdown: String(lock.translated_markdown || ''),
    };
  }

  if (lock.outcome === 'in_progress') {
    return {
      ok: true,
      outcome: 'in_progress',
      languageSlug: targetMeta.slug,
      dir: targetMeta.dir,
      translatedMarkdown: null,
    };
  }

  try {
    const tr = await translateChatMessageContent({
      sourceContent: String(row.content_markdown),
      targetLanguageSlugOrCode: targetMeta.slug,
      sourceLanguageSlugOrCode: String(row.original_language || 'English'),
    });

    const { error: trSaveErr } = await supabaseAdmin
      .from('subject_interpretation_translations')
      .update({
        status: 'ready',
        translated_markdown: tr.translatedContent,
        dir: tr.dir,
        model_used: tr.modelUsed,
        prompt_tokens: tr.usage.promptTokens,
        completion_tokens: tr.usage.completionTokens,
        total_tokens: tr.usage.totalTokens,
        cached_tokens: tr.usage.cachedTokens,
        reasoning_tokens: tr.usage.reasoningTokens,
        actual_cost_usd: tr.usage.actualCostUsd,
        latency_ms: tr.usage.latencyMs,
        lease_token: null,
        lease_expires_at: null,
        error_message_safe: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', String(lock.id))
      .eq('lease_token', leaseToken);

    if (trSaveErr) {
      logger.error('[subjectInterpretations] Failed to persist ready translation', {
        interpretationId: row.id,
        languageSlug: targetMeta.slug,
        error: trSaveErr.message,
      });
      throw new Error(`Failed to save translation: ${trSaveErr.message}`);
    }

    return {
      ok: true,
      outcome: 'translated',
      languageSlug: tr.languageSlug,
      dir: tr.dir,
      translatedMarkdown: tr.translatedContent,
    };
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message.slice(0, 260) : 'Translation failed.';
    const { error: trFailErr } = await supabaseAdmin
      .from('subject_interpretation_translations')
      .update({
        status: 'failed',
        error_message_safe: safeMsg,
        lease_token: null,
        lease_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', String(lock.id))
      .eq('lease_token', leaseToken);

    if (trFailErr) {
      logger.warn('[subjectInterpretations] Failed to mark translation as failed', {
        interpretationId: row.id,
        languageSlug: targetMeta.slug,
        error: trFailErr.message,
      });
    }

    throw new SubjectInterpretationHttpError(502, safeMsg, 'TRANSLATION_FAILED');
  }
}

/**
 * Bounded stalled-lease recovery helper exported for startup or Cron sweeps
 * (zero modification to `worker.prep.ts` without explicit founder approval).
 */
export async function recoverStaleSubjectInterpretations(limit = 15): Promise<{
  scanned: number;
  refunded: string[];
  skipped: string[];
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { scanned: 0, refunded: [], skipped: [] };

  const nowIso = new Date().toISOString();
  const { data: staleRows } = await supabaseAdmin
    .from('subject_interpretations')
    .select('id, attempt_count, lease_token, recovery_hold')
    .in('status', ['queued', 'generating'])
    .lt('lease_expires_at', nowIso)
    .eq('recovery_hold', false)
    .order('lease_expires_at', { ascending: true })
    .limit(Math.max(1, Math.min(50, limit)));

  const refunded: string[] = [];
  const skipped: string[] = [];
  for (const row of staleRows || []) {
    const { data: out } = await supabaseAdmin.rpc('refund_subject_interpretation_atomic', {
      p_interpretation_id: row.id,
      p_reason: 'Automatic refund: Generation lease expired before completion.',
      p_error_code: 'LEASE_EXPIRED',
      p_expected_lease_token: row.lease_token,
      p_expected_attempt_count: row.attempt_count,
    });
    if (out && typeof out === 'object' && (out as { ok?: boolean }).ok) {
      refunded.push(String(row.id));
    } else {
      skipped.push(String(row.id));
    }
  }

  return { scanned: (staleRows || []).length, refunded, skipped };
}

/**
 * Privacy-safe Admin cost & quality telemetry summary (zero PII, zero raw prompts).
 */
export async function getSubjectInterpretationTelemetrySummary() {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      totalRuns: 0,
      readyCount: 0,
      failedOrRefundedCount: 0,
      adminTestRunCount: 0,
      avgTokens: 0,
      p95Tokens: 0,
      avgCostUsd: null as number | null,
      totalCostUsd: 0,
      avgLatencyMs: null as number | null,
      translationCount: 0,
      translationCostUsd: 0,
      byScope: {} as Record<
        string,
        {
          count: number;
          readyCount: number;
          failedOrRefundedCount: number;
          avgTokens: number;
          avgCostUsd: number | null;
          avgLatencyMs: number | null;
        }
      >,
    };
  }

  const [{ data: rows }, { data: trRows }] = await Promise.all([
    supabaseAdmin
      .from('subject_interpretations')
      .select('status, scope, is_admin_test_run, total_tokens, actual_cost_usd, latency_ms')
      .order('created_at', { ascending: false })
      .limit(500),
    supabaseAdmin
      .from('subject_interpretation_translations')
      .select('status, actual_cost_usd')
      .eq('status', 'ready')
      .order('created_at', { ascending: false })
      .limit(500),
  ]);

  const list = rows || [];
  let readyCount = 0;
  let failedOrRefundedCount = 0;
  let adminTestRunCount = 0;
  let tokenSum = 0;
  const tokenValues: number[] = [];
  let costSum = 0;
  let costCount = 0;
  let latencySum = 0;
  let latencyCount = 0;
  const byScopeAcc: Record<
    string,
    {
      count: number;
      readyCount: number;
      failedOrRefundedCount: number;
      tokenSum: number;
      costSum: number;
      costCount: number;
      latencySum: number;
      latencyCount: number;
    }
  > = {};

  for (const r of list) {
    const isReady = r.status === 'ready';
    const isFailedOrRefunded = r.status === 'failed' || r.status === 'refunded';
    if (isReady) readyCount += 1;
    if (isFailedOrRefunded) failedOrRefundedCount += 1;
    if (r.is_admin_test_run) adminTestRunCount += 1;
    const tok = Number(r.total_tokens || 0);
    if (Number.isFinite(tok) && tok >= 0) {
      tokenSum += tok;
      if (tok > 0) tokenValues.push(tok);
    }
    if (r.actual_cost_usd !== null && r.actual_cost_usd !== undefined) {
      const c = Number(r.actual_cost_usd);
      if (Number.isFinite(c)) {
        costSum += c;
        costCount += 1;
      }
    }
    if (r.latency_ms !== null && r.latency_ms !== undefined) {
      const l = Number(r.latency_ms);
      if (Number.isFinite(l)) {
        latencySum += l;
        latencyCount += 1;
      }
    }
    const sc = String(r.scope || 'natal');
    if (!byScopeAcc[sc]) {
      byScopeAcc[sc] = {
        count: 0,
        readyCount: 0,
        failedOrRefundedCount: 0,
        tokenSum: 0,
        costSum: 0,
        costCount: 0,
        latencySum: 0,
        latencyCount: 0,
      };
    }
    byScopeAcc[sc].count += 1;
    if (isReady) byScopeAcc[sc].readyCount += 1;
    if (isFailedOrRefunded) byScopeAcc[sc].failedOrRefundedCount += 1;
    if (Number.isFinite(tok) && tok >= 0) byScopeAcc[sc].tokenSum += tok;
    if (r.actual_cost_usd !== null && r.actual_cost_usd !== undefined) {
      const c = Number(r.actual_cost_usd);
      if (Number.isFinite(c)) {
        byScopeAcc[sc].costSum += c;
        byScopeAcc[sc].costCount += 1;
      }
    }
    if (r.latency_ms !== null && r.latency_ms !== undefined) {
      const l = Number(r.latency_ms);
      if (Number.isFinite(l)) {
        byScopeAcc[sc].latencySum += l;
        byScopeAcc[sc].latencyCount += 1;
      }
    }
  }

  let p95Tokens = 0;
  if (tokenValues.length > 0) {
    tokenValues.sort((a, b) => a - b);
    const idx = Math.min(tokenValues.length - 1, Math.ceil(tokenValues.length * 0.95) - 1);
    p95Tokens = Math.round(tokenValues[idx]);
  }

  let translationCostUsd = 0;
  for (const t of trRows || []) {
    const c = Number(t.actual_cost_usd);
    if (Number.isFinite(c)) translationCostUsd += c;
  }

  const byScope: Record<
    string,
    {
      count: number;
      readyCount: number;
      failedOrRefundedCount: number;
      avgTokens: number;
      avgCostUsd: number | null;
      avgLatencyMs: number | null;
    }
  > = {};
  for (const [k, v] of Object.entries(byScopeAcc)) {
    byScope[k] = {
      count: v.count,
      readyCount: v.readyCount,
      failedOrRefundedCount: v.failedOrRefundedCount,
      avgTokens: v.count > 0 ? Math.round(v.tokenSum / v.count) : 0,
      avgCostUsd: v.costCount > 0 ? Number((v.costSum / v.costCount).toFixed(6)) : null,
      avgLatencyMs: v.latencyCount > 0 ? Math.round(v.latencySum / v.latencyCount) : null,
    };
  }

  return {
    totalRuns: list.length,
    readyCount,
    failedOrRefundedCount,
    adminTestRunCount,
    avgTokens: list.length > 0 ? Math.round(tokenSum / list.length) : 0,
    p95Tokens,
    avgCostUsd: costCount > 0 ? Number((costSum / costCount).toFixed(6)) : null,
    totalCostUsd: Number(costSum.toFixed(6)),
    avgLatencyMs: latencyCount > 0 ? Math.round(latencySum / latencyCount) : null,
    translationCount: (trRows || []).length,
    translationCostUsd: Number(translationCostUsd.toFixed(6)),
    byScope,
  };
}
