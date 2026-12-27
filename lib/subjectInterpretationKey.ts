/**
 * Pure Web/Node-safe canonical identity, validation, language fallback, and shared types
 * for CosmicCouncil's "What it means" persistent inline interpretations.
 *
 * Strictly zero `node:*` imports. Safe for browsers, Cloudflare Workers, and Node.
 */

import { isAutoLanguageValue } from './languageDetection';

export type SubjectInterpretationScope = 'natal' | 'dasha' | 'transit';
export type SubjectInterpretationFormat = 'narrative' | 'structured_dossier';
export type SubjectInterpretationStatus =
  | 'queued'
  | 'generating'
  | 'ready'
  | 'failed'
  | 'refunded';

export type SubjectInterpretationVerificationMode = 'deterministic_only' | 'off';

export const NATAL_TEMPORAL_INTERVAL_SENTINEL = 'natal';

export const VALID_VEDIC_PLANETS = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
  'rahu',
  'ketu',
] as const;

export interface SubjectInterpretationAdminConfig {
  enabled: boolean;
  admin_only_testing: boolean;
  credit_cost: number;
  natal_modifier_slug: string;
  temporal_modifier_slug: string;
  output_format: SubjectInterpretationFormat;
  model: string;
  reasoning_effort: 'none' | 'minimal' | 'low' | 'medium' | 'high';
  temperature: number;
  max_tokens: number;
  target_length_guidance: string;
  verification_mode: SubjectInterpretationVerificationMode;
  shared_editorial_instructions: string;
  scope_instructions: {
    natal: string;
    dasha: string;
    transit: string;
  };
  translation_rate_limit_per_min: number;
}

export const DEFAULT_SUBJECT_INTERPRETATION_CONFIG: SubjectInterpretationAdminConfig = {
  enabled: false,
  admin_only_testing: true,
  credit_cost: 0,
  natal_modifier_slug: '',
  temporal_modifier_slug: 'aci_temporal',
  output_format: 'narrative',
  model: '',
  reasoning_effort: 'medium',
  temperature: 0.35,
  max_tokens: 1400,
  target_length_guidance:
    'Be economical in expression without diluting analytical depth. Typical placements: ~150–250 words; complex configurations, divisional transitions, or multi-planet Dasha chapters: ~250–450 words as flexible guidance.',
  verification_mode: 'deterministic_only',
  shared_editorial_instructions: [
    'Deliver a self-contained, refined, enduring editorial interpretation written directly for this individual birth chart.',
    'Investigate the selected subject within the wider chart architecture (functional lordship, dignity, dispositor condition, aspects, associations, and divisional reinforcement or tension where relevant) rather than giving generic textbook definitions.',
    'NO greeting, NO conversational filler, NO meta-commentary, NO follow-up questions, NO ritual/gemstone upsells, NO fear-mongering or fatalism, and NO fabricated probabilities or composite scores.',
  ].join('\n'),
  scope_instructions: {
    natal:
      'Anchor the interpretation in enduring natal architecture. Incorporate profile life context gently only where relevant; keep the reading chart-first so it ages well.',
    dasha:
      'Interpret what the selected Vimshottari Mahadasha / Antardasha / Pratyantardasha period activates against natal promise. Do not collapse into daily horoscopes or invent unavailable temporal slices.',
    transit:
      'Interpret this specific personal transit contact and its bounded pass window against natal configurations. Respect retrograde phases and never treat it as an indefinite placement.',
  },
  translation_rate_limit_per_min: 12,
};

const CANONICAL_NATAL_KEY_PATTERNS: readonly RegExp[] = [
  /^fact:ascendant$/,
  /^fact:planet:(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)$/,
  /^fact:planet_d1_d9:(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)$/,
  /^fact:house:(?:[1-9]|1[0-2])$/,
  /^fact:house_lord:(?:[1-9]|1[0-2])$/,
  /^fact:karaka:[a-z0-9_]{2,24}$/,
  /^fact:arudha:[a-z0-9_]{2,24}$/,
  /^yoga:[a-z0-9_-]{2,96}$/,
  /^dosha:[a-z0-9_-]{2,96}$/,
  /^sensitivity:[a-z0-9_-]{2,96}$/,
  /^weakness:[a-z0-9_-]{2,96}$/,
  /^formation:[a-z0-9_-]{2,96}$/,
];

