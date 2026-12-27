export type KnowledgeTradition = 'vedic' | 'western' | 'shared';

export type KnowledgeCollectionScope = 'placement' | 'astrology';

export type KnowledgeLibraryCategory =
  | 'foundations'
  | 'planet_house'
  | 'planet_sign'
  | 'sign_house'
  | 'ascendant_lord'
  | 'house_lordship'
  | 'ascendant_conditional'
  | 'nakshatra'
  | 'nakshatra_pada'
  | 'planet_nakshatra'
  | 'planetary_condition'
  | 'planetary_relationship'
  | 'yoga_dosha'
  | 'divisional'
  | 'dasha_timing'
  | 'transit_principles'
  | 'specialised_method'
  | 'western_foundation'
  | 'western_placement'
  | 'western_aspect_condition'
  | 'custom';

export type KnowledgeLifeArea =
  | 'identity'
  | 'relationships'
  | 'career'
  | 'wealth'
  | 'family'
  | 'health'
  | 'education'
  | 'spirituality'
  | 'timing';

export type KnowledgeSourceType = 'channel' | 'playlist' | 'single_video';

export type KnowledgePublicationStatus =
  | 'imported'
  | 'classified'
  | 'needs_review'
  | 'approved'
  | 'excluded'
  | 'unavailable';

export type KnowledgeClassificationStatus =
  | 'clear'
  | 'ambiguous'
  | 'multi_subject'
  | 'unmatched'
  | 'playlist_conflict';

export type KnowledgeTeachingScope =
  | 'direct'
  | 'specialized_conditional'
  | 'comprehensive_multi';

export type KnowledgeAssignmentSource =
  | 'deterministic'
  | 'playlist'
  | 'manual'
  | 'bulk_import';

export type KnowledgeYouTubeAvailability =
  | 'ok'
  | 'unavailable'
  | 'private'
  | 'deleted';

export type KnowledgeImportJobStatus =
  | 'pending'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed';

export type KnowledgeApiErrorCategory =
  | 'invalid_credentials'
  | 'quota_exceeded'
  | 'unavailable_or_private'
  | 'forbidden_or_disabled'
  | 'network_or_upstream'
  | 'invalid_source_url';

export type KnowledgeContentChannel =
  | 'personal_chart'
  | 'transit_evergreen'
  | 'transit_forecast'
  | 'cosmic_library'
  | 'foundational';

export type KnowledgeApplicabilityMode =
  | 'general_educational'
  | 'exact_all'
  | 'any_of'
  | 'comprehensive_multi'
  | 'transit_evergreen'
  | 'transit_forecast'
  | 'cosmic_curated'
  | 'ambiguous_needs_review';

export type KnowledgeApplicabilityChartScope =
  | 'D1'
  | 'D9'
  | 'D10'
  | 'mixed'
  | 'general';

export interface KnowledgeApplicabilityClause {
  kind:
    | 'planet'
    | 'sign'
    | 'house'
    | 'ascendant'
    | 'ascendant_nakshatra'
    | 'planet_house'
    | 'planet_sign'
    | 'sign_house'
    | 'ascendant_lord'
    | 'house_lordship'
    | 'nakshatra'
    | 'nakshatra_pada'
    | 'planet_nakshatra'
    | 'condition'
    | 'conjunction'
    | 'aspect'
    | 'exchange'
    | 'dispositor'
    | 'yoga_dosha'
    | 'divisional_concept'
    | 'divisional_placement'
    | 'divisional_ascendant'
    | 'divisional_lordship'
    | 'divisional_conjunction'
    | 'mahadasha'
    | 'mahadasha_antardasha'
    | 'jaimini'
    | 'ashtakavarga'
    | 'kp'
    | 'transit'
    | 'concept'
    | 'cross_varga_lord'
    | 'varga_lord_d1_nakshatra'
    | 'karaka_in_varga'
    | 'aspect_relationship'
    | 'special_condition';
  divisionalChart?: string;
  targetVarga?: string;
  planet?: string;
  secondaryPlanet?: string;
  planets?: string[];
  house?: number;
  inHouse?: number;
  vargaHouse?: number;
  lordOfHouse?: number;
  sign?: string;
  ascendantSign?: string;
  nakshatra?: string;
  pada?: number;
  condition?: string;
  planetCondition?: string;
  functionalRole?: string;
  karakaCode?: string;
  aspectType?: string;
  mutualAspect?: boolean;
  targetHouse?: number;
  targetPlanet?: string;
  yogaName?: string;
  dashaPlanet?: string;
  antardashaPlanet?: string;
  methodTag?: string;
  conceptKey?: string;
}

export interface KnowledgeApplicabilityTransitMeta {
  year?: number | null;
  scope?: 'evergreen' | 'retrograde_direct' | 'dated_forecast';
  signs?: string[];
  planets?: string[];
  timeframeLabel?: string | null;
}

export interface KnowledgeVideoApplicabilityPredicate {
  version: 1;
  mode: KnowledgeApplicabilityMode;
  chartScope: KnowledgeApplicabilityChartScope;
  requiredClauses: KnowledgeApplicabilityClause[];
  anyOfClauses?: KnowledgeApplicabilityClause[];
  multiSubjectType?: 'all_houses' | 'all_signs' | 'all_nakshatras' | 'all_ascendants' | null;
  transitMeta?: KnowledgeApplicabilityTransitMeta;
  predicateSummary?: string;
}

export interface KnowledgeMatchSpec {
  kind:
    | 'planet'
    | 'sign'
    | 'house'
    | 'ascendant'
    | 'ascendant_nakshatra'
    | 'concept'
    | 'planet_house'
    | 'planet_sign'
    | 'sign_house'
    | 'ascendant_lord'
    | 'house_lordship'
    | 'ascendant_conditional'
    | 'nakshatra'
    | 'nakshatra_pada'
    | 'planet_nakshatra'
    | 'condition'
    | 'conjunction'
    | 'aspect'
    | 'exchange'
    | 'dispositor'
    | 'yoga_dosha'
    | 'divisional_concept'
    | 'divisional_placement'
    | 'divisional_ascendant'
    | 'divisional_lordship'
    | 'divisional_conjunction'
    | 'mahadasha'
    | 'mahadasha_antardasha'
    | 'dasha_concept'
    | 'transit_concept'
    | 'jaimini'
    | 'ashtakavarga'
    | 'kp'
    | 'western_sun_moon_rising'
    | 'western_element_modality'
    | 'western_planet_house'
    | 'western_planet_sign'
    | 'western_aspect'
    | 'western_condition'
    | 'western_transit'
    | 'cross_varga_lord'
    | 'varga_lord_d1_nakshatra'
    | 'karaka_in_varga'
    | 'aspect_relationship'
    | 'special_condition'
    | 'custom';
  planet?: string;
  secondaryPlanet?: string;
  planets?: string[];
  house?: number;
  inHouse?: number;
  vargaHouse?: number;
  lordOfHouse?: number;
  sign?: string;
  ascendantSign?: string;
  nakshatra?: string;
  pada?: number;
  condition?: string;
  planetCondition?: string;
  functionalRole?: string;
  karakaCode?: string;
  aspectType?: string;
  mutualAspect?: boolean;
  targetHouse?: number;
  targetPlanet?: string;
  yogaName?: string;
  divisionalChart?: string;
  targetVarga?: string;
  dashaPlanet?: string;
  antardashaPlanet?: string;
  element?: 'Fire' | 'Earth' | 'Air' | 'Water';
  modality?: 'Cardinal' | 'Fixed' | 'Mutable';
  methodTag?: string;
  conceptKey?: string;
}

