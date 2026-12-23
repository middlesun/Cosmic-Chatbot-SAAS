import React, { useState } from 'react';
import type {
  LifePortraitDiscoveryCategory,
  LifePortraitDomainKey,
  LifePortraitExplorationKey,
  LifePortraitNinePlanet,
  LifePortraitPlanetAnchor,
} from '../../../lib/lifePortraitTypes';
import { getSupabaseAssetUrl, getSupabaseImageUrl } from '../../../lib/supabaseAssets';
const washIndigoImg = getSupabaseImageUrl('lp_wash_indigo_romantic_1797859227267.jpg');
const washPlumImg = getSupabaseImageUrl('lp_wash_plum_romantic_1797859228906.jpg');
const washTealImg = getSupabaseImageUrl('lp_wash_teal_romantic_1797859227770.jpg');
const washDuskImg = getSupabaseImageUrl('lp_wash_dusk_romantic_1797859230252.jpg');
const domainRelationshipsGoldImg = getSupabaseImageUrl('domain_relationships_gold_1797791573569.jpg');
const domainCareerGoldImg = getSupabaseImageUrl('domain_career_celestial_gold_1797852453629.jpg');
const domainWellbeingGoldImg = getSupabaseImageUrl('domain_wellbeing_gold_1797791574672.jpg');
const domainEvolutionGoldImg = getSupabaseImageUrl('domain_evolution_celestial_gold_1797852454074.jpg');

const mercuryPlateImg = getSupabaseImageUrl('lp_mercury_plate_1797402053524.jpg');
const rahuPlateImg = getSupabaseImageUrl('lp_rahu_plate_1797402051605.jpg');
const ketuPlateImg = getSupabaseImageUrl('lp_ketu_plate_1797402052570.jpg');
const discoveryHousePillarsImg = getSupabaseImageUrl('discovery_house_pillars_1797483814342.jpg');

const domainLifeCompassImg = getSupabaseImageUrl('domain_life_compass_1797482340337.jpg');
const domainWealthTreeImg = getSupabaseImageUrl('domain_wealth_tree_1797482340184.jpg');
const discoveryCoreAxisImg = getSupabaseImageUrl('discovery_core_axis_1797483812969.jpg');
const discoveryYogaGraceImg = getSupabaseImageUrl('discovery_yoga_grace_1797483811923.jpg');
const discoveryVargaMirrorImg = getSupabaseImageUrl('discovery_varga_mirror_1797483812265.jpg');
const discoveryKarmicDepthImg = getSupabaseImageUrl('discovery_karmic_depth_1797483812581.jpg');
const discoveryPlanetaryDignityImg = getSupabaseImageUrl('discovery_planetary_dignity_1797483814331.jpg');

export const LIFE_PORTRAIT_CATEGORY_ART: Record<LifePortraitDomainKey, string> = {
  life: domainLifeCompassImg,
  relationships: domainRelationshipsGoldImg,
  career: domainCareerGoldImg,
  wealth: domainWealthTreeImg,
  wellbeing: domainWellbeingGoldImg,
  evolution: domainEvolutionGoldImg,
};

export const DISCOVERY_CATEGORY_ART: Record<LifePortraitDiscoveryCategory, string> = {
  core_axis: discoveryCoreAxisImg,
  yoga: discoveryYogaGraceImg,
  varga_contrast: discoveryVargaMirrorImg,
  karmic_knot: discoveryKarmicDepthImg,
  house_architecture: discoveryHousePillarsImg,
  planetary_strength: discoveryPlanetaryDignityImg,
};

const DISCOVERY_KEY_ART: Record<string, string> = {
  'discovery-core-axis': discoveryCoreAxisImg,
  'discovery-yoga': discoveryYogaGraceImg,
  'discovery-varga-contrast': discoveryVargaMirrorImg,
  'discovery-karmic-knot': discoveryKarmicDepthImg,
  'discovery-house-architecture': discoveryHousePillarsImg,
  'discovery-planetary-strength': discoveryPlanetaryDignityImg,
};

export const BIRTH_CHART_EXPLORATION_ART: Record<LifePortraitExplorationKey, string> = {
  ascendant: washIndigoImg,
  'd1-analysis': washTealImg,
  'd9-analysis': washPlumImg,
  planets: washDuskImg,
  houses: washDuskImg,
  'yogas-strengths': washIndigoImg,
  'doshas-weaknesses': washPlumImg,
  'unique-patterns': washTealImg,
};

