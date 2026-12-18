import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import type {
  LifePortraitCardSummary,
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainBlueprint,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
  LifePortraitExplorationKey,
  LifePortraitNinePlanet,
  LifePortraitSignatureDiscovery,
} from '../../../lib/lifePortraitTypes';
import {
  BIRTH_CHART_EXPLORATION_ART,
  DARK_CELESTIAL_SKY_BG,
  LIFE_PORTRAIT_CATEGORY_ART,
  LIFE_PORTRAIT_PLANET_ART,
} from './LifePortraitIllustration';
import { getDiscoveryDualTitle } from './lifePortraitFormatters';

interface LifePortraitGalleryHomeProps {
  blueprint: LifePortraitDiscoveryBlueprint;
  domainStates?: Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState> | null;
  onOpenCard: (card: LifePortraitCardSummary) => void;
  onSelectDiscovery: (discovery: LifePortraitSignatureDiscovery) => void;
  onRequestUnlockPreview: (domain: LifePortraitDomainBlueprint) => void;
  onSwitchToReportMode: (domainKey: LifePortraitDomainKey) => void;
  onSelectDomain: (domainKey: LifePortraitDomainKey) => void;
}

interface ExplorationCardItem {
  key: LifePortraitExplorationKey;
  title: string;
  description: string;
  to: string;
  artSrc: string;
}

const EXPLORATION_CARDS: readonly ExplorationCardItem[] = [
  {
    key: 'ascendant',
    title: 'Ascendant',
    description: 'Rising sign, Lagna lord & outward lens',
    to: '/app/life-portrait/explore/ascendant',
    artSrc: BIRTH_CHART_EXPLORATION_ART.ascendant,
  },
  {
    key: 'd1-analysis',
    title: 'D1 Analysis',
    description: 'Rashi foundation & house placements',
    to: '/app/life-portrait/explore/d1-analysis',
    artSrc: BIRTH_CHART_EXPLORATION_ART['d1-analysis'],
  },
  {
    key: 'd9-analysis',
    title: 'D9 Analysis',
    description: 'Navamsa mirror & inner maturity',
    to: '/app/life-portrait/explore/d9-analysis',
    artSrc: BIRTH_CHART_EXPLORATION_ART['d9-analysis'],
  },
  {
    key: 'planets',
    title: 'Planets',
    description: 'Graha dignities, strengths & roles',
    to: '/app/life-portrait/explore/planets',
    artSrc: BIRTH_CHART_EXPLORATION_ART.planets,
  },
  {
    key: 'houses',
    title: 'Houses',
    description: 'Twelve bhavas & active life spheres',
    to: '/app/life-portrait/explore/houses',
    artSrc: BIRTH_CHART_EXPLORATION_ART.houses,
  },
  {
    key: 'yogas-strengths',
    title: 'Yogas & Strengths',
    description: 'Harmonious alignments & Raja yogas',
    to: '/app/life-portrait/explore/yogas-strengths',
    artSrc: BIRTH_CHART_EXPLORATION_ART['yogas-strengths'],
  },
  {
    key: 'doshas-weaknesses',
    title: 'Doshas & Weaknesses',
    description: 'Planetary friction points & mitigations',
    to: '/app/life-portrait/explore/doshas-weaknesses',
    artSrc: BIRTH_CHART_EXPLORATION_ART['doshas-weaknesses'],
  },
  {
    key: 'unique-patterns',
    title: 'Unique Patterns',
    description: 'Dispositor chains & chart signatures',
    to: '/app/life-portrait/explore/unique-patterns',
    artSrc: BIRTH_CHART_EXPLORATION_ART['unique-patterns'],
  },
];

const PLANET_ANCHORS: readonly LifePortraitNinePlanet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

const JAKARTA_FONT_CLASS =
  "font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif]";

