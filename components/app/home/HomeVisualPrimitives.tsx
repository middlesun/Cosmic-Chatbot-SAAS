import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export interface HomeSectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  onActionClick?: () => void;
  rightSlot?: React.ReactNode;
  tone?: 'light' | 'dark';
}

/**
 * Unified CosmicCouncil button & material tokens for /app/home.
 * Derived directly from the sidebar (Home satin gold + Soft Glass orbs)
 * and Dasha Explorer (Explore Life Chapters + Ask Council smoked glass).
 *
 * Hierarchy:
 *   primary (brass / gold) : Signature Satin Champagne Gold — max 1 focal CTA per chamber
 *   secondary (obsidian)   : Quiet Obsidian — unified for Open Chat, Open topic, etc.
 *   darkSecondary (glass)  : Smoked Glass — secondary controls over dark surfaces/artwork
 *   utility (ivory)        : Soft Ivory — restrained controls (trackers, Shuffle, Retry)
 *   textNav                : Plain text + arrow — Explore all, Browse all, Manage charts
 */
export const HOME_BUTTON_STYLES = {
  /** Signature Primary Action: Satin Champagne Gold (exact sidebar Home & Explore Life Chapters). */
  brass:
    'cc-brass-pill inline-flex items-center justify-center gap-1.5 rounded-full border border-[#8E7648]/35 font-semibold hover:brightness-[1.03] active:translate-y-[0.5px] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]',
  /** Unified Secondary Action (light surfaces): Quiet Obsidian — Open Chat, Open topic, Edit Context. */
  obsidian:
    'cc-obsidian-btn inline-flex items-center justify-center gap-1.5 rounded-full font-semibold active:translate-y-[0.5px] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]',
  /** Back-compat alias kept pointing to Quiet Obsidian so no separate brown family remains. */
  brown:
    'cc-obsidian-btn inline-flex items-center justify-center gap-1.5 rounded-full font-semibold active:translate-y-[0.5px] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]',
  /** Utility Control (light surfaces): Soft Ivory subtle pill — trackers, Shuffle, filters. */
  ivory:
    'cc-utility-pill inline-flex items-center justify-center gap-1.5 rounded-full font-semibold active:translate-y-[0.5px] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]',
  /** Secondary Action (dark surfaces / artwork): Smoked Glass (exact Dasha Ask Council). */
  obsidianGlass:
    'cc-smoked-glass-btn inline-flex items-center justify-center gap-1.5 rounded-full backdrop-blur-sm font-medium active:translate-y-[0.5px] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D3B3]',
  /** Compact circular icon button (close ×, utility). */
  iconCircle:
    'cc-utility-pill h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-full text-[#5C5449] hover:text-[#2D2923] active:translate-y-[0.5px] transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]',
  /** Quiet borderless star toggle for cards — comfortable mobile hit area, restrained visual weight. */
  cardStar:
    'h-8 w-8 sm:h-6 sm:w-6 inline-flex items-center justify-center rounded-full transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]',
  /** Light-surface Soft Glass icon badge (Apps, shortcuts, light utility icons). */
  appGlyphBadge:
    'cc-glass-orb-light flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px]',
  /** Dark-surface Soft Glass icon orb (sidebar-matched dark contexts). */
  appGlyphBadgeDark:
    'cc-glass-orb flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[#CBB894]',
  /** Functional information/App/Guide card surface token. */
  functionalCard:
    'rounded-2xl border border-[#3D3830]/11 bg-gradient-to-b from-[#FFFFFF] to-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-6px_rgba(61,56,48,0.16)] transition-all hover:border-[#BFA980]/55',
} as const;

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
  const hasActions = Boolean(rightSlot || (actionLabel && (actionTo || onActionClick)));

  return (
    <div className="space-y-0.5">
      <div className="flex min-h-[32px] sm:min-h-[28px] items-center justify-between gap-2 sm:gap-3 min-w-0">
        <div className="space-y-0.5 min-w-0">
          {eyebrow && (
            <p
              className={`text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.14em] ${
                isDark ? 'text-[#CBB894]' : 'text-[#8B7355]'
              }`}
            >
              {eyebrow}
            </p>
          )}
          <h2
            className={`font-sans text-[16px] sm:text-[20px] font-bold tracking-[-0.022em] leading-tight ${
              isDark ? 'text-[#FAF7F2]' : 'text-[#2D2923]'
            }`}
          >
            {title}
          </h2>
        </div>

        {hasActions && (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {rightSlot}
            {actionLabel && actionTo && (
              <Link
                to={actionTo}
                className={`min-h-[32px] sm:min-h-[28px] sm:h-7 -my-1 sm:my-0 px-1 sm:px-0.5 inline-flex items-center gap-1 text-[11.5px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980] rounded-lg ${
                  isDark
                    ? 'text-[#CCBB98] hover:text-[#FAF7F2]'
                    : 'text-[#6A5736] hover:text-[#2D2923]'
                }`}
              >
                <span>{actionLabel}</span>
                <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              </Link>
            )}
            {actionLabel && !actionTo && onActionClick && (
              <button
                type="button"
                onClick={onActionClick}
                className={`min-h-[32px] sm:min-h-[28px] sm:h-7 -my-1 sm:my-0 px-1 sm:px-0.5 inline-flex items-center gap-1 text-[11.5px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980] rounded-lg ${
                  isDark
                    ? 'text-[#CCBB98] hover:text-[#FAF7F2]'
                    : 'text-[#6A5736] hover:text-[#2D2923]'
                }`}
              >
                <span>{actionLabel}</span>
                <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {subtitle && (
        <p
          className={`text-[12px] sm:text-[13.5px] leading-snug max-w-2xl ${
            isDark ? 'text-[#D8D1C5]' : 'text-[#5C5449]'
          }`}
        >
          {subtitle}
        </p>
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
  ariaControls?: string;
  aspectClassName?: string;
  className?: string;
  imageClassName?: string;
  badgeSlot?: React.ReactNode;
  ariaLabel?: string;
}

/**
 * Editorial painted tile following Modern Observatory Journal rules:
 * artwork fills brightly and vividly, with a compact soft bottom-left radial
 * smoked-obsidian scrim (~15% footprint) keeping titles legible right at the
 * corner with equidistant left & bottom padding. Never uses pure #000000.
 *
 * Archetype rule (`CC-COMP-003`): Reserved strictly for category and
 * navigational destination cards. Product and package cards must use
 * `HomeProductPackageCard` so titles and pricing sit below the artwork.
 */
export const HomeOverlayTile: React.FC<HomeOverlayTileProps> = ({
  imageUrl,
  title,
  subtitle,
  eyebrow,
  to,
  onClick,
  ariaExpanded,
  ariaControls,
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
        decoding="async"
        referrerPolicy="no-referrer"
        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${imageClassName}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_42%_at_0%_100%,rgba(21,25,30,0.72)_0%,rgba(21,25,30,0.34)_52%,rgba(21,25,30,0)_100%)]"
      />
      {badgeSlot && (
        <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2 pointer-events-none">
          {badgeSlot}
        </div>
      )}
      <div className="relative z-10 mt-auto p-2.5 sm:p-3 text-left min-w-0">
        {eyebrow && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.11em] text-[#E6D3B3] truncate mb-0.5 drop-shadow-[0_1px_2px_rgba(21,25,30,0.7)]">
            {eyebrow}
          </p>
        )}
        <p className="text-[13.5px] sm:text-[14.5px] font-semibold tracking-[-0.015em] text-[#FAF7F2] leading-[1.18] line-clamp-2 drop-shadow-[0_1px_3px_rgba(21,25,30,0.82)]">
          {title}
        </p>
        {subtitle && (
          <p className="mt-0.5 text-[11px] sm:text-[11.5px] text-[#E7E0D5]/90 leading-tight line-clamp-1 drop-shadow-[0_1px_2px_rgba(21,25,30,0.8)]">
            {subtitle}
          </p>
        )}
      </div>
    </>
  );

  const sharedClasses = `group relative flex flex-col overflow-hidden rounded-2xl border border-[#3D3830]/14 bg-[#1B2129] ${aspectClassName} transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B8965A]/55 hover:shadow-[0_14px_28px_-16px_rgba(21,25,30,0.44)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] min-w-0 ${className}`;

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
      aria-controls={ariaControls}
      aria-label={ariaLabel || title}
      className={`${sharedClasses} cursor-pointer w-full`}
    >
      {inner}
    </button>
  );
};

export interface HomeProductPackageCardProps {
  imageUrl: string;
  title: string;
  priceLabel: string;
  selected?: boolean;
  to?: string;
  onClick?: () => void;
  ariaExpanded?: boolean;
  ariaControls?: string;
  aspectClassName?: string;
  className?: string;
  ariaLabel?: string;
}

/**
 * Canonical product / package card (`CC-COMP-003`, updated `UI-025`):
 * Full-bleed background artwork filling the entire card with no separate footer.
 * A smoked-obsidian directional bottom scrim (using inline `rgba(21,25,30,...)`
 * so Tailwind v3 CDN never drops opacity steps, never pure `#000000`) guarantees
 * crisp legibility for overlaid title and pricing across bright and dark art.
 */
export const HomeProductPackageCard: React.FC<HomeProductPackageCardProps> = ({
  imageUrl,
  title,
  priceLabel,
  selected = false,
  to,
  onClick,
  ariaExpanded,
  ariaControls,
  aspectClassName = 'aspect-[4/3]',
  className = '',
  ariaLabel,
}) => {
  const inner = (
    <>
      <img
        src={imageUrl}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(21,25,30,0.9)_0%,rgba(21,25,30,0.56)_44%,rgba(21,25,30,0.1)_76%,rgba(21,25,30,0)_100%)]"
      />
      <div className="relative z-10 mt-auto flex flex-col gap-1 p-3 sm:p-3.5 text-left min-w-0">
        <p className="text-[13px] sm:text-[13.5px] font-semibold tracking-[-0.014em] text-[#FAF7F2] leading-[1.2] line-clamp-2 drop-shadow-[0_1px_3px_rgba(21,25,30,0.88)]">
          {title}
        </p>
        <p className="font-mono tabular-nums text-[11.5px] sm:text-[12px] font-semibold text-[#F2DFB8] leading-tight drop-shadow-[0_1px_2px_rgba(21,25,30,0.88)]">
          {priceLabel}
        </p>
      </div>
    </>
  );

  const sharedClasses = `group relative flex w-full ${aspectClassName} flex-col justify-end overflow-hidden rounded-2xl border bg-[#1B2129] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-16px_rgba(21,25,30,0.44)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] min-w-0 ${
    selected
      ? 'border-[#B8965A] ring-2 ring-[#B8965A]/70 shadow-[0_14px_28px_-16px_rgba(184,150,90,0.48)]'
      : 'border-[#3D3830]/14 hover:border-[#B8965A]/55 shadow-[0_4px_14px_-10px_rgba(21,25,30,0.28)]'
  } ${className}`;

  if (to) {
    return (
      <Link to={to} aria-label={ariaLabel || `${title} — ${priceLabel}`} className={sharedClasses}>
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-label={ariaLabel || `${title} — ${priceLabel}`}
      className={`${sharedClasses} cursor-pointer`}
    >
      {inner}
    </button>
  );
};