const VEDIC_PLANET_ALT = '(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)';

const CANONICAL_DASHA_KEY_RE = new RegExp(
  `^(?:dasha_md:${VEDIC_PLANET_ALT}|dasha_md_ad:${VEDIC_PLANET_ALT}-${VEDIC_PLANET_ALT}|dasha_md_ad_pd:${VEDIC_PLANET_ALT}-${VEDIC_PLANET_ALT}-${VEDIC_PLANET_ALT}|period:dasha:${VEDIC_PLANET_ALT}(?:-${VEDIC_PLANET_ALT}){0,2})$`
);

const CANONICAL_DASHA_INTERVAL_RE = new RegExp(
  `^(md|ad|pd):(${VEDIC_PLANET_ALT}(?:-${VEDIC_PLANET_ALT}){0,2}):(\\d{4}-\\d{2}-\\d{2}(?:t[0-9:.]+z)?):(\\d{4}-\\d{2}-\\d{2}(?:t[0-9:.]+z)?)$`
);

const CANONICAL_TRANSIT_KEY_RE = /^transit:[a-z0-9_:-]{3,120}$/;
const CANONICAL_TRANSIT_INTERVAL_RE =
  /^tr:[a-z0-9_-]{1,24}:[a-z0-9_-]{1,24}:\d{4}-\d{2}-\d{2}(?:t[0-9:.]+z)?:\d{4}-\d{2}-\d{2}(?:t[0-9:.]+z)?$/;

export interface NormalizedSubjectIdentity {
  canonicalSubjectKey: string;
  scope: SubjectInterpretationScope;
  temporalIntervalKey: string;
  tradition: 'vedic';
}

export interface ValidateSubjectIdentityResult {
  ok: boolean;
  identity?: NormalizedSubjectIdentity;
  error?: string;
}

/**
 * Normalizes a subject key fragment to lowercase ASCII safe for canonical indexing.
 */
export function normalizeCanonicalSlugFragment(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_:-]/g, '')
    .slice(0, 120);
}

/**
 * Strictly validates canonical subject identity & guarantees a NON-NULL `temporalIntervalKey`
 * so PostgreSQL UNIQUE constraints can never be bypassed by NULL distinctness.
 */
