import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseAssetUrl } from '../../../lib/supabaseAssets';

export type PlanetaryBodyKey =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type PlanetaryVisualVariant = 'banner' | 'thumbnail' | 'backdrop';

export interface PlanetaryVisualSpec {
  key: PlanetaryBodyKey;
  assetType: 'raster' | 'procedural';
  src?: string;
  alt: string;
  objectPosition: string;
  thumbnailObjectPosition: string;
  glowTint: string;
  sanskritLabel: string;
}

export const PLANETARY_VISUAL_REGISTRY: Record<PlanetaryBodyKey, PlanetaryVisualSpec> = {
  Sun: {
    key: 'Sun',
    assetType: 'raster',
    src: getSupabaseAssetUrl('assets/intelligence/sun-banner.jpg'),
    alt: 'Incandescent solar photosphere with aged-brass corona filaments framed against warm obsidian void',
    objectPosition: '82% 50%',
    thumbnailObjectPosition: '100% 50%',
    glowTint: 'rgba(214, 165, 84, 0.24)',
    sanskritLabel: 'Surya',
  },
  Moon: {
    key: 'Moon',
    assetType: 'raster',
    src: getSupabaseAssetUrl('assets/intelligence/moon-banner.jpg'),
    alt: 'Cratered silvery-ivory lunar crescent against deep warm obsidian void',
    objectPosition: '84% 50%',
    thumbnailObjectPosition: '100% 50%',
    glowTint: 'rgba(232, 227, 217, 0.18)',
    sanskritLabel: 'Chandra',
  },
  Mars: {
    key: 'Mars',
    assetType: 'raster',
    src: getSupabaseAssetUrl('assets/intelligence/mars-banner.jpg'),
    alt: 'Iron-oxide Martian desert plains and canyon ridges illuminated by muted terracotta rim light',
    objectPosition: '80% 50%',
    thumbnailObjectPosition: '98% 50%',
    glowTint: 'rgba(178, 92, 68, 0.24)',
    sanskritLabel: 'Mangala',
  },
  Mercury: {
    key: 'Mercury',
    assetType: 'procedural',
    alt: 'Cratered slate-obsidian globe of Mercury with warm aged-brass terminator glow',
    objectPosition: '76% 50%',
    thumbnailObjectPosition: '50% 50%',
    glowTint: 'rgba(184, 150, 90, 0.18)',
    sanskritLabel: 'Budha',
  },
  Jupiter: {
    key: 'Jupiter',
    assetType: 'raster',
    src: getSupabaseAssetUrl('assets/intelligence/jupiter-banner.jpg'),
    alt: 'Banded amber-ochre gas giant atmosphere of Jupiter with swirling storm eddies',
    objectPosition: '80% 50%',
    thumbnailObjectPosition: '98% 50%',
    glowTint: 'rgba(196, 152, 92, 0.22)',
    sanskritLabel: 'Brihaspati',
  },
  Venus: {
    key: 'Venus',
    assetType: 'raster',
    src: getSupabaseAssetUrl('assets/intelligence/venus-banner.jpg'),
    alt: 'Luminous champagne-cream cloud veils of Venus with delicate golden terminator glow',
    objectPosition: '80% 50%',
    thumbnailObjectPosition: '98% 50%',
    glowTint: 'rgba(229, 206, 164, 0.20)',
    sanskritLabel: 'Shukra',
  },
  Saturn: {
    key: 'Saturn',
    assetType: 'raster',
    src: getSupabaseAssetUrl('assets/intelligence/saturn-banner.jpg'),
    alt: 'Warm sandstone globe of Saturn encircled by aged-brass and bronze ring planes',
    objectPosition: '79% 50%',
    thumbnailObjectPosition: '98% 50%',
    glowTint: 'rgba(184, 150, 90, 0.22)',
    sanskritLabel: 'Shani',
  },
  Rahu: {
    key: 'Rahu',
    assetType: 'procedural',
    alt: 'Ascending lunar eclipse node showing deep obsidian umbra occluding a warm brass solar ring',
    objectPosition: '76% 50%',
    thumbnailObjectPosition: '50% 50%',
    glowTint: 'rgba(184, 150, 90, 0.20)',
    sanskritLabel: 'Rahu',
  },
  Ketu: {
    key: 'Ketu',
    assetType: 'procedural',
    alt: 'Descending lunar shadow node showing inverted silver-brass crescent occlusion and orbital arcs',
    objectPosition: '76% 50%',
    thumbnailObjectPosition: '50% 50%',
    glowTint: 'rgba(202, 194, 180, 0.16)',
    sanskritLabel: 'Ketu',
  },
};

