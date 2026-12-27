import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Check, ChevronDown, Loader2 } from 'lucide-react';
import {
  formatFixedUsd,
  getFundingPackSavings,
  unitsToUsd,
} from '../../../lib/currency';
import { AppButton, SurfaceCard } from '../ui/primitives';

export interface AddFundsPackItem {
  slug: string;
  name: string;
  subtitle?: string;
  credits: number;
  highlight?: string;
  bonusLabel?: string | null;
  prices: {
    USD: number;
    [currency: string]: number | undefined;
  };
}

export interface AddFundsConsoleProps {
  packs: AddFundsPackItem[];
  selectedSlug?: string;
  onSelectSlug?: (slug: string) => void;
  onSubmit: (slug: string) => void;
  loadingSlug?: string | null;
  disabled?: boolean;
  checkoutCurrency?: string;
  disclosureNote?: string;
  compact?: boolean;
  isLoading?: boolean;
  className?: string;
}

interface DropdownCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  direction: 'up' | 'down';
}

function formatCompactUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe - Math.round(safe)) < 0.005) {
    return `$${Math.round(safe).toLocaleString('en-US')}`;
  }
  return formatFixedUsd(safe, { isUsd: true });
}

interface PackRowMeta {
  pack: AddFundsPackItem;
  creditUsd: number;
  payUsd: number;
  savingsUsd: number;
  savingsPct: number;
}

