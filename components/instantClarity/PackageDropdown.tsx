import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Users, X } from 'lucide-react';
import { searchAndGroupPackages } from './searchPackages';
import type { InstantClarityProductDTO } from './types';
import { formatFixedUsd } from '../../lib/currency';

export interface PackageDropdownProps {
  products: InstantClarityProductDTO[];
  activeTopicSlug: string | null;
  value: string | null;
  onChange: (product: InstantClarityProductDTO) => void;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * Clean, minimal, searchable package dropdown.
 *
 * Displays ONLY:
 *   - Package title
 *   - Price (USD)
 *   - Dual-chart indicator where applicable
 *
 * Intentionally omits subcategory grouping, category subtitles, and package counts.
 * Full ranked search across titles, tags, opening hooks, and deliverables is preserved.
 */
const PackageDropdown: React.FC<PackageDropdownProps> = ({
  products,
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
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIdx, setHighlightedIdx] = useState(0);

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

  // Focus search input ONLY on fine-pointer (desktop) devices to prevent mobile keyboard jumps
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

  const handleSelect = (product: InstantClarityProductDTO) => {
    onChange(product);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (filteredProducts.length === 0) return;
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setHighlightedIdx((prev) => (prev + delta + filteredProducts.length) % filteredProducts.length);
      return;
    }
    if (e.key === 'Enter' && open && filteredProducts[highlightedIdx]) {
      e.preventDefault();
      handleSelect(filteredProducts[highlightedIdx]);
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
        aria-label={selectedProduct ? `Consultation: ${selectedProduct.name}` : placeholder}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className="w-full min-h-[50px] px-3.5 py-2.5 rounded-[14px] border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#FDFBF7] flex items-center justify-between gap-3 text-left transition-[background-color,border-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7C44] disabled:opacity-60 cursor-pointer"
        style={{
          boxShadow: open
            ? 'inset 0 1px 0 rgba(255,255,255,0.9), 0 0 0 2px rgba(154,124,68,0.22), 0 6px 14px -8px rgba(56,52,46,0.22)'
            : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 6px -2px rgba(56,52,46,0.12)',
        }}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#8B8275] leading-none">
            Consultation
          </span>
          {selectedProduct ? (
            <span className="mt-0.5 flex items-center gap-2 min-w-0">
              <span className="text-[14px] font-semibold text-[#3D3830] leading-snug truncate">
                {selectedProduct.name}
              </span>
              {selectedProduct.requiresSynastry && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#6E6559] shrink-0">
                  <Users className="h-3 w-3" aria-hidden="true" />
                  <span>Dual chart</span>
                </span>
              )}
            </span>
          ) : (
            <span className="block mt-0.5 text-[14px] text-[#8B8275] leading-snug truncate">
              {placeholder}
            </span>
          )}
        </span>

        <span className="flex items-center gap-2.5 shrink-0">
          {selectedProduct && (
            <span className="font-mono tabular-nums text-[12.5px] font-medium text-[#5C5449]">
              {formatFixedUsd(selectedProduct.priceCredits)}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[#7A7164] transition-transform duration-150 ${
              open ? 'rotate-180 text-[#3D3830]' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Select a consultation"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-[16px] border border-[#3D3830]/16 bg-[#FDFBF7] overflow-hidden shadow-[0_18px_36px_-14px_rgba(45,40,34,0.32),0_4px_10px_rgba(45,40,34,0.1)]"
        >
          {/* Minimal Search Field */}
          <div className="relative flex items-center border-b border-[#3D3830]/10 bg-[#F4EFE6]/65">
            <Search
              className="absolute left-3.5 h-4 w-4 text-[#8B8275] pointer-events-none"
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
              className="w-full min-h-[46px] bg-transparent pl-10 pr-10 text-[14px] text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 h-8 w-8 rounded-full inline-flex items-center justify-center text-[#8B8275] hover:text-[#3D3830] hover:bg-[#3D3830]/8 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Flat, minimal, vertically scrollable list */}
          <div className="max-h-[min(320px,46dvh)] overflow-y-auto overscroll-contain divide-y divide-[#3D3830]/7">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product, idx) => {
                const isSelected = selectedProduct?.slug === product.slug;
                const isHighlighted = idx === highlightedIdx;
                return (
                  <button
                    key={product.slug}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => handleSelect(product)}
                    className={`w-full min-h-[50px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EAE2D1] text-[#2E2A24]'
                        : isHighlighted
                        ? 'bg-[#F4EFE6] text-[#3D3830]'
                        : 'text-[#3D3830] hover:bg-[#F4EFE6]'
                    }`}
                  >
                    <span className="min-w-0 flex-1 flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-medium leading-snug break-words">
                        {product.name}
                      </span>
                      {product.requiresSynastry && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#6E6559] shrink-0">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          <span>Dual chart</span>
                        </span>
                      )}
                    </span>

                    <span className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono tabular-nums text-[12.5px] ${
                          isSelected ? 'font-semibold text-[#3D3830]' : 'font-medium text-[#7A7164]'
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
                <p className="text-xs text-[#8B8275]">
                  Try another word or ask a Custom question instead.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PackageDropdown;
