import { getSupabaseAssetUrl, getSupabaseImageUrl } from '../../../lib/supabaseAssets';
import flagshipLifePortraitPlate from '../../../src/assets/images/flagship_life_portrait_plate.jpg';
import flagshipChartIntelligencePlate from '../../../src/assets/images/flagship_chart_intelligence_plate.jpg';
import flagshipChartInsightsPlate from '../../../src/assets/images/flagship_chart_insights_plate.jpg';
import flagshipBirthChartsPlate from '../../../src/assets/images/flagship_birth_charts_clean_1798651860571.jpg';

export type CouncilTraditionId = 'vedic' | 'western' | 'tarot' | 'numerology';

export interface HomeTraditionConfig {
  id: CouncilTraditionId;
  shortLabel: string;
  defaultLabel: string;
  placeholder: string;
  accentHex: string;
  borderTintHex: string;
  surfaceTintHex: string;
  fallbackArt: string;
  expertSlug: string;
  system?: 'vedic' | 'western';
  skillMatches: readonly string[];
}

export interface HomeEmotionalEntryConfig {
  id: 'stuck' | 'love' | 'direction' | 'understand';
  title: string;
  subtitle: string;
  imageUrl: string;
  preferredGuideTraditions: readonly CouncilTraditionId[];
  appKeywords: readonly string[];
  exploreLinks: ReadonlyArray<{ label: string; subtitle: string; to: string }>;
  clarityKeywords: readonly string[];
}

export interface HomeFlagshipCard {
  id: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  to: string;
  imageUrl: string;
}

export interface HomeChartPlate {
  id: string;
  title: string;
  subtitle: string;
  to: string;
  imageUrl: string;
}

export const HOME_CLARITY_BANNER_ART = getSupabaseImageUrl('dash_v7_reports_1797505822668.jpg');
export const HOME_APPS_ART = getSupabaseImageUrl('dash_v7_apps_1797505822507.jpg');
export const HOME_ABOUT_ART = getSupabaseImageUrl('dash_v5_about_1797501757130.jpg');

/**
 * Restrained mineral accents for the 4-Guide Quick-Ask Composer.
 * Exact hex values requested for Phase 4 (zero loud neon).
 */
export const HOME_TRADITION_CONFIGS: readonly HomeTraditionConfig[] = [
  {
    id: 'vedic',
    shortLabel: 'Vedic',
    defaultLabel: 'Vedic Astrologer',
    placeholder: 'Ask our Vedic Astrologer about your chart or timing...',
    accentHex: '#B86B3B',
    borderTintHex: 'rgba(184, 107, 59, 0.34)',
    surfaceTintHex: 'rgba(184, 107, 59, 0.08)',
    fallbackArt: 'https://grvgdkzdtcoqwqwkjcxf.supabase.co/storage/v1/object/public/cosmic%20council/main/vedic.webp',
    expertSlug: 'vedic_astrologer',
    system: 'vedic',
    skillMatches: ['vedic_soft', 'vedic'],
  },
  {
    id: 'western',
    shortLabel: 'Western',
    defaultLabel: 'Western Astrologer',
    placeholder: 'Ask our Western Astrologer about your cycles or transits...',
    accentHex: '#4C6B8A',
    borderTintHex: 'rgba(76, 107, 138, 0.34)',
    surfaceTintHex: 'rgba(76, 107, 138, 0.08)',
    fallbackArt: 'https://grvgdkzdtcoqwqwkjcxf.supabase.co/storage/v1/object/public/cosmic%20council/main/western.webp',
    expertSlug: 'western_astrologer',
    system: 'western',
    skillMatches: ['astrology_soft', 'western'],
  },
  {
    id: 'tarot',
    shortLabel: 'Tarot',
    defaultLabel: 'Tarot Reader',
    placeholder: 'Ask our Tarot Reader to pull perspective on a question...',
    accentHex: '#74577A',
    borderTintHex: 'rgba(116, 87, 122, 0.34)',
    surfaceTintHex: 'rgba(116, 87, 122, 0.08)',
    fallbackArt: 'https://grvgdkzdtcoqwqwkjcxf.supabase.co/storage/v1/object/public/cosmic%20council/main/tarot.webp',
    expertSlug: 'tarot_reader',
    skillMatches: ['tarot'],
  },
  {
    id: 'numerology',
    shortLabel: 'Numerology',
    defaultLabel: 'Numerologist',
    placeholder: 'Ask our Numerologist about your cycles and patterns...',
    accentHex: '#4E7466',
    borderTintHex: 'rgba(78, 116, 102, 0.34)',
    surfaceTintHex: 'rgba(78, 116, 102, 0.08)',
    fallbackArt: 'https://grvgdkzdtcoqwqwkjcxf.supabase.co/storage/v1/object/public/cosmic%20council/main/numerology.webp',
    expertSlug: 'numerologist',
    skillMatches: ['numerology'],
  },
];

