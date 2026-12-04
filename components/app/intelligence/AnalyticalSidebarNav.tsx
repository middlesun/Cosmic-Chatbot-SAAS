import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  FlaskConical,
  GitBranch,
  Grid2X2,
  Home,
  Layers,
  LayoutGrid,
  Network,
  Orbit,
  PanelLeft,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { useAppShell } from '../AppLayout';
import Tooltip from '../Tooltip';
import {
  INTELLIGENCE_PILLARS,
  type ChartIntelligenceCategoryId,
  type ChartIntelligenceViewId,
  type IntelligencePillarDef,
  type IntelligenceViewDef,
} from './intelligenceTypes';

const CATEGORY_ICONS: Record<
  ChartIntelligenceCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  overview: Compass,
  ascendant: Sun,
  planets: Orbit,
  houses: Home,
  'signs-nakshatras': Grid2X2,
  yogas: Sparkles,
  doshas: ShieldAlert,
  relational: Network,
  structural: GitBranch,
  divisional: Layers,
  functional: Activity,
  domains: LayoutGrid,
  timing: Clock,
  evidence: ShieldCheck,
  workspace: Wrench,
  laboratory: FlaskConical,
};

const RAIL_STORAGE_KEY = 'cc_intel_subrail_collapsed';
const EXPANDED_CATEGORIES_KEY = 'cc_ci_expanded_categories_v1';
const DEFAULT_EXPANDED_CATEGORIES: readonly ChartIntelligenceCategoryId[] = [
  'overview',
  'ascendant',
  'planets',
  'houses',
  'domains',
  'timing',
];

export interface AnalyticalSidebarNavProps {
  activePillarId: ChartIntelligenceCategoryId;
  activeViewId: ChartIntelligenceViewId;
  isLabMode: boolean;
  showMobileDrawer: boolean;
  onCloseMobileDrawer: () => void;
  onNavigate: (pillarId: ChartIntelligenceCategoryId, viewId: ChartIntelligenceViewId) => void;
}

interface FilteredCategory {
  pillar: IntelligencePillarDef;
  views: IntelligenceViewDef[];
  categoryMatched: boolean;
}

function readStoredExpanded(): Set<string> {
  try {
    const raw = localStorage.getItem(EXPANDED_CATEGORIES_KEY);
    if (!raw) return new Set(DEFAULT_EXPANDED_CATEGORIES);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.map((item) => String(item)));
    }
  } catch {
    // ignore storage errors
  }
  return new Set(DEFAULT_EXPANDED_CATEGORIES);
}

