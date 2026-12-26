import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Type } from 'lucide-react';
import {
  CHAT_NUMERIC_FONT_CLASSES,
  CHAT_NUMERIC_FONT_OPTIONS,
  getChatReadingFontOptions,
  resolveProseReadingFontFamily,
  type ChatNumericFont,
  type ChatReadingFont,
} from './chatTypes';
import Tooltip from './Tooltip';
import type { ChatFontSize } from './ChatSettingsModal';

interface ChatTypographyPopoverProps {
  readingFont: ChatReadingFont;
  onChangeReadingFont: (font: ChatReadingFont) => void;
  fontSize: ChatFontSize;
  onChangeFontSize: (size: ChatFontSize) => void;
  numericFont: ChatNumericFont;
  onChangeNumericFont: (font: ChatNumericFont) => void;
}

const SIZE_OPTIONS: Array<{ value: ChatFontSize; label: string; px: string }> = [
  { value: 'sm', label: 'Compact', px: '13px' },
  { value: 'base', label: 'Balanced', px: '15px' },
  { value: 'lg', label: 'Large', px: '17px' },
];

/**
 * Compact mobile-first Typography popover in the Chat toolbar.
 * Keeps Reading Font (response prose typeface), Reading Font Size, and Numeric & Date Font
 * cleanly distinct, using only already-loaded webfonts with immediate live preview.
 */
export const ChatTypographyPopover: React.FC<ChatTypographyPopoverProps> = ({
  readingFont,
  onChangeReadingFont,
  fontSize,
  onChangeFontSize,
  numericFont,
  onChangeNumericFont,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const fontOptions = useMemo(() => getChatReadingFontOptions(), []);
  const activeFontSizePx =
    SIZE_OPTIONS.find((s) => s.value === fontSize)?.px || '15px';
  const previewProseFamily = resolveProseReadingFontFamily(readingFont);
  const numericClass =
    CHAT_NUMERIC_FONT_CLASSES[numericFont] || CHAT_NUMERIC_FONT_CLASSES.dm_sans;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const hasCustomReadingFont = readingFont !== 'default';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <Tooltip content="Reading typography" placement="bottom">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Reading typography settings"
          className={`inline-flex items-center justify-center h-[30px] min-w-[30px] px-1.5 rounded-[10px] border transition-all duration-150 cursor-pointer cc-focus-ring active:scale-[0.97] ${
            open || hasCustomReadingFont
              ? 'border-[rgba(184,150,90,0.48)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.09)]'
              : 'border-[rgba(61,56,48,0.12)] bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
          }`}
        >
          <span className="text-[12px] font-bold tracking-tight leading-none">Aa</span>
        </button>
      </Tooltip>

      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-[#3D3830]/10 sm:hidden"
          />
          <div
            role="dialog"
            aria-label="Reading typography"
            className="animate-cc-dropdown-down fixed left-3 right-3 top-[58px] z-50 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[304px] max-h-[calc(100dvh-84px)] overflow-y-auto rounded-2xl border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] shadow-[0_14px_38px_rgba(61,56,48,0.16),0_2px_6px_rgba(61,56,48,0.06)] p-3.5 space-y-3.5"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(61,56,48,0.08)]">
              <div className="flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5 text-[#8B7355]" />
                <span className="text-[12.5px] font-bold text-[#3D3830]">
                  Reading Typography
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[11px] font-semibold text-[#6E665B] hover:text-[#3D3830] px-1.5 py-0.5 rounded-md cursor-pointer"
              >
                Done
              </button>
            </div>

            {/* Live Preview */}
            <div className="rounded-xl border border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] px-3 py-2.5">
              <p
                style={{
                  fontFamily: previewProseFamily,
                  fontSize: activeFontSizePx,
                  lineHeight: 1.55,
                }}
                className="text-[#3D3830] m-0"
              >
                Saturn invites steady focus through{' '}
                <span className={numericClass}>2026</span> ·{' '}
                <span className={numericClass}>14°22&prime;</span>.
              </p>
            </div>

            {/* 1. Reading Font Size */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#3D3830]">
                  Reading Font Size
                </span>
                <span className="text-[10.5px] text-[#6E665B] tabular-nums">
                  {activeFontSizePx}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFEAE0] p-1 border border-[rgba(61,56,48,0.08)]">
                {SIZE_OPTIONS.map((opt) => {
                  const active = fontSize === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeFontSize(opt.value)}
                      aria-pressed={active}
                      className={`h-8 rounded-[9px] text-[11.5px] transition-all duration-150 cursor-pointer cc-focus-ring ${
                        active
                          ? 'bg-[#FFFFFF] text-[#3D3830] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.10)] border border-[rgba(61,56,48,0.12)]'
                          : 'text-[#5C5449] font-semibold border border-transparent hover:text-[#3D3830]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Reading Font (Prose Typeface) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#3D3830]">
                  Reading Font
                </span>
                <span className="text-[10px] text-[#6E665B]">
                  Response prose
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1 max-h-[210px] overflow-y-auto pr-0.5">
                {fontOptions.map((opt) => {
                  const active = readingFont === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeReadingFont(opt.value)}
                      aria-pressed={active}
                      style={{ fontFamily: opt.previewFontFamily }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all duration-150 cursor-pointer cc-focus-ring ${
                        active
                          ? 'border-[rgba(184,150,90,0.52)] bg-[#F7F1E5] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]'
                          : 'border-[rgba(61,56,48,0.08)] bg-[#FDFBF7] text-[#5C5449] hover:border-[rgba(61,56,48,0.18)] hover:text-[#3D3830]'
                      }`}
                    >
                      <span
                        className={`truncate ${
                          opt.isSerif ? 'text-[14.5px]' : 'text-[13px]'
                        } ${active ? 'font-bold' : 'font-medium'}`}
                      >
                        {opt.label}
                      </span>
                      {active && (
                        <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Numeric & Date Font (clearly separate preference) */}
            <div className="space-y-1.5 pt-2 border-t border-[rgba(61,56,48,0.08)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#3D3830]">
                  Numeric &amp; Date Font
                </span>
                <span className="text-[10px] text-[#6E665B]">
                  Years &amp; degrees
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {CHAT_NUMERIC_FONT_OPTIONS.map((opt) => {
                  const active = numericFont === opt.value;
                  const shortName = opt.label.split(' — ')[0];
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeNumericFont(opt.value)}
                      aria-pressed={active}
                      className={`px-2 py-1.5 rounded-[10px] border text-left transition-all duration-150 cursor-pointer cc-focus-ring ${
                        active
                          ? 'border-[rgba(184,150,90,0.5)] bg-[#F7F1E5] text-[#3D3830] font-bold'
                          : 'border-[rgba(61,56,48,0.09)] bg-[#FDFBF7] text-[#5C5449] font-medium hover:text-[#3D3830]'
                      }`}
                    >
                      <span className="block text-[10.5px] leading-tight truncate">
                        {shortName}
                      </span>
                      <span
                        className={`block text-[11px] leading-tight text-[#6E665B] mt-0.5 ${CHAT_NUMERIC_FONT_CLASSES[opt.value]}`}
                      >
                        2026 · 14°
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
