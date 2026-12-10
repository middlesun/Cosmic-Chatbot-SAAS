import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  decryptSecret,
  encryptSecret,
  maskSecretKey,
  readPlatformSettingJson,
  savePlatformSetting,
} from './platformSettings';
import type {
  KnowledgeApiErrorCategory,
  KnowledgeApiLogRecord,
  KnowledgeSourceType,
  KnowledgeYouTubeAvailability,
} from '../../lib/knowledgeTypes';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const YOUTUBE_TEST_CHANNEL_ID = 'UC_x5XG1OV2P6uZZ5FSM9Ttw';
const ESTIMATED_DAILY_QUOTA_LIMIT = 10_000;
const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
]);

interface StoredYouTubeApiKeyEntry {
  id: string;
  label?: string | null;
  encrypted: string;
  last4: string;
  added_at?: string;
}

interface StoredYouTubeApiSettings {
  youtube_api_key_encrypted?: string | null;
  youtube_api_key_last4?: string | null;
  youtube_api_keys?: StoredYouTubeApiKeyEntry[];
}

export interface YouTubeApiKeySummary {
  id: string;
  label: string | null;
  source: 'database' | 'env';
  maskedKey: string;
  last4: string;
  status: 'active' | 'cooldown';
  cooldownUntil: string | null;
  lastErrorCategory: KnowledgeApiErrorCategory | null;
  lastErrorMessage: string | null;
  addedAt: string | null;
}

export interface YouTubeSettingsStatus {
  keySource: 'database' | 'env' | 'none';
  maskedKey: string | null;
  hasDatabaseOverride: boolean;
  hasEnvKey: boolean;
  totalConfiguredKeys: number;
  activeHealthyKeys: number;
  keys: YouTubeApiKeySummary[];
  estimatedDailyQuotaLimit: number;
  quotaUsedLast24h: number;
  recentErrors: KnowledgeApiLogRecord[];
}

export interface YouTubeKeyTestItem {
  id: string;
  label: string | null;
  source: 'database' | 'env';
  maskedKey: string;
  ok: boolean;
  latencyMs: number;
  errorCategory?: KnowledgeApiErrorCategory | null;
  errorMessage?: string | null;
}

export interface YouTubeConnectionTestResult {
  ok: boolean;
  keySource: 'database' | 'env' | 'none';
  latencyMs: number;
  errorCategory?: KnowledgeApiErrorCategory | null;
  errorMessage?: string | null;
  results?: YouTubeKeyTestItem[];
  workingKeysCount?: number;
}

export interface ParsedYouTubeSource {
  rawInput: string;
  sourceType: KnowledgeSourceType;
  youtubeSourceId: string;
  normalizedUrl: string;
  lookupKind?: 'id' | 'forHandle' | 'forUsername' | 'customSlug';
  lookupValue?: string;
  isShortUrl?: boolean;
}

export interface ParsedYouTubeSourceBatch {
  valid: ParsedYouTubeSource[];
  invalid: Array<{ rawInput: string; error: string }>;
}

export interface ResolvedYouTubeChannel {
  channelId: string;
  channelTitle: string;
  uploadsPlaylistId: string;
}

export interface YouTubePlaylistPageItem {
  videoId: string;
  position: number;
  title: string;
  thumbnailUrl?: string | null;
  publishedAt?: string | null;
}

export interface YouTubePlaylistPageResult {
  playlistId: string;
  playlistTitle: string | null;
  channelId: string | null;
  channelTitle: string | null;
  items: YouTubePlaylistPageItem[];
  nextPageToken: string | null;
  totalResults: number | null;
}

export interface YouTubeFetchedVideoMetadata {
  youtube_video_id: string;
  title: string;
  thumbnail_url: string;
  duration_sec: number | null;
  channel_id: string | null;
  channel_title: string | null;
  published_at: string | null;
  embeddable: boolean;
  yt_availability: KnowledgeYouTubeAvailability;
  default_language: string;
  raw_description: string;
  raw_tags: string[];
  description_excerpt: string;
  tags_excerpt: string[];
}

export class YouTubeEngineError extends Error {
  readonly category: KnowledgeApiErrorCategory;
  readonly statusCode: number | null;

  constructor(
    category: KnowledgeApiErrorCategory,
    message: string,
    statusCode: number | null = null
  ) {
    super(sanitizeErrorText(message));
    this.name = 'YouTubeEngineError';
    this.category = category;
    this.statusCode = statusCode;
  }
}

export function sanitizeErrorText(text: string): string {
  return String(text || '')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_API_KEY]')
    .slice(0, 400);
}

function maskYouTubeKey(
  rawKey?: string | null,
  last4Override?: string | null
): string | null {
  if (rawKey && rawKey.trim().length >= 8) {
    return maskSecretKey(rawKey, null);
  }
  if (last4Override) {
    return `AIza••••••${last4Override}`;
  }
  return null;
}

interface ResolvedCandidateKey {
  id: string;
  label: string | null;
  source: 'database' | 'env';
  apiKey: string;
  maskedKey: string;
  last4: string;
  addedAt: string | null;
}

interface KeyCooldownEntry {
  untilMs: number;
  category: KnowledgeApiErrorCategory;
  message: string;
}

const keyCooldownMap = new Map<string, KeyCooldownEntry>();

function clearAllKeyCooldowns(): void {
  keyCooldownMap.clear();
}

function clearKeyCooldown(keyId: string): void {
  keyCooldownMap.delete(keyId);
}

function cooldownDurationMsForCategory(category: KnowledgeApiErrorCategory): number {
  switch (category) {
    case 'invalid_credentials':
    case 'forbidden_or_disabled':
      return 60 * 60 * 1000;
    case 'quota_exceeded':
      return 15 * 60 * 1000;
    case 'network_or_upstream':
      return 2 * 60 * 1000;
    default:
      return 0;
  }
}

function isFailoverEligibleCategory(category: KnowledgeApiErrorCategory): boolean {
  return (
    category === 'quota_exceeded' ||
    category === 'invalid_credentials' ||
    category === 'forbidden_or_disabled' ||
    category === 'network_or_upstream'
  );
}

