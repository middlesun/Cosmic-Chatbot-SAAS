import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Lock,
  Sparkles,
  ArrowRight,
  Compass,
  Star,
  Shield,
  Sun,
  Moon,
  Compass as CompassIcon,
} from 'lucide-react';
import type {
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainBlueprint,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
  LifePortraitCardSummary,
  LifePortraitSignatureDiscovery,
} from '../../../lib/lifePortraitTypes';
import { LIFE_PORTRAIT_CATEGORY_ART } from './LifePortraitIllustration';
import { formatHouseOrdinals, getDiscoveryDualTitle } from './lifePortraitFormatters';

interface LifePortraitGalleryHomeProps {
  blueprint: LifePortraitDiscoveryBlueprint;
  domainStates?: Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState> | null;
  onOpenCard: (card: LifePortraitCardSummary) => void;
  onSelectDiscovery: (discovery: LifePortraitSignatureDiscovery) => void;
  onRequestUnlockPreview: (domain: LifePortraitDomainBlueprint) => void;
  onSwitchToReportMode: (domainKey: LifePortraitDomainKey) => void;
  onSelectDomain: (domainKey: LifePortraitDomainKey) => void;
}

const PLANET_ART_MAP: Record<string, string> = {
  Sun: '/src/assets/images/sun-banner.jpg',
  Moon: '/src/assets/images/moon-banner.jpg',
  Mars: '/src/assets/images/mars-banner.jpg',
  Mercury: '/src/assets/images/lp_mercury_plate.jpg',
  Jupiter: '/src/assets/images/jupiter-banner.jpg',
  Venus: '/src/assets/images/venus-banner.jpg',
  Saturn: '/src/assets/images/saturn-banner.jpg',
  Rahu: '/src/assets/images/lp_rahu_plate.jpg',
  Ketu: '/src/assets/images/lp_ketu_plate.jpg',
};

const PLANET_ANCHORS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;

