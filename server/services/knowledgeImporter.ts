import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { scheduleBackgroundTask } from '../lib/backgroundTask';
import { logger } from '../lib/logger';
import {
  fetchPlaylistHeader,
  fetchPlaylistPage,
  fetchVideosMetadataBatch,
  parseYouTubeSourceBatch,
  resolveChannelUploadsPlaylist,
  YouTubeEngineError,
  type ParsedYouTubeSource,
  type YouTubeFetchedVideoMetadata,
} from './youtubeEngine';
import { classifyVideoDeterministic } from './knowledgeClassifier';
import { invalidateKnowledgeCatalogCache } from './knowledgeCatalogService';
import {
  buildMasterAstrologicalTaxonomy,
  COSMIC_LIBRARY_ROOT_SLUG,
  ensureCosmicLibraryRoot,
  syncMasterKnowledgeLibraries,
} from './knowledgeTaxonomy';
import type {
  KnowledgeApplicabilityTransitMeta,
  KnowledgeAssignmentSource,
  KnowledgeClassificationEvidence,
  KnowledgeClassificationStatus,
  KnowledgeContentChannel,
  KnowledgeImportCounters,
  KnowledgeImportJobRecord,
  KnowledgePreviewSourceSummary,
  KnowledgePreviewVideoItem,
  KnowledgePublicationStatus,
  KnowledgeSourcePreviewResult,
  KnowledgeSourceRecord,
  KnowledgeTeachingCondition,
  KnowledgeTeachingScope,
  KnowledgeTradition,
  KnowledgeVideoApplicabilityPredicate,
} from '../../lib/knowledgeTypes';

export interface ClassifyHookLibraryAssignment {
  librarySlug: string;
  teachingScope: KnowledgeTeachingScope;
  condition?: KnowledgeTeachingCondition;
  assignmentSource: KnowledgeAssignmentSource;
  editorialNote?: string;
}

export interface ClassifyHookResult {
  publicationStatus: KnowledgePublicationStatus;
  classificationStatus: KnowledgeClassificationStatus;
  tradition?: KnowledgeTradition;
  isShort?: boolean;
  isHoroscopeOrEphemeral?: boolean;
  contentChannel?: KnowledgeContentChannel;
  applicability?: KnowledgeVideoApplicabilityPredicate;
  transitMeta?: KnowledgeApplicabilityTransitMeta;
  evidence: KnowledgeClassificationEvidence;
  libraryMatches: ClassifyHookLibraryAssignment[];
}

function isMissing035KnowledgeColumnError(
  err: { message?: string; code?: string } | null | undefined
): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  const code = String(err.code || '').toUpperCase();
  const mentions035 =
    msg.includes('applicability_json') ||
    msg.includes('content_channel') ||
    msg.includes('transit_meta_json');
  return mentions035 && (code === '42703' || msg.includes('does not exist') || msg.includes('schema cache'));
}

function strip035VideoColumns<T extends Record<string, unknown>>(row: T): Omit<T, 'applicability_json' | 'content_channel' | 'transit_meta_json'> {
  const copy = { ...row };
  delete copy.applicability_json;
  delete copy.content_channel;
  delete copy.transit_meta_json;
  return copy;
}

export type KnowledgeClassifyHook = (input: {
  video: YouTubeFetchedVideoMetadata;
  source: KnowledgeSourceRecord;
  isShortUrl: boolean;
}) => Promise<ClassifyHookResult> | ClassifyHookResult;

interface PendingQueueItem {
  videoId: string;
  position: number;
  sourceId: string;
  isShortUrl?: boolean;
  forceInclude?: boolean;
}

interface InternalImportCursor {
  sourceIds: string[];
  sourceIndex: number;
  phase: 'discover' | 'hydrate' | 'done';
  pageToken: string | null;
  uploadsPlaylistId: string | null;
  playlistHeaderFetched: boolean;
  pendingItems: PendingQueueItem[];
  skipAlreadyImported: boolean;
  fromExplicitSelection: boolean;
  forceDirectLibrarySlug: string | null;
  linkExistingToTarget: boolean;
}

const activeBackgroundJobs = new Set<string>();
const activeStepLocks = new Set<string>();
const libSlugCacheByClient = new WeakMap<SupabaseClient, Map<string, string>>();
const autoSyncedClients = new WeakSet<SupabaseClient>();
let cachedSystemSlugSet: Set<string> | null = null;

function getSystemSlugSet(): Set<string> {
  if (!cachedSystemSlugSet) {
    cachedSystemSlugSet = new Set(buildMasterAstrologicalTaxonomy().map((l) => l.slug));
  }
  return cachedSystemSlugSet;
}

function getClientLibraryCache(supabaseAdmin: SupabaseClient): Map<string, string> {
  let cache = libSlugCacheByClient.get(supabaseAdmin);
  if (!cache) {
    cache = new Map<string, string>();
    libSlugCacheByClient.set(supabaseAdmin, cache);
  }
  return cache;
}

async function resolveLibraryIdsBySlugs(
  supabaseAdmin: SupabaseClient,
  slugs: string[]
): Promise<Map<string, string>> {
  const cache = getClientLibraryCache(supabaseAdmin);
  const missing: string[] = [];
  for (const slug of slugs) {
    if (slug && !cache.has(slug)) {
      missing.push(slug);
    }
  }
  const uniqueMissing = Array.from(new Set(missing));
  for (let i = 0; i < uniqueMissing.length; i += 200) {
    const chunk = uniqueMissing.slice(i, i + 200);
    const { data: libRows } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, slug')
      .in('slug', chunk);
    for (const row of libRows || []) {
      const r = row as { id?: string; slug?: string };
      if (r.id && r.slug) {
        cache.set(String(r.slug), String(r.id));
      }
    }
  }

  // If any classified system taxonomy slugs were missing (e.g. taxonomy not yet synced),
  // auto-sync Master Taxonomy once and re-resolve them cleanly so links are never dropped silently.
  const systemSet = getSystemSlugSet();
  const stillMissingSystemSlugs = uniqueMissing.filter(
    (s) => !cache.has(s) && systemSet.has(s)
  );
  if (stillMissingSystemSlugs.length > 0 && !autoSyncedClients.has(supabaseAdmin)) {
    autoSyncedClients.add(supabaseAdmin);
    try {
      logger.warn('Auto-syncing master astrological taxonomy during import for missing library slugs', {
        missingCount: stillMissingSystemSlugs.length,
        sampleSlugs: stillMissingSystemSlugs.slice(0, 5),
      });
      await syncMasterKnowledgeLibraries(supabaseAdmin);
      for (let i = 0; i < stillMissingSystemSlugs.length; i += 200) {
        const chunk = stillMissingSystemSlugs.slice(i, i + 200);
        const { data: syncedRows } = await supabaseAdmin
          .from('knowledge_libraries')
          .select('id, slug')
          .in('slug', chunk);
        for (const row of syncedRows || []) {
          const r = row as { id?: string; slug?: string };
          if (r.id && r.slug) {
            cache.set(String(r.slug), String(r.id));
          }
        }
      }
    } catch (syncErr) {
      logger.error('Failed auto-syncing master taxonomy during import', {
        error: syncErr instanceof Error ? syncErr.message : String(syncErr),
      });
    }
  }

  return cache;
}

interface ResolvedLibraryMeta {
  id: string;
  slug: string;
  collection_scope: string;
}

async function resolveLibraryMetaBySlugs(
  supabaseAdmin: SupabaseClient,
  rawSlugs: Array<string | null | undefined>
): Promise<Map<string, ResolvedLibraryMeta>> {
  const uniqueSlugs = Array.from(
    new Set(rawSlugs.map((s) => (typeof s === 'string' ? s.trim() : '')).filter(Boolean))
  );
  const result = new Map<string, ResolvedLibraryMeta>();
  if (uniqueSlugs.length === 0) return result;

  if (uniqueSlugs.includes(COSMIC_LIBRARY_ROOT_SLUG)) {
    await ensureCosmicLibraryRoot(supabaseAdmin);
  }

  for (let i = 0; i < uniqueSlugs.length; i += 200) {
    const chunk = uniqueSlugs.slice(i, i + 200);
    const primary = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, slug, collection_scope')
      .in('slug', chunk);

    let rows = primary.data as Array<{ id?: string; slug?: string; collection_scope?: string }> | null;
    if (primary.error && String(primary.error.message || '').toLowerCase().includes('collection_scope')) {
      const fallback = await supabaseAdmin
        .from('knowledge_libraries')
        .select('id, slug')
        .in('slug', chunk);
      rows = (fallback.data || []).map((r: any) => ({ ...r, collection_scope: 'placement' }));
    }

    for (const r of rows || []) {
      if (r.id && r.slug) {
        result.set(String(r.slug), {
          id: String(r.id),
          slug: String(r.slug),
          collection_scope: r.collection_scope === 'astrology' ? 'astrology' : 'placement',
        });
      }
    }
  }

  return result;
}

export function isImportJobWorkerActive(jobId: string): boolean {
  return activeBackgroundJobs.has(jobId) || activeStepLocks.has(jobId);
}

function emptyCounters(): KnowledgeImportCounters {
  return {
    discovered: 0,
    retrieved: 0,
    newlyAdded: 0,
    existingRecognised: 0,
    duplicatesSkipped: 0,
    totalInSource: null,
    totalSelected: null,
    classified: 0,
    needsReview: 0,
    unavailable: 0,
    excludedShortsOrHoroscopes: 0,
    errors: 0,
  };
}

function normalizeCursor(raw: unknown): InternalImportCursor {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    sourceIds: Array.isArray(obj.sourceIds) ? obj.sourceIds.map(String) : [],
    sourceIndex: typeof obj.sourceIndex === 'number' ? Math.max(0, obj.sourceIndex) : 0,
    phase:
      obj.phase === 'hydrate' || obj.phase === 'done'
        ? obj.phase
        : 'discover',
    pageToken: typeof obj.pageToken === 'string' && obj.pageToken ? obj.pageToken : null,
    uploadsPlaylistId:
      typeof obj.uploadsPlaylistId === 'string' && obj.uploadsPlaylistId
        ? obj.uploadsPlaylistId
        : null,
    playlistHeaderFetched: Boolean(obj.playlistHeaderFetched),
    pendingItems: Array.isArray(obj.pendingItems)
      ? (obj.pendingItems as PendingQueueItem[])
      : [],
    skipAlreadyImported: Boolean(obj.skipAlreadyImported),
    fromExplicitSelection: Boolean(obj.fromExplicitSelection),
    forceDirectLibrarySlug:
      typeof obj.forceDirectLibrarySlug === 'string' && obj.forceDirectLibrarySlug.trim()
        ? obj.forceDirectLibrarySlug.trim()
        : null,
    linkExistingToTarget: Boolean(obj.linkExistingToTarget),
  };
}

