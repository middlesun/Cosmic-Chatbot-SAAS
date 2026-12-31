/**
 * Shared frontend Experience Directory adapter for CosmicCouncil.
 * Normalizes existing authoritative catalogues (Council astrologers, public companions/consultants,
 * flagship modules, timing trackers, Discover Yourself, Chart Breakdown, and Mini-Apps) into a single
 * typed directory powering the Chat | Apps sidebar, dual-level search, and future Explore pages.
 *
 * Strictly zero backend/database duplication and zero AI calls.
 */

import { CLIENT_MINI_APPS } from '../components/app/miniAppsClientData';
import type { MiniAppCategory, MiniAppDefinition } from '../components/app/miniAppsTypes';
import type { ChatCatalogOption, PublicCompanionCard } from '../components/app/chatTypes';
import {
  CONSULTANTS_ONLY_MODE,
  isConsultantCatalogEntryAllowed,
} from './companionV2Schema';
import { readScopedJson, writeScopedJson } from './scopedStorage';

export type ExperienceType = 'chat' | 'app';
export type ExperienceMode = 'chat' | 'apps';
export type ExperienceSearchScope = 'everything' | 'chat' | 'apps';
export type WorkspaceSidebarView = 'recent' | 'favourites' | 'all';
export type ExperiencePublishStatus = 'published' | 'admin_preview';

export interface ExperienceMonogramPalette {
  bg: string;
  ring: string;
  ink: string;
}

export interface ExperienceEntry {
  /** Composite key: `${type}:${slug}` */
  id: string;
  slug: string;
  type: ExperienceType;
  title: string;
  subtitle: string;
  category: string;
  categoryLabel: string;
  tags: string[];
  aliases: string[];
  iconKey?: string;
  avatarUrl?: string | null;
  monogramPalette?: ExperienceMonogramPalette | null;
  destination: string;
  publishStatus: ExperiencePublishStatus;
  featured: boolean;
  tradition?: 'vedic' | 'western' | 'both' | 'universal' | null;
  /** True for Mini-App slugs persisted inside legacy user_favorite_apps */
  isMiniApp?: boolean;
  /** Optional raw companion card for direct Chat launches */
  companionCard?: PublicCompanionCard;
  /** Optional council expert slug when launching a core astrologer */
  expertSlug?: string;
}

export interface RecentExperienceVisit {
  id: string;
  slug: string;
  type: ExperienceType;
  title: string;
  subtitle: string;
  destination: string;
  visitedAt: number;
  avatarUrl?: string | null;
  monogramPalette?: ExperienceMonogramPalette | null;
  iconKey?: string;
  conversationId?: string | null;
}

export interface WorkspaceSidebarUiState {
  mode: ExperienceMode;
  view: WorkspaceSidebarView;
  viewByMode?: {
    chat: WorkspaceSidebarView;
    apps: WorkspaceSidebarView;
  };
  chatSearch: string;
  appsSearch: string;
  searchScope: ExperienceSearchScope | null;
  appsCategoryFilter: string;
  expandedSections: Record<string, boolean>;
  scrollTopByMode: {
    chat: number;
    apps: number;
  };
}

export const FAV_EXPERIENCES_STORAGE_KEY = 'cc_fav_experiences_v1';
export const RECENT_EXPERIENCES_STORAGE_KEY = 'cc_recent_experiences_v1';
export const WORKSPACE_SIDEBAR_STATE_KEY = 'cc_workspace_sidebar_state_v1';
export const MAX_RECENT_EXPERIENCES = 15;

export const DEFAULT_WORKSPACE_SIDEBAR_STATE: WorkspaceSidebarUiState = {
  mode: 'chat',
  view: 'recent',
  viewByMode: { chat: 'recent', apps: 'all' },
  chatSearch: '',
  appsSearch: '',
  searchScope: null,
  appsCategoryFilter: 'all',
  expandedSections: {},
  scrollTopByMode: { chat: 0, apps: 0 },
};

export function makeExperienceKey(type: ExperienceType, slug: string): string {
  return `${type}:${slug.trim().toLowerCase()}`;
}

export function parseExperienceKey(
  raw: string
): { type: ExperienceType; slug: string } | null {
  const idx = raw.indexOf(':');
  if (idx <= 0) return null;
  const type = raw.slice(0, idx).trim();
  const slug = raw.slice(idx + 1).trim();
  if ((type !== 'chat' && type !== 'app') || !slug) return null;
  return { type, slug };
}

/**
 * Hand-curated plain-English synonym/alias map so non-technical users find
 * relevant Chats and Apps without knowing internal product names.
 */
