import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export interface HomeSectionHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  onActionClick?: () => void;
  rightSlot?: React.ReactNode;
  tone?: 'light' | 'dark';
}

export const HomeSectionHeading: React.FC<HomeSectionHeadingProps> = ({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  actionTo,
  onActionClick,
  rightSlot,
  tone = 'light',
}) => {
  const isDark = tone === 'dark';

  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4">
      <div className="space-y-1 min-w-0">
        <p
          className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
            isDark ? 'text-[#C9B48C]' : 'text-[#8B7355]'
          }`}
        >
          {eyebrow}
        </p>
        <h2
          className={`font-cc-display text-[22px] sm:text-[26px] font-medium tracking-[-0.02em] leading-snug ${
            isDark ? 'text-[#FAF7F2]' : 'text-[#2D2923]'
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={`text-[13.5px] sm:text-[14.5px] leading-relaxed max-w-2xl ${
              isDark ? 'text-[#D8D1C5]' : 'text-[#5C5449]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {(rightSlot || (actionLabel && (actionTo || onActionClick))) && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {rightSlot}
          {actionLabel && actionTo && (
            <Link
              to={actionTo}
              className={`min-h-[38px] inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1 ${
                isDark
                  ? 'text-[#FBE4B4] hover:text-[#FAF7F2]'
                  : 'text-[#6A5736] hover:text-[#2D2923]'
              }`}
            >
              <span>{actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          {actionLabel && !actionTo && onActionClick && (
            <button
              type="button"
              onClick={onActionClick}
              className={`min-h-[38px] inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1 ${
                isDark
                  ? 'text-[#FBE4B4] hover:text-[#FAF7F2]'
                  : 'text-[#6A5736] hover:text-[#2D2923]'
              }`}
            >
              <span>{actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export interface HomeOverlayTileProps {
  imageUrl: string;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  to?: string;
  onClick?: () => void;
  ariaExpanded?: boolean;
  aspectClassName?: string;
  className?: string;
  imageClassName?: string;
  badgeSlot?: React.ReactNode;
  ariaLabel?: string;
}

/**
 * Editorial painted tile following Modern Observatory Journal rules:
 * artwork fills cleanly, soft bottom-left smoked obsidian scrim keeps text crisp
 * without obscuring the focal center, avoiding pure black.
 */
export const HomeOverlayTile: React.FC<HomeOverlayTileProps> = ({
  imageUrl,
  title,
  subtitle,
  eyebrow,
  to,
  onClick,
  ariaExpanded,
  aspectClassName = 'aspect-[4/3]',
  className = '',
  imageClassName = 'object-center',
  badgeSlot,
  ariaLabel,
}) => {
  const inner = (
    <>
      <img
        src={imageUrl}
        alt=""
        aria-hidden="true"
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none ${imageClassName}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#15191E]/90 via-[#15191E]/38 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#15191E]/60 via-transparent to-transparent"
      />
      {badgeSlot && (
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
          {badgeSlot}
        </div>
      )}
      <div className="relative z-10 mt-auto p-3.5 sm:p-4 text-left min-w-0">
        {eyebrow && (
          <p className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#E6D3B3] truncate mb-0.5">
            {eyebrow}
          </p>
        )}
        <p className="text-[15px] sm:text-[16px] font-semibold tracking-[-0.015em] text-[#FAF7F2] leading-snug line-clamp-2">
          {title}
        </p>
        {subtitle && (
          <p className="mt-0.5 text-[12px] sm:text-[12.5px] text-[#E7E0D5]/88 leading-snug line-clamp-1">
            {subtitle}
          </p>
        )}
      </div>
    </>
  );

  const sharedClasses = `group relative flex flex-col overflow-hidden rounded-2xl border border-[#3D3830]/14 bg-[#1B2129] ${aspectClassName} transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B8965A]/55 hover:shadow-[0_16px_32px_-16px_rgba(21,25,30,0.48)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] min-w-0 ${className}`;

  if (to) {
    return (
      <Link to={to} aria-label={ariaLabel || title} className={sharedClasses}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={ariaExpanded}
      aria-label={ariaLabel || title}
      className={`${sharedClasses} cursor-pointer w-full`}
    >
      {inner}
    </button>
  );
};
