import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CalendarClock,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Clock,
  Compass,
  Eye,
  GitBranch,
  HeartHandshake,
  Layers,
  Menu,
  Network,
  Orbit,
  Route,
  Scale,
  Sparkles,
  SquareActivity,
  UserCheck,
  X,
} from 'lucide-react';
import type { Category, Currency, Product } from '../types';
import type { SanityArticleItem } from '../lib/sanity';
import FloatingScrollControls from './FloatingScrollControls';
import LandingBirthChartCard from './LandingBirthChartCard';
import ChartViewer from './app/ChartViewer';
import PricingSection from './landing/PricingSection';
import LifePortraitShowcaseSection from './landing/LifePortraitShowcaseSection';
import EditorialShowcaseSections from './landing/EditorialShowcaseSections';
import PlatformShowcaseSection, { renderShowcaseIcon } from './landing/PlatformShowcaseSection';
import {
  PLATFORM_SHOWCASE_ITEMS,
  type ShowcaseIconKey,
} from './landing/platformShowcaseData';
import { BIRTHCHART_CONTENT } from './landing/landingData';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_DAILY_TRANSITS,
} from './app/previewFixtures';

interface Home22CopyLandingPageProps {
  currency?: Currency;
  setCurrency?: (c: Currency) => void;
  favorites?: string[];
  toggleFavorite?: (id: string) => void;
  activeCategory?: Category;
  setActiveCategory?: (cat: Category) => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  sortBy?: 'default' | 'price-asc' | 'price-desc';
  setSortBy?: (s: 'default' | 'price-asc' | 'price-desc') => void;
  showOnlyFavorites?: boolean;
  setShowOnlyFavorites?: (show: boolean) => void;
  sanityPosts?: SanityArticleItem[];
  onSelectProduct?: (product: Product) => void;
  onQuickOrder?: (packageName?: string) => void;
  onWhyUs?: () => void;
  onContact?: () => void;
  onPay?: () => void;
}

type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'fade';

interface RevealProps {
  children: React.ReactNode;
  direction?: RevealDirection;
  delay?: number;
  className?: string;
}

const Reveal: React.FC<RevealProps> = ({
  children,
  direction = 'up',
  delay = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const hiddenTransform: Record<RevealDirection, string> = {
    up: 'translate-y-5 opacity-0',
    down: '-translate-y-4 opacity-0',
    left: '-translate-x-6 opacity-0',
    right: 'translate-x-6 opacity-0',
    fade: 'opacity-0',
  };

  return (
    <div
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={`transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[transform,opacity] motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100 ${
        visible ? 'translate-x-0 translate-y-0 opacity-100' : hiddenTransform[direction]
      } ${className}`}
    >
      {children}
    </div>
  );
};

const HERO_BULLET_POINTS = [
  'Multidimensional Planetary Health Assessment',
  'Planetary & House Dependency Analysis',
  'Conflict, Reinforcement & Reconciliation Analysis',
  'Yoga Potency & Integrity Analysis',
  'Functional Potential & Deliverability Analysis',
  'Advanced Comparative Chart Analytics',
];

const HERO_BULLET_ICONS = [
  SquareActivity,
  Network,
  GitBranch,
  Layers,
  Route,
  ChartNoAxesCombined,
] as const;

const VEDIC_RASHI_GLYPHS = [
  '\u2648\uFE0E',
  '\u2649\uFE0E',
  '\u264A\uFE0E',
  '\u264B\uFE0E',
  '\u264C\uFE0E',
  '\u264D\uFE0E',
  '\u264E\uFE0E',
  '\u264F\uFE0E',
  '\u2650\uFE0E',
  '\u2651\uFE0E',
  '\u2652\uFE0E',
  '\u2653\uFE0E',
] as const;

const NAVAGRAHA_MARKERS = [
  { glyph: '\u2609\uFE0E', angle: 18 },
  { glyph: '\u263D\uFE0E', angle: 58 },
  { glyph: '\u2642\uFE0E', angle: 98 },
  { glyph: '\u263F\uFE0E', angle: 138 },
  { glyph: '\u2643\uFE0E', angle: 178 },
  { glyph: '\u2640\uFE0E', angle: 218 },
  { glyph: '\u2644\uFE0E', angle: 258 },
  { glyph: '\u260A\uFE0E', angle: 298 },
  { glyph: '\u260B\uFE0E', angle: 338 },
] as const;

const mapShowcaseMenuItem = (item: (typeof PLATFORM_SHOWCASE_ITEMS)[number]) => ({
  id: item.id,
  label: item.menuLabel,
  icon: item.menuIcon,
});

const getShowcaseItemsByIds = (ids: string[]) =>
  ids
    .map((id) => PLATFORM_SHOWCASE_ITEMS.find((item) => item.id === id))
    .filter((item): item is (typeof PLATFORM_SHOWCASE_ITEMS)[number] => Boolean(item))
    .map(mapShowcaseMenuItem);

const CHART_INTELLIGENCE_MENU_ITEMS = PLATFORM_SHOWCASE_ITEMS.filter(
  (item) => item.menuGroup === 'CHART INTELLIGENCE'
).map(mapShowcaseMenuItem);

const CHART_INTELLIGENCE_MIDPOINT = Math.ceil(CHART_INTELLIGENCE_MENU_ITEMS.length / 2);
const CHART_INTELLIGENCE_LEFT_COL = CHART_INTELLIGENCE_MENU_ITEMS.slice(
  0,
  CHART_INTELLIGENCE_MIDPOINT
);
const CHART_INTELLIGENCE_RIGHT_COL = CHART_INTELLIGENCE_MENU_ITEMS.slice(
  CHART_INTELLIGENCE_MIDPOINT
);

const PERSONAL_GUIDANCE_MENU_ITEMS = PLATFORM_SHOWCASE_ITEMS.filter(
  (item) => item.menuGroup === 'PERSONAL GUIDANCE'
).map(mapShowcaseMenuItem);

const PERSONAL_GUIDANCE_MIDPOINT = Math.ceil(PERSONAL_GUIDANCE_MENU_ITEMS.length / 2);
const PERSONAL_GUIDANCE_LEFT_COL = PERSONAL_GUIDANCE_MENU_ITEMS.slice(
  0,
  PERSONAL_GUIDANCE_MIDPOINT
);
const PERSONAL_GUIDANCE_RIGHT_COL = PERSONAL_GUIDANCE_MENU_ITEMS.slice(
  PERSONAL_GUIDANCE_MIDPOINT
);

const HOW_TO_USE_MENU_ITEMS = getShowcaseItemsByIds([
  'overview',
  'personal_workspace',
  'professional_use',
]);

export const AI_ADVANTAGE_CARDS = [
  {
    number: '01',
    title: 'The whole chart, not just its highlights',
    description:
      'A birth chart is an interconnected system. CosmicCouncil examines planetary placements, house lordships, aspects, divisional charts, strengths and combinations together, rather than interpreting individual placements in isolation.',
  },
  {
    number: '02',
    title: 'Every promise examined',
    description:
      'A favourable yoga does not necessarily produce favourable results. CosmicCouncil examines chart promises against cancellations, afflictions, planetary weaknesses and other modifying influences before synthesising an interpretation.',
  },
  {
    number: '03',
    title: 'Beyond a single school of astrology',
    description:
      'Explore your chart through Parashari, KP, Jaimini, Western, Hellenistic and Modern astrology. Understand where different methodologies agree, where they differ and what each brings to the interpretation.',
  },
  {
    number: '04',
    title: 'Intelligent synthesis, not isolated predictions',
    description:
      'Hundreds of individual astrological observations are brought together into a coherent interpretation, considering how different influences reinforce, contradict or modify one another.',
  },
  {
    number: '05',
    title: 'Strengths and weaknesses evaluated systematically',
    description:
      'Through multi-step scoring, ranking and evaluation, CosmicCouncil examines the relative strengths of planets, houses and combinations rather than treating every astrological indicator as equally significant.',
  },
  {
    number: '06',
    title: 'Your chart across the timeline of your life',
    description:
      'Explore past experiences, recurring life themes and upcoming planetary periods together. Examine how different phases of your life relate to traditional astrological timing frameworks.',
  },
] as const;

export const AiAdvantageIcon: React.FC<{ index: number }> = ({ index }) => {
  const commonProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.45,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'h-[18px] w-[18px]',
    'aria-hidden': true,
  };

  switch (index) {
    case 0:
      // Layered interconnected chart system
      return (
        <svg {...commonProps}>
          <rect x="4" y="6" width="16" height="12" rx="2.5" />
          <path d="M4 10.5h16M8.5 14.5h7" strokeOpacity="0.8" />
        </svg>
      );
    case 1:
      // Scales balancing promises & cancellations
      return (
        <svg {...commonProps}>
          <path d="M12 4v15.5M8.5 19.5h7" />
          <path d="M5 8.5 12 6.5l7 2" />
          <path d="M5 8.5 3.3 13a2.2 2.2 0 0 0 3.4 0L5 8.5Z" />
          <path d="M19 8.5 17.3 13a2.2 2.2 0 0 0 3.4 0L19 8.5Z" />
        </svg>
      );
    case 2:
      // Multiple schools orbital nodes
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="6.5" strokeOpacity="0.75" />
          <circle cx="12" cy="12" r="2.1" />
          <circle cx="17.2" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="6.8" cy="16.5" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      );
    case 3:
      // Intelligent synthesis node graph
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="6.5" r="2" />
          <circle cx="7" cy="17" r="2" />
          <circle cx="17" cy="17" r="2" />
          <path d="M12 8.5v3.2M12 11.7 8 15.2M12 11.7l4 3.5" />
        </svg>
      );
    case 4:
      // Multi-step scoring bars
      return (
        <svg {...commonProps}>
          <path d="M6.5 18v-4.5M12 18V7.5M17.5 18v-7.5" />
          <path d="M4 19.5h16" strokeOpacity="0.4" />
        </svg>
      );
    default:
      // Life timeline calendar
      return (
        <svg {...commonProps}>
          <rect x="4" y="5.5" width="16" height="14" rx="2.2" />
          <path d="M8 3.8v3.2M16 3.8v3.2M4 9.5h16" />
          <path d="M8 13.2h3.5M8 16h6" strokeOpacity="0.8" />
        </svg>
      );
  }
};

