import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Layers } from 'lucide-react';
import { DimensionalIconBadge, renderTopicIcon } from './topicVisuals';
import type { InstantClarityTopicDTO } from './types';

export interface TopicDropdownProps {
  topics: InstantClarityTopicDTO[];
  /** `null` or `'all'` represents All Topics */
  value: string | null;
  totalCount: number;
  countByTopic: Map<string, number>;
  onChange: (topicSlug: string | null) => void;
  disabled?: boolean;
}

const TopicDropdown: React.FC<TopicDropdownProps> = ({
  topics,
  value,
  totalCount,
  countByTopic,
  onChange,
  disabled = false,
}) => {
  const generatedId = useId();
  const listboxId = `${generatedId}-topics`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const normalizedValue = value && value !== 'all' ? value : null;

  const options = useMemo(() => {
    const items: Array<{
      slug: string | null;
      name: string;
      count: number;
      topic: InstantClarityTopicDTO | null;
    }> = [
      {
        slug: null,
        name: 'All Topics',
        count: totalCount,
        topic: null,
      },
      ...topics.map((topic) => ({
        slug: topic.slug,
        name: topic.name,
        count: countByTopic.get(topic.slug) || 0,
        topic,
      })),
    ];
    return items;
  }, [topics, totalCount, countByTopic]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.slug === normalizedValue) || options[0],
    [options, normalizedValue]
  );

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Sync highlighted option when opening
  useEffect(() => {
    if (!open) return;
    const idx = options.findIndex((o) => o.slug === normalizedValue);
    setHighlightedIdx(idx >= 0 ? idx : 0);
  }, [open, options, normalizedValue]);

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
        setOpen(true);
        return;
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setHighlightedIdx((prev) => (prev + delta + options.length) % options.length);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (open) {
        e.preventDefault();
        const chosen = options[highlightedIdx];
        if (chosen) handleSelect(chosen.slug);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={`Topic filter: ${selectedOption.name}`}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className="w-full min-h-[48px] px-3 py-2 rounded-[14px] border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#FDFBF7] flex items-center justify-between gap-3 text-left transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7C44] disabled:opacity-60 cursor-pointer"
        style={{
          boxShadow: open
            ? 'inset 0 1px 0 rgba(255,255,255,0.9), 0 0 0 2px rgba(154,124,68,0.22), 0 6px 14px -8px rgba(56,52,46,0.22)'
            : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 6px -2px rgba(56,52,46,0.12)',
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
            <span className="block text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#8B8275] leading-none">
              Topic
            </span>
            <span className="block text-[14px] font-semibold text-[#3D3830] leading-snug mt-0.5 break-words">
              {selectedOption.name}
            </span>
          </span>
        </span>

        <span className="flex items-center gap-2 shrink-0">
          <span className="font-mono tabular-nums text-[12px] font-medium text-[#7A7164]">
            {selectedOption.count}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[#7A7164] transition-transform duration-150 ${
              open ? 'rotate-180 text-[#3D3830]' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label="Filter packages by topic"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-[16px] border border-[#3D3830]/16 bg-[#FDFBF7] py-1.5 max-h-[min(320px,52dvh)] overflow-y-auto overscroll-contain shadow-[0_18px_36px_-14px_rgba(45,40,34,0.32),0_4px_10px_rgba(45,40,34,0.1)]"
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

                <span className="flex items-center gap-2 shrink-0">
                  <span className="font-mono tabular-nums text-[12px] text-[#8B8275]">
                    {opt.count}
                  </span>
                  {isSelected ? (
                    <Check className="h-4 w-4 text-[#2D6A4F]" />
                  ) : (
                    <span className="w-4" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TopicDropdown;