export const LifePortraitGalleryHome: React.FC<LifePortraitGalleryHomeProps> = ({
  blueprint,
  domainStates,
  onOpenCard,
  onSelectDiscovery,
  onRequestUnlockPreview,
  onSwitchToReportMode,
  onSelectDomain,
}) => {
  const navigate = useNavigate();
  const domains = blueprint.domains;
  const discoveries = blueprint.signatureDiscoveries;

  // Row 1: Chart Breakdown Cards (Always Unlocked / Free)
  const chartBreakdownCards = [
    {
      id: 'cb-birth-chart',
      title: 'Birth Chart Wheel',
      subtitle: 'Interactive Rashi & Navamsa visualizer',
      to: '/app/birth-chart',
      icon: CompassIcon,
    },
    {
      id: 'cb-highlights',
      title: 'Key Highlights',
      subtitle: 'Core triad, AK/AmK/DK, active Dasha',
      to: '/app/insights?tab=overview',
      icon: Sparkles,
    },
    {
      id: 'cb-strengths',
      title: 'Natural Strengths',
      subtitle: 'Exalted, Vargottama & supportive Rajayogas',
      to: '/app/insights?tab=strengths',
      icon: Shield,
    },
    {
      id: 'cb-challenges',
      title: 'Challenges',
      subtitle: 'Vulnerabilities, afflictions & mitigations',
      to: '/app/insights?tab=challenges',
      icon: Star,
    },
    {
      id: 'cb-navamsa',
      title: 'Navamsa (D9)',
      subtitle: 'Inner mirror, D1→D9 maturity over time',
      to: '/app/insights?tab=navamsa',
      icon: Moon,
    },
    {
      id: 'cb-patterns',
      title: 'Special Patterns',
      subtitle: 'Dispositor network & conjunction clusters',
      to: '/app/insights?tab=special_patterns',
      icon: Sun,
    },
  ];

  // Row 2: Life Domains & Core Identity Cards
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

  // Row 3: The Nine Planets
  const planetCards = useMemo(() => {
    return PLANET_ANCHORS.map((planet) => {
      const matchingDisc = discoveries.find(
        (d) => d.planetAnchor === planet || d.title.toLowerCase().includes(planet.toLowerCase())
      );
      const subtitle = matchingDisc
        ? matchingDisc.astrologicalSignature
        : `${blueprint.chartSummary.ascendantSign} rising context · Active graha`;
      return {
        planet,
        title: `${planet} Deep Dive`,
        subtitle,
        artSrc: PLANET_ART_MAP[planet],
        domainKey: 'life' as LifePortraitDomainKey,
      };
    });
  }, [discoveries, blueprint]);

  // Row 4: Key Placements & Combinations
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
      {/* SECTION 1: Chart Breakdown (Foundations & Analysis) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
              Foundational Analytics
            </p>
            <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
              Chart Breakdown
            </h2>
          </div>
          <p className="text-xs text-[#7D7466]">
            Complimentary deterministic metrics, dignities, and structured visual views.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {chartBreakdownCards.map((cb) => {
            const IconComponent = cb.icon;
            return (
              <button
                key={cb.id}
                type="button"
                onClick={() => navigate(cb.to)}
                className="group relative w-full rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 text-left transition-all duration-200 hover:border-[#B8965A]/60 hover:bg-[#FAF6EE] hover:shadow-xs cursor-pointer flex items-start gap-4"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1ECE3] border border-[#3D3830]/10 text-[#8B6A37] shrink-0 group-hover:scale-105 transition-transform">
                  <IconComponent className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 pr-6 space-y-1">
                  <h3 className="font-cc-display text-base font-semibold text-[#3D3830] group-hover:text-[#2F2A24]">
                    {cb.title}
                  </h3>
                  <p className="text-xs text-[#6B6255] leading-relaxed">
                    {cb.subtitle}
                  </p>
                </div>
                <span className="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-[#F1ECE3]/85 border border-[#3D3830]/10 text-[#8B8275] group-hover:text-[#8B6A37] group-hover:border-[#B8965A]/45 transition-all">
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: Life Domains & Core Identity */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
              Core Chapters
            </p>
            <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
              Life Domains &amp; Identity
            </h2>
          </div>
          <p className="text-xs text-[#7D7466]">
            Comprehensive narrative explorations of purpose, relationships, and wealth.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {domainCards.map((dom) => {
            const isUnlocked = dom.isUnlocked;

            return (
              <button
                key={dom.meta.key}
                type="button"
                onClick={() => {
                  onSelectDomain(dom.meta.key);
                }}
                className="group relative flex flex-col rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden text-left transition-all duration-200 hover:border-[#B8965A]/60 hover:shadow-md cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#221F1A]">
                  <img
                    src={dom.artSrc}
                    alt={dom.displayTitle}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  
                  {/* Quiet lock icon badge if locked */}
                  {!isUnlocked && (
                    <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#1E1B17]/70 backdrop-blur-sm border border-white/20 text-[#FAF7F2]">
                      <Lock className="h-3.5 w-3.5 text-[#FAF7F2]" aria-label="Locked" />
                    </span>
                  )}
                  {isUnlocked && (
                    <span className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#2D6A4F]/85 backdrop-blur-sm text-white text-[10px] font-bold">
                      ✓
                    </span>
                  )}

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <p className="text-[10.5px] uppercase tracking-wider text-[#E3C893] font-semibold">
                      Chapter {dom.meta.chapterRoman}
                    </p>
                    <h3 className="font-cc-editorial text-xl font-bold leading-tight">
                      {dom.displayTitle}
                    </h3>
                  </div>
                </div>

                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-[#5C5449] line-clamp-2 leading-relaxed">
                    {dom.displaySubtitle}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#3D3830]/8 text-xs font-semibold">
                    <span className="text-[#8B6A37]">
                      {isUnlocked ? 'Explore Chapter' : 'Unlock Chapter'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#8B6A37] group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: The Nine Planets */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
              Celestial Anchors
            </p>
            <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
              The Nine Planets
            </h2>
          </div>
          <p className="text-xs text-[#7D7466]">
            Graha placements, house lordship, and sign dignities across your chart.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {planetCards.map((pc) => (
            <div
              key={pc.planet}
              onClick={() => {
                onSelectDomain('life');
              }}
              className="group relative flex items-center gap-4 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 transition-all duration-200 hover:border-[#B8965A]/60 hover:shadow-xs cursor-pointer"
            >
              <div className="relative h-14 w-14 rounded-xl overflow-hidden bg-[#221F1A] border border-[#3D3830]/10 shrink-0">
                <img
                  src={pc.artSrc}
                  alt={pc.planet}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <h3 className="font-cc-display text-sm font-semibold text-[#3D3830]">
                  {pc.planet}
                </h3>
                <p className="text-xs text-[#7D7466] truncate">
                  {formatHouseOrdinals(pc.subtitle)}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#8B8275] group-hover:text-[#8B6A37] group-hover:translate-x-0.5 transition-all shrink-0 pr-2" />
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: Key Placements & Combinations */}
      {keyPlacements.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
                Chart Signatures
              </p>
              <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]">
                Key Placements &amp; Yogas
              </h2>
            </div>
            <p className="text-xs text-[#7D7466]">
              Atmakaraka, Amatyakaraka, Janma Nakshatra, and major classical yogas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {keyPlacements.map((kp) => {
              const dual = getDiscoveryDualTitle(kp);
              return (
                <div
                  key={kp.id}
                  onClick={() => onSelectDiscovery(kp)}
                  className="group relative flex flex-col justify-between rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 transition-all duration-200 hover:border-[#B8965A]/60 hover:shadow-xs cursor-pointer space-y-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B6A37]">
                        {kp.categoryLabel}
                      </p>
                      {!kp.isUnlocked && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1E1B17]/10 text-[#3D3830]">
                          <Lock className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <h3 className="font-cc-editorial text-xl font-semibold text-[#3D3830]">
                      {dual.editorialTitle}
                    </h3>
                    <p className="text-xs font-medium text-[#7A6B57]">
                      {dual.astrologicalSubtitle}
                    </p>
                    <p className="text-xs text-[#5C5449] line-clamp-2 leading-relaxed pt-1">
                      {formatHouseOrdinals(kp.hook)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#3D3830]/8 text-xs font-semibold text-[#8B6A37]">
                    <span>{kp.isUnlocked ? 'Read Full Discovery' : 'Unlock Discovery'}</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export default LifePortraitGalleryHome;