/**
 * Deterministic emotional discovery entry points mapped strictly to real existing
 * Guides, Apps, Timing/Chart deep links, and optional Instant Clarity packages.
 */
export const HOME_EMOTIONAL_ENTRIES: readonly HomeEmotionalEntryConfig[] = [
  {
    id: 'stuck',
    title: 'I feel stuck',
    subtitle: 'Slow down and name the block',
    imageUrl: getSupabaseImageUrl('domain_wellbeing_gold_1797791574672.jpg'),
    preferredGuideTraditions: ['vedic', 'tarot'],
    appKeywords: ['reset', 'clarity', 'focus', 'daily', 'energy', 'mood', 'mind', 'reflect', 'time'],
    exploreLinks: [
      {
        label: 'Your Time Overview',
        subtitle: 'Check what cycle is active right now',
        to: '/app/your-time',
      },
      {
        label: 'Dasha Chapters',
        subtitle: 'See how long this phase lasts',
        to: '/app/timing/dasha-tracker',
      },
      {
        label: 'Chart Insights',
        subtitle: 'Spot supportive strengths in your chart',
        to: '/app/insights',
      },
    ],
    clarityKeywords: ['phase', 'timing', 'dasha', 'clarity', 'saturn', 'life'],
  },
  {
    id: 'love',
    title: 'Love & relationships',
    subtitle: 'Clarity in close bonds',
    imageUrl: getSupabaseImageUrl('domain_relationships_gold_1797791573569.jpg'),
    preferredGuideTraditions: ['tarot', 'western'],
    appKeywords: ['love', 'relationship', 'partner', 'compat', 'synastry', 'heart', 'marriage', 'bond'],
    exploreLinks: [
      {
        label: 'Navamsha (D9) Layer',
        subtitle: 'Long-term bonds & inner maturity',
        to: '/app/life-portrait/explore/d9',
      },
      {
        label: 'Discover Relationship Topics',
        subtitle: 'Chart-matched teachings & placements',
        to: '/app/videos?lens=my_chart&category=all',
      },
    ],
    clarityKeywords: ['love', 'marriage', 'married', 'relationship', 'partner', 'synastry', 'spouse'],
  },
  {
    id: 'direction',
    title: 'A new direction',
    subtitle: 'Work, timing & next steps',
    imageUrl: getSupabaseImageUrl('domain_career_celestial_gold_1797852453629.jpg'),
    preferredGuideTraditions: ['vedic', 'numerology'],
    appKeywords: ['career', 'work', 'purpose', 'money', 'wealth', 'direction', 'plan', 'timing', 'decision'],
    exploreLinks: [
      {
        label: 'Time Tracker',
        subtitle: 'Daily & weekly timing windows',
        to: '/app/timing/time-tracker',
      },
      {
        label: 'Transit Tracker',
        subtitle: 'Current sky shifts across houses',
        to: '/app/timing/transit-tracker',
      },
      {
        label: 'Chart Intelligence',
        subtitle: 'Structured evidence before big choices',
        to: '/app/intelligence/overview/chart-intelligence-overview',
      },
    ],
    clarityKeywords: ['career', 'wealth', 'work', 'business', 'direction', 'purpose', 'finance'],
  },
  {
    id: 'understand',
    title: 'Understand myself',
    subtitle: 'Patterns worth knowing deeply',
    imageUrl: getSupabaseImageUrl('domain_evolution_celestial_gold_1797852454074.jpg'),
    preferredGuideTraditions: ['western', 'numerology'],
    appKeywords: ['identity', 'self', 'personality', 'chart', 'shadow', 'pattern', 'birth', 'life'],
    exploreLinks: [
      {
        label: 'Life Portrait',
        subtitle: 'Plain-English narrative of your birth chart',
        to: '/app/life-portrait',
      },
      {
        label: 'Ascendant & Core Axis',
        subtitle: 'How you meet the world',
        to: '/app/life-portrait/explore/ascendant',
      },
      {
        label: 'Discover Yourself',
        subtitle: 'Explore chart-matched video topics',
        to: '/app/videos?lens=my_chart&category=all',
      },
    ],
    clarityKeywords: ['birth', 'chart', 'self', 'portrait', 'life', 'core', 'pattern'],
  },
];