export function validateCanonicalSubjectIdentity(input: {
  canonicalSubjectKey: string;
  scope: string;
  temporalIntervalKey?: string | null;
  tradition?: string | null;
}): ValidateSubjectIdentityResult {
  const traditionRaw = String(input.tradition || 'vedic').trim().toLowerCase();
  if (traditionRaw !== 'vedic') {
    return {
      ok: false,
      error: 'Only Vedic Sidereal subjects are currently supported for What it means.',
    };
  }

  const scope = String(input.scope || '').trim().toLowerCase();
  if (scope !== 'natal' && scope !== 'dasha' && scope !== 'transit') {
    return { ok: false, error: 'Invalid interpretation scope.' };
  }

  const key = String(input.canonicalSubjectKey || '').trim().toLowerCase();
  if (!key || key.length > 140) {
    return { ok: false, error: 'Invalid canonical_subject_key.' };
  }

  if (scope === 'natal') {
    const matched = CANONICAL_NATAL_KEY_PATTERNS.some((re) => re.test(key));
    if (!matched) {
      return {
        ok: false,
        error: `Unsupported natal canonical_subject_key "${key}".`,
      };
    }
    const rawInterval = input.temporalIntervalKey?.trim().toLowerCase();
    if (rawInterval && rawInterval !== NATAL_TEMPORAL_INTERVAL_SENTINEL) {
      return {
        ok: false,
        error: `Natal scope requires temporal_interval_key "${NATAL_TEMPORAL_INTERVAL_SENTINEL}".`,
      };
    }
    return {
      ok: true,
      identity: {
        canonicalSubjectKey: key,
        scope: 'natal',
        temporalIntervalKey: NATAL_TEMPORAL_INTERVAL_SENTINEL,
        tradition: 'vedic',
      },
    };
  }

  const intervalKey = String(input.temporalIntervalKey || '').trim().toLowerCase();
  if (!intervalKey || intervalKey === NATAL_TEMPORAL_INTERVAL_SENTINEL) {
    return {
      ok: false,
      error: `Scope "${scope}" requires a non-natal temporal_interval_key.`,
    };
  }

  if (scope === 'dasha') {
    if (!CANONICAL_DASHA_KEY_RE.test(key)) {
      return { ok: false, error: `Unsupported dasha canonical_subject_key "${key}".` };
    }
    const intervalMatch = CANONICAL_DASHA_INTERVAL_RE.exec(intervalKey);
    if (!intervalMatch) {
      return {
        ok: false,
        error: `Invalid dasha temporal_interval_key "${intervalKey}". Expected (md|ad|pd):<lords>:<start>:<endExcl>.`,
      };
    }
    const [, intervalLevel, intervalLords, rawStart, rawEnd] = intervalMatch;
    const keyParts = key.split(':');
    const keyPrefix = keyParts[0];
    const keyLords = key.startsWith('period:dasha:') ? keyParts[2] : keyParts[1];
    if (keyLords !== intervalLords) {
      return {
        ok: false,
        error: `Dasha lord mismatch between "${key}" and "${intervalKey}".`,
      };
    }
    const expectedLevelByCount: Record<number, string> = { 1: 'md', 2: 'ad', 3: 'pd' };
    const lordCount = intervalLords.split('-').length;
    if (expectedLevelByCount[lordCount] !== intervalLevel) {
      return {
        ok: false,
        error: `Dasha level "${intervalLevel}" does not match ${lordCount} lord(s) in "${intervalKey}".`,
      };
    }
    if (
      (keyPrefix === 'dasha_md' && intervalLevel !== 'md') ||
      (keyPrefix === 'dasha_md_ad' && intervalLevel !== 'ad') ||
      (keyPrefix === 'dasha_md_ad_pd' && intervalLevel !== 'pd')
    ) {
      return {
        ok: false,
        error: `Dasha key prefix "${keyPrefix}" does not match interval level "${intervalLevel}".`,
      };
    }
    const startIsoDate = normalizeDashaIsoDate(rawStart);
    const endExclIsoDate = normalizeDashaIsoDate(rawEnd);
    if (!startIsoDate || !endExclIsoDate) {
      return {
        ok: false,
        error: `Invalid calendar date bounds in dasha temporal_interval_key "${intervalKey}".`,
      };
    }
    const startMs = Date.parse(`${startIsoDate}T00:00:00.000Z`);
    const endMs = Date.parse(`${endExclIsoDate}T00:00:00.000Z`);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) {
      return {
        ok: false,
        error: `Dasha interval must satisfy half-open [start, end) with start < end (${startIsoDate} vs ${endExclIsoDate}).`,
      };
    }
    return {
      ok: true,
      identity: {
        canonicalSubjectKey: key,
        scope: 'dasha',
        temporalIntervalKey: intervalKey,
        tradition: 'vedic',
      },
    };
  }

  // transit scope
  if (!CANONICAL_TRANSIT_KEY_RE.test(key)) {
    return { ok: false, error: `Unsupported transit canonical_subject_key "${key}".` };
  }
  if (!CANONICAL_TRANSIT_INTERVAL_RE.test(intervalKey)) {
    return {
      ok: false,
      error: `Invalid transit temporal_interval_key "${intervalKey}". Expected tr:<pass>:<phase>:<start>:<endExcl>.`,
    };
  }
  return {
    ok: true,
    identity: {
      canonicalSubjectKey: key,
      scope: 'transit',
      temporalIntervalKey: intervalKey,
      tradition: 'vedic',
    },
  };
}