function normalizeCounters(raw: unknown): KnowledgeImportCounters {
  const base = emptyCounters();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  return {
    discovered: Number(obj.discovered || 0),
    retrieved: Number(obj.retrieved || 0),
    newlyAdded: Number(obj.newlyAdded || 0),
    existingRecognised: Number(obj.existingRecognised || 0),
    duplicatesSkipped: Number(obj.duplicatesSkipped || 0),
    totalInSource:
      typeof obj.totalInSource === 'number' && Number.isFinite(obj.totalInSource)
        ? obj.totalInSource
        : null,
    totalSelected:
      typeof obj.totalSelected === 'number' && Number.isFinite(obj.totalSelected)
        ? obj.totalSelected
        : null,
    classified: Number(obj.classified || 0),
    needsReview: Number(obj.needsReview || 0),
    unavailable: Number(obj.unavailable || 0),
    excludedShortsOrHoroscopes: Number(obj.excludedShortsOrHoroscopes || 0),
    errors: Number(obj.errors || 0),
  };
}

function detectHeuristicShort(
  meta: YouTubeFetchedVideoMetadata,
  isShortUrl: boolean
): boolean {
  if (isShortUrl) return true;
  if (meta.duration_sec !== null && meta.duration_sec > 0 && meta.duration_sec <= 60) {
    return true;
  }
  const combined = `${meta.title} ${meta.description_excerpt} ${meta.tags_excerpt.join(' ')}`;
  return /#shorts?\b|\byoutube\s+shorts?\b/i.test(combined);
}

async function upsertSourceRecord(
  supabaseAdmin: SupabaseClient,
  parsed: ParsedYouTubeSource,
  options: {
    defaultTradition?: KnowledgeTradition;
    defaultLibrarySlug?: string | null;
    editorialNotes?: string;
  }
): Promise<KnowledgeSourceRecord> {
  const { data: existing, error: readErr } = await supabaseAdmin
    .from('knowledge_sources')
    .select('*')
    .eq('youtube_source_id', parsed.youtubeSourceId)
    .maybeSingle();

  if (readErr) {
    throw new Error(`Failed querying knowledge_sources: ${readErr.message}`);
  }

  if (existing) {
    const existingRow = existing as unknown as KnowledgeSourceRecord;
    const patch: Record<string, unknown> = {
      normalized_url: parsed.normalizedUrl,
      updated_at: new Date().toISOString(),
    };
    if (options.defaultTradition && !existingRow.default_tradition) {
      patch.default_tradition = options.defaultTradition;
    }
    if (options.defaultLibrarySlug !== undefined && options.defaultLibrarySlug !== null) {
      patch.default_library_slug = options.defaultLibrarySlug;
    }
    const { data: updated, error: upErr } = await supabaseAdmin
      .from('knowledge_sources')
      .update(patch)
      .eq('id', existingRow.id)
      .select('*')
      .single();
    if (upErr || !updated) {
      throw new Error(`Failed updating knowledge_source: ${upErr?.message || 'unknown'}`);
    }
    return updated as unknown as KnowledgeSourceRecord;
  }

  const { data: inserted, error: insErr } = await supabaseAdmin
    .from('knowledge_sources')
    .insert({
      source_type: parsed.sourceType,
      youtube_source_id: parsed.youtubeSourceId,
      normalized_url: parsed.normalizedUrl,
      title: parsed.lookupValue || parsed.youtubeSourceId,
      channel_id: parsed.lookupKind === 'id' ? parsed.youtubeSourceId : null,
      channel_title: null,
      default_tradition: options.defaultTradition || 'vedic',
      default_library_slug: options.defaultLibrarySlug || null,
      editorial_notes: options.editorialNotes || '',
      is_enabled: true,
    })
    .select('*')
    .single();

  if (insErr || !inserted) {
    throw new Error(`Failed inserting knowledge_source: ${insErr?.message || 'unknown'}`);
  }
  return inserted as unknown as KnowledgeSourceRecord;
}

export interface PreviewYouTubeSourcesOptions {
  maxVideosPerSource?: number;
  pageTokensBySource?: Record<string, string | null>;
  uploadsPlaylistIdsBySource?: Record<string, string | null>;
}

/**
 * Fetches video listings and rich metadata for YouTube channels, playlists, or
 * single videos BEFORE creating an import job, flagging any already-imported
 * duplicates in `knowledge_videos`.
 */
export async function previewYouTubeSources(
  rawInputs: string | string[],
  options: PreviewYouTubeSourcesOptions = {}
): Promise<KnowledgeSourcePreviewResult> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const { valid, invalid } = parseYouTubeSourceBatch(rawInputs);
  if (valid.length === 0) {
    throw new YouTubeEngineError(
      'invalid_source_url',
      invalid[0]?.error || 'No valid YouTube channels, playlists, or video URLs provided.'
    );
  }

  const maxPerSource = Math.min(500, Math.max(50, Math.trunc(options.maxVideosPerSource ?? 250)));
  const sourceSummaries: KnowledgePreviewSourceSummary[] = [];
  const rawDiscovered: Array<{
    videoId: string;
    position: number;
    title: string;
    thumbnailUrl: string;
    publishedAt: string | null;
    source: KnowledgePreviewSourceSummary;
    isShortUrl: boolean;
  }> = [];
  const seenVideoIds = new Set<string>();

  for (const parsed of valid) {
    if (parsed.sourceType === 'single_video') {
      const summary: KnowledgePreviewSourceSummary = {
        sourceType: 'single_video',
        youtubeSourceId: parsed.youtubeSourceId,
        normalizedUrl: parsed.normalizedUrl,
        title: parsed.youtubeSourceId,
        channelId: null,
        channelTitle: null,
        totalResultsInYouTube: 1,
        fetchedCount: 1,
        nextPageToken: null,
        uploadsPlaylistId: null,
      };
      sourceSummaries.push(summary);
      if (!seenVideoIds.has(parsed.youtubeSourceId)) {
        seenVideoIds.add(parsed.youtubeSourceId);
        rawDiscovered.push({
          videoId: parsed.youtubeSourceId,
          position: 0,
          title: parsed.youtubeSourceId,
          thumbnailUrl: `https://i.ytimg.com/vi/${parsed.youtubeSourceId}/hqdefault.jpg`,
          publishedAt: null,
          source: summary,
          isShortUrl: Boolean(parsed.isShortUrl),
        });
      }
      continue;
    }

    let uploadsPlaylistId: string | null =
      options.uploadsPlaylistIdsBySource?.[parsed.youtubeSourceId] || null;
    let sourceTitle = parsed.lookupValue || parsed.youtubeSourceId;
    let channelId: string | null = parsed.lookupKind === 'id' ? parsed.youtubeSourceId : null;
    let channelTitle: string | null = null;
    let targetPlaylistId = parsed.youtubeSourceId;

    if (parsed.sourceType === 'channel') {
      if (!uploadsPlaylistId) {
        const resolved = await resolveChannelUploadsPlaylist(parsed);
        uploadsPlaylistId = resolved.uploadsPlaylistId;
        sourceTitle = resolved.channelTitle;
        channelId = resolved.channelId;
        channelTitle = resolved.channelTitle;
      }
      targetPlaylistId = uploadsPlaylistId;
    } else {
      try {
        const header = await fetchPlaylistHeader(parsed.youtubeSourceId);
        if (header.title) sourceTitle = header.title;
        if (header.channelId) channelId = header.channelId;
        if (header.channelTitle) channelTitle = header.channelTitle;
      } catch {
        // Proceed with playlistItems even if header fetch fails
      }
    }

    const summary: KnowledgePreviewSourceSummary = {
      sourceType: parsed.sourceType,
      youtubeSourceId: parsed.youtubeSourceId,
      normalizedUrl: parsed.normalizedUrl,
      title: sourceTitle,
      channelId,
      channelTitle,
      totalResultsInYouTube: null,
      fetchedCount: 0,
      nextPageToken: options.pageTokensBySource?.[parsed.youtubeSourceId] || null,
      uploadsPlaylistId,
    };

    let pageToken = summary.nextPageToken;
    const maxPages = Math.ceil(maxPerSource / 50);

    for (let pageIdx = 0; pageIdx < maxPages; pageIdx++) {
      const page = await fetchPlaylistPage(targetPlaylistId, pageToken);
      if (summary.totalResultsInYouTube === null && page.totalResults !== null) {
        summary.totalResultsInYouTube = page.totalResults;
      }
      if (!summary.channelId && page.channelId) summary.channelId = page.channelId;
      if (!summary.channelTitle && page.channelTitle) summary.channelTitle = page.channelTitle;

      for (const item of page.items) {
        summary.fetchedCount += 1;
        if (!seenVideoIds.has(item.videoId)) {
          seenVideoIds.add(item.videoId);
          rawDiscovered.push({
            videoId: item.videoId,
            position: item.position,
            title: item.title || item.videoId,
            thumbnailUrl: item.thumbnailUrl || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
            publishedAt: item.publishedAt || null,
            source: summary,
            isShortUrl: false,
          });
        }
      }

      pageToken = page.nextPageToken;
      if (!pageToken || summary.fetchedCount >= maxPerSource) {
        break;
      }
    }

    summary.nextPageToken = pageToken;
    sourceSummaries.push(summary);
  }

  // Batch hydrate durations/status via videos.list (50 per 1 quota unit)
  const allVideoIds = rawDiscovered.map((d) => d.videoId);
  const metaById = new Map<string, YouTubeFetchedVideoMetadata>();
  const missingSet = new Set<string>();

  for (let i = 0; i < allVideoIds.length; i += 50) {
    const chunk = allVideoIds.slice(i, i + 50);
    const { found, missingVideoIds } = await fetchVideosMetadataBatch(chunk);
    for (const m of found) {
      metaById.set(m.youtube_video_id, m);
    }
    for (const missingId of missingVideoIds) {
      missingSet.add(missingId);
    }
  }

  // Check existing canonical videos in Supabase for automatic duplicate detection
  const existingMap = new Map<string, KnowledgePublicationStatus>();
  for (let i = 0; i < allVideoIds.length; i += 400) {
    const chunk = allVideoIds.slice(i, i + 400);
    const { data: existingRows } = await supabaseAdmin
      .from('knowledge_videos')
      .select('youtube_video_id, publication_status')
      .in('youtube_video_id', chunk);

    for (const row of existingRows || []) {
      const r = row as { youtube_video_id: string; publication_status: KnowledgePublicationStatus };
      existingMap.set(r.youtube_video_id, r.publication_status);
    }
  }

  const items: KnowledgePreviewVideoItem[] = [];
  let newCount = 0;
  let duplicateCount = 0;
  let shortCount = 0;
  let unavailableCount = 0;

  for (const disc of rawDiscovered) {
    const meta = metaById.get(disc.videoId);
    const existingStatus = existingMap.get(disc.videoId) ?? null;
    const alreadyImported = existingStatus !== null;
    const isUnavailable = missingSet.has(disc.videoId) || (meta ? meta.yt_availability !== 'ok' || !meta.embeddable : false);
    const isShort = meta ? detectHeuristicShort(meta, disc.isShortUrl) : disc.isShortUrl;

    if (disc.source.sourceType === 'single_video' && meta) {
      disc.source.title = meta.title || disc.source.title;
      disc.source.channelId = meta.channel_id;
      disc.source.channelTitle = meta.channel_title;
    }

    if (alreadyImported) duplicateCount += 1;
    else if (!isUnavailable) newCount += 1;
    if (isShort) shortCount += 1;
    if (isUnavailable) unavailableCount += 1;

    items.push({
      videoId: disc.videoId,
      title: meta?.title || disc.title,
      thumbnailUrl: meta?.thumbnail_url || disc.thumbnailUrl,
      durationSec: meta?.duration_sec ?? null,
      publishedAt: meta?.published_at || disc.publishedAt,
      channelId: meta?.channel_id || disc.source.channelId,
      channelTitle: meta?.channel_title || disc.source.channelTitle,
      position: disc.position,
      sourceId: disc.source.youtubeSourceId,
      sourceType: disc.source.sourceType,
      sourceTitle: disc.source.title,
      isShortUrl: disc.isShortUrl,
      isShort,
      unavailable: isUnavailable,
      alreadyImported,
      existingStatus,
    });
  }

  const totalTotals = sourceSummaries
    .map((s) => s.totalResultsInYouTube)
    .filter((v): v is number => typeof v === 'number');
  const totalInSources =
    totalTotals.length > 0 ? totalTotals.reduce((a, b) => a + b, 0) : null;

  return {
    sources: sourceSummaries,
    invalidInputs: invalid,
    items,
    summary: {
      totalInSources,
      fetchedCount: items.length,
      newCount,
      duplicateCount,
      shortCount,
      unavailableCount,
    },
  };
}