export const HOME_BIRTH_CHART_FLAGSHIPS: readonly HomeFlagshipCard[] = [
  {
    id: 'life-portrait',
    eyebrow: 'Full Chart Reading',
    title: 'Life Portrait',
    subtitle: 'Plain-English narrative of your birth chart',
    to: '/app/life-portrait',
    imageUrl: flagshipLifePortraitPlate,
  },
  {
    id: 'chart-intelligence',
    eyebrow: 'Analytical Observatory',
    title: 'Chart Intelligence',
    subtitle: 'Structured planetary, house & timing evidence',
    to: '/app/intelligence/overview/chart-intelligence-overview',
    imageUrl: flagshipChartIntelligencePlate,
  },
  {
    id: 'chart-insights',
    eyebrow: 'Key Highlights',
    title: 'Chart Insights',
    subtitle: 'Strengths, combinations & active chapters',
    to: '/app/insights',
    imageUrl: flagshipChartInsightsPlate,
  },
  {
    id: 'birth-charts',
    eyebrow: 'Saved Profiles',
    title: 'Birth Charts',
    subtitle: 'Manage your charts, family & synastry',
    to: '/app/profiles',
    imageUrl: flagshipBirthChartsPlate,
  },
];

export const HOME_CHART_PLATES: readonly HomeChartPlate[] = [
  {
    id: 'ascendant',
    title: 'Ascendant',
    subtitle: 'Rising lens & stance',
    to: '/app/life-portrait/explore/ascendant',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-ascendant.jpg'),
  },
  {
    id: 'd1',
    title: 'Rashi (D1)',
    subtitle: 'Core life chart',
    to: '/app/life-portrait/explore/d1',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-d1.jpg'),
  },
  {
    id: 'd9',
    title: 'Navamsha (D9)',
    subtitle: 'Inner maturity & bond',
    to: '/app/life-portrait/explore/d9',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-d9.jpg'),
  },
  {
    id: 'planets',
    title: 'Planets',
    subtitle: 'Nine key archetypes',
    to: '/app/life-portrait/explore/planets',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-planets.jpg'),
  },
  {
    id: 'houses',
    title: 'Houses',
    subtitle: 'Twelve life arenas',
    to: '/app/life-portrait/explore/houses',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-houses.jpg'),
  },
  {
    id: 'yogas',
    title: 'Yogas & Strengths',
    subtitle: 'Supportive patterns',
    to: '/app/life-portrait/explore/yogas-strengths',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-yogas-strengths.jpg'),
  },
  {
    id: 'doshas',
    title: 'Friction & Growth',
    subtitle: 'Challenging tensions',
    to: '/app/life-portrait/explore/doshas-weaknesses',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-doshas-weaknesses.jpg'),
  },
  {
    id: 'unique',
    title: 'Unique Patterns',
    subtitle: 'Distinctive signatures',
    to: '/app/life-portrait/explore/unique-patterns',
    imageUrl: getSupabaseAssetUrl('assets/life-portrait/explore-unique-patterns.jpg'),
  },
];

