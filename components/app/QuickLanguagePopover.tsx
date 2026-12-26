import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Languages, Search, X } from 'lucide-react';
import Tooltip from './Tooltip';
import {
  LANGUAGE_CATALOG,
  resolveLanguageMeta,
  sortLanguagesEnglishFirst,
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
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const options = useMemo(() => {
    const source: QuickLanguageItem[] =
      availableLanguages && availableLanguages.length > 0
        ? availableLanguages
        : LANGUAGE_CATALOG.map((entry) => ({
            slug: entry.slug,
            displayName: entry.englishName,
          }));

    const autoOption = {
      slug: AUTO_LANGUAGE_SLUG,
      englishName: 'Match my message',
      nativeName: 'Auto',
      code: 'AUTO',
      dir: 'ltr' as const,
      isAuto: true,
      searchKey: 'auto automatic detect match my message default',
    };

    const sorted = sortLanguagesEnglishFirst(
      source.filter((item) => !isAutoLanguageValue(item.slug))
    );
    return [
      autoOption,
      ...sorted.map((item) => {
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
      }),
    ];
  }, [availableLanguages]);

  const activeIsAuto = isAutoLanguageValue(value);

  const activeMeta = useMemo(() => {
    if (activeIsAuto) {
      return {
        shortCode: 'AUTO',
        englishName: 'Auto (Match my message)',
        nativeName: 'Auto · Match message',
      };
    }
    const meta = resolveLanguageMeta(value);
    return {
      shortCode: getShortBadgeCode(value),
      englishName: meta?.englishName || value || 'English',
      nativeName: meta?.nativeName || value || 'English',
    };
  }, [value, activeIsAuto]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.searchKey.includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!isOpen) return;

    const raf = window.requestAnimationFrame(() => {
      searchRef.current?.focus();
    });

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setQuery('');
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const isNonEnglish = !activeIsAuto && activeMeta.englishName.toLowerCase() !== 'english';

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className}`}>
      <Tooltip
        content={`Reply in any language · ${activeMeta.nativeName}`}
        placement="bottom"
      >
        <button
          type="button"
          onClick={() =>
            setIsOpen((prev) => {
              const next = !prev;
              if (!next) setQuery('');
              return next;
            })
          }
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={`Switch reply language (current: ${activeMeta.englishName})`}
          className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded-xl border text-[11px] font-medium whitespace-nowrap shrink-0 transition-all active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
            isOpen || isNonEnglish
              ? 'border-[#B8965A]/55 bg-[#F1ECE3] text-[#3D3830]'
              : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
          }`}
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

      {isOpen && (
        <div
          role="dialog"
          aria-label="Choose reply language"
          className="fixed right-3 top-14 z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7]/98 backdrop-blur-md shadow-[0_18px_44px_-14px_rgba(61,56,48,0.28)] overflow-hidden sm:absolute sm:right-0 sm:top-full sm:mt-2"
        >
          {/* Quiet Header highlighting the multilingual capability */}
          <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/10 bg-[#F7F3EC]/80 px-3.5 py-2.5">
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
              onClick={() => {
                setIsOpen(false);
                setQuery('');
              }}
              aria-label="Close language switcher"
              className="rounded-lg p-1 text-[#8B8275] hover:bg-[#EAE3D7] hover:text-[#3D3830] transition-colors cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Search Input */}
          <div className="border-b border-[#3D3830]/10 px-3 py-2">
            <div className="flex items-center gap-2 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-1.5 focus-within:border-[#B8965A]/70">
              <Search className="h-3.5 w-3.5 text-[#8B8275] shrink-0" aria-hidden="true" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${Math.max(options.length - 1, 0)} languages…`}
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
            className="max-h-64 overflow-y-auto py-1.5 px-1.5"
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
                      setIsOpen(false);
                      setQuery('');
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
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
      )}
    </div>
  );
};

export default QuickLanguagePopover;