/**
 * Resolves the effective output language for "What it means":
 *   1. Explicit request language (if non-empty and not 'auto')
 *   2. User's `default_language` (if non-empty and not 'auto')
 *   3. Platform fallback ('English') — never 'Auto' because there is no user message to detect from.
 */
export function resolveInterpretationLanguage(params: {
  explicitLanguage?: string | null;
  userDefaultLanguage?: string | null;
  fallbackLanguage?: string | null;
}): string {
  const fallback =
    params.fallbackLanguage && !isAutoLanguageValue(params.fallbackLanguage)
      ? params.fallbackLanguage.trim()
      : 'English';

  if (params.explicitLanguage && !isAutoLanguageValue(params.explicitLanguage)) {
    return params.explicitLanguage.trim();
  }
  if (params.userDefaultLanguage && !isAutoLanguageValue(params.userDefaultLanguage)) {
    return params.userDefaultLanguage.trim();
  }
  return fallback;
}

/**
 * Pure helper validating whether an Admin config change would accidentally launch
 * public commercial access with a zero/negative placeholder credit price.
 */
export function validateSubjectInterpretationCommercialGuard(
  cfg: Pick<SubjectInterpretationAdminConfig, 'enabled' | 'admin_only_testing' | 'credit_cost'>
): { ok: true } | { ok: false; error: string } {
  if (cfg.enabled && !cfg.admin_only_testing && !(Number(cfg.credit_cost) > 0)) {
    return {
      ok: false,
      error:
        'Refused to enable "What it means" publicly with credit_cost <= 0. Set an explicit positive credit price or keep admin_only_testing enabled.',
    };
  }
  return { ok: true };
}

export interface SubjectInterpretationPolicyClient {
  allowed: boolean;
  isAdminTestRun: boolean;
  creditCost: number;
  enabled: boolean;
  adminOnlyTesting: boolean;
}

export interface SubjectInterpretationStatusItem {
  id: string;
  user_id?: string;
  profile_id?: string;
  chart_version?: string;
  tradition?: string;
  conventions_hash?: string;
  canonical_subject_key: string;
  scope: SubjectInterpretationScope;
  temporal_interval_key: string;
  subject_label?: string | null;
  status: SubjectInterpretationStatus;
  revision?: number;
  credits_charged?: number;
  is_admin_test_run?: boolean;
  original_language: string;
  output_format?: SubjectInterpretationFormat;
  error_code?: string | null;
  error_message_safe?: string | null;
  refunded_at?: string | null;
  applicability_mismatch?: boolean;
  applicability_reason?: string | null;
  content_markdown?: string | null;
  created_at?: string;
  updated_at?: string;
  completed_at?: string | null;
}

export interface SubjectLookupKeyInput {
  canonicalSubjectKey: string;
  scope?: SubjectInterpretationScope;
  temporalIntervalKey?: string | null;
}

export function makeSubjectLookupKey(input: SubjectLookupKeyInput): string {
  const scope = input.scope || 'natal';
  const interval = (input.temporalIntervalKey || NATAL_TEMPORAL_INTERVAL_SENTINEL)
    .trim()
    .toLowerCase();
  const key = String(input.canonicalSubjectKey || '').trim().toLowerCase();
  return `${scope}|${key}|${interval}`;
}

/**
 * Reuses an existing `factRef` or formation ID cleanly to produce a canonical natal
 * `canonical_subject_key` that passes `validateCanonicalSubjectIdentity()`.
 * Returns null if the input cannot map to a supported canonical subject key.
 */