export const EXPERIENCE_SEARCH_ALIASES: Readonly<Record<string, string[]>> = {
  money: ['wealth', 'finance', 'salary', 'income', 'debt', 'savings', 'rich', 'blueprint', 'investment'],
  finance: ['money', 'wealth', 'salary', 'income', 'debt', 'savings', 'career'],
  salary: ['money', 'wealth', 'raise', 'negotiate', 'pay', 'compensation', 'income', 'job'],
  debt: ['money', 'wealth', 'finance', 'loan', 'stability'],
  job: ['career', 'work', 'promotion', 'boss', 'offer', 'business', 'vocation', 'resume'],
  career: ['job', 'work', 'promotion', 'business', 'salary', 'vocation', 'purpose', 'path'],
  work: ['career', 'job', 'office', 'promotion', 'business'],
  business: ['career', 'wealth', 'money', 'jupiter', 'opportunities', 'startup'],
  love: ['relationship', 'romance', 'partner', 'dating', 'marriage', 'compatibility', 'heart', 'crush'],
  marriage: ['love', 'relationship', 'partner', 'matching', 'spouse', 'compatibility', 'navamsa'],
  ex: ['breakup', 'closure', 'healing', 'past', 'moving on', 'heartbreak', 'separation'],
  breakup: ['ex', 'closure', 'healing', 'heartbreak', 'separation', 'divorce'],
  relationship: ['love', 'partner', 'marriage', 'compatibility', 'patterns', 'bond', 'couple'],
  today: ['daily', 'day', 'horoscope', 'now', 'current', 'tarot', 'almanac', 'time'],
  day: ['today', 'daily', 'horoscope', 'week', 'now'],
  week: ['weekly', 'upcoming', 'forecast', 'horizon'],
  month: ['monthly', 'forecast', 'outlook', 'upcoming'],
  future: ['timing', 'dasha', 'transit', 'forecast', 'when', 'prediction', 'your time'],
  when: ['timing', 'dasha', 'transit', 'window', 'your time', 'jupiter'],
  sleep: ['dream', 'night', 'subconscious', 'interpreter'],
  dream: ['sleep', 'night', 'symbol', 'subconscious', 'meaning'],
  stress: ['mind', 'wellness', 'calm', 'anxiety', 'affirmation', 'peace', 'clarity'],
  purpose: ['soul', 'compass', 'archetype', 'life portrait', 'identity', 'dharma', 'meaning'],
  learn: ['videos', 'discover', 'library', 'study', 'nakshatra', 'planet', 'quiz', 'breakdown'],
  video: ['videos', 'watch', 'discover', 'learn', 'library'],
  chart: ['birth chart', 'kundli', 'breakdown', 'insights', 'planets', 'houses', 'portrait'],
  report: ['instant clarity', 'analysis', 'dossier', 'investigation', 'deep dive'],
  clarity: ['instant clarity', 'report', 'question', 'decision', 'investigation'],
  tarot: ['cards', 'spread', 'divination', 'intuition', 'reading'],
  pet: ['dog', 'cat', 'animal', 'companion'],
  number: ['numerology', 'life path', 'destiny', 'digits'],
};

const APP_CATEGORY_LABELS: Record<string, string> = {
  flagship: 'Flagship',
  timing_trackers: 'Timing & Trackers',
  discover_yourself: 'Discover Yourself',
  chart_breakdown: 'Chart Breakdown',
  daily_timing: 'Daily & Timing',
  self_chart: 'Self & Chart',
  love: 'Love & Bonds',
  money_career: 'Career & Wealth',
  mind_wellness: 'Mind & Wellness',
};

const MINI_APP_CATEGORY_ORDER: readonly MiniAppCategory[] = [
  'daily_timing',
  'self_chart',
  'love',
  'money_career',
  'mind_wellness',
];

export const CORE_CHAT_EXPERIENCES: readonly ExperienceEntry[] = [
  {
    id: 'chat:vedic_astrologer',
    slug: 'vedic_astrologer',
    type: 'chat',
    title: 'Vedic Astrologer',
    subtitle: 'Sidereal Parashari, Jaimini, KP & Nadi chart guidance',
    category: 'astrologers',
    categoryLabel: 'Astrologers',
    tags: ['vedic', 'sidereal', 'jyotish', 'dasha', 'chart', 'kundli'],
    aliases: ['jyotish', 'kundli', 'astrology', 'career', 'love', 'money', 'wealth', 'timing'],
    iconKey: 'sparkles',
    avatarUrl: null,
    monogramPalette: { bg: '#EAE3D7', ring: '#B8965A', ink: '#3D3830' },
    destination: '/app/chat?expert=vedic_astrologer',
    publishStatus: 'published',
    featured: true,
    tradition: 'vedic',
    expertSlug: 'vedic_astrologer',
  },
  {
    id: 'chat:western_astrologer',
    slug: 'western_astrologer',
    type: 'chat',
    title: 'Western Astrologer',
    subtitle: 'Tropical psychological astrology & life-theme dialogue',
    category: 'astrologers',
    categoryLabel: 'Astrologers',
    tags: ['western', 'tropical', 'natal', 'psychological', 'transits'],
    aliases: ['tropical', 'zodiac', 'personality', 'career', 'love', 'transits'],
    iconKey: 'compass',
    avatarUrl: null,
    monogramPalette: { bg: '#E6E9EE', ring: '#6F809B', ink: '#2F3642' },
    destination: '/app/chat?expert=western_astrologer',
    publishStatus: 'published',
    featured: true,
    tradition: 'western',
    expertSlug: 'western_astrologer',
  },
];

