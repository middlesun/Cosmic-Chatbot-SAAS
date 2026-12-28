import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Send, User } from 'lucide-react';
import type { PublicCompanionCard } from '../chatTypes';
import type { ExperienceEntry } from '../../../lib/experienceDirectory';
import {
  HOME_TRADITION_CONFIGS,
  type CouncilTraditionId,
  type HomeTraditionConfig,
} from './homeConfig';

export interface ResolvedTraditionGuide {
  config: HomeTraditionConfig;
  available: boolean;
  kind: 'council' | 'companion';
  slug: string;
  displayName: string;
  subtitle: string;
  avatarUrl: string;
}

export interface HomeCouncilQuickAskProps {
  companions: readonly PublicCompanionCard[];
  chatEntries: readonly ExperienceEntry[];
  profileId?: string | null;
  profileLabel?: string | null;
}

/**
 * Resolves the 4 Quick-Ask Guide circles strictly from REAL published catalogue items
 * (`companions` + `chatEntries`). Never hardcodes unavailable/unpublished IDs.
 */
export function resolveTraditionGuides(
  companions: readonly PublicCompanionCard[],
  chatEntries: readonly ExperienceEntry[]
): ResolvedTraditionGuide[] {
  return HOME_TRADITION_CONFIGS.map((config) => {
    // 1. Check real published Council expert entry in directory
    const councilEntry = chatEntries.find((entry) => {
      const route = entry.destination || '';
      const idLower = (entry.id || '').toLowerCase();
      return (
        idLower.includes(config.expertSlug) ||
        route.includes(`expert=${config.expertSlug}`)
      );
    });

    if (councilEntry) {
      return {
        config,
        available: true,
        kind: 'council' as const,
        slug: config.expertSlug,
        displayName: councilEntry.title || config.defaultLabel,
        subtitle: councilEntry.subtitle || config.shortLabel,
        avatarUrl: councilEntry.avatarUrl || config.fallbackArt,
      };
    }

    // 2. Otherwise match a real published Companion by skill_level
    const matchingCompanion = companions.find((c) => {
      const skill = (c.skill_level || '').toLowerCase();
      return config.skillMatches.includes(skill);
    });

    if (matchingCompanion) {
      return {
        config,
        available: true,
        kind: 'companion' as const,
        slug: matchingCompanion.slug,
        displayName: matchingCompanion.name,
        subtitle: matchingCompanion.primary_expertise || config.defaultLabel,
        avatarUrl: matchingCompanion.avatar_url || config.fallbackArt,
      };
    }

    // 3. No published identity found — mark unavailable gracefully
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

export const HomeCouncilQuickAsk: React.FC<HomeCouncilQuickAskProps> = ({
  companions,
  chatEntries,
  profileId,
  profileLabel,
}) => {
  const navigate = useNavigate();

  const resolvedGuides = useMemo(
    () => resolveTraditionGuides(companions, chatEntries),
    [companions, chatEntries]
  );

  const firstAvailableId = useMemo<CouncilTraditionId>(
    () => resolvedGuides.find((g) => g.available)?.config.id || 'vedic',
    [resolvedGuides]
  );

  const [selectedId, setSelectedId] = useState<CouncilTraditionId>(firstAvailableId);
  const [question, setQuestion] = useState('');

  const activeGuide = useMemo(() => {
    const chosen = resolvedGuides.find((g) => g.config.id === selectedId);
    if (chosen && chosen.available) return chosen;
    return resolvedGuides.find((g) => g.available) || resolvedGuides[0];
  }, [resolvedGuides, selectedId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGuide?.available) return;
    const trimmed = question.trim();

    // Reuse ChatWorkspace.tsx's exact URL query-param handoff (lines 1978–2225)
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
      if (activeGuide.config.system) {
        params.set('system', activeGuide.config.system);
      }
    }
    if (trimmed) {
      params.set('prompt', trimmed);
    }

    navigate(`/app/chat?${params.toString()}`);
  };

  const accent = activeGuide.config.accentHex;
  const borderTint = activeGuide.config.borderTintHex;
  const surfaceTint = activeGuide.config.surfaceTintHex;

  return (
    <div
      className="rounded-3xl bg-[#FDFBF7] border p-4 sm:p-6 space-y-4 transition-colors duration-200 shadow-[0_14px_34px_-24px_rgba(21,25,30,0.28)]"
      style={{ borderColor: borderTint }}
    >
      {/* Top row: heading + 4 selectable circular Guide portraits */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            Your Council · Quick-Ask
          </p>
          <h2 className="font-cc-display text-[21px] sm:text-[24px] font-medium tracking-[-0.02em] text-[#2D2923]">
            Ask {activeGuide.displayName}
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-[#6B6256]">
            {activeGuide.available
              ? `Opens a fresh ${activeGuide.config.shortLabel} conversation in Chat with your draft ready.`
              : 'No published practitioner is currently available for this tradition.'}
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Choose a guide tradition"
          className="flex items-center gap-3 sm:gap-4 overflow-x-auto pb-1 no-scrollbar shrink-0"
        >
          {resolvedGuides.map((guide) => {
            const isSelected = activeGuide.config.id === guide.config.id;
            return (
              <button
                key={guide.config.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={!guide.available}
                onClick={() => guide.available && setSelectedId(guide.config.id)}
                title={
                  guide.available
                    ? `${guide.displayName} (${guide.config.shortLabel})`
                    : `${guide.config.defaultLabel} — unavailable`
                }
                className={`group flex flex-col items-center gap-1.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-xl p-1 ${
                  guide.available ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
                }`}
              >
                <span
                  className="relative h-12 w-12 sm:h-14 sm:w-14 rounded-full overflow-hidden p-[2.5px] transition-all duration-200"
                  style={{
                    backgroundColor: isSelected ? guide.config.accentHex : 'transparent',
                    boxShadow: isSelected
                      ? `0 6px 16px -6px ${guide.config.accentHex}`
                      : 'inset 0 0 0 1px rgba(61, 56, 48, 0.22)',
                  }}
                >
                  <img
                    src={guide.avatarUrl}
                    alt={guide.displayName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full rounded-full object-cover object-top"
                  />
                </span>
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    isSelected ? 'text-[#2D2923]' : 'text-[#6B6256] group-hover:text-[#2D2923]'
                  }`}
                >
                  {guide.config.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Composer form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div
          className="rounded-2xl border bg-[#FAF7F2] px-3.5 py-2.5 sm:px-4 sm:py-3 transition-colors duration-200"
          style={{
            borderColor: borderTint,
            backgroundColor: surfaceTint,
          }}
        >
          <label htmlFor="home-council-quick-ask" className="sr-only">
            {activeGuide.config.placeholder}
          </label>
          <textarea
            id="home-council-quick-ask"
            rows={2}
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
                ? activeGuide.config.placeholder
                : 'Select an available Guide above to begin...'
            }
            className="w-full resize-none bg-transparent text-[14px] sm:text-[15px] leading-relaxed text-[#2D2923] placeholder:text-[#6E665B]/80 focus:outline-none disabled:opacity-60"
          />

          <div className="mt-2 pt-2 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-2.5">
            {/* Active profile badge bottom-left */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1 text-[11.5px] font-semibold text-[#4A453D] max-w-full">
              <User className="h-3 w-3 shrink-0" style={{ color: accent }} aria-hidden="true" />
              <span className="truncate">
                {profileLabel ? `Chart: ${profileLabel}` : 'General conversation'}
              </span>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <Link
                to="/app/companions"
                className="min-h-[36px] inline-flex items-center px-2 text-[12px] font-semibold text-[#5C5449] hover:text-[#2D2923] transition-colors whitespace-nowrap"
              >
                All Guides
              </Link>
              <Link
                to="/app/chat"
                className="min-h-[36px] inline-flex items-center gap-1 px-2 text-[12px] font-semibold text-[#5C5449] hover:text-[#2D2923] transition-colors whitespace-nowrap"
              >
                <span>Open Chat</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <button
                type="submit"
                disabled={!activeGuide.available}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-semibold text-[#FAF7F2] transition-all hover:brightness-105 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] whitespace-nowrap"
                style={{ backgroundColor: accent }}
              >
                <span>Ask</span>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default HomeCouncilQuickAsk;