export const LANDING_BENEFITS = [
  {
    title: 'An astrologer who knows your story',
    description:
      'Explore your chart with AI astrologers who understand your circumstances, aspirations, past experiences and ongoing challenges.',
  },
  {
    title: 'Go beyond surface-level interpretations',
    description:
      'Explore the deeper layers of your chart, examine conflicting planetary influences and understand the reasoning behind interpretations.',
  },
  {
    title: 'Conversations that evolve with you',
    description:
      'Build upon previous consultations as your circumstances change, without having to explain your life from the beginning every time.',
  },
  {
    title: 'One chart. Multiple perspectives.',
    description:
      'Examine the same questions through different astrological traditions, comparing interpretations and discovering where they converge or differ.',
  },
  {
    title: 'Understand your changing life phases',
    description:
      'Explore planetary periods, upcoming transits and traditional timing techniques in the context of your personal circumstances.',
  },
  {
    title: 'Question, challenge and explore',
    description:
      "Never settle for an interpretation you don't understand. Ask for explanations, examine alternative possibilities and explore further.",
  },
  {
    title: 'Astrology without fear',
    description:
      'Explore challenging planetary influences without alarming predictions, fatalistic interpretations or unnecessary anxiety.',
  },
  {
    title: 'Discuss what truly matters to you',
    description:
      'Explore sensitive questions about relationships, ambitions, disappointments and personal struggles at your own pace.',
  },
  {
    title: 'Make astrology part of everyday life',
    description:
      'Explore personalised daily horoscopes, current planetary influences and their traditional significance beyond generic zodiac forecasts.',
  },
  {
    title: 'Look beyond a single planetary placement',
    description:
      'Consider planetary strengths, supporting combinations, afflictions and modifying influences before drawing conclusions.',
  },
  {
    title: 'Explore possibilities, not predetermined outcomes',
    description:
      'Use astrology as a framework for understanding possibilities while retaining the freedom to make your own decisions.',
  },
  {
    title: 'No pressure to finish the conversation',
    description:
      'Take your time, reflect on an interpretation and return with new questions whenever you wish to explore further.',
  },
] as const;

export const COMPARISON_METRICS = [
  { value: '600+', label: 'Astrological data points' },
  { value: '6', label: 'Astrological methodologies' },
  { value: '24/7', label: 'Personal consultations' },
] as const;

export const COMPARISON_ROWS = [
  {
    capability: 'Depth of analysis',
    icon: Layers,
    conventional: 'Often prioritises the most prominent chart indicators within the available time.',
    cosmicCouncil: 'Examines hundreds of interconnected chart indicators.',
  },
  {
    capability: 'Astrological knowledge',
    icon: BookOpen,
    conventional: "Depends on the astrologer's training, experience and specialisation.",
    cosmicCouncil: 'Draws upon multiple supported astrological traditions and techniques.',
  },
  {
    capability: 'Conflicting influences',
    icon: Scale,
    conventional: 'Requires considerable manual examination.',
    cosmicCouncil: 'Evaluates supporting, opposing and modifying influences together.',
  },
  {
    capability: 'Chart promises',
    icon: Sparkles,
    conventional: 'May focus on prominent yogas and combinations.',
    cosmicCouncil: 'Examines combinations alongside cancellations, afflictions and planetary condition.',
  },
  {
    capability: 'Planetary evaluation',
    icon: BarChart3,
    conventional: "Depends on the practitioner's preferred assessment methods.",
    cosmicCouncil: 'Multi-step scoring, ranking and evaluation of planetary and house strengths.',
  },
  {
    capability: 'Timing analysis',
    icon: CalendarClock,
    conventional: 'Typically focuses on selected planetary periods and transits.',
    cosmicCouncil: 'Explores multiple timing techniques alongside the underlying chart.',
  },
  {
    capability: 'Consistency',
    icon: Compass,
    conventional: 'Interpretations can vary between practitioners and sessions.',
    cosmicCouncil: 'Standardised calculations and analytical frameworks.',
  },
  {
    capability: 'Transparency',
    icon: Eye,
    conventional: 'The reasoning behind an interpretation may not always be explained.',
    cosmicCouncil: 'Ask how an interpretation was reached and examine its supporting indicators.',
  },
  {
    capability: 'Personal context',
    icon: UserCheck,
    conventional: 'Depends on the information shared and retained during consultations.',
    cosmicCouncil: 'Builds upon your chart, shared circumstances and previous conversations.',
  },
  {
    capability: 'Consultation duration',
    icon: Clock,
    conventional: 'Usually limited to a scheduled appointment.',
    cosmicCouncil: 'Explore questions at your own pace and return whenever needed.',
  },
  {
    capability: 'Different perspectives',
    icon: Orbit,
    conventional: 'May require consulting several astrologers.',
    cosmicCouncil: 'Explore different supported methodologies within one platform.',
  },
  {
    capability: 'Human understanding',
    icon: HeartHandshake,
    conventional: 'Personal intuition, lived experience and genuine human connection.',
    cosmicCouncil: 'Context-aware AI conversations, without human lived experience.',
  },
] as const;

export type ObjectionComparisonTabId = 'human' | 'ai' | 'apps' | 'paid';

export interface ObjectionComparisonTab {
  id: ObjectionComparisonTabId;
  tabLabel: string;
  menuLabel: string;
  heading: string;
  intro: string;
  competitorColumnLabel: string;
  rows: ReadonlyArray<{
    capability: string;
    competitor: string;
    cosmicCouncil: string;
  }>;
  deepComparisonJump?: {
    itemId: string;
    label: string;
  };
}

const COMPARISON_MENU_ICONS: Record<ObjectionComparisonTabId, ShowcaseIconKey> = {
  human: 'users',
  ai: 'cpu',
  apps: 'grid',
  paid: 'wallet',
};

export const OBJECTION_COMPARISON_TABS: readonly ObjectionComparisonTab[] = [
  {
    id: 'human',
    tabLabel: 'Human astrologers',
    menuLabel: 'Human vs AI Astrology',
    heading: 'Beyond the limits of a single consultation.',
    intro:
      'Human astrologers bring experience, intuition and personal understanding. CosmicCouncil offers a different approach through systematic analysis, methodological breadth and ongoing access.',
    competitorColumnLabel: 'Human astrologer',
    rows: [
      {
        capability: 'Analytical coverage',
        competitor: 'Depends on preparation, time and methodology',
        cosmicCouncil: 'Hundreds of interconnected chart indicators',
      },
      {
        capability: 'Astrological traditions',
        competitor: 'Depends on individual expertise',
        cosmicCouncil: 'Multiple supported astrological systems',
      },
      {
        capability: 'Conflicting influences',
        competitor: 'Manual evaluation',
        cosmicCouncil: 'Systematic examination of modifying influences',
      },
      {
        capability: 'Consultation duration',
        competitor: 'Typically appointment-based',
        cosmicCouncil: 'Explore at your own pace',
      },
      {
        capability: 'Follow-up questions',
        competitor: 'May require another consultation',
        cosmicCouncil: 'Return to previous conversations',
      },
      {
        capability: 'Personal context',
        competitor: 'Depends on practitioner records and familiarity',
        cosmicCouncil: 'Build upon your chart and shared context',
      },
      {
        capability: 'Interpretive reasoning',
        competitor: "Depends on the practitioner's approach",
        cosmicCouncil: 'Request explanations and supporting indicators',
      },
      {
        capability: 'Human experience',
        competitor: 'Genuine lived experience and intuition',
        cosmicCouncil: 'AI interpretation without lived experience',
      },
    ],
  },
  {
    id: 'ai',
    tabLabel: 'ChatGPT & Claude',
    menuLabel: 'ChatGPT vs CosmicCouncil',
    heading: 'More than a general-purpose AI reading.',
    intro:
      'General-purpose AI can discuss astrological concepts. CosmicCouncil is designed around dedicated chart calculations, structured astrological data and specialised interpretation workflows.',
    competitorColumnLabel: 'General-purpose AI',
    rows: [
      {
        capability: 'Birth chart calculations',
        competitor: 'Requires reliable data, tools or integrations',
        cosmicCouncil: 'Dedicated astrological calculation architecture',
      },
      {
        capability: 'Astrological data',
        competitor: 'Depends on supplied or retrieved information',
        cosmicCouncil: 'Structured chart data available to the AI',
      },
      {
        capability: 'Divisional charts',
        competitor: 'May require external calculations',
        cosmicCouncil: 'Integrated supported divisional charts',
      },
      {
        capability: 'Planetary strengths',
        competitor: 'Depends on available data and tools',
        cosmicCouncil: 'Dedicated strength evaluation',
      },
      {
        capability: 'Timing systems',
        competitor: 'Requires appropriate data and calculation methods',
        cosmicCouncil: 'Integrated supported timing systems',
      },
      {
        capability: 'Analytical workflow',
        competitor: 'General-purpose reasoning',
        cosmicCouncil: 'Astrology-specific analytical frameworks',
      },
      {
        capability: 'Chart management',
        competitor: 'General conversation or file organisation',
        cosmicCouncil: 'Dedicated birth chart profiles',
      },
      {
        capability: 'AI specialisation',
        competitor: 'Broad general-purpose capabilities',
        cosmicCouncil: 'Astrology-focused consultation experience',
      },
    ],
    deepComparisonJump: {
      itemId: 'vs_chatgpt_claude',
      label: 'See full 14-point comparison',
    },
  },
  {
    id: 'apps',
    tabLabel: 'Astrology apps',
    menuLabel: 'Astrology Apps vs CosmicCouncil',
    heading: 'Go beyond knowing where your planets are.',
    intro:
      'Conventional chart applications are valuable for generating and displaying astrological information. CosmicCouncil brings chart exploration and interactive interpretation into one workspace.',
    competitorColumnLabel: 'Chart-focused apps',
    rows: [
      {
        capability: 'Birth chart generation',
        competitor: 'Core functionality',
        cosmicCouncil: 'Integrated chart generation',
      },
      {
        capability: 'Planetary placements',
        competitor: 'Displayed in charts and tables',
        cosmicCouncil: 'Available for interactive exploration',
      },
      {
        capability: 'Interpretations',
        competitor: 'Often predefined or placement-based',
        cosmicCouncil: 'Contextual AI-generated interpretations',
      },
      {
        capability: 'Follow-up questions',
        competitor: 'Varies by application',
        cosmicCouncil: 'Conversational exploration',
      },
      {
        capability: 'Conflicting influences',
        competitor: 'May require manual interpretation',
        cosmicCouncil: 'Combined analytical exploration',
      },
      {
        capability: 'Methodology comparison',
        competitor: 'Depends on supported systems',
        cosmicCouncil: 'Multiple supported traditions',
      },
      {
        capability: 'Personal circumstances',
        competitor: 'Often limited to birth information',
        cosmicCouncil: 'Discuss actual circumstances and experiences',
      },
      {
        capability: 'Professional tools',
        competitor: 'Varies considerably',
        cosmicCouncil: 'Integrated analytical workspace',
      },
    ],
    deepComparisonJump: {
      itemId: 'vs_professional_software',
      label: 'Compare with JHora, Parashara’s Light, Kala & Solar Fire',
    },
  },
  {
    id: 'paid',
    tabLabel: 'Paid consultations',
    menuLabel: 'Paid Consultations vs CosmicCouncil',
    heading: 'Make your astrology budget go further.',
    intro:
      'An individual consultation provides access to a practitioner for a particular session. A CosmicCouncil membership provides ongoing access to a wider collection of astrological capabilities, subject to plan limits.',
    competitorColumnLabel: 'Pay-per-consultation',
    rows: [
      {
        capability: 'Payment model',
        competitor: 'Typically per appointment',
        cosmicCouncil: 'Membership with included usage',
      },
      {
        capability: 'Follow-up questions',
        competitor: 'May incur additional fees',
        cosmicCouncil: 'Use included membership allowance',
      },
      {
        capability: 'Different life topics',
        competitor: 'Discuss within the booked session',
        cosmicCouncil: 'Explore multiple topics over time',
      },
      {
        capability: 'Chart analysis',
        competitor: 'Depends on consultation package',
        cosmicCouncil: 'Access dedicated analysis tools',
      },
      {
        capability: 'Different methodologies',
        competitor: 'May require separate practitioners',
        cosmicCouncil: 'Explore supported traditions',
      },
      {
        capability: 'Daily exploration',
        competitor: 'Usually not included',
        cosmicCouncil: 'Access supported daily astrology features',
      },
      {
        capability: 'Conversation history',
        competitor: 'Depends on service',
        cosmicCouncil: 'Revisit saved conversations',
      },
      {
        capability: 'Additional profiles',
        competitor: 'May require separate readings',
        cosmicCouncil: 'Subject to membership profile allowance',
      },
    ],
  },
];

