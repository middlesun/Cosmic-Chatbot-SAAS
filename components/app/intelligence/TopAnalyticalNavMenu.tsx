import React, { useMemo, useState } from 'react';
import {
  Compass,
  Search,
  ChevronDown,
  X,
  Sun,
  Orbit,
  Home,
  Grid2X2,
  Sparkles,
  ShieldAlert,
  Network,
  GitBranch,
  Layers,
  Activity,
  LayoutGrid,
  Clock,
  ShieldCheck,
  Wrench,
  FlaskConical,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import { FloatingPopover } from './ui/FloatingPopover';
import {
  INTELLIGENCE_PILLARS,
  type ChartIntelligenceCategoryId,
  type ChartIntelligenceViewId,
  type IntelligencePillarDef,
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

export interface TopAnalyticalNavMenuProps {
  activePillarId: ChartIntelligenceCategoryId;
  activeViewId: ChartIntelligenceViewId;
  isLabMode: boolean;
  onNavigate: (pillarId: ChartIntelligenceCategoryId, viewId: ChartIntelligenceViewId) => void;
}

export const TopAnalyticalNavMenu: React.FC<TopAnalyticalNavMenuProps> = ({
  activePillarId,
  activeViewId,
  isLabMode,
  onNavigate,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const visiblePillars = useMemo(
    () => INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || isLabMode),
    [isLabMode]
  );

  const activePillar =
    visiblePillars.find((p) => p.id === activePillarId) || visiblePillars[0];
  const activeView =
    activePillar?.views.find((v) => v.id === activeViewId) || activePillar?.views[0];

  const ActiveIcon = CATEGORY_ICONS[activePillar?.id || 'overview'] || Compass;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPillars = useMemo(() => {
    if (!normalizedQuery) return visiblePillars;
    const results: IntelligencePillarDef[] = [];
    for (const pillar of visiblePillars) {
      const catMatch =
        pillar.label.toLowerCase().includes(normalizedQuery) ||
        pillar.subtitle.toLowerCase().includes(normalizedQuery);
      const matchedViews = pillar.views.filter(
        (v) =>
          v.label.toLowerCase().includes(normalizedQuery) ||
          v.title.toLowerCase().includes(normalizedQuery) ||
          v.plainEnglish.toLowerCase().includes(normalizedQuery) ||
          v.jyotishAliases.some((a) => a.toLowerCase().includes(normalizedQuery))
      );
      if (catMatch || matchedViews.length > 0) {
        results.push({
          ...pillar,
          views: matchedViews.length > 0 ? matchedViews : pillar.views,
        });
      }
    }
    return results;
  }, [normalizedQuery, visiblePillars]);

  const triggerButton = (
    <Tooltip content="Switch analytical view or search Jyotish terms" placement="bottom">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Analytical views navigation menu"
        className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-2 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-semibold text-[#302E29] hover:border-[#A68B5E] transition-[border-color,box-shadow] duration-150 cursor-pointer whitespace-nowrap shadow-xs active:scale-[0.985]"
      >
        <ActiveIcon className="h-4 w-4 text-[#B8965A] shrink-0" />
        <span className="truncate max-w-[180px] sm:max-w-[240px]">
          {activePillar?.label} / {activeView?.label || 'Select View'}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-[#716B60] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
    </Tooltip>
  );

  return (
    <FloatingPopover
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      trigger={triggerButton}
      align="left"
      width="w-[min(92vw,360px)] sm:w-[400px]"
      autoCloseOnSelect={false}
    >
      <div className="sticky top-0 z-10 border-b border-[#DED6C8] bg-[#EBE5DA] p-3">
        <label className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#716B60]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search views, Shadbala, D9, Mahadasha..."
            aria-label="Search analytical views"
            className="w-full rounded-xl border border-[#DED6C8] bg-[#FDFBF7] py-2 pl-9 pr-9 text-xs text-[#302E29] placeholder:text-[#716B60]/75 focus:border-[#A68B5E] focus:outline-none"
            autoFocus
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 inline-flex h-5 w-5 items-center justify-center rounded-md text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>
      </div>

      <div className="max-h-[68vh] overflow-y-auto p-2 space-y-3">
        {filteredPillars.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#716B60]">
            No matching analytical tools found.
          </div>
        ) : (
          filteredPillars.map((pillar) => {
            const Icon = CATEGORY_ICONS[pillar.id] || Compass;
            const isLab = Boolean(pillar.adminOnly);

            return (
              <div key={pillar.id} className="space-y-1">
                <div className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#716B60] border-b border-[#DED6C8]/40 pb-1">
                  <Icon className="h-3.5 w-3.5 text-[#B8965A]" />
                  <span>{pillar.label}</span>
                </div>
                <div className="grid grid-cols-1 gap-1 pl-1 pt-0.5">
                  {pillar.views.map((view) => {
                    const isActive =
                      pillar.id === activePillarId && view.id === activeViewId;
                    return (
                      <button
                        key={view.id}
                        type="button"
                        onClick={() => {
                          onNavigate(pillar.id, view.id);
                          setIsOpen(false);
                        }}
                        className={`w-full text-left rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2 transition-[background-color,color] duration-150 cursor-pointer ${
                          isActive
                            ? isLab
                              ? 'bg-[#5D3A58] text-[#FAF7F2] font-bold shadow-xs'
                              : 'bg-[#25221E] text-[#F4EFE6] font-bold shadow-xs'
                            : isLab
                            ? 'text-[#5D3A58] hover:bg-[#F6EEF4]'
                            : 'text-[#302E29] hover:bg-[#EBE5DA]/75'
                        }`}
                      >
                        <span className="font-semibold truncate">{view.label}</span>
                        <span className={`text-[10px] font-medium tracking-wide uppercase px-2 py-0.5 rounded-md ${
                          isActive
                            ? 'bg-white/15 text-white'
                            : 'bg-[#DED6C8]/50 text-[#716B60]'
                        }`}>
                          {pillar.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </FloatingPopover>
  );
};

export default TopAnalyticalNavMenu;