const AddFundsConsole: React.FC<AddFundsConsoleProps> = ({
  packs,
  selectedSlug: controlledSelectedSlug,
  onSelectSlug,
  onSubmit,
  loadingSlug = null,
  disabled = false,
  checkoutCurrency = 'USD',
  disclosureNote,
  compact = false,
  isLoading = false,
  className = '',
}) => {
  const generatedId = useId();
  const listboxId = `${generatedId}-pack-listbox`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Sort active packs ascending by granted wallet credits
  const sortedPacks = useMemo<PackRowMeta[]>(() => {
    return [...packs]
      .sort((a, b) => a.credits - b.credits)
      .map((pack) => {
        const payUsd = Number(pack.prices?.USD ?? 0);
        const savings = getFundingPackSavings(pack.credits, payUsd);
        const creditUsd = unitsToUsd(pack.credits);
        const savingsPct =
          creditUsd > 0 && savings.savingsUsd > 0
            ? Math.round((savings.savingsUsd / creditUsd) * 100)
            : 0;
        return {
          pack,
          creditUsd,
          payUsd,
          savingsUsd: savings.savingsUsd,
          savingsPct,
        };
      });
  }, [packs]);

  const maxSavingsPct = useMemo(() => {
    return sortedPacks.reduce((max, row) => Math.max(max, row.savingsPct), 0);
  }, [sortedPacks]);

  const [internalSelectedSlug, setInternalSelectedSlug] = useState<string>('');
  const activeSlug = controlledSelectedSlug ?? internalSelectedSlug;

  // Ensure default selected pack is always the lowest active pack
  const selectedRow = useMemo<PackRowMeta | null>(() => {
    if (sortedPacks.length === 0) return null;
    const found = sortedPacks.find((row) => row.pack.slug === activeSlug);
    return found ?? sortedPacks[0];
  }, [sortedPacks, activeSlug]);

  useEffect(() => {
    if (sortedPacks.length === 0) return;
    const exists = sortedPacks.some((row) => row.pack.slug === activeSlug);
    if (!exists) {
      const lowestSlug = sortedPacks[0].pack.slug;
      if (controlledSelectedSlug === undefined) {
        setInternalSelectedSlug(lowestSlug);
      } else if (onSelectSlug) {
        onSelectSlug(lowestSlug);
      }
    }
  }, [sortedPacks, activeSlug, controlledSelectedSlug, onSelectSlug]);

  const handleSelect = useCallback(
    (slug: string) => {
      if (controlledSelectedSlug === undefined) {
        setInternalSelectedSlug(slug);
      }
      onSelectSlug?.(slug);
    },
    [controlledSelectedSlug, onSelectSlug]
  );

  // Dropdown state & viewport positioning
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const computeCoords = useCallback((): DropdownCoords | null => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const gap = 6;

    const spaceBelow = viewportH - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const direction: 'up' | 'down' =
      spaceBelow < 220 && spaceAbove > spaceBelow ? 'up' : 'down';
    const availableHeight = direction === 'down' ? spaceBelow : spaceAbove;
    const maxHeight = Math.max(160, Math.min(340, availableHeight));

    const maxAllowedW = viewportW - margin * 2;
    const width = Math.min(Math.max(rect.width, 280), maxAllowedW);
    let left = rect.left;
    if (left + width > viewportW - margin) {
      left = viewportW - margin - width;
    }
    if (left < margin) {
      left = margin;
    }

    return {
      top: direction === 'down' ? rect.bottom + gap : rect.top - gap,
      left,
      width,
      maxHeight,
      direction,
    };
  }, []);

  const openMenu = useCallback(() => {
    if (disabled || sortedPacks.length === 0) return;
    const nextCoords = computeCoords();
    if (!nextCoords) return;
    setCoords(nextCoords);
    const idx = selectedRow
      ? sortedPacks.findIndex((r) => r.pack.slug === selectedRow.pack.slug)
      : 0;
    setHighlightedIndex(idx >= 0 ? idx : 0);
    setIsOpen(true);
  }, [disabled, sortedPacks, computeCoords, selectedRow]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const next = computeCoords();
      if (next) setCoords(next);
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [isOpen, computeCoords]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      closeMenu();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [isOpen, closeMenu]);

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || sortedPacks.length === 0) return;
    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        closeMenu();
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
      } else {
        setHighlightedIndex((prev) => (prev + 1) % sortedPacks.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
      } else {
        setHighlightedIndex((prev) => (prev - 1 + sortedPacks.length) % sortedPacks.length);
      }
      return;
    }
    if (event.key === 'Home' && isOpen) {
      event.preventDefault();
      setHighlightedIndex(0);
      return;
    }
    if (event.key === 'End' && isOpen) {
      event.preventDefault();
      setHighlightedIndex(sortedPacks.length - 1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
      } else if (highlightedIndex >= 0 && sortedPacks[highlightedIndex]) {
        handleSelect(sortedPacks[highlightedIndex].pack.slug);
        closeMenu();
      }
    }
  };

  const isSubmittingSelected = Boolean(
    selectedRow && loadingSlug && loadingSlug === selectedRow.pack.slug
  );
  const isAnySubmitting = Boolean(loadingSlug);
  const resolvedDisclosure =
    disclosureNote ?? `Checkout charged in ${checkoutCurrency}`;

  const menuPortal =
    isOpen && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label="Select wallet funding pack"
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
            } rounded-[16px] bg-[#FFFFFF] text-[#3D3830] border border-[rgba(61,56,48,0.14)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_18px_42px_-12px_rgba(61,56,48,0.18),0_4px_12px_-4px_rgba(61,56,48,0.07)] overflow-hidden`}
          >
            {/* 3-Column Header */}
            <div
              className="grid grid-cols-[1.15fr_0.9fr_0.95fr] items-center gap-2 px-3.5 sm:px-4 py-2.5 bg-[#F1ECE3]/85 border-b border-[rgba(61,56,48,0.10)] text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#6E665B]"
              aria-hidden="true"
            >
              <span>Wallet credit</span>
              <span className="text-right">You pay</span>
              <span className="text-right">You save</span>
            </div>

            <div
              className="overflow-y-auto py-1 divide-y divide-[rgba(61,56,48,0.06)]"
              style={{ maxHeight: `${Math.max(120, coords.maxHeight - 36)}px` }}
            >
              {sortedPacks.map((row, idx) => {
                const isSelected = selectedRow?.pack.slug === row.pack.slug;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={row.pack.slug}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => {
                      handleSelect(row.pack.slug);
                      closeMenu();
                      triggerRef.current?.focus();
                    }}
                    className={`w-full grid grid-cols-[1.15fr_0.9fr_0.95fr] items-center gap-2 px-3.5 sm:px-4 py-3 text-left text-[13px] transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F7F1E5] text-[#3D3830]'
                        : isHighlighted
                        ? 'bg-[#EFEAE0]/70 text-[#3D3830]'
                        : 'bg-transparent text-[#3D3830] hover:bg-[#EFEAE0]/60'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-4 w-4 shrink-0 inline-flex items-center justify-center rounded-full ${
                          isSelected ? 'text-[#2D6A4F]' : 'text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </span>
                      <span className="font-bold tabular-nums truncate">
                        {formatCompactUsd(row.creditUsd)}
                      </span>
                    </span>

                    <span className="text-right font-semibold tabular-nums text-[#3D3830]">
                      {formatCompactUsd(row.payUsd)}
                    </span>

                    <span className="text-right tabular-nums">
                      {row.savingsUsd > 0 ? (
                        <span className="font-semibold text-[#2D6A4F]">
                          {formatCompactUsd(row.savingsUsd)}
                        </span>
                      ) : (
                        <span className="text-[#8B8275]">—</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <SurfaceCard
      level="elevated"
      radius={compact ? 'lg' : 'xl'}
      padding={compact ? 'md' : 'lg'}
      className={`min-w-0 ${compact ? 'space-y-4' : 'space-y-5'} ${className}`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            className={`font-cc-display font-semibold text-[#3D3830] tracking-[-0.02em] ${
              compact ? 'text-xl' : 'text-2xl sm:text-[26px]'
            }`}
          >
            Add funds
          </h2>
          <p className="mt-0.5 text-xs text-[#6E665B]">
            Funds never expire.
          </p>
        </div>

        {maxSavingsPct > 0 && (
          <span className="inline-flex items-center text-xs font-bold tabular-nums text-[#2D6A4F] pt-1 whitespace-nowrap">
            Save up to {maxSavingsPct}%
          </span>
        )}
      </div>

      {/* Pack Selector Control */}
      <div className="space-y-1.5 min-w-0">
        <label
          htmlFor={`${generatedId}-trigger`}
          className="block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#6E665B]"
        >
          Choose funding pack
        </label>

        {isLoading && sortedPacks.length === 0 ? (
          <div className="h-[52px] w-full rounded-[14px] cc-skeleton" aria-hidden="true" />
        ) : sortedPacks.length === 0 ? (
          <div className="rounded-[14px] border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] px-4 py-3 text-xs text-[#6E665B]">
            No funding packs are currently available.
          </div>
        ) : (
          <button
            ref={triggerRef}
            id={`${generatedId}-trigger`}
            type="button"
            disabled={disabled || isAnySubmitting}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            onClick={() => (isOpen ? closeMenu() : openMenu())}
            onKeyDown={handleTriggerKeyDown}
            className={`w-full min-h-[52px] flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-colors cursor-pointer cc-focus-ring disabled:opacity-55 disabled:cursor-not-allowed ${
              isOpen
                ? 'border-[#8B7355]/70 bg-[#FFFFFF] ring-2 ring-[#B8965A]/22'
                : 'border-[rgba(61,56,48,0.14)] bg-[#FAF7F2] hover:border-[rgba(61,56,48,0.28)] hover:bg-[#FDFBF7] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(61,56,48,0.04)]'
            }`}
          >
            {selectedRow ? (
              <span className="min-w-0 truncate text-[13.5px] sm:text-sm tabular-nums text-[#3D3830]">
                <span className="font-bold">
                  {formatCompactUsd(selectedRow.creditUsd)} credit
                </span>
                <span className="text-[#8B8275]"> · </span>
                <span className="font-semibold text-[#5C5449]">
                  Pay {formatCompactUsd(selectedRow.payUsd)}
                </span>
                {selectedRow.savingsUsd > 0 && (
                  <>
                    <span className="text-[#8B8275]"> · </span>
                    <span className="font-bold text-[#2D6A4F]">
                      Save {formatCompactUsd(selectedRow.savingsUsd)}
                    </span>
                  </>
                )}
              </span>
            ) : (
              <span className="text-sm text-[#6E665B]">Select a funding pack</span>
            )}

            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#6E665B] transition-transform duration-150 ${
                isOpen ? 'rotate-180 text-[#3D3830]' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {/* Bottom Transaction Row */}
      <div className="pt-4 border-t border-[rgba(61,56,48,0.10)] space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 min-w-0">
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#6E665B]">
                You pay
              </span>
              <span className="mt-0.5 block text-2xl font-bold tabular-nums text-[#3D3830] leading-tight">
                {selectedRow ? formatFixedUsd(selectedRow.payUsd, { isUsd: true }) : '—'}
              </span>
            </div>

            {selectedRow && selectedRow.savingsUsd > 0 && (
              <div>
                <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#6E665B]">
                  You save
                </span>
                <span className="mt-0.5 block text-base font-bold tabular-nums text-[#2D6A4F] leading-tight">
                  {formatFixedUsd(selectedRow.savingsUsd, { isUsd: true })}
                  {selectedRow.savingsPct > 0 && (
                    <span className="ml-1 text-xs font-semibold text-[#2D6A4F]/85">
                      ({selectedRow.savingsPct}%)
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>

          <AppButton
            variant="primary"
            size="md"
            disabled={disabled || !selectedRow || isAnySubmitting}
            aria-busy={isSubmittingSelected || undefined}
            onClick={() => selectedRow && onSubmit(selectedRow.pack.slug)}
            leadingIcon={
              isSubmittingSelected ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
              ) : undefined
            }
            trailingIcon={
              isSubmittingSelected ? undefined : <ArrowUpRight className="h-4 w-4" />
            }
            className="w-full sm:w-auto min-w-[148px]"
          >
            {isSubmittingSelected ? 'Redirecting...' : 'Add funds'}
          </AppButton>
        </div>

        {resolvedDisclosure && (
          <p className="text-[11px] font-medium text-[#6E665B]">
            {resolvedDisclosure}
          </p>
        )}
      </div>

      {menuPortal}
    </SurfaceCard>
  );
};

export default AddFundsConsole;