const ALIAS_MAP: Record<string, PlanetaryBodyKey> = {
  sun: 'Sun',
  surya: 'Sun',
  moon: 'Moon',
  chandra: 'Moon',
  mars: 'Mars',
  mangala: 'Mars',
  kuja: 'Mars',
  mercury: 'Mercury',
  budha: 'Mercury',
  jupiter: 'Jupiter',
  brihaspati: 'Jupiter',
  guru: 'Jupiter',
  venus: 'Venus',
  shukra: 'Venus',
  saturn: 'Saturn',
  shani: 'Saturn',
  sani: 'Saturn',
  rahu: 'Rahu',
  'north node': 'Rahu',
  ketu: 'Ketu',
  'south node': 'Ketu',
};

export function normalizePlanetaryBody(raw?: string | null): PlanetaryBodyKey | null {
  if (!raw) return null;
  let cleaned = String(raw).trim();
  if (cleaned.toLowerCase().startsWith('planet:')) {
    cleaned = cleaned.slice(7);
  }
  const normalized = cleaned
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (ALIAS_MAP[normalized]) return ALIAS_MAP[normalized];
  for (const [alias, key] of Object.entries(ALIAS_MAP)) {
    if (normalized === alias || normalized.startsWith(`${alias} `)) {
      return key;
    }
  }
  return null;
}

const preloadedSrcSet = new Set<string>();
const failedSrcSet = new Set<string>();

function preloadRasterAssets() {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const spec of Object.values(PLANETARY_VISUAL_REGISTRY)) {
    if (spec.assetType !== 'raster' || !spec.src) continue;
    if (preloadedSrcSet.has(spec.src) || failedSrcSet.has(spec.src)) continue;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (spec.src) preloadedSrcSet.add(spec.src);
    };
    img.onerror = () => {
      if (spec.src) failedSrcSet.add(spec.src);
    };
    img.src = spec.src;
  }
}

interface ProceduralBodyProps {
  body: PlanetaryBodyKey;
  variant: PlanetaryVisualVariant;
}

