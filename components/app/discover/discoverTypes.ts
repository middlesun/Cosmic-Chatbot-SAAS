import {
  COSMIC_AREA_DEFINITIONS,
  VEDIC_BROWSE_CATEGORIES,
  buildExploreFurtherLinks,
  buildExploreFurtherQuery,
  matchesChartSearchQuery,
  normalizeKnowledgeDiscoveryLens,
  resolveSupportingFoundationSlugs,
  slugifyKnowledgeThemeGroupKey,
  type ChartSearchCandidate,
  type KnowledgeAboutMePillarCard,
  type KnowledgeAboutMePillars,
  type KnowledgeAdminChartEvaluation,
  type KnowledgeAdminVideoInspection,
  type KnowledgeApplicabilityClause,
  type KnowledgeApplicabilityTransitMeta,
  type KnowledgeChartApplicationFact,
  type KnowledgeCollectionScope,
  type KnowledgeContentChannel,
  type KnowledgeDiscoveryLens,
  type KnowledgeDiscoveryViewMode,
  type KnowledgeLifeArea,
  type KnowledgeNavStyle,
  type KnowledgePublicationMode,
  type KnowledgePublicationStatus,
  type KnowledgePresentationMode,
  type KnowledgeSeekerCategoryTab,
  type KnowledgeSeekerContextResponse,
  type KnowledgeSeekerFeedResponse,
  type KnowledgeSeekerLibraryDetailResponse,
  type KnowledgeSeekerLibrarySection,
  type KnowledgeSeekerProfileSummary,
  type KnowledgeSeekerTopicCard,
  type KnowledgeSeekerTopicChip,
  type KnowledgeSeekerVideoCard,
  type KnowledgeSeekerWatchResponse,
  type KnowledgeTopicCardGroupKey,
  type KnowledgeUserCollectionType,
  type KnowledgeVideoApplicabilityPredicate,
  type KnowledgeVideoTimestamp,
} from '../../../lib/knowledgeTypes';

export {
  COSMIC_AREA_DEFINITIONS,
  buildExploreFurtherLinks,
  buildExploreFurtherQuery,
  matchesChartSearchQuery,
  normalizeKnowledgeDiscoveryLens,
  resolveSupportingFoundationSlugs,
  slugifyKnowledgeThemeGroupKey,
};

export type {
  ChartSearchCandidate,
  KnowledgeAboutMePillarCard,
  KnowledgeAboutMePillars,
  KnowledgeAdminChartEvaluation,
  KnowledgeAdminVideoInspection,
  KnowledgeApplicabilityClause,
  KnowledgeApplicabilityTransitMeta,
  KnowledgeChartApplicationFact,
  KnowledgeCollectionScope,
  KnowledgeContentChannel,
  KnowledgeDiscoveryLens,
  KnowledgeDiscoveryViewMode,
  KnowledgeLifeArea,
  KnowledgeNavStyle,
  KnowledgePublicationMode,
  KnowledgePublicationStatus,
  KnowledgePresentationMode,
  KnowledgeSeekerCategoryTab,
  KnowledgeSeekerContextResponse,
  KnowledgeSeekerFeedResponse,
  KnowledgeSeekerLibraryDetailResponse,
  KnowledgeSeekerLibrarySection,
  KnowledgeSeekerProfileSummary,
  KnowledgeSeekerTopicCard,
  KnowledgeSeekerTopicChip,
  KnowledgeSeekerVideoCard,
  KnowledgeSeekerWatchResponse,
  KnowledgeTopicCardGroupKey,
  KnowledgeUserCollectionType,
  KnowledgeVideoApplicabilityPredicate,
  KnowledgeVideoTimestamp,
};

export interface DiscoverBrowseSavedState {
  profileId: string | null;
  lens: KnowledgeDiscoveryLens;
  activeCategory: string;
  activeSubcategory?: string;
  activeTopicSlug: string | null;
  libraryRouteSlug?: string | null;
  viewMode: KnowledgeDiscoveryViewMode;
  navStyle?: KnowledgeNavStyle;
  presentationMode?: KnowledgePresentationMode;
  searchQuery: string;
  seed: string;
  scrollTop: number;
}

