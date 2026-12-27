import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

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
  layout?: 'scroll' | 'wrap' | 'adaptive';
  shape?: 'rounded' | 'pill';
  ariaLabel?: string;
  className?: string;
}

interface IndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function snapHalfPx(value: number): number {
  return Math.round(value * 2) / 2;
}

export const SlidingSegmentedControl: React.FC<SlidingSegmentedControlProps> = ({
  items,
  activeId,
  onChange,
  size = 'md',
  variant = 'oat-bar',
  layout = 'adaptive',
  shape = 'rounded',
  ariaLabel = 'Segmented navigation',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<IndicatorRect>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  });
  const [isReady, setIsReady] = useState(false);
  const [overflowEdges, setOverflowEdges] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const groupId = useId();

  const shouldWrap =
    layout === 'wrap' || (layout === 'adaptive' && items.length >= 4);

  const measureIndicator = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const activeEl = container.querySelector(
      `[data-segment-id="${CSS.escape(activeId)}"]`
    ) as HTMLElement | null;

    if (activeEl) {
      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();

      // Compute strictly relative to container's inner padding-box where left-0 top-0 resides
      const nextLeft = snapHalfPx(
        activeRect.left - containerRect.left - container.clientLeft + container.scrollLeft
      );
      const nextTop = snapHalfPx(
        activeRect.top - containerRect.top - container.clientTop + container.scrollTop
      );
      const nextWidth = snapHalfPx(activeRect.width);
      const nextHeight = snapHalfPx(activeRect.height);

      if (nextWidth > 0 && nextHeight > 0) {
        setIndicatorStyle((prev) => {
          if (
            prev.left === nextLeft &&
            prev.top === nextTop &&
            prev.width === nextWidth &&
            prev.height === nextHeight
          ) {
            return prev;
          }
          return {
            left: nextLeft,
            top: nextTop,
            width: nextWidth,
            height: nextHeight,
          };
        });
        setIsReady(true);
      }
    }

    if (!shouldWrap) {
      const maxScrollLeft = container.scrollWidth - container.clientWidth;
      const nextOverflowLeft = container.scrollLeft > 4;
      const nextOverflowRight = maxScrollLeft > 4 && container.scrollLeft < maxScrollLeft - 4;
      setOverflowEdges((prev) =>
        prev.left === nextOverflowLeft && prev.right === nextOverflowRight
          ? prev
          : { left: nextOverflowLeft, right: nextOverflowRight }
      );
    } else {
      setOverflowEdges((prev) => (prev.left || prev.right ? { left: false, right: false } : prev));
    }
  }, [activeId, shouldWrap]);

  const scheduleMeasure = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      measureIndicator();
    });
  }, [measureIndicator]);

  // Synchronous initial measurement before paint to prevent indicator jump
  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, items, size, variant, shape, layout]);

  // Auto-scroll active item into view when horizontally scrollable
  useEffect(() => {
    if (shouldWrap) return;
    const container = containerRef.current;
    if (!container || container.scrollWidth <= container.clientWidth + 2) return;
    const activeEl = container.querySelector(
      `[data-segment-id="${CSS.escape(activeId)}"]`
    ) as HTMLElement | null;
    if (!activeEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    activeEl.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    scheduleMeasure();
  }, [activeId, shouldWrap, scheduleMeasure]);

  // Observe container, every button, font loading, and .ci-workspace TT scale class changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        scheduleMeasure();
      });
      resizeObserver.observe(container);
      const buttons = container.querySelectorAll('[data-segment-id]');
      buttons.forEach((btn) => resizeObserver?.observe(btn));
    }

    const workspaceEl = container.closest('.ci-workspace');
    if (workspaceEl && typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        scheduleMeasure();
      });
      mutationObserver.observe(workspaceEl, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) scheduleMeasure();
      });
    }

    const handleScroll = () => scheduleMeasure();
    container.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', scheduleMeasure);

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      container.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [items, scheduleMeasure]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let step = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      step = 1;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      step = -1;
    } else {
      return;
    }
    e.preventDefault();

    for (let offset = 1; offset <= items.length; offset += 1) {
      const candidateIdx = (index + step * offset + items.length) % items.length;
      const candidate = items[candidateIdx];
      if (candidate && !candidate.disabled) {
        onChange(candidate.id);
        const nextEl = containerRef.current?.querySelector(
          `[data-segment-id="${CSS.escape(candidate.id)}"]`
        ) as HTMLElement | null;
        nextEl?.focus();
        break;
      }
    }
  };

  // Concentric radius geometry:
  // shape='pill': rounded-full outer -> rounded-full inner
  // shape='rounded': rounded-2xl (16px) outer - 4px pad - 1px border = 11px inner (rounded-[11px])
  const outerRadiusCls = shape === 'pill' ? 'rounded-full' : 'rounded-2xl';
  const innerRadiusCls = shape === 'pill' ? 'rounded-full' : 'rounded-[11px]';

  const containerClasses = {
    'oat-bar':
      'bg-[#F1ECE3] border border-[#DED6C8]/85 shadow-[0_1px_2px_rgba(61,56,48,0.06)]',
    'card-pill':
      'bg-[#FAF7F2] border border-[#DED6C8] shadow-[0_1px_2px_rgba(61,56,48,0.04)]',
    'dark-obsidian':
      'bg-gradient-to-r from-[#25221E] to-[#2F2B26] border border-[#25221E]',
  }[variant];

  const itemSizeClasses = {
    sm: 'px-3 py-1.5 text-[11px] leading-none min-h-[28px]',
    md: 'px-3.5 py-1.5 text-xs leading-tight min-h-[32px]',
  }[size];

  const layoutClasses = shouldWrap
    ? 'flex-wrap items-center gap-0.5'
    : 'flex-nowrap items-center overflow-x-auto no-scrollbar scroll-smooth';

  const edgeMaskStyle: React.CSSProperties | undefined =
    !shouldWrap && (overflowEdges.left || overflowEdges.right)
      ? {
          maskImage: `linear-gradient(to right, ${
            overflowEdges.left ? 'transparent 0%, black 18px' : 'black 0%'
          }, ${
            overflowEdges.right ? 'black calc(100% - 18px), transparent 100%' : 'black 100%'
          })`,
          WebkitMaskImage: `linear-gradient(to right, ${
            overflowEdges.left ? 'transparent 0%, black 18px' : 'black 0%'
          }, ${
            overflowEdges.right ? 'black calc(100% - 18px), transparent 100%' : 'black 100%'
          })`,
        }
      : undefined;

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      style={{
        ['--seg-pad' as string]: '4px',
        padding: 'var(--seg-pad)',
        ...edgeMaskStyle,
      }}
      className={`relative inline-flex max-w-full min-w-0 ${outerRadiusCls} ${layoutClasses} ${containerClasses} ${className}`}
    >
      {/* Pixel-accurate sliding active indicator anchored at left-0 top-0 */}
      {isReady && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 top-0 ${innerRadiusCls} transition-[transform,width,height] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            variant === 'dark-obsidian'
              ? 'bg-[#B8965A] shadow-md'
              : 'bg-[#FDFBF7] shadow-[0_1px_3px_rgba(61,56,48,0.09)] border border-[#DED6C8]'
          }`}
          style={{
            transform: `translate3d(${indicatorStyle.left}px, ${indicatorStyle.top}px, 0)`,
            width: `${indicatorStyle.width}px`,
            height: `${indicatorStyle.height}px`,
          }}
        />
      )}

      {items.map((item, index) => {
        const isActive = item.id === activeId;
        const Icon = item.icon;

        const activeTextClasses = isActive
          ? variant === 'dark-obsidian'
            ? 'text-[#25221E]'
            : 'text-[#3D3830]'
          : variant === 'dark-obsidian'
          ? 'text-[#F4EFE6]/[0.78] hover:text-[#F4EFE6]'
          : 'text-[#5C5449] hover:text-[#3D3830]';

        return (
          <button
            key={item.id}
            type="button"
            id={`${groupId}-tab-${item.id}`}
            role="tab"
            aria-selected={isActive}
            aria-controls={`${groupId}-panel-${item.id}`}
            data-segment-id={item.id}
            tabIndex={isActive ? 0 : -1}
            disabled={item.disabled}
            onClick={() => !item.disabled && onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 ${innerRadiusCls} whitespace-nowrap shrink-0 transition-[color,transform] duration-150 active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-1 ${itemSizeClasses} ${activeTextClasses}`}
          >
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
            {/* Overlap grid sizer prevents adjacent tab jitter when bold weight toggles */}
            <span className="inline-grid items-center justify-items-center">
              <span
                aria-hidden="true"
                className="col-start-1 row-start-1 invisible font-extrabold select-none pointer-events-none"
              >
                {item.label}
              </span>
              <span
                className={`col-start-1 row-start-1 truncate ${
                  isActive ? 'font-extrabold' : 'font-bold'
                }`}
              >
                {item.label}
              </span>
            </span>
            {item.badge !== undefined && (
              <span
                className={`ml-0.5 inline-flex items-center justify-center rounded-full px-1.5 py-[1px] text-[10px] leading-none ci-num tabular-nums font-bold ${
                  isActive
                    ? variant === 'dark-obsidian'
                      ? 'bg-[#25221E]/15 text-[#25221E]'
                      : 'bg-[#3D3830]/10 text-[#3D3830]'
                    : variant === 'dark-obsidian'
                    ? 'bg-[#F4EFE6]/15 text-[#F4EFE6]/85'
                    : 'bg-[#DED6C8]/65 text-[#5C5449]'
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
