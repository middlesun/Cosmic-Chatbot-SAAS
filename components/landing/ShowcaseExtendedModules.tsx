import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import TarotCardSpread from '../app/TarotCardSpread';
import type { DrawnTarotSpread } from '../../lib/tarotDeck';
import { CLIENT_MINI_APPS, renderMiniAppIcon } from '../app/miniAppsClientData';
import { isConsultantCatalogEntryAllowed } from '../../lib/companionV2Schema';
import { EditorialImage } from './EditorialPrimitives';
import { FLAGSHIP_CONSULTATION_SCENARIOS } from './flagshipTranscripts';
import type { CompanionCarouselItem } from './landingData';
import guideVedicDevImg from '../../src/assets/images/guide_vedic_dev_1795649705038.jpg';
import guideVedicNandiniImg from '../../src/assets/images/guide_vedic_nandini_1795649705091.jpg';
import guideWesternMarcImg from '../../src/assets/images/guide_western_marc_1795649706257.jpg';
import guideTarotAnanyaImg from '../../src/assets/images/guide_tarot_ananya_1795649706141.jpg';
import guideTarotBellaImg from '../../src/assets/images/guide_tarot_bella_1795649707930.jpg';
import guideAstroLunaImg from '../../src/assets/images/guide_astro_luna_1795650264334.jpg';
import guideAstroVikramImg from '../../src/assets/images/guide_astro_vikram_1795650264703.jpg';
import guideAstroSofiaImg from '../../src/assets/images/guide_astro_sofia_1795650265131.jpg';
import guideAstroKaiImg from '../../src/assets/images/guide_astro_kai_1795650265084.jpg';
import heroHumanCounselImg from '../../src/assets/images/hero_human_counsel_1795581606668.jpg';
import heroHumanClarityImg from '../../src/assets/images/hero_human_clarity_1795582208303.jpg';

interface SpiritualGuideMasonryItem extends CompanionCarouselItem {
  slug: string;
  companionGroup: 'spiritual_guides' | 'everyday_companions' | 'life_companions';
  aspectClass: string;
}

