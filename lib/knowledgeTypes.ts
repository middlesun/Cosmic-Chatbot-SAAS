export type KnowledgeTradition = 'vedic' | 'western' | 'shared';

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

export interface KnowledgeMatchSpec {
  kind:
    | 'planet'
    | 'sign'
    | 'house'
    | 'ascendant'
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
    | 'custom';
  planet?: string;
  secondaryPlanet?: string;
  planets?: string[];
  house?: number;
  inHouse?: number;
  lordOfHouse?: number;
  sign?: string;
  ascendantSign?: string;
  nakshatra?: string;
  pada?: number;
  condition?: string;
  aspectType?: string;
  yogaName?: string;
  divisionalChart?: string;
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

export type KnowledgePublicationMode = 'broad' | 'curated';

export interface KnowledgeDiscoveryConfig {
  publicationMode: KnowledgePublicationMode;
}

export type KnowledgeDiscoveryLens = 'my_chart' | 'life_areas' | 'learn' | 'cosmic';

export type KnowledgeDiscoveryViewMode = 'feed' | 'library';

export type KnowledgeUserCollectionType = 'watch_later' | 'favourite' | 'watched';

export type KnowledgeMatchTier = 1 | 2 | 3;

export interface KnowledgeSeekerProfileSummary {
  id: string;
  name: string;
  shortName: string | null;
  isDefault: boolean;
  isActivated: boolean;
  ascendantSign: string | null;
  moonSign: string | null;
  currentDashaLabel: string | null;
}

export interface KnowledgeSeekerCategoryTab {
  key: string;
  label: string;
  videoCount: number;
  libraryCount: number;
}

export interface KnowledgeSeekerTopicChip {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  lifeAreas: KnowledgeLifeArea[];
  tier: KnowledgeMatchTier;
  chartFactLabel: string | null;
  videoCount: number;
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
  lifeAreas: KnowledgeLifeArea[];
  tier: KnowledgeMatchTier;
  chartFactLabel: string | null;
  totalVideos: number;
  videos: KnowledgeSeekerVideoCard[];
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
  categories: KnowledgeSeekerCategoryTab[];
  topics: KnowledgeSeekerTopicChip[];
  feedVideos: KnowledgeSeekerVideoCard[];
  librarySections: KnowledgeSeekerLibrarySection[];
  totalFeedVideos: number;
  hasMoreFeed: boolean;
}

export interface KnowledgeSeekerLibraryDetailResponse {
  profile: KnowledgeSeekerProfileSummary | null;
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

export interface KnowledgeAdminVideoInspection {
  videoId: string;
  publicationStatus: KnowledgePublicationStatus;
  classificationStatus: KnowledgeClassificationStatus;
  classificationEvidence: KnowledgeClassificationEvidence;
  editorialManualLock: boolean;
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