export interface KnowledgeTeachingCondition {
  ascendantSign?: string;
  divisionalChart?: string;
  houseFrame?: 'whole_sign' | 'placidus' | 'sripati';
  customCondition?: string;
}

export interface KnowledgeVideoTimestamp {
  start_seconds: number;
  end_seconds?: number | null;
  label: string;
}

export interface KnowledgeClassificationEvidence {
  matchedFrom?: Array<'title' | 'playlist' | 'tags' | 'description' | 'channel_default'>;
  detectedEntities?: {
    planets?: string[];
    houses?: number[];
    signs?: string[];
    nakshatras?: string[];
    lordships?: Array<{ lordOfHouse: number; inHouse?: number }>;
    divisionalCharts?: string[];
    ascendantCondition?: string | null;
    yogas?: string[];
    dashas?: Array<{ level: 'md' | 'ad' | 'pd'; planet: string }>;
  };
  playlistConflictReason?: string | null;
  exclusionReason?: string | null;
  explanation?: string;
}

export interface KnowledgeImportCursor {
  sourceIndex?: number;
  phase?: 'discover' | 'hydrate' | 'done';
  pageToken?: string | null;
  uploadsPlaylistId?: string | null;
  pendingVideoIds?: string[];
  processedVideoIds?: string[];
  skipAlreadyImported?: boolean;
}

export interface KnowledgeImportCounters {
  discovered: number;
  retrieved: number;
  newlyAdded: number;
  existingRecognised: number;
  duplicatesSkipped: number;
  totalInSource: number | null;
  totalSelected: number | null;
  classified: number;
  needsReview: number;
  unavailable: number;
  excludedShortsOrHoroscopes: number;
  errors: number;
}

export interface KnowledgePreviewVideoItem {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  durationSec: number | null;
  publishedAt: string | null;
  channelId: string | null;
  channelTitle: string | null;
  position: number;
  sourceId: string;
  sourceType: KnowledgeSourceType;
  sourceTitle: string;
  isShortUrl: boolean;
  isShort: boolean;
  unavailable: boolean;
  alreadyImported: boolean;
  existingStatus: KnowledgePublicationStatus | null;
}

export interface KnowledgePreviewSourceSummary {
  sourceType: KnowledgeSourceType;
  youtubeSourceId: string;
  normalizedUrl: string;
  title: string;
  channelId: string | null;
  channelTitle: string | null;
  totalResultsInYouTube: number | null;
  fetchedCount: number;
  nextPageToken: string | null;
  uploadsPlaylistId: string | null;
}

export interface KnowledgeSourcePreviewResult {
  sources: KnowledgePreviewSourceSummary[];
  invalidInputs: Array<{ rawInput: string; error: string }>;
  items: KnowledgePreviewVideoItem[];
  summary: {
    totalInSources: number | null;
    fetchedCount: number;
    newCount: number;
    duplicateCount: number;
    shortCount: number;
    unavailableCount: number;
  };
}

export interface KnowledgeLibraryDefinition {
  slug: string;
  title: string;
  subtitle: string;
  category: KnowledgeLibraryCategory;
  tradition: KnowledgeTradition;
  life_areas: KnowledgeLifeArea[];
  match_spec_json: KnowledgeMatchSpec;
  aliases: string[];
  search_keywords: string[];
  parent_slug: string | null;
  sort_order: number;
  is_system_generated: boolean;
  is_active: boolean;
  editorial_notes: string;
  collection_scope?: KnowledgeCollectionScope;
  theme_group?: string;
  cover_accent?: string;
}

