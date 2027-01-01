import React, { useEffect, useRef, useState } from 'react';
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
  imageUrl?: string | null;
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
  allowTitleWrap?: boolean;
  subtitle?: string;
  badgeLabel?: string;
  footerNote?: string;
  footerSlot?: React.ReactNode;
  mediaSlot?: React.ReactNode;
}

/**
 * Canonical product / package card (`CC-COMP-003` — Editorial Plate & Ivory Folio):
 * Unobstructed full-color photograph plate on top (zero dark gradient overlay),
 * paired with a warm-ivory metadata band below for crisp title legibility and
 * razor-aligned pricing across rows.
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
  aspectClassName = 'aspect-[16/10]',
  className = '',
  ariaLabel,
  allowTitleWrap = false,
  subtitle,
  badgeLabel,
  footerNote,
  footerSlot,
  mediaSlot,
}) => {
  const hasImage = Boolean(imageUrl && imageUrl.trim());
  const inner = (
    <>
      <div className={`relative w-full ${aspectClassName} shrink-0 overflow-hidden bg-[#F1ECE2]`}>
        {hasImage ? (
          <>
            <img
              src={imageUrl as string}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[50%_28%] saturate-[0.86] sepia-[0.09] contrast-[1.03] brightness-[0.98] transition-[transform,filter] duration-500 ease-out group-hover:scale-[1.04] group-hover:saturate-[0.98] group-hover:sepia-[0.02] group-hover:brightness-100 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            {/* Subtle warm brass-brown film glaze unifying disparate photography while keeping color lively */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#8F6D42]/[0.09] mix-blend-multiply transition-opacity duration-500 ease-out group-hover:opacity-40"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2A2218]/[0.14] via-transparent to-[#F6EBDA]/[0.05] transition-opacity duration-500 ease-out group-hover:opacity-50"
            />
          </>
        ) : (
          mediaSlot ?? null
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 border-t border-[#3D3830]/[0.08] bg-[#FDFBF7] px-3 py-2.5 sm:px-3.5 sm:py-3 text-left min-w-0">
        <div className="space-y-1 min-w-0">
          {badgeLabel && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8B7355] leading-none">
              {badgeLabel}
            </p>
          )}
          <p
            title={title}
            className={`${
              allowTitleWrap ? 'whitespace-normal break-words' : 'truncate'
            } text-[12.5px] sm:text-[13.5px] font-semibold tracking-[-0.015em] text-[#2D2923] leading-[1.3]`}
          >
            {title}
          </p>
          {subtitle && (
            <p className="text-[11px] sm:text-[11.5px] text-[#6E665B] leading-[1.4] line-clamp-3">
              {subtitle}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 border-t border-[#3D3830]/[0.08] pt-2">
            <span className="font-mono tabular-nums text-[12px] sm:text-[12.5px] font-semibold tracking-[-0.01em] text-[#6A5736] leading-none">
              {priceLabel}
            </span>
            <ArrowRight
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 ${
                selected
                  ? 'text-[#6A5736]'
                  : 'text-[#8B7355]/70 group-hover:text-[#6A5736]'
              }`}
              aria-hidden="true"
            />
          </div>
          {footerNote && (
            <p className="text-[10px] text-[#8B8275] leading-tight">
              {footerNote}
            </p>
          )}
        </div>
      </div>
    </>
  );

  const sharedClasses = `group flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-[#FDFBF7] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(45,41,35,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] min-w-0 ${
    selected
      ? 'border-[#B8965A] ring-2 ring-[#B8965A]/55 shadow-[0_14px_30px_-18px_rgba(184,150,90,0.42)]'
      : 'border-[#3D3830]/[0.12] hover:border-[#B8965A]/60 shadow-[0_4px_16px_-12px_rgba(45,41,35,0.18)]'
  } ${className}`;

  if (footerSlot) {
    return (
      <div className={sharedClasses}>
        {to ? (
          <Link
            to={to}
            aria-label={ariaLabel || `${title} — ${priceLabel}`}
            className="flex flex-1 flex-col min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B8965A]"
          >
            {inner}
          </Link>
        ) : (
          <button
            type="button"
            onClick={onClick}
            aria-expanded={ariaExpanded}
            aria-controls={ariaControls}
            aria-label={ariaLabel || `${title} — ${priceLabel}`}
            className="flex flex-1 flex-col min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B8965A]"
          >
            {inner}
          </button>
        )}
        <div className="border-t border-[#3D3830]/[0.07] bg-[#FAF7F2]/75 px-2.5 sm:px-3 py-1.5 min-w-0">
          {footerSlot}
        </div>
      </div>
    );
  }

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

export const SOFT_GRADIENT_PHOTO_IDS = [
  '7135053',
  '7135005',
  '7134990',
  '7134986',
  '7135012',
  '7135010',
  '7135014',
  '7130543',
  '7130499',
  '7130540',
  '7130498',
] as const;

export function buildPexelsGradientUrl(id: string, width = 320, height = 320): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}&h=${height}&fit=crop`;
}

interface MineralPaletteToken {
  surface: string;
  glow: string;
  rim: string;
}

const MINERAL_ICON_PALETTES: Readonly<Record<string, MineralPaletteToken>> = {
  // Timing & cycles — Midnight Indigo-Slate
  daily_timing: {
    surface: 'linear-gradient(155deg, #242C3A 0%, #151B24 100%)',
    glow: 'radial-gradient(circle at 50% 48%, rgba(212, 193, 151, 0.20) 0%, rgba(128, 148, 178, 0.06) 42%, transparent 72%)',
    rim: 'rgba(186, 172, 144, 0.24)',
  },
  // Love & bonds — Smoked Plum-Umber
  love: {
    surface: 'linear-gradient(155deg, #352328 0%, #1F1417 100%)',
    glow: 'radial-gradient(circle at 50% 48%, rgba(224, 194, 154, 0.21) 0%, rgba(182, 128, 134, 0.07) 42%, transparent 72%)',
    rim: 'rgba(206, 176, 148, 0.24)',
  },
  // Career & wealth — Deep Antique Pine
  money_career: {
    surface: 'linear-gradient(155deg, #212E2A 0%, #131B18 100%)',
    glow: 'radial-gradient(circle at 50% 48%, rgba(216, 196, 150, 0.20) 0%, rgba(114, 156, 142, 0.07) 42%, transparent 72%)',
    rim: 'rgba(184, 178, 148, 0.24)',
  },
  // Mind & reflection — Warm Espresso-Bronze
  mind_wellness: {
    surface: 'linear-gradient(155deg, #332920 0%, #1E1812 100%)',
    glow: 'radial-gradient(circle at 50% 48%, rgba(228, 204, 154, 0.24) 0%, rgba(184, 146, 98, 0.07) 42%, transparent 72%)',
    rim: 'rgba(210, 188, 146, 0.26)',
  },
  // Chart & foundation — Obsidian Slate
  self_chart: {
    surface: 'linear-gradient(155deg, #232831 0%, #14181E 100%)',
    glow: 'radial-gradient(circle at 50% 48%, rgba(220, 200, 158, 0.21) 0%, rgba(154, 162, 176, 0.05) 42%, transparent 72%)',
    rim: 'rgba(204, 187, 152, 0.24)',
  },
};

const MINERAL_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Cfilter id='m'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.95' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.94  0 0 0 0 0.89  0 0 0 0 0.78  0 0 0 0.08 0'/%3E%3C/filter%3E%3Crect width='96' height='96' filter='url(%23m)'/%3E%3C/svg%3E\")";

/**
 * Bespoke monoline + single solid brass-accent astronomical emblems.
 * Replaces generic SaaS Lucide icons (Hash, Briefcase, ShieldCheck, RefreshCw)
 * for core Homepage apps while falling back cleanly for any future app slugs.
 */
function renderBespokeObservatoryEmblem(slug?: string): React.ReactNode | null {
  if (!slug) return null;
  const s = slug.toLowerCase();
  const baseProps = {
    viewBox: '0 0 32 32',
    width: 28,
    height: 28,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    className: 'h-6 w-6 sm:h-[29px] sm:w-[29px]',
  };

  // Numerology — Sacred geometric triangle inside hairline circle + apex node
  if (s.includes('numerology')) {
    return (
      <svg {...baseProps}>
        <circle cx="16" cy="16" r="10.2" opacity="0.46" />
        <path d="M16 7.5L24.2 21.8H7.8L16 7.5Z" />
        <circle cx="16" cy="16.9" r="1.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Breakup Closure — Open horizon circle + quiet parting crescent
  if (s.includes('breakup') || s.includes('closure')) {
    return (
      <svg {...baseProps}>
        <path d="M18.6 7.2a9 9 0 1 0 6.2 14.3" opacity="0.48" />
        <path d="M14.5 9.2a6.8 6.8 0 0 0 0 13.6 5.6 5.6 0 0 1 0-13.6Z" />
        <circle cx="22.8" cy="10.6" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Compatibility / Chart Matching — Overlapping vesica eclipse arcs + shared central star
  if (s.includes('compat') || s.includes('matching') || s.includes('synastry')) {
    return (
      <svg {...baseProps}>
        <circle cx="12.6" cy="16" r="6.8" />
        <circle cx="19.4" cy="16" r="6.8" opacity="0.62" />
        <circle cx="16" cy="16" r="1.7" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Love Forecast — Tilted crescent moon cradling a Venus star
  if (s.includes('love')) {
    return (
      <svg {...baseProps}>
        <path d="M19.8 7.6a8.8 8.8 0 1 0 4.6 14.9 7.1 7.1 0 0 1-9.9-9.9 8.7 8.7 0 0 1 5.3-5Z" />
        <path d="M21.4 10.6v4M19.4 12.6h4" strokeWidth="1.4" opacity="0.85" />
        <circle cx="21.4" cy="12.6" r="1.15" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Dasha Analysis — Orbital hourglass / dual chapter rings + current-node bead
  if (s.includes('dasha')) {
    return (
      <svg {...baseProps}>
        <path d="M9.6 7.4h12.8M9.6 24.6h12.8" opacity="0.58" />
        <path d="M10.8 7.4c0 4.2 5.2 5.8 5.2 8.6s-5.2 4.4-5.2 8.6" />
        <path d="M21.2 7.4c0 4.2-5.2 5.8-5.2 8.6s5.2 4.4 5.2 8.6" />
        <circle cx="16" cy="16" r="1.7" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Career Navigator / Wealth / Salary — Brass astrolabe zenith needle + north star
  if (s.includes('career') || s.includes('salary') || s.includes('wealth')) {
    return (
      <svg {...baseProps}>
        <circle cx="16" cy="16" r="9.6" opacity="0.46" />
        <path d="M16 6.2L18.4 16L16 25.8L13.6 16L16 6.2Z" />
        <path d="M9.6 16H22.4" opacity="0.5" />
        <circle cx="16" cy="16" r="1.7" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Pattern Decoder / Relationship Patterns — Lissajous harmonic loop + dual anchor nodes
  if (s.includes('pattern')) {
    return (
      <svg {...baseProps}>
        <path d="M6.8 16c0-4.2 4.4-5.8 9.2 0s9.2 4.2 9.2 0-4.4-5.8-9.2 0-9.2 4.2-9.2 0Z" />
        <circle cx="11.2" cy="16" r="1.45" fill="currentColor" stroke="none" />
        <circle cx="20.8" cy="16" r="1.45" fill="currentColor" stroke="none" opacity="0.72" />
      </svg>
    );
  }
  // Soul Compass / Cosmic Archetype / Affirmations — 4-point polar star + meridian ring
  if (s.includes('soul') || s.includes('compass') || s.includes('archetype') || s.includes('affirmation')) {
    return (
      <svg {...baseProps}>
        <circle cx="16" cy="16" r="8.6" opacity="0.42" />
        <path d="M16 5.6L18.1 13.9L26.4 16L18.1 18.1L16 26.4L13.9 18.1L5.6 16L13.9 13.9L16 5.6Z" />
        <circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Birth Chart Breakdown — Subtle North Indian diamond-in-square lattice
  if (s.includes('breakdown') || s.includes('chart')) {
    return (
      <svg {...baseProps}>
        <rect x="7" y="7" width="18" height="18" rx="1.6" opacity="0.52" />
        <path d="M16 7L25 16L16 25L7 16L16 7Z" />
        <path d="M7 7L25 25M25 7L7 25" opacity="0.34" />
        <circle cx="16" cy="16" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Time Tracker / Transits / Daily / Weekly / Monthly — Ephemeris dial + transit bead
  if (s.includes('time') || s.includes('transit') || s.includes('horoscope')) {
    return (
      <svg {...baseProps}>
        <circle cx="16" cy="16" r="10.2" opacity="0.46" />
        <circle cx="16" cy="16" r="5.6" opacity="0.72" />
        <path d="M16 5.8V9.2M16 22.8V26.2" opacity="0.5" />
        <circle cx="23.2" cy="8.9" r="1.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // Dream Interpreter / Planet Strength
  if (s.includes('dream') || s.includes('planet') || s.includes('jupiter')) {
    return (
      <svg {...baseProps}>
        <ellipse cx="16" cy="16" rx="11.2" ry="4.4" transform="rotate(-24 16 16)" opacity="0.58" />
        <circle cx="16" cy="16" r="5.2" />
        <circle cx="24.2" cy="12" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return null;
}

export interface HomeAppStoreCardProps {
  slug?: string;
  title: string;
  category?: string;
  destination: string;
  icon: React.ReactNode;
  statusNode?: React.ReactNode;
  onNavigate: () => void;
}

export const HomeAppStoreCard: React.FC<HomeAppStoreCardProps> = ({
  slug,
  title,
  category,
  destination,
  icon,
  statusNode,
  onNavigate,
}) => {
  const palette =
    (category && MINERAL_ICON_PALETTES[category]) ||
    (slug?.includes('love') || slug?.includes('breakup') || slug?.includes('compat') || slug?.includes('matching')
      ? MINERAL_ICON_PALETTES.love
      : slug?.includes('career') || slug?.includes('salary') || slug?.includes('wealth')
      ? MINERAL_ICON_PALETTES.money_career
      : slug?.includes('dasha') || slug?.includes('time') || slug?.includes('transit') || slug?.includes('horoscope')
      ? MINERAL_ICON_PALETTES.daily_timing
      : slug?.includes('soul') || slug?.includes('affirmation') || slug?.includes('dream') || slug?.includes('pattern')
      ? MINERAL_ICON_PALETTES.mind_wellness
      : MINERAL_ICON_PALETTES.self_chart);
  const bespokeEmblem = renderBespokeObservatoryEmblem(slug);

  return (
    <Link
      to={destination}
      onClick={onNavigate}
      className="group flex items-center gap-3 sm:gap-3.5 min-w-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
    >
      {/* Deep Mineral & Brass satin medallion: muted museum pigment + soft internal glow + brass emblem */}
      <span
        className="relative flex h-12 w-12 sm:h-[58px] sm:w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] sm:rounded-[16px] transition-transform duration-200 ease-out group-hover:scale-[1.04]"
        style={{
          backgroundImage: `${MINERAL_GRAIN_URI}, ${palette.surface}`,
          backgroundSize: '96px 96px, 100% 100%',
          boxShadow: `0 10px 20px -10px rgba(14, 17, 22, 0.58), 0 2px 6px -2px rgba(14, 17, 22, 0.28), inset 0 1px 0 rgba(244, 236, 220, 0.22), inset 0 -2px 5px rgba(8, 10, 14, 0.48), inset 0 0 0 1px ${palette.rim}`,
        }}
      >
        {/* Whisper inner radial backlight glow behind the brass emblem */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-90 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: palette.glow }}
        />
        {/* Subtle satin diagonal light falloff (luxury watch-dial finish, not plastic gloss) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(135deg, rgba(250, 245, 234, 0.11) 0%, rgba(250, 245, 234, 0.02) 44%, rgba(10, 12, 16, 0.18) 100%)',
          }}
        />
        <span className="relative z-10 flex items-center justify-center text-[#E6D4AE] drop-shadow-[0_1px_4px_rgba(8,10,14,0.65)] transition-transform duration-200 group-hover:scale-[1.05]">
          {bespokeEmblem || icon}
        </span>
      </span>

      {/* Bold App Title only */}
      <span className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
        <span
          title={title}
          className="text-[13.5px] sm:text-[15px] font-bold tracking-[-0.015em] text-[#231F1A] leading-[1.22] line-clamp-2 transition-colors duration-200 group-hover:text-[#7A5E32]"
        >
          {title}
        </span>
        {statusNode}
      </span>
    </Link>
  );
};

export interface HomeScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  /** Skip IntersectionObserver for above-the-fold sections so they animate immediately on load */
  immediate?: boolean;
}

export const HomeScrollReveal: React.FC<HomeScrollRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  immediate = false,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (immediate) return true;
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    return typeof IntersectionObserver === 'undefined';
  });

  useEffect(() => {
    if (visible || !ref.current || typeof IntersectionObserver === 'undefined') {
      if (!visible) setVisible(true);
      return;
    }
    const el = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`${className} ${visible ? 'animate-cc-card-float' : 'opacity-0 translate-y-5'}`}
      style={visible && delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
};