export const ConsultationBenefitIcon: React.FC<{ index: number }> = ({ index }) => {
  const commonProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.55,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'h-[18px] w-[18px]',
    'aria-hidden': true,
  };

  switch (index) {
    case 0:
      // User profile
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="8.5" r="3.2" />
          <path d="M5.5 19a6.5 6.5 0 0 1 13 0" />
        </svg>
      );
    case 1:
      // Layered archive / depth
      return (
        <svg {...commonProps}>
          <rect x="4" y="6" width="16" height="12" rx="2.5" />
          <path d="M4 10.5h16M8.5 14.5h7" strokeOpacity="0.8" />
        </svg>
      );
    case 2:
      // Evolving conversations (dual speech bubbles)
      return (
        <svg {...commonProps}>
          <path d="M4.5 7.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H9l-3 2.5V13.5a2 2 0 0 1-1.5-2v-4Z" />
          <path d="M16.5 10.5h1a2 2 0 0 1 2 2v3.5a2 2 0 0 1-1 1.7l-1.5 1.3v-1.5h-4.5a1.5 1.5 0 0 1-1.5-1.5" strokeOpacity="0.7" />
        </svg>
      );
    case 3:
      // Multiple perspectives (orbital nodes)
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="6.5" strokeOpacity="0.75" />
          <circle cx="12" cy="12" r="2.1" />
          <circle cx="17.2" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="6.8" cy="16.5" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      );
    case 4:
      // Changing life phases (calendar + timing clock)
      return (
        <svg {...commonProps}>
          <rect x="4" y="5.5" width="16" height="14" rx="2.2" />
          <path d="M8 3.8v3.2M16 3.8v3.2M4 9.5h16" />
          <circle cx="14.5" cy="14.5" r="2.7" strokeOpacity="0.85" />
          <path d="M14.5 13.4v1.2l.8.6" strokeOpacity="0.85" />
        </svg>
      );
    case 5:
      // Question, challenge & explore (magnifying glass)
      return (
        <svg {...commonProps}>
          <circle cx="10.8" cy="10.8" r="5.8" />
          <path d="m15.2 15.2 4.3 4.3" />
        </svg>
      );
    case 6:
      // Astrology without fear (shield check)
      return (
        <svg {...commonProps}>
          <path d="M12 3.8 18.5 6.5v5.3c0 4.2-2.7 7.4-6.5 8.7-3.8-1.3-6.5-4.5-6.5-8.7V6.5L12 3.8Z" />
          <path d="m9.5 12 1.8 1.8 3.4-3.6" />
        </svg>
      );
    case 7:
      // Private / sensitive matters (padlock)
      return (
        <svg {...commonProps}>
          <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2" />
          <path d="M8.5 10.5V7.8a3.5 3.5 0 1 1 7 0v2.7" />
          <circle cx="12" cy="15.2" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 8:
      // Everyday life (sun)
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="3.6" />
          <path d="M12 3.8v2.1M12 18.1v2.1M3.8 12h2.1M18.1 12h2.1M6.2 6.2l1.5 1.5M16.3 16.3l1.5 1.5M17.8 6.2l-1.5 1.5M7.7 16.3l-1.5 1.5" />
        </svg>
      );
    case 9:
      // Connected placements (network nodes)
      return (
        <svg {...commonProps}>
          <circle cx="7" cy="7" r="2.2" />
          <circle cx="17" cy="17" r="2.2" />
          <path d="M9.2 7h3.3a2.5 2.5 0 0 1 2.5 2.5v2M14.8 17h-3.3A2.5 2.5 0 0 1 9 14.5v-2" />
          <circle cx="17" cy="7" r="1.4" strokeOpacity="0.65" />
        </svg>
      );
    case 10:
      // Possibilities / compass
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="8.5" />
          <polygon points="14.8 9.2 13.1 13.1 9.2 14.8 10.9 10.9 14.8 9.2" />
        </svg>
      );
    default:
      // Unhurried conversation (clock)
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5v4.8l3.2 1.9" />
        </svg>
      );
  }
};

type NavDropdownId =
  | 'chart_intelligence'
  | 'personal_guidance'
  | 'how_to_use'
  | 'compare';

