import {
  KNOWLEDGE_LIFE_AREAS,
  KNOWLEDGE_LIFE_AREA_LABELS,
  VEDIC_BROWSE_CATEGORIES,
  slugifyKnowledgeThemeGroupKey,
} from '../../../lib/knowledgeTypes';
import {
  INTELLIGENCE_PILLARS,
  type ChartIntelligenceCategoryId,
} from '../intelligence/intelligenceTypes';
import { CLIENT_MINI_APPS } from '../miniAppsClientData';
import type { MiniAppCategory } from '../miniAppsTypes';

export type SidebarIconName =
  | 'home'
  | 'play'
  | 'play-square'
  | 'message-square'
  | 'users'
  | 'compass'
  | 'sparkles'
  | 'clock'
  | 'orbit'
  | 'heart-handshake'
  | 'layout-grid'
  | 'scroll-text'
  | 'shopping-bag'
  | 'notebook-pen'
  | 'star'
  | 'bookmark'
  | 'info';

export interface SidebarLinkNode {
  kind: 'link';
  id: string;
  label: string;
  to: string;
  icon?: SidebarIconName;
  /** Optional extra path prefixes or exact routes that count as active for this item. */
  activeMatchPaths?: string[];
  /** Architectural readiness slot: items with implemented === false are omitted from display cleanly. */
  implemented?: boolean;
}

export interface SidebarGroupNode {
  kind: 'group';
  id: string;
  label: string;
  icon?: SidebarIconName;
  /** Main destination route opened when clicking the group label/icon (separate from arrow expand/collapse). */
  to?: string;
  children: SidebarTreeNode[];
  implemented?: boolean;
}

export interface SidebarSectionNode {
  kind: 'section';
  id: string;
  label: string;
  children: SidebarTreeNode[];
}

export type SidebarTreeNode = SidebarLinkNode | SidebarGroupNode;

export interface SidebarNavSchema {
  topShortcuts: SidebarLinkNode[];
  sections: SidebarSectionNode[];
  bottomGroups: SidebarTreeNode[];
}

export interface SidebarNavBuildOptions {
  /** Optional dynamic Cosmic Library theme groups fetched or supplied at runtime. */
  cosmicThemeGroups?: Array<{ key: string; label: string }>;
}

/**
 * Concise 1-3 word (<= 25 chars) sidebar labels for Chart Intelligence pillars.
 * Keys map cleanly onto INTELLIGENCE_PILLARS IDs without mutating core pillar definitions.
 */
export const CI_PILLAR_SIDEBAR_LABELS: Readonly<
  Partial<Record<ChartIntelligenceCategoryId, string>>
> = {
  foundations: 'Foundations',
  planets: 'Planets',
  houses: 'Houses',
  'yogas-doshas': 'Yogas & Doshas',
  structure: 'Chart Structure',
  divisional: 'Divisional Charts',
  potential: 'Chart Potential',
  domains: 'Life Domains',
  timing: 'Timing Intelligence',
  reliability: 'Reliability',
  tools: 'Analytical Tools',
};

/**
 * Concise 1-3 word (<= 25 chars) sidebar labels for Chart Intelligence views.
 * Enforces single-line sidebar fit without shrinking font sizes or wrapping.
 */
