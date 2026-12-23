import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Search, X } from 'lucide-react';
import {
  LANGUAGE_CATALOG,
  resolveLanguageMeta,
  sortLanguagesEnglishFirst,
} from '../../lib/languageCatalog';
import { getSupabaseImageUrl } from '../../lib/supabaseAssets';
const heroSkyBase = getSupabaseImageUrl('hero_sky_base_1797778591863.jpg');
const heroCloudLeft = getSupabaseImageUrl('hero_cloud_left_1797778594467.jpg');
const heroCloudRight = getSupabaseImageUrl('hero_cloud_right_1797778596000.jpg');
const heroCloudVeil = getSupabaseImageUrl('hero_cloud_veil_1797778595666.jpg');

const LANDING_LANGUAGE_STORAGE_KEY = 'cc_preferred_language';
const LANDING_LANGUAGE_EVENT = 'cc-preferred-language-changed';

/** Subtle inline mineral/parchment grain data-URI for the clipped wordmark texture. */
const TITLE_GRAIN_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.96  0 0 0 0 0.89  0 0 0 0 0.74  0 0 0 0.28 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E\")";

interface DistantStar {
  id: string;
  top: string;
  left: string;
  size: number;
  baseOpacity: number;
  duration: number;
  delay: number;
}

const DISTANT_STARS: DistantStar[] = [
  { id: 's1', top: '16%', left: '22%', size: 1.5, baseOpacity: 0.78, duration: 5.0, delay: -1.1 },
  { id: 's2', top: '20%', left: '66%', size: 1.5, baseOpacity: 0.72, duration: 6.4, delay: -3.2 },
  { id: 's3', top: '27%', left: '43%', size: 1, baseOpacity: 0.56, duration: 7.2, delay: -2.0 },
  { id: 's4', top: '17%', left: '53%', size: 1.5, baseOpacity: 0.76, duration: 5.6, delay: -4.1 },
  { id: 's5', top: '23%', left: '79%', size: 1.5, baseOpacity: 0.68, duration: 7.6, delay: -1.6 },
  { id: 's6', top: '31%', left: '16%', size: 1.5, baseOpacity: 0.65, duration: 6.2, delay: -4.8 },
  { id: 's7', top: '36%', left: '72%', size: 1, baseOpacity: 0.58, duration: 7.8, delay: -2.8 },
  { id: 's8', top: '14%', left: '38%', size: 1.5, baseOpacity: 0.74, duration: 5.3, delay: -0.7 },
  { id: 's9', top: '26%', left: '59%', size: 1, baseOpacity: 0.54, duration: 6.9, delay: -3.8 },
  { id: 's10', top: '19%', left: '88%', size: 1.5, baseOpacity: 0.62, duration: 6.1, delay: -2.3 },
  { id: 's11', top: '69%', left: '58%', size: 1, baseOpacity: 0.48, duration: 8.1, delay: -5.4 },
  { id: 's12', top: '21%', left: '11%', size: 1.5, baseOpacity: 0.66, duration: 6.6, delay: -3.1 },
  { id: 's13', top: '13%', left: '71%', size: 1, baseOpacity: 0.64, duration: 5.8, delay: -1.9 },
  { id: 's14', top: '29%', left: '31%', size: 1, baseOpacity: 0.52, duration: 7.5, delay: -4.4 },
];

