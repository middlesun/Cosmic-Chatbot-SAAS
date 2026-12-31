import React from 'react';
import type { ReadingMode } from '../../../lib/dualReading';
import Tooltip from '../Tooltip';

interface ReadingModeButtonProps {
  /** The mode currently being rendered (always reflects truthful effectiveMode). */
  effectiveMode: ReadingMode;
  /** Called when the user taps to switch to the opposite mode. */
  onToggle: (nextMode: ReadingMode) => void;
  /** Visual density: 'toolbar' for chat header toolbar, 'compact' for per-message header. */
  variant?: 'toolbar' | 'compact';
  /** Disabled state (e.g. while streaming or unavailable on historical reply). */
  disabled?: boolean;
  /** Clear accessible explanation when switching to Essence is unavailable. */
  unavailableReason?: string | null;
  className?: string;
}

/**
 * Single compact, tactile, stateful reading-mode control shared by the Chat toolbar
 * and per-message headers. Fixed minimum width prevents horizontal layout shift
 * when switching between **Essence** ('simple') and **Analysis** ('detailed').
 */
export const ReadingModeButton: React.FC<ReadingModeButtonProps> = ({
  effectiveMode,
  onToggle,
  variant = 'toolbar',
  disabled = false,
  unavailableReason = null,
  className = '',
}) => {
  const isEssence = effectiveMode === 'simple';
  const nextMode: ReadingMode = isEssence ? 'detailed' : 'simple';
  const label = isEssence ? 'Essence' : 'Analysis';
  const isLockedUnavailable = Boolean(unavailableReason && !isEssence);
  const isInteractive = !disabled && !isLockedUnavailable;

  const accessibleTitle = isLockedUnavailable
    ? unavailableReason || 'Essence view is unavailable for this response.'
    : isEssence
      ? 'Showing Essence (concise view). Tap to switch to Analysis.'
      : 'Showing Analysis (full reading). Tap to switch to Essence.';

  const dimensionClass =
    variant === 'compact'
      ? 'min-w-[82px] h-[26px] px-2.5 text-[11px] rounded-[9px]'
      : 'min-w-[92px] h-[30px] px-2.5 text-[11.5px] rounded-[10px]';

  const surfaceClass = isEssence
    ? 'border-[rgba(184,150,90,0.45)] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_3px_rgba(61,56,48,0.08)]'
    : isLockedUnavailable
      ? 'bg-[#F1ECE3]/55 border-[rgba(61,56,48,0.12)] text-[#8B8275] shadow-none'
      : 'bg-[#FFFFFF] border-[rgba(61,56,48,0.14)] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.06)]';

  const interactiveClass = isInteractive
    ? isEssence
      ? 'hover:border-[rgba(184,150,90,0.68)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_2px_6px_rgba(61,56,48,0.11)] active:translate-y-[0.5px] cursor-pointer'
      : 'hover:bg-[#FAF7F2] hover:border-[rgba(61,56,48,0.24)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_6px_rgba(61,56,48,0.09)] active:translate-y-[0.5px] cursor-pointer'
    : isLockedUnavailable
      ? 'cursor-default'
      : 'opacity-70 cursor-not-allowed';

  return (
    <Tooltip content={accessibleTitle} placement="top" className="shrink-0">
      <button
        type="button"
        onClick={() => {
          if (!isInteractive) return;
          onToggle(nextMode);
        }}
        disabled={!isInteractive}
        aria-disabled={!isInteractive}
        aria-pressed={isEssence}
        aria-label={accessibleTitle}
        data-reading-mode={effectiveMode}
        style={
          isEssence
            ? { background: 'linear-gradient(155deg, #F7F1E5 0%, #EFE4CF 100%)' }
            : undefined
        }
        className={`inline-flex items-center justify-center gap-1.5 border font-semibold whitespace-nowrap shrink-0 transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] cc-focus-ring select-none ${dimensionClass} ${surfaceClass} ${interactiveClass} ${className}`}
      >
        <span
          aria-hidden="true"
          className={`h-[7px] w-[7px] rounded-full shrink-0 transition-colors duration-150 ${
            isEssence
              ? 'bg-[#B8965A] ring-[1.5px] ring-[rgba(184,150,90,0.28)]'
              : isLockedUnavailable
                ? 'border border-[rgba(139,130,117,0.45)] bg-transparent'
                : 'border-[1.5px] border-[#8B7355] bg-transparent'
          }`}
        />
        <span className="leading-none">{label}</span>
        {!isLockedUnavailable && (
          <span
            aria-hidden="true"
            className="text-[9px] leading-none text-[#8B7355] opacity-80"
          >
            ⇅
          </span>
        )}
      </button>
    </Tooltip>
  );
};
