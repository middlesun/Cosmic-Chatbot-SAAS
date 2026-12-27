import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '../lib/logger';
import { classifyVideoDeterministic } from './knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from './knowledgeTaxonomy';
import {
  allowedPublicationStatusesForMode,
  assembleDiscoveryView,
  buildDiscoverPlanetProfiles,
  computeTargetLibrarySlugsFromFacts,
  doesVideoSatisfyChart,
  explainVideoSatisfyChart,
  isEnglishCatalogVideo,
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
  KnowledgeDiscoveryLens,
  KnowledgeLibraryRecord,
  KnowledgePublicationMode,
  KnowledgePublicationStatus,
  KnowledgeSeekerLibraryDetailResponse,
  KnowledgeSeekerProfileSummary,
  KnowledgeSeekerVideoCard,
  KnowledgeSeekerWatchResponse,
} from '../../lib/knowledgeTypes';
import {
  COSMIC_GENERIC_LIBRARY_CATEGORIES,
  isGenericCosmicEducationalLibrary,
  resolveCosmicLibraryHierarchy,
  resolveSupportingFoundationSlugs,
  slugifyKnowledgeThemeGroupKey,
} from '../../lib/knowledgeTypes';

export const KNOWLEDGE_LIBRARY_COLS =
  'id, slug, title, subtitle, category, tradition, collection_scope, theme_group, cover_accent, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at';

export const KNOWLEDGE_LIBRARY_BASE_COLS =
  'id, slug, title, subtitle, category, tradition, life_areas, match_spec_json, aliases, search_keywords, parent_slug, sort_order, is_system_generated, is_active, editorial_notes, created_at, updated_at';

// Base 032 column list preserved for callers that append extra flags (e.g. /collections)
export const ELIGIBLE_VIDEO_COLS =
  'id, youtube_video_id, title, thumbnail_url, duration_sec, language, channel_id, channel_title, published_at, publication_status, classification_status, editorial_manual_lock, created_at, updated_at';

export const ELIGIBLE_VIDEO_COLS_032 =
  'id, youtube_video_id, title, thumbnail_url, duration_sec, language, channel_id, channel_title, published_at, publication_status, classification_status, editorial_manual_lock, is_short, is_horoscope_or_ephemeral, created_at, updated_at';

export const ELIGIBLE_VIDEO_COLS_035 =
  'id, youtube_video_id, title, thumbnail_url, duration_sec, language, channel_id, channel_title, published_at, publication_status, classification_status, editorial_manual_lock, is_short, is_horoscope_or_ephemeral, applicability_json, content_channel, transit_meta_json, created_at, updated_at';

const VIDEO_LINK_COLS =
  'video_id, library_id, teaching_scope, condition_json, assignment_source, is_locked_by_editor, editorial_rank, is_recommended_start, timestamps_json';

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