export const CORE_APP_EXPERIENCES: readonly ExperienceEntry[] = [
  {
    id: 'app:instant-clarity',
    slug: 'instant-clarity',
    type: 'app',
    title: 'Instant Clarity',
    subtitle: 'In-depth structured personal investigations',
    category: 'flagship',
    categoryLabel: 'Flagship',
    tags: ['reports', 'dossier', 'investigation', 'deep', 'questions'],
    aliases: ['report', 'analysis', 'dossier', 'deep dive', 'money', 'wealth', 'career', 'love', 'marriage', 'clarity'],
    iconKey: 'sparkles',
    monogramPalette: { bg: '#F2E7D3', ring: '#B8965A', ink: '#6B4F22' },
    destination: '/app/reports',
    publishStatus: 'published',
    featured: true,
    tradition: 'both',
  },
  {
    id: 'app:life-portrait',
    slug: 'life-portrait',
    type: 'app',
    title: 'Life Portrait',
    subtitle: 'Your birth chart translated into living chapters',
    category: 'flagship',
    categoryLabel: 'Flagship',
    tags: ['portrait', 'chapters', 'identity', 'overview', 'chart'],
    aliases: ['who am i', 'purpose', 'identity', 'story', 'personality', 'chart', 'overview'],
    iconKey: 'scroll-text',
    monogramPalette: { bg: '#EBE6DC', ring: '#8B7355', ink: '#3D3830' },
    destination: '/app/life-portrait',
    publishStatus: 'published',
    featured: true,
    tradition: 'vedic',
  },
  {
    id: 'app:your-time',
    slug: 'your-time',
    type: 'app',
    title: 'Your Time',
    subtitle: 'Understand your current chapter & horizon windows',
    category: 'timing_trackers',
    categoryLabel: 'Timing & Trackers',
    tags: ['timing', 'radar', 'chapter', 'forecast', 'horizon'],
    aliases: ['timing', 'when', 'future', 'now', 'radar', 'chapter', 'forecast'],
    iconKey: 'clock',
    monogramPalette: { bg: '#E6E1EE', ring: '#7D6FA3', ink: '#352D4A' },
    destination: '/app/your-time',
    publishStatus: 'published',
    featured: true,
    tradition: 'vedic',
  },
  {
    id: 'app:time-tracker',
    slug: 'time-tracker',
    type: 'app',
    title: 'Time Tracker',
    subtitle: 'Daily & weekly rhythm almanac synced to your chart',
    category: 'timing_trackers',
    categoryLabel: 'Timing & Trackers',
    tags: ['today', 'almanac', 'calendar', 'daily', 'week'],
    aliases: ['today', 'day', 'week', 'almanac', 'panchang', 'schedule', 'timing'],
    iconKey: 'calendar-days',
    monogramPalette: { bg: '#E4EAE6', ring: '#5C826B', ink: '#294032' },
    destination: '/app/timing/time-tracker',
    publishStatus: 'published',
    featured: false,
    tradition: 'vedic',
  },
  {
    id: 'app:dasha-tracker',
    slug: 'dasha-tracker',
    type: 'app',
    title: 'Dasha Tracker',
    subtitle: 'Explore Vimshottari Mahadasha & Antardasha timelines',
    category: 'timing_trackers',
    categoryLabel: 'Timing & Trackers',
    tags: ['dasha', 'vimshottari', 'timeline', 'periods', 'timing'],
    aliases: ['periods', 'timeline', 'when', 'mahadasha', 'antardasha', 'future'],
    iconKey: 'hourglass',
    monogramPalette: { bg: '#ECE4D8', ring: '#9A7D56', ink: '#4A3A24' },
    destination: '/app/timing/dasha-tracker',
    publishStatus: 'published',
    featured: false,
    tradition: 'vedic',
  },
  {
    id: 'app:transit-tracker',
    slug: 'transit-tracker',
    type: 'app',
    title: 'Transit Tracker',
    subtitle: 'Live planetary transits overlaid on your natal houses',
    category: 'timing_trackers',
    categoryLabel: 'Timing & Trackers',
    tags: ['transits', 'gochar', 'planets', 'sky', 'live'],
    aliases: ['gochar', 'today', 'current', 'saturn', 'jupiter', 'rahu', 'ketu', 'sky'],
    iconKey: 'orbit',
    monogramPalette: { bg: '#E3E8EE', ring: '#617994', ink: '#27384C' },
    destination: '/app/timing/transit-tracker',
    publishStatus: 'published',
    featured: false,
    tradition: 'vedic',
  },
  {
    id: 'app:discover-yourself',
    slug: 'discover-yourself',
    type: 'app',
    title: 'Discover Yourself',
    subtitle: 'Curated video library matched to your chart placements',
    category: 'discover_yourself',
    categoryLabel: 'Discover Yourself',
    tags: ['videos', 'learn', 'library', 'placements', 'nakshatra'],
    aliases: ['video', 'videos', 'watch', 'learn', 'study', 'library', 'tutorial'],
    iconKey: 'play-square',
    monogramPalette: { bg: '#EEE3DE', ring: '#9E6D5B', ink: '#4A2F26' },
    destination: '/app/videos',
    publishStatus: 'published',
    featured: false,
    tradition: 'vedic',
  },
  {
    id: 'app:chart-breakdown',
    slug: 'chart-breakdown',
    type: 'app',
    title: 'Chart Breakdown',
    subtitle: 'Plain-English summary of strengths, planets & houses',
    category: 'chart_breakdown',
    categoryLabel: 'Chart Breakdown',
    tags: ['insights', 'chart', 'planets', 'houses', 'navamsa'],
    aliases: ['birth chart', 'kundli', 'planets', 'houses', 'strengths', 'challenges', 'overview'],
    iconKey: 'layout-grid',
    monogramPalette: { bg: '#E7E4DC', ring: '#7A7264', ink: '#3B362E' },
    destination: '/app/insights',
    publishStatus: 'published',
    featured: false,
    tradition: 'vedic',
  },
];

function classifyCompanionCategory(card: PublicCompanionCard): {
  category: string;
  categoryLabel: string;
} {
  const text = `${card.companion_group || ''} ${card.category_tag || ''} ${card.primary_expertise || ''} ${card.tagline || ''} ${(card.secondary_expertise || []).join(' ')} ${(card.discoverable_tags || []).join(' ')}`.toLowerCase();
  if (
    text.includes('tarot') ||
    text.includes('numerolog') ||
    text.includes('divinat') ||
    text.includes('oracle') ||
    text.includes('card')
  ) {
    return { category: 'tarot_divination', categoryLabel: 'Tarot & Divination' };
  }
  if (
    text.includes('astrolog') ||
    text.includes('vedic') ||
    text.includes('jyotish') ||
    text.includes('western') ||
    text.includes('chart') ||
    text.includes('kp') ||
    text.includes('jaimini')
  ) {
    return { category: 'astrologers', categoryLabel: 'Astrologers' };
  }
  return { category: 'guides_companions', categoryLabel: 'Guides & Companions' };
}

