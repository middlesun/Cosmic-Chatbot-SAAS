import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  addYouTubeApiKeys,
  clearYouTubeApiKey,
  getYouTubeSettingsStatus,
  removeYouTubeApiKey,
  saveYouTubeApiKey,
  testYouTubeConnection,
} from '../services/youtubeEngine';
import {
  createKnowledgeImportJob,
  isImportJobWorkerActive,
  kickBackgroundImportJob,
  pauseImportJob,
  previewYouTubeSources,
  refreshSourceMetadata,
  refreshStaleVideos,
  refreshYouTubeVideosBatch,
  resumeImportJob,
  retryFailedImportJob,
  stepKnowledgeImportJob,
} from '../services/knowledgeImporter';
import {
  buildMasterAstrologicalTaxonomy,
  COSMIC_LIBRARY_ROOT_SLUG,
  ensureCosmicLibraryRoot,
  syncMasterKnowledgeLibraries,
} from '../services/knowledgeTaxonomy';
import { classifyVideoDeterministic } from '../services/knowledgeClassifier';
import {
  extractEvidenceLibrarySlugs,
  invalidateKnowledgeCatalogCache,
} from '../services/knowledgeCatalogService';
import {
  applyStructuredKnowledgeImport,
  exportStructuredKnowledgeData,
  previewStructuredKnowledgeImport,
} from '../services/knowledgeBulkIo';
import {
  getKnowledgeDiscoveryConfig,
  saveKnowledgeDiscoveryConfig,
} from '../services/platformSettings';
import type { AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Automatically invalidate targeted discovery catalog cache on any successful Admin write
router.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.on('finish', () => {
      if (res.statusCode < 400) {
        invalidateKnowledgeCatalogCache();
      }
    });
  }
  next();
});

function isMissing034KnowledgeColumnError(
  err: { message?: string; code?: string } | null | undefined
): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  const code = String(err.code || '').toUpperCase();
  const mentions034 =
    msg.includes('collection_scope') ||
    msg.includes('theme_group') ||
    msg.includes('cover_accent');
  return mentions034 && (code === '42703' || msg.includes('does not exist') || msg.includes('schema cache'));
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

async function fetchAllAdminRows<T>(
  buildQuery: () => any
): Promise<{ data: T[]; error: { message: string; code?: string } | null }> {
  const probe = buildQuery();
  if (probe && typeof probe.range === 'function') {
    const out: T[] = [];
    const pageSize = 1000;
    for (let from = 0; from < 25000; from += pageSize) {
      const { data, error } = await buildQuery().range(from, from + pageSize - 1);
      if (error) return { data: [], error };
      const batch = (data || []) as T[];
      out.push(...batch);
      if (batch.length < pageSize) break;
    }
    return { data: out, error: null };
  }
  const res = probe && typeof probe.limit === 'function' ? await probe.limit(5000) : await probe;
  return { data: ((res?.data || []) as T[]), error: res?.error || null };
}

// --- YouTube Settings & Telemetry ---
router.get('/youtube-settings', async (_req: AuthenticatedRequest, res) => {
  try {
    const status = await getYouTubeSettingsStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to fetch YouTube settings' });
  }
});

router.put('/youtube-settings', async (req: AuthenticatedRequest, res) => {
  const apiKey = String(req.body?.apiKey || '').trim();
  if (!apiKey) {
    res.status(400).json({ error: 'API key is required' });
    return;
  }
  try {
    const result = await saveYouTubeApiKey(apiKey, req.appUser?.id);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save YouTube API key' });
  }
});

router.post('/youtube-settings/keys', async (req: AuthenticatedRequest, res) => {
  const rawKeys = req.body?.apiKeys ?? req.body?.apiKey ?? '';
  const label = typeof req.body?.label === 'string' ? req.body.label.trim() : null;
  if (!rawKeys || (typeof rawKeys === 'string' && !rawKeys.trim())) {
    res.status(400).json({ error: 'At least one API key is required' });
    return;
  }
  try {
    const result = await addYouTubeApiKeys(rawKeys, label, req.appUser?.id);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to add YouTube API keys' });
  }
});

router.delete('/youtube-settings/keys/:keyId', async (req: AuthenticatedRequest, res) => {
  const keyId = String(req.params.keyId || '').trim();
  if (!keyId) {
    res.status(400).json({ error: 'Key identifier is required' });
    return;
  }
  try {
    const result = await removeYouTubeApiKey(keyId, req.appUser?.id);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to remove YouTube API key' });
  }
});

router.delete('/youtube-settings/key', async (req: AuthenticatedRequest, res) => {
  try {
    const result = await clearYouTubeApiKey(req.appUser?.id);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to clear YouTube API key' });
  }
});

router.post('/youtube-settings/test', async (req: AuthenticatedRequest, res) => {
  try {
    const keyId = typeof req.body?.keyId === 'string' && req.body.keyId.trim()
      ? req.body.keyId.trim()
      : undefined;
    const testRes = await testYouTubeConnection(keyId ? { keyId } : undefined);
    const status = await getYouTubeSettingsStatus();
    res.json({ ...testRes, status });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Connection test failed' });
  }
});

// --- User Discovery Publication Mode ---
router.get('/discovery-settings', async (_req: AuthenticatedRequest, res) => {
  try {
    const config = await getKnowledgeDiscoveryConfig();
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load discovery settings' });
  }
});

router.put('/discovery-settings', async (req: AuthenticatedRequest, res) => {
  const rawMode = String(req.body?.publicationMode || '').trim();
  if (rawMode !== 'broad' && rawMode !== 'curated') {
    res.status(400).json({ error: 'publicationMode must be "broad" or "curated"' });
    return;
  }
  try {
    const result = await saveKnowledgeDiscoveryConfig(rawMode, req.appUser?.id);
    if (!result.ok) {
      res.status(500).json({ error: result.error || 'Failed to save discovery settings' });
      return;
    }
    invalidateKnowledgeCatalogCache();
    res.json({ publicationMode: result.publicationMode });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save discovery settings' });
  }
});

router.get('/api-logs', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const page = Math.max(0, (Number(req.query.page) || 1) - 1);
  const errorCategory = typeof req.query.errorCategory === 'string' ? req.query.errorCategory.trim() : '';

  let query = supabaseAdmin
    .from('knowledge_api_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * limit, (page + 1) * limit - 1);

  if (errorCategory) {
    query = query.eq('error_category', errorCategory);
  }

  const { data, count, error } = await query;
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  // Calculate last 24h quota sum
  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: quotaRows } = await supabaseAdmin
    .from('knowledge_api_logs')
    .select('quota_units_estimated')
    .gte('created_at', sinceIso);

  const quotaSum24h = (quotaRows || []).reduce(
    (sum, r: any) => sum + (Number(r.quota_units_estimated) || 0),
    0
  );

  res.json({
    logs: data || [],
    total: count || 0,
    page: page + 1,
    limit,
    quotaSum24h,
  });
});

// --- Maintenance Endpoints ---
router.post('/maintenance/refresh-videos', async (req: AuthenticatedRequest, res) => {
  const videoIds = req.body?.videoIds;
  const staleDays = Number(req.body?.staleDays) || 25;
  const limit = Number(req.body?.limit) || 50;

  try {
    if (Array.isArray(videoIds) && videoIds.length > 0) {
      const resBatch = await refreshYouTubeVideosBatch(videoIds);
      res.json(resBatch);
      return;
    }
    const resStale = await refreshStaleVideos(staleDays, limit);
    res.json(resStale);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Maintenance refresh failed' });
  }
});

router.post('/maintenance/refresh-source/:sourceId', async (req: AuthenticatedRequest, res) => {
  const sourceId = req.params.sourceId;
  const offset = Number(req.query.offset) || 0;
  const limit = Number(req.query.limit) || 50;
  try {
    const resSrc = await refreshSourceMetadata(String(sourceId), offset, limit);
    res.json(resSrc);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Source metadata refresh failed' });
  }
});

router.get('/maintenance/stale-summary', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const cutoffIso = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString();
  const [
    { count: staleCount },
    { count: unavailableCount },
    { count: totalCount },
    libsRes,
    eligibleVidRes,
    linkVidRes,
  ] = await Promise.all([
    supabaseAdmin
      .from('knowledge_videos')
      .select('id', { count: 'exact', head: true })
      .or(`yt_metadata_fetched_at.is.null,yt_metadata_fetched_at.lt.${cutoffIso}`),
    supabaseAdmin
      .from('knowledge_videos')
      .select('id', { count: 'exact', head: true })
      .eq('publication_status', 'unavailable'),
    supabaseAdmin
      .from('knowledge_videos')
      .select('id', { count: 'exact', head: true }),
    (async () => {
      const primary = await fetchAllAdminRows<{ id: string; collection_scope?: string; is_active?: boolean }>(() =>
        supabaseAdmin
          .from('knowledge_libraries')
          .select('id, collection_scope, is_active')
          .order('id', { ascending: true })
      );
      if (primary.error && isMissing034KnowledgeColumnError(primary.error)) {
        return fetchAllAdminRows<{ id: string; collection_scope?: string; is_active?: boolean }>(() =>
          supabaseAdmin
            .from('knowledge_libraries')
            .select('id, is_active')
            .order('id', { ascending: true })
        );
      }
      return primary;
    })(),
    fetchAllAdminRows<{ id: string; publication_status: string }>(() =>
      supabaseAdmin
        .from('knowledge_videos')
        .select('id, publication_status')
        .eq('embeddable', true)
        .eq('yt_availability', 'ok')
        .eq('is_short', false)
        .eq('is_horoscope_or_ephemeral', false)
        .in('publication_status', ['classified', 'approved'])
        .order('id', { ascending: true })
    ),
    fetchAllAdminRows<{ video_id: string }>(() =>
      supabaseAdmin
        .from('knowledge_video_libraries')
        .select('video_id')
        .order('video_id', { ascending: true })
        .order('library_id', { ascending: true })
    ),
  ]);

  const activeLibs = (libsRes.data || []).filter((l) => l.is_active !== false);
  const astrologyLibraries = activeLibs.filter((l) => l.collection_scope === 'astrology').length;
  const placementLibraries = activeLibs.length - astrologyLibraries;
  const linkedVideoIds = new Set((linkVidRes.data || []).map((r) => String(r.video_id)));
  const eligibleClassified = eligibleVidRes.data || [];
  const unlinkedClassifiedCount = eligibleClassified.filter((v) => !linkedVideoIds.has(v.id)).length;

  res.json({
    totalVideos: totalCount || 0,
    staleVideos: staleCount || 0,
    unavailableVideos: unavailableCount || 0,
    totalLibraries: activeLibs.length,
    placementLibraries,
    astrologyLibraries,
    classifiedOrApprovedCount: eligibleClassified.length,
    unlinkedClassifiedCount,
  });
});

// --- Sources & Resumable Import Endpoints ---
router.get('/sources', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const { data: sourceRows, error } = await supabaseAdmin
    .from('knowledge_sources')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const sourcesList = (sourceRows || []) as Array<Record<string, unknown>>;
  if (sourcesList.length === 0) {
    res.json({ sources: [] });
    return;
  }

  // Fetch per-source imported video counts and recent import jobs in parallel
  const [countsList, jobsRes] = await Promise.all([
    Promise.all(
      sourcesList.map(async (s) => {
        const sid = String(s.id || '');
        if (!sid) return 0;
        const { count } = await supabaseAdmin
          .from('knowledge_source_videos')
          .select('id', { count: 'exact', head: true })
          .eq('source_id', sid);
        return count || 0;
      })
    ),
    supabaseAdmin
      .from('knowledge_import_jobs')
      .select(
        'id, source_id, status, counters_json, cursor_json, input_urls_json, last_error_code, last_error_message, created_at, updated_at'
      )
      .order('updated_at', { ascending: false })
      .limit(60),
  ]);

  const recentJobs = (jobsRes.data || []) as Array<Record<string, unknown>>;

  // Build map from sourceId -> latest job touching that source
  const latestJobBySourceId = new Map<string, Record<string, unknown>>();
  for (const job of recentJobs) {
    const directSourceId = job.source_id ? String(job.source_id) : null;
    const cursorSourceIds = Array.isArray((job.cursor_json as { sourceIds?: unknown[] } | null)?.sourceIds)
      ? ((job.cursor_json as { sourceIds?: unknown[] }).sourceIds || []).map((v) => String(v))
      : [];
    const touchedIds = new Set<string>([
      ...(directSourceId ? [directSourceId] : []),
      ...cursorSourceIds,
    ]);
    for (const sid of touchedIds) {
      if (!latestJobBySourceId.has(sid)) {
        const jid = String(job.id || '');
        latestJobBySourceId.set(sid, {
          id: jid,
          status: job.status,
          isWorkerActive: isImportJobWorkerActive(jid),
          counters_json: job.counters_json || {},
          last_error_code: job.last_error_code || null,
          last_error_message: job.last_error_message || null,
          created_at: job.created_at || null,
          updated_at: job.updated_at || null,
        });
      }
    }
  }

  const enrichedSources = sourcesList.map((s, idx) => {
    const sid = String(s.id || '');
    return {
      ...s,
      imported_video_count: countsList[idx] ?? 0,
      latest_job: latestJobBySourceId.get(sid) || null,
    };
  });

  res.json({ sources: enrichedSources });
});