export interface KnowledgeLibraryRecord extends KnowledgeLibraryDefinition {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeSourceRecord {
  id: string;
  source_type: KnowledgeSourceType;
  youtube_source_id: string;
  normalized_url: string;
  title: string;
  channel_id: string | null;
  channel_title: string | null;
  default_tradition: KnowledgeTradition;
  default_library_slug: string | null;
  editorial_notes: string;
  is_enabled: boolean;
  last_imported_at: string | null;
  stats_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeVideoRecord {
  id: string;
  youtube_video_id: string;
  title: string;
  thumbnail_url: string;
  duration_sec: number | null;
  channel_id: string | null;
  channel_title: string | null;
  published_at: string | null;
  embeddable: boolean;
  yt_availability: KnowledgeYouTubeAvailability;
  yt_metadata_fetched_at: string | null;
  description_excerpt: string;
  tags_excerpt: string[];
  language: string;
  is_short: boolean;
  is_horoscope_or_ephemeral: boolean;
  publication_status: KnowledgePublicationStatus;
  classification_status: KnowledgeClassificationStatus;
  classification_evidence_json: KnowledgeClassificationEvidence;
  applicability_json?: KnowledgeVideoApplicabilityPredicate;
  content_channel?: KnowledgeContentChannel;
  transit_meta_json?: KnowledgeApplicabilityTransitMeta;
  editorial_notes: string;
  editorial_manual_lock: boolean;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeVideoLibraryLinkRecord {
  video_id: string;
  library_id: string;
  teaching_scope: KnowledgeTeachingScope;
  condition_json: KnowledgeTeachingCondition;
  assignment_source: KnowledgeAssignmentSource;
  is_locked_by_editor: boolean;
  editorial_rank: number;
  is_recommended_start: boolean;
  timestamps_json: KnowledgeVideoTimestamp[];
  editorial_note: string;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeImportJobRecord {
  id: string;
  source_id: string | null;
  status: KnowledgeImportJobStatus;
  input_urls_json: string[];
  cursor_json: KnowledgeImportCursor;
  counters_json: KnowledgeImportCounters;
  last_error_code: string | null;
  last_error_message: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeApiLogRecord {
  id: string;
  operation: string;
  quota_units_estimated: number;
  status_code: number | null;
  error_category: KnowledgeApiErrorCategory | null;
  error_message: string | null;
  context_json: Record<string, unknown>;
  created_at: string;
}

export const KNOWLEDGE_LIFE_AREAS: readonly KnowledgeLifeArea[] = [
  'identity',
  'relationships',
  'career',
  'wealth',
  'family',
  'health',
  'education',
  'spirituality',
  'timing',
] as const;

export const KNOWLEDGE_LIFE_AREA_LABELS: Record<KnowledgeLifeArea, string> = {
  identity: 'Identity & Personality',
  relationships: 'Relationships & Marriage',
  career: 'Career & Purpose',
  wealth: 'Wealth & Finances',
  family: 'Family & Home',
  health: 'Health & Wellbeing',
  education: 'Education & Learning',
  spirituality: 'Spirituality & Growth',
  timing: 'Timing & Life Chapters',
};

export type VedicBrowseCategoryKey =
  | 'all'
  | 'ascendant'
  | 'd9'
  | 'planets'
  | 'houses'
  | 'lordships'
  | 'nakshatras'
  | 'conjunctions'
  | 'aspects'
  | 'karakas'
  | 'yogas'
  | 'special_placements'
  | 'doshas'
  | 'dashas'
  | 'divisional'
  | 'learn';

export const VEDIC_BROWSE_CATEGORIES: ReadonlyArray<{
  key: VedicBrowseCategoryKey;
  label: string;
}> = [
  { key: 'all', label: 'All' },
  { key: 'ascendant', label: 'Ascendant' },
  { key: 'planets', label: 'Planets' },
  { key: 'lordships', label: 'Lordships' },
  { key: 'conjunctions', label: 'Conjunctions' },
  { key: 'houses', label: 'Houses' },
  { key: 'nakshatras', label: 'Nakshatras' },
  { key: 'd9', label: 'D9 Navamsa' },
  { key: 'aspects', label: 'Aspects' },
  { key: 'karakas', label: 'Karakas' },
  { key: 'yogas', label: 'Yogas' },
  { key: 'special_placements', label: 'Special Placements' },
  { key: 'doshas', label: 'Doshas' },
  { key: 'dashas', label: 'Dashas' },
  { key: 'learn', label: 'Foundations' },
] as const;

export type KnowledgePublicationMode = 'broad' | 'curated';

export interface KnowledgeDiscoveryConfig {
  publicationMode: KnowledgePublicationMode;
}

export type KnowledgeDiscoveryLens = 'my_chart' | 'life_areas' | 'transits' | 'astrology';

export function normalizeKnowledgeDiscoveryLens(
  raw: string | null | undefined
): KnowledgeDiscoveryLens {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'life_areas') return 'life_areas';
  if (val === 'transits' || val === 'transit' || val === 'horoscopes') return 'transits';
  if (val === 'astrology' || val === 'learn' || val === 'cosmic' || val === 'cosmic_library') {
    return 'astrology';
  }
  return 'my_chart';
}

export function slugifyKnowledgeThemeGroupKey(
  themeGroup: string | null | undefined
): string {
  const clean = String(themeGroup || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'general-astrology';
}

export const COSMIC_GENERIC_LIBRARY_CATEGORIES: readonly KnowledgeLibraryCategory[] = [
  'foundations',
  'nakshatra',
  'planetary_condition',
  'planetary_relationship',
  'yoga_dosha',
  'divisional',
  'dasha_timing',
  'transit_principles',
  'specialised_method',
] as const;

export interface CosmicSubcategoryDefinition {
  key: string;
  label: string;
}

export interface CosmicAreaDefinition {
  key: 'birth_chart' | 'vargas_systems' | 'timing_transits';
  label: string;
  subcategories: readonly CosmicSubcategoryDefinition[];
}

export const COSMIC_AREA_DEFINITIONS: readonly CosmicAreaDefinition[] = [
  {
    key: 'birth_chart',
    label: 'Birth Chart',
    subcategories: [
      { key: 'planets', label: 'Planets' },
      { key: 'signs', label: 'Signs' },
      { key: 'houses', label: 'Houses' },
      { key: 'nakshatras', label: 'Nakshatras' },
      { key: 'karakas', label: 'Karakas' },
      { key: 'yogas_doshas', label: 'Yogas & Doshas' },
      { key: 'aspects_conditions', label: 'Aspects & Conditions' },
      { key: 'foundations', label: 'Foundations' },
    ],
  },
  {
    key: 'vargas_systems',
    label: 'Vargas & Systems',
    subcategories: [
      { key: 'd9_navamsa', label: 'D9 Navamsa' },
      { key: 'divisional_charts', label: 'Divisional Charts' },
      { key: 'systems', label: 'Systems & Methods' },
    ],
  },
  {
    key: 'timing_transits',
    label: 'Timing & Transits',
    subcategories: [
      { key: 'dashas', label: 'Dashas' },
      { key: 'transits', label: 'Transits' },
    ],
  },
] as const;

export function isGenericCosmicEducationalLibrary(
  lib:
    | Pick<
        KnowledgeLibraryRecord,
        'slug' | 'category' | 'collection_scope' | 'tradition' | 'is_active' | 'match_spec_json'
      >
    | null
    | undefined
): boolean {
  if (!lib) return false;
  if (lib.is_active === false || lib.tradition === 'western') return false;
  if (lib.collection_scope === 'astrology') return false;
  if (lib.slug === 'vedic-transit-dated-forecasts') return false;

  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  const kind = spec.kind;
  if (spec.conceptKey === 'dated-transit-forecast') return false;

  if (
    spec.ascendantSign ||
    spec.lordOfHouse !== undefined ||
    spec.inHouse !== undefined ||
    spec.vargaHouse !== undefined ||
    spec.secondaryPlanet ||
    spec.targetPlanet ||
    spec.targetHouse !== undefined ||
    spec.targetVarga ||
    spec.pada !== undefined ||
    spec.dashaPlanet ||
    spec.antardashaPlanet ||
    (Array.isArray(spec.planets) && spec.planets.length > 0)
  ) {
    return false;
  }

  switch (lib.category) {
    case 'foundations':
      return (
        (kind === 'planet' || kind === 'sign' || kind === 'house' || kind === 'concept') &&
        !(kind === 'concept' && Boolean(spec.planet || spec.sign || spec.house))
      );
    case 'nakshatra':
      return kind === 'nakshatra' && !spec.planet && !spec.sign && !spec.house;
    case 'planetary_condition':
      return (
        (kind === 'condition' || kind === 'special_condition') &&
        !spec.planet &&
        !spec.sign &&
        !spec.house
      );
    case 'planetary_relationship':
      return (
        (kind === 'aspect' || kind === 'exchange' || kind === 'dispositor') &&
        !spec.sign &&
        !spec.house &&
        !spec.nakshatra
      );
    case 'yoga_dosha':
      return (
        kind === 'yoga_dosha' &&
        !spec.planet &&
        !spec.sign &&
        !spec.house &&
        !spec.nakshatra
      );
    case 'divisional':
      return kind === 'divisional_concept' && !spec.planet && !spec.sign && !spec.house;
    case 'dasha_timing':
      return kind === 'dasha_concept' && !spec.planet && !spec.sign && !spec.house;
    case 'transit_principles':
      return kind === 'transit_concept';
    case 'specialised_method':
      return (
        (kind === 'jaimini' || kind === 'ashtakavarga' || kind === 'kp') &&
        !spec.planet &&
        !spec.sign &&
        !spec.house &&
        !spec.nakshatra
      );
    default:
      return false;
  }
}

export interface CosmicLibraryHierarchyInfo {
  cosmicAreaKey: string;
  cosmicAreaLabel: string;
  cosmicSubcategoryKey?: string;
  cosmicSubcategoryLabel?: string;
  isGenericEntity: boolean;
  isCuratedTheme: boolean;
  themeGroup?: string;
}

export function resolveCosmicLibraryHierarchy(
  lib: Pick<
    KnowledgeLibraryRecord,
    | 'slug'
    | 'category'
    | 'collection_scope'
    | 'tradition'
    | 'is_active'
    | 'match_spec_json'
    | 'theme_group'
  >
): CosmicLibraryHierarchyInfo {
  if (lib.collection_scope === 'astrology') {
    const themeLabel = lib.theme_group?.trim() || 'General Astrology';
    return {
      cosmicAreaKey: slugifyKnowledgeThemeGroupKey(themeLabel),
      cosmicAreaLabel: themeLabel,
      isGenericEntity: false,
      isCuratedTheme: true,
      themeGroup: themeLabel,
    };
  }

  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  const kind = spec.kind;

  if (isGenericCosmicEducationalLibrary(lib)) {
    if (lib.category === 'foundations') {
      if (kind === 'planet') {
        return {
          cosmicAreaKey: 'birth_chart',
          cosmicAreaLabel: 'Birth Chart',
          cosmicSubcategoryKey: 'planets',
          cosmicSubcategoryLabel: 'Planets',
          isGenericEntity: true,
          isCuratedTheme: false,
        };
      }
      if (kind === 'sign') {
        return {
          cosmicAreaKey: 'birth_chart',
          cosmicAreaLabel: 'Birth Chart',
          cosmicSubcategoryKey: 'signs',
          cosmicSubcategoryLabel: 'Signs',
          isGenericEntity: true,
          isCuratedTheme: false,
        };
      }
      if (kind === 'house') {
        return {
          cosmicAreaKey: 'birth_chart',
          cosmicAreaLabel: 'Birth Chart',
          cosmicSubcategoryKey: 'houses',
          cosmicSubcategoryLabel: 'Houses',
          isGenericEntity: true,
          isCuratedTheme: false,
        };
      }
      return {
        cosmicAreaKey: 'birth_chart',
        cosmicAreaLabel: 'Birth Chart',
        cosmicSubcategoryKey: 'foundations',
        cosmicSubcategoryLabel: 'Foundations',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }

    if (lib.category === 'nakshatra') {
      return {
        cosmicAreaKey: 'birth_chart',
        cosmicAreaLabel: 'Birth Chart',
        cosmicSubcategoryKey: 'nakshatras',
        cosmicSubcategoryLabel: 'Nakshatras',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }

    if (lib.category === 'yoga_dosha') {
      return {
        cosmicAreaKey: 'birth_chart',
        cosmicAreaLabel: 'Birth Chart',
        cosmicSubcategoryKey: 'yogas_doshas',
        cosmicSubcategoryLabel: 'Yogas & Doshas',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }

    if (lib.category === 'planetary_condition' || lib.category === 'planetary_relationship') {
      return {
        cosmicAreaKey: 'birth_chart',
        cosmicAreaLabel: 'Birth Chart',
        cosmicSubcategoryKey: 'aspects_conditions',
        cosmicSubcategoryLabel: 'Aspects & Conditions',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }

    if (lib.category === 'divisional') {
      const divCode = String(spec.divisionalChart || '').trim().toUpperCase();
      if (divCode === 'D9' || lib.slug === 'vedic-divisional-d9') {
        return {
          cosmicAreaKey: 'vargas_systems',
          cosmicAreaLabel: 'Vargas & Systems',
          cosmicSubcategoryKey: 'd9_navamsa',
          cosmicSubcategoryLabel: 'D9 Navamsa',
          isGenericEntity: true,
          isCuratedTheme: false,
        };
      }
      return {
        cosmicAreaKey: 'vargas_systems',
        cosmicAreaLabel: 'Vargas & Systems',
        cosmicSubcategoryKey: 'divisional_charts',
        cosmicSubcategoryLabel: 'Divisional Charts',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }

    if (lib.category === 'dasha_timing') {
      return {
        cosmicAreaKey: 'timing_transits',
        cosmicAreaLabel: 'Timing & Transits',
        cosmicSubcategoryKey: 'dashas',
        cosmicSubcategoryLabel: 'Dashas',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }

    if (lib.category === 'transit_principles') {
      return {
        cosmicAreaKey: 'timing_transits',
        cosmicAreaLabel: 'Timing & Transits',
        cosmicSubcategoryKey: 'transits',
        cosmicSubcategoryLabel: 'Transits',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }

    if (lib.category === 'specialised_method') {
      if (kind === 'jaimini') {
        const mTag = String(spec.karakaCode || spec.methodTag || '').trim().toLowerCase();
        if (mTag === 'chara_dasha') {
          return {
            cosmicAreaKey: 'timing_transits',
            cosmicAreaLabel: 'Timing & Transits',
            cosmicSubcategoryKey: 'dashas',
            cosmicSubcategoryLabel: 'Dashas',
            isGenericEntity: true,
            isCuratedTheme: false,
          };
        }
        if (
          mTag === 'chara_karakas' ||
          mTag === 'karakas' ||
          mTag === 'atmakaraka' ||
          mTag === 'ak' ||
          mTag === 'amatyakaraka' ||
          mTag === 'amk' ||
          mTag === 'darakaraka' ||
          mTag === 'dk'
        ) {
          return {
            cosmicAreaKey: 'birth_chart',
            cosmicAreaLabel: 'Birth Chart',
            cosmicSubcategoryKey: 'karakas',
            cosmicSubcategoryLabel: 'Karakas',
            isGenericEntity: true,
            isCuratedTheme: false,
          };
        }
      }
      return {
        cosmicAreaKey: 'vargas_systems',
        cosmicAreaLabel: 'Vargas & Systems',
        cosmicSubcategoryKey: 'systems',
        cosmicSubcategoryLabel: 'Systems & Methods',
        isGenericEntity: true,
        isCuratedTheme: false,
      };
    }
  }

  return {
    cosmicAreaKey: 'birth_chart',
    cosmicAreaLabel: 'Birth Chart',
    cosmicSubcategoryKey: 'foundations',
    cosmicSubcategoryLabel: 'Foundations',
    isGenericEntity: false,
    isCuratedTheme: false,
  };
}

export type KnowledgeDiscoveryViewMode = 'feed' | 'library' | 'grid';

export type KnowledgeNavStyle = 'toggle' | 'grid';

export type KnowledgePresentationMode = 'feed' | 'library';

export type KnowledgeUserCollectionType = 'watch_later' | 'favourite' | 'watched';

export type KnowledgeMatchTier = 1 | 2 | 3;

export type KnowledgeTopicCardGroupKey =
  | 'ascendant'
  | 'planets_in_houses'
  | 'planets_in_signs'
  | 'houses'
  | 'lordships'
  | 'nakshatras'
  | 'jaimini_karakas'
  | 'karakas'
  | 'conjunctions'
  | 'd9'
  | 'aspects'
  | 'yogas'
  | 'special_placements'
  | 'doshas'
  | 'dashas'
  | 'divisional'
  | 'transits'
  | 'foundations';

export interface KnowledgeSeekerProfileSummary {
  id: string;
  name: string;
  shortName: string | null;
  isDefault: boolean;
  isActivated: boolean;
  ascendantSign: string | null;
  d9AscendantSign?: string | null;
  moonSign: string | null;
  currentDashaLabel: string | null;
}

export interface KnowledgeSeekerCategoryTab {
  key: string;
  label: string;
  videoCount: number;
  libraryCount: number;
  themeGroup?: string;
  cosmicAreaKey?: string;
  cosmicAreaLabel?: string;
  cosmicSubcategoryKey?: string;
  cosmicSubcategoryLabel?: string;
  subcategories?: KnowledgeSeekerCategoryTab[];
}

export interface KnowledgeSeekerTopicChip {
  slug: string;
  title: string;
  shortTitle?: string;
  beginnerCue?: string;
  subtitle: string;
  category: string;
  browseCategories?: string[];
  lifeAreas: KnowledgeLifeArea[];
  tier: KnowledgeMatchTier;
  chartFactLabel: string | null;
  videoCount: number;
  themeGroup?: string;
  coverAccent?: string;
  cosmicAreaKey?: string;
  cosmicAreaLabel?: string;
  cosmicSubcategoryKey?: string;
  cosmicSubcategoryLabel?: string;
}

export interface KnowledgeSeekerTopicCard {
  slug: string;
  title: string;
  shortTitle?: string;
  beginnerCue?: string;
  subtitle: string;
  category: KnowledgeLibraryCategory;
  categoryKey: KnowledgeTopicCardGroupKey | string;
  categoryLabel: string;
  browseCategories?: string[];
  chartFactLabel: string | null;
  tier: KnowledgeMatchTier;
  videoCount: number;
  lifeAreas: KnowledgeLifeArea[];
  collectionScope?: KnowledgeCollectionScope;
  themeGroup?: string;
  coverAccent?: string;
  cosmicAreaKey?: string;
  cosmicAreaLabel?: string;
  cosmicSubcategoryKey?: string;
  cosmicSubcategoryLabel?: string;
}

export interface KnowledgeSeekerVideoCard {
  id: string;
  youtubeVideoId: string;
  title: string;
  thumbnailUrl: string;
  durationSec: number | null;
  publishedAt: string | null;
  primaryLibrarySlug: string;
  primaryLibraryTitle: string;
  primaryLifeArea: KnowledgeLifeArea | null;
  primaryLifeAreaLabel: string | null;
  chartFactLabel: string | null;
  isRecommendedStart: boolean;
  editorialRank: number;
  publicationStatus: KnowledgePublicationStatus;
  transitScope?: 'evergreen_principles' | 'forecasts';
  isWatchLater: boolean;
  isFavourite: boolean;
  isWatched: boolean;
}

export interface KnowledgeSeekerLibrarySection {
  libraryId: string;
  slug: string;
  title: string;
  subtitle: string;
  category: KnowledgeLibraryCategory;
  browseCategories?: string[];
  lifeAreas: KnowledgeLifeArea[];
  tier: KnowledgeMatchTier;
  chartFactLabel: string | null;
  searchKeywords?: string[];
  totalVideos: number;
  videos: KnowledgeSeekerVideoCard[];
  foundationalVideos?: KnowledgeSeekerVideoCard[];
  collectionScope?: KnowledgeCollectionScope;
  themeGroup?: string;
  coverAccent?: string;
  cosmicAreaKey?: string;
  cosmicAreaLabel?: string;
  cosmicSubcategoryKey?: string;
  cosmicSubcategoryLabel?: string;
}

export interface KnowledgeAboutMePillarCard {
  key: 'ascendant' | 'sun' | 'moon' | 'd9Ascendant';
  title: string;
  sign: string | null;
  shortCue: string;
  librarySlug?: string | null;
}

export interface KnowledgeAboutMePillars {
  ascendant: KnowledgeAboutMePillarCard;
  sun: KnowledgeAboutMePillarCard;
  moon: KnowledgeAboutMePillarCard;
  d9Ascendant: KnowledgeAboutMePillarCard;
}

export type KnowledgeDiscoverPlanetName =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export interface KnowledgeDiscoverPlanetProfileAspects {
  housesAspected: string[];
  planetsAspected: string[];
  aspectedBy: string[];
}

export interface KnowledgeDiscoverPlanetProfileTiming {
  status: 'Active MD & AD' | 'Active Mahadasha' | 'Active Antardasha' | 'Upcoming / Inactive';
  label: string;
  currentDashaLabel: string | null;
}

export interface KnowledgeDiscoverPlanetProfile {
  planet: KnowledgeDiscoverPlanetName;
  sign: string;
  house: string;
  nakshatra: string;
  pada: string;
  dignity: string;
  specialConditions: string[];
  functionalLordship: string[];
  conjunctions: string[];
  aspects: KnowledgeDiscoverPlanetProfileAspects;
  classicalYogas: string[];
  doshas: string[];
  jaiminiKarakas: string[];
  divisionalCharts: string[];
  timing: KnowledgeDiscoverPlanetProfileTiming;
}

export interface KnowledgeSeekerFeedResponse {
  profile: KnowledgeSeekerProfileSummary | null;
  tradition: 'vedic';
  publicationMode: KnowledgePublicationMode;
  lens: KnowledgeDiscoveryLens;
  viewMode: KnowledgeDiscoveryViewMode;
  activeCategory: string;
  activeTopicSlug: string | null;
  seed: string;
  aboutMePillars?: KnowledgeAboutMePillars | null;
  planetProfiles?: KnowledgeDiscoverPlanetProfile[] | null;
  categories: KnowledgeSeekerCategoryTab[];
  topics: KnowledgeSeekerTopicChip[];
  topicCards: KnowledgeSeekerTopicCard[];
  feedVideos: KnowledgeSeekerVideoCard[];
  librarySections: KnowledgeSeekerLibrarySection[];
  totalFeedVideos: number;
  hasMoreFeed: boolean;
  context?: KnowledgeSeekerContextResponse;
}

export interface KnowledgeSeekerLibraryDetailResponse {
  profile: KnowledgeSeekerProfileSummary | null;
  planetProfiles?: KnowledgeDiscoverPlanetProfile[] | null;
  publicationMode: KnowledgePublicationMode;
  library: KnowledgeSeekerLibrarySection;
}

export interface KnowledgeChartApplicationFact {
  title: string;
  detail: string;
  librarySlug: string;
  libraryTitle: string;
  tier: KnowledgeMatchTier;
}

export interface KnowledgeAdminChartEvaluation {
  matchesActiveChart: boolean;
  reason: string;
  libraryEvaluations?: Array<{
    librarySlug: string;
    libraryTitle: string;
    satisfied: boolean;
    reason: string;
  }>;
}

export interface KnowledgeAdminVideoInspection {
  videoId: string;
  publicationStatus: KnowledgePublicationStatus;
  classificationStatus: KnowledgeClassificationStatus;
  classificationEvidence: KnowledgeClassificationEvidence;
  editorialManualLock: boolean;
  applicability?: KnowledgeVideoApplicabilityPredicate | null;
  contentChannel?: KnowledgeContentChannel | null;
  transitMeta?: KnowledgeApplicabilityTransitMeta | null;
  chartEvaluation?: KnowledgeAdminChartEvaluation;
  linkedLibraries: Array<{
    libraryId: string;
    slug: string;
    title: string;
    category: KnowledgeLibraryCategory;
    assignmentSource: KnowledgeAssignmentSource;
    isLockedByEditor: boolean;
    isRecommendedStart: boolean;
    editorialRank: number;
  }>;
}

export interface KnowledgeSeekerWatchResponse {
  profile: KnowledgeSeekerProfileSummary | null;
  planetProfiles?: KnowledgeDiscoverPlanetProfile[] | null;
  publicationMode: KnowledgePublicationMode;
  preferredVideoLanguage: string;
  video: {
    id: string;
    youtubeVideoId: string;
    title: string;
    thumbnailUrl: string;
    durationSec: number | null;
    channelTitle: string | null;
    publishedAt: string | null;
    youtubeWatchUrl: string;
    publicationStatus: KnowledgePublicationStatus;
    timestamps: KnowledgeVideoTimestamp[];
    isWatchLater: boolean;
    isFavourite: boolean;
    isWatched: boolean;
  };
  chartApplicationFacts: KnowledgeChartApplicationFact[];
  relatedLibraries: Array<{
    libraryId: string;
    slug: string;
    title: string;
    subtitle: string;
    category: KnowledgeLibraryCategory;
    chartFactLabel: string | null;
    videoCount: number;
  }>;
  adminInspection?: KnowledgeAdminVideoInspection;
}

export interface KnowledgeSeekerContextResponse {
  profiles: KnowledgeSeekerProfileSummary[];
  activeProfileId: string | null;
  preferredVideoLanguage: string;
  publicationMode: KnowledgePublicationMode;
  isAdmin: boolean;
  collectionCounts: {
    watchLater: number;
    favourite: number;
    watched: number;
  };
}

export function buildExploreFurtherQuery(input: {
  title: string;
  searchKeywords?: string[] | null;
}): string {
  const firstKw = Array.isArray(input.searchKeywords)
    ? input.searchKeywords.find((k) => typeof k === 'string' && k.trim().length > 0)?.trim()
    : '';
  if (firstKw) {
    return firstKw;
  }
  const cleanTitle = String(input.title || '').trim();
  if (!cleanTitle) {
    return 'vedic astrology';
  }
  if (/vedic\s+astrology/i.test(cleanTitle)) {
    return cleanTitle;
  }
  return `${cleanTitle} vedic astrology`;
}

export function buildExploreFurtherLinks(input: {
  title: string;
  searchKeywords?: string[] | null;
}): {
  query: string;
  googleUrl: string;
  youtubeUrl: string;
  youtubeShortsUrl: string;
} {
  const query = buildExploreFurtherQuery(input);
  const encoded = encodeURIComponent(query);
  return {
    query,
    googleUrl: `https://www.google.com/search?q=${encoded}`,
    youtubeUrl: `https://www.youtube.com/results?search_query=${encoded}`,
    youtubeShortsUrl: `https://www.youtube.com/results?search_query=${encoded}+%23shorts`,
  };
}

const FOUNDATIONAL_HOUSE_ORDINALS = [
  '1st', '2nd', '3rd', '4th', '5th', '6th',
  '7th', '8th', '9th', '10th', '11th', '12th',
] as const;

function slugifyFoundationPart(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function houseOrdinalForFoundation(houseNum: unknown): string | null {
  const n = Number(houseNum);
  if (!Number.isInteger(n) || n < 1 || n > 12) return null;
  return FOUNDATIONAL_HOUSE_ORDINALS[n - 1];
}

/**
 * Deterministically resolves pure supporting beginner/foundational library slugs
 * strictly scoped to the target library's direct component entities and its specific
 * astrological concept (never blanket-injecting Birth Chart Basics, Ascendant Foundations,
 * house-group surveys, or automatic D9 Vargottama).
 */
export function resolveSupportingFoundationSlugs(
  lib: Pick<KnowledgeLibraryRecord, 'slug' | 'category' | 'parent_slug' | 'match_spec_json'>
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (slug?: string | null) => {
    if (!slug) return;
    const clean = slug.trim();
    if (!clean || clean === lib.slug || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };

  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  const isAscendantTopic =
    spec.kind === 'ascendant' ||
    spec.kind === 'ascendant_nakshatra' ||
    spec.kind === 'ascendant_lord' ||
    spec.kind === 'ascendant_conditional' ||
    lib.slug.startsWith('vedic-ascendant-');
  const isHouseGroupConceptParent = (slug: string) =>
    slug === 'vedic-concept-kendra-houses' ||
    slug === 'vedic-concept-trikona-houses' ||
    slug === 'vedic-concept-dusthana-houses' ||
    slug === 'vedic-concept-upachaya-houses';

  const isPureFoundationParent =
    typeof lib.parent_slug === 'string' &&
    lib.parent_slug !== 'vedic-concept-birth-chart-basics' &&
    !isHouseGroupConceptParent(lib.parent_slug) &&
    (lib.parent_slug !== 'vedic-ascendant-foundations' || isAscendantTopic) &&
    (!lib.parent_slug.startsWith('vedic-mahadasha-') || spec.kind === 'mahadasha_antardasha') &&
    (lib.parent_slug.startsWith('vedic-concept-') ||
      lib.parent_slug === 'vedic-ascendant-foundations' ||
      lib.parent_slug === 'vedic-aspects-drishti-basics' ||
      lib.parent_slug.startsWith('vedic-mahadasha-') ||
      lib.parent_slug.startsWith('vedic-role-') ||
      /^vedic-(?:house|planet|sign|nakshatra|divisional|condition)-[a-z0-9-]+$/.test(lib.parent_slug));

  if (isPureFoundationParent) {
    add(lib.parent_slug);
  }

  const addHouse = (h: unknown) => {
    if (spec.kind === 'house') return;
    const ord = houseOrdinalForFoundation(h);
    if (ord) {
      add(`vedic-house-${ord}`);
    }
  };

  // Karaka-in-Varga / Karakamsha: scope to the specific Karaka overview + sign/divisional chart
  if (spec.kind === 'karaka_in_varga') {
    const code = String(spec.karakaCode || spec.methodTag || '').trim().toLowerCase();
    if (code === 'ak' || code === 'atmakaraka') add('vedic-jaimini-atmakaraka');
    else if (code === 'amk' || code === 'amatyakaraka') add('vedic-jaimini-amatyakaraka');
    else if (code === 'dk' || code === 'darakaraka') add('vedic-jaimini-darakaraka');
    add('vedic-jaimini-karakas');
    const targetVargaSlug = slugifyFoundationPart(spec.targetVarga || spec.divisionalChart || '');
    if (targetVargaSlug && /^d\d+$/.test(targetVargaSlug)) {
      add(`vedic-divisional-${targetVargaSlug}`);
    }
    if (spec.sign) {
      add(`vedic-sign-${slugifyFoundationPart(spec.sign)}`);
    }
    return out;
  }

  // Divisional charts & cross-varga libraries: scope ONLY to vedic-divisional-<code_lower>
  // (plus vedic-condition-vargottama ONLY when the target library itself is Vargottama).
  if (
    spec.divisionalChart ||
    spec.targetVarga ||
    spec.kind === 'divisional_concept' ||
    spec.kind === 'divisional_placement' ||
    spec.kind === 'divisional_ascendant' ||
    spec.kind === 'divisional_lordship' ||
    spec.kind === 'divisional_conjunction' ||
    spec.kind === 'cross_varga_lord' ||
    spec.kind === 'varga_lord_d1_nakshatra'
  ) {
    const rawDiv = spec.targetVarga || spec.divisionalChart || 'd9';
    const divSlug = slugifyFoundationPart(rawDiv);
    if (divSlug) add(`vedic-divisional-${divSlug}`);
    const condNorm = String(spec.condition || spec.planetCondition || '').trim().toLowerCase();
    if (condNorm === 'vargottama' || lib.slug.includes('vargottama')) {
      add('vedic-condition-vargottama');
    }
  }

  if (
    spec.kind === 'ascendant' ||
    spec.kind === 'ascendant_nakshatra' ||
    spec.kind === 'ascendant_lord' ||
    spec.kind === 'ascendant_conditional'
  ) {
    add('vedic-ascendant-foundations');
    add('vedic-house-1st');
  }

  if (spec.kind === 'house_lordship') {
    add('vedic-concept-functional-nature');
  }

  if (spec.kind === 'conjunction' || spec.kind === 'aspect' || spec.kind === 'aspect_relationship') {
    add('vedic-aspects-drishti-basics');
  }

  if (lib.category === 'transit_principles' || spec.kind === 'transit_concept') {
    add('vedic-gochar-principles');
  }

  if (spec.kind === 'jaimini') {
    const mTag = String(spec.methodTag || '').trim().toLowerCase();
    if (mTag === 'atmakaraka' || mTag === 'amatyakaraka' || mTag === 'darakaraka') {
      add('vedic-jaimini-karakas');
    }
  }

  if (spec.house !== undefined) addHouse(spec.house);
  if (spec.lordOfHouse !== undefined) addHouse(spec.lordOfHouse);
  if (spec.inHouse !== undefined) addHouse(spec.inHouse);
  if (spec.vargaHouse !== undefined) addHouse(spec.vargaHouse);
  if (spec.targetHouse !== undefined) addHouse(spec.targetHouse);

  if (spec.kind === 'mahadasha_antardasha' && spec.dashaPlanet) {
    add(`vedic-mahadasha-${slugifyFoundationPart(spec.dashaPlanet)}`);
  }

  if (spec.planet && spec.kind !== 'planet') {
    add(`vedic-planet-${slugifyFoundationPart(spec.planet)}`);
  }
  if (spec.secondaryPlanet) {
    add(`vedic-planet-${slugifyFoundationPart(spec.secondaryPlanet)}`);
  }
  if (spec.targetPlanet) {
    add(`vedic-planet-${slugifyFoundationPart(spec.targetPlanet)}`);
  }
  if (Array.isArray(spec.planets)) {
    for (const p of spec.planets) {
      add(`vedic-planet-${slugifyFoundationPart(p)}`);
    }
  }

  if (spec.dashaPlanet) {
    add(`vedic-planet-${slugifyFoundationPart(spec.dashaPlanet)}`);
  }
  if (spec.antardashaPlanet) {
    add(`vedic-planet-${slugifyFoundationPart(spec.antardashaPlanet)}`);
  }

  if (spec.sign && spec.kind !== 'sign') {
    add(`vedic-sign-${slugifyFoundationPart(spec.sign)}`);
  } else if (spec.ascendantSign && spec.kind === 'ascendant') {
    add(`vedic-sign-${slugifyFoundationPart(spec.ascendantSign)}`);
  }
  if (spec.ascendantSign && spec.kind === 'ascendant_conditional') {
    add(`vedic-ascendant-${slugifyFoundationPart(spec.ascendantSign)}`);
  }

  if (spec.nakshatra && spec.kind !== 'nakshatra') {
    add(`vedic-nakshatra-${slugifyFoundationPart(spec.nakshatra)}`);
  }

  if ((spec.kind === 'condition' || spec.kind === 'special_condition') && spec.condition) {
    const baseCond = slugifyFoundationPart(spec.condition);
    if (baseCond === 'exalted' || baseCond === 'exaltation') add('vedic-condition-exaltation');
    else if (baseCond === 'debilitated' || baseCond === 'debilitation') add('vedic-condition-debilitation');
    else if (baseCond === 'combust' || baseCond === 'combustion') add('vedic-condition-combustion');
    else if (baseCond === 'retrograde' || baseCond === 'retrogression') add('vedic-condition-retrogression');
    else if (baseCond === 'own-sign' || baseCond === 'own_sign') add('vedic-condition-own-sign');
    else if (baseCond === 'pushkara-navamsha' || baseCond === 'pushkara-bhaga') add('vedic-condition-pushkara');
    else if (baseCond) add(`vedic-condition-${baseCond}`);
  }

  return out;
}

const CHART_SEARCH_STOP_TOKENS = new Set([
  'in',
  'of',
  'the',
  'for',
  'and',
  'or',
  'to',
  'on',
  'with',
  'at',
  'by',
  'my',
  'chart',
]);

const CHART_SEARCH_TOKEN_SYNONYMS: Record<string, string[]> = {
  '1': ['1st', 'first', 'house 1'],
  '1st': ['1st', 'first', 'house 1'],
  first: ['first', '1st', 'house 1'],
  '2': ['2nd', 'second', 'house 2'],
  '2nd': ['2nd', 'second', 'house 2'],
  second: ['second', '2nd', 'house 2'],
  '3': ['3rd', 'third', 'house 3'],
  '3rd': ['3rd', 'third', 'house 3'],
  third: ['third', '3rd', 'house 3'],
  '4': ['4th', 'fourth', 'house 4'],
  '4th': ['4th', 'fourth', 'house 4'],
  fourth: ['fourth', '4th', 'house 4'],
  '5': ['5th', 'fifth', 'house 5'],
  '5th': ['5th', 'fifth', 'house 5'],
  fifth: ['fifth', '5th', 'house 5'],
  '6': ['6th', 'sixth', 'house 6'],
  '6th': ['6th', 'sixth', 'house 6'],
  sixth: ['sixth', '6th', 'house 6'],
  '7': ['7th', 'seventh', 'house 7'],
  '7th': ['7th', 'seventh', 'house 7'],
  seventh: ['seventh', '7th', 'house 7'],
  '8': ['8th', 'eighth', 'house 8'],
  '8th': ['8th', 'eighth', 'house 8'],
  eighth: ['eighth', '8th', 'house 8'],
  '9': ['9th', 'ninth', 'house 9'],
  '9th': ['9th', 'ninth', 'house 9'],
  ninth: ['ninth', '9th', 'house 9'],
  '10': ['10th', 'tenth', 'house 10'],
  '10th': ['10th', 'tenth', 'house 10'],
  tenth: ['tenth', '10th', 'house 10'],
  '11': ['11th', 'eleventh', 'house 11'],
  '11th': ['11th', 'eleventh', 'house 11'],
  eleventh: ['eleventh', '11th', 'house 11'],
  '12': ['12th', 'twelfth', 'house 12'],
  '12th': ['12th', 'twelfth', 'house 12'],
  twelfth: ['twelfth', '12th', 'house 12'],
  lagna: ['lagna', 'ascendant'],
  ascendant: ['ascendant', 'lagna'],
  asc: ['ascendant', 'lagna'],
  d1: ['d1', 'rashi', 'lagna'],
  d9: ['d9', 'navamsa'],
  navamsa: ['navamsa', 'd9'],
  d10: ['d10', 'dashamsa'],
  dashamsa: ['dashamsa', 'd10'],
  ak: ['ak', 'atmakaraka'],
  atmakaraka: ['atmakaraka', 'ak'],
  amk: ['amk', 'amatyakaraka'],
  amatyakaraka: ['amatyakaraka', 'amk'],
  dk: ['dk', 'darakaraka'],
  darakaraka: ['darakaraka', 'dk'],
  lord: ['lord', 'ruler'],
  ruler: ['ruler', 'lord'],
  mahadasha: ['mahadasha', 'dasha'],
  antardasha: ['antardasha', 'bhukti'],
  bhukti: ['bhukti', 'antardasha'],
  vakri: ['vakri', 'retrograde'],
  retrograde: ['retrograde', 'vakri'],
  saturn: ['saturn', 'shani'],
  shani: ['shani', 'saturn'],
  jupiter: ['jupiter', 'guru', 'brihaspati'],
  guru: ['guru', 'jupiter'],
  mars: ['mars', 'mangal', 'mangala'],
  mangal: ['mangal', 'mars'],
  venus: ['venus', 'shukra'],
  shukra: ['shukra', 'venus'],
  mercury: ['mercury', 'budha'],
  budha: ['budha', 'mercury'],
  moon: ['moon', 'chandra'],
  chandra: ['chandra', 'moon'],
  sun: ['sun', 'surya'],
  surya: ['surya', 'sun'],
  rahu: ['rahu', 'north node'],
  ketu: ['ketu', 'south node'],
};

function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[-–—_/:,.()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ChartSearchCandidate {
  videoTitle?: string | null;
  libraryTitle?: string | null;
  librarySubtitle?: string | null;
  librarySlug?: string | null;
  themeGroup?: string | null;
  coverAccent?: string | null;
  aliases?: string[] | null;
  searchKeywords?: string[] | null;
  chartFactLabel?: string | null;
  categoryLabels?: string[] | null;
  lifeAreaLabels?: string[] | null;
  beginnerCue?: string | null;
  matchSpec?: KnowledgeMatchSpec | null;
  applicabilityClauses?: KnowledgeApplicabilityClause[] | null;
}

function collectSpecOrClauseParts(
  item?: KnowledgeMatchSpec | KnowledgeApplicabilityClause | null
): string[] {
  if (!item) return [];
  const parts: string[] = [];
  if (item.kind) parts.push(item.kind.replace(/_/g, ' '));
  if (item.kind === 'ascendant_lord') {
    parts.push('ascendant lord', 'lagna lord', '1st lord', 'first lord');
  }
  if (item.planet) parts.push(item.planet);
  if (item.secondaryPlanet) parts.push(item.secondaryPlanet);
  if (item.targetPlanet) parts.push(item.targetPlanet);
  if (Array.isArray(item.planets)) parts.push(...item.planets);
  for (const h of [item.house, item.inHouse, item.lordOfHouse, item.targetHouse, item.vargaHouse]) {
    if (typeof h === 'number' && Number.isInteger(h) && h >= 1 && h <= 12) {
      parts.push(`house ${h}`, FOUNDATIONAL_HOUSE_ORDINALS[h - 1]);
    }
  }
  if (typeof item.lordOfHouse === 'number' && item.lordOfHouse >= 1 && item.lordOfHouse <= 12) {
    parts.push(
      `${FOUNDATIONAL_HOUSE_ORDINALS[item.lordOfHouse - 1]} lord`,
      `house ${item.lordOfHouse} lord`
    );
  }
  if (item.sign) parts.push(item.sign);
  if (item.ascendantSign) parts.push(`${item.ascendantSign} ascendant`, `${item.ascendantSign} lagna`);
  if (item.nakshatra) parts.push(item.nakshatra, `${item.nakshatra} nakshatra`);
  if (item.pada) parts.push(`pada ${item.pada}`);
  if (item.yogaName) parts.push(item.yogaName.replace(/_/g, ' '));
  if (item.condition) parts.push(item.condition.replace(/_/g, ' '));
  if (item.planetCondition) parts.push(item.planetCondition.replace(/_/g, ' '));
  if (item.functionalRole) parts.push(item.functionalRole.replace(/_/g, ' '));
  if (item.divisionalChart) parts.push(item.divisionalChart);
  if (item.targetVarga) parts.push(item.targetVarga);
  if (item.dashaPlanet) parts.push(item.dashaPlanet, `${item.dashaPlanet} mahadasha`);
  if (item.antardashaPlanet) parts.push(item.antardashaPlanet, `${item.antardashaPlanet} antardasha`);
  if (item.karakaCode) parts.push(item.karakaCode);
  if (item.methodTag) parts.push(item.methodTag.replace(/_/g, ' '));
  if (item.aspectType) parts.push(item.aspectType);
  if (item.conceptKey) parts.push(item.conceptKey.replace(/_/g, ' '));
  return parts;
}

function collectMatchSpecSearchParts(spec?: KnowledgeMatchSpec | null): string[] {
  return collectSpecOrClauseParts(spec);
}

function collectApplicabilityClauseSearchParts(
  clauses?: KnowledgeApplicabilityClause[] | null
): string[] {
  if (!Array.isArray(clauses) || clauses.length === 0) return [];
  const parts: string[] = [];
  for (const clause of clauses) {
    parts.push(...collectSpecOrClauseParts(clause));
  }
  return parts;
}

/**
 * Chart-only multi-token semantic search matcher.
 * Assumes candidate video has ALREADY been filtered through chart applicability
 * (`doesVideoSatisfyChart()` / matched libraries) for the selected profile.
 */
export function matchesChartSearchQuery(
  rawQuery: string,
  candidate: ChartSearchCandidate
): boolean {
  const trimmedLower = rawQuery.trim().toLowerCase();
  if (!trimmedLower) return true;

  const rawFields = [
    candidate.videoTitle || '',
    candidate.libraryTitle || '',
    candidate.librarySubtitle || '',
    candidate.librarySlug || '',
    candidate.themeGroup || '',
    candidate.coverAccent || '',
    candidate.chartFactLabel || '',
    candidate.beginnerCue || '',
    ...(candidate.aliases || []),
    ...(candidate.searchKeywords || []),
    ...(candidate.categoryLabels || []),
    ...(candidate.lifeAreaLabels || []),
    ...collectMatchSpecSearchParts(candidate.matchSpec),
    ...collectApplicabilityClauseSearchParts(candidate.applicabilityClauses),
  ];

  const rawJoined = rawFields.join(' ').toLowerCase();
  if (rawJoined.includes(trimmedLower)) {
    return true;
  }

  const normalizedCorpus = normalizeSearchText(rawJoined);
  if (!normalizedCorpus) return false;

  const normalizedQuery = normalizeSearchText(trimmedLower);
  if (!normalizedQuery) return true;
  if (normalizedCorpus.includes(normalizedQuery)) {
    return true;
  }

  const paddedCorpus = ` ${normalizedCorpus} `;
  const rawTokens = normalizedQuery.split(' ').filter(Boolean);
  const meaningfulTokens = rawTokens.filter((t) => !CHART_SEARCH_STOP_TOKENS.has(t));
  const tokensToCheck = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;

  return tokensToCheck.every((token) => {
    const variants = CHART_SEARCH_TOKEN_SYNONYMS[token] || [token];
    return variants.some((variant) => {
      // Short or house-digit variants require token boundaries so 'house 1' never matches 'house 10'
      if (variant.length <= 2 || /\d$/.test(variant) || /^\d+(?:st|nd|rd|th)$/.test(variant)) {
        return paddedCorpus.includes(` ${variant} `);
      }
      return normalizedCorpus.includes(variant);
    });
  });
}

const DOSHA_SLUG_OR_NAME_TOKENS = [
  'manglik',
  'kuja-dosha',
  'mangal-dosha',
  'kaal-sarp',
  'kalsarp',
  'pitru-dosha',
  'pitra-dosha',
  'pitri-dosha',
  'punarphoo',
  'punarphu',
  'daridra',
  'kemadruma',
  'shrapit',
  'grahan',
  'angarak',
  'vish-yoga',
  'visha-yoga',
  'vish-dosha',
  'visha-dosha',
  'guru-chandal',
  'chandal-yoga',
  'chandal-dosha',
  'papakartari',
  'papa-kartari',
  '7l-dusthana',
  '7l_dusthana',
  '2l-in-12h',
  '2l_in_12h',
  '10l-combust',
  '10l_combust',
] as const;

export function isDoshaLibraryOrSlug(
  input:
    | string
    | {
        slug?: string | null;
        title?: string | null;
        category?: string | null;
        match_spec_json?: KnowledgeMatchSpec | null;
      }
    | null
    | undefined
): boolean {
  if (!input) return false;
  const slug = (typeof input === 'string' ? input : input.slug || '').trim().toLowerCase();
  const title = (typeof input === 'string' ? '' : input.title || '').trim().toLowerCase();
  const spec = typeof input === 'string' ? null : input.match_spec_json || null;
  const yogaName = String(spec?.yogaName || '').trim().toLowerCase();
  const category = typeof input === 'string' ? '' : String(input.category || '').trim().toLowerCase();

  for (const candidate of [slug, yogaName]) {
    if (!candidate) continue;
    if (candidate.includes('dosha')) {
      return true;
    }
    if (DOSHA_SLUG_OR_NAME_TOKENS.some((tok) => candidate.includes(tok))) {
      return true;
    }
  }

  if (category === 'yoga_dosha' || spec?.kind === 'yoga_dosha') {
    if (/\bdosha\b|\baffliction\b/i.test(title)) {
      return true;
    }
    const normTitle = title.replace(/[^a-z0-9]+/g, '-');
    if (title && !title.includes('shubha') && DOSHA_SLUG_OR_NAME_TOKENS.some((tok) => normTitle.includes(tok))) {
      return true;
    }
  }

  return false;
}
