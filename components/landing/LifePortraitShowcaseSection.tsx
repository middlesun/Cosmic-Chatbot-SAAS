import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import {
  BIRTH_CHART_EXPLORATION_ART,
  LIFE_PORTRAIT_CATEGORY_ART,
} from '../app/lifePortrait/LifePortraitIllustration';
import { ExplorationPainterlyCard } from '../app/lifePortrait/ExplorationPainterlyCard';
import ClassicShowcaseHeader from './ClassicShowcaseHeader';
import type {
  LifePortraitDomainKey,
  LifePortraitExplorationKey,
} from '../../lib/lifePortraitTypes';

interface ShowcaseCardItem {
  key: string;
  explorationKey?: LifePortraitExplorationKey;
  title: string;
  description: string;
  artSrc: string;
  to: string;
}

const EXPLORATION_SHOWCASE_CARDS: readonly ShowcaseCardItem[] = [
  {
    key: 'ascendant' satisfies LifePortraitExplorationKey,
    explorationKey: 'ascendant',
    title: 'Ascendant',
    description: 'Rising sign, Lagna lord & outward lens',
    artSrc: BIRTH_CHART_EXPLORATION_ART.ascendant,
    to: '/app/life-portrait/explore/ascendant?preview=1',
  },
  {
    key: 'd1-analysis' satisfies LifePortraitExplorationKey,
    explorationKey: 'd1-analysis',
    title: 'D1 Analysis',
    description: 'Rashi foundation & house placements',
    artSrc: BIRTH_CHART_EXPLORATION_ART['d1-analysis'],
    to: '/app/life-portrait/explore/d1-analysis?preview=1',
  },
  {
    key: 'd9-analysis' satisfies LifePortraitExplorationKey,
    explorationKey: 'd9-analysis',
    title: 'D9 Analysis',
    description: 'Navamsa mirror & inner maturity',
    artSrc: BIRTH_CHART_EXPLORATION_ART['d9-analysis'],
    to: '/app/life-portrait/explore/d9-analysis?preview=1',
  },
  {
    key: 'planets' satisfies LifePortraitExplorationKey,
    explorationKey: 'planets',
    title: 'Planets',
    description: 'Graha dignities, strengths & roles',
    artSrc: BIRTH_CHART_EXPLORATION_ART.planets,
    to: '/app/life-portrait/explore/planets?preview=1',
  },
  {
    key: 'houses' satisfies LifePortraitExplorationKey,
    explorationKey: 'houses',
    title: 'Houses',
    description: 'Twelve bhavas & active life spheres',
    artSrc: BIRTH_CHART_EXPLORATION_ART.houses,
    to: '/app/life-portrait/explore/houses?preview=1',
  },
  {
    key: 'yogas-strengths' satisfies LifePortraitExplorationKey,
    explorationKey: 'yogas-strengths',
    title: 'Yogas & Strengths',
    description: 'Harmonious alignments & Raja yogas',
    artSrc: BIRTH_CHART_EXPLORATION_ART['yogas-strengths'],
    to: '/app/life-portrait/explore/yogas-strengths?preview=1',
  },
  {
    key: 'doshas-weaknesses' satisfies LifePortraitExplorationKey,
    explorationKey: 'doshas-weaknesses',
    title: 'Doshas & Weaknesses',
    description: 'Planetary friction points & mitigations',
    artSrc: BIRTH_CHART_EXPLORATION_ART['doshas-weaknesses'],
    to: '/app/life-portrait/explore/doshas-weaknesses?preview=1',
  },
  {
    key: 'unique-patterns' satisfies LifePortraitExplorationKey,
    explorationKey: 'unique-patterns',
    title: 'Unique Patterns',
    description: 'Dispositor chains & chart signatures',
    artSrc: BIRTH_CHART_EXPLORATION_ART['unique-patterns'],
    to: '/app/life-portrait/explore/unique-patterns?preview=1',
  },
];

const LIFE_DOMAIN_SHOWCASE_CARDS: readonly ShowcaseCardItem[] = [
  {
    key: 'life' satisfies LifePortraitDomainKey,
    title: 'Life, Identity & Self',
    description: "Life's Purpose & Karmic Patterns",
    artSrc: LIFE_PORTRAIT_CATEGORY_ART.life,
    to: '/app/life-portrait?preview=1&domain=life',
  },
  {
    key: 'relationships' satisfies LifePortraitDomainKey,
    title: 'Relationships',
    description: 'Love, Marriage & Relationship Destiny',
    artSrc: LIFE_PORTRAIT_CATEGORY_ART.relationships,
    to: '/app/life-portrait?preview=1&domain=relationships',
  },
  {
    key: 'career' satisfies LifePortraitDomainKey,
    title: 'Career',
    description: 'Vocation, Ambition & Professional Destiny',
    artSrc: LIFE_PORTRAIT_CATEGORY_ART.career,
    to: '/app/life-portrait?preview=1&domain=career',
  },
  {
    key: 'wealth' satisfies LifePortraitDomainKey,
    title: 'Wealth',
    description: 'Wealth, Prosperity & Material Fortune',
    artSrc: LIFE_PORTRAIT_CATEGORY_ART.wealth,
    to: '/app/life-portrait?preview=1&domain=wealth',
  },
  {
    key: 'wellbeing' satisfies LifePortraitDomainKey,
    title: 'Wellbeing',
    description: 'Vitality, Mind & Inner Balance',
    artSrc: LIFE_PORTRAIT_CATEGORY_ART.wellbeing,
    to: '/app/life-portrait?preview=1&domain=wellbeing',
  },
  {
    key: 'evolution' satisfies LifePortraitDomainKey,
    title: 'Evolution',
    description: 'Life Lessons & Spiritual Evolution',
    artSrc: LIFE_PORTRAIT_CATEGORY_ART.evolution,
    to: '/app/life-portrait?preview=1&domain=evolution',
  },
];

