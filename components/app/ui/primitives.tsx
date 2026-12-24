import React, { useLayoutEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

/**
 * ============================================================================
 * COSMICCOUNCIL — PHASE 04 DIMENSIONAL MINIMALISM UI PRIMITIVES
 * ============================================================================
 * Single consolidated module preserving file count while establishing the
 * architectural foundation for Phase 10 propagation.
 *
 * Surface Hierarchy (defined in /index.html):
 *   01 Foundation : Warm Ivory (#FAF7F2)
 *   02 Structural : Warm Stone (#EFEAE0 / #F1ECE3)
 *   03 Elevated   : Pure White (#FFFFFF)
 *   04 Feature    : Soft Champagne (#F7F1E5 -> #EFE4CF)
 *   05 Immersive  : Warm Obsidian (#25221E -> #2F2B26, #F4EFE6 ink, #B8965A brass)
 *
 * Proportional Typography Scale:
 *   700 Bold     : Primary actions, active tabs/segments, section/card titles, prominent labels
 *   600 Semibold : Secondary/compact controls, unselected tabs/filters, sidebar/nav items
 *   400-500      : Editorial body copy, descriptions, supporting metadata (AA-safe #6E665B)
 * ============================================================================
 */

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/* ----------------------------------------------------------------------------
   1. SurfaceCard
   ---------------------------------------------------------------------------- */
export type SurfaceLevel = 'foundation' | 'structural' | 'elevated' | 'feature' | 'immersive';
export type SurfaceRadius = 'md' | 'lg' | 'xl' | '2xl';
export type SurfacePadding = 'none' | 'sm' | 'md' | 'lg';

export interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  level?: SurfaceLevel;
  radius?: SurfaceRadius;
  padding?: SurfacePadding;
  interactive?: boolean;
  as?: 'div' | 'section' | 'article' | 'aside';
}

const SURFACE_LEVEL_CLASSES: Record<SurfaceLevel, string> = {
  foundation: 'cc-surface-foundation border border-[var(--cc-border-subtle)]',
  structural: 'cc-surface-structural',
  elevated: 'cc-surface-elevated',
  feature: 'cc-surface-feature',
  immersive: 'cc-surface-immersive',
};

const SURFACE_RADIUS_CLASSES: Record<SurfaceRadius, string> = {
  md: 'rounded-[12px]',
  lg: 'rounded-[16px]',
  xl: 'rounded-[20px]',
  '2xl': 'rounded-[24px]',
};

