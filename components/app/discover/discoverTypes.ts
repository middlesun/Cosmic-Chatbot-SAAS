import {
  buildExploreFurtherLinks,
  buildExploreFurtherQuery,
  normalizeKnowledgeDiscoveryLens,
  resolveSupportingFoundationSlugs,
  type KnowledgeAdminVideoInspection,
  type KnowledgeChartApplicationFact,
  type KnowledgeCollectionScope,
  type KnowledgeDiscoveryLens,
  type KnowledgeDiscoveryViewMode,
  type KnowledgeLifeArea,
  type KnowledgePublicationMode,
  type KnowledgePublicationStatus,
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
  type KnowledgeVideoTimestamp,
} from '../../../lib/knowledgeTypes';

export {
  buildExploreFurtherLinks,
  buildExploreFurtherQuery,
  normalizeKnowledgeDiscoveryLens,
  resolveSupportingFoundationSlugs,
};

export type {
  KnowledgeAdminVideoInspection,
  KnowledgeChartApplicationFact,
  KnowledgeCollectionScope,
  KnowledgeDiscoveryLens,
  KnowledgeDiscoveryViewMode,
  KnowledgeLifeArea,
  KnowledgePublicationMode,
  KnowledgePublicationStatus,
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
  KnowledgeVideoTimestamp,
};

export interface DiscoverBrowseSavedState {
  profileId: string | null;
  lens: KnowledgeDiscoveryLens;
  activeCategory: string;
  activeTopicSlug: string | null;
  libraryRouteSlug?: string | null;
  viewMode: KnowledgeDiscoveryViewMode;
  searchQuery: string;
  seed: string;
  scrollTop: number;
}

export const DISCOVER_VIEW_MODE_PREF_KEY = 'cc_discover_view_mode_pref_v1';
export const DISCOVER_SAVED_STATE_KEY = 'cc_discover_browse_state_v1';
export const DISCOVER_ACTIVE_PROFILE_KEY = 'cc_discover_active_profile_v1';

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