export function isMissing035ColumnError(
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

export function normalize034LibraryRow(row: any): KnowledgeLibraryRecord {
  return {
    ...row,
    collection_scope: row?.collection_scope === 'astrology' ? 'astrology' : 'placement',
    theme_group: typeof row?.theme_group === 'string' ? row.theme_group : '',
    cover_accent: typeof row?.cover_accent === 'string' ? row.cover_accent : '',
  } as KnowledgeLibraryRecord;
}

export function normalize035VideoRow(row: any): EligibleVideoRow {
  return {
    ...row,
    language:
      typeof row?.language === 'string' && row.language.trim()
        ? row.language.trim().toLowerCase()
        : null,
    applicability_json: row?.applicability_json ?? null,
    content_channel: row?.content_channel ?? null,
    transit_meta_json: row?.transit_meta_json ?? null,
    is_short: Boolean(row?.is_short),
    is_horoscope_or_ephemeral: Boolean(row?.is_horoscope_or_ephemeral),
  } as EligibleVideoRow;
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

const missing035VideoColsClients = new WeakSet<object>();

async function fetchVideosWith035Fallback(
  buildQuery: (cols: string) => any,
  supabaseClient?: SupabaseClient
): Promise<{ data: EligibleVideoRow[]; error: { message: string; code?: string } | null }> {
  const skip035 = Boolean(supabaseClient && missing035VideoColsClients.has(supabaseClient as unknown as object));
  if (skip035) {
    const preFallback = await fetchAllRowsSafely<EligibleVideoRow>(() =>
      buildQuery(ELIGIBLE_VIDEO_COLS_032)
    );
    if (preFallback.error) return preFallback;
    return { data: preFallback.data.map(normalize035VideoRow), error: null };
  }
  const primary = await fetchAllRowsSafely<EligibleVideoRow>(() => buildQuery(ELIGIBLE_VIDEO_COLS_035));
  if (!primary.error) {
    return { data: primary.data.map(normalize035VideoRow), error: null };
  }
  if (!isMissing035ColumnError(primary.error)) {
    return primary;
  }
  if (supabaseClient) {
    missing035VideoColsClients.add(supabaseClient as unknown as object);
  }
  logger.warn('Knowledge videos missing migration 035 columns; falling back to 032 schema', {
    error: primary.error.message,
  });
  const fallback = await fetchAllRowsSafely<EligibleVideoRow>(() =>
    buildQuery(ELIGIBLE_VIDEO_COLS_032)
  );
  if (fallback.error) return fallback;
  return { data: fallback.data.map(normalize035VideoRow), error: null };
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

export interface TargetedCatalogResult {
  libraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
  cacheHit: boolean;
}

// =========================================================================
// BOUNDED PER-CLIENT TARGETED CATALOG TTL CACHE (ZERO FULL-CATALOG SCANS)
// Keyed per SupabaseClient instance so isolated test mocks never bleed,
// while production singleton reuses warm entries (<1 ms) until Admin invalidates.
// =========================================================================
const TARGETED_CACHE_TTL_MS = 45_000;
const TARGETED_CACHE_MAX_ENTRIES = 60;
let catalogCacheGeneration = 1;

interface TargetedCacheEntry {
  generation: number;
  expiresAt: number;
  libraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
}

const targetedCatalogCacheByClient = new WeakMap<
  object,
  Map<string, TargetedCacheEntry>
>();

export function invalidateKnowledgeCatalogCache(): void {
  catalogCacheGeneration += 1;
}

// =========================================================================
// BOUNDED PER-CLIENT RANKED-FEED SLICE CACHE (INSTANT "LOAD MORE" PAGINATION)
// Stores the sorted/interleaved feed card list keyed by catalogCacheGeneration
// and profile/lens/search/seed so page>1 (`feedOnly=1`) avoids re-running
// catalog RPC, matchLibrariesToChartFacts(), and UI groupings.
// Fresh user bookmark states are overlaid onto only the requested page slice.
// =========================================================================
const RANKED_FEED_CACHE_TTL_MS = 60_000;
const RANKED_FEED_CACHE_MAX_ENTRIES = 64;

interface RankedFeedCacheEntry {
  generation: number;
  expiresAt: number;
  profileSummary: KnowledgeSeekerProfileSummary | null;
  totalFeedVideos: number;
  allFeedVideos: KnowledgeSeekerVideoCard[];
}

const rankedFeedCacheByClient = new WeakMap<
  object,
  Map<string, RankedFeedCacheEntry>
>();

export function getCachedRankedFeedSlice(
  supabaseAdmin: SupabaseClient,
  cacheKey: string,
  params: {
    page: number;
    limit: number;
    watchLaterSet: Set<string>;
    favouriteSet: Set<string>;
    watchedSet: Set<string>;
  }
): {
  profileSummary: KnowledgeSeekerProfileSummary | null;
  feedVideos: KnowledgeSeekerVideoCard[];
  totalFeedVideos: number;
} | null {
  const clientCache = rankedFeedCacheByClient.get(supabaseAdmin as unknown as object);
  if (!clientCache) return null;
  const cached = clientCache.get(cacheKey);
  if (!cached) return null;
  if (cached.generation !== catalogCacheGeneration || Date.now() >= cached.expiresAt) {
    clientCache.delete(cacheKey);
    return null;
  }

  const safePage = Math.max(1, params.page);
  const safeLimit = Math.min(60, Math.max(1, params.limit));
  const offset = (safePage - 1) * safeLimit;
  const sliced = cached.allFeedVideos.slice(offset, offset + safeLimit).map((card) => ({
    ...card,
    isWatchLater: params.watchLaterSet.has(card.id),
    isFavourite: params.favouriteSet.has(card.id),
    isWatched: params.watchedSet.has(card.id),
  }));

  return {
    profileSummary: cached.profileSummary,
    feedVideos: sliced,
    totalFeedVideos: cached.totalFeedVideos,
  };
}

export function setCachedRankedFeed(
  supabaseAdmin: SupabaseClient,
  cacheKey: string,
  entry: {
    profileSummary: KnowledgeSeekerProfileSummary | null;
    allFeedVideos: KnowledgeSeekerVideoCard[];
  }
): void {
  let clientCache = rankedFeedCacheByClient.get(supabaseAdmin as unknown as object);
  if (!clientCache) {
    clientCache = new Map<string, RankedFeedCacheEntry>();
    rankedFeedCacheByClient.set(supabaseAdmin as unknown as object, clientCache);
  }
  if (clientCache.size >= RANKED_FEED_CACHE_MAX_ENTRIES) {
    const oldestKey = clientCache.keys().next().value;
    if (oldestKey !== undefined) {
      clientCache.delete(oldestKey);
    }
  }
  clientCache.set(cacheKey, {
    generation: catalogCacheGeneration,
    expiresAt: Date.now() + RANKED_FEED_CACHE_TTL_MS,
    profileSummary: entry.profileSummary,
    totalFeedVideos: entry.allFeedVideos.length,
    allFeedVideos: entry.allFeedVideos,
  });
}

function hashSlugFingerprint(slugs: string[]): string {
  const sorted = [...slugs].sort();
  let h = 2166136261;
  for (const s of sorted) {
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= 124; // '|'
    h = Math.imul(h, 16777619);
  }
  return `${sorted.length}:${(h >>> 0).toString(36)}`;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  if (arr.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

async function fetchLinksAndEligibleVideosForLibraryIds(
  supabaseAdmin: SupabaseClient,
  libraryIds: string[],
  allowedStatuses: KnowledgePublicationStatus[]
): Promise<{
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
}> {
  const videosById = new Map<string, EligibleVideoRow>();
  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>();
  if (libraryIds.length === 0) {
    return { videosById, linksByLibraryId };
  }

  const rawLinks: EligibleVideoLibraryLinkRow[] = [];
  const libChunks = chunkArray(Array.from(new Set(libraryIds)), 100);
  const linkChunkResults = await Promise.all(
    libChunks.map((chunk) =>
      fetchAllRowsSafely<EligibleVideoLibraryLinkRow>(() =>
        supabaseAdmin
          .from('knowledge_video_libraries')
          .select(VIDEO_LINK_COLS)
          .in('library_id', chunk)
          .order('editorial_rank', { ascending: true })
          .order('video_id', { ascending: true })
      )
    )
  );

  for (const res of linkChunkResults) {
    if (res.error) {
      throw new Error(res.error.message);
    }
    rawLinks.push(...res.data);
  }

  if (rawLinks.length === 0) {
    return { videosById, linksByLibraryId };
  }

  const uniqueVideoIds = Array.from(new Set(rawLinks.map((l) => l.video_id)));
  const vidChunks = chunkArray(uniqueVideoIds, 100);
  const vidChunkResults = await Promise.all(
    vidChunks.map((chunk) =>
      fetchVideosWith035Fallback(
        (cols) =>
          supabaseAdmin
            .from('knowledge_videos')
            .select(cols)
            .eq('embeddable', true)
            .eq('yt_availability', 'ok')
            .eq('is_short', false)
            .eq('is_horoscope_or_ephemeral', false)
            .in('publication_status', allowedStatuses)
            .in('id', chunk),
        supabaseAdmin
      )
    )
  );

  for (const res of vidChunkResults) {
    if (res.error) {
      throw new Error(res.error.message);
    }
    for (const v of res.data) {
      if (!isEnglishCatalogVideo(v)) continue;
      videosById.set(v.id, v);
    }
  }

  const seenPair = new Set<string>();
  for (const lnk of rawLinks) {
    if (!videosById.has(lnk.video_id)) continue;
    const pairKey = `${lnk.library_id}::${lnk.video_id}`;
    if (seenPair.has(pairKey)) continue;
    seenPair.add(pairKey);
    const arr = linksByLibraryId.get(lnk.library_id) || [];
    arr.push(lnk);
    linksByLibraryId.set(lnk.library_id, arr);
  }

  return { videosById, linksByLibraryId };
}

const missing036RpcClients = new WeakSet<object>();

function isMissing036RpcError(
  err: { message?: string; code?: string } | null | undefined
): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  const code = String(err.code || '').toUpperCase();
  return (
    code === '42883' ||
    code === 'PGRST202' ||
    msg.includes('could not find the function') ||
    msg.includes('get_knowledge_chart_catalog') ||
    msg.includes('does not exist')
  );
}

/**
 * Chart-first targeted SQL retrieval for seeker GET endpoints (/feed, /public/feed).
 * Uses single-roundtrip SQL RPC (`get_knowledge_chart_catalog` from migration 036)
 * when available, falling back seamlessly to targeted multi-stage queries if unapplied.
 * Never scans all 3,500+ videos and NEVER invokes `classifyVideoDeterministic()` at runtime.
 */
export async function loadChartTargetedCatalog(
  supabaseAdmin: SupabaseClient,
  params: {
    publicationMode: KnowledgePublicationMode;
    facts: ExtractedVedicChartFacts;
    lens: KnowledgeDiscoveryLens;
    bypassCache?: boolean;
  }
): Promise<TargetedCatalogResult> {
  const { publicationMode, facts, lens, bypassCache = false } = params;
  const allowedStatuses = allowedPublicationStatusesForMode(publicationMode);

  const targetSlugs =
    lens === 'my_chart' || lens === 'life_areas'
      ? computeTargetLibrarySlugsFromFacts(facts)
      : [];

  const scopeKey =
    lens === 'astrology'
      ? 'astrology'
      : lens === 'transits'
      ? 'transits'
      : `placement:${hashSlugFingerprint(targetSlugs)}`;
  const cacheKey = `${publicationMode}::${scopeKey}`;

  let clientCache = targetedCatalogCacheByClient.get(supabaseAdmin as unknown as object);
  if (!clientCache) {
    clientCache = new Map<string, TargetedCacheEntry>();
    targetedCatalogCacheByClient.set(supabaseAdmin as unknown as object, clientCache);
  }

  if (!bypassCache) {
    const cached = clientCache.get(cacheKey);
    if (
      cached &&
      cached.generation === catalogCacheGeneration &&
      Date.now() < cached.expiresAt
    ) {
      return {
        libraries: cached.libraries,
        videosById: cached.videosById,
        linksByLibraryId: cached.linksByLibraryId,
        cacheHit: true,
      };
    }
  }

  const libById = new Map<string, KnowledgeLibraryRecord>();
  let videosById = new Map<string, EligibleVideoRow>();
  let linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>();
  let hydratedViaRpc = false;

  const canTry036Rpc =
    !missing036RpcClients.has(supabaseAdmin as unknown as object) &&
    typeof (supabaseAdmin as unknown as { rpc?: unknown }).rpc === 'function';

  if (canTry036Rpc) {
    try {
      const rpcRes = await (
        supabaseAdmin as unknown as {
          rpc: (
            fn: string,
            args: Record<string, unknown>
          ) => Promise<{
            data: {
              libraries?: unknown[];
              links?: unknown[];
              videos?: unknown[];
            } | null;
            error: { message?: string; code?: string } | null;
          }>;
        }
      ).rpc('get_knowledge_chart_catalog', {
        p_target_slugs: targetSlugs,
        p_allowed_statuses: allowedStatuses,
        p_lens: lens,
        p_language: 'en',
      });

      if (!rpcRes.error && rpcRes.data && typeof rpcRes.data === 'object') {
        const rawLibs = Array.isArray(rpcRes.data.libraries) ? rpcRes.data.libraries : [];
        const rawLinks = Array.isArray(rpcRes.data.links) ? rpcRes.data.links : [];
        const rawVideos = Array.isArray(rpcRes.data.videos) ? rpcRes.data.videos : [];

        for (const rawLib of rawLibs) {
          const lib = normalize034LibraryRow(rawLib);
          if (!lib.id || !lib.is_active || lib.tradition === 'western') continue;
          if (
            lens === 'astrology' &&
            normalizeCollectionScope(lib) !== 'astrology' &&
            !isGenericCosmicEducationalLibrary(lib)
          ) {
            continue;
          }
          if (lens === 'transits' && normalizeCollectionScope(lib) !== 'placement') continue;
          if (
            lens !== 'astrology' &&
            lens !== 'transits' &&
            normalizeCollectionScope(lib) !== 'placement'
          ) {
            continue;
          }
          libById.set(lib.id, lib);
        }

        for (const rawVid of rawVideos) {
          const rawObj = rawVid as Record<string, unknown> | null;
          if (rawObj?.embeddable === false) continue;
          if (rawObj?.yt_availability != null && rawObj.yt_availability !== 'ok') continue;
          const v = normalize035VideoRow(rawVid);
          if (
            v.id &&
            !v.is_short &&
            !v.is_horoscope_or_ephemeral &&
            allowedStatuses.includes(v.publication_status) &&
            isEnglishCatalogVideo(v)
          ) {
            videosById.set(v.id, v);
          }
        }

        const seenPair = new Set<string>();
        for (const rawLnk of rawLinks) {
          const lnk = rawLnk as EligibleVideoLibraryLinkRow;
          if (!lnk || !lnk.library_id || !lnk.video_id) continue;
          if (!libById.has(lnk.library_id) || !videosById.has(lnk.video_id)) continue;
          const pairKey = `${lnk.library_id}::${lnk.video_id}`;
          if (seenPair.has(pairKey)) continue;
          seenPair.add(pairKey);
          const arr = linksByLibraryId.get(lnk.library_id) || [];
          arr.push(lnk);
          linksByLibraryId.set(lnk.library_id, arr);
        }

        hydratedViaRpc = true;
      } else if (rpcRes.error) {
        if (isMissing036RpcError(rpcRes.error)) {
          missing036RpcClients.add(supabaseAdmin as unknown as object);
        }
        logger.warn('get_knowledge_chart_catalog RPC unavailable; falling back to multi-stage query', {
          error: rpcRes.error.message,
          code: rpcRes.error.code,
        });
      }
    } catch (rpcErr) {
      logger.warn('get_knowledge_chart_catalog RPC threw; falling back to multi-stage query', {
        error: rpcErr instanceof Error ? rpcErr.message : String(rpcErr),
      });
    }
  }

  if (hydratedViaRpc) {
    // 036 -> 040 RPC backward compatibility:
    // If an older 036 RPC only returned `collection_scope = 'astrology'` libraries and 0 generic
    // educational entities for `lens === 'astrology'`, run one targeted auxiliary fetch so generic
    // educational entities work seamlessly even before migration 040 is applied on DB.
    if (lens === 'astrology') {
      let hasGenericFromRpc = false;
      for (const lib of libById.values()) {
        if (isGenericCosmicEducationalLibrary(lib)) {
          hasGenericFromRpc = true;
          break;
        }
      }
      if (!hasGenericFromRpc) {
        const genericLibsRes = await fetchLibrariesWith034Fallback((cols) =>
          supabaseAdmin
            .from('knowledge_libraries')
            .select(cols)
            .in('category', [...COSMIC_GENERIC_LIBRARY_CATEGORIES])
            .eq('is_active', true)
            .neq('tradition', 'western')
            .order('sort_order', { ascending: true })
            .order('id', { ascending: true })
        );
        if (!genericLibsRes.error) {
          const addedGenericIds: string[] = [];
          for (const lib of genericLibsRes.data) {
            if (isGenericCosmicEducationalLibrary(lib) && !libById.has(lib.id)) {
              libById.set(lib.id, lib);
              addedGenericIds.push(lib.id);
            }
          }
          if (addedGenericIds.length > 0) {
            const aux = await fetchLinksAndEligibleVideosForLibraryIds(
              supabaseAdmin,
              addedGenericIds,
              allowedStatuses
            );
            for (const [vid, v] of aux.videosById.entries()) {
              if (!videosById.has(vid)) videosById.set(vid, v);
            }
            for (const [lid, lnks] of aux.linksByLibraryId.entries()) {
              const existing = linksByLibraryId.get(lid) || [];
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
    }
  } else if (lens === 'astrology') {
    // Cosmic Library (`astrology` lens): fetch curated `collection_scope = 'astrology'`
    // collections AND qualifying generic educational entity libraries (`COSMIC_GENERIC_LIBRARY_CATEGORIES`).
    const [astroRes, genericRes] = await Promise.all([
      fetchLibrariesWith034Fallback((cols) => {
        const has034 = cols.includes('collection_scope');
        let q = supabaseAdmin
          .from('knowledge_libraries')
          .select(cols)
          .eq('is_active', true)
          .neq('tradition', 'western');
        if (has034) {
          q = q.eq('collection_scope', 'astrology');
        }
        return q.order('sort_order', { ascending: true }).order('id', { ascending: true });
      }),
      fetchLibrariesWith034Fallback((cols) =>
        supabaseAdmin
          .from('knowledge_libraries')
          .select(cols)
          .in('category', [...COSMIC_GENERIC_LIBRARY_CATEGORIES])
          .eq('is_active', true)
          .neq('tradition', 'western')
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true })
      ),
    ]);
    if (astroRes.error) throw new Error(astroRes.error.message);
    if (genericRes.error) throw new Error(genericRes.error.message);

    for (const lib of [...astroRes.data, ...genericRes.data]) {
      if (normalizeCollectionScope(lib) === 'astrology' || isGenericCosmicEducationalLibrary(lib)) {
        libById.set(lib.id, lib);
      }
    }
    const fetched = await fetchLinksAndEligibleVideosForLibraryIds(
      supabaseAdmin,
      Array.from(libById.keys()),
      allowedStatuses
    );
    videosById = fetched.videosById;
    linksByLibraryId = fetched.linksByLibraryId;
  } else if (lens === 'transits') {
    // Targeted retrieval for transit_principles libraries + transit-channel videos
    const transitLibRes = await fetchLibrariesWith034Fallback((cols) =>
      supabaseAdmin
        .from('knowledge_libraries')
        .select(cols)
        .eq('is_active', true)
        .neq('tradition', 'western')
        .eq('category', 'transit_principles')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })
    );
    if (transitLibRes.error) throw new Error(transitLibRes.error.message);

    for (const lib of transitLibRes.data) {
      if (normalizeCollectionScope(lib) === 'placement') {
        libById.set(lib.id, lib);
      }
    }

    const fetched = await fetchLinksAndEligibleVideosForLibraryIds(
      supabaseAdmin,
      Array.from(libById.keys()),
      allowedStatuses
    );
    videosById = fetched.videosById;
    linksByLibraryId = fetched.linksByLibraryId;

    // Also inspect videos explicitly marked with transit content_channel in case any transit library was linked dynamically
    const channelRes = await fetchAllRowsSafely<EligibleVideoRow>(() =>
      supabaseAdmin
        .from('knowledge_videos')
        .select(ELIGIBLE_VIDEO_COLS_035)
        .eq('embeddable', true)
        .eq('yt_availability', 'ok')
        .eq('is_short', false)
        .eq('is_horoscope_or_ephemeral', false)
        .in('publication_status', allowedStatuses)
        .in('content_channel', ['transit_evergreen', 'transit_forecast'])
    );
    if (!channelRes.error && channelRes.data.length > 0) {
      const extraVidIds: string[] = [];
      for (const rawVid of channelRes.data) {
        const v = normalize035VideoRow(rawVid);
        if (!isEnglishCatalogVideo(v)) continue;
        if (!videosById.has(v.id)) {
          videosById.set(v.id, v);
          extraVidIds.push(v.id);
        }
      }
      if (extraVidIds.length > 0) {
        const extraLinkChunks = await Promise.all(
          chunkArray(extraVidIds, 100).map((chunk) =>
            fetchAllRowsSafely<EligibleVideoLibraryLinkRow>(() =>
              supabaseAdmin
                .from('knowledge_video_libraries')
                .select(VIDEO_LINK_COLS)
                .in('video_id', chunk)
            )
          )
        );
        const missingLibIds = new Set<string>();
        const extraLinks: EligibleVideoLibraryLinkRow[] = [];
        for (const r of extraLinkChunks) {
          if (r.error) continue;
          for (const lnk of r.data) {
            extraLinks.push(lnk);
            if (!libById.has(lnk.library_id)) {
              missingLibIds.add(lnk.library_id);
            }
          }
        }
        if (missingLibIds.size > 0) {
          const extraLibsRes = await fetchLibrariesWith034Fallback((cols) =>
            supabaseAdmin
              .from('knowledge_libraries')
              .select(cols)
              .in('id', Array.from(missingLibIds))
              .eq('is_active', true)
              .neq('tradition', 'western')
          );
          if (!extraLibsRes.error) {
            for (const l of extraLibsRes.data) {
              if (normalizeCollectionScope(l) === 'placement') {
                libById.set(l.id, l);
              }
            }
          }
        }
        for (const lnk of extraLinks) {
          if (!libById.has(lnk.library_id)) continue;
          const arr = linksByLibraryId.get(lnk.library_id) || [];
          if (!arr.some((x) => x.video_id === lnk.video_id)) {
            arr.push(lnk);
            linksByLibraryId.set(lnk.library_id, arr);
          }
        }
      }
    } else if (channelRes.error && !isMissing035ColumnError(channelRes.error)) {
      logger.warn('Transit channel auxiliary query failed', {
        error: channelRes.error.message,
      });
    }
  } else {
    // my_chart / life_areas: strictly chart-targeted slugs + custom/conditional placement libraries
    const slugChunks = chunkArray(targetSlugs, 100);
    const [chunkResults, customRes, ascCondRes] = await Promise.all([
      Promise.all(
        slugChunks.map((chunk) =>
          fetchLibrariesWith034Fallback((cols) =>
            supabaseAdmin
              .from('knowledge_libraries')
              .select(cols)
              .in('slug', chunk)
              .eq('is_active', true)
              .neq('tradition', 'western')
          )
        )
      ),
      fetchLibrariesWith034Fallback((cols) =>
        supabaseAdmin
          .from('knowledge_libraries')
          .select(cols)
          .eq('is_system_generated', false)
          .eq('is_active', true)
          .neq('tradition', 'western')
      ),
      fetchLibrariesWith034Fallback((cols) =>
        supabaseAdmin
          .from('knowledge_libraries')
          .select(cols)
          .eq('category', 'ascendant_conditional')
          .eq('is_active', true)
          .neq('tradition', 'western')
      ),
    ]);

    for (const res of [...chunkResults, customRes, ascCondRes]) {
      if (res.error) throw new Error(res.error.message);
      for (const lib of res.data) {
        if (normalizeCollectionScope(lib) === 'placement') {
          libById.set(lib.id, lib);
        }
      }
    }

    const fetched = await fetchLinksAndEligibleVideosForLibraryIds(
      supabaseAdmin,
      Array.from(libById.keys()),
      allowedStatuses
    );
    videosById = fetched.videosById;
    linksByLibraryId = fetched.linksByLibraryId;
  }

  const libraries = Array.from(libById.values()).sort((a, b) => {
    const orderDiff = (a.sort_order ?? 1000) - (b.sort_order ?? 1000);
    if (orderDiff !== 0) return orderDiff;
    return a.id.localeCompare(b.id);
  });

  if (clientCache.size >= TARGETED_CACHE_MAX_ENTRIES) {
    const oldestKey = clientCache.keys().next().value;
    if (oldestKey !== undefined) {
      clientCache.delete(oldestKey);
    }
  }
  clientCache.set(cacheKey, {
    generation: catalogCacheGeneration,
    expiresAt: Date.now() + TARGETED_CACHE_TTL_MS,
    libraries,
    videosById,
    linksByLibraryId,
  });

  return {
    libraries,
    videosById,
    linksByLibraryId,
    cacheHit: false,
  };
}

const FIRST_LORD_SLUG_RE =
  /^vedic-(?:1st|ascendant)-lord-in-(1st|2nd|3rd|4th|5th|6th|7th|8th|9th|10th|11th|12th)-house$/;

function resolveFirstLordSiblingSlugs(slug: string): string[] {
  const m = slug.match(FIRST_LORD_SLUG_RE);
  if (!m) return [slug];
  return [
    `vedic-1st-lord-in-${m[1]}-house`,
    `vedic-ascendant-lord-in-${m[1]}-house`,
  ];
}

interface TopicFoundationCacheEntry {
  generation: number;
  expiresAt: number;
  supportingLibraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
}

const topicFoundationCacheByClient = new WeakMap<
  object,
  Map<string, TopicFoundationCacheEntry>
>();

/**
 * Loads ONLY the pure supporting foundation libraries (and their eligible links/videos)
 * needed for `Learn More` when a seeker focuses a specific `activeTopicSlug` in `/feed`.
 * Never merges these libraries into `matchedLibraries` (`My Chart`).
 */
export async function loadSupportingFoundationalCatalogForTopic(
  supabaseAdmin: SupabaseClient,
  params: {
    publicationMode: KnowledgePublicationMode;
    allLibraries: KnowledgeLibraryRecord[];
    activeTopicSlug: string;
  }
): Promise<{
  supportingLibraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
}> {
  const empty = {
    supportingLibraries: [] as KnowledgeLibraryRecord[],
    videosById: new Map<string, EligibleVideoRow>(),
    linksByLibraryId: new Map<string, EligibleVideoLibraryLinkRow[]>(),
  };
  const cleanSlug = params.activeTopicSlug.trim();
  if (!cleanSlug) return empty;

  const siblingSlugs = resolveFirstLordSiblingSlugs(cleanSlug);
  const existingLibBySlug = new Map<string, KnowledgeLibraryRecord>(
    params.allLibraries.map((l) => [l.slug, l])
  );
  const canonicalFirstLordSlug =
    siblingSlugs.length > 1
      ? siblingSlugs.find((s) => s.startsWith('vedic-1st-lord-in-'))
      : undefined;
  let targetLib: KnowledgeLibraryRecord | undefined =
    (canonicalFirstLordSlug ? existingLibBySlug.get(canonicalFirstLordSlug) : undefined) ||
    existingLibBySlug.get(cleanSlug) ||
    siblingSlugs.map((s) => existingLibBySlug.get(s)).find(Boolean);

  if (!targetLib) {
    const tRes = await fetchLibrariesWith034Fallback((cols) =>
      supabaseAdmin
        .from('knowledge_libraries')
        .select(cols)
        .in('slug', siblingSlugs)
        .eq('is_active', true)
        .neq('tradition', 'western')
    );
    if (tRes.error || tRes.data.length === 0) {
      return empty;
    }
    targetLib =
      tRes.data.find((l) => l.slug.startsWith('vedic-1st-lord-in-')) ||
      tRes.data.find((l) => l.slug === cleanSlug) ||
      tRes.data[0];
  }

  if (!targetLib || normalizeCollectionScope(targetLib) === 'astrology') {
    return empty;
  }

  const foundationSlugs = resolveSupportingFoundationSlugs(targetLib).filter(
    (s) => s !== targetLib!.slug && !existingLibBySlug.has(s)
  );
  if (foundationSlugs.length === 0) {
    return empty;
  }

  const cacheKey = `${params.publicationMode}::${targetLib.slug}::${foundationSlugs.join(',')}`;
  let clientCache = topicFoundationCacheByClient.get(supabaseAdmin as unknown as object);
  if (!clientCache) {
    clientCache = new Map<string, TopicFoundationCacheEntry>();
    topicFoundationCacheByClient.set(supabaseAdmin as unknown as object, clientCache);
  }
  const cached = clientCache.get(cacheKey);
  if (
    cached &&
    cached.generation === catalogCacheGeneration &&
    Date.now() < cached.expiresAt
  ) {
    return {
      supportingLibraries: cached.supportingLibraries,
      videosById: cached.videosById,
      linksByLibraryId: cached.linksByLibraryId,
    };
  }

  const fRes = await fetchLibrariesWith034Fallback((cols) =>
    supabaseAdmin
      .from('knowledge_libraries')
      .select(cols)
      .in('slug', foundationSlugs)
      .eq('is_active', true)
      .neq('tradition', 'western')
  );
  if (fRes.error) {
    throw new Error(fRes.error.message);
  }

  const supportingLibraries = fRes.data.filter(
    (l) => l.id !== targetLib!.id && normalizeCollectionScope(l) === 'placement'
  );
  if (supportingLibraries.length === 0) {
    return empty;
  }

  const allowedStatuses = allowedPublicationStatusesForMode(params.publicationMode);
  const { videosById, linksByLibraryId } = await fetchLinksAndEligibleVideosForLibraryIds(
    supabaseAdmin,
    supportingLibraries.map((l) => l.id),
    allowedStatuses
  );

  if (clientCache.size >= TARGETED_CACHE_MAX_ENTRIES) {
    const oldestKey = clientCache.keys().next().value;
    if (oldestKey !== undefined) clientCache.delete(oldestKey);
  }
  clientCache.set(cacheKey, {
    generation: catalogCacheGeneration,
    expiresAt: Date.now() + TARGETED_CACHE_TTL_MS,
    supportingLibraries,
    videosById,
    linksByLibraryId,
  });

  return {
    supportingLibraries,
    videosById,
    linksByLibraryId,
  };
}

/**
 * Admin/diagnostic full-catalog loader retained exclusively for diagnostics & CLI maintenance tools.
 * Seeker GET endpoints MUST use `loadChartTargetedCatalog` instead.
 */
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
    fetchVideosWith035Fallback(
      (cols) =>
        supabaseAdmin
          .from('knowledge_videos')
          .select(cols)
          .eq('embeddable', true)
          .eq('yt_availability', 'ok')
          .eq('is_short', false)
          .eq('is_horoscope_or_ephemeral', false)
          .in('publication_status', allowedStatuses)
          .order('id', { ascending: true }),
      supabaseAdmin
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
  const allowedStatuses = allowedPublicationStatusesForMode(params.publicationMode);

  // Direct targeted lookup for the single library by slug (plus synonymous 1st-lord sibling, 0 full-catalog scan)
  const querySlugs = resolveFirstLordSiblingSlugs(params.slug);
  const targetRes = await fetchLibrariesWith034Fallback((cols) =>
    params.supabaseAdmin
      .from('knowledge_libraries')
      .select(cols)
      .in('slug', querySlugs)
      .eq('is_active', true)
      .neq('tradition', 'western')
  );
  if (targetRes.error) throw new Error(targetRes.error.message);

  if (targetRes.data.length === 0) {
    return null;
  }

  const canonicalFirstLord =
    querySlugs.length > 1
      ? targetRes.data.find((l) => l.slug.startsWith('vedic-1st-lord-in-'))
      : undefined;
  const targetLib =
    canonicalFirstLord ||
    targetRes.data.find((l) => l.slug === params.slug) ||
    targetRes.data[0];

  const siblingLibs = targetRes.data.filter(
    (l) => normalizeCollectionScope(l) === normalizeCollectionScope(targetLib)
  );
  const siblingIdSet = new Set(siblingLibs.map((l) => l.id));
  const siblingSlugSet = new Set(siblingLibs.map((l) => l.slug));

  const isAstrologyCollection = normalizeCollectionScope(targetLib) === 'astrology';
  const isGenericCosmic = isGenericCosmicEducationalLibrary(targetLib);
  const isNeutralCosmic = isAstrologyCollection || isGenericCosmic;
  const isTransitLib =
    targetLib.category === 'transit_principles' ||
    targetLib.match_spec_json?.kind === 'transit_concept';

  let foundationLibs: KnowledgeLibraryRecord[] = [];
  if (!isNeutralCosmic) {
    const foundationSlugs = resolveSupportingFoundationSlugs(targetLib).filter(
      (s) => !siblingSlugSet.has(s)
    );
    if (foundationSlugs.length > 0) {
      const fRes = await fetchLibrariesWith034Fallback((cols) =>
        params.supabaseAdmin
          .from('knowledge_libraries')
          .select(cols)
          .in('slug', foundationSlugs)
          .eq('is_active', true)
          .neq('tradition', 'western')
      );
      if (!fRes.error) {
        foundationLibs = fRes.data.filter(
          (l) => !siblingIdSet.has(l.id) && normalizeCollectionScope(l) === 'placement'
        );
      }
    }
  }

  const relevantLibraries = [...siblingLibs, ...foundationLibs];
  const { videosById, linksByLibraryId } = await fetchLinksAndEligibleVideosForLibraryIds(
    params.supabaseAdmin,
    relevantLibraries.map((l) => l.id),
    allowedStatuses
  );

  const matchedFromFacts = isNeutralCosmic
    ? []
    : matchLibrariesToChartFacts(siblingLibs, params.facts, 'vedic');
  const matchedById = new Map(matchedFromFacts.map((m) => [m.library.id, m]));
  const matchedList = siblingLibs.map((lib) => {
    const existing = matchedById.get(lib.id);
    if (existing) return existing;
    const h = isNeutralCosmic ? resolveCosmicLibraryHierarchy(lib) : null;
    const neutralLabel = h
      ? h.isCuratedTheme
        ? lib.cover_accent?.trim() || h.cosmicAreaLabel
        : h.cosmicSubcategoryLabel
        ? `${h.cosmicAreaLabel} · ${h.cosmicSubcategoryLabel}`
        : lib.subtitle || h.cosmicAreaLabel
      : null;
    return {
      library: lib,
      tier: 3 as const,
      relevanceScore: isNeutralCosmic ? 50 : 20,
      chartFactLabel: neutralLabel,
      myChartCategories: isNeutralCosmic ? [] : ['learn' as const],
    };
  });
  const matched = matchedById.get(targetLib.id) || matchedList[0];

  const detailLens: KnowledgeDiscoveryLens = isNeutralCosmic
    ? 'astrology'
    : isTransitLib
    ? 'transits'
    : 'my_chart';

  const assembled = assembleDiscoveryView({
    matchedLibraries: matchedList,
    allActiveLibraries: relevantLibraries,
    videosById,
    linksByLibraryId,
    facts: params.facts,
    watchLaterSet: params.watchLaterSet,
    favouriteSet: params.favouriteSet,
    watchedSet: params.watchedSet,
    lens: detailLens,
    activeCategory: 'all',
    activeTopicSlug: targetLib.slug,
    searchQuery: '',
    seed: 'library-detail',
    limitPerLibrarySection: 200,
  });

  const fallbackFoundational =
    !assembled.librarySections[0] && !isNeutralCosmic
      ? resolveFoundationalVideosForLibrary({
          targetLibrary: targetLib,
          allActiveLibraries: relevantLibraries,
          videosById,
          linksByLibraryId,
          facts: params.facts,
          watchLaterSet: params.watchLaterSet,
          favouriteSet: params.favouriteSet,
          watchedSet: params.watchedSet,
          excludeVideoIds: new Set<string>(),
          maxCount: 5,
        })
      : [];

  const fallbackHierarchy = isNeutralCosmic ? resolveCosmicLibraryHierarchy(targetLib) : null;
  const fallbackBrowseCategories = fallbackHierarchy
    ? Array.from(
        new Set(
          [
            fallbackHierarchy.cosmicAreaKey,
            fallbackHierarchy.cosmicSubcategoryKey,
            fallbackHierarchy.themeGroup
              ? slugifyKnowledgeThemeGroupKey(fallbackHierarchy.themeGroup)
              : undefined,
          ].filter((x): x is string => Boolean(x))
        )
      )
    : undefined;

  const section = assembled.librarySections[0] || {
    libraryId: targetLib.id,
    slug: targetLib.slug,
    title: targetLib.title,
    subtitle: targetLib.subtitle,
    category: targetLib.category,
    ...(fallbackBrowseCategories ? { browseCategories: fallbackBrowseCategories } : {}),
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
    ...(fallbackHierarchy
      ? {
          cosmicAreaKey: fallbackHierarchy.cosmicAreaKey,
          cosmicAreaLabel: fallbackHierarchy.cosmicAreaLabel,
          ...(fallbackHierarchy.cosmicSubcategoryKey
            ? {
                cosmicSubcategoryKey: fallbackHierarchy.cosmicSubcategoryKey,
                cosmicSubcategoryLabel: fallbackHierarchy.cosmicSubcategoryLabel,
              }
            : {}),
        }
      : {}),
    ...(fallbackFoundational.length > 0 ? { foundationalVideos: fallbackFoundational } : {}),
  };

  const planetProfiles =
    !isNeutralCosmic && !isTransitLib && params.facts.planets.length > 0
      ? buildDiscoverPlanetProfiles(params.facts)
      : null;

  return {
    profile: params.profileSummary,
    planetProfiles,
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

  const selectVideoCols = (cols: string) =>
    `${cols}, embeddable, yt_availability, classification_evidence_json`;

  let videoQuery = await params.supabaseAdmin
    .from('knowledge_videos')
    .select(selectVideoCols(ELIGIBLE_VIDEO_COLS_035))
    .eq(isUuid ? 'id' : 'youtube_video_id', params.videoIdParam)
    .maybeSingle();

  if (videoQuery.error && isMissing035ColumnError(videoQuery.error)) {
    videoQuery = await params.supabaseAdmin
      .from('knowledge_videos')
      .select(selectVideoCols(ELIGIBLE_VIDEO_COLS_032))
      .eq(isUuid ? 'id' : 'youtube_video_id', params.videoIdParam)
      .maybeSingle();
  }

  if (videoQuery.error || !videoQuery.data) {
    return { status: 404, error: 'Video not found' };
  }

  const typedVideo = normalize035VideoRow(videoQuery.data) as EligibleVideoRow & {
    embeddable: boolean;
    yt_availability: string;
  };

  const isEligibleForSeekers =
    typedVideo.embeddable &&
    typedVideo.yt_availability === 'ok' &&
    !typedVideo.is_short &&
    !typedVideo.is_horoscope_or_ephemeral &&
    isEnglishCatalogVideo(typedVideo) &&
    allowedStatuses.includes(typedVideo.publication_status);

  if (!isEligibleForSeekers && !params.isAdmin) {
    return { status: 404, error: 'Video not available' };
  }

  const { data: linkRows } = await params.supabaseAdmin
    .from('knowledge_video_libraries')
    .select(VIDEO_LINK_COLS)
    .eq('video_id', typedVideo.id);

  const typedLinks = (linkRows || []) as EligibleVideoLibraryLinkRow[];
  const linkedLibIds = Array.from(new Set(typedLinks.map((l) => l.library_id)));

  let linkedLibraries: KnowledgeLibraryRecord[] = [];
  if (linkedLibIds.length > 0) {
    const { data: libRows } = await fetchLibrariesWith034Fallback((cols) =>
      params.supabaseAdmin.from('knowledge_libraries').select(cols).in('id', linkedLibIds)
    );
    linkedLibraries = libRows.filter((l) => l.is_active && l.tradition !== 'western');
  }

  // Filter links through unified fail-closed doesVideoSatisfyChart(..., 'feed_discovery') before claiming chart applicability
  // (so specialised chart-matched videos surfaced in All Feed retain truthful chartApplicationFacts while mismatched videos emit 0 facts).
  const linksByLibId = new Map<string, EligibleVideoLibraryLinkRow>(
    typedLinks.map((l) => [l.library_id, l])
  );
  const satisfiedPlacementLibraries = linkedLibraries.filter((lib) => {
    const scope = normalizeCollectionScope(lib);
    if (scope === 'astrology') return false;
    const lnk = linksByLibId.get(lib.id);
    const evalLens: KnowledgeDiscoveryLens =
      lib.category === 'transit_principles' || lib.match_spec_json?.kind === 'transit_concept'
        ? 'transits'
        : 'my_chart';
    return doesVideoSatisfyChart(
      typedVideo,
      params.facts,
      lnk?.condition_json,
      lib.match_spec_json,
      evalLens,
      scope,
      lnk?.assignment_source,
      lnk?.teaching_scope,
      'feed_discovery'
    );
  });

  const matchedLinked = matchLibrariesToChartFacts(
    satisfiedPlacementLibraries,
    params.facts,
    'vedic'
  );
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

  // Two-step indexed count lookup (compatible with both real PostgREST and lightweight test mocks)
  const realRelatedIds = Array.from(combinedRelatedMap.keys()).filter(
    (id) => !id.startsWith('taxonomy:')
  );
  const countMap = new Map<string, number>();
  if (realRelatedIds.length > 0) {
    const { data: relLinks } = await params.supabaseAdmin
      .from('knowledge_video_libraries')
      .select('library_id, video_id')
      .in('library_id', realRelatedIds);

    const typedRelLinks = (relLinks || []) as Array<{ library_id: string; video_id: string }>;
    const relVidIds = Array.from(new Set(typedRelLinks.map((r) => r.video_id)));
    if (relVidIds.length > 0) {
      const eligibleVidIdSet = new Set<string>();
      for (const vidChunk of chunkArray(relVidIds, 100)) {
        const { data: eligVids } = await params.supabaseAdmin
          .from('knowledge_videos')
          .select('id')
          .in('id', vidChunk)
          .eq('embeddable', true)
          .eq('yt_availability', 'ok')
          .eq('is_short', false)
          .eq('is_horoscope_or_ephemeral', false)
          .in('publication_status', allowedStatuses);
        for (const ev of (eligVids || []) as Array<{ id: string }>) {
          eligibleVidIdSet.add(ev.id);
        }
      }
      for (const r of typedRelLinks) {
        if (eligibleVidIdSet.has(r.video_id)) {
          countMap.set(r.library_id, (countMap.get(r.library_id) || 0) + 1);
        }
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

  const planetProfiles =
    params.facts.planets.length > 0 && chartApplicationFacts.length > 0
      ? buildDiscoverPlanetProfiles(params.facts)
      : null;

  const payload: KnowledgeSeekerWatchResponse = {
    profile: params.profileSummary,
    planetProfiles,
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

    const libraryEvaluations = typedLinks
      .map((lnk) => {
        const lib = libLookup.get(lnk.library_id);
        if (!lib) return null;
        const scope = normalizeCollectionScope(lib);
        const evalLens: KnowledgeDiscoveryLens =
          scope === 'astrology'
            ? 'astrology'
            : lib.category === 'transit_principles' || lib.match_spec_json?.kind === 'transit_concept'
            ? 'transits'
            : 'my_chart';
        const res = explainVideoSatisfyChart(
          typedVideo,
          params.facts,
          lnk.condition_json,
          lib.match_spec_json,
          evalLens,
          scope,
          lnk.assignment_source,
          lnk.teaching_scope,
          'exact_topic'
        );
        return {
          librarySlug: lib.slug,
          libraryTitle: lib.title,
          satisfied: res.satisfied,
          reason: res.reason,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const feedEval = (() => {
      for (const lnk of typedLinks) {
        const lib = libLookup.get(lnk.library_id);
        if (!lib) continue;
        const scope = normalizeCollectionScope(lib);
        const evalLens: KnowledgeDiscoveryLens =
          scope === 'astrology'
            ? 'astrology'
            : lib.category === 'transit_principles' || lib.match_spec_json?.kind === 'transit_concept'
            ? 'transits'
            : 'my_chart';
        const res = explainVideoSatisfyChart(
          typedVideo,
          params.facts,
          lnk.condition_json,
          lib.match_spec_json,
          evalLens,
          scope,
          lnk.assignment_source,
          lnk.teaching_scope,
          'feed_discovery'
        );
        if (res.satisfied) return res;
      }
      return explainVideoSatisfyChart(
        typedVideo,
        params.facts,
        null,
        null,
        typedVideo.content_channel === 'transit_forecast' ||
          typedVideo.content_channel === 'transit_evergreen'
          ? 'transits'
          : 'my_chart',
        'placement',
        undefined,
        undefined,
        'feed_discovery'
      );
    })();

    const exactEvalMatch = libraryEvaluations.find((e) => e.satisfied);
    const overallEval =
      libraryEvaluations.length > 0
        ? exactEvalMatch
          ? {
              matchesActiveChart: true,
              reason: exactEvalMatch.reason,
              libraryEvaluations,
            }
          : feedEval.satisfied
          ? {
              matchesActiveChart: true,
              reason: `Eligible for All Feed (Requirement A chart match: ${feedEval.reason}), but excluded from linked exact placement topic(s) by Requirement B (${libraryEvaluations[0].reason}).`,
              libraryEvaluations,
            }
          : {
              matchesActiveChart: false,
              reason: libraryEvaluations[0].reason,
              libraryEvaluations,
            }
        : {
            matchesActiveChart: feedEval.satisfied,
            reason: feedEval.reason,
            libraryEvaluations: [],
          };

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
      applicability: typedVideo.applicability_json ?? null,
      contentChannel: typedVideo.content_channel ?? null,
      transitMeta: typedVideo.transit_meta_json ?? null,
      chartEvaluation: overallEval,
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