function buildMiniAppAliases(app: MiniAppDefinition): string[] {
  const tokens = new Set<string>();
  const raw = `${app.slug} ${app.title} ${app.category} ${app.categoryLabel} ${app.tagline}`.toLowerCase();
  if (raw.includes('wealth') || raw.includes('salary') || raw.includes('money')) {
    tokens.add('money');
    tokens.add('finance');
    tokens.add('income');
    tokens.add('debt');
  }
  if (raw.includes('career') || raw.includes('salary') || raw.includes('jupiter')) {
    tokens.add('job');
    tokens.add('work');
    tokens.add('promotion');
    tokens.add('business');
  }
  if (raw.includes('love') || raw.includes('match') || raw.includes('compat') || raw.includes('breakup') || raw.includes('relationship')) {
    tokens.add('love');
    tokens.add('partner');
    tokens.add('marriage');
    tokens.add('relationship');
  }
  if (raw.includes('breakup')) {
    tokens.add('ex');
    tokens.add('closure');
    tokens.add('heartbreak');
  }
  if (raw.includes('daily')) {
    tokens.add('today');
    tokens.add('day');
  }
  if (raw.includes('dream')) {
    tokens.add('sleep');
    tokens.add('night');
  }
  if (raw.includes('affirmation') || raw.includes('wellness')) {
    tokens.add('stress');
    tokens.add('calm');
    tokens.add('peace');
  }
  if (raw.includes('numerology')) {
    tokens.add('number');
    tokens.add('life path');
  }
  if (raw.includes('soul') || raw.includes('archetype')) {
    tokens.add('purpose');
    tokens.add('identity');
  }
  return Array.from(tokens);
}

const VEDIC_COUNCIL_SLUGS = new Set([
  'vedic_astrologer',
  'parashari',
  'kp_precision',
  'jaimini',
  'learn_astrology',
]);
const WESTERN_COUNCIL_SLUGS = new Set([
  'western_astrologer',
  'hellenistic_astrologer',
  'modern_astrologer',
]);

function inferCouncilExpertTradition(slug: string): ExperienceEntry['tradition'] {
  const s = slug.toLowerCase();
  if (VEDIC_COUNCIL_SLUGS.has(s)) return 'vedic';
  if (WESTERN_COUNCIL_SLUGS.has(s)) return 'western';
  if (s === 'tarot_reader' || s === 'numerologist') return 'universal';
  return null;
}

function getCouncilExpertMonogramPalette(slug: string): ExperienceMonogramPalette {
  const s = slug.toLowerCase();
  if (s === 'western_astrologer' || s === 'hellenistic_astrologer' || s === 'modern_astrologer') {
    return { bg: '#E6E9EE', ring: '#6F809B', ink: '#2F3642' };
  }
  if (s === 'tarot_reader') {
    return { bg: '#EDE6EE', ring: '#74577A', ink: '#3B2B3F' };
  }
  if (s === 'numerologist') {
    return { bg: '#E4ECE8', ring: '#4E7466', ink: '#273D35' };
  }
  return { bg: '#EAE3D7', ring: '#B8965A', ink: '#3D3830' };
}

function classifyCouncilExpertCategory(slug: string): {
  category: string;
  categoryLabel: string;
} {
  const s = slug.toLowerCase();
  if (s === 'tarot_reader' || s === 'numerologist') {
    return { category: 'tarot_divination', categoryLabel: 'Tarot & Divination' };
  }
  return { category: 'astrologers', categoryLabel: 'Astrologers' };
}

function buildCouncilExpertAliases(exp: ChatCatalogOption, seed?: ExperienceEntry): string[] {
  const base = seed?.aliases ? [...seed.aliases] : [];
  const s = exp.slug.toLowerCase();
  if (s === 'tarot_reader') {
    base.push('tarot', 'cards', 'spread', 'divination', 'oracle', 'reading');
  } else if (s === 'numerologist') {
    base.push('numerology', 'numbers', 'life path', 'destiny', 'pythagorean');
  } else if (s === 'parashari') {
    base.push('parashari', 'jyotish', 'bphs', 'vedic', 'dasha', 'yoga', 'varga');
  } else if (s === 'kp_precision') {
    base.push('kp', 'krishnamurti', 'sub-lord', 'cuspal', 'vedic', 'precision');
  } else if (s === 'jaimini') {
    base.push('jaimini', 'karaka', 'arudha', 'chara dasha', 'vedic');
  } else if (s === 'hellenistic_astrologer') {
    base.push('hellenistic', 'whole sign', 'profections', 'sect', 'western');
  } else if (s === 'learn_astrology') {
    base.push('learn', 'study', 'teach', 'jyotish', 'tutorial');
  }
  return Array.from(new Set(base.filter(Boolean)));
}

