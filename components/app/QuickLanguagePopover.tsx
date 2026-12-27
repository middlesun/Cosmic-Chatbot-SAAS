import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Languages, Search, X } from 'lucide-react';
import Tooltip from './Tooltip';
import {
  mergeWithLanguageCatalog,
  resolveLanguageMeta,
} from '../../lib/languageCatalog';
import {
  AUTO_LANGUAGE_SLUG,
  isAutoLanguageValue,
} from '../../lib/languageDetection';

export interface QuickLanguageItem {
  slug: string;
  displayName?: string;
}

export interface QuickLanguagePopoverProps {
  value: string;
  availableLanguages?: QuickLanguageItem[] | null;
  onChange: (nextLanguageSlug: string) => void;
  className?: string;
  /** Compact header icon+code (default) or refined content-width pill for Settings/Account cards. */
  variant?: 'icon-code' | 'pill';
  /** Render the dropdown menu in a document.body portal so overflow-clipped drawers never clip it. */
  portal?: boolean;
  /** Include the Auto (Match my message) entry at top of the list (default true). */
  showAuto?: boolean;
  /** Disable the trigger while persisting. */
  disabled?: boolean;
  /** Optional class overrides for the trigger button (e.g. w-full inside narrow grids). */
  triggerClassName?: string;
  /** Optional accessible label override. */
  ariaLabel?: string;
}

function getShortBadgeCode(slug: string): string {
  if (isAutoLanguageValue(slug)) return 'AUTO';
  const normalized = (slug || 'English').trim();
  if (normalized.toLowerCase() === 'hinglish') return 'HG';
  const meta = resolveLanguageMeta(normalized);
  if (meta?.code) {
    return meta.code.split('-')[0].toUpperCase().slice(0, 3);
  }
  return normalized.slice(0, 2).toUpperCase();
}

