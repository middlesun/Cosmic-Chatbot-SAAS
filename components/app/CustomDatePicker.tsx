import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (nextDate: string) => void;
  placeholder?: string;
  required?: boolean;
  ariaLabel?: string;
  minYear?: number;
  maxYear?: number;
  surface?: 'canvas' | 'elevated';
  tone?: 'light' | 'obsidian';
  size?: 'xs' | 'sm' | 'md';
  align?: 'left' | 'right';
  showClear?: boolean;
  usePortal?: boolean;
  boldTrigger?: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatDisplayDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return `${String(parsed.day).padStart(2, '0')} ${SHORT_MONTHS[parsed.month]} ${parsed.year}`;
}

const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date of birth',
  required = false,
  ariaLabel = 'Select date',
  minYear = 1920,
  maxYear = new Date().getFullYear(),
  surface = 'canvas',
  tone = 'light',
  size = 'md',
  align = 'left',
  showClear = true,
  usePortal = false,
  boldTrigger = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const parsed = useMemo(() => parseIsoDate(value), [value]);

  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'days' | 'months' | 'years'>('days');
  const [viewYear, setViewYear] = useState<number>(() => parsed?.year || 1995);
  const [viewMonth, setViewMonth] = useState<number>(() => parsed?.month ?? 0);
  const [inCiWorkspace, setInCiWorkspace] = useState(false);
  const [portalCoords, setPortalCoords] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!boldTrigger && containerRef.current?.closest('.ci-workspace')) {
      setInCiWorkspace(true);
    }
  }, [boldTrigger]);

  const useBoldControls = Boolean(boldTrigger || inCiWorkspace);

  const updatePortalPosition = useCallback(() => {
    if (!usePortal || !containerRef.current || typeof window === 'undefined') return;
    const rect = containerRef.current.getBoundingClientRect();
    const popupWidth = Math.min(308, Math.max(240, window.innerWidth - 24));
    const estimatedHeight = 350;
    const rawLeft = align === 'right' ? rect.right - popupWidth : rect.left;
    const clampedLeft = Math.max(12, Math.min(rawLeft, window.innerWidth - popupWidth - 12));
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow < estimatedHeight && rect.top > estimatedHeight + 16
        ? Math.max(12, rect.top - estimatedHeight - 6)
        : rect.bottom + 6;
    setPortalCoords({ top, left: clampedLeft });
  }, [align, usePortal]);

  useLayoutEffect(() => {
    if (!isOpen || !usePortal) return;
    updatePortalPosition();
    window.addEventListener('resize', updatePortalPosition);
    window.addEventListener('scroll', updatePortalPosition, true);
    return () => {
      window.removeEventListener('resize', updatePortalPosition);
      window.removeEventListener('scroll', updatePortalPosition, true);
    };
  }, [isOpen, updatePortalPosition, usePortal]);

  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
  }, [parsed]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const targetNode = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(targetNode) &&
        (!popupRef.current || !popupRef.current.contains(targetNode))
      ) {
        setIsOpen(false);
        setViewMode('days');
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setViewMode('days');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first grid: Mon=0 .. Sun=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const yearsList = useMemo(() => {
    const arr: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      arr.push(y);
    }
    return arr;
  }, [minYear, maxYear]);

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const stepMonth = (delta: number) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear = Math.max(minYear, viewYear - 1);
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear = Math.min(maxYear, viewYear + 1);
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
  };

  const sizeClasses =
    size === 'xs'
      ? 'min-h-[30px] px-2 py-1 text-[11px] gap-1.5 rounded-lg'
      : size === 'sm'
      ? 'min-h-[36px] px-3 py-1.5 text-xs gap-2 rounded-xl'
      : 'min-h-[44px] px-3.5 py-2.5 text-sm gap-2 rounded-xl';

  const toneClasses =
    tone === 'obsidian'
      ? 'border-[rgba(244,239,230,0.12)] bg-[#25221E]/95 text-[#F4EFE6] cc-focus-ring-dark shadow-[inset_0_1px_0_rgba(244,239,230,0.06)] hover:border-[#B8965A]/60'
      : surface === 'elevated'
      ? 'border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] text-[#3D3830] cc-focus-ring shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_1px_2px_rgba(61,56,48,0.05)] hover:border-[rgba(61,56,48,0.28)] hover:bg-[#FDFBF7]'
      : 'border-[rgba(61,56,48,0.14)] bg-[#FAF7F2] text-[#3D3830] cc-focus-ring hover:border-[rgba(61,56,48,0.28)]';

  const calendarPopup = isOpen ? (
    <div
      ref={popupRef}
      data-popover-keep-open="true"
      style={
        usePortal && portalCoords
          ? { position: 'fixed', top: `${portalCoords.top}px`, left: `${portalCoords.left}px`, zIndex: 90 }
          : undefined
      }
      className={`animate-cc-dropdown-down ${
        usePortal
          ? 'w-[308px] max-w-[calc(100vw-24px)]'
          : `absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full mt-2 z-50 w-[308px] max-w-[calc(100vw-2rem)]`
      } rounded-[16px] border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_18px_42px_-12px_rgba(61,56,48,0.18),0_4px_12px_-4px_rgba(61,56,48,0.07)] p-4`}
    >
          {/* Calendar Header: Quick Month & Year Jump */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#3D3830]/10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'months' ? 'days' : 'months'))}
                className={`rounded-[8px] px-2.5 py-1 text-xs cc-control-transition cc-focus-ring motion-reduce:transition-none ${
                  viewMode === 'months'
                    ? 'font-bold bg-[#4A453D] text-[#FAF7F2]'
                    : 'font-semibold bg-[#EFEAE0] text-[#3D3830] hover:bg-[#E7E0D4]'
                }`}
              >
                {MONTH_NAMES[viewMonth]}
              </button>
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'years' ? 'days' : 'years'))}
                className={`rounded-[8px] px-2.5 py-1 text-xs font-mono tabular-nums cc-control-transition cc-focus-ring motion-reduce:transition-none ${
                  viewMode === 'years'
                    ? 'font-bold bg-[#4A453D] text-[#FAF7F2]'
                    : 'font-semibold bg-[#EFEAE0] text-[#3D3830] hover:bg-[#E7E0D4]'
                }`}
              >
                {viewYear}
              </button>
            </div>

            {viewMode === 'days' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  aria-label="Previous month"
                  className="p-1.5 rounded-lg text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  aria-label="Next month"
                  className="p-1.5 rounded-lg text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* View 1: Fast Month Selector */}
          {viewMode === 'months' && (
            <div className="grid grid-cols-3 gap-1.5 pt-3">
              {SHORT_MONTHS.map((mLabel, mIdx) => {
                const active = mIdx === viewMonth;
                return (
                  <button
                    key={mLabel}
                    type="button"
                    onClick={() => {
                      setViewMonth(mIdx);
                      setViewMode('days');
                    }}
                    className={`rounded-xl py-2 text-xs ${
                      useBoldControls ? (active ? 'font-bold' : 'font-semibold') : 'font-medium'
                    } transition-colors ${
                      active
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                    }`}
                  >
                    {mLabel}
                  </button>
                );
              })}
            </div>
          )}

          {/* View 2: Fast Scrollable Year Selector */}
          {viewMode === 'years' && (
            <div className="grid grid-cols-4 gap-1.5 pt-3 max-h-56 overflow-y-auto pr-1">
              {yearsList.map((yr) => {
                const active = yr === viewYear;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setViewYear(yr);
                      setViewMode('months');
                    }}
                    className={`rounded-xl py-1.5 text-xs font-mono tabular-nums transition-colors ${
                      active
                        ? `bg-[#4A453D] text-[#FAF7F2] ${useBoldControls ? 'font-bold' : 'font-medium'}`
                        : `text-[#3D3830] hover:bg-[#F1ECE3] ${useBoldControls ? 'font-semibold' : ''}`
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          )}

          {/* View 3: Day Grid */}
          {viewMode === 'days' && (
            <div className="pt-3 space-y-1.5">
              <div className="grid grid-cols-7 text-center">
                {WEEKDAYS.map((wd) => (
                  <span
                    key={wd}
                    className="py-1 text-[11px] font-semibold text-[#6E665B] tracking-wide"
                  >
                    {wd}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell.day || !cell.iso) {
                    return <div key={`empty-${idx}`} className="h-8" />;
                  }
                  const isSelected = cell.iso === value;
                  const isToday = cell.iso === todayIso;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => {
                        onChange(cell.iso!);
                        setIsOpen(false);
                        setViewMode('days');
                      }}
                      className={`h-8 w-full rounded-[10px] text-xs font-mono tabular-nums cc-control-transition cc-focus-ring motion-reduce:transition-none ${
                        isSelected
                          ? 'font-bold bg-[#4A453D] text-[#FAF7F2] shadow-[0_1px_3px_rgba(61,56,48,0.18)]'
                          : isToday
                          ? 'font-bold border border-[#B8965A] bg-[#F7F1E5]/60 text-[#3D3830] hover:bg-[#EFEAE0]'
                          : 'font-medium text-[#3D3830] hover:bg-[#EFEAE0]'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Quick Actions */}
          <div className="mt-3 pt-2.5 border-t border-[#3D3830]/10 flex items-center justify-between text-[11px]">
            {showClear ? (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
                className="font-semibold text-[#6E665B] hover:text-[#3D3830] cc-control-transition cc-focus-ring rounded px-1 py-0.5 cursor-pointer"
              >
                Clear
              </button>
            ) : (
              <span className="text-[11px] font-normal text-[#6E665B]">Select analysis date</span>
            )}
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setIsOpen(false);
              }}
              className="font-bold text-[#3D3830] hover:text-[#2E2B26] cc-control-transition cc-focus-ring rounded px-1 py-0.5 cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>
  ) : null;

  return (
    <div ref={containerRef} data-popover-keep-open="true" className="relative w-full">
      {/* Hidden native input keeps browser form required validation working cleanly */}
      {required && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only pointer-events-none"
        />
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setViewMode('days');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
            setViewMode('days');
          }
        }}
        className={`w-full flex items-center justify-between border cursor-pointer cc-control-transition motion-reduce:transition-none ${sizeClasses} ${
          useBoldControls ? 'font-bold' : value ? 'font-semibold' : 'font-medium'
        } ${toneClasses}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Calendar
            className={`${size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} ${
              tone === 'obsidian' ? 'text-[#B8965A]' : 'text-[#6E665B]'
            } shrink-0`}
          />
          <span
            className={`truncate ${
              value
                ? `font-mono tabular-nums ${tone === 'obsidian' ? 'text-[#F4EFE6]' : 'text-[#3D3830]'}`
                : tone === 'obsidian'
                ? 'text-[#C8C0B4]'
                : 'text-[#6E665B]'
            }`}
          >
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {showClear && value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              aria-label="Clear date"
              className={`p-0.5 rounded cc-control-transition ${
                tone === 'obsidian'
                  ? 'text-[#C8C0B4] hover:text-[#F4EFE6] cc-focus-ring-dark'
                  : 'text-[#6E665B] hover:text-[#3D3830] cc-focus-ring'
              }`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={`${size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} ${
              tone === 'obsidian' ? 'text-[#C8C0B4]' : 'text-[#6E665B]'
            } transition-transform duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {calendarPopup &&
        (usePortal && typeof document !== 'undefined'
          ? createPortal(calendarPopup, document.body)
          : calendarPopup)}
    </div>
  );
};

export default CustomDatePicker;