router.post('/sources', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const { url, sourceType, defaultTradition, defaultLibrarySlug, editorialNotes } = req.body || {};
  if (!url) {
    res.status(400).json({ error: 'URL or source identifier is required.' });
    return;
  }
  try {
    const { valid, invalid } = await import('../services/youtubeEngine').then((m) =>
      m.parseYouTubeSourceBatch(url)
    );
    if (valid.length === 0) {
      res.status(400).json({ error: invalid[0]?.error || 'Invalid YouTube source URL.' });
      return;
    }
    const parsed = valid[0];
    const { data, error } = await supabaseAdmin
      .from('knowledge_sources')
      .upsert(
        {
          source_type: sourceType || parsed.sourceType,
          youtube_source_id: parsed.youtubeSourceId,
          normalized_url: parsed.normalizedUrl,
          title: parsed.lookupValue || parsed.youtubeSourceId,
          default_tradition: defaultTradition || 'vedic',
          default_library_slug: defaultLibrarySlug || null,
          editorial_notes: editorialNotes || '',
          is_enabled: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'youtube_source_id' }
      )
      .select('*')
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(201).json({ source: data });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create source' });
  }
});

router.patch('/sources/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const { defaultTradition, defaultLibrarySlug, editorialNotes, isEnabled } = req.body || {};
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (defaultTradition) patch.default_tradition = defaultTradition;
  if (defaultLibrarySlug !== undefined) patch.default_library_slug = defaultLibrarySlug;
  if (editorialNotes !== undefined) patch.editorial_notes = editorialNotes;
  if (typeof isEnabled === 'boolean') patch.is_enabled = isEnabled;

  const { data, error } = await supabaseAdmin
    .from('knowledge_sources')
    .update(patch)
    .eq('id', req.params.id)
    .select('*')
    .maybeSingle();

  if (error || !data) {
    res.status(404).json({ error: error?.message || 'Source not found' });
    return;
  }
  res.json({ source: data });
});

router.delete('/sources/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const hardDelete = req.query.hard === 'true';
  if (hardDelete) {
    const { error } = await supabaseAdmin.from('knowledge_sources').delete().eq('id', req.params.id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
  } else {
    const { error } = await supabaseAdmin
      .from('knowledge_sources')
      .update({ is_enabled: false, updated_at: new Date().toISOString() })
      .eq('id', req.params.id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
  }
  res.json({ success: true });
});

router.post('/sources/preview', async (req: AuthenticatedRequest, res) => {
  const {
    urls,
    maxVideosPerSource,
    pageTokensBySource,
    uploadsPlaylistIdsBySource,
  } = req.body || {};

  if (!urls || (typeof urls === 'string' && !urls.trim())) {
    res.status(400).json({ error: 'Provide at least one YouTube URL, @handle, or playlist ID to fetch videos.' });
    return;
  }

  try {
    const preview = await previewYouTubeSources(urls, {
      maxVideosPerSource: typeof maxVideosPerSource === 'number' ? maxVideosPerSource : 250,
      pageTokensBySource:
        pageTokensBySource && typeof pageTokensBySource === 'object' ? pageTokensBySource : undefined,
      uploadsPlaylistIdsBySource:
        uploadsPlaylistIdsBySource && typeof uploadsPlaylistIdsBySource === 'object'
          ? uploadsPlaylistIdsBySource
          : undefined,
    });
    res.json(preview);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed fetching videos from YouTube' });
  }
});

router.get('/imports', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const { data, error } = await supabaseAdmin
    .from('knowledge_import_jobs')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(20);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const now = Date.now();
  const anyWorkerAlreadyActive = (data || []).some((job: Record<string, unknown>) =>
    isImportJobWorkerActive(String(job.id))
  );
  let kickedStaleInPoll = false;
  const expiredZombieIds: string[] = [];

  const jobs = (data || []).map((job: Record<string, unknown>) => {
    const id = String(job.id);
    let status = String(job.status);
    const updatedMs = Date.parse(String(job.updated_at || ''));
    const ageMs = Number.isFinite(updatedMs) ? now - updatedMs : Infinity;
    const isStaleRecent = ageMs > 5000 && ageMs < 30 * 60 * 1000;
    const isExpiredZombie = ageMs >= 30 * 60 * 1000;

    if (
      !anyWorkerAlreadyActive &&
      !kickedStaleInPoll &&
      (status === 'running' || status === 'pending') &&
      !isImportJobWorkerActive(id) &&
      isStaleRecent
    ) {
      kickedStaleInPoll = true;
      kickBackgroundImportJob(id);
    } else if (
      (status === 'running' || status === 'pending') &&
      !isImportJobWorkerActive(id) &&
      isExpiredZombie
    ) {
      // Mark dead/abandoned jobs >30m old as paused so UI doesn't display fake active RUNNING chips
      status = 'paused';
      expiredZombieIds.push(id);
    }

    return {
      ...job,
      status,
      isWorkerActive: isImportJobWorkerActive(id),
    };
  });

  if (expiredZombieIds.length > 0) {
    void supabaseAdmin
      .from('knowledge_import_jobs')
      .update({
        status: 'paused',
        last_error_message: 'Paused automatically after inactivity; click Resume to continue.',
      })
      .in('id', expiredZombieIds)
      .in('status', ['running', 'pending']);
  }

  res.json({ jobs });
});

router.get('/imports/:jobId', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const jobId = String(req.params.jobId);
  const { data, error } = await supabaseAdmin
    .from('knowledge_import_jobs')
    .select('*')
    .eq('id', jobId)
    .maybeSingle();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  if (!data) {
    res.status(404).json({ error: 'Import job not found' });
    return;
  }

  const status = String((data as { status?: string }).status || '');
  const updatedMs = Date.parse(String((data as { updated_at?: string }).updated_at || ''));
  const isStale = Number.isFinite(updatedMs) && Date.now() - updatedMs > 5000;
  if ((status === 'running' || status === 'pending') && !isImportJobWorkerActive(jobId) && isStale) {
    kickBackgroundImportJob(jobId);
  }

  res.json({
    job: {
      ...(data as Record<string, unknown>),
      isWorkerActive: isImportJobWorkerActive(jobId),
    },
  });
});

