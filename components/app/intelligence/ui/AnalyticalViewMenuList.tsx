import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  ChevronRight,
  Clock,
  Compass,
  CornerDownRight,
  FlaskConical,
  GitBranch,
  Grid2X2,
  Home,
  Layers,
  LayoutGrid,
  Network,
  Orbit,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import {
  getPillarLabel,
  getPillarSubtitle,
  getViewLabel,
  getViewPlainEnglish,
  getViewTitle,
  INTELLIGENCE_PILLARS,
  type ChartIntelligenceCategoryId,
  type ChartIntelligenceViewId,
  type IntelligencePillarDef,
} from '../intelligenceTypes';
import type { VedicTabId } from '../../ChartViewer';

export const KundliDiamondNavIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    className={className}
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="1.5" />
    <path d="M3 3L21 21M21 3L3 21M12 3L21 12L12 21L3 12Z" />
  </svg>
);

export const CATEGORY_ICONS: Record<
  ChartIntelligenceCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  'birth-chart': KundliDiamondNavIcon,
  overview: Compass,
  foundations: Sun,
  planets: Orbit,
  houses: Home,
  'yogas-doshas': Sparkles,
  structure: Network,
  divisional: Layers,
  potential: Activity,
  domains: LayoutGrid,
  timing: Clock,
  reliability: ShieldCheck,
  tools: Wrench,
  laboratory: FlaskConical,
  // Backward-compatible legacy category icons
  ascendant: Sun,
  'signs-nakshatras': Grid2X2,
  yogas: Sparkles,
  doshas: ShieldAlert,
  relational: Network,
  structural: GitBranch,
  functional: Activity,
  evidence: ShieldCheck,
  workspace: Wrench,
};

const BIRTH_CHART_SUB_TABS: ReadonlyArray<{
  vedicTab: VedicTabId;
  label: string;
  aliases: readonly string[];
}> = [
  { vedicTab: 'chart', label: 'D1 & D9', aliases: ['d1', 'd9', 'kundli', 'lagna', 'navamsa', 'chart'] },
  { vedicTab: 'overview', label: 'Overview', aliases: ['overview', 'panchang', 'avakhada', 'astronomical', 'dna'] },
  { vedicTab: 'vargas', label: 'Divisional Charts', aliases: ['divisional', 'vargas', 'shodashvarga', 'd1-d60', 'd10'] },
  { vedicTab: 'planets', label: 'Planets', aliases: ['planets', 'graha', 'conditions', 'avastha'] },
  { vedicTab: 'dasha', label: 'Dashas', aliases: ['dasha', 'dashas', 'vimshottari', 'mahadasha', 'antardasha'] },
  { vedicTab: 'kp', label: 'KP', aliases: ['kp', 'cusps', 'sub-lord', 'significators', 'ruling planets'] },
  { vedicTab: 'jaimini', label: 'Jaimini', aliases: ['jaimini', 'karakamsha', 'arudha', 'chara dasha', 'argala'] },
  { vedicTab: 'shadbala', label: 'Shadbala', aliases: ['shadbala', 'bhavabala', 'strength', 'rupas', 'virupas'] },
  { vedicTab: 'lalkitab', label: 'Lal kitab', aliases: ['lal kitab', 'lal', 'varshaphal', 'pakka ghar', 'karmic'] },
];

export interface AnalyticalViewMenuSelectionOptions {
  vedicTab?: VedicTabId;
}

export interface AnalyticalViewMenuListProps {
  activePillarId?: ChartIntelligenceCategoryId;
  activeViewId?: ChartIntelligenceViewId;
  activeVedicTab?: VedicTabId;
  isLabMode: boolean;
  onSelectView: (
    pillarId: ChartIntelligenceCategoryId,
    viewId: ChartIntelligenceViewId,
    options?: AnalyticalViewMenuSelectionOptions
  ) => void;
  isOpen: boolean;
}