function makeStableKeyId(source: 'database' | 'env', rawKey: string, idx: number): string {
  const last4 = rawKey.slice(-4);
  let hash = 2166136261;
  for (let i = 0; i < rawKey.length; i++) {
    hash ^= rawKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${source}_${(hash >>> 0).toString(36)}_${last4}_${idx}`;
}

function isValidYouTubeKeyFormat(raw: string): boolean {
  const clean = raw.trim();
  return clean.length >= 16 && clean.length <= 256 && !/\s/.test(clean);
}

function parseApiKeyTokens(rawInput: string | string[]): string[] {
  const rawTokens = Array.isArray(rawInput)
    ? rawInput.flatMap((v) => String(v || '').split(/[\r\n,;]+/))
    : String(rawInput || '').split(/[\r\n,;]+/);
  return rawTokens.map((t) => t.trim()).filter(Boolean);
}

function parseEnvYouTubeKeys(): string[] {
  const combined = [
    process.env.YOUTUBE_DATA_API_KEYS || '',
    process.env.YOUTUBE_DATA_API_KEY || '',
  ]
    .filter(Boolean)
    .join('\n');

  const seen = new Set<string>();
  const out: string[] = [];
  for (const token of parseApiKeyTokens(combined)) {
    if (!seen.has(token)) {
      seen.add(token);
      out.push(token);
    }
  }
  return out;
}

function extractStoredDbEntries(stored: StoredYouTubeApiSettings | null): StoredYouTubeApiKeyEntry[] {
  if (!stored) return [];
  const entries: StoredYouTubeApiKeyEntry[] = [];
  if (Array.isArray(stored.youtube_api_keys)) {
    for (const item of stored.youtube_api_keys) {
      if (item && typeof item.encrypted === 'string' && item.encrypted.trim()) {
        entries.push({
          id: String(item.id || `db_${item.last4 || entries.length}`),
          label: item.label ? String(item.label).trim().slice(0, 60) : null,
          encrypted: item.encrypted,
          last4: String(item.last4 || ''),
          added_at: item.added_at,
        });
      }
    }
  }
  // Backward compatibility with legacy single-key settings
  if (entries.length === 0 && stored.youtube_api_key_encrypted) {
    entries.push({
      id: `db_legacy_${stored.youtube_api_key_last4 || 'key'}`,
      label: 'Primary DB Key',
      encrypted: stored.youtube_api_key_encrypted,
      last4: String(stored.youtube_api_key_last4 || ''),
    });
  }
  return entries;
}

async function resolveAllYouTubeApiKeys(): Promise<{
  candidates: ResolvedCandidateKey[];
  keySource: 'database' | 'env' | 'none';
  maskedKey: string | null;
  hasDatabaseOverride: boolean;
  hasEnvKey: boolean;
}> {
  const stored = await readPlatformSettingJson<StoredYouTubeApiSettings>('youtube_api_settings');
  const dbEntries = extractStoredDbEntries(stored);
  const envRawKeys = parseEnvYouTubeKeys();

  const candidates: ResolvedCandidateKey[] = [];
  const seenPlainKeys = new Set<string>();
  let dbCount = 0;

  dbEntries.forEach((entry, idx) => {
    const plain = decryptSecret(entry.encrypted);
    if (!plain || !plain.trim() || seenPlainKeys.has(plain.trim())) return;
    const clean = plain.trim();
    seenPlainKeys.add(clean);
    dbCount++;
    const last4 = entry.last4 || clean.slice(-4);
    candidates.push({
      id: entry.id || makeStableKeyId('database', clean, idx),
      label: entry.label || `API Key #${dbCount}`,
      source: 'database',
      apiKey: clean,
      maskedKey: maskYouTubeKey(clean, last4) || `AIza••••••${last4}`,
      last4,
      addedAt: entry.added_at || null,
    });
  });

  let envCount = 0;
  envRawKeys.forEach((clean, idx) => {
    if (seenPlainKeys.has(clean)) return;
    seenPlainKeys.add(clean);
    envCount++;
    const last4 = clean.slice(-4);
    candidates.push({
      id: makeStableKeyId('env', clean, idx),
      label: envRawKeys.length > 1 ? `Env Key #${envCount}` : 'Environment Key',
      source: 'env',
      apiKey: clean,
      maskedKey: maskYouTubeKey(clean, last4) || `AIza••••••${last4}`,
      last4,
      addedAt: null,
    });
  });

  const hasDatabaseOverride = dbCount > 0;
  const hasEnvKey = envRawKeys.length > 0;
  const primary = candidates[0] || null;
  const keySource: 'database' | 'env' | 'none' = hasDatabaseOverride
    ? 'database'
    : hasEnvKey
    ? 'env'
    : 'none';

  return {
    candidates,
    keySource,
    maskedKey: primary ? primary.maskedKey : maskYouTubeKey(null, stored?.youtube_api_key_last4),
    hasDatabaseOverride,
    hasEnvKey,
  };
}

function pruneExpiredCooldowns(nowMs = Date.now()): void {
  for (const [keyId, entry] of keyCooldownMap.entries()) {
    if (entry.untilMs <= nowMs) {
      keyCooldownMap.delete(keyId);
    }
  }
}

export async function logYouTubeApiEvent(entry: {
  operation: string;
  quotaUnitsEstimated: number;
  statusCode?: number | null;
  errorCategory?: KnowledgeApiErrorCategory | null;
  errorMessage?: string | null;
  context?: Record<string, unknown>;
}): Promise<void> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;
  try {
    await supabaseAdmin.from('knowledge_api_logs').insert({
      operation: entry.operation.slice(0, 120),
      quota_units_estimated: Math.max(0, Math.trunc(entry.quotaUnitsEstimated)),
      status_code: entry.statusCode ?? null,
      error_category: entry.errorCategory ?? null,
      error_message: entry.errorMessage ? sanitizeErrorText(entry.errorMessage) : null,
      context_json: entry.context || {},
    });
  } catch {
    // Telemetry failures must never break caller execution
  }
}