export const DISCOVER_VIEW_MODE_PREF_KEY = 'cc_discover_view_mode_pref_v1';
export const DISCOVER_NAV_STYLE_PREF_KEY = 'cc_discover_nav_style_pref_v1';
export const DISCOVER_PRESENTATION_PREF_KEY = 'cc_discover_presentation_pref_v1';
export const DISCOVER_SAVED_STATE_KEY = 'cc_discover_browse_state_v1';
export const DISCOVER_ACTIVE_PROFILE_KEY = 'cc_discover_active_profile_v1';

export const FRIENDLY_VIDEO_FETCH_ERROR =
  'Unable to refresh videos right now. Please try again.';

export async function safeFetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch {
    throw new Error(FRIENDLY_VIDEO_FETCH_ERROR);
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw new Error(FRIENDLY_VIDEO_FETCH_ERROR);
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new Error(FRIENDLY_VIDEO_FETCH_ERROR);
  }

  if (!res.ok) {
    const errMsg =
      body &&
      typeof body === 'object' &&
      'error' in body &&
      typeof (body as { error?: unknown }).error === 'string' &&
      (body as { error: string }).error.trim()
        ? (body as { error: string }).error.trim()
        : FRIENDLY_VIDEO_FETCH_ERROR;
    throw new Error(errMsg);
  }

  return body as T;
}

const LIFE_AREA_ORDER: readonly string[] = [
  'about_me',
  'relationships',
  'career',
  'wealth',
  'family',
  'health',
  'education',
  'spirituality',
  'timing',
  'identity',
  'all',
];

export function orderDiscoveryCategories(
  lens: KnowledgeDiscoveryLens,
  categories: KnowledgeSeekerCategoryTab[]
): KnowledgeSeekerCategoryTab[] {
  if (lens === 'my_chart') {
    const rankMap = new Map<string, number>();
    VEDIC_BROWSE_CATEGORIES.forEach((c, idx) => rankMap.set(c.key, idx));
    return [...categories].sort((a, b) => {
      const ra = rankMap.get(a.key) ?? 50;
      const rb = rankMap.get(b.key) ?? 50;
      if (ra !== rb) return ra - rb;
      return a.label.localeCompare(b.label);
    });
  }
  if (lens === 'astrology') {
    const areaRankMap = new Map<string, number>();
    areaRankMap.set('all', -1);
    const subOrderByArea = new Map<string, Map<string, number>>();
    COSMIC_AREA_DEFINITIONS.forEach((areaDef, idx) => {
      areaRankMap.set(areaDef.key, idx);
      const subMap = new Map<string, number>();
      areaDef.subcategories.forEach((subDef, sIdx) => {
        subMap.set(subDef.key, sIdx);
      });
      subOrderByArea.set(areaDef.key, subMap);
    });

    const originalIndex = new Map<string, number>();
    categories.forEach((c, idx) => originalIndex.set(c.key, idx));

    return [...categories]
      .map((cat) => {
        if (!Array.isArray(cat.subcategories) || cat.subcategories.length === 0) {
          return cat;
        }
        const subRankMap = subOrderByArea.get(cat.key);
        const sortedSubs = [...cat.subcategories].sort((a, b) => {
          const ra = subRankMap?.get(a.key) ?? 50;
          const rb = subRankMap?.get(b.key) ?? 50;
          if (ra !== rb) return ra - rb;
          return a.label.localeCompare(b.label);
        });
        return { ...cat, subcategories: sortedSubs };
      })
      .sort((a, b) => {
        const ra = areaRankMap.get(a.key) ?? 50;
        const rb = areaRankMap.get(b.key) ?? 50;
        if (ra !== rb) return ra - rb;
        if (ra === 50) {
          return (originalIndex.get(a.key) ?? 0) - (originalIndex.get(b.key) ?? 0);
        }
        return a.label.localeCompare(b.label);
      });
  }
  if (lens !== 'life_areas') {
    return categories;
  }
  const rankMap = new Map<string, number>();
  LIFE_AREA_ORDER.forEach((k, idx) => rankMap.set(k, idx));
  return [...categories].sort((a, b) => {
    const ra = rankMap.get(a.key) ?? 50;
    const rb = rankMap.get(b.key) ?? 50;
    if (ra !== rb) return ra - rb;
    return a.label.localeCompare(b.label);
  });
}

