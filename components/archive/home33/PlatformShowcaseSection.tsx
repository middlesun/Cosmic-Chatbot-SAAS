import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  Eye,
  FileSearch,
  Flame,
  Gauge,
  GitBranch,
  Globe2,
  Heart,
  HeartPulse,
  Home,
  Layers,
  LayoutGrid,
  Lightbulb,
  LineChart,
  Lock,
  MessageSquare,
  Network,
  Orbit,
  Radar,
  Route,
  Scale,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import observatoryBannerImg from '../../../src/assets/images/observatory_showcase_banner_1796346824580.jpg';
import bannerConceptOverviewImg from '../../../src/assets/images/banner_concept_overview_v2_1796355933980.jpg';
import bannerConceptPotentialImg from '../../../src/assets/images/banner_concept_potential_v4_1796356314087.jpg';
import bannerConceptInteractionsImg from '../../../src/assets/images/banner_concept_interactions_1796355319421.jpg';
import bannerConceptStructureImg from '../../../src/assets/images/banner_concept_structure_1796355320066.jpg';
import bannerConceptDomainsImg from '../../../src/assets/images/banner_concept_domains_v2_1796355937240.jpg';
import bannerConceptPathwaysImg from '../../../src/assets/images/banner_concept_pathways_v2_1796356673313.jpg';
import bannerConceptActivationImg from '../../../src/assets/images/banner_concept_activation_v2_1796356673655.jpg';
import bannerConceptTimingImg from '../../../src/assets/images/banner_concept_timing_v2_1796356674691.jpg';
import bannerConceptExplorationImg from '../../../src/assets/images/banner_concept_exploration_1796356674698.jpg';
import bannerConceptIntegrityImg from '../../../src/assets/images/banner_concept_integrity_1796357257191.jpg';
import bannerConceptPerspectivesImg from '../../../src/assets/images/banner_concept_perspectives_1796357257230.jpg';
import perspectiveVedicImg from '../../../src/assets/images/perspective_vedic_chart_1796352828432.jpg';
import perspectiveWesternImg from '../../../src/assets/images/perspective_western_wheel_1796352830144.jpg';
import perspectiveHellenisticImg from '../../../src/assets/images/perspective_hellenistic_instruments_1796352830326.jpg';
import perspectiveModernImg from '../../../src/assets/images/perspective_modern_silhouette_1796352830327.jpg';
import perspectiveTarotImg from '../../../src/assets/images/perspective_tarot_cards_1796352831337.jpg';
import perspectiveNumerologyImg from '../../../src/assets/images/perspective_numerology_geometry_1796352832169.jpg';
import {
  PLATFORM_SHOWCASE_ITEMS,
  type PerspectiveImageKey,
  type ShowcaseIconKey,
  type TemporalSwimlaneBar,
} from './platformShowcaseData';
import {
  ShowcaseAiAstrologersMasonry,
  ShowcaseChatDemos,
  ShowcaseDailyGuidanceApps,
} from '../../landing/ShowcaseExtendedModules';

const SHOWCASE_BANNER_OVERRIDES: Record<string, string> = {
  overview: bannerConceptOverviewImg,
  chart_potential: bannerConceptPotentialImg,
  planetary_interactions: bannerConceptInteractionsImg,
  chart_structure: bannerConceptStructureImg,
  life_domains: bannerConceptDomainsImg,
  pathways_outcomes: bannerConceptPathwaysImg,
  planetary_activation: bannerConceptActivationImg,
  timing_intelligence: bannerConceptTimingImg,
  analytical_exploration: bannerConceptExplorationImg,
  analytical_integrity: bannerConceptIntegrityImg,
  multiple_perspectives: bannerConceptPerspectivesImg,
};

const PERSPECTIVE_IMAGE_MAP: Record<PerspectiveImageKey, string> = {
  vedic: perspectiveVedicImg,
  western: perspectiveWesternImg,
  hellenistic: perspectiveHellenisticImg,
  modern: perspectiveModernImg,
  tarot: perspectiveTarotImg,
  numerology: perspectiveNumerologyImg,
};