export const CI_VIEW_SIDEBAR_LABELS: Readonly<Record<string, string>> = {
  // Foundations (5)
  'ascendant-profile': 'Ascendant & Lagnesh',
  'ascendant-health': 'Ascendant Health',
  'kendra-trikona-architecture': 'Kendra & Trikona',
  'sign-occupancy-governance': 'Signs & Elements',
  'nakshatra-distribution': 'Nakshatras & Degrees',
  // Planets (4)
  'planetary-comparison-matrix': 'Strength & Health',
  'planet-by-planet-explorer': 'Planet Explorer',
  'authority-influence-rankings': 'Authority & Influence',
  'planetary-vulnerabilities': 'Resilience & Risks',
  // Houses (3)
  'house-overview': 'House Strength',
  'house-lord-analysis': 'Lords & Frames',
  'house-by-house-explorer': 'House Explorer',
  // Yogas & Doshas (4)
  'qualified-yoga-inventory': 'Yogas & Potency',
  'shared-yoga-mechanisms': 'Yoga Clusters',
  'dosha-inventory': 'Doshas & Afflictions',
  'cancellation-mitigation': 'Cancellation Audit',
  // Chart Structure (5)
  'planetary-relationship-matrix': 'Planet Relationships',
  'dispositor-networks': 'Dispositor Chains',
  'influence-footprints': 'Influence Matrices',
  'dominant-planetary-cores': 'Structural Patterns',
  'criticality-bottlenecks': 'Chart Resilience',
  // Divisional Charts (2)
  'cross-divisional-comparison': 'Varga Comparison',
  'reinforcement-contradictions': 'D1–D9 Contrasts',
  // Chart Potential (3)
  'responsibility-matrix': 'Functional Roles',
  'potential-vs-deliverability': 'Promise & Delivery',
  'functional-expression-pathways': 'Expression Pathways',
  // Life Domains (11)
  'life-domain-overview': 'All Domains',
  'wealth-matrix': 'Wealth & Resources',
  'career-matrix': 'Career & Vocation',
  'relationship-matrix': 'Relationships',
  'family-children': 'Family & Roots',
  'education-knowledge': 'Education & Learning',
  'creativity-expression': 'Creativity',
  'property-assets': 'Residence & Assets',
  'social-influence': 'Social Standing',
  'spirituality-transformation': 'Spirituality',
  'health-vitality': 'Vitality',
  // Timing Intelligence (4)
  'current-period-overview': 'Periods & Transits',
  'period-lord-deliverability': 'Period Activation',
  'convergence-and-windows': 'Timing Windows',
  'temporal-evaluation': 'Timing Evaluation',
  // Reliability (2)
  'conflict-reconciliation': 'Signal Conflicts',
  'birth-data-dependability': 'Data Dependability',
  // Analytical Tools (3)
  'compare-entities': 'Compare & Overlay',
  'trace-analytical-findings': 'Trace Findings',
  'structural-experiments': 'What-If Scenarios',
};

/**
 * Ordered concise category metadata for Apps sidebar expansion (derives all 21 apps from CLIENT_MINI_APPS).
 */
const APP_CATEGORY_SIDEBAR_ORDER: ReadonlyArray<{
  slug: MiniAppCategory;
  label: string;
}> = [
  { slug: 'daily_timing', label: 'Daily & Timing' },
  { slug: 'self_chart', label: 'Self & Chart' },
  { slug: 'love', label: 'Love & Bonds' },
  { slug: 'money_career', label: 'Career & Wealth' },
  { slug: 'mind_wellness', label: 'Mind & Wellness' },
];

const APP_SIDEBAR_LABEL_OVERRIDES: Readonly<Record<string, string>> = {
  'daily-horoscope': 'Daily Horoscope',
  'weekly-horoscope': 'Weekly Horoscope',
  'monthly-horoscope': 'Monthly Forecast',
  'current-transits': 'Current Transits',
  'dasha-analysis': 'Dasha Analysis',
  'birth-chart-breakdown': 'Chart Breakdown',
  numerology: 'Numerology',
  'planet-strength-tester': 'Planet Strength',
  'soul-compass': 'Soul Compass',
  'cosmic-archetype': 'Cosmic Archetype',
  'love-forecast': 'Love Forecast',
  'love-compatibility': 'Compatibility',
  'birth-chart-matching': 'Chart Matching',
  'breakup-clarity': 'Breakup Closure',
  'relationship-patterns': 'Pattern Decoder',
  'wealth-blueprint': 'Wealth Blueprint',
  'career-navigator': 'Career Navigator',
  'salary-negotiator': 'Salary Strategist',
  'jupiter-opportunities': 'Jupiter Windows',
  'dream-interpreter': 'Dream Interpreter',
  'affirmations-generator': 'Affirmations',
};

function shortenSidebarLabel(raw: string, maxLen = 22): string {
  const clean = raw.trim();
  if (clean.length <= maxLen) return clean;
  const ampFirst = clean.split('&')[0]?.trim();
  if (ampFirst && ampFirst.length <= maxLen) return ampFirst;
  return clean.slice(0, maxLen).trim();
}