router.post('/imports', async (req: AuthenticatedRequest, res) => {
  const {
    urls,
    sourceId,
    defaultTradition,
    defaultLibrarySlug,
    forceDirectLibrarySlug,
    linkExistingToTarget,
    editorialNotes,
    selectedVideos,
    skipDuplicates,
    totalInSource,
  } = req.body || {};

  if (!urls && !sourceId) {
    res.status(400).json({ error: 'Provide either "urls" or "sourceId" to start an import job.' });
    return;
  }
  try {
    const result = await createKnowledgeImportJob(req.appUser?.id || null, urls || [], {
      sourceId,
      defaultTradition,
      defaultLibrarySlug,
      forceDirectLibrarySlug:
        typeof forceDirectLibrarySlug === 'string' ? forceDirectLibrarySlug : undefined,
      linkExistingToTarget:
        typeof linkExistingToTarget === 'boolean' ? linkExistingToTarget : undefined,
      editorialNotes,
      selectedVideos: Array.isArray(selectedVideos) ? selectedVideos : undefined,
      skipDuplicates: typeof skipDuplicates === 'boolean' ? skipDuplicates : undefined,
      totalInSource: typeof totalInSource === 'number' ? totalInSource : undefined,
    });

    if (result.job?.id && result.job.status !== 'completed') {
      kickBackgroundImportJob(result.job.id);
    }

    res.status(201).json({
      ...result,
      job: {
        ...result.job,
        isWorkerActive: result.job.status !== 'completed' ? true : false,
      },
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to start import job' });
  }
});

router.post('/imports/:jobId/step', async (req: AuthenticatedRequest, res) => {
  const batchSize = Number(req.body?.batchSize) || 50;
  const discoverPages = Number(req.body?.discoverPages) || 1;
  const jobId = String(req.params.jobId);
  try {
    const result = await stepKnowledgeImportJob(jobId, { batchSize, discoverPages });
    res.json({
      ...result,
      job: {
        ...result.job,
        isWorkerActive: isImportJobWorkerActive(jobId),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Import step failed' });
  }
});

router.post('/imports/:jobId/pause', async (req: AuthenticatedRequest, res) => {
  try {
    const job = await pauseImportJob(String(req.params.jobId));
    res.json({
      job: job ? { ...job, isWorkerActive: false } : null,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to pause import job' });
  }
});

router.post('/imports/:jobId/resume', async (req: AuthenticatedRequest, res) => {
  const jobId = String(req.params.jobId);
  try {
    const job = await resumeImportJob(jobId);
    if (job && job.status !== 'completed') {
      kickBackgroundImportJob(jobId);
    }
    res.json({
      job: job ? { ...job, isWorkerActive: Boolean(job && job.status !== 'completed') } : null,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to resume import job' });
  }
});

router.post('/imports/:jobId/retry', async (req: AuthenticatedRequest, res) => {
  const jobId = String(req.params.jobId);
  try {
    const job = await retryFailedImportJob(jobId);
    if (job && job.status !== 'completed') {
      kickBackgroundImportJob(jobId);
    }
    res.json({
      job: job ? { ...job, isWorkerActive: Boolean(job && job.status !== 'completed') } : null,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to retry import job' });
  }
});

// --- Master Libraries & Coverage Endpoints ---
router.post('/libraries/sync-taxonomy', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  try {
    const summary = await syncMasterKnowledgeLibraries(supabaseAdmin);
    invalidateKnowledgeCatalogCache();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Taxonomy sync failed' });
  }
});

router.get('/libraries', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const tradition = typeof req.query.tradition === 'string' ? req.query.tradition.trim() : '';
  const collectionScope = typeof req.query.collectionScope === 'string' ? req.query.collectionScope.trim() : '';
  const themeGroup = typeof req.query.themeGroup === 'string' ? req.query.themeGroup.trim() : '';
  const lifeArea = typeof req.query.lifeArea === 'string' ? req.query.lifeArea.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const populatedOnly = typeof req.query.populatedOnly === 'string' ? req.query.populatedOnly.trim() : 'all';
  const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : 'default';
  const compact = req.query.compact === 'true';
  const includeCounts = req.query.includeCounts === 'true';
  const hasExplicitPaging = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(1, Number(req.query.page) || 1);
  const maxAllowedLimit = compact ? 2000 : 200;
  const limit = hasExplicitPaging
    ? Math.min(maxAllowedLimit, Math.max(1, Number(req.query.limit) || 60))
    : compact
    ? 2000
    : 60;

  if (collectionScope === 'astrology' || (compact && !collectionScope)) {
    await ensureCosmicLibraryRoot(supabaseAdmin);
  }

  const buildLibQuery = (include034Cols: boolean) => {
    let query = supabaseAdmin
      .from('knowledge_libraries')
      .select(
        compact
          ? include034Cols
            ? 'id, slug, title, category, tradition, collection_scope, theme_group, sort_order, is_active'
            : 'id, slug, title, category, tradition, sort_order, is_active'
          : include034Cols
          ? 'id, slug, title, subtitle, category, tradition, collection_scope, theme_group, cover_accent, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at'
          : 'id, slug, title, subtitle, category, tradition, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at'
      )
      .order('sort_order', { ascending: true })
      .order('title', { ascending: true })
      .order('id', { ascending: true });

    if (category) query = query.eq('category', category);
    if (tradition) query = query.eq('tradition', tradition);
    if (include034Cols && (collectionScope === 'placement' || collectionScope === 'astrology')) {
      query = query.eq('collection_scope', collectionScope);
    }
    if (include034Cols && themeGroup) query = query.ilike('theme_group', themeGroup);
    if (lifeArea) query = query.contains('life_areas', [lifeArea]);
    if (search) {
      query = query.or(
        include034Cols
          ? `title.ilike.%${search}%,slug.ilike.%${search}%,subtitle.ilike.%${search}%,theme_group.ilike.%${search}%`
          : `title.ilike.%${search}%,slug.ilike.%${search}%,subtitle.ilike.%${search}%`
      );
    }
    return query;
  };

  let { data: libs, error } = await fetchAllAdminRows<any>(() => buildLibQuery(true));
  if (error && isMissing034KnowledgeColumnError(error)) {
    if (collectionScope === 'astrology') {
      res.json({ libraries: [], total: 0, page, limit });
      return;
    }
    const fallbackRes = await fetchAllAdminRows<any>(() => buildLibQuery(false));
    libs = (fallbackRes.data || []).map((l: any) => ({
      ...l,
      collection_scope: 'placement',
      theme_group: '',
      cover_accent: '',
    }));
    error = fallbackRes.error;
  }
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  if (compact && populatedOnly === 'all' && !includeCounts && sortBy === 'default') {
    const sliced = (libs || []).slice((page - 1) * limit, page * limit);
    res.json({
      libraries: sliced,
      total: (libs || []).length,
      page,
      limit,
    });
    return;
  }

  const libIds = (libs || []).map((l: any) => l.id);
  const approvedMap = new Map<string, number>();
  const pendingMap = new Map<string, number>();

  if (libIds.length > 0) {
    // Query in chunks to avoid URL/parameter limits when 1,500+ libraries exist
    for (let i = 0; i < libIds.length; i += 400) {
      const chunkIds = libIds.slice(i, i + 400);
      const { data: counts } = await supabaseAdmin
        .from('knowledge_video_libraries')
        .select('library_id, knowledge_videos!inner(publication_status)')
        .in('library_id', chunkIds);

      for (const row of (counts as any[]) || []) {
        const libId = row.library_id;
        const pubStatus = row.knowledge_videos?.publication_status;
        if (pubStatus === 'approved') {
          approvedMap.set(libId, (approvedMap.get(libId) || 0) + 1);
        } else if (pubStatus === 'needs_review' || pubStatus === 'classified') {
          pendingMap.set(libId, (pendingMap.get(libId) || 0) + 1);
        }
      }
    }
  }

  const enriched = (libs || []).map((l: any) => {
    const approved = approvedMap.get(l.id) || 0;
    const pending = pendingMap.get(l.id) || 0;
    return {
      ...l,
      approved_videos_count: approved,
      pending_videos_count: pending,
    };
  });

  let filtered = enriched;
  if (populatedOnly === 'populated') {
    filtered = enriched.filter((l: any) => l.approved_videos_count > 0 || l.pending_videos_count > 0);
  } else if (populatedOnly === 'empty') {
    filtered = enriched.filter((l: any) => l.approved_videos_count === 0 && l.pending_videos_count === 0);
  }

  if (sortBy === 'most_videos') {
    filtered.sort((a: any, b: any) => {
      const totalB = (b.approved_videos_count || 0) + (b.pending_videos_count || 0);
      const totalA = (a.approved_videos_count || 0) + (a.pending_videos_count || 0);
      if (totalB !== totalA) return totalB - totalA;
      const ordDiff = Number(a.sort_order ?? 1000) - Number(b.sort_order ?? 1000);
      if (ordDiff !== 0) return ordDiff;
      return String(a.title || '').localeCompare(String(b.title || ''));
    });
  } else if (sortBy === 'pending_desc') {
    filtered.sort((a: any, b: any) => {
      const pendDiff = (b.pending_videos_count || 0) - (a.pending_videos_count || 0);
      if (pendDiff !== 0) return pendDiff;
      const totalDiff =
        (b.approved_videos_count || 0) +
        (b.pending_videos_count || 0) -
        ((a.approved_videos_count || 0) + (a.pending_videos_count || 0));
      if (totalDiff !== 0) return totalDiff;
      return Number(a.sort_order ?? 1000) - Number(b.sort_order ?? 1000);
    });
  } else if (sortBy === 'empty_first') {
    filtered.sort((a: any, b: any) => {
      const totalA = (a.approved_videos_count || 0) + (a.pending_videos_count || 0);
      const totalB = (b.approved_videos_count || 0) + (b.pending_videos_count || 0);
      if (totalA !== totalB) return totalA - totalB;
      const ordDiff = Number(a.sort_order ?? 1000) - Number(b.sort_order ?? 1000);
      if (ordDiff !== 0) return ordDiff;
      return String(a.title || '').localeCompare(String(b.title || ''));
    });
  } else if (sortBy === 'approved_desc') {
    filtered.sort((a: any, b: any) => {
      const appDiff = (b.approved_videos_count || 0) - (a.approved_videos_count || 0);
      if (appDiff !== 0) return appDiff;
      const pendDiff = (b.pending_videos_count || 0) - (a.pending_videos_count || 0);
      if (pendDiff !== 0) return pendDiff;
      return Number(a.sort_order ?? 1000) - Number(b.sort_order ?? 1000);
    });
  }

  const total = filtered.length;
  const paged = filtered.slice((page - 1) * limit, page * limit);

  res.json({ libraries: paged, total, page, limit });
});

router.get('/libraries/coverage', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [{ data: libs }, { data: links }] = await Promise.all([
    fetchAllAdminRows<any>(() =>
      supabaseAdmin.from('knowledge_libraries').select('id, slug, category').order('id', { ascending: true })
    ),
    fetchAllAdminRows<any>(() =>
      supabaseAdmin
        .from('knowledge_video_libraries')
        .select('library_id, knowledge_videos!inner(publication_status)')
        .order('video_id', { ascending: true })
        .order('library_id', { ascending: true })
    ),
  ]);

  const libIdToSlug = new Map<string, { id: string; slug: string; category: string }>();
  for (const l of libs || []) {
    libIdToSlug.set(String((l as any).id), l as any);
  }

  const countsByCategory: Record<string, { approved: number; needs_review: number }> = {};
  const slugCounts: Record<string, { approved: number; needs_review: number }> = {};

  for (const row of (links as any[]) || []) {
    const lib = libIdToSlug.get(row.library_id);
    if (!lib) continue;
    const pub = row.knowledge_videos?.publication_status;
    const isAppr = pub === 'approved';
    const isRev = pub === 'needs_review' || pub === 'classified';

    if (!countsByCategory[lib.category]) {
      countsByCategory[lib.category] = { approved: 0, needs_review: 0 };
    }
    if (isAppr) countsByCategory[lib.category].approved += 1;
    if (isRev) countsByCategory[lib.category].needs_review += 1;

    if (!slugCounts[lib.slug]) {
      slugCounts[lib.slug] = { approved: 0, needs_review: 0 };
    }
    if (isAppr) slugCounts[lib.slug].approved += 1;
    if (isRev) slugCounts[lib.slug].needs_review += 1;
  }

  res.json({
    matrixSummary: {
      planet_house_9x12: { totalCells: 108, counts: countsByCategory['planet_house'] || { approved: 0, needs_review: 0 } },
      planet_sign_9x12: { totalCells: 108, counts: countsByCategory['planet_sign'] || { approved: 0, needs_review: 0 } },
      sign_house_12x12: { totalCells: 144, counts: countsByCategory['sign_house'] || { approved: 0, needs_review: 0 } },
      house_lordship_12x12: { totalCells: 144, counts: countsByCategory['house_lordship'] || { approved: 0, needs_review: 0 } },
      nakshatra_27: { totalCells: 27, counts: countsByCategory['nakshatra'] || { approved: 0, needs_review: 0 } },
      dasha_timing: { counts: countsByCategory['dasha_timing'] || { approved: 0, needs_review: 0 } },
      western_placement: { counts: countsByCategory['western_placement'] || { approved: 0, needs_review: 0 } },
    },
    slugCounts,
  });
});

router.put('/libraries/reorder', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const items = req.body?.items;
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Provide non-empty items array of { id, sortOrder }.' });
    return;
  }

  const nowIso = new Date().toISOString();
  let updatedCount = 0;

  for (const rawItem of items.slice(0, 250)) {
    const id = typeof rawItem?.id === 'string' ? rawItem.id.trim() : '';
    const sortOrder = Number(rawItem?.sortOrder);
    if (!id || !Number.isFinite(sortOrder)) continue;

    const patch: Record<string, unknown> = {
      sort_order: Math.round(sortOrder),
      updated_at: nowIso,
    };
    if (typeof rawItem?.themeGroup === 'string') {
      patch.theme_group = rawItem.themeGroup.trim();
    }

    const { error } = await supabaseAdmin
      .from('knowledge_libraries')
      .update(patch)
      .eq('id', id);

    if (!error) {
      updatedCount += 1;
    }
  }

  invalidateKnowledgeCatalogCache();
  res.json({ success: true, updatedCount });
});

router.post('/libraries/bulk-action', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawIds = Array.isArray(req.body?.libraryIds)
    ? req.body.libraryIds.map((id: unknown) => String(id || '').trim()).filter(Boolean)
    : [];
  const uniqueLibraryIds = Array.from(new Set(rawIds)).slice(0, 100);
  const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';

  if (uniqueLibraryIds.length === 0) {
    res.status(400).json({ error: 'Provide non-empty libraryIds array.' });
    return;
  }
  if (!['approve_pending', 'set_active', 'set_hidden'].includes(action)) {
    res.status(400).json({ error: 'Unsupported bulk library action.' });
    return;
  }

  const nowIso = new Date().toISOString();
  let updatedVideosCount = 0;

  if (action === 'set_active' || action === 'set_hidden') {
    const { error } = await supabaseAdmin
      .from('knowledge_libraries')
      .update({
        is_active: action === 'set_active',
        updated_at: nowIso,
      })
      .in('id', uniqueLibraryIds);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    invalidateKnowledgeCatalogCache();
    res.json({
      success: true,
      action,
      affectedLibrariesCount: uniqueLibraryIds.length,
      updatedVideosCount: 0,
    });
    return;
  }

  // approve_pending across selected libraries
  const candidateVideoIds = new Set<string>();
  for (let i = 0; i < uniqueLibraryIds.length; i += 200) {
    const chunk = uniqueLibraryIds.slice(i, i + 200);
    const { data: linkRows, error: linkErr } = await supabaseAdmin
      .from('knowledge_video_libraries')
      .select('video_id')
      .in('library_id', chunk);

    if (linkErr) {
      res.status(500).json({ error: linkErr.message });
      return;
    }
    for (const r of (linkRows as Array<{ video_id?: string }> | null) || []) {
      if (r.video_id) candidateVideoIds.add(String(r.video_id));
    }
  }

  const uniqueVideoIds = Array.from(candidateVideoIds);
  const eligibleVideoIds: string[] = [];
  for (let i = 0; i < uniqueVideoIds.length; i += 200) {
    const chunk = uniqueVideoIds.slice(i, i + 200);
    const { data: vidRows, error: vidErr } = await supabaseAdmin
      .from('knowledge_videos')
      .select('id, publication_status, yt_availability, is_short, is_horoscope_or_ephemeral, editorial_manual_lock')
      .in('id', chunk);

    if (vidErr) {
      res.status(500).json({ error: vidErr.message });
      return;
    }
    for (const v of (vidRows as any[]) || []) {
      const st = v.publication_status;
      if (
        (st === 'imported' || st === 'classified' || st === 'needs_review') &&
        (!v.yt_availability || v.yt_availability === 'ok') &&
        !v.is_short &&
        !v.is_horoscope_or_ephemeral &&
        !v.editorial_manual_lock
      ) {
        eligibleVideoIds.push(String(v.id));
      }
    }
  }

  for (let i = 0; i < eligibleVideoIds.length; i += 200) {
    const chunk = eligibleVideoIds.slice(i, i + 200);
    const { data: updatedRows, error: updErr } = await supabaseAdmin
      .from('knowledge_videos')
      .update({
        publication_status: 'approved',
        editorial_manual_lock: true,
        updated_at: nowIso,
      })
      .in('id', chunk)
      .select('id');

    if (updErr) {
      res.status(500).json({ error: updErr.message });
      return;
    }
    updatedVideosCount += Array.isArray(updatedRows) ? updatedRows.length : chunk.length;
  }

  invalidateKnowledgeCatalogCache();
  res.json({
    success: true,
    action,
    affectedLibrariesCount: uniqueLibraryIds.length,
    updatedVideosCount,
  });
});

router.get('/libraries/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const libIdOrSlug = String(req.params.id || '').trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(libIdOrSlug);

  let resolvedLibrary: any = null;
  if (isUuid) {
    const { data } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('*')
      .eq('id', libIdOrSlug)
      .maybeSingle();
    resolvedLibrary = data;
  }

  if (!resolvedLibrary) {
    const { data: libBySlug } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('*')
      .eq('slug', libIdOrSlug)
      .maybeSingle();
    resolvedLibrary = libBySlug;
  }

  if (!resolvedLibrary && libIdOrSlug === COSMIC_LIBRARY_ROOT_SLUG) {
    await ensureCosmicLibraryRoot(supabaseAdmin);
    const { data: seededRoot } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('*')
      .eq('slug', COSMIC_LIBRARY_ROOT_SLUG)
      .maybeSingle();
    resolvedLibrary = seededRoot;
  }

  if (!resolvedLibrary) {
    res.status(404).json({ error: 'Library not found' });
    return;
  }

  const { data: links } = await supabaseAdmin
    .from('knowledge_video_libraries')
    .select('*, knowledge_videos(*)')
    .eq('library_id', resolvedLibrary.id)
    .order('is_recommended_start', { ascending: false })
    .order('editorial_rank', { ascending: true });

  res.json({ library: resolvedLibrary, videos: links || [] });
});

router.post('/libraries', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const {
    slug,
    title,
    subtitle,
    category,
    tradition,
    collectionScope,
    themeGroup,
    coverAccent,
    editorialNotes,
    lifeAreas,
    matchSpecJson,
    aliases,
    searchKeywords,
    sortOrder,
    isActive,
  } = req.body || {};

  const resolvedScope =
    collectionScope === undefined || collectionScope === null || collectionScope === ''
      ? 'placement'
      : String(collectionScope).trim();
  if (resolvedScope !== 'placement' && resolvedScope !== 'astrology') {
    res.status(400).json({ error: "Invalid collectionScope. Must be 'placement' or 'astrology'." });
    return;
  }

  const cleanSlug = String(slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const resolvedCategory = category || (resolvedScope === 'astrology' ? 'custom' : '');

  if (!cleanSlug || !cleanTitle || !resolvedCategory) {
    res.status(400).json({ error: 'Valid slug, title, and category are required.' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('knowledge_libraries')
    .insert({
      slug: cleanSlug,
      title: cleanTitle,
      subtitle: typeof subtitle === 'string' ? subtitle.trim() : '',
      category: resolvedCategory,
      tradition: tradition || 'vedic',
      collection_scope: resolvedScope,
      theme_group: typeof themeGroup === 'string' ? themeGroup.trim() : '',
      cover_accent: typeof coverAccent === 'string' ? coverAccent.trim() : '',
      life_areas: Array.isArray(lifeAreas) ? lifeAreas : [],
      match_spec_json:
        matchSpecJson ||
        (resolvedScope === 'astrology' ? { kind: 'custom', conceptKey: cleanSlug } : {}),
      aliases: Array.isArray(aliases) ? aliases : [],
      search_keywords: Array.isArray(searchKeywords) ? searchKeywords : [],
      sort_order: typeof sortOrder === 'number' && Number.isFinite(sortOrder) ? Math.round(sortOrder) : 1000,
      editorial_notes: typeof editorialNotes === 'string' ? editorialNotes : '',
      is_system_generated: false,
      is_active: typeof isActive === 'boolean' ? isActive : true,
    })
    .select('*')
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  invalidateKnowledgeCatalogCache();
  res.status(201).json({ library: data });
});

router.patch('/libraries/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const {
    title,
    subtitle,
    collectionScope,
    themeGroup,
    coverAccent,
    lifeAreas,
    aliases,
    searchKeywords,
    editorialNotes,
    isActive,
    sortOrder,
  } = req.body || {};

  if (
    collectionScope !== undefined &&
    collectionScope !== 'placement' &&
    collectionScope !== 'astrology'
  ) {
    res.status(400).json({ error: "Invalid collectionScope. Must be 'placement' or 'astrology'." });
    return;
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof title === 'string' && title.trim()) patch.title = title.trim();
  if (subtitle !== undefined) patch.subtitle = String(subtitle || '');
  if (collectionScope !== undefined) patch.collection_scope = collectionScope;
  if (themeGroup !== undefined) patch.theme_group = String(themeGroup || '').trim();
  if (coverAccent !== undefined) patch.cover_accent = String(coverAccent || '').trim();
  if (Array.isArray(lifeAreas)) patch.life_areas = lifeAreas;
  if (Array.isArray(aliases)) patch.aliases = aliases;
  if (Array.isArray(searchKeywords)) patch.search_keywords = searchKeywords;
  if (editorialNotes !== undefined) patch.editorial_notes = String(editorialNotes || '');
  if (typeof isActive === 'boolean') patch.is_active = isActive;
  if (typeof sortOrder === 'number' && Number.isFinite(sortOrder)) {
    patch.sort_order = Math.round(sortOrder);
  }

  const { data, error } = await supabaseAdmin
    .from('knowledge_libraries')
    .update(patch)
    .eq('id', req.params.id)
    .select('*')
    .maybeSingle();

  if (error || !data) {
    res.status(404).json({ error: error?.message || 'Library not found' });
    return;
  }
  invalidateKnowledgeCatalogCache();
  res.json({ library: data });
});

router.post('/libraries/:id/videos', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const libIdOrSlug = String(req.params.id || '').trim();
  if (!libIdOrSlug) {
    res.status(400).json({ error: 'Library ID or slug is required.' });
    return;
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(libIdOrSlug);
  let resolvedLibrary: { id: string; slug: string; title: string; collection_scope?: string | null } | null = null;

  const lookupLibBy = async (field: 'id' | 'slug', value: string) => {
    const primary = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, slug, title, collection_scope')
      .eq(field, value)
      .maybeSingle();
    if (!primary.error) {
      return (primary.data as { id: string; slug: string; title: string; collection_scope?: string | null } | null) || null;
    }
    if (!isMissing034KnowledgeColumnError(primary.error)) {
      return null;
    }
    const fallback = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, slug, title')
      .eq(field, value)
      .maybeSingle();
    return (fallback.data as { id: string; slug: string; title: string } | null) || null;
  };

  if (isUuid) {
    resolvedLibrary = await lookupLibBy('id', libIdOrSlug);
  }
  if (!resolvedLibrary) {
    resolvedLibrary = await lookupLibBy('slug', libIdOrSlug);
  }
  if (!resolvedLibrary && libIdOrSlug === COSMIC_LIBRARY_ROOT_SLUG) {
    await ensureCosmicLibraryRoot(supabaseAdmin);
    resolvedLibrary = await lookupLibBy('slug', COSMIC_LIBRARY_ROOT_SLUG);
  }

  if (!resolvedLibrary) {
    res.status(404).json({ error: 'Target library not found.' });
    return;
  }

  const rawIds: string[] = Array.isArray(req.body?.videoIds)
    ? req.body.videoIds.map((v: unknown) => String(v || '').trim())
    : typeof req.body?.videoId === 'string'
    ? [req.body.videoId.trim()]
    : [];

  const uniqueRequestedIds = Array.from(new Set(rawIds.filter(Boolean))).slice(0, 100);
  if (uniqueRequestedIds.length === 0) {
    res.status(400).json({ error: 'Provide videoIds array or videoId from the central video registry.' });
    return;
  }

  const { data: existingVideoRows, error: vidErr } = await supabaseAdmin
    .from('knowledge_videos')
    .select('id, publication_status, yt_availability, is_short, is_horoscope_or_ephemeral')
    .in('id', uniqueRequestedIds);

  if (vidErr) {
    res.status(500).json({ error: vidErr.message });
    return;
  }

  const validVideos = (existingVideoRows || []) as Array<{
    id: string;
    publication_status?: string;
    yt_availability?: string;
    is_short?: boolean;
    is_horoscope_or_ephemeral?: boolean;
  }>;
  const validIdSet = new Set(validVideos.map((r) => String(r.id)));
  const validIds = uniqueRequestedIds.filter((id) => validIdSet.has(id));
  const skippedMissingIds = uniqueRequestedIds.filter((id) => !validIdSet.has(id));

  if (validIds.length === 0) {
    res.status(404).json({ error: 'None of the requested registry videos were found.' });
    return;
  }

  const { data: currentLinks } = await supabaseAdmin
    .from('knowledge_video_libraries')
    .select('video_id, editorial_rank')
    .eq('library_id', resolvedLibrary.id);

  let nextRank = 10;
  for (const lnk of (currentLinks || []) as Array<{ editorial_rank?: number }>) {
    const r = Number(lnk.editorial_rank);
    if (Number.isFinite(r) && r >= nextRank) {
      nextRank = r + 10;
    }
  }

  const requestedScope = String(req.body?.teachingScope || 'direct').trim();
  const validScopes = new Set(['direct', 'specialized_conditional', 'comprehensive_multi']);
  const teachingScope = validScopes.has(requestedScope) ? requestedScope : 'direct';
  const explicitRank =
    typeof req.body?.editorialRank === 'number' && Number.isFinite(req.body.editorialRank)
      ? Math.round(req.body.editorialRank)
      : null;
  const isRecommendedStart = Boolean(req.body?.isRecommendedStart);
  const editorialNote = typeof req.body?.editorialNote === 'string' ? req.body.editorialNote : '';
  const nowIso = new Date().toISOString();

  const upsertRows = validIds.map((videoId) => {
    const rowRank = explicitRank !== null ? explicitRank : nextRank;
    if (explicitRank === null) {
      nextRank += 10;
    }
    return {
      video_id: videoId,
      library_id: resolvedLibrary!.id,
      teaching_scope: teachingScope,
      assignment_source: 'manual',
      is_locked_by_editor: true,
      editorial_rank: rowRank,
      is_recommended_start: isRecommendedStart,
      editorial_note: editorialNote,
      updated_at: nowIso,
    };
  });

  const { error: upsErr } = await supabaseAdmin
    .from('knowledge_video_libraries')
    .upsert(upsertRows, { onConflict: 'video_id,library_id' });
  if (upsErr) {
    res.status(500).json({ error: upsErr.message });
    return;
  }
  const addedCount = upsertRows.length;

  let autoApprovedCount = 0;
  const isAstrologyCollection = resolvedLibrary.collection_scope === 'astrology';
  if (isAstrologyCollection && req.body?.approveOnLink !== false) {
    const toAutoApproveIds = validVideos
      .filter(
        (v) =>
          (v.publication_status === 'imported' ||
            v.publication_status === 'classified' ||
            v.publication_status === 'needs_review') &&
          (!v.yt_availability || v.yt_availability === 'ok') &&
          !v.is_short &&
          !v.is_horoscope_or_ephemeral
      )
      .map((v) => String(v.id));

    if (toAutoApproveIds.length > 0) {
      const { data: appRows } = await supabaseAdmin
        .from('knowledge_videos')
        .update({
          publication_status: 'approved',
          editorial_manual_lock: true,
          updated_at: nowIso,
        })
        .in('id', toAutoApproveIds)
        .select('id');
      autoApprovedCount = Array.isArray(appRows) ? appRows.length : toAutoApproveIds.length;
    }
  }

  invalidateKnowledgeCatalogCache();

  const { data: refreshedLinks } = await supabaseAdmin
    .from('knowledge_video_libraries')
    .select('*, knowledge_videos(*)')
    .eq('library_id', resolvedLibrary.id)
    .order('is_recommended_start', { ascending: false })
    .order('editorial_rank', { ascending: true });

  res.json({
    success: true,
    libraryId: resolvedLibrary.id,
    librarySlug: resolvedLibrary.slug,
    libraryTitle: resolvedLibrary.title,
    addedCount,
    autoApprovedCount,
    skippedMissingIds,
    videos: refreshedLinks || [],
  });
});

const ADMIN_VIDEOS_LIST_BASE_COLS =
  'id, youtube_video_id, title, thumbnail_url, duration_sec, channel_title, language, publication_status, classification_status, classification_evidence_json, yt_availability, editorial_manual_lock, editorial_notes, is_short, is_horoscope_or_ephemeral, updated_at';

const ADMIN_VIDEOS_LIST_035_COLS = `${ADMIN_VIDEOS_LIST_BASE_COLS}, content_channel, applicability_json`;

// --- Central Video Registry & Review Queue ---
router.get('/videos', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const page = Math.max(0, (Number(req.query.page) || 1) - 1);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const publicationStatus = typeof req.query.publicationStatus === 'string' ? req.query.publicationStatus.trim() : '';
  const classificationStatus = typeof req.query.classificationStatus === 'string' ? req.query.classificationStatus.trim() : '';
  const sourceId = typeof req.query.sourceId === 'string' ? req.query.sourceId.trim() : '';
  const libraryId = typeof req.query.libraryId === 'string' ? req.query.libraryId.trim() : '';
  const tradition = typeof req.query.tradition === 'string' ? req.query.tradition.trim() : '';
  const lifeArea = typeof req.query.lifeArea === 'string' ? req.query.lifeArea.trim() : '';
  const availability = typeof req.query.availability === 'string' ? req.query.availability.trim() : '';
  const teachingScope = typeof req.query.teachingScope === 'string' ? req.query.teachingScope.trim() : '';
  const planet = typeof req.query.planet === 'string' ? req.query.planet.trim() : '';
  const house = typeof req.query.house === 'string' ? req.query.house.trim() : '';
  const sign = typeof req.query.sign === 'string' ? req.query.sign.trim() : '';
  const nakshatra = typeof req.query.nakshatra === 'string' ? req.query.nakshatra.trim() : '';
  const isShort = req.query.isShort === 'true' ? true : req.query.isShort === 'false' ? false : null;
  const contentChannel =
    typeof req.query.contentChannel === 'string' ? req.query.contentChannel.trim() : '';

  let constrainedVideoIds: Set<string> | null = null;
  const intersectVideoIds = (ids: string[]) => {
    const next = new Set(ids);
    if (constrainedVideoIds === null) {
      constrainedVideoIds = next;
    } else {
      constrainedVideoIds = new Set(Array.from(constrainedVideoIds).filter((id) => next.has(id)));
    }
  };

  if (sourceId) {
    const { data: sourceJoins } = await supabaseAdmin
      .from('knowledge_source_videos')
      .select('video_id')
      .eq('source_id', sourceId);
    intersectVideoIds((sourceJoins || []).map((j: any) => String(j.video_id)));
  }

  if (libraryId) {
    const { data: libJoins } = await supabaseAdmin
      .from('knowledge_video_libraries')
      .select('video_id')
      .eq('library_id', libraryId);
    intersectVideoIds((libJoins || []).map((j: any) => String(j.video_id)));
  }

  const hasLibraryAttributeFilters = Boolean(
    tradition || lifeArea || planet || house || sign || nakshatra
  );
  if (hasLibraryAttributeFilters) {
    const { data: candidateLibs } = await fetchAllAdminRows<any>(() => {
      let libQuery = supabaseAdmin
        .from('knowledge_libraries')
        .select('id, tradition, life_areas, match_spec_json')
        .order('id', { ascending: true });
      if (tradition) libQuery = libQuery.eq('tradition', tradition);
      if (lifeArea) libQuery = libQuery.contains('life_areas', [lifeArea]);
      return libQuery;
    });
    const matchedLibIds = (candidateLibs || [])
      .filter((lib: any) => {
        const spec = lib.match_spec_json || {};
        if (planet) {
          const pLow = planet.toLowerCase();
          const matchPlanet =
            String(spec.planet || '').toLowerCase() === pLow ||
            String(spec.secondaryPlanet || '').toLowerCase() === pLow ||
            String(spec.dashaPlanet || '').toLowerCase() === pLow ||
            String(spec.antardashaPlanet || '').toLowerCase() === pLow ||
            (Array.isArray(spec.planets) && spec.planets.some((p: string) => p.toLowerCase() === pLow));
          if (!matchPlanet) return false;
        }
        if (house) {
          const hNum = Number(house);
          if (spec.house !== hNum && spec.inHouse !== hNum && spec.lordOfHouse !== hNum) {
            return false;
          }
        }
        if (sign) {
          const sLow = sign.toLowerCase();
          if (
            String(spec.sign || '').toLowerCase() !== sLow &&
            String(spec.ascendantSign || '').toLowerCase() !== sLow
          ) {
            return false;
          }
        }
        if (nakshatra) {
          if (String(spec.nakshatra || '').toLowerCase() !== nakshatra.toLowerCase()) {
            return false;
          }
        }
        return true;
      })
      .map((l: any) => String(l.id));

    if (matchedLibIds.length === 0) {
      res.json({ videos: [], total: 0, page: page + 1, limit });
      return;
    }

    const collectedVids: string[] = [];
    for (let i = 0; i < matchedLibIds.length; i += 300) {
      const chunk = matchedLibIds.slice(i, i + 300);
      let linkQ = supabaseAdmin
        .from('knowledge_video_libraries')
        .select('video_id')
        .in('library_id', chunk);
      if (teachingScope) linkQ = linkQ.eq('teaching_scope', teachingScope);
      const { data: linkRows } = await linkQ;
      for (const r of linkRows || []) {
        collectedVids.push(String((r as any).video_id));
      }
    }
    intersectVideoIds(collectedVids);
  } else if (teachingScope) {
    const { data: scopeRows } = await supabaseAdmin
      .from('knowledge_video_libraries')
      .select('video_id')
      .eq('teaching_scope', teachingScope);
    intersectVideoIds((scopeRows || []).map((r: any) => String(r.video_id)));
  }

  if (constrainedVideoIds !== null && constrainedVideoIds.size === 0) {
    res.json({ videos: [], total: 0, page: page + 1, limit });
    return;
  }

  const buildVideosListQuery = (use035Cols: boolean, includeChannelFilter: boolean) => {
    let q = supabaseAdmin
      .from('knowledge_videos')
      .select(use035Cols ? ADMIN_VIDEOS_LIST_035_COLS : ADMIN_VIDEOS_LIST_BASE_COLS, {
        count: 'exact',
      })
      .order('updated_at', { ascending: false })
      .range(page * limit, (page + 1) * limit - 1);

    if (search) q = q.or(`title.ilike.%${search}%,youtube_video_id.ilike.%${search}%`);
    if (publicationStatus) q = q.eq('publication_status', publicationStatus);
    if (classificationStatus) q = q.eq('classification_status', classificationStatus);
    if (availability) q = q.eq('yt_availability', availability);
    if (isShort !== null) q = q.eq('is_short', isShort);
    if (includeChannelFilter && contentChannel) q = q.eq('content_channel', contentChannel);
    if (constrainedVideoIds !== null) {
      q = q.in('id', Array.from(constrainedVideoIds).slice(0, 1000));
    }
    return q;
  };

  let { data: videos, count, error } = await buildVideosListQuery(true, true);
  if (error && isMissing035KnowledgeColumnError(error)) {
    const retry = await buildVideosListQuery(false, false);
    videos = retry.data;
    count = retry.count;
    error = retry.error;
  }
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const vIds = (videos || []).map((v: any) => v.id);
  let allLinks: any[] = [];
  if (vIds.length > 0) {
    const idChunks: string[][] = [];
    for (let i = 0; i < vIds.length; i += 50) {
      idChunks.push(vIds.slice(i, i + 50));
    }
    const linkResults = await Promise.all(
      idChunks.map(async (chunk) => {
        const linkRes = await supabaseAdmin
          .from('knowledge_video_libraries')
          .select(
            'video_id, library_id, teaching_scope, condition_json, editorial_rank, is_recommended_start, timestamps_json, editorial_note, is_locked_by_editor, knowledge_libraries(id, slug, title, category, tradition, collection_scope, theme_group)'
          )
          .in('video_id', chunk);
        if (linkRes.error && isMissing034KnowledgeColumnError(linkRes.error)) {
          const baseLinkRes = await supabaseAdmin
            .from('knowledge_video_libraries')
            .select(
              'video_id, library_id, teaching_scope, condition_json, editorial_rank, is_recommended_start, timestamps_json, editorial_note, is_locked_by_editor, knowledge_libraries(id, slug, title, category, tradition)'
            )
            .in('video_id', chunk);
          return baseLinkRes.data || [];
        }
        return linkRes.data || [];
      })
    );
    for (const rows of linkResults) {
      allLinks.push(...rows);
    }
  }

  const linksByVideo = new Map<string, any[]>();
  for (const l of (allLinks as any[]) || []) {
    const arr = linksByVideo.get(l.video_id) || [];
    arr.push({
      library_id: l.library_id,
      library: l.knowledge_libraries,
      teaching_scope: l.teaching_scope,
      condition_json: l.condition_json,
      editorial_rank: l.editorial_rank,
      is_recommended_start: l.is_recommended_start,
      timestamps_json: l.timestamps_json,
      editorial_note: l.editorial_note,
      is_locked_by_editor: l.is_locked_by_editor,
    });
    linksByVideo.set(l.video_id, arr);
  }

  const enriched = (videos || []).map((v: any) => ({
    ...v,
    libraries: linksByVideo.get(v.id) || [],
  }));

  res.json({
    videos: enriched,
    total: count || 0,
    page: page + 1,
    limit,
  });
});

router.patch('/videos/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const videoRowId = req.params.id;
  const {
    publicationStatus,
    language,
    editorialNotes,
    isShort,
    isHoroscopeOrEphemeral,
    editorialManualLock,
    libraryLinks, // Array of { librarySlug, teachingScope, conditionJson, editorialRank, isRecommendedStart, timestampsJson, editorialNote }
    removeLibrarySlugs,
    removeLibraryIds,
  } = req.body || {};

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (publicationStatus) patch.publication_status = publicationStatus;
  if (language) patch.language = language;
  if (editorialNotes !== undefined) patch.editorial_notes = editorialNotes;
  if (typeof isShort === 'boolean') patch.is_short = isShort;
  if (typeof isHoroscopeOrEphemeral === 'boolean') patch.is_horoscope_or_ephemeral = isHoroscopeOrEphemeral;
  if (typeof editorialManualLock === 'boolean') {
    patch.editorial_manual_lock = editorialManualLock;
  } else {
    patch.editorial_manual_lock = true; // Default manual edit to locked
  }

  const { data: updatedVid, error: vErr } = await supabaseAdmin
    .from('knowledge_videos')
    .update(patch)
    .eq('id', videoRowId)
    .select('*')
    .maybeSingle();

  if (vErr || !updatedVid) {
    res.status(404).json({ error: vErr?.message || 'Video not found' });
    return;
  }

  if (Array.isArray(removeLibraryIds) && removeLibraryIds.length > 0) {
    await supabaseAdmin
      .from('knowledge_video_libraries')
      .delete()
      .eq('video_id', videoRowId)
      .in('library_id', removeLibraryIds);
  }

  if (Array.isArray(removeLibrarySlugs) && removeLibrarySlugs.length > 0) {
    const { data: remLibs } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id')
      .in('slug', removeLibrarySlugs);
    const remIds = (remLibs || []).map((l: any) => l.id);
    if (remIds.length > 0) {
      await supabaseAdmin
        .from('knowledge_video_libraries')
        .delete()
        .eq('video_id', videoRowId)
        .in('library_id', remIds);
    }
  }

  if (Array.isArray(libraryLinks) && libraryLinks.length > 0) {
    const linkSlugs = Array.from(
      new Set(
        libraryLinks
          .map((l: any) => String(l?.librarySlug || '').trim())
          .filter(Boolean)
      )
    );
    if (linkSlugs.length > 0) {
      const { data: matchedLibs } = await supabaseAdmin
        .from('knowledge_libraries')
        .select('id, slug')
        .in('slug', linkSlugs);
      const libIdBySlug = new Map<string, string>(
        ((matchedLibs || []) as Array<{ id: string; slug: string }>).map((l) => [l.slug, l.id])
      );
      const linkTimestamp = new Date().toISOString();
      const batchedByLibId = new Map<string, Record<string, unknown>>();
      for (const link of libraryLinks) {
        const slug = String(link?.librarySlug || '').trim();
        const libId = libIdBySlug.get(slug);
        if (!libId) continue;
        batchedByLibId.set(libId, {
          video_id: videoRowId,
          library_id: libId,
          teaching_scope: link.teachingScope || 'direct',
          condition_json: link.conditionJson || {},
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: typeof link.editorialRank === 'number' ? link.editorialRank : 100,
          is_recommended_start: Boolean(link.isRecommendedStart),
          timestamps_json: Array.isArray(link.timestampsJson) ? link.timestampsJson : [],
          editorial_note: link.editorialNote || '',
          updated_at: linkTimestamp,
        });
      }
      const batchedRows = Array.from(batchedByLibId.values());
      if (batchedRows.length > 0) {
        await supabaseAdmin
          .from('knowledge_video_libraries')
          .upsert(batchedRows, { onConflict: 'video_id,library_id' });
      }
    }
  }

  const linkResAfter = await supabaseAdmin
    .from('knowledge_video_libraries')
    .select(
      'video_id, library_id, teaching_scope, condition_json, editorial_rank, is_recommended_start, timestamps_json, editorial_note, is_locked_by_editor, knowledge_libraries(id, slug, title, category, tradition, collection_scope, theme_group)'
    )
    .eq('video_id', videoRowId);
  const currentLinks =
    linkResAfter.error && isMissing034KnowledgeColumnError(linkResAfter.error)
      ? (
          await supabaseAdmin
            .from('knowledge_video_libraries')
            .select(
              'video_id, library_id, teaching_scope, condition_json, editorial_rank, is_recommended_start, timestamps_json, editorial_note, is_locked_by_editor, knowledge_libraries(id, slug, title, category, tradition)'
            )
            .eq('video_id', videoRowId)
        ).data
      : linkResAfter.data;

  invalidateKnowledgeCatalogCache();
  res.json({
    video: {
      ...updatedVid,
      libraries: (currentLinks || []).map((l: any) => ({
        library_id: l.library_id,
        library: l.knowledge_libraries,
        teaching_scope: l.teaching_scope,
        condition_json: l.condition_json,
        editorial_rank: l.editorial_rank,
        is_recommended_start: l.is_recommended_start,
        timestamps_json: l.timestamps_json,
        editorial_note: l.editorial_note,
        is_locked_by_editor: l.is_locked_by_editor,
      })),
    },
  });
});

async function loadLibraryIdMapWithAutoSync(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  candidateSlugs: string[]
): Promise<{
  libIdBySlug: Map<string, string>;
  taxonomySynced: Awaited<ReturnType<typeof syncMasterKnowledgeLibraries>> | null;
}> {
  const libRes = await fetchAllAdminRows<{ id: string; slug: string }>(() =>
    supabaseAdmin.from('knowledge_libraries').select('id, slug').order('id', { ascending: true })
  );
  const libIdBySlug = new Map<string, string>(
    (libRes.data || []).map((l) => [String(l.slug), String(l.id)])
  );

  const systemSlugs = new Set(buildMasterAstrologicalTaxonomy().map((t) => t.slug));
  const needsSync =
    libIdBySlug.size === 0 ||
    candidateSlugs.some((slug) => slug && !libIdBySlug.has(slug) && systemSlugs.has(slug));

  let taxonomySynced: Awaited<ReturnType<typeof syncMasterKnowledgeLibraries>> | null = null;
  if (needsSync) {
    taxonomySynced = await syncMasterKnowledgeLibraries(supabaseAdmin);
    const refreshedRes = await fetchAllAdminRows<{ id: string; slug: string }>(() =>
      supabaseAdmin.from('knowledge_libraries').select('id, slug').order('id', { ascending: true })
    );
    libIdBySlug.clear();
    for (const l of refreshedRes.data || []) {
      libIdBySlug.set(String(l.slug), String(l.id));
    }
  }

  return { libIdBySlug, taxonomySynced };
}

router.post('/videos/:id/reclassify', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const videoId = req.params.id;
  const forceSingleVideoOverride = Boolean(req.body?.forceSingleVideoOverride);
  const respectLocks = Boolean(req.body?.respectLocks);

  const { data: video, error } = await supabaseAdmin
    .from('knowledge_videos')
    .select(
      'id, youtube_video_id, title, description_excerpt, tags_excerpt, duration_sec, language, editorial_manual_lock'
    )
    .eq('id', videoId)
    .maybeSingle();

  if (error || !video) {
    res.status(404).json({ error: 'Video not found' });
    return;
  }

  if (video.editorial_manual_lock && !forceSingleVideoOverride) {
    if (respectLocks) {
      res.json({
        reclassified: false,
        skippedLocked: true,
        message: 'Video has an active manual lock — preserved existing editorial classification.',
      });
      return;
    }
    res.status(400).json({ error: 'Video is locked by editor. Unlock before reclassifying.' });
    return;
  }

  const [{ data: sourceLinks }, { data: existingLinks }] = await Promise.all([
    supabaseAdmin
      .from('knowledge_source_videos')
      .select('source_id, knowledge_sources(source_type, default_tradition, default_library_slug, title)')
      .eq('video_id', videoId),
    supabaseAdmin
      .from('knowledge_video_libraries')
      .select('library_id, assignment_source, is_locked_by_editor')
      .eq('video_id', videoId),
  ]);

  const sourceMeta = ((sourceLinks || []) as any[])[0]?.knowledge_sources || {};
  const result = classifyVideoDeterministic(
    {
      youtube_video_id: video.youtube_video_id,
      title: video.title,
      description_excerpt: video.description_excerpt,
      tags_excerpt: video.tags_excerpt,
      duration_sec: video.duration_sec,
      language: video.language,
    },
    {
      sourceType: sourceMeta.source_type,
      defaultTradition: sourceMeta.default_tradition,
      defaultLibrarySlug: sourceMeta.default_library_slug,
      sourceTitle: sourceMeta.title,
    }
  );

  const nowIso = new Date().toISOString();
  const videoPatch: Record<string, unknown> = {
    publication_status: result.publicationStatus,
    classification_status: result.classificationStatus,
    classification_evidence_json: result.evidence,
    applicability_json: result.applicability,
    content_channel: result.contentChannel,
    transit_meta_json: result.transitMeta,
    is_short: result.isShort,
    is_horoscope_or_ephemeral: result.isHoroscopeOrEphemeral,
    updated_at: nowIso,
  };

  const { error: vidUpdErr } = await supabaseAdmin
    .from('knowledge_videos')
    .update(videoPatch)
    .eq('id', videoId);
  if (vidUpdErr && isMissing035KnowledgeColumnError(vidUpdErr)) {
    await supabaseAdmin
      .from('knowledge_videos')
      .update(strip035VideoColumns(videoPatch))
      .eq('id', videoId);
  }

  const matchedSlugs = result.libraryMatches.map((m) => m.librarySlug);
  const { libIdBySlug } = await loadLibraryIdMapWithAutoSync(supabaseAdmin, matchedSlugs);

  const protectedLibIds = new Set(
    ((existingLinks || []) as any[])
      .filter((l) => Boolean(l.is_locked_by_editor) || l.assignment_source === 'manual')
      .map((l) => String(l.library_id))
  );

  const desiredLibRows: Array<Record<string, unknown>> = [];
  const desiredLibIdSet = new Set<string>();
  for (const match of result.libraryMatches) {
    const libId = libIdBySlug.get(match.librarySlug);
    if (!libId || desiredLibIdSet.has(libId)) continue;
    desiredLibIdSet.add(libId);
    if (protectedLibIds.has(libId)) continue;
    desiredLibRows.push({
      video_id: videoId,
      library_id: libId,
      teaching_scope: match.teachingScope,
      condition_json: match.condition || {},
      assignment_source: match.assignmentSource,
      is_locked_by_editor: false,
      editorial_note: match.editorialNote || '',
      updated_at: nowIso,
    });
  }

  // Remove stale unlocked auto links that no longer match
  const staleUnlockedIds = ((existingLinks || []) as any[])
    .filter(
      (l) =>
        !l.is_locked_by_editor &&
        l.assignment_source !== 'manual' &&
        (l.assignment_source === 'deterministic' || l.assignment_source === 'playlist') &&
        !desiredLibIdSet.has(String(l.library_id))
    )
    .map((l) => String(l.library_id));

  if (staleUnlockedIds.length > 0) {
    await supabaseAdmin
      .from('knowledge_video_libraries')
      .delete()
      .eq('video_id', videoId)
      .in('library_id', staleUnlockedIds);
  }

  if (desiredLibRows.length > 0) {
    const { error: upsErr } = await supabaseAdmin
      .from('knowledge_video_libraries')
      .upsert(desiredLibRows, { onConflict: 'video_id,library_id' });
    if (upsErr) {
      res.status(500).json({ error: upsErr.message });
      return;
    }
  }

  invalidateKnowledgeCatalogCache();
  res.json({
    reclassified: true,
    linkedCount: desiredLibRows.length + protectedLibIds.size,
    deletedStaleLinks: staleUnlockedIds.length,
    result,
  });
});

// Batch reclassify unlocked videos + repair missing library links across the registry
router.post('/videos/reclassify-all', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const onlyMissingLinks = Boolean(req.body?.onlyMissingLinks);
  const includeExcluded = Boolean(req.body?.includeExcluded);
  const skipTaxonomySync = Boolean(req.body?.skipTaxonomySync);
  const offset = Math.max(0, Number(req.body?.offset) || 0);
  const batchLimit = Math.min(100, Math.max(25, Number(req.body?.limit) || 100));

  try {
    let taxonomySynced: Awaited<ReturnType<typeof syncMasterKnowledgeLibraries>> | null = null;
    if (offset === 0 && !skipTaxonomySync) {
      taxonomySynced = await syncMasterKnowledgeLibraries(supabaseAdmin);
    }

    const [{ data: libRows }, totalVidCountRes] = await Promise.all([
      fetchAllAdminRows<{ id: string; slug: string }>(() =>
        supabaseAdmin.from('knowledge_libraries').select('id, slug').order('id', { ascending: true })
      ),
      supabaseAdmin
        .from('knowledge_videos')
        .select('id', { count: 'exact', head: true }),
    ]);

    let has035Cols = true;
    let batchVideosRes = await supabaseAdmin
      .from('knowledge_videos')
      .select(
        'id, youtube_video_id, title, thumbnail_url, duration_sec, channel_id, channel_title, published_at, embeddable, yt_metadata_fetched_at, description_excerpt, tags_excerpt, language, publication_status, classification_status, classification_evidence_json, applicability_json, content_channel, transit_meta_json, editorial_notes, editorial_manual_lock, yt_availability, is_short, is_horoscope_or_ephemeral, created_at'
      )
      .order('id', { ascending: true })
      .range(offset, offset + batchLimit - 1);

    if (batchVideosRes.error && isMissing035KnowledgeColumnError(batchVideosRes.error)) {
      has035Cols = false;
      batchVideosRes = await supabaseAdmin
        .from('knowledge_videos')
        .select(
          'id, youtube_video_id, title, thumbnail_url, duration_sec, channel_id, channel_title, published_at, embeddable, yt_metadata_fetched_at, description_excerpt, tags_excerpt, language, publication_status, classification_status, classification_evidence_json, editorial_notes, editorial_manual_lock, yt_availability, is_short, is_horoscope_or_ephemeral, created_at'
        )
        .order('id', { ascending: true })
        .range(offset, offset + batchLimit - 1) as typeof batchVideosRes;
    }

    if (batchVideosRes.error) {
      res.status(500).json({ error: batchVideosRes.error.message });
      return;
    }

    const videos = (batchVideosRes.data || []) as Array<{
      id: string;
      youtube_video_id: string;
      title: string;
      thumbnail_url?: string;
      description_excerpt?: string | null;
      tags_excerpt?: string[] | null;
      duration_sec?: number | null;
      channel_id?: string | null;
      channel_title?: string | null;
      published_at?: string | null;
      embeddable?: boolean;
      yt_metadata_fetched_at?: string | null;
      language?: string | null;
      publication_status: string;
      classification_status: string;
      classification_evidence_json?: Record<string, unknown> | null;
      applicability_json?: Record<string, unknown> | null;
      content_channel?: string | null;
      transit_meta_json?: Record<string, unknown> | null;
      editorial_notes?: string;
      editorial_manual_lock: boolean;
      yt_availability?: string;
      is_short?: boolean;
      is_horoscope_or_ephemeral?: boolean;
      created_at?: string;
    }>;

    const totalVideos = totalVidCountRes.count ?? offset + videos.length;
    if (videos.length === 0) {
      res.json({
        success: true,
        taxonomySynced,
        totalVideos,
        processedInBatch: 0,
        updatedVideos: 0,
        linkedPairs: 0,
        deletedStaleLinks: 0,
        skippedLocked: 0,
        offset,
        nextOffset: offset,
        hasMore: false,
      });
      return;
    }

    const libIdBySlug = new Map<string, string>(
      (libRows || []).map((l) => [String(l.slug), String(l.id)])
    );

    const videoIds = videos.map((v) => v.id);
    const sourceByVideoId = new Map<string, Record<string, any>>();
    const existingLinksByVideoId = new Map<
      string,
      Array<{ library_id: string; is_locked_by_editor: boolean; assignment_source?: string }>
    >();

    for (let i = 0; i < videoIds.length; i += 250) {
      const chunk = videoIds.slice(i, i + 250);
      const [srcRes, lnkRes] = await Promise.all([
        supabaseAdmin
          .from('knowledge_source_videos')
          .select('video_id, knowledge_sources(source_type, default_tradition, default_library_slug, title)')
          .in('video_id', chunk),
        supabaseAdmin
          .from('knowledge_video_libraries')
          .select('video_id, library_id, is_locked_by_editor, assignment_source')
          .in('video_id', chunk),
      ]);
      for (const s of (srcRes.data || []) as any[]) {
        if (!sourceByVideoId.has(String(s.video_id)) && s.knowledge_sources) {
          sourceByVideoId.set(String(s.video_id), s.knowledge_sources);
        }
      }
      for (const l of (lnkRes.data || []) as any[]) {
        const vidId = String(l.video_id);
        const arr = existingLinksByVideoId.get(vidId) || [];
        arr.push({
          library_id: String(l.library_id),
          is_locked_by_editor: Boolean(l.is_locked_by_editor),
          assignment_source: l.assignment_source ? String(l.assignment_source) : undefined,
        });
        existingLinksByVideoId.set(vidId, arr);
      }
    }

    const nowIso = new Date().toISOString();
    const videoStatusPatches: Array<{ id: string; patch: Record<string, unknown> }> = [];
    const linkUpsertMap = new Map<string, Record<string, unknown>>();
    const staleDeletesByVideo = new Map<string, string[]>();
    let skippedLocked = 0;

    for (const video of videos) {
      if (video.yt_availability && video.yt_availability !== 'ok') {
        continue;
      }

      const existingLinks = existingLinksByVideoId.get(video.id) || [];
      const existingLibIds = new Set(existingLinks.map((l) => l.library_id));
      const protectedLibIds = new Set(
        existingLinks
          .filter((l) => l.is_locked_by_editor || l.assignment_source === 'manual')
          .map((l) => l.library_id)
      );

      if (onlyMissingLinks && existingLibIds.size > 0) {
        continue;
      }

      const sourceMeta = sourceByVideoId.get(video.id) || {};
      const result = classifyVideoDeterministic(
        {
          youtube_video_id: video.youtube_video_id,
          title: video.title,
          description_excerpt: video.description_excerpt || '',
          tags_excerpt: Array.isArray(video.tags_excerpt) ? video.tags_excerpt : [],
          duration_sec: video.duration_sec ?? null,
          language: video.language || 'en',
        },
        {
          sourceType: sourceMeta.source_type,
          defaultTradition: sourceMeta.default_tradition,
          defaultLibrarySlug: sourceMeta.default_library_slug,
          sourceTitle: sourceMeta.title,
        }
      );

      // Strictly skip mutating videos with editorial_manual_lock === true;
      // only repair missing links if a classified/approved locked video has 0 links at all.
      if (video.editorial_manual_lock) {
        skippedLocked += 1;
        if (
          existingLibIds.size === 0 &&
          (video.publication_status === 'classified' || video.publication_status === 'approved')
        ) {
          const fallbackSlugs = new Set([
            ...result.libraryMatches.map((m) => m.librarySlug),
            ...extractEvidenceLibrarySlugs(video.classification_evidence_json),
          ]);
          for (const slug of fallbackSlugs) {
            const libId = libIdBySlug.get(slug);
            if (!libId || existingLibIds.has(libId)) continue;
            const pairKey = `${video.id}|${libId}`;
            linkUpsertMap.set(pairKey, {
              video_id: video.id,
              library_id: libId,
              teaching_scope: 'direct',
              condition_json: {},
              assignment_source: 'deterministic',
              is_locked_by_editor: false,
              editorial_note: '',
              updated_at: nowIso,
            });
          }
        }
        continue;
      }

      // Preserve excluded videos without un-excluding them unless includeExcluded is requested
      if (video.publication_status === 'excluded' && !includeExcluded) {
        if (!onlyMissingLinks) {
          const staleIds = existingLinks
            .filter(
              (l) =>
                !l.is_locked_by_editor &&
                l.assignment_source !== 'manual' &&
                (l.assignment_source === 'deterministic' || l.assignment_source === 'playlist')
            )
            .map((l) => l.library_id);
          if (staleIds.length > 0) {
            staleDeletesByVideo.set(video.id, staleIds);
          }
        }
        continue;
      }

      if (!onlyMissingLinks) {
        const existingExpl = String(video.classification_evidence_json?.explanation || '');
        const existingChannel = video.content_channel || null;
        const existingPredicateJson = JSON.stringify(video.applicability_json || null);
        const nextPredicateJson = JSON.stringify(result.applicability);
        const statusChanged =
          video.publication_status !== result.publicationStatus ||
          video.classification_status !== result.classificationStatus ||
          existingExpl !== result.evidenceExplanation ||
          existingChannel !== result.contentChannel ||
          existingPredicateJson !== nextPredicateJson;
        if (statusChanged) {
          videoStatusPatches.push({
            id: video.id,
            patch: {
              publication_status: result.publicationStatus,
              classification_status: result.classificationStatus,
              classification_evidence_json: result.evidence,
              applicability_json: result.applicability,
              content_channel: result.contentChannel,
              transit_meta_json: result.transitMeta,
              is_short: result.isShort,
              is_horoscope_or_ephemeral: result.isHoroscopeOrEphemeral,
              updated_at: nowIso,
            },
          });
        }
      }

      const desiredLibIds = new Set<string>();
      if (!result.isShort && !result.isHoroscopeOrEphemeral) {
        const candidateMatches = [...result.libraryMatches];
        if (onlyMissingLinks && candidateMatches.length === 0) {
          for (const evSlug of extractEvidenceLibrarySlugs(video.classification_evidence_json)) {
            if (!candidateMatches.some((m) => m.librarySlug === evSlug)) {
              candidateMatches.push({
                librarySlug: evSlug,
                teachingScope: 'direct',
                assignmentSource: 'deterministic',
              });
            }
          }
        }

        for (const match of candidateMatches) {
          const libId = libIdBySlug.get(match.librarySlug);
          if (!libId) continue;
          desiredLibIds.add(libId);
          if (protectedLibIds.has(libId)) continue;
          if (onlyMissingLinks && existingLibIds.has(libId)) continue;
          const pairKey = `${video.id}|${libId}`;
          if (!linkUpsertMap.has(pairKey)) {
            linkUpsertMap.set(pairKey, {
              video_id: video.id,
              library_id: libId,
              teaching_scope: match.teachingScope,
              condition_json: match.condition || {},
              assignment_source: match.assignmentSource,
              is_locked_by_editor: false,
              editorial_note: match.editorialNote || '',
              updated_at: nowIso,
            });
          }
        }
      }

      if (!onlyMissingLinks) {
        const staleIds = existingLinks
          .filter(
            (l) =>
              !l.is_locked_by_editor &&
              l.assignment_source !== 'manual' &&
              (l.assignment_source === 'deterministic' ||
                l.assignment_source === 'playlist' ||
                !l.assignment_source) &&
              !desiredLibIds.has(l.library_id)
          )
          .map((l) => l.library_id);
        if (staleIds.length > 0) {
          staleDeletesByVideo.set(video.id, staleIds);
        }
      }
    }

    // Apply video status updates in bulk upserts (75 rows/call = ~1–2 subrequests vs 100+)
    let updatedVideos = 0;
    const videoById = new Map(videos.map((v) => [v.id, v]));
    const videoTableProbe = supabaseAdmin.from('knowledge_videos') as any;
    const supportsVideoUpsert = typeof videoTableProbe?.upsert === 'function';

    if (videoStatusPatches.length > 0 && supportsVideoUpsert) {
      for (let i = 0; i < videoStatusPatches.length; i += 75) {
        const chunk = videoStatusPatches.slice(i, i + 75);
        const buildUpsertRows = (strip035: boolean) =>
          chunk.map((item) => {
            const cur = videoById.get(item.id)!;
            const patch = strip035 ? strip035VideoColumns(item.patch) : item.patch;
            const baseRow: Record<string, unknown> = {
              id: cur.id,
              youtube_video_id: cur.youtube_video_id,
              title: cur.title || '',
              thumbnail_url: cur.thumbnail_url ?? '',
              duration_sec: cur.duration_sec ?? null,
              channel_id: cur.channel_id ?? null,
              channel_title: cur.channel_title ?? null,
              published_at: cur.published_at ?? null,
              embeddable: typeof cur.embeddable === 'boolean' ? cur.embeddable : true,
              yt_availability: cur.yt_availability || 'ok',
              yt_metadata_fetched_at: cur.yt_metadata_fetched_at ?? null,
              description_excerpt: cur.description_excerpt ?? '',
              tags_excerpt: Array.isArray(cur.tags_excerpt) ? cur.tags_excerpt : [],
              language: cur.language || 'en',
              is_short: Boolean(cur.is_short),
              is_horoscope_or_ephemeral: Boolean(cur.is_horoscope_or_ephemeral),
              publication_status: cur.publication_status,
              classification_status: cur.classification_status,
              classification_evidence_json: cur.classification_evidence_json ?? {},
              editorial_notes: cur.editorial_notes ?? '',
              editorial_manual_lock: Boolean(cur.editorial_manual_lock),
              ...(cur.created_at ? { created_at: cur.created_at } : {}),
              ...patch,
            };
            if (strip035) {
              delete baseRow.applicability_json;
              delete baseRow.content_channel;
              delete baseRow.transit_meta_json;
            }
            return baseRow;
          });

        let { error: upErr } = await supabaseAdmin
          .from('knowledge_videos')
          .upsert(buildUpsertRows(!has035Cols), { onConflict: 'id' });

        if (upErr && has035Cols && isMissing035KnowledgeColumnError(upErr)) {
          has035Cols = false;
          const retryRes = await supabaseAdmin
            .from('knowledge_videos')
            .upsert(buildUpsertRows(true), { onConflict: 'id' });
          upErr = retryRes.error;
        }
        if (upErr) {
          res.status(500).json({ error: upErr.message });
          return;
        }
        updatedVideos += chunk.length;
      }
    } else {
      for (let i = 0; i < videoStatusPatches.length; i += 15) {
        const chunk = videoStatusPatches.slice(i, i + 15);
        await Promise.all(
          chunk.map(async (item) => {
            const patch = has035Cols ? item.patch : strip035VideoColumns(item.patch);
            let { error: uErr } = await supabaseAdmin
              .from('knowledge_videos')
              .update(patch)
              .eq('id', item.id);
            if (uErr && has035Cols && isMissing035KnowledgeColumnError(uErr)) {
              has035Cols = false;
              const retryRes = await supabaseAdmin
                .from('knowledge_videos')
                .update(strip035VideoColumns(item.patch))
                .eq('id', item.id);
              uErr = retryRes.error;
            }
            if (!uErr) updatedVideos += 1;
          })
        );
      }
    }

    // Remove stale unlocked auto links in batched PostgREST .or() chunks (15 videos/call)
    let deletedStaleLinks = 0;
    const staleEntries = Array.from(staleDeletesByVideo.entries());
    if (staleEntries.length > 0) {
      const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;
      const delProbe = supabaseAdmin.from('knowledge_video_libraries').delete() as any;
      const supportsOrDelete =
        typeof delProbe?.or === 'function' &&
        staleEntries.every(
          ([vidId, libIds]) =>
            SAFE_ID_RE.test(vidId) && libIds.every((lid) => SAFE_ID_RE.test(lid))
        );

      if (supportsOrDelete) {
        for (let i = 0; i < staleEntries.length; i += 15) {
          const chunk = staleEntries.slice(i, i + 15);
          const orExpr = chunk
            .map(([vidId, libIds]) => `and(video_id.eq.${vidId},library_id.in.(${libIds.join(',')}))`)
            .join(',');
          const { error: delErr } = await (
            supabaseAdmin.from('knowledge_video_libraries').delete() as any
          ).or(orExpr);
          if (!delErr) {
            deletedStaleLinks += chunk.reduce((sum, [, libIds]) => sum + libIds.length, 0);
          } else {
            await Promise.all(
              chunk.map(async ([vidId, staleLibIds]) => {
                const { error: fallbackErr } = await supabaseAdmin
                  .from('knowledge_video_libraries')
                  .delete()
                  .eq('video_id', vidId)
                  .in('library_id', staleLibIds);
                if (!fallbackErr) deletedStaleLinks += staleLibIds.length;
              })
            );
          }
        }
      } else {
        for (let i = 0; i < staleEntries.length; i += 15) {
          const chunk = staleEntries.slice(i, i + 15);
          await Promise.all(
            chunk.map(async ([vidId, staleLibIds]) => {
              const { error: delErr } = await supabaseAdmin
                .from('knowledge_video_libraries')
                .delete()
                .eq('video_id', vidId)
                .in('library_id', staleLibIds);
              if (!delErr) {
                deletedStaleLinks += staleLibIds.length;
              }
            })
          );
        }
      }
    }

    // Batch upsert desired unlocked library associations
    const linkUpsertRows = Array.from(linkUpsertMap.values());
    let linkedPairs = 0;
    for (let i = 0; i < linkUpsertRows.length; i += 250) {
      const chunk = linkUpsertRows.slice(i, i + 250);
      const { error: linkErr } = await supabaseAdmin
        .from('knowledge_video_libraries')
        .upsert(chunk, { onConflict: 'video_id,library_id' });
      if (linkErr) {
        res.status(500).json({ error: linkErr.message });
        return;
      }
      linkedPairs += chunk.length;
    }

    const nextOffset = offset + videos.length;
    const hasMore = videos.length === batchLimit && nextOffset < totalVideos;

    invalidateKnowledgeCatalogCache();
    res.json({
      success: true,
      taxonomySynced,
      totalVideos,
      processedInBatch: videos.length,
      updatedVideos,
      linkedPairs,
      deletedStaleLinks,
      skippedLocked,
      offset,
      nextOffset,
      hasMore,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Bulk video link repair failed',
    });
  }
});

interface BulkApproveLibraryResult {
  libraryId: string;
  libraryTitle: string;
  updatedCount: number;
  skippedCount: number;
  lockedSkippedCount: number;
}

async function bulkApproveLibraryVideos(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  params: {
    libraryIdOrSlug: string;
    includeLocked: boolean;
    sourceId?: string;
  }
): Promise<BulkApproveLibraryResult | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    params.libraryIdOrSlug
  );

  let resolvedLibrary: { id: string; title: string } | null = null;
  if (isUuid) {
    const { data } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, title')
      .eq('id', params.libraryIdOrSlug)
      .maybeSingle();
    resolvedLibrary = (data as { id: string; title: string } | null) || null;
  }
  if (!resolvedLibrary) {
    const { data } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, title')
      .eq('slug', params.libraryIdOrSlug)
      .maybeSingle();
    resolvedLibrary = (data as { id: string; title: string } | null) || null;
  }

  if (!resolvedLibrary) {
    return null;
  }

  const { data: libLinks } = await supabaseAdmin
    .from('knowledge_video_libraries')
    .select('video_id')
    .eq('library_id', resolvedLibrary.id);

  let candidateIds = Array.from(
    new Set((libLinks || []).map((r: any) => String(r.video_id)).filter(Boolean))
  );

  if (params.sourceId && candidateIds.length > 0) {
    const { data: srcLinks } = await supabaseAdmin
      .from('knowledge_source_videos')
      .select('video_id')
      .eq('source_id', params.sourceId);
    const srcSet = new Set((srcLinks || []).map((r: any) => String(r.video_id)));
    candidateIds = candidateIds.filter((id) => srcSet.has(id));
  }

  if (candidateIds.length === 0) {
    return {
      libraryId: resolvedLibrary.id,
      libraryTitle: resolvedLibrary.title,
      updatedCount: 0,
      skippedCount: 0,
      lockedSkippedCount: 0,
    };
  }

  const eligibleIds: string[] = [];
  let skippedCount = 0;
  let lockedSkippedCount = 0;

  for (let i = 0; i < candidateIds.length; i += 200) {
    const chunk = candidateIds.slice(i, i + 200);
    const { data: videoRows } = await supabaseAdmin
      .from('knowledge_videos')
      .select(
        'id, publication_status, yt_availability, is_short, is_horoscope_or_ephemeral, editorial_manual_lock'
      )
      .in('id', chunk);

    for (const v of (videoRows || []) as Array<{
      id: string;
      publication_status: string;
      yt_availability: string;
      is_short: boolean;
      is_horoscope_or_ephemeral: boolean;
      editorial_manual_lock: boolean;
    }>) {
      const pendingStatus =
        v.publication_status === 'imported' ||
        v.publication_status === 'classified' ||
        v.publication_status === 'needs_review';
      const technicallyAvailable =
        v.yt_availability === 'ok' && !v.is_short && !v.is_horoscope_or_ephemeral;

      if (!pendingStatus || !technicallyAvailable) {
        skippedCount += 1;
        continue;
      }

      if (v.editorial_manual_lock && !params.includeLocked) {
        skippedCount += 1;
        lockedSkippedCount += 1;
        continue;
      }

      eligibleIds.push(v.id);
    }
  }

  const nowIso = new Date().toISOString();
  let updatedCount = 0;

  for (let i = 0; i < eligibleIds.length; i += 200) {
    const chunk = eligibleIds.slice(i, i + 200);
    const { data: updatedRows, error: updErr } = await supabaseAdmin
      .from('knowledge_videos')
      .update({
        publication_status: 'approved',
        editorial_manual_lock: true,
        updated_at: nowIso,
      })
      .in('id', chunk)
      .select('id');

    if (updErr) {
      throw new Error(updErr.message);
    }
    updatedCount += Array.isArray(updatedRows) ? updatedRows.length : chunk.length;
  }

  return {
    libraryId: resolvedLibrary.id,
    libraryTitle: resolvedLibrary.title,
    updatedCount,
    skippedCount,
    lockedSkippedCount,
  };
}

