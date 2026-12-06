import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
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
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import {
  INTELLIGENCE_PILLARS,
  type ChartIntelligenceCategoryId,
  type ChartIntelligenceViewId,
  type IntelligencePillarDef,
} from '../intelligenceTypes';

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

export interface AnalyticalViewMenuListProps {
  activePillarId?: ChartIntelligenceCategoryId;
  activeViewId?: ChartIntelligenceViewId;
  isLabMode: boolean;
  onSelectView: (pillarId: ChartIntelligenceCategoryId, viewId: ChartIntelligenceViewId) => void;
  isOpen: boolean;
}

export const AnalyticalViewMenuList: React.FC<AnalyticalViewMenuListProps> = ({
  activePillarId,
  activeViewId,
  isLabMode,
  onSelectView,
  isOpen,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Focus search input automatically ONLY on fine-pointer (mouse/trackpad) devices
  // so touch/mobile users never get an unwanted virtual keyboard covering the menu list.
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      return;
    }
    const isFinePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    const raf = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  const visiblePillars = useMemo(
    () => INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || isLabMode),
    [isLabMode]
  );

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
            placeholder="Search views, Shadbala, D9, Mahadasha..."
            aria-label="Search analytical views"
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

      <div className="p-2 space-y-3">
        {filteredPillars.length === 0 ? (
          <div className="p-8 text-center text-xs font-medium text-[#716B60]">
            No matching analytical views found.
          </div>
        ) : (
          filteredPillars.map((pillar) => {
            const Icon = CATEGORY_ICONS[pillar.id] || Compass;
            const isLab = Boolean(pillar.adminOnly);

            return (
              <div key={pillar.id} className="space-y-1">
                <div className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#716B60] border-b border-[#DED6C8]/40 pb-1">
                  <Icon className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                  <span>{pillar.label}</span>
                </div>
                <div className="grid grid-cols-1 gap-1 pl-1 pt-0.5">
                  {pillar.views.map((view) => {
                    const isActive =
                      view.id === activeViewId &&
                      (!activePillarId || pillar.id === activePillarId);
                    return (
                      <button
                        key={view.id}
                        type="button"
                        onClick={() => onSelectView(pillar.id, view.id)}
                        className={`w-full text-left rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2 transition-[background-color,color] duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                          isActive
                            ? isLab
                              ? 'bg-[#5D3A58] text-[#FAF7F2] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                              : 'bg-[#25221E] text-[#F4EFE6] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                            : isLab
                            ? 'text-[#5D3A58] font-bold hover:bg-[#F6EEF4]'
                            : 'text-[#302E29] font-bold hover:bg-[#EBE5DA]/75'
                        }`}
                      >
                        <span className="font-bold truncate">{view.label}</span>
                        <span
                          className={`text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-md shrink-0 ${
                            isActive
                              ? 'bg-white/15 text-white'
                              : 'bg-[#DED6C8]/50 text-[#716B60]'
                          }`}
                        >
                          {pillar.id === 'birth-chart' ? 'Kundli' : pillar.label.split(' ')[0]}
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
    </>
  );
};

export default AnalyticalViewMenuList;
