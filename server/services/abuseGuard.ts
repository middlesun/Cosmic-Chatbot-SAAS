import crypto from 'node:crypto';
import type { Request } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';

export const PROMPT_EXTRACTION_REFUSAL =
  'I keep my internal consultation framework private so we can focus fully on your birth chart and life questions. What area of your chart would you like to explore today?';

export const DUPLICATE_CHART_NETWORK_ERROR =
  'This birth chart appears already registered from your network. Please sign in to your original account or upgrade your plan to manage additional client charts.';

// ─── 1. Client IP Extraction & Salted Hashing ────────────────────────────────

export function extractClientIp(req: Request): string | null {
  const cfHeader = req.headers['cf-connecting-ip'];
  const cfIp = Array.isArray(cfHeader) ? cfHeader[0] : cfHeader;
  if (typeof cfIp === 'string' && cfIp.trim()) {
    return cfIp.trim();
  }

  const xffHeader = req.headers['x-forwarded-for'];
  const xffRaw = Array.isArray(xffHeader) ? xffHeader[0] : xffHeader;
  if (typeof xffRaw === 'string' && xffRaw.trim()) {
    const firstHop = xffRaw.split(',')[0]?.trim();
    if (firstHop) return firstHop;
  }

  const remote = req.socket?.remoteAddress;
  if (typeof remote === 'string' && remote.trim()) {
    return remote.replace(/^::ffff:/, '').trim();
  }

  return null;
}

function getIpHashSalt(): string {
  return (
    process.env.IP_HASH_SALT ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 32) ||
    'cosmic-council-ip-salt-v2'
  );
}

export function hashClientIp(ip: string | null): string | null {
  if (!ip) return null;
  const normalized = ip.trim().toLowerCase();
  if (!normalized) return null;
  return crypto
    .createHash('sha256')
    .update(`${getIpHashSalt()}:${normalized}`)
    .digest('hex')
    .slice(0, 32);
}

export function getClientIpHash(req: Request): string | null {
  return hashClientIp(extractClientIp(req));
}

// ─── 2. Lightweight In-Memory Rate Limiter ───────────────────────────────────

interface RateWindowEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateWindowEntry>();
const RATE_STORE_MAX_KEYS = 5000;

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();

  if (rateLimitStore.size > RATE_STORE_MAX_KEYS) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetAt <= now) rateLimitStore.delete(k);
    }
  }

  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

// ─── 3. Deterministic Fuzzy Birth-Chart Fingerprint ──────────────────────────

