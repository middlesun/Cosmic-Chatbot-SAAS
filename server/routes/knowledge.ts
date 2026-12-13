import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { getKnowledgeDiscoveryConfig } from '../services/platformSettings';
import {
  buildLibraryDetailResponse,
  buildWatchDetailResponse,
  ELIGIBLE_VIDEO_COLS,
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
  type EligibleVideoRow,
  type LightweightProfileRow,
} from '../services/knowledgeProfileMatcher';
import type { NatalTruthDossierLayerA } from '../services/natalDossier';
import type {
  KnowledgeDiscoveryLens,
  KnowledgeDiscoveryViewMode,
  KnowledgeSeekerProfileSummary,
  KnowledgeSeekerVideoCard,
  KnowledgeUserCollectionType,
} from '../../lib/knowledgeTypes';
import {
  KNOWLEDGE_LIFE_AREA_LABELS,
  normalizeKnowledgeDiscoveryLens,
} from '../../lib/knowledgeTypes';

const router = Router();
router.use(requireAuth);

const SCALAR_PROFILE_LIST_COLS =
  'id, user_id, name, short_name, is_default, is_activated, birth_date';

const SINGLE_PROFILE_CHART_COLS =
  'id, user_id, name, short_name, is_default, is_activated, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, chart_json';

const VALID_COLLECTION_TYPES = new Set<KnowledgeUserCollectionType>([
  'watch_later',
  'favourite',
  'watched',
]);

async function loadUserPreferredLanguage(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string
): Promise<string> {
  try {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('preferred_video_language')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return 'en';
    const lang = (data as { preferred_video_language?: unknown }).preferred_video_language;
    return typeof lang === 'string' && lang.trim() ? lang.trim() : 'en';
  } catch {
    return 'en';
  }
}

async function loadActiveProfileLayerA(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  profileId: string | null | undefined
): Promise<NatalTruthDossierLayerA | null> {
  if (!profileId) return null;
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('natal_truth_dossier_json')
      .eq('id', profileId)
      .maybeSingle();
    if (error || !data) return null;
    const raw = (data as { natal_truth_dossier_json?: unknown }).natal_truth_dossier_json;
    if (!raw || typeof raw !== 'object') return null;
    const maybeEnvelope = raw as { layer_a?: unknown; schema_version?: unknown };
    if (maybeEnvelope.layer_a && typeof maybeEnvelope.layer_a === 'object') {
      return maybeEnvelope.layer_a as NatalTruthDossierLayerA;
    }
    if (typeof maybeEnvelope.schema_version === 'string') {
      return null;
    }
    return raw as NatalTruthDossierLayerA;
  } catch {
    return null;
  }
}

async function loadUserCollectionSets(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string
): Promise<{
  watchLaterSet: Set<string>;
  favouriteSet: Set<string>;
  watchedSet: Set<string>;
}> {
  const watchLaterSet = new Set<string>();
  const favouriteSet = new Set<string>();
  const watchedSet = new Set<string>();

  try {
    const { data, error } = await supabaseAdmin
      .from('knowledge_user_collections')
      .select('video_id, collection_type')
      .eq('user_id', userId);
    if (error || !Array.isArray(data)) {
      return { watchLaterSet, favouriteSet, watchedSet };
    }
    for (const row of data as Array<{ video_id: string; collection_type: string }>) {
      if (row.collection_type === 'watch_later') watchLaterSet.add(row.video_id);
      else if (row.collection_type === 'favourite') favouriteSet.add(row.video_id);
      else if (row.collection_type === 'watched') watchedSet.add(row.video_id);
    }
  } catch {
    // Graceful fallback if migration 033 is not yet applied
  }

  return { watchLaterSet, favouriteSet, watchedSet };
}

/**
 * Fetches lightweight scalar metadata for ALL owned profiles and fetches heavy
 * chart_json ONLY for the single active profile (never for inactive profiles).
 */
