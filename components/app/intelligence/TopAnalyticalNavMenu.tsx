import React, { useMemo, useState } from 'react';
import { ChevronDown, Compass } from 'lucide-react';
import type { VedicTabId } from '../ChartViewer';
import Tooltip from '../Tooltip';
import {
  AnalyticalViewMenuList,
  CATEGORY_ICONS,
  type AnalyticalViewMenuSelectionOptions,
} from './ui/AnalyticalViewMenuList';
import { FloatingPopover } from './ui/FloatingPopover';
import {
  getViewLabel,
  INTELLIGENCE_PILLARS,
  type ChartIntelligenceCategoryId,
  type ChartIntelligenceViewId,
} from './intelligenceTypes';

export interface TopAnalyticalNavMenuProps {
  activePillarId: ChartIntelligenceCategoryId;
  activeViewId: ChartIntelligenceViewId;
  activeVedicTab?: VedicTabId;
  isLabMode: boolean;
  onNavigate: (
    pillarId: ChartIntelligenceCategoryId,
    viewId: ChartIntelligenceViewId,
    options?: AnalyticalViewMenuSelectionOptions
  ) => void;
  className?: string;
}

export const TopAnalyticalNavMenu: React.FC<TopAnalyticalNavMenuProps> = ({
  activePillarId,
  activeViewId,
  activeVedicTab,
  isLabMode,
  onNavigate,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const visiblePillars = useMemo(
    () => INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || isLabMode),
    [isLabMode]
  );

  const activePillar =
    visiblePillars.find((p) => p.id === activePillarId) ||
    visiblePillars.find((p) => p.id === 'overview') ||
    visiblePillars[0];
  const activeView =
    activePillar?.views.find((v) => v.id === activeViewId) || activePillar?.views[0];

  const ActiveIcon = CATEGORY_ICONS[activePillar?.id || 'overview'] || Compass;

  const activeViewLabel = activeView ? getViewLabel(activeView, isLabMode) : 'Select View';

  const triggerButton = (
    <Tooltip
      content="Switch analytical module or search Jyotish terms"
      placement="bottom"
      className="w-full sm:w-[236px] max-w-full min-w-0"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Analytical views navigation menu"
        className="w-full sm:w-[236px] max-w-full min-w-0 inline-flex min-h-[38px] items-center justify-between gap-1.5 sm:gap-2 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 sm:px-3.5 py-1.5 text-xs font-bold text-[#302E29] hover:border-[#A68B5E] transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none cursor-pointer shadow-[0_1px_2px_rgba(61,56,48,0.06)] active:scale-[0.985] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
      >
        <span className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <ActiveIcon className="h-4 w-4 text-[#B8965A] shrink-0" />
          <span className="truncate min-w-0 flex-1 text-left font-bold">
            {activeViewLabel}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#716B60] transition-transform duration-200 motion-reduce:transition-none ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
    </Tooltip>
  );

  return (
    <FloatingPopover
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      trigger={triggerButton}
      triggerWrapperClassName={`min-w-0 max-w-full ${className}`}
      align="left"
      width="w-[min(calc(100vw-24px),360px)] sm:w-[400px]"
      ariaLabel="Analytical views navigation"
      autoCloseOnSelect={false}
    >
      <AnalyticalViewMenuList
        activePillarId={activePillarId}
        activeViewId={activeViewId}
        activeVedicTab={activeVedicTab}
        isLabMode={isLabMode}
        isOpen={isOpen}
        onSelectView={(pillarId, viewId, options) => {
          onNavigate(pillarId, viewId, options);
          setIsOpen(false);
        }}
      />
    </FloatingPopover>
  );
};

export default TopAnalyticalNavMenu;