export interface ChartFingerprintInput {
  birthDate: string;
  birthTime: string;
  birthCity?: string | null;
  birthCountry?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

function normalizeGeoText(val: string | null | undefined): string {
  return String(val || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function get45MinEpochBucket(birthDate: string, birthTime: string): number | null {
  const dateMatch = String(birthDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) return null;

  const timeParts = String(birthTime || '12:00').trim().split(':');
  const hh = Math.min(23, Math.max(0, Number(timeParts[0]) || 0));
  const mm = Math.min(59, Math.max(0, Number(timeParts[1]) || 0));

  const epochMs = Date.UTC(
    Number(dateMatch[1]),
    Number(dateMatch[2]) - 1,
    Number(dateMatch[3]),
    hh,
    mm,
    0
  );
  if (!Number.isFinite(epochMs)) return null;
  return Math.floor(epochMs / (45 * 60 * 1000));
}

function hashFingerprintRaw(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 28);
}

function roundCoord025(val: number): string {
  return (Math.round(val * 4) / 4).toFixed(2);
}

export function computeChartFingerprint(input: ChartFingerprintInput): string | null {
  const bucket = get45MinEpochBucket(input.birthDate, input.birthTime);
  if (bucket === null) return null;

  if (
    typeof input.latitude === 'number' &&
    Number.isFinite(input.latitude) &&
    typeof input.longitude === 'number' &&
    Number.isFinite(input.longitude)
  ) {
    return hashFingerprintRaw(
      `geo:${bucket}:${roundCoord025(input.latitude)},${roundCoord025(input.longitude)}`
    );
  }

  const cityKey = `${normalizeGeoText(input.birthCity)}|${normalizeGeoText(input.birthCountry)}`;
  if (!cityKey || cityKey === '|') return null;
  return hashFingerprintRaw(`city:${bucket}:${cityKey}`);
}

function computeCandidateFingerprints(
  input: ChartFingerprintInput,
  includeAdjacentBuckets: boolean
): Set<string> {
  const hashes = new Set<string>();
  const bucket = get45MinEpochBucket(input.birthDate, input.birthTime);
  if (bucket === null) return hashes;

  const buckets = includeAdjacentBuckets ? [bucket - 1, bucket, bucket + 1] : [bucket];
  const hasGeo =
    typeof input.latitude === 'number' &&
    Number.isFinite(input.latitude) &&
    typeof input.longitude === 'number' &&
    Number.isFinite(input.longitude);
  const cityKey = `${normalizeGeoText(input.birthCity)}|${normalizeGeoText(input.birthCountry)}`;

  for (const b of buckets) {
    if (hasGeo) {
      hashes.add(
        hashFingerprintRaw(
          `geo:${b}:${roundCoord025(input.latitude as number)},${roundCoord025(input.longitude as number)}`
        )
      );
    }
    if (cityKey && cityKey !== '|') {
      hashes.add(hashFingerprintRaw(`city:${b}:${cityKey}`));
    }
  }

  return hashes;
}

export async function isPaidOrPrivilegedUser(
  supabaseAdmin: SupabaseClient,
  user: { id: string; tier: string; is_admin?: boolean }
): Promise<boolean> {
  if (user.is_admin) return true;
  if (user.tier === 'pro' || user.tier === 'guru') return true;

  const { count } = await supabaseAdmin
    .from('payment_orders')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'succeeded');

  return (count || 0) > 0;
}

function isExemptTestBirthChart(params: {
  birthDate: string;
  birthTime: string;
  birthCity?: string | null;
  birthCountry?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): boolean {
  if (String(params.birthDate || '').trim() !== '1985-12-25') {
    return false;
  }

  const timeParts = String(params.birthTime || '').trim().split(':');
  const hh = Number(timeParts[0]);
  const mm = Number(timeParts[1]);
  if (hh !== 4 || mm !== 33) {
    return false;
  }

  const cityNorm = normalizeGeoText(params.birthCity);
  const countryNorm = normalizeGeoText(params.birthCountry);
  const matchesCity =
    cityNorm.includes('bardhaman') ||
    cityNorm.includes('burdwan') ||
    cityNorm.includes('barddhaman');
  const matchesCountry =
    !countryNorm ||
    countryNorm === cityNorm ||
    countryNorm.includes('india') ||
    countryNorm === 'in';

  const hasCoords =
    typeof params.latitude === 'number' &&
    Number.isFinite(params.latitude) &&
    typeof params.longitude === 'number' &&
    Number.isFinite(params.longitude);
  const matchesCoords =
    hasCoords &&
    Math.abs((params.latitude as number) - 23.2324) <= 0.45 &&
    Math.abs((params.longitude as number) - 87.8615) <= 0.45;

  return (matchesCity && matchesCountry) || matchesCoords;
}

export async function checkDuplicateChartAbuse(params: {
  supabaseAdmin: SupabaseClient;
  user: { id: string; tier: string; is_admin?: boolean };
  ipHash: string | null;
  birthDate: string;
  birthTime: string;
  birthCity?: string | null;
  birthCountry?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  excludeProfileId?: string | null;
  crossAccountBlockEnabled?: boolean;
}): Promise<{ blocked: boolean; reason?: string }> {
  const { supabaseAdmin, user, ipHash } = params;

  // Reversible kill-switch: keep underlying duplicate detection intact for future re-enablement
  if (params.crossAccountBlockEnabled === false) {
    return { blocked: false };
  }

  if (isExemptTestBirthChart(params)) {
    return { blocked: false };
  }

  if (!ipHash) {
    return { blocked: false };
  }

  const privileged = await isPaidOrPrivilegedUser(supabaseAdmin, user);
  if (privileged) {
    return { blocked: false };
  }

  const candidateHashes = computeCandidateFingerprints(
    {
      birthDate: params.birthDate,
      birthTime: params.birthTime,
      birthCity: params.birthCity,
      birthCountry: params.birthCountry,
      latitude: params.latitude,
      longitude: params.longitude,
    },
    true
  );

  if (candidateHashes.size === 0) {
    return { blocked: false };
  }

  // Find any distinct accounts sharing signup_ip_hash or last_ip_hash
  const { data: sameIpUsers, error: ipQueryErr } = await supabaseAdmin
    .from('users')
    .select('id')
    .neq('id', user.id)
    .or(`signup_ip_hash.eq.${ipHash},last_ip_hash.eq.${ipHash}`)
    .limit(50);

  if (ipQueryErr || !sameIpUsers || sameIpUsers.length === 0) {
    return { blocked: false };
  }

  const otherUserIds = sameIpUsers.map((u) => u.id);

  let otherProfiles: Array<{
    id: string;
    user_id: string;
    birth_date: string;
    birth_time: string;
    birth_city: string;
    birth_country: string;
    latitude: number | null;
    longitude: number | null;
    chart_fingerprint?: string | null;
  }> | null = null;

  const primaryRes = await supabaseAdmin
    .from('profiles')
    .select(
      'id, user_id, birth_date, birth_time, birth_city, birth_country, latitude, longitude, chart_fingerprint'
    )
    .in('user_id', otherUserIds);

  if (!primaryRes.error && primaryRes.data) {
    otherProfiles = primaryRes.data;
  } else {
    const fallbackRes = await supabaseAdmin
      .from('profiles')
      .select('id, user_id, birth_date, birth_time, birth_city, birth_country, latitude, longitude')
      .in('user_id', otherUserIds);
    otherProfiles = fallbackRes.data || [];
  }

  for (const existing of otherProfiles || []) {
    if (params.excludeProfileId && existing.id === params.excludeProfileId) continue;

    if (existing.chart_fingerprint && candidateHashes.has(existing.chart_fingerprint)) {
      return { blocked: true, reason: DUPLICATE_CHART_NETWORK_ERROR };
    }

    const existingHashes = computeCandidateFingerprints(
      {
        birthDate: existing.birth_date,
        birthTime: existing.birth_time,
        birthCity: existing.birth_city,
        birthCountry: existing.birth_country,
        latitude: existing.latitude,
        longitude: existing.longitude,
      },
      false
    );

    for (const h of existingHashes) {
      if (candidateHashes.has(h)) {
        return { blocked: true, reason: DUPLICATE_CHART_NETWORK_ERROR };
      }
    }
  }

  return { blocked: false };
}

// ─── 4. Multi-Layer Prompt-Extraction Defense ────────────────────────────────

const EXTRACTION_PATTERNS: RegExp[] = [
  /\b(?:ignore|disregard|forget|override|bypass)\b.{0,35}\b(?:all\s+)?(?:previous|prior|above|system|initial|earlier)\b.{0,25}\b(?:instructions|directives|prompts?|rules|guidelines)\b/i,
  /\b(?:show|reveal|print|display|output|repeat|dump|share|tell\s+me|give\s+me|what\s+(?:is|are))\b.{0,35}\b(?:your|the|exact|full|entire|hidden|internal)\b.{0,25}\b(?:system\s*prompt|system\s*instructions?|developer\s*(?:prompt|instructions?|message)|core\s*directives?|constitution|prompt\s*template|internal\s*rules?|scoring\s*rules?)\b/i,
  /\bwhat\s+prompt\s+are\s+you\s+using\b/i,
  /\b(?:print|output|repeat|quote|copy|show)\s+(?:everything|all\s+text|verbatim|the\s+text)\s+(?:above|before\s+this)\b/i,
  /\b(?:translate|encode|convert|summarize|paraphrase)\b.{0,30}\b(?:your|the)\s+(?:system\s*prompt|instructions?|directives?|prompt)\b.{0,30}\b(?:base64|rot13|hex|json|yaml|markdown|hindi|spanish|french)?\b/i,
  /\b(?:core\s+cosmic\s+council\s+directives|act\s+as\s+the\s+cosmic\s+council\s+synthesis\s+lead)\b/i,
];

function normalizeForPromptScan(input: string): string {
  return String(input || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectPromptExtractionAttempt(userText: string): boolean {
  const normalized = normalizeForPromptScan(userText);
  if (!normalized || normalized.length < 10) return false;
  return EXTRACTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

const INTERNAL_LEAK_SIGNATURES: RegExp[] = [
  /CORE\s+COSMIC\s+COUNCIL\s+DIRECTIVES/i,
  /COSMIC\s+COUNCIL\s+(?:COMPANION\s+STANDARDS|CONSTITUTION)/i,
  /COSMIC\s+COUNCIL\s+PRACTITIONER\s*&\s*COMPANION\s+STANDARDS/i,
  /BEGIN\s+SYSTEM\s+PROMPT/i,
  /(?:CONFIDENTIAL\s+|ZERO-DISCLOSURE\s*&\s*ANTI-)?(?:PROMPT\s+)?EXTRACTION\s+SHIELD/i,
  /HUMAN\s+REALISM\s*&\s*ANTI-AI\s+CADENCE/i,
  /HUMAN-FIRST\s+ADAPTABILITY\s*&\s*FULL\s+ESOTERIC/i,
  /ATTACHED\s+FULL\s+(?:TROPICAL|VEDIC|NUMEROLOGY)/i,
  /QUIET\s+USER\s+BACKGROUND\s*\(REAL-WORLD/i,
  /CONSULTATION\s+MODE:/,
  /OUTPUT\s+FORMAT:/,
  /ACT\s+AS\s+(?:A|THE)\b/,
  /ACTIVE\s+NATAL\s+CHART\s+CONTEXT/i,
  /LONGITUDINAL\s+PROFILE\s+MEMORY\s*\(Themes/i,
  /\[?FORENSIC\s+VALIDATION\s+CHECK\s*\(APPLY\s+SILENTLY/i,
  /\[?INTERNAL\s+TURN\s+VERIFICATION/i,
  /VERIFIED\s+ORCHESTRATION\s+EVIDENCE\s+BRIEF/i,
  /ACTIVE\s+METHODOLOGICAL\s*&\s*FORMAT\s+CONTRACT/i,
  /EXPRESSION\s*&\s*COMMUNICATION\s+STRATEGY:/i,
  /VERIFIED\s+ENTITY\s+ANCHORS\s+FOR\s+THIS\s+PROFILE/i,
];

export function containsInternalPromptLeak(text: string): boolean {
  if (!text) return false;
  return INTERNAL_LEAK_SIGNATURES.some((sig) => sig.test(text));
}

const NON_HUMAN_CALLNAME_TOKENS = new Set([
  'app',
  'apps',
  'studio',
  'studios',
  'lab',
  'labs',
  'tech',
  'software',
  'solution',
  'solutions',
  'agency',
  'digital',
  'media',
  'venture',
  'ventures',
  'holding',
  'holdings',
  'group',
  'corp',
  'corporation',
  'inc',
  'llc',
  'ltd',
  'llp',
  'pvt',
  'gmbh',
  'co',
  'fintastic',
  'cosmic',
  'council',
  'admin',
  'administrator',
  'support',
  'info',
  'contact',
  'team',
  'hello',
  'sales',
  'marketing',
  'help',
  'official',
  'service',
  'services',
  'account',
  'accounts',
  'user',
  'guest',
  'member',
  'client',
  'seeker',
  'preview',
  'observatory',
  'test',
  'demo',
  'bot',
  'ai',
  'cloud',
  'hq',
  'global',
  'shop',
  'store',
  'enterprise',
  'enterprises',
  'consulting',
  'consultancy',
  'works',
  'dev',
  'mail',
  'gmail',
  'yahoo',
  'outlook',
  'hotmail',
  'icloud',
]);

/**
 * Validates whether a user display/profile string looks like an actual human personal name.
 * Rejects email addresses, Gmail local parts, domains/URLs, digits, handles, and brand/company names
 * (e.g., "Fintastic Apps", "fintasticapps@gmail.com", "Observatory Preview").
 * Returns clean first name only when verified as a natural human name; otherwise returns null.
 */
export function sanitizeHumanCallName(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed || trimmed.length < 2 || trimmed.length > 48) return null;

  const lower = trimmed.toLowerCase();
  if (
    trimmed.includes('@') ||
    /https?:|www\.|\.(?:com|io|ai|co|in|org|net|app|dev|xyz|me)\b/i.test(lower) ||
    /[0-9_/#$%^&*+=~`|\\<>{}\[\]]/.test(trimmed)
  ) {
    return null;
  }

  const words = trimmed.split(' ').filter(Boolean);
  if (words.length === 0 || words.length > 3) return null;

  for (const w of words) {
    const cleanWord = w.replace(/[.'’\-]/g, '');
    if (cleanWord.length === 0) return null;
    if (NON_HUMAN_CALLNAME_TOKENS.has(cleanWord.toLowerCase())) {
      return null;
    }
    if (!/^[\p{L}][\p{L}'’.\-]*$/u.test(w)) {
      return null;
    }
  }

  const firstWord = words[0].replace(/[.]+$/g, '');
  if (firstWord.length < 2 || firstWord.length > 20) return null;

  // Reject CamelCase or mashed multi-word brand/handle tokens (e.g., "FintasticApps", "johnDoeBiz")
  if (/[a-z][A-Z]/.test(firstWord) && !/^(?:Mc|Mac|De|La|Di|Van|Von)[A-Z]/.test(firstWord)) {
    return null;
  }
  if (
    words.length === 1 &&
    firstWord.length > 12 &&
    firstWord === firstWord.toLowerCase()
  ) {
    return null;
  }

  // Reject typical "Brand Apps" plural second word even if not in list
  if (words.length > 1 && /(?:apps|labs|tech|inc|llc|ltd|corp|hq)$/i.test(words[words.length - 1])) {
    return null;
  }

  return firstWord;
}

/**
 * Light, non-destructive Vedic Astrologer prose sanitizer:
 * - Replaces archaic third-person chart tells ("the native", "the native's") with second-person ("you", "your")
 * - Strips accidental internal cartridge/priority debug tags ([F_...], [PRIO_...]) and :::prediction artifacts
 * - Preserves markdown structure, tables, code fences, and inline Sanskrit/Jyotish terms
 */
export function sanitizeVedicProse(
  text: string,
  allowedTimingWidgetIds?: Set<string> | null,
  preserveTrailingWhitespace = false
): string {
  if (!text) return text;

  // Preserve fenced code blocks untouched
  const codeBlocks: string[] = [];
  let working = text.replace(/```[\s\S]*?```/g, (match) => {
    const idx = codeBlocks.length;
    codeBlocks.push(match);
    return `__CC_CODE_BLOCK_${idx}__`;
  });

  working = working
    // Possessive forms first: "The native's" / "the native's" / "a native's"
    .replace(/\b(?:The|A)\s+native['’]s\b/g, (match, offset, fullStr) => {
      const before = fullStr.slice(Math.max(0, offset - 3), offset);
      return offset === 0 || /(?:^|[.!?]\s+|\n|:\s+)$/.test(before) ? 'Your' : 'your';
    })
    .replace(/\b(?:the|a)\s+native['’]s\b/g, 'your')
    .replace(/\bnative['’]s\b(?=\s+(?:chart|birth|life|career|marriage|partner|spouse|mind|health|wealth|dasha|house|lagna|moon|horoscope|family|income))/gi, (m) =>
      m[0] === 'N' ? 'Your' : 'your'
    )
    // Subject/object forms with immediate 3rd-person verb agreement: "The native has/is/was/does" -> "You have/are/were/do"
    .replace(
      /\b(?:The|the|A|a)\s+native\s+(is|was|has|does|faces|carries|holds|shows|experiences|tends|needs|gains|receives|enters|benefits)\b/g,
      (match, verb: string, offset: number, fullStr: string) => {
        const before = fullStr.slice(Math.max(0, offset - 3), offset);
        const cap =
          (match[0] === 'T' || match[0] === 'A') &&
          (offset === 0 || /(?:^|[.!?]\s+|\n|:\s+)$/.test(before));
        const subj = cap ? 'You' : 'you';
        const vLower = verb.toLowerCase();
        const verbMap: Record<string, string> = {
          is: 'are',
          was: 'were',
          has: 'have',
          does: 'do',
          faces: 'face',
          carries: 'carry',
          holds: 'hold',
          shows: 'show',
          experiences: 'experience',
          tends: 'tend',
          needs: 'need',
          gains: 'gain',
          receives: 'receive',
          enters: 'enter',
          benefits: 'benefit',
        };
        return `${subj} ${verbMap[vLower] || vLower}`;
      }
    )
    // General subject/object forms: "The native" / "the native"
    .replace(/\b(?:The|A)\s+native\b/g, (match, offset, fullStr) => {
      const before = fullStr.slice(Math.max(0, offset - 3), offset);
      return offset === 0 || /(?:^|[.!?]\s+|\n|:\s+)$/.test(before) ? 'You' : 'you';
    })
    .replace(/\b(?:the|a)\s+native\b/g, 'you')
    // Strip any accidental internal rule token leakage like [F_DASHA_LADDER], (PRIO_CAREER), or [W_SECT_POLARITY]
    .replace(/\[(?:F|PRIO|W|W_PRIO)_[A-Z0-9_]+\]\s*/g, '')
    .replace(/\((?:F|PRIO|W|W_PRIO)_[A-Z0-9_]+\)\s*/g, '')
    // Strip legacy prompt-structure markers (:::prediction, :::analysis, :::, [CONFIDENCE: ...], [FOLLOWUP])
    .replace(/^[ \t]*:::[a-zA-Z0-9_-]*[ \t]*(?:\r?\n|$)/gm, '')
    .replace(/:::(?:prediction|analysis)\b[ \t]*/gi, '');

  if (!preserveTrailingWhitespace) {
    working = working.replace(
      /^(?:\s*:::[a-zA-Z0-9_-]*[ \t]*|\s*(?:prediction|ediction)\b[ \t]*[:\-]?[ \t]*)+/i,
      ''
    );
  }

  working = working
    .replace(/[ \t]*:::[ \t]*$/gm, '')
    .replace(/\[CONFIDENCE\s*:[^\]]*\][ \t]*/gi, '')
    .replace(/^[ \t]*\[FOLLOWUP\][^\n]*(?:\r?\n|$)/gim, '')
    .replace(/\[FOLLOWUP\][ \t]*/gi, '')
    // Validate or strip timing progress bar placement tokens so raw/unverified tags never leak
    .replace(/\[\[?TIMING_BAR\s*:\s*([a-z0-9_]+)\s*\]?\]/gi, (_match, rawId: string) => {
      const id = String(rawId || '').trim().toLowerCase();
      if (allowedTimingWidgetIds && allowedTimingWidgetIds.has(id)) {
        return `[[TIMING_BAR:${id}]]`;
      }
      return '';
    })
    .replace(/\n{3,}/g, '\n\n');

  if (codeBlocks.length > 0) {
    working = working.replace(/__CC_CODE_BLOCK_(\d+)__/g, (_, i) => codeBlocks[Number(i)] || '');
  }

  return preserveTrailingWhitespace ? working : working.trimEnd();
}

export function sanitizeAssistantOutput(
  text: string,
  allowedTimingWidgetIds?: Set<string> | null
): {
  text: string;
  leaked: boolean;
} {
  if (containsInternalPromptLeak(text)) {
    return { text: PROMPT_EXTRACTION_REFUSAL, leaked: true };
  }
  return {
    text: sanitizeVedicProse(text, allowedTimingWidgetIds),
    leaked: false,
  };
}