const ProceduralCelestialArtwork: React.FC<ProceduralBodyProps> = ({ body, variant }) => {
  const isThumb = variant === 'thumbnail';
  const isBackdrop = variant === 'backdrop';
  const spec = PLANETARY_VISUAL_REGISTRY[body];

  // Center position shifts cleanly depending on full-width banner vs square medallion thumbnail
  const cx = isThumb ? 50 : isBackdrop ? 78 : 74;
  const cy = 50;

  if (body === 'Rahu') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          background: isThumb
            ? `radial-gradient(circle at 62% 48%, rgba(184,150,90,0.22) 0%, rgba(47,43,38,0.92) 55%, #1E1B18 100%)`
            : `radial-gradient(circle at ${cx}% ${cy}%, ${spec.glowTint} 0%, rgba(37,34,30,0.65) 38%, rgba(37,34,30,0) 68%)`,
        }}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio={isThumb ? 'xMidYMid meet' : 'xMaxYMid slice'}
          className="h-full w-full"
        >
          <defs>
            <radialGradient id={`rahu-corona-${variant}`} cx="50%" cy="50%" r="50%">
              <stop offset="52%" stopColor="#B8965A" stopOpacity="0.82" />
              <stop offset="68%" stopColor="#D6A85E" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#25221E" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`rahu-umbra-${variant}`} cx="42%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#141210" />
              <stop offset="78%" stopColor="#1F1C18" />
              <stop offset="100%" stopColor="#383026" />
            </radialGradient>
          </defs>
          <g transform={`translate(${isThumb ? 50 : 75} 50)`}>
            {/* Subtle orbital ellipse */}
            <ellipse
              cx="0"
              cy="0"
              rx={isThumb ? 41 : 40}
              ry={isThumb ? 15 : 14}
              transform="rotate(-24)"
              fill="none"
              stroke="#B8965A"
              strokeOpacity="0.28"
              strokeWidth="0.65"
              strokeDasharray="2.2 2.4"
            />
            {/* Solar corona bloom behind eclipse */}
            <circle cx="0" cy="0" r={isThumb ? 35 : 33} fill={`url(#rahu-corona-${variant})`} />
            {/* Bright asymmetrical flare crescent */}
            <circle
              cx="1.8"
              cy="-1.4"
              r={isThumb ? 23.5 : 22}
              fill="none"
              stroke="#E6C78A"
              strokeOpacity="0.72"
              strokeWidth={isThumb ? 1.8 : 1.5}
            />
            {/* Ascending Lunar Shadow Umbra */}
            <circle
              cx="-1.5"
              cy="1.2"
              r={isThumb ? 22.8 : 21.5}
              fill={`url(#rahu-umbra-${variant})`}
              stroke="#B8965A"
              strokeOpacity="0.35"
              strokeWidth="0.6"
            />
            {/* Ascending node tick */}
            <circle cx="16" cy="-16" r="1.4" fill="#E6C78A" fillOpacity="0.9" />
          </g>
        </svg>
      </div>
    );
  }

  if (body === 'Ketu') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{
          background: isThumb
            ? `radial-gradient(circle at 40% 52%, rgba(202,194,180,0.18) 0%, rgba(44,40,36,0.92) 56%, #1B1916 100%)`
            : `radial-gradient(circle at ${cx}% ${cy}%, ${spec.glowTint} 0%, rgba(37,34,30,0.62) 38%, rgba(37,34,30,0) 68%)`,
        }}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio={isThumb ? 'xMidYMid meet' : 'xMaxYMid slice'}
          className="h-full w-full"
        >
          <defs>
            <radialGradient id={`ketu-halo-${variant}`} cx="50%" cy="50%" r="50%">
              <stop offset="48%" stopColor="#DDD5C7" stopOpacity="0.48" />
              <stop offset="72%" stopColor="#B8965A" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#25221E" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`ketu-shadow-${variant}`} cx="58%" cy="52%" r="54%">
              <stop offset="0%" stopColor="#161412" />
              <stop offset="75%" stopColor="#23201C" />
              <stop offset="100%" stopColor="#3B352D" />
            </radialGradient>
            <mask id={`ketu-crescent-mask-${variant}`}>
              <rect x="-40" y="-40" width="80" height="80" fill="white" />
              <circle cx="6.2" cy="-3.2" r={isThumb ? 21 : 19.5} fill="black" />
            </mask>
          </defs>
          <g transform={`translate(${isThumb ? 50 : 75} 50)`}>
            {/* Twin descending shadow orbit arcs */}
            <circle
              cx="0"
              cy="0"
              r={isThumb ? 35 : 34}
              fill="none"
              stroke="#DDD5C7"
              strokeOpacity="0.22"
              strokeWidth="0.6"
              strokeDasharray="1.8 2.8"
            />
            <ellipse
              cx="0"
              cy="0"
              rx={isThumb ? 40 : 39}
              ry={isThumb ? 13 : 12}
              transform="rotate(26)"
              fill="none"
              stroke="#B8965A"
              strokeOpacity="0.25"
              strokeWidth="0.65"
            />
            <circle cx="0" cy="0" r={isThumb ? 33 : 31} fill={`url(#ketu-halo-${variant})`} />
            {/* Silvery-ivory lunar crescent */}
            <circle
              cx="0"
              cy="0"
              r={isThumb ? 22 : 20.5}
              fill="#E5DDD0"
              fillOpacity="0.88"
              mask={`url(#ketu-crescent-mask-${variant})`}
            />
            {/* Inner shadow body */}
            <circle
              cx="3.5"
              cy="-1.8"
              r={isThumb ? 20.2 : 18.8}
              fill={`url(#ketu-shadow-${variant})`}
              stroke="#DDD5C7"
              strokeOpacity="0.22"
              strokeWidth="0.5"
            />
            {/* Descending node calibration point */}
            <circle cx="-17" cy="14" r="1.35" fill="#DDD5C7" fillOpacity="0.85" />
          </g>
        </svg>
      </div>
    );
  }

  // Mercury (plus clean fallback sphere if any raster fails to decode)
  const paletteByBody: Record<
    PlanetaryBodyKey,
    { lit: string; mid: string; shadow: string; rim: string }
  > = {
    Sun: { lit: '#E7B96E', mid: '#B67B34', shadow: '#3D2614', rim: '#F6D99B' },
    Moon: { lit: '#ECE7DC', mid: '#9B9488', shadow: '#26231F', rim: '#FAF7F2' },
    Mars: { lit: '#C97B59', mid: '#84422D', shadow: '#2A1914', rim: '#DFA07C' },
    Mercury: { lit: '#B7AA96', mid: '#635B50', shadow: '#1D1A17', rim: '#D7C39B' },
    Jupiter: { lit: '#D7B482', mid: '#8A6741', shadow: '#282018', rim: '#EED4AA' },
    Venus: { lit: '#ECE0C6', mid: '#B49A74', shadow: '#2D271F', rim: '#F7EEDF' },
    Saturn: { lit: '#D4B47B', mid: '#8A6F46', shadow: '#27221B', rim: '#E6CA96' },
    Rahu: { lit: '#B8965A', mid: '#483B28', shadow: '#161412', rim: '#DFC18B' },
    Ketu: { lit: '#DDD5C7', mid: '#565047', shadow: '#191714', rim: '#EFE9DE' },
  };
  const pal = paletteByBody[body] || paletteByBody.Mercury;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
      style={{
        background: `radial-gradient(circle at ${cx}% ${cy}%, ${spec.glowTint} 0%, rgba(37,34,30,0) 65%)`,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio={isThumb ? 'xMidYMid meet' : 'xMaxYMid slice'}
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={`proc-sphere-${body}-${variant}`} cx="34%" cy="38%" r="68%">
            <stop offset="0%" stopColor={pal.lit} />
            <stop offset="52%" stopColor={pal.mid} />
            <stop offset="100%" stopColor={pal.shadow} />
          </radialGradient>
        </defs>
        <g transform={`translate(${isThumb ? 50 : 75} 50)`}>
          {/* Subtle ecliptic reference arc */}
          <circle
            cx="0"
            cy="0"
            r={isThumb ? 35 : 34}
            fill="none"
            stroke="#B8965A"
            strokeOpacity="0.20"
            strokeWidth="0.6"
            strokeDasharray="1.8 3"
          />
          <circle
            cx="0"
            cy="0"
            r={isThumb ? 23.5 : 22.5}
            fill={`url(#proc-sphere-${body}-${variant})`}
            stroke={pal.rim}
            strokeOpacity="0.38"
            strokeWidth="0.7"
          />
          {/* Subtle crater basins & meridian calibration for Mercury / rocky fallback */}
          <ellipse
            cx="-5"
            cy="-4"
            rx="4.2"
            ry="3.1"
            fill="#1D1A17"
            fillOpacity="0.16"
          />
          <circle cx="5.5" cy="7" r="2.8" fill="#1D1A17" fillOpacity="0.2" />
          <circle cx="-8.5" cy="6.5" r="1.9" fill={pal.rim} fillOpacity="0.14" />
          {body === 'Saturn' && (
            <ellipse
              cx="0"
              cy="0"
              rx={isThumb ? 36 : 35}
              ry={isThumb ? 9.5 : 9}
              transform="rotate(-24)"
              fill="none"
              stroke="#B8965A"
              strokeOpacity="0.62"
              strokeWidth="2.1"
            />
          )}
        </g>
      </svg>
    </div>
  );
};

