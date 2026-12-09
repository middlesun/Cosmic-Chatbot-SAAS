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

interface StoredYouTubeApiSettings {
  youtube_api_key_encrypted?: string | null;
  youtube_api_key_last4?: string | null;
}

export interface YouTubeSettingsStatus {
  keySource: 'database' | 'env' | 'none';
  maskedKey: string | null;
  hasDatabaseOverride: boolean;
  hasEnvKey: boolean;
  estimatedDailyQuotaLimit: number;
  quotaUsedLast24h: number;
  recentErrors: KnowledgeApiLogRecord[];
}

export interface YouTubeConnectionTestResult {
  ok: boolean;
  keySource: 'database' | 'env' | 'none';
  latencyMs: number;
  errorCategory?: KnowledgeApiErrorCategory | null;
  errorMessage?: string | null;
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

async function resolveActiveYouTubeApiKey(): Promise<{
  apiKey: string | null;
  keySource: 'database' | 'env' | 'none';
  maskedKey: string | null;
  hasDatabaseOverride: boolean;
  hasEnvKey: boolean;
}> {
  const stored = await readPlatformSettingJson<StoredYouTubeApiSettings>('youtube_api_settings');
  const envKey = (process.env.YOUTUBE_DATA_API_KEY || '').trim() || null;

  let dbKey: string | null = null;
  if (stored?.youtube_api_key_encrypted) {
    dbKey = decryptSecret(stored.youtube_api_key_encrypted);
  }

  const activeKey = dbKey || envKey;
  const keySource: 'database' | 'env' | 'none' = dbKey
    ? 'database'
    : envKey
    ? 'env'
    : 'none';

  return {
    apiKey: activeKey,
    keySource,
    maskedKey: maskYouTubeKey(activeKey, stored?.youtube_api_key_last4),
    hasDatabaseOverride: Boolean(dbKey),
    hasEnvKey: Boolean(envKey),
  };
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
  const resolved = await resolveActiveYouTubeApiKey();
  const supabaseAdmin = getSupabaseAdmin();

  let quotaUsedLast24h = 0;
  let recentErrors: KnowledgeApiLogRecord[] = [];

  if (supabaseAdmin) {
    const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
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

  return {
    keySource: resolved.keySource,
    maskedKey: resolved.maskedKey,
    hasDatabaseOverride: resolved.hasDatabaseOverride,
    hasEnvKey: resolved.hasEnvKey,
    estimatedDailyQuotaLimit: ESTIMATED_DAILY_QUOTA_LIMIT,
    quotaUsedLast24h,
    recentErrors,
  };
}

export async function saveYouTubeApiKey(
  plainKey: string,
  adminUserId?: string | null
): Promise<{ ok: boolean; status?: YouTubeSettingsStatus; error?: string }> {
  const cleanKey = String(plainKey || '').trim();
  if (cleanKey.length < 16 || cleanKey.length > 256 || /\s/.test(cleanKey)) {
    return { ok: false, error: 'YouTube Data API key format looks invalid.' };
  }

  const encrypted = encryptSecret(cleanKey);
  const last4 = cleanKey.slice(-4);
  const saved = await savePlatformSetting(
    'youtube_api_settings',
    {
      youtube_api_key_encrypted: encrypted,
      youtube_api_key_last4: last4,
    } satisfies StoredYouTubeApiSettings,
    adminUserId
  );

  if (!saved.ok) {
    return { ok: false, error: saved.error || 'Failed to save YouTube API key.' };
  }

  return { ok: true, status: await getYouTubeSettingsStatus() };
}

export async function clearYouTubeApiKey(
  adminUserId?: string | null
): Promise<{ ok: boolean; status?: YouTubeSettingsStatus; error?: string }> {
  const saved = await savePlatformSetting(
    'youtube_api_settings',
    {
      youtube_api_key_encrypted: null,
      youtube_api_key_last4: null,
    } satisfies StoredYouTubeApiSettings,
    adminUserId
  );

  if (!saved.ok) {
    return { ok: false, error: saved.error || 'Failed to clear YouTube API key override.' };
  }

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

async function callYouTubeApi<T>(
  operation: string,
  pathWithParams: string,
  quotaUnitsEstimated: number,
  context: Record<string, unknown> = {}
): Promise<T> {
  const { apiKey } = await resolveActiveYouTubeApiKey();
  if (!apiKey) {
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

  const separator = pathWithParams.includes('?') ? '&' : '?';
  const requestUrl = `${YOUTUBE_API_BASE}${pathWithParams}${separator}key=${encodeURIComponent(apiKey)}`;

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
      context,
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
      context,
    });
    throw new YouTubeEngineError(categorized.category, categorized.message, res.status);
  }

  await logYouTubeApiEvent({
    operation,
    quotaUnitsEstimated,
    statusCode: res.status,
    errorCategory: null,
    errorMessage: null,
    context,
  });

  return parsedBody as T;
}

export async function testYouTubeConnection(): Promise<YouTubeConnectionTestResult> {
  const started = Date.now();
  const resolved = await resolveActiveYouTubeApiKey();
  if (!resolved.apiKey) {
    return {
      ok: false,
      keySource: 'none',
      latencyMs: Date.now() - started,
      errorCategory: 'invalid_credentials',
      errorMessage: 'No YouTube Data API key is configured.',
    };
  }

  try {
    await callYouTubeApi<{ items?: unknown[] }>(
      'test_connection',
      `/channels?part=id&id=${YOUTUBE_TEST_CHANNEL_ID}`,
      1,
      { probe: true }
    );
    return {
      ok: true,
      keySource: resolved.keySource,
      latencyMs: Date.now() - started,
      errorCategory: null,
      errorMessage: null,
    };
  } catch (err) {
    if (err instanceof YouTubeEngineError) {
      return {
        ok: false,
        keySource: resolved.keySource,
        latencyMs: Date.now() - started,
        errorCategory: err.category,
        errorMessage: err.message,
      };
    }
    return {
      ok: false,
      keySource: resolved.keySource,
      latencyMs: Date.now() - started,
      errorCategory: 'network_or_upstream',
      errorMessage: err instanceof Error ? sanitizeErrorText(err.message) : 'Connection test failed',
    };
  }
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

    const rawLang = String(
      snippet.defaultAudioLanguage || snippet.defaultLanguage || 'en'
    )
      .trim()
      .toLowerCase();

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
      default_language: rawLang ? rawLang.slice(0, 12) : 'en',
      raw_description: rawDesc,
      raw_tags: rawTags,
      description_excerpt: rawDesc.replace(/\s+/g, ' ').trim().slice(0, 800),
      tags_excerpt: rawTags.slice(0, 25).map((t) => t.slice(0, 60)),
    });
  }

  const missingVideoIds = uniqueIds.filter((id) => !returnedSet.has(id));
  return { found, missingVideoIds };
}