function buildChartIntelligenceChildren(): SidebarTreeNode[] {
  const directLinks: SidebarLinkNode[] = [
    {
      kind: 'link',
      id: 'ci-workstation',
      label: 'Workstation',
      to: '/app/intelligence?workstation=1',
    },
    {
      kind: 'link',
      id: 'ci-overview',
      label: 'Overview',
      to: '/app/intelligence/overview/chart-intelligence-overview',
    },
    {
      kind: 'link',
      id: 'ci-birth-chart',
      label: 'Birth Chart',
      to: '/app/intelligence/birth-chart/full-birth-chart',
    },
  ];

  // Filter out adminOnly/laboratory pillars and single-child direct anchors ('overview', 'birth-chart')
  const pillarGroups: SidebarGroupNode[] = INTELLIGENCE_PILLARS.filter(
    (pillar) =>
      !pillar.adminOnly &&
      pillar.id !== 'laboratory' &&
      pillar.id !== 'overview' &&
      pillar.id !== 'birth-chart' &&
      pillar.views.length > 0
  ).map((pillar) => {
    const visibleViews = pillar.views.filter((view) => !view.adminOnly);
    const primaryView = visibleViews[0];
    return {
      kind: 'group',
      id: `ci-pillar-${pillar.id}`,
      label: shortenSidebarLabel(CI_PILLAR_SIDEBAR_LABELS[pillar.id] ?? pillar.label, 25),
      to: primaryView
        ? `/app/intelligence/${pillar.id}/${primaryView.id}`
        : '/app/intelligence/overview/chart-intelligence-overview',
      children: visibleViews.map((view): SidebarLinkNode => ({
        kind: 'link',
        id: `ci-view-${view.id}`,
        label: shortenSidebarLabel(CI_VIEW_SIDEBAR_LABELS[view.id] ?? view.label, 25),
        to: `/app/intelligence/${pillar.id}/${view.id}`,
      })),
    };
  });

  return [...directLinks, ...pillarGroups];
}

function buildAppsChildren(): SidebarTreeNode[] {
  const allAppsLink: SidebarLinkNode = {
    kind: 'link',
    id: 'apps-all',
    label: 'All Apps',
    to: '/app/apps',
  };

  const categoryGroups: SidebarGroupNode[] = [];
  const seenAppSlugs = new Set<string>();

  for (const catMeta of APP_CATEGORY_SIDEBAR_ORDER) {
    const appsInCat = CLIENT_MINI_APPS.filter(
      (app) => app.isActive !== false && app.category === catMeta.slug
    );
    if (appsInCat.length === 0) continue;

    categoryGroups.push({
      kind: 'group',
      id: `apps-cat-${catMeta.slug}`,
      label: catMeta.label,
      to: `/app/apps?category=${encodeURIComponent(catMeta.slug)}`,
      children: appsInCat.map((app): SidebarLinkNode => {
        seenAppSlugs.add(app.slug);
        const label =
          APP_SIDEBAR_LABEL_OVERRIDES[app.slug] ||
          shortenSidebarLabel(app.shortTitle || app.title, 22);
        return {
          kind: 'link',
          id: `app-${app.slug}`,
          label,
          to: `/app/apps/${app.slug}`,
        };
      }),
    });
  }

  // Fallback for any future/custom categories added to CLIENT_MINI_APPS dynamically
  const uncategorized = CLIENT_MINI_APPS.filter(
    (app) => app.isActive !== false && !seenAppSlugs.has(app.slug)
  );
  if (uncategorized.length > 0) {
    const extraGroups = new Map<string, { slug: string; children: SidebarLinkNode[] }>();
    for (const app of uncategorized) {
      const catLabel = shortenSidebarLabel(app.categoryLabel || 'More Apps', 22);
      const entry = extraGroups.get(catLabel) ?? { slug: app.category, children: [] };
      entry.children.push({
        kind: 'link',
        id: `app-${app.slug}`,
        label: shortenSidebarLabel(app.shortTitle || app.title, 22),
        to: `/app/apps/${app.slug}`,
      });
      extraGroups.set(catLabel, entry);
    }
    for (const [label, entry] of extraGroups.entries()) {
      categoryGroups.push({
        kind: 'group',
        id: `apps-cat-extra-${slugifyKnowledgeThemeGroupKey(label)}`,
        label,
        to: `/app/apps?category=${encodeURIComponent(entry.slug)}`,
        children: entry.children,
      });
    }
  }

  return [allAppsLink, ...categoryGroups];
}

