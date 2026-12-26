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
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  Eye,
  FileSearch,
  FileText,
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
  X,
  Zap,
} from 'lucide-react';
import { getSupabaseImageUrl } from '../../lib/supabaseAssets';

const bannerConceptStructureImg = getSupabaseImageUrl('natal_architecture_banner_1796452252122.jpg');
const bannerConceptPathwaysImg = getSupabaseImageUrl('pathways_constraints_dial_1796460346259.jpg');
const bannerStructuralDependenciesImg = getSupabaseImageUrl('structural_dependencies_lens_1796460992844.jpg');
const bannerYogaDoshaPotencyImg = getSupabaseImageUrl('yoga_dosha_conjunction_1796453681742.jpg');
const perspectiveVedicImg = getSupabaseImageUrl('perspective_vedic_chart_1796352828432.jpg');
const perspectiveWesternImg = getSupabaseImageUrl('perspective_western_wheel_1796352830144.jpg');
const perspectiveHellenisticImg = getSupabaseImageUrl('perspective_hellenistic_instruments_1796352830326.jpg');
const perspectiveModernImg = getSupabaseImageUrl('perspective_modern_silhouette_1796352830327.jpg');
const perspectiveTarotImg = getSupabaseImageUrl('perspective_tarot_cards_1796352831337.jpg');
const perspectiveNumerologyImg = getSupabaseImageUrl('perspective_numerology_geometry_1796352832169.jpg');

const bannerConceptOverviewImg = getSupabaseImageUrl('banner_concept_overview_v2_1796355933980.jpg');
const bannerConceptPotentialImg = getSupabaseImageUrl('chart_potential_lens_1796453674994.jpg');
const bannerConceptInteractionsImg = getSupabaseImageUrl('banner_concept_interactions_1796355319421.jpg');
const bannerConceptDomainsImg = getSupabaseImageUrl('banner_concept_domains_v2_1796355937240.jpg');
const bannerConceptActivationImg = getSupabaseImageUrl('banner_concept_activation_v2_1796356673655.jpg');
const bannerConceptTimingImg = getSupabaseImageUrl('banner_concept_timing_v2_1796356674691.jpg');
const bannerConceptExplorationImg = getSupabaseImageUrl('banner_concept_exploration_1796356674698.jpg');
const bannerConceptIntegrityImg = getSupabaseImageUrl('analytical_integrity_lens_1796460994223.jpg');
const bannerConceptPerspectivesImg = getSupabaseImageUrl('banner_concept_perspectives_1796357257230.jpg');
const bannerFoundationalHealthImg = getSupabaseImageUrl('foundational_health_lens_1796460985903.jpg');
const bannerPlanetaryHealthImg = getSupabaseImageUrl('banner_planetary_health_v2_1796449245999.jpg');
const bannerPlanetaryAuthorityImg = getSupabaseImageUrl('banner_planetary_authority_v2_1796448717533.jpg');
const bannerHouseStrengthImg = getSupabaseImageUrl('house_strength_dial_1796453676876.jpg');
const bannerCrossDivisionalImg = getSupabaseImageUrl('cross_divisional_lenses_1796460348021.jpg');
const bannerFunctionalDeliverabilityImg = getSupabaseImageUrl('banner_functional_deliverability_v2_1796448731747.jpg');
const bannerDynamicLifePhasesImg = getSupabaseImageUrl('banner_dynamic_life_phases_v3_1796449250531.jpg');
import {
  PLATFORM_SHOWCASE_ITEMS,
  resolveShowcaseItemId,
  type PerspectiveImageKey,
  type ShowcaseCapabilityItem,
  type ShowcaseIconKey,
  type ShowcaseMenuGroup,
  type ShowcaseMenuItem,
  type ShowcaseOverviewCard,
  type TemporalSwimlaneBar,
} from './platformShowcaseData';
import {
  ShowcaseAiAstrologersMasonry,
  ShowcaseChatDemos,
  ShowcaseDailyGuidanceApps,
} from './ShowcaseExtendedModules';
import { ShowcaseInteractiveDemoSlot } from './showcase/ShowcaseInteractiveDemos';

const SHOWCASE_BANNER_OVERRIDES: Record<string, string> = {
  overview: bannerConceptOverviewImg,
  natal_architecture: bannerConceptStructureImg,
  chart_potential: bannerConceptPotentialImg,
  foundational_health: bannerFoundationalHealthImg,
  planetary_health: bannerPlanetaryHealthImg,
  planetary_authority: bannerPlanetaryAuthorityImg,
  planetary_interactions: bannerConceptInteractionsImg,
  house_strength: bannerHouseStrengthImg,
  structural_dependencies: bannerStructuralDependenciesImg,
  yoga_dosha_potency: bannerYogaDoshaPotencyImg,
  cross_divisional: bannerCrossDivisionalImg,
  functional_deliverability: bannerFunctionalDeliverabilityImg,
  pathways_constraints: bannerConceptPathwaysImg,
  life_domains: bannerConceptDomainsImg,
  planetary_activation: bannerConceptActivationImg,
  timing_intelligence: bannerConceptTimingImg,
  dynamic_life_phases: bannerDynamicLifePhasesImg,
  analytical_integrity: bannerConceptIntegrityImg,
  analytical_exploration: bannerConceptExplorationImg,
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

type MobileTierGroupKey = 'OVERVIEW' | ShowcaseMenuGroup;

function getItemTierGroup(item: ShowcaseMenuItem): MobileTierGroupKey {
  if (item.menuGroup) return item.menuGroup;
  return 'OVERVIEW';
}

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
      return 'bg-[#4A433A] ring-1 ring-[#C9A76A]/70';
  }
}

interface CapabilityCardsGridProps {
  heading?: string;
  items?: ShowcaseCapabilityItem[];
  columns?: 2 | 3 | 4;
  withTopDivider?: boolean;
}

