import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Send, User } from 'lucide-react';
import type { ChatCatalog, PublicCompanionCard } from '../chatTypes';
import type { ExperienceEntry } from '../../../lib/experienceDirectory';
import { resolveMigratedAssetUrl } from '../../../lib/supabaseAssets';
import {
  HOME_TRADITION_CONFIGS,
  type HomeTraditionConfig,
} from './homeConfig';
import { HOME_BUTTON_STYLES, HomeSectionHeading } from './HomeVisualPrimitives';

export interface ResolvedTraditionGuide {
  config: HomeTraditionConfig;
  available: boolean;
  kind: 'council' | 'companion';
  slug: string;
  displayName: string;
  subtitle: string;
  avatarUrl: string;
}

export interface AskQuestionGuide {
  slug: string;
  kind: 'council' | 'companion';
  shortLabel: string;
  displayName: string;
  subtitle: string;
  placeholder: string;
  avatarUrl: string | null;
  fallbackArt: string | null;
  system?: 'vedic' | 'western';
  available: boolean;
  monogramBg: string;
  monogramInk: string;
}

export interface HomeCouncilQuickAskProps {
  companions: readonly PublicCompanionCard[];
  chatEntries: readonly ExperienceEntry[];
  councilExperts?: readonly ChatCatalog['experts'][number][];
  profileId?: string | null;
  profileLabel?: string | null;
  latestConversationIdByExpert?: Readonly<Record<string, string>>;
  layout?: 'compact' | 'wide';
  heading?: string;
  className?: string;
}

const EXCLUDED_QUICK_ASK_SLUGS = new Set(['learn_astrology']);

const SHORT_LABEL_OVERRIDES: Readonly<Record<string, string>> = {
  vedic_astrologer: 'Vedic',
  western_astrologer: 'Western',
  tarot_reader: 'Tarot',
  numerologist: 'Numerology',
  parashari: 'Parashari',
  kp_precision: 'KP',
  jaimini: 'Jaimini',
  hellenistic_astrologer: 'Hellenistic',
  modern_astrologer: 'Modern',
};

const QUICK_ASK_VEDIC_SLUGS = new Set([
  'vedic_astrologer',
  'parashari',
  'kp_precision',
  'jaimini',
]);

const QUICK_ASK_WESTERN_SLUGS = new Set([
  'western_astrologer',
  'hellenistic_astrologer',
  'modern_astrologer',
]);

function deriveShortGuideLabel(slug: string, displayName: string): string {
  const key = slug.toLowerCase();
  if (SHORT_LABEL_OVERRIDES[key]) return SHORT_LABEL_OVERRIDES[key];
  const stripped = displayName
    .trim()
    .replace(/\s+(?:Astrologer|Astrology|Jyotish|Reader|Guide|Specialist)$/i, '')
    .trim();
  return stripped || displayName.trim() || slug;
}

function inferQuickAskSystem(slug: string): 'vedic' | 'western' | undefined {
  const key = slug.toLowerCase();
  if (QUICK_ASK_VEDIC_SLUGS.has(key)) return 'vedic';
  if (QUICK_ASK_WESTERN_SLUGS.has(key)) return 'western';
  return undefined;
}

function getGuideMonogramColors(slug: string): { bg: string; ink: string } {
  const key = slug.toLowerCase();
  if (QUICK_ASK_WESTERN_SLUGS.has(key)) {
    return { bg: '#E3E8F0', ink: '#2F3642' };
  }
  if (key === 'tarot_reader') {
    return { bg: '#ECE4EE', ink: '#3B2B3F' };
  }
  if (key === 'numerologist') {
    return { bg: '#E1EBE6', ink: '#273D35' };
  }
  return { bg: '#EDE4D3', ink: '#3D3830' };
}

function getGuideInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'CC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Resolves the 4 Quick-Ask Guide circles strictly from REAL published catalogue items
 * (`councilExperts` from Chatbot settings, `chatEntries`, and `companions`).
 * Always prefers live admin-configured DPs (`avatar_url`) before falling back.
 * Preserved for HomeEmotionalDiscoverySection compatibility.
 */