export function buildExperienceDirectory(params: {
  companions?: PublicCompanionCard[];
  miniApps?: MiniAppDefinition[];
  councilExperts?: ChatCatalogOption[];
  isAdmin?: boolean;
}): ExperienceEntry[] {
  const { companions = [], miniApps = CLIENT_MINI_APPS, councilExperts, isAdmin = false } = params;
  const entries: ExperienceEntry[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (entry: ExperienceEntry) => {
    if (seenIds.has(entry.id)) return;
    seenIds.add(entry.id);
    entries.push(entry);
  };

  // 1. Core Council Astrologers (reflect live Admin -> Chatbot config when loaded)
  if (councilExperts !== undefined) {
    const coreSeedBySlug = new Map(CORE_CHAT_EXPERIENCES.map((e) => [e.slug.toLowerCase(), e]));
    for (const exp of councilExperts) {
      if (!exp?.slug) continue;
      const slug = exp.slug.trim();
      const seed = coreSeedBySlug.get(slug.toLowerCase());
      const { category, categoryLabel } = seed
        ? { category: seed.category, categoryLabel: seed.categoryLabel }
        : classifyCouncilExpertCategory(slug);
      const liveAvatar =
        typeof exp.avatar_url === 'string' && exp.avatar_url.trim().length > 0
          ? exp.avatar_url.trim()
          : null;
      const title = exp.displayName?.trim() || seed?.title || slug;
      const subtitle = exp.subtitle?.trim() || seed?.subtitle || '';
      const tradition = seed?.tradition ?? inferCouncilExpertTradition(slug);
      pushUnique({
        id: makeExperienceKey('chat', slug),
        slug,
        type: 'chat',
        title,
        subtitle,
        category,
        categoryLabel,
        tags: Array.from(
          new Set(
            [
              ...(seed?.tags || []),
              slug.toLowerCase().replace(/_/g, ' '),
              tradition || '',
            ].filter(Boolean)
          )
        ),
        aliases: buildCouncilExpertAliases(exp, seed),
        iconKey: seed?.iconKey || (slug === 'tarot_reader' ? 'layers' : slug === 'numerologist' ? 'hash' : 'sparkles'),
        avatarUrl: liveAvatar,
        monogramPalette: seed?.monogramPalette || getCouncilExpertMonogramPalette(slug),
        destination: `/app/chat?expert=${encodeURIComponent(slug)}`,
        publishStatus: 'published',
        featured: seed ? seed.featured : false,
        tradition,
        expertSlug: slug,
      });
    }
  } else {
    for (const core of CORE_CHAT_EXPERIENCES) {
      pushUnique(core);
    }
  }

  // 2. Public Companions / Consultants (respecting CONSULTANTS_ONLY_MODE & publishing status)
  for (const card of companions) {
    if (!card?.slug) continue;
    const isDraftPreview = Boolean(card.is_admin_preview);
    if ((isDraftPreview || card.is_active === false) && !isAdmin) continue;
    if (CONSULTANTS_ONLY_MODE && !isDraftPreview && !isConsultantCatalogEntryAllowed(card)) {
      continue;
    }
    const { category, categoryLabel } = classifyCompanionCategory(card);
    const focusTags = [
      ...(Array.isArray(card.discoverable_tags) ? card.discoverable_tags : []),
      ...(Array.isArray(card.situation_tags) ? card.situation_tags : []),
      ...(Array.isArray(card.specialization_slugs) ? card.specialization_slugs : []),
    ];
    const secondary = Array.isArray(card.secondary_expertise) ? card.secondary_expertise : [];
    const entry: ExperienceEntry = {
      id: makeExperienceKey('chat', card.slug),
      slug: card.slug,
      type: 'chat',
      title: card.name || card.slug,
      subtitle: card.card_subtitle || card.tagline || card.primary_expertise || 'Personal conversational guide',
      category,
      categoryLabel,
      tags: [
        card.primary_expertise || '',
        card.category_tag || '',
        ...secondary,
        ...focusTags,
      ].filter(Boolean),
      aliases: [
        card.primary_expertise || '',
        ...secondary,
        ...focusTags,
      ].filter(Boolean),
      avatarUrl: card.avatar_url || null,
      monogramPalette: card.monogram_palette || null,
      destination: `/app/chat?companion=${encodeURIComponent(card.slug)}`,
      publishStatus: isDraftPreview ? 'admin_preview' : 'published',
      featured: card.sort_order === 0,
      tradition: null,
      companionCard: card,
    };
    pushUnique(entry);
  }

  // 3. Core Flagship & Platform Apps
  for (const coreApp of CORE_APP_EXPERIENCES) {
    pushUnique(coreApp);
  }

  // 4. Mini-Apps (authoritative catalog merged with CLIENT_MINI_APPS)
  const sourceMiniApps = miniApps.length > 0 ? miniApps : CLIENT_MINI_APPS;
  for (const app of sourceMiniApps) {
    if (!app?.slug || app.isActive === false) continue;
    // Skip duplicate entry for chart breakdown hub if already represented by core app
    const catLabel = APP_CATEGORY_LABELS[app.category] || app.categoryLabel || 'Focused Apps';
    const entry: ExperienceEntry = {
      id: makeExperienceKey('app', app.slug),
      slug: app.slug,
      type: 'app',
      title: app.shortTitle || app.title,
      subtitle: app.tagline || app.description || 'Guided cosmic analysis',
      category: app.category || 'focused_apps',
      categoryLabel: catLabel,
      tags: [app.category, app.categoryLabel, app.template].filter(Boolean),
      aliases: buildMiniAppAliases(app),
      iconKey: app.iconKey || 'sparkles',
      monogramPalette: null,
      destination: `/app/apps/${app.slug}`,
      publishStatus: 'published',
      featured: Boolean(app.featuredOnHome || app.popular),
      tradition: app.tradition || 'both',
      isMiniApp: true,
    };
    pushUnique(entry);
  }

  return entries;
}

export const STARTER_EXPERIENCE_IDS: Readonly<Record<ExperienceMode, string[]>> = {
  chat: ['chat:vedic_astrologer', 'chat:western_astrologer'],
  apps: ['app:instant-clarity', 'app:life-portrait', 'app:daily-horoscope', 'app:your-time'],
};

export interface ExperienceGroup {
  key: string;
  label: string;
  entries: ExperienceEntry[];
}

export function groupChatExperiences(entries: ExperienceEntry[]): ExperienceGroup[] {
  const order: Array<{ key: string; label: string }> = [
    { key: 'astrologers', label: 'Astrologers' },
    { key: 'tarot_divination', label: 'Tarot & Divination' },
    { key: 'guides_companions', label: 'Guides & Companions' },
  ];
  return order
    .map((bucket) => ({
      key: `chat-group:${bucket.key}`,
      label: bucket.label,
      entries: entries.filter((e) => e.type === 'chat' && e.category === bucket.key),
    }))
    .filter((g) => g.entries.length > 0);
}

export function groupAppExperiences(entries: ExperienceEntry[]): ExperienceGroup[] {
  const groups: ExperienceGroup[] = [];
  const fixedOrder: Array<{ key: string; label: string }> = [
    { key: 'flagship', label: 'Flagship' },
    { key: 'timing_trackers', label: 'Timing & Trackers' },
    { key: 'discover_yourself', label: 'Discover Yourself' },
    { key: 'chart_breakdown', label: 'Chart Breakdown' },
  ];

  const appEntries = entries.filter((e) => e.type === 'app');
  const assigned = new Set<string>();

  for (const bucket of fixedOrder) {
    const matched = appEntries.filter((e) => e.category === bucket.key);
    if (matched.length > 0) {
      matched.forEach((m) => assigned.add(m.id));
      groups.push({
        key: `app-group:${bucket.key}`,
        label: bucket.label,
        entries: matched,
      });
    }
  }

  for (const miniCat of MINI_APP_CATEGORY_ORDER) {
    const matched = appEntries.filter((e) => !assigned.has(e.id) && e.category === miniCat);
    if (matched.length > 0) {
      matched.forEach((m) => assigned.add(m.id));
      groups.push({
        key: `app-group:${miniCat}`,
        label: APP_CATEGORY_LABELS[miniCat] || miniCat,
        entries: matched,
      });
    }
  }

  const remaining = appEntries.filter((e) => !assigned.has(e.id));
  if (remaining.length > 0) {
    groups.push({
      key: 'app-group:more',
      label: 'More Apps',
      entries: remaining,
    });
  }

  return groups;
}

export interface GroupableLightConversation {
  id: string;
  title: string;
  pillar: 'council' | 'companion' | 'clarity';
  profile_id: string | null;
  mode_type?: 'reading' | 'learn_astrology' | 'report_followup' | null;
  companion_slug?: string | null;
  companion_name?: string | null;
  updated_at: string;
  is_bookmarked?: boolean;
}

export interface GroupedLightConversations<T extends GroupableLightConversation> {
  byProfile: Record<string, T[]>;
  learning: T[];
  general: T[];
}

function sortGroupedConversations<T extends GroupableLightConversation>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const bmDiff = Number(Boolean(b.is_bookmarked)) - Number(Boolean(a.is_bookmarked));
    if (bmDiff !== 0) return bmDiff;
    return Date.parse(b.updated_at || '') - Date.parse(a.updated_at || '');
  });
}