export function resolveNatalSubjectKey(params: {
  factRef?: string | null;
  fallbackPrefix?: 'yoga' | 'dosha' | 'sensitivity' | 'weakness' | 'formation';
  formationId?: string | null;
}): string | null {
  const rawFact = String(params.factRef || '').trim().toLowerCase();
  if (rawFact) {
    if (
      validateCanonicalSubjectIdentity({
        canonicalSubjectKey: rawFact,
        scope: 'natal',
        temporalIntervalKey: NATAL_TEMPORAL_INTERVAL_SENTINEL,
      }).ok
    ) {
      return rawFact;
    }
    const sanitizedFact = rawFact
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_:-]/g, '');
    if (
      validateCanonicalSubjectIdentity({
        canonicalSubjectKey: sanitizedFact,
        scope: 'natal',
        temporalIntervalKey: NATAL_TEMPORAL_INTERVAL_SENTINEL,
      }).ok
    ) {
      return sanitizedFact;
    }
  }

  const rawFormation = String(params.formationId || '').trim().toLowerCase();
  if (rawFormation && params.fallbackPrefix) {
    const slug = rawFormation
      .replace(/^(?:yoga|dosha|sensitivity|weakness|formation|strength|challenge|stellium|graha_yuddha|mutual_aspect):/, '')
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 96);
    if (slug.length >= 2) {
      const candidate = `${params.fallbackPrefix}:${slug}`;
      if (
        validateCanonicalSubjectIdentity({
          canonicalSubjectKey: candidate,
          scope: 'natal',
          temporalIntervalKey: NATAL_TEMPORAL_INTERVAL_SENTINEL,
        }).ok
      ) {
        return candidate;
      }
    }
  }

  return null;
}

/**
 * Formats a transparent user-facing credit disclosure label for the "What it means" trigger.
 */
