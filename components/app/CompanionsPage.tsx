import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import CompanionDiscoveryControls from './CompanionDiscoveryControls';
import CompanionProfileSheet from './CompanionProfileSheet';
import ExperienceCard from './ExperienceCard';
import {
  COMPANION_LABEL_PLURAL,
  COMPANION_LABEL_SINGULAR,
  isConsultantCatalogEntryAllowed,
  matchesCompanionDiscoveryFilter,
  type CompanionDiscoveryTabId,
  type PublicCompanionCard,
} from './chatTypes';
import {
  CONSULTANTS_ONLY_MODE,
  DEFAULT_COMPANION_SPECIALIZATIONS,
} from '../../lib/companionV2Schema';
import {
  makeExperienceKey,
  searchExperienceDirectory,
  type ExperienceEntry,
} from '../../lib/experienceDirectory';

interface UnifiedFilterTagDef {
  id: string;
  label: string;
  title?: string;
  kind: 'all' | 'mood' | 'spec';
  queryTerms?: string[];
  specSlug?: string;
}

const UNIFIED_MOOD_TAGS: UnifiedFilterTagDef[] = [
  { id: 'all', label: 'All', kind: 'all' },
  {
    id: 'mood:love',
    label: 'Love & Bonds',
    kind: 'mood',
    queryTerms: ['love', 'relationship', 'marriage', 'partner', 'family', 'heart'],
  },
  {
    id: 'mood:career',
    label: 'Career & Money',
    kind: 'mood',
    queryTerms: ['career', 'work', 'job', 'money', 'wealth', 'decision', 'direction'],
  },
  {
    id: 'mood:daily',
    label: 'Daily Reflection',
    kind: 'mood',
    queryTerms: ['daily', 'everyday', 'listener', 'comfort', 'calm', 'reflection', 'perspective'],
  },
  {
    id: 'mood:deep',
    label: 'Deep Astrology',
    kind: 'mood',
    queryTerms: ['vedic', 'western', 'astrology', 'dasha', 'timing', 'transit', 'chart', 'karma'],
  },
];

const UNIFIED_FILTER_TAGS: UnifiedFilterTagDef[] = (() => {
  const seenLabels = new Set<string>(UNIFIED_MOOD_TAGS.map((t) => t.label.toLowerCase()));
  const specTags: UnifiedFilterTagDef[] = DEFAULT_COMPANION_SPECIALIZATIONS
    .filter((spec) => spec.is_active !== false && spec.group === 'spiritual_guides')
    .sort((a, b) => a.sort_order - b.sort_order || a.label.localeCompare(b.label))
    .filter((spec) => {
      const norm = spec.label.toLowerCase();
      if (seenLabels.has(norm)) return false;
      seenLabels.add(norm);
      return true;
    })
    .map((spec) => ({
      id: `spec:${spec.slug}`,
      label: spec.label,
      title: spec.description || undefined,
      kind: 'spec',
      specSlug: spec.slug,
    }));

  return [...UNIFIED_MOOD_TAGS, ...specTags];
})();

function inferCompanionTraditionLabel(card: PublicCompanionCard): string | null {
  const vedic = Boolean(card.chart_access?.vedic);
  const western = Boolean(card.chart_access?.western);
  if (vedic && !western) return 'Vedic';
  if (western && !vedic) return 'Western';
  if (vedic && western) return 'Vedic & Western';
  const text = `${card.card_subtitle || ''} ${card.primary_expertise || ''} ${(card.secondary_expertise || []).join(' ')}`.toLowerCase();
  if (text.includes('vedic') && !text.includes('western')) return 'Vedic';
  if (text.includes('western') && !text.includes('vedic')) return 'Western';
  return null;
}