/**
 * Pure conversation grouping matching ChatSidebar semantics:
 * - Excludes off-record Clarity threads
 * - Chart-linked threads group under `byProfile[profile_id]`
 * - Unlinked learning threads (`mode_type === 'learn_astrology'`) group under `learning`
 * - Remaining unlinked threads group under `general`
 */
export function groupLightConversations<T extends GroupableLightConversation>(
  conversations: T[],
  knownProfileIds?: readonly string[]
): GroupedLightConversations<T> {
  const knownSet = knownProfileIds && knownProfileIds.length > 0 ? new Set(knownProfileIds) : null;
  const byProfile: Record<string, T[]> = {};
  const learning: T[] = [];
  const general: T[] = [];

  for (const conv of conversations) {
    if (conv.pillar === 'clarity') continue;

    if (conv.profile_id && (!knownSet || knownSet.has(conv.profile_id))) {
      if (!byProfile[conv.profile_id]) byProfile[conv.profile_id] = [];
      byProfile[conv.profile_id].push(conv);
      continue;
    }

    if (conv.mode_type === 'learn_astrology') {
      learning.push(conv);
    } else {
      general.push(conv);
    }
  }

  for (const key of Object.keys(byProfile)) {
    byProfile[key] = sortGroupedConversations(byProfile[key]);
  }

  return {
    byProfile,
    learning: sortGroupedConversations(learning),
    general: sortGroupedConversations(general),
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesWordBoundary(haystack: string, token: string, allowPrefix: boolean): boolean {
  if (!haystack || !token) return false;
  const escaped = escapeRegExp(token);
  const pattern = allowPrefix
    ? `(?:^|[^a-z0-9])${escaped}`
    : `(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`;
  return new RegExp(pattern, 'i').test(haystack);
}

function scoreFieldToken(
  token: string,
  title: string,
  slug: string,
  categoryLabel: string,
  tags: string[],
  subtitle: string
): number {
  const allowPrefix = token.length >= 4;
  let score = 0;

  if (title === token) score += 120;
  else if (matchesWordBoundary(title, token, allowPrefix)) score += 75;
  else if (token.length >= 4 && title.includes(token)) score += 55;

  if (slug === token) score += 60;
  else if (matchesWordBoundary(slug, token, allowPrefix)) score += 45;

  if (categoryLabel === token) score += 40;
  else if (matchesWordBoundary(categoryLabel, token, allowPrefix)) score += 30;

  if (tags.some((tag) => tag === token || matchesWordBoundary(tag, token, false))) score += 30;
  else if (allowPrefix && tags.some((tag) => matchesWordBoundary(tag, token, true))) score += 20;

  if (matchesWordBoundary(subtitle, token, token.length >= 5)) score += 18;

  return score;
}

function scoreExperienceMatch(entry: ExperienceEntry, rawQuery: string): number {
  const q = rawQuery.toLowerCase().trim();
  if (!q) return 0;

  const title = entry.title.toLowerCase();
  const slug = entry.slug.toLowerCase();
  const categoryLabel = entry.categoryLabel.toLowerCase();
  const tags = entry.tags.map((t) => t.toLowerCase());
  const subtitle = entry.subtitle.toLowerCase();

  const exactPhraseMatch =
    title.includes(q) ||
    slug.includes(q) ||
    categoryLabel.includes(q) ||
    tags.some((tag) => tag.includes(q)) ||
    matchesWordBoundary(subtitle, q, q.length >= 5);

  const tokens = q.split(/\s+/).filter(Boolean);
  let score = 0;

  if (title === q) score += 120;
  else if (title.startsWith(q)) score += 90;
  else if (exactPhraseMatch && title.includes(q)) score += 70;

  if (slug === q) score += 60;
  else if (slug.includes(q)) score += 45;

  if (categoryLabel === q) score += 38;
  else if (categoryLabel.includes(q)) score += 28;

  if (tags.some((tag) => tag === q)) score += 32;
  else if (tags.some((tag) => tag.includes(q))) score += 24;

  if (matchesWordBoundary(subtitle, q, q.length >= 5)) score += 20;

  if (tokens.length > 1) {
    let allMatched = true;
    let tokenScore = 0;
    for (const tok of tokens) {
      const s = scoreFieldToken(tok, title, slug, categoryLabel, tags, subtitle);
      if (s === 0) {
        allMatched = false;
        break;
      }
      tokenScore += s;
    }
    if (!exactPhraseMatch && !allMatched) return 0;
    if (allMatched) score += Math.round(tokenScore / tokens.length);
  } else if (score === 0) {
    score = scoreFieldToken(q, title, slug, categoryLabel, tags, subtitle);
  }

  if (score > 0 && entry.featured) score += 4;
  return score;
}

export interface DirectorySearchResult {
  query: string;
  activeScope: ExperienceSearchScope;
  chatMatches: ExperienceEntry[];
  appMatches: ExperienceEntry[];
  /** Non-zero when scoped search yielded 0 hits in active mode but matched the other mode */
  crossScopeHint: { type: ExperienceType; count: number } | null;
}

export function searchExperienceDirectory(
  entries: ExperienceEntry[],
  rawQuery: string,
  activeScope: ExperienceSearchScope
): DirectorySearchResult {
  const query = rawQuery.trim();
  if (!query) {
    return {
      query: '',
      activeScope,
      chatMatches: [],
      appMatches: [],
      crossScopeHint: null,
    };
  }
  const scored = entries
    .map((entry) => ({ entry, score: scoreExperienceMatch(entry, query) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));

  const chatMatches = scored.filter((r) => r.entry.type === 'chat').map((r) => r.entry);
  const appMatches = scored.filter((r) => r.entry.type === 'app').map((r) => r.entry);

  let crossScopeHint: { type: ExperienceType; count: number } | null = null;
  if (activeScope === 'chat' && chatMatches.length === 0 && appMatches.length > 0) {
    crossScopeHint = { type: 'app', count: appMatches.length };
  } else if (activeScope === 'apps' && appMatches.length === 0 && chatMatches.length > 0) {
    crossScopeHint = { type: 'chat', count: chatMatches.length };
  }

  return {
    query,
    activeScope,
    chatMatches,
    appMatches,
    crossScopeHint,
  };
}

/** Account-scoped storage helpers */
export function loadScopedFavoriteExperienceKeys(scope: string): Set<string> {
  const raw = readScopedJson<unknown>(FAV_EXPERIENCES_STORAGE_KEY, scope, []);
  if (!Array.isArray(raw)) return new Set();
  return new Set(
    raw.filter((item): item is string => typeof item === 'string' && parseExperienceKey(item) !== null)
  );
}

export function saveScopedFavoriteExperienceKeys(scope: string, keys: Set<string>): void {
  writeScopedJson(FAV_EXPERIENCES_STORAGE_KEY, scope, Array.from(keys));
}

export function loadScopedRecentExperiences(scope: string): RecentExperienceVisit[] {
  const raw = readScopedJson<unknown>(RECENT_EXPERIENCES_STORAGE_KEY, scope, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is RecentExperienceVisit =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as RecentExperienceVisit).id === 'string' &&
        typeof (item as RecentExperienceVisit).destination === 'string'
    )
    .slice(0, MAX_RECENT_EXPERIENCES);
}

export function pushScopedRecentExperience(
  scope: string,
  prev: RecentExperienceVisit[],
  visit: RecentExperienceVisit
): RecentExperienceVisit[] {
  const next = [visit, ...prev.filter((r) => r.id !== visit.id)].slice(0, MAX_RECENT_EXPERIENCES);
  writeScopedJson(RECENT_EXPERIENCES_STORAGE_KEY, scope, next);
  return next;
}

function normalizeSidebarView(value: unknown, fallback: WorkspaceSidebarView): WorkspaceSidebarView {
  return value === 'recent' || value === 'favourites' || value === 'all' ? value : fallback;
}

export function loadScopedSidebarUiState(scope: string): WorkspaceSidebarUiState {
  const raw = readScopedJson<Partial<WorkspaceSidebarUiState> | null>(
    WORKSPACE_SIDEBAR_STATE_KEY,
    scope,
    null
  );
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_WORKSPACE_SIDEBAR_STATE,
      viewByMode: { chat: 'all', apps: 'all' },
      scrollTopByMode: { chat: 0, apps: 0 },
    };
  }
  const mode: ExperienceMode = raw.mode === 'apps' ? 'apps' : 'chat';
  const legacyView = normalizeSidebarView(raw.view, 'all');
  const rawViewByMode =
    raw.viewByMode && typeof raw.viewByMode === 'object' ? raw.viewByMode : undefined;
  const viewByMode = {
    chat: normalizeSidebarView(rawViewByMode?.chat, legacyView),
    apps: normalizeSidebarView(rawViewByMode?.apps, legacyView),
  };
  return {
    mode,
    view: viewByMode[mode],
    viewByMode,
    chatSearch: typeof raw.chatSearch === 'string' ? raw.chatSearch : '',
    appsSearch: typeof raw.appsSearch === 'string' ? raw.appsSearch : '',
    searchScope:
      raw.searchScope === 'everything' || raw.searchScope === 'chat' || raw.searchScope === 'apps'
        ? raw.searchScope
        : null,
    appsCategoryFilter:
      typeof raw.appsCategoryFilter === 'string' ? raw.appsCategoryFilter : 'all',
    expandedSections:
      raw.expandedSections && typeof raw.expandedSections === 'object'
        ? (raw.expandedSections as Record<string, boolean>)
        : {},
    scrollTopByMode: {
      chat:
        typeof raw.scrollTopByMode?.chat === 'number' && Number.isFinite(raw.scrollTopByMode.chat)
          ? raw.scrollTopByMode.chat
          : 0,
      apps:
        typeof raw.scrollTopByMode?.apps === 'number' && Number.isFinite(raw.scrollTopByMode.apps)
          ? raw.scrollTopByMode.apps
          : 0,
    },
  };
}

