import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCcw, Clock } from 'lucide-react';
import CustomDatePicker from '../CustomDatePicker';
import {
  type TimeStepUnit,
  formatDateOnlyInTz,
  formatTimeHHmmInTz,
  localPartsToUtcDate,
} from './transitHelpers';

interface TransitDateBarProps {
  referenceDate: Date;
  timezone: string;
  isLivePresent: boolean;
  isRealTime: boolean;
  isLoading: boolean;
  onStep: (unit: TimeStepUnit, delta: number) => void;
  onSetDate: (nextUtcDate: Date) => void;
  onResetNow: () => void;
  theme?: 'default' | 'violet';
}

const STEP_BTN_CLS =
  'inline-flex h-8 min-w-[30px] items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.05] px-1.5 text-[#FAF7F2]/85 hover:bg-white/[0.12] hover:border-white/[0.22] hover:text-[#FAF7F2] transition-colors duration-150 shrink-0';

export const TransitDateBar: React.FC<TransitDateBarProps> = ({
  referenceDate,
  timezone,
  isLivePresent,
  isRealTime,
  isLoading,
  onStep,
  onSetDate,
  onResetNow,
  theme = 'default',
}) => {
  const isViolet = theme === 'violet';
  const dateIso = formatDateOnlyInTz(referenceDate, timezone);
  const timeHHmm = formatTimeHHmmInTz(referenceDate, timezone);

  const handleDatePick = (nextDateIso: string) => {
    if (!nextDateIso) return;
    const resolved = localPartsToUtcDate(nextDateIso, timeHHmm, timezone);
    if (resolved) onSetDate(resolved);
  };

  const handleTimeChange = (nextHHmm: string) => {
    const resolved = localPartsToUtcDate(dateIso, nextHHmm, timezone);
    if (resolved) onSetDate(resolved);
  };

  const datePickerEl = (
    <CustomDatePicker
      value={dateIso}
      onChange={handleDatePick}
      tone={isViolet ? 'violet' : 'obsidian'}
      size="sm"
      minYear={1900}
      maxYear={2100}
      showClear={false}
      ariaLabel="Select transit reference date"
      usePortal
    />
  );

  const timeStepperEl = (
    <div
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg px-0.5 py-0.5 ${
        isViolet
          ? 'border border-white/[0.08] bg-[#12151B]'
          : 'border border-white/[0.14] bg-[#25221E]'
      }`}
    >
      <button
        type="button"
        onClick={() => onStep('hour', -1)}
        aria-label="Step back one hour"
        title="-1 hour"
        className="inline-flex h-7 items-center justify-center rounded px-1 text-[10px] font-bold text-[#C8C0B4] hover:bg-white/[0.08] hover:text-[#FAF7F2] whitespace-nowrap cursor-pointer"
      >
        −1h
      </button>
      <div className="flex items-center gap-0.5 px-0.5">
        <Clock className="h-3 w-3 text-[#D2BD96] shrink-0" aria-hidden="true" />
        <input
          type="time"
          value={timeHHmm}
          onChange={(e) => handleTimeChange(e.target.value)}
          aria-label="Select transit reference time"
          className="w-[54px] sm:w-[58px] bg-transparent text-[11px] font-semibold tabular-nums text-[#FAF7F2] focus:outline-none [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:hidden"
        />
      </div>
      <button
        type="button"
        onClick={() => onStep('hour', 1)}
        aria-label="Step forward one hour"
        title="+1 hour"
        className="inline-flex h-7 items-center justify-center rounded px-1 text-[10px] font-bold text-[#C8C0B4] hover:bg-white/[0.08] hover:text-[#FAF7F2] whitespace-nowrap cursor-pointer"
      >
        +1h
      </button>
    </div>
  );

  const nowButtonEl = (
    <button
      type="button"
      onClick={onResetNow}
      title="Jump to current moment"
      className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border border-[#E6D6B8]/50 bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-2.5 text-[11px] font-bold text-[#171512] shadow-[inset_0_1px_0_rgba(255,250,235,0.65)] hover:brightness-105 transition-all whitespace-nowrap cursor-pointer"
    >
      <RotateCcw className="h-3 w-3" aria-hidden="true" />
      <span>Now</span>
    </button>
  );

  const yearStepButtonsEl = (
    <div className="flex items-center gap-1 tabular-nums shrink-0">
      <button
        type="button"
        onClick={() => onStep('year', -1)}
        aria-label="Step back one year"
        className="inline-flex h-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.05] px-2 text-[10.5px] font-semibold text-[#C8C0B4] hover:bg-white/[0.12] hover:border-white/[0.22] hover:text-[#E6D6B8] transition-colors whitespace-nowrap cursor-pointer"
      >
        −1y
      </button>
      <button
        type="button"
        onClick={() => onStep('year', 1)}
        aria-label="Step forward one year"
        className="inline-flex h-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.05] px-2 text-[10.5px] font-semibold text-[#C8C0B4] hover:bg-white/[0.12] hover:border-white/[0.22] hover:text-[#E6D6B8] transition-colors whitespace-nowrap cursor-pointer"
      >
        +1y
      </button>
    </div>
  );

  return (
    <div
      className={`relative rounded-2xl backdrop-blur-md px-2.5 py-2 sm:px-3 xl:py-1.5 ${
        isViolet
          ? 'bg-[#14181E] border border-white/[0.08]'
          : 'border border-white/[0.13] bg-[#14181E]/72'
      }`}
    >
      {isLoading && (
        <span
          role="status"
          aria-live="polite"
          className={`pointer-events-none absolute -top-2.5 right-3 z-20 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold text-[#E6D6B8] shadow-md backdrop-blur-sm ${
            isViolet
              ? 'border border-white/[0.12] bg-[#161124]/95'
              : 'border border-[#D2BD96]/35 bg-[#14181E]/95'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#D2BD96] animate-pulse" aria-hidden="true" />
          Updating…
        </span>
      )}

      {/* Mobile & Tablet (< xl): Compact toolbar */}
      <div className="flex flex-col gap-1.5 xl:hidden">
        {/* Row 1: Date + Time side by side */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-1 min-w-0">{datePickerEl}</div>
          {timeStepperEl}
        </div>

        {/* Row 2: Even 6-column step strip */}
        <div className="grid grid-cols-6 gap-1">
          <button
            type="button"
            onClick={() => onStep('month', -1)}
            title="Previous month"
            aria-label="Step back one month"
            className={`${STEP_BTN_CLS} w-full px-1`}
          >
            <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStep('week', -1)}
            title="Previous week"
            aria-label="Step back one week"
            className={`${STEP_BTN_CLS} w-full px-1`}
          >
            <ChevronLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="text-[10.5px] font-semibold">7d</span>
          </button>
          <button
            type="button"
            onClick={() => onStep('day', -1)}
            title="Previous day"
            aria-label="Step back one day"
            className={`${STEP_BTN_CLS} w-full px-1`}
          >
            <ChevronLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="text-[10.5px] font-semibold">1d</span>
          </button>
          <button
            type="button"
            onClick={() => onStep('day', 1)}
            title="Next day"
            aria-label="Step forward one day"
            className={`${STEP_BTN_CLS} w-full px-1`}
          >
            <span className="text-[10.5px] font-semibold">1d</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStep('week', 1)}
            title="Next week"
            aria-label="Step forward one week"
            className={`${STEP_BTN_CLS} w-full px-1`}
          >
            <span className="text-[10.5px] font-semibold">7d</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStep('month', 1)}
            title="Next month"
            aria-label="Step forward one month"
            className={`${STEP_BTN_CLS} w-full px-1`}
          >
            <ChevronsRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Row 3: Compact ±1y & Now */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {yearStepButtonsEl}
          {nowButtonEl}
        </div>
      </div>

      {/* Desktop (xl+): Single-row observatory control bar */}
      <div className="hidden xl:block">
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          {/* Backward steps */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onStep('month', -1)}
              title="Previous month"
              aria-label="Step back one month"
              className={STEP_BTN_CLS}
            >
              <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="ml-0.5 text-[10px] font-semibold">1M</span>
            </button>
            <button
              type="button"
              onClick={() => onStep('week', -1)}
              title="Previous week"
              aria-label="Step back one week"
              className={STEP_BTN_CLS}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-[10px] font-semibold">7d</span>
            </button>
            <button
              type="button"
              onClick={() => onStep('day', -1)}
              title="Previous day"
              aria-label="Step back one day"
              className={STEP_BTN_CLS}
            >
              <ChevronLeft className="h-3 w-3" aria-hidden="true" />
              <span className="text-[10px] font-semibold">1d</span>
            </button>
          </div>

          {/* Center date & time controls */}
          <div className="flex items-center justify-center gap-1 min-w-0">
            <div className="w-[126px] shrink-0">{datePickerEl}</div>
            {timeStepperEl}
          </div>

          {/* Forward steps + Reset */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onStep('day', 1)}
              title="Next day"
              aria-label="Step forward one day"
              className={STEP_BTN_CLS}
            >
              <span className="text-[10px] font-semibold">1d</span>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onStep('week', 1)}
              title="Next week"
              aria-label="Step forward one week"
              className={STEP_BTN_CLS}
            >
              <span className="text-[10px] font-semibold">7d</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onStep('month', 1)}
              title="Next month"
              aria-label="Step forward one month"
              className={STEP_BTN_CLS}
            >
              <span className="mr-0.5 text-[10px] font-semibold">1M</span>
              <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {yearStepButtonsEl}
            <div className="ml-0.5">{nowButtonEl}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
