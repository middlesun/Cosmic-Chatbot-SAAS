import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { getSupabaseImageUrl } from '../../lib/supabaseAssets';
import ClassicShowcaseHeader from './ClassicShowcaseHeader';
import {
  ChartBreakdownShowcaseModule,
  TimeTrackerShowcaseModule,
  VideosShowcaseModule,
} from './PersonalModuleShowcases';

export interface EditorialShowcaseSlide {
  id: string;
  src: string;
  alt: string;
  fit: 'contain' | 'cover';
}

export interface EditorialShowcaseGridCard {
  id: string;
  title: string;
  src: string;
  alt: string;
}

export interface EditorialShowcaseSectionSpec {
  id: string;
  headline: string;
  copy: string;
  layout?: 'split' | 'centered' | 'grid2x2';
  mediaPosition: 'left' | 'right';
  surface: 'ivory' | 'parchment';
  slides: EditorialShowcaseSlide[];
  gridCards?: EditorialShowcaseGridCard[];
}

export const EDITORIAL_SHOWCASE_SECTIONS: EditorialShowcaseSectionSpec[] = [
  {
    id: 'editorial-time-tracker',
    headline: 'Time tracker',
    copy: 'Keep track of your Dashas, planetary transits and significant astrological transitions.',
    layout: 'centered',
    mediaPosition: 'right',
    surface: 'ivory',
    slides: [
      {
        id: 'time-tracker-vimshottari',
        src: '/assets/aistudio/Time_Tracker_4645a2e8.png',
        alt: 'Active Vimshottari Chapter Time Tracker displaying Mahadasha, Antardasha and Pratyantardasha timelines',
        fit: 'contain',
      },
    ],
  },
  {
    id: 'editorial-ancient-wisdom',
    headline: 'Chart Breakdown',
    copy: 'All your planetary placements measured and ranked for easier understanding of your chart.',
    layout: 'split',
    mediaPosition: 'right',
    surface: 'parchment',
    slides: [
      {
        id: 'deep-insights-health-index',
        src: '/assets/aistudio/Deep_insights_1_0ef7ed6f.png',
        alt: 'Planetary Health Index and House Health Index chart intelligence overview',
        fit: 'contain',
      },
      {
        id: 'deep-insights-d9-matrix',
        src: '/assets/aistudio/Deep_insights_2_255b62a4.png',
        alt: 'D1 Rashi to D9 Navamsa planetary reinforcement matrix',
        fit: 'contain',
      },
      {
        id: 'deep-insights-sav-kp',
        src: '/assets/aistudio/Deep_insights_3_796985c6.png',
        alt: 'Twelve houses SAV bindus, KP significators and Lagnesh analysis',
        fit: 'contain',
      },
    ],
  },
  {
    id: 'editorial-video-horoscope',
    headline: 'Videos',
    copy: 'Your birth chart explained through different expert perspectives.',
    layout: 'split',
    mediaPosition: 'left',
    surface: 'ivory',
    slides: [
      {
        id: 'discover-ascendant',
        src: '/assets/aistudio/Discover_Yourself_1_29033cdd.png',
        alt: 'Personalised birth chart video explorations filtered by Ascendant',
        fit: 'contain',
      },
      {
        id: 'discover-planets',
        src: '/assets/aistudio/Discover_Yourself_2_a92f4ab8.png',
        alt: 'Personalised birth chart video explorations filtered by Planets',
        fit: 'contain',
      },
      {
        id: 'discover-life-areas',
        src: '/assets/aistudio/Discover_Yourself_3_b497e0d9.png',
        alt: 'Personalised birth chart video explorations filtered by Life Areas and Wealth',
        fit: 'contain',
      },
    ],
  },
  {
    id: 'editorial-many-traditions',
    headline: 'Perspectives from Different Traditions',
    copy: 'Gain additional clarity through Vedic Astrology, Western Astrology, Tarot & Numerology.',
    layout: 'grid2x2',
    mediaPosition: 'right',
    surface: 'parchment',
    slides: [],
    gridCards: [
      {
        id: 'guide-vedic',
        title: 'Vedic Astrologer',
        src: getSupabaseImageUrl('guide_vedic_v2_1797513103559.jpg'),
        alt: 'Vedic Astrologer desk with traditional diamond birth chart and oil lamp',
      },
      {
        id: 'guide-western',
        title: 'Western Astrologer',
        src: getSupabaseImageUrl('guide_western_v2_1797513106961.jpg'),
        alt: 'Western Astrologer brass celestial zodiac wheel by candlelight',
      },
      {
        id: 'guide-tarot',
        title: 'Tarot',
        src: getSupabaseImageUrl('guide_tarot_1797512488409.jpg'),
        alt: 'Three illustrated Tarot cards laid out beneath a crescent moon window',
      },
      {
        id: 'guide-numerology',
        title: 'Numerology',
        src: getSupabaseImageUrl('guide_numerology_v2_1797513104658.jpg'),
        alt: 'Golden numerology Lo Shu grid framed by glowing emerald stones and candles',
      },
    ],
  },
];

const EditorialReveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
      } ${className}`}
    >
      {children}
    </div>
  );
};

interface EditorialMediaSliderProps {
  sectionTitle: string;
  slides: EditorialShowcaseSlide[];
}

const EditorialMediaSlider: React.FC<EditorialMediaSliderProps> = ({
  sectionTitle,
  slides,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [isPaused, setIsPaused] = useState(false);
  const [userInteracted, setUserInteracted] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = slides.length;
  const safeIndex = activeIndex < count ? activeIndex : 0;

  const goToSlide = useCallback(
    (index: number, manual = true) => {
      if (count <= 1) return;
      const normalized = ((index % count) + count) % count;
      setActiveIndex(normalized);
      if (manual) setUserInteracted(true);
    },
    [count],
  );

  const goPrev = useCallback(() => {
    goToSlide(safeIndex - 1, true);
  }, [goToSlide, safeIndex]);

  const goNext = useCallback(() => {
    goToSlide(safeIndex + 1, true);
  }, [goToSlide, safeIndex]);

  useEffect(() => {
    if (count <= 1 || isPaused || userInteracted) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [count, isPaused, userInteracted]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (count <= 1 || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <div
      className="focus-visible:outline-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
      tabIndex={count > 1 ? 0 : undefined}
      role={count > 1 ? 'region' : undefined}
      aria-roledescription={count > 1 ? 'carousel' : undefined}
      aria-label={sectionTitle}
    >
      {/* Pure Edge-to-Edge Image Stage — Zero Captions or Inner Padding */}
      <div
        className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] shadow-[0_24px_56px_-28px_rgba(61,56,48,0.18)]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {slides.map((slide, idx) => {
          const isActive = idx === safeIndex;
          const isBroken = Boolean(failedSlides[slide.id]);

          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                isActive
                  ? 'opacity-100 scale-100 z-10'
                  : 'opacity-0 scale-[0.992] z-0 pointer-events-none'
              }`}
            >
              {isBroken ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#FAF7F2] via-[#F1ECE3] to-[#E6DEC8] px-6 text-center">
                  <Sparkles className="h-7 w-7 text-[#B8965A]" />
                </div>
              ) : (
                <img
                  src={slide.src}
                  alt={slide.alt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                  }
                  className={`h-full w-full ${
                    slide.fit === 'cover'
                      ? 'object-cover object-center'
                      : 'object-contain object-center'
                  }`}
                />
              )}
            </div>
          );
        })}

        {/* Floating Prev/Next Controls for Multi-Slide Showcases */}
        {count > 1 && (
          <div className="pointer-events-none absolute inset-y-0 inset-x-2.5 z-20 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrev}
              aria-label={`Previous ${sectionTitle} slide`}
              className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FDFBF7]/90 text-[#3D3830] shadow-[0_8px_20px_-6px_rgba(61,56,48,0.24)] backdrop-blur-sm transition-all duration-200 hover:bg-[#FAF7F2] hover:border-[#B8965A]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={`Next ${sectionTitle} slide`}
              className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FDFBF7]/90 text-[#3D3830] shadow-[0_8px_20px_-6px_rgba(61,56,48,0.24)] backdrop-blur-sm transition-all duration-200 hover:bg-[#FAF7F2] hover:border-[#B8965A]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] active:scale-95"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Minimal Dot Indicators Below Stage (Zero Text) */}
      {count > 1 && (
        <div
          className="mt-3.5 flex items-center justify-center gap-2"
          role="tablist"
          aria-label={`${sectionTitle} slides`}
        >
          {slides.map((slide, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${idx + 1} of ${count}`}
                onClick={() => goToSlide(idx, true)}
                className="group inline-flex h-7 items-center justify-center px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-6 bg-[#B8965A]'
                      : 'w-1.5 bg-[#3D3830]/20 group-hover:bg-[#3D3830]/45'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const TraditionGridCard: React.FC<{ card: EditorialShowcaseGridCard }> = ({ card }) => {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="group flex flex-col text-left min-w-0">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#221F1A] ring-1 ring-[#3D3830]/10 shadow-[0_2px_10px_-4px_rgba(61,56,48,0.10)] transition-[transform,box-shadow] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_14px_28px_-12px_rgba(61,56,48,0.20)]">
        {!imageFailed ? (
          <img
            src={card.src}
            alt={card.alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#25221E] via-[#2F2B26] to-[#3B352D] px-4 text-center">
            <Sparkles className="h-6 w-6 text-[#B8965A]" aria-hidden="true" />
            <span className="font-cc-recoleta text-sm font-semibold text-[#F4EFE6]">
              {card.title}
            </span>
          </div>
        )}
      </div>
      <h3 className="pt-3 px-1 text-center font-['Plus_Jakarta_Sans',sans-serif] text-[14px] sm:text-[15.5px] font-semibold tracking-[-0.014em] leading-snug text-[#3D3830]">
        {card.title}
      </h3>
    </div>
  );
};

export interface EditorialShowcaseSectionsProps {
  onlyIds?: string[];
  excludeIds?: string[];
  containerId?: string | null;
}

export const EditorialShowcaseSections: React.FC<EditorialShowcaseSectionsProps> = ({
  onlyIds,
  excludeIds,
  containerId = 'editorial-showcase',
}) => {
  const sectionsToRender = EDITORIAL_SHOWCASE_SECTIONS.filter((section) => {
    if (onlyIds && !onlyIds.includes(section.id)) return false;
    if (excludeIds && excludeIds.includes(section.id)) return false;
    return true;
  });

  if (sectionsToRender.length === 0) return null;

  return (
    <div id={containerId || undefined} aria-label="CosmicCouncil experience highlights">
      {sectionsToRender.map((section) => {
        const surfaceClass =
          section.surface === 'parchment' ? 'bg-[#FDFBF7]' : 'bg-[#FAF7F2]';
        const isSingleImage =
          section.layout !== 'grid2x2' && section.slides.length === 1;

        return (
          <section
            key={section.id}
            id={section.id}
            className={`${surfaceClass} border-t border-[#3D3830]/10 py-16 sm:py-20 lg:py-24`}
          >
            <div className="mx-auto max-w-7xl px-5 sm:px-6 space-y-10 sm:space-y-12">
              {/* Centered Editorial Header matching Your Life Portrait */}
              <EditorialReveal className="mx-auto max-w-2xl text-center space-y-3.5">
                <h2
                  className="font-cc-recoleta text-[clamp(2.2rem,4.2vw,3.45rem)] font-semibold tracking-[-0.018em] leading-[1.08] text-[#3D3830]"
                  style={{ textWrap: 'balance' }}
                >
                  {section.headline}
                </h2>
                <p
                  className="text-base sm:text-lg leading-[1.6] text-[#5C5449]"
                  style={{ textWrap: 'balance' }}
                >
                  {section.copy}
                </p>
              </EditorialReveal>

              {/* Centered Media Stage */}
              {section.layout === 'grid2x2' && section.gridCards ? (
                <EditorialReveal delay={80} className="mx-auto max-w-5xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7 lg:gap-8">
                    {section.gridCards.map((card) => (
                      <TraditionGridCard key={card.id} card={card} />
                    ))}
                  </div>
                </EditorialReveal>
              ) : isSingleImage ? (
                <EditorialReveal delay={80} className="mx-auto w-full max-w-7xl">
                  <div className="overflow-hidden rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] shadow-[0_24px_56px_-28px_rgba(61,56,48,0.18)]">
                    <img
                      src={section.slides[0].src}
                      alt={section.slides[0].alt}
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className="block h-auto w-full"
                    />
                  </div>
                </EditorialReveal>
              ) : (
                <EditorialReveal delay={80} className="mx-auto w-full max-w-6xl">
                  <EditorialMediaSlider
                    sectionTitle={section.headline}
                    slides={section.slides}
                  />
                </EditorialReveal>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export const EditorialShowcasePanel: React.FC<{ sectionId: string }> = ({
  sectionId,
}) => {
  const section = EDITORIAL_SHOWCASE_SECTIONS.find((s) => s.id === sectionId);
  if (!section) return null;

  const isSingleImage = section.layout !== 'grid2x2' && section.slides.length === 1;

  return (
    <div>
      <ClassicShowcaseHeader
        eyebrow="PERSONAL GUIDANCE"
        headline={section.headline}
        subtitle={section.copy}
      />

      <div className="p-5 sm:p-8 lg:p-9 space-y-7 sm:space-y-8">
        {section.id === 'editorial-time-tracker' ? (
          <TimeTrackerShowcaseModule />
        ) : section.id === 'editorial-ancient-wisdom' ? (
          <ChartBreakdownShowcaseModule />
        ) : section.id === 'editorial-video-horoscope' ? (
          <VideosShowcaseModule />
        ) : section.layout === 'grid2x2' && section.gridCards ? (
          <div className="mx-auto max-w-4xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
              {section.gridCards.map((card) => (
                <TraditionGridCard key={card.id} card={card} />
              ))}
            </div>
          </div>
        ) : isSingleImage ? (
          <div className="mx-auto w-full">
            <div className="overflow-hidden rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] shadow-[0_18px_40px_-26px_rgba(61,56,48,0.18)]">
              <img
                src={section.slides[0].src}
                alt={section.slides[0].alt}
                loading="eager"
                referrerPolicy="no-referrer"
                className="block h-auto w-full"
              />
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full">
            <EditorialMediaSlider sectionTitle={section.headline} slides={section.slides} />
          </div>
        )}
      </div>
    </div>
  );
};

export default EditorialShowcaseSections;
