import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export interface ResearchSectionHeaderProps {
  eyebrow: string;
  headline: string;
  description?: string;
  primaryCtaLabel?: string;
  primaryCtaTo?: string;
  onPrimaryCtaClick?: () => void;
  secondaryCtaLabel?: string;
  secondaryCtaTo?: string;
  onSecondaryCtaClick?: () => void;
  align?: 'left' | 'center';
  theme?: 'light' | 'dark';
  className?: string;
}

export const ResearchSectionHeader: React.FC<ResearchSectionHeaderProps> = ({
  eyebrow,
  headline,
  description,
  primaryCtaLabel,
  primaryCtaTo,
  onPrimaryCtaClick,
  secondaryCtaLabel,
  secondaryCtaTo,
  onSecondaryCtaClick,
  align = 'left',
  theme = 'light',
  className = '',
}) => {
  const isDark = theme === 'dark';
  const alignCls = align === 'center' ? 'mx-auto text-center items-center' : 'text-left items-start';

  const renderPrimaryButton = () => {
    if (!primaryCtaLabel) return null;
    const baseCls = isDark
      ? 'inline-flex items-center gap-2 rounded-lg bg-[#B8965A] px-5 py-2.5 text-sm font-medium text-[#1F2229] hover:bg-[#C9A86C] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center gap-2 rounded-lg bg-[#4A453D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0 cursor-pointer';

    if (primaryCtaTo) {
      return (
        <Link to={primaryCtaTo} className={baseCls}>
          <span>{primaryCtaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      );
    }
    return (
      <button type="button" onClick={onPrimaryCtaClick} className={baseCls}>
        <span>{primaryCtaLabel}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  };

  const renderSecondaryButton = () => {
    if (!secondaryCtaLabel) return null;
    const baseCls = isDark
      ? 'inline-flex items-center gap-2 rounded-lg border border-white/18 bg-white/5 px-5 py-2.5 text-sm font-medium text-[#F4EFE6] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center gap-2 rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-5 py-2.5 text-sm font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0 cursor-pointer';

    if (secondaryCtaTo) {
      return (
        <Link to={secondaryCtaTo} className={baseCls}>
          <span>{secondaryCtaLabel}</span>
        </Link>
      );
    }
    return (
      <button type="button" onClick={onSecondaryCtaClick} className={baseCls}>
        <span>{secondaryCtaLabel}</span>
      </button>
    );
  };

  return (
    <div className={`flex flex-col max-w-3xl gap-3.5 ${alignCls} ${className}`}>
      <p
        className={`font-research-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] ${
          isDark ? 'text-[#B8965A]' : 'text-[#725C3F]'
        }`}
      >
        {eyebrow}
      </p>
      <h2
        className={`font-research-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.12] ${
          isDark ? 'text-[#F4EFE6]' : 'text-[#3D3830]'
        }`}
        style={{ textWrap: 'balance' }}
      >
        {headline}
      </h2>
      {description && (
        <p
          className={`font-research-body text-sm sm:text-base leading-relaxed ${
            isDark ? 'text-[#C8C0B4]' : 'text-[#5C5449]'
          }`}
        >
          {description}
        </p>
      )}
      {(primaryCtaLabel || secondaryCtaLabel) && (
        <div className="flex flex-wrap items-center gap-3 pt-1.5">
          {renderPrimaryButton()}
          {renderSecondaryButton()}
        </div>
      )}
    </div>
  );
};

export interface ObservatoryBannerShellProps {
  children: React.ReactNode;
  className?: string;
  tone?: 'warm' | 'dark';
}

export const ObservatoryBannerShell: React.FC<ObservatoryBannerShellProps> = ({
  children,
  className = '',
  tone = 'warm',
}) => {
  const isDark = tone === 'dark';

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border ${
        isDark
          ? 'border-white/12 bg-gradient-to-br from-[#1F2229] via-[#242833] to-[#1A1D24] text-[#F4EFE6]'
          : 'border-[#3D3830]/12 bg-gradient-to-br from-[#FDFBF7] via-[#F5EFE5] to-[#EAE1D2] text-[#3D3830]'
      } ${className}`}
    >
      {/* Subtle Scientific Orbital Coordinate Backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 900 420"
        fill="none"
        className="pointer-events-none absolute right-0 top-0 h-full w-auto max-w-none opacity-45"
      >
        <circle
          cx="700"
          cy="190"
          r="260"
          stroke={isDark ? '#B8965A' : '#8B7355'}
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="700"
          cy="190"
          r="190"
          stroke={isDark ? '#F4EFE6' : '#3D3830'}
          strokeOpacity="0.10"
          strokeWidth="1"
        />
        <circle
          cx="700"
          cy="190"
          r="118"
          stroke={isDark ? '#B8965A' : '#B8965A'}
          strokeOpacity="0.24"
          strokeWidth="1"
        />
        <path
          d="M420 190H900M700 -40V420"
          stroke={isDark ? '#F4EFE6' : '#3D3830'}
          strokeOpacity="0.06"
          strokeWidth="1"
        />
        <circle cx="582" cy="190" r="3" fill="#B8965A" fillOpacity="0.55" />
        <circle cx="798" cy="31" r="3.5" fill="#B8965A" fillOpacity="0.5" />
        <circle cx="834" cy="324" r="2.5" fill={isDark ? '#F4EFE6' : '#3D3830'} fillOpacity="0.35" />
      </svg>

      <div className="relative z-10">{children}</div>
    </div>
  );
};

export interface AnalyticalCardProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  meta?: string;
  visual?: React.ReactNode;
  className?: string;
}

export const AnalyticalCard: React.FC<AnalyticalCardProps> = ({
  title,
  description,
  icon,
  meta,
  visual,
  className = '',
}) => {
  return (
    <article
      className={`rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 flex flex-col justify-between gap-5 transition-colors hover:border-[#3D3830]/25 ${className}`}
    >
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          {icon && (
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3] text-[#3D3830]">
              {icon}
            </span>
          )}
          {meta && (
            <span className="font-research-mono text-[11px] text-[#665E53] tabular-nums">
              {meta}
            </span>
          )}
        </div>
        <div className="space-y-1.5">
          <h3 className="font-research-display text-lg font-semibold text-[#3D3830] leading-snug">
            {title}
          </h3>
          <p className="font-research-body text-sm leading-relaxed text-[#5C5449]">
            {description}
          </p>
        </div>
      </div>

      {visual && (
        <div className="pt-4 border-t border-[#3D3830]/10">{visual}</div>
      )}
    </article>
  );
};

export interface EpistemicNoteProps {
  children: React.ReactNode;
  theme?: 'light' | 'dark';
  className?: string;
}

export const EpistemicNote: React.FC<EpistemicNoteProps> = ({
  children,
  theme = 'light',
  className = '',
}) => {
  return (
    <p
      className={`font-research-body text-xs leading-relaxed ${
        theme === 'dark' ? 'text-[#B0A89C]' : 'text-[#665E53]'
      } ${className}`}
    >
      {children}
    </p>
  );
};