function buildDiscoverYourselfChildren(
  cosmicThemeGroups?: Array<{ key: string; label: string }>
): SidebarTreeNode[] {
  const myChartCategories: SidebarLinkNode[] = VEDIC_BROWSE_CATEGORIES.map((cat) => ({
    kind: 'link',
    id: `discover-my-chart-${cat.key}`,
    label: shortenSidebarLabel(cat.label, 22),
    to: `/app/videos?lens=my_chart&category=${encodeURIComponent(cat.key)}`,
  }));

  const lifeAreaLinks: SidebarLinkNode[] = KNOWLEDGE_LIFE_AREAS.map((area) => {
    const rawLabel = KNOWLEDGE_LIFE_AREA_LABELS[area] || area;
    const conciseLabel = shortenSidebarLabel(rawLabel.split(' & ')[0] || rawLabel, 22);
    return {
      kind: 'link',
      id: `discover-life-area-${area}`,
      label: conciseLabel,
      to: `/app/videos?lens=life_areas&category=${encodeURIComponent(area)}`,
    };
  });

  const cleanThemeGroups = (cosmicThemeGroups ?? [])
    .filter((g) => g.label.trim().length > 0)
    .map((g): SidebarLinkNode => ({
      kind: 'link',
      id: `discover-cosmic-theme-${g.key || slugifyKnowledgeThemeGroupKey(g.label)}`,
      label: shortenSidebarLabel(g.label, 22),
      to: `/app/videos?lens=astrology&category=${encodeURIComponent(
        g.key || slugifyKnowledgeThemeGroupKey(g.label)
      )}`,
    }));

  const cosmicLibraryNode: SidebarTreeNode =
    cleanThemeGroups.length > 0
      ? {
          kind: 'group',
          id: 'discover-cosmic-library',
          label: 'Cosmic Library',
          to: '/app/videos?lens=astrology&category=all',
          children: [
            {
              kind: 'link',
              id: 'discover-cosmic-all',
              label: 'All Library',
              to: '/app/videos?lens=astrology&category=all',
            },
            ...cleanThemeGroups,
          ],
        }
      : {
          kind: 'link',
          id: 'discover-cosmic-library',
          label: 'Cosmic Library',
          to: '/app/videos?lens=astrology&category=all',
        };

  return [
    {
      kind: 'group',
      id: 'discover-my-chart',
      label: 'My Chart',
      to: `/app/videos?lens=my_chart&category=${encodeURIComponent(VEDIC_BROWSE_CATEGORIES[0]?.key || 'all')}`,
      children: myChartCategories,
    },
    {
      kind: 'group',
      id: 'discover-life-areas',
      label: 'Life Areas',
      to: `/app/videos?lens=life_areas&category=${encodeURIComponent(KNOWLEDGE_LIFE_AREAS[0] || 'identity')}`,
      children: lifeAreaLinks,
    },
    cosmicLibraryNode,
    {
      kind: 'link',
      id: 'discover-watch-later',
      label: 'Watch Later',
      to: '/app/videos?collection=watch_later',
    },
    {
      kind: 'link',
      id: 'discover-video-favourites',
      label: 'Video Favourites',
      to: '/app/videos?collection=favourite',
    },
  ];
}

function filterImplementedNodes(nodes: SidebarTreeNode[]): SidebarTreeNode[] {
  const result: SidebarTreeNode[] = [];
  for (const node of nodes) {
    if (node.implemented === false) continue;
    if (node.kind === 'group') {
      const nextChildren = filterImplementedNodes(node.children);
      if (nextChildren.length === 0) continue;
      result.push({ ...node, children: nextChildren });
    } else {
      result.push(node);
    }
  }
  return result;
}

