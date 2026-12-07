import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOptionalIntelligence } from '../IntelligenceContext';

export interface FloatingPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right' | 'center';
  placement?: 'auto' | 'top' | 'bottom';
  width?: string;
  className?: string;
  triggerWrapperClassName?: string;
  ariaLabel?: string;
  autoCloseOnSelect?: boolean;
}

interface PopoverCoords {
  top: number;
  bottom: number;
  left: number;
  maxHeight: number;
  direction: 'up' | 'down';
}

export const FloatingPopover: React.FC<FloatingPopoverProps> = ({
  isOpen,
  onClose,
  trigger,
  children,
  align = 'left',
  placement = 'auto',
  width = 'w-80',
  className = '',
  triggerWrapperClassName = 'inline-block max-w-full min-w-0',
  ariaLabel,
  autoCloseOnSelect = true,
}) => {
  const intel = useOptionalIntelligence();
  const fontSizeMode = intel?.fontSizeMode || 'small';

  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const focusTrigger = useCallback(() => {
    const focusable = triggerRef.current?.querySelector<HTMLElement>(
      'button:not([disabled]), [role="button"]:not([aria-disabled="true"]), [href], [tabindex]:not([tabindex="-1"])'
    );
    focusable?.focus({ preventScroll: true });
  }, []);

  const computeCoords = useCallback((): PopoverCoords | null => {
    const triggerEl = triggerRef.current;
    if (!triggerEl || typeof window === 'undefined') return null;

    const trigRect = triggerEl.getBoundingClientRect();
    const panelRect = popoverRef.current?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const gap = 6;

    const spaceBelow = Math.max(0, vh - trigRect.bottom - margin - gap);
    const spaceAbove = Math.max(0, trigRect.top - margin - gap);

    const measuredW = panelRect?.width && panelRect.width > 0 ? panelRect.width : Math.max(trigRect.width, 240);
    const measuredH = panelRect?.height && panelRect.height > 0 ? panelRect.height : 260;
    const flipThreshold = Math.min(measuredH, 240);

    let direction: 'up' | 'down' = 'down';
    if (placement === 'top') {
      direction = spaceAbove >= 140 || spaceAbove >= spaceBelow ? 'up' : 'down';
    } else if (placement === 'bottom') {
      direction = spaceBelow >= 140 || spaceBelow >= spaceAbove ? 'down' : 'up';
    } else {
      direction = spaceBelow < flipThreshold && spaceAbove > spaceBelow ? 'up' : 'down';
    }

    const availableV = direction === 'up' ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.floor(availableV));

    const effectiveW = Math.min(measuredW, Math.max(180, vw - margin * 2));
    let rawLeft = trigRect.left;
    if (align === 'right') {
      rawLeft = trigRect.right - effectiveW;
    } else if (align === 'center') {
      rawLeft = trigRect.left + (trigRect.width - effectiveW) / 2;
    }

    const maxLeft = Math.max(margin, vw - margin - effectiveW);
    const left = Math.round(Math.max(margin, Math.min(rawLeft, maxLeft)));

    const top = Math.round(Math.max(margin, trigRect.bottom + gap));
    const bottom = Math.round(Math.max(margin, vh - trigRect.top + gap));

    return { top, bottom, left, maxHeight, direction };
  }, [align, placement]);

  const scheduleReposition = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const next = computeCoords();
      if (next) {
        setCoords((prev) => {
          if (
            prev &&
            prev.top === next.top &&
            prev.bottom === next.bottom &&
            prev.left === next.left &&
            prev.maxHeight === next.maxHeight &&
            prev.direction === next.direction
          ) {
            return prev;
          }
          return next;
        });
      }
    });
  }, [computeCoords]);

  // Synchronous initial placement before browser paint when opened
  useLayoutEffect(() => {
    if (!isOpen) {
      setCoords(null);
      return;
    }
    const next = computeCoords();
    if (next) {
      setCoords(next);
    }
  }, [isOpen, computeCoords]);

  // Focus containment (only if child input hasn't explicitly taken focus), scroll/resize/ResizeObserver tracking, and Escape/outside dismissal
  useEffect(() => {
    if (!isOpen) return;

    const focusRaf = window.requestAnimationFrame(() => {
      const panelEl = popoverRef.current;
      if (panelEl && !panelEl.contains(document.activeElement)) {
        panelEl.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        focusTrigger();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target) ||
        (target instanceof Element && Boolean(target.closest('[data-popover-keep-open]')))
      ) {
        return;
      }
      onClose();
    };

    const handleScrollOrResize = (e: Event) => {
      if (e.type === 'scroll' && e.target instanceof Node && popoverRef.current?.contains(e.target)) {
        return;
      }
      scheduleReposition();
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        scheduleReposition();
      });
      if (triggerRef.current) resizeObserver.observe(triggerRef.current);
      if (popoverRef.current) resizeObserver.observe(popoverRef.current);
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      window.cancelAnimationFrame(focusRaf);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      resizeObserver?.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, onClose, focusTrigger, scheduleReposition]);

  const portalContent =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className={`ci-workspace ci-font-size-${fontSizeMode}`}
            style={{
              backgroundColor: 'transparent',
              position: 'fixed',
              inset: 0,
              zIndex: 70,
              pointerEvents: 'none',
            }}
          >
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={ariaLabel}
              tabIndex={-1}
              style={{
                position: 'fixed',
                pointerEvents: 'auto',
                left: `${coords ? coords.left : 12}px`,
                ...(coords?.direction === 'up'
                  ? { bottom: `${coords.bottom}px` }
                  : { top: `${coords ? coords.top : 12}px` }),
                maxHeight: coords ? `${coords.maxHeight}px` : 'calc(100vh - 24px)',
                visibility: coords ? 'visible' : 'hidden',
              }}
              className={`${width} max-w-[calc(100vw-24px)] flex flex-col overflow-y-auto overscroll-contain rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] text-[#3D3830] shadow-[0_18px_42px_-12px_rgba(61,56,48,0.22),0_4px_12px_-4px_rgba(61,56,48,0.08)] focus:outline-none ${
                coords?.direction === 'up' ? 'animate-cc-dropdown-up' : 'animate-cc-dropdown-down'
              } ${className}`}
              onClick={(e) => {
                if (!autoCloseOnSelect) return;
                const targetEl = e.target as HTMLElement;
                if (targetEl.closest('[data-popover-keep-open]')) return;
                if (targetEl.closest('button, [role="option"]')) {
                  onClose();
                }
              }}
            >
              {children}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={triggerRef} className={`relative ${triggerWrapperClassName} text-left`}>
      {trigger}
      {portalContent}
    </div>
  );
};