function entryMatchesCategory(
  item: {
    browseCategories?: string[];
    category?: string;
    categoryKey?: string;
    lifeAreas?: KnowledgeLifeArea[];
    themeGroup?: string;
    cosmicAreaKey?: string;
    cosmicSubcategoryKey?: string;
  },
  lens: KnowledgeDiscoveryLens,
  activeCategory: string
): boolean {
  if (!activeCategory || activeCategory === 'all') return true;
  if (Array.isArray(item.browseCategories) && item.browseCategories.length > 0) {
    if (item.browseCategories.includes(activeCategory)) return true;
  }
  if (lens === 'life_areas') {
    if (activeCategory === 'about_me') {
      return (
        item.lifeAreas?.includes('identity') ||
        item.categoryKey === 'ascendant' ||
        item.category === 'ascendant_lord' ||
        item.category === 'divisional'
      );
    }
    return Boolean(item.lifeAreas?.includes(activeCategory as KnowledgeLifeArea));
  }
  if (lens === 'astrology') {
    return (
      item.cosmicAreaKey === activeCategory ||
      item.cosmicSubcategoryKey === activeCategory ||
      slugifyKnowledgeThemeGroupKey(item.themeGroup) === activeCategory
    );
  }
  if (lens === 'transits') {
    return true;
  }
  if (item.categoryKey) {
    if (
      activeCategory === 'planets' &&
      (item.categoryKey === 'planets_in_houses' || item.categoryKey === 'planets_in_signs')
    ) {
      return true;
    }
    if (
      activeCategory === 'karakas' &&
      (item.categoryKey === 'jaimini_karakas' || item.categoryKey === 'karakas')
    ) {
      return true;
    }
    return item.categoryKey === activeCategory;
  }
  return item.category === activeCategory;
}

function entryMatchesCosmicSubcategory(
  item: {
    browseCategories?: string[];
    cosmicSubcategoryKey?: string;
  },
  activeSubcategory: string
): boolean {
  if (!activeSubcategory || activeSubcategory === 'all') return true;
  if (item.cosmicSubcategoryKey) {
    return item.cosmicSubcategoryKey === activeSubcategory;
  }
  return Boolean(item.browseCategories?.includes(activeSubcategory));
}

export function shouldShowLibraryViewAll(
  section: Pick<KnowledgeSeekerLibrarySection, 'totalVideos' | 'videos'>
): boolean {
  return section.totalVideos > section.videos.length;
}

function resolveClientFoundationalVideos(
  section: KnowledgeSeekerLibrarySection,
  maxCount = 5
): KnowledgeSeekerVideoCard[] {
  if (
    section.collectionScope === 'astrology' ||
    !Array.isArray(section.foundationalVideos) ||
    section.foundationalVideos.length === 0
  ) {
    return [];
  }
  const excludeIds = new Set(section.videos.map((v) => v.id));
  const seen = new Set<string>(excludeIds);
  const out: KnowledgeSeekerVideoCard[] = [];
  for (const vid of section.foundationalVideos) {
    if (!vid || seen.has(vid.id)) continue;
    seen.add(vid.id);
    out.push(vid);
    if (out.length >= maxCount) break;
  }
  return out;
}