export const LIFE_PORTRAIT_PLANET_ART: Record<LifePortraitNinePlanet, string> = {
  Sun: getSupabaseAssetUrl('assets/life-portrait/planet-sun.jpg'),
  Moon: getSupabaseAssetUrl('assets/life-portrait/planet-moon.jpg'),
  Mars: getSupabaseAssetUrl('assets/life-portrait/planet-mars.jpg'),
  Mercury: getSupabaseAssetUrl('assets/life-portrait/planet-mercury.jpg'),
  Jupiter: getSupabaseAssetUrl('assets/life-portrait/planet-jupiter.jpg'),
  Venus: getSupabaseAssetUrl('assets/life-portrait/planet-venus.jpg'),
  Saturn: getSupabaseAssetUrl('assets/life-portrait/planet-saturn.jpg'),
  Rahu: getSupabaseAssetUrl('assets/life-portrait/planet-rahu.jpg'),
  Ketu: getSupabaseAssetUrl('assets/life-portrait/planet-ketu.jpg'),
};

export const DARK_CELESTIAL_SKY_BG = getSupabaseAssetUrl('assets/life-portrait/sky-backdrop.jpg');

interface LifePortraitIllustrationProps {
  planetAnchor?: LifePortraitPlanetAnchor;
  domainKey?: LifePortraitDomainKey;
  discoveryCategory?: LifePortraitDiscoveryCategory;
  illustrationKey?: string;
  variant?: 'hero' | 'banner' | 'card' | 'plate' | 'artwork' | 'thumbnail';
  className?: string;
}

const PLANET_BANNER_SRC: Partial<Record<LifePortraitPlanetAnchor, string>> = {
  Sun: getSupabaseAssetUrl('assets/intelligence/sun-banner.jpg'),
  Moon: getSupabaseAssetUrl('assets/intelligence/moon-banner.jpg'),
  Mars: getSupabaseAssetUrl('assets/intelligence/mars-banner.jpg'),
  Mercury: mercuryPlateImg,
  Jupiter: getSupabaseAssetUrl('assets/intelligence/jupiter-banner.jpg'),
  Venus: getSupabaseAssetUrl('assets/intelligence/venus-banner.jpg'),
  Saturn: getSupabaseAssetUrl('assets/intelligence/saturn-banner.jpg'),
  Rahu: rahuPlateImg,
  Ketu: ketuPlateImg,
};