export function formatWhatItMeansCostLabel(params: {
  policy?: SubjectInterpretationPolicyClient | null;
  isPreviewMode?: boolean;
  explicitLabel?: string | null;
}): string | null {
  if (params.explicitLabel?.trim()) return params.explicitLabel.trim();
  if (params.isPreviewMode) return 'Preview';
  if (!params.policy) return null;
  if (params.policy.isAdminTestRun) return 'Test mode · 0 credits';
  if (params.policy.creditCost > 0) {
    return `${params.policy.creditCost} ${params.policy.creditCost === 1 ? 'credit' : 'credits'}`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Phase 4: Strict Vimshottari Dasha Period Canonical Identity (half-open [start, end))
// ---------------------------------------------------------------------------

export type DashaPeriodLevel = 'md' | 'ad' | 'pd';

export interface DashaPeriodSubjectIdentity {
  canonicalSubjectKey: string;
  scope: 'dasha';
  temporalIntervalKey: string;
  temporalStart: string;
  temporalEndExcl: string;
  startIsoDate: string;
  endExclIsoDate: string;
  level: DashaPeriodLevel;
  levelLabel: 'Mahadasha' | 'Antardasha' | 'Pratyantardasha';
  lords: string[];
  lordsDisplay: string;
  subjectLabel: string;
}

const DASHA_LEVEL_LABEL: Record<DashaPeriodLevel, DashaPeriodSubjectIdentity['levelLabel']> = {
  md: 'Mahadasha',
  ad: 'Antardasha',
  pd: 'Pratyantardasha',
};

const VALID_PLANET_SET = new Set<string>(VALID_VEDIC_PLANETS);

function capitalizeLord(raw: string): string {
  const s = raw.trim().toLowerCase();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

function normalizeVedicLord(raw?: string | null): string | null {
  const slug = String(raw || '').trim().toLowerCase();
  return VALID_PLANET_SET.has(slug) ? slug : null;
}

/**
 * Extracts and strictly validates a calendar date `YYYY-MM-DD` (rejecting impossible
 * dates such as 2026-02-30) with zero local-timezone drift.
 */
export function normalizeDashaIsoDate(raw?: string | null): string | null {
  const s = String(raw || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[tT ].*)?$/.exec(s);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/**
 * Strict half-open `[startIsoDate, endExclIsoDate)` membership test.
 */
export function isDateInsideHalfOpenInterval(
  dateIso: string | null | undefined,
  startIsoDate: string | null | undefined,
  endExclIsoDate: string | null | undefined
): boolean {
  const d = normalizeDashaIsoDate(dateIso);
  const s = normalizeDashaIsoDate(startIsoDate);
  const e = normalizeDashaIsoDate(endExclIsoDate);
  if (!d || !s || !e) return false;
  return d >= s && d < e;
}

/**
 * Builds the strict, non-NULL canonical subject identity for a Vimshottari Dasha
 * Mahadasha, Antardasha, or Pratyantardasha period using exact half-open `[start, end)` bounds.
 *
 * Canonical keys:
 *  - MD: `dasha_md:<md>` + `md:<md>:<startIsoDate>:<endExclIsoDate>`
 *  - AD: `dasha_md_ad:<md>-<ad>` + `ad:<md>-<ad>:<startIsoDate>:<endExclIsoDate>`
 *  - PD: `dasha_md_ad_pd:<md>-<ad>-<pd>` + `pd:<md>-<ad>-<pd>:<startIsoDate>:<endExclIsoDate>`
 */
export function buildDashaPeriodSubjectIdentity(input: {
  level: DashaPeriodLevel;
  mdLord: string | null | undefined;
  adLord?: string | null;
  pdLord?: string | null;
  startDate: string | null | undefined;
  endDateExcl: string | null | undefined;
}): DashaPeriodSubjectIdentity | null {
  const md = normalizeVedicLord(input.mdLord);
  const ad = input.adLord != null ? normalizeVedicLord(input.adLord) : null;
  const pd = input.pdLord != null ? normalizeVedicLord(input.pdLord) : null;
  const startIsoDate = normalizeDashaIsoDate(input.startDate);
  const endExclIsoDate = normalizeDashaIsoDate(input.endDateExcl);

  if (!md || !startIsoDate || !endExclIsoDate) return null;
  if (startIsoDate >= endExclIsoDate) return null;

  let lords: string[];
  let canonicalSubjectKey: string;
  if (input.level === 'md') {
    lords = [md];
    canonicalSubjectKey = `dasha_md:${md}`;
  } else if (input.level === 'ad') {
    if (!ad) return null;
    lords = [md, ad];
    canonicalSubjectKey = `dasha_md_ad:${md}-${ad}`;
  } else if (input.level === 'pd') {
    if (!ad || !pd) return null;
    lords = [md, ad, pd];
    canonicalSubjectKey = `dasha_md_ad_pd:${md}-${ad}-${pd}`;
  } else {
    return null;
  }

  const joinedLords = lords.join('-');
  const temporalIntervalKey = `${input.level}:${joinedLords}:${startIsoDate}:${endExclIsoDate}`;

  const validated = validateCanonicalSubjectIdentity({
    canonicalSubjectKey,
    scope: 'dasha',
    temporalIntervalKey,
    tradition: 'vedic',
  });
  if (!validated.ok) return null;

  const lordsDisplay = lords.map(capitalizeLord).join('–');
  const levelLabel = DASHA_LEVEL_LABEL[input.level];
  const subjectLabel =
    input.level === 'md'
      ? `${capitalizeLord(md)} Mahadasha`
      : input.level === 'ad'
      ? `${capitalizeLord(md)}–${capitalizeLord(ad!)} Antardasha`
      : `${capitalizeLord(md)}–${capitalizeLord(ad!)}–${capitalizeLord(pd!)} Pratyantardasha`;

  return {
    canonicalSubjectKey,
    scope: 'dasha',
    temporalIntervalKey,
    temporalStart: `${startIsoDate}T00:00:00.000Z`,
    temporalEndExcl: `${endExclIsoDate}T00:00:00.000Z`,
    startIsoDate,
    endExclIsoDate,
    level: input.level,
    levelLabel,
    lords,
    lordsDisplay,
    subjectLabel,
  };
}

/**
 * Parses and validates a Dasha canonical key + interval key pair back into exact
 * hierarchy metadata and UTC half-open `[temporalStart, temporalEndExcl)` bounds.
 */
export function parseDashaPeriodIdentity(
  canonicalSubjectKey: string,
  temporalIntervalKey: string
): DashaPeriodSubjectIdentity | null {
  const validated = validateCanonicalSubjectIdentity({
    canonicalSubjectKey,
    scope: 'dasha',
    temporalIntervalKey,
    tradition: 'vedic',
  });
  if (!validated.ok || !validated.identity) return null;

  const match = CANONICAL_DASHA_INTERVAL_RE.exec(validated.identity.temporalIntervalKey);
  if (!match) return null;
  const [, rawLevel, joinedLords, rawStart, rawEnd] = match;
  const level = rawLevel as DashaPeriodLevel;
  const startIsoDate = normalizeDashaIsoDate(rawStart);
  const endExclIsoDate = normalizeDashaIsoDate(rawEnd);
  if (!startIsoDate || !endExclIsoDate || startIsoDate >= endExclIsoDate) return null;

  const lords = joinedLords.split('-');
  const lordsDisplay = lords.map(capitalizeLord).join('–');
  const levelLabel = DASHA_LEVEL_LABEL[level];
  const subjectLabel =
    level === 'md'
      ? `${capitalizeLord(lords[0])} Mahadasha`
      : level === 'ad'
      ? `${capitalizeLord(lords[0])}–${capitalizeLord(lords[1])} Antardasha`
      : `${capitalizeLord(lords[0])}–${capitalizeLord(lords[1])}–${capitalizeLord(lords[2])} Pratyantardasha`;

  return {
    canonicalSubjectKey: validated.identity.canonicalSubjectKey,
    scope: 'dasha',
    temporalIntervalKey: validated.identity.temporalIntervalKey,
    temporalStart: `${startIsoDate}T00:00:00.000Z`,
    temporalEndExcl: `${endExclIsoDate}T00:00:00.000Z`,
    startIsoDate,
    endExclIsoDate,
    level,
    levelLabel,
    lords,
    lordsDisplay,
    subjectLabel,
  };
}

/**
 * Convenience builder returning all available MD / AD / PD identities for a selected Dasha stack,
 * ready for a single batched `/api/interpretations/status` lookup.
 */
export function buildDashaPeriodStackIdentities(stack: {
  mahadasha?: { lord: string; startDate: string; endDate: string } | null;
  antardasha?: { lord: string; startDate: string; endDate: string } | null;
  pratyantardasha?: { lord: string; startDate: string; endDate: string } | null;
}): {
  md: DashaPeriodSubjectIdentity | null;
  ad: DashaPeriodSubjectIdentity | null;
  pd: DashaPeriodSubjectIdentity | null;
  all: DashaPeriodSubjectIdentity[];
} {
  const mdNode = stack.mahadasha || null;
  const adNode = stack.antardasha || null;
  const pdNode = stack.pratyantardasha || null;

  const md = mdNode
    ? buildDashaPeriodSubjectIdentity({
        level: 'md',
        mdLord: mdNode.lord,
        startDate: mdNode.startDate,
        endDateExcl: mdNode.endDate,
      })
    : null;

  const ad =
    mdNode && adNode
      ? buildDashaPeriodSubjectIdentity({
          level: 'ad',
          mdLord: mdNode.lord,
          adLord: adNode.lord,
          startDate: adNode.startDate,
          endDateExcl: adNode.endDate,
        })
      : null;

  const pd =
    mdNode && adNode && pdNode
      ? buildDashaPeriodSubjectIdentity({
          level: 'pd',
          mdLord: mdNode.lord,
          adLord: adNode.lord,
          pdLord: pdNode.lord,
          startDate: pdNode.startDate,
          endDateExcl: pdNode.endDate,
        })
      : null;

  const all = [md, ad, pd].filter((item): item is DashaPeriodSubjectIdentity => item !== null);
  return { md, ad, pd, all };
}