interface LayerVisualProps {
  body: PlanetaryBodyKey;
  variant: PlanetaryVisualVariant;
  isFailed: boolean;
  onImageError: (src: string) => void;
  onImageLoad: (src: string) => void;
}

const PlanetaryVisualLayer: React.FC<LayerVisualProps> = ({
  body,
  variant,
  isFailed,
  onImageError,
  onImageLoad,
}) => {
  const spec = PLANETARY_VISUAL_REGISTRY[body];
  const useRaster = spec.assetType === 'raster' && Boolean(spec.src) && !isFailed;

  if (!useRaster) {
    return <ProceduralCelestialArtwork body={body} variant={variant} />;
  }

  const objectPosition =
    variant === 'thumbnail' ? spec.thumbnailObjectPosition : spec.objectPosition;

  return (
    <img
      src={spec.src}
      alt={spec.alt}
      referrerPolicy="no-referrer"
      onLoad={() => spec.src && onImageLoad(spec.src)}
      onError={() => spec.src && onImageError(spec.src)}
      style={{ objectPosition }}
      className={`absolute inset-0 h-full w-full object-cover pointer-events-none select-none ${
        variant === 'thumbnail'
          ? 'scale-[1.12]'
          : variant === 'backdrop'
          ? 'opacity-85'
          : 'opacity-90'
      }`}
    />
  );
};

