import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { getKnowledgeDiscoveryConfig } from '../services/platformSettings';
import {
  allowedPublicationStatusesForMode,
  assembleDiscoveryView,
  buildProfileSummary,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  normalizeCollectionScope,
  resolveFoundationalVideosForLibrary,
  resolveProfileCompiledChart,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
  type LightweightProfileRow,
} from '../services/knowledgeProfileMatcher';
import type {
  KnowledgeAdminVideoInspection,
  KnowledgeChartApplicationFact,
  KnowledgeDiscoveryLens,
  KnowledgeDiscoveryViewMode,
  KnowledgeLibraryRecord,
  KnowledgePublicationMode,
  KnowledgePublicationStatus,
  KnowledgeSeekerProfileSummary,
  KnowledgeSeekerVideoCard,
  KnowledgeSeekerWatchResponse,
  KnowledgeUserCollectionType,
} from '../../lib/knowledgeTypes';
import {
  KNOWLEDGE_LIFE_AREA_LABELS,
  normalizeKnowledgeDiscoveryLens,
} from '../../lib/knowledgeTypes';

const router = Router();
router.use(requireAuth);

const LIGHTWEIGHT_PROFILE_LIST_COLS =
  'id, user_id, name, short_name, is_default, is_activated, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, chart_json';

const KNOWLEDGE_LIBRARY_COLS =
  'id, slug, title, subtitle, category, tradition, collection_scope, theme_group, cover_accent, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at';

const KNOWLEDGE_LIBRARY_BASE_COLS =
  'id, slug, title, subtitle, category, tradition, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at';

