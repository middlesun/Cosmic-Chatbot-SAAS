import React from 'react';
import { CI_BENTO_GRID } from '../intelligenceDesignTokens';

/**
 * Reusable, CI-only tactical workstation primitives.
 * - Zero external dependencies; safe inside `@container ci-panel`.
 * - Preserves CosmicCouncil Warm Obsidian, Aged Brass, Pure White, and Warm Ivory dimensionality.
 * - Avoids forced vertical stretching voids; hugs content with deliberate alignment.
 */

export type TacticalTone = 'neutral' | 'supportive' | 'mixed' | 'constrained' | 'brass';

export interface TacticalHeroBandProps {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  /** Optional subtle Aged Brass top accent edge for primary focal anchors */
  brassEdge?: boolean;
  /** Optional background media or scrim node rendered strictly behind content */
  backdrop?: React.ReactNode;
  compact?: boolean;
  className?: string;
  headerClassName?: string;
  children?: React.ReactNode;
}

/**
 * Compact Warm Obsidian analytical anchor container.
 * Hugs its content height without `flex-col justify-between` empty dark voids.
 */
export const TacticalHeroBand: React.FC<TacticalHeroBandProps> = ({
  eyebrow,
  title,
  subtitle,
  actions,
  brassEdge = false,
  backdrop,
  compact = false,
  className = '',
  headerClassName = '',
  children,
}) => {
  return (
    <section
      className={[
        'relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#25221E] via-[#2A2622] to-[#2F2B26]',
        'text-[#F4EFE6] border border-[#3D3830]/30',
        'shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_6px_18px_-10px_rgba(37,34,30,0.38)]',
        compact ? 'px-3.5 py-3 sm:px-4 sm:py-3.5' : 'px-4 py-3.5 sm:px-5 sm:py-4',
        brassEdge ? 'before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-[#C5A357]/75 before:to-transparent' : '',
        'min-w-0',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {backdrop}
      <div className="relative z-10 flex flex-col gap-3 min-w-0">
        <div
          className={[
            'flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between min-w-0',
            headerClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            {eyebrow && (
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#C5A357]">
                {eyebrow}
              </div>
            )}
            <div className="min-w-0 text-[18px] sm:text-[20px] font-bold leading-tight tracking-[-0.015em] text-[#F4EFE6]">
              {title}
            </div>
            {subtitle && (
              <div className="text-[12.5px] font-normal leading-snug text-[#F4EFE6]/78">
                {subtitle}
              </div>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>
        {children && <div className="min-w-0">{children}</div>}
      </div>
    </section>
  );
};

export interface CompactMetricItem {
  id?: string;
  label: React.ReactNode;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  tone?: TacticalTone;
  onClick?: () => void;
  ariaLabel?: string;
}

export interface CompactMetricRailProps {
  items: CompactMetricItem[];
  surface?: 'obsidian' | 'light';
  divided?: boolean;
  className?: string;
}

const OBSIDIAN_TONE_VALUE: Record<TacticalTone, string> = {
  neutral: 'text-[#F4EFE6]',
  supportive: 'text-[#7BC4A2]',
  mixed: 'text-[#DFC178]',
  constrained: 'text-[#E39A8F]',
  brass: 'text-[#D7B96E]',
};

const LIGHT_TONE_VALUE: Record<TacticalTone, string> = {
  neutral: 'text-[#3D3830]',
  supportive: 'text-[#245A42]',
  mixed: 'text-[#7A5E28]',
  constrained: 'text-[#8C392E]',
  brass: 'text-[#8B6D34]',
};

/**
 * Responsive 4-column desktop / 2x2 mobile metric strip.
 * Includes explicit Tailwind `grid` alongside `ci-cq-grid-4-kpi` as defense-in-depth.
 */
export const CompactMetricRail: React.FC<CompactMetricRailProps> = ({
  items,
  surface = 'obsidian',
  divided = false,
  className = '',
}) => {
  const isObsidian = surface === 'obsidian';

  return (
    <div
      className={[
        'grid ci-cq-grid-4-kpi min-w-0',
        divided ? 'gap-0 overflow-hidden rounded-xl border' : 'gap-2.5',
        divided && isObsidian ? 'border-[#F4EFE6]/12 bg-[#332E28]/70' : '',
        divided && !isObsidian ? 'border-[#3D3830]/12 bg-[#FFFFFF]' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {items.map((item, idx) => {
        const tone = item.tone ?? 'neutral';
        const valueColor = isObsidian ? OBSIDIAN_TONE_VALUE[tone] : LIGHT_TONE_VALUE[tone];
        const cellBase = divided
          ? isObsidian
            ? 'px-3 py-2.5 border-[#F4EFE6]/10'
            : 'px-3 py-2.5 border-[#3D3830]/10'
          : isObsidian
          ? 'rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/75 shadow-[inset_0_1px_0_rgba(244,239,230,0.06)] px-3 py-2.5'
          : 'rounded-xl border border-[#3D3830]/12 bg-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(61,56,48,0.03)] px-3 py-2.5';

        const dividerBorder = divided
          ? idx > 0
            ? 'border-t sm:border-t-0 sm:border-l'
            : ''
          : '';

        const interactiveCls = item.onClick
          ? isObsidian
            ? 'text-left transition-colors hover:bg-[#3B352E] hover:border-[#C5A357]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A357] cursor-pointer'
            : 'text-left transition-colors hover:bg-[#F7F3EC] hover:border-[#3D3830]/24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A357] cursor-pointer'
          : '';

        const content = (
          <>
            <div
              className={[
                'text-[11px] font-bold uppercase tracking-[0.06em] truncate',
                isObsidian ? 'text-[#C8C0B4]' : 'text-[#5C5449]',
              ].join(' ')}
            >
              {item.label}
            </div>
            <div
              className={[
                'ci-num tabular-nums mt-0.5 text-[14px] sm:text-[15px] font-bold leading-snug break-words',
                valueColor,
              ].join(' ')}
            >
              {item.value}
            </div>
            {item.subtext && (
              <div
                className={[
                  'mt-0.5 text-[11px] font-medium leading-tight truncate',
                  isObsidian ? 'text-[#F4EFE6]/68' : 'text-[#6E665B]',
                ].join(' ')}
              >
                {item.subtext}
              </div>
            )}
          </>
        );

        const key = item.id ?? (typeof item.label === 'string' ? item.label : `metric-${idx}`);

        if (item.onClick) {
          return (
            <button
              key={key}
              type="button"
              onClick={item.onClick}
              aria-label={item.ariaLabel}
              className={`min-w-0 ${cellBase} ${dividerBorder} ${interactiveCls}`}
            >
              {content}
            </button>
          );
        }

        return (
          <div key={key} className={`min-w-0 ${cellBase} ${dividerBorder}`}>
            {content}
          </div>
        );
      })}
    </div>
  );
};

export interface AnalyticalSectionStripItem {
  id?: string;
  label: React.ReactNode;
  value: React.ReactNode;
  detail?: React.ReactNode;
  tone?: TacticalTone;
}

export interface AnalyticalSectionStripProps {
  items: AnalyticalSectionStripItem[];
  className?: string;
}

/**
 * Pure White hairline-bordered horizontal analytical summary strip.
 * Replaces low-contrast 10px muted summary bars with bold, scannable keys and values.
 */
export const AnalyticalSectionStrip: React.FC<AnalyticalSectionStripProps> = ({
  items,
  className = '',
}) => {
  return (
    <div
      className={[
        'min-w-0 overflow-hidden rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF]',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.04)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className={[
          'grid grid-cols-1 divide-y divide-[#3D3830]/10',
          items.length === 2 ? 'sm:grid-cols-2 sm:divide-y-0 sm:divide-x' : '',
          items.length === 3 ? 'sm:grid-cols-3 sm:divide-y-0 sm:divide-x' : '',
          items.length >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4 sm:divide-y-0 sm:divide-x' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {items.map((item, idx) => {
          const tone = item.tone ?? 'neutral';
          return (
            <div
              key={item.id ?? (typeof item.label === 'string' ? item.label : `strip-${idx}`)}
              className="min-w-0 px-3.5 py-2.5 sm:px-4 sm:py-3"
            >
              <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#5C5449]">
                {item.label}
              </div>
              <div
                className={`ci-num tabular-nums mt-0.5 text-[13.5px] font-bold leading-snug ${LIGHT_TONE_VALUE[tone]}`}
              >
                {item.value}
              </div>
              {item.detail && (
                <div className="mt-0.5 text-[11.5px] font-medium leading-snug text-[#6E665B]">
                  {item.detail}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface ProportionateBentoRowProps {
  variant?: 'asymmetric' | 'balanced' | 'three';
  className?: string;
  children: React.ReactNode;
}

/**
 * Content-proportionate responsive container-query row defaulting to `items-start`
 * so neighboring panels hug their real content heights instead of stretching into hollow voids.
 */
export const ProportionateBentoRow: React.FC<ProportionateBentoRowProps> = ({
  variant = 'asymmetric',
  className = '',
  children,
}) => {
  const layoutCls =
    variant === 'balanced'
      ? CI_BENTO_GRID.twoColBalancedStart
      : variant === 'three'
      ? CI_BENTO_GRID.threeColStart
      : CI_BENTO_GRID.twoColAsymmetricStart;

  return <div className={`${layoutCls} min-w-0 ${className}`}>{children}</div>;
};