router.post('/libraries/:id/approve-all', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const libraryIdOrSlug = String(req.params.id || '').trim();
  if (!libraryIdOrSlug) {
    res.status(400).json({ error: 'Library ID or slug is required.' });
    return;
  }

  const includeLocked = Boolean(req.body?.includeLocked);
  const sourceId =
    typeof req.body?.sourceId === 'string' && req.body.sourceId.trim()
      ? req.body.sourceId.trim()
      : undefined;

  try {
    const result = await bulkApproveLibraryVideos(supabaseAdmin, {
      libraryIdOrSlug,
      includeLocked,
      sourceId,
    });

    if (!result) {
      res.status(404).json({ error: 'Library not found' });
      return;
    }

    invalidateKnowledgeCatalogCache();
    res.json({
      success: true,
      libraryId: result.libraryId,
      libraryTitle: result.libraryTitle,
      updatedCount: result.updatedCount,
      skippedCount: result.skippedCount,
      lockedSkippedCount: result.lockedSkippedCount,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed bulk approving library videos',
    });
  }
});

router.post('/videos/bulk', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const {
    videoIds,
    action,
    librarySlug,
    libraryId,
    applyToFilter,
    sourceId,
    includeLocked,
    lifeArea,
    language,
  } = req.body || {};

  if (
    action === 'approve' &&
    applyToFilter === true &&
    typeof libraryId === 'string' &&
    libraryId.trim()
  ) {
    try {
      const result = await bulkApproveLibraryVideos(supabaseAdmin, {
        libraryIdOrSlug: libraryId.trim(),
        includeLocked: Boolean(includeLocked),
        sourceId: typeof sourceId === 'string' && sourceId.trim() ? sourceId.trim() : undefined,
      });

      if (!result) {
        res.status(404).json({ error: 'Filtered library not found' });
        return;
      }

      invalidateKnowledgeCatalogCache();
      res.json({
        success: true,
        action: 'approve',
        applyToFilter: true,
        libraryId: result.libraryId,
        libraryTitle: result.libraryTitle,
        affectedCount: result.updatedCount,
        updatedCount: result.updatedCount,
        skippedCount: result.skippedCount,
        lockedSkippedCount: result.lockedSkippedCount,
      });
      return;
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Bulk filtered approval failed',
      });
      return;
    }
  }

  if (!Array.isArray(videoIds) || videoIds.length === 0 || !action) {
    res.status(400).json({ error: 'Provide valid videoIds array and action.' });
    return;
  }

  const cappedIds = videoIds.slice(0, 100);
  const nowIso = new Date().toISOString();
  let affectedCount = 0;

  if (action === 'approve') {
    const { data } = await supabaseAdmin
      .from('knowledge_videos')
      .update({ publication_status: 'approved', editorial_manual_lock: true, updated_at: nowIso })
      .in('id', cappedIds)
      .select('id');
    affectedCount = Array.isArray(data) ? data.length : cappedIds.length;
  } else if (action === 'exclude') {
    const { data } = await supabaseAdmin
      .from('knowledge_videos')
      .update({ publication_status: 'excluded', editorial_manual_lock: true, updated_at: nowIso })
      .in('id', cappedIds)
      .select('id');
    affectedCount = Array.isArray(data) ? data.length : cappedIds.length;
  } else if (action === 'mark_needs_review') {
    const { data } = await supabaseAdmin
      .from('knowledge_videos')
      .update({ publication_status: 'needs_review', editorial_manual_lock: true, updated_at: nowIso })
      .in('id', cappedIds)
      .select('id');
    affectedCount = Array.isArray(data) ? data.length : cappedIds.length;
  } else if (action === 'assign_library' && librarySlug) {
    const primaryLib = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id, collection_scope')
      .eq('slug', librarySlug)
      .maybeSingle();
    const libRow =
      primaryLib.error && isMissing034KnowledgeColumnError(primaryLib.error)
        ? (
            await supabaseAdmin
              .from('knowledge_libraries')
              .select('id')
              .eq('slug', librarySlug)
              .maybeSingle()
          ).data
        : primaryLib.data;

    if (!libRow) {
      res.status(400).json({ error: `Library slug '${librarySlug}' not found.` });
      return;
    }
    const libId = (libRow as any).id;
    const libScope = (libRow as any).collection_scope;
    const uniqueBulkIds = Array.from(
      new Set(cappedIds.map((v: unknown) => String(v || '').trim()).filter(Boolean))
    );
    const bulkUpsertRows = uniqueBulkIds.map((vId) => ({
      video_id: vId,
      library_id: libId,
      teaching_scope: 'direct',
      assignment_source: 'manual',
      is_locked_by_editor: true,
      updated_at: nowIso,
    }));
    if (bulkUpsertRows.length > 0) {
      const { error: bulkUpsErr } = await supabaseAdmin
        .from('knowledge_video_libraries')
        .upsert(bulkUpsertRows, { onConflict: 'video_id,library_id' });
      if (bulkUpsErr) {
        res.status(500).json({ error: bulkUpsErr.message });
        return;
      }
      affectedCount = bulkUpsertRows.length;
    }
    if (libScope === 'astrology' && req.body?.approveOnLink !== false && uniqueBulkIds.length > 0) {
      const { data: vidRows } = await supabaseAdmin
        .from('knowledge_videos')
        .select('id, publication_status, yt_availability, is_short, is_horoscope_or_ephemeral')
        .in('id', uniqueBulkIds);
      const approveIds = ((vidRows || []) as Array<{
        id: string;
        publication_status?: string;
        yt_availability?: string;
        is_short?: boolean;
        is_horoscope_or_ephemeral?: boolean;
      }>)
        .filter(
          (v) =>
            (v.publication_status === 'imported' ||
              v.publication_status === 'classified' ||
              v.publication_status === 'needs_review') &&
            (!v.yt_availability || v.yt_availability === 'ok') &&
            !v.is_short &&
            !v.is_horoscope_or_ephemeral
        )
        .map((v) => String(v.id));
      if (approveIds.length > 0) {
        await supabaseAdmin
          .from('knowledge_videos')
          .update({ publication_status: 'approved', editorial_manual_lock: true, updated_at: nowIso })
          .in('id', approveIds);
      }
    }
  } else if (action === 'remove_library' && librarySlug) {
    const { data: libRow } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('id')
      .eq('slug', librarySlug)
      .maybeSingle();

    if (!libRow) {
      res.status(400).json({ error: `Library slug '${librarySlug}' not found.` });
      return;
    }
    const libId = (libRow as any).id;
    const { data: deletedRows } = await supabaseAdmin
      .from('knowledge_video_libraries')
      .delete()
      .eq('library_id', libId)
      .in('video_id', cappedIds)
      .select('video_id');
    affectedCount = Array.isArray(deletedRows) ? deletedRows.length : cappedIds.length;
  } else if (action === 'set_life_area' && lifeArea) {
    const { data: existingVids } = await supabaseAdmin
      .from('knowledge_videos')
      .select('id, classification_evidence_json')
      .in('id', cappedIds);

    for (const vid of existingVids || []) {
      const evidence = ((vid as any).classification_evidence_json || {}) as Record<string, unknown>;
      const prevAreas = Array.isArray(evidence.editorialLifeAreas)
        ? (evidence.editorialLifeAreas as string[])
        : [];
      const nextAreas = Array.from(new Set([...prevAreas, String(lifeArea).trim()]));
      await supabaseAdmin
        .from('knowledge_videos')
        .update({
          classification_evidence_json: { ...evidence, editorialLifeAreas: nextAreas },
          editorial_manual_lock: true,
          updated_at: nowIso,
        })
        .eq('id', (vid as any).id);
      affectedCount += 1;
    }
  } else if (action === 'set_language' && language) {
    await supabaseAdmin.from('knowledge_videos').update({ language, updated_at: nowIso }).in('id', cappedIds);
    affectedCount = cappedIds.length;
  } else {
    res.status(400).json({ error: `Unsupported bulk action '${action}'.` });
    return;
  }

  invalidateKnowledgeCatalogCache();
  res.json({ success: true, action, affectedCount });
});