function buildExploreChartNodes(
  cosmicThemeGroups?: Array<{ key: string; label: string }>
): SidebarTreeNode[] {
  return [
    {
      kind: 'link',
      id: 'nav-life-portrait',
      label: 'Life Portrait',
      to: '/app/life-portrait',
      icon: 'scroll-text',
      activeMatchPaths: ['/app/life-portrait'],
    },
    {
      kind: 'group',
      id: 'group-discover-yourself',
      label: 'Discover Yourself',
      icon: 'play',
      to: '/app/videos?lens=my_chart&category=all',
      children: buildDiscoverYourselfChildren(cosmicThemeGroups),
    },
    {
      kind: 'group',
      id: 'group-chart-insights',
      label: 'Chart Breakdown',
      icon: 'sparkles',
      to: '/app/insights',
      children: [
        { kind: 'link', id: 'insights-birth-chart', label: 'Birth Chart', to: '/app/birth-chart' },
        { kind: 'link', id: 'insights-overview', label: 'Overview', to: '/app/insights?tab=overview' },
        { kind: 'link', id: 'insights-strengths', label: 'Strengths', to: '/app/insights?tab=strengths' },
        { kind: 'link', id: 'insights-challenges', label: 'Challenges', to: '/app/insights?tab=challenges' },
        { kind: 'link', id: 'insights-planets', label: 'Planets', to: '/app/insights?tab=planets' },
        { kind: 'link', id: 'insights-houses', label: 'Houses', to: '/app/insights?tab=houses' },
        { kind: 'link', id: 'insights-navamsa', label: 'Navamsa', to: '/app/insights?tab=navamsa' },
        { kind: 'link', id: 'insights-special-patterns', label: 'Special Patterns', to: '/app/insights?tab=special_patterns' },
      ],
    },
    {
      kind: 'link',
      id: 'nav-your-time',
      label: 'Your Time',
      to: '/app/your-time',
      icon: 'clock',
      activeMatchPaths: ['/app/your-time'],
    },
    {
      kind: 'group',
      id: 'group-life-timing',
      label: 'Time Tracker',
      icon: 'clock',
      to: '/app/timing/time-tracker',
      children: [
        {
          kind: 'link',
          id: 'timing-time-tracker',
          label: 'Today',
          to: '/app/timing/time-tracker',
          implemented: true,
        },
        {
          kind: 'link',
          id: 'timing-dasha-tracker',
          label: 'Dasha Tracker',
          to: '/app/timing/dasha-tracker',
          activeMatchPaths: ['/app/timing/dasha-tracker'],
          implemented: true,
        },
        {
          kind: 'link',
          id: 'timing-transit-tracker',
          label: 'Transit Tracker',
          to: '/app/timing/transit-tracker',
          activeMatchPaths: ['/app/timing/transit-tracker'],
          implemented: true,
        },
        {
          kind: 'link',
          id: 'timing-radar',
          label: 'Timing Radar',
          to: '/app/your-time/overview',
          implemented: true,
        },
        {
          kind: 'link',
          id: 'timing-intelligence',
          label: 'Timing Intelligence',
          to: '/app/intelligence/timing/current-period-overview',
          implemented: true,
        },
      ],
    },
    {
      kind: 'group',
      id: 'home-group-chart-intelligence',
      label: 'Chart Intelligence',
      icon: 'orbit',
      to: '/app/intelligence/overview/chart-intelligence-overview',
      children: buildChartIntelligenceChildren(),
    },
  ];
}