const SURFACE_PADDING_CLASSES: Record<SurfacePadding, string> = {
  none: '',
  sm: 'p-3.5 sm:p-4',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export const SurfaceCard = React.forwardRef<HTMLDivElement, SurfaceCardProps>(
  (
    {
      level = 'elevated',
      radius = 'lg',
      padding = 'md',
      interactive = false,
      as = 'div',
      className,
      children,
      ...rest
    },
    ref
  ) => {
    const Component = as;
    return (
      <Component
        ref={ref}
        className={cx(
          'min-w-0',
          SURFACE_LEVEL_CLASSES[level],
          SURFACE_RADIUS_CLASSES[radius],
          SURFACE_PADDING_CLASSES[padding],
          interactive &&
            (level === 'immersive'
              ? 'cc-control-transition cc-focus-ring-dark hover:border-[#B8965A]/45 cursor-pointer'
              : 'cc-card-hover cc-focus-ring cursor-pointer'),
          className
        )}
        {...rest}
      >
        {children}
      </Component>
    );
  }
);
SurfaceCard.displayName = 'SurfaceCard';

/* ----------------------------------------------------------------------------
   2. AppButton
   ---------------------------------------------------------------------------- */
export type AppButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'premium' | 'destructive';
export type AppButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface AppButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  loading?: boolean;
  selected?: boolean;
  tone?: 'light' | 'dark';
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const BUTTON_SIZE_CLASSES: Record<AppButtonSize, string> = {
  xs: 'min-h-[32px] px-2.5 py-1.5 text-[11.5px] gap-1.5 rounded-[10px]',
  sm: 'min-h-[36px] px-3.5 py-1.5 text-xs gap-1.5 rounded-[10px]',
  md: 'min-h-[44px] sm:min-h-[40px] px-4 py-2 text-[13.5px] gap-2 rounded-[12px]',
  lg: 'min-h-[48px] sm:min-h-[44px] px-5 py-2.5 text-sm gap-2 rounded-[12px]',
};

function getButtonVariantClasses(
  variant: AppButtonVariant,
  selected: boolean,
  tone: 'light' | 'dark'
): string {
  if (tone === 'dark') {
    switch (variant) {
      case 'primary':
        return cx(
          'font-bold text-[#25221E] bg-[#F4EFE6] border border-[#F4EFE6]/90',
          'shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(37,34,30,0.35)]',
          'hover:bg-[#FFFFFF] active:bg-[#EAE3D7] active:translate-y-[0.5px]',
          selected && 'ring-1 ring-[#B8965A]'
        );
      case 'secondary':
        return cx(
          'font-semibold text-[#F4EFE6] bg-[#332E28] border border-[#F4EFE6]/16',
          'shadow-[inset_0_1px_0_rgba(244,239,230,0.08)]',
          'hover:bg-[#3D3730] hover:border-[#F4EFE6]/26 active:bg-[#2A2621] active:translate-y-[0.5px]',
          selected && 'border-[#B8965A]/70 text-[#F4EFE6] bg-[#3D3730]'
        );
      case 'tertiary':
        return cx(
          'font-semibold text-[#C8C0B4] bg-transparent border border-transparent',
          'hover:text-[#F4EFE6] hover:bg-[#F4EFE6]/10 active:bg-[#F4EFE6]/15',
          selected && 'text-[#F4EFE6] bg-[#F4EFE6]/12 border-[#F4EFE6]/16'
        );
      case 'premium':
        return cx(
          'font-bold text-[#25221E] bg-gradient-to-b from-[#DFC592] to-[#B8965A] border border-[#DFC592]/70',
          'shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_10px_rgba(37,34,30,0.35)]',
          'hover:from-[#E7CFA0] hover:to-[#C29F62] active:translate-y-[0.5px]'
        );
      case 'destructive':
        return cx(
          'font-semibold text-[#FAF7F2] bg-[#7A3E36] border border-[#A94438]/60',
          'hover:bg-[#8C473E] active:bg-[#64312A] active:translate-y-[0.5px]'
        );
    }
  }

  switch (variant) {
    case 'primary':
      return cx(
        'font-bold text-[#FAF7F2] bg-[#4A453D] border border-[#38342E]/85',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_-1px_rgba(61,56,48,0.22),0_1px_2px_rgba(61,56,48,0.12)]',
        'hover:bg-[#38342E] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_4px_10px_-2px_rgba(61,56,48,0.26)]',
        'active:bg-[#2E2B26] active:translate-y-[0.5px]',
        selected && 'bg-[#38342E] ring-1 ring-[#B8965A]/75'
      );
    case 'secondary':
      return cx(
        'font-semibold text-[#3D3830] bg-[#FFFFFF] border border-[rgba(61,56,48,0.14)]',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)]',
        'hover:border-[rgba(61,56,48,0.24)] hover:bg-[#FDFBF7] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_6px_-1px_rgba(61,56,48,0.08)]',
        'active:bg-[#F5F1E9] active:translate-y-[0.5px]',
        selected && 'font-bold border-[#8B7355]/50 bg-[#F7F1E5] text-[#3D3830]'
      );
    case 'tertiary':
      return cx(
        'font-semibold text-[#5C5449] bg-transparent border border-transparent',
        'hover:text-[#3D3830] hover:bg-[#EFEAE0]/75 active:bg-[#E7E0D4]',
        selected && 'font-bold text-[#3D3830] bg-[#EFEAE0] border-[rgba(61,56,48,0.10)]'
      );
    case 'premium':
      return cx(
        'font-bold text-[#3D3830] bg-[linear-gradient(155deg,#F7F1E5_0%,#EFE4CF_100%)] border border-[rgba(184,150,90,0.40)]',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_6px_-1px_rgba(61,56,48,0.08)]',
        'hover:border-[rgba(184,150,90,0.62)] hover:brightness-[0.985] active:translate-y-[0.5px]',
        selected && 'border-[#B8965A] ring-1 ring-[#B8965A]/45'
      );
    case 'destructive':
      return cx(
        'font-semibold text-[#FAF7F2] bg-[#7A3E36] border border-[#64312A]/85',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_3px_rgba(122,62,54,0.22)]',
        'hover:bg-[#64312A] active:bg-[#532822] active:translate-y-[0.5px]',
        selected && 'ring-1 ring-[#A94438]'
      );
  }
}

