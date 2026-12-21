import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Scale,
  User,
  X,
} from 'lucide-react';
import LifePortraitShowcaseSection from './LifePortraitShowcaseSection';
import { EditorialShowcasePanel } from './EditorialShowcaseSections';
import PlatformShowcaseSection, {
  renderShowcaseIcon,
  type ShowcaseLeadingPanelItem,
} from './PlatformShowcaseSection';
import type { ShowcaseIconKey } from './platformShowcaseData';

export type SegmentedShowcaseTab = 'personal' | 'professional' | 'comparison';

export type ComparisonSidebarId =
  | 'conventional'
  | 'human'
  | 'ai'
  | 'apps'
  | 'paid';

export interface ComparisonMetricItem {
  value: string;
  label: string;
}

export interface ComparisonRowItem {
  capability: string;
  conventional: string;
  cosmicCouncil: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

export interface ObjectionComparisonTabData {
  id: 'human' | 'ai' | 'apps' | 'paid';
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

interface ComparisonSidebarItem {
  id: ComparisonSidebarId;
  menuLabel: string;
  menuIcon: ShowcaseIconKey;
}

const COMPARISON_SIDEBAR_ITEMS: readonly ComparisonSidebarItem[] = [
  {
    id: 'conventional',
    menuLabel: 'Vs Conventional Astrology',
    menuIcon: 'scale',
  },
  {
    id: 'human',
    menuLabel: 'Vs Human Astrologers',
    menuIcon: 'users',
  },
  {
    id: 'ai',
    menuLabel: 'Vs ChatGPT & Claude',
    menuIcon: 'cpu',
  },
  {
    id: 'apps',
    menuLabel: 'Vs Astrology Apps',
    menuIcon: 'grid',
  },
  {
    id: 'paid',
    menuLabel: 'Vs Paid Consultations',
    menuIcon: 'wallet',
  },
];

export interface SegmentedPlatformShowcaseProps {
  activeTab: SegmentedShowcaseTab;
  onTabChange: (tab: SegmentedShowcaseTab) => void;
  activeComparisonId: ComparisonSidebarId;
  onComparisonIdChange: (id: ComparisonSidebarId) => void;
  comparisonMetrics: ReadonlyArray<ComparisonMetricItem>;
  comparisonRows: ReadonlyArray<ComparisonRowItem>;
  objectionTabs: ReadonlyArray<ObjectionComparisonTabData>;
  onJumpToCombinedShowcase: (itemId: string) => void;
  hideTopBorder?: boolean;
}

const TOP_TABS: ReadonlyArray<{
  id: SegmentedShowcaseTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'personal', label: 'Personal use', Icon: User },
  { id: 'professional', label: 'Professional use', Icon: Compass },
  { id: 'comparison', label: 'Comparison', Icon: Scale },
];

export const SegmentedPlatformShowcase: React.FC<
  SegmentedPlatformShowcaseProps
> = ({
  activeTab,
  onTabChange,
  activeComparisonId,
  onComparisonIdChange,
  comparisonMetrics,
  comparisonRows,
  objectionTabs,
  onJumpToCombinedShowcase,
  hideTopBorder = false,
}) => {
  const [comparisonSheetOpen, setComparisonSheetOpen] = useState(false);
  const comparisonTopRef = useRef<HTMLDivElement | null>(null);

  const personalLeadingItems = useMemo<ShowcaseLeadingPanelItem[]>(
    () => [
      {
        id: 'life_portrait',
        menuLabel: 'Life Portrait',
        menuIcon: 'sparkles',
        render: () => <LifePortraitShowcaseSection embedded />,
      },
      {
        id: 'time_tracker',
        menuLabel: 'Time tracker',
        menuIcon: 'clock',
        render: () => (
          <EditorialShowcasePanel sectionId="editorial-time-tracker" />
        ),
      },
      {
        id: 'strengths',
        menuLabel: 'Chart Breakdown',
        menuIcon: 'bar_chart',
        render: () => (
          <EditorialShowcasePanel sectionId="editorial-ancient-wisdom" />
        ),
      },
      {
        id: 'videos',
        menuLabel: 'Videos',
        menuIcon: 'eye',
        render: () => (
          <EditorialShowcasePanel sectionId="editorial-video-horoscope" />
        ),
      },
      {
        id: 'perspectives',
        menuLabel: 'Perspectives',
        menuIcon: 'globe',
        render: () => (
          <EditorialShowcasePanel sectionId="editorial-many-traditions" />
        ),
      },
    ],
    []
  );

  useEffect(() => {
    if (!comparisonSheetOpen || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setComparisonSheetOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [comparisonSheetOpen]);

  const activeComparisonIndex = Math.max(
    0,
    COMPARISON_SIDEBAR_ITEMS.findIndex((i) => i.id === activeComparisonId)
  );
  const activeComparisonNav =
    COMPARISON_SIDEBAR_ITEMS[activeComparisonIndex] ||
    COMPARISON_SIDEBAR_ITEMS[0];
  const prevComparisonNav =
    COMPARISON_SIDEBAR_ITEMS[
      (activeComparisonIndex - 1 + COMPARISON_SIDEBAR_ITEMS.length) %
        COMPARISON_SIDEBAR_ITEMS.length
    ];
  const nextComparisonNav =
    COMPARISON_SIDEBAR_ITEMS[
      (activeComparisonIndex + 1) % COMPARISON_SIDEBAR_ITEMS.length
    ];

  const activeObjectionTab =
    activeComparisonId === 'conventional'
      ? null
      : objectionTabs.find((t) => t.id === activeComparisonId) ||
        objectionTabs[0] ||
        null;

  const handleSelectComparisonItem = (id: ComparisonSidebarId) => {
    onComparisonIdChange(id);
    setComparisonSheetOpen(false);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        const node = comparisonTopRef.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const headerClearance = 96;
        if (rect.top < headerClearance - 8 || rect.top > window.innerHeight * 0.6) {
          const targetY = Math.max(0, window.scrollY + rect.top - headerClearance);
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
      });
    }
  };

  const handleStepComparison = (direction: -1 | 1) => {
    const nextIdx =
      (activeComparisonIndex + direction + COMPARISON_SIDEBAR_ITEMS.length) %
      COMPARISON_SIDEBAR_ITEMS.length;
    handleSelectComparisonItem(COMPARISON_SIDEBAR_ITEMS[nextIdx].id);
  };

  const handleCrossModeJump = (itemId: string) => {
    if (itemId === 'vs_chatgpt_claude') {
      onTabChange('comparison');
      onComparisonIdChange('ai');
      return;
    }
    if (itemId === 'vs_professional_software') {
      onTabChange('comparison');
      onComparisonIdChange('apps');
      return;
    }
    onJumpToCombinedShowcase(itemId);
  };

  return (
    <section
      id="segmented-showcase"
      aria-label="Explore CosmicCouncil by use case"
      className={
        hideTopBorder
          ? 'scroll-mt-24 bg-[#FAF7F2] pt-4 sm:pt-6 pb-12 sm:pb-16 lg:pb-20'
          : 'scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-12 sm:py-16 lg:py-20'
      }
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6 sm:space-y-8">
        {/* Three-Button Segmented Control Directly Below Hero */}
        <div className="flex flex-col items-center justify-center gap-3">
          <div
            role="tablist"
            aria-label="Choose view: Personal use, Professional use, or Comparison"
            className="grid w-full sm:w-auto sm:inline-grid grid-cols-3 items-stretch gap-1 rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3] p-1 sm:p-1.5 shadow-[0_10px_28px_-20px_rgba(61,56,48,0.28)]"
          >
            {TOP_TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onTabChange(id)}
                  className={`min-h-[48px] sm:min-h-[54px] min-w-0 inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 rounded-xl px-2 sm:px-7 py-2.5 sm:py-3 text-[12px] sm:text-[15.5px] md:text-base font-bold leading-tight transition-all duration-200 cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                    isActive
                      ? 'bg-[#4A433A] text-[#FAF7F2] shadow-[0_8px_20px_-10px_rgba(61,56,48,0.45)]'
                      : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]/80'
                  }`}
                >
                  <Icon
                    aria-hidden={true}
                    className={`h-4 w-4 sm:h-[18px] sm:w-[18px] shrink-0 ${
                      isActive ? 'text-[#E0C082]' : 'text-[#8B7355]'
                    }`}
                  />
                  <span className="truncate max-w-full">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Personal use (Life Portrait + Editorial Highlights + Personal Guidance) */}
        {activeTab === 'personal' && (
          <div role="tabpanel" aria-label="Personal use showcase">
            <PlatformShowcaseSection
              key="segmented-personal"
              mode="personal"
              embeddedInContainer
              hideSectionHeader
              excludeComparisonItems
              sectionId={null}
              leadingGroupLabel="DISCOVER YOURSELF"
              leadingPanelItems={personalLeadingItems}
              onCrossModeJump={handleCrossModeJump}
            />
          </div>
        )}

        {/* Tab 2: Professional use (Overview followed by Natal Architecture & Chart Intelligence) */}
        {activeTab === 'professional' && (
          <div role="tabpanel" aria-label="Professional use showcase">
            <PlatformShowcaseSection
              key="segmented-professional"
              mode="professional"
              embeddedInContainer
              hideSectionHeader
              excludeComparisonItems
              sectionId={null}
              onCrossModeJump={handleCrossModeJump}
            />
          </div>
        )}

        {/* Tab 3: Comparison (Identical Sidebar Layout with 5 Consolidated Items) */}
        {activeTab === 'comparison' && (
          <div role="tabpanel" aria-label="Comparison showcase">
            <div
              ref={comparisonTopRef}
              className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-[minmax(256px,23%)_minmax(0,1fr)] gap-5 lg:gap-7 items-start"
            >
              {/* Mobile Section Picker Trigger (< lg) */}
              <div className="lg:hidden min-w-0">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-expanded={comparisonSheetOpen}
                  onClick={() => setComparisonSheetOpen(true)}
                  className="w-full min-h-[48px] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left shadow-[0_8px_20px_-16px_rgba(61,56,48,0.28)] active:scale-[0.995] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7]/85 border border-[#3D3830]/10 text-[#7A6245]">
                      {renderShowcaseIcon(
                        activeComparisonNav.menuIcon,
                        'h-3.5 w-3.5'
                      )}
                    </span>
                    <span className="text-[13px] font-semibold text-[#3D3830] truncate">
                      {activeComparisonNav.menuLabel}
                    </span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 text-[#8B7355] shrink-0 transition-transform duration-200 ${
                      comparisonSheetOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Left Column (Desktop): Identical Sticky Vertical Sidebar */}
              <aside className="hidden lg:block lg:sticky lg:top-24 min-w-0">
                <nav
                  aria-label="Comparison navigation"
                  className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2 space-y-1 shadow-[0_12px_32px_-24px_rgba(61,56,48,0.22)]"
                >
                  <p className="px-3.5 pt-1 pb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B8275]">
                    COMPARISON
                  </p>
                  {COMPARISON_SIDEBAR_ITEMS.map((item) => {
                    const isSelected = item.id === activeComparisonId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isSelected ? 'page' : undefined}
                        onClick={() => handleSelectComparisonItem(item.id)}
                        className={`w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[14px] font-bold leading-snug transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                          isSelected
                            ? 'bg-[#4A433A] text-[#FAF7F2]'
                            : 'text-[#3D3830] hover:bg-[#EAE3D7]/80 hover:text-[#3D3830]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {renderShowcaseIcon(
                            item.menuIcon,
                            `h-4 w-4 shrink-0 ${
                              isSelected ? 'text-[#E0C082]' : 'text-[#8B7355]'
                            }`
                          )}
                          <span className="truncate">{item.menuLabel}</span>
                        </span>
                        {isSelected && (
                          <ChevronRight
                            aria-hidden="true"
                            className="h-4 w-4 text-[#E0C082] shrink-0"
                          />
                        )}
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* Right Column: Active Comparison Viewport */}
              <div className="min-w-0 space-y-4">
                <div
                  key={activeComparisonId}
                  role="region"
                  aria-label={activeComparisonNav.menuLabel}
                  className="rounded-3xl border border-[#3D3830]/15 bg-gradient-to-br from-[#25221E] via-[#2A2621] to-[#2F2B26] text-[#F4EFE6] p-5 sm:p-7 lg:p-8 shadow-[0_24px_56px_-30px_rgba(37,34,30,0.45)] space-y-6 sm:space-y-7 animate-cc-tab-panel"
                >
                  {activeComparisonId === 'conventional' ? (
                    <>
                      <div className="max-w-3xl space-y-4">
                        <div className="h-px w-12 bg-[#B8965A]" aria-hidden="true" />
                        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#B8965A]">
                          THE COSMICCOUNCIL ADVANTAGE
                        </p>
                        <h2
                          className="font-cc-recoleta text-[clamp(1.85rem,3vw,2.65rem)] font-semibold tracking-[-0.015em] leading-[1.1] text-[#F4EFE6]"
                          style={{ textWrap: 'balance' }}
                        >
                          What happens when astrology is no longer limited by human capacity?
                        </h2>
                        <div className="space-y-3 text-sm sm:text-[15px] leading-[1.68] text-[#D2CBC0]">
                          <p>
                            A birth chart contains hundreds of interconnected indicators. Examining every planetary placement, combination, cancellation, divisional chart and timing sequence within a conventional consultation is an enormous undertaking.
                          </p>
                          <p>
                            CosmicCouncil brings together dedicated astrological calculations, multiple analytical techniques and AI reasoning to explore your chart with a breadth and depth that would otherwise require considerable time and effort.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                          {comparisonMetrics.map((metric) => (
                            <div
                              key={metric.label}
                              className="rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3.5 space-y-1"
                            >
                              <p className="font-mono text-2xl font-medium text-[#C9A769] tabular-nums">
                                {metric.value}
                              </p>
                              <p className="text-xs text-[#D2CBC0]">{metric.label}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-[#1B1815]/60 p-3.5 sm:p-5">
                        {/* Desktop Table */}
                        <div className="hidden md:block space-y-1.5">
                          <div className="grid grid-cols-12 gap-4 px-3.5 py-3 rounded-xl bg-white/[0.05] items-center">
                            <div className="col-span-3 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#9D9589]">
                              CAPABILITY
                            </div>
                            <div className="col-span-4 text-xs font-semibold text-[#F4EFE6]">
                              Conventional astrology
                            </div>
                            <div className="col-span-5 text-xs font-semibold text-[#C9A769]">
                              CosmicCouncil
                            </div>
                          </div>

                          <div className="space-y-1">
                            {comparisonRows.map((row, idx) => {
                              const TopicIcon = row.icon;
                              return (
                                <div
                                  key={row.capability}
                                  className={`grid grid-cols-12 gap-4 px-3.5 py-3.5 rounded-xl items-start transition-colors duration-200 hover:bg-white/[0.045] ${
                                    idx % 2 === 1 ? 'bg-white/[0.02]' : ''
                                  }`}
                                >
                                  <div className="col-span-3 flex items-center gap-2.5 text-[13px] font-medium text-[#F4EFE6] leading-snug">
                                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#B8965A]/15 border border-[#B8965A]/25 text-[#D6B77D]">
                                      <TopicIcon className="h-3.5 w-3.5" aria-hidden={true} />
                                    </span>
                                    <span>{row.capability}</span>
                                  </div>
                                  <div className="col-span-4 flex items-start gap-2 text-[13px] text-[#B8B0A4] leading-relaxed pt-0.5">
                                    <AlertCircle
                                      className="h-3.5 w-3.5 shrink-0 text-[#D48C70] mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{row.conventional}</span>
                                  </div>
                                  <div className="col-span-5 flex items-start gap-2 text-[13px] text-[#F4EFE6] leading-relaxed pt-0.5">
                                    <Check
                                      className="h-3.5 w-3.5 shrink-0 text-[#C9A769] mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{row.cosmicCouncil}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Mobile Stacked Cards */}
                        <div className="md:hidden space-y-3">
                          {comparisonRows.map((row) => {
                            const TopicIcon = row.icon;
                            return (
                              <div
                                key={row.capability}
                                className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2.5"
                              >
                                <div className="flex items-center gap-2.5">
                                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#B8965A]/15 border border-[#B8965A]/25 text-[#D6B77D]">
                                    <TopicIcon className="h-3.5 w-3.5" aria-hidden={true} />
                                  </span>
                                  <p className="text-sm font-semibold text-[#F4EFE6]">
                                    {row.capability}
                                  </p>
                                </div>
                                <div className="space-y-2">
                                  <div className="flex items-start gap-2 text-xs text-[#B8B0A4] leading-relaxed">
                                    <AlertCircle
                                      className="h-3.5 w-3.5 shrink-0 text-[#D48C70] mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      <span className="font-medium text-[#D2CBC0]">
                                        Conventional astrology:{' '}
                                      </span>
                                      {row.conventional}
                                    </span>
                                  </div>
                                  <div className="flex items-start gap-2 rounded-lg bg-[#B8965A]/[0.1] p-2.5 text-xs text-[#F4EFE6] leading-relaxed">
                                    <Check
                                      className="h-3.5 w-3.5 shrink-0 text-[#C9A769] mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      <span className="font-medium text-[#C9A769]">
                                        CosmicCouncil:{' '}
                                      </span>
                                      {row.cosmicCouncil}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:p-6 space-y-2">
                        <h3
                          className="font-cc-recoleta text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-[#F4EFE6] leading-snug"
                          style={{ textWrap: 'balance' }}
                        >
                          More indicators considered. More perspectives explored. More room for questions.
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed text-[#9D9589]">
                          Greater analytical coverage does not guarantee predictive accuracy. Astrology remains an interpretive practice, and no system can predict life&apos;s outcomes with certainty.
                        </p>
                      </div>
                    </>
                  ) : activeObjectionTab ? (
                    <>
                      <div className="max-w-3xl space-y-2.5">
                        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#B8965A]">
                          WHY CHOOSE COSMICCOUNCIL
                        </p>
                        <h2
                          className="font-cc-recoleta text-[clamp(1.75rem,2.8vw,2.45rem)] font-semibold tracking-[-0.015em] leading-[1.12] text-[#F4EFE6]"
                          style={{ textWrap: 'balance' }}
                        >
                          {activeObjectionTab.heading}
                        </h2>
                        <p className="text-sm sm:text-[15px] leading-[1.68] text-[#D2CBC0]">
                          {activeObjectionTab.intro}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-[#1B1815]/60 p-3.5 sm:p-5">
                        {/* Desktop Table */}
                        <div className="hidden md:block space-y-1.5">
                          <div className="grid grid-cols-12 gap-4 px-3.5 py-3 rounded-xl bg-white/[0.05] items-center">
                            <div className="col-span-4 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#9D9589]">
                              CAPABILITY
                            </div>
                            <div className="col-span-4 text-xs font-semibold text-[#F4EFE6]">
                              {activeObjectionTab.competitorColumnLabel}
                            </div>
                            <div className="col-span-4 text-xs font-semibold text-[#C9A769]">
                              CosmicCouncil
                            </div>
                          </div>

                          <div className="space-y-1">
                            {activeObjectionTab.rows.map((row, idx) => (
                              <div
                                key={row.capability}
                                className={`grid grid-cols-12 gap-4 px-3.5 py-3.5 rounded-xl items-center transition-colors duration-200 hover:bg-white/[0.045] ${
                                  idx % 2 === 1 ? 'bg-white/[0.02]' : ''
                                }`}
                              >
                                <div className="col-span-4 text-[13px] font-medium text-[#F4EFE6]">
                                  {row.capability}
                                </div>
                                <div className="col-span-4 flex items-start gap-2 text-[13px] text-[#B8B0A4] leading-relaxed">
                                  <AlertCircle
                                    className="h-3.5 w-3.5 shrink-0 text-[#D48C70] mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>{row.competitor}</span>
                                </div>
                                <div className="col-span-4 flex items-start gap-2 text-[13px] text-[#F4EFE6] leading-relaxed">
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0 text-[#C9A769] mt-0.5"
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
                          {activeObjectionTab.rows.map((row) => (
                            <div
                              key={row.capability}
                              className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2"
                            >
                              <p className="text-sm font-semibold text-[#F4EFE6]">
                                {row.capability}
                              </p>
                              <div className="space-y-2">
                                <div className="flex items-start gap-2 text-xs text-[#B8B0A4] leading-relaxed">
                                  <AlertCircle
                                    className="h-3.5 w-3.5 shrink-0 text-[#D48C70] mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    <span className="font-medium text-[#D2CBC0]">
                                      {activeObjectionTab.competitorColumnLabel}:{' '}
                                    </span>
                                    {row.competitor}
                                  </span>
                                </div>
                                <div className="flex items-start gap-2 rounded-lg bg-[#B8965A]/[0.1] p-2.5 text-xs text-[#F4EFE6] leading-relaxed">
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0 text-[#C9A769] mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    <span className="font-medium text-[#C9A769]">
                                      CosmicCouncil:{' '}
                                    </span>
                                    {row.cosmicCouncil}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {activeObjectionTab.id === 'ai' && (
                        <div className="pt-4 border-t border-white/10 space-y-4">
                          <p className="text-sm sm:text-base text-[#D2CBC0]">
                            What makes the difference is the astrological architecture behind it.
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                            {/* General-purpose AI column */}
                            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 flex flex-col">
                              <h4 className="text-base font-semibold text-[#F4EFE6] mb-3.5">
                                General-purpose AI
                              </h4>

                              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-center text-sm font-medium text-[#E8E2D9]">
                                User&apos;s question
                              </div>

                              <div className="py-2 pl-1">
                                <ArrowDown
                                  className="h-3.5 w-3.5 text-[#9D9589]"
                                  aria-hidden="true"
                                />
                              </div>

                              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-6 flex flex-col items-center justify-center text-center gap-1.5">
                                <Brain
                                  className="h-6 w-6 text-[#D2CBC0] mb-1"
                                  aria-hidden="true"
                                />
                                <p className="text-sm font-medium text-[#F4EFE6]">
                                  Language model
                                </p>
                                <p className="text-xs text-[#A7A095]">
                                  Available data &amp; tools
                                </p>
                              </div>

                              <div className="py-2 pl-1">
                                <ArrowDown
                                  className="h-3.5 w-3.5 text-[#9D9589]"
                                  aria-hidden="true"
                                />
                              </div>

                              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-center text-sm font-medium text-[#E8E2D9]">
                                Generated interpretation
                              </div>
                            </div>

                            {/* CosmicCouncil column */}
                            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 flex flex-col">
                              <h4 className="text-base font-semibold text-[#C9A769] mb-3.5">
                                CosmicCouncil
                              </h4>

                              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-center text-sm font-medium text-[#F4EFE6]">
                                User&apos;s question
                              </div>

                              <div className="py-1.5 pl-1">
                                <ArrowDown
                                  className="h-3.5 w-3.5 text-[#9D9589]"
                                  aria-hidden="true"
                                />
                              </div>

                              <div className="space-y-2">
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
                                    className="rounded-xl border border-[#B8965A]/35 bg-[#2B2926]/90 px-3.5 py-2 text-center text-xs sm:text-[13px] font-medium text-[#F4EFE6]"
                                  >
                                    {layer}
                                  </div>
                                ))}
                              </div>

                              <div className="py-1.5 pl-1">
                                <ArrowDown
                                  className="h-3.5 w-3.5 text-[#9D9589]"
                                  aria-hidden="true"
                                />
                              </div>

                              <div className="rounded-xl bg-[#D6BF91] px-4 py-3 text-center text-sm font-semibold text-[#1F2229]">
                                Contextual chart interpretation
                              </div>
                            </div>
                          </div>

                          <p className="text-xs leading-relaxed text-[#9D9589]">
                            Conceptual architecture comparison. General-purpose AI can also use external astrological tools when configured to do so.
                          </p>
                        </div>
                      )}

                      {activeObjectionTab.deepComparisonJump && (
                        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              onJumpToCombinedShowcase(
                                activeObjectionTab.deepComparisonJump!.itemId
                              )
                            }
                            className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#C9A769] hover:text-[#E2C890] transition-colors cursor-pointer"
                          >
                            <span className="underline decoration-[#C9A769]/45 underline-offset-4 group-hover:decoration-[#E2C890]">
                              {activeObjectionTab.deepComparisonJump.label}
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

                      <p className="text-xs leading-relaxed text-[#9D9589]">
                        Capabilities vary between practitioners, applications and AI configurations. Greater analytical coverage does not establish greater predictive accuracy.
                      </p>
                    </>
                  ) : null}
                </div>

                {/* Identical Previous / Next Footer */}
                <div className="flex items-center justify-between gap-2 sm:gap-4 px-0.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleStepComparison(-1)}
                    aria-label={`Previous section: ${prevComparisonNav.menuLabel}`}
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
                        {prevComparisonNav.menuLabel}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStepComparison(1)}
                    aria-label={`Next section: ${nextComparisonNav.menuLabel}`}
                    className="min-w-0 flex-1 sm:flex-initial sm:max-w-[38%] min-h-[44px] inline-flex items-center justify-end gap-2 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 sm:px-3.5 py-2 text-right text-[#3D3830] hover:bg-[#EAE3D7]/80 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                  >
                    <span className="min-w-0">
                      <span className="block text-[9.5px] font-semibold uppercase tracking-[0.11em] text-[#8B8275] leading-none">
                        Next
                      </span>
                      <span className="block text-xs font-semibold text-[#3D3830] truncate mt-0.5">
                        {nextComparisonNav.menuLabel}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-[#8B7355] shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Comparison Bottom Sheet (< lg) */}
      {comparisonSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-[#3D3830]/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Select comparison section"
          onClick={() => setComparisonSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[80dvh] rounded-t-3xl border-t border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="bg-[#EAE3D7]/75 backdrop-blur-md border-b border-[#3D3830]/12 px-5 pt-3 pb-3.5 space-y-2.5 shrink-0">
              <div
                aria-hidden="true"
                className="mx-auto h-1 w-10 rounded-full bg-[#3D3830]/20"
              />
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#8B7355]">
                    SELECT COMPARISON
                  </p>
                  <h3 className="font-cc-display text-lg font-semibold text-[#3D3830] leading-tight">
                    Comparison
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setComparisonSheetOpen(false)}
                  aria-label="Close comparison picker"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-contain px-3 py-3 space-y-1">
              {COMPARISON_SIDEBAR_ITEMS.map((item) => {
                const isSelected = item.id === activeComparisonId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isSelected ? 'page' : undefined}
                    onClick={() => handleSelectComparisonItem(item.id)}
                    className={`w-full min-h-[46px] flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                      isSelected
                        ? 'bg-[#4A433A] text-[#FAF7F2]'
                        : 'text-[#3D3830] hover:bg-[#EAE3D7]/70'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          isSelected
                            ? 'bg-[#3B342C] text-[#E0C082]'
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
                        className="h-4 w-4 text-[#B8965A] shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default SegmentedPlatformShowcase;