export interface SelectedVideoInput {
  videoId: string;
  position?: number;
  sourceId?: string;
  isShortUrl?: boolean;
  forceInclude?: boolean;
}

export async function createKnowledgeImportJob(
  adminUserId: string | null,
  rawInputs: string | string[],
  options: {
    sourceId?: string;
    defaultTradition?: KnowledgeTradition;
    defaultLibrarySlug?: string | null;
    forceDirectLibrarySlug?: string | null;
    linkExistingToTarget?: boolean;
    editorialNotes?: string;
    selectedVideos?: SelectedVideoInput[];
    skipDuplicates?: boolean;
    totalInSource?: number | null;
  } = {}
): Promise<{
  job: KnowledgeImportJobRecord;
  sources: KnowledgeSourceRecord[];
  invalidInputs: Array<{ rawInput: string; error: string }>;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const normalizedForceSlug =
    typeof options.forceDirectLibrarySlug === 'string' && options.forceDirectLibrarySlug.trim()
      ? options.forceDirectLibrarySlug.trim()
      : null;
  const normalizedDefaultSlug =
    typeof options.defaultLibrarySlug === 'string' && options.defaultLibrarySlug.trim()
      ? options.defaultLibrarySlug.trim()
      : normalizedForceSlug;

  if (
    normalizedDefaultSlug === COSMIC_LIBRARY_ROOT_SLUG ||
    normalizedForceSlug === COSMIC_LIBRARY_ROOT_SLUG
  ) {
    await ensureCosmicLibraryRoot(supabaseAdmin);
  }

  const sources: KnowledgeSourceRecord[] = [];
  let invalidInputs: Array<{ rawInput: string; error: string }> = [];
  const inputUrls: string[] = [];

  if (options.sourceId) {
    const { data: existingSrc, error: srcErr } = await supabaseAdmin
      .from('knowledge_sources')
      .select('*')
      .eq('id', options.sourceId)
      .maybeSingle();

    if (srcErr || !existingSrc) {
      throw new YouTubeEngineError('invalid_source_url', 'Selected source was not found.', 404);
    }
    const src = existingSrc as unknown as KnowledgeSourceRecord;
    sources.push(src);
    inputUrls.push(src.normalized_url);
  } else {
    const parsed = parseYouTubeSourceBatch(rawInputs);
    invalidInputs = parsed.invalid;
    if (parsed.valid.length === 0) {
      throw new YouTubeEngineError(
        'invalid_source_url',
        parsed.invalid[0]?.error || 'No valid YouTube channels, playlists, or video URLs provided.'
      );
    }
    for (const item of parsed.valid) {
      const src = await upsertSourceRecord(supabaseAdmin, item, {
        defaultTradition: options.defaultTradition,
        defaultLibrarySlug: options.defaultLibrarySlug,
        editorialNotes: options.editorialNotes,
      });
      sources.push(src);
      inputUrls.push(src.normalized_url);
    }
  }

  const sourceIdByYtSourceId = new Map(sources.map((s) => [s.youtube_source_id, s.id]));
  const hasSelected = Array.isArray(options.selectedVideos) && options.selectedVideos.length > 0;
  const skipDuplicates = options.skipDuplicates ?? hasSelected;

  let pendingItems: PendingQueueItem[] = [];
  const counters = emptyCounters();
  counters.totalInSource =
    typeof options.totalInSource === 'number' ? options.totalInSource : null;

  if (hasSelected && options.selectedVideos) {
    const dedupedInputs: SelectedVideoInput[] = [];
    const seenInputIds = new Set<string>();
    let duplicateInputCount = 0;

    for (const sel of options.selectedVideos) {
      const vid = String(sel.videoId || '').trim();
      if (!vid) continue;
      if (seenInputIds.has(vid)) {
        duplicateInputCount += 1;
        continue;
      }
      seenInputIds.add(vid);
      dedupedInputs.push({ ...sel, videoId: vid });
    }

    // Reject duplicates already present in canonical knowledge_videos
    const existingIds = new Set<string>();
    const allSelIds = dedupedInputs.map((d) => d.videoId);
    for (let i = 0; i < allSelIds.length; i += 400) {
      const chunk = allSelIds.slice(i, i + 400);
      const { data: existingRows } = await supabaseAdmin
        .from('knowledge_videos')
        .select('youtube_video_id')
        .in('youtube_video_id', chunk);
      for (const row of existingRows || []) {
        existingIds.add(String((row as { youtube_video_id: string }).youtube_video_id));
      }
    }

    const explicitTargetSlug = normalizedForceSlug || normalizedDefaultSlug || sources[0]?.default_library_slug || null;
    if (options.linkExistingToTarget && explicitTargetSlug && existingIds.size > 0) {
      const targetMetaMap = await resolveLibraryMetaBySlugs(supabaseAdmin, [explicitTargetSlug]);
      const targetMeta = targetMetaMap.get(explicitTargetSlug);
      if (targetMeta) {
        const existingYtList = Array.from(existingIds);
        const nowLinkIso = new Date().toISOString();
        const eligibleExistingRows: Array<{
          id: string;
          publication_status?: string;
          yt_availability?: string;
          is_short?: boolean;
          is_horoscope_or_ephemeral?: boolean;
        }> = [];
        for (let i = 0; i < existingYtList.length; i += 200) {
          const chunk = existingYtList.slice(i, i + 200);
          const { data: exVids } = await supabaseAdmin
            .from('knowledge_videos')
            .select('id, publication_status, yt_availability, is_short, is_horoscope_or_ephemeral')
            .in('youtube_video_id', chunk);
          for (const ev of (exVids as any[]) || []) {
            if (
              (!ev.yt_availability || ev.yt_availability === 'ok') &&
              !ev.is_short &&
              !ev.is_horoscope_or_ephemeral
            ) {
              eligibleExistingRows.push(ev);
            }
          }
        }
        if (eligibleExistingRows.length > 0) {
          const linkRows = eligibleExistingRows.map((ev) => ({
            video_id: ev.id,
            library_id: targetMeta.id,
            teaching_scope: 'direct',
            assignment_source: 'manual',
            is_locked_by_editor: true,
            editorial_note: '',
            updated_at: nowLinkIso,
          }));
          for (let i = 0; i < linkRows.length; i += 200) {
            await supabaseAdmin
              .from('knowledge_video_libraries')
              .upsert(linkRows.slice(i, i + 200), { onConflict: 'video_id,library_id' });
          }
          if (targetMeta.collection_scope === 'astrology') {
            const toApprove = eligibleExistingRows
              .filter(
                (ev) =>
                  ev.publication_status === 'imported' ||
                  ev.publication_status === 'classified' ||
                  ev.publication_status === 'needs_review'
              )
              .map((ev) => ev.id);
            for (let i = 0; i < toApprove.length; i += 200) {
              await supabaseAdmin
                .from('knowledge_videos')
                .update({
                  publication_status: 'approved',
                  editorial_manual_lock: true,
                  updated_at: nowLinkIso,
                })
                .in('id', toApprove.slice(i, i + 200));
            }
          }
          invalidateKnowledgeCatalogCache();
        }
      }
    }

    const fallbackSourceId = sources[0]?.id;
    pendingItems = dedupedInputs
      .filter((sel) => !existingIds.has(sel.videoId))
      .map((sel, idx) => ({
        videoId: sel.videoId,
        position: typeof sel.position === 'number' ? sel.position : idx,
        sourceId:
          (sel.sourceId && sourceIdByYtSourceId.get(sel.sourceId)) ||
          fallbackSourceId,
        isShortUrl: Boolean(sel.isShortUrl),
        forceInclude: Boolean(sel.forceInclude),
      }));

    const skippedExistingCount = existingIds.size + duplicateInputCount;
    counters.discovered = dedupedInputs.length;
    counters.totalSelected = dedupedInputs.length;
    counters.duplicatesSkipped = skippedExistingCount;
    counters.existingRecognised = skippedExistingCount;
  }

  const cursor: InternalImportCursor = {
    sourceIds: sources.map((s) => s.id),
    sourceIndex: 0,
    phase: hasSelected
      ? pendingItems.length > 0
        ? 'hydrate'
        : 'done'
      : 'discover',
    pageToken: null,
    uploadsPlaylistId: null,
    playlistHeaderFetched: false,
    pendingItems,
    skipAlreadyImported: skipDuplicates,
    fromExplicitSelection: hasSelected,
    forceDirectLibrarySlug: normalizedForceSlug,
    linkExistingToTarget: Boolean(options.linkExistingToTarget),
  };

  const initialStatus =
    hasSelected && pendingItems.length === 0 ? 'completed' : 'pending';

  if (sources.length === 1 && initialStatus !== 'completed') {
    await supabaseAdmin
      .from('knowledge_import_jobs')
      .update({ status: 'paused', updated_at: new Date().toISOString() })
      .eq('source_id', sources[0].id)
      .in('status', ['pending', 'running']);
  }

  const { data: jobRow, error: jobErr } = await supabaseAdmin
    .from('knowledge_import_jobs')
    .insert({
      source_id: sources.length === 1 ? sources[0].id : null,
      status: initialStatus,
      input_urls_json: inputUrls,
      cursor_json: cursor,
      counters_json: counters,
      created_by: adminUserId || null,
    })
    .select('*')
    .single();

  if (jobErr || !jobRow) {
    throw new Error(`Failed creating import job: ${jobErr?.message || 'unknown'}`);
  }

  return {
    job: jobRow as unknown as KnowledgeImportJobRecord,
    sources,
    invalidInputs,
  };
}