export function deriveFilteredDiscoveryView(
  base: KnowledgeSeekerFeedResponse,
  opts: {
    activeCategory: string;
    activeSubcategory?: string | null;
    activeTopicSlug: string | null;
    extraFeedVideos?: KnowledgeSeekerVideoCard[];
  }
): KnowledgeSeekerFeedResponse {
  const activeCategory = opts.activeCategory || 'all';
  const activeSubcategory =
    base.lens === 'astrology' && activeCategory !== 'all'
      ? opts.activeSubcategory || 'all'
      : 'all';
  const activeTopicSlug = opts.activeTopicSlug || null;
  const baseAllVideos =
    opts.extraFeedVideos && opts.extraFeedVideos.length > 0
      ? opts.extraFeedVideos
      : base.feedVideos;

  if (activeCategory === 'all' && activeSubcategory === 'all' && !activeTopicSlug) {
    return {
      ...base,
      activeCategory: 'all',
      activeTopicSlug: null,
      feedVideos: baseAllVideos,
    };
  }

  const cardBySlug = new Map<string, KnowledgeSeekerTopicCard>();
  for (const c of base.topicCards) {
    cardBySlug.set(c.slug, c);
  }

  const matchesActiveHierarchy = (candidate: {
    browseCategories?: string[];
    category?: string;
    categoryKey?: string;
    lifeAreas?: KnowledgeLifeArea[];
    themeGroup?: string;
    cosmicAreaKey?: string;
    cosmicSubcategoryKey?: string;
  }) => {
    if (!entryMatchesCategory(candidate, base.lens, activeCategory)) {
      return false;
    }
    if (base.lens === 'astrology' && activeSubcategory !== 'all') {
      return entryMatchesCosmicSubcategory(candidate, activeSubcategory);
    }
    return true;
  };

  const filteredTopics = base.topics.filter((t) => {
    const card = cardBySlug.get(t.slug);
    return matchesActiveHierarchy({
      browseCategories: t.browseCategories || card?.browseCategories,
      category: t.category,
      categoryKey: card?.categoryKey,
      lifeAreas: t.lifeAreas,
      themeGroup: t.themeGroup,
      cosmicAreaKey: t.cosmicAreaKey || card?.cosmicAreaKey,
      cosmicSubcategoryKey: t.cosmicSubcategoryKey || card?.cosmicSubcategoryKey,
    });
  });

  const filteredTopicCards = base.topicCards.filter((c) => matchesActiveHierarchy(c));

  let filteredSections = base.librarySections
    .filter((sec) => {
      const card = cardBySlug.get(sec.slug);
      return matchesActiveHierarchy({
        browseCategories: sec.browseCategories || card?.browseCategories,
        category: sec.category,
        categoryKey: card?.categoryKey,
        lifeAreas: sec.lifeAreas,
        themeGroup: sec.themeGroup,
        cosmicAreaKey: sec.cosmicAreaKey || card?.cosmicAreaKey,
        cosmicSubcategoryKey: sec.cosmicSubcategoryKey || card?.cosmicSubcategoryKey,
      });
    })
    .map((sec) => {
      if (base.lens === 'transits' && (activeCategory === 'evergreen_principles' || activeCategory === 'forecasts')) {
        const scopedVideos = sec.videos.filter((v) =>
          activeCategory === 'forecasts'
            ? v.transitScope === 'forecasts'
            : v.transitScope !== 'forecasts'
        );
        return {
          ...sec,
          videos: scopedVideos,
          totalVideos: scopedVideos.length,
        };
      }
      return sec;
    })
    .filter((sec) => sec.videos.length > 0);

  if (activeTopicSlug) {
    filteredSections = filteredSections
      .filter((sec) => sec.slug === activeTopicSlug)
      .map((sec) => {
        const foundational = resolveClientFoundationalVideos(sec);
        if (foundational.length > 0) {
          return { ...sec, foundationalVideos: foundational };
        }
        if (sec.foundationalVideos && sec.foundationalVideos.length > 0) {
          const { foundationalVideos: _omit, ...rest } = sec;
          return rest;
        }
        return sec;
      });
  }

  // Build deduplicated instant feedVideos matching the active category/subcategory/topic
  const allowedLibrarySlugs = new Set(filteredSections.map((s) => s.slug));
  const sectionVideoById = new Map<string, KnowledgeSeekerVideoCard>();
  for (const sec of filteredSections) {
    for (const v of sec.videos) {
      if (!sectionVideoById.has(v.id)) {
        sectionVideoById.set(v.id, v);
      }
    }
  }

  const dedupedFeed = new Map<string, KnowledgeSeekerVideoCard>();
  for (const v of baseAllVideos) {
    if (
      base.lens === 'transits' &&
      (activeCategory === 'evergreen_principles' || activeCategory === 'forecasts')
    ) {
      const matchesScope =
        activeCategory === 'forecasts'
          ? v.transitScope === 'forecasts'
          : v.transitScope !== 'forecasts';
      if (!matchesScope) continue;
    }
    if (
      allowedLibrarySlugs.has(v.primaryLibrarySlug) ||
      sectionVideoById.has(v.id)
    ) {
      dedupedFeed.set(v.id, sectionVideoById.get(v.id) || v);
    }
  }
  for (const [id, v] of sectionVideoById.entries()) {
    if (!dedupedFeed.has(id)) {
      dedupedFeed.set(id, v);
    }
  }

  const filteredFeedVideos = Array.from(dedupedFeed.values());
  const selectedCategoryTab = base.categories.find((c) => c.key === activeCategory);
  const selectedSubcategoryTab =
    activeSubcategory !== 'all'
      ? selectedCategoryTab?.subcategories?.find((s) => s.key === activeSubcategory)
      : undefined;
  const totalFeedVideos = activeTopicSlug
    ? filteredSections.reduce((sum, s) => Math.max(sum, s.totalVideos), filteredFeedVideos.length)
    : selectedSubcategoryTab
    ? Math.max(selectedSubcategoryTab.videoCount, filteredFeedVideos.length)
    : selectedCategoryTab
    ? Math.max(selectedCategoryTab.videoCount, filteredFeedVideos.length)
    : filteredFeedVideos.length;

  return {
    ...base,
    activeCategory,
    activeTopicSlug,
    topics: filteredTopics,
    topicCards: filteredTopicCards,
    librarySections: filteredSections,
    feedVideos: filteredFeedVideos,
    totalFeedVideos,
    hasMoreFeed: false,
  };
}

