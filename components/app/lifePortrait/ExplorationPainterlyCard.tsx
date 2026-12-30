import React from 'react';
import type { LifePortraitExplorationKey } from '../../../lib/lifePortraitTypes';
import { getSupabaseImageUrl } from '../../../lib/supabaseAssets';
const washIndigo = getSupabaseImageUrl('lp_wash_indigo_romantic_1797859227267.jpg');
const washPlum = getSupabaseImageUrl('lp_wash_plum_romantic_1797859228906.jpg');
const washTeal = getSupabaseImageUrl('lp_wash_teal_romantic_1797859227770.jpg');
const washDusk = getSupabaseImageUrl('lp_wash_dusk_romantic_1797859230252.jpg');

export interface ExplorationPlateConfig {
  plateSrc: string;
  label: string;
  sizeClass: 'code' | 'medium' | 'long';
  imgClassName?: string;
}

/** Fine painterly brush grain overlay clipped inside the gilded Recoleta lettering. */
const GOLD_BRUSH_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.58 0.92' numOctaves='3' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.92  0 0 0 0 0.86  0 0 0 0 0.74  0 0 0 0.26 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23g)'/%3E%3C/svg%3E\")";

export const EXPLORATION_WASH_ASSETS: Record<LifePortraitExplorationKey, string> = {
  ascendant: washIndigo,
  'd1-analysis': washTeal,
  'd9-analysis': washPlum,
  planets: washDusk,
  houses: washDusk,
  'yogas-strengths': washIndigo,
  'doshas-weaknesses': washPlum,
  'unique-patterns': washTeal,
};

export const EXPLORATION_PLATE_CONFIG: Record<
  LifePortraitExplorationKey,
  ExplorationPlateConfig
> = {
  ascendant: {
    plateSrc: washIndigo,
    label: 'Ascendant',
    sizeClass: 'long',
  },
  'd1-analysis': {
    plateSrc: washTeal,
    label: 'D1',
    sizeClass: 'code',
  },
  'd9-analysis': {
    plateSrc: washPlum,
    label: 'D9',
    sizeClass: 'code',
  },
  planets: {
    plateSrc: washDusk,
    label: 'Planets',
    sizeClass: 'long',
  },
  houses: {
    plateSrc: washDusk,
    label: 'Houses',
    sizeClass: 'medium',
    imgClassName: '-scale-x-100',
  },
  'yogas-strengths': {
    plateSrc: washIndigo,
    label: 'Yogas',
    sizeClass: 'medium',
    imgClassName: 'rotate-180',
  },
  'doshas-weaknesses': {
    plateSrc: washPlum,
    label: 'Doshas',
    sizeClass: 'medium',
    imgClassName: '-scale-x-100',
  },
  'unique-patterns': {
    plateSrc: washTeal,
    label: 'Patterns',
    sizeClass: 'long',
    imgClassName: 'rotate-180',
  },
};

function getTypographyStyle(sizeClass: ExplorationPlateConfig['sizeClass']): React.CSSProperties {
  if (sizeClass === 'code') {
    return {
      fontSize: 'clamp(2.25rem, 25cqi, 3.9rem)',
      lineHeight: 1,
      letterSpacing: '0.015em',
    };
  }
  if (sizeClass === 'medium') {
    return {
      fontSize: 'clamp(1.45rem, 15.5cqi, 2.75rem)',
      lineHeight: 1,
      letterSpacing: '-0.008em',
    };
  }
  return {
    fontSize: 'clamp(1.2rem, 12.4cqi, 2.3rem)',
    lineHeight: 1,
    letterSpacing: '-0.012em',
  };
}

interface ExplorationPainterlyCardProps {
  explorationKey: LifePortraitExplorationKey;
  className?: string;
  fontClassName?: string;
}

export interface ObsidianBrassTextPlateProps {
  label: string;
  className?: string;
  fontClassName?: string;
  sizeVariant?: 'auto' | 'code' | 'medium' | 'long';
  allowWrap?: boolean;
  showPlayHint?: boolean;
}

function resolveAutoSizeStyle(label: string, sizeVariant: ObsidianBrassTextPlateProps['sizeVariant'], allowWrap: boolean): React.CSSProperties {
  if (sizeVariant === 'code') return getTypographyStyle('code');
  if (sizeVariant === 'medium') return getTypographyStyle('medium');
  if (sizeVariant === 'long') return getTypographyStyle('long');
  const len = label.trim().length;
  if (allowWrap) {
    if (len <= 4) {
      return { fontSize: 'clamp(1.6rem, 19cqi, 2.7rem)', lineHeight: 1.05, letterSpacing: '0.01em' };
    }
    if (len <= 10) {
      return { fontSize: 'clamp(1.05rem, 12.2cqi, 1.65rem)', lineHeight: 1.12, letterSpacing: '-0.012em' };
    }
    if (len <= 18) {
      return { fontSize: 'clamp(0.9rem, 9.8cqi, 1.28rem)', lineHeight: 1.16, letterSpacing: '-0.012em' };
    }
    return { fontSize: 'clamp(0.8rem, 8.6cqi, 1.08rem)', lineHeight: 1.18, letterSpacing: '-0.01em' };
  }
  if (len <= 3) return getTypographyStyle('code');
  if (len <= 7) return getTypographyStyle('medium');
  return getTypographyStyle('long');
}