export async function getYouTubeSettingsStatus(): Promise<YouTubeSettingsStatus> {
  const resolved = await resolveAllYouTubeApiKeys();
  const supabaseAdmin = getSupabaseAdmin();
  const nowMs = Date.now();
  pruneExpiredCooldowns(nowMs);

  let quotaUsedLast24h = 0;
  let recentErrors: KnowledgeApiLogRecord[] = [];

  if (supabaseAdmin) {
    const sinceIso = new Date(nowMs - 24 * 60 * 60 * 1000).toISOString();
    try {
      const [quotaRes, errRes] = await Promise.all([
        supabaseAdmin
          .from('knowledge_api_logs')
          .select('quota_units_estimated')
          .gte('created_at', sinceIso)
          .limit(1000),
        supabaseAdmin
          .from('knowledge_api_logs')
          .select(
            'id, operation, quota_units_estimated, status_code, error_category, error_message, context_json, created_at'
          )
          .not('error_category', 'is', null)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (!quotaRes.error && Array.isArray(quotaRes.data)) {
        for (const row of quotaRes.data) {
          quotaUsedLast24h += Number((row as { quota_units_estimated?: number }).quota_units_estimated || 0);
        }
      }
      if (!errRes.error && Array.isArray(errRes.data)) {
        recentErrors = errRes.data as unknown as KnowledgeApiLogRecord[];
      }
    } catch {
      // Return safe zeroes when telemetry table isn't migrated yet
    }
  }

  const keys: YouTubeApiKeySummary[] = resolved.candidates.map((cand) => {
    const cooldown = keyCooldownMap.get(cand.id);
    const inCooldown = Boolean(cooldown && cooldown.untilMs > nowMs);
    return {
      id: cand.id,
      label: cand.label,
      source: cand.source,
      maskedKey: cand.maskedKey,
      last4: cand.last4,
      status: inCooldown ? 'cooldown' : 'active',
      cooldownUntil: inCooldown && cooldown ? new Date(cooldown.untilMs).toISOString() : null,
      lastErrorCategory: cooldown?.category ?? null,
      lastErrorMessage: cooldown?.message ?? null,
      addedAt: cand.addedAt,
    };
  });

  const activeHealthyKeys = keys.filter((k) => k.status === 'active').length;

  return {
    keySource: resolved.keySource,
    maskedKey: resolved.maskedKey,
    hasDatabaseOverride: resolved.hasDatabaseOverride,
    hasEnvKey: resolved.hasEnvKey,
    totalConfiguredKeys: keys.length,
    activeHealthyKeys,
    keys,
    estimatedDailyQuotaLimit: ESTIMATED_DAILY_QUOTA_LIMIT,
    quotaUsedLast24h,
    recentErrors,
  };
}

function buildStoredPayloadFromEntries(entries: StoredYouTubeApiKeyEntry[]): StoredYouTubeApiSettings {
  const first = entries[0] || null;
  return {
    youtube_api_key_encrypted: first ? first.encrypted : null,
    youtube_api_key_last4: first ? first.last4 : null,
    youtube_api_keys: entries,
  };
}

export async function saveYouTubeApiKey(
  plainKey: string,
  adminUserId?: string | null
): Promise<{ ok: boolean; status?: YouTubeSettingsStatus; error?: string }> {
  const cleanKey = String(plainKey || '').trim();
  if (!isValidYouTubeKeyFormat(cleanKey)) {
    return { ok: false, error: 'YouTube Data API key format looks invalid.' };
  }

  const encrypted = encryptSecret(cleanKey);
  const last4 = cleanKey.slice(-4);
  const entry: StoredYouTubeApiKeyEntry = {
    id: makeStableKeyId('database', cleanKey, 0),
    label: 'API Key #1',
    encrypted,
    last4,
    added_at: new Date().toISOString(),
  };

  const saved = await savePlatformSetting(
    'youtube_api_settings',
    buildStoredPayloadFromEntries([entry]),
    adminUserId
  );

  if (!saved.ok) {
    return { ok: false, error: saved.error || 'Failed to save YouTube API key.' };
  }

  clearAllKeyCooldowns();
  return { ok: true, status: await getYouTubeSettingsStatus() };
}

export async function addYouTubeApiKeys(
  rawKeys: string | string[],
  label?: string | null,
  adminUserId?: string | null
): Promise<{
  ok: boolean;
  addedCount?: number;
  skippedDuplicates?: number;
  status?: YouTubeSettingsStatus;
  error?: string;
}> {
  const tokens = parseApiKeyTokens(rawKeys);
  if (tokens.length === 0) {
    return { ok: false, error: 'Enter at least one YouTube Data API key.' };
  }

  const invalid = tokens.filter((t) => !isValidYouTubeKeyFormat(t));
  if (invalid.length > 0) {
    return {
      ok: false,
      error: `${invalid.length} API key${invalid.length === 1 ? '' : 's'} had an invalid format.`,
    };
  }

  const stored = await readPlatformSettingJson<StoredYouTubeApiSettings>('youtube_api_settings');
  const existingEntries = extractStoredDbEntries(stored);
  const existingPlainSet = new Set<string>();
  for (const entry of existingEntries) {
    const decrypted = decryptSecret(entry.encrypted);
    if (decrypted) existingPlainSet.add(decrypted.trim());
  }

  const nextEntries = [...existingEntries];
  let addedCount = 0;
  let skippedDuplicates = 0;
  const cleanLabel = label ? String(label).trim().slice(0, 60) : null;
  const nowIso = new Date().toISOString();

  for (const token of tokens) {
    if (existingPlainSet.has(token)) {
      skippedDuplicates++;
      continue;
    }
    existingPlainSet.add(token);
    const idx = nextEntries.length;
    const last4 = token.slice(-4);
    nextEntries.push({
      id: makeStableKeyId('database', token, idx),
      label:
        cleanLabel && tokens.length === 1
          ? cleanLabel
          : cleanLabel
          ? `${cleanLabel} #${addedCount + 1}`
          : `API Key #${idx + 1}`,
      encrypted: encryptSecret(token),
      last4,
      added_at: nowIso,
    });
    addedCount++;
  }

  if (addedCount === 0) {
    return {
      ok: false,
      error: 'All provided API keys are already saved in the configuration.',
    };
  }

  const saved = await savePlatformSetting(
    'youtube_api_settings',
    buildStoredPayloadFromEntries(nextEntries),
    adminUserId
  );

  if (!saved.ok) {
    return { ok: false, error: saved.error || 'Failed to save YouTube API keys.' };
  }

  clearAllKeyCooldowns();
  return {
    ok: true,
    addedCount,
    skippedDuplicates,
    status: await getYouTubeSettingsStatus(),
  };
}

export async function removeYouTubeApiKey(
  keyId: string,
  adminUserId?: string | null
): Promise<{ ok: boolean; status?: YouTubeSettingsStatus; error?: string }> {
  const targetId = String(keyId || '').trim();
  if (!targetId) {
    return { ok: false, error: 'Key identifier is required.' };
  }

  const stored = await readPlatformSettingJson<StoredYouTubeApiSettings>('youtube_api_settings');
  const existingEntries = extractStoredDbEntries(stored);
  const filtered = existingEntries.filter((entry) => entry.id !== targetId);

  if (filtered.length === existingEntries.length) {
    return { ok: false, error: 'API key was not found in database settings.' };
  }

  const saved = await savePlatformSetting(
    'youtube_api_settings',
    buildStoredPayloadFromEntries(filtered),
    adminUserId
  );

  if (!saved.ok) {
    return { ok: false, error: saved.error || 'Failed to remove YouTube API key.' };
  }

  clearKeyCooldown(targetId);
  return { ok: true, status: await getYouTubeSettingsStatus() };
}

export async function clearYouTubeApiKey(
  adminUserId?: string | null
): Promise<{ ok: boolean; status?: YouTubeSettingsStatus; error?: string }> {
  const saved = await savePlatformSetting(
    'youtube_api_settings',
    buildStoredPayloadFromEntries([]),
    adminUserId
  );

  if (!saved.ok) {
    return { ok: false, error: saved.error || 'Failed to clear YouTube API key override.' };
  }

  clearAllKeyCooldowns();
  return { ok: true, status: await getYouTubeSettingsStatus() };
}

export function categorizeYouTubeHttpError(
  statusCode: number,
  bodyPayload: unknown
): { category: KnowledgeApiErrorCategory; message: string } {
  const rawErr =
    bodyPayload && typeof bodyPayload === 'object' && 'error' in bodyPayload
      ? (bodyPayload as { error?: { message?: string; errors?: Array<{ reason?: string }> } }).error
      : null;

  const reason = String(rawErr?.errors?.[0]?.reason || '').toLowerCase();
  const message = sanitizeErrorText(
    rawErr?.message || `YouTube API returned HTTP ${statusCode}`
  );

  if (
    reason.includes('quotaexceeded') ||
    reason.includes('dailylimitexceeded') ||
    reason.includes('ratelimitexceeded') ||
    statusCode === 429
  ) {
    return { category: 'quota_exceeded', message };
  }

  if (
    statusCode === 401 ||
    reason.includes('keyinvalid') ||
    reason.includes('badrequest') && message.toLowerCase().includes('api key') ||
    message.toLowerCase().includes('api key not valid') ||
    message.toLowerCase().includes('api_key_invalid')
  ) {
    return { category: 'invalid_credentials', message };
  }

  if (
    reason.includes('accessnotconfigured') ||
    reason.includes('iprefererblocked') ||
    reason.includes('forbidden') ||
    statusCode === 403
  ) {
    return { category: 'forbidden_or_disabled', message };
  }

  if (
    statusCode === 404 ||
    reason.includes('notfound') ||
    reason.includes('playlistnotfound') ||
    reason.includes('channelnotfound')
  ) {
    return { category: 'unavailable_or_private', message };
  }

  return { category: 'network_or_upstream', message };
}

async function callSingleYouTubeKey<T>(
  candidate: ResolvedCandidateKey,
  operation: string,
  pathWithParams: string,
  quotaUnitsEstimated: number,
  context: Record<string, unknown>
): Promise<T> {
  const separator = pathWithParams.includes('?') ? '&' : '?';
  const requestUrl = `${YOUTUBE_API_BASE}${pathWithParams}${separator}key=${encodeURIComponent(candidate.apiKey)}`;
  const enrichedContext = {
    ...context,
    keyId: candidate.id,
    keyLast4: candidate.last4,
    keySource: candidate.source,
  };

  let res: Response;
  try {
    res = await globalThis.fetch(requestUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  } catch (networkErr) {
    const err = new YouTubeEngineError(
      'network_or_upstream',
      networkErr instanceof Error ? networkErr.message : 'Network error calling YouTube API'
    );
    await logYouTubeApiEvent({
      operation,
      quotaUnitsEstimated: 0,
      statusCode: null,
      errorCategory: err.category,
      errorMessage: err.message,
      context: enrichedContext,
    });
    throw err;
  }

  let parsedBody: unknown = null;
  try {
    parsedBody = await res.json();
  } catch {
    parsedBody = null;
  }

  if (!res.ok) {
    const categorized = categorizeYouTubeHttpError(res.status, parsedBody);
    await logYouTubeApiEvent({
      operation,
      quotaUnitsEstimated,
      statusCode: res.status,
      errorCategory: categorized.category,
      errorMessage: categorized.message,
      context: enrichedContext,
    });
    throw new YouTubeEngineError(categorized.category, categorized.message, res.status);
  }

  clearKeyCooldown(candidate.id);
  await logYouTubeApiEvent({
    operation,
    quotaUnitsEstimated,
    statusCode: res.status,
    errorCategory: null,
    errorMessage: null,
    context: enrichedContext,
  });

  return parsedBody as T;
}

async function callYouTubeApi<T>(
  operation: string,
  pathWithParams: string,
  quotaUnitsEstimated: number,
  context: Record<string, unknown> = {}
): Promise<T> {
  const { candidates } = await resolveAllYouTubeApiKeys();
  if (candidates.length === 0) {
    const err = new YouTubeEngineError(
      'invalid_credentials',
      'YouTube Data API key is not configured.'
    );
    await logYouTubeApiEvent({
      operation,
      quotaUnitsEstimated: 0,
      statusCode: null,
      errorCategory: err.category,
      errorMessage: err.message,
      context,
    });
    throw err;
  }

  const nowMs = Date.now();
  pruneExpiredCooldowns(nowMs);

  const uncooled = candidates.filter((c) => {
    const cd = keyCooldownMap.get(c.id);
    return !cd || cd.untilMs <= nowMs;
  });
  // If every key was cooled down earlier (or transient recovery occurred), allow probing from top
  const attemptOrder = uncooled.length > 0 ? uncooled : candidates;
  const newCooldownsThisCall: string[] = [];
  let lastError: YouTubeEngineError | null = null;

  for (let i = 0; i < attemptOrder.length; i++) {
    const cand = attemptOrder[i];
    try {
      return await callSingleYouTubeKey<T>(
        cand,
        operation,
        pathWithParams,
        quotaUnitsEstimated,
        {
          ...context,
          failoverAttempt: i + 1,
          failoverPoolSize: attemptOrder.length,
        }
      );
    } catch (err) {
      const ytErr =
        err instanceof YouTubeEngineError
          ? err
          : new YouTubeEngineError(
              'network_or_upstream',
              err instanceof Error ? err.message : 'YouTube API error'
            );
      lastError = ytErr;

      // Do not burn other keys on 404/unavailable content errors
      if (!isFailoverEligibleCategory(ytErr.category)) {
        throw ytErr;
      }

      const cooldownMs = cooldownDurationMsForCategory(ytErr.category);
      if (cooldownMs > 0) {
        keyCooldownMap.set(cand.id, {
          untilMs: Date.now() + cooldownMs,
          category: ytErr.category,
          message: ytErr.message,
        });
        newCooldownsThisCall.push(cand.id);
      }
    }
  }

  // If every attempted key failed in this call, don't leave single-key or transient failures permanently cooled
  if (newCooldownsThisCall.length === attemptOrder.length) {
    for (const id of newCooldownsThisCall) {
      keyCooldownMap.delete(id);
    }
  }

  throw (
    lastError ||
    new YouTubeEngineError('network_or_upstream', 'All configured YouTube Data API keys failed.')
  );
}

export async function testYouTubeConnection(options?: {
  keyId?: string;
}): Promise<YouTubeConnectionTestResult> {
  const started = Date.now();
  const resolved = await resolveAllYouTubeApiKeys();
  if (resolved.candidates.length === 0) {
    return {
      ok: false,
      keySource: 'none',
      latencyMs: Date.now() - started,
      errorCategory: 'invalid_credentials',
      errorMessage: 'No YouTube Data API key is configured.',
      results: [],
      workingKeysCount: 0,
    };
  }

  const targetCandidates = options?.keyId
    ? resolved.candidates.filter((c) => c.id === options.keyId)
    : resolved.candidates;

  if (targetCandidates.length === 0) {
    return {
      ok: false,
      keySource: resolved.keySource,
      latencyMs: Date.now() - started,
      errorCategory: 'invalid_credentials',
      errorMessage: 'Selected YouTube Data API key was not found.',
      results: [],
      workingKeysCount: 0,
    };
  }

  const results: YouTubeKeyTestItem[] = [];
  for (const cand of targetCandidates) {
    const keyStarted = Date.now();
    try {
      await callSingleYouTubeKey<{ items?: unknown[] }>(
        cand,
        'test_connection',
        `/channels?part=id&id=${YOUTUBE_TEST_CHANNEL_ID}`,
        1,
        { probe: true }
      );
      results.push({
        id: cand.id,
        label: cand.label,
        source: cand.source,
        maskedKey: cand.maskedKey,
        ok: true,
        latencyMs: Date.now() - keyStarted,
        errorCategory: null,
        errorMessage: null,
      });
    } catch (err) {
      const ytErr =
        err instanceof YouTubeEngineError
          ? err
          : new YouTubeEngineError(
              'network_or_upstream',
              err instanceof Error ? err.message : 'Connection test failed'
            );
      const cooldownMs = cooldownDurationMsForCategory(ytErr.category);
      if (cooldownMs > 0 && targetCandidates.length > 1) {
        keyCooldownMap.set(cand.id, {
          untilMs: Date.now() + cooldownMs,
          category: ytErr.category,
          message: ytErr.message,
        });
      }
      results.push({
        id: cand.id,
        label: cand.label,
        source: cand.source,
        maskedKey: cand.maskedKey,
        ok: false,
        latencyMs: Date.now() - keyStarted,
        errorCategory: ytErr.category,
        errorMessage: ytErr.message,
      });
    }
  }

  const workingKeysCount = results.filter((r) => r.ok).length;
  const firstFailed = results.find((r) => !r.ok);
  const firstSucceeded = results.find((r) => r.ok);
  const ok = workingKeysCount > 0;

  return {
    ok,
    keySource: firstSucceeded?.source || resolved.keySource,
    latencyMs: Date.now() - started,
    errorCategory: ok ? null : firstFailed?.errorCategory || 'network_or_upstream',
    errorMessage: ok
      ? null
      : firstFailed?.errorMessage || 'All tested YouTube Data API keys failed.',
    results,
    workingKeysCount,
  };
}

const VALID_VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VALID_CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{22}$/;
const VALID_PLAYLIST_ID_RE = /^(PL|UU|FL|OL|LL)[A-Za-z0-9_-]{10,}$/;

export function parseYouTubeSourceInput(rawInput: string): ParsedYouTubeSource {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    throw new YouTubeEngineError('invalid_source_url', 'Empty input provided.');
  }

  // Direct identifiers: @handle, UC..., PL..., or 11-char video ID
  if (trimmed.startsWith('@') && !trimmed.includes('/') && !trimmed.includes(' ')) {
    const handle = trimmed.replace(/^@+/, '');
    if (!/^[A-Za-z0-9._-]{3,60}$/.test(handle)) {
      throw new YouTubeEngineError('invalid_source_url', `Invalid channel handle: ${trimmed}`);
    }
    return {
      rawInput: trimmed,
      sourceType: 'channel',
      youtubeSourceId: `handle:@${handle.toLowerCase()}`,
      normalizedUrl: `https://www.youtube.com/@${handle}`,
      lookupKind: 'forHandle',
      lookupValue: `@${handle}`,
    };
  }

  if (VALID_CHANNEL_ID_RE.test(trimmed)) {
    return {
      rawInput: trimmed,
      sourceType: 'channel',
      youtubeSourceId: trimmed,
      normalizedUrl: `https://www.youtube.com/channel/${trimmed}`,
      lookupKind: 'id',
      lookupValue: trimmed,
    };
  }

  if (VALID_PLAYLIST_ID_RE.test(trimmed)) {
    return {
      rawInput: trimmed,
      sourceType: 'playlist',
      youtubeSourceId: trimmed,
      normalizedUrl: `https://www.youtube.com/playlist?list=${trimmed}`,
    };
  }

  if (VALID_VIDEO_ID_RE.test(trimmed)) {
    return {
      rawInput: trimmed,
      sourceType: 'single_video',
      youtubeSourceId: trimmed,
      normalizedUrl: `https://www.youtube.com/watch?v=${trimmed}`,
    };
  }

  let parsedUrl: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsedUrl = new URL(withProtocol);
  } catch {
    throw new YouTubeEngineError('invalid_source_url', `Unrecognized YouTube URL: ${trimmed}`);
  }

  const host = parsedUrl.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    throw new YouTubeEngineError(
      'invalid_source_url',
      `Unsupported domain '${host}'. Only official YouTube URLs are permitted.`
    );
  }

  const pathname = parsedUrl.pathname.replace(/\/+$/, '');
  const listParam = parsedUrl.searchParams.get('list')?.trim() || '';
  const vParam = parsedUrl.searchParams.get('v')?.trim() || '';
  const isEphemeralMixList = /^RD/i.test(listParam) || /^WL$/i.test(listParam);
  const isChannelPath =
    pathname.startsWith('/channel/') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/c/') ||
    pathname.startsWith('/user/');

  // Dedicated playlist URL (/playlist?list=...) or video URL inside a playlist (?v=...&list=PL...)
  if (
    pathname === '/playlist' ||
    (listParam && !isEphemeralMixList && !isChannelPath && (host === 'youtu.be' || pathname === '/watch' || !vParam))
  ) {
    if (!/^[A-Za-z0-9_-]{10,}$/.test(listParam)) {
      if (pathname === '/playlist' || !vParam) {
        throw new YouTubeEngineError('invalid_source_url', `Invalid YouTube playlist ID: ${trimmed}`);
      }
    } else {
      return {
        rawInput: trimmed,
        sourceType: 'playlist',
        youtubeSourceId: listParam,
        normalizedUrl: `https://www.youtube.com/playlist?list=${listParam}`,
      };
    }
  }

  // youtu.be/<id>
  if (host === 'youtu.be') {
    const seg = pathname.replace(/^\//, '').split('/')[0] || '';
    if (!VALID_VIDEO_ID_RE.test(seg)) {
      throw new YouTubeEngineError('invalid_source_url', `Invalid youtu.be video ID: ${trimmed}`);
    }
    return {
      rawInput: trimmed,
      sourceType: 'single_video',
      youtubeSourceId: seg,
      normalizedUrl: `https://www.youtube.com/watch?v=${seg}`,
    };
  }

  // Video URLs: /watch?v=, /shorts/<id>, /embed/<id>, /live/<id>
  if (pathname === '/watch' && vParam) {
    if (!VALID_VIDEO_ID_RE.test(vParam)) {
      throw new YouTubeEngineError('invalid_source_url', `Invalid YouTube video ID: ${trimmed}`);
    }
    return {
      rawInput: trimmed,
      sourceType: 'single_video',
      youtubeSourceId: vParam,
      normalizedUrl: `https://www.youtube.com/watch?v=${vParam}`,
    };
  }

  const videoPathMatch = pathname.match(/^\/(shorts|embed|live|v)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
  if (videoPathMatch) {
    const kind = videoPathMatch[1];
    const videoId = videoPathMatch[2];
    return {
      rawInput: trimmed,
      sourceType: 'single_video',
      youtubeSourceId: videoId,
      normalizedUrl: `https://www.youtube.com/watch?v=${videoId}`,
      isShortUrl: kind === 'shorts',
    };
  }

  // Channel URLs: /@handle, /channel/UC..., /c/name, /user/name
  const handleMatch = pathname.match(/^\/(@[A-Za-z0-9._-]{3,60})(?:\/.*)?$/);
  if (handleMatch) {
    const handle = handleMatch[1];
    return {
      rawInput: trimmed,
      sourceType: 'channel',
      youtubeSourceId: `handle:${handle.toLowerCase()}`,
      normalizedUrl: `https://www.youtube.com/${handle}`,
      lookupKind: 'forHandle',
      lookupValue: handle,
    };
  }

  const channelIdMatch = pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})(?:\/.*)?$/);
  if (channelIdMatch) {
    const channelId = channelIdMatch[1];
    return {
      rawInput: trimmed,
      sourceType: 'channel',
      youtubeSourceId: channelId,
      normalizedUrl: `https://www.youtube.com/channel/${channelId}`,
      lookupKind: 'id',
      lookupValue: channelId,
    };
  }

  const userMatch = pathname.match(/^\/user\/([A-Za-z0-9._-]{2,80})(?:\/.*)?$/);
  if (userMatch) {
    const username = userMatch[1];
    return {
      rawInput: trimmed,
      sourceType: 'channel',
      youtubeSourceId: `user:${username.toLowerCase()}`,
      normalizedUrl: `https://www.youtube.com/user/${username}`,
      lookupKind: 'forUsername',
      lookupValue: username,
    };
  }

  const customMatch = pathname.match(/^\/c\/([A-Za-z0-9._-]{2,80})(?:\/.*)?$/);
  if (customMatch) {
    const slug = customMatch[1];
    return {
      rawInput: trimmed,
      sourceType: 'channel',
      youtubeSourceId: `custom:${slug.toLowerCase()}`,
      normalizedUrl: `https://www.youtube.com/c/${slug}`,
      lookupKind: 'customSlug',
      lookupValue: slug,
    };
  }

  throw new YouTubeEngineError(
    'invalid_source_url',
    `Unsupported YouTube URL path '${pathname}'. Paste a channel, playlist, or video URL.`
  );
}