export function buildHomeWorkspaceNavSchema(options?: SidebarNavBuildOptions): SidebarNavSchema {
  const topShortcuts: SidebarLinkNode[] = [
    {
      kind: 'link',
      id: 'home-shortcut-profiles',
      label: 'Birth charts',
      to: '/app/profiles',
      icon: 'users',
      activeMatchPaths: ['/app/profiles', '/app/birth-charts'],
    },
    {
      kind: 'link',
      id: 'home-shortcut-chat',
      label: 'Chat',
      to: '/app/chat',
      icon: 'message-square',
      activeMatchPaths: ['/app/chat', '/app/consultants', '/app/companions'],
    },
    {
      kind: 'link',
      id: 'home-shortcut-apps',
      label: 'Apps',
      to: '/app/apps',
      icon: 'layout-grid',
      activeMatchPaths: ['/app/apps'],
    },
    {
      kind: 'link',
      id: 'home-nav-reports',
      label: 'Consultations',
      to: '/app/reports',
      icon: 'scroll-text',
      activeMatchPaths: ['/app/reports', '/app/instant-clarity'],
    },
    {
      kind: 'link',
      id: 'home-nav-store',
      label: 'Store',
      to: '/app/store',
      icon: 'shopping-bag',
      activeMatchPaths: ['/app/store'],
    },
    {
      kind: 'link',
      id: 'home-nav-videos',
      label: 'Videos',
      to: '/app/videos',
      icon: 'play-square',
      activeMatchPaths: ['/app/videos'],
    },
    {
      kind: 'link',
      id: 'home-nav-my-notes',
      label: 'Notes',
      to: '/app/notes',
      icon: 'notebook-pen',
    },
    {
      kind: 'link',
      id: 'home-nav-saved',
      label: 'Saved',
      to: '/app/videos?collection=watch_later',
      icon: 'bookmark',
    },
    {
      kind: 'link',
      id: 'home-nav-favourites',
      label: 'Favourites',
      to: '/app/favourites',
      icon: 'star',
      activeMatchPaths: ['/app/favourites'],
    },
  ];

  const bottomGroups: SidebarTreeNode[] = [
    {
      kind: 'group',
      id: 'home-group-about-cosmiccouncil',
      label: 'About CosmicCouncil',
      icon: 'info',
      to: '/app/about?section=overview',
      children: [
        { kind: 'link', id: 'home-about-overview', label: 'Overview', to: '/app/about?section=overview' },
        { kind: 'link', id: 'home-about-capabilities', label: 'Capabilities', to: '/app/about?section=capabilities' },
        { kind: 'link', id: 'home-about-compare', label: 'Comparison', to: '/app/about?section=compare' },
        { kind: 'link', id: 'home-about-who', label: "Who It's For", to: '/app/about?section=who-can-use' },
        { kind: 'link', id: 'home-about-pricing', label: 'Pricing', to: '/app/about?section=pricing' },
      ],
    },
  ];

  return {
    topShortcuts: topShortcuts.filter((n) => n.implemented !== false),
    sections: [
      {
        kind: 'section',
        id: 'section-home-explore-chart',
        label: 'EXPLORE YOUR CHART',
        children: filterImplementedNodes(buildExploreChartNodes(options?.cosmicThemeGroups)),
      },
    ],
    bottomGroups: filterImplementedNodes(bottomGroups),
  };
}

export const HOME_WORKSPACE_NAV_SCHEMA: SidebarNavSchema = buildHomeWorkspaceNavSchema();

