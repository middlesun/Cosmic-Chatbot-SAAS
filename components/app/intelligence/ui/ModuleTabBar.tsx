import React, { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { FloatingPopover } from './FloatingPopover';
import {
  SlidingSegmentedControl,
  type SegmentItem,
} from './SlidingSegmentedControl';
import { useContainerBreakpoint } from './useContainerBreakpoint';

export interface ModuleTabBarProps {
  items: SegmentItem[];
  activeId: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
  variant?: 'oat-bar' | 'card-pill' | 'dark-obsidian';
  shape?: 'rounded' | 'pill';
  ariaLabel?: string;
  className?: string;
}

/**
 * Container-responsive tab switcher for Chart Intelligence modules.
 * - On compact containers (<360px, e.g. narrow 30% Workstation columns) with >2 tabs:
 *   renders a clean full-width dropdown trigger so tabs never stack or overflow.
 * - On >=360px (mobile single view, standard Workstation columns, desktop):
 *   renders a single-row horizontally scrollable SlidingSegmentedControl with zero tab-count ceiling.
 */
export const ModuleTabBar: React.FC<ModuleTabBarProps> = ({
  items,
  activeId,
  onChange,
  size = 'md',
  variant = 'oat-bar',
  shape = 'pill',
  ariaLabel = 'Analytical section tabs',
  className = '',
}) => {
  const { ref, tier } = useContainerBreakpoint<HTMLDivElement>(undefined, {
    defaultTier: 'wide',
    trackWidth: true,
  });
  const [popoverOpen, setPopoverOpen] = useState(false);

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );
  const activeItem = items[activeIndex] || items[0];
  const useCompactSelector = tier === 'compact' && items.length > 2;

  return (
    <div ref={ref} className={`w-full max-w-full min-w-0 ${className}`}>
      {useCompactSelector && activeItem ? (
        <FloatingPopover
          isOpen={popoverOpen}
          onClose={() => setPopoverOpen(false)}
          align="left"
          width="w-[min(calc(100vw-32px),300px)]"
          triggerWrapperClassName="block w-full min-w-0"
          ariaLabel={ariaLabel}
          autoCloseOnSelect={false}
          trigger={
            <button
              type="button"
              onClick={() => setPopoverOpen((prev) => !prev)}
              aria-expanded={popoverOpen}
              aria-label={`${ariaLabel}: ${activeItem.label}`}
              className={`w-full min-h-[38px] inline-flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                variant === 'dark-obsidian'
                  ? 'border-[#B8965A]/35 bg-[#1F2229] text-[#F4EFE6] hover:border-[#B8965A]'
                  : 'border-[#DED6C8] bg-[#F1ECE3]/85 text-[#3D3830] hover:border-[#B8965A] hover:bg-[#FDFBF7]'
              }`}
            >
              <span className="truncate text-left">{activeItem.label}</span>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span className="ci-num text-[10.5px] font-semibold text-[#8B8275]">
                  {activeIndex + 1}/{items.length}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#716B60] transition-transform duration-150 ${
                    popoverOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>
          }
        >
          <div className="p-1.5 space-y-1">
            {items.map((item) => {
              const isSelected = item.id === activeItem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => {
                    if (item.disabled) return;
                    onChange(item.id);
                    setPopoverOpen(false);
                  }}
                  className={`w-full text-left rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#25221E] text-[#F4EFE6] font-bold'
                      : 'text-[#3D3830] font-semibold hover:bg-[#EBE5DA]/80'
                  } ${item.disabled ? 'opacity-45 cursor-not-allowed' : ''}`}
                >
                  <span className="truncate">{item.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </FloatingPopover>
      ) : (
        <SlidingSegmentedControl
          items={items}
          activeId={activeId}
          onChange={onChange}
          size={size}
          variant={variant}
          layout="scroll"
          shape={shape}
          ariaLabel={ariaLabel}
          className="max-w-full"
        />
      )}
    </div>
  );
};

export default ModuleTabBar;
