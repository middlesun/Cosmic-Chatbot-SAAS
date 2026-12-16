import React, { useState } from 'react';
import type {
  LifePortraitDomainKey,
  LifePortraitPlanetAnchor,
} from '../../../lib/lifePortraitTypes';
import mercuryPlateImg from '../../../src/assets/images/lp_mercury_plate_1797402053524.jpg';
import rahuPlateImg from '../../../src/assets/images/lp_rahu_plate_1797402051605.jpg';
import ketuPlateImg from '../../../src/assets/images/lp_ketu_plate_1797402052570.jpg';
import evolutionPlateImg from '../../../src/assets/images/lp_domain_evolution_plate_1797402053609.jpg';
import wealthPlateImg from '../../../src/assets/images/lp_domain_wealth_plate_1797402054887.jpg';
import relationshipsPlateImg from '../../../src/assets/images/lp_domain_relationships_plate_1797402055190.jpg';

interface LifePortraitIllustrationProps {
  planetAnchor?: LifePortraitPlanetAnchor;
  domainKey?: LifePortraitDomainKey;
  illustrationKey?: string;
  variant?: 'hero' | 'banner' | 'card' | 'plate';
  className?: string;
}

const PLANET_BANNER_SRC: Partial<Record<LifePortraitPlanetAnchor, string>> = {
  Sun: '/assets/intelligence/sun-banner.jpg',
  Moon: '/assets/intelligence/moon-banner.jpg',
  Mars: '/assets/intelligence/mars-banner.jpg',
  Mercury: mercuryPlateImg,
  Jupiter: '/assets/intelligence/jupiter-banner.jpg',
  Venus: '/assets/intelligence/venus-banner.jpg',
  Saturn: '/assets/intelligence/saturn-banner.jpg',
  Rahu: rahuPlateImg,
  Ketu: ketuPlateImg,
};

const DOMAIN_BANNER_SRC: Partial<Record<LifePortraitDomainKey, string>> = {
  life: '/assets/intelligence/sun-banner.jpg',
  relationships: relationshipsPlateImg,
  career: '/assets/intelligence/saturn-banner.jpg',
  wealth: wealthPlateImg,
  wellbeing: '/assets/intelligence/moon-banner.jpg',
  evolution: evolutionPlateImg,
};

const DOMAIN_FALLBACK_PLANET: Record<LifePortraitDomainKey, LifePortraitPlanetAnchor> = {
  life: 'Sun',
  relationships: 'Venus',
  career: 'Saturn',
  wealth: 'Jupiter',
  wellbeing: 'Moon',
  evolution: 'Ketu',
};

const PLANET_TONE: Record<
  LifePortraitPlanetAnchor,
  { glow: string; ring: string; orbLit: string; orbShadow: string }
> = {
  Sun: {
    glow: 'rgba(214, 165, 84, 0.28)',
    ring: '#D6A85E',
    orbLit: '#ECC077',
    orbShadow: '#3D2614',
  },
  Moon: {
    glow: 'rgba(232, 227, 217, 0.22)',
    ring: '#E5DDD0',
    orbLit: '#F4EFE6',
    orbShadow: '#26231F',
  },
  Mars: {
    glow: 'rgba(178, 92, 68, 0.26)',
    ring: '#C97B59',
    orbLit: '#D48563',
    orbShadow: '#2C1914',
  },
  Mercury: {
    glow: 'rgba(184, 150, 90, 0.22)',
    ring: '#B8965A',
    orbLit: '#BFB19C',
    orbShadow: '#1D1A17',
  },
  Jupiter: {
    glow: 'rgba(196, 152, 92, 0.24)',
    ring: '#C9A26B',
    orbLit: '#DCB986',
    orbShadow: '#292017',
  },
  Venus: {
    glow: 'rgba(229, 206, 164, 0.22)',
    ring: '#E2C99C',
    orbLit: '#EFE3CB',
    orbShadow: '#2D271F',
  },
  Saturn: {
    glow: 'rgba(184, 150, 90, 0.24)',
    ring: '#B8965A',
    orbLit: '#D4B47B',
    orbShadow: '#252019',
  },
  Rahu: {
    glow: 'rgba(184, 150, 90, 0.22)',
    ring: '#D6A85E',
    orbLit: '#4B3E2B',
    orbShadow: '#141210',
  },
  Ketu: {
    glow: 'rgba(202, 194, 180, 0.20)',
    ring: '#DDD5C7',
    orbLit: '#D8CFC0',
    orbShadow: '#1A1815',
  },
  Ascendant: {
    glow: 'rgba(184, 150, 90, 0.24)',
    ring: '#B8965A',
    orbLit: '#E5D3B3',
    orbShadow: '#231F1B',
  },
};

function resolveIllustrationSrc(
  planetAnchor: LifePortraitPlanetAnchor,
  domainKey: LifePortraitDomainKey,
  illustrationKey?: string,
  variant: 'hero' | 'banner' | 'card' | 'plate' = 'card'
): string | undefined {
  if (illustrationKey && illustrationKey.startsWith('domain-')) {
    const keyPart = illustrationKey.slice(7) as LifePortraitDomainKey;
    if (DOMAIN_BANNER_SRC[keyPart]) return DOMAIN_BANNER_SRC[keyPart];
  }
  if (variant === 'banner' && !planetAnchor && DOMAIN_BANNER_SRC[domainKey]) {
    return DOMAIN_BANNER_SRC[domainKey];
  }
  return PLANET_BANNER_SRC[planetAnchor] ?? DOMAIN_BANNER_SRC[domainKey];
}