const AnalyticalSidebarNav: React.FC<AnalyticalSidebarNavProps> = ({
  activePillarId,
  activeViewId,
  isLabMode,
  showMobileDrawer,
  onCloseMobileDrawer,
  onNavigate,
}) => {
  const { openMobileNav } = useAppShell();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(RAIL_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() =>
    readStoredExpanded()
  );

  const [searchQuery, setSearchQuery] = useState<string>('');

  // Keep active category expanded whenever route changes
  useEffect(() => {
    setExpandedCategories((prev) => {
      if (prev.has(activePillarId)) return prev;
      const next = new Set(prev);
      next.add(activePillarId);
      try {
        localStorage.setItem(EXPANDED_CATEGORIES_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [activePillarId]);

  // Close mobile drawer with Escape key
  useEffect(() => {
    if (!showMobileDrawer) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobileDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showMobileDrawer, onCloseMobileDrawer]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(RAIL_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleCategory = (categoryId: ChartIntelligenceCategoryId) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      try {
        localStorage.setItem(EXPANDED_CATEGORIES_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const visiblePillars = useMemo(
    () => INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || isLabMode),
    [isLabMode]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo<FilteredCategory[]>(() => {
    if (!normalizedQuery) {
      return visiblePillars.map((pillar) => ({
        pillar,
        views: pillar.views,
        categoryMatched: false,
      }));
    }

    const results: FilteredCategory[] = [];
    for (const pillar of visiblePillars) {
      const categoryMatched =
        pillar.label.toLowerCase().includes(normalizedQuery) ||
        pillar.subtitle.toLowerCase().includes(normalizedQuery);

      const matchedViews = pillar.views.filter((view) => {
        if (view.label.toLowerCase().includes(normalizedQuery)) return true;
        if (view.title.toLowerCase().includes(normalizedQuery)) return true;
        if (view.plainEnglish.toLowerCase().includes(normalizedQuery)) return true;
        return view.jyotishAliases.some((alias) =>
          alias.toLowerCase().includes(normalizedQuery)
        );
      });

      if (categoryMatched && matchedViews.length === 0) {
        results.push({ pillar, views: pillar.views, categoryMatched: true });
      } else if (matchedViews.length > 0) {
        results.push({ pillar, views: matchedViews, categoryMatched });
      }
    }
    return results;
  }, [normalizedQuery, visiblePillars]);

  const handleSelectDestination = (
    pillarId: ChartIntelligenceCategoryId,
    viewId: ChartIntelligenceViewId,
    closeDrawer = false
  ) => {
    onNavigate(pillarId, viewId);
    if (closeDrawer) {
      onCloseMobileDrawer();
    }
  };

  const renderTreeList = (isMobileContext: boolean) => (
    <div className="flex flex-1 min-h-0 flex-col">
      {/* Sticky Search Input */}
      <div className="sticky top-0 z-10 border-b border-[#DED6C8] bg-[#EBE5DA] px-3 py-2.5">
        <label className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#716B60]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find analytical tools..."
            aria-label="Find analytical tools"
            className="w-full rounded-xl border border-[#DED6C8] bg-[#FDFBF7] py-2 pl-8 pr-8 text-[12.5px] text-[#302E29] placeholder:text-[#716B60]/75 focus:border-[#A68B5E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded-md text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
      </div>

      {/* Scrollable 16-Category Analytical Tree */}
      <nav
        aria-label="Chart Intelligence Categories"
        className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2.5 space-y-1"
      >
        {filteredCategories.length === 0 ? (
          <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7]/70 px-3 py-4 text-center space-y-1">
            <p className="text-xs font-medium text-[#302E29]">No matching tools</p>
            <p className="text-[11px] text-[#716B60]">
              Try a Jyotish term (Lagna, Shadbala, D9, Mahadasha) or clear search.
            </p>
          </div>
        ) : (
          filteredCategories.map(({ pillar, views }) => {
            const Icon = CATEGORY_ICONS[pillar.id] || Compass;
            const isLabCategory = Boolean(pillar.adminOnly);
            const isActiveCategory = pillar.id === activePillarId;
            const isExpanded =
              Boolean(normalizedQuery) || expandedCategories.has(pillar.id);

            return (
              <div key={pillar.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleCategory(pillar.id)}
                  aria-expanded={isExpanded}
                  className={`group flex w-full items-center justify-between gap-2 rounded-xl px-2.5 ${
                    isMobileContext ? 'min-h-[44px]' : 'py-1.5'
                  } text-left transition-colors cursor-pointer ${
                    isActiveCategory
                      ? isLabCategory
                        ? 'text-[#5D3A58] bg-[#F6EEF4]/85'
                        : 'text-[#302E29] bg-[#E5D8C1]/65'
                      : isLabCategory
                      ? 'text-[#5D3A58] hover:bg-[#F6EEF4]/50'
                      : 'text-[#302E29] hover:bg-[#E2D9C9]/55'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isLabCategory
                          ? 'text-[#5D3A58]'
                          : isActiveCategory
                          ? 'text-[#B8965A]'
                          : 'text-[#716B60] group-hover:text-[#302E29]'
                      }`}
                    />
                    <span className="truncate text-[12.5px] font-bold tracking-[-0.01em] text-[#302E29]">
                      {pillar.label}
                    </span>
                  </span>

                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#716B60] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isExpanded ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </button>

                <div
                  aria-hidden={!isExpanded}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isExpanded
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div
                      className={`ml-2.5 border-l border-[#DED6C8] pl-2 py-0.5 space-y-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isExpanded ? 'translate-y-0' : '-translate-y-1.5'
                      }`}
                    >
                      {views.map((view) => {
                        const isActive = isActiveCategory && view.id === activeViewId;
                        return (
                          <Tooltip
                            key={view.id}
                            content={isExpanded && !isMobileContext ? view.plainEnglish : null}
                            placement="right"
                            align="left"
                            maxWidthClassName="max-w-[260px]"
                            className="w-full"
                          >
                            <button
                              type="button"
                              tabIndex={isExpanded ? 0 : -1}
                              onClick={() =>
                                handleSelectDestination(pillar.id, view.id, isMobileContext)
                              }
                              aria-current={isActive ? 'page' : undefined}
                              className={`relative flex w-full items-center justify-between gap-2 rounded-lg px-2.5 ${
                                isMobileContext ? 'min-h-[44px]' : 'py-1.5'
                              } text-left text-[13px] leading-snug transition-colors duration-150 cursor-pointer ${
                                isActive
                                  ? isLabCategory
                                    ? 'bg-[#5D3A58] font-semibold text-[#FAF7F2]'
                                    : 'bg-[#1F2229] font-semibold text-[#F4EFE6]'
                                  : isLabCategory
                                  ? 'font-medium text-[#5D3A58]/85 hover:bg-[#F6EEF4]'
                                  : 'font-medium text-[#5C5449] hover:bg-[#E2D9C9]/70 hover:text-[#302E29]'
                              }`}
                            >
                              {isActive && !isLabCategory && (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-0.5 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#B8965A]"
                                />
                              )}
                              <span className={`truncate ${isActive && !isLabCategory ? 'pl-1.5' : 'pl-0.5'}`}>
                                {view.label}
                              </span>
                            </button>
                          </Tooltip>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile (<768px): Slide-Over Analytical Drawer */}
      {showMobileDrawer && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            aria-hidden="true"
            onClick={onCloseMobileDrawer}
            className="fixed inset-0 bg-[#1F2229]/35 backdrop-blur-[1px]"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Analytical Navigation"
            className="relative z-10 flex h-full w-[86vw] max-w-[320px] flex-col border-r border-[#DED6C8] bg-[#EBE5DA] text-[#302E29] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#DED6C8] px-3.5 py-3">
              <div className="min-w-0">
                <p className="font-['Cormorant_Garamond',serif] text-lg font-medium text-[#302E29] leading-none">
                  Cosmic Council
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#716B60]">
                  Chart Intelligence
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobileDrawer();
                    openMobileNav();
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 text-[11.5px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                >
                  <PanelLeft className="h-3.5 w-3.5 text-[#716B60]" />
                  <span>App Menu</span>
                </button>
                <button
                  type="button"
                  onClick={onCloseMobileDrawer}
                  aria-label="Close analytical navigation"
                  className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl text-[#716B60] hover:bg-[#E2D9C9] hover:text-[#302E29] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {renderTreeList(true)}
          </aside>
        </div>
      )}

      {/* Desktop (>=768px): Fixed-height, independently scrollable 16-category sidebar */}
      <aside
        aria-label="Chart Intelligence Navigation"
        className={`hidden md:flex h-full min-h-0 shrink-0 flex-col border-r border-[#DED6C8] bg-[#EBE5DA] text-[#302E29] transition-all duration-200 ${
          collapsed ? 'w-[56px]' : 'w-[272px]'
        }`}
      >
        <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-[#DED6C8] px-3">
          {!collapsed && (
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#716B60]">
              Intelligence Atlas
            </span>
          )}
          <Tooltip
            content={collapsed ? 'Expand analytical sidebar' : 'Collapse analytical sidebar'}
            placement="right"
            className="ml-auto"
          >
            <button
              type="button"
              onClick={toggleCollapse}
              aria-label={collapsed ? 'Expand analytical sidebar' : 'Collapse analytical sidebar'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#716B60] hover:bg-[#E2D9C9] hover:text-[#302E29] transition-colors cursor-pointer"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </Tooltip>
        </div>

        {collapsed ? (
          <nav className="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-1">
            {visiblePillars.map((pillar) => {
              const Icon = CATEGORY_ICONS[pillar.id] || Compass;
              const isPillarActive = pillar.id === activePillarId;
              const isLabPillar = Boolean(pillar.adminOnly);
              const firstView = pillar.views[0];
              return (
                <Tooltip
                  key={pillar.id}
                  content={`${pillar.label} — ${pillar.subtitle}`}
                  placement="right"
                  align="left"
                  maxWidthClassName="max-w-[250px]"
                  className="w-full"
                >
                  <button
                    type="button"
                    aria-label={`${pillar.label} — ${pillar.subtitle}`}
                    onClick={() => firstView && handleSelectDestination(pillar.id, firstView.id)}
                    className={`flex h-9 w-full items-center justify-center rounded-xl transition-colors cursor-pointer ${
                      isPillarActive
                        ? isLabPillar
                          ? 'bg-[#5D3A58] text-[#FAF7F2]'
                          : 'bg-[#E9DDC7] text-[#302E29] border border-[#A68B5E]/40'
                        : isLabPillar
                        ? 'text-[#5D3A58] hover:bg-[#F6EEF4]'
                        : 'text-[#716B60] hover:bg-[#E2D9C9] hover:text-[#302E29]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                </Tooltip>
              );
            })}
          </nav>
        ) : (
          renderTreeList(false)
        )}
      </aside>
    </>
  );
};

export default AnalyticalSidebarNav;