export async function stepKnowledgeImportJob(
  jobId: string,
  options: {
    batchSize?: number;
    discoverPages?: number;
    classifyHook?: KnowledgeClassifyHook;
  } = {}
): Promise<{
  job: KnowledgeImportJobRecord;
  stepSummary: {
    action: 'discover' | 'hydrate' | 'noop' | 'completed';
    processedInStep: number;
  };
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  if (activeStepLocks.has(jobId)) {
    const { data: currentRow } = await supabaseAdmin
      .from('knowledge_import_jobs')
      .select('*')
      .eq('id', jobId)
      .maybeSingle();
    if (!currentRow) {
      throw new Error(`Import job not found: ${jobId}`);
    }
    return {
      job: currentRow as unknown as KnowledgeImportJobRecord,
      stepSummary: { action: 'noop', processedInStep: 0 },
    };
  }

  activeStepLocks.add(jobId);
  try {
    const { data: jobData, error: readErr } = await supabaseAdmin
      .from('knowledge_import_jobs')
      .select('*')
      .eq('id', jobId)
      .maybeSingle();

    if (readErr || !jobData) {
      throw new Error(`Import job not found: ${jobId}`);
    }

    let job = jobData as unknown as KnowledgeImportJobRecord;
    if (job.status === 'completed' || job.status === 'paused') {
      return { job, stepSummary: { action: 'noop', processedInStep: 0 } };
    }

    const cursor = normalizeCursor(job.cursor_json);
    const counters = normalizeCounters(job.counters_json);
    const batchSize = Math.min(50, Math.max(1, Math.trunc(options.batchSize ?? 50)));
    const discoverPages = Math.min(10, Math.max(1, Math.trunc(options.discoverPages ?? 1)));

    if (cursor.sourceIndex >= cursor.sourceIds.length || cursor.phase === 'done') {
      const { data: completedRow } = await supabaseAdmin
        .from('knowledge_import_jobs')
        .update({
          status: 'completed',
          cursor_json: { ...cursor, phase: 'done' },
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId)
        .select('*')
        .single();
      return {
        job: (completedRow as unknown as KnowledgeImportJobRecord) || job,
        stepSummary: { action: 'completed', processedInStep: 0 },
      };
    }

  const currentSourceId = cursor.sourceIds[cursor.sourceIndex];
  const { data: srcData, error: srcErr } = await supabaseAdmin
    .from('knowledge_sources')
    .select('*')
    .eq('id', currentSourceId)
    .maybeSingle();

  if (srcErr || !srcData) {
    // Skip missing source cleanly and move to next
    cursor.sourceIndex += 1;
    cursor.phase = cursor.sourceIndex >= cursor.sourceIds.length ? 'done' : 'discover';
    cursor.pageToken = null;
    cursor.uploadsPlaylistId = null;
    cursor.playlistHeaderFetched = false;
    cursor.pendingItems = [];
    counters.errors += 1;
    const { data: updatedJob } = await supabaseAdmin
      .from('knowledge_import_jobs')
      .update({
        status: cursor.phase === 'done' ? 'completed' : 'running',
        cursor_json: cursor,
        counters_json: counters,
        last_error_code: 'unavailable_or_private',
        last_error_message: `Source ${currentSourceId} missing during import`,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .select('*')
      .single();
    return {
      job: (updatedJob as unknown as KnowledgeImportJobRecord) || job,
      stepSummary: { action: 'noop', processedInStep: 0 },
    };
  }

  const source = srcData as unknown as KnowledgeSourceRecord;

  try {
    if (cursor.phase === 'discover') {
      if (source.source_type === 'single_video') {
        const isShortUrl = source.normalized_url.includes('/shorts/');
        cursor.pendingItems.push({
          videoId: source.youtube_source_id,
          position: 0,
          sourceId: source.id,
          isShortUrl,
        });
        counters.discovered += 1;
        cursor.phase = 'hydrate';

        const { data: updated } = await supabaseAdmin
          .from('knowledge_import_jobs')
          .update({
            status: 'running',
            cursor_json: cursor,
            counters_json: counters,
            last_error_code: null,
            last_error_message: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', jobId)
          .select('*')
          .single();
        job = (updated as unknown as KnowledgeImportJobRecord) || job;
        return { job, stepSummary: { action: 'discover', processedInStep: 1 } };
      }

      let targetPlaylistId =
        source.source_type === 'playlist'
          ? source.youtube_source_id
          : cursor.uploadsPlaylistId;

      if (source.source_type === 'channel' && !targetPlaylistId) {
        const parsedChannel = parseYouTubeSourceBatch(source.normalized_url).valid[0];
        const resolved = await resolveChannelUploadsPlaylist(parsedChannel);
        targetPlaylistId = resolved.uploadsPlaylistId;
        cursor.uploadsPlaylistId = resolved.uploadsPlaylistId;
        await supabaseAdmin
          .from('knowledge_sources')
          .update({
            channel_id: resolved.channelId,
            channel_title: resolved.channelTitle,
            title: resolved.channelTitle,
            updated_at: new Date().toISOString(),
          })
          .eq('id', source.id);
      }

      if (source.source_type === 'playlist' && !cursor.playlistHeaderFetched) {
        cursor.playlistHeaderFetched = true;
        try {
          const header = await fetchPlaylistHeader(source.youtube_source_id);
          await supabaseAdmin
            .from('knowledge_sources')
            .update({
              title: header.title || source.title,
              channel_id: header.channelId || source.channel_id,
              channel_title: header.channelTitle || source.channel_title,
              updated_at: new Date().toISOString(),
            })
            .eq('id', source.id);
        } catch {
          // Proceed with playlistItems even if header fetch fails
        }
      }

      if (!targetPlaylistId) {
        throw new YouTubeEngineError('unavailable_or_private', 'Target playlist ID could not be resolved.');
      }

      let discoveredInStep = 0;
      for (let pageIdx = 0; pageIdx < discoverPages; pageIdx++) {
        const wasFirstPage = !cursor.pageToken;
        const page = await fetchPlaylistPage(targetPlaylistId, cursor.pageToken);
        if (wasFirstPage && typeof page.totalResults === 'number') {
          counters.totalInSource = (counters.totalInSource ?? 0) + page.totalResults;
        }
        for (const item of page.items) {
          cursor.pendingItems.push({
            videoId: item.videoId,
            position: item.position,
            sourceId: source.id,
          });
        }
        counters.discovered += page.items.length;
        discoveredInStep += page.items.length;
        cursor.pageToken = page.nextPageToken;

        if (!cursor.pageToken || cursor.pendingItems.length >= 250) {
          break;
        }
      }

      if (cursor.pendingItems.length > 0) {
        cursor.phase = 'hydrate';
      } else if (cursor.pageToken) {
        cursor.phase = 'discover';
      } else {
        await supabaseAdmin
          .from('knowledge_sources')
          .update({ last_imported_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('id', source.id);
        cursor.sourceIndex += 1;
        cursor.pageToken = null;
        cursor.uploadsPlaylistId = null;
        cursor.playlistHeaderFetched = false;
        cursor.phase = cursor.sourceIndex >= cursor.sourceIds.length ? 'done' : 'discover';
      }

      const { data: updated } = await supabaseAdmin
        .from('knowledge_import_jobs')
        .update({
          status: cursor.phase === 'done' ? 'completed' : 'running',
          cursor_json: cursor,
          counters_json: counters,
          last_error_code: null,
          last_error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId)
        .select('*')
        .single();
      job = (updated as unknown as KnowledgeImportJobRecord) || job;
      return {
        job,
        stepSummary: {
          action: cursor.phase === 'done' ? 'completed' : 'discover',
          processedInStep: discoveredInStep,
        },
      };
    }

    // Phase B: Hydrate (bounded slice from cursor.pendingItems; packs up to 50 NEW videos per YouTube API call)
    const nowIso = new Date().toISOString();
    const existingByYtId = new Map<
      string,
      {
        id: string;
        publication_status: KnowledgePublicationStatus;
        classification_status: KnowledgeClassificationStatus;
        editorial_manual_lock: boolean;
        yt_availability?: string;
        is_short?: boolean;
        is_horoscope_or_ephemeral?: boolean;
      }
    >();

    const loadExistingByYtIds = async (ytIds: string[]) => {
      const uniqueIds = Array.from(new Set(ytIds));
      for (let i = 0; i < uniqueIds.length; i += 250) {
        const chunk = uniqueIds.slice(i, i + 250);
        const { data: existingRows } = await supabaseAdmin
          .from('knowledge_videos')
          .select(
            'id, youtube_video_id, publication_status, classification_status, editorial_manual_lock, yt_availability, is_short, is_horoscope_or_ephemeral'
          )
          .in('youtube_video_id', chunk);

        for (const row of existingRows || []) {
          const r = row as {
            id: string;
            youtube_video_id: string;
            publication_status: KnowledgePublicationStatus;
            classification_status: KnowledgeClassificationStatus;
            editorial_manual_lock: boolean;
            yt_availability?: string;
            is_short?: boolean;
            is_horoscope_or_ephemeral?: boolean;
          };
          existingByYtId.set(r.youtube_video_id, r);
        }
      }
    };

    let slice: PendingQueueItem[] = [];
    const skippedDuplicates: Array<{ item: PendingQueueItem; existingId: string }> = [];
    let consumedCount = 0;

    if (cursor.skipAlreadyImported) {
      // Look ahead across pendingItems to reject duplicates in bulk BEFORE spending videos.list calls
      const lookaheadLimit = Math.min(cursor.pendingItems.length, Math.max(batchSize, 250));
      const lookahead = cursor.pendingItems.slice(0, lookaheadLimit);
      await loadExistingByYtIds(lookahead.map((i) => i.videoId));

      const seenInBatch = new Set<string>();
      for (const item of lookahead) {
        consumedCount += 1;
        const existingRec = existingByYtId.get(item.videoId);
        if (existingRec) {
          counters.duplicatesSkipped += 1;
          counters.existingRecognised += 1;
          skippedDuplicates.push({ item, existingId: existingRec.id });
          continue;
        }
        if (seenInBatch.has(item.videoId)) {
          counters.duplicatesSkipped += 1;
          continue;
        }
        seenInBatch.add(item.videoId);
        slice.push(item);
        if (slice.length >= batchSize) {
          break;
        }
      }
      cursor.pendingItems = cursor.pendingItems.slice(consumedCount);
    } else {
      slice = cursor.pendingItems.slice(0, batchSize);
      cursor.pendingItems = cursor.pendingItems.slice(batchSize);
      consumedCount = slice.length;
      await loadExistingByYtIds(slice.map((s) => s.videoId));
    }

    // Preload any referenced source records in one query
    const sourceCache = new Map<string, KnowledgeSourceRecord>([[source.id, source]]);
    const extraSourceIds = Array.from(
      new Set(
        [...slice, ...skippedDuplicates.map((d) => d.item)]
          .map((i) => i.sourceId || source.id)
          .filter((sid) => sid && !sourceCache.has(sid))
      )
    );
    if (extraSourceIds.length > 0) {
      const { data: extraSrcRows } = await supabaseAdmin
        .from('knowledge_sources')
        .select('*')
        .in('id', extraSourceIds);
      for (const row of extraSrcRows || []) {
        const rec = row as unknown as KnowledgeSourceRecord;
        sourceCache.set(rec.id, rec);
      }
    }
    const getSourceForItem = (itemSourceId?: string): KnowledgeSourceRecord =>
      (itemSourceId && sourceCache.get(itemSourceId)) || source;

    // Resolve any target destination library metadata (Cosmic Library vs Placement)
    const candidateTargetSlugs = Array.from(
      new Set(
        [
          cursor.forceDirectLibrarySlug,
          ...Array.from(sourceCache.values()).map((s) => s.default_library_slug),
        ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      )
    );
    const targetLibMetaBySlug =
      candidateTargetSlugs.length > 0
        ? await resolveLibraryMetaBySlugs(supabaseAdmin, candidateTargetSlugs)
        : new Map<string, ResolvedLibraryMeta>();

    let linkedExistingDuplicatesCount = 0;

    // Bulk upsert source links (and optional direct target library links) for all skipped duplicates in this step
    if (skippedDuplicates.length > 0) {
      const dupLinkMap = new Map<
        string,
        { source_id: string; video_id: string; position_in_source: number; discovered_at: string }
      >();
      const dupTargetLibMap = new Map<string, Record<string, unknown>>();
      const dupAutoApproveIds = new Set<string>();

      for (const { item, existingId } of skippedDuplicates) {
        const src = getSourceForItem(item.sourceId);
        const key = `${src.id}|${existingId}`;
        if (!dupLinkMap.has(key)) {
          dupLinkMap.set(key, {
            source_id: src.id,
            video_id: existingId,
            position_in_source: item.position ?? 0,
            discovered_at: nowIso,
          });
        }

        const dupTargetSlug = cursor.forceDirectLibrarySlug || src.default_library_slug || null;
        const dupTargetMeta = dupTargetSlug ? targetLibMetaBySlug.get(dupTargetSlug) : undefined;
        const shouldLinkExisting = Boolean(
          dupTargetMeta &&
            (cursor.linkExistingToTarget || dupTargetMeta.collection_scope === 'astrology')
        );
        if (shouldLinkExisting && dupTargetMeta) {
          const exMeta = existingByYtId.get(item.videoId);
          const eligibleExisting =
            exMeta &&
            (!exMeta.yt_availability || exMeta.yt_availability === 'ok') &&
            !exMeta.is_short &&
            !exMeta.is_horoscope_or_ephemeral;
          if (eligibleExisting) {
            const pairKey = `${existingId}|${dupTargetMeta.id}`;
            if (!dupTargetLibMap.has(pairKey)) {
              dupTargetLibMap.set(pairKey, {
                video_id: existingId,
                library_id: dupTargetMeta.id,
                teaching_scope: 'direct',
                assignment_source: 'manual',
                is_locked_by_editor: true,
                editorial_note: '',
                updated_at: nowIso,
              });
            }
            if (
              dupTargetMeta.collection_scope === 'astrology' &&
              (exMeta.publication_status === 'imported' ||
                exMeta.publication_status === 'classified' ||
                exMeta.publication_status === 'needs_review')
            ) {
              dupAutoApproveIds.add(existingId);
            }
          }
        }
      }
      const dupLinks = Array.from(dupLinkMap.values());
      for (let i = 0; i < dupLinks.length; i += 250) {
        await supabaseAdmin
          .from('knowledge_source_videos')
          .upsert(dupLinks.slice(i, i + 250), { onConflict: 'source_id,video_id' });
      }

      const dupTargetRows = Array.from(dupTargetLibMap.values());
      if (dupTargetRows.length > 0) {
        for (let i = 0; i < dupTargetRows.length; i += 200) {
          await supabaseAdmin
            .from('knowledge_video_libraries')
            .upsert(dupTargetRows.slice(i, i + 200), { onConflict: 'video_id,library_id' });
        }
        linkedExistingDuplicatesCount = dupTargetRows.length;
      }

      const approveDupList = Array.from(dupAutoApproveIds);
      if (approveDupList.length > 0) {
        for (let i = 0; i < approveDupList.length; i += 200) {
          await supabaseAdmin
            .from('knowledge_videos')
            .update({
              publication_status: 'approved',
              editorial_manual_lock: true,
              updated_at: nowIso,
            })
            .in('id', approveDupList.slice(i, i + 200));
        }
      }
    }

    const shortUrlSet = new Set(slice.filter((s) => s.isShortUrl).map((s) => s.videoId));
    const forceIncludeSet = new Set(slice.filter((s) => s.forceInclude).map((s) => s.videoId));
    const positionByVideoId = new Map(slice.map((s) => [s.videoId, s.position]));
    const sourceIdByVideoId = new Map(slice.map((s) => [s.videoId, s.sourceId || source.id]));
    const idsToFetch = Array.from(new Set(slice.map((s) => s.videoId)));

    const { found, missingVideoIds } =
      idsToFetch.length > 0
        ? await fetchVideosMetadataBatch(idsToFetch)
        : { found: [] as YouTubeFetchedVideoMetadata[], missingVideoIds: [] as string[] };

    interface PreparedItem {
      meta: YouTubeFetchedVideoMetadata;
      itemSource: KnowledgeSourceRecord;
      existing?: {
        id: string;
        publication_status: KnowledgePublicationStatus;
        classification_status: KnowledgeClassificationStatus;
        editorial_manual_lock: boolean;
      };
      hookResult: ClassifyHookResult | null;
      finalIsShort: boolean;
      finalIsHoroscope: boolean;
      isUnavailable: boolean;
      pubStatus: KnowledgePublicationStatus;
      classStatus: KnowledgeClassificationStatus;
      evidence: KnowledgeClassificationEvidence;
      shouldApplyLinks: boolean;
      directTargetMatch: {
        librarySlug: string;
        libraryId: string;
        isAstrology: boolean;
      } | null;
      shouldApplyDirectLink: boolean;
      videoRowId?: string;
    }

    const preparedNew: PreparedItem[] = [];
    const preparedExisting: PreparedItem[] = [];
    const seenFoundIds = new Set<string>();

    for (const meta of found) {
      if (seenFoundIds.has(meta.youtube_video_id)) continue;
      seenFoundIds.add(meta.youtube_video_id);
      counters.retrieved += 1;

      const itemSource = getSourceForItem(sourceIdByVideoId.get(meta.youtube_video_id));
      const existing = existingByYtId.get(meta.youtube_video_id);
      const isShortUrl = shortUrlSet.has(meta.youtube_video_id);
      const forceInclude = forceIncludeSet.has(meta.youtube_video_id);
      const rawShort = detectHeuristicShort(meta, isShortUrl);
      const heuristicShort = forceInclude ? false : rawShort;
      const isUnavailable = meta.yt_availability !== 'ok' || !meta.embeddable;

      let hookResult: ClassifyHookResult | null = null;
      if (!heuristicShort && !isUnavailable) {
        if (options.classifyHook) {
          hookResult = await options.classifyHook({
            video: meta,
            source: itemSource,
            isShortUrl,
          });
        } else {
          const det = classifyVideoDeterministic(
            {
              youtube_video_id: meta.youtube_video_id,
              title: meta.title,
              description_excerpt: meta.description_excerpt,
              tags_excerpt: meta.tags_excerpt,
              duration_sec: meta.duration_sec,
              language: meta.default_language,
              is_short_url: forceInclude ? false : isShortUrl,
            },
            {
              sourceType: itemSource.source_type,
              defaultTradition: itemSource.default_tradition,
              defaultLibrarySlug: itemSource.default_library_slug,
              sourceTitle: itemSource.title,
            }
          );
          hookResult = {
            publicationStatus: det.publicationStatus,
            classificationStatus: det.classificationStatus,
            tradition: det.tradition,
            isShort: forceInclude ? false : det.isShort,
            isHoroscopeOrEphemeral: det.isHoroscopeOrEphemeral,
            contentChannel: det.contentChannel,
            applicability: det.applicability,
            transitMeta: det.transitMeta,
            evidence: det.evidence,
            libraryMatches: det.libraryMatches,
          };
        }
      }

      const finalIsShort = forceInclude ? false : (hookResult?.isShort ?? heuristicShort);
      const finalIsHoroscope = hookResult?.isHoroscopeOrEphemeral ?? false;

      let pubStatus: KnowledgePublicationStatus = 'imported';
      let classStatus: KnowledgeClassificationStatus = 'unmatched';
      let evidence: KnowledgeClassificationEvidence = {};

      let directTargetMatch: PreparedItem['directTargetMatch'] = null;
      let shouldApplyDirectLink = false;

      if (isUnavailable) {
        pubStatus = 'unavailable';
      } else if (finalIsShort || finalIsHoroscope) {
        pubStatus = 'excluded';
        evidence =
          hookResult?.evidence && Object.keys(hookResult.evidence).length > 0
            ? hookResult.evidence
            : {
                exclusionReason: finalIsShort
                  ? 'YouTube Short'
                  : 'Horoscope or ephemeral forecast',
              };
      } else if (hookResult) {
        pubStatus = hookResult.publicationStatus;
        classStatus = hookResult.classificationStatus;
        evidence = hookResult.evidence;

        // Direct folder / Cosmic Library Root targeting (preserves classifier purity)
        const targetSlug = cursor.forceDirectLibrarySlug || itemSource.default_library_slug || null;
        const targetMeta = targetSlug ? targetLibMetaBySlug.get(targetSlug) : undefined;
        const shouldDirectLink = Boolean(
          targetMeta &&
            (targetMeta.collection_scope === 'astrology' ||
              cursor.forceDirectLibrarySlug === targetMeta.slug)
        );
        if (shouldDirectLink && targetMeta) {
          directTargetMatch = {
            librarySlug: targetMeta.slug,
            libraryId: targetMeta.id,
            isAstrology: targetMeta.collection_scope === 'astrology',
          };
          shouldApplyDirectLink = Boolean(
            targetMeta.collection_scope === 'astrology' ||
              cursor.linkExistingToTarget ||
              !existing ||
              !existing.editorial_manual_lock
          );
          const withoutTarget = hookResult.libraryMatches.filter(
            (m) => m.librarySlug !== targetMeta.slug
          );
          hookResult = {
            ...hookResult,
            libraryMatches: [
              ...withoutTarget,
              {
                librarySlug: targetMeta.slug,
                teachingScope: 'direct',
                assignmentSource: 'manual',
              },
            ],
          };
          if (targetMeta.collection_scope === 'astrology') {
            if (evidence.playlistConflictReason) {
              evidence = { ...evidence, playlistConflictReason: null };
            }
            if (classStatus === 'playlist_conflict' || classStatus === 'unmatched') {
              classStatus = 'clear';
            }
            pubStatus = 'approved';
            hookResult.publicationStatus = 'approved';
            hookResult.classificationStatus = classStatus;
          } else if (cursor.forceDirectLibrarySlug === targetMeta.slug) {
            if (evidence.playlistConflictReason) {
              evidence = { ...evidence, playlistConflictReason: null };
            }
            if (classStatus === 'playlist_conflict') {
              classStatus = 'clear';
            }
            if (pubStatus === 'needs_review' || pubStatus === 'imported') {
              pubStatus = 'classified';
            }
            hookResult.publicationStatus = pubStatus;
            hookResult.classificationStatus = classStatus;
          }
        }
      }

      const shouldApplyLinks = Boolean(
        !isUnavailable &&
          !finalIsShort &&
          !finalIsHoroscope &&
          hookResult &&
          hookResult.libraryMatches.length > 0 &&
          !(existing?.editorial_manual_lock)
      );

      const entry: PreparedItem = {
        meta,
        itemSource,
        existing,
        hookResult,
        finalIsShort,
        finalIsHoroscope,
        isUnavailable,
        pubStatus,
        classStatus,
        evidence,
        shouldApplyLinks,
        directTargetMatch,
        shouldApplyDirectLink,
      };

      if (existing) {
        preparedExisting.push(entry);
      } else {
        preparedNew.push(entry);
      }
    }

    const completedItems: PreparedItem[] = [];

    // 1) Update existing videos (concurrent chunks of 10)
    if (preparedExisting.length > 0) {
      for (let i = 0; i < preparedExisting.length; i += 10) {
        const chunk = preparedExisting.slice(i, i + 10);
        await Promise.all(
          chunk.map(async (item) => {
            const existing = item.existing!;
            counters.existingRecognised += 1;
            item.videoRowId = existing.id;

            const ytPatch: Record<string, unknown> = {
              title: item.meta.title,
              thumbnail_url: item.meta.thumbnail_url,
              duration_sec: item.meta.duration_sec,
              channel_id: item.meta.channel_id,
              channel_title: item.meta.channel_title,
              published_at: item.meta.published_at,
              ...(item.meta.default_language ? { language: item.meta.default_language } : {}),
              embeddable: item.meta.embeddable,
              yt_availability: item.meta.yt_availability,
              yt_metadata_fetched_at: nowIso,
              description_excerpt: item.meta.description_excerpt,
              tags_excerpt: item.meta.tags_excerpt,
              updated_at: nowIso,
            };

            if (item.isUnavailable) {
              ytPatch.publication_status = 'unavailable';
              counters.unavailable += 1;
            } else if (!existing.editorial_manual_lock) {
              if (item.finalIsShort || item.finalIsHoroscope) {
                ytPatch.is_short = item.finalIsShort;
                ytPatch.is_horoscope_or_ephemeral = item.finalIsHoroscope;
                ytPatch.publication_status = 'excluded';
                ytPatch.classification_status = 'unmatched';
                ytPatch.classification_evidence_json = item.evidence;
                ytPatch.content_channel = item.hookResult?.contentChannel || (item.finalIsHoroscope ? 'transit_forecast' : 'foundational');
                if (item.hookResult?.applicability) {
                  ytPatch.applicability_json = item.hookResult.applicability;
                }
                if (item.hookResult?.transitMeta) {
                  ytPatch.transit_meta_json = item.hookResult.transitMeta;
                }
                counters.excludedShortsOrHoroscopes += 1;
              } else if (item.hookResult) {
                ytPatch.publication_status = item.hookResult.publicationStatus;
                ytPatch.classification_status = item.hookResult.classificationStatus;
                ytPatch.classification_evidence_json = item.hookResult.evidence;
                if (item.hookResult.contentChannel) {
                  ytPatch.content_channel = item.hookResult.contentChannel;
                }
                if (item.hookResult.applicability) {
                  ytPatch.applicability_json = item.hookResult.applicability;
                }
                if (item.hookResult.transitMeta) {
                  ytPatch.transit_meta_json = item.hookResult.transitMeta;
                }
                if (item.hookResult.publicationStatus === 'classified') {
                  counters.classified += 1;
                } else if (item.hookResult.publicationStatus === 'needs_review') {
                  counters.needsReview += 1;
                }
              }
            } else if (
              item.shouldApplyDirectLink &&
              item.directTargetMatch?.isAstrology &&
              (existing.publication_status === 'imported' ||
                existing.publication_status === 'classified' ||
                existing.publication_status === 'needs_review')
            ) {
              ytPatch.publication_status = 'approved';
            }

            const { error: updErr } = await supabaseAdmin
              .from('knowledge_videos')
              .update(ytPatch)
              .eq('id', existing.id);
            if (updErr && isMissing035KnowledgeColumnError(updErr)) {
              await supabaseAdmin
                .from('knowledge_videos')
                .update(strip035VideoColumns(ytPatch))
                .eq('id', existing.id);
            }

            completedItems.push(item);
          })
        );
      }
    }

    // 2) Bulk insert new videos in a single roundtrip (with per-row fallback on rare duplicate race)
    if (preparedNew.length > 0) {
      const insertPayloads = preparedNew.map((item) => ({
        youtube_video_id: item.meta.youtube_video_id,
        title: item.meta.title,
        thumbnail_url: item.meta.thumbnail_url,
        duration_sec: item.meta.duration_sec,
        channel_id: item.meta.channel_id,
        channel_title: item.meta.channel_title,
        published_at: item.meta.published_at,
        embeddable: item.meta.embeddable,
        yt_availability: item.meta.yt_availability,
        yt_metadata_fetched_at: nowIso,
        description_excerpt: item.meta.description_excerpt,
        tags_excerpt: item.meta.tags_excerpt,
        language: item.meta.default_language.startsWith('en') ? 'en' : item.meta.default_language,
        is_short: item.finalIsShort,
        is_horoscope_or_ephemeral: item.finalIsHoroscope,
        publication_status: item.pubStatus,
        classification_status: item.classStatus,
        classification_evidence_json: item.evidence,
        content_channel:
          item.hookResult?.contentChannel ||
          (item.finalIsHoroscope ? 'transit_forecast' : 'personal_chart'),
        applicability_json: item.hookResult?.applicability || {
          version: 1,
          mode: item.pubStatus === 'needs_review' ? 'ambiguous_needs_review' : 'general_educational',
          chartScope: 'general',
          requiredClauses: [],
        },
        transit_meta_json: item.hookResult?.transitMeta || {},
      }));

      let { data: bulkInserted, error: bulkInsErr } = await supabaseAdmin
        .from('knowledge_videos')
        .insert(insertPayloads)
        .select('id, youtube_video_id');

      if (bulkInsErr && isMissing035KnowledgeColumnError(bulkInsErr)) {
        const retryRes = await supabaseAdmin
          .from('knowledge_videos')
          .insert(insertPayloads.map((row) => strip035VideoColumns(row)))
          .select('id, youtube_video_id');
        bulkInserted = retryRes.data;
        bulkInsErr = retryRes.error;
      }

      if (!bulkInsErr && Array.isArray(bulkInserted) && bulkInserted.length === preparedNew.length) {
        const idByYtId = new Map<string, string>();
        for (const row of bulkInserted) {
          const r = row as { id?: string; youtube_video_id?: string };
          if (r.id && r.youtube_video_id) {
            idByYtId.set(String(r.youtube_video_id), String(r.id));
          }
        }
        for (const item of preparedNew) {
          const rowId = idByYtId.get(item.meta.youtube_video_id);
          if (!rowId) {
            counters.errors += 1;
            continue;
          }
          item.videoRowId = rowId;
          counters.newlyAdded += 1;
          if (item.pubStatus === 'unavailable') counters.unavailable += 1;
          else if (item.pubStatus === 'excluded') counters.excludedShortsOrHoroscopes += 1;
          else if (item.pubStatus === 'classified' || item.pubStatus === 'approved') counters.classified += 1;
          else if (item.pubStatus === 'needs_review') counters.needsReview += 1;
          completedItems.push(item);
        }
      } else {
        // Fallback to individual inserts if a race condition occurred
        for (let idx = 0; idx < preparedNew.length; idx++) {
          const item = preparedNew[idx];
          const payload = insertPayloads[idx];
          let { data: insertedVideo, error: vidInsErr } = await supabaseAdmin
            .from('knowledge_videos')
            .insert(payload)
            .select('id')
            .single();

          if (vidInsErr && isMissing035KnowledgeColumnError(vidInsErr)) {
            const retrySingle = await supabaseAdmin
              .from('knowledge_videos')
              .insert(strip035VideoColumns(payload))
              .select('id')
              .single();
            insertedVideo = retrySingle.data;
            vidInsErr = retrySingle.error;
          }

          if (vidInsErr || !insertedVideo) {
            const isDupConflict =
              (vidInsErr as { code?: string; message?: string } | null)?.code === '23505' ||
              String((vidInsErr as { message?: string } | null)?.message || '')
                .toLowerCase()
                .includes('duplicate');

            if (isDupConflict) {
              const { data: racedRow } = await supabaseAdmin
                .from('knowledge_videos')
                .select('id')
                .eq('youtube_video_id', item.meta.youtube_video_id)
                .maybeSingle();

              if (racedRow && (racedRow as { id?: string }).id) {
                counters.duplicatesSkipped += 1;
                counters.existingRecognised += 1;
                item.videoRowId = String((racedRow as { id: string }).id);
                completedItems.push(item);
              } else {
                counters.errors += 1;
              }
            } else {
              counters.errors += 1;
            }
          } else {
            counters.newlyAdded += 1;
            if (item.pubStatus === 'unavailable') counters.unavailable += 1;
            else if (item.pubStatus === 'excluded') counters.excludedShortsOrHoroscopes += 1;
            else if (item.pubStatus === 'classified' || item.pubStatus === 'approved') counters.classified += 1;
            else if (item.pubStatus === 'needs_review') counters.needsReview += 1;
            item.videoRowId = String((insertedVideo as { id: string }).id);
            completedItems.push(item);
          }
        }
      }
    }

    // 3) Bulk upsert source <-> video links
    if (completedItems.length > 0) {
      const sourceLinkMap = new Map<
        string,
        { source_id: string; video_id: string; position_in_source: number; discovered_at: string }
      >();
      for (const item of completedItems) {
        if (!item.videoRowId) continue;
        const key = `${item.itemSource.id}|${item.videoRowId}`;
        if (!sourceLinkMap.has(key)) {
          sourceLinkMap.set(key, {
            source_id: item.itemSource.id,
            video_id: item.videoRowId,
            position_in_source: positionByVideoId.get(item.meta.youtube_video_id) ?? 0,
            discovered_at: nowIso,
          });
        }
      }
      const sourceLinks = Array.from(sourceLinkMap.values());
      if (sourceLinks.length > 0) {
        await supabaseAdmin
          .from('knowledge_source_videos')
          .upsert(sourceLinks, { onConflict: 'source_id,video_id' });
      }
    }

    // 4) Bulk resolve & upsert classifier / playlist library links (respecting locked links)
    const linkItems = completedItems.filter(
      (item) =>
        (item.shouldApplyLinks || item.shouldApplyDirectLink) &&
        item.videoRowId &&
        item.hookResult
    );
    if (linkItems.length > 0) {
      const linkVideoIds = linkItems.map((i) => i.videoRowId!);
      const allSlugs = linkItems.flatMap((i) => [
        ...(i.shouldApplyLinks ? i.hookResult!.libraryMatches.map((m) => m.librarySlug) : []),
        ...(i.shouldApplyDirectLink && i.directTargetMatch
          ? [i.directTargetMatch.librarySlug]
          : []),
      ]);

      const [{ data: lockedLinks }, libCache] = await Promise.all([
        supabaseAdmin
          .from('knowledge_video_libraries')
          .select('video_id, library_id')
          .in('video_id', linkVideoIds)
          .eq('is_locked_by_editor', true),
        resolveLibraryIdsBySlugs(supabaseAdmin, allSlugs),
      ]);

      const lockedPairSet = new Set(
        (lockedLinks || []).map((l) => {
          const row = l as { video_id: string; library_id: string };
          return `${row.video_id}|${row.library_id}`;
        })
      );

      const libLinkMap = new Map<string, Record<string, unknown>>();
      for (const item of linkItems) {
        const vidRowId = item.videoRowId!;
        if (item.shouldApplyDirectLink && item.directTargetMatch) {
          const directLibId =
            libCache.get(item.directTargetMatch.librarySlug) || item.directTargetMatch.libraryId;
          const directPairKey = `${vidRowId}|${directLibId}`;
          libLinkMap.set(directPairKey, {
            video_id: vidRowId,
            library_id: directLibId,
            teaching_scope: 'direct',
            condition_json: {},
            assignment_source: 'manual',
            is_locked_by_editor: true,
            editorial_note: '',
            updated_at: nowIso,
          });
        }
        if (!item.shouldApplyLinks) continue;
        for (const match of item.hookResult!.libraryMatches) {
          const libId = libCache.get(match.librarySlug);
          if (!libId) continue;
          const pairKey = `${vidRowId}|${libId}`;
          if (lockedPairSet.has(pairKey) || libLinkMap.has(pairKey)) continue;

          libLinkMap.set(pairKey, {
            video_id: vidRowId,
            library_id: libId,
            teaching_scope: match.teachingScope,
            condition_json: match.condition || {},
            assignment_source: match.assignmentSource,
            is_locked_by_editor: match.assignmentSource === 'manual',
            editorial_note: match.editorialNote || '',
            updated_at: nowIso,
          });
        }
      }

      const libUpsertRows = Array.from(libLinkMap.values());
      for (let i = 0; i < libUpsertRows.length; i += 200) {
        const batch = libUpsertRows.slice(i, i + 200);
        const { error: linkErr } = await supabaseAdmin
          .from('knowledge_video_libraries')
          .upsert(batch, { onConflict: 'video_id,library_id' });
        if (linkErr) {
          counters.errors += 1;
          logger.error('Failed upserting knowledge_video_libraries batch during import', {
            jobId,
            error: linkErr.message,
          });
        }
      }
    }

    if (completedItems.length > 0 || linkedExistingDuplicatesCount > 0) {
      invalidateKnowledgeCatalogCache();
    }

    // 5) Handle missing/deleted/private IDs absent from videos.list response in one bulk update
    const missingExistingRowIds: string[] = [];
    for (const missingId of missingVideoIds) {
      counters.unavailable += 1;
      const existing = existingByYtId.get(missingId);
      if (existing) {
        missingExistingRowIds.push(existing.id);
      }
    }
    if (missingExistingRowIds.length > 0) {
      await supabaseAdmin
        .from('knowledge_videos')
        .update({
          yt_availability: 'unavailable',
          publication_status: 'unavailable',
          yt_metadata_fetched_at: nowIso,
          updated_at: nowIso,
        })
        .in('id', missingExistingRowIds);
    }

    if (cursor.pendingItems.length === 0) {
      if (cursor.fromExplicitSelection) {
        if (cursor.sourceIds.length > 0) {
          await supabaseAdmin
            .from('knowledge_sources')
            .update({ last_imported_at: nowIso, updated_at: nowIso })
            .in('id', cursor.sourceIds);
        }
        cursor.sourceIndex = cursor.sourceIds.length;
        cursor.pageToken = null;
        cursor.uploadsPlaylistId = null;
        cursor.playlistHeaderFetched = false;
        cursor.phase = 'done';
      } else if (cursor.pageToken) {
        cursor.phase = 'discover';
      } else {
        await supabaseAdmin
          .from('knowledge_sources')
          .update({ last_imported_at: nowIso, updated_at: nowIso })
          .eq('id', source.id);
        cursor.sourceIndex += 1;
        cursor.pageToken = null;
        cursor.uploadsPlaylistId = null;
        cursor.playlistHeaderFetched = false;
        cursor.phase = cursor.sourceIndex >= cursor.sourceIds.length ? 'done' : 'discover';
      }
    }

    const { data: updatedJob } = await supabaseAdmin
      .from('knowledge_import_jobs')
      .update({
        status: cursor.phase === 'done' ? 'completed' : 'running',
        cursor_json: cursor,
        counters_json: counters,
        last_error_code: null,
        last_error_message: null,
        updated_at: nowIso,
      })
      .eq('id', jobId)
      .select('*')
      .single();

    return {
      job: (updatedJob as unknown as KnowledgeImportJobRecord) || job,
      stepSummary: {
        action: cursor.phase === 'done' ? 'completed' : 'hydrate',
        processedInStep: consumedCount,
      },
    };
  } catch (err) {
    const errCategory =
      err instanceof YouTubeEngineError ? err.category : 'network_or_upstream';
    const errMsg =
      err instanceof Error ? err.message : 'Unexpected failure stepping import job';
    counters.errors += 1;

    // Preserve cursor_json intact so retry resumes from exact same position
    const { data: failedRow } = await supabaseAdmin
      .from('knowledge_import_jobs')
      .update({
        status: 'failed',
        counters_json: counters,
        last_error_code: errCategory,
        last_error_message: errMsg.slice(0, 400),
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .select('*')
      .single();

    return {
      job: (failedRow as unknown as KnowledgeImportJobRecord) || job,
      stepSummary: { action: 'noop', processedInStep: 0 },
    };
  }
  } finally {
    activeStepLocks.delete(jobId);
  }
}

export async function pauseImportJob(jobId: string): Promise<KnowledgeImportJobRecord | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin
    .from('knowledge_import_jobs')
    .update({ status: 'paused', updated_at: new Date().toISOString() })
    .eq('id', jobId)
    .neq('status', 'completed')
    .select('*')
    .maybeSingle();
  return (data as unknown as KnowledgeImportJobRecord) || null;
}

export async function resumeImportJob(jobId: string): Promise<KnowledgeImportJobRecord | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin
    .from('knowledge_import_jobs')
    .update({ status: 'pending', updated_at: new Date().toISOString() })
    .eq('id', jobId)
    .in('status', ['paused', 'failed', 'running', 'pending'])
    .select('*')
    .maybeSingle();
  return (data as unknown as KnowledgeImportJobRecord) || null;
}

export async function retryFailedImportJob(jobId: string): Promise<KnowledgeImportJobRecord | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin
    .from('knowledge_import_jobs')
    .update({
      status: 'pending',
      last_error_code: null,
      last_error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId)
    .eq('status', 'failed')
    .select('*')
    .maybeSingle();
  return (data as unknown as KnowledgeImportJobRecord) || null;
}

/**
 * Drives a knowledge import job cleanly on the backend (independent of browser tabs).
 * On Node.js (`server.ts`), iterates until completed, paused, or failed.
 * On Cloudflare Workers (`CLOUDFLARE_WORKER=1`), runs a bounded burst inside `ctx.waitUntil`
 * and polling/resume seamlessly continues remaining slices if needed.
 */
export function kickBackgroundImportJob(jobId: string): void {
  if (!jobId || activeBackgroundJobs.has(jobId)) {
    return;
  }
  activeBackgroundJobs.add(jobId);

  scheduleBackgroundTask(async () => {
    const isCfWorker = process.env.CLOUDFLARE_WORKER === '1';
    const maxIterations = isCfWorker ? 12 : 2000;
    const discoverPages = isCfWorker ? 1 : 5;
    const yieldDelayMs = isCfWorker ? 50 : 25;
    try {
      for (let i = 0; i < maxIterations; i++) {
        const res = await stepKnowledgeImportJob(jobId, {
          batchSize: 50,
          discoverPages,
        });
        const status = res.job.status;
        if (status === 'completed' || status === 'paused' || status === 'failed') {
          break;
        }
        // Yield cleanly to event loop between batches
        await new Promise((resolve) => setTimeout(resolve, yieldDelayMs));
      }
    } catch (err) {
      logger.dedupedError(
        `knowledgeImporter:bg:${jobId}`,
        '[knowledgeImporter] Background runner error',
        err
      );
    } finally {
      activeBackgroundJobs.delete(jobId);
    }
  });
}

/**
 * Recovers interrupted 'running' / 'pending' import jobs after a Node server restart.
 */
export async function recoverOrphanedImportJobsOnStartup(): Promise<void> {
  if (process.env.CLOUDFLARE_WORKER === '1') {
    return;
  }
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return;
  }
  try {
    const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data } = await supabaseAdmin
      .from('knowledge_import_jobs')
      .select('id, status')
      .in('status', ['running', 'pending'])
      .gte('updated_at', cutoffIso)
      .order('updated_at', { ascending: false })
      .limit(10);

    for (const row of data || []) {
      const id = String((row as { id: string }).id);
      if (id) {
        kickBackgroundImportJob(id);
      }
    }
  } catch (err) {
    logger.dedupedError(
      'knowledgeImporter:startup-recovery',
      '[knowledgeImporter] Startup orphan recovery skipped',
      err
    );
  }
}

/**
 * Refreshes YouTube-sourced metadata for up to 50 videos while preserving
 * all CosmicCouncil editorial classifications, library links, notes, and rankings.
 * Marks deleted/private/unlisted-missing videos as `unavailable`.
 */
export async function refreshYouTubeVideosBatch(
  youtubeVideoIds: string[]
): Promise<{
  refreshedCount: number;
  markedUnavailableCount: number;
  missingVideoIds: string[];
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const batch = Array.from(new Set(youtubeVideoIds.map((v) => v.trim()).filter(Boolean))).slice(0, 50);
  if (batch.length === 0) {
    return { refreshedCount: 0, markedUnavailableCount: 0, missingVideoIds: [] };
  }

  const { found, missingVideoIds } = await fetchVideosMetadataBatch(batch);
  const nowIso = new Date().toISOString();
  let refreshedCount = 0;
  let markedUnavailableCount = 0;

  for (const meta of found) {
    const isUnavailable = meta.yt_availability !== 'ok' || !meta.embeddable;
    const patch: Record<string, unknown> = {
      title: meta.title,
      thumbnail_url: meta.thumbnail_url,
      duration_sec: meta.duration_sec,
      channel_id: meta.channel_id,
      channel_title: meta.channel_title,
      published_at: meta.published_at,
      ...(meta.default_language ? { language: meta.default_language } : {}),
      embeddable: meta.embeddable,
      yt_availability: meta.yt_availability,
      yt_metadata_fetched_at: nowIso,
      description_excerpt: meta.description_excerpt,
      tags_excerpt: meta.tags_excerpt,
      updated_at: nowIso,
    };

    if (isUnavailable) {
      patch.publication_status = 'unavailable';
      markedUnavailableCount += 1;
    }

    const { error } = await supabaseAdmin
      .from('knowledge_videos')
      .update(patch)
      .eq('youtube_video_id', meta.youtube_video_id);
    if (!error) {
      refreshedCount += 1;
    }
  }

  if (missingVideoIds.length > 0) {
    const { error } = await supabaseAdmin
      .from('knowledge_videos')
      .update({
        yt_availability: 'unavailable',
        publication_status: 'unavailable',
        yt_metadata_fetched_at: nowIso,
        updated_at: nowIso,
      })
      .in('youtube_video_id', missingVideoIds);
    if (!error) {
      markedUnavailableCount += missingVideoIds.length;
    }
  }

  if (refreshedCount > 0 || markedUnavailableCount > 0) {
    invalidateKnowledgeCatalogCache();
  }

  return {
    refreshedCount,
    markedUnavailableCount,
    missingVideoIds,
  };
}

export async function refreshStaleVideos(
  staleOlderThanDays = 25,
  limit = 50
): Promise<{
  staleQueried: number;
  refreshedCount: number;
  markedUnavailableCount: number;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const cappedLimit = Math.min(50, Math.max(1, Math.trunc(limit)));
  const cutoffIso = new Date(
    Date.now() - Math.max(1, staleOlderThanDays) * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data, error } = await supabaseAdmin
    .from('knowledge_videos')
    .select('youtube_video_id')
    .or(`yt_metadata_fetched_at.is.null,yt_metadata_fetched_at.lt.${cutoffIso}`)
    .order('yt_metadata_fetched_at', { ascending: true, nullsFirst: true })
    .limit(cappedLimit);

  if (error) {
    throw new Error(`Failed querying stale videos: ${error.message}`);
  }

  const ids = (data || []).map((r) => String((r as { youtube_video_id: string }).youtube_video_id));
  if (ids.length === 0) {
    return { staleQueried: 0, refreshedCount: 0, markedUnavailableCount: 0 };
  }

  const res = await refreshYouTubeVideosBatch(ids);
  return {
    staleQueried: ids.length,
    refreshedCount: res.refreshedCount,
    markedUnavailableCount: res.markedUnavailableCount,
  };
}

export async function refreshSourceMetadata(
  sourceId: string,
  offset = 0,
  limit = 50
): Promise<{
  refreshedCount: number;
  markedUnavailableCount: number;
  hasMore: boolean;
  nextOffset: number;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  const cappedLimit = Math.min(50, Math.max(1, Math.trunc(limit)));
  const safeOffset = Math.max(0, Math.trunc(offset));

  const { data: joins, error } = await supabaseAdmin
    .from('knowledge_source_videos')
    .select('video_id')
    .eq('source_id', sourceId)
    .order('position_in_source', { ascending: true })
    .range(safeOffset, safeOffset + cappedLimit);

  if (error) {
    throw new Error(`Failed loading source videos: ${error.message}`);
  }

  const rows = (joins || []) as Array<{ video_id: string }>;
  const hasMore = rows.length > cappedLimit;
  const pageVideoIds = rows.slice(0, cappedLimit).map((r) => r.video_id);

  if (pageVideoIds.length === 0) {
    return { refreshedCount: 0, markedUnavailableCount: 0, hasMore: false, nextOffset: safeOffset };
  }

  const { data: videoRows } = await supabaseAdmin
    .from('knowledge_videos')
    .select('youtube_video_id')
    .in('id', pageVideoIds);

  const ytIds = (videoRows || []).map((v) => String((v as { youtube_video_id: string }).youtube_video_id));
  const refreshed = await refreshYouTubeVideosBatch(ytIds);

  return {
    refreshedCount: refreshed.refreshedCount,
    markedUnavailableCount: refreshed.markedUnavailableCount,
    hasMore,
    nextOffset: safeOffset + pageVideoIds.length,
  };
}