async function resolveContextOwnedProfiles(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
  requestedProfileId: string | null
): Promise<
  | { status: 'ok'; activeProfile: LightweightProfileRow | null; allScalarProfiles: LightweightProfileRow[] }
  | { status: 'forbidden' }
> {
  const { data: scalarRows, error } = await supabaseAdmin
    .from('profiles')
    .select(SCALAR_PROFILE_LIST_COLS)
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  if (error || !Array.isArray(scalarRows)) {
    if (requestedProfileId) {
      const { data: exactRow } = await supabaseAdmin
        .from('profiles')
        .select('id, user_id')
        .eq('id', requestedProfileId)
        .maybeSingle();
      if (exactRow && (exactRow as { user_id?: string }).user_id !== userId) {
        return { status: 'forbidden' };
      }
    }
    return { status: 'ok', activeProfile: null, allScalarProfiles: [] };
  }

  const typedScalars = scalarRows as LightweightProfileRow[];
  let chosenScalar: LightweightProfileRow | null = null;
  if (requestedProfileId) {
    const matchedScalar = typedScalars.find((p) => p.id === requestedProfileId) || null;
    if (matchedScalar) {
      chosenScalar = matchedScalar;
    } else {
      const { data: exactRow } = await supabaseAdmin
        .from('profiles')
        .select('id, user_id')
        .eq('id', requestedProfileId)
        .maybeSingle();
      if (exactRow && (exactRow as { user_id?: string }).user_id !== userId) {
        return { status: 'forbidden' };
      }
      // Deleted or stale requestedProfileId belonging to no one: fall back to user's default/first profile
      chosenScalar = typedScalars.find((p) => p.is_default) || typedScalars[0] || null;
    }
  } else {
    chosenScalar = typedScalars.find((p) => p.is_default) || typedScalars[0] || null;
  }

  if (!chosenScalar) {
    return { status: 'ok', activeProfile: null, allScalarProfiles: typedScalars };
  }

  const { data: activeRow } = await supabaseAdmin
    .from('profiles')
    .select(SINGLE_PROFILE_CHART_COLS)
    .eq('id', chosenScalar.id)
    .eq('user_id', userId)
    .maybeSingle();

  return {
    status: 'ok',
    activeProfile: (activeRow as LightweightProfileRow | null) || chosenScalar,
    allScalarProfiles: typedScalars,
  };
}

/**
 * Fetches heavy chart columns ONLY for the single target profile needed by
 * /feed, /library/:slug, or /video/:videoId (zero inactive-profile chart egress).
 */
async function resolveTargetOwnedProfile(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
  requestedProfileId: string | null
): Promise<
  | { status: 'ok'; profile: LightweightProfileRow | null }
  | { status: 'forbidden' }
> {
  if (requestedProfileId) {
    const { data: exactRow } = await supabaseAdmin
      .from('profiles')
      .select(SINGLE_PROFILE_CHART_COLS)
      .eq('id', requestedProfileId)
      .maybeSingle();
    if (exactRow) {
      if ((exactRow as LightweightProfileRow).user_id !== userId) {
        return { status: 'forbidden' };
      }
      return { status: 'ok', profile: exactRow as LightweightProfileRow };
    }
    // Requested profile does not exist (stale localStorage / deleted profile): fall back cleanly to default
  }

  const { data: scalarRows, error } = await supabaseAdmin
    .from('profiles')
    .select(SCALAR_PROFILE_LIST_COLS)
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  if (error || !Array.isArray(scalarRows) || scalarRows.length === 0) {
    return { status: 'ok', profile: null };
  }

  const typedScalars = scalarRows as LightweightProfileRow[];
  const chosenScalar = typedScalars.find((p) => p.is_default) || typedScalars[0] || null;
  if (!chosenScalar) {
    return { status: 'ok', profile: null };
  }

  const { data: activeRow } = await supabaseAdmin
    .from('profiles')
    .select(SINGLE_PROFILE_CHART_COLS)
    .eq('id', chosenScalar.id)
    .eq('user_id', userId)
    .maybeSingle();

  return {
    status: 'ok',
    profile: (activeRow as LightweightProfileRow | null) || chosenScalar,
  };
}