export const AnalyticalViewMenuList: React.FC<AnalyticalViewMenuListProps> = ({
  activePillarId,
  activeViewId,
  activeVedicTab,
  isLabMode,
  onSelectView,
  isOpen,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => ({
    [activePillarId || 'overview']: true,
  }));
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Reset search and expand ONLY the active module (defaulting to 'overview') when opened.
  // Focus search input automatically ONLY on fine-pointer (mouse/trackpad) devices
  // so touch/mobile users never get an unwanted virtual keyboard covering the menu list.
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      return;
    }
    setExpandedModules({ [activePillarId || 'overview']: true });

    const isFinePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    const raf = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, activePillarId]);

  const visiblePillars = useMemo(
    () => INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || isLabMode),
    [isLabMode]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPillars = useMemo(() => {
    if (!normalizedQuery) return visiblePillars;
    const results: IntelligencePillarDef[] = [];
    for (const pillar of visiblePillars) {
      const catCandidates = [
        pillar.label,
        pillar.labLabel,
        pillar.subtitle,
        pillar.labSubtitle,
        getPillarLabel(pillar, isLabMode),
        getPillarSubtitle(pillar, isLabMode),
      ]
        .filter(Boolean)
        .map((s) => String(s).toLowerCase());

      const catMatch = catCandidates.some((s) => s.includes(normalizedQuery));

      const matchedViews = pillar.views.filter((v) => {
        const viewCandidates = [
          v.label,
          v.labLabel,
          v.title,
          v.labTitle,
          v.plainEnglish,
          v.labPlainEnglish,
          getViewLabel(v, isLabMode),
          getViewTitle(v, isLabMode),
          getViewPlainEnglish(v, isLabMode),
          ...v.jyotishAliases,
        ]
          .filter(Boolean)
          .map((s) => String(s).toLowerCase());
        return viewCandidates.some((s) => s.includes(normalizedQuery));
      });

      const matchedBirthChartSubTabs =
        pillar.id === 'birth-chart' &&
        BIRTH_CHART_SUB_TABS.some(
          (tab) =>
            tab.label.toLowerCase().includes(normalizedQuery) ||
            tab.aliases.some((alias) => alias.includes(normalizedQuery))
        );

      if (catMatch || matchedViews.length > 0 || matchedBirthChartSubTabs) {
        results.push({
          ...pillar,
          views: matchedViews.length > 0 ? matchedViews : pillar.views,
        });
      }
    }
    return results;
  }, [normalizedQuery, visiblePillars, isLabMode]);

  const toggleModule = (pillarId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [pillarId]: !prev[pillarId],
    }));
  };

  return (
    <>
      <div className="sticky top-0 z-10 border-b border-[#DED6C8] bg-[#EBE5DA] p-3">
        <label className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#716B60]" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search modules, Shadbala, D9, Career, Mahadasha..."
            aria-label="Search analytical modules and views"
            className="w-full rounded-xl border border-[#DED6C8] bg-[#FDFBF7] py-2 pl-9 pr-9 text-xs font-medium text-[#302E29] placeholder:text-[#716B60]/75 focus:border-[#A68B5E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              data-popover-keep-open
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 inline-flex h-5 w-5 items-center justify-center rounded-md font-semibold text-[#716B60] hover:text-[#302E29] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
      </div>

      <div className="p-2 space-y-1.5">
        {filteredPillars.length === 0 ? (
          <div className="p-8 text-center text-xs font-medium text-[#716B60]">
            No matching analytical views found.
          </div>
        ) : (
          filteredPillars.map((pillar) => {
            const Icon = CATEGORY_ICONS[pillar.id] || Compass;
            const isLab = Boolean(pillar.adminOnly);
            const moduleLabel = getPillarLabel(pillar, isLabMode);
            const moduleSubtitle = getPillarSubtitle(pillar, isLabMode);
            const isSearching = normalizedQuery.length > 0;
            const isModuleActive = Boolean(activePillarId && pillar.id === activePillarId);
            const isExpanded = isSearching || Boolean(expandedModules[pillar.id]);

            const isDomainsCollapsed = !isSearching && pillar.id === 'domains';
            const activeDomainExplorerTarget: ChartIntelligenceViewId =
              activePillarId === 'domains' &&
              activeViewId &&
              activeViewId !== 'life-domain-overview'
                ? activeViewId
                : 'wealth-matrix';

            type MenuRow = {
              key: string;
              viewId: ChartIntelligenceViewId;
              label: string;
              isActive: boolean;
              vedicTab?: VedicTabId;
            };

            let menuRows: MenuRow[];
            if (pillar.id === 'birth-chart') {
              const birthChartViewId = pillar.views[0]?.id || 'birth-chart-full';
              const matchingSubTabs = isSearching
                ? BIRTH_CHART_SUB_TABS.filter(
                    (tab) =>
                      tab.label.toLowerCase().includes(normalizedQuery) ||
                      tab.aliases.some((alias) => alias.includes(normalizedQuery))
                  )
                : BIRTH_CHART_SUB_TABS;
              const tabsToShow = matchingSubTabs.length > 0 ? matchingSubTabs : BIRTH_CHART_SUB_TABS;
              const resolvedActiveTab: VedicTabId = activeVedicTab || 'chart';
              menuRows = tabsToShow.map((tab) => ({
                key: `birth-chart-${tab.vedicTab}`,
                viewId: birthChartViewId,
                label: tab.label,
                vedicTab: tab.vedicTab,
                isActive:
                  activeViewId === birthChartViewId &&
                  (!activePillarId || activePillarId === 'birth-chart') &&
                  resolvedActiveTab === tab.vedicTab,
              }));
            } else if (isDomainsCollapsed) {
              menuRows = [
                {
                  key: 'life-domain-overview',
                  viewId: 'life-domain-overview',
                  label: 'All Life Domains',
                  isActive:
                    activeViewId === 'life-domain-overview' &&
                    (!activePillarId || activePillarId === 'domains'),
                },
                {
                  key: 'domain-explorer',
                  viewId: activeDomainExplorerTarget,
                  label: 'Domain Explorer',
                  isActive:
                    Boolean(activeViewId && activeViewId !== 'life-domain-overview') &&
                    (!activePillarId || activePillarId === 'domains'),
                },
              ];
            } else {
              menuRows = pillar.views.map((view) => ({
                key: view.id,
                viewId: view.id,
                label: getViewLabel(view, isLabMode),
                isActive:
                  view.id === activeViewId &&
                  (!activePillarId || pillar.id === activePillarId),
              }));
            }

            const primaryViewId =
              pillar.id === 'birth-chart'
                ? pillar.views[0]?.id || 'birth-chart-full'
                : menuRows[0]?.viewId || pillar.views[0]?.id || 'chart-intelligence-overview';

            return (
              <div
                key={pillar.id}
                data-module-group={pillar.id}
                className={`rounded-2xl border transition-colors ${
                  isModuleActive
                    ? isLab
                      ? 'border-[#5D3A58]/25 bg-[#F6EEF4]/45'
                      : 'border-[#B8965A]/30 bg-[#F4EFE6]/70'
                    : 'border-transparent bg-transparent'
                }`}
              >
                <div className="flex items-stretch gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectView(
                        pillar.id,
                        primaryViewId,
                        pillar.id === 'birth-chart' ? { vedicTab: 'chart' } : undefined
                      )
                    }
                    className={`flex-1 min-w-0 min-h-[42px] flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                      isExpanded || isModuleActive
                        ? isLab
                          ? 'text-[#5D3A58] hover:bg-[#EBE5DA]/60'
                          : 'text-[#3D3830] hover:bg-[#EBE5DA]/60'
                        : 'text-[#5C5449] hover:bg-[#EBE5DA]/60 hover:text-[#3D3830]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isLab ? 'text-[#7B4B75]' : 'text-[#B8965A]'
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold tracking-tight truncate">
                        {moduleLabel}
                      </span>
                      <span className="block text-[10px] font-medium text-[#8B8275] truncate">
                        {moduleSubtitle}
                      </span>
                    </span>
                  </button>

                  {!isSearching && (
                    <button
                      type="button"
                      data-popover-keep-open
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? `Collapse ${moduleLabel} views`
                          : `Expand ${moduleLabel} views`
                      }
                      onClick={() => toggleModule(pillar.id)}
                      className="shrink-0 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#8B8275] hover:bg-[#EBE5DA]/60 hover:text-[#3D3830] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                    >
                      <ChevronRight
                        className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                          isExpanded ? 'rotate-90 text-[#3D3830]' : 'rotate-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>

                <div
                  aria-hidden={!isExpanded}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    isExpanded
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="overflow-hidden min-h-0">
                    <div
                      className={`grid grid-cols-1 gap-1 pl-6 pr-2 pb-2 pt-0.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                        isExpanded ? 'translate-y-0' : '-translate-y-1.5'
                      }`}
                    >
                      {menuRows.map((row) => (
                        <button
                          key={row.key}
                          type="button"
                          tabIndex={isExpanded ? 0 : -1}
                          onClick={() =>
                            onSelectView(
                              pillar.id,
                              row.viewId,
                              row.vedicTab ? { vedicTab: row.vedicTab } : undefined
                            )
                          }
                          className={`w-full min-h-[40px] text-left rounded-xl px-2.5 py-2 text-xs flex items-center justify-between gap-2 transition-[background-color,color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                            row.isActive
                              ? isLab
                                ? 'bg-[#5D3A58] text-[#FAF7F2] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                                : 'bg-[#25221E] text-[#F4EFE6] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                              : isLab
                              ? 'text-[#5D3A58] font-semibold hover:bg-[#F6EEF4]'
                              : 'text-[#3D3830] font-semibold hover:bg-[#EBE5DA]/80'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0 flex-1">
                            <CornerDownRight
                              className={`h-3.5 w-3.5 shrink-0 ${
                                row.isActive
                                  ? isLab
                                    ? 'text-[#FAF7F2]/90'
                                    : 'text-[#B8965A]'
                                  : isLab
                                  ? 'text-[#7B4B75]/80'
                                  : 'text-[#B8965A]'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="truncate">{row.label}</span>
                          </span>
                          {row.isActive && (
                            <Check className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
};

export default AnalyticalViewMenuList;