export function saveScopedSidebarUiState(scope: string, state: WorkspaceSidebarUiState): void {
  writeScopedJson(WORKSPACE_SIDEBAR_STATE_KEY, scope, state);
}

/**
 * Determine whether a pathname belongs to the unified Home | Chat | Apps workspace shell.
 * Chart Intelligence (/app/intelligence/*), Admin (/app/admin/*), Account/Billing/Settings,
 * Saved (/app/favourites), Notes, Profiles, About, and Store stay outside this inner sidebar.
 */
export function isUnifiedWorkspaceRoute(pathname: string): boolean {
  if (
    pathname.startsWith('/app/intelligence') ||
    pathname.startsWith('/app/admin') ||
    pathname.startsWith('/app/account') ||
    pathname.startsWith('/app/billing') ||
    pathname.startsWith('/app/settings') ||
    pathname.startsWith('/app/favourites') ||
    pathname.startsWith('/app/notes') ||
    pathname.startsWith('/app/profiles') ||
    pathname === '/app' ||
    pathname.startsWith('/app/about') ||
    pathname.startsWith('/app/store')
  ) {
    return false;
  }
  return (
    pathname === '/app/home' ||
    pathname.startsWith('/app/chat') ||
    pathname.startsWith('/app/companions') ||
    pathname.startsWith('/app/consultants') ||
    pathname.startsWith('/app/apps') ||
    pathname.startsWith('/app/reports') ||
    pathname.startsWith('/app/instant-clarity') ||
    pathname.startsWith('/app/life-portrait') ||
    pathname.startsWith('/app/your-time') ||
    pathname.startsWith('/app/timing') ||
    pathname.startsWith('/app/videos') ||
    pathname.startsWith('/app/insights') ||
    pathname.startsWith('/app/birth-chart')
  );
}

