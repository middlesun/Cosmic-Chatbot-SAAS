import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { getKnowledgeDiscoveryConfig } from '../services/platformSettings';
import {
  buildLibraryDetailResponse,
  buildWatchDetailResponse,
  getCachedRankedFeedSlice,
  loadChartTargetedCatalog,
  loadSupportingFoundationalCatalogForTopic,
  setCachedRankedFeed,
} from '../services/knowledgeCatalogService';
import {
  allowedPublicationStatusesForMode,
  assembleDiscoveryView,
  buildProfileSummary,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  resolveProfileCompiledChart,
  type ExtractedVedicChartFacts,
  type LightweightProfileRow,
} from '../services/knowledgeProfileMatcher';
import type {
  KnowledgeDiscoveryLens,
  KnowledgeDiscoveryViewMode,
  KnowledgeSeekerProfileSummary,
} from '../../lib/knowledgeTypes';
import { normalizeKnowledgeDiscoveryLens } from '../../lib/knowledgeTypes';
import { SAMPLE_PREVIEW_CHART_JSON } from '../../lib/previewSampleChart';
import type { CompiledChartData } from '../services/chartCompiler';
import { buildNatalTruthDossierLayerA } from '../services/natalDossier';

const router = Router();

const SAMPLE_PREVIEW_PROFILE_ROW: LightweightProfileRow = {
  id: 'preview-prof-1',
  user_id: 'preview-user',
  name: 'Aarav Mehta (Sample)',
  short_name: 'Aarav',
  is_default: true,
  is_activated: true,
  birth_date: '1992-08-14',
  birth_time: '09:15:00',
  birth_city: 'Mumbai',
  birth_state: 'Maharashtra',
  birth_country: 'India',
  latitude: 19.076,
  longitude: 72.8777,
  timezone_offset: 5.5,
  chart_json: SAMPLE_PREVIEW_CHART_JSON as unknown as CompiledChartData,
};

let cachedPreviewFacts: {
  facts: ExtractedVedicChartFacts;
  summary: KnowledgeSeekerProfileSummary;
} | null = null;

function getPreviewSampleFacts(): {
  facts: ExtractedVedicChartFacts;
  summary: KnowledgeSeekerProfileSummary;
} {
  if (!cachedPreviewFacts) {
    const compiled = resolveProfileCompiledChart(SAMPLE_PREVIEW_PROFILE_ROW);
    const layerA = compiled ? buildNatalTruthDossierLayerA(compiled) : null;
    const facts = extractVedicChartFacts(compiled, layerA);
    const summary = buildProfileSummary(SAMPLE_PREVIEW_PROFILE_ROW, facts);
    cachedPreviewFacts = { facts, summary };
  }
  return cachedPreviewFacts;
}

const EMPTY_SET = new Set<string>();

// GET /api/public/knowledge/context — public-safe preview context using sample chart
router.get('/context', async (_req, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.json({ live: false });
    return;
  }

  try {
    const discoveryCfg = await getKnowledgeDiscoveryConfig();
    const { summary } = getPreviewSampleFacts();
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
    res.json({
      live: true,
      profiles: [summary],
      activeProfileId: summary.id,
      preferredVideoLanguage: 'en',
      publicationMode: discoveryCfg.publicationMode,
      isAdmin: false,
      collectionCounts: {
        watchLater: 0,
        favourite: 0,
        watched: 0,
      },
    });
  } catch (err) {
    logger.warn('Public knowledge context unavailable; preview will use fixtures', {
      error: err instanceof Error ? err.message : String(err),
    });
    res.json({ live: false });
  }
});