function isMissing034ColumnError(err: { message?: string; code?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  const code = String(err.code || '').toUpperCase();
  const mentions034 =
    msg.includes('collection_scope') ||
    msg.includes('theme_group') ||
    msg.includes('cover_accent');
  return mentions034 && (code === '42703' || msg.includes('does not exist') || msg.includes('schema cache'));
}

function normalize034LibraryRow(row: any): KnowledgeLibraryRecord {
  return {
    ...row,
    collection_scope: row?.collection_scope === 'astrology' ? 'astrology' : 'placement',
    theme_group: typeof row?.theme_group === 'string' ? row.theme_group : '',
    cover_accent: typeof row?.cover_accent === 'string' ? row.cover_accent : '',
  } as KnowledgeLibraryRecord;
}

const ELIGIBLE_VIDEO_COLS =
  'id, youtube_video_id, title, thumbnail_url, duration_sec, channel_id, channel_title, published_at, publication_status, classification_status, editorial_manual_lock, created_at, updated_at';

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

async function resolveOwnedProfile(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
  requestedProfileId: string | null
): Promise<
  | { status: 'ok'; profile: LightweightProfileRow | null; allProfiles: LightweightProfileRow[] }
  | { status: 'forbidden' }
> {
  if (requestedProfileId) {
    const { data: exactRow } = await supabaseAdmin
      .from('profiles')
      .select(LIGHTWEIGHT_PROFILE_LIST_COLS)
      .eq('id', requestedProfileId)
      .maybeSingle();
    if (exactRow && (exactRow as LightweightProfileRow).user_id !== userId) {
      return { status: 'forbidden' };
    }
  }

  const { data: rows, error } = await supabaseAdmin
    .from('profiles')
    .select(LIGHTWEIGHT_PROFILE_LIST_COLS)
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  if (error || !Array.isArray(rows)) {
    return { status: 'ok', profile: null, allProfiles: [] };
  }

  const typed = rows as LightweightProfileRow[];
  const chosen = requestedProfileId
    ? typed.find((p) => p.id === requestedProfileId) || null
    : typed.find((p) => p.is_default) || typed[0] || null;

  return { status: 'ok', profile: chosen, allProfiles: typed };
}

async function fetchAllRowsSafely<T>(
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

async function fetchLibrariesWith034Fallback(
  buildQuery: (cols: string) => any
): Promise<{ data: KnowledgeLibraryRecord[]; error: { message: string; code?: string } | null }> {
  const primary = await fetchAllRowsSafely<KnowledgeLibraryRecord>(() => buildQuery(KNOWLEDGE_LIBRARY_COLS));
  if (!primary.error) {
    return { data: primary.data.map(normalize034LibraryRow), error: null };
  }
  if (!isMissing034ColumnError(primary.error)) {
    return primary;
  }
  logger.warn('Knowledge libraries missing migration 034 columns; falling back to 032 base schema', {
    error: primary.error.message,
  });
  const fallback = await fetchAllRowsSafely<KnowledgeLibraryRecord>(() =>
    buildQuery(KNOWLEDGE_LIBRARY_BASE_COLS)
  );
  if (fallback.error) return fallback;
  return { data: fallback.data.map(normalize034LibraryRow), error: null };
}

async function loadEligibleCatalog(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  publicationMode: KnowledgePublicationMode
): Promise<{
  libraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
}> {
  const allowedStatuses = allowedPublicationStatusesForMode(publicationMode);

  const [libRes, vidRes] = await Promise.all([
    fetchLibrariesWith034Fallback((cols) =>
      supabaseAdmin
        .from('knowledge_libraries')
        .select(cols)
        .eq('is_active', true)
        .neq('tradition', 'western')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
    ),
    fetchAllRowsSafely<EligibleVideoRow>(() =>
      supabaseAdmin
        .from('knowledge_videos')
        .select(ELIGIBLE_VIDEO_COLS)
        .eq('embeddable', true)
        .eq('yt_availability', 'ok')
        .eq('is_short', false)
        .eq('is_horoscope_or_ephemeral', false)
        .in('publication_status', allowedStatuses)
        .order('id', { ascending: true })
    ),
  ]);

  if (libRes.error) {
    logger.error('Failed loading knowledge_libraries in loadEligibleCatalog', {
      error: libRes.error.message,
    });
    throw new Error(libRes.error.message);
  }
  if (vidRes.error) {
    logger.error('Failed loading knowledge_videos in loadEligibleCatalog', {
      error: vidRes.error.message,
    });
    throw new Error(vidRes.error.message);
  }

  const libraries = libRes.data;
  const videos = vidRes.data;
  const videosById = new Map<string, EligibleVideoRow>(videos.map((v) => [v.id, v]));

  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>();
  const videoIds = videos.map((v) => v.id);

  // Batch IN queries cleanly in chunks of 100 and page safely under PostgREST limits
  for (let i = 0; i < videoIds.length; i += 100) {
    const chunk = videoIds.slice(i, i + 100);
    const { data: linkRows, error: linkErr } = await fetchAllRowsSafely<EligibleVideoLibraryLinkRow>(() =>
      supabaseAdmin
        .from('knowledge_video_libraries')
        .select(
          'video_id, library_id, teaching_scope, assignment_source, is_locked_by_editor, editorial_rank, is_recommended_start, timestamps_json'
        )
        .in('video_id', chunk)
        .order('video_id', { ascending: true })
        .order('library_id', { ascending: true })
    );

    if (linkErr) {
      logger.error('Failed loading knowledge_video_libraries chunk in loadEligibleCatalog', {
        error: linkErr.message,
      });
      throw new Error(linkErr.message);
    }

    for (const row of linkRows) {
      const arr = linksByLibraryId.get(row.library_id) || [];
      arr.push(row);
      linksByLibraryId.set(row.library_id, arr);
    }
  }

  return { libraries, videosById, linksByLibraryId };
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
      resolveOwnedProfile(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserPreferredLanguage(supabaseAdmin, req.appUser.id),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    if (profileLookup.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const profiles: KnowledgeSeekerProfileSummary[] = profileLookup.allProfiles.map((p) => {
      const compiled = resolveProfileCompiledChart(p);
      const facts = extractVedicChartFacts(compiled);
      return buildProfileSummary(p, facts);
    });

    res.json({
      profiles,
      activeProfileId: profileLookup.profile?.id || null,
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

  try {
    const [profileLookup, discoveryCfg, collections] = await Promise.all([
      resolveOwnedProfile(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    if (profileLookup.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const catalog = await loadEligibleCatalog(supabaseAdmin, discoveryCfg.publicationMode);
    const compiled = resolveProfileCompiledChart(profileLookup.profile);
    const facts = extractVedicChartFacts(compiled);
    const profileSummary = profileLookup.profile
      ? buildProfileSummary(profileLookup.profile, facts)
      : null;

    const matchedLibraries = matchLibrariesToChartFacts(catalog.libraries, facts, 'vedic');

    const assembled = assembleDiscoveryView({
      matchedLibraries,
      allActiveLibraries: catalog.libraries,
      videosById: catalog.videosById,
      linksByLibraryId: catalog.linksByLibraryId,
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
    });

    res.json({
      profile: profileSummary,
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
      resolveOwnedProfile(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    if (profileLookup.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const catalog = await loadEligibleCatalog(supabaseAdmin, discoveryCfg.publicationMode);
    const targetLib = catalog.libraries.find((l) => l.slug === slug);
    if (!targetLib) {
      res.status(404).json({ error: 'Knowledge library not found' });
      return;
    }

    const compiled = resolveProfileCompiledChart(profileLookup.profile);
    const facts = extractVedicChartFacts(compiled);
    const profileSummary = profileLookup.profile
      ? buildProfileSummary(profileLookup.profile, facts)
      : null;

    const isAstrologyCollection = normalizeCollectionScope(targetLib) === 'astrology';
    const matchedLibraries = isAstrologyCollection
      ? []
      : matchLibrariesToChartFacts([targetLib], facts, 'vedic');
    const matched = matchedLibraries[0] || {
      library: targetLib,
      tier: 3 as const,
      relevanceScore: isAstrologyCollection ? 50 : 20,
      chartFactLabel: isAstrologyCollection
        ? targetLib.cover_accent?.trim() || targetLib.theme_group?.trim() || 'Curated Astrology Collection'
        : null,
      myChartCategories: isAstrologyCollection ? [] : ['learn' as const],
    };

    const assembled = assembleDiscoveryView({
      matchedLibraries: [matched],
      allActiveLibraries: catalog.libraries,
      videosById: catalog.videosById,
      linksByLibraryId: catalog.linksByLibraryId,
      watchLaterSet: collections.watchLaterSet,
      favouriteSet: collections.favouriteSet,
      watchedSet: collections.watchedSet,
      lens: isAstrologyCollection ? 'astrology' : 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: targetLib.slug,
      searchQuery: '',
      seed: 'library-detail',
      limitPerLibrarySection: 200,
    });

    const fallbackFoundational =
      !assembled.librarySections[0] && !isAstrologyCollection
        ? resolveFoundationalVideosForLibrary({
            targetLibrary: targetLib,
            allActiveLibraries: catalog.libraries,
            videosById: catalog.videosById,
            linksByLibraryId: catalog.linksByLibraryId,
            watchLaterSet: collections.watchLaterSet,
            favouriteSet: collections.favouriteSet,
            watchedSet: collections.watchedSet,
            excludeVideoIds: new Set<string>(),
            maxCount: 5,
          })
        : [];

    const section = assembled.librarySections[0] || {
      libraryId: targetLib.id,
      slug: targetLib.slug,
      title: targetLib.title,
      subtitle: targetLib.subtitle,
      category: targetLib.category,
      lifeAreas: targetLib.life_areas,
      tier: matched.tier,
      chartFactLabel: matched.chartFactLabel,
      searchKeywords: targetLib.search_keywords,
      totalVideos: 0,
      videos: [],
      collectionScope: normalizeCollectionScope(targetLib),
      ...(isAstrologyCollection
        ? {
            themeGroup: targetLib.theme_group?.trim() || 'General Astrology',
            coverAccent: targetLib.cover_accent?.trim() || '',
          }
        : {}),
      ...(fallbackFoundational.length > 0 ? { foundationalVideos: fallbackFoundational } : {}),
    };

    res.json({
      profile: profileSummary,
      publicationMode: discoveryCfg.publicationMode,
      library: section,
    });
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
      resolveOwnedProfile(supabaseAdmin, req.appUser.id, requestedProfileId),
      getKnowledgeDiscoveryConfig(),
      loadUserPreferredLanguage(supabaseAdmin, req.appUser.id),
      loadUserCollectionSets(supabaseAdmin, req.appUser.id),
    ]);

    if (profileLookup.status === 'forbidden') {
      res.status(403).json({ error: 'PROFILE_FORBIDDEN' });
      return;
    }

    const allowedStatuses = allowedPublicationStatusesForMode(discoveryCfg.publicationMode);
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(videoIdParam);

    const { data: videoRow, error: vidErr } = await supabaseAdmin
      .from('knowledge_videos')
      .select(
        `${ELIGIBLE_VIDEO_COLS}, embeddable, yt_availability, is_short, is_horoscope_or_ephemeral, classification_evidence_json`
      )
      .eq(isUuid ? 'id' : 'youtube_video_id', videoIdParam)
      .maybeSingle();

    if (vidErr || !videoRow) {
      res.status(404).json({ error: 'Video not found' });
      return;
    }

    const typedVideo = videoRow as EligibleVideoRow & {
      embeddable: boolean;
      yt_availability: string;
      is_short: boolean;
      is_horoscope_or_ephemeral: boolean;
    };

    const isEligibleForSeekers =
      typedVideo.embeddable &&
      typedVideo.yt_availability === 'ok' &&
      !typedVideo.is_short &&
      !typedVideo.is_horoscope_or_ephemeral &&
      allowedStatuses.includes(typedVideo.publication_status);

    // Only admins can inspect non-eligible videos via direct link
    if (!isEligibleForSeekers && !req.appUser.is_admin) {
      res.status(404).json({ error: 'Video not available' });
      return;
    }

    const { data: linkRows } = await supabaseAdmin
      .from('knowledge_video_libraries')
      .select(
        'video_id, library_id, teaching_scope, assignment_source, is_locked_by_editor, editorial_rank, is_recommended_start, timestamps_json'
      )
      .eq('video_id', typedVideo.id);

    const typedLinks = (linkRows || []) as EligibleVideoLibraryLinkRow[];
    const linkedLibIds = typedLinks.map((l) => l.library_id);

    const { data: libRows } =
      linkedLibIds.length > 0
        ? await fetchLibrariesWith034Fallback((cols) =>
            supabaseAdmin
              .from('knowledge_libraries')
              .select(cols)
              .in('id', linkedLibIds)
          )
        : { data: [] as KnowledgeLibraryRecord[] };

    const linkedLibraries: KnowledgeLibraryRecord[] = libRows;
    const compiled = resolveProfileCompiledChart(profileLookup.profile);
    const facts = extractVedicChartFacts(compiled);
    const profileSummary = profileLookup.profile
      ? buildProfileSummary(profileLookup.profile, facts)
      : null;

    const matchedLinked = matchLibrariesToChartFacts(linkedLibraries, facts, 'vedic');
    const matchedById = new Map(matchedLinked.map((m) => [m.library.id, m]));

    const chartApplicationFacts: KnowledgeChartApplicationFact[] = [];
    for (const m of matchedLinked) {
      if (m.chartFactLabel) {
        chartApplicationFacts.push({
          title: m.library.title,
          detail: m.chartFactLabel,
          librarySlug: m.library.slug,
          libraryTitle: m.library.title,
          tier: m.tier,
        });
      }
    }

    // Also resolve parent libraries + top related libraries
    const parentSlugs = Array.from(
      new Set(linkedLibraries.map((l) => l.parent_slug).filter(Boolean) as string[])
    );
    let parentLibraries: KnowledgeLibraryRecord[] = [];
    if (parentSlugs.length > 0) {
      const { data: pRows } = await fetchLibrariesWith034Fallback((cols) =>
        supabaseAdmin
          .from('knowledge_libraries')
          .select(cols)
          .in('slug', parentSlugs)
          .eq('is_active', true)
      );
      parentLibraries = pRows;
    }

    const combinedRelatedMap = new Map<string, KnowledgeLibraryRecord>();
    for (const l of [...linkedLibraries, ...parentLibraries]) {
      if (l.is_active && l.tradition !== 'western') {
        combinedRelatedMap.set(l.id, l);
      }
    }

    // Count eligible videos per related library
    const relatedIds = Array.from(combinedRelatedMap.keys());
    const countMap = new Map<string, number>();
    if (relatedIds.length > 0) {
      const { data: relCountRows } = await supabaseAdmin
        .from('knowledge_video_libraries')
        .select('library_id, knowledge_videos!inner(publication_status, embeddable, yt_availability, is_short, is_horoscope_or_ephemeral)')
        .in('library_id', relatedIds);

      for (const row of (relCountRows || []) as Array<{
        library_id: string;
        knowledge_videos?: {
          publication_status?: KnowledgePublicationStatus;
          embeddable?: boolean;
          yt_availability?: string;
          is_short?: boolean;
          is_horoscope_or_ephemeral?: boolean;
        };
      }>) {
        const kv = row.knowledge_videos;
        if (
          kv &&
          kv.embeddable &&
          kv.yt_availability === 'ok' &&
          !kv.is_short &&
          !kv.is_horoscope_or_ephemeral &&
          kv.publication_status &&
          allowedStatuses.includes(kv.publication_status)
        ) {
          countMap.set(row.library_id, (countMap.get(row.library_id) || 0) + 1);
        }
      }
    }

    const relatedLibraries = Array.from(combinedRelatedMap.values())
      .map((l) => ({
        libraryId: l.id,
        slug: l.slug,
        title: l.title,
        subtitle: l.subtitle,
        category: l.category,
        chartFactLabel: matchedById.get(l.id)?.chartFactLabel || null,
        videoCount: countMap.get(l.id) || 0,
      }))
      .filter((r) => r.videoCount > 0 || linkedLibIds.includes(r.libraryId));

    const firstTimestamps =
      typedLinks.find((l) => Array.isArray(l.timestamps_json) && l.timestamps_json.length > 0)
        ?.timestamps_json || [];

    const payload: KnowledgeSeekerWatchResponse = {
      profile: profileSummary,
      publicationMode: discoveryCfg.publicationMode,
      preferredVideoLanguage,
      video: {
        id: typedVideo.id,
        youtubeVideoId: typedVideo.youtube_video_id,
        title: typedVideo.title,
        thumbnailUrl:
          typedVideo.thumbnail_url ||
          (typedVideo.youtube_video_id
            ? `https://i.ytimg.com/vi/${encodeURIComponent(typedVideo.youtube_video_id)}/hqdefault.jpg`
            : ''),
        durationSec: typedVideo.duration_sec,
        channelTitle: typedVideo.channel_title,
        publishedAt: typedVideo.published_at,
        youtubeWatchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(typedVideo.youtube_video_id)}`,
        publicationStatus: typedVideo.publication_status,
        timestamps: firstTimestamps,
        isWatchLater: collections.watchLaterSet.has(typedVideo.id),
        isFavourite: collections.favouriteSet.has(typedVideo.id),
        isWatched: collections.watchedSet.has(typedVideo.id),
      },
      chartApplicationFacts,
      relatedLibraries,
    };

    // Strict admin-only inspection metadata
    if (req.appUser.is_admin === true) {
      const libLookup = new Map<string, KnowledgeLibraryRecord>(
        linkedLibraries.map((l) => [l.id, l])
      );
      const adminInspection: KnowledgeAdminVideoInspection = {
        videoId: typedVideo.id,
        publicationStatus: typedVideo.publication_status,
        classificationStatus:
          (typedVideo.classification_status as KnowledgeAdminVideoInspection['classificationStatus']) ||
          'unmatched',
        classificationEvidence:
          (typedVideo.classification_evidence_json as KnowledgeAdminVideoInspection['classificationEvidence']) ||
          {},
        editorialManualLock: Boolean(typedVideo.editorial_manual_lock),
        linkedLibraries: typedLinks
          .map((lnk) => {
            const lib = libLookup.get(lnk.library_id);
            if (!lib) return null;
            return {
              libraryId: lib.id,
              slug: lib.slug,
              title: lib.title,
              category: lib.category,
              assignmentSource:
                (lnk.assignment_source as KnowledgeAdminVideoInspection['linkedLibraries'][number]['assignmentSource']) ||
                'deterministic',
              isLockedByEditor: Boolean(lnk.is_locked_by_editor),
              isRecommendedStart: Boolean(lnk.is_recommended_start),
              editorialRank: lnk.editorial_rank,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null),
      };
      payload.adminInspection = adminInspection;
    }

    res.json(payload);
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
