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
  type KnowledgeDiscoverPlanetName,
  type KnowledgeDiscoverPlanetProfile,
  type KnowledgeDiscoverPlanetProfileAspects,
  type KnowledgeDiscoverPlanetProfileTiming,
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

import {
  resolveDiscoverSubjectMatch,
  resolvePlanetSnapshotSubjectMatch,
  type DiscoverActiveProfileMatchInput,
  type DiscoverSubjectMatchKind,
  type DiscoverSubjectMatchResult,
  type DiscoverTopicMatchInput,
} from '../../../lib/discoverSubjectMatch';

export {
  COSMIC_AREA_DEFINITIONS,
  buildExploreFurtherLinks,
  buildExploreFurtherQuery,
  matchesChartSearchQuery,
  normalizeKnowledgeDiscoveryLens,
  resolveDiscoverSubjectMatch,
  resolvePlanetSnapshotSubjectMatch,
  resolveSupportingFoundationSlugs,
  slugifyKnowledgeThemeGroupKey,
};

export type {
  DiscoverActiveProfileMatchInput,
  DiscoverSubjectMatchKind,
  DiscoverSubjectMatchResult,
  DiscoverTopicMatchInput,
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
  KnowledgeDiscoverPlanetName,
  KnowledgeDiscoverPlanetProfile,
  KnowledgeDiscoverPlanetProfileAspects,
  KnowledgeDiscoverPlanetProfileTiming,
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
  snapshotPlanet?: KnowledgeDiscoverPlanetName;
  filterBySelectedPlanet?: boolean;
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
    slug?: string;
    title?: string;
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
  if (activeCategory === 'planets') {
    const slugLower = (item.slug || '').toLowerCase();
    const titleLower = (item.title || '').toLowerCase();
    const hasPlanetToken = /\b(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)\b/.test(
      `${slugLower.replace(/-/g, ' ')} ${titleLower}`
    );
    if (
      item.categoryKey === 'planets_in_houses' ||
      item.categoryKey === 'planets_in_signs' ||
      item.category === 'planet_house' ||
      item.category === 'planet_sign' ||
      item.category === 'planet_nakshatra' ||
      item.categoryKey === 'conjunctions'
    ) {
      return true;
    }
    if (item.categoryKey === 'aspects' && hasPlanetToken) {
      return true;
    }
    if (
      (item.categoryKey === 'special_placements' || item.category === 'planetary_condition') &&
      hasPlanetToken &&
      (slugLower.includes('condition') ||
        slugLower.includes('yogakaraka') ||
        slugLower.includes('maraka') ||
        slugLower.includes('badhaka') ||
        /\b(?:exalted|debilitated|vargottama|combust|retrograde|gandanta|pushkara|mrityu|yuddha|neecha)\b/.test(
          titleLower
        ))
    ) {
      return true;
    }
    if (
      (item.categoryKey === 'yogas' || item.categoryKey === 'doshas' || item.category === 'yoga_dosha') &&
      (hasPlanetToken ||
        /\b(?:gajakesari|budhaditya|ruchaka|bhadra|hamsa|malavya|sasa|shasha|chandra|kemadruma|manglik|kuja|kaal[- ]sarp|shrapit|punarphoo|angarak|vish|chandal|grahan|saraswati|lakshmi|adhi)\b/.test(
          `${slugLower} ${titleLower}`
        ))
    ) {
      return true;
    }
    if (
      (item.categoryKey === 'jaimini_karakas' || item.categoryKey === 'karakas') &&
      slugLower !== 'vedic-jaimini-karakas' &&
      (hasPlanetToken ||
        slugLower.includes('atmakaraka') ||
        slugLower.includes('amatyakaraka') ||
        slugLower.includes('darakaraka') ||
        slugLower.includes('karakamsha'))
    ) {
      return true;
    }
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
    slug?: string;
    title?: string;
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
      slug: t.slug,
      title: t.title,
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
        slug: sec.slug,
        title: sec.title,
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
    planetProfiles: base.lens === 'my_chart' ? base.planetProfiles ?? null : null,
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

export const DISCOVER_PLANET_ORDER: readonly KnowledgeDiscoverPlanetName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const PLANET_TOKEN_TO_CANONICAL: Record<string, KnowledgeDiscoverPlanetName> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

const ZODIAC_SIGN_TOKENS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
] as const;

function normalizeDiscoveryText(raw: string | null | undefined): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractPlanetNamesFromText(
  raw: string | null | undefined
): KnowledgeDiscoverPlanetName[] {
  const normalized = normalizeDiscoveryText(raw);
  if (!normalized) return [];
  const found: KnowledgeDiscoverPlanetName[] = [];
  for (const token of normalized.split(' ')) {
    const mapped = PLANET_TOKEN_TO_CANONICAL[token];
    if (mapped && !found.includes(mapped)) {
      found.push(mapped);
    }
  }
  return found;
}

function stripAnalyticalQualifiers(raw: string): string {
  return raw
    .split(/\s+[—–-]\s+/)[0]
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildYogaOrDoshaSearchVariants(rawLabel: string): string[] {
  const stripped = normalizeDiscoveryText(stripAnalyticalQualifiers(rawLabel));
  const fullNormalized = normalizeDiscoveryText(rawLabel);
  const variants = new Set<string>();
  if (stripped.length >= 4) variants.add(stripped);
  if (fullNormalized.length >= 4 && !stripped) variants.add(fullNormalized);

  const pairs: ReadonlyArray<readonly [RegExp, string[]]> = [
    [/\bmangal(?:ik)?\b|\bmanglik\b|\bkuja\b/, ['manglik dosha', 'mangal dosha', 'kuja dosha']],
    [/\bkaal\s*sarp\b|\bkal\s*sarp\b|\bkaalsarp\b/, ['kaal sarp', 'kaalsarp', 'kal sarp']],
    [/\braja\s*yoga\b/, ['raja yoga', 'raja yogas']],
    [/\bdhana\s*yoga\b/, ['dhana yoga', 'dhana yogas']],
    [/\bbudha\s*aditya\b|\bbudhaditya\b/, ['budhaditya', 'budha aditya']],
    [/\bgajakesari\b|\bgaja\s*kesari\b/, ['gajakesari', 'gaja kesari']],
    [/\bsasa\b|\bshasha\b/, ['shasha yoga', 'sasa yoga']],
    [/\bhamsa\b/, ['hamsa yoga']],
    [/\bmalavya\b/, ['malavya yoga']],
    [/\bruchaka\b/, ['ruchaka yoga']],
    [/\bbhadra\b/, ['bhadra yoga']],
    [/\bkemadruma\b/, ['kemadruma']],
    [/\bpunarphoo\b/, ['punarphoo']],
    [/\bshrapit\b/, ['shrapit']],
    [/\bangarak\b/, ['angarak']],
    [/\bchandal\b/, ['chandal']],
    [/\bgrahan\b/, ['grahan']],
    [/\bpitru\b/, ['pitru dosha']],
    [/\bpapakartari\b/, ['papakartari']],
    [/\bvish\b/, ['vish dosha', 'vish yoga']],
    [/\bsaraswati\b/, ['saraswati yoga']],
    [/\blakshmi\b/, ['lakshmi yoga']],
    [/\bvipreet\b|\bviparita\b/, ['vipreet raja yoga', 'viparita raja yoga']],
  ];
  for (const [regex, extras] of pairs) {
    if (regex.test(stripped) || regex.test(fullNormalized)) {
      for (const ex of extras) variants.add(ex);
    }
  }
  return Array.from(variants);
}

const KARAKA_STEMS = [
  'atmakaraka',
  'amatyakaraka',
  'bhratrukaraka',
  'matrukaraka',
  'putrakaraka',
  'gnatikaraka',
  'darakaraka',
  'karakamsha',
] as const;

function extractKarakaStem(rawLabel: string): string | null {
  const norm = normalizeDiscoveryText(rawLabel);
  for (const stem of KARAKA_STEMS) {
    if (norm.includes(stem)) return stem;
  }
  return null;
}

function buildConditionMatchTokens(rawCondition: string): string[] {
  const norm = normalizeDiscoveryText(rawCondition);
  if (!norm) return [];
  const out = new Set<string>([norm]);
  if (norm.includes('own sign') || norm.includes('swakshetra')) {
    out.add('own sign');
    out.add('swakshetra');
  }
  if (norm.includes('exalt')) {
    out.add('exalted');
    out.add('exaltation');
  }
  if (norm.includes('debilit')) {
    out.add('debilitated');
    out.add('debilitation');
  }
  if (norm.includes('retrograd')) {
    out.add('retrograde');
    out.add('retrogression');
  }
  if (norm.includes('combust')) {
    out.add('combust');
    out.add('combustion');
  }
  if (norm.includes('vargottama')) out.add('vargottama');
  if (norm.includes('gandanta')) out.add('gandanta');
  if (norm.includes('pushkara')) out.add('pushkara');
  if (norm.includes('mrityu')) out.add('mrityu bhaga');
  if (norm.includes('yuddha')) out.add('graha yuddha');
  if (norm.includes('neecha bhanga')) out.add('neecha bhanga');
  if (norm.includes('yogakaraka')) out.add('yogakaraka');
  if (norm.includes('maraka')) out.add('maraka');
  if (norm.includes('badhaka')) out.add('badhaka');
  return Array.from(out);
}

function entryHaystackMatchesPhrase(haystack: string, phrase: string): boolean {
  if (!phrase || phrase.length < 3) return false;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(haystack);
}

export function entryMatchesSelectedPlanet(
  item: {
    slug?: string | null;
    title?: string | null;
    shortTitle?: string | null;
    chartFactLabel?: string | null;
    category?: string | null;
    categoryKey?: string | null;
  },
  planet: KnowledgeDiscoverPlanetName,
  profile: KnowledgeDiscoverPlanetProfile | null
): boolean {
  const text = [item.slug, item.shortTitle, item.title, item.chartFactLabel]
    .filter(Boolean)
    .join(' ');
  const namedPlanets = extractPlanetNamesFromText(text);
  if (namedPlanets.includes(planet)) {
    return true;
  }
  // If an entry explicitly names specific planet(s) (e.g. "Saturn in Own Sign" or
  // "Sun is your Atmakaraka") and does not include `planet`, never bleed it into `planet`.
  if (namedPlanets.length > 0) {
    return false;
  }
  if (!profile) {
    return false;
  }

  const haystack = normalizeDiscoveryText(text);
  const slugLower = String(item.slug || '').toLowerCase();

  for (const yoga of profile.classicalYogas || []) {
    for (const variant of buildYogaOrDoshaSearchVariants(yoga)) {
      if (entryHaystackMatchesPhrase(haystack, variant)) {
        return true;
      }
    }
  }

  for (const dosha of profile.doshas || []) {
    for (const variant of buildYogaOrDoshaSearchVariants(dosha)) {
      if (entryHaystackMatchesPhrase(haystack, variant)) {
        return true;
      }
    }
  }

  for (const karaka of profile.jaiminiKarakas || []) {
    const stem = extractKarakaStem(karaka);
    if (stem && haystack.includes(stem)) {
      return true;
    }
  }

  const isConditionEntry =
    item.category === 'planetary_condition' ||
    item.categoryKey === 'special_placements' ||
    slugLower.includes('condition');
  if (isConditionEntry) {
    for (const cond of profile.specialConditions || []) {
      for (const tok of buildConditionMatchTokens(cond)) {
        if (entryHaystackMatchesPhrase(haystack, tok)) {
          return true;
        }
      }
    }
  }

  return false;
}

export function filterDiscoverFeedByPlanet(
  feed: KnowledgeSeekerFeedResponse,
  planet: KnowledgeDiscoverPlanetName,
  profile: KnowledgeDiscoverPlanetProfile | null
): KnowledgeSeekerFeedResponse {
  const cardBySlug = new Map<string, KnowledgeSeekerTopicCard>();
  for (const c of feed.topicCards) {
    cardBySlug.set(c.slug, c);
  }

  const filteredTopics = feed.topics.filter((t) => {
    const card = cardBySlug.get(t.slug);
    return entryMatchesSelectedPlanet(
      {
        slug: t.slug,
        title: t.title,
        shortTitle: t.shortTitle,
        chartFactLabel: t.chartFactLabel,
        category: t.category,
        categoryKey: card?.categoryKey,
      },
      planet,
      profile
    );
  });

  const filteredTopicCards = feed.topicCards.filter((c) =>
    entryMatchesSelectedPlanet(c, planet, profile)
  );

  const filteredLibrarySections = feed.librarySections.filter((sec) => {
    const card = cardBySlug.get(sec.slug);
    return entryMatchesSelectedPlanet(
      {
        slug: sec.slug,
        title: sec.title,
        chartFactLabel: sec.chartFactLabel,
        category: sec.category,
        categoryKey: card?.categoryKey,
      },
      planet,
      profile
    );
  });

  const allowedLibrarySlugs = new Set<string>([
    ...filteredTopics.map((t) => t.slug),
    ...filteredTopicCards.map((c) => c.slug),
    ...filteredLibrarySections.map((s) => s.slug),
  ]);

  const sectionVideoById = new Map<string, KnowledgeSeekerVideoCard>();
  for (const sec of filteredLibrarySections) {
    for (const v of sec.videos) {
      if (!sectionVideoById.has(v.id)) {
        sectionVideoById.set(v.id, v);
      }
    }
  }

  const dedupedFeed = new Map<string, KnowledgeSeekerVideoCard>();
  for (const v of feed.feedVideos) {
    if (
      allowedLibrarySlugs.has(v.primaryLibrarySlug) ||
      sectionVideoById.has(v.id) ||
      entryMatchesSelectedPlanet(
        {
          slug: v.primaryLibrarySlug,
          title: v.primaryLibraryTitle,
          chartFactLabel: v.chartFactLabel,
        },
        planet,
        profile
      )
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
  return {
    ...feed,
    topics: filteredTopics,
    topicCards: filteredTopicCards,
    librarySections: filteredLibrarySections,
    feedVideos: filteredFeedVideos,
    totalFeedVideos: filteredFeedVideos.length,
    hasMoreFeed: false,
  };
}

export type PlanetSnapshotCrossLinkKind =
  | 'dignity'
  | 'condition'
  | 'conjunction'
  | 'yoga'
  | 'dosha'
  | 'karaka'
  | 'divisional'
  | 'nakshatra';

export function findMatchingPlanetTopicSlug(
  label: string,
  kind: PlanetSnapshotCrossLinkKind,
  planet: KnowledgeDiscoverPlanetName,
  candidateTopics: ReadonlyArray<
    Pick<
      KnowledgeSeekerTopicChip,
      'slug' | 'title' | 'shortTitle' | 'chartFactLabel' | 'category'
    >
  >
): string | null {
  if (!label || candidateTopics.length === 0) return null;

  const inspectTopic = (
    t: Pick<
      KnowledgeSeekerTopicChip,
      'slug' | 'title' | 'shortTitle' | 'chartFactLabel' | 'category'
    >
  ) => {
    const raw = [t.slug, t.shortTitle, t.title, t.chartFactLabel]
      .filter(Boolean)
      .join(' ');
    const haystack = normalizeDiscoveryText(raw);
    const namedPlanets = extractPlanetNamesFromText(raw);
    const slugLower = t.slug.toLowerCase();
    return { t, haystack, namedPlanets, slugLower };
  };

  if (kind === 'conjunction') {
    const partnerPlanets = extractPlanetNamesFromText(label);
    const partner = partnerPlanets.find((p) => p !== planet);
    if (!partner) return null;
    for (const rawTopic of candidateTopics) {
      const { t, namedPlanets, slugLower, haystack } = inspectTopic(rawTopic);
      const isConj =
        t.category === 'planetary_relationship' ||
        slugLower.includes('conjunction') ||
        haystack.includes('conjunction');
      if (isConj && namedPlanets.includes(planet) && namedPlanets.includes(partner)) {
        return t.slug;
      }
    }
    return null;
  }

  if (kind === 'yoga' || kind === 'dosha') {
    const variants = buildYogaOrDoshaSearchVariants(label);
    if (variants.length === 0) return null;
    let genericHit: string | null = null;
    for (const rawTopic of candidateTopics) {
      const { t, namedPlanets, slugLower, haystack } = inspectTopic(rawTopic);
      if (namedPlanets.length > 0 && !namedPlanets.includes(planet)) continue;
      const isYogaOrDosha =
        t.category === 'yoga_dosha' ||
        slugLower.includes('yoga') ||
        slugLower.includes('dosha') ||
        haystack.includes('yoga') ||
        haystack.includes('dosha');
      if (!isYogaOrDosha) continue;
      if (variants.some((v) => entryHaystackMatchesPhrase(haystack, v))) {
        if (namedPlanets.includes(planet)) return t.slug;
        if (!genericHit) genericHit = t.slug;
      }
    }
    return genericHit;
  }

  if (kind === 'karaka') {
    const stem = extractKarakaStem(label);
    if (!stem) return null;
    let genericHit: string | null = null;
    for (const rawTopic of candidateTopics) {
      const { t, namedPlanets, slugLower, haystack } = inspectTopic(rawTopic);
      if (slugLower === 'vedic-jaimini-karakas') continue;
      if (namedPlanets.length > 0 && !namedPlanets.includes(planet)) continue;
      if (haystack.includes(stem)) {
        if (namedPlanets.includes(planet)) return t.slug;
        if (!genericHit) genericHit = t.slug;
      }
    }
    return genericHit;
  }

  if (kind === 'condition' || kind === 'dignity') {
    const tokens = buildConditionMatchTokens(label);
    if (tokens.length === 0) return null;
    // For Dignity (e.g. "Friendly", "Neutral", "Enemy"), only match if a planet-specific
    // condition/dignity topic explicitly matches both the planet and dignity token.
    let genericHit: string | null = null;
    for (const rawTopic of candidateTopics) {
      const { t, namedPlanets, slugLower, haystack } = inspectTopic(rawTopic);
      if (namedPlanets.length > 0 && !namedPlanets.includes(planet)) continue;
      const isCondition =
        t.category === 'planetary_condition' ||
        slugLower.includes('condition') ||
        slugLower.includes('yogakaraka') ||
        slugLower.includes('maraka') ||
        slugLower.includes('badhaka');
      if (!isCondition) continue;
      if (tokens.some((tok) => entryHaystackMatchesPhrase(haystack, tok))) {
        if (namedPlanets.includes(planet)) return t.slug;
        if (kind === 'condition' && !genericHit) genericHit = t.slug;
      }
    }
    return genericHit;
  }

  if (kind === 'divisional') {
    const normLabel = normalizeDiscoveryText(label);
    const vargaCode = normLabel.includes('d10')
      ? 'd10'
      : normLabel.includes('d9')
      ? 'd9'
      : null;
    if (!vargaCode) return null;
    const signMatch = ZODIAC_SIGN_TOKENS.find((s) =>
      entryHaystackMatchesPhrase(normLabel, s)
    );
    const houseMatch = normLabel.match(/\bh(1[0-2]|[1-9])\b/);
    const houseNum = houseMatch ? houseMatch[1] : null;
    if (!signMatch && !houseNum) return null;

    for (const rawTopic of candidateTopics) {
      const { t, namedPlanets, slugLower, haystack } = inspectTopic(rawTopic);
      if (!namedPlanets.includes(planet)) continue;
      const matchesVarga =
        vargaCode === 'd9'
          ? slugLower.includes('d9') ||
            haystack.includes('navamsa') ||
            entryHaystackMatchesPhrase(haystack, 'd9')
          : slugLower.includes('d10') ||
            haystack.includes('dashamsa') ||
            haystack.includes('dasamsa') ||
            entryHaystackMatchesPhrase(haystack, 'd10');
      if (!matchesVarga) continue;
      const matchesSign = signMatch
        ? entryHaystackMatchesPhrase(haystack, signMatch)
        : false;
      const matchesHouse = houseNum
        ? new RegExp(`(?:^|\\s)(?:h|house\\s*)?${houseNum}(?:st|nd|rd|th)?(?:\\s|$)`).test(
            haystack
          )
        : false;
      if (matchesSign || matchesHouse) {
        return t.slug;
      }
    }
    return null;
  }

  if (kind === 'nakshatra') {
    const nakNorm = normalizeDiscoveryText(label);
    if (!nakNorm || nakNorm === 'not available') return null;
    for (const rawTopic of candidateTopics) {
      const { t, namedPlanets, haystack } = inspectTopic(rawTopic);
      if (!namedPlanets.includes(planet)) continue;
      if (entryHaystackMatchesPhrase(haystack, nakNorm)) {
        return t.slug;
      }
    }
    return null;
  }

  return null;
}

export function buildAskCouncilPlanetPrompt(
  profile: KnowledgeDiscoverPlanetProfile
): string {
  const details: string[] = [
    profile.sign,
    profile.house,
    `${profile.nakshatra} (${profile.pada})`,
    `Dignity: ${profile.dignity}`,
  ];
  if (profile.functionalLordship.length > 0) {
    details.push(`Lordship & Role: ${profile.functionalLordship.join(', ')}`);
  }
  if (profile.specialConditions.length > 0) {
    details.push(`Conditions: ${profile.specialConditions.join(', ')}`);
  }
  if (profile.conjunctions.length > 0) {
    details.push(`Conjunct: ${profile.conjunctions.join(', ')}`);
  }
  if (profile.classicalYogas.length > 0) {
    details.push(`Yogas: ${profile.classicalYogas.slice(0, 3).join('; ')}`);
  }
  if (profile.doshas.length > 0) {
    details.push(`Doshas: ${profile.doshas.slice(0, 2).join('; ')}`);
  }
  if (profile.jaiminiKarakas.length > 0) {
    details.push(`Jaimini: ${profile.jaiminiKarakas.join(', ')}`);
  }
  if (profile.timing?.label) {
    details.push(`Timing: ${profile.timing.label}`);
  }
  return `Explain ${profile.planet} in my Vedic birth chart (${details.join(' · ')}) and what this means for my practical life themes and current timing.`;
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