export const AppButton = React.forwardRef<HTMLButtonElement, AppButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      loading = false,
      selected = false,
      tone = 'light',
      leadingIcon,
      trailingIcon,
      fullWidth = false,
      disabled,
      type = 'button',
      className,
      children,
      ...rest
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-pressed={rest['aria-pressed'] !== undefined ? rest['aria-pressed'] : selected || undefined}
        className={cx(
          'relative inline-flex items-center justify-center whitespace-nowrap shrink-0 select-none cursor-pointer',
          'cc-control-transition cc-btn-press motion-reduce:transition-none',
          tone === 'dark' ? 'cc-focus-ring-dark' : 'cc-focus-ring',
          BUTTON_SIZE_CLASSES[size],
          getButtonVariantClasses(variant, selected, tone),
          fullWidth && 'w-full',
          isDisabled && 'opacity-55 cursor-not-allowed pointer-events-none',
          className
        )}
        {...rest}
      >
        <span
          className={cx(
            'inline-flex items-center justify-center',
            size === 'xs' || size === 'sm' ? 'gap-1.5' : 'gap-2',
            loading && 'opacity-0'
          )}
        >
          {leadingIcon && <span className="shrink-0 flex items-center">{leadingIcon}</span>}
          <span>{children}</span>
          {trailingIcon && <span className="shrink-0 flex items-center">{trailingIcon}</span>}
        </span>
        {loading && (
          <span
            aria-hidden="true"
            className="absolute inset-0 inline-flex items-center justify-center"
          >
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
          </span>
        )}
      </button>
    );
  }
);
AppButton.displayName = 'AppButton';

/* ----------------------------------------------------------------------------
   3. SegmentedControl
   Warm Stone track (#EFEAE0) + crisp Pure White (#FFFFFF) animated active pill
   ---------------------------------------------------------------------------- */
