import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '../lib/logger';
import { classifyVideoDeterministic } from './knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from './knowledgeTaxonomy';
import {
  allowedPublicationStatusesForMode,
  assembleDiscoveryView,
  matchLibrariesToChartFacts,
  normalizeCollectionScope,
  resolveFoundationalVideosForLibrary,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
  type ExtractedVedicChartFacts,
} from './knowledgeProfileMatcher';
import type {
  KnowledgeAdminVideoInspection,
  KnowledgeChartApplicationFact,
  KnowledgeLibraryRecord,
  KnowledgePublicationMode,
  KnowledgePublicationStatus,
  KnowledgeSeekerLibraryDetailResponse,
  KnowledgeSeekerProfileSummary,
  KnowledgeSeekerWatchResponse,
} from '../../lib/knowledgeTypes';

export const KNOWLEDGE_LIBRARY_COLS =
  'id, slug, title, subtitle, category, tradition, collection_scope, theme_group, cover_accent, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at';

export const KNOWLEDGE_LIBRARY_BASE_COLS =
  'id, slug, title, subtitle, category, tradition, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at';

export const ELIGIBLE_VIDEO_COLS =
  'id, youtube_video_id, title, thumbnail_url, duration_sec, channel_id, channel_title, published_at, publication_status, classification_status, editorial_manual_lock, created_at, updated_at';

const VIDEO_LINK_COLS =
  'video_id, library_id, teaching_scope, assignment_source, is_locked_by_editor, editorial_rank, is_recommended_start, timestamps_json';