export const QuickLanguagePopover: React.FC<QuickLanguagePopoverProps> = ({
  value,
  availableLanguages,
  onChange,
  className = '',
  variant = 'icon-code',
  portal = false,
  showAuto = true,
  disabled = false,
  triggerClassName = '',
  ariaLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [portalPos, setPortalPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxListHeight: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const options = useMemo(() => {
    const merged = mergeWithLanguageCatalog(availableLanguages).filter(
      (item) => !isAutoLanguageValue(item.slug)
    );

    const mapped = merged.map((item) => {
      const meta = resolveLanguageMeta(item.slug);
      return {
        slug: item.slug,
        englishName: meta?.englishName || item.displayName || item.slug,
        nativeName: meta?.nativeName || item.displayName || item.slug,
        code: getShortBadgeCode(item.slug),
        dir: meta?.dir || 'ltr',
        isAuto: false,
        searchKey: `${item.slug} ${item.displayName || ''} ${meta?.englishName || ''} ${meta?.nativeName || ''} ${meta?.code || ''}`.toLowerCase(),
      };
    });

    if (!showAuto) return mapped;

    const autoOption = {
      slug: AUTO_LANGUAGE_SLUG,
      englishName: 'Match my message',
      nativeName: 'Auto',
      code: 'AUTO',
      dir: 'ltr' as const,
      isAuto: true,
      searchKey: 'auto automatic detect match my message default',
    };

    return [autoOption, ...mapped];
  }, [availableLanguages, showAuto]);

  const activeIsAuto = showAuto && isAutoLanguageValue(value);

  const activeMeta = useMemo(() => {
    if (activeIsAuto) {
      return {
        shortCode: 'AUTO',
        englishName: 'Auto (Match my message)',
        nativeName: 'Auto',
        pillLabel: 'Auto',
        dir: 'ltr' as const,
      };
    }
    const meta = resolveLanguageMeta(value);
    const englishName = meta?.englishName || value || 'English';
    const nativeName = meta?.nativeName || value || 'English';
    return {
      shortCode: getShortBadgeCode(value),
      englishName,
      nativeName,
      pillLabel: nativeName,
      dir: meta?.dir || 'ltr',
    };
  }, [value, activeIsAuto]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.searchKey.includes(q));
  }, [options, query]);

  const languageCount = useMemo(
    () => options.filter((opt) => !opt.isAuto).length,
    [options]
  );

  const updatePortalPosition = useCallback(() => {
    if (!portal || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const width = Math.min(288, Math.max(240, viewportW - margin * 2));

    // Align right edge with trigger right edge, clamped within viewport
    let left = rect.right - width;
    if (left < margin) left = margin;
    if (left + width > viewportW - margin) {
      left = Math.max(margin, viewportW - width - margin);
    }

    const headerAndSearchHeight = 112;
    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const preferredTotal = headerAndSearchHeight + 256;

    const openUpward = spaceBelow < 240 && spaceAbove > spaceBelow;
    const availableHeight = Math.max(
      180,
      openUpward ? spaceAbove - 8 : spaceBelow - 8
    );
    const clampedTotal = Math.min(preferredTotal, availableHeight);
    const maxListHeight = Math.max(120, clampedTotal - headerAndSearchHeight);
    const top = openUpward
      ? Math.max(margin, rect.top - clampedTotal - 8)
      : Math.min(viewportH - margin - 140, rect.bottom + 8);

    setPortalPos({ top, left, width, maxListHeight });
  }, [portal]);

  useLayoutEffect(() => {
    if (!isOpen || !portal) return;
    updatePortalPosition();
  }, [isOpen, portal, updatePortalPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const raf = window.requestAnimationFrame(() => {
      searchRef.current?.focus({ preventScroll: true });
    });

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (containerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setIsOpen(false);
      setQuery('');
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        setQuery('');
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = () => {
      if (portal) updatePortalPosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    if (portal) {
      window.addEventListener('resize', handleViewportChange);
      window.addEventListener('scroll', handleViewportChange, true);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
      if (portal) {
        window.removeEventListener('resize', handleViewportChange);
        window.removeEventListener('scroll', handleViewportChange, true);
      }
    };
  }, [isOpen, portal, updatePortalPosition]);

  const isNonEnglish = !activeIsAuto && activeMeta.englishName.toLowerCase() !== 'english';

  const closePopover = () => {
    setIsOpen(false);
    setQuery('');
  };

  const popoverSurface = isOpen ? (
    <div
      ref={popoverRef}
      role="dialog"
      data-language-popover="true"
      aria-label="Choose reply language"
      style={
        portal && portalPos
          ? {
              position: 'fixed',
              top: `${portalPos.top}px`,
              left: `${portalPos.left}px`,
              width: `${portalPos.width}px`,
              zIndex: 240,
            }
          : portal
          ? { position: 'fixed', visibility: 'hidden', zIndex: 240 }
          : undefined
      }
      className={
        portal
          ? 'rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7]/98 backdrop-blur-md shadow-[0_18px_44px_-14px_rgba(61,56,48,0.28),0_4px_12px_-4px_rgba(61,56,48,0.08)] overflow-hidden'
          : 'fixed right-3 top-14 z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7]/98 backdrop-blur-md shadow-[0_18px_44px_-14px_rgba(61,56,48,0.28)] overflow-hidden sm:absolute sm:right-0 sm:top-full sm:mt-2'
      }
    >
      {/* Quiet Header highlighting the multilingual capability */}
      <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/10 bg-[#F7F3EC]/85 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-[#3D3830] leading-tight">
            Chat in your language
          </p>
          <p className="text-[11px] text-[#8B8275] leading-tight truncate mt-0.5">
            Switch anytime mid-conversation
          </p>
        </div>
        <button
          type="button"
          onClick={closePopover}
          aria-label="Close language switcher"
          className="rounded-lg p-1 text-[#8B8275] hover:bg-[#EAE3D7] hover:text-[#3D3830] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Search Input */}
      <div className="border-b border-[#3D3830]/10 px-3 py-2">
        <div className="flex items-center gap-2 rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-2.5 py-1.5 focus-within:border-[#B8965A]/80 transition-colors">
          <Search className="h-3.5 w-3.5 text-[#8B8275] shrink-0" aria-hidden="true" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${languageCount} languages…`}
            className="w-full bg-transparent text-[12.5px] text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear language search"
              className="text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Language List with Native Endonyms */}
      <div
        role="listbox"
        aria-label="Available languages"
        style={
          portal && portalPos
            ? { maxHeight: `${portalPos.maxListHeight}px` }
            : undefined
        }
        className={`${portal ? '' : 'max-h-64'} overflow-y-auto overscroll-contain py-1.5 px-1.5`}
      >
        {filteredOptions.length === 0 ? (
          <p className="px-3 py-5 text-center text-xs text-[#8B8275]">
            No matching language found
          </p>
        ) : (
          filteredOptions.map((opt) => {
            const isSelected = opt.isAuto
              ? activeIsAuto
              : !activeIsAuto &&
                opt.slug.toLowerCase() === (value || '').trim().toLowerCase();
            return (
              <button
                key={opt.slug}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.slug);
                  closePopover();
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B8965A] ${
                  opt.isAuto ? 'mb-1 border-b border-[#3D3830]/10 rounded-b-lg' : ''
                } ${
                  isSelected
                    ? 'bg-[#EAE3D7] text-[#3D3830] font-semibold'
                    : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span
                      dir={opt.dir}
                      className="text-[13px] font-medium text-[#3D3830] truncate"
                    >
                      {opt.nativeName}
                    </span>
                    {opt.nativeName.toLowerCase() !== opt.englishName.toLowerCase() && (
                      <span className="text-[11px] text-[#8B8275] truncate">
                        {opt.englishName}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10px] uppercase text-[#8B8275]">
                    {opt.code}
                  </span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-[#B8965A]" aria-hidden="true" />
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  ) : null;

  const triggerButton =
    variant === 'pill' ? (
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() =>
          setIsOpen((prev) => {
            const next = !prev;
            if (!next) setQuery('');
            return next;
          })
        }
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={
          ariaLabel || `Switch language (current: ${activeMeta.englishName})`
        }
        className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]/70 ${
          isOpen || isNonEnglish
            ? 'border-[#B8965A]/60 bg-[#F1ECE3] text-[#3D3830]'
            : 'border-[#3D3830]/14 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#F1ECE3] hover:border-[#3D3830]/22'
        } ${triggerClassName}`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Languages
            className="h-3.5 w-3.5 text-[#B8965A] shrink-0"
            aria-hidden="true"
          />
          <span dir={activeMeta.dir} className="truncate font-semibold leading-none">
            {activeMeta.pillLabel}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          <span className="font-mono text-[9.5px] tracking-[0.04em] leading-none uppercase text-[#8B8275]">
            {activeMeta.shortCode}
          </span>
          <ChevronDown
            className={`h-3 w-3 text-[#8B8275] shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>
    ) : (
      <Tooltip
        content={`Reply in any language · ${activeMeta.nativeName}`}
        placement="bottom"
      >
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={() =>
            setIsOpen((prev) => {
              const next = !prev;
              if (!next) setQuery('');
              return next;
            })
          }
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={
            ariaLabel || `Switch reply language (current: ${activeMeta.englishName})`
          }
          className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded-xl border text-[11px] font-medium whitespace-nowrap shrink-0 transition-all active:scale-[0.96] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
            isOpen || isNonEnglish
              ? 'border-[#B8965A]/55 bg-[#F1ECE3] text-[#3D3830]'
              : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
          } ${triggerClassName}`}
        >
          <Languages
            className="h-3.5 w-3.5 text-[#B8965A] shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-[10px] tracking-[0.04em] leading-none uppercase">
            {activeMeta.shortCode}
          </span>
        </button>
      </Tooltip>
    );

  return (
    <div ref={containerRef} className={`relative ${variant === 'pill' ? 'min-w-0' : 'shrink-0'} ${className}`}>
      {triggerButton}
      {portal && typeof document !== 'undefined' && popoverSurface
        ? createPortal(popoverSurface, document.body)
        : popoverSurface}
    </div>
  );
};

export default QuickLanguagePopover;