export function resolveTraditionGuides(
  companions: readonly PublicCompanionCard[],
  chatEntries: readonly ExperienceEntry[],
  councilExperts: readonly ChatCatalog['experts'][number][] = []
): ResolvedTraditionGuide[] {
  return HOME_TRADITION_CONFIGS.map((config) => {
    const liveExpert = councilExperts.find((exp) => exp.slug === config.expertSlug);
    const liveExpertAvatar =
      typeof liveExpert?.avatar_url === 'string' && liveExpert.avatar_url.trim().length > 0
        ? liveExpert.avatar_url.trim()
        : null;

    const councilEntry = chatEntries.find((entry) => {
      const route = entry.destination || '';
      const idLower = (entry.id || '').toLowerCase();
      return (
        idLower.includes(config.expertSlug) ||
        route.includes(`expert=${config.expertSlug}`)
      );
    });
    const entryAvatar =
      typeof councilEntry?.avatarUrl === 'string' && councilEntry.avatarUrl.trim().length > 0
        ? councilEntry.avatarUrl.trim()
        : null;

    if (liveExpert || councilEntry) {
      return {
        config,
        available: true,
        kind: 'council' as const,
        slug: config.expertSlug,
        displayName: liveExpert?.displayName || councilEntry?.title || config.defaultLabel,
        subtitle: liveExpert?.subtitle || councilEntry?.subtitle || config.shortLabel,
        avatarUrl: liveExpertAvatar || entryAvatar || config.fallbackArt,
      };
    }

    const matchingCompanion = companions.find((c) => {
      const skill = (c.skill_level || '').toLowerCase();
      return config.skillMatches.includes(skill);
    });

    if (matchingCompanion) {
      const companionAvatar =
        typeof matchingCompanion.avatar_url === 'string' &&
        matchingCompanion.avatar_url.trim().length > 0
          ? matchingCompanion.avatar_url.trim()
          : null;
      return {
        config,
        available: true,
        kind: 'companion' as const,
        slug: matchingCompanion.slug,
        displayName: matchingCompanion.name,
        subtitle: matchingCompanion.primary_expertise || config.defaultLabel,
        avatarUrl: companionAvatar || config.fallbackArt,
      };
    }

    return {
      config,
      available: false,
      kind: 'council' as const,
      slug: '',
      displayName: config.defaultLabel,
      subtitle: 'Currently unavailable',
      avatarUrl: config.fallbackArt,
    };
  });
}

/**
 * Resolves ALL active Admin -> Chatbot Council guides in their exact Admin order
 * (`expert_order`), excluding `learn_astrology`. Falls back to the 4 tradition slots
 * only before `/api/chat/config` has loaded.
 */
export function resolveAskQuestionCouncilGuides(
  councilExperts: readonly ChatCatalog['experts'][number][],
  chatEntries: readonly ExperienceEntry[],
  companions: readonly PublicCompanionCard[]
): AskQuestionGuide[] {
  const traditionBySlug = new Map<string, HomeTraditionConfig>(
    HOME_TRADITION_CONFIGS.map((cfg) => [cfg.expertSlug, cfg])
  );

  if (councilExperts.length > 0) {
    return councilExperts
      .filter((exp) => exp?.slug && !EXCLUDED_QUICK_ASK_SLUGS.has(exp.slug.toLowerCase()))
      .map((exp) => {
        const slug = exp.slug.trim();
        const cfg = traditionBySlug.get(slug);
        const liveAvatar =
          typeof exp.avatar_url === 'string' && exp.avatar_url.trim().length > 0
            ? exp.avatar_url.trim()
            : null;
        const displayName = exp.displayName?.trim() || cfg?.defaultLabel || slug;
        const subtitle = exp.subtitle?.trim() || '';
        const mono = getGuideMonogramColors(slug);
        return {
          slug,
          kind: 'council' as const,
          shortLabel: deriveShortGuideLabel(slug, displayName),
          displayName,
          subtitle,
          placeholder:
            cfg?.placeholder || `Ask our ${displayName} about your chart or question...`,
          avatarUrl: liveAvatar,
          fallbackArt: cfg?.fallbackArt || null,
          system: cfg?.system ?? inferQuickAskSystem(slug),
          available: true,
          monogramBg: mono.bg,
          monogramInk: mono.ink,
        };
      });
  }

  return resolveTraditionGuides(companions, chatEntries, councilExperts).map((g) => {
    const slug = g.slug || g.config.expertSlug;
    const mono = getGuideMonogramColors(slug);
    return {
      slug,
      kind: g.kind,
      shortLabel: g.config.shortLabel,
      displayName: g.displayName,
      subtitle: g.subtitle,
      placeholder: g.config.placeholder,
      avatarUrl: g.avatarUrl,
      fallbackArt: g.config.fallbackArt,
      system: g.config.system,
      available: g.available,
      monogramBg: mono.bg,
      monogramInk: mono.ink,
    };
  });
}