const VEDIC_RING_GLYPHS = [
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

export function renderShowcaseIcon(icon: ShowcaseIconKey, className = 'h-4 w-4') {
  switch (icon) {
    case 'activity':
      return <Activity className={className} aria-hidden="true" />;
    case 'alert_triangle':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'arrow_left_right':
      return <ArrowLeftRight className={className} aria-hidden="true" />;
    case 'bar_chart':
      return <BarChart3 className={className} aria-hidden="true" />;
    case 'book_open':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} aria-hidden="true" />;
    case 'eye':
      return <Eye className={className} aria-hidden="true" />;
    case 'file_search':
      return <FileSearch className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'gauge':
      return <Gauge className={className} aria-hidden="true" />;
    case 'git_branch':
      return <GitBranch className={className} aria-hidden="true" />;
    case 'globe':
      return <Globe2 className={className} aria-hidden="true" />;
    case 'grid':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'heart':
      return <Heart className={className} aria-hidden="true" />;
    case 'heart_pulse':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'lightbulb':
      return <Lightbulb className={className} aria-hidden="true" />;
    case 'line_chart':
      return <LineChart className={className} aria-hidden="true" />;
    case 'lock':
      return <Lock className={className} aria-hidden="true" />;
    case 'message_square':
      return <MessageSquare className={className} aria-hidden="true" />;
    case 'network':
      return <Network className={className} aria-hidden="true" />;
    case 'orbit':
      return <Orbit className={className} aria-hidden="true" />;
    case 'radar':
      return <Radar className={className} aria-hidden="true" />;
    case 'route':
      return <Route className={className} aria-hidden="true" />;
    case 'scale':
      return <Scale className={className} aria-hidden="true" />;
    case 'search_check':
      return <SearchCheck className={className} aria-hidden="true" />;
    case 'shield_alert':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'shield_check':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'sliders':
      return <SlidersHorizontal className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'target':
      return <Target className={className} aria-hidden="true" />;
    case 'trending_up':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'user_check':
      return <UserCheck className={className} aria-hidden="true" />;
    case 'users':
      return <Users className={className} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={className} aria-hidden="true" />;
    case 'zap':
    default:
      return <Zap className={className} aria-hidden="true" />;
  }
}

function getSwimlaneBarClass(tone: TemporalSwimlaneBar['tone']): string {
  switch (tone) {
    case 'mahadasha':
      return 'bg-[#3A4352]/85';
    case 'antardasha':
      return 'bg-[#B8965A]';
    case 'transit':
      return 'bg-[#2D6A4F]/85';
    case 'yoga':
      return 'bg-[#8B7355]/85';
    case 'convergence':
    default:
      return 'bg-[#1F2229] ring-1 ring-[#B8965A]/70';
  }
}

interface PlatformShowcaseSectionProps {
  jumpRequest?: {
    itemId: string;
    nonce: number;
  } | null;
}