const DOMAIN_BANNER_SRC: Partial<Record<LifePortraitDomainKey, string>> = {
  life: domainLifeCompassImg,
  relationships: domainRelationshipsGoldImg,
  career: domainCareerGoldImg,
  wealth: domainWealthTreeImg,
  wellbeing: domainWellbeingGoldImg,
  evolution: domainEvolutionGoldImg,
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

export function inferDiscoveryCategoryFromKey(
  illustrationKey?: string,
  articleId?: string
): LifePortraitDiscoveryCategory | undefined {
  if (illustrationKey) {
    if (illustrationKey === 'discovery-core-axis') return 'core_axis';
    if (illustrationKey === 'discovery-yoga' || illustrationKey.startsWith('yoga-')) return 'yoga';
    if (
      illustrationKey === 'discovery-varga-contrast' ||
      illustrationKey.startsWith('varga-')
    ) {
      return 'varga_contrast';
    }
    if (
      illustrationKey === 'discovery-karmic-knot' ||
      illustrationKey.startsWith('dosha-')
    ) {
      return 'karmic_knot';
    }
    if (illustrationKey === 'discovery-house-architecture') return 'house_architecture';
    if (illustrationKey === 'discovery-planetary-strength') return 'planetary_strength';
  }
  if (articleId) {
    if (articleId.includes('lagnesh')) return 'core_axis';
    if (articleId.includes('d1-d9')) return 'varga_contrast';
    if (articleId.includes('axis-dialogue') || articleId.includes('bhava-chalit')) {
      return 'house_architecture';
    }
    if (articleId.includes('papakartari') || articleId.includes('punarphoo')) {
      return 'karmic_knot';
    }
  }
  return undefined;
}

export function getLifePortraitPlanetAssetSrc(
  planetAnchor: LifePortraitPlanetAnchor = 'Sun',
  domainKey: LifePortraitDomainKey = 'life',
  illustrationKey?: string,
  variant: 'hero' | 'banner' | 'card' | 'plate' | 'artwork' | 'thumbnail' = 'card',
  discoveryCategory?: LifePortraitDiscoveryCategory
): string | undefined {
  // 1. Explicit bespoke discovery plate keys always resolve directly
  if (illustrationKey && DISCOVERY_KEY_ART[illustrationKey]) {
    return DISCOVERY_KEY_ART[illustrationKey];
  }

  // 1b. Birth Chart Exploration plates resolve directly when keyed
  if (illustrationKey && illustrationKey in BIRTH_CHART_EXPLORATION_ART) {
    return BIRTH_CHART_EXPLORATION_ART[illustrationKey as LifePortraitExplorationKey];
  }

  // 2. Full-bleed domain artwork always takes domain painting
  if (variant === 'artwork') {
    if (DOMAIN_BANNER_SRC[domainKey]) return DOMAIN_BANNER_SRC[domainKey];
  }

  // 3. Explicit domain keys resolve to the 6 Celestial Romanticism domain paintings
  if (illustrationKey && illustrationKey.startsWith('domain-')) {
    const keyPart = illustrationKey.slice(7) as LifePortraitDomainKey;
    if (DOMAIN_BANNER_SRC[keyPart]) return DOMAIN_BANNER_SRC[keyPart];
  }

  // 4. For Signature Discoveries, pattern formations, and Essay Banners, prioritize bespoke discovery paintings
  if (variant !== 'thumbnail' && variant !== 'card') {
    const resolvedCategory =
      discoveryCategory ?? inferDiscoveryCategoryFromKey(illustrationKey);
    if (resolvedCategory && DISCOVERY_CATEGORY_ART[resolvedCategory]) {
      return DISCOVERY_CATEGORY_ART[resolvedCategory];
    }
  }

  // 5. Pattern keys (yoga-*, varga-*, dosha-*) use their matching bespoke paintings even in thumbnails
  const patternCategory = inferDiscoveryCategoryFromKey(illustrationKey);
  if (patternCategory && DISCOVERY_CATEGORY_ART[patternCategory]) {
    return DISCOVERY_CATEGORY_ART[patternCategory];
  }

  if (variant === 'banner' && !planetAnchor && DOMAIN_BANNER_SRC[domainKey]) {
    return DOMAIN_BANNER_SRC[domainKey];
  }

  return PLANET_BANNER_SRC[planetAnchor] ?? DOMAIN_BANNER_SRC[domainKey];
}

function isPainterlyIllustration(src: string | undefined): boolean {
  if (!src) return false;
  return (
    Object.values(LIFE_PORTRAIT_CATEGORY_ART).includes(src) ||
    Object.values(DISCOVERY_CATEGORY_ART).includes(src) ||
    Object.values(BIRTH_CHART_EXPLORATION_ART).includes(src)
  );
}

function getCardShiftX(rasterSrc: string | undefined): string {
  if (!rasterSrc) return '14%';
  if (rasterSrc.includes('sun-banner')) return '20%';
  if (rasterSrc.includes('moon-banner')) return '13%';
  if (rasterSrc.includes('mars-banner')) return '17%';
  if (rasterSrc.includes('jupiter-banner')) return '18%';
  if (rasterSrc.includes('venus-banner')) return '18%';
  if (rasterSrc.includes('saturn-banner')) return '13%';
  if (rasterSrc === mercuryPlateImg) return '6%';
  if (rasterSrc === rahuPlateImg || rasterSrc === ketuPlateImg) return '4%';
  return '10%';
}

function getCenteredObjectPosition(rasterSrc: string | undefined): string {
  if (!rasterSrc) return '50% 50%';
  if (isPainterlyIllustration(rasterSrc)) return '50% 45%';
  if (rasterSrc.includes('sun-banner')) return '68% 50%';
  if (rasterSrc.includes('moon-banner')) return '70% 50%';
  if (rasterSrc.includes('mars-banner')) return '70% 50%';
  if (rasterSrc.includes('jupiter-banner')) return '68% 50%';
  if (rasterSrc.includes('venus-banner')) return '70% 50%';
  if (rasterSrc.includes('saturn-banner')) return '66% 50%';
  return '50% 50%';
}

export const LifePortraitIllustration: React.FC<LifePortraitIllustrationProps> = ({
  planetAnchor,
  domainKey = 'life',
  discoveryCategory,
  illustrationKey,
  variant = 'card',
  className = '',
}) => {
  const resolvedPlanet = planetAnchor ?? DOMAIN_FALLBACK_PLANET[domainKey] ?? 'Sun';
  const rasterSrc = getLifePortraitPlanetAssetSrc(
    resolvedPlanet,
    domainKey,
    illustrationKey,
    variant,
    discoveryCategory
  );
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const tone = PLANET_TONE[resolvedPlanet] ?? PLANET_TONE.Sun;

  const showRaster = Boolean(rasterSrc) && failedSrc !== rasterSrc;
  const isPainterly = isPainterlyIllustration(rasterSrc);
  const cx = variant === 'card' ? 88 : variant === 'plate' || variant === 'thumbnail' ? 50 : 78;
  const hasPositionClass = /\b(absolute|fixed|sticky|relative)\b/.test(className);
  const cardShiftX = getCardShiftX(rasterSrc);
  const centeredObjPos = getCenteredObjectPosition(rasterSrc);

  // Full-saturation unobstructed painterly artwork variant (Domain tabs & Domain hero art)
  if (variant === 'artwork' && showRaster) {
    return (
      <div
        aria-hidden="true"
        className={`${hasPositionClass ? '' : 'relative '}overflow-hidden bg-[#221F1A] select-none ${className}`}
      >
        <img
          src={rasterSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(rasterSrc ?? null)}
          className="h-full w-full object-cover object-center pointer-events-none"
        />
      </div>
    );
  }

  // Jewel-like compact framed thumbnail for Warm Ivory placement cards
  if (variant === 'thumbnail') {
    return (
      <div
        aria-hidden="true"
        className={`${hasPositionClass ? '' : 'relative '}overflow-hidden bg-[#221F1A] select-none ${className}`}
      >
        {showRaster ? (
          <img
            src={rasterSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(rasterSrc ?? null)}
            style={{ objectPosition: centeredObjPos }}
            className="h-full w-full object-cover pointer-events-none scale-[1.06]"
          />
        ) : (
          <svg viewBox="0 0 80 80" className="h-full w-full pointer-events-none">
            <defs>
              <radialGradient id={`lp-thumb-${resolvedPlanet}`} cx="36%" cy="34%" r="66%">
                <stop offset="0%" stopColor={tone.orbLit} />
                <stop offset="100%" stopColor={tone.orbShadow} />
              </radialGradient>
            </defs>
            <circle cx="40" cy="40" r="26" fill="none" stroke={tone.ring} strokeOpacity="0.35" strokeWidth="0.8" />
            <circle
              cx="40"
              cy="40"
              r="14"
              fill={`url(#lp-thumb-${resolvedPlanet})`}
              stroke={tone.ring}
              strokeOpacity="0.6"
              strokeWidth="0.9"
            />
          </svg>
        )}
      </div>
    );
  }

  // Full-clarity plate (zero text overlay, pure painterly luminance)
  if (variant === 'plate' && showRaster) {
    return (
      <div
        aria-hidden="true"
        className={`${hasPositionClass ? '' : 'relative '}overflow-hidden bg-[#221F1A] select-none ${className}`}
      >
        <img
          src={rasterSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(rasterSrc ?? null)}
          style={{ objectPosition: centeredObjPos }}
          className="h-full w-full object-cover pointer-events-none"
        />
        {!isPainterly && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 60% 45%, ${tone.glow} 0%, rgba(30,26,22,0.12) 65%, rgba(26,22,18,0.34) 100%)`,
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${hasPositionClass ? '' : 'relative '}overflow-hidden bg-[#1F1C18] select-none ${className}`}
    >
      {showRaster && (
        <img
          src={rasterSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(rasterSrc ?? null)}
          style={
            variant === 'card'
              ? {
                  objectPosition: '100% 50%',
                  transform: `translateX(${cardShiftX}) scale(1.06)`,
                  maskImage:
                    'linear-gradient(90deg, transparent 0%, transparent 46%, rgba(0,0,0,0.35) 62%, rgba(0,0,0,0.88) 78%, #000 90%)',
                  WebkitMaskImage:
                    'linear-gradient(90deg, transparent 0%, transparent 46%, rgba(0,0,0,0.35) 62%, rgba(0,0,0,0.88) 78%, #000 90%)',
                }
              : {
                  objectPosition: isPainterly ? '50% 42%' : '82% 50%',
                }
          }
          className={`absolute inset-0 h-full w-full object-cover pointer-events-none ${
            variant === 'hero'
              ? 'opacity-92 scale-[1.02]'
              : variant === 'card'
              ? 'opacity-95'
              : 'opacity-95'
          }`}
        />
      )}

      {/* Atmospheric glow scrim (gentler on painterly artwork so colors shine while keeping overlaid copy legible) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: showRaster
            ? variant === 'card'
              ? `radial-gradient(circle at ${cx}% 50%, ${tone.glow} 0%, rgba(31,28,24,0.28) 42%, rgba(27,24,21,0.92) 78%)`
              : isPainterly
              ? 'linear-gradient(180deg, rgba(24,20,16,0.08) 0%, rgba(24,20,16,0.32) 55%, rgba(22,18,14,0.82) 100%)'
              : `radial-gradient(circle at ${cx}% 48%, ${tone.glow} 0%, rgba(33,29,24,0.36) 52%, rgba(29,25,21,0.72) 100%)`
            : `radial-gradient(circle at ${cx}% 48%, ${tone.glow} 0%, rgba(42,38,33,0.94) 55%, #1E1B17 100%)`,
        }}
      />

      {/* Editorial astrolabe geometric engraving overlay (only on legacy planet banners / fallbacks, never over full paintings) */}
      {!isPainterly && (
        <svg
          viewBox="0 0 240 140"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full pointer-events-none"
          style={
            variant === 'card'
              ? {
                  maskImage: 'linear-gradient(90deg, transparent 0%, transparent 52%, #000 84%)',
                  WebkitMaskImage:
                    'linear-gradient(90deg, transparent 0%, transparent 52%, #000 84%)',
                }
              : undefined
          }
        >
          <defs>
            <radialGradient id={`lp-orb-${resolvedPlanet}-${variant}`} cx="36%" cy="34%" r="66%">
              <stop offset="0%" stopColor={tone.orbLit} />
              <stop offset="100%" stopColor={tone.orbShadow} />
            </radialGradient>
          </defs>

          <g transform={`translate(${variant === 'card' ? 220 : 182}, 70)`}>
            <circle
              cx="0"
              cy="0"
              r="56"
              fill="none"
              stroke={tone.ring}
              strokeOpacity={variant === 'card' ? '0.18' : '0.24'}
              strokeWidth="0.65"
              strokeDasharray="2 3"
            />
            <circle
              cx="0"
              cy="0"
              r="41"
              fill="none"
              stroke={tone.ring}
              strokeOpacity={variant === 'card' ? '0.24' : '0.34'}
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
              strokeOpacity={variant === 'card' ? '0.18' : '0.26'}
              strokeWidth="0.6"
            />
            <line
              x1="-66"
              y1="0"
              x2="66"
              y2="0"
              stroke={tone.ring}
              strokeOpacity={variant === 'card' ? '0.12' : '0.16'}
              strokeWidth="0.5"
            />
            <line
              x1="0"
              y1="-64"
              x2="0"
              y2="64"
              stroke={tone.ring}
              strokeOpacity={variant === 'card' ? '0.12' : '0.16'}
              strokeWidth="0.5"
            />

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

            <circle cx="41" cy="0" r="1.5" fill={tone.ring} fillOpacity="0.75" />
            <circle cx="-29" cy="-29" r="1.3" fill={tone.ring} fillOpacity="0.6" />
          </g>
        </svg>
      )}

      {/* Directional readable scrim on the left where overlay titles sit */}
      {!isPainterly && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              variant === 'card'
                ? 'linear-gradient(90deg, rgba(28,25,21,0.96) 0%, rgba(28,25,21,0.92) 52%, rgba(28,25,21,0.68) 70%, rgba(28,25,21,0.10) 92%, rgba(28,25,21,0.0) 100%)'
                : 'linear-gradient(90deg, rgba(26,23,19,0.84) 0%, rgba(26,23,19,0.58) 54%, rgba(26,23,19,0.14) 100%)',
          }}
        />
      )}
    </div>
  );
};

export default LifePortraitIllustration;