export const TOPIC_GROUP_ORDER: readonly string[] = [
  'ascendant',
  'planets_in_houses',
  'planets_in_signs',
  'lordships',
  'conjunctions',
  'houses',
  'nakshatras',
  'd9',
  'aspects',
  'jaimini_karakas',
  'karakas',
  'yogas',
  'special_placements',
  'doshas',
  'dashas',
  'divisional',
  'transits',
  'foundations',
];

const CLASSICAL_PLANET_ORDER: Record<string, number> = {
  sun: 1,
  moon: 2,
  mars: 3,
  mercury: 4,
  jupiter: 5,
  venus: 6,
  saturn: 7,
  rahu: 8,
  ketu: 9,
};

function extractHouseOrderFromTopicCard(card: KnowledgeSeekerTopicCard): number {
  const sources = [card.slug, card.shortTitle, card.title, card.chartFactLabel];
  for (const raw of sources) {
    if (!raw) continue;
    const text = String(raw).toLowerCase();
    const matchOrdinal = text.match(/(?:^|[^a-z0-9])(1[0-2]|[1-9])(?:st|nd|rd|th)(?:\s|-|$)/);
    if (matchOrdinal) {
      return Number(matchOrdinal[1]);
    }
    const matchHouseNum = text.match(/house[\s-]+(1[0-2]|[1-9])(?:[^0-9]|$)/);
    if (matchHouseNum) {
      return Number(matchHouseNum[1]);
    }
  }
  return 99;
}

function extractPlanetRankFromTopicCard(card: KnowledgeSeekerTopicCard): number {
  const text = `${card.slug || ''} ${card.shortTitle || ''} ${card.title || ''}`.toLowerCase();
  for (const [planet, rank] of Object.entries(CLASSICAL_PLANET_ORDER)) {
    if (new RegExp(`(?:^|[^a-z])${planet}(?:[^a-z]|$)`).test(text)) {
      return rank;
    }
  }
  return 99;
}

export function groupTopicCardsByCategory(
  cards: KnowledgeSeekerTopicCard[],
  lens: KnowledgeDiscoveryLens
): Array<{ key: string; label: string; cards: KnowledgeSeekerTopicCard[] }> {
  const buckets = new Map<string, { key: string; label: string; cards: KnowledgeSeekerTopicCard[] }>();

  for (const card of cards) {
    const key =
      lens === 'astrology'
        ? card.cosmicSubcategoryKey
          ? `${card.cosmicAreaKey || 'cosmic'}__${card.cosmicSubcategoryKey}`
          : String(
              card.cosmicAreaKey ||
                slugifyKnowledgeThemeGroupKey(card.themeGroup || card.categoryLabel)
            )
        : String(card.categoryKey || 'foundations');
    const label =
      lens === 'astrology'
        ? card.cosmicSubcategoryLabel
          ? `${card.cosmicAreaLabel || 'Cosmic Library'} · ${card.cosmicSubcategoryLabel}`
          : card.cosmicAreaLabel || card.themeGroup || card.categoryLabel || 'Cosmic Library'
        : card.categoryLabel || 'Chart Topics';

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { key, label, cards: [] };
      buckets.set(key, bucket);
    }
    bucket.cards.push(card);
  }

  const planetsInHouses = buckets.get('planets_in_houses');
  if (planetsInHouses && planetsInHouses.cards.length > 1) {
    planetsInHouses.cards.sort((a, b) => {
      const ha = extractHouseOrderFromTopicCard(a);
      const hb = extractHouseOrderFromTopicCard(b);
      if (ha !== hb) return ha - hb;
      const pa = extractPlanetRankFromTopicCard(a);
      const pb = extractPlanetRankFromTopicCard(b);
      if (pa !== pb) return pa - pb;
      return (a.shortTitle || a.title).localeCompare(b.shortTitle || b.title);
    });
  }

  const groups = Array.from(buckets.values()).filter((g) => g.cards.length > 0);
  if (lens === 'astrology') {
    const cosmicGroupRank = new Map<string, number>();
    let rank = 0;
    for (const areaDef of COSMIC_AREA_DEFINITIONS) {
      for (const subDef of areaDef.subcategories) {
        cosmicGroupRank.set(`${areaDef.key}__${subDef.key}`, rank++);
      }
      cosmicGroupRank.set(areaDef.key, rank++);
    }
    const originalGroupIdx = new Map<string, number>();
    groups.forEach((g, idx) => originalGroupIdx.set(g.key, idx));
    return groups.sort((a, b) => {
      const ra = cosmicGroupRank.get(a.key) ?? 500;
      const rb = cosmicGroupRank.get(b.key) ?? 500;
      if (ra !== rb) return ra - rb;
      return (originalGroupIdx.get(a.key) ?? 0) - (originalGroupIdx.get(b.key) ?? 0);
    });
  }

  const orderMap = new Map<string, number>();
  TOPIC_GROUP_ORDER.forEach((k, idx) => orderMap.set(k, idx));
  return groups.sort((a, b) => {
    const oa = orderMap.get(a.key) ?? 50;
    const ob = orderMap.get(b.key) ?? 50;
    if (oa !== ob) return oa - ob;
    return a.label.localeCompare(b.label);
  });
}