const PlatformShowcaseSection: React.FC<PlatformShowcaseSectionProps> = ({
  jumpRequest,
}) => {
  const [activeItemId, setActiveItemId] = useState<string>(
    PLATFORM_SHOWCASE_ITEMS[0].id
  );
  const [hoveredLane, setHoveredLane] = useState<string | null>(null);
  const [bannerLoadError, setBannerLoadError] = useState(false);

  const showcaseTopRef = useRef<HTMLDivElement | null>(null);
  const mobileTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (!jumpRequest?.itemId) return;
    setActiveItemId(jumpRequest.itemId);
    setHoveredLane(null);
    setBannerLoadError(false);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        document.getElementById('platform-showcase')?.scrollIntoView({ behavior: 'smooth' });
        mobileTabRefs.current[jumpRequest.itemId]?.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      });
    }
  }, [jumpRequest]);

  const activeIndex = useMemo(() => {
    const idx = PLATFORM_SHOWCASE_ITEMS.findIndex((i) => i.id === activeItemId);
    return idx >= 0 ? idx : 0;
  }, [activeItemId]);

  const activeItem = PLATFORM_SHOWCASE_ITEMS[activeIndex] || PLATFORM_SHOWCASE_ITEMS[0];
  const customBannerSrc = SHOWCASE_BANNER_OVERRIDES[activeItem.id];
  const activeBannerSrc = customBannerSrc || observatoryBannerImg;
  const isCompactTopBanner =
    activeItem.layout === 'capability_grid' || activeItem.layout === 'temporal_split';

  const resetShowcasePosition = () => {
    if (typeof window === 'undefined') return;
    const node = showcaseTopRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const headerClearance = 96;
    if (rect.top < headerClearance - 8 || rect.top > window.innerHeight * 0.6) {
      const targetY = Math.max(0, window.scrollY + rect.top - headerClearance);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const handleSelectItem = (itemId: string) => {
    setActiveItemId(itemId);
    setHoveredLane(null);
    setBannerLoadError(false);
    window.requestAnimationFrame(() => {
      resetShowcasePosition();
      mobileTabRefs.current[itemId]?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    });
  };

  const handleStepItem = (direction: -1 | 1) => {
    const nextIndex =
      (activeIndex + direction + PLATFORM_SHOWCASE_ITEMS.length) %
      PLATFORM_SHOWCASE_ITEMS.length;
    handleSelectItem(PLATFORM_SHOWCASE_ITEMS[nextIndex].id);
  };

  return (
    <section
      id="platform-showcase"
      aria-label="Explore the CosmicCouncil Platform"
      className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-7 sm:space-y-8">
        {/* Section Heading */}
        <div className="space-y-2 max-w-3xl">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            EXPLORE THE COSMICCOUNCIL PLATFORM
          </p>
          <h2
            className="font-cc-display text-3xl sm:text-4xl font-semibold tracking-[-0.022em] leading-[1.12] text-[#3D3830]"
            style={{ textWrap: 'balance' }}
          >
            Discover a Deeper Dimension of Astrology
          </h2>
        </div>

        {/* Two-Column Interactive Workspace */}
        <div
          ref={showcaseTopRef}
          className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-[minmax(196px,19%)_minmax(0,1fr)] gap-5 lg:gap-7 items-start"
        >
          {/* Mobile Horizontal Selector (< lg) */}
          <div className="lg:hidden">
            <nav
              aria-label="Platform capabilities"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
            >
              {PLATFORM_SHOWCASE_ITEMS.map((item) => {
                const isSelected = item.id === activeItem.id;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      mobileTabRefs.current[item.id] = el;
                    }}
                    type="button"
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={() => handleSelectItem(item.id)}
                    className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                      isSelected
                        ? 'bg-[#1F2229] text-[#F4EFE6]'
                        : 'border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F1ECE3] hover:text-[#1F2229]'
                    }`}
                  >
                    {renderShowcaseIcon(
                      item.menuIcon,
                      `h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-[#B8965A]' : 'text-[#8B7355]'
                      }`
                    )}
                    <span>{item.menuLabel}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Left Column (19% Desktop): Grouped Sticky Vertical Navigation Menu */}
          <aside className="hidden lg:block lg:sticky lg:top-24">
            <nav
              aria-label="Platform capabilities navigation"
              className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2 space-y-2 shadow-[0_12px_32px_-24px_rgba(61,56,48,0.22)]"
            >
              {PLATFORM_SHOWCASE_ITEMS.reduce<
                Array<{ group: string; items: typeof PLATFORM_SHOWCASE_ITEMS }>
              >((acc, item) => {
                const groupLabel = item.menuGroup || 'PLATFORM';
                const last = acc[acc.length - 1];
                if (last && last.group === groupLabel) {
                  last.items.push(item);
                } else {
                  acc.push({ group: groupLabel, items: [item] });
                }
                return acc;
              }, []).map((section, sectionIdx) => (
                <div
                  key={section.group}
                  className={
                    sectionIdx > 0 ? 'pt-2 border-t border-[#3D3830]/10 space-y-0.5' : 'space-y-0.5'
                  }
                >
                  <p className="px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                    {section.group}
                  </p>
                  {section.items.map((item) => {
                    const isSelected = item.id === activeItem.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isSelected ? 'page' : undefined}
                        onClick={() => handleSelectItem(item.id)}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-bold leading-snug transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                          isSelected
                            ? 'bg-[#1F2229] text-[#F4EFE6]'
                            : 'text-[#3D3830] hover:bg-[#EAE3D7]/80 hover:text-[#1F2229]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {renderShowcaseIcon(
                            item.menuIcon,
                            `h-3.5 w-3.5 shrink-0 ${
                              isSelected ? 'text-[#B8965A]' : 'text-[#8B7355]'
                            }`
                          )}
                          <span className="truncate">{item.menuLabel}</span>
                        </span>
                        {isSelected && (
                          <ChevronRight
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-[#B8965A] shrink-0"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>

          {/* Right Column (81% Desktop): Active Showcase Viewport */}
          <div className="min-w-0 space-y-4">
            <div
              key={activeItem.id}
              role="region"
              aria-label={activeItem.menuLabel}
              className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden shadow-[0_18px_48px_-32px_rgba(61,56,48,0.22)] animate-cc-tab-panel"
            >
              {/* Slide Top Atmospheric Hero Banner */}
              <div
                    className={`relative overflow-hidden border-b border-[#3D3830]/10 ${
                      customBannerSrc
                        ? 'bg-[#FDFBF7]'
                        : 'bg-gradient-to-r from-[#FDFBF7] via-[#F7F1E7] to-[#EADEC9]'
                    }`}
                  >
                    {/* Celestial Hero Wallpaper Artwork */}
                    {!bannerLoadError && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-y-0 right-0 overflow-hidden ${
                          customBannerSrc
                            ? 'inset-0 w-full'
                            : 'w-full md:w-[74%] lg:w-[68%]'
                        }`}
                      >
                        <img
                          src={activeBannerSrc}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() => setBannerLoadError(true)}
                          className={`h-full w-full object-cover object-right ${
                            customBannerSrc
                              ? 'opacity-90 sm:opacity-100'
                              : 'opacity-85 sm:opacity-95'
                          }`}
                        />
                        <div
                          className={`absolute inset-0 bg-gradient-to-r ${
                            customBannerSrc
                              ? 'from-[#FDFBF7] via-[#FDFBF7]/92 sm:via-[#FDFBF7]/75 md:via-[#FDFBF7]/35 to-transparent'
                              : 'from-[#FDFBF7] via-[#FDFBF7]/90 sm:via-[#FDFBF7]/65 to-transparent'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#FDFBF7]/55 via-transparent to-transparent sm:hidden" />
                      </div>
                    )}

                    {/* Subtle Astronomical Coordinate Dial Accent (default banner only) */}
                    {!customBannerSrc && (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 420 260"
                        fill="none"
                        className="pointer-events-none absolute right-4 sm:right-10 top-1/2 -translate-y-1/2 h-[200px] sm:h-[240px] w-auto opacity-45"
                      >
                        <circle
                          cx="220"
                          cy="130"
                          r="116"
                          stroke="#B8965A"
                          strokeOpacity="0.45"
                          strokeWidth="1"
                        />
                        <circle
                          cx="220"
                          cy="130"
                          r="92"
                          stroke="#F4EFE6"
                          strokeOpacity="0.45"
                          strokeWidth="0.9"
                          strokeDasharray="3 5"
                        />
                        {VEDIC_RING_GLYPHS.map((glyph, idx) => {
                          const rad = ((idx * 30 - 90) * Math.PI) / 180;
                          const gx = 220 + Math.cos(rad) * 104;
                          const gy = 130 + Math.sin(rad) * 104;
                          return (
                            <text
                              key={`dial-${idx}`}
                              x={gx}
                              y={gy}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#F4EFE6"
                              fillOpacity="0.65"
                              fontSize="10"
                              className="font-mono"
                            >
                              {glyph}
                            </text>
                          );
                        })}
                      </svg>
                    )}

                    {/* Left Foreground Typography & Actions */}
                    <div
                      className={`relative z-10 ${
                        isCompactTopBanner
                          ? 'px-6 py-4 sm:px-7 sm:py-5 lg:px-8 lg:py-5 space-y-1.5'
                          : 'px-6 py-7 sm:px-8 sm:py-8 lg:px-10 lg:py-9 space-y-3'
                      } ${
                        customBannerSrc
                          ? isCompactTopBanner
                            ? 'max-w-2xl lg:max-w-[60%]'
                            : 'max-w-xl lg:max-w-[54%]'
                          : 'max-w-2xl'
                      }`}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                        {activeItem.eyebrow}
                      </p>

                      <h3
                        className={`font-cc-display font-semibold tracking-[-0.022em] leading-[1.12] text-[#3D3830] ${
                          isCompactTopBanner
                            ? 'text-xl sm:text-2xl lg:text-[27px]'
                            : 'text-2xl sm:text-3xl lg:text-[32px]'
                        }`}
                        style={{ textWrap: 'balance' }}
                      >
                        {activeItem.headline}
                      </h3>

                      <p
                        className={`text-[#5C5449] ${
                          isCompactTopBanner
                            ? 'text-[13px] sm:text-[13.5px] leading-[1.48]'
                            : 'text-sm sm:text-[15px] leading-[1.65]'
                        }`}
                      >
                        {activeItem.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* Slide Body Area */}
                  <div
                    className={
                      isCompactTopBanner
                        ? 'p-5 sm:p-6 lg:p-7'
                        : 'p-6 sm:p-8 lg:p-10'
                    }
                  >
                    {/* Layout A: Overview 2-Column Interactive Dimension Cards */}
                    {activeItem.layout === 'overview_grid' && activeItem.overviewCards && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                        {activeItem.overviewCards.map((card) => (
                          <button
                            key={card.title}
                            type="button"
                            onClick={() => handleSelectItem(card.targetItemId)}
                            className="group text-left rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all duration-200 hover:border-[#B8965A]/55 hover:bg-[#F5EFE4] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                          >
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAE3D7]/85 border border-[#3D3830]/10 text-[#7A6245] transition-colors group-hover:bg-[#1F2229] group-hover:text-[#F4EFE6]">
                                    {renderShowcaseIcon(card.icon, 'h-[18px] w-[18px]')}
                                  </span>
                                  <h4 className="font-cc-display text-lg font-bold tracking-[-0.015em] text-[#1F2229] truncate">
                                    {card.title}
                                  </h4>
                                </div>
                                <ArrowRight
                                  className="h-4 w-4 text-[#8B8275] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#3D3830]"
                                  aria-hidden="true"
                                />
                              </div>

                              <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#5C5449]">
                                {card.description}
                              </p>
                            </div>

                            <div className="pt-3 border-t border-[#3D3830]/8 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[#7A6245]">
                              <span>{card.keywords[0]}</span>
                              <span aria-hidden="true" className="text-[#8B8275]/60">
                                ·
                              </span>
                              <span>{card.keywords[1]}</span>
                              <span aria-hidden="true" className="text-[#8B8275]/60">
                                ·
                              </span>
                              <span>{card.keywords[2]}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Layout B: Capability Cards (Horizontal Spec Tiles) */}
                    {activeItem.layout === 'capability_grid' && activeItem.capabilities && (
                      <div className="space-y-3.5">
                        {activeItem.sectionHeading && (
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                            {activeItem.sectionHeading}
                          </p>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {activeItem.capabilities.map((item) => (
                            <div
                              key={item.title}
                              className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 flex items-start gap-3 transition-colors duration-200 hover:border-[#B8965A]/50 hover:bg-[#F5EFE4]/75"
                            >
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/85 border border-[#3D3830]/10 text-[#7A6245] mt-0.5">
                                {renderShowcaseIcon(item.icon, 'h-4 w-4')}
                              </span>
                              <div className="min-w-0">
                                <h4 className="font-cc-display text-[14.5px] font-bold tracking-[-0.015em] text-[#1F2229] leading-snug">
                                  {item.title}
                                </h4>
                                <p className="text-[12px] leading-[1.45] text-[#5C5449] mt-0.5">
                                  {item.description}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                {/* Layout C: Planetary Activation Horizontal Spec Tiles + Temporal Chart */}
                {activeItem.layout === 'temporal_split' && activeItem.capabilities && (
                  <div className="space-y-4">
                    {activeItem.sectionHeading && (
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                        {activeItem.sectionHeading}
                      </p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeItem.capabilities.map((item) => (
                        <div
                          key={item.title}
                          className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 flex items-start gap-3 transition-colors duration-200 hover:border-[#B8965A]/50 hover:bg-[#F5EFE4]/75"
                        >
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/85 border border-[#3D3830]/10 text-[#7A6245] mt-0.5">
                            {renderShowcaseIcon(item.icon, 'h-4 w-4')}
                          </span>
                          <div className="min-w-0">
                            <h4 className="font-cc-display text-[14.5px] font-bold tracking-[-0.015em] text-[#1F2229] leading-snug">
                              {item.title}
                            </h4>
                            <p className="text-[12px] leading-[1.45] text-[#5C5449] mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {activeItem.temporalCard && (
                      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 sm:p-6 space-y-4">
                        <div className="grid grid-cols-12 gap-3 items-center border-b border-[#3D3830]/10 pb-2.5">
                          <div className="col-span-4 text-xs sm:text-[13px] font-semibold text-[#3D3830]">
                            {activeItem.temporalCard.title}
                          </div>
                          <div className="col-span-8 grid grid-cols-5 text-center font-mono text-[11px] font-medium text-[#8B8275] tabular-nums">
                            {activeItem.temporalCard.years.map((yr) => (
                              <span key={yr}>{yr}</span>
                            ))}
                          </div>
                        </div>

                        <div className="relative space-y-3">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 right-0 left-[33.333%] grid grid-cols-5"
                          >
                            {activeItem.temporalCard.years.map((yr) => (
                              <div
                                key={`grid-${yr}`}
                                className="border-l border-dashed border-[#3D3830]/10 h-full"
                              />
                            ))}
                          </div>

                          {activeItem.temporalCard.rows.map((row) => {
                            const isHovered = hoveredLane === row.label;
                            return (
                              <div
                                key={row.label}
                                onMouseEnter={() => setHoveredLane(row.label)}
                                onMouseLeave={() => setHoveredLane(null)}
                                className="relative grid grid-cols-12 gap-3 items-center py-1 rounded-lg transition-colors hover:bg-[#F1ECE3]/65"
                              >
                                <div className="col-span-4 text-xs font-medium text-[#3D3830] pr-1 truncate">
                                  {row.label}
                                </div>
                                <div className="col-span-8 relative h-4 rounded-full bg-[#EFE8DA]/90 overflow-hidden">
                                  {row.bars.map((bar, barIdx) => (
                                    <div
                                      key={`${row.label}-${barIdx}`}
                                      style={{
                                        left: `${bar.startPct}%`,
                                        width: `${bar.widthPct}%`,
                                      }}
                                      className={`absolute inset-y-0 rounded-full transition-opacity ${getSwimlaneBarClass(
                                        bar.tone
                                      )} ${isHovered ? 'opacity-100' : 'opacity-90'}`}
                                    />
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="pt-2 border-t border-[#3D3830]/10 text-[11px] text-[#8B8275]">
                          {hoveredLane
                            ? activeItem.temporalCard.rows.find(
                                (r) => r.label === hoveredLane
                              )?.detail
                            : activeItem.temporalCard.caption}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Layout D: Purpose-Built Astrological Intelligence Comparison Matrix */}
                {activeItem.layout === 'comparison_matrix' && activeItem.comparisonRows && (
                  <div className="space-y-8">
                    {/* Desktop 3-Column Comparison Table */}
                    <div className="hidden md:block rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
                      <div className="grid grid-cols-12 border-b border-[#3D3830]/10">
                        <div className="col-span-4 px-5 py-4 bg-[#F1ECE3]/80 flex items-center">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                            {activeItem.sectionHeading || 'CAPABILITY'}
                          </span>
                        </div>
                        <div className="col-span-4 px-5 py-4 bg-[#F1ECE3]/55 border-l border-[#3D3830]/8 flex items-start gap-2.5">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7] border border-[#3D3830]/10 text-[#5C5449] mt-0.5">
                            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-[#3D3830]">
                              General-Purpose AI
                            </p>
                            <p className="text-[11px] text-[#8B8275]">
                              (e.g. ChatGPT, Claude)
                            </p>
                          </div>
                        </div>
                        <div className="col-span-4 px-5 py-4 bg-[#F3E9D7]/70 border-l border-[#B8965A]/25 flex items-start gap-2.5">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1F2229] text-[#B8965A] mt-0.5">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-[#3D3830]">
                              CosmicCouncil
                            </p>
                            <p className="text-[11px] text-[#7A6245]">
                              (Astrological Intelligence Platform)
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="divide-y divide-[#3D3830]/8">
                        {activeItem.comparisonRows.map((row) => (
                          <div
                            key={row.dimension}
                            className="grid grid-cols-12 items-stretch text-xs leading-relaxed"
                          >
                            <div className="col-span-4 px-5 py-3.5 flex items-center gap-3 font-bold text-[#1F2229]">
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/80 border border-[#3D3830]/10 text-[#7A6245]">
                                {renderShowcaseIcon(row.icon, 'h-4 w-4')}
                              </span>
                              <span>{row.dimension}</span>
                            </div>

                            <div className="col-span-4 px-5 py-3.5 border-l border-[#3D3830]/8 flex items-start gap-2.5 text-[#5C5449]">
                              <AlertCircle
                                className="h-3.5 w-3.5 shrink-0 text-[#9A7248] mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{row.genericAi}</span>
                            </div>

                            <div className="col-span-4 px-5 py-3.5 border-l border-[#B8965A]/20 bg-[#F7F0E3]/65 flex items-start gap-2.5">
                              <Check
                                className="h-4 w-4 shrink-0 text-[#2D6A4F] mt-0.5"
                                aria-hidden="true"
                              />
                              <span className="font-medium text-[#3D3830]">
                                {row.cosmicCouncil}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Mobile Stacked Comparison Cards */}
                    <div className="md:hidden space-y-3">
                      {activeItem.comparisonRows.map((row) => (
                        <div
                          key={row.dimension}
                          className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/85 border border-[#3D3830]/10 text-[#7A6245]">
                              {renderShowcaseIcon(row.icon, 'h-4 w-4')}
                            </span>
                            <p className="font-bold text-[#1F2229] text-sm leading-snug">
                              {row.dimension}
                            </p>
                          </div>

                          <div className="space-y-2">
                            <div className="rounded-xl border border-[#3D3830]/8 bg-[#FDFBF7] p-2.5 flex items-start gap-2 text-[#5C5449]">
                              <AlertCircle
                                className="h-3.5 w-3.5 shrink-0 text-[#9A7248] mt-0.5"
                                aria-hidden="true"
                              />
                              <span>
                                <strong className="font-semibold text-[#3D3830]">
                                  General-Purpose AI:{' '}
                                </strong>
                                {row.genericAi}
                              </span>
                            </div>
                            <div className="rounded-xl border border-[#B8965A]/30 bg-[#F3E9D7]/60 p-2.5 flex items-start gap-2 text-[#3D3830]">
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F] mt-0.5"
                                aria-hidden="true"
                              />
                              <span className="font-medium">
                                <strong className="font-semibold">
                                  CosmicCouncil:{' '}
                                </strong>
                                {row.cosmicCouncil}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* The Bigger Picture Sub-Section */}
                    {activeItem.comparisonEcosystem && (
                      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 sm:p-7 space-y-6">
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                          {/* Left Narrative Column */}
                          <div className="xl:col-span-4 space-y-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                              {activeItem.comparisonEcosystem.eyebrow}
                            </p>
                            <h4
                              className="font-cc-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-[1.18] text-[#3D3830]"
                              style={{ textWrap: 'balance' }}
                            >
                              {activeItem.comparisonEcosystem.headline}
                            </h4>
                            <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#5C5449]">
                              {activeItem.comparisonEcosystem.description}
                            </p>
                          </div>

                          {/* Right Pipeline Comparison Diagrams */}
                          <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                            {/* General-Purpose AI Linear Flow */}
                            <div className="md:col-span-4 rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3]/75 p-4 flex flex-col justify-between gap-4">
                              <div className="flex items-start gap-2.5">
                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7] border border-[#3D3830]/10 text-[#5C5449]">
                                  <Cpu className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                  <p className="text-xs font-semibold text-[#3D3830]">
                                    {activeItem.comparisonEcosystem.genericAiTitle}
                                  </p>
                                  <p className="text-[11px] text-[#5C5449]">
                                    {activeItem.comparisonEcosystem.genericAiSubtitle}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-col items-center gap-1.5">
                                {activeItem.comparisonEcosystem.genericAiSteps.map(
                                  (step, stepIdx) => (
                                    <React.Fragment key={step}>
                                      <div className="w-full rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2 text-center text-[11.5px] font-medium text-[#3D3830]">
                                        {step}
                                      </div>
                                      {stepIdx <
                                        activeItem.comparisonEcosystem!.genericAiSteps
                                          .length -
                                          1 && (
                                        <ArrowDown
                                          className="h-3.5 w-3.5 text-[#8B8275]"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </React.Fragment>
                                  )
                                )}
                              </div>
                            </div>

                            {/* CosmicCouncil Connected Ecosystem Flow */}
                            <div className="md:col-span-8 rounded-2xl border border-[#B8965A]/35 bg-[#F5EBDC]/70 p-4 sm:p-5 flex flex-col justify-between gap-5">
                              <div className="flex items-center justify-center gap-2.5 text-center sm:text-left">
                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1F2229] text-[#B8965A]">
                                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                  <p className="text-xs sm:text-sm font-semibold text-[#3D3830]">
                                    {activeItem.comparisonEcosystem.cosmicCouncilTitle}
                                  </p>
                                  <p className="text-[11px] text-[#7A6245]">
                                    {activeItem.comparisonEcosystem.cosmicCouncilSubtitle}
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 sm:gap-1.5 items-start">
                                {activeItem.comparisonEcosystem.cosmicCouncilSteps.map(
                                  (step, stepIdx) => (
                                    <div
                                      key={step.label}
                                      className="relative flex sm:flex-col items-center gap-3 sm:gap-2 text-left sm:text-center"
                                    >
                                      <div className="relative flex items-center justify-center shrink-0">
                                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDFBF7] border border-[#B8965A]/35 text-[#7A6245] shadow-sm">
                                          {renderShowcaseIcon(
                                            step.icon || 'orbit',
                                            'h-[18px] w-[18px]'
                                          )}
                                        </span>
                                        {stepIdx <
                                          activeItem.comparisonEcosystem!
                                            .cosmicCouncilSteps.length -
                                            1 && (
                                          <ArrowRight
                                            className="hidden sm:block absolute -right-5 h-3.5 w-3.5 text-[#8B7355]"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </div>
                                      <p className="text-[11px] font-semibold leading-snug text-[#3D3830] sm:px-0.5">
                                        {step.label}
                                      </p>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-[#3D3830]/10 text-center">
                          <p className="font-cc-display text-sm sm:text-base font-semibold tracking-[-0.01em] text-[#3D3830]">
                            {activeItem.comparisonEcosystem.closingStatement}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Layout E: Multiple Perspectives 3x2 Illustrated Tradition Grid */}
                {activeItem.layout === 'perspectives_grid' &&
                  activeItem.perspectiveCards && (
                    <div className="space-y-7">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {activeItem.perspectiveCards.map((card) => {
                          const imgSrc = PERSPECTIVE_IMAGE_MAP[card.imageKey];
                          const isFoundation = Boolean(card.isPrimaryFoundation);
                          return (
                            <article
                              key={card.id}
                              className={`group h-full rounded-2xl border bg-[#FAF7F2] overflow-hidden flex flex-col transition-all duration-200 ${
                                isFoundation
                                  ? 'border-[#B8965A]/45 ring-1 ring-[#B8965A]/15 hover:border-[#B8965A]/75'
                                  : 'border-[#3D3830]/12 hover:border-[#B8965A]/45'
                              }`}
                            >
                              {/* Softly Blended 4:3 Editorial Illustration */}
                              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5EFE4]">
                                <img
                                  src={imgSrc}
                                  alt={card.imageAlt}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2]/60 to-transparent"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#3D3830]/[0.06]"
                                />
                              </div>

                              {/* Editorial Typography Body */}
                              <div className="flex-1 px-5 pb-5 pt-2 flex flex-col gap-2">
                                <p
                                  className={`text-[10.5px] font-semibold uppercase tracking-[0.12em] ${
                                    isFoundation
                                      ? 'text-[#8B6A3A]'
                                      : 'text-[#8B8275]'
                                  }`}
                                >
                                  {card.roleLabel}
                                </p>

                                <h4 className="font-cc-display text-[18px] font-bold tracking-[-0.015em] text-[#1F2229] leading-snug">
                                  {card.title}
                                </h4>

                                <p className="text-xs sm:text-[13px] leading-relaxed text-[#5C5449]">
                                  {card.description}
                                </p>
                              </div>
                            </article>
                          );
                        })}
                      </div>

                      {activeItem.perspectiveClosingStatement && (
                        <div className="pt-5 border-t border-[#3D3830]/10 text-center">
                          <p className="font-cc-display text-sm sm:text-base font-semibold tracking-[-0.01em] text-[#1F2229]">
                            {activeItem.perspectiveClosingStatement}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                {/* Layout F: AI Astrologers Masonry Grid */}
                {activeItem.layout === 'ai_astrologers_masonry' && (
                  <ShowcaseAiAstrologersMasonry />
                )}

                {/* Layout G: Daily Guidance Mini-Apps Grid */}
                {activeItem.layout === 'daily_guidance_apps' && (
                  <ShowcaseDailyGuidanceApps />
                )}

                {/* Layout H: Interactive Consultation Chat Demos */}
                {activeItem.layout === 'chat_demos' && <ShowcaseChatDemos />}
              </div>
            </div>

            {/* Quiet Compact Footer Controls */}
            <div className="flex items-center justify-between gap-4 px-1">
              <p className="text-xs text-[#5C5449] tabular-nums">
                <span className="font-mono text-[#7A6245]">
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(PLATFORM_SHOWCASE_ITEMS.length).padStart(2, '0')}
                </span>
                <span aria-hidden="true" className="mx-2 text-[#8B8275]">
                  ·
                </span>
                <span className="font-semibold text-[#3D3830]">
                  {activeItem.menuLabel}
                </span>
              </p>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleStepItem(-1)}
                  aria-label="Previous showcase item"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#EAE3D7] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepItem(1)}
                  aria-label="Next showcase item"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#EAE3D7] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PlatformShowcaseSection;