export function buildSidebarNavSchema(_options?: SidebarNavBuildOptions): SidebarNavSchema {
  const rawSections: SidebarSectionNode[] = [
    {
      kind: 'section',
      id: 'section-observatory',
      label: 'OBSERVATORY',
      children: [
        {
          kind: 'group',
          id: 'group-chart-intelligence',
          label: 'Chart Intelligence',
          icon: 'orbit',
          to: '/app/intelligence/overview/chart-intelligence-overview',
          children: buildChartIntelligenceChildren(),
        },
      ],
    },
    {
      kind: 'section',
      id: 'section-my-space',
      label: 'MY SPACE',
      children: [
        {
          kind: 'link',
          id: 'nav-reports',
          label: 'Your Analyses',
          to: '/app/reports',
          icon: 'scroll-text',
          activeMatchPaths: ['/app/reports', '/app/instant-clarity'],
        },
        {
          kind: 'link',
          id: 'nav-my-notes',
          label: 'My Notes',
          to: '/app/notes',
          icon: 'notebook-pen',
        },
        {
          kind: 'link',
          id: 'nav-favourites',
          label: 'Saved',
          to: '/app/favourites',
          icon: 'bookmark',
        },
        {
          kind: 'link',
          id: 'nav-store',
          label: 'Store',
          to: '/app/store',
          icon: 'shopping-bag',
          activeMatchPaths: ['/app/store'],
          implemented: true,
        },
      ],
    },
  ];

  const rawBottomGroups: SidebarTreeNode[] = [
    {
      kind: 'group',
      id: 'group-about-cosmiccouncil',
      label: 'About CosmicCouncil',
      icon: 'info',
      to: '/app/about?section=overview',
      children: [
        { kind: 'link', id: 'about-overview', label: 'Overview', to: '/app/about?section=overview' },
        { kind: 'link', id: 'about-capabilities', label: 'Capabilities', to: '/app/about?section=capabilities' },
        { kind: 'link', id: 'about-compare', label: 'Comparison', to: '/app/about?section=compare' },
        { kind: 'link', id: 'about-who', label: "Who It's For", to: '/app/about?section=who-can-use' },
        { kind: 'link', id: 'about-pricing', label: 'Pricing', to: '/app/about?section=pricing' },
      ],
    },
  ];

  return {
    topShortcuts: [
      { kind: 'link', id: 'shortcut-home', label: 'Home', to: '/app/home', icon: 'home' },
      {
        kind: 'link',
        id: 'shortcut-chat',
        label: 'Chat',
        to: '/app/chat',
        icon: 'message-square',
        activeMatchPaths: ['/app/chat'],
      },
      {
        kind: 'link',
        id: 'shortcut-profiles',
        label: 'Birth Charts',
        to: '/app/profiles',
        icon: 'users',
        activeMatchPaths: ['/app/profiles', '/app/birth-charts'],
      },
    ],
    sections: rawSections.map((sec) => ({
      ...sec,
      children: filterImplementedNodes(sec.children),
    })),
    bottomGroups: filterImplementedNodes(rawBottomGroups),
  };
}

export const SIDEBAR_NAV_SCHEMA: SidebarNavSchema = buildSidebarNavSchema();

/** Parse a schema `to` string into pathname, query params, and hash cleanly. */
function parseTargetUrl(to: string): {
  pathname: string;
  searchParams: URLSearchParams;
  hash: string;
} {
  const hashIdx = to.indexOf('#');
  const hash = hashIdx >= 0 ? to.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? to.slice(0, hashIdx) : to;
  const queryIdx = withoutHash.indexOf('?');
  const pathname = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;
  const search = queryIdx >= 0 ? withoutHash.slice(queryIdx + 1) : '';
  return { pathname, searchParams: new URLSearchParams(search), hash };
}

/**
 * Determine whether a leaf link in the sidebar matches the current React Router location.
 */
export function isSidebarLinkActive(
  link: SidebarLinkNode,
  currentPathname: string,
  currentSearch: string,
  currentHash: string
): boolean {
  const target = parseTargetUrl(link.to);
  const currentParams = new URLSearchParams(currentSearch);

  if (target.hash) {
    return currentPathname === target.pathname && currentHash === target.hash;
  }

  // Exact match or prefix match for activeMatchPaths
  const pathMatched =
    currentPathname === target.pathname ||
    (link.activeMatchPaths?.some(
      (prefix) => currentPathname === prefix || currentPathname.startsWith(`${prefix}/`)
    ) ?? false);

  if (!pathMatched) {
    // Handle /app/insights/:profileId matching /app/insights?tab=...
    if (
      target.pathname === '/app/insights' &&
      currentPathname.startsWith('/app/insights/')
    ) {
      const targetTab = target.searchParams.get('tab');
      const currentTab = currentParams.get('tab') || 'overview';
      return targetTab === currentTab;
    }
    return false;
  }

  // Top shortcut Videos highlights when on bare /app/videos or watch/library detail (not specific sidebar sub-filters)
  if (link.id === 'shortcut-videos') {
    const hasSubFilter =
      currentParams.has('lens') ||
      currentParams.has('category') ||
      currentParams.has('collection');
    return !hasSubFilter;
  }

  // Chart Intelligence Workstation link vs normal CI views
  if (link.id === 'ci-workstation') {
    return (
      currentPathname.startsWith('/app/intelligence') &&
      currentParams.get('workstation') === '1'
    );
  }
  if (
    link.id.startsWith('ci-') &&
    link.id !== 'ci-workstation' &&
    currentParams.get('workstation') === '1'
  ) {
    return false;
  }

  // Query-scoped links (/app/videos?..., /app/insights?tab=..., /app/about?section=...)
  const targetEntries = Array.from(target.searchParams.entries());
  if (targetEntries.length > 0) {
    // Handle default tab fallback on /app/insights or /app/about
    if (target.pathname === '/app/insights' && !currentParams.has('tab')) {
      return target.searchParams.get('tab') === 'overview';
    }
    if (target.pathname === '/app/about' && !currentParams.has('section')) {
      return target.searchParams.get('section') === 'overview';
    }
    return targetEntries.every(([k, v]) => currentParams.get(k) === v);
  }

  // All Apps link matches /app/apps only when no ?category= filter or matches /app/apps cleanly
  if (link.id === 'apps-all') {
    return currentPathname === '/app/apps' && !currentParams.has('category');
  }

  return true;
}