const CompanionsPage: React.FC = () => {
  const { appUser, getAccessToken, isPreviewMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const navigate = useNavigate();
  const isAdmin = Boolean(appUser?.is_admin && !isPreviewMode);

  const {
    chatEntries,
    companions,
    lightConversations,
    chatBridge,
    isLoadingCatalog,
    isFavorite,
    toggleFavorite,
    recordVisit,
    queueChatLaunch,
  } = useWorkspaceDirectory();

  const [activeGroup, setActiveGroup] = useState<CompanionDiscoveryTabId>('spiritual_guides');
  const [activeUnifiedTag, setActiveUnifiedTag] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sheetCompanion, setSheetCompanion] = useState<PublicCompanionCard | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [startingSlug, setStartingSlug] = useState<string | null>(null);

  // Strictly enforce publishing status & CONSULTANTS_ONLY_MODE
  const visibleCompanions = useMemo(() => {
    return companions
      .filter((card) => {
        if (!card?.slug) return false;
        if (card.is_admin_preview && !isAdmin) return false;
        if (card.is_active === false && !isAdmin) return false;
        if (CONSULTANTS_ONLY_MODE && !card.is_admin_preview && !isConsultantCatalogEntryAllowed(card)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999) || a.name.localeCompare(b.name));
  }, [companions, isAdmin]);

  // Vedic & Western core astrologers pinned on top of the unified directory
  const coreCouncilEntries = useMemo(() => {
    const entries = chatEntries.filter((e) => Boolean(e.expertSlug));
    const rank = (entry: ExperienceEntry) => {
      if (entry.expertSlug === 'vedic_astrologer' || entry.tradition === 'vedic') return 0;
      if (entry.expertSlug === 'western_astrologer' || entry.tradition === 'western') return 1;
      return 2;
    };
    return [...entries].sort((a, b) => rank(a) - rank(b));
  }, [chatEntries]);

  // Find latest previous conversation per core expert (strict expert_slug match for tradition isolation)
  const latestConversationIdByExpert = useMemo(() => {
    const map: Record<string, string> = {};
    const source =
      chatBridge && chatBridge.conversations.length > 0
        ? chatBridge.conversations
        : lightConversations;
    const sorted = [...source].sort((a, b) => {
      const ta = new Date(a.updated_at || 0).getTime();
      const tb = new Date(b.updated_at || 0).getTime();
      return tb - ta;
    });
    for (const conv of sorted) {
      if (conv.pillar === 'clarity') continue;
      const slug = conv.expert_slug;
      if (slug && !map[slug]) {
        map[slug] = conv.id;
      }
    }
    return map;
  }, [chatBridge, lightConversations]);

  // Combined alias-aware search + unified deduplicated tag filter
  const filteredCompanions = useMemo(() => {
    const q = searchQuery.trim();
    const aliasMatchedSlugs = q
      ? new Set(
          searchExperienceDirectory(chatEntries, q, 'chat').chatMatches.map((e) => e.slug.toLowerCase())
        )
      : null;

    const tagDef = UNIFIED_FILTER_TAGS.find((t) => t.id === activeUnifiedTag);

    return visibleCompanions.filter((card) => {
      if (!CONSULTANTS_ONLY_MODE) {
        if (
          !matchesCompanionDiscoveryFilter(card, {
            groupTab: activeGroup,
            specializationSlug: tagDef?.kind === 'spec' ? tagDef.specSlug || null : null,
            searchQuery: '',
          })
        ) {
          return false;
        }
      } else if (tagDef?.kind === 'spec' && tagDef.specSlug) {
        if (
          !matchesCompanionDiscoveryFilter(card, {
            groupTab: 'spiritual_guides',
            specializationSlug: tagDef.specSlug,
            searchQuery: '',
          })
        ) {
          return false;
        }
      }

      if (tagDef?.kind === 'mood' && tagDef.queryTerms && tagDef.queryTerms.length > 0) {
        const haystack = [
          card.name,
          card.card_subtitle || '',
          card.tagline,
          card.short_bio,
          card.primary_expertise,
          ...(card.secondary_expertise || []),
          ...(card.discoverable_tags || []),
          ...(card.situation_tags || []),
          ...(card.specialization_slugs || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!tagDef.queryTerms.some((term) => haystack.includes(term))) {
          return false;
        }
      }

      if (q) {
        if (aliasMatchedSlugs?.has(card.slug.toLowerCase())) return true;
        return matchesCompanionDiscoveryFilter(card, {
          groupTab: CONSULTANTS_ONLY_MODE ? 'all' : activeGroup,
          searchQuery: q,
        });
      }

      return true;
    });
  }, [visibleCompanions, chatEntries, searchQuery, activeGroup, activeUnifiedTag]);

  const handleContinueCoreExpert = (entry: ExperienceEntry, conversationId: string) => {
    recordVisit(entry, conversationId);
    navigate(`/app/chat/${encodeURIComponent(conversationId)}`);
  };

  const handleStartNewCoreExpert = (entry: ExperienceEntry) => {
    recordVisit(entry);
    queueChatLaunch({
      kind: 'expert',
      expertSlug: entry.expertSlug,
      profileId: activeProfileCtx?.activeProfileId || null,
    });
    const sep = entry.destination.includes('?') ? '&' : '?';
    navigate(`${entry.destination}${sep}new=1`);
  };

  const handleStartPresetCompanion = async (
    card: PublicCompanionCard,
    options?: { forceNew?: boolean }
  ) => {
    setErrorMsg(null);
    const matchingEntry = chatEntries.find(
      (e) => e.id === makeExperienceKey('chat', card.slug)
    );
    if (matchingEntry) {
      recordVisit(matchingEntry, card.last_conversation_id || null);
    }

    if (!options?.forceNew && card.last_conversation_id) {
      navigate(`/app/chat/${encodeURIComponent(card.last_conversation_id)}`);
      return;
    }

    if (isPreviewMode) {
      navigate(
        `/app/chat?pillar=companion&companion=${encodeURIComponent(card.slug)}${
          options?.forceNew ? '&new=1' : ''
        }`
      );
      return;
    }

    setStartingSlug(card.slug);
    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg(`Please sign in to start chatting with a ${COMPANION_LABEL_SINGULAR.toLowerCase()}.`);
        return;
      }

      const res = await fetch('/api/chat/companions/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          companionSlug: card.slug,
          forceNew: options?.forceNew,
          clientLocalHour: new Date().getHours(),
          pinAsTab: true,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.conversation?.id) {
        setErrorMsg(
          data.error ||
            `Could not open ${COMPANION_LABEL_SINGULAR.toLowerCase()} conversation right now.`
        );
        return;
      }

      navigate(`/app/chat/${encodeURIComponent(data.conversation.id)}`);
    } catch {
      setErrorMsg(`Could not reach the server to open this ${COMPANION_LABEL_SINGULAR.toLowerCase()}.`);
    } finally {
      setStartingSlug(null);
    }
  };

  const handleToggleCardFavorite = (e: React.MouseEvent, card: PublicCompanionCard) => {
    e.stopPropagation();
    const existing = chatEntries.find((en) => en.id === makeExperienceKey('chat', card.slug));
    if (existing) {
      toggleFavorite(existing);
      return;
    }
    toggleFavorite({
      id: makeExperienceKey('chat', card.slug),
      slug: card.slug,
      type: 'chat',
      title: card.name,
      subtitle: card.card_subtitle || card.tagline,
      category: 'guides_companions',
      categoryLabel: COMPANION_LABEL_SINGULAR,
      tags: [],
      aliases: [],
      avatarUrl: card.avatar_url,
      monogramPalette: card.monogram_palette,
      destination: `/app/chat?companion=${encodeURIComponent(card.slug)}`,
      publishStatus: card.is_admin_preview ? 'admin_preview' : 'published',
      featured: false,
      companionCard: card,
    });
  };

  const hasFilters = Boolean(searchQuery.trim() || activeUnifiedTag !== 'all');

  return (
    <div className="space-y-5 sm:space-y-6 pb-8 min-w-0">
      {/* Clean Minimal Masthead */}
      <header className="border-b border-[rgba(61,56,48,0.10)] pb-4 sm:pb-5">
        <h1 className="font-sans text-2xl sm:text-3xl lg:text-[34px] font-bold text-[#2D2923] tracking-[-0.028em] leading-[1.12]">
          Guides &amp; Astrologers
        </h1>
      </header>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-[rgba(122,62,54,0.28)] bg-[#FBF3F1] px-4 py-3 text-xs font-medium text-[#7A3E36] flex items-center justify-between gap-3"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="underline underline-offset-2 font-semibold cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Unified Search + Single Deduplicated Tag Toolbar */}
      <section className="rounded-[20px] border border-[rgba(61,56,48,0.10)] bg-[#F3EFE7] px-3.5 py-3 sm:px-4 sm:py-3.5">
        <CompanionDiscoveryControls
          cards={visibleCompanions}
          activeGroup={activeGroup}
          onChangeGroup={setActiveGroup}
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          unifiedTags={UNIFIED_FILTER_TAGS.map((t) => ({
            id: t.id,
            label: t.label,
            title: t.title,
          }))}
          activeUnifiedTag={activeUnifiedTag}
          onChangeUnifiedTag={setActiveUnifiedTag}
          singleRowFiltersOnMobile
        />
      </section>

      {/* Unified Directory Grid — Vedic & Western always pinned on top */}
      <section className="space-y-4">
        {isLoadingCatalog && visibleCompanions.length === 0 && coreCouncilEntries.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-56 rounded-[22px] border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] animate-pulse p-6 space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-[#EFEAE0]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-3 w-20 rounded bg-[#EFEAE0]" />
                    <div className="h-5 w-32 rounded bg-[#E6DFD2]" />
                  </div>
                </div>
                <div className="h-3 w-full rounded bg-[#EFEAE0]" />
                <div className="h-3 w-4/5 rounded bg-[#EFEAE0]" />
              </div>
            ))}
          </div>
        ) : (
          <div
            key={`${activeGroup}:${activeUnifiedTag}:${searchQuery.trim()}`}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {/* Vedic & Western main cards always pinned at the top of the directory */}
            {coreCouncilEntries.map((entry, idx) => {
              const previousConvId = entry.expertSlug
                ? latestConversationIdByExpert[entry.expertSlug] || null
                : null;
              return (
                <div
                  key={entry.id}
                  className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                  style={{ animationDelay: `${Math.min(idx * 42, 420)}ms` }}
                >
                  <ExperienceCard
                    variant="chat"
                    title={entry.title}
                    subtitle={entry.subtitle}
                    traditionLabel={
                      entry.tradition === 'vedic'
                        ? 'Vedic Sidereal'
                        : entry.tradition === 'western'
                        ? 'Western Tropical'
                        : null
                    }
                    monogramPalette={entry.monogramPalette}
                    avatarUrl={entry.avatarUrl}
                    actionLabel={previousConvId ? 'Continue Chat' : 'New Chat'}
                    onOpen={() => {
                      if (previousConvId) {
                        handleContinueCoreExpert(entry, previousConvId);
                      } else {
                        handleStartNewCoreExpert(entry);
                      }
                    }}
                    secondaryActionLabel={previousConvId ? 'New Chat' : undefined}
                    onSecondaryAction={
                      previousConvId ? () => handleStartNewCoreExpert(entry) : undefined
                    }
                    isFavorite={isFavorite(entry.id)}
                    onToggleFavorite={(e) => {
                      e.stopPropagation();
                      toggleFavorite(entry);
                    }}
                  />
                </div>
              );
            })}

            {filteredCompanions.map((card, idx) => {
              const key = makeExperienceKey('chat', card.slug);
              const traditionLabel = inferCompanionTraditionLabel(card);
              const feelCue = card.how_conversations_feel
                ? card.how_conversations_feel.slice(0, 125) +
                  (card.how_conversations_feel.length > 125 ? '…' : '')
                : null;
              return (
                <div
                  key={`${activeGroup}:${activeUnifiedTag}:${card.id || card.slug}`}
                  className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                  style={{
                    animationDelay: `${Math.min((coreCouncilEntries.length + idx) * 42, 420)}ms`,
                  }}
                >
                  <ExperienceCard
                    variant="chat"
                    title={card.name}
                    subtitle={card.tagline || card.short_bio}
                    feelCue={feelCue}
                    eyebrow={card.card_subtitle || card.primary_expertise}
                    traditionLabel={traditionLabel}
                    isDraftPreview={Boolean(card.is_admin_preview && isAdmin)}
                    avatarUrl={card.avatar_url}
                    monogramPalette={card.monogram_palette}
                    actionLabel={
                      startingSlug === card.slug
                        ? 'Opening…'
                        : card.last_conversation_id
                        ? 'Continue'
                        : 'Start chat'
                    }
                    isFavorite={isFavorite(key)}
                    onToggleFavorite={(e) => handleToggleCardFavorite(e, card)}
                    onOpen={() => void handleStartPresetCompanion(card)}
                    onPreview={() => setSheetCompanion(card)}
                    previewLabel="Profile"
                  />
                </div>
              );
            })}
          </div>
        )}

        {hasFilters && filteredCompanions.length === 0 && !isLoadingCatalog && (
          <div className="rounded-[20px] border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] px-5 py-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#5C5449]">
              No additional guides matched your current filter. Try clearing the search or choosing All.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveUnifiedTag('all');
              }}
              className="cc-obsidian-btn min-h-[34px] rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      <CompanionProfileSheet
        companion={sheetCompanion}
        isOpen={Boolean(sheetCompanion)}
        onClose={() => setSheetCompanion(null)}
        onStartChat={(companion, options) => {
          setSheetCompanion(null);
          void handleStartPresetCompanion(companion, options);
        }}
      />
    </div>
  );
};

export default CompanionsPage;