export const HomeCouncilQuickAsk: React.FC<HomeCouncilQuickAskProps> = ({
  companions,
  chatEntries,
  councilExperts = [],
  profileId,
  profileLabel,
  latestConversationIdByExpert,
  layout = 'compact',
  heading = 'Ask a question',
  className = '',
}) => {
  const navigate = useNavigate();
  const railRef = useRef<HTMLDivElement | null>(null);

  const guides = useMemo(
    () => resolveAskQuestionCouncilGuides(councilExperts, chatEntries, companions),
    [councilExperts, chatEntries, companions]
  );

  const firstAvailableSlug = useMemo(
    () => guides.find((g) => g.available)?.slug || guides[0]?.slug || 'vedic_astrologer',
    [guides]
  );

  const [selectedSlug, setSelectedSlug] = useState<string>(firstAvailableSlug);
  const [question, setQuestion] = useState('');
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!guides.some((g) => g.slug === selectedSlug && g.available)) {
      setSelectedSlug(firstAvailableSlug);
    }
  }, [guides, selectedSlug, firstAvailableSlug]);

  const activeGuide = useMemo(() => {
    const chosen = guides.find((g) => g.slug === selectedSlug);
    if (chosen && chosen.available) return chosen;
    return guides.find((g) => g.available) || guides[0] || null;
  }, [guides, selectedSlug]);

  const showArrows = guides.length > 4;

  const updateScrollState = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    if (!showArrows) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const raf = window.requestAnimationFrame(updateScrollState);
    window.addEventListener('resize', updateScrollState);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [showArrows, guides.length, updateScrollState]);

  const handleRailScroll = (direction: 'left' | 'right') => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const latestConvId =
    activeGuide && latestConversationIdByExpert
      ? latestConversationIdByExpert[activeGuide.slug] || null
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGuide?.available) return;
    const trimmed = question.trim();

    // Preserves ChatWorkspace.tsx's exact URL query-param handoff (Adaptive CI / JEV / tradition isolation untouched)
    const params = new URLSearchParams();
    params.set('new', '1');
    if (profileId) {
      params.set('profileId', profileId);
    }
    if (activeGuide.kind === 'companion') {
      params.set('pillar', 'companion');
      params.set('companion', activeGuide.slug);
    } else {
      params.set('pillar', 'council');
      params.set('expert', activeGuide.slug);
      if (activeGuide.system) {
        params.set('system', activeGuide.system);
      }
    }
    if (trimmed) {
      params.set('prompt', trimmed);
    }

    navigate(`/app/chat?${params.toString()}`);
  };

  const renderGuideButton = (guide: AskQuestionGuide, inScrollRail: boolean) => {
    const isSelected = activeGuide?.slug === guide.slug;
    const resolvedPrimary = guide.avatarUrl ? resolveMigratedAssetUrl(guide.avatarUrl) : null;
    const primaryFailed = Boolean(failedImages[guide.slug]);
    const displaySrc = !primaryFailed && resolvedPrimary ? resolvedPrimary : guide.fallbackArt;
    const isWide = layout === 'wide';

    return (
      <button
        key={guide.slug}
        type="button"
        role="radio"
        aria-checked={isSelected}
        disabled={!guide.available}
        onClick={() => guide.available && setSelectedSlug(guide.slug)}
        title={
          guide.available
            ? `${guide.displayName}${guide.subtitle ? ` — ${guide.subtitle}` : ''}`
            : `${guide.displayName} — unavailable`
        }
        className={`group flex flex-col items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6E3B] rounded-xl py-0.5 transition-all motion-reduce:transition-none ${
          inScrollRail
            ? isWide
              ? 'shrink-0 snap-start w-[calc((100%-24px)/4)] sm:w-[calc((100%-40px)/5)] lg:w-[calc((100%-56px)/6)] min-w-[72px]'
              : 'shrink-0 snap-start w-[calc((100%-24px)/4)] min-w-[66px]'
            : 'w-full'
        } ${guide.available ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'}`}
      >
        <span
          className={`relative rounded-full overflow-hidden p-[2px] transition-all duration-200 motion-reduce:transition-none ${
            isWide ? 'h-14 w-14 sm:h-16 sm:w-16' : 'h-12 w-12 sm:h-14 sm:w-14'
          } ${
            isSelected
              ? 'scale-[1.06] opacity-100 saturate-100'
              : 'opacity-70 saturate-[0.72] group-hover:opacity-95 group-hover:saturate-100'
          }`}
          style={{
            backgroundColor: isSelected ? '#8C6E3B' : 'rgba(61, 48, 28, 0.24)',
            boxShadow: isSelected
              ? '0 8px 18px -6px rgba(61, 42, 16, 0.58), inset 0 0 0 1px rgba(255, 248, 232, 0.65)'
              : 'inset 0 0 0 1px rgba(61, 48, 28, 0.22)',
          }}
        >
          {displaySrc ? (
            <img
              src={displaySrc}
              alt={guide.displayName}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (guide.fallbackArt && img.dataset.fallbackApplied !== '1' && displaySrc !== guide.fallbackArt) {
                  img.dataset.fallbackApplied = '1';
                  img.src = guide.fallbackArt;
                } else {
                  setFailedImages((prev) => ({ ...prev, [guide.slug]: true }));
                }
              }}
              className="h-full w-full rounded-full object-cover object-top"
            />
          ) : (
            <span
              className="h-full w-full rounded-full flex items-center justify-center text-xs sm:text-sm font-bold tracking-tight"
              style={{
                backgroundColor: guide.monogramBg,
                color: guide.monogramInk,
              }}
            >
              {getGuideInitials(guide.displayName)}
            </span>
          )}
        </span>
        <span
          className={`text-[10.5px] sm:text-[11px] leading-tight text-center truncate max-w-full px-0.5 transition-colors ${
            isSelected
              ? 'font-bold text-[#221D16]'
              : 'font-semibold text-[#4E4335] group-hover:text-[#221D16]'
          }`}
        >
          {guide.shortLabel}
        </span>
      </button>
    );
  };

  if (!activeGuide) {
    return null;
  }

  return (
    <div className={`flex flex-col space-y-2.5 ${className}`}>
      {heading && <HomeSectionHeading title={heading} />}

      <div
        className={`flex-1 rounded-2xl border border-[#9E8458]/50 bg-gradient-to-b from-[#E5D7C0] via-[#DAC8AA] to-[#CEB894] flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(255,248,234,0.68),0_14px_30px_-14px_rgba(45,32,14,0.42)] ${
          layout === 'wide' ? 'p-4 sm:p-5' : 'p-3.5 sm:p-4'
        }`}
      >
        {/* Portrait selector rail — clean 4-column grid when <= 4, scrollable with arrows only when > 4 */}
        <div className="relative flex items-center gap-1.5 shrink-0">
          {showArrows && (
            <button
              type="button"
              onClick={() => handleRailScroll('left')}
              disabled={!canScrollLeft}
              aria-label="Scroll guides left"
              className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#6E5938]/30 bg-[#FAF5EC]/85 text-[#3D352A] shadow-sm transition-all hover:bg-[#FAF5EC] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6E3B]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <div
            ref={railRef}
            role="radiogroup"
            aria-label="Choose a main astrologer or guide"
            onScroll={showArrows ? updateScrollState : undefined}
            className={
              showArrows
                ? 'flex flex-1 min-w-0 gap-2 overflow-x-auto overscroll-x-contain snap-x snap-mandatory no-scrollbar py-0.5 px-0.5'
                : 'grid grid-cols-4 gap-2 w-full items-start'
            }
          >
            {guides.map((guide) => renderGuideButton(guide, showArrows))}
          </div>

          {showArrows && (
            <button
              type="button"
              onClick={() => handleRailScroll('right')}
              disabled={!canScrollRight}
              aria-label="Scroll guides right"
              className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#6E5938]/30 bg-[#FAF5EC]/85 text-[#3D352A] shadow-sm transition-all hover:bg-[#FAF5EC] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6E3B]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Composer form */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div
            className={`flex-1 flex flex-col rounded-2xl border border-[#5C4B32]/22 bg-[#FDFBF7] px-3 py-2.5 sm:px-3.5 sm:py-3 shadow-[inset_0_1px_3px_rgba(28,20,10,0.08),0_4px_12px_-8px_rgba(45,32,14,0.22)] focus-within:border-[#8C6E3B]/75 transition-colors duration-200 ${
              layout === 'wide' ? 'min-h-[124px]' : 'min-h-[112px] lg:min-h-[172px]'
            }`}
          >
            {/* Active guide name & Admin description */}
            <div className="mb-2 pb-2 border-b border-[#3D3830]/10 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[12.5px] sm:text-[13px] font-bold text-[#2D2923] leading-snug truncate">
                  {activeGuide.displayName}
                </p>
                {activeGuide.subtitle && (
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[#6E665B] line-clamp-2">
                    {activeGuide.subtitle}
                  </p>
                )}
              </div>
              {latestConvId && (
                <button
                  type="button"
                  onClick={() => navigate(`/app/chat/${encodeURIComponent(latestConvId)}`)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#8C6E3B]/28 bg-[#F6EFE2] px-2.5 py-1 text-[10.5px] sm:text-[11px] font-semibold text-[#5C4622] hover:bg-[#EFE4CF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Continue chat</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            <label htmlFor={`council-quick-ask-${layout}`} className="sr-only">
              {activeGuide.placeholder}
            </label>
            <textarea
              id={`council-quick-ask-${layout}`}
              rows={layout === 'wide' ? 2 : 3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={!activeGuide.available}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={
                activeGuide.available
                  ? activeGuide.placeholder
                  : 'Select an available Guide above to begin...'
              }
              className="flex-1 w-full resize-none bg-transparent text-[13.5px] sm:text-[14px] leading-relaxed text-[#2D2923] placeholder:text-[#6E665B]/85 focus:outline-none disabled:opacity-60"
            />

            <div className="mt-2 pt-2 border-t border-[#3D3830]/12 flex items-center justify-between gap-2 shrink-0">
              {/* Active profile badge bottom-left */}
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5C4B32]/16 bg-[#F3ECE0] px-2.5 py-1 text-[11px] font-semibold text-[#3D352A] max-w-[190px] sm:max-w-full">
                <User className="h-3 w-3 shrink-0 text-[#7A613B]" aria-hidden="true" />
                <span className="truncate">
                  {profileLabel ? profileLabel : 'General'}
                </span>
              </div>

              <button
                type="submit"
                disabled={!activeGuide.available}
                className={`${HOME_BUTTON_STYLES.brass} h-8 px-3.5 text-[11.5px] sm:text-[12px] disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span>Ask</span>
                <Send className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HomeCouncilQuickAsk;