// GET /api/public/knowledge/feed — read-only live video catalog for Preview mode
router.get('/feed', async (req, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.json({ live: false });
    return;
  }

  const rawLens = String(req.query.lens || 'my_chart').trim();
  const lens: KnowledgeDiscoveryLens = normalizeKnowledgeDiscoveryLens(rawLens);
  const activeCategory = String(req.query.category || 'all').trim() || 'all';
  const activeTopicSlug =
    typeof req.query.topicSlug === 'string' && req.query.topicSlug.trim()
      ? req.query.topicSlug.trim()
      : null;

  const rawViewMode = String(req.query.viewMode || '').trim();
  const viewMode: KnowledgeDiscoveryViewMode =
    rawViewMode === 'feed' || rawViewMode === 'library' || rawViewMode === 'grid'
      ? rawViewMode
      : activeCategory === 'all' && !activeTopicSlug
      ? 'feed'
      : 'library';

  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 120) : '';
  const seed =
    typeof req.query.seed === 'string' && req.query.seed.trim()
      ? req.query.seed.trim().slice(0, 64)
      : 'preview-session';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 24));
  const feedOnly = req.query.feedOnly === '1' || req.query.feedOnly === 'true';
  const includeContext =
    !feedOnly && (req.query.includeContext === '1' || req.query.includeContext === 'true');

  try {
    const discoveryCfg = await getKnowledgeDiscoveryConfig();
    const { facts, summary } = getPreviewSampleFacts();
    const rankedCacheKey = [
      'public',
      discoveryCfg.publicationMode,
      lens,
      activeCategory,
      activeTopicSlug || '',
      search,
      seed,
    ].join('::');

    if (feedOnly) {
      const warmSlice = getCachedRankedFeedSlice(supabaseAdmin, rankedCacheKey, {
        page,
        limit,
        watchLaterSet: EMPTY_SET,
        favouriteSet: EMPTY_SET,
        watchedSet: EMPTY_SET,
      });
      if (warmSlice) {
        res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
        res.json({
          live: true,
          profile: warmSlice.profileSummary,
          aboutMePillars: null,
          planetProfiles: null,
          tradition: 'vedic',
          publicationMode: discoveryCfg.publicationMode,
          lens,
          viewMode,
          activeCategory,
          activeTopicSlug,
          seed,
          categories: [],
          topics: [],
          topicCards: [],
          feedVideos: warmSlice.feedVideos,
          librarySections: [],
          totalFeedVideos: warmSlice.totalFeedVideos,
          hasMoreFeed: page * limit < warmSlice.totalFeedVideos,
        });
        return;
      }
    }

    const catalog = await loadChartTargetedCatalog(supabaseAdmin, {
      publicationMode: discoveryCfg.publicationMode,
      facts,
      lens,
    });

    if (
      catalog.videosById.size === 0 &&
      lens === 'my_chart' &&
      activeCategory === 'all' &&
      !activeTopicSlug &&
      !search
    ) {
      const allowedStatuses = allowedPublicationStatusesForMode(discoveryCfg.publicationMode);
      const { data: anyEligible } = await supabaseAdmin
        .from('knowledge_videos')
        .select('id')
        .eq('embeddable', true)
        .eq('yt_availability', 'ok')
        .eq('is_short', false)
        .eq('is_horoscope_or_ephemeral', false)
        .in('publication_status', allowedStatuses)
        .limit(1);
      if (!Array.isArray(anyEligible) || anyEligible.length === 0) {
        res.json({ live: false });
        return;
      }
    }

    const matchedLibraries = matchLibrariesToChartFacts(catalog.libraries, facts, 'vedic');

    let allActiveLibraries = catalog.libraries;
    let videosById = catalog.videosById;
    let linksByLibraryId = catalog.linksByLibraryId;

    if (activeTopicSlug && !feedOnly && lens !== 'astrology') {
      const supporting = await loadSupportingFoundationalCatalogForTopic(supabaseAdmin, {
        publicationMode: discoveryCfg.publicationMode,
        allLibraries: catalog.libraries,
        activeTopicSlug,
      });
      if (supporting.supportingLibraries.length > 0) {
        const libSeen = new Set<string>(catalog.libraries.map((l) => l.id));
        allActiveLibraries = [...catalog.libraries];
        for (const sl of supporting.supportingLibraries) {
          if (!libSeen.has(sl.id)) {
            libSeen.add(sl.id);
            allActiveLibraries.push(sl);
          }
        }
        videosById = new Map(catalog.videosById);
        for (const [vid, v] of supporting.videosById.entries()) {
          if (!videosById.has(vid)) {
            videosById.set(vid, v);
          }
        }
        linksByLibraryId = new Map(catalog.linksByLibraryId);
        for (const [lid, lnks] of supporting.linksByLibraryId.entries()) {
          if (!linksByLibraryId.has(lid)) {
            linksByLibraryId.set(lid, lnks);
          } else {
            const existing = linksByLibraryId.get(lid)!;
            const seenV = new Set(existing.map((x) => x.video_id));
            const merged = [...existing];
            for (const lnk of lnks) {
              if (!seenV.has(lnk.video_id)) {
                seenV.add(lnk.video_id);
                merged.push(lnk);
              }
            }
            linksByLibraryId.set(lid, merged);
          }
        }
      }
    }

    const assembled = assembleDiscoveryView({
      matchedLibraries,
      allActiveLibraries,
      videosById,
      linksByLibraryId,
      facts,
      watchLaterSet: EMPTY_SET,
      favouriteSet: EMPTY_SET,
      watchedSet: EMPTY_SET,
      lens,
      activeCategory,
      activeTopicSlug,
      searchQuery: search,
      seed,
      limitPerLibrarySection: 8,
      page,
      limit,
      includeAllMatched: !feedOnly && req.query.includeAllMatched === 'true',
      feedOnly,
      includeFullFeedList: true,
    });

    if (assembled.allFeedVideos) {
      setCachedRankedFeed(supabaseAdmin, rankedCacheKey, {
        profileSummary: summary,
        allFeedVideos: assembled.allFeedVideos,
      });
    }

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
    res.json({
      live: true,
      profile: summary,
      aboutMePillars: assembled.aboutMePillars ?? null,
      planetProfiles: lens === 'my_chart' ? assembled.planetProfiles ?? null : null,
      tradition: 'vedic',
      publicationMode: discoveryCfg.publicationMode,
      lens,
      viewMode,
      activeCategory,
      activeTopicSlug,
      seed,
      categories: assembled.categories,
      topics: assembled.topics,
      topicCards: assembled.topicCards,
      feedVideos: assembled.feedVideos,
      librarySections: assembled.librarySections,
      totalFeedVideos: assembled.totalFeedVideos,
      hasMoreFeed: page * limit < assembled.totalFeedVideos,
      ...(includeContext
        ? {
            context: {
              profiles: [summary],
              activeProfileId: summary.id,
              preferredVideoLanguage: 'en',
              publicationMode: discoveryCfg.publicationMode,
              isAdmin: false,
              collectionCounts: {
                watchLater: 0,
                favourite: 0,
                watched: 0,
              },
            },
          }
        : {}),
    });
  } catch (err) {
    logger.warn('Public knowledge feed unavailable; preview will use fixtures', {
      error: err instanceof Error ? err.message : String(err),
    });
    res.json({ live: false });
  }
});