const PortraitGalleryCard: React.FC<{ item: ShowcaseCardItem }> = ({ item }) => {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link
      to={item.to}
      className="group flex flex-col text-left min-w-0 rounded-[18px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FDFBF7]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#221F1A] ring-1 ring-[#3D3830]/10 shadow-[0_2px_10px_-4px_rgba(61,56,48,0.10)] transition-[transform,box-shadow] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/60 group-hover:shadow-[0_14px_28px_-12px_rgba(61,56,48,0.22)]">
        {item.explorationKey ? (
          <ExplorationPainterlyCard explorationKey={item.explorationKey} />
        ) : !imageFailed ? (
          <img
            src={item.artSrc}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#25221E] via-[#2F2B26] to-[#3B352D] px-4 text-center">
            <Compass className="h-6 w-6 text-[#B8965A]" aria-hidden="true" />
            <span className="font-cc-recoleta text-sm font-semibold text-[#F4EFE6]">
              {item.title}
            </span>
          </div>
        )}
      </div>

      <div className="pt-3 px-1 min-w-0">
        <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-[13.5px] sm:text-[14.5px] font-semibold tracking-[-0.014em] leading-snug text-[#3D3830] group-hover:text-[#1F1C18] transition-colors">
          {item.title}
        </h3>
        <p className="mt-0.5 text-[12px] sm:text-[12.5px] font-normal leading-snug text-[#8B8275] line-clamp-2">
          {item.description}
        </p>
      </div>
    </Link>
  );
};

export interface LifePortraitShowcaseSectionProps {
  embedded?: boolean;
}

export const LifePortraitShowcaseSection: React.FC<LifePortraitShowcaseSectionProps> = ({
  embedded = false,
}) => {
  const innerBody = (
    <div className={embedded ? 'p-5 sm:p-8 lg:p-9 space-y-10 sm:space-y-12' : 'space-y-12 sm:space-y-16'}>

      {/* Group 1: Birth Chart Exploration (All 8 cards visible) */}
      <div className="space-y-4 sm:space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#3D3830]/10 pb-3">
          <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base sm:text-lg font-semibold tracking-[-0.015em] text-[#3D3830]">
            Birth Chart Exploration
          </h3>
          <span className="text-xs text-[#8B8275] tabular-nums whitespace-nowrap shrink-0">
            8 chapters
          </span>
        </div>

        <div className={embedded ? 'grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4' : 'grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6'}>
          {EXPLORATION_SHOWCASE_CARDS.map((item) => (
            <PortraitGalleryCard key={item.key} item={item} />
          ))}
        </div>
      </div>

      {/* Group 2: Explore your life (All 6 cards visible) */}
      <div className="space-y-4 sm:space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#3D3830]/10 pb-3">
          <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base sm:text-lg font-semibold tracking-[-0.015em] text-[#3D3830]">
            Explore your life
          </h3>
          <span className="text-xs text-[#8B8275] tabular-nums whitespace-nowrap shrink-0">
            6 life domains
          </span>
        </div>

        <div className={embedded ? 'grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4' : 'grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5 lg:gap-6'}>
          {LIFE_DOMAIN_SHOWCASE_CARDS.map((item) => (
            <PortraitGalleryCard key={item.key} item={item} />
          ))}
        </div>
      </div>

      {/* Quiet Editorial Action */}
      <div className="flex justify-center pt-1">
        <Link
          to="/app/life-portrait?preview=1"
          className="group inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#4A453D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors duration-200 hover:bg-[#38342E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FDFBF7] whitespace-nowrap shrink-0"
        >
          <span>Explore Life Portrait</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div>
        <ClassicShowcaseHeader
          eyebrow="PERSONAL GUIDANCE"
          headline="Your Life Portrait"
          subtitle="Re-discover your life, purpose, meaning, gifts and challenges you are born with"
        />
        {innerBody}
      </div>
    );
  }

  return (
    <section
      id="life-portrait-showcase"
      className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FDFBF7] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-12 sm:space-y-16">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <h2
            className="font-cc-recoleta text-[clamp(2.25rem,4.4vw,3.6rem)] font-semibold tracking-[-0.018em] leading-[1.08] text-[#3D3830]"
            style={{ textWrap: 'balance' }}
          >
            Your Life Portrait
          </h2>
          <p
            className="text-base sm:text-lg leading-[1.6] text-[#5C5449]"
            style={{ textWrap: 'balance' }}
          >
            Re-discover your life, purpose, meaning, gifts and challenges you are born with
          </p>
        </div>
        {innerBody}
      </div>
    </section>
  );
};

export default LifePortraitShowcaseSection;
