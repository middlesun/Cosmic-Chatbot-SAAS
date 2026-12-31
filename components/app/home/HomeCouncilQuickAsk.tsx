import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, User } from 'lucide-react';
import type { ChatCatalog, PublicCompanionCard } from '../chatTypes';
import type { ExperienceEntry } from '../../../lib/experienceDirectory';
import { resolveMigratedAssetUrl } from '../../../lib/supabaseAssets';
import {
  HOME_TRADITION_CONFIGS,
  type CouncilTraditionId,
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

export interface HomeCouncilQuickAskProps {
  companions: readonly PublicCompanionCard[];
  chatEntries: readonly ExperienceEntry[];
  councilExperts?: readonly ChatCatalog['experts'][number][];
  profileId?: string | null;
  profileLabel?: string | null;
  className?: string;
}

/**
 * Resolves the 4 Quick-Ask Guide circles strictly from REAL published catalogue items
 * (`councilExperts` from Chatbot settings, `chatEntries`, and `companions`).
 * Always prefers live admin-configured DPs (`avatar_url`) before falling back.
 */
export function resolveTraditionGuides(
  companions: readonly PublicCompanionCard[],
  chatEntries: readonly ExperienceEntry[],
  councilExperts: readonly ChatCatalog['experts'][number][] = []
): ResolvedTraditionGuide[] {
  return HOME_TRADITION_CONFIGS.map((config) => {
    // 1. Live Council expert from Admin -> Chatbot Control (per_guide_chatbot_config)
    const liveExpert = councilExperts.find((exp) => exp.slug === config.expertSlug);
    const liveExpertAvatar =
      typeof liveExpert?.avatar_url === 'string' && liveExpert.avatar_url.trim().length > 0
        ? liveExpert.avatar_url.trim()
        : null;

    // 2. Check real published Council expert entry in directory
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

    // 3. Otherwise match a real published Companion by skill_level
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

    // 4. Default Council slot still available if built-in guide exists on backend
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
  councilExperts = [],
  profileId,
  profileLabel,
  className = '',
}) => {
  const navigate = useNavigate();

  const resolvedGuides = useMemo(
    () => resolveTraditionGuides(companions, chatEntries, councilExperts),
    [companions, chatEntries, councilExperts]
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

  return (
    <div className={`flex flex-col space-y-2.5 ${className}`}>
      <HomeSectionHeading title="Ask a question" />

      <div className="flex-1 rounded-2xl border border-[#9E8458]/50 bg-gradient-to-b from-[#E5D7C0] via-[#DAC8AA] to-[#CEB894] p-3.5 sm:p-4 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(255,248,234,0.68),0_14px_30px_-14px_rgba(45,32,14,0.42)]">
        {/* Full-width justified 4 selectable circular Guide portraits (muted inactive / bright active) */}
        <div
          role="radiogroup"
          aria-label="Choose a guide tradition"
          className="grid grid-cols-4 gap-2 w-full items-start shrink-0"
        >
          {resolvedGuides.map((guide) => {
            const isSelected = activeGuide.config.id === guide.config.id;
            const resolvedSrc =
              resolveMigratedAssetUrl(guide.avatarUrl) || guide.config.fallbackArt;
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
                className={`group flex flex-col items-center gap-1 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6E3B] rounded-xl py-0.5 transition-all ${
                  guide.available ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
                }`}
              >
                <span
                  className={`relative h-12 w-12 sm:h-14 sm:w-14 rounded-full overflow-hidden p-[2px] transition-all duration-200 ${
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
                  <img
                    src={resolvedSrc}
                    alt={guide.displayName}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied !== '1') {
                        img.dataset.fallbackApplied = '1';
                        img.src = guide.config.fallbackArt;
                      }
                    }}
                    className="h-full w-full rounded-full object-cover object-top"
                  />
                </span>
                <span
                  className={`text-[10.5px] sm:text-[11px] whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'font-bold text-[#221D16]'
                      : 'font-semibold text-[#4E4335] group-hover:text-[#221D16]'
                  }`}
                >
                  {guide.config.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Composer form — grows smoothly on desktop to eliminate dead space beside More guides */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 flex flex-col rounded-2xl border border-[#5C4B32]/22 bg-[#FDFBF7] px-3 py-2.5 sm:px-3.5 sm:py-3 shadow-[inset_0_1px_3px_rgba(28,20,10,0.08),0_4px_12px_-8px_rgba(45,32,14,0.22)] focus-within:border-[#8C6E3B]/75 transition-colors duration-200 min-h-[112px] lg:min-h-[172px]">
            <label htmlFor="home-council-quick-ask" className="sr-only">
              {activeGuide.config.placeholder}
            </label>
            <textarea
              id="home-council-quick-ask"
              rows={3}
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