router.put('/libraries/:id/order', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const libraryId = req.params.id;
  const items = req.body?.items; // Array of { videoId, editorialRank, isRecommendedStart, editorialNote, timestampsJson }
  if (!Array.isArray(items)) {
    res.status(400).json({ error: 'Provide items array of { videoId, editorialRank, isRecommendedStart }.' });
    return;
  }

  const nowIso = new Date().toISOString();
  for (const item of items) {
    if (!item.videoId) continue;
    const patch: Record<string, unknown> = {
      editorial_rank: typeof item.editorialRank === 'number' ? item.editorialRank : 100,
      is_recommended_start: Boolean(item.isRecommendedStart),
      is_locked_by_editor: true,
      updated_at: nowIso,
    };
    if (item.editorialNote !== undefined) patch.editorial_note = String(item.editorialNote || '');
    if (Array.isArray(item.timestampsJson)) patch.timestamps_json = item.timestampsJson;

    await supabaseAdmin
      .from('knowledge_video_libraries')
      .update(patch)
      .eq('library_id', libraryId)
      .eq('video_id', item.videoId);
  }

  invalidateKnowledgeCatalogCache();
  res.json({ success: true, updatedCount: items.length });
});

router.delete('/libraries/:id/videos/:videoId', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const libraryId = String(req.params.id || '').trim();
  const videoId = String(req.params.videoId || '').trim();
  if (!libraryId || !videoId) {
    res.status(400).json({ error: 'Library ID and Video ID are required.' });
    return;
  }

  const { error } = await supabaseAdmin
    .from('knowledge_video_libraries')
    .delete()
    .eq('library_id', libraryId)
    .eq('video_id', videoId);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  invalidateKnowledgeCatalogCache();
  res.json({ success: true, removedVideoId: videoId });
});

