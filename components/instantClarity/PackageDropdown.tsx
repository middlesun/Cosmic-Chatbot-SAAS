import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, Users, X } from 'lucide-react';
import { searchAndGroupPackages } from './searchPackages';
import { DimensionalIconBadge } from './topicVisuals';
import type { InstantClarityProductDTO, InstantClarityTopicDTO } from './types';
import { formatFixedUsd } from '../../lib/currency';

export interface PackageDropdownProps {
  products: InstantClarityProductDTO[];
  topics?: InstantClarityTopicDTO[];
  activeTopicSlug: string | null;
  value: string | null;
  onChange: (product: InstantClarityProductDTO) => void;
  disabled?: boolean;
  placeholder?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  listMaxHeight: number;
  direction: 'up' | 'down';
}

const SEARCH_HEADER_HEIGHT = 48;

/**
 * Clean, minimal, searchable package dropdown rendered via portal (`document.body`)
 * so it floats cleanly above card boundaries, sticky footers, and scroll containers.
 *
 * Displays:
 *   - Muted, brand-compatible coloured topic/category icon badge
 *   - Package title
 *   - Dual-chart indicator where applicable
 *   - Right-aligned price (USD)
 */
const PackageDropdown: React.FC<PackageDropdownProps> = ({
  products,
  topics = [],
  activeTopicSlug,
  value,
  onChange,
  disabled = false,
  placeholder = 'Choose a consultation package',
}) => {
  const generatedId = useId();
  const listboxId = `${generatedId}-packages`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [query, setQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const topicBySlug = useMemo(() => {
    const map = new Map<string, InstantClarityTopicDTO>();
    for (const t of topics) {
      map.set(t.slug, t);
    }
    return map;
  }, [topics]);

  const topicById = useMemo(() => {
    const map = new Map<string, InstantClarityTopicDTO>();
    for (const t of topics) {
      if (t.id) map.set(t.id, t);
    }
    return map;
  }, [topics]);

  const resolveProductTopic = useCallback(
    (product: InstantClarityProductDTO): Pick<InstantClarityTopicDTO, 'colorToken' | 'slug'> => {
      if (product.topicSlug) {
        const matched = topicBySlug.get(product.topicSlug);
        if (matched) return matched;
      }
      if (product.topicId) {
        const matchedById = topicById.get(product.topicId);
        if (matchedById) return matchedById;
      }
      return {
        colorToken: '',
        slug: product.topicSlug || product.slug,
      };
    },
    [topicBySlug, topicById]
  );

  const selectedProduct = useMemo(
    () => (value ? products.find((p) => p.slug === value) || null : null),
    [products, value]
  );

  // Use existing ranked search, then flatten cleanly — NO subcategory headers or topic splits
  const filteredProducts = useMemo(() => {
    const result = searchAndGroupPackages({
      products,
      activeTopicSlug,
      query,
    });
    if (!result.isSearching) {
      return [...result.primaryMatches].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    }
    if (activeTopicSlug && result.otherTopicMatches.length > 0) {
      return [...result.primaryMatches, ...result.otherTopicMatches];
    }
    return result.primaryMatches;
  }, [products, activeTopicSlug, query]);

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
      spaceBelow < 240 && spaceAbove > spaceBelow ? 'up' : 'down';

    const availableVertical = Math.max(140, direction === 'up' ? spaceAbove : spaceBelow);
    const listMaxHeight = Math.max(
      110,
      Math.min(340, Math.floor(viewportH * 0.48), availableVertical - SEARCH_HEADER_HEIGHT)
    );

    const width = Math.min(viewportW - margin * 2, Math.max(rect.width, 260));

    let left = rect.left;
    if (left + width > viewportW - margin) {
      left = viewportW - margin - width;
    }
    if (left < margin) {
      left = margin;
    }

    const top = direction === 'up' ? rect.top - gap : rect.bottom + gap;

    return { top, left, width, listMaxHeight, direction };
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    const nextCoords = computeCoords();
    if (!nextCoords) return;
    setCoords(nextCoords);
    setOpen(true);
  }, [computeCoords, disabled]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery('');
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

  // Sync highlighted option and focus search input ONLY on fine-pointer (desktop) devices
  useEffect(() => {
    if (!open) return;
    const idx = selectedProduct
      ? filteredProducts.findIndex((p) => p.slug === selectedProduct.slug)
      : 0;
    setHighlightedIdx(idx >= 0 ? idx : 0);

    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches
    ) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [open, selectedProduct, filteredProducts.length]);

  // Keep keyboard-highlighted option scrolled into view
  useEffect(() => {
    if (!open || highlightedIdx < 0 || !menuRef.current) return;
    const items = menuRef.current.querySelectorAll<HTMLElement>('[data-package-option]');
    const targetItem = items[highlightedIdx];
    if (targetItem) {
      targetItem.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIdx, open]);

  const handleSelect = (product: InstantClarityProductDTO) => {
    onChange(product);
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      if (filteredProducts.length === 0) return;
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setHighlightedIdx((prev) => (prev + delta + filteredProducts.length) % filteredProducts.length);
      return;
    }
    if (e.key === 'Home' && open && filteredProducts.length > 0) {
      e.preventDefault();
      setHighlightedIdx(0);
      return;
    }
    if (e.key === 'End' && open && filteredProducts.length > 0) {
      e.preventDefault();
      setHighlightedIdx(filteredProducts.length - 1);
      return;
    }
    if (e.key === 'Enter' && open && filteredProducts[highlightedIdx]) {
      e.preventDefault();
      handleSelect(filteredProducts[highlightedIdx]);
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
            aria-label="Select a consultation"
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              zIndex: 240,
              ...(coords.direction === 'up'
                ? { bottom: `${window.innerHeight - coords.top}px` }
                : { top: `${coords.top}px` }),
            }}
            className={`${
              coords.direction === 'up' ? 'animate-cc-dropdown-up' : 'animate-cc-dropdown-down'
            } rounded-[16px] border border-[rgba(61,56,48,0.16)] bg-[#FDFBF7] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_20px_44px_-12px_rgba(45,40,34,0.28),0_4px_12px_-4px_rgba(45,40,34,0.10)]`}
          >
            {/* Minimal Search Field */}
            <div className="relative flex items-center border-b border-[rgba(61,56,48,0.10)] bg-[#F4EFE6]/75">
              <Search
                className="absolute left-3.5 h-4 w-4 text-[#6E665B] pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightedIdx(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search consultations…"
                aria-label="Search consultations"
                className="w-full min-h-[46px] bg-transparent pl-10 pr-10 text-[14px] text-[#3D3830] placeholder:text-[#6E665B] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 h-8 w-8 rounded-full inline-flex items-center justify-center text-[#6E665B] hover:text-[#3D3830] hover:bg-[#3D3830]/8 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Flat, scannable, vertically scrollable list with coloured category icons */}
            <div
              style={{ maxHeight: `${coords.listMaxHeight}px` }}
              className="overflow-y-auto overscroll-contain divide-y divide-[rgba(61,56,48,0.07)]"
            >
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product, idx) => {
                  const isSelected = selectedProduct?.slug === product.slug;
                  const isHighlighted = idx === highlightedIdx;
                  const iconTopic = resolveProductTopic(product);
                  return (
                    <button
                      key={product.slug}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-package-option
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => handleSelect(product)}
                      className={`w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAE2D1] text-[#2E2A24]'
                          : isHighlighted
                          ? 'bg-[#F4EFE6] text-[#3D3830]'
                          : 'text-[#3D3830] hover:bg-[#F4EFE6]'
                      }`}
                    >
                      <span className="min-w-0 flex-1 flex items-center gap-2.5">
                        <DimensionalIconBadge topic={iconTopic} size="sm" />
                        <span className="min-w-0 flex-1 flex items-center gap-x-2 gap-y-0.5 flex-wrap">
                          <span className="text-[14px] font-medium leading-snug break-words">
                            {product.name}
                          </span>
                          {product.requiresSynastry && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E665B] shrink-0">
                              <Users className="h-3 w-3" aria-hidden="true" />
                              <span>Dual chart</span>
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono tabular-nums text-[12.5px] ${
                            isSelected ? 'font-semibold text-[#3D3830]' : 'font-medium text-[#6E665B]'
                          }`}
                        >
                          {formatFixedUsd(product.priceCredits)}
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 text-[#2D6A4F]" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="px-4 py-7 text-center space-y-1">
                  <p className="text-[13.5px] font-medium text-[#3D3830]">
                    No matching consultations found
                  </p>
                  <p className="text-xs text-[#6E665B]">
                    Try another word or ask a Custom question instead.
                  </p>
                </div>
              )}
            </div>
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
        aria-label={selectedProduct ? `Consultation: ${selectedProduct.name}` : placeholder}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className="w-full min-h-[54px] px-3 py-2.5 rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] hover:border-[rgba(61,56,48,0.28)] hover:bg-[#FDFBF7] flex items-center justify-between gap-2.5 text-left transition-[background-color,border-color,box-shadow] duration-150 cc-focus-ring disabled:opacity-60 cursor-pointer"
        style={{
          boxShadow: open
            ? 'inset 0 1px 0 rgba(255,255,255,0.95), 0 0 0 2px rgba(184,150,90,0.25), 0 6px 14px -8px rgba(56,52,46,0.18)'
            : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(61,56,48,0.05)',
        }}
      >
        <span className="flex items-center gap-2.5 min-w-0 flex-1">
          {selectedProduct && (
            <DimensionalIconBadge topic={resolveProductTopic(selectedProduct)} size="sm" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#6E665B] leading-none whitespace-nowrap">
              Package
            </span>
            {selectedProduct ? (
              <span className="mt-1 block min-w-0">
                <span className="block text-[14.5px] sm:text-[15px] font-bold text-[#3D3830] leading-snug whitespace-normal break-words">
                  {selectedProduct.name}
                </span>
                {selectedProduct.requiresSynastry && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C5449]">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    <span>Dual chart</span>
                  </span>
                )}
              </span>
            ) : (
              <span className="block mt-1 text-[14.5px] font-medium text-[#6E665B] leading-snug whitespace-normal break-words">
                {placeholder}
              </span>
            )}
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

export default PackageDropdown;
