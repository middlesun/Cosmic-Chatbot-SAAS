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
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.58 0.92' numOctaves='3' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.98  0 0 0 0 0.88  0 0 0 0 0.60  0 0 0 0.30 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23g)'/%3E%3C/svg%3E\")";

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
}

export const ExplorationPainterlyCard: React.FC<ExplorationPainterlyCardProps> = ({
  explorationKey,
  className = '',
}) => {
  const config = EXPLORATION_PLATE_CONFIG[explorationKey];
  const typeSizeStyle = getTypographyStyle(config.sizeClass);

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#181520] select-none ${className}`}
      style={{ containerType: 'inline-size' }}
    >
      {/* Solid Smooth Atmospheric Painterly Oil Wash (zero objects/scenery) */}
      <img
        src={config.plateSrc}
        alt=""
        aria-hidden="true"
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.045] ${
          config.imgClassName ?? ''
        }`}
      />

      {/* Subtle Warm Candlelit Hover Shimmer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse 64% 56% at 50% 50%, rgba(255, 228, 168, 0.12) 0%, transparent 72%)',
        }}
      />

      {/* Exactly Centered (50% / 50%) Subtle 3D Painterly Gold-Leaf Recoleta Wordmark */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-[8%] text-center">
        <span
          aria-hidden="true"
          className="relative inline-block max-w-full font-cc-recoleta font-semibold"
          style={typeSizeStyle}
        >
          {/* Base layer: subtle carved 3D bronze relief & deep nocturnal shadow */}
          <span
            className="block whitespace-nowrap text-transparent"
            style={{
              textShadow:
                '0 1px 0 #7C5826, 0 2px 0 #583C18, 0 3px 0 #39240D, 0 5px 14px rgba(10, 6, 20, 0.72)',
            }}
          >
            {config.label}
          </span>

          {/* Top layer: warm champagne-to-burnished-gold painted face with fine brush grain */}
          <span
            className="absolute inset-0 block whitespace-nowrap"
            style={{
              backgroundImage: `${GOLD_BRUSH_GRAIN_URI}, linear-gradient(176deg, #FFF7DF 0%, #F2DB9F 24%, #DCB264 50%, #AD8038 72%, #EED08B 89%, #BE9144 100%)`,
              backgroundSize: '140px 140px, 100% 100%',
              backgroundBlendMode: 'overlay, normal',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter:
                'drop-shadow(0 1px 0 rgba(255, 248, 224, 0.24)) drop-shadow(0 5px 14px rgba(10, 6, 20, 0.68))',
            }}
          >
            {config.label}
          </span>

          {/* Delicate antique-gold hairline anchored independently below so the text itself stays mathematically centered */}
          <span
            className="absolute left-1/2 top-full mt-2.5 block h-px w-[52%] max-w-[76px] -translate-x-1/2 opacity-80"
            style={{
              background:
                'linear-gradient(90deg, rgba(236,204,132,0) 0%, rgba(242,212,146,0.75) 50%, rgba(236,204,132,0) 100%)',
            }}
          />
        </span>
      </div>
    </div>
  );
};

export default ExplorationPainterlyCard;