// --- Structured Bulk Import/Export ---
router.get('/export', async (req: AuthenticatedRequest, res) => {
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  const scope = req.query.scope === 'all' ? 'all' : 'editorial';
  try {
    const data = await exportStructuredKnowledgeData(format, scope);
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="cosmiccouncil_knowledge_export.csv"');
      res.send(data);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="cosmiccouncil_knowledge_export.json"');
      res.send(data);
    }
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Export failed' });
  }
});

router.post('/import-structured/preview', async (req: AuthenticatedRequest, res) => {
  const rawData = req.body?.data || req.body?.rows || req.body;
  try {
    const preview = await previewStructuredKnowledgeImport(rawData);
    res.json(preview);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Import preview failed' });
  }
});

router.post('/import-structured/apply', async (req: AuthenticatedRequest, res) => {
  const rawRows = req.body?.rows ?? req.body?.data ?? req.body;
  const overwriteLocked = Boolean(req.body?.overwriteLocked);
  const isNonEmptyString = typeof rawRows === 'string' && rawRows.trim().length > 0;
  const isNonEmptyArray = Array.isArray(rawRows) && rawRows.length > 0;
  const isRecordEnvelope =
    Boolean(rawRows && typeof rawRows === 'object' && !Array.isArray(rawRows) && Array.isArray((rawRows as any).records));

  if (!isNonEmptyString && !isNonEmptyArray && !isRecordEnvelope) {
    res.status(400).json({ error: 'Provide a non-empty JSON array or CSV payload to apply.' });
    return;
  }
  try {
    const result = await applyStructuredKnowledgeImport(rawRows, { overwriteLocked });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Import apply failed' });
  }
});

export default router;