export function isSettingsWorkspaceRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/app/billing') ||
    pathname.startsWith('/app/settings') ||
    pathname.startsWith('/app/account') ||
    pathname.startsWith('/app/admin')
  );
}

export function isHomeWorkspaceRoute(pathname: string): boolean {
  return (
    pathname === '/app' ||
    pathname === '/app/home' ||
    pathname.startsWith('/app/life-portrait') ||
    pathname.startsWith('/app/videos') ||
    pathname.startsWith('/app/insights') ||
    pathname.startsWith('/app/your-time') ||
    pathname.startsWith('/app/timing') ||
    pathname.startsWith('/app/birth-chart') ||
    pathname.startsWith('/app/profiles') ||
    pathname.startsWith('/app/birth-charts') ||
    pathname.startsWith('/app/reports') ||
    pathname.startsWith('/app/instant-clarity') ||
    pathname.startsWith('/app/notes') ||
    pathname.startsWith('/app/favourites') ||
    pathname.startsWith('/app/intelligence') ||
    pathname.startsWith('/app/about') ||
    pathname.startsWith('/app/store')
  );
}

export function inferWorkspaceModeFromPath(pathname: string): ExperienceMode | null {
  if (isHomeWorkspaceRoute(pathname) || isSettingsWorkspaceRoute(pathname)) {
    return null;
  }
  if (
    pathname.startsWith('/app/chat') ||
    pathname.startsWith('/app/companions') ||
    pathname.startsWith('/app/consultants')
  ) {
    return 'chat';
  }
  if (isUnifiedWorkspaceRoute(pathname)) {
    return 'apps';
  }
  return null;
}