const Home22CopyLandingPage: React.FC<Home22CopyLandingPageProps> = () => {
  useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openNavDropdown, setOpenNavDropdown] = useState<NavDropdownId | null>(null);
  const [mobileOpenAccordion, setMobileOpenAccordion] = useState<NavDropdownId | null>(null);
  const [activeComparisonTab, setActiveComparisonTab] =
    useState<ObjectionComparisonTabId>('human');
  const [showcaseJump, setShowcaseJump] = useState<{ itemId: string; nonce: number } | null>(
    null
  );
  const navRef = useRef<HTMLElement>(null);
  const closeDropdownTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeDropdownTimerRef.current !== null) {
        window.clearTimeout(closeDropdownTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!openNavDropdown) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenNavDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenNavDropdown(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openNavDropdown]);

  const handleDropdownMouseEnter = (dropdown: NavDropdownId) => {
    if (closeDropdownTimerRef.current !== null) {
      window.clearTimeout(closeDropdownTimerRef.current);
      closeDropdownTimerRef.current = null;
    }
    setOpenNavDropdown(dropdown);
  };

  const handleDropdownMouseLeave = (dropdown: NavDropdownId) => {
    if (closeDropdownTimerRef.current !== null) {
      window.clearTimeout(closeDropdownTimerRef.current);
    }
    closeDropdownTimerRef.current = window.setTimeout(() => {
      setOpenNavDropdown((prev) => (prev === dropdown ? null : prev));
      closeDropdownTimerRef.current = null;
    }, 120);
  };

  const activeObjectionComparison = useMemo(
    () =>
      OBJECTION_COMPARISON_TABS.find((tab) => tab.id === activeComparisonTab) ||
      OBJECTION_COMPARISON_TABS[0],
    [activeComparisonTab]
  );

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    setMobileOpenAccordion(null);
    setOpenNavDropdown(null);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const jumpToShowcaseItem = (itemId: string) => {
    setMobileMenuOpen(false);
    setMobileOpenAccordion(null);
    setOpenNavDropdown(null);
    setShowcaseJump({ itemId, nonce: Date.now() });
  };

  const handleSelectComparisonOption = (tabId: ObjectionComparisonTabId) => {
    setActiveComparisonTab(tabId);
    setOpenNavDropdown(null);
    setMobileOpenAccordion(null);
    setMobileMenuOpen(false);
    document.getElementById('why-cosmiccouncil-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] font-sans selection:bg-[#EAE3D7] flex flex-col overflow-x-clip">
      {/* Three-Zone Frosted Top Bar Contract */}
      <header className="fixed top-0 inset-x-0 z-40 w-full px-4 md:px-8 pt-4 animate-cc-slide-down">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-4 xl:gap-6 rounded-2xl bg-[#EAE3D7] px-5 py-3.5 border border-[#3D3830]/12 shadow-[0_10px_28px_-14px_rgba(61,56,48,0.18)]">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-cc-recoleta text-xl sm:text-[22px] font-semibold tracking-[-0.015em] text-[#1F2229] whitespace-nowrap shrink-0 transition-opacity duration-200 hover:opacity-80"
          >
            CosmicCouncil
          </Link>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav ref={navRef} className="hidden lg:flex items-center gap-3 xl:gap-5 2xl:gap-6">
            <Link
              to="/"
              onClick={() => {
                setOpenNavDropdown(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-[13px] xl:text-[14.5px] font-bold transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b text-[#1F2229] border-[#1F2229]/70"
            >
              Home
            </Link>

            {/* Chart Intelligence Hover Dropdown (20 items, 2-column editorial panel) */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('chart_intelligence')}
              onMouseLeave={() => handleDropdownMouseLeave('chart_intelligence')}
            >
              <button
                type="button"
                aria-expanded={openNavDropdown === 'chart_intelligence'}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenNavDropdown((prev) =>
                    prev === 'chart_intelligence' ? null : 'chart_intelligence'
                  )
                }
                className={`inline-flex items-center gap-1 text-[13px] xl:text-[14.5px] font-bold transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b cursor-pointer ${
                  openNavDropdown === 'chart_intelligence'
                    ? 'text-[#1F2229] border-[#1F2229]/60'
                    : 'text-[#3D3830] hover:text-[#1F2229] border-transparent hover:border-[#1F2229]/50'
                }`}
              >
                <span>Chart Intelligence</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openNavDropdown === 'chart_intelligence' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openNavDropdown === 'chart_intelligence' && (
                <div className="absolute left-0 top-full pt-2.5 z-50">
                  <div
                    role="menu"
                    aria-label="Chart Intelligence"
                    className="w-[540px] max-w-[calc(100vw-2rem)] max-h-[75vh] overflow-y-auto rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-2.5 shadow-[0_18px_40px_-14px_rgba(61,56,48,0.28)] animate-cc-drawer-in"
                  >
                    <div className="px-2.5 pb-2 mb-1.5 border-b border-[#3D3830]/10">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B8275]">
                        Chart Intelligence
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2">
                      <div className="space-y-0.5">
                        {CHART_INTELLIGENCE_LEFT_COL.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            onClick={() => jumpToShowcaseItem(item.id)}
                            className="w-full text-left rounded-xl px-2.5 py-2 text-xs font-semibold text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer flex items-center gap-2.5"
                          >
                            {renderShowcaseIcon(item.icon, 'h-3.5 w-3.5 shrink-0 text-[#8B7355]')}
                            <span className="leading-snug">{item.label}</span>
                          </button>
                        ))}
                      </div>
                      <div className="space-y-0.5">
                        {CHART_INTELLIGENCE_RIGHT_COL.map((item) => {
                          const isComparison = item.id === 'vs_professional_software';
                          return (
                            <div
                              key={item.id}
                              className={
                                isComparison
                                  ? 'mt-1 pt-1.5 border-t border-[#3D3830]/12'
                                  : undefined
                              }
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => jumpToShowcaseItem(item.id)}
                                className={`w-full text-left rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                  isComparison
                                    ? 'bg-[#F1ECE3]/75 text-[#3D3830] hover:bg-[#EAE3D7]'
                                    : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  {renderShowcaseIcon(
                                    item.icon,
                                    `h-3.5 w-3.5 shrink-0 ${
                                      isComparison ? 'text-[#B8965A]' : 'text-[#8B7355]'
                                    }`
                                  )}
                                  <span className="leading-snug">{item.label}</span>
                                </span>
                                {isComparison && (
                                  <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#8B7355] shrink-0">
                                    Matrix
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Personal Guidance Hover Dropdown (12 items, 2-column compact panel) */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('personal_guidance')}
              onMouseLeave={() => handleDropdownMouseLeave('personal_guidance')}
            >
              <button
                type="button"
                aria-expanded={openNavDropdown === 'personal_guidance'}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenNavDropdown((prev) =>
                    prev === 'personal_guidance' ? null : 'personal_guidance'
                  )
                }
                className={`inline-flex items-center gap-1 text-[13px] xl:text-[14.5px] font-bold transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b cursor-pointer ${
                  openNavDropdown === 'personal_guidance'
                    ? 'text-[#1F2229] border-[#1F2229]/60'
                    : 'text-[#3D3830] hover:text-[#1F2229] border-transparent hover:border-[#1F2229]/50'
                }`}
              >
                <span>Personal Guidance</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openNavDropdown === 'personal_guidance' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openNavDropdown === 'personal_guidance' && (
                <div className="absolute left-0 top-full pt-2.5 z-50">
                  <div
                    role="menu"
                    aria-label="Personal Guidance"
                    className="w-[460px] max-w-[calc(100vw-2rem)] max-h-[75vh] overflow-y-auto rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-2.5 shadow-[0_18px_40px_-14px_rgba(61,56,48,0.28)] animate-cc-drawer-in"
                  >
                    <div className="px-2.5 pb-2 mb-1.5 border-b border-[#3D3830]/10">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B8275]">
                        Personal Guidance
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2">
                      <div className="space-y-0.5">
                        {PERSONAL_GUIDANCE_LEFT_COL.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            onClick={() => jumpToShowcaseItem(item.id)}
                            className="w-full text-left rounded-xl px-2.5 py-2 text-xs font-semibold text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer flex items-center gap-2.5"
                          >
                            {renderShowcaseIcon(item.icon, 'h-3.5 w-3.5 shrink-0 text-[#8B7355]')}
                            <span className="leading-snug">{item.label}</span>
                          </button>
                        ))}
                      </div>
                      <div className="space-y-0.5">
                        {PERSONAL_GUIDANCE_RIGHT_COL.map((item) => {
                          const isComparison = item.id === 'vs_chatgpt_claude';
                          return (
                            <div
                              key={item.id}
                              className={
                                isComparison
                                  ? 'mt-1 pt-1.5 border-t border-[#3D3830]/12'
                                  : undefined
                              }
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => jumpToShowcaseItem(item.id)}
                                className={`w-full text-left rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                  isComparison
                                    ? 'bg-[#F1ECE3]/75 text-[#3D3830] hover:bg-[#EAE3D7]'
                                    : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  {renderShowcaseIcon(
                                    item.icon,
                                    `h-3.5 w-3.5 shrink-0 ${
                                      isComparison ? 'text-[#B8965A]' : 'text-[#8B7355]'
                                    }`
                                  )}
                                  <span className="leading-snug">{item.label}</span>
                                </span>
                                {isComparison && (
                                  <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#8B7355] shrink-0">
                                    14-pt
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Who Can Use Hover Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('how_to_use')}
              onMouseLeave={() => handleDropdownMouseLeave('how_to_use')}
            >
              <button
                type="button"
                aria-expanded={openNavDropdown === 'how_to_use'}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenNavDropdown((prev) => (prev === 'how_to_use' ? null : 'how_to_use'))
                }
                className={`inline-flex items-center gap-1 text-[13px] xl:text-[14.5px] font-bold transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b cursor-pointer ${
                  openNavDropdown === 'how_to_use'
                    ? 'text-[#1F2229] border-[#1F2229]/60'
                    : 'text-[#3D3830] hover:text-[#1F2229] border-transparent hover:border-[#1F2229]/50'
                }`}
              >
                <span>Who Can Use</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openNavDropdown === 'how_to_use' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openNavDropdown === 'how_to_use' && (
                <div className="absolute left-0 top-full pt-2.5 z-50">
                  <div
                    role="menu"
                    aria-label="Who Can Use"
                    className="w-56 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-1.5 shadow-[0_18px_40px_-14px_rgba(61,56,48,0.28)] animate-cc-drawer-in"
                  >
                    {HOW_TO_USE_MENU_ITEMS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => jumpToShowcaseItem(item.id)}
                        className="w-full text-left rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer flex items-center gap-2.5"
                      >
                        {renderShowcaseIcon(item.icon, 'h-3.5 w-3.5 shrink-0 text-[#8B7355]')}
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Compare Hover Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('compare')}
              onMouseLeave={() => handleDropdownMouseLeave('compare')}
            >
              <button
                type="button"
                aria-expanded={openNavDropdown === 'compare'}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenNavDropdown((prev) => (prev === 'compare' ? null : 'compare'))
                }
                className={`inline-flex items-center gap-1 text-[13px] xl:text-[14.5px] font-bold transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b cursor-pointer ${
                  openNavDropdown === 'compare'
                    ? 'text-[#1F2229] border-[#1F2229]/60'
                    : 'text-[#3D3830] hover:text-[#1F2229] border-transparent hover:border-[#1F2229]/50'
                }`}
              >
                <span>Compare</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openNavDropdown === 'compare' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openNavDropdown === 'compare' && (
                <div className="absolute left-0 top-full pt-2.5 z-50">
                  <div
                    role="menu"
                    aria-label="Compare options"
                    className="w-72 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-1.5 shadow-[0_18px_40px_-14px_rgba(61,56,48,0.28)] animate-cc-drawer-in"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => scrollToSection('comparison-section')}
                      className="w-full text-left rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer flex items-center gap-2.5"
                    >
                      {renderShowcaseIcon('scale', 'h-3.5 w-3.5 shrink-0 text-[#8B7355]')}
                      <span>Conventional Astrology</span>
                    </button>
                    {OBJECTION_COMPARISON_TABS.map((option) => {
                      const isSelected = activeComparisonTab === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="menuitem"
                          onClick={() => handleSelectComparisonOption(option.id)}
                          className={`w-full text-left rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#EAE3D7] text-[#3D3830]'
                              : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            {renderShowcaseIcon(
                              COMPARISON_MENU_ICONS[option.id],
                              'h-3.5 w-3.5 shrink-0 text-[#8B7355]'
                            )}
                            <span>{option.menuLabel}</span>
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#8B7355]" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="text-[13px] xl:text-[14.5px] font-bold text-[#3D3830] hover:text-[#1F2229] transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#1F2229]/50 cursor-pointer"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('support')}
              className="text-[13px] xl:text-[14.5px] font-bold text-[#3D3830] hover:text-[#1F2229] transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#1F2229]/50 cursor-pointer"
            >
              Support
            </button>
            <Link
              to="/home33"
              className="text-[13px] xl:text-[14.5px] font-bold text-[#8B7355] hover:text-[#1F2229] transition-colors duration-200 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#8B7355]/60"
            >
              Home33
            </Link>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/app/login"
              className="group inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-bold text-[#FAF7F2] transition-all duration-200 hover:bg-[#38342E] active:scale-[0.97] whitespace-nowrap shrink-0"
            >
              <span>Login</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>

            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => {
                setMobileOpenAccordion(null);
                setMobileMenuOpen((prev) => !prev);
              }}
              className="lg:hidden inline-flex items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] p-2 text-[#3D3830] hover:bg-[#F1ECE3] active:scale-95 transition-all duration-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden mx-auto max-w-7xl mt-2 rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/10 p-5 shadow-lg space-y-4 animate-cc-drawer-in max-h-[82vh] overflow-y-auto">
            {/* Collapsible Showcase Accordions (closed by default on open) */}
            <div className="space-y-2 border-b border-[#3D3830]/10 pb-3">
              <div>
                <button
                  type="button"
                  aria-expanded={mobileOpenAccordion === 'chart_intelligence'}
                  onClick={() =>
                    setMobileOpenAccordion((prev) =>
                      prev === 'chart_intelligence' ? null : 'chart_intelligence'
                    )
                  }
                  className="w-full flex items-center justify-between rounded-xl px-2 py-2.5 text-[15px] font-bold text-[#3D3830] hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                >
                  <span>Chart Intelligence</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#8B8275] transition-transform duration-200 ${
                      mobileOpenAccordion === 'chart_intelligence' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {mobileOpenAccordion === 'chart_intelligence' && (
                  <div className="mt-1 rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3]/70 p-2 max-h-72 overflow-y-auto space-y-0.5">
                    {CHART_INTELLIGENCE_MENU_ITEMS.map((item) => {
                      const isComparison = item.id === 'vs_professional_software';
                      return (
                        <div
                          key={item.id}
                          className={
                            isComparison
                              ? 'mt-1 pt-1.5 border-t border-[#3D3830]/12'
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            onClick={() => jumpToShowcaseItem(item.id)}
                            className={`w-full text-left rounded-lg px-3 py-2 min-h-[38px] text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                              isComparison
                                ? 'bg-[#FDFBF7]/90 text-[#3D3830]'
                                : 'text-[#5C5449] hover:bg-[#FDFBF7]/75 hover:text-[#3D3830]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              {renderShowcaseIcon(
                                item.icon,
                                `h-3.5 w-3.5 shrink-0 ${
                                  isComparison ? 'text-[#B8965A]' : 'text-[#8B7355]'
                                }`
                              )}
                              <span>{item.label}</span>
                            </span>
                            {isComparison && (
                              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#8B7355] shrink-0">
                                Matrix
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  aria-expanded={mobileOpenAccordion === 'personal_guidance'}
                  onClick={() =>
                    setMobileOpenAccordion((prev) =>
                      prev === 'personal_guidance' ? null : 'personal_guidance'
                    )
                  }
                  className="w-full flex items-center justify-between rounded-xl px-2 py-2.5 text-[15px] font-bold text-[#3D3830] hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                >
                  <span>Personal Guidance</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#8B8275] transition-transform duration-200 ${
                      mobileOpenAccordion === 'personal_guidance' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {mobileOpenAccordion === 'personal_guidance' && (
                  <div className="mt-1 rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3]/70 p-2 max-h-64 overflow-y-auto space-y-0.5">
                    {PERSONAL_GUIDANCE_MENU_ITEMS.map((item) => {
                      const isComparison = item.id === 'vs_chatgpt_claude';
                      return (
                        <div
                          key={item.id}
                          className={
                            isComparison
                              ? 'mt-1 pt-1.5 border-t border-[#3D3830]/12'
                              : undefined
                          }
                        >
                          <button
                            type="button"
                            onClick={() => jumpToShowcaseItem(item.id)}
                            className={`w-full text-left rounded-lg px-3 py-2 min-h-[38px] text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                              isComparison
                                ? 'bg-[#FDFBF7]/90 text-[#3D3830]'
                                : 'text-[#5C5449] hover:bg-[#FDFBF7]/75 hover:text-[#3D3830]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              {renderShowcaseIcon(
                                item.icon,
                                `h-3.5 w-3.5 shrink-0 ${
                                  isComparison ? 'text-[#B8965A]' : 'text-[#8B7355]'
                                }`
                              )}
                              <span>{item.label}</span>
                            </span>
                            {isComparison && (
                              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#8B7355] shrink-0">
                                14-pt
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[15px]">
              <Link
                to="/"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMobileOpenAccordion(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-left font-bold text-[#1F2229] py-1.5"
              >
                Home
              </Link>
              <button
                type="button"
                aria-expanded={mobileOpenAccordion === 'how_to_use'}
                onClick={() =>
                  setMobileOpenAccordion((prev) =>
                    prev === 'how_to_use' ? null : 'how_to_use'
                  )
                }
                className="inline-flex items-center gap-1.5 text-left font-bold text-[#3D3830] py-1.5"
              >
                <span>Who Can Use</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    mobileOpenAccordion === 'how_to_use' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {mobileOpenAccordion === 'how_to_use' && (
                <div className="col-span-2 rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3]/70 p-2 space-y-1">
                  {HOW_TO_USE_MENU_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jumpToShowcaseItem(item.id)}
                      className="w-full text-left rounded-lg px-3 py-2 text-xs font-bold text-[#5C5449] hover:bg-[#FDFBF7]/70 hover:text-[#3D3830] transition-colors flex items-center gap-2.5"
                    >
                      {renderShowcaseIcon(item.icon, 'h-3.5 w-3.5 shrink-0 text-[#8B7355]')}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                aria-expanded={mobileOpenAccordion === 'compare'}
                onClick={() =>
                  setMobileOpenAccordion((prev) => (prev === 'compare' ? null : 'compare'))
                }
                className="inline-flex items-center gap-1.5 text-left font-bold text-[#3D3830] py-1.5"
              >
                <span>Compare</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    mobileOpenAccordion === 'compare' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {mobileOpenAccordion === 'compare' && (
                <div className="col-span-2 rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3]/70 p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => scrollToSection('comparison-section')}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs font-bold text-[#5C5449] hover:bg-[#FDFBF7]/70 hover:text-[#3D3830] transition-colors flex items-center gap-2.5"
                  >
                    {renderShowcaseIcon('scale', 'h-3.5 w-3.5 shrink-0 text-[#8B7355]')}
                    <span>Conventional Astrology</span>
                  </button>
                  {OBJECTION_COMPARISON_TABS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectComparisonOption(option.id)}
                      className={`w-full text-left rounded-lg px-3 py-2 text-xs font-bold transition-colors flex items-center justify-between gap-2 ${
                        activeComparisonTab === option.id
                          ? 'bg-[#FDFBF7] text-[#3D3830]'
                          : 'text-[#5C5449] hover:bg-[#FDFBF7]/70 hover:text-[#3D3830]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {renderShowcaseIcon(
                          COMPARISON_MENU_ICONS[option.id],
                          'h-3.5 w-3.5 shrink-0 text-[#8B7355]'
                        )}
                        <span>{option.menuLabel}</span>
                      </span>
                      {activeComparisonTab === option.id && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#8B7355]" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => scrollToSection('pricing')}
                className="text-left font-bold text-[#3D3830] py-1.5"
              >
                Pricing
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('support')}
                className="text-left font-bold text-[#3D3830] py-1.5"
              >
                Support
              </button>
              <Link
                to="/home33"
                onClick={() => setMobileMenuOpen(false)}
                className="text-left font-bold text-[#8B7355] py-1.5"
              >
                Home33
              </Link>
              <Link
                to="/app/home?preview=1"
                onClick={() => setMobileMenuOpen(false)}
                className="text-left font-bold text-[#3D3830] py-1.5"
              >
                Live preview
              </Link>
            </div>
            <div className="pt-3 border-t border-[#3D3830]/10 flex items-center gap-3">
              <Link
                to="/app/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center rounded-full bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] active:scale-[0.98] transition-transform"
              >
                Login with Gmail
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* 1. TWO-COLUMN HERO SECTION */}
        <section
          id="hero-birth-chart"
          className="relative overflow-hidden bg-gradient-to-b from-[#EFE9DF] via-[#FAF7F2] to-[#FAF7F2]"
        >
          {/* Subtle Observatory Atmospheric Texture & Orbital Arcs */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-0 opacity-60"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(61, 56, 48, 0.11) 1px, transparent 1px)',
                backgroundSize: '26px 26px',
                maskImage:
                  'radial-gradient(ellipse 85% 65% at 50% 35%, #000 35%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 85% 65% at 50% 35%, #000 35%, transparent 100%)',
              }}
            />
            <div
              className="absolute right-[10%] top-[42%] h-[480px] w-[620px] -translate-y-1/2 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(184, 150, 90, 0.16) 0%, rgba(234, 227, 215, 0.25) 45%, transparent 75%)',
              }}
            />
            {/* Vedic Celestial Observatory Astrolabe Dial (anchored behind right-column form card) */}
            <svg
              viewBox="0 0 960 960"
              fill="none"
              className="absolute -top-16 -right-44 sm:-top-20 sm:-right-28 lg:-top-20 lg:right-[-4%] h-[760px] w-[760px] sm:h-[900px] sm:w-[900px] lg:h-[980px] lg:w-[980px]"
            >
              {/* Outer Nakshatra & Rashi Rotating Bezel */}
              <g className="animate-cc-slow-orbit">
                <circle
                  cx="480"
                  cy="480"
                  r="446"
                  stroke="#B8965A"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                  strokeDasharray="3 7"
                />
                <circle
                  cx="480"
                  cy="480"
                  r="432"
                  stroke="#3D3830"
                  strokeOpacity="0.10"
                  strokeWidth="1"
                />
                <circle
                  cx="480"
                  cy="480"
                  r="386"
                  stroke="#B8965A"
                  strokeOpacity="0.18"
                  strokeWidth="1"
                />
                <circle
                  cx="480"
                  cy="480"
                  r="332"
                  stroke="#3D3830"
                  strokeOpacity="0.08"
                  strokeWidth="0.9"
                  strokeDasharray="2 6"
                />

                {/* 27 Nakshatra Lunar Mansion Ticks (13°20′ each) */}
                {Array.from({ length: 27 }).map((_, idx) => {
                  const deg = (idx * 360) / 27;
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const x1 = 480 + Math.cos(rad) * 422;
                  const y1 = 480 + Math.sin(rad) * 422;
                  const x2 = 480 + Math.cos(rad) * 432;
                  const y2 = 480 + Math.sin(rad) * 432;
                  return (
                    <line
                      key={`nak-${idx}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#B8965A"
                      strokeOpacity="0.34"
                      strokeWidth="1.2"
                    />
                  );
                })}

                {/* 12 Rashi (30°) Divisions & Astronomical Glyphs */}
                {VEDIC_RASHI_GLYPHS.map((glyph, idx) => {
                  const lineDeg = idx * 30;
                  const lineRad = ((lineDeg - 90) * Math.PI) / 180;
                  const lx1 = 480 + Math.cos(lineRad) * 386;
                  const ly1 = 480 + Math.sin(lineRad) * 386;
                  const lx2 = 480 + Math.cos(lineRad) * 446;
                  const ly2 = 480 + Math.sin(lineRad) * 446;

                  const glyphDeg = idx * 30 + 15;
                  const glyphRad = ((glyphDeg - 90) * Math.PI) / 180;
                  const gx = 480 + Math.cos(glyphRad) * 406;
                  const gy = 480 + Math.sin(glyphRad) * 406;

                  return (
                    <g key={`rashi-${idx}`}>
                      <line
                        x1={lx1}
                        y1={ly1}
                        x2={lx2}
                        y2={ly2}
                        stroke="#3D3830"
                        strokeOpacity="0.16"
                        strokeWidth="1"
                      />
                      <text
                        x={gx}
                        y={gy}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#7A6245"
                        fillOpacity="0.24"
                        fontSize="15"
                        fontFamily="var(--cc-font-display)"
                      >
                        {glyph}
                      </text>
                    </g>
                  );
                })}

                {/* 9 Navagraha Orbit Markers */}
                {NAVAGRAHA_MARKERS.map(({ glyph, angle }) => {
                  const rad = ((angle - 90) * Math.PI) / 180;
                  const nx = 480 + Math.cos(rad) * 332;
                  const ny = 480 + Math.sin(rad) * 332;
                  const gx = 480 + Math.cos(rad) * 354;
                  const gy = 480 + Math.sin(rad) * 354;
                  return (
                    <g key={`graha-${angle}`}>
                      <circle
                        cx={nx}
                        cy={ny}
                        r="2.6"
                        fill="#B8965A"
                        fillOpacity="0.34"
                      />
                      <text
                        x={gx}
                        y={gy}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#3D3830"
                        fillOpacity="0.18"
                        fontSize="13"
                        fontFamily="var(--cc-font-display)"
                      >
                        {glyph}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Inner Vedic Kundali Lattice & Aspect Chords (gentle counter-rotation) */}
              <g className="animate-cc-slow-orbit-reverse">
                <circle
                  cx="480"
                  cy="480"
                  r="268"
                  stroke="#B8965A"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                />

                {/* Inscribed North Indian Kundali Diamond Chart Geometry */}
                <rect
                  x="291"
                  y="291"
                  width="378"
                  height="378"
                  stroke="#B8965A"
                  strokeOpacity="0.14"
                  strokeWidth="1"
                />
                <polygon
                  points="480,291 669,480 480,669 291,480"
                  stroke="#B8965A"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                />
                <line
                  x1="291"
                  y1="291"
                  x2="669"
                  y2="669"
                  stroke="#3D3830"
                  strokeOpacity="0.08"
                  strokeWidth="0.9"
                />
                <line
                  x1="669"
                  y1="291"
                  x2="291"
                  y2="669"
                  stroke="#3D3830"
                  strokeOpacity="0.08"
                  strokeWidth="0.9"
                />

                {/* Faint Trine & Sextile Aspect Chords */}
                <polygon
                  points="480,148 767,646 193,646"
                  stroke="#B8965A"
                  strokeOpacity="0.11"
                  strokeWidth="0.9"
                  strokeDasharray="3 6"
                />
                <polygon
                  points="480,812 767,314 193,314"
                  stroke="#B8965A"
                  strokeOpacity="0.09"
                  strokeWidth="0.9"
                  strokeDasharray="3 6"
                />

                {/* Inner Meridian Rings */}
                <circle
                  cx="480"
                  cy="480"
                  r="112"
                  stroke="#3D3830"
                  strokeOpacity="0.09"
                  strokeWidth="0.9"
                />
                <circle
                  cx="480"
                  cy="480"
                  r="36"
                  stroke="#B8965A"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
                <circle cx="480" cy="480" r="3" fill="#B8965A" fillOpacity="0.32" />
              </g>
            </svg>
          </div>

          <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-6 pt-36 pb-16 sm:pt-40 md:pt-44 md:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* LEFT COLUMN: Exact User Headline, Description & Animated Line Cards */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-3.5 animate-cc-slide-up" style={{ animationDelay: '40ms' }}>
                  <p className="text-xs sm:text-[13px] font-medium uppercase tracking-[0.14em] text-[#8B7355]">
                    ANCIENT WISDOM. MODERN INTELLIGENCE.
                  </p>

                  <h1
                    className="font-cc-recoleta text-4xl sm:text-5xl md:text-[54px] font-semibold text-[#3D3830] tracking-[-0.018em] leading-[1.08]"
                    style={{ textWrap: 'balance' }}
                  >
                    Take all the guesswork out of your Birth Chart
                  </h1>

                  {/* Mobile quick-jump to form */}
                  <div className="pt-1 lg:hidden">
                    <button
                      type="button"
                      onClick={() => scrollToSection('hero-chart-form-card')}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3D3830] underline underline-offset-4 cursor-pointer"
                    >
                      <span>Enter your birth details</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 6 Premium Line Cards with Soft Sublime Sliding Animations */}
                <ul className="space-y-3 pt-2">
                  {HERO_BULLET_POINTS.map((point, idx) => {
                    const BulletIcon = HERO_BULLET_ICONS[idx] || Orbit;
                    return (
                      <li key={point}>
                        <Reveal direction="left" delay={80 + idx * 60}>
                          <div className="group inline-flex w-fit max-w-full items-center gap-3.5 rounded-xl border border-[#3D3830]/16 bg-[#FDFBF7] px-5 py-3 shadow-[0_6px_18px_-10px_rgba(61,56,48,0.18)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:translate-x-1.5 hover:border-[#B8965A]/65 hover:shadow-[0_10px_24px_-10px_rgba(61,56,48,0.24)]">
                            <span
                              aria-hidden="true"
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EAE3D7] text-[#8B7355] transition-colors duration-300 group-hover:bg-[#4A453D] group-hover:text-[#FAF7F2]"
                            >
                              <BulletIcon className="h-3.5 w-3.5 stroke-[2]" />
                            </span>
                            <span className="text-[15px] sm:text-base font-medium text-[#3D3830] leading-snug">
                              {point}
                            </span>
                          </div>
                        </Reveal>
                      </li>
                    );
                  })}
                </ul>

                <Reveal direction="up" delay={440}>
                  <div className="pt-2 grid grid-cols-2 sm:flex sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5">
                    <Link
                      to="/app/login"
                      className="group inline-flex min-h-[48px] sm:min-h-[54px] items-center justify-center gap-2 sm:gap-3 rounded-full border border-[#3D3830]/25 bg-gradient-to-b from-[#EDE6DA] to-[#DFD5C5] px-3.5 py-3 sm:px-7 sm:py-3.5 text-sm sm:text-[15px] font-medium text-[#3D3830] shadow-[0_10px_26px_-14px_rgba(61,56,48,0.28),inset_0_1px_0_rgba(255,255,255,0.55)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#B8965A]/80 hover:from-[#E7DFD1] hover:to-[#D6C9B5] hover:shadow-[0_14px_32px_-12px_rgba(61,56,48,0.32)] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] whitespace-nowrap"
                    >
                      <svg className="h-4 w-4 shrink-0 text-[#7A6245]" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="currentColor"
                          d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                        />
                      </svg>
                      <span className="sm:hidden">Login</span>
                      <span className="hidden sm:inline">Login with Gmail</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#7A6245] transition-transform duration-300 group-hover:translate-x-0.5" />
                    </Link>

                    <Link
                      to="/app/home?preview=1"
                      className="group inline-flex min-h-[48px] sm:min-h-[54px] items-center justify-center gap-2 sm:gap-3 rounded-full border border-[#3D3830]/25 bg-gradient-to-b from-[#EDE6DA] to-[#DFD5C5] px-3.5 py-3 sm:px-7 sm:py-3.5 text-sm sm:text-[15px] font-medium text-[#3D3830] shadow-[0_10px_26px_-14px_rgba(61,56,48,0.28),inset_0_1px_0_rgba(255,255,255,0.55)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#B8965A]/80 hover:from-[#E7DFD1] hover:to-[#D6C9B5] hover:shadow-[0_14px_32px_-12px_rgba(61,56,48,0.32)] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] whitespace-nowrap"
                    >
                      <Eye className="h-4 w-4 shrink-0 text-[#7A6245]" />
                      <span className="sm:hidden">Preview</span>
                      <span className="hidden sm:inline">Live Preview</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#7A6245] transition-transform duration-300 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </Reveal>
              </div>

              {/* RIGHT COLUMN: Single-Page Birth Chart Form -> Inline Gmail Handoff + Live Preview */}
              <div
                id="hero-chart-form-card"
                className="lg:col-span-5 lg:sticky lg:top-24 space-y-4 animate-cc-slide-up"
                style={{ animationDelay: '160ms' }}
              >
                <LandingBirthChartCard variant="hero" />

                <div className="flex flex-wrap items-center justify-between gap-3 px-2">
                  <Link
                    to="/app/home?preview=1"
                    className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span className="underline underline-offset-4">Explore live preview</span>
                    <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>

                  <Link
                    to="/app/login"
                    className="text-xs text-[#8B8275] hover:text-[#3D3830] transition-colors"
                  >
                    Already have an account? Sign in
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 1.1 YOUR LIFE PORTRAIT (ALL 14 LIVE GALLERY CARDS) */}
        <LifePortraitShowcaseSection />

        {/* 1.2 EDITORIAL EXPERIENCE SHOWCASE (Monitor Your Time -> Strengths -> Videos -> Traditions 2x2) */}
        <EditorialShowcaseSections />

        {/* 1.25 NESTED INTERACTIVE PLATFORM SHOWCASE */}
        <PlatformShowcaseSection jumpRequest={showcaseJump} />

        {/* 1A. 6 WAYS AI ASTROLOGY IS BETTER THAN HUMAN ASTROLOGY */}
        <section
          id="ai-advantage-section"
          className="bg-gradient-to-br from-[#1F2229] via-[#242832] to-[#292D36] text-[#F4EFE6] py-16 sm:py-20 lg:py-24 border-t border-[#3D3830]/15"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <Reveal direction="up">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-28">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#B8965A]">
                    THE COSMICCOUNCIL ADVANTAGE
                  </p>
                  <h2
                    className="font-cc-recoleta text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-[-0.015em] leading-[1.1] text-[#F4EFE6]"
                    style={{ textWrap: 'balance' }}
                  >
                    The depth of astrology.
                    <br />
                    <span className="text-[#B8965A]">The power of AI.</span>
                  </h2>
                  <div className="h-px w-12 bg-[#B8965A]" aria-hidden="true" />
                  <p className="text-base sm:text-lg font-medium text-[#F4EFE6] leading-snug">
                    Traditional knowledge. Extraordinary analytical depth.
                  </p>
                  <p className="text-sm sm:text-base leading-[1.72] text-[#D2CBC0]">
                    Hundreds of astrological indicators. Multiple schools of interpretation. Complex planetary interactions. CosmicCouncil brings them together to offer a more comprehensive and deeply personal astrology experience.
                  </p>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  {AI_ADVANTAGE_CARDS.map((item, idx) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-white/10 bg-white/[0.045] p-5 sm:p-6 flex flex-col items-start text-left space-y-3 transition-colors duration-200 hover:bg-white/[0.07] hover:border-[#B8965A]/35"
                    >
                      <div className="flex w-full items-center justify-between gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B8965A]/15 border border-[#B8965A]/30 text-[#D6B77D]">
                          <AiAdvantageIcon index={idx} />
                        </span>
                        <span className="text-xs font-medium text-[#8B8275] tabular-nums">
                          {item.number}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#F4EFE6] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#C8C0B4]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. PRODUCTS A: BIRTH CHART ANALYSIS (temporarily hidden) */}
        {false && (
        <section
          id="observatory-showcase"
          className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FDFBF7] py-16 md:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-10 sm:space-y-12">
            <Reveal direction="up">
              <div className="max-w-3xl space-y-4 text-left">
                <h2
                  className="font-cc-recoleta text-[clamp(2.35rem,5vw,4.1rem)] font-semibold leading-[1.06] tracking-[-0.018em] text-[#3D3830]"
                  style={{ textWrap: 'balance' }}
                >
                  Deep Birth Chart Analysis
                </h2>
                <p
                  className="font-cc-display text-xl sm:text-2xl font-medium leading-[1.25] tracking-[-0.015em] text-[#5C5449]"
                  style={{ textWrap: 'balance' }}
                >
                  {BIRTHCHART_CONTENT.headline}
                </p>
                <p className="text-base sm:text-lg leading-[1.68] text-[#5C5449]">
                  {BIRTHCHART_CONTENT.lead}
                </p>
              </div>
            </Reveal>

            <Reveal direction="up" delay={70}>
              <ChartViewer
                chart={PREVIEW_CHART_JSON}
                dailyTransits={PREVIEW_DAILY_TRANSITS}
                initialMode="vedic"
                gender="Male"
              />
            </Reveal>
          </div>
        </section>
        )}

        {/* 4B. COMPARISON: CONVENTIONAL ASTROLOGY VS COSMICCOUNCIL */}
        <section
          id="comparison-section"
          className="scroll-mt-24 bg-gradient-to-br from-[#1F2229] via-[#242832] to-[#292D36] text-[#F4EFE6] py-16 sm:py-20 lg:py-24 border-t border-[#3D3830]/15"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-10 sm:space-y-12">
            <Reveal direction="up">
              <div className="max-w-4xl space-y-5">
                <div className="h-px w-12 bg-[#B8965A]" aria-hidden="true" />
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#B8965A]">
                  THE COSMICCOUNCIL ADVANTAGE
                </p>
                <h2
                  className="font-cc-recoleta text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-[-0.015em] leading-[1.1] text-[#F4EFE6]"
                  style={{ textWrap: 'balance' }}
                >
                  What happens when astrology is no longer limited by human capacity?
                </h2>
                <div className="space-y-4 text-sm sm:text-base leading-[1.72] text-[#D2CBC0]">
                  <p>
                    A birth chart contains hundreds of interconnected indicators. Examining every planetary placement, combination, cancellation, divisional chart and timing sequence within a conventional consultation is an enormous undertaking.
                  </p>
                  <p>
                    CosmicCouncil brings together dedicated astrological calculations, multiple analytical techniques and AI reasoning to explore your chart with a breadth and depth that would otherwise require considerable time and effort.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 pt-3">
                  {COMPARISON_METRICS.map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 space-y-1"
                    >
                      <p className="font-mono text-2xl sm:text-3xl font-medium text-[#C9A769] tabular-nums">
                        {metric.value}
                      </p>
                      <p className="text-xs sm:text-sm text-[#D2CBC0]">{metric.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal direction="up" delay={60}>
              <div className="rounded-3xl border border-white/10 bg-[#1B1E25]/75 p-4 sm:p-6 lg:p-7 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)]">
                {/* Desktop Comparison Table */}
                <div className="hidden md:block space-y-1.5">
                  <div className="grid grid-cols-12 gap-5 px-4 py-3.5 rounded-2xl bg-white/[0.05] items-center">
                    <div className="col-span-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[#9D9589]">
                      CAPABILITY
                    </div>
                    <div className="col-span-4 text-sm font-semibold text-[#F4EFE6]">
                      Conventional astrology
                    </div>
                    <div className="col-span-5 text-sm font-semibold text-[#C9A769]">
                      CosmicCouncil
                    </div>
                  </div>

                  <div className="space-y-1">
                    {COMPARISON_ROWS.map((row, idx) => {
                      const TopicIcon = row.icon;
                      return (
                        <div
                          key={row.capability}
                          className={`grid grid-cols-12 gap-5 px-4 py-4 rounded-2xl items-start transition-colors duration-200 hover:bg-white/[0.045] ${
                            idx % 2 === 1 ? 'bg-white/[0.02]' : ''
                          }`}
                        >
                          <div className="col-span-3 flex items-center gap-3 text-sm font-medium text-[#F4EFE6] leading-snug">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B8965A]/15 border border-[#B8965A]/25 text-[#D6B77D]">
                              <TopicIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span>{row.capability}</span>
                          </div>
                          <div className="col-span-4 flex items-start gap-2.5 text-sm text-[#B8B0A4] leading-relaxed pt-0.5">
                            <AlertCircle
                              className="h-4 w-4 shrink-0 text-[#D48C70] mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{row.conventional}</span>
                          </div>
                          <div className="col-span-5 flex items-start gap-2.5 text-sm text-[#F4EFE6] leading-relaxed pt-0.5">
                            <Check
                              className="h-4 w-4 shrink-0 text-[#C9A769] mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{row.cosmicCouncil}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile Stacked Comparison Cards */}
                <div className="md:hidden space-y-3">
                  {COMPARISON_ROWS.map((row) => {
                    const TopicIcon = row.icon;
                    return (
                      <div
                        key={row.capability}
                        className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B8965A]/15 border border-[#B8965A]/25 text-[#D6B77D]">
                            <TopicIcon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <p className="text-sm font-semibold text-[#F4EFE6]">{row.capability}</p>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-start gap-2 text-xs text-[#B8B0A4] leading-relaxed">
                            <AlertCircle
                              className="h-3.5 w-3.5 shrink-0 text-[#D48C70] mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              <span className="font-medium text-[#D2CBC0]">Conventional astrology: </span>
                              {row.conventional}
                            </span>
                          </div>
                          <div className="flex items-start gap-2 rounded-xl bg-[#B8965A]/[0.08] p-2.5 text-xs text-[#F4EFE6] leading-relaxed">
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-[#C9A769] mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              <span className="font-medium text-[#C9A769]">CosmicCouncil: </span>
                              {row.cosmicCouncil}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            <Reveal direction="up" delay={100}>
              <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 sm:p-8 space-y-2.5">
                <h3
                  className="font-cc-recoleta text-2xl sm:text-[28px] font-semibold tracking-[-0.015em] text-[#F4EFE6] leading-snug"
                  style={{ textWrap: 'balance' }}
                >
                  More indicators considered. More perspectives explored. More room for questions.
                </h3>
                <p className="max-w-4xl text-xs sm:text-sm leading-relaxed text-[#9D9589]">
                  Greater analytical coverage does not guarantee predictive accuracy. Astrology remains an interpretive practice, and no system can predict life&apos;s outcomes with certainty.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 4C. TABBED COMPARISON: WHY CHOOSE COSMICCOUNCIL */}
        <section
          id="why-cosmiccouncil-section"
          className="scroll-mt-24 bg-gradient-to-b from-[#1A1D24] via-[#1F2229] to-[#242832] text-[#F4EFE6] py-16 sm:py-20 lg:py-24 border-t border-white/10"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-8 sm:space-y-10">
            <Reveal direction="up">
              <div className="space-y-5">
                <div className="space-y-2.5 max-w-3xl">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#B8965A]">
                    THE COSMICCOUNCIL ADVANTAGE
                  </p>
                  <h2
                    className="font-cc-recoleta text-[clamp(2rem,3.6vw,3rem)] font-semibold tracking-[-0.015em] leading-[1.1] text-[#F4EFE6]"
                    style={{ textWrap: 'balance' }}
                  >
                    Why choose CosmicCouncil?
                  </h2>
                  <p className="text-sm sm:text-base leading-[1.7] text-[#D2CBC0]">
                    Explore how a dedicated AI-powered astrology platform compares with the alternatives.
                  </p>
                </div>

                {/* 4 Comparison Tabs */}
                <div
                  role="tablist"
                  aria-label="Compare CosmicCouncil with alternatives"
                  className="flex flex-wrap items-center gap-2.5 pt-1"
                >
                  {OBJECTION_COMPARISON_TABS.map((tab) => {
                    const isActive = activeComparisonTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveComparisonTab(tab.id)}
                        className={`min-h-[42px] rounded-xl px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#C9A769] text-[#1F2229] font-semibold shadow-[0_8px_20px_-8px_rgba(201,167,105,0.45)]'
                            : 'border border-white/10 bg-white/[0.05] text-[#D2CBC0] hover:bg-white/[0.09] hover:text-[#F4EFE6]'
                        }`}
                      >
                        {tab.tabLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            <Reveal direction="up" delay={50}>
              <div
                key={activeObjectionComparison.id}
                role="tabpanel"
                className="rounded-3xl border border-white/10 bg-[#1B1E25]/80 p-5 sm:p-7 lg:p-8 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)] space-y-6 animate-cc-tab-panel"
              >
                <div className="max-w-3xl space-y-2">
                  <h3
                    className="font-cc-recoleta text-2xl sm:text-3xl font-semibold tracking-[-0.015em] text-[#F4EFE6] leading-snug"
                    style={{ textWrap: 'balance' }}
                  >
                    {activeObjectionComparison.heading}
                  </h3>
                  <p className="text-sm sm:text-base leading-[1.68] text-[#D2CBC0]">
                    {activeObjectionComparison.intro}
                  </p>
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block space-y-1.5">
                  <div className="grid grid-cols-12 gap-5 px-4 py-3.5 rounded-2xl bg-white/[0.05] items-center">
                    <div className="col-span-4 text-[11px] font-medium uppercase tracking-[0.12em] text-[#9D9589]">
                      CAPABILITY
                    </div>
                    <div className="col-span-4 text-sm font-semibold text-[#F4EFE6]">
                      {activeObjectionComparison.competitorColumnLabel}
                    </div>
                    <div className="col-span-4 text-sm font-semibold text-[#C9A769]">
                      CosmicCouncil
                    </div>
                  </div>

                  <div className="space-y-1">
                    {activeObjectionComparison.rows.map((row, idx) => (
                      <div
                        key={row.capability}
                        className={`grid grid-cols-12 gap-5 px-4 py-3.5 rounded-2xl items-center transition-colors duration-200 hover:bg-white/[0.045] ${
                          idx % 2 === 1 ? 'bg-white/[0.02]' : ''
                        }`}
                      >
                        <div className="col-span-4 text-sm font-medium text-[#F4EFE6]">
                          {row.capability}
                        </div>
                        <div className="col-span-4 flex items-start gap-2.5 text-sm text-[#B8B0A4] leading-relaxed">
                          <AlertCircle
                            className="h-4 w-4 shrink-0 text-[#D48C70] mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{row.competitor}</span>
                        </div>
                        <div className="col-span-4 flex items-start gap-2.5 text-sm text-[#F4EFE6] leading-relaxed">
                          <Check
                            className="h-4 w-4 shrink-0 text-[#C9A769] mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{row.cosmicCouncil}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mobile Stacked Cards */}
                <div className="md:hidden space-y-3">
                  {activeObjectionComparison.rows.map((row) => (
                    <div
                      key={row.capability}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5"
                    >
                      <p className="text-sm font-semibold text-[#F4EFE6]">{row.capability}</p>
                      <div className="space-y-2">
                        <div className="flex items-start gap-2 text-xs text-[#B8B0A4] leading-relaxed">
                          <AlertCircle
                            className="h-3.5 w-3.5 shrink-0 text-[#D48C70] mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-medium text-[#D2CBC0]">
                              {activeObjectionComparison.competitorColumnLabel}:{' '}
                            </span>
                            {row.competitor}
                          </span>
                        </div>
                        <div className="flex items-start gap-2 rounded-xl bg-[#B8965A]/[0.08] p-2.5 text-xs text-[#F4EFE6] leading-relaxed">
                          <Check
                            className="h-3.5 w-3.5 shrink-0 text-[#C9A769] mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-medium text-[#C9A769]">CosmicCouncil: </span>
                            {row.cosmicCouncil}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {activeObjectionComparison.id === 'ai' && (
                  <div className="pt-4 border-t border-white/10 space-y-5">
                    <p className="text-sm sm:text-base text-[#D2CBC0]">
                      What makes the difference is the astrological architecture behind it.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
                      {/* General-purpose AI column */}
                      <div className="rounded-2xl border border-white/10 bg-[#23262E] p-5 sm:p-6 flex flex-col">
                        <h4 className="text-base sm:text-lg font-semibold text-[#F4EFE6] mb-4">
                          General-purpose AI
                        </h4>

                        <div className="rounded-xl border border-white/10 bg-[#31353F] px-4 py-3.5 text-center text-sm font-medium text-[#E8E2D9]">
                          User&apos;s question
                        </div>

                        <div className="py-2.5 pl-1">
                          <ArrowDown
                            className="h-3.5 w-3.5 text-[#9D9589]"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="rounded-xl border border-white/10 bg-[#31353F] px-4 py-7 flex flex-col items-center justify-center text-center gap-1.5">
                          <Brain
                            className="h-6 w-6 text-[#D2CBC0] mb-1"
                            aria-hidden="true"
                          />
                          <p className="text-sm sm:text-base font-medium text-[#F4EFE6]">
                            Language model
                          </p>
                          <p className="text-xs sm:text-sm text-[#A7A095]">
                            Available data &amp; tools
                          </p>
                        </div>

                        <div className="py-2.5 pl-1">
                          <ArrowDown
                            className="h-3.5 w-3.5 text-[#9D9589]"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="rounded-xl border border-white/10 bg-[#31353F] px-4 py-3.5 text-center text-sm font-medium text-[#E8E2D9]">
                          Generated interpretation
                        </div>
                      </div>

                      {/* CosmicCouncil column */}
                      <div className="rounded-2xl border border-white/10 bg-[#23262E] p-5 sm:p-6 flex flex-col">
                        <h4 className="text-base sm:text-lg font-semibold text-[#C9A769] mb-4">
                          CosmicCouncil
                        </h4>

                        <div className="rounded-xl border border-white/10 bg-[#31353F] px-4 py-3 text-center text-sm font-medium text-[#F4EFE6]">
                          User&apos;s question
                        </div>

                        <div className="py-2 pl-1">
                          <ArrowDown
                            className="h-3.5 w-3.5 text-[#9D9589]"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="space-y-2.5">
                          {[
                            'Astrological calculation engine',
                            'Structured birth chart data',
                            'Methodology-specific techniques',
                            'Strengths, combinations & timing',
                            'Personal context & history',
                            'AI reasoning & synthesis',
                          ].map((layer) => (
                            <div
                              key={layer}
                              className="rounded-xl border border-[#B8965A]/35 bg-[#2B2926]/90 px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-[#F4EFE6]"
                            >
                              {layer}
                            </div>
                          ))}
                        </div>

                        <div className="py-2 pl-1">
                          <ArrowDown
                            className="h-3.5 w-3.5 text-[#9D9589]"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="rounded-xl bg-[#D6BF91] px-4 py-3.5 text-center text-sm sm:text-base font-semibold text-[#1F2229]">
                          Contextual chart interpretation
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-[#9D9589]">
                      Conceptual architecture comparison. General-purpose AI can also use external astrological tools when configured to do so.
                    </p>
                  </div>
                )}

                {activeObjectionComparison.deepComparisonJump && (
                  <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        jumpToShowcaseItem(activeObjectionComparison.deepComparisonJump!.itemId)
                      }
                      className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#C9A769] hover:text-[#E2C890] transition-colors cursor-pointer"
                    >
                      <span className="underline decoration-[#C9A769]/45 underline-offset-4 group-hover:decoration-[#E2C890]">
                        {activeObjectionComparison.deepComparisonJump.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="transition-transform duration-200 group-hover:translate-x-0.5"
                      >
                        &rarr;
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </Reveal>

            <Reveal direction="up" delay={90}>
              <p className="max-w-4xl text-xs sm:text-sm leading-relaxed text-[#9D9589]">
                Capabilities vary between practitioners, applications and AI configurations. Greater analytical coverage does not establish greater predictive accuracy.
              </p>
            </Reveal>
          </div>
        </section>

        {/* 5. BENEFITS: 12 CONSULTATION-SPECIFIC BENEFITS */}
        <section
          id="benefits"
          className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FDFBF7] py-16 md:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-8">
            <Reveal direction="up">
              <div className="max-w-3xl space-y-2.5">
                <p className="text-xs sm:text-[13px] font-medium uppercase tracking-[0.14em] text-[#8B7355]">
                  A MORE PERSONAL APPROACH TO ASTROLOGY
                </p>
                <h2
                  className="font-cc-recoleta text-3xl sm:text-4xl md:text-[42px] font-semibold text-[#3D3830] tracking-[-0.016em] leading-[1.1]"
                  style={{ textWrap: 'balance' }}
                >
                  Beyond a conventional astrology consultation.
                </h2>
                <p className="text-sm sm:text-base text-[#5C5449] leading-relaxed">
                  Explore your birth chart, understand its many layers and discuss the questions that matter to you, without the limitations of a conventional consultation.
                </p>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {LANDING_BENEFITS.map((item, idx) => (
                <Reveal
                  key={item.title}
                  delay={(idx % 2) * 65}
                  className="h-full"
                >
                  <div className="h-full rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-6 sm:p-7 flex flex-col items-start text-left gap-4 shadow-[0_8px_24px_-18px_rgba(61,56,48,0.18)] transition-colors duration-200 hover:border-[#3D3830]/25">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAE3D7]/80 border border-[#3D3830]/10 text-[#8B7355]">
                      <ConsultationBenefitIcon index={idx} />
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="text-base sm:text-[17px] font-semibold text-[#3D3830] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#5C5449]">{item.description}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 6. PRICING SECTION */}
        <PricingSection />
      </main>

      {/* 7. QUIET FOOTER & SUPPORT */}
      <footer id="support" className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#F1ECE3] py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C5449]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-cc-recoleta text-lg font-semibold tracking-[-0.015em] text-[#3D3830]">
              CosmicCouncil
            </span>
            <span aria-hidden="true">·</span>
            <span>Private, encrypted &amp; personalized to your birth chart</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="mailto:support@cosmiccouncil.pro"
              className="hover:text-[#3D3830] transition-colors"
            >
              Support
            </a>
            <Link to="/privacy" className="hover:text-[#3D3830] transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[#3D3830] transition-colors">
              Terms
            </Link>
            <Link to="/app/home?preview=1" className="hover:text-[#3D3830] transition-colors">
              Live Preview
            </Link>
            <Link to="/app/login" className="hover:text-[#3D3830] transition-colors">
              Login with Gmail
            </Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-[#3D3830] transition-colors cursor-pointer"
            >
              Back to top
            </button>
          </div>
        </div>
      </footer>

      <FloatingScrollControls />
    </div>
  );
};

export default Home22CopyLandingPage;