/**
 * Determine whether an expandable group's own main `to` route matches the current location.
 */
export function isSidebarGroupDirectlyActive(
  group: SidebarGroupNode,
  currentPathname: string,
  currentSearch: string,
  currentHash: string
): boolean {
  if (!group.to) return false;
  const target = parseTargetUrl(group.to);
  const currentParams = new URLSearchParams(currentSearch);

  if (target.hash) {
    return currentPathname === target.pathname && currentHash === target.hash;
  }

  const pathMatched =
    currentPathname === target.pathname ||
    (target.pathname === '/app/insights' && currentPathname.startsWith('/app/insights/'));

  if (!pathMatched) return false;

  if (target.pathname === '/app/insights') {
    const currentTab = currentParams.get('tab') || 'overview';
    return currentTab === 'overview';
  }
  if (target.pathname === '/app/about' && !currentParams.has('section')) {
    return target.searchParams.get('section') === 'overview' || target.searchParams.size === 0;
  }
  if (group.id === 'group-apps') {
    return currentPathname === '/app/apps' && !currentParams.has('category');
  }
  if (
    group.id === 'group-chart-intelligence' ||
    group.id === 'home-group-chart-intelligence' ||
    group.id.startsWith('ci-pillar-')
  ) {
    if (currentParams.get('workstation') === '1') return false;
    return currentPathname === target.pathname;
  }

  const targetEntries = Array.from(target.searchParams.entries());
  if (targetEntries.length > 0) {
    return targetEntries.every(([k, v]) => currentParams.get(k) === v);
  }
  return true;
}

/**
 * Find the ordered list of ancestor group IDs leading to the currently active link or sub-group.
 */
export function findActiveAncestorGroupIds(
  schema: SidebarNavSchema,
  currentPathname: string,
  currentSearch: string,
  currentHash: string
): string[] {
  const found = new Set<string>();

  const visit = (nodes: SidebarTreeNode[], trail: string[]) => {
    for (const node of nodes) {
      if (node.kind === 'link') {
        if (isSidebarLinkActive(node, currentPathname, currentSearch, currentHash)) {
          for (const id of trail) found.add(id);
        }
      } else {
        if (isSidebarGroupDirectlyActive(node, currentPathname, currentSearch, currentHash)) {
          for (const id of trail) found.add(id);
        }
        visit(node.children, [...trail, node.id]);
      }
    }
  };

  for (const sec of schema.sections) {
    visit(sec.children, []);
  }
  visit(schema.bottomGroups, []);
  return Array.from(found);
}

/**
 * Flatten all visible links across the schema (useful for label audits & route checks).
 */
export function collectAllSidebarNodes(schema: SidebarNavSchema): SidebarTreeNode[] {
  const collected: SidebarTreeNode[] = [...schema.topShortcuts];
  const walk = (nodes: SidebarTreeNode[]) => {
    for (const node of nodes) {
      collected.push(node);
      if (node.kind === 'group') {
        walk(node.children);
      }
    }
  };
  for (const sec of schema.sections) {
    walk(sec.children);
  }
  walk(schema.bottomGroups);
  return collected;
}