// GET /api/knowledge/context — user's lightweight profiles, preferred language, publication mode & bookmark counts
router.get('/context', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const requestedProfileId =
    typeof req.query.profileId === 'string' && req.query.profileId.trim()
      ? req.query.profileId.trim()
      : null;

  try {
    const [profileLookup, discoveryCfg, preferredVideoLanguage, collections] = await Promise.all([
      resolveContextOwnedProfiles(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserPreferredLanguage(supabaseAdmin, req.appUser.id),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    if (profileLookup.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const activeProfile = profileLookup.activeProfile;
    const activeFacts = activeProfile
      ? extractVedicChartFacts(resolveProfileCompiledChart(activeProfile))
      : null;

    const profiles: KnowledgeSeekerProfileSummary[] = profileLookup.allScalarProfiles.map((p) => {
      if (activeProfile && p.id === activeProfile.id) {
        return buildProfileSummary(activeProfile, activeFacts);
      }
      return buildProfileSummary(p, null);
    });

    res.json({
      profiles,
      activeProfileId: activeProfile?.id || null,
      preferredVideoLanguage,
      publicationMode: discoveryCfg.publicationMode,
      isAdmin: Boolean(req.appUser.is_admin),
      collectionCounts: {
        watchLater: collections.watchLaterSet.size,
        favourite: collections.favouriteSet.size,
        watched: collections.watchedSet.size,
      },
    });
  } catch (err) {
    logger.error('Failed loading knowledge context', {
      userId: req.appUser.id,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({ error: 'Failed loading video discovery context' });
  }
});

// GET /api/knowledge/feed — personalized Vedic two-row browse & feed/library payload
router.get('/feed', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const requestedProfileId =
    typeof req.query.profileId === 'string' && req.query.profileId.trim()
      ? req.query.profileId.trim()
      : null;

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
      : 'default-session';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 24));
  const feedOnly = req.query.feedOnly === '1' || req.query.feedOnly === 'true';
  const includeContext =
    !feedOnly && (req.query.includeContext === '1' || req.query.includeContext === 'true');

  try {
    const [profileOrCtx, discoveryCfg, collections, preferredVideoLanguage] = await Promise.all([
      includeContext
        ? resolveContextOwnedProfiles(supabaseAdmin, req.appUser.id, requestedProfileId)
        : resolveTargetOwnedProfile(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
      includeContext ? loadUserPreferredLanguage(supabaseAdmin, req.appUser.id) : Promise.resolve('en'),
    ]);

    if (profileOrCtx.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const targetProfile =
      'activeProfile' in profileOrCtx ? profileOrCtx.activeProfile : profileOrCtx.profile;
    const allScalarProfiles =
      'allScalarProfiles' in profileOrCtx ? profileOrCtx.allScalarProfiles : null;

    const rankedCacheKey = [
      'auth',
      req.appUser.id,
      discoveryCfg.publicationMode,
      targetProfile?.id || 'none',
      targetProfile?.birth_date || '',
      targetProfile?.birth_time || '',
      lens,
      activeCategory,
      activeTopicSlug || '',
      search,
      seed,
      `w:${collections.watchedSet.size}`,
    ].join('::');

    if (feedOnly) {
      const warmSlice = getCachedRankedFeedSlice(supabaseAdmin, rankedCacheKey, {
        page,
        limit,
        watchLaterSet: collections.watchLaterSet,
        favouriteSet: collections.favouriteSet,
        watchedSet: collections.watchedSet,
      });
      if (warmSlice) {
        res.json({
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

    const compiled = resolveProfileCompiledChart(targetProfile);
    const layerA = await loadActiveProfileLayerA(supabaseAdmin, targetProfile?.id);
    const facts = extractVedicChartFacts(compiled, layerA);
    const profileSummary = targetProfile
      ? buildProfileSummary(targetProfile, facts)
      : null;

    const catalog = await loadChartTargetedCatalog(supabaseAdmin, {
      publicationMode: discoveryCfg.publicationMode,
      facts,
      lens,
    });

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
      watchLaterSet: collections.watchLaterSet,
      favouriteSet: collections.favouriteSet,
      watchedSet: collections.watchedSet,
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
        profileSummary,
        allFeedVideos: assembled.allFeedVideos,
      });
    }

    const contextPayload =
      includeContext && allScalarProfiles
        ? {
            profiles: allScalarProfiles.map((p) =>
              targetProfile && p.id === targetProfile.id
                ? buildProfileSummary(targetProfile, facts)
                : buildProfileSummary(p, null)
            ),
            activeProfileId: targetProfile?.id || null,
            preferredVideoLanguage,
            publicationMode: discoveryCfg.publicationMode,
            isAdmin: Boolean(req.appUser.is_admin),
            collectionCounts: {
              watchLater: collections.watchLaterSet.size,
              favourite: collections.favouriteSet.size,
              watched: collections.watchedSet.size,
            },
          }
        : undefined;

    res.json({
      profile: profileSummary,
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
      ...(contextPayload ? { context: contextPayload } : {}),
    });
  } catch (err) {
    logger.error('Failed loading knowledge feed', {
      userId: req.appUser.id,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({ error: 'Failed loading personalised video library' });
  }
});

// GET /api/knowledge/library/:slug — complete editorial-ordered video collection for one topic library
router.get('/library/:slug', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const slug = String(req.params.slug || '').trim();
  if (!slug) {
    res.status(400).json({ error: 'Library slug is required' });
    return;
  }

  const requestedProfileId =
    typeof req.query.profileId === 'string' && req.query.profileId.trim()
      ? req.query.profileId.trim()
      : null;

  try {
    const [profileLookup, discoveryCfg, collections] = await Promise.all([
      resolveTargetOwnedProfile(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    if (profileLookup.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const compiled = resolveProfileCompiledChart(profileLookup.profile);
    const layerA = await loadActiveProfileLayerA(supabaseAdmin, profileLookup.profile?.id);
    const facts = extractVedicChartFacts(compiled, layerA);
    const profileSummary = profileLookup.profile
      ? buildProfileSummary(profileLookup.profile, facts)
      : null;

    const detail = await buildLibraryDetailResponse({
      supabaseAdmin,
      publicationMode: discoveryCfg.publicationMode,
      slug,
      facts,
      profileSummary,
      watchLaterSet: collections.watchLaterSet,
      favouriteSet: collections.favouriteSet,
      watchedSet: collections.watchedSet,
    });

    if (!detail) {
      res.status(404).json({ error: 'Knowledge library not found' });
      return;
    }

    res.json(detail);
  } catch (err) {
    logger.error('Failed loading library detail', {
      userId: req.appUser.id,
      slug,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({ error: 'Failed loading topic library' });
  }
});

// GET /api/knowledge/video/:videoId — watch payload + chart application context + admin-only inspection
router.get('/video/:videoId', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const videoIdParam = String(req.params.videoId || '').trim();
  if (!videoIdParam) {
    res.status(400).json({ error: 'videoId is required' });
    return;
  }

  const requestedProfileId =
    typeof req.query.profileId === 'string' && req.query.profileId.trim()
      ? req.query.profileId.trim()
      : null;

  try {
    const [profileLookup, discoveryCfg, preferredVideoLanguage, collections] = await Promise.all([
      resolveTargetOwnedProfile(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserPreferredLanguage(supabaseAdmin, req.appUser.id),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    if (profileLookup.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const compiled = resolveProfileCompiledChart(profileLookup.profile);
    const layerA = await loadActiveProfileLayerA(supabaseAdmin, profileLookup.profile?.id);
    const facts = extractVedicChartFacts(compiled, layerA);
    const profileSummary = profileLookup.profile
      ? buildProfileSummary(profileLookup.profile, facts)
      : null;

    const result = await buildWatchDetailResponse({
      supabaseAdmin,
      publicationMode: discoveryCfg.publicationMode,
      videoIdParam,
      facts,
      profileSummary,
      preferredVideoLanguage,
      watchLaterSet: collections.watchLaterSet,
      favouriteSet: collections.favouriteSet,
      watchedSet: collections.watchedSet,
      isAdmin: req.appUser.is_admin === true,
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.json(result.payload);
  } catch (err) {
    logger.error('Failed loading knowledge video detail', {
      userId: req.appUser.id,
      videoId: videoIdParam,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({ error: 'Failed loading video details' });
  }
});

// GET /api/knowledge/collections?type=watch_later|favourite|watched
router.get('/collections', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawType = String(req.query.type || 'watch_later').trim() as KnowledgeUserCollectionType;
  if (!VALID_COLLECTION_TYPES.has(rawType)) {
    res.status(400).json({ error: 'Invalid collection type' });
    return;
  }

  try {
    const discoveryCfg = await getKnowledgeDiscoveryConfig();
    const allowedStatuses = allowedPublicationStatusesForMode(discoveryCfg.publicationMode);

    const { data: colRows, error } = await supabaseAdmin
      .from('knowledge_user_collections')
      .select('video_id, collection_type, last_watched_at, created_at')
      .eq('user_id', req.appUser.id)
      .eq('collection_type', rawType)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error || !Array.isArray(colRows) || colRows.length === 0) {
      res.json({ type: rawType, items: [] });
      return;
    }

    const videoIds = colRows.map((r: { video_id: string }) => r.video_id);
    const [vidRes, linkRes, allCols] = await Promise.all([
      supabaseAdmin
        .from('knowledge_videos')
        .select(
          `${ELIGIBLE_VIDEO_COLS}, embeddable, yt_availability, is_short, is_horoscope_or_ephemeral`
        )
        .in('id', videoIds),
      supabaseAdmin
        .from('knowledge_video_libraries')
        .select(
          'video_id, library_id, editorial_rank, is_recommended_start, knowledge_libraries(slug, title, life_areas)'
        )
        .in('video_id', videoIds),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    const videoById = new Map<string, EligibleVideoRow>();
    for (const v of (vidRes.data || []) as Array<
      EligibleVideoRow & {
        embeddable: boolean;
        yt_availability: string;
        is_short: boolean;
        is_horoscope_or_ephemeral: boolean;
      }
    >) {
      if (
        v.embeddable &&
        v.yt_availability === 'ok' &&
        !v.is_short &&
        !v.is_horoscope_or_ephemeral &&
        allowedStatuses.includes(v.publication_status)
      ) {
        videoById.set(v.id, v);
      }
    }

    const primaryLibByVideoId = new Map<
      string,
      { slug: string; title: string; lifeAreas: string[] }
    >();
    for (const row of (linkRes.data || []) as Array<{
      video_id: string;
      knowledge_libraries?: { slug?: string; title?: string; life_areas?: string[] } | null;
    }>) {
      if (!primaryLibByVideoId.has(row.video_id) && row.knowledge_libraries?.slug) {
        primaryLibByVideoId.set(row.video_id, {
          slug: row.knowledge_libraries.slug,
          title: row.knowledge_libraries.title || 'Knowledge Library',
          lifeAreas: Array.isArray(row.knowledge_libraries.life_areas)
            ? row.knowledge_libraries.life_areas
            : [],
        });
      }
    }

    const items: KnowledgeSeekerVideoCard[] = [];
    for (const col of colRows as Array<{ video_id: string }>) {
      const v = videoById.get(col.video_id);
      if (!v) continue;
      const libMeta = primaryLibByVideoId.get(v.id);
      const area = (libMeta?.lifeAreas?.[0] as keyof typeof KNOWLEDGE_LIFE_AREA_LABELS) || null;
      items.push({
        id: v.id,
        youtubeVideoId: v.youtube_video_id,
        title: v.title,
        thumbnailUrl:
          v.thumbnail_url ||
          (v.youtube_video_id
            ? `https://i.ytimg.com/vi/${encodeURIComponent(v.youtube_video_id)}/hqdefault.jpg`
            : ''),
        durationSec: v.duration_sec,
        publishedAt: v.published_at,
        primaryLibrarySlug: libMeta?.slug || 'vedic-concept-birth-chart-basics',
        primaryLibraryTitle: libMeta?.title || 'Vedic Astrology',
        primaryLifeArea: area,
        primaryLifeAreaLabel: area ? KNOWLEDGE_LIFE_AREA_LABELS[area] : null,
        chartFactLabel: null,
        isRecommendedStart: false,
        editorialRank: 100,
        publicationStatus: v.publication_status,
        isWatchLater: allCols.watchLaterSet.has(v.id),
        isFavourite: allCols.favouriteSet.has(v.id),
        isWatched: allCols.watchedSet.has(v.id),
      });
    }

    res.json({ type: rawType, items });
  } catch (err) {
    logger.error('Failed loading collections', {
      userId: req.appUser.id,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(500).json({ error: 'Failed loading video collections' });
  }
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// POST /api/knowledge/collections — add/record watch_later, favourite, or watched
router.post('/collections', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const videoId = String(req.body?.videoId || '').trim();
  const collectionType = String(req.body?.collectionType || '').trim() as KnowledgeUserCollectionType;
  if (!UUID_REGEX.test(videoId) || !VALID_COLLECTION_TYPES.has(collectionType)) {
    res.status(400).json({ error: 'Valid videoId and collectionType are required' });
    return;
  }

  try {
    const nowIso = new Date().toISOString();
    const { error } = await supabaseAdmin.from('knowledge_user_collections').upsert(
      {
        user_id: req.appUser.id,
        video_id: videoId,
        collection_type: collectionType,
        last_watched_at: collectionType === 'watched' ? nowIso : null,
      },
      { onConflict: 'user_id,video_id,collection_type' }
    );

    if (error) {
      res.status(500).json({ error: error.message || 'Failed saving collection item' });
      return;
    }
    res.json({ ok: true, videoId, collectionType });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed saving collection item',
    });
  }
});

// DELETE /api/knowledge/collections/:videoId/:type
router.delete('/collections/:videoId/:type', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const videoId = String(req.params.videoId || '').trim();
  const collectionType = String(req.params.type || '').trim() as KnowledgeUserCollectionType;
  if (!UUID_REGEX.test(videoId) || !VALID_COLLECTION_TYPES.has(collectionType)) {
    res.status(400).json({ error: 'Valid videoId and collectionType are required' });
    return;
  }

  try {
    const { error } = await supabaseAdmin
      .from('knowledge_user_collections')
      .delete()
      .eq('user_id', req.appUser.id)
      .eq('video_id', videoId)
      .eq('collection_type', collectionType);

    if (error) {
      res.status(500).json({ error: error.message || 'Failed removing collection item' });
      return;
    }
    res.json({ ok: true, videoId, collectionType });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed removing collection item',
    });
  }
});

// PUT /api/knowledge/preferences — updates preferred_video_language for YouTube captions/UI
router.put('/preferences', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawLang = String(req.body?.preferredVideoLanguage || '')
    .trim()
    .toLowerCase();
  if (!/^[a-z]{2}(-[a-z]{2,4})?$/.test(rawLang)) {
    res.status(400).json({ error: 'Invalid language code (expected ISO code such as en, hi, es)' });
    return;
  }

  try {
    const { error } = await supabaseAdmin
      .from('users')
      .update({ preferred_video_language: rawLang })
      .eq('id', req.appUser.id);

    if (error) {
      res.status(500).json({ error: error.message || 'Failed saving video language preference' });
      return;
    }
    res.json({ ok: true, preferredVideoLanguage: rawLang });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed saving video language preference',
    });
  }
});

export default router;