export interface PlanetaryVisualAssetProps {
  planetName?: string | null;
  variant?: PlanetaryVisualVariant;
  className?: string;
  /** Optional accessible title; decorative layers remain hidden from screen readers when omitted */
  decorative?: boolean;
}

const PlanetaryVisualAsset: React.FC<PlanetaryVisualAssetProps> = ({
  planetName,
  variant = 'banner',
  className = '',
  decorative = true,
}) => {
  const normalizedBody = useMemo(
    () => normalizePlanetaryBody(planetName) || 'Saturn',
    [planetName]
  );

  const [displayedBody, setDisplayedBody] = useState<PlanetaryBodyKey>(normalizedBody);
  const [previousBody, setPreviousBody] = useState<PlanetaryBodyKey | null>(null);
  const [incomingVisible, setIncomingVisible] = useState<boolean>(true);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const fadeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    preloadRasterAssets();
  }, []);

  useEffect(() => {
    if (normalizedBody === displayedBody) return;

    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }

    setPreviousBody(displayedBody);
    setDisplayedBody(normalizedBody);
    setIncomingVisible(false);

    const rafId = window.requestAnimationFrame(() => {
      setIncomingVisible(true);
    });

    fadeTimerRef.current = window.setTimeout(() => {
      setPreviousBody(null);
      fadeTimerRef.current = null;
    }, 230);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [normalizedBody, displayedBody]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  const handleImageError = (src: string) => {
    failedSrcSet.add(src);
    setFailedSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const handleImageLoad = (src: string) => {
    preloadedSrcSet.add(src);
    setIncomingVisible(true);
  };

  const activeSpec = PLANETARY_VISUAL_REGISTRY[displayedBody];
  const prevSpec = previousBody ? PLANETARY_VISUAL_REGISTRY[previousBody] : null;
  const activeFailed = Boolean(
    activeSpec.src && (failedSrcs[activeSpec.src] || failedSrcSet.has(activeSpec.src))
  );
  const prevFailed = Boolean(
    prevSpec?.src && (failedSrcs[prevSpec.src] || failedSrcSet.has(prevSpec.src))
  );

  if (variant === 'thumbnail') {
    return (
      <span
        aria-hidden={decorative}
        className={`relative inline-flex shrink-0 overflow-hidden bg-[#1D1A17] border border-[#B8965A]/30 ${className}`}
      >
        {previousBody && prevSpec && (
          <span className="absolute inset-0">
            <PlanetaryVisualLayer
              body={previousBody}
              variant="thumbnail"
              isFailed={prevFailed}
              onImageError={handleImageError}
              onImageLoad={handleImageLoad}
            />
          </span>
        )}
        <span
          className={`absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none ${
            incomingVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <PlanetaryVisualLayer
            body={displayedBody}
            variant="thumbnail"
            isFailed={activeFailed}
            onImageError={handleImageError}
            onImageLoad={handleImageLoad}
          />
        </span>
        {/* Subtle observatory rim vignette */}
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none rounded-[inherit] ring-1 ring-inset ring-white/10"
        />
      </span>
    );
  }

  return (
    <div
      aria-hidden={decorative}
      data-planet-visual={displayedBody}
      data-visual-variant={variant}
      className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}
    >
      {/* Outgoing layer retained briefly for smooth opacity crossfade */}
      {previousBody && prevSpec && (
        <div className="absolute inset-0">
          <PlanetaryVisualLayer
            body={previousBody}
            variant={variant}
            isFailed={prevFailed}
            onImageError={handleImageError}
            onImageLoad={handleImageLoad}
          />
        </div>
      )}

      {/* Active layer */}
      <div
        key={displayedBody}
        className={`absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none ${
          incomingVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <PlanetaryVisualLayer
          body={displayedBody}
          variant={variant}
          isFailed={activeFailed}
          onImageError={handleImageError}
          onImageLoad={handleImageLoad}
        />
      </div>

      {/* Left-to-right Obsidian contrast scrim ensuring crisp text readability at all container widths */}
      {variant === 'backdrop' ? (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#25221E] via-[#25221E]/90 to-[#2F2B26]/35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#25221E]/60 via-transparent to-[#25221E]/25"
          />
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#25221E] via-[#25221E]/90 to-[#2F2B26]/[0.22]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#25221E]/55 via-transparent to-transparent"
          />
        </>
      )}
    </div>
  );
};

export default PlanetaryVisualAsset;