export type DailyPerspectiveStatus = 'ready' | 'cached' | 'empty' | 'preview';

export interface DailyPerspectiveEntry {
  status: DailyPerspectiveStatus;
  eyebrow: string;
  statement: string;
  expandedBody?: string;
  /** Short, calm provenance note (never exposes internal pipeline details). */
  attributionLabel: string;
  /** Local ISO date string (YYYY-MM-DD) when tied to a specific day. */
  dateIso?: string;
  source: 'preview_sample' | 'cached_daily' | 'live_daily' | 'fallback_quiet';
}

export const PREVIEW_DAILY_PERSPECTIVE: DailyPerspectiveEntry = {
  status: 'preview',
  eyebrow: 'A Moment of Perspective',
  statement:
    'Not everything needs to be decided today. Clarity tends to arrive when you separate urgency from importance.',
  expandedBody:
    'This sample reflection shows how your daily perspective will appear when live daily guidance is enabled. In preview mode, no live generation runs and no credits are charged.',
  attributionLabel: 'Preview sample · Read-only',
  source: 'preview_sample',
};

export const QUIET_DAILY_PERSPECTIVE_FALLBACK: DailyPerspectiveEntry = {
  status: 'empty',
  eyebrow: 'A Moment of Perspective',
  statement:
    'Take today at a steady pace. When a calm reflection is available for your chart, it will appear right here.',
  expandedBody:
    'Live daily reflections are not generated automatically on page load so you never incur unexpected charges. You can explore your timing windows or open a conversation whenever you are ready.',
  attributionLabel: 'No cached reflection yet',
  source: 'fallback_quiet',
};

/**
 * Integration seam for a future once-per-profile-per-day cached Daily Perspective endpoint
 * (e.g. `GET /api/apps/daily-perspective?profileId=...&date=...` or an optional
 * `dailyPerspective` field on `HomeSummaryResponse`).
 *
 * Policy guardrail (Phase 5):
 * - Do NOT call a live paid LLM endpoint on `/app/home` mount.
 * - Return `preview` in preview mode, `ready` / `cached` only when a verified cached
 *   payload is supplied, and `empty` (calm non-fabricated fallback) otherwise.
 */
export function resolveDailyPerspective(options: {
  isPreviewMode: boolean;
  cached?: Partial<DailyPerspectiveEntry> | null;
}): DailyPerspectiveEntry {
  if (options.isPreviewMode) return PREVIEW_DAILY_PERSPECTIVE;
  const candidate = options.cached;
  if (
    candidate &&
    (candidate.status === 'ready' || candidate.status === 'cached') &&
    typeof candidate.statement === 'string' &&
    candidate.statement.trim().length > 0
  ) {
    return {
      status: candidate.status,
      eyebrow: candidate.eyebrow?.trim() || 'A Moment of Perspective',
      statement: candidate.statement.trim(),
      expandedBody: candidate.expandedBody?.trim() || undefined,
      attributionLabel:
        candidate.attributionLabel?.trim() ||
        (candidate.status === 'cached' ? 'Cached for today' : 'Daily reflection'),
      dateIso: candidate.dateIso,
      source: candidate.source || (candidate.status === 'cached' ? 'cached_daily' : 'live_daily'),
    };
  }
  return QUIET_DAILY_PERSPECTIVE_FALLBACK;
}

/** Deterministic Fisher–Yates rotation from a string seed (stable across rerenders). */
export function rotateWithSeed<T>(items: readonly T[], seed: string): T[] {
  const arr = items.slice();
  if (arr.length <= 1) return arr;
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    state ^= seed.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  const nextRand = () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
