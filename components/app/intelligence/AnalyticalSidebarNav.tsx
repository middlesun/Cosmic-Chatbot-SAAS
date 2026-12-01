import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  FlaskConical,
  GitBranch,
  Layers,
  Scale,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import {
  INTELLIGENCE_PILLARS,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
} from './intelligenceTypes';

const PILLAR_ICONS: Record<ChartIntelligencePillarId, React.ComponentType<{ className?: string }>> = {
  overview: Compass,
  entities: Layers,
  structural: GitBranch,
  configurations: Scale,
  deliverability: Activity,
  temporal: Clock,
  laboratory: FlaskConical,
};

const RAIL_STORAGE_KEY = 'cc_intel_subrail_collapsed';

export interface AnalyticalSidebarNavProps {
  activePillarId: ChartIntelligencePillarId;
  activeViewId: ChartIntelligenceViewId;
  isLabMode: boolean;
  onNavigate: (pillarId: ChartIntelligencePillarId, viewId: ChartIntelligenceViewId) => void;
}

const AnalyticalSidebarNav: React.FC<AnalyticalSidebarNavProps> = ({
  activePillarId,
  activeViewId,
  isLabMode,
  onNavigate,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(RAIL_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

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

  const visiblePillars = useMemo(
    () => INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || isLabMode),
    [isLabMode]
  );

  const activePillar =
    visiblePillars.find((p) => p.id === activePillarId) || visiblePillars[0];

  const mobilePillarOptions: CustomSelectOption[] = visiblePillars.map((p) => ({
    value: p.id,
    label: p.label,
    hint: p.subtitle,
  }));

  const mobileViewOptions: CustomSelectOption[] = (activePillar?.views || []).map((v) => ({
    value: v.id,
    label: v.label,
    hint: v.plainEnglish,
  }));

  return (
    <>
      {/* Mobile (<768px): Paired Pillar + View CustomSelect dropdowns with >=44px tap targets */}
      <div className="md:hidden border-b border-[#3D3830]/10 bg-[#F1ECE3]/85 px-3 py-2.5">
        <div className="grid grid-cols-2 gap-2">
          <CustomSelect
            value={activePillarId}
            onChange={(nextPillar) => {
              const target = visiblePillars.find((p) => p.id === nextPillar);
              if (target && target.views[0]) {
                onNavigate(target.id, target.views[0].id);
              }
            }}
            options={mobilePillarOptions}
            ariaLabel="Analytical pillar"
            surface="elevated"
            size="sm"
            triggerClassName="min-h-[44px]"
          />
          <CustomSelect
            value={activeViewId}
            onChange={(nextView) => {
              onNavigate(activePillar.id, nextView as ChartIntelligenceViewId);
            }}
            options={mobileViewOptions}
            ariaLabel="Analytical view"
            surface="elevated"
            size="sm"
            align="right"
            triggerClassName="min-h-[44px]"
          />
        </div>
      </div>

      {/* Desktop (>=768px): Collapsible 232px analytical sub-rail */}
      <aside
        aria-label="Chart Intelligence Pillar Navigation"
        className={`hidden md:flex shrink-0 flex-col border-r border-[#3D3830]/12 bg-[#F1ECE3]/75 transition-all duration-200 ${
          collapsed ? 'w-[58px]' : 'w-[232px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#3D3830]/10 px-3 py-2.5">
          {!collapsed && (
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#8B8275]">
              Analytical Pillars
            </span>
          )}
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={collapsed ? 'Expand pillar rail' : 'Collapse pillar rail'}
            title={collapsed ? 'Expand pillar rail' : 'Collapse pillar rail'}
            className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-3">
          {visiblePillars.map((pillar) => {
            const Icon = PILLAR_ICONS[pillar.id] || Compass;
            const isPillarActive = pillar.id === activePillarId;
            const isLabPillar = Boolean(pillar.adminOnly);

            if (collapsed) {
              const firstView = pillar.views[0];
              return (
                <button
                  key={pillar.id}
                  type="button"
                  title={`${pillar.label} — ${pillar.subtitle}`}
                  onClick={() => firstView && onNavigate(pillar.id, firstView.id)}
                  className={`flex h-10 w-full items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    isPillarActive
                      ? isLabPillar
                        ? 'bg-[#5D3A58] text-[#FAF7F2]'
                        : 'bg-[#4A453D] text-[#FAF7F2]'
                      : isLabPillar
                      ? 'text-[#5D3A58] hover:bg-[#F6EEF4]'
                      : 'text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            }

            return (
              <div key={pillar.id} className="space-y-1">
                <div
                  className={`flex items-center gap-2 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider ${
                    isLabPillar ? 'text-[#5D3A58]' : 'text-[#8B8275]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{pillar.label}</span>
                </div>

                <div className="space-y-0.5 pl-1">
                  {pillar.views.map((view) => {
                    const isActive = isPillarActive && view.id === activeViewId;
                    return (
                      <button
                        key={view.id}
                        type="button"
                        onClick={() => onNavigate(pillar.id, view.id)}
                        className={`w-full rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isActive
                            ? isLabPillar
                              ? 'bg-[#5D3A58] font-medium text-[#FAF7F2]'
                              : 'bg-[#FDFBF7] font-medium text-[#3D3830] shadow-xs border border-[#3D3830]/12'
                            : isLabPillar
                            ? 'text-[#5D3A58]/85 hover:bg-[#F6EEF4]'
                            : 'text-[#5C5449] hover:bg-[#EAE3D7]/80 hover:text-[#3D3830]'
                        }`}
                      >
                        <span className="block truncate">{view.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

export default AnalyticalSidebarNav;