export function parseYouTubeSourceBatch(rawInputs: string | string[]): ParsedYouTubeSourceBatch {
  const tokens = Array.isArray(rawInputs)
    ? rawInputs.flatMap((item) => String(item || '').split(/[\r\n,]+/))
    : String(rawInputs || '').split(/[\r\n,]+/);

  const valid: ParsedYouTubeSource[] = [];
  const invalid: Array<{ rawInput: string; error: string }> = [];
  const seenKeys = new Set<string>();

  for (const token of tokens) {
    const clean = token.trim();
    if (!clean) continue;
    try {
      const parsed = parseYouTubeSourceInput(clean);
      const dedupeKey = `${parsed.sourceType}:${parsed.youtubeSourceId}`;
      if (!seenKeys.has(dedupeKey)) {
        seenKeys.add(dedupeKey);
        valid.push(parsed);
      }
    } catch (err) {
      invalid.push({
        rawInput: clean,
        error: err instanceof Error ? err.message : 'Invalid YouTube source',
      });
    }
  }

  return { valid, invalid };
}

export function parseIsoDurationToSeconds(iso: string | null | undefined): number | null {
  if (!iso || typeof iso !== 'string') return null;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

interface YouTubeChannelsApiResponse {
  items?: Array<{
    id?: string;
    snippet?: { title?: string };
    contentDetails?: {
      relatedPlaylists?: { uploads?: string };
    };
  }>;
}

export async function resolveChannelUploadsPlaylist(
  source: ParsedYouTubeSource
): Promise<ResolvedYouTubeChannel> {
  if (source.sourceType !== 'channel') {
    throw new YouTubeEngineError('invalid_source_url', 'Expected a channel source.');
  }

  const queryChannel = async (paramName: string, paramValue: string) => {
    return callYouTubeApi<YouTubeChannelsApiResponse>(
      'channels_list',
      `/channels?part=snippet,contentDetails&${paramName}=${encodeURIComponent(paramValue)}`,
      1,
      { lookupKind: paramName, lookupValue: paramValue }
    );
  };

  let resp: YouTubeChannelsApiResponse;
  if (source.lookupKind === 'id' && source.lookupValue) {
    resp = await queryChannel('id', source.lookupValue);
  } else if (source.lookupKind === 'forHandle' && source.lookupValue) {
    resp = await queryChannel('forHandle', source.lookupValue);
  } else if (source.lookupKind === 'forUsername' && source.lookupValue) {
    resp = await queryChannel('forUsername', source.lookupValue);
  } else if (source.lookupKind === 'customSlug' && source.lookupValue) {
    // Try modern handle lookup first, then legacy username (never search.list)
    resp = await queryChannel('forHandle', `@${source.lookupValue}`);
    if (!resp.items || resp.items.length === 0) {
      resp = await queryChannel('forUsername', source.lookupValue);
    }
  } else {
    throw new YouTubeEngineError('invalid_source_url', 'Unsupported channel lookup shape.');
  }

  const item = resp.items?.[0];
  const uploadsPlaylistId = item?.contentDetails?.relatedPlaylists?.uploads || '';
  if (!item?.id || !uploadsPlaylistId) {
    throw new YouTubeEngineError(
      'unavailable_or_private',
      `Channel not found or uploads playlist unavailable for ${source.normalizedUrl}.`,
      404
    );
  }

  return {
    channelId: item.id,
    channelTitle: item.snippet?.title || source.lookupValue || item.id,
    uploadsPlaylistId,
  };
}

interface YouTubePlaylistItemsApiResponse {
  nextPageToken?: string;
  pageInfo?: { totalResults?: number };
  items?: Array<{
    snippet?: {
      title?: string;
      position?: number;
      channelId?: string;
      channelTitle?: string;
      playlistId?: string;
      resourceId?: { kind?: string; videoId?: string };
    };
    contentDetails?: { videoId?: string };
  }>;
}

interface YouTubePlaylistsApiResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      channelId?: string;
      channelTitle?: string;
    };
  }>;
}