export const LifePortraitIllustration: React.FC<LifePortraitIllustrationProps> = ({
  planetAnchor,
  domainKey = 'life',
  illustrationKey,
  variant = 'card',
  className = '',
}) => {
  const resolvedPlanet = planetAnchor ?? DOMAIN_FALLBACK_PLANET[domainKey] ?? 'Sun';
  const rasterSrc = resolveIllustrationSrc(resolvedPlanet, domainKey, illustrationKey, variant);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const tone = PLANET_TONE[resolvedPlanet] ?? PLANET_TONE.Sun;

  const showRaster = Boolean(rasterSrc) && failedSrc !== rasterSrc;
  const cx = variant === 'card' ? 76 : variant === 'plate' ? 50 : 78;

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-[#25221E] select-none ${className}`}
    >
      {/* Underlying raster planet or editorial domain plate when available */}
      {showRaster && (
        <img
          src={rasterSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(rasterSrc ?? null)}
          style={{ objectPosition: variant === 'plate' ? '72% 50%' : '82% 50%' }}
          className={`absolute inset-0 h-full w-full object-cover pointer-events-none ${
            variant === 'hero' ? 'opacity-85 scale-[1.03]' : 'opacity-80'
          }`}
        />
      )}

      {/* Atmospheric glow + obsidian scrim */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: showRaster
            ? `radial-gradient(circle at ${cx}% 48%, ${tone.glow} 0%, rgba(37,34,30,0.56) 48%, rgba(37,34,30,0.90) 100%)`
            : `radial-gradient(circle at ${cx}% 48%, ${tone.glow} 0%, rgba(42,38,33,0.94) 55%, #1E1B17 100%)`,
        }}
      />

      {/* Editorial astrolabe geometric engraving overlay */}
      <svg
        viewBox="0 0 240 140"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full pointer-events-none"
      >
        <defs>
          <radialGradient id={`lp-orb-${resolvedPlanet}-${variant}`} cx="36%" cy="34%" r="66%">
            <stop offset="0%" stopColor={tone.orbLit} />
            <stop offset="100%" stopColor={tone.orbShadow} />
          </radialGradient>
        </defs>

        <g transform={`translate(${variant === 'plate' ? 120 : 182}, 70)`}>
          {/* Fine observatory declination rings */}
          <circle
            cx="0"
            cy="0"
            r="56"
            fill="none"
            stroke={tone.ring}
            strokeOpacity="0.24"
            strokeWidth="0.65"
            strokeDasharray="2 3"
          />
          <circle
            cx="0"
            cy="0"
            r="41"
            fill="none"
            stroke={tone.ring}
            strokeOpacity="0.34"
            strokeWidth="0.6"
          />
          <ellipse
            cx="0"
            cy="0"
            rx="68"
            ry="18"
            transform="rotate(-22)"
            fill="none"
            stroke={tone.ring}
            strokeOpacity="0.26"
            strokeWidth="0.6"
          />
          {/* Crosshair meridians */}
          <line x1="-66" y1="0" x2="66" y2="0" stroke={tone.ring} strokeOpacity="0.16" strokeWidth="0.5" />
          <line x1="0" y1="-64" x2="0" y2="64" stroke={tone.ring} strokeOpacity="0.16" strokeWidth="0.5" />

          {/* Procedural planet core when no raster asset is used (Ascendant or load fallback) */}
          {!showRaster && (
            <>
              <circle
                cx="0"
                cy="0"
                r={resolvedPlanet === 'Rahu' || resolvedPlanet === 'Ketu' ? 24 : 26}
                fill={`url(#lp-orb-${resolvedPlanet}-${variant})`}
                stroke={tone.ring}
                strokeOpacity="0.52"
                strokeWidth="0.85"
              />
              {resolvedPlanet === 'Rahu' && (
                <circle
                  cx="5"
                  cy="-3"
                  r="22"
                  fill="#171411"
                  stroke="#E6C78A"
                  strokeOpacity="0.55"
                  strokeWidth="0.9"
                />
              )}
              {resolvedPlanet === 'Ketu' && (
                <circle
                  cx="-6"
                  cy="4"
                  r="19"
                  fill="#1D1A16"
                  stroke="#DDD5C7"
                  strokeOpacity="0.35"
                  strokeWidth="0.7"
                />
              )}
            </>
          )}

          {/* Cardinal calibration nodes */}
          <circle cx="41" cy="0" r="1.5" fill={tone.ring} fillOpacity="0.75" />
          <circle cx="-29" cy="-29" r="1.3" fill={tone.ring} fillOpacity="0.6" />
        </g>
      </svg>

      {/* Directional readable scrim on the left where editorial titles sit */}
      {variant !== 'plate' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(31,28,24,0.92) 0%, rgba(31,28,24,0.72) 52%, rgba(31,28,24,0.18) 100%)',
          }}
        />
      )}
    </div>
  );
};

export default LifePortraitIllustration;