export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<SegmentedOption<T>>;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  value,
  onChange,
  options,
  ariaLabel,
  size = 'md',
  fullWidth = false,
  tone = 'light',
  className,
}: SegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [indicator, setIndicator] = useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  const activeIndex = options.findIndex((o) => o.value === value);

  useLayoutEffect(() => {
    const measure = () => {
      const btn = activeIndex >= 0 ? tabRefs.current[activeIndex] : null;
      const track = trackRef.current;
      if (!btn || !track) {
        setIndicator((prev) => ({ ...prev, ready: false }));
        return;
      }
      setIndicator({
        x: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };
    measure();
    const ro =
      typeof ResizeObserver !== 'undefined' && trackRef.current
        ? new ResizeObserver(measure)
        : null;
    if (ro && trackRef.current) ro.observe(trackRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [activeIndex, options.length]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') {
      return;
    }
    e.preventDefault();
    let next = idx;
    if (e.key === 'Home') {
      next = options.findIndex((o) => !o.disabled);
    } else if (e.key === 'End') {
      for (let i = options.length - 1; i >= 0; i--) {
        if (!options[i].disabled) {
          next = i;
          break;
        }
      }
    } else {
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      for (let step = 1; step <= options.length; step++) {
        const candidate = (idx + delta * step + options.length) % options.length;
        if (!options[candidate].disabled) {
          next = candidate;
          break;
        }
      }
    }
    if (next >= 0 && options[next]) {
      onChange(options[next].value);
      tabRefs.current[next]?.focus();
    }
  };

  const isDark = tone === 'dark';

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cx(
        'relative inline-flex items-center p-1 rounded-[12px] overflow-x-auto no-scrollbar max-w-full',
        isDark
          ? 'bg-[#25221E] border border-[#F4EFE6]/12 shadow-[inset_0_1px_2px_rgba(37,34,30,0.45)]'
          : 'bg-[#EFEAE0] border border-[rgba(61,56,48,0.08)] shadow-[inset_0_1px_2px_rgba(61,56,48,0.06)]',
        fullWidth && 'w-full',
        className
      )}
    >
      {indicator.ready && (
        <span
          aria-hidden="true"
          className={cx(
            'cc-segment-indicator pointer-events-none absolute top-1 bottom-1 left-0 rounded-[9px]',
            'transition-[transform,opacity] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
            isDark
              ? 'bg-[#3A342D] border border-[#F4EFE6]/14 shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_1px_3px_rgba(37,34,30,0.45)]'
              : 'bg-[#FFFFFF] border border-[rgba(61,56,48,0.10)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.08)]'
          )}
          style={{
            width: `${indicator.width}px`,
            transform: `translate3d(${indicator.x}px, 0, 0)`,
          }}
        />
      )}

      {options.map((opt, idx) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={opt.disabled}
            onClick={() => !opt.disabled && onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cx(
              'relative z-10 inline-flex items-center justify-center gap-1.5 rounded-[9px] whitespace-nowrap shrink-0 cursor-pointer',
              'cc-control-transition motion-reduce:transition-none',
              isDark ? 'cc-focus-ring-dark' : 'cc-focus-ring',
              fullWidth && 'flex-1 min-w-0',
              size === 'sm'
                ? 'min-h-[34px] px-3 py-1 text-xs'
                : 'min-h-[38px] sm:min-h-[36px] px-3.5 py-1.5 text-[13px]',
              isActive
                ? cx('font-bold', isDark ? 'text-[#F4EFE6]' : 'text-[#3D3830]')
                : cx(
                    'font-semibold',
                    isDark
                      ? 'text-[#C8C0B4] hover:text-[#F4EFE6]'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  ),
              opt.disabled && 'opacity-45 cursor-not-allowed'
            )}
          >
            {opt.icon && <span className="shrink-0 flex items-center">{opt.icon}</span>}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ----------------------------------------------------------------------------
   4. FilterChip
   Crisp selected vs quiet unselected interactive filter button (never flimsy)
   ---------------------------------------------------------------------------- */
export interface FilterChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  tone?: 'light' | 'dark';
  leadingIcon?: React.ReactNode;
  count?: number;
}

export const FilterChip = React.forwardRef<HTMLButtonElement, FilterChipProps>(
  (
    {
      selected = false,
      tone = 'light',
      leadingIcon,
      count,
      disabled,
      type = 'button',
      className,
      children,
      ...rest
    },
    ref
  ) => {
    const isDark = tone === 'dark';
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        aria-pressed={selected}
        className={cx(
          'inline-flex items-center justify-center gap-1.5 min-h-[36px] sm:min-h-[32px] px-3 py-1.5 rounded-full text-xs whitespace-nowrap shrink-0 cursor-pointer',
          'cc-control-transition cc-btn-press motion-reduce:transition-none',
          isDark ? 'cc-focus-ring-dark' : 'cc-focus-ring',
          isDark
            ? selected
              ? 'font-bold bg-[#F4EFE6] text-[#25221E] border border-[#F4EFE6] shadow-[0_1px_4px_rgba(37,34,30,0.4)]'
              : 'font-semibold bg-[#332E28] text-[#C8C0B4] border border-[#F4EFE6]/16 hover:text-[#F4EFE6] hover:border-[#F4EFE6]/30'
            : selected
              ? 'font-bold bg-[#4A453D] text-[#FAF7F2] border border-[#38342E] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_3px_rgba(61,56,48,0.18)]'
              : 'font-semibold bg-[#FFFFFF] text-[#3D3830] border border-[rgba(61,56,48,0.14)] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(61,56,48,0.04)] hover:bg-[#F7F1E5]/70 hover:border-[rgba(61,56,48,0.24)]',
          disabled && 'opacity-45 cursor-not-allowed pointer-events-none',
          className
        )}
        {...rest}
      >
        {leadingIcon && <span className="shrink-0 flex items-center">{leadingIcon}</span>}
        <span>{children}</span>
        {typeof count === 'number' && (
          <span
            className={cx(
              'tabular-nums text-[11px]',
              isDark
                ? selected
                  ? 'text-[#25221E]/75'
                  : 'text-[#C8C0B4]/80'
                : selected
                  ? 'text-[#FAF7F2]/80'
                  : 'text-[#6E665B]'
            )}
          >
            {count}
          </span>
        )}
      </button>
    );
  }
);
FilterChip.displayName = 'FilterChip';

/* ----------------------------------------------------------------------------
   5. FieldGroup & InputSurface
   Bold prominent label + crisp #FFFFFF input border/focus treatment
   ---------------------------------------------------------------------------- */
export interface FieldGroupProps {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
  children: React.ReactNode;
}

export const FieldGroup: React.FC<FieldGroupProps> = ({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  tone = 'light',
  className,
  children,
}) => {
  const isDark = tone === 'dark';
  return (
    <div className={cx('space-y-1.5 min-w-0', className)}>
      <label
        htmlFor={htmlFor}
        className={cx(
          'block text-[13px] font-bold tracking-[-0.01em]',
          isDark ? 'text-[#F4EFE6]' : 'text-[#3D3830]'
        )}
      >
        {label}
        {required && (
          <span className={cx('ml-0.5', isDark ? 'text-[#DFC592]' : 'text-[#7A3E36]')} aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p
          role="alert"
          className={cx(
            'text-xs font-medium',
            isDark ? 'text-[#E8A59D]' : 'text-[#7A3E36]'
          )}
        >
          {error}
        </p>
      ) : hint ? (
        <p
          className={cx(
            'text-xs font-normal leading-relaxed',
            isDark ? 'text-[#C8C0B4]' : 'text-[#6E665B]'
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export interface InputSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  invalid?: boolean;
  disabled?: boolean;
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md';
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

export const InputSurface: React.FC<InputSurfaceProps> = ({
  invalid = false,
  disabled = false,
  tone = 'light',
  size = 'md',
  leading,
  trailing,
  className,
  children,
  ...rest
}) => {
  const isDark = tone === 'dark';
  return (
    <div
      className={cx(
        'flex items-center gap-2 w-full rounded-[12px] border cc-control-transition motion-reduce:transition-none',
        size === 'sm' ? 'min-h-[36px] px-3 py-1.5 text-xs' : 'min-h-[44px] sm:min-h-[42px] px-3.5 py-2 text-sm',
        isDark
          ? cx(
              'bg-[#25221E] text-[#F4EFE6]',
              invalid
                ? 'border-[#C97368] focus-within:ring-2 focus-within:ring-[#C97368]/30'
                : 'border-[#F4EFE6]/16 hover:border-[#F4EFE6]/28 focus-within:border-[#B8965A] focus-within:ring-2 focus-within:ring-[#B8965A]/25'
            )
          : cx(
              'bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)]',
              invalid
                ? 'border-[#7A3E36] focus-within:ring-2 focus-within:ring-[#7A3E36]/20'
                : 'border-[rgba(61,56,48,0.14)] hover:border-[rgba(61,56,48,0.26)] focus-within:border-[#8B7355] focus-within:ring-2 focus-within:ring-[#B8965A]/25'
            ),
        disabled && 'opacity-55 pointer-events-none',
        className
      )}
      {...rest}
    >
      {leading && <span className="shrink-0 flex items-center text-[#6E665B]">{leading}</span>}
      <div className="flex-1 min-w-0">{children}</div>
      {trailing && <span className="shrink-0 flex items-center text-[#6E665B]">{trailing}</span>}
    </div>
  );
};

/* ----------------------------------------------------------------------------
   6. SkeletonBlock & AnimatedBalanceText (Phase 11 Micro-Interactions)
   Layout-matched warm skeletons & brief tabular balance update transitions
   ---------------------------------------------------------------------------- */
export interface SkeletonBlockProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: 'light' | 'dark';
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  tone = 'light',
  rounded = 'md',
  className,
  ...rest
}) => {
  const radiusClass =
    rounded === 'full'
      ? 'rounded-full'
      : rounded === 'lg'
      ? 'rounded-[16px]'
      : rounded === 'sm'
      ? 'rounded-[8px]'
      : 'rounded-[12px]';
  return (
    <div
      aria-hidden="true"
      className={cx(
        tone === 'dark' ? 'cc-skeleton-dark' : 'cc-skeleton',
        radiusClass,
        className
      )}
      {...rest}
    />
  );
};

export interface AnimatedBalanceTextProps {
  value: string;
  className?: string;
}

export const AnimatedBalanceText: React.FC<AnimatedBalanceTextProps> = ({
  value,
  className,
}) => {
  const [pulseKey, setPulseKey] = useState(0);
  const lastAnimatedRef = useRef<string>(value);
  useLayoutEffect(() => {
    if (lastAnimatedRef.current !== value) {
      lastAnimatedRef.current = value;
      setPulseKey((k) => k + 1);
    }
  }, [value]);

  return (
    <span
      key={pulseKey}
      className={cx(
        'inline-block tabular-nums',
        pulseKey > 0 && 'animate-cc-balance-flash',
        className
      )}
    >
      {value}
    </span>
  );
};