export const VIDEO_LANGUAGE_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
  hint?: string;
}> = [
  { value: 'en', label: 'English (en)', hint: 'Default subtitles & player UI' },
  { value: 'hi', label: 'Hindi · हिन्दी (hi)', hint: 'Preferred captions & UI' },
  { value: 'es', label: 'Spanish · Español (es)', hint: 'Preferred captions & UI' },
  { value: 'pt', label: 'Portuguese · Português (pt)', hint: 'Preferred captions & UI' },
  { value: 'fr', label: 'French · Français (fr)', hint: 'Preferred captions & UI' },
  { value: 'de', label: 'German · Deutsch (de)', hint: 'Preferred captions & UI' },
  { value: 'ta', label: 'Tamil · தமிழ் (ta)', hint: 'Preferred captions & UI' },
  { value: 'te', label: 'Telugu · తెలుగు (te)', hint: 'Preferred captions & UI' },
  { value: 'bn', label: 'Bengali · বাংলা (bn)', hint: 'Preferred captions & UI' },
  { value: 'mr', label: 'Marathi · मराठी (mr)', hint: 'Preferred captions & UI' },
  { value: 'gu', label: 'Gujarati · ગુજરાતી (gu)', hint: 'Preferred captions & UI' },
  { value: 'kn', label: 'Kannada · ಕನ್ನಡ (kn)', hint: 'Preferred captions & UI' },
  { value: 'ml', label: 'Malayalam · മലയാളം (ml)', hint: 'Preferred captions & UI' },
  { value: 'pa', label: 'Punjabi · ਪੰਜਾਬੀ (pa)', hint: 'Preferred captions & UI' },
  { value: 'ar', label: 'Arabic · العربية (ar)', hint: 'Preferred captions & UI' },
  { value: 'ja', label: 'Japanese · 日本語 (ja)', hint: 'Preferred captions & UI' },
  { value: 'ko', label: 'Korean · 한국어 (ko)', hint: 'Preferred captions & UI' },
  { value: 'id', label: 'Indonesian · Bahasa (id)', hint: 'Preferred captions & UI' },
  { value: 'it', label: 'Italian · Italiano (it)', hint: 'Preferred captions & UI' },
  { value: 'ru', label: 'Russian · Русский (ru)', hint: 'Preferred captions & UI' },
];

export function formatVideoDuration(seconds: number | null | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return '';
  }
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function buildAskCouncilVideoPrompt(
  video: Pick<KnowledgeSeekerVideoCard, 'title' | 'primaryLibraryTitle' | 'chartFactLabel'>
): string {
  const contextPart = video.chartFactLabel
    ? ` (${video.chartFactLabel})`
    : '';
  return `Explain how "${video.primaryLibraryTitle}"${contextPart} applies specifically in my Vedic birth chart, inspired by the teaching "${video.title}".`;
}