export const LifePortraitGalleryHome: React.FC<LifePortraitGalleryHomeProps> = ({
  blueprint,
  onSelectDiscovery,
  onSelectDomain,
}) => {
  const [searchParams] = useSearchParams();
  const profileIdParam = searchParams.get('profileId')?.trim() || '';
  const profileSuffix = profileIdParam
    ? `?profileId=${encodeURIComponent(profileIdParam)}`
    : '';
  const planetProfileSuffix = profileIdParam
    ? `&profileId=${encodeURIComponent(profileIdParam)}`
    : '';

  const domains = blueprint.domains;
  const discoveries = blueprint.signatureDiscoveries;

  const explorationCards = useMemo(() => {
    return EXPLORATION_CARDS.map((card) => ({
      ...card,
      to: `${card.to}${profileSuffix}`,
    }));
  }, [profileSuffix]);

  const domainCards = useMemo(() => {
    return domains.map((dom) => {
      const isLife = dom.meta.key === 'life';
      const title = isLife ? 'Life, Identity & Self' : dom.meta.navLabel;
      const subtitle = dom.meta.editorialTitle;
      const artSrc = LIFE_PORTRAIT_CATEGORY_ART[dom.meta.key];
      return {
        ...dom,
        displayTitle: title,
        displaySubtitle: subtitle,
        artSrc,
      };
    });
  }, [domains]);

  const planetCards = useMemo(() => {
    return PLANET_ANCHORS.map((planet) => ({
      planet,
      artSrc: LIFE_PORTRAIT_PLANET_ART[planet],
      to: `/app/life-portrait/explore/planets?planet=${encodeURIComponent(planet)}${planetProfileSuffix}`,
    }));
  }, [planetProfileSuffix]);

  const keyPlacements = useMemo(() => {
    return discoveries.filter(
      (d) =>
        d.category === 'core_axis' ||
        d.category === 'yoga' ||
        d.category === 'karmic_knot' ||
        d.category === 'varga_contrast'
    );
  }, [discoveries]);

  return (
    <div className="space-y-12 pb-16 font-sans">
      {/* SECTION 1: Birth Chart Exploration */}
      <section className="space-y-4">
        <div className="border-b border-[#3D3830]/10 pb-3">
          <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
            Birth Chart Exploration
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {explorationCards.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[20px] min-w-0"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#221F1A] ring-1 ring-[#3D3830]/10 shadow-[0_2px_8px_-2px_rgba(61,56,48,0.08)] transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_8px_20px_-8px_rgba(61,56,48,0.18)]">
                <img
                  src={item.artSrc}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="pt-2.5 px-2 sm:px-2.5 min-w-0">
                <h3
                  className={`${JAKARTA_FONT_CLASS} text-[13px] sm:text-[14px] font-bold tracking-[-0.015em] leading-tight text-[#524A3F] group-hover:text-[#3D3830] truncate transition-colors`}
                >
                  {item.title}
                </h3>
                <p className="mt-0.5 text-[11.5px] sm:text-[12px] font-normal leading-snug text-[#8B8275] truncate">
                  {item.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 2: Explore your life */}
      <section className="space-y-4">
        <div className="border-b border-[#3D3830]/10 pb-3">
          <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
            Explore your life
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {domainCards.map((dom) => {
            const isUnlocked = dom.isUnlocked;

            return (
              <button
                key={dom.meta.key}
                type="button"
                onClick={() => onSelectDomain(dom.meta.key)}
                className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[20px] min-w-0"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#221F1A] ring-1 ring-[#3D3830]/10 shadow-[0_2px_8px_-2px_rgba(61,56,48,0.08)] transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_8px_20px_-8px_rgba(61,56,48,0.18)]">
                  <img
                    src={dom.artSrc}
                    alt={dom.displayTitle}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />

                  {!isUnlocked ? (
                    <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1E1B17]/70 backdrop-blur-sm border border-white/20 text-[#FAF7F2]">
                      <Lock className="h-3.5 w-3.5 text-[#FAF7F2]" aria-label="Locked" />
                    </span>
                  ) : (
                    <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#2D6A4F]/85 backdrop-blur-sm text-white">
                      <Check className="h-3.5 w-3.5" aria-label="Unlocked" />
                    </span>
                  )}
                </div>

                <div className="pt-2.5 px-2 min-w-0 space-y-1">
                  <h3
                    className={`${JAKARTA_FONT_CLASS} text-[14px] sm:text-[15px] font-bold tracking-[-0.015em] leading-snug text-[#3D3830] group-hover:text-[#2F2A24] truncate transition-colors`}
                  >
                    {dom.displayTitle}
                  </h3>
                  <p className="text-[13px] sm:text-sm text-[#5C5449] leading-snug line-clamp-2">
                    {dom.displaySubtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: Planets */}
      <section className="space-y-4">
        <div className="border-b border-[#3D3830]/10 pb-3">
          <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
            Planets
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
          {planetCards.map((pc) => (
            <Link
              key={pc.planet}
              to={pc.to}
              className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[20px] min-w-0"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#221F1A] ring-1 ring-[#3D3830]/10 shadow-[0_2px_8px_-2px_rgba(61,56,48,0.08)] transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_8px_20px_-8px_rgba(61,56,48,0.18)]">
                <img
                  src={pc.artSrc}
                  alt={pc.planet}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="pt-2.5 px-2 min-w-0">
                <h3
                  className={`${JAKARTA_FONT_CLASS} text-[14px] sm:text-[15px] font-bold tracking-[-0.015em] leading-tight text-[#524A3F] group-hover:text-[#3D3830] truncate transition-colors`}
                >
                  {pc.planet}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 4: Key Placements & Yogas */}
      {keyPlacements.length > 0 && (
        <section className="space-y-4">
          <div className="border-b border-[#3D3830]/10 pb-3">
            <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
              Key Placements &amp; Yogas
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {keyPlacements.map((kp) => {
              const dual = getDiscoveryDualTitle(kp);
              return (
                <button
                  key={kp.id}
                  type="button"
                  onClick={() => onSelectDiscovery(kp)}
                  className="group relative flex flex-col justify-center w-full h-full min-h-[92px] sm:min-h-[104px] overflow-hidden rounded-2xl bg-[#161412] border border-[#B8965A]/25 px-5 py-5 sm:px-6 sm:py-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B8965A]/60 hover:shadow-[0_10px_24px_-12px_rgba(22,20,18,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] cursor-pointer min-w-0"
                >
                  <img
                    src={DARK_CELESTIAL_SKY_BG}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85 transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#161412]/90 via-[#161412]/76 to-[#161412]/66"
                  />

                  {!kp.isUnlocked && (
                    <span className="absolute top-3.5 right-3.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#161412]/70 border border-white/15 text-[#FAF7F2]/90">
                      <Lock className="h-3 w-3" aria-label="Locked" />
                    </span>
                  )}

                  <div className="relative z-10 min-w-0 space-y-1.5 pr-8">
                    <h3
                      title={dual.editorialTitle}
                      className="font-cc-recoleta text-lg sm:text-[20px] font-semibold text-[#FAF7F2] leading-snug truncate"
                    >
                      {dual.editorialTitle}
                    </h3>
                    <p
                      title={dual.astrologicalSubtitle}
                      className="text-xs sm:text-[13px] font-medium text-[#E3C893] leading-snug truncate"
                    >
                      {dual.astrologicalSubtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export default LifePortraitGalleryHome;
