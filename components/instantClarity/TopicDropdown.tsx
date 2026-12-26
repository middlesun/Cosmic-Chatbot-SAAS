import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Layers } from 'lucide-react';
import { DimensionalIconBadge, renderTopicIcon } from './topicVisuals';
import type { InstantClarityTopicDTO } from './types';

export interface TopicDropdownProps {
  topics: InstantClarityTopicDTO[];
  /** `null` or `'all'` represents All Topics */
  value: string | null;
  onChange: (topicSlug: string | null) => void;
  disabled?: boolean;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  direction: 'up' | 'down';
}

const TopicDropdown: React.FC<TopicDropdownProps> = ({
  topics,
  value,
  onChange,
  disabled = false,
}) => {
  const generatedId = useId();
  const listboxId = `${generatedId}-topics`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const normalizedValue = value && value !== 'all' ? value : null;

  const options = useMemo(() => {
    const items: Array<{
      slug: string | null;
      name: string;
      topic: InstantClarityTopicDTO | null;
    }> = [
      {
        slug: null,
        name: 'All Topics',
        topic: null,
      },
      ...topics.map((topic) => ({
        slug: topic.slug,
        name: topic.name,
        topic,
      })),
    ];
    return items;
  }, [topics]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.slug === normalizedValue) || options[0],
    [options, normalizedValue]
  );

  const computeCoords = useCallback((): MenuCoords | null => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return null;

    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 10;
    const gap = 6;

    const spaceBelow = viewportH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;

    const direction: 'up' | 'down' =
      spaceBelow < 210 && spaceAbove > spaceBelow ? 'up' : 'down';

    const availableVertical = direction === 'up' ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(320, Math.floor(viewportH * 0.5), availableVertical));

    const width = Math.min(viewportW - margin * 2, Math.max(rect.width, 220));

    let left = rect.left;
    if (left + width > viewportW - margin) {
      left = viewportW - margin - width;
    }
    if (left < margin) {
      left = margin;
    }

    const top = direction === 'up' ? rect.top - gap : rect.bottom + gap;

    return { top, left, width, maxHeight, direction };
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    const nextCoords = computeCoords();
    if (!nextCoords) return;
    setCoords(nextCoords);
    const idx = options.findIndex((o) => o.slug === normalizedValue);
    setHighlightedIdx(idx >= 0 ? idx : 0);
    setOpen(true);
  }, [computeCoords, disabled, normalizedValue, options]);

  const closeMenu = useCallback(() => {
    setOpen(false);
  }, []);

  // Close on outside click or Escape; dynamically reposition on scroll/resize
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    const onScrollOrResize = (e: Event) => {
      if (e.target instanceof Node && menuRef.current?.contains(e.target)) {
        return;
      }
      const nextCoords = computeCoords();
      if (nextCoords) {
        setCoords(nextCoords);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open, closeMenu, computeCoords]);

  // Keep keyboard-highlighted option scrolled into view
  useEffect(() => {
    if (!open || highlightedIdx < 0 || !menuRef.current) return;
    const items = menuRef.current.querySelectorAll<HTMLElement>('[data-topic-option]');
    const targetItem = items[highlightedIdx];
    if (targetItem) {
      targetItem.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIdx, open]);

  const handleSelect = (slug: string | null) => {
    onChange(slug);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setHighlightedIdx((prev) => (prev + delta + options.length) % options.length);
      return;
    }
    if (e.key === 'Home' && open) {
      e.preventDefault();
      setHighlightedIdx(0);
      return;
    }
    if (e.key === 'End' && open) {
      e.preventDefault();
      setHighlightedIdx(options.length - 1);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (open) {
        e.preventDefault();
        const chosen = options[highlightedIdx];
        if (chosen) handleSelect(chosen.slug);
      }
      return;
    }
    if (e.key === 'Tab' && open) {
      closeMenu();
    }
  };

  const menuPortal =
    open && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label="Choose a topic"
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              zIndex: 240,
              ...(coords.direction === 'up'
                ? { bottom: `${window.innerHeight - coords.top}px` }
                : { top: `${coords.top}px` }),
            }}
            className={`${
              coords.direction === 'up' ? 'animate-cc-dropdown-up' : 'animate-cc-dropdown-down'
            } rounded-[16px] border border-[rgba(61,56,48,0.16)] bg-[#FDFBF7] py-1.5 overflow-y-auto overscroll-contain shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_20px_44px_-12px_rgba(45,40,34,0.28),0_4px_12px_-4px_rgba(45,40,34,0.10)]`}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.slug === normalizedValue;
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  key={opt.slug ?? '__all__'}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-topic-option
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onClick={() => handleSelect(opt.slug)}
                  className={`w-full min-h-[46px] px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EAE2D1] text-[#2E2A24]'
                      : isHighlighted
                      ? 'bg-[#F4EFE6] text-[#3D3830]'
                      : 'text-[#3D3830] hover:bg-[#F4EFE6]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {opt.topic ? (
                      <DimensionalIconBadge topic={opt.topic} size="sm" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="h-7 w-7 rounded-[9px] inline-flex items-center justify-center shrink-0 text-[#FAF7F2]"
                        style={{
                          background:
                            'linear-gradient(155deg, #6A6156 0%, #4A453D 58%, #38342E 100%)',
                          boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1.5px 0 rgba(30,26,22,0.18)',
                        }}
                      >
                        {renderTopicIcon('all', 'h-3.5 w-3.5')}
                      </span>
                    )}
                    <span className="text-[13.5px] font-medium leading-snug break-words">
                      {opt.name}
                    </span>
                  </span>

                  {isSelected ? (
                    <Check className="h-4 w-4 text-[#2D6A4F] shrink-0" />
                  ) : (
                    <span className="w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={`Life Area: ${selectedOption.name}`}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        className="w-full min-h-[52px] px-3 py-2 rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] hover:border-[rgba(61,56,48,0.28)] hover:bg-[#FDFBF7] flex items-center justify-between gap-3 text-left transition-[background-color,border-color,box-shadow] duration-150 cc-focus-ring disabled:opacity-60 cursor-pointer"
        style={{
          boxShadow: open
            ? 'inset 0 1px 0 rgba(255,255,255,0.95), 0 0 0 2px rgba(184,150,90,0.25), 0 6px 14px -8px rgba(56,52,46,0.18)'
            : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(61,56,48,0.05)',
        }}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {selectedOption.topic ? (
            <DimensionalIconBadge topic={selectedOption.topic} size="sm" />
          ) : (
            <span
              aria-hidden="true"
              className="h-7 w-7 rounded-[9px] inline-flex items-center justify-center shrink-0 text-[#FAF7F2]"
              style={{
                background: 'linear-gradient(155deg, #6A6156 0%, #4A453D 58%, #38342E 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1.5px 0 rgba(30,26,22,0.18), 0 2px 5px -2px rgba(56,52,46,0.26)',
              }}
            >
              <Layers className="h-3.5 w-3.5" />
            </span>
          )}
          <span className="min-w-0">
            <span className="block text-[10.5px] font-bold uppercase tracking-[0.05em] text-[#6E665B] leading-none">
              Life Area
            </span>
            <span className="block text-[14.5px] font-bold text-[#3D3830] leading-snug mt-0.5 break-words">
              {selectedOption.name}
            </span>
          </span>
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5C5449] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#3D3830]' : ''
          }`}
        />
      </button>

      {menuPortal}
    </div>
  );
};

export default TopicDropdown;
