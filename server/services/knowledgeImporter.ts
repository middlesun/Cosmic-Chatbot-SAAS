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
import type {
  KnowledgeAssignmentSource,
  KnowledgeClassificationEvidence,
  KnowledgeClassificationStatus,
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
  evidence: KnowledgeClassificationEvidence;
  libraryMatches: ClassifyHookLibraryAssignment[];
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
}

const activeBackgroundJobs = new Set<string>();
const activeStepLocks = new Set<string>();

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
    const batchSize = Math.min(15, Math.max(1, Math.trunc(options.batchSize ?? 15)));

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
      cursor.pageToken = page.nextPageToken;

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
          processedInStep: page.items.length,
        },
      };
    }

    // Phase B: Hydrate (bounded slice from cursor.pendingItems)
    const slice = cursor.pendingItems.slice(0, batchSize);
    cursor.pendingItems = cursor.pendingItems.slice(batchSize);

    const sliceIds = slice.map((s) => s.videoId);
    const shortUrlSet = new Set(slice.filter((s) => s.isShortUrl).map((s) => s.videoId));
    const forceIncludeSet = new Set(slice.filter((s) => s.forceInclude).map((s) => s.videoId));
    const positionByVideoId = new Map(slice.map((s) => [s.videoId, s.position]));
    const sourceIdByVideoId = new Map(slice.map((s) => [s.videoId, s.sourceId || source.id]));

    const sourceCache = new Map<string, KnowledgeSourceRecord>([[source.id, source]]);
    const getSourceForItem = async (vid: string): Promise<KnowledgeSourceRecord> => {
      const targetSrcId = sourceIdByVideoId.get(vid) || source.id;
      const cached = sourceCache.get(targetSrcId);
      if (cached) return cached;
      const { data: extraSrc } = await supabaseAdmin
        .from('knowledge_sources')
        .select('*')
        .eq('id', targetSrcId)
        .maybeSingle();
      if (extraSrc) {
        const rec = extraSrc as unknown as KnowledgeSourceRecord;
        sourceCache.set(targetSrcId, rec);
        return rec;
      }
      return source;
    };

    const { data: existingRows } = await supabaseAdmin
      .from('knowledge_videos')
      .select(
        'id, youtube_video_id, publication_status, classification_status, editorial_manual_lock, language, is_short, is_horoscope_or_ephemeral, editorial_notes'
      )
      .in('youtube_video_id', sliceIds);

    const existingByYtId = new Map<
      string,
      {
        id: string;
        publication_status: KnowledgePublicationStatus;
        classification_status: KnowledgeClassificationStatus;
        editorial_manual_lock: boolean;
      }
    >();

    for (const row of existingRows || []) {
      const r = row as {
        id: string;
        youtube_video_id: string;
        publication_status: KnowledgePublicationStatus;
        classification_status: KnowledgeClassificationStatus;
        editorial_manual_lock: boolean;
      };
      existingByYtId.set(r.youtube_video_id, r);
    }

    const nowIso = new Date().toISOString();
    let idsToFetch = sliceIds;

    if (cursor.skipAlreadyImported && existingByYtId.size > 0) {
      const nonDuplicateIds: string[] = [];
      for (const vid of sliceIds) {
        const existingRec = existingByYtId.get(vid);
        if (existingRec) {
          counters.duplicatesSkipped += 1;
          counters.existingRecognised += 1;
          const itemSource = await getSourceForItem(vid);
          await supabaseAdmin.from('knowledge_source_videos').upsert(
            {
              source_id: itemSource.id,
              video_id: existingRec.id,
              position_in_source: positionByVideoId.get(vid) ?? 0,
              discovered_at: nowIso,
            },
            { onConflict: 'source_id,video_id' }
          );
        } else {
          nonDuplicateIds.push(vid);
        }
      }
      idsToFetch = nonDuplicateIds;
    }

    const { found, missingVideoIds } =
      idsToFetch.length > 0
        ? await fetchVideosMetadataBatch(idsToFetch)
        : { found: [] as YouTubeFetchedVideoMetadata[], missingVideoIds: [] as string[] };

    const libSlugCache = new Map<string, string>();

    const resolveLibraryIdBySlug = async (slug: string): Promise<string | null> => {
      const cached = libSlugCache.get(slug);
      if (cached) return cached;
      const { data: libRow } = await supabaseAdmin
        .from('knowledge_libraries')
        .select('id')
        .eq('slug', slug)
        .maybeSingle();
      if (libRow && (libRow as { id?: string }).id) {
        const id = String((libRow as { id: string }).id);
        libSlugCache.set(slug, id);
        return id;
      }
      return null;
    };

    for (const meta of found) {
      counters.retrieved += 1;
      const itemSource = await getSourceForItem(meta.youtube_video_id);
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
            evidence: det.evidence,
            libraryMatches: det.libraryMatches,
          };
        }
      }

      const finalIsShort = forceInclude ? false : (hookResult?.isShort ?? heuristicShort);
      const finalIsHoroscope = hookResult?.isHoroscopeOrEphemeral ?? false;

      let videoRowId: string;

      if (existing) {
        counters.existingRecognised += 1;
        videoRowId = existing.id;

        const ytPatch: Record<string, unknown> = {
          title: meta.title,
          thumbnail_url: meta.thumbnail_url,
          duration_sec: meta.duration_sec,
          channel_id: meta.channel_id,
          channel_title: meta.channel_title,
          published_at: meta.published_at,
          embeddable: meta.embeddable,
          yt_availability: meta.yt_availability,
          yt_metadata_fetched_at: nowIso,
          description_excerpt: meta.description_excerpt,
          tags_excerpt: meta.tags_excerpt,
          updated_at: nowIso,
        };

        if (isUnavailable) {
          ytPatch.publication_status = 'unavailable';
          counters.unavailable += 1;
        } else if (!existing.editorial_manual_lock) {
          if (finalIsShort || finalIsHoroscope) {
            ytPatch.is_short = finalIsShort;
            ytPatch.is_horoscope_or_ephemeral = finalIsHoroscope;
            ytPatch.publication_status = 'excluded';
            ytPatch.classification_status = 'unmatched';
            ytPatch.classification_evidence_json =
              hookResult?.evidence && Object.keys(hookResult.evidence).length > 0
                ? hookResult.evidence
                : {
                    exclusionReason: finalIsShort
                      ? 'YouTube Short'
                      : 'Horoscope or ephemeral forecast',
                  };
            counters.excludedShortsOrHoroscopes += 1;
          } else if (hookResult) {
            ytPatch.publication_status = hookResult.publicationStatus;
            ytPatch.classification_status = hookResult.classificationStatus;
            ytPatch.classification_evidence_json = hookResult.evidence;
            if (hookResult.publicationStatus === 'classified') {
              counters.classified += 1;
            } else if (hookResult.publicationStatus === 'needs_review') {
              counters.needsReview += 1;
            }
          }
        }

        await supabaseAdmin
          .from('knowledge_videos')
          .update(ytPatch)
          .eq('id', existing.id);
      } else {
        let pubStatus: KnowledgePublicationStatus = 'imported';
        let classStatus: KnowledgeClassificationStatus = 'unmatched';
        let evidence: KnowledgeClassificationEvidence = {};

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
        }

        const { data: insertedVideo, error: vidInsErr } = await supabaseAdmin
          .from('knowledge_videos')
          .insert({
            youtube_video_id: meta.youtube_video_id,
            title: meta.title,
            thumbnail_url: meta.thumbnail_url,
            duration_sec: meta.duration_sec,
            channel_id: meta.channel_id,
            channel_title: meta.channel_title,
            published_at: meta.published_at,
            embeddable: meta.embeddable,
            yt_availability: meta.yt_availability,
            yt_metadata_fetched_at: nowIso,
            description_excerpt: meta.description_excerpt,
            tags_excerpt: meta.tags_excerpt,
            language: meta.default_language.startsWith('en') ? 'en' : meta.default_language,
            is_short: finalIsShort,
            is_horoscope_or_ephemeral: finalIsHoroscope,
            publication_status: pubStatus,
            classification_status: classStatus,
            classification_evidence_json: evidence,
          })
          .select('id')
          .single();

        if (vidInsErr || !insertedVideo) {
          const isDupConflict =
            (vidInsErr as { code?: string; message?: string } | null)?.code === '23505' ||
            String((vidInsErr as { message?: string } | null)?.message || '').toLowerCase().includes('duplicate');

          if (isDupConflict) {
            const { data: racedRow } = await supabaseAdmin
              .from('knowledge_videos')
              .select('id')
              .eq('youtube_video_id', meta.youtube_video_id)
              .maybeSingle();

            if (racedRow && (racedRow as { id?: string }).id) {
              counters.duplicatesSkipped += 1;
              counters.existingRecognised += 1;
              videoRowId = String((racedRow as { id: string }).id);
            } else {
              counters.errors += 1;
              continue;
            }
          } else {
            counters.errors += 1;
            continue;
          }
        } else {
          counters.newlyAdded += 1;
          if (pubStatus === 'unavailable') counters.unavailable += 1;
          else if (pubStatus === 'excluded') counters.excludedShortsOrHoroscopes += 1;
          else if (pubStatus === 'classified') counters.classified += 1;
          else if (pubStatus === 'needs_review') counters.needsReview += 1;
          videoRowId = String((insertedVideo as { id: string }).id);
        }
      }

      // Link source <-> video (deduped)
      const linkSource = await getSourceForItem(meta.youtube_video_id);
      await supabaseAdmin.from('knowledge_source_videos').upsert(
        {
          source_id: linkSource.id,
          video_id: videoRowId,
          position_in_source: positionByVideoId.get(meta.youtube_video_id) ?? 0,
          discovered_at: nowIso,
        },
        { onConflict: 'source_id,video_id' }
      );

      // Apply classifier / playlist library links without touching locked editorial links
      const shouldApplyLinks =
        !isUnavailable &&
        !finalIsShort &&
        !finalIsHoroscope &&
        hookResult &&
        hookResult.libraryMatches.length > 0 &&
        !(existing?.editorial_manual_lock);

      if (shouldApplyLinks && hookResult) {
        const { data: lockedLinks } = await supabaseAdmin
          .from('knowledge_video_libraries')
          .select('library_id')
          .eq('video_id', videoRowId)
          .eq('is_locked_by_editor', true);

        const lockedLibraryIds = new Set(
          (lockedLinks || []).map((l) => String((l as { library_id: string }).library_id))
        );

        for (const match of hookResult.libraryMatches) {
          const libId = await resolveLibraryIdBySlug(match.librarySlug);
          if (!libId || lockedLibraryIds.has(libId)) continue;

          await supabaseAdmin.from('knowledge_video_libraries').upsert(
            {
              video_id: videoRowId,
              library_id: libId,
              teaching_scope: match.teachingScope,
              condition_json: match.condition || {},
              assignment_source: match.assignmentSource,
              is_locked_by_editor: false,
              editorial_note: match.editorialNote || '',
              updated_at: nowIso,
            },
            { onConflict: 'video_id,library_id' }
          );
        }
      }
    }

    // Handle missing/deleted/private IDs absent from videos.list response
    for (const missingId of missingVideoIds) {
      counters.unavailable += 1;
      const existing = existingByYtId.get(missingId);
      if (existing) {
        await supabaseAdmin
          .from('knowledge_videos')
          .update({
            yt_availability: 'unavailable',
            publication_status: 'unavailable',
            yt_metadata_fetched_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', existing.id);
      }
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
        processedInStep: slice.length,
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
    const maxIterations = isCfWorker ? 8 : 500;
    try {
      for (let i = 0; i < maxIterations; i++) {
        const res = await stepKnowledgeImportJob(jobId, { batchSize: 15 });
        const status = res.job.status;
        if (status === 'completed' || status === 'paused' || status === 'failed') {
          break;
        }
        // Yield cleanly to event loop between batches
        await new Promise((resolve) => setTimeout(resolve, 150));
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