const SPIRITUAL_GUIDES_MASONRY: SpiritualGuideMasonryItem[] = [
  {
    slug: 'dev',
    companionGroup: 'spiritual_guides',
    name: 'Dev',
    role: 'Vedic Astrology',
    imageUrl: guideVedicDevImg,
    alt: 'Dev — Vedic Astrology portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-center',
  },
  {
    slug: 'nandini',
    companionGroup: 'spiritual_guides',
    name: 'Nandini',
    role: 'Vedic Astrology',
    imageUrl: guideVedicNandiniImg,
    alt: 'Nandini — Vedic Astrology portrait',
    aspectClass: 'aspect-[2/3]',
    imgClassName: 'object-top',
  },
  {
    slug: 'marc',
    companionGroup: 'spiritual_guides',
    name: 'Marc',
    role: 'Western Astrology',
    imageUrl: guideWesternMarcImg,
    alt: 'Marc — Western Astrology portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-top',
  },
  {
    slug: 'kavya',
    companionGroup: 'spiritual_guides',
    name: 'Kavya',
    role: 'Evolutionary Astrology',
    imageUrl: '/assets/landing/guide-kavya.jpg',
    alt: 'Kavya — Evolutionary Astrology portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-top',
  },
  {
    slug: 'ananya',
    companionGroup: 'spiritual_guides',
    name: 'Ananya',
    role: 'Tarot',
    imageUrl: guideTarotAnanyaImg,
    alt: 'Ananya — Tarot portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-center',
  },
  {
    slug: 'tara',
    companionGroup: 'spiritual_guides',
    name: 'Tara',
    role: 'Western Astrology',
    imageUrl: '/assets/aistudio/image_81038a2a.png',
    alt: 'Tara — Western Astrology portrait',
    aspectClass: 'aspect-square',
    imgClassName: 'object-[50%_20%]',
  },
  {
    slug: 'bella',
    companionGroup: 'spiritual_guides',
    name: 'Bella',
    role: 'Tarot',
    imageUrl: guideTarotBellaImg,
    alt: 'Bella — Tarot portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-top',
  },
  {
    slug: 'luna',
    companionGroup: 'spiritual_guides',
    name: 'Luna',
    role: 'Western Astrology · Love & Synastry',
    imageUrl: guideAstroLunaImg,
    alt: 'Luna — Western Astrology portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-top',
  },
  {
    slug: 'vikram',
    companionGroup: 'spiritual_guides',
    name: 'Vikram',
    role: 'Vedic Astrology · Dharma & Karma',
    imageUrl: guideAstroVikramImg,
    alt: 'Vikram — Vedic Astrology portrait',
    aspectClass: 'aspect-[2/3]',
    imgClassName: 'object-top',
  },
  {
    slug: 'sofia',
    companionGroup: 'spiritual_guides',
    name: 'Sofia',
    role: 'Evolutionary Astrology',
    imageUrl: guideAstroSofiaImg,
    alt: 'Sofia — Evolutionary Astrology portrait',
    aspectClass: 'aspect-square',
    imgClassName: 'object-top',
  },
  {
    slug: 'kai',
    companionGroup: 'spiritual_guides',
    name: 'Kai',
    role: 'Numerology & Timing',
    imageUrl: guideAstroKaiImg,
    alt: 'Kai — Numerology & Timing portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-top',
  },
  {
    slug: 'ines',
    companionGroup: 'spiritual_guides',
    name: 'Inés',
    role: 'Modern Astrology',
    imageUrl: '/assets/landing/astrologer-woman.jpg',
    alt: 'Inés — Modern Astrology portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-top',
  },
  {
    slug: 'julian',
    companionGroup: 'spiritual_guides',
    name: 'Julian',
    role: 'Tarot · Crossroads & Clarity',
    imageUrl: '/assets/companions/julian.jpg',
    alt: 'Julian — Tarot portrait',
    aspectClass: 'aspect-square',
    imgClassName: 'object-top',
  },
  {
    slug: 'anya',
    companionGroup: 'spiritual_guides',
    name: 'Anya',
    role: 'Vedic Astrology · Karmic Patterns',
    imageUrl: '/assets/landing/dp-neha.jpg',
    alt: 'Anya — Vedic Astrology portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-top',
  },
  {
    slug: 'samir',
    companionGroup: 'everyday_companions',
    name: 'Samir',
    role: 'Vedic & Everyday Counsel',
    imageUrl: '/assets/companions/samir.jpg',
    alt: 'Samir — Vedic & Everyday Counsel portrait',
    aspectClass: 'aspect-square',
    imgClassName: 'object-top',
  },
  {
    slug: 'omar',
    companionGroup: 'spiritual_guides',
    name: 'Omar',
    role: 'Spiritual Philosophy',
    imageUrl: '/assets/landing/astrologer-man.jpg',
    alt: 'Omar — Spiritual Philosophy portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-top',
  },
  {
    slug: 'ethan',
    companionGroup: 'everyday_companions',
    name: 'Ethan',
    role: 'Candid Friend',
    imageUrl: '/assets/landing/dp-lucas.jpg',
    alt: 'Ethan — Candid Friend portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-top',
  },
  {
    slug: 'isla',
    companionGroup: 'life_companions',
    name: 'Isla',
    role: 'Love & Relationships',
    imageUrl: '/assets/landing/dp-isla.jpg',
    alt: 'Isla — Love & Relationships portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-top',
  },
  {
    slug: 'nikhil',
    companionGroup: 'life_companions',
    name: 'Nikhil',
    role: 'Business & Entrepreneurship',
    imageUrl: '/assets/landing/dp-nikhil.jpg',
    alt: 'Nikhil — Business & Entrepreneurship portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-top',
  },
  {
    slug: 'maya',
    companionGroup: 'everyday_companions',
    name: 'Maya',
    role: 'Wise Mentor',
    imageUrl: '/assets/companions/maya.jpg',
    alt: 'Maya — Wise Mentor portrait',
    aspectClass: 'aspect-square',
    imgClassName: 'object-top',
  },
  {
    slug: 'mira',
    companionGroup: 'everyday_companions',
    name: 'Mira',
    role: 'Listener',
    imageUrl: '/assets/landing/support-window.jpg',
    alt: 'Mira — Listener portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-[42%_24%]',
  },
  {
    slug: 'sienna',
    companionGroup: 'life_companions',
    name: 'Sienna',
    role: 'Heartbreak',
    imageUrl: heroHumanClarityImg,
    alt: 'Sienna — Heartbreak companion portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-[85%_22%]',
  },
  {
    slug: 'nora',
    companionGroup: 'everyday_companions',
    name: 'Nora',
    role: 'Calm & Overthinking',
    imageUrl: heroHumanCounselImg,
    alt: 'Nora — Calm & Overthinking companion portrait',
    aspectClass: 'aspect-[3/4]',
    imgClassName: 'object-[78%_22%]',
  },
  {
    slug: 'aira',
    companionGroup: 'everyday_companions',
    name: 'Aira',
    role: 'Everyday Companionship',
    imageUrl: '/assets/landing/dp-aira.jpg',
    alt: 'Aira — Everyday Companionship portrait',
    aspectClass: 'aspect-[4/5]',
    imgClassName: 'object-top',
  },
];