export const ObsidianBrassTextPlate: React.FC<ObsidianBrassTextPlateProps> = ({
  label,
  className = '',
  fontClassName = 'font-sans',
  sizeVariant = 'auto',
  allowWrap = false,
  showPlayHint = false,
}) => {
  const typeSizeStyle = resolveAutoSizeStyle(label, sizeVariant, allowWrap);
  const textFlowClass = allowWrap ? 'break-words line-clamp-2' : 'whitespace-nowrap';

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#0E1114] select-none ${className}`}
      style={{ containerType: 'inline-size' }}
    >
      {/* Deep Smoked Slate-Obsidian Plaster & Radial Glass Background (never pure #000000) */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: `${GOLD_BRUSH_GRAIN_URI}, radial-gradient(ellipse 82% 74% at 50% 42%, #191E25 0%, #12161B 60%, #0E1115 100%)`,
          backgroundSize: '180px 180px, 100% 100%',
          backgroundBlendMode: 'overlay, normal',
          boxShadow:
            'inset 0 1px 0 rgba(236, 231, 222, 0.13), inset 0 0 0 1px rgba(204, 187, 152, 0.08)',
        }}
      />

      {/* Subtle Whisper Top Glass Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[38%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(236, 231, 222, 0.045) 0%, rgba(236, 231, 222, 0) 100%)',
        }}
      />

      {/* Subtle Brushed Champagne Hover Lift */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ease-out motion-reduce:transition-none group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 50%, rgba(204, 187, 152, 0.14) 0%, transparent 72%)',
        }}
      />

      {/* Optional subtle rounded translucent Play glyph inset cleanly in top-right corner for video-backed plates */}
      {showPlayHint && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 z-10 inline-flex items-center justify-center opacity-45 transition-opacity duration-200 group-hover:opacity-85"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            className="text-[#CCBB98]"
          >
            <path
              d="M4.2 3.35C4.2 2.42 5.21 1.84 6.02 2.3L13.1 6.45C13.91 6.92 13.91 8.08 13.1 8.55L6.02 12.7C5.21 13.16 4.2 12.58 4.2 11.65V3.35Z"
              fill="currentColor"
            />
          </svg>
        </span>
      )}

      {/* Centered Brushed Champagne-Brass Wordmark */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-[8%] text-center">
        <span
          aria-hidden="true"
          className={`relative inline-block max-w-full ${fontClassName} font-semibold`}
          style={typeSizeStyle}
        >
          {/* Base layer: restrained carved antique bronze relief & cool slate depth */}
          <span
            className={`block ${textFlowClass} text-transparent`}
            style={{
              textShadow:
                '0 1px 0 #6A5E48, 0 2px 0 #4D4536, 0 3px 0 #2E2A22, 0 5px 14px rgba(8, 11, 14, 0.72)',
            }}
          >
            {label}
          </span>

          {/* Top layer: pale brushed champagne-brass face with fine painterly grain */}
          <span
            className={`absolute inset-0 block ${textFlowClass}`}
            style={{
              backgroundImage: `${GOLD_BRUSH_GRAIN_URI}, linear-gradient(176deg, #F3EFE4 0%, #DFD3B9 24%, #C6B38E 50%, #9E8B67 72%, #D4C5A5 89%, #AC9873 100%)`,
              backgroundSize: '140px 140px, 100% 100%',
              backgroundBlendMode: 'overlay, normal',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter:
                'drop-shadow(0 1px 0 rgba(244, 239, 230, 0.18)) drop-shadow(0 5px 14px rgba(8, 11, 14, 0.68))',
            }}
          >
            {label}
          </span>

          {/* Razor-thin matte champagne filament anchored independently below the wordmark */}
          <span
            className="absolute left-1/2 top-full mt-2 block h-px w-[48%] max-w-[72px] -translate-x-1/2 opacity-75"
            style={{
              background:
                'linear-gradient(90deg, rgba(198,179,142,0) 0%, rgba(204,187,152,0.58) 50%, rgba(198,179,142,0) 100%)',
            }}
          />
        </span>
      </div>
    </div>
  );
};

export const ExplorationPainterlyCard: React.FC<ExplorationPainterlyCardProps> = ({
  explorationKey,
  className = '',
  fontClassName = 'font-cc-recoleta',
}) => {
  const config = EXPLORATION_PLATE_CONFIG[explorationKey];
  return (
    <ObsidianBrassTextPlate
      label={config.label}
      className={className}
      fontClassName={fontClassName}
      sizeVariant={config.sizeClass}
    />
  );
};

export default ExplorationPainterlyCard;