export function isMissing034ColumnError(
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

export function normalize034LibraryRow(row: any): KnowledgeLibraryRecord {
  return {
    ...row,
    collection_scope: row?.collection_scope === 'astrology' ? 'astrology' : 'placement',
    theme_group: typeof row?.theme_group === 'string' ? row.theme_group : '',
    cover_accent: typeof row?.cover_accent === 'string' ? row.cover_accent : '',
  } as KnowledgeLibraryRecord;
}

export async function fetchAllRowsSafely<T>(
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

export async function fetchLibrariesWith034Fallback(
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

const SLUG_TOKEN_RE = /\b(?:vedic|western)-[a-z0-9-]+\b/g;

export function extractEvidenceLibrarySlugs(evidence: unknown): string[] {
  if (!evidence || typeof evidence !== 'object') return [];
  const obj = evidence as Record<string, unknown>;
  const out = new Set<string>();
  const explanation = typeof obj.explanation === 'string' ? obj.explanation : '';
  if (explanation) {
    const matches = explanation.match(SLUG_TOKEN_RE) || [];
    for (const m of matches) {
      out.add(m.trim());
    }
  }
  if (typeof obj.playlistSlug === 'string' && obj.playlistSlug.trim()) {
    out.add(obj.playlistSlug.trim());
  }
  return Array.from(out);
}

function buildSyntheticPlacementLibraryRecord(
  def: ReturnType<typeof buildMasterAstrologicalTaxonomy>[number]
): KnowledgeLibraryRecord {
  const nowIso = new Date().toISOString();
  return {
    id: `taxonomy:${def.slug}`,
    slug: def.slug,
    title: def.title,
    subtitle: def.subtitle,
    category: def.category,
    tradition: def.tradition,
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: def.life_areas,
    match_spec_json: def.match_spec_json,
    aliases: def.aliases,
    search_keywords: def.search_keywords,
    parent_slug: def.parent_slug,
    sort_order: def.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  };
}

interface UnlinkedVideoTextRow {
  id: string;
  youtube_video_id: string;
  title: string;
  description_excerpt?: string | null;
  tags_excerpt?: string[] | null;
  duration_sec?: number | null;
  language?: string | null;
  classification_evidence_json?: Record<string, unknown> | null;
}

export interface EligibleCatalogDiagnostics {
  totalActiveLibraries: number;
  placementLibraries: number;
  eligibleVideosCount: number;
  unlinkedClassifiedCount: number;
  selfHealedVideoCount: number;
}

export async function loadEligibleCatalog(
  supabaseAdmin: SupabaseClient,
  publicationMode: KnowledgePublicationMode
): Promise<{
  libraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
  diagnostics: EligibleCatalogDiagnostics;
}> {
  const allowedStatuses = allowedPublicationStatusesForMode(publicationMode);

  const [libRes, vidRes, linkRes] = await Promise.all([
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
    fetchAllRowsSafely<EligibleVideoLibraryLinkRow>(() =>
      supabaseAdmin
        .from('knowledge_video_libraries')
        .select(VIDEO_LINK_COLS)
        .order('video_id', { ascending: true })
        .order('library_id', { ascending: true })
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
  if (linkRes.error) {
    logger.error('Failed loading knowledge_video_libraries in loadEligibleCatalog', {
      error: linkRes.error.message,
    });
    throw new Error(linkRes.error.message);
  }

  const libraries: KnowledgeLibraryRecord[] = [...libRes.data];
  const videos = vidRes.data;
  const videosById = new Map<string, EligibleVideoRow>(videos.map((v) => [v.id, v]));
  const libById = new Map<string, KnowledgeLibraryRecord>(libraries.map((l) => [l.id, l]));

  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>();
  const linkedVideoIds = new Set<string>();

  for (const row of linkRes.data) {
    if (!videosById.has(row.video_id)) continue;
    const arr = linksByLibraryId.get(row.library_id) || [];
    arr.push(row);
    linksByLibraryId.set(row.library_id, arr);
    if (libById.has(row.library_id)) {
      linkedVideoIds.add(row.video_id);
    }
  }

  const unlinkedEligibleVideos = videos.filter(
    (v) =>
      !linkedVideoIds.has(v.id) &&
      (v.publication_status === 'classified' || v.publication_status === 'approved')
  );

  let selfHealedVideoCount = 0;

  if (unlinkedEligibleVideos.length > 0) {
    // Supplement in-memory taxonomy descriptors for any missing system placement slugs
    const libBySlug = new Map<string, KnowledgeLibraryRecord>(
      libraries.map((l) => [l.slug, l])
    );
    for (const def of buildMasterAstrologicalTaxonomy()) {
      if (def.tradition === 'western') continue;
      if (!libBySlug.has(def.slug)) {
        const synthetic = buildSyntheticPlacementLibraryRecord(def);
        libraries.push(synthetic);
        libBySlug.set(synthetic.slug, synthetic);
        libById.set(synthetic.id, synthetic);
      }
    }

    const unlinkedIdSet = new Set(unlinkedEligibleVideos.map((v) => v.id));
    let detailRows: UnlinkedVideoTextRow[] = [];

    if (unlinkedEligibleVideos.length > 400) {
      const detailRes = await fetchAllRowsSafely<UnlinkedVideoTextRow>(() =>
        supabaseAdmin
          .from('knowledge_videos')
          .select(
            'id, youtube_video_id, title, description_excerpt, tags_excerpt, duration_sec, language, classification_evidence_json'
          )
          .eq('embeddable', true)
          .eq('yt_availability', 'ok')
          .eq('is_short', false)
          .eq('is_horoscope_or_ephemeral', false)
          .in('publication_status', allowedStatuses)
          .order('id', { ascending: true })
      );
      if (!detailRes.error) {
        detailRows = detailRes.data.filter((r) => unlinkedIdSet.has(r.id));
      }
    } else {
      const ids = Array.from(unlinkedIdSet);
      for (let i = 0; i < ids.length; i += 200) {
        const chunk = ids.slice(i, i + 200);
        const { data: chunkRows } = await supabaseAdmin
          .from('knowledge_videos')
          .select(
            'id, youtube_video_id, title, description_excerpt, tags_excerpt, duration_sec, language, classification_evidence_json'
          )
          .in('id', chunk);
        if (Array.isArray(chunkRows)) {
          detailRows.push(...(chunkRows as UnlinkedVideoTextRow[]));
        }
      }
    }

    for (const raw of detailRows) {
      const classified = classifyVideoDeterministic({
        youtube_video_id: raw.youtube_video_id,
        title: raw.title,
        description_excerpt: raw.description_excerpt || '',
        tags_excerpt: Array.isArray(raw.tags_excerpt) ? raw.tags_excerpt : [],
        duration_sec: raw.duration_sec ?? null,
        language: raw.language || 'en',
      });

      const resolvedMatches = new Map<string, { teachingScope: string; assignmentSource: string }>();
      for (const m of classified.libraryMatches) {
        if (!resolvedMatches.has(m.librarySlug)) {
          resolvedMatches.set(m.librarySlug, {
            teachingScope: m.teachingScope,
            assignmentSource: m.assignmentSource,
          });
        }
      }
      for (const evSlug of extractEvidenceLibrarySlugs(raw.classification_evidence_json)) {
        if (!resolvedMatches.has(evSlug)) {
          resolvedMatches.set(evSlug, {
            teachingScope: 'direct',
            assignmentSource: 'deterministic',
          });
        }
      }

      let addedForVideo = false;
      for (const [slug, meta] of resolvedMatches.entries()) {
        const lib = libBySlug.get(slug);
        if (!lib || !lib.is_active || lib.tradition === 'western') continue;

        const arr = linksByLibraryId.get(lib.id) || [];
        if (!arr.some((existing) => existing.video_id === raw.id)) {
          arr.push({
            video_id: raw.id,
            library_id: lib.id,
            teaching_scope: meta.teachingScope,
            assignment_source: meta.assignmentSource,
            is_locked_by_editor: false,
            editorial_rank: 100,
            is_recommended_start: false,
            timestamps_json: [],
          });
          linksByLibraryId.set(lib.id, arr);
          addedForVideo = true;
        }
      }

      if (addedForVideo) {
        selfHealedVideoCount += 1;
      }
    }

    if (selfHealedVideoCount > 0) {
      logger.warn('Synthesized runtime library associations for unlinked classified videos', {
        unlinkedCount: unlinkedEligibleVideos.length,
        selfHealedVideoCount,
      });
    }
  }

  return {
    libraries,
    videosById,
    linksByLibraryId,
    diagnostics: {
      totalActiveLibraries: libraries.length,
      placementLibraries: libraries.filter((l) => normalizeCollectionScope(l) === 'placement').length,
      eligibleVideosCount: videos.length,
      unlinkedClassifiedCount: unlinkedEligibleVideos.length,
      selfHealedVideoCount,
    },
  };
}

export async function buildLibraryDetailResponse(params: {
  supabaseAdmin: SupabaseClient;
  publicationMode: KnowledgePublicationMode;
  slug: string;
  facts: ExtractedVedicChartFacts;
  profileSummary: KnowledgeSeekerProfileSummary | null;
  watchLaterSet: Set<string>;
  favouriteSet: Set<string>;
  watchedSet: Set<string>;
}): Promise<KnowledgeSeekerLibraryDetailResponse | null> {
  const catalog = await loadEligibleCatalog(params.supabaseAdmin, params.publicationMode);
  const targetLib = catalog.libraries.find((l) => l.slug === params.slug);
  if (!targetLib) {
    return null;
  }

  const isAstrologyCollection = normalizeCollectionScope(targetLib) === 'astrology';
  const matchedLibraries = isAstrologyCollection
    ? []
    : matchLibrariesToChartFacts([targetLib], params.facts, 'vedic');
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
    watchLaterSet: params.watchLaterSet,
    favouriteSet: params.favouriteSet,
    watchedSet: params.watchedSet,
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
          watchLaterSet: params.watchLaterSet,
          favouriteSet: params.favouriteSet,
          watchedSet: params.watchedSet,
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

  return {
    profile: params.profileSummary,
    publicationMode: params.publicationMode,
    library: section,
  };
}

export async function buildWatchDetailResponse(params: {
  supabaseAdmin: SupabaseClient;
  publicationMode: KnowledgePublicationMode;
  videoIdParam: string;
  facts: ExtractedVedicChartFacts;
  profileSummary: KnowledgeSeekerProfileSummary | null;
  preferredVideoLanguage: string;
  watchLaterSet: Set<string>;
  favouriteSet: Set<string>;
  watchedSet: Set<string>;
  isAdmin: boolean;
}): Promise<{ status: 200; payload: KnowledgeSeekerWatchResponse } | { status: 404; error: string }> {
  const allowedStatuses = allowedPublicationStatusesForMode(params.publicationMode);
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.videoIdParam);

  const { data: videoRow, error: vidErr } = await params.supabaseAdmin
    .from('knowledge_videos')
    .select(
      `${ELIGIBLE_VIDEO_COLS}, embeddable, yt_availability, is_short, is_horoscope_or_ephemeral, classification_evidence_json, description_excerpt, tags_excerpt`
    )
    .eq(isUuid ? 'id' : 'youtube_video_id', params.videoIdParam)
    .maybeSingle();

  if (vidErr || !videoRow) {
    return { status: 404, error: 'Video not found' };
  }

  const typedVideo = videoRow as EligibleVideoRow & {
    embeddable: boolean;
    yt_availability: string;
    is_short: boolean;
    is_horoscope_or_ephemeral: boolean;
    description_excerpt?: string | null;
    tags_excerpt?: string[] | null;
  };

  const isEligibleForSeekers =
    typedVideo.embeddable &&
    typedVideo.yt_availability === 'ok' &&
    !typedVideo.is_short &&
    !typedVideo.is_horoscope_or_ephemeral &&
    allowedStatuses.includes(typedVideo.publication_status);

  if (!isEligibleForSeekers && !params.isAdmin) {
    return { status: 404, error: 'Video not available' };
  }

  const { data: linkRows } = await params.supabaseAdmin
    .from('knowledge_video_libraries')
    .select(VIDEO_LINK_COLS)
    .eq('video_id', typedVideo.id);

  let typedLinks = (linkRows || []) as EligibleVideoLibraryLinkRow[];
  const linkedLibIds = typedLinks.map((l) => l.library_id);

  let linkedLibraries: KnowledgeLibraryRecord[] = [];
  if (linkedLibIds.length > 0) {
    const { data: libRows } = await fetchLibrariesWith034Fallback((cols) =>
      params.supabaseAdmin.from('knowledge_libraries').select(cols).in('id', linkedLibIds)
    );
    linkedLibraries = libRows;
  }

  // Self-healing runtime fallback for unlinked classified/approved videos
  if (
    typedLinks.length === 0 &&
    (typedVideo.publication_status === 'classified' || typedVideo.publication_status === 'approved')
  ) {
    const classified = classifyVideoDeterministic({
      youtube_video_id: typedVideo.youtube_video_id,
      title: typedVideo.title,
      description_excerpt: typedVideo.description_excerpt || '',
      tags_excerpt: Array.isArray(typedVideo.tags_excerpt) ? typedVideo.tags_excerpt : [],
      duration_sec: typedVideo.duration_sec,
      language: 'en',
    });
    const fallbackSlugs = Array.from(
      new Set([
        ...classified.libraryMatches.map((m) => m.librarySlug),
        ...extractEvidenceLibrarySlugs(typedVideo.classification_evidence_json),
      ])
    );

    if (fallbackSlugs.length > 0) {
      const { data: dbMatchedLibs } = await fetchLibrariesWith034Fallback((cols) =>
        params.supabaseAdmin
          .from('knowledge_libraries')
          .select(cols)
          .in('slug', fallbackSlugs)
          .eq('is_active', true)
      );
      const dbBySlug = new Map(dbMatchedLibs.map((l) => [l.slug, l]));
      const taxDefs = new Map(
        buildMasterAstrologicalTaxonomy().map((d) => [d.slug, d])
      );

      for (const slug of fallbackSlugs) {
        let lib = dbBySlug.get(slug);
        if (!lib) {
          const def = taxDefs.get(slug);
          if (def && def.tradition !== 'western') {
            lib = buildSyntheticPlacementLibraryRecord(def);
          }
        }
        if (lib && lib.is_active && lib.tradition !== 'western') {
          linkedLibraries.push(lib);
          typedLinks.push({
            video_id: typedVideo.id,
            library_id: lib.id,
            teaching_scope: 'direct',
            assignment_source: 'deterministic',
            is_locked_by_editor: false,
            editorial_rank: 100,
            is_recommended_start: false,
            timestamps_json: [],
          });
        }
      }
    }
  }

  const matchedLinked = matchLibrariesToChartFacts(linkedLibraries, params.facts, 'vedic');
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

  const parentSlugs = Array.from(
    new Set(linkedLibraries.map((l) => l.parent_slug).filter(Boolean) as string[])
  );
  let parentLibraries: KnowledgeLibraryRecord[] = [];
  if (parentSlugs.length > 0) {
    const { data: pRows } = await fetchLibrariesWith034Fallback((cols) =>
      params.supabaseAdmin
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

  // Skip DB count lookup for synthetic taxonomy IDs (`taxonomy:...`)
  const realRelatedIds = Array.from(combinedRelatedMap.keys()).filter(
    (id) => !id.startsWith('taxonomy:')
  );
  const countMap = new Map<string, number>();
  if (realRelatedIds.length > 0) {
    const { data: relCountRows } = await params.supabaseAdmin
      .from('knowledge_video_libraries')
      .select(
        'library_id, knowledge_videos!inner(publication_status, embeddable, yt_availability, is_short, is_horoscope_or_ephemeral)'
      )
      .in('library_id', realRelatedIds);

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

  const currentLinkedIds = new Set(linkedLibraries.map((l) => l.id));
  const relatedLibraries = Array.from(combinedRelatedMap.values())
    .map((l) => ({
      libraryId: l.id,
      slug: l.slug,
      title: l.title,
      subtitle: l.subtitle,
      category: l.category,
      chartFactLabel: matchedById.get(l.id)?.chartFactLabel || null,
      videoCount: countMap.get(l.id) || (currentLinkedIds.has(l.id) ? 1 : 0),
    }))
    .filter((r) => r.videoCount > 0 || currentLinkedIds.has(r.libraryId));

  const firstTimestamps =
    typedLinks.find((l) => Array.isArray(l.timestamps_json) && l.timestamps_json.length > 0)
      ?.timestamps_json || [];

  const payload: KnowledgeSeekerWatchResponse = {
    profile: params.profileSummary,
    publicationMode: params.publicationMode,
    preferredVideoLanguage: params.preferredVideoLanguage,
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
      isWatchLater: params.watchLaterSet.has(typedVideo.id),
      isFavourite: params.favouriteSet.has(typedVideo.id),
      isWatched: params.watchedSet.has(typedVideo.id),
    },
    chartApplicationFacts,
    relatedLibraries,
  };

  if (params.isAdmin) {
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

  return { status: 200, payload };
}