function getInitialLanguageSlug(): string {
  if (typeof window === 'undefined') return 'English';
  try {
    const saved = localStorage.getItem(LANDING_LANGUAGE_STORAGE_KEY);
    if (saved) {
      const resolved = resolveLanguageMeta(saved);
      if (resolved) return resolved.slug;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'English';
}

function getShortCode(slug: string): string {
  if (slug.toLowerCase() === 'hinglish') return 'HG';
  const meta = resolveLanguageMeta(slug);
  if (meta?.code) return meta.code.split('-')[0].toUpperCase().slice(0, 3);
  return slug.slice(0, 2).toUpperCase();
}

export interface ImmersiveCelestialHeroProps {
  /** Hex colour the bottom edge dissolves into (matches the landing section beneath). */
  transitionTargetColor?: string;
}

const ImmersiveCelestialHero: React.FC<ImmersiveCelestialHeroProps> = ({
  transitionTargetColor = '#EFE9DF',
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<string>(getInitialLanguageSlug);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [failedLayers, setFailedLayers] = useState<Record<string, boolean>>({});
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const sortedLanguages = useMemo(
    () => sortLanguagesEnglishFirst(LANGUAGE_CATALOG),
    []
  );

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedLanguages;
    return sortedLanguages.filter((entry) =>
      `${entry.slug} ${entry.englishName} ${entry.nativeName} ${entry.code}`
        .toLowerCase()
        .includes(q)
    );
  }, [sortedLanguages, searchQuery]);

  const activeLanguageMeta = useMemo(
    () => resolveLanguageMeta(selectedLanguage) || LANGUAGE_CATALOG[0],
    [selectedLanguage]
  );

  useEffect(() => {
    if (!menuOpen) return;
    const raf = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
        setSearchQuery('');
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleSelectLanguage = (slug: string) => {
    setSelectedLanguage(slug);
    setMenuOpen(false);
    setSearchQuery('');
    try {
      localStorage.setItem(LANDING_LANGUAGE_STORAGE_KEY, slug);
    } catch {
      // Ignore storage access errors
    }
    if (typeof document !== 'undefined') {
      const meta = resolveLanguageMeta(slug);
      document.documentElement.dataset.preferredLanguage = slug;
      if (meta?.code) {
        document.documentElement.lang = meta.code;
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(LANDING_LANGUAGE_EVENT, { detail: slug })
      );
    }
  };

  const markLayerFailed = (key: string) => {
    setFailedLayers((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const shortCode = getShortCode(activeLanguageMeta.slug);

  return (
    <section
      aria-label="CosmicCouncil introduction"
      className="cc-celestial-hero relative w-full bg-[#110b1f] text-[#F5EFE4] select-none -mb-px"
    >
      <style>{`
        @keyframes ccCloudDriftLeft {
          0% {
            transform: translate3d(-2.4%, -1.2%, 0) scale(1.10);
            opacity: 0.80;
          }
          50% {
            transform: translate3d(2.0%, 1.1%, 0) scale(1.14);
            opacity: 0.96;
          }
          100% {
            transform: translate3d(-1.0%, 1.6%, 0) scale(1.12);
            opacity: 0.84;
          }
        }

        @keyframes ccCloudDriftRight {
          0% {
            transform: translate3d(2.2%, 1.4%, 0) scale(1.10);
            opacity: 0.80;
          }
          50% {
            transform: translate3d(-2.0%, -1.2%, 0) scale(1.15);
            opacity: 0.96;
          }
          100% {
            transform: translate3d(1.0%, -1.5%, 0) scale(1.12);
            opacity: 0.84;
          }
        }

        @keyframes ccCloudVeilDrift {
          0% {
            transform: translate3d(-3.2%, 1.6%, 0) scale(1.14);
            opacity: 0.42;
          }
          50% {
            transform: translate3d(2.8%, -1.4%, 0) scale(1.18);
            opacity: 0.68;
          }
          100% {
            transform: translate3d(-1.0%, -1.8%, 0) scale(1.15);
            opacity: 0.48;
          }
        }

        @keyframes ccCloudFloorDrift {
          0% {
            transform: rotate(180deg) translate3d(-2.0%, 1.2%, 0) scale(1.12);
            opacity: 0.48;
          }
          50% {
            transform: rotate(180deg) translate3d(2.0%, -0.8%, 0) scale(1.16);
            opacity: 0.68;
          }
          100% {
            transform: rotate(180deg) translate3d(-0.6%, 0.6%, 0) scale(1.13);
            opacity: 0.52;
          }
        }

        @keyframes ccSkyBreathe {
          0% {
            transform: scale(1.04) translate3d(0%, 0%, 0);
          }
          100% {
            transform: scale(1.085) translate3d(-0.9%, 0.6%, 0);
          }
        }

        @keyframes ccRimGlowPulse {
          0%, 100% {
            opacity: 0.78;
          }
          50% {
            opacity: 1;
          }
        }

        @keyframes ccTitleSheen {
          0% {
            background-position: 0% 0%, 18% 50%;
          }
          50% {
            background-position: 0% 0%, 82% 50%;
          }
          100% {
            background-position: 0% 0%, 30% 50%;
          }
        }

        @keyframes ccStarShimmer {
          0%, 100% {
            opacity: var(--cc-star-base, 0.6);
          }
          50% {
            opacity: calc(var(--cc-star-base, 0.6) * 0.24);
          }
        }

        .cc-layer-sky {
          animation: ccSkyBreathe 45s ease-in-out infinite alternate;
          will-change: transform;
        }

        .cc-layer-veil {
          animation: ccCloudVeilDrift 37s ease-in-out infinite alternate;
          animation-delay: -14s;
          will-change: transform, opacity;
        }

        .cc-layer-cloud-left {
          animation: ccCloudDriftLeft 26s ease-in-out infinite alternate;
          animation-delay: -4s;
          will-change: transform, opacity;
        }

        .cc-layer-cloud-right {
          animation: ccCloudDriftRight 31s ease-in-out infinite alternate;
          animation-delay: -9s;
          will-change: transform, opacity;
        }

        .cc-layer-cloud-floor {
          animation: ccCloudFloorDrift 29s ease-in-out infinite alternate;
          animation-delay: -12s;
          will-change: transform, opacity;
        }

        .cc-rim-glow {
          animation: ccRimGlowPulse 18s ease-in-out infinite;
          will-change: opacity;
        }

        .cc-rim-glow-delayed {
          animation: ccRimGlowPulse 23s ease-in-out infinite;
          animation-delay: -8s;
          will-change: opacity;
        }

        .cc-star-twinkle {
          animation: ccStarShimmer var(--cc-star-dur, 6s) ease-in-out infinite;
          animation-delay: var(--cc-star-delay, 0s);
          will-change: opacity;
        }

        .cc-textured-wordmark {
          color: #F4EAD8;
          background-image:
            ${TITLE_GRAIN_DATA_URI},
            linear-gradient(
              180deg,
              #FFFDF7 0%,
              #F6EDE0 46%,
              #DEC292 84%,
              #C9A46D 100%
            ),
            linear-gradient(
              112deg,
              #D8C8AE 0%,
              #FAF2E4 22%,
              #E1C38E 38%,
              #FFFBF2 52%,
              #D5B47D 66%,
              #F4E8D4 84%,
              #D8C8AE 100%
            );
          background-size: 165px 165px, 100% 100%, 240% 100%;
          background-blend-mode: overlay, soft-light, normal;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          filter:
            drop-shadow(0 4px 12px rgba(7, 3, 16, 0.86))
            drop-shadow(0 0 38px rgba(232, 194, 130, 0.28));
          animation: ccTitleSheen 15s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .cc-layer-sky,
          .cc-layer-veil,
          .cc-layer-cloud-left,
          .cc-layer-cloud-right,
          .cc-layer-cloud-floor,
          .cc-rim-glow,
          .cc-rim-glow-delayed,
          .cc-star-twinkle,
          .cc-textured-wordmark {
            animation: none !important;
            will-change: auto;
          }
        }
      `}</style>

      {/* Dramatic Chiaroscuro Oil-Painting Background Stack (all layers full-bleed to eliminate box seams) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 85% 75% at 50% 42%, #1b0e30 0%, #110921 56%, #090512 100%)',
        }}
      >
        {/* Base oil-painted night sky — deepened for velvety violet-indigo drama */}
        {!failedLayers.sky && (
          <img
            src={heroSkyBase}
            alt=""
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => markLayerFailed('sky')}
            className="cc-layer-sky absolute inset-0 h-full w-full object-cover object-center opacity-88"
            style={{
              filter: 'brightness(0.56) contrast(1.36) saturate(1.26)',
            }}
          />
        )}

        {/* Distant high-altitude painted veil (full-bleed, pure-black void in center) */}
        {!failedLayers.veil && (
          <img
            src={heroCloudVeil}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => markLayerFailed('veil')}
            className="cc-layer-veil absolute inset-0 h-full w-full object-cover object-center mix-blend-screen"
            style={{
              filter: 'brightness(0.98) contrast(1.38) saturate(1.22)',
            }}
          />
        )}

        {/* Lower cloud amphitheater sweeping across the bottom horizon (full-bleed, soft vertical feather) */}
        {!failedLayers.veil && (
          <img
            src={heroCloudVeil}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => markLayerFailed('veil')}
            className="cc-layer-cloud-floor absolute inset-0 h-full w-full object-cover object-bottom mix-blend-screen"
            style={{
              filter: 'brightness(0.92) contrast(1.36) saturate(1.18)',
              maskImage:
                'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.68) 38%, rgba(0,0,0,0.18) 64%, transparent 82%)',
              WebkitMaskImage:
                'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.68) 38%, rgba(0,0,0,0.18) 64%, transparent 82%)',
            }}
          />
        )}

        {/* Sculpted left painterly cloud wall (full-bleed canvas keeps zero seams on mobile & desktop) */}
        {!failedLayers.left && (
          <img
            src={heroCloudLeft}
            alt=""
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => markLayerFailed('left')}
            className="cc-layer-cloud-left absolute inset-0 h-full w-full object-cover object-left mix-blend-screen"
            style={{
              filter: 'brightness(0.94) contrast(1.34) saturate(1.14)',
            }}
          />
        )}

        {/* Sculpted right painterly cloud wall (full-bleed canvas keeps zero seams on mobile & desktop) */}
        {!failedLayers.right && (
          <img
            src={heroCloudRight}
            alt=""
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={() => markLayerFailed('right')}
            className="cc-layer-cloud-right absolute inset-0 h-full w-full object-cover object-right mix-blend-screen"
            style={{
              filter: 'brightness(0.98) contrast(1.34) saturate(1.16)',
            }}
          />
        )}

        {/* Sculpted Cloud Color Grading: Deep Royal Violet shadows + Warm Antique Champagne-Gold rim lighting (full-bleed — zero border-radius clipping) */}
        <div
          className="cc-rim-glow absolute inset-0 mix-blend-color"
          style={{
            background:
              'radial-gradient(ellipse 52% 48% at 14% 20%, rgba(132, 74, 212, 0.68) 0%, rgba(86, 42, 152, 0.34) 44%, transparent 72%), radial-gradient(ellipse 48% 42% at 88% 18%, rgba(120, 66, 198, 0.58) 0%, transparent 70%), radial-gradient(ellipse 50% 44% at 84% 72%, rgba(226, 184, 126, 0.52) 0%, rgba(154, 102, 152, 0.34) 46%, transparent 72%), radial-gradient(ellipse 46% 38% at 16% 78%, rgba(218, 176, 118, 0.44) 0%, rgba(146, 98, 148, 0.28) 48%, transparent 72%), radial-gradient(ellipse 46% 28% at 50% 90%, rgba(226, 188, 132, 0.48) 0%, rgba(138, 90, 158, 0.28) 50%, transparent 74%)',
          }}
        />
        <div
          className="cc-rim-glow-delayed absolute inset-0 mix-blend-soft-light"
          style={{
            background:
              'radial-gradient(ellipse 42% 38% at 12% 24%, rgba(182, 128, 244, 0.54) 0%, transparent 66%), radial-gradient(ellipse 46% 40% at 82% 70%, rgba(252, 224, 168, 0.68) 0%, rgba(196, 146, 132, 0.26) 44%, transparent 70%), radial-gradient(ellipse 42% 34% at 18% 76%, rgba(246, 214, 158, 0.58) 0%, transparent 68%), radial-gradient(ellipse 44% 26% at 50% 88%, rgba(252, 226, 176, 0.62) 0%, transparent 68%)',
          }}
        />
        <div
          className="cc-rim-glow absolute inset-0 mix-blend-screen"
          style={{
            background:
              'radial-gradient(ellipse 36% 34% at 16% 18%, rgba(138, 86, 206, 0.26) 0%, transparent 68%), radial-gradient(ellipse 38% 36% at 84% 72%, rgba(244, 210, 150, 0.24) 0%, rgba(160, 106, 172, 0.14) 48%, transparent 72%), radial-gradient(ellipse 34% 30% at 18% 78%, rgba(236, 198, 138, 0.18) 0%, transparent 68%), radial-gradient(ellipse 38% 22% at 50% 90%, rgba(240, 208, 152, 0.22) 0%, transparent 70%)',
          }}
        />

        {/* Quiet sparse star shimmer */}
        <div className="absolute inset-0 bottom-36">
          {DISTANT_STARS.map((star) => (
            <span
              key={star.id}
              className="cc-star-twinkle absolute rounded-full bg-[#FAF2E2]"
              style={
                {
                  top: star.top,
                  left: star.left,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  boxShadow:
                    star.size > 1.2 ? '0 0 7px rgba(248, 232, 200, 0.55)' : undefined,
                  '--cc-star-base': star.baseOpacity,
                  '--cc-star-dur': `${star.duration}s`,
                  '--cc-star-delay': `${star.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* Soft velvety plum-indigo central vignette preserving distant sky & stars */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 46% 42% at 50% 44%, rgba(20, 11, 38, 0.52) 0%, rgba(18, 10, 34, 0.24) 58%, rgba(15, 8, 28, 0) 100%)',
          }}
        />
      </div>

      {/* Initial Full-Viewport Stage */}
      <div className="relative z-10 flex min-h-[100svh] w-full flex-col items-center justify-center px-6 sm:px-10 pt-20 sm:pt-24">
        {/* Discreet Hairline Language Selector (Upper-Right below fixed navigation bar) */}
        <div
          ref={menuRef}
          className="absolute top-[5.75rem] right-5 sm:top-[6.25rem] sm:right-8 z-20"
        >
          <button
            type="button"
            onClick={() =>
              setMenuOpen((prev) => {
                const next = !prev;
                if (!next) setSearchQuery('');
                return next;
              })
            }
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            aria-label={`Language: ${activeLanguageMeta.englishName}. Change language.`}
            className="inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-full border border-[#E8D5B4]/38 bg-[#120B20]/42 backdrop-blur-sm text-[12.5px] tracking-[0.025em] text-[#F1E7D5]/90 hover:border-[#F2DFBE]/70 hover:bg-[#1E1332]/58 hover:text-[#FFF9EE] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E8D5B4]/70"
          >
            <Globe className="h-3.5 w-3.5 opacity-80 shrink-0" aria-hidden="true" />
            <span className="font-sans font-normal">{activeLanguageMeta.nativeName}</span>
            <span className="sr-only">({shortCode})</span>
            <ChevronDown
              className={`h-3 w-3 opacity-70 transition-transform duration-200 shrink-0 ${
                menuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {menuOpen && (
            <div
              role="dialog"
              aria-label="Select language"
              className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2.5rem)] rounded-xl border border-[#E8D5B4]/20 bg-[#140E24]/92 backdrop-blur-md shadow-[0_24px_56px_-14px_rgba(6,3,14,0.82)] overflow-hidden"
            >
              <div className="border-b border-[#E8D5B4]/12 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Search className="h-3.5 w-3.5 text-[#DFD2BA]/60 shrink-0" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search languages"
                    className="w-full bg-transparent text-[12.5px] text-[#F5EFE4] placeholder:text-[#C8BFAF]/55 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear language search"
                      className="text-[#C8BFAF]/65 hover:text-[#F5EFE4] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div
                role="listbox"
                aria-label="Available languages"
                className="max-h-64 overflow-y-auto py-1"
              >
                {filteredLanguages.length === 0 ? (
                  <p className="px-3 py-4 text-center text-[12px] text-[#C8BFAF]/65">
                    No matching language
                  </p>
                ) : (
                  filteredLanguages.map((lang) => {
                    const isSelected = lang.slug === activeLanguageMeta.slug;
                    return (
                      <button
                        key={lang.slug}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectLanguage(lang.slug)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E8D5B4]/14 text-[#FAF5EC]'
                            : 'text-[#DCD3C4]/85 hover:bg-[#E8D5B4]/8 hover:text-[#FAF5EC]'
                        }`}
                      >
                        <span className="min-w-0 flex items-baseline gap-2">
                          <span
                            dir={lang.dir}
                            className="text-[13px] font-normal truncate"
                          >
                            {lang.nativeName}
                          </span>
                          {lang.nativeName.toLowerCase() !== lang.englishName.toLowerCase() && (
                            <span className="text-[11px] text-[#C4B9A8]/65 truncate">
                              {lang.englishName}
                            </span>
                          )}
                        </span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-[#E8D1A3] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Stationary Editorial Typography (Textured & Glorified Focal Centerpiece) */}
        <div className="w-full max-w-4xl mx-auto text-center select-text">
          <h1
            className="font-cc-editorial cc-textured-wordmark font-medium tracking-[-0.015em]"
            style={{
              fontSize: 'clamp(3.35rem, 8.9vw, 7.6rem)',
              lineHeight: 1.0,
            }}
          >
            CosmicCouncil
          </h1>

          {/* Delicate antique champagne hairline divider with 4-point celestial star */}
          <div
            aria-hidden="true"
            className="mx-auto my-5 sm:my-6 flex w-full max-w-[360px] sm:max-w-[440px] items-center justify-center gap-3.5"
          >
            <span
              className="h-px flex-1"
              style={{
                background:
                  'linear-gradient(to right, rgba(226, 194, 140, 0) 0%, rgba(226, 194, 140, 0.72) 100%)',
              }}
            />
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              className="shrink-0"
              style={{ filter: 'drop-shadow(0 0 8px rgba(235, 200, 140, 0.55))' }}
            >
              <path
                d="M12 1.5L13.65 9.85L22 12L13.65 14.15L12 22.5L10.35 14.15L2 12L10.35 9.85L12 1.5Z"
                fill="#EBD1A0"
              />
              <path
                d="M6.8 6.8L12 12M17.2 6.8L12 12M17.2 17.2L12 12M6.8 17.2L12 12"
                stroke="#F5E4BF"
                strokeWidth="0.7"
                strokeOpacity="0.65"
                strokeLinecap="round"
              />
            </svg>
            <span
              className="h-px flex-1"
              style={{
                background:
                  'linear-gradient(to left, rgba(226, 194, 140, 0) 0%, rgba(226, 194, 140, 0.72) 100%)',
              }}
            />
          </div>

          <p
            className="font-cc-editorial italic font-medium text-[#E4C28E]"
            style={{
              fontSize: 'clamp(1.65rem, 3.15vw, 2.7rem)',
              lineHeight: 1.2,
              letterSpacing: '0.01em',
              textShadow:
                '0 2px 18px rgba(8, 4, 18, 0.72), 0 0 28px rgba(228, 194, 142, 0.2)',
            }}
          >
            Rediscover your life
          </p>

          <p
            className="font-cc-editorial font-normal text-[#ECE3D6]/94 mx-auto mt-5 sm:mt-6 max-w-[54ch]"
            style={{
              fontSize: 'clamp(1.06rem, 1.38vw, 1.25rem)',
              lineHeight: 1.56,
              letterSpacing: '0.012em',
              textWrap: 'balance',
              textShadow: '0 2px 20px rgba(8, 4, 18, 0.78)',
            }}
          >
            The purpose that calls to you, the meaning behind your struggles, the gifts yet to be discovered, and the karmic patterns that shape your journey.
          </p>
        </div>
      </div>

      {/* Organic Dusk-to-Ivory Atmospheric Bridge directly beneath the first viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 h-36 sm:h-48 md:h-56 w-full"
        style={{
          background: `linear-gradient(to bottom, rgba(17, 11, 31, 0) 0%, rgba(28, 20, 44, 0.36) 20%, rgba(62, 50, 66, 0.62) 44%, rgba(126, 113, 108, 0.82) 66%, rgba(202, 193, 181, 0.94) 84%, ${transitionTargetColor} 100%)`,
        }}
      />
    </section>
  );
};

export default ImmersiveCelestialHero;