// GET /api/public/knowledge/library/:slug — read-only live topic library for Preview mode
router.get('/library/:slug', async (req, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.json({ live: false });
    return;
  }

  const slug = String(req.params.slug || '').trim();
  if (!slug) {
    res.status(400).json({ error: 'Library slug is required' });
    return;
  }

  try {
    const discoveryCfg = await getKnowledgeDiscoveryConfig();
    const { facts, summary } = getPreviewSampleFacts();
    const detail = await buildLibraryDetailResponse({
      supabaseAdmin,
      publicationMode: discoveryCfg.publicationMode,
      slug,
      facts,
      profileSummary: summary,
      watchLaterSet: EMPTY_SET,
      favouriteSet: EMPTY_SET,
      watchedSet: EMPTY_SET,
    });

    if (!detail) {
      res.json({ live: false });
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
    res.json({ live: true, ...detail });
  } catch (err) {
    logger.warn('Public knowledge library unavailable; preview will use fixtures', {
      slug,
      error: err instanceof Error ? err.message : String(err),
    });
    res.json({ live: false });
  }
});

// GET /api/public/knowledge/video/:videoId — read-only live video watch detail for Preview mode
router.get('/video/:videoId', async (req, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.json({ live: false });
    return;
  }

  const videoIdParam = String(req.params.videoId || '').trim();
  if (!videoIdParam) {
    res.status(400).json({ error: 'videoId is required' });
    return;
  }

  try {
    const discoveryCfg = await getKnowledgeDiscoveryConfig();
    const { facts, summary } = getPreviewSampleFacts();
    const result = await buildWatchDetailResponse({
      supabaseAdmin,
      publicationMode: discoveryCfg.publicationMode,
      videoIdParam,
      facts,
      profileSummary: summary,
      preferredVideoLanguage: 'en',
      watchLaterSet: EMPTY_SET,
      favouriteSet: EMPTY_SET,
      watchedSet: EMPTY_SET,
      isAdmin: false,
    });

    if (result.status !== 200) {
      res.json({ live: false });
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
    res.json({ live: true, ...result.payload });
  } catch (err) {
    logger.warn('Public knowledge video watch unavailable; preview will use fixtures', {
      videoId: videoIdParam,
      error: err instanceof Error ? err.message : String(err),
    });
    res.json({ live: false });
  }
});

export default router;