export async function fetchPlaylistHeader(playlistId: string): Promise<{
  title: string | null;
  channelId: string | null;
  channelTitle: string | null;
}> {
  const data = await callYouTubeApi<YouTubePlaylistsApiResponse>(
    'playlists_list',
    `/playlists?part=snippet&id=${encodeURIComponent(playlistId)}`,
    1,
    { playlistId }
  );
  const first = data.items?.[0];
  return {
    title: first?.snippet?.title || null,
    channelId: first?.snippet?.channelId || null,
    channelTitle: first?.snippet?.channelTitle || null,
  };
}

export async function fetchPlaylistPage(
  playlistId: string,
  pageToken?: string | null
): Promise<YouTubePlaylistPageResult> {
  const tokenQuery = pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '';
  const data = await callYouTubeApi<YouTubePlaylistItemsApiResponse>(
    'playlist_items_list',
    `/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}${tokenQuery}`,
    1,
    { playlistId, hasPageToken: Boolean(pageToken) }
  );

  const items: YouTubePlaylistPageItem[] = [];
  let channelId: string | null = null;
  let channelTitle: string | null = null;

  for (const raw of data.items || []) {
    const vid =
      raw.contentDetails?.videoId ||
      raw.snippet?.resourceId?.videoId ||
      '';
    if (!VALID_VIDEO_ID_RE.test(vid)) continue;
    if (!channelId && raw.snippet?.channelId) {
      channelId = raw.snippet.channelId;
    }
    if (!channelTitle && raw.snippet?.channelTitle) {
      channelTitle = raw.snippet.channelTitle;
    }
    const snippet = raw.snippet;
    const itemThumb =
      (snippet as { thumbnails?: { high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } } })
        ?.thumbnails?.high?.url ||
      (snippet as { thumbnails?: { medium?: { url?: string } } })?.thumbnails?.medium?.url ||
      (snippet as { thumbnails?: { default?: { url?: string } } })?.thumbnails?.default?.url ||
      `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
    const itemPublishedAt =
      (raw.contentDetails as { videoPublishedAt?: string } | undefined)?.videoPublishedAt ||
      (snippet as { publishedAt?: string } | undefined)?.publishedAt ||
      null;
    items.push({
      videoId: vid,
      position: Number.isFinite(raw.snippet?.position) ? Number(raw.snippet?.position) : items.length,
      title: String(raw.snippet?.title || ''),
      thumbnailUrl: itemThumb,
      publishedAt: itemPublishedAt,
    });
  }

  return {
    playlistId,
    playlistTitle: null,
    channelId,
    channelTitle,
    items,
    nextPageToken: data.nextPageToken || null,
    totalResults: typeof data.pageInfo?.totalResults === 'number' ? data.pageInfo.totalResults : null,
  };
}

interface YouTubeVideosApiResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      description?: string;
      tags?: string[];
      channelId?: string;
      channelTitle?: string;
      publishedAt?: string;
      defaultAudioLanguage?: string;
      defaultLanguage?: string;
      thumbnails?: {
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
    contentDetails?: {
      duration?: string;
    };
    status?: {
      privacyStatus?: string;
      embeddable?: boolean;
      uploadStatus?: string;
    };
  }>;
}

export async function fetchVideosMetadataBatch(
  videoIds: string[]
): Promise<{
  found: YouTubeFetchedVideoMetadata[];
  missingVideoIds: string[];
}> {
  const uniqueIds = Array.from(
    new Set(videoIds.map((id) => id.trim()).filter((id) => VALID_VIDEO_ID_RE.test(id)))
  ).slice(0, 50);

  if (uniqueIds.length === 0) {
    return { found: [], missingVideoIds: [] };
  }

  const data = await callYouTubeApi<YouTubeVideosApiResponse>(
    'videos_list_batch',
    `/videos?part=snippet,contentDetails,status&id=${encodeURIComponent(uniqueIds.join(','))}`,
    1,
    { batchCount: uniqueIds.length }
  );

  const found: YouTubeFetchedVideoMetadata[] = [];
  const returnedSet = new Set<string>();

  for (const raw of data.items || []) {
    const id = String(raw.id || '').trim();
    if (!VALID_VIDEO_ID_RE.test(id)) continue;
    returnedSet.add(id);

    const snippet = raw.snippet || {};
    const status = raw.status || {};
    const privacy = String(status.privacyStatus || 'public').toLowerCase();
    const uploadStatus = String(status.uploadStatus || 'processed').toLowerCase();

    const availability: KnowledgeYouTubeAvailability =
      uploadStatus === 'deleted'
        ? 'deleted'
        : privacy === 'private'
        ? 'private'
        : uploadStatus === 'rejected' || uploadStatus === 'failed'
        ? 'unavailable'
        : 'ok';

    const rawDesc = String(snippet.description || '');
    const rawTags = Array.isArray(snippet.tags)
      ? snippet.tags.map((t) => String(t).trim()).filter(Boolean)
      : [];

    const officialThumb =
      snippet.thumbnails?.high?.url ||
      snippet.thumbnails?.medium?.url ||
      snippet.thumbnails?.default?.url ||
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

    const explicitLang = String(
      snippet.defaultAudioLanguage || snippet.defaultLanguage || ''
    )
      .trim()
      .toLowerCase();

    const inferredLang = explicitLang
      ? explicitLang.slice(0, 12)
      : inferLanguageFromYouTubeText(`${snippet.title || ''} ${rawDesc}`);

    found.push({
      youtube_video_id: id,
      title: String(snippet.title || '').trim(),
      thumbnail_url: officialThumb,
      duration_sec: parseIsoDurationToSeconds(raw.contentDetails?.duration),
      channel_id: snippet.channelId || null,
      channel_title: snippet.channelTitle || null,
      published_at: snippet.publishedAt || null,
      embeddable: status.embeddable !== false,
      yt_availability: availability,
      default_language: inferredLang,
      raw_description: rawDesc,
      raw_tags: rawTags,
      description_excerpt: rawDesc.replace(/\s+/g, ' ').trim().slice(0, 800),
      tags_excerpt: rawTags.slice(0, 25).map((t) => t.slice(0, 60)),
    });
  }

  const missingVideoIds = uniqueIds.filter((id) => !returnedSet.has(id));
  return { found, missingVideoIds };
}

export function inferLanguageFromYouTubeText(rawText: string): string {
  const text = String(rawText || '');
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  if (/[\u0600-\u06FF]/.test(text)) return 'ur';
  if (/[\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF\u0E00-\u0E7F]/.test(text)) {
    return 'non-en';
  }
  const hasHinglishInterrogative =
    /\b(?:kya|kaise|kaun|kaisa|kyu|kyunki|kab|kahan|hamare|aapka|aapke|janam|kundali)\b/i.test(
      text
    );
  const particleMatches = text.match(
    /\b(?:mein|ka|ki|ke|ko|se|aur|hai|hain|hota|hoti|milega|banega|faladesh)\b/gi
  );
  if (hasHinglishInterrogative && (particleMatches?.length ?? 0) >= 2) {
    return 'hi';
  }
  return 'en';
}