const ACTIVE_SPIRITUAL_GUIDES_MASONRY = SPIRITUAL_GUIDES_MASONRY.filter((guide) =>
  isConsultantCatalogEntryAllowed({
    slug: guide.slug,
    companion_group: guide.companionGroup,
  })
);

function shuffleGuideItems<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ShowcaseAiAstrologersMasonry: React.FC = () => {
  const [shuffledGuides] = useState<SpiritualGuideMasonryItem[]>(() =>
    shuffleGuideItems(ACTIVE_SPIRITUAL_GUIDES_MASONRY)
  );
  const [visibleGuideCount, setVisibleGuideCount] = useState<number>(9);
  const [masonryCols, setMasonryCols] = useState<number>(() => {
    if (typeof window === 'undefined') return 3;
    return window.innerWidth >= 1024 ? 3 : 2;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const updateCols = () => setMasonryCols(mq.matches ? 3 : 2);
    updateCols();
    mq.addEventListener('change', updateCols);
    return () => mq.removeEventListener('change', updateCols);
  }, []);

  const visibleGuides = useMemo(
    () => shuffledGuides.slice(0, visibleGuideCount),
    [shuffledGuides, visibleGuideCount]
  );

  const masonryColumns = useMemo(() => {
    const cols: SpiritualGuideMasonryItem[][] = Array.from({ length: masonryCols }, () => []);
    visibleGuides.forEach((guide, idx) => {
      cols[idx % masonryCols].push(guide);
    });
    return cols;
  }, [visibleGuides, masonryCols]);

  return (
    <div className="space-y-6">
      <div
        className={`grid gap-4 sm:gap-5 items-start ${
          masonryCols === 3 ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        {masonryColumns.map((col, colIdx) => (
          <div key={`masonry-col-${colIdx}`} className="space-y-4 sm:space-y-5">
            {col.map((guide) => (
              <figure key={`${guide.name}-${guide.role}`} className="group space-y-2.5">
                <div
                  className={`relative ${guide.aspectClass} w-full rounded-2xl overflow-hidden border border-[#3D3830]/12 bg-[#231F1A]`}
                >
                  <img
                    src={guide.imageUrl}
                    alt={guide.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover sepia-[0.14] saturate-[0.96] contrast-[1.03] brightness-[0.95] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] ${
                      guide.imgClassName || 'object-top'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#B8965A]/[0.08] mix-blend-multiply"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2D2419]/[0.06] via-transparent to-[#211A12]/[0.32] ring-1 ring-inset ring-[#3D3830]/14 rounded-2xl"
                  />
                </div>
                <figcaption className="px-0.5">
                  <p className="text-sm font-bold text-[#1F2229] leading-snug">{guide.name}</p>
                  <p className="text-xs text-[#6B6256] leading-snug">{guide.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>

      {visibleGuideCount < shuffledGuides.length && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() =>
              setVisibleGuideCount((prev) => Math.min(shuffledGuides.length, prev + 9))
            }
            className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-6 py-2.5 text-xs font-bold text-[#1F2229] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
};

export const ShowcaseDailyGuidanceApps: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
          SPECIALISED ASTROLOGICAL TOOLS
        </p>
        <Link
          to="/app/apps?preview=1"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F2229] underline underline-offset-4 hover:text-[#5C5449] whitespace-nowrap shrink-0"
        >
          <span>Browse all tools in preview</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {CLIENT_MINI_APPS.map((app) => (
          <Link
            key={app.slug}
            to={`/app/apps/${encodeURIComponent(app.slug)}?preview=1`}
            className="group rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-5 sm:p-6 flex flex-col items-start gap-4 transition-all duration-200 hover:border-[#B8965A]/50 hover:bg-[#F5EFE4]/75 hover:-translate-y-0.5"
          >
            <span className="h-10 w-10 rounded-xl bg-[#EAE3D7]/85 border border-[#3D3830]/10 flex items-center justify-center text-[#7A6245] shrink-0 transition-colors group-hover:bg-[#1F2229] group-hover:text-[#F4EFE6]">
              {renderMiniAppIcon(app.iconKey, 'h-[18px] w-[18px]')}
            </span>
            <div className="space-y-1">
              <h4 className="font-cc-display text-[17px] font-bold tracking-[-0.015em] text-[#1F2229] leading-snug">
                {app.title}
              </h4>
              <p className="text-xs sm:text-[13px] text-[#5C5449] leading-relaxed">
                {app.tagline}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

const TAROT_CUSTOM_CARD_MEANINGS: Record<number, string> = {
  0: 'Eight of Pentacles · You have been putting in steady, quiet effort—you have built more solid ground here than it feels like right now.',
  1: 'XVII · The Star · A calm clearing after mental fatigue. Hope feels quieter and steadier when you stop forcing an immediate leap.',
  2: 'Ace of Wands · A fresh creative spark is ready to test on one small, low-risk step before making any big commitment.',
};

const TAROT_REVERSED_THIRD_CARD_MEANING =
  'Ace of Wands (Reversed) · You already feel ready for something new, even if timing or confidence feels a little hesitant right now. Try one quiet step first instead of forcing a huge change.';

export const ShowcaseChatDemos: React.FC = () => {
  const [consultationTabId, setConsultationTabId] = useState<string>(
    FLAGSHIP_CONSULTATION_SCENARIOS[0].id
  );
  const [previewReversed, setPreviewReversed] = useState<boolean>(false);
  const consultationScrollRef = useRef<HTMLDivElement>(null);

  const isTarotConsultation = consultationTabId === 'tarot-chat';

  const activeConsultation = useMemo(
    () =>
      FLAGSHIP_CONSULTATION_SCENARIOS.find((s) => s.id === consultationTabId) ||
      FLAGSHIP_CONSULTATION_SCENARIOS[0],
    [consultationTabId]
  );

  const landingSpread = useMemo<DrawnTarotSpread>(
    () => ({
      spreadName: '3-Card Clarity Spread',
      cards: [
        {
          position: '1. Root Influence',
          card: 'Eight of Pentacles',
          orientation: 'Upright',
          arcana: 'Minor',
        },
        {
          position: '2. Present Energy',
          card: 'XVII · The Star',
          orientation: 'Upright',
          arcana: 'Major',
        },
        {
          position: '3. Next Movement',
          card: 'Ace of Wands',
          orientation: previewReversed ? 'Reversed' : 'Upright',
          arcana: 'Minor',
        },
      ],
    }),
    [previewReversed]
  );

  const tarotCustomMeanings = useMemo<Record<number, string>>(
    () => ({
      ...TAROT_CUSTOM_CARD_MEANINGS,
      2: previewReversed ? TAROT_REVERSED_THIRD_CARD_MEANING : TAROT_CUSTOM_CARD_MEANINGS[2],
    }),
    [previewReversed]
  );

  useEffect(() => {
    if (consultationScrollRef.current) {
      consultationScrollRef.current.scrollTop = 0;
    }
  }, [consultationTabId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Astrological consultation topics"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#EFE8DA]/85 p-1.5 border border-[#3D3830]/10"
        >
          {FLAGSHIP_CONSULTATION_SCENARIOS.map((scenario) => {
            const selected = scenario.id === consultationTabId;
            return (
              <button
                key={scenario.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setConsultationTabId(scenario.id)}
                className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? 'bg-[#FDFBF7] text-[#1F2229] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#1F2229]'
                }`}
              >
                {scenario.situationLabel}
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={isTarotConsultation}
            onClick={() => setConsultationTabId('tarot-chat')}
            className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              isTarotConsultation
                ? 'bg-[#FDFBF7] text-[#1F2229] shadow-xs'
                : 'text-[#5C5449] hover:text-[#1F2229]'
            }`}
          >
            Tarot Chat
          </button>
        </div>
      </div>

      <div
        key={consultationTabId}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 sm:p-7 animate-cc-tab-panel"
      >
        {/* Left: Large 3:4 Astrologer / Tarot Portrait */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="aspect-[3/4] w-full rounded-2xl overflow-hidden border border-[#3D3830]/10">
            <EditorialImage
              src={
                isTarotConsultation
                  ? '/assets/landing/guide-ananya.jpg'
                  : activeConsultation.portraitUrl
              }
              alt={
                isTarotConsultation
                  ? 'Ananya — Tarot Companion portrait'
                  : activeConsultation.portraitAlt
              }
              className="h-full w-full"
              imgClassName="object-top"
            />
          </div>
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <p className="font-cc-display text-2xl font-bold tracking-[-0.02em] text-[#1F2229] leading-tight">
                {isTarotConsultation ? 'Ananya' : activeConsultation.companionName}
              </p>
              <p className="text-xs sm:text-sm text-[#6B6256] mt-0.5">
                {isTarotConsultation ? 'Tarot Companion' : activeConsultation.companionRole}
              </p>
            </div>
            <Link
              to="/app/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
            >
              <span>
                Consult {isTarotConsultation ? 'Ananya' : activeConsultation.companionName}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Right: Long Scrollable Astrological Consultation or Tarot Chat Dialogue */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4 lg:pl-2">
          <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[#3D3830]/10">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#8B7355]">
                {isTarotConsultation ? 'Tarot in Chat' : activeConsultation.situationLabel}
              </p>
              <h4 className="font-cc-display text-2xl font-bold tracking-[-0.02em] text-[#1F2229] leading-snug">
                {isTarotConsultation
                  ? 'Tarot to give you more clarity'
                  : activeConsultation.heading}
              </h4>
            </div>

            {isTarotConsultation && (
              <button
                type="button"
                onClick={() => setPreviewReversed((prev) => !prev)}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                  previewReversed
                    ? 'border-[#7A3E36]/40 bg-[#7A3E36]/10 text-[#7A3E36]'
                    : 'border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{previewReversed ? 'Card 3: Reversed' : 'Preview Reversed'}</span>
              </button>
            )}
          </div>

          <div
            ref={consultationScrollRef}
            tabIndex={0}
            aria-label={`${
              isTarotConsultation ? 'Ananya tarot' : activeConsultation.companionName
            } consultation conversation`}
            className="h-[430px] sm:h-[490px] lg:h-[520px] overflow-y-auto cc-chat-scroll bg-transparent pr-2 sm:pr-3 py-4 focus:outline-none"
            style={{
              maskImage:
                'linear-gradient(to bottom, transparent 0%, black 16px, black calc(100% - 22px), transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, black 16px, black calc(100% - 22px), transparent 100%)',
            }}
          >
            {isTarotConsultation ? (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <p className="max-w-[90%] sm:max-w-[82%] rounded-2xl rounded-br-sm bg-[#EAE2D4] px-4 sm:px-5 py-3 text-[15px] sm:text-base leading-[1.6] text-[#3D3830]">
                    Can you pull a 3-card spread on my career direction right now?
                  </p>
                </div>
                <div className="flex justify-start">
                  <p className="max-w-[90%] sm:max-w-[82%] rounded-2xl rounded-bl-sm bg-[#FDFBF7] border border-[#3D3830]/10 px-4 sm:px-5 py-3 text-[15px] sm:text-base leading-[1.6] text-[#3D3830]">
                    Let&apos;s look calmly at where your effort sits, what is shifting right now,
                    and one grounded next move.
                  </p>
                </div>
                <TarotCardSpread
                  spread={landingSpread}
                  initialRevealed={false}
                  customMeanings={tarotCustomMeanings}
                  compact
                />
                <div className="flex justify-start">
                  <p className="max-w-[90%] sm:max-w-[82%] rounded-2xl rounded-bl-sm bg-[#FDFBF7] border border-[#3D3830]/10 px-4 sm:px-5 py-3 text-[15px] sm:text-base leading-[1.6] text-[#3D3830]">
                    Ask for a single card for today or a spread for a bigger decision. Every reading
                    stays saved in your chat so you can revisit it anytime.
                  </p>
                </div>
              </div>
            ) : (
              activeConsultation.lines.map((line, index) => {
                const isUser = line.sender === 'user';
                const prevSameSender =
                  index > 0 && activeConsultation.lines[index - 1].sender === line.sender;
                return (
                  <div
                    key={`${activeConsultation.id}-${index}`}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'} ${
                      index === 0 ? '' : prevSameSender ? 'mt-2' : 'mt-4'
                    }`}
                  >
                    <p
                      className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 sm:px-5 py-3 text-[15px] sm:text-base leading-[1.6] ${
                        isUser
                          ? 'bg-[#EAE2D4] text-[#3D3830] rounded-br-sm'
                          : 'bg-[#FDFBF7] text-[#3D3830] border border-[#3D3830]/10 rounded-bl-sm'
                      }`}
                    >
                      {line.text}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-3.5 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B6256]">
            <span>
              {isTarotConsultation
                ? 'Tap any card to turn it over and read inside chat'
                : 'Scroll to read full consultation'}
            </span>
            <Link
              to="/app/login"
              className="font-bold text-[#1F2229] underline underline-offset-4 hover:text-[#5C5449] whitespace-nowrap"
            >
              Login to start chatting
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
