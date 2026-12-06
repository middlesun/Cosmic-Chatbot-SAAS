import React, { useRef, useEffect, useState, useId } from 'react';

export interface SegmentItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  disabled?: boolean;
}

export interface SlidingSegmentedControlProps {
  items: SegmentItem[];
  activeId: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
  variant?: 'oat-bar' | 'card-pill' | 'dark-obsidian';
  className?: string;
}

export const SlidingSegmentedControl: React.FC<SlidingSegmentedControlProps> = ({
  items,
  activeId,
  onChange,
  size = 'md',
  variant = 'oat-bar',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number }>({ left: 0, width: 0 });
  const [isReady, setIsReady] = useState(false);
  const groupId = useId();

  const updateIndicator = () => {
    if (!containerRef.current) return;
    const activeEl = containerRef.current.querySelector(`[data-segment-id="${CSS.escape(activeId)}"]`) as HTMLElement;
    if (activeEl) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      setIndicatorStyle({
        left: activeRect.left - containerRect.left + containerRef.current.scrollLeft,
        width: activeRect.width,
      });
      setIsReady(true);
    }
  };

  useEffect(() => {
    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      observer = new ResizeObserver(() => updateIndicator());
      observer.observe(containerRef.current);
    }
    return () => {
      window.removeEventListener('resize', updateIndicator);
      observer?.disconnect();
    };
  }, [activeId, items]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex = index;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % items.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + items.length) % items.length;
    } else {
      return;
    }
    e.preventDefault();
    const nextItem = items[nextIndex];
    if (nextItem && !nextItem.disabled) {
      onChange(nextItem.id);
      const nextEl = containerRef.current?.querySelector(`[data-segment-id="${CSS.escape(nextItem.id)}"]`) as HTMLElement;
      nextEl?.focus();
    }
  };

  const containerClasses = {
    'oat-bar': 'bg-[#F1ECE3] p-1 rounded-2xl border border-[#DED6C8]/80 shadow-xs',
    'card-pill': 'bg-[#FAF7F2] p-1.5 rounded-2xl border border-[#DED6C8]',
    'dark-obsidian': 'bg-gradient-to-r from-[#25221E] to-[#2F2B26] p-1 rounded-2xl border border-[#25221E]',
  }[variant];

  const itemSizeClasses = {
    sm: 'px-2.5 py-1 text-[11px]',
    md: 'px-3.5 py-1.5 text-xs font-semibold',
  }[size];

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label="Segmented navigation"
      className={`relative flex items-center overflow-x-auto no-scrollbar scroll-smooth ${containerClasses} ${className}`}
    >
      {/* Sliding Active Pill Indicator */}
      {isReady && (
        <div
          aria-hidden="true"
          className={`absolute top-1 bottom-1 rounded-xl transition-[transform,width] duration-220 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            variant === 'dark-obsidian'
              ? 'bg-[#B8965A] shadow-md'
              : variant === 'card-pill'
              ? 'bg-[#FDFBF7] shadow-sm border border-[#DED6C8]'
              : 'bg-[#FDFBF7] shadow-sm border border-[#DED6C8]'
          }`}
          style={{
            transform: `translateX(${indicatorStyle.left}px)`,
            width: `${indicatorStyle.width}px`,
          }}
        />
      )}

      {items.map((item, index) => {
        const isActive = item.id === activeId;
        const Icon = item.icon;

        const activeTextClasses = isActive
          ? variant === 'dark-obsidian'
            ? 'text-[#25221E] font-bold'
            : 'text-[#3D3830] font-bold'
          : variant === 'dark-obsidian'
          ? 'text-[#F4EFE6]/75 hover:text-[#F4EFE6]'
          : 'text-[#5C5449] hover:text-[#3D3830]';

        return (
          <button
            key={item.id}
            id={`${groupId}-tab-${item.id}`}
            role="tab"
            aria-selected={isActive}
            aria-controls={`${groupId}-panel-${item.id}`}
            data-segment-id={item.id}
            tabIndex={isActive ? 0 : -1}
            disabled={item.disabled}
            onClick={() => !item.disabled && onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-xl whitespace-nowrap transition-[color,transform] duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none ${itemSizeClasses} ${activeTextClasses}`}
          >
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] tabular-nums font-bold ${
                  isActive
                    ? 'bg-[#3D3830]/10 text-[#3D3830]'
                    : 'bg-[#DED6C8]/50 text-[#716B60]'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