const CapabilityCardsGrid: React.FC<CapabilityCardsGridProps> = ({
  heading,
  items,
  columns = 2,
  withTopDivider = false,
}) => {
  if (!items || items.length === 0) return null;

  const gridColsClass =
    columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
      : columns === 3
        ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
        : 'grid-cols-1 md:grid-cols-2';

  return (
    <div
      className={`space-y-3.5 ${
        withTopDivider ? 'pt-7 border-t border-[#3D3830]/10' : ''
      }`}
    >
      {heading && (
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
          {heading}
        </p>
      )}

      <div className={`grid ${gridColsClass} gap-3`}>
        {items.map((item) => (
          <div
            key={item.title}
            className="min-w-0 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3.5 flex items-start gap-3 transition-colors duration-200 hover:border-[#B8965A]/50 hover:bg-[#F5EFE4]/75"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/85 border border-[#3D3830]/10 text-[#7A6245] mt-0.5">
              {renderShowcaseIcon(item.icon, 'h-4 w-4')}
            </span>
            <div className="min-w-0">
              <h4 className="font-cc-display text-[14.5px] font-bold tracking-[-0.015em] text-[#3D3830] leading-snug">
                {item.title}
              </h4>
              <p className="text-[12.5px] leading-[1.5] text-[#5C5449] mt-1">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export interface ShowcaseLeadingPanelItem {
  id: string;
  menuLabel: string;
  menuIcon: ShowcaseIconKey;
  render: () => React.ReactNode;
}

const COMPARISON_ITEM_IDS = new Set([
  'vs_chatgpt_claude',
  'vs_professional_software',
]);

export type PlatformShowcaseMode = 'combined' | 'personal' | 'professional';

interface PlatformShowcaseSectionProps {
  jumpRequest?: {
    itemId: string;
    nonce: number;
  } | null;
  mode?: PlatformShowcaseMode;
  leadingPanelItems?: ShowcaseLeadingPanelItem[];
  leadingGroupLabel?: string;
  embeddedInContainer?: boolean;
  hideSectionHeader?: boolean;
  sectionId?: string | null;
  scrollTargetId?: string | null;
  excludeComparisonItems?: boolean;
  onCrossModeJump?: (itemId: string) => void;
  personalOverviewContent?: React.ReactNode;
}

const PlatformShowcaseSection: React.FC<PlatformShowcaseSectionProps> = ({
  jumpRequest,
  mode = 'combined',
  leadingPanelItems = [],
  leadingGroupLabel = 'EXPERIENCE',
  embeddedInContainer = false,
  hideSectionHeader = false,
  sectionId = 'platform-showcase',
  scrollTargetId = null,
  excludeComparisonItems = false,
  onCrossModeJump,
  personalOverviewContent,
}) => {
  const isCombined = mode === 'combined';
  const isPersonalOnly = mode === 'personal';
  const isProfessionalOnly = mode === 'professional';

  const scopedBaseItems = useMemo(() => {
    const filtered = excludeComparisonItems
      ? PLATFORM_SHOWCASE_ITEMS.filter((i) => !COMPARISON_ITEM_IDS.has(i.id))
      : PLATFORM_SHOWCASE_ITEMS;
    if (isPersonalOnly) {
      return filtered.filter(
        (i) => i.id === 'overview' || i.menuGroup === 'PERSONAL GUIDANCE'
      );
    }
    if (isProfessionalOnly) {
      return filtered.filter(
        (i) => i.id === 'overview' || i.menuGroup === 'CHART INTELLIGENCE'
      );
    }
    return filtered;
  }, [excludeComparisonItems, isPersonalOnly, isProfessionalOnly]);

  const leadingIds = useMemo(
    () => new Set(leadingPanelItems.map((l) => l.id)),
    [leadingPanelItems]
  );

  const navOrderItems = useMemo(() => {
    const overviewBase = scopedBaseItems.filter((i) => i.id === 'overview');
    const nonOverviewBase = scopedBaseItems.filter((i) => i.id !== 'overview');
    const overviewNav = overviewBase.map((i) => ({
      id: i.id,
      menuLabel: i.menuLabel,
      menuIcon: i.menuIcon,
      isLeading: false as const,
      group: getItemTierGroup(i),
    }));
    const leadingNav = leadingPanelItems.map((l) => ({
      id: l.id,
      menuLabel: l.menuLabel,
      menuIcon: l.menuIcon,
      isLeading: true as const,
      group: 'LEADING' as const,
    }));
    const baseNav = nonOverviewBase.map((i) => ({
      id: i.id,
      menuLabel: i.menuLabel,
      menuIcon: i.menuIcon,
      isLeading: false as const,
      group: getItemTierGroup(i),
    }));
    return [...overviewNav, ...leadingNav, ...baseNav];
  }, [leadingPanelItems, scopedBaseItems]);

  const defaultActiveId = navOrderItems[0]?.id || PLATFORM_SHOWCASE_ITEMS[0].id;

  const [activeItemId, setActiveItemId] = useState<string>(defaultActiveId);
  const [hoveredLane, setHoveredLane] = useState<string | null>(null);
  const [temporalViewMode, setTemporalViewMode] = useState<'envelope' | 'core'>(
    'envelope'
  );
  const [bannerLoadError, setBannerLoadError] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const showcaseTopRef = useRef<HTMLDivElement | null>(null);
  const sidebarNavRef = useRef<HTMLElement | null>(null);
  const sidebarItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (!navOrderItems.some((n) => n.id === activeItemId) && navOrderItems[0]) {
      setActiveItemId(navOrderItems[0].id);
    }
  }, [navOrderItems, activeItemId]);

  const groupedCollections = useMemo(() => {
    const overviewItem =
      scopedBaseItems.find((i) => i.id === 'overview') || null;
    const chartIntelligence = scopedBaseItems.filter(
      (i) => i.menuGroup === 'CHART INTELLIGENCE'
    );
    const personalGuidance = scopedBaseItems.filter(
      (i) => i.menuGroup === 'PERSONAL GUIDANCE'
    );
    const practitioners = scopedBaseItems.filter(
      (i) => i.menuGroup === 'PRACTITIONERS'
    );

    const groupById = new Map<string, MobileTierGroupKey>();
    for (const item of PLATFORM_SHOWCASE_ITEMS) {
      groupById.set(item.id, getItemTierGroup(item));
    }

    return {
      overviewItem,
      chartIntelligence,
      personalGuidance,
      practitioners,
      groupById,
    };
  }, [scopedBaseItems]);

  const scrollSidebarItemIntoView = (itemId: string) => {
    const navEl = sidebarNavRef.current;
    const btnEl = sidebarItemRefs.current[itemId];
    if (!navEl || !btnEl) return;
    const navRect = navEl.getBoundingClientRect();
    const btnRect = btnEl.getBoundingClientRect();
    const relativeTop = btnRect.top - navRect.top + navEl.scrollTop;
    const relativeBottom = relativeTop + btnRect.height;
    const padding = 28;
    if (
      relativeTop < navEl.scrollTop + padding ||
      relativeBottom > navEl.scrollTop + navEl.clientHeight - padding
    ) {
      navEl.scrollTo({
        top: Math.max(0, relativeTop - navEl.clientHeight / 2 + btnRect.height / 2),
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    if (!jumpRequest?.itemId) return;
    const isLeadingTarget = leadingIds.has(jumpRequest.itemId);
    const resolvedId = isLeadingTarget
      ? jumpRequest.itemId
      : resolveShowcaseItemId(
          jumpRequest.itemId,
          scopedBaseItems.length > 0 ? scopedBaseItems : PLATFORM_SHOWCASE_ITEMS
        );
    setActiveItemId(resolvedId);
    setHoveredLane(null);
    setBannerLoadError(false);
    setMobileSheetOpen(false);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        const targetId = scrollTargetId || sectionId;
        const anchorEl = targetId
          ? document.getElementById(targetId)
          : showcaseTopRef.current;
        anchorEl?.scrollIntoView({ behavior: 'smooth' });
        scrollSidebarItemIntoView(resolvedId);
      });
    }
  }, [jumpRequest, leadingIds, scopedBaseItems, sectionId, scrollTargetId]);

  useEffect(() => {
    if (!mobileSheetOpen || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheetOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileSheetOpen]);

  const activeLeadingPanel = useMemo(
    () => leadingPanelItems.find((l) => l.id === activeItemId) || null,
    [leadingPanelItems, activeItemId]
  );

  const activeNavIndex = useMemo(() => {
    const idx = navOrderItems.findIndex((i) => i.id === activeItemId);
    return idx >= 0 ? idx : 0;
  }, [navOrderItems, activeItemId]);

  const prevNavItem =
    navOrderItems[
      (activeNavIndex - 1 + navOrderItems.length) % Math.max(1, navOrderItems.length)
    ] || navOrderItems[0];
  const nextNavItem =
    navOrderItems[(activeNavIndex + 1) % Math.max(1, navOrderItems.length)] ||
    navOrderItems[0];

  const activeBaseIndex = useMemo(() => {
    const idx = scopedBaseItems.findIndex((i) => i.id === activeItemId);
    return idx >= 0 ? idx : 0;
  }, [scopedBaseItems, activeItemId]);

  const activeItem =
    scopedBaseItems[activeBaseIndex] ||
    scopedBaseItems[0] ||
    PLATFORM_SHOWCASE_ITEMS[0];

  const activeTierGroup: MobileTierGroupKey | 'LEADING' = activeLeadingPanel
    ? 'LEADING'
    : getItemTierGroup(activeItem);

  const activeGroupItemsForSheet: Array<{
    id: string;
    menuLabel: string;
    menuIcon: ShowcaseIconKey;
  }> = useMemo(() => {
    if (isCombined) {
      if (activeTierGroup === 'CHART INTELLIGENCE') return groupedCollections.chartIntelligence;
      if (activeTierGroup === 'PERSONAL GUIDANCE') return groupedCollections.personalGuidance;
      if (activeTierGroup === 'PRACTITIONERS') return groupedCollections.practitioners;
      return groupedCollections.overviewItem ? [groupedCollections.overviewItem] : [];
    }
    if (isPersonalOnly) {
      return [
        ...(groupedCollections.overviewItem ? [groupedCollections.overviewItem] : []),
        ...leadingPanelItems,
        ...groupedCollections.personalGuidance,
      ];
    }
    return [
      ...(groupedCollections.overviewItem ? [groupedCollections.overviewItem] : []),
      ...groupedCollections.chartIntelligence,
    ];
  }, [
    isCombined,
    isPersonalOnly,
    activeTierGroup,
    leadingPanelItems,
    groupedCollections,
  ]);

  const customBannerSrc = SHOWCASE_BANNER_OVERRIDES[activeItem.id];
  const isPersonalOverview = isPersonalOnly && activeItem.id === 'overview';
  const isProfessionalOverview = isProfessionalOnly && activeItem.id === 'overview';
  const hasVisibleBannerPhoto = Boolean(
    customBannerSrc && !bannerLoadError && !isPersonalOverview
  );
  const isCompactTopBanner =
    activeItem.layout === 'capability_grid' ||
    activeItem.layout === 'temporal_split' ||
    activeItem.layout === 'software_comparison' ||
    activeItem.layout === 'reports_grid' ||
    activeItem.layout === 'mini_apps_directory';

  const groupedOverviewCards = useMemo(() => {
    if (!activeItem.overviewCards) return null;
    const chart: ShowcaseOverviewCard[] = [];
    const guidance: ShowcaseOverviewCard[] = [];
    const practitioners: ShowcaseOverviewCard[] = [];
    for (const card of activeItem.overviewCards) {
      if (excludeComparisonItems && COMPARISON_ITEM_IDS.has(card.targetItemId)) {
        continue;
      }
      const targetGroup = groupedCollections.groupById.get(card.targetItemId);
      if (targetGroup === 'CHART INTELLIGENCE') {
        if (!isPersonalOnly) chart.push(card);
      } else if (targetGroup === 'PERSONAL GUIDANCE') {
        if (!isProfessionalOnly) guidance.push(card);
      } else if (isCombined) {
        practitioners.push(card);
      }
    }
    return { chart, guidance, practitioners };
  }, [
    activeItem.overviewCards,
    groupedCollections.groupById,
    excludeComparisonItems,
    isPersonalOnly,
    isProfessionalOnly,
    isCombined,
  ]);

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

  const handleSelectItem = (rawId: string, opts?: { skipScrollTop?: boolean }) => {
    if (leadingIds.has(rawId)) {
      setActiveItemId(rawId);
      setHoveredLane(null);
      setBannerLoadError(false);
      setMobileSheetOpen(false);
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          if (!opts?.skipScrollTop) {
            resetShowcasePosition();
          }
          scrollSidebarItemIntoView(rawId);
        });
      }
      return;
    }

    const inScoped = scopedBaseItems.some((i) => i.id === rawId);
    if (!inScoped && onCrossModeJump) {
      onCrossModeJump(rawId);
      return;
    }

    const resolvedId = resolveShowcaseItemId(
      rawId,
      scopedBaseItems.length > 0 ? scopedBaseItems : PLATFORM_SHOWCASE_ITEMS
    );
    setActiveItemId(resolvedId);
    setHoveredLane(null);
    setBannerLoadError(false);
    setMobileSheetOpen(false);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        if (!opts?.skipScrollTop) {
          resetShowcasePosition();
        }
        scrollSidebarItemIntoView(resolvedId);
      });
    }
  };

  const handleSelectMobileTier = (tier: MobileTierGroupKey) => {
    if (tier === activeTierGroup) {
      if (tier === 'CHART INTELLIGENCE' || tier === 'PERSONAL GUIDANCE') {
        setMobileSheetOpen((prev) => !prev);
      }
      return;
    }
    if (tier === 'OVERVIEW') {
      handleSelectItem(groupedCollections.overviewItem?.id || 'overview');
    } else if (tier === 'CHART INTELLIGENCE') {
      handleSelectItem(groupedCollections.chartIntelligence[0]?.id || 'overview');
    } else if (tier === 'PERSONAL GUIDANCE') {
      handleSelectItem(groupedCollections.personalGuidance[0]?.id || 'overview');
    } else {
      handleSelectItem(groupedCollections.practitioners[0]?.id || 'professional_use');
    }
  };

  const handleStepItem = (direction: -1 | 1) => {
    if (navOrderItems.length === 0) return;
    const nextIndex =
      (activeNavIndex + direction + navOrderItems.length) % navOrderItems.length;
    handleSelectItem(navOrderItems[nextIndex].id);
  };

  const renderNavItemButton = (item: {
    id: string;
    menuLabel: string;
    menuIcon: ShowcaseIconKey;
  }) => {
    const isSelected = item.id === activeItemId;
    return (
      <button
        key={item.id}
        ref={(el) => {
          sidebarItemRefs.current[item.id] = el;
        }}
        type="button"
        aria-current={isSelected ? 'page' : undefined}
        onClick={() => handleSelectItem(item.id)}
        className={`w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[14px] font-bold leading-snug transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
          isSelected
            ? 'bg-[#C8B8A2] text-[#2F2923] ring-1 ring-[#3D3830]/10 shadow-[0_6px_16px_-12px_rgba(61,56,48,0.35)]'
            : 'text-[#3D3830] hover:bg-[#EAE3D7]/80 hover:text-[#3D3830]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {renderShowcaseIcon(
            item.menuIcon,
            `h-4 w-4 shrink-0 ${
              isSelected ? 'text-[#5A4834]' : 'text-[#8B7355]'
            }`
          )}
          <span className="truncate">{item.menuLabel}</span>
        </span>
        {isSelected && (
          <ChevronRight
            aria-hidden="true"
            className="h-4 w-4 text-[#5A4834] shrink-0"
          />
        )}
      </button>
    );
  };

  const renderSidebarButton = (item: ShowcaseMenuItem) =>
    renderNavItemButton(item);

  const renderInteractiveDemoSlot = () => {
    if (
      !activeItem.interactiveDemoKey ||
      activeItem.interactiveDemoKey === 'temporal_convergence_toggle'
    ) {
      return null;
    }
    return <ShowcaseInteractiveDemoSlot demoKey={activeItem.interactiveDemoKey} />;
  };

  const mobileTierButtons: Array<{
    key: MobileTierGroupKey;
    label: string;
  }> = [
    { key: 'OVERVIEW', label: 'Overview' },
    { key: 'CHART INTELLIGENCE', label: 'Chart' },
    { key: 'PERSONAL GUIDANCE', label: 'Guidance' },
    { key: 'PRACTITIONERS', label: 'Pro' },
  ];

  const activeGroupHeadingLabel = isPersonalOnly
    ? 'The Experience'
    : isProfessionalOnly
      ? 'The Intelligence'
      : activeTierGroup === 'CHART INTELLIGENCE'
        ? 'Chart Intelligence'
        : activeTierGroup === 'PERSONAL GUIDANCE'
          ? 'Personal Guidance'
          : activeTierGroup === 'PRACTITIONERS'
            ? 'Practitioners'
            : 'Overview';

  const activeDisplayLabel = activeLeadingPanel
    ? activeLeadingPanel.menuLabel
    : activeItem.menuLabel;
  const activeDisplayIcon = activeLeadingPanel
    ? activeLeadingPanel.menuIcon
    : activeItem.menuIcon;

  const WrapperTag: 'section' | 'div' = embeddedInContainer ? 'div' : 'section';

  return (
    <WrapperTag
      id={sectionId || undefined}
      aria-label={embeddedInContainer ? undefined : 'Explore the CosmicCouncil Platform'}
      className={
        embeddedInContainer
          ? 'min-w-0'
          : 'scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-14 sm:py-20'
      }
    >
      <div
        className={
          embeddedInContainer
            ? 'space-y-5'
            : 'mx-auto max-w-7xl px-4 sm:px-6 space-y-6 sm:space-y-8'
        }
      >
        {/* Section Heading */}
        {!hideSectionHeader && (
          <div className="mx-auto max-w-5xl text-center space-y-3 sm:space-y-4 pb-2 sm:pb-4">
            <p className="text-xs sm:text-[13px] font-semibold uppercase tracking-[0.18em] text-[#8B7355]">
              Chart Intelligence (Beta)
            </p>
            <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-[clamp(2.25rem,5vw,4rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#3D3830] text-balance">
              All Powered by the Most Advanced Birth Chart Analysis System
            </h2>
          </div>
        )}

        {/* Two-Column Interactive Workspace */}
        <div
          ref={showcaseTopRef}
          className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-[minmax(256px,23%)_minmax(0,1fr)] gap-5 lg:gap-7 items-start"
        >
          {/* Mobile Navigation (< lg) */}
          <div className="lg:hidden space-y-2.5 min-w-0">
            {/* Tier 1: Compact 4-Button Segmented Group Bar (combined mode only) */}
            {isCombined && (
              <div
                role="tablist"
                aria-label="Platform capability pillars"
                className="grid grid-cols-4 gap-1 rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3] p-1"
              >
                {mobileTierButtons.map((tier) => {
                  const isActive = tier.key === activeTierGroup;
                  return (
                    <button
                      key={tier.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectMobileTier(tier.key)}
                      className={`min-h-[40px] min-w-0 rounded-xl px-1.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                        isActive
                          ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm'
                          : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]/70'
                      }`}
                    >
                      <span className="truncate">{tier.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tier 2: Section Picker Trigger */}
            {(!isCombined ||
              activeTierGroup === 'CHART INTELLIGENCE' ||
              activeTierGroup === 'PERSONAL GUIDANCE') && (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={mobileSheetOpen}
                onClick={() => setMobileSheetOpen(true)}
                className="w-full min-h-[48px] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left shadow-[0_8px_20px_-16px_rgba(61,56,48,0.28)] active:scale-[0.995] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/85 border border-[#3D3830]/10 text-[#7A6245]">
                    {renderShowcaseIcon(activeDisplayIcon, 'h-3.5 w-3.5')}
                  </span>
                  <span className="text-[13px] font-semibold text-[#3D3830] truncate">
                    {activeDisplayLabel}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 text-[#8B7355] shrink-0 transition-transform duration-200 ${
                    mobileSheetOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
          </div>

          {/* Left Column (Desktop): Compact Scrollable Sticky Vertical Navigation */}
          <aside className="hidden lg:block lg:sticky lg:top-24 min-w-0">
            <nav
              ref={sidebarNavRef}
              aria-label="Platform capabilities navigation"
              className="lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto overscroll-contain no-scrollbar rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2 space-y-2 shadow-[0_12px_32px_-24px_rgba(61,56,48,0.22)]"
            >
              {/* Standalone Overview (all modes) */}
              {groupedCollections.overviewItem && (
                <div>{renderSidebarButton(groupedCollections.overviewItem)}</div>
              )}

              {/* Leading Custom Experience Items (Personal use mode) */}
              {leadingPanelItems.length > 0 && (
                <div className={groupedCollections.overviewItem ? 'pt-2 border-t border-[#3D3830]/10 space-y-1' : 'space-y-1'}>
                  <p className="px-3.5 pt-1 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B8275]">
                    {leadingGroupLabel}
                  </p>
                  {leadingPanelItems.map(renderNavItemButton)}
                </div>
              )}

              {/* Group 1: CHART INTELLIGENCE */}
              {groupedCollections.chartIntelligence.length > 0 && (
                <div className="pt-2 border-t border-[#3D3830]/10 space-y-1">
                  <p className="px-3.5 pt-1 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B8275]">
                    CHART INTELLIGENCE
                  </p>
                  {groupedCollections.chartIntelligence.map(renderSidebarButton)}
                </div>
              )}

              {/* Group 2: PERSONAL GUIDANCE */}
              {groupedCollections.personalGuidance.length > 0 && (
                <div
                  className={
                    leadingPanelItems.length > 0 ||
                    groupedCollections.chartIntelligence.length > 0 ||
                    groupedCollections.overviewItem
                      ? 'pt-2 border-t border-[#3D3830]/10 space-y-1'
                      : 'space-y-1'
                  }
                >
                  <p className="px-3.5 pt-1 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B8275]">
                    PERSONAL GUIDANCE
                  </p>
                  {groupedCollections.personalGuidance.map(renderSidebarButton)}
                </div>
              )}

              {/* Bottom Divider: PRACTITIONERS (Professional Use — combined mode) */}
              {isCombined && groupedCollections.practitioners.length > 0 && (
                <div className="pt-2 border-t border-[#3D3830]/10 space-y-1">
                  <p className="px-3.5 pt-1 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B8275]">
                    PRACTITIONERS
                  </p>
                  {groupedCollections.practitioners.map(renderSidebarButton)}
                </div>
              )}
            </nav>
          </aside>

          {/* Right Column: Active Showcase Viewport */}
          <div className="min-w-0 space-y-4">
            <div
              key={activeDisplayLabel + '-' + activeItemId}
              role="region"
              aria-label={activeDisplayLabel}
              className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden shadow-[0_18px_48px_-32px_rgba(61,56,48,0.22)] animate-cc-tab-panel"
            >
              {activeLeadingPanel ? (
                activeLeadingPanel.render()
              ) : isPersonalOverview && personalOverviewContent ? (
                personalOverviewContent
              ) : (
                <>
              {/* Slide Top Header Banner (Art Banner or Quiet Editorial Hairline Strip) */}
              <div
                className={`relative overflow-hidden border-b border-[#3D3830]/10 ${
                  hasVisibleBannerPhoto
                    ? 'bg-[#FDFBF7]'
                    : 'bg-gradient-to-br from-[#FDFBF7] via-[#F7F2E8] to-[#EFE8DA]/80'
                }`}
              >
                {/* Custom Banner Artwork when available */}
                {hasVisibleBannerPhoto && customBannerSrc && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                  >
                    <img
                      src={customBannerSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setBannerLoadError(true)}
                      className="h-full w-full object-cover object-right opacity-90 sm:opacity-100"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#FDFBF7] via-[#FDFBF7]/92 sm:via-[#FDFBF7]/78 md:via-[#FDFBF7]/45 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#FDFBF7]/65 via-transparent to-transparent sm:hidden" />
                  </div>
                )}

                {/* Quiet Typographic / Observatory Hairline Accent Strip Fallback */}
                {!hasVisibleBannerPhoto && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#B8965A]/75 via-[#B8965A]/25 to-transparent"
                    />
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 360 220"
                      fill="none"
                      className="pointer-events-none absolute -right-10 sm:right-2 top-1/2 -translate-y-1/2 h-[190px] sm:h-[225px] w-auto opacity-35"
                    >
                      <circle
                        cx="195"
                        cy="110"
                        r="98"
                        stroke="#B8965A"
                        strokeOpacity="0.5"
                        strokeWidth="0.9"
                      />
                      <circle
                        cx="195"
                        cy="110"
                        r="74"
                        stroke="#8B7355"
                        strokeOpacity="0.35"
                        strokeWidth="0.8"
                        strokeDasharray="3 5"
                      />
                      <line
                        x1="78"
                        y1="110"
                        x2="312"
                        y2="110"
                        stroke="#B8965A"
                        strokeOpacity="0.22"
                        strokeWidth="0.75"
                      />
                      <line
                        x1="195"
                        y1="4"
                        x2="195"
                        y2="216"
                        stroke="#B8965A"
                        strokeOpacity="0.22"
                        strokeWidth="0.75"
                      />
                      {VEDIC_RING_GLYPHS.map((glyph, idx) => {
                        const rad = ((idx * 30 - 90) * Math.PI) / 180;
                        const gx = 195 + Math.cos(rad) * 86;
                        const gy = 110 + Math.sin(rad) * 86;
                        return (
                          <text
                            key={`dial-${idx}`}
                            x={gx}
                            y={gy}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#7A6245"
                            fillOpacity="0.55"
                            fontSize="9"
                            className="font-mono"
                          >
                            {glyph}
                          </text>
                        );
                      })}
                    </svg>
                  </>
                )}

                {/* Left Foreground Typography */}
                <div
                  className={`relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4 ${
                    isCompactTopBanner
                      ? 'px-5 py-5 sm:px-7 sm:py-6 lg:px-8 lg:py-6'
                      : 'px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-9'
                  }`}
                >
                  <div
                    className={`space-y-2 ${
                      hasVisibleBannerPhoto
                        ? isCompactTopBanner
                          ? 'max-w-xl md:max-w-[54%] lg:max-w-[52%]'
                          : 'max-w-xl md:max-w-[54%] lg:max-w-[52%]'
                        : 'max-w-2xl'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                      {isPersonalOverview
                        ? 'PERSONAL GUIDANCE'
                        : activeItem.eyebrow.replace(/\s*·\s*\d+(?:\s+SECTIONS)?$/i, '')}
                    </p>

                    <h3
                      className={`font-cc-recoleta font-semibold tracking-[-0.016em] leading-[1.14] text-[#3D3830] text-balance ${
                        isCompactTopBanner
                          ? 'text-xl sm:text-2xl lg:text-[27px]'
                          : 'text-2xl sm:text-3xl lg:text-[32px]'
                      }`}
                    >
                      {isProfessionalOverview
                        ? 'The Most Advanced Birth Chart Analysis System'
                        : isPersonalOverview
                          ? 'Calm, Honest Clarity for the Questions That Actually Matter'
                          : activeItem.headline}
                    </h3>

                    {!isPersonalOverview && (isProfessionalOverview || activeItem.plainEnglishBridge) && (
                      <p className="font-cc-display italic text-[17px] sm:text-[18.5px] leading-[1.35] text-[#6E6254]">
                        {isProfessionalOverview
                          ? '20 analytical workspaces built atop classical Jyotish.'
                          : activeItem.plainEnglishBridge}
                      </p>
                    )}

                    <p
                      className={`text-[#5C5449] ${
                        isCompactTopBanner
                          ? 'text-[13px] sm:text-[13.5px] leading-[1.52]'
                          : 'text-sm sm:text-[15px] leading-[1.62]'
                      }`}
                    >
                      {isProfessionalOverview
                        ? 'Audit planetary capacity, 7D nodal intelligence, 4-axis authority, non-destructive modification ledgers, dispositor graphs, 16 divisional charts, 35–56 deliverability profiles, 24 sensitivity checks and a 19-row desktop software comparison.'
                        : isPersonalOverview
                          ? 'Translate deep multi-system Vedic and complementary chart analytics into calm, empathetic, practical perspective for career pivots, relationships, family crossroads and personal timing—without fear-mongering or superstition.'
                          : activeItem.subtitle}
                    </p>
                  </div>

                </div>
              </div>

              {/* Slide Body Area */}
              <div
                className={`min-w-0 ${
                  isCompactTopBanner
                    ? 'p-4 sm:p-6 lg:p-7'
                    : 'p-5 sm:p-8 lg:p-9'
                }`}
              >
                {/* 1. Layout: overview_grid */}
                {activeItem.layout === 'overview_grid' && (
                  <div className="space-y-8">
                    {/* Three Pillar Identity Story Cards (combined mode only) */}
                    {isCombined &&
                      activeItem.overviewPillars &&
                      activeItem.overviewPillars.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {activeItem.overviewPillars.map((pillar, idx) => {
                            const isPrimary = idx === 0;
                            return (
                              <button
                                key={pillar.id}
                                type="button"
                                onClick={() => handleSelectItem(pillar.targetItemId)}
                                className={`group text-left rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                                  isPrimary
                                    ? 'bg-gradient-to-br from-[#4F473D] to-[#3F3830] text-[#FAF7F2] hover:from-[#574E43] hover:to-[#463E35]'
                                    : 'border border-[#3D3830]/10 bg-[#FAF7F2] text-[#3D3830] hover:border-[#B8965A]/50 hover:bg-[#F5EFE4]'
                                }`}
                              >
                                <div className="space-y-2.5">
                                  <p
                                    className={`font-mono text-[10px] font-semibold uppercase tracking-[0.13em] ${
                                      isPrimary ? 'text-[#E0C082]' : 'text-[#8B7355]'
                                    }`}
                                  >
                                    {pillar.badge}
                                  </p>
                                  <h4
                                    className={`font-cc-display text-xl font-semibold tracking-[-0.02em] leading-snug ${
                                      isPrimary ? 'text-[#FAF7F2]' : 'text-[#3D3830]'
                                    }`}
                                  >
                                    {pillar.title}
                                  </h4>
                                  <p
                                    className={`text-xs font-medium leading-snug ${
                                      isPrimary ? 'text-[#EDE6DA]' : 'text-[#5C5449]'
                                    }`}
                                  >
                                    {pillar.tagline}
                                  </p>
                                  <p
                                    className={`text-[12px] leading-relaxed ${
                                      isPrimary
                                        ? 'text-[#E2DAD0]/95'
                                        : 'text-[#5C5449]/90'
                                    }`}
                                  >
                                    {pillar.description}
                                  </p>
                                </div>

                                <div
                                  className={`pt-3 border-t flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                                    isPrimary
                                      ? 'border-[#2E2822]/40 text-[#E0C082]'
                                      : 'border-[#3D3830]/10 text-[#7A6245]'
                                  }`}
                                >
                                  <span>{pillar.countLabel}</span>
                                  <ArrowRight
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                    {/* Grouped Quick-Jump Overview Cards (20 + 12 + 1) */}
                    {groupedOverviewCards && (
                      <div className="space-y-7">
                        {[
                          {
                            label: 'CHART INTELLIGENCE',
                            cards: groupedOverviewCards.chart,
                            gridClass:
                              'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3',
                          },
                          {
                            label: 'PERSONAL GUIDANCE',
                            cards: groupedOverviewCards.guidance,
                            gridClass:
                              'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3',
                          },
                          {
                            label: 'PRACTITIONERS',
                            cards: groupedOverviewCards.practitioners,
                            gridClass: 'grid-cols-1 gap-3',
                          },
                        ]
                          .filter((section) => section.cards.length > 0)
                          .map((section, sIdx) => (
                            <div
                              key={section.label}
                              className={
                                sIdx > 0
                                  ? 'pt-6 border-t border-[#3D3830]/10 space-y-3.5'
                                  : 'space-y-3.5'
                              }
                            >
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                                {section.label}
                              </p>

                              <div className={`grid ${section.gridClass}`}>
                                {section.cards.map((card) => (
                                  <button
                                    key={card.targetItemId}
                                    type="button"
                                    onClick={() =>
                                      handleSelectItem(card.targetItemId)
                                    }
                                    className="group min-w-0 text-left rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3 transition-all duration-200 hover:border-[#B8965A]/55 hover:bg-[#F5EFE4] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                                  >
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between gap-2.5">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/80 border border-[#3D3830]/10 text-[#7A6245] transition-colors group-hover:bg-[#4A433A] group-hover:text-[#FAF7F2]">
                                            {renderShowcaseIcon(
                                              card.icon,
                                              'h-4 w-4'
                                            )}
                                          </span>
                                          <h4 className="font-cc-display text-[15px] font-bold tracking-[-0.015em] text-[#3D3830] leading-snug truncate">
                                            {card.title}
                                          </h4>
                                        </div>
                                        <ArrowRight
                                          className="h-3.5 w-3.5 text-[#8B8275] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#3D3830]"
                                          aria-hidden="true"
                                        />
                                      </div>

                                      <p className="text-[12px] leading-[1.48] text-[#5C5449]">
                                        {card.description}
                                      </p>
                                    </div>

                                    <div className="pt-2.5 border-t border-[#3D3830]/8 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] font-medium text-[#7A6245]">
                                      <span>{card.keywords[0]}</span>
                                      <span
                                        aria-hidden="true"
                                        className="text-[#8B8275]/60"
                                      >
                                        ·
                                      </span>
                                      <span>{card.keywords[1]}</span>
                                      <span
                                        aria-hidden="true"
                                        className="text-[#8B8275]/60"
                                      >
                                        ·
                                      </span>
                                      <span>{card.keywords[2]}</span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Layout: capability_grid */}
                {activeItem.layout === 'capability_grid' && (
                  <div className="space-y-7">
                    {/* Optional Editorial Quoted Real-Life Questions (e.g. Life Understanding) */}
                    {activeItem.lifeQuestions &&
                      activeItem.lifeQuestions.length > 0 && (
                        <div className="space-y-3.5">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                            {activeItem.lifeQuestionsHeading ||
                              'QUESTIONS PEOPLE BRING'}
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {activeItem.lifeQuestions.map((lq) => (
                              <div
                                key={`${lq.category}-${lq.question}`}
                                className="rounded-2xl border border-[#B8965A]/25 bg-gradient-to-br from-[#F7F2E8]/80 to-[#FAF7F2] px-4 py-3.5 flex items-start gap-3"
                              >
                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7] border border-[#3D3830]/10 text-[#7A6245] mt-0.5">
                                  {renderShowcaseIcon(lq.icon, 'h-4 w-4')}
                                </span>
                                <div className="min-w-0 space-y-1">
                                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                                    {lq.category}
                                  </p>
                                  <p className="font-cc-display italic text-[16.5px] leading-[1.35] text-[#3D3830]">
                                    &ldquo;{lq.question}&rdquo;
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {renderInteractiveDemoSlot()}

                    <CapabilityCardsGrid
                      heading={activeItem.sectionHeading}
                      items={activeItem.capabilities}
                      columns={activeItem.capabilitiesColumns || 2}
                      withTopDivider={Boolean(
                        activeItem.lifeQuestions &&
                          activeItem.lifeQuestions.length > 0
                      )}
                    />
                  </div>
                )}

                {/* 3. Layout: temporal_split */}
                {activeItem.layout === 'temporal_split' && (
                  <div className="space-y-6">
                    {renderInteractiveDemoSlot()}

                    {activeItem.temporalCard && (() => {
                      const showConvergenceToggle =
                        activeItem.interactiveDemoKey ===
                        'temporal_convergence_toggle';
                      const isCoreMode =
                        showConvergenceToggle && temporalViewMode === 'core';
                      const convergenceRow = activeItem.temporalCard.rows.find(
                        (r) =>
                          r.bars.some((b) => b.tone === 'convergence') ||
                          r.label.toLowerCase().includes('convergence')
                      );
                      const coreWindows = convergenceRow?.bars || [];

                      return (
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-6 space-y-4">
                          {showConvergenceToggle && (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#3D3830]/10">
                              <div className="space-y-0.5">
                                <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#8B7355]">
                                  Interactive Demo · Multi-Clock Convergence
                                </p>
                                <p className="text-[11.5px] text-[#5C5449]">
                                  Toggle broad envelope seasons against tight intersection windows.
                                </p>
                              </div>
                              <div
                                role="tablist"
                                aria-label="Timing convergence mode"
                                className="inline-flex items-center rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3] p-1 gap-1 self-start sm:self-auto shrink-0"
                              >
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={!isCoreMode}
                                  onClick={() => setTemporalViewMode('envelope')}
                                  className={`min-h-[36px] rounded-lg px-2.5 sm:px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                                    !isCoreMode
                                      ? 'bg-[#3D3830] text-[#FAF7F2]'
                                      : 'text-[#5C5449] hover:text-[#3D3830]'
                                  }`}
                                >
                                  All / Envelope (∪)
                                </button>
                                <button
                                  type="button"
                                  role="tab"
                                  aria-selected={isCoreMode}
                                  onClick={() => setTemporalViewMode('core')}
                                  className={`min-h-[36px] rounded-lg px-2.5 sm:px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                                    isCoreMode
                                      ? 'bg-[#4A433A] text-[#E0C082]'
                                      : 'text-[#5C5449] hover:text-[#3D3830]'
                                  }`}
                                >
                                  Core Overlap (∩)
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-12 gap-2 sm:gap-3 items-center border-b border-[#3D3830]/10 pb-2.5">
                            <div className="col-span-5 sm:col-span-4 text-xs sm:text-[13px] font-semibold text-[#3D3830] truncate">
                              {activeItem.temporalCard.title}
                            </div>
                            <div className="col-span-7 sm:col-span-8 grid grid-cols-5 text-center font-mono text-[10px] sm:text-[11px] font-medium text-[#8B8275] tabular-nums">
                              {activeItem.temporalCard.years.map((yr) => (
                                <span key={yr}>{yr}</span>
                              ))}
                            </div>
                          </div>

                          <div className="relative space-y-3">
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 right-0 left-[41.666%] sm:left-[33.333%] grid grid-cols-5"
                            >
                              {activeItem.temporalCard.years.map((yr) => (
                                <div
                                  key={`grid-${yr}`}
                                  className="border-l border-dashed border-[#3D3830]/10 h-full"
                                />
                              ))}
                            </div>

                            {isCoreMode && coreWindows.length > 0 && (
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 right-0 left-[41.666%] sm:left-[33.333%]"
                              >
                                <svg
                                  viewBox="0 0 100 100"
                                  preserveAspectRatio="none"
                                  className="h-full w-full block"
                                >
                                  {coreWindows.map((win, wIdx) => (
                                    <rect
                                      key={`core-band-${wIdx}`}
                                      x={win.startPct}
                                      y="0"
                                      width={win.widthPct}
                                      height="100"
                                      fill="#B8965A"
                                      fillOpacity="0.16"
                                      stroke="#B8965A"
                                      strokeOpacity="0.55"
                                      strokeWidth="0.4"
                                    />
                                  ))}
                                </svg>
                              </div>
                            )}

                            {activeItem.temporalCard.rows.map((row) => {
                              const isHovered = hoveredLane === row.label;
                              const isConvergenceLane = row.bars.some(
                                (b) => b.tone === 'convergence'
                              );
                              return (
                                <div
                                  key={row.label}
                                  onMouseEnter={() => setHoveredLane(row.label)}
                                  onMouseLeave={() => setHoveredLane(null)}
                                  className={`relative grid grid-cols-12 gap-2 sm:gap-3 items-center py-1 rounded-lg transition-all duration-200 hover:bg-[#F1ECE3]/65 ${
                                    isCoreMode && isConvergenceLane
                                      ? 'bg-[#F5EBDC]/85 ring-1 ring-[#B8965A]/40 px-1.5 -mx-1.5'
                                      : ''
                                  }`}
                                >
                                  <div
                                    className={`col-span-5 sm:col-span-4 text-[11.5px] sm:text-xs font-medium pr-1 truncate transition-colors ${
                                      isCoreMode && !isConvergenceLane
                                        ? 'text-[#8B8275]'
                                        : 'text-[#3D3830] font-semibold'
                                    }`}
                                  >
                                    {row.label}
                                  </div>
                                  <div className="col-span-7 sm:col-span-8 relative h-4 rounded-full bg-[#EFE8DA]/90 overflow-hidden">
                                    {row.bars.map((bar, barIdx) => (
                                      <div
                                        key={`${row.label}-${barIdx}`}
                                        style={{
                                          left: `${bar.startPct}%`,
                                          width: `${bar.widthPct}%`,
                                        }}
                                        className={`absolute inset-y-0 rounded-full transition-all duration-200 ${getSwimlaneBarClass(
                                          bar.tone
                                        )} ${
                                          isCoreMode
                                            ? bar.tone === 'convergence'
                                              ? 'opacity-100 ring-2 ring-[#B8965A]'
                                              : 'opacity-30'
                                            : isHovered
                                              ? 'opacity-100'
                                              : 'opacity-90'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="pt-2 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8B8275]">
                            <span>
                              {hoveredLane
                                ? activeItem.temporalCard.rows.find(
                                    (r) => r.label === hoveredLane
                                  )?.detail
                                : isCoreMode
                                  ? 'Core Overlap (∩) isolates the tighter brass-shaded windows where Mahadasha, Antardasha, transit support and yoga activation concur simultaneously.'
                                  : activeItem.temporalCard.caption}
                            </span>
                            {showConvergenceToggle && (
                              <span className="font-mono text-[10px] text-[#7A6245] tabular-nums shrink-0">
                                {isCoreMode
                                  ? `${coreWindows.length} core windows highlighted`
                                  : 'All 5 clocks visible'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    <CapabilityCardsGrid
                      heading={activeItem.sectionHeading}
                      items={activeItem.capabilities}
                      columns={activeItem.capabilitiesColumns || 2}
                    />
                  </div>
                )}

                {/* 4. Layout: comparison_matrix (vs ChatGPT & Claude) */}
                {activeItem.layout === 'comparison_matrix' &&
                  activeItem.comparisonRows && (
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
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#4A433A] text-[#E0C082] mt-0.5">
                              <Sparkles
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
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
                              <div className="col-span-4 px-5 py-3.5 flex items-center gap-3 font-bold text-[#3D3830]">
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
                              <p className="font-bold text-[#3D3830] text-sm leading-snug">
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

                      {activeItem.comparisonFootnote && (
                        <p className="text-[11.5px] leading-relaxed text-[#8B8275] -mt-4">
                          {activeItem.comparisonFootnote}
                        </p>
                      )}

                      {/* Pipeline Comparison Visual */}
                      {activeItem.comparisonEcosystem && (
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 sm:p-7 space-y-6">
                          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                            <div className="xl:col-span-4 space-y-2.5">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                                {activeItem.comparisonEcosystem.eyebrow}
                              </p>
                              <h4 className="font-cc-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-[1.18] text-[#3D3830] text-balance">
                                {activeItem.comparisonEcosystem.headline}
                              </h4>
                              <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#5C5449]">
                                {activeItem.comparisonEcosystem.description}
                              </p>
                            </div>

                            <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                              <div className="md:col-span-4 rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3]/75 p-4 flex flex-col justify-between gap-4">
                                <div className="flex items-start gap-2.5">
                                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7] border border-[#3D3830]/10 text-[#5C5449]">
                                    <Cpu
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                  </span>
                                  <div>
                                    <p className="text-xs font-semibold text-[#3D3830]">
                                      {
                                        activeItem.comparisonEcosystem
                                          .genericAiTitle
                                      }
                                    </p>
                                    <p className="text-[11px] text-[#5C5449]">
                                      {
                                        activeItem.comparisonEcosystem
                                          .genericAiSubtitle
                                      }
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
                                          activeItem.comparisonEcosystem!
                                            .genericAiSteps.length -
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

                              <div className="md:col-span-8 rounded-2xl border border-[#B8965A]/35 bg-[#F5EBDC]/70 p-4 sm:p-5 flex flex-col justify-between gap-5">
                                <div className="flex items-center justify-center gap-2.5 text-center sm:text-left">
                                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4A433A] text-[#E0C082]">
                                    <Sparkles
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                  </span>
                                  <div>
                                    <p className="text-xs sm:text-sm font-semibold text-[#3D3830]">
                                      {
                                        activeItem.comparisonEcosystem
                                          .cosmicCouncilTitle
                                      }
                                    </p>
                                    <p className="text-[11px] text-[#7A6245]">
                                      {
                                        activeItem.comparisonEcosystem
                                          .cosmicCouncilSubtitle
                                      }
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

                      {/* Secondary Capabilities Below Pipeline */}
                      <CapabilityCardsGrid
                        heading={activeItem.secondaryCapabilitiesHeading}
                        items={activeItem.capabilities}
                        columns={activeItem.capabilitiesColumns || 2}
                        withTopDivider
                      />
                    </div>
                  )}

                {/* 5. Layout: software_comparison (vs Professional Software) */}
                {activeItem.layout === 'software_comparison' &&
                  activeItem.softwareComparison && (
                    <div className="space-y-8 min-w-0">
                      {/* 2-Column Product Philosophy Comparison */}
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                          {/* Calculation-Centric (Light Parchment) */}
                          <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                            <div className="pb-3.5 border-b border-[#3D3830]/10 space-y-1">
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#8B8275]">
                                {activeItem.softwareComparison.conventionalSubtitle}
                              </p>
                              <h4 className="font-cc-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#3D3830]">
                                {activeItem.softwareComparison.conventionalTitle}
                              </h4>
                            </div>
                            <ul className="space-y-2.5 text-[12.5px] leading-[1.52] text-[#5C5449]">
                              {activeItem.softwareComparison.conventionalPoints.map(
                                (point) => (
                                  <li key={point} className="flex items-start gap-2.5">
                                    <span
                                      aria-hidden="true"
                                      className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#8B8275]/75 shrink-0"
                                    />
                                    <span>{point}</span>
                                  </li>
                                )
                              )}
                            </ul>
                          </div>

                          {/* Intelligence-Centric (Warm Umber) */}
                          <div className="rounded-2xl bg-gradient-to-br from-[#4F473D] to-[#3F3830] p-5 sm:p-6 space-y-4 text-[#FAF7F2]">
                            <div className="pb-3.5 border-b border-[#2E2822]/40 space-y-1">
                              <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#E0C082]">
                                {activeItem.softwareComparison.cosmicSubtitle}
                              </p>
                              <h4 className="font-cc-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#FAF7F2]">
                                {activeItem.softwareComparison.cosmicTitle}
                              </h4>
                            </div>
                            <ul className="space-y-2.5 text-[12.5px] leading-[1.52] text-[#EDE6DA]">
                              {activeItem.softwareComparison.cosmicPoints.map(
                                (point) => (
                                  <li key={point} className="flex items-start gap-2.5">
                                    <Check
                                      aria-hidden="true"
                                      className="mt-0.5 h-4 w-4 text-[#E0C082] shrink-0"
                                    />
                                    <span>{point}</span>
                                  </li>
                                )
                              )}
                            </ul>
                          </div>
                        </div>

                        <p className="font-cc-display italic text-[16px] leading-snug text-[#6E6254] px-1">
                          {activeItem.softwareComparison.philosophyFootnote}
                        </p>
                      </div>

                      {/* 19-Row Researched Software Matrix (Contained Horizontal Scroll) */}
                      <div className="space-y-3 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                          <div className="space-y-1">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                              {activeItem.softwareComparison.matrixHeading}
                            </p>
                            <p className="text-[11.5px] leading-relaxed text-[#8B8275] max-w-3xl">
                              {activeItem.softwareComparison.matrixDisclaimer}
                            </p>
                          </div>
                          <span className="md:hidden inline-flex items-center gap-1 text-[11px] font-medium text-[#7A6245] shrink-0">
                            <span>Swipe to compare</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </span>
                        </div>

                        <div className="w-full max-w-full overflow-x-auto overscroll-x-contain rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] [scrollbar-width:thin] [scrollbar-color:#D6CEC2_transparent]">
                          <table className="min-w-[840px] w-full border-collapse text-left text-[11.5px] leading-[1.48]">
                            <thead>
                              <tr className="border-b border-[#3D3830]/12">
                                <th
                                  scope="col"
                                  className="md:sticky md:left-0 md:z-20 w-[195px] bg-[#EAE3D7] px-4 py-3.5 text-[10.5px] font-semibold uppercase tracking-[0.11em] text-[#5C5449] border-r border-[#3D3830]/12 align-bottom"
                                >
                                  Dimension
                                </th>
                                {activeItem.softwareComparison.columns.map(
                                  (col) => (
                                    <th
                                      key={col.key}
                                      scope="col"
                                      className={`px-3.5 py-3.5 align-bottom ${
                                        col.highlight
                                          ? 'bg-[#4A433A] text-[#FAF7F2] w-[185px]'
                                          : 'border-l border-[#3D3830]/10 bg-[#F1ECE3]/80 text-[#3D3830]'
                                      }`}
                                    >
                                      <p className="text-[12px] font-bold leading-snug">
                                        {col.label}
                                      </p>
                                      {col.sublabel && (
                                        <p
                                          className={`font-mono text-[10px] font-medium mt-0.5 tabular-nums ${
                                            col.highlight
                                              ? 'text-[#E0C082]'
                                              : 'text-[#8B8275]'
                                          }`}
                                        >
                                          {col.sublabel}
                                        </p>
                                      )}
                                    </th>
                                  )
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#3D3830]/8">
                              {activeItem.softwareComparison.rows.map(
                                (row, rIdx) => {
                                  const isAlt = rIdx % 2 === 1;
                                  return (
                                    <tr key={row.dimension}>
                                      <th
                                        scope="row"
                                        className={`md:sticky md:left-0 md:z-10 px-4 py-3 font-semibold text-[#3D3830] border-r border-[#3D3830]/10 align-top ${
                                          isAlt ? 'bg-[#F5F0E6]' : 'bg-[#FAF7F2]'
                                        }`}
                                      >
                                        {row.dimension}
                                      </th>
                                      {activeItem.softwareComparison!.columns.map(
                                        (col) => {
                                          const value = row[col.key];
                                          return (
                                            <td
                                              key={`${row.dimension}-${col.key}`}
                                              className={`px-3.5 py-3 align-top border-l border-[#3D3830]/8 ${
                                                col.highlight
                                                  ? isAlt
                                                    ? 'bg-[#F3E8D4]/85 text-[#3D3830] font-medium border-l-[#B8965A]/35'
                                                    : 'bg-[#F7EFE0]/85 text-[#3D3830] font-medium border-l-[#B8965A]/35'
                                                  : isAlt
                                                    ? 'bg-[#F5F0E6]/65 text-[#5C5449]'
                                                    : 'bg-[#FAF7F2] text-[#5C5449]'
                                              }`}
                                            >
                                              {value}
                                            </td>
                                          );
                                        }
                                      )}
                                    </tr>
                                  );
                                }
                              )}
                            </tbody>
                          </table>
                        </div>

                        <p className="text-[11px] leading-relaxed text-[#8B8275]">
                          {activeItem.softwareComparison.matrixSourcesNote}
                        </p>
                      </div>

                      {/* 10 Competitive Differentiation Cards */}
                      <CapabilityCardsGrid
                        heading={activeItem.sectionHeading}
                        items={activeItem.capabilities}
                        columns={activeItem.capabilitiesColumns || 2}
                        withTopDivider
                      />

                      {/* Calm Closing Value-Proposition Callout Card */}
                      <div className="rounded-2xl border border-[#B8965A]/35 bg-gradient-to-br from-[#F5ECDC]/85 to-[#FAF7F2] p-5 sm:p-7 space-y-2">
                        <h4 className="font-cc-display text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#3D3830] text-balance">
                          {activeItem.softwareComparison.closingHeadline}
                        </h4>
                        <p className="text-[13px] sm:text-sm leading-relaxed text-[#5C5449] max-w-4xl">
                          {activeItem.softwareComparison.closingCopy}
                        </p>
                      </div>
                    </div>
                  )}

                {/* 6. Layout: perspectives_grid */}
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

                                <h4 className="font-cc-display text-[18px] font-bold tracking-[-0.015em] text-[#3D3830] leading-snug">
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
                          <p className="font-cc-display text-sm sm:text-base font-semibold tracking-[-0.01em] text-[#3D3830]">
                            {activeItem.perspectiveClosingStatement}
                          </p>
                        </div>
                      )}

                      <CapabilityCardsGrid
                        heading={activeItem.secondaryCapabilitiesHeading}
                        items={activeItem.capabilities}
                        columns={activeItem.capabilitiesColumns || 2}
                        withTopDivider
                      />
                    </div>
                  )}

                {/* 7. Layout: ai_astrologers_masonry */}
                {activeItem.layout === 'ai_astrologers_masonry' && (
                  <div className="space-y-8">
                    <ShowcaseAiAstrologersMasonry />
                    <CapabilityCardsGrid
                      heading={activeItem.secondaryCapabilitiesHeading}
                      items={activeItem.capabilities}
                      columns={activeItem.capabilitiesColumns || 2}
                      withTopDivider
                    />
                  </div>
                )}

                {/* 8. Layout: daily_guidance_apps */}
                {activeItem.layout === 'daily_guidance_apps' && (
                  <div className="space-y-8">
                    <ShowcaseDailyGuidanceApps />
                    <CapabilityCardsGrid
                      heading={activeItem.secondaryCapabilitiesHeading}
                      items={activeItem.capabilities}
                      columns={activeItem.capabilitiesColumns || 2}
                      withTopDivider
                    />
                  </div>
                )}

                {/* 9. Layout: chat_demos (Personal Consultations) */}
                {activeItem.layout === 'chat_demos' && (
                  <div className="space-y-8">
                    <ShowcaseChatDemos />
                    <CapabilityCardsGrid
                      heading={activeItem.secondaryCapabilitiesHeading}
                      items={activeItem.capabilities}
                      columns={activeItem.capabilitiesColumns || 2}
                      withTopDivider
                    />
                  </div>
                )}

                {/* 10. Layout: reports_grid (Life Reports — 6 Multi-Pass PDF Dossiers) */}
                {activeItem.layout === 'reports_grid' && (
                  <div className="space-y-8">
                    {activeItem.reportDossiers &&
                      activeItem.reportDossiers.length > 0 && (
                        <div className="space-y-3.5">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                            {activeItem.sectionHeading || 'LIVE REPORT CATALOGUE'}
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {activeItem.reportDossiers.map((dossier) => (
                              <article
                                key={dossier.slug}
                                className="relative rounded-2xl border border-[#3D3830]/12 bg-gradient-to-br from-[#FAF7F2] to-[#F3ECE0]/65 p-5 flex flex-col justify-between gap-4 transition-colors duration-200 hover:border-[#B8965A]/55"
                              >
                                {/* Subtle tactile spine hairline */}
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-[#B8965A]/55"
                                />

                                <div className="space-y-3 pl-1">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAE3D7] border border-[#3D3830]/10 text-[#7A6245]">
                                      {renderShowcaseIcon(
                                        dossier.icon,
                                        'h-[18px] w-[18px]'
                                      )}
                                    </span>
                                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#8B7355] truncate">
                                      {dossier.focusLabel}
                                    </p>
                                  </div>

                                  <h4 className="font-cc-display text-[17px] font-bold tracking-[-0.015em] text-[#3D3830] leading-snug">
                                    {dossier.title}
                                  </h4>

                                  <p className="text-[12.5px] leading-[1.52] text-[#5C5449]">
                                    {dossier.subtitle}
                                  </p>
                                </div>

                                <div className="pl-1 pt-3 border-t border-[#3D3830]/10 flex items-center justify-between gap-2 text-[11px] text-[#7A6245]">
                                  <span className="inline-flex items-center gap-1.5 font-medium">
                                    <FileText
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Multi-pass PDF dossier</span>
                                  </span>
                                  <span className="font-mono text-[10px] text-[#8B8275]">
                                    Print ready
                                  </span>
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      )}

                    <CapabilityCardsGrid
                      heading={activeItem.secondaryCapabilitiesHeading}
                      items={activeItem.capabilities}
                      columns={activeItem.capabilitiesColumns || 2}
                      withTopDivider
                    />
                  </div>
                )}

                {/* 11. Layout: mini_apps_directory (Specialised Tools — 21 Live Mini-Apps) */}
                {activeItem.layout === 'mini_apps_directory' && (
                  <div className="space-y-8">
                    {activeItem.miniAppGroups &&
                      activeItem.miniAppGroups.length > 0 && (
                        <div className="space-y-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                            {activeItem.sectionHeading ||
                              'DIRECTORY OF LIVE MINI-APPS'}
                          </p>

                          <div className="space-y-4">
                            {activeItem.miniAppGroups.map((group) => (
                              <section
                                key={group.category}
                                className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-3"
                              >
                                <div className="pb-2.5 border-b border-[#3D3830]/10">
                                  <h4 className="font-cc-display text-base sm:text-[17px] font-bold tracking-[-0.015em] text-[#3D3830]">
                                    {group.category}
                                  </h4>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {group.apps.map((app) => (
                                    <div
                                      key={app.slug}
                                      className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3.5 py-2.5 space-y-0.5 transition-colors hover:border-[#B8965A]/45"
                                    >
                                      <p className="text-[13px] font-semibold text-[#3D3830] leading-snug">
                                        {app.title}
                                      </p>
                                      {app.note && (
                                        <p className="text-[11.5px] leading-[1.45] text-[#5C5449]">
                                          {app.note}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </section>
                            ))}
                          </div>
                        </div>
                      )}

                    <CapabilityCardsGrid
                      heading={activeItem.secondaryCapabilitiesHeading}
                      items={activeItem.capabilities}
                      columns={activeItem.capabilitiesColumns || 2}
                      withTopDivider
                    />
                  </div>
                )}
              </div>
                </>
              )}
            </div>

            {/* Sequential Previous / Next Section Controls with Adjacent Labels */}
            {prevNavItem && nextNavItem && (
              <div className="flex items-center justify-between gap-2 sm:gap-4 px-0.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleStepItem(-1)}
                  aria-label={`Previous section: ${prevNavItem.menuLabel}`}
                  className="min-w-0 flex-1 sm:flex-initial sm:max-w-[38%] min-h-[44px] inline-flex items-center gap-2 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 sm:px-3.5 py-2 text-left text-[#3D3830] hover:bg-[#EAE3D7]/80 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <ChevronLeft
                    className="h-4 w-4 text-[#8B7355] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-[9.5px] font-semibold uppercase tracking-[0.11em] text-[#8B8275] leading-none">
                      Previous
                    </span>
                    <span className="block text-xs font-semibold text-[#3D3830] truncate mt-0.5">
                      {prevNavItem.menuLabel}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleStepItem(1)}
                  aria-label={`Next section: ${nextNavItem.menuLabel}`}
                  className="min-w-0 flex-1 sm:flex-initial sm:max-w-[38%] min-h-[44px] inline-flex items-center justify-end gap-2 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 sm:px-3.5 py-2 text-right text-[#3D3830] hover:bg-[#EAE3D7]/80 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <span className="min-w-0">
                    <span className="block text-[9.5px] font-semibold uppercase tracking-[0.11em] text-[#8B8275] leading-none">
                      Next
                    </span>
                    <span className="block text-xs font-semibold text-[#3D3830] truncate mt-0.5">
                      {nextNavItem.menuLabel}
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-[#8B7355] shrink-0"
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Tier-2 Bottom Sheet Section Picker (< lg) */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-[#3D3830]/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Select ${activeGroupHeadingLabel} section`}
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[80dvh] rounded-t-3xl border-t border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Sheet Grabber & Frosted Header */}
            <div className="bg-[#EAE3D7]/75 backdrop-blur-md border-b border-[#3D3830]/12 px-5 pt-3 pb-3.5 space-y-2.5 shrink-0">
              <div
                aria-hidden="true"
                className="mx-auto h-1 w-10 rounded-full bg-[#3D3830]/20"
              />
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#8B7355]">
                    SELECT SECTION
                  </p>
                  <h3 className="font-cc-display text-lg font-semibold text-[#3D3830] leading-tight">
                    {activeGroupHeadingLabel}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Close section picker"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable Group Items */}
            <div className="overflow-y-auto overscroll-contain px-3 py-3 space-y-1 [scrollbar-width:thin] [scrollbar-color:#D6CEC2_transparent]">
              {activeGroupItemsForSheet.map((item) => {
                const isSelected = item.id === activeItemId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={() => handleSelectItem(item.id)}
                    className={`w-full min-h-[46px] flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                      isSelected
                        ? 'bg-[#C8B8A2] text-[#2F2923] ring-1 ring-[#3D3830]/10 shadow-[0_6px_16px_-12px_rgba(61,56,48,0.35)]'
                        : 'text-[#3D3830] hover:bg-[#EAE3D7]/70'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          isSelected
                            ? 'bg-[#B5A28A] text-[#2F2923]'
                            : 'bg-[#EAE3D7]/80 border border-[#3D3830]/10 text-[#7A6245]'
                        }`}
                      >
                        {renderShowcaseIcon(item.menuIcon, 'h-3.5 w-3.5')}
                      </span>
                      <span className="text-[13.5px] font-semibold truncate">
                        {item.menuLabel}
                      </span>
                    </span>
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="h-4 w-4 text-[#5A4834] shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </WrapperTag>
  );
};

export default PlatformShowcaseSection;
