import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Info, MessageCircle, Sparkles } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import CompanionDiscoveryControls from './CompanionDiscoveryControls';
import CompanionProfileSheet from './CompanionProfileSheet';
import CompanionAvatar from './CompanionAvatar';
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
} from '../../lib/companionV2Schema';
import {
  makeExperienceKey,
  searchExperienceDirectory,
  type ExperienceEntry,
} from '../../lib/experienceDirectory';
import { getSupabaseImageUrl } from '../../lib/supabaseAssets';

const CHAT_HERO_WASH = getSupabaseImageUrl('dash_v7_chat_1797505027390.jpg');

interface MoodChipDef {
  id: string;
  label: string;
  queryTerms: string[];
}

const CHAT_MOOD_CHIPS: MoodChipDef[] = [
  { id: 'all', label: 'All Voices', queryTerms: [] },
  {
    id: 'love',
    label: 'Love & Bonds',
    queryTerms: ['love', 'relationship', 'marriage', 'partner', 'family', 'heart'],
  },
  {
    id: 'career',
    label: 'Career & Money',
    queryTerms: ['career', 'work', 'job', 'money', 'wealth', 'decision', 'direction'],
  },
  {
    id: 'daily',
    label: 'Daily Reflection',
    queryTerms: ['daily', 'everyday', 'listener', 'comfort', 'calm', 'reflection', 'perspective'],
  },
  {
    id: 'deep',
    label: 'Deep Astrology',
    queryTerms: ['vedic', 'western', 'astrology', 'dasha', 'timing', 'transit', 'chart', 'karma'],
  },
  {
    id: 'divination',
    label: 'Tarot & Divination',
    queryTerms: ['tarot', 'numerology', 'oracle', 'card', 'divination', 'intuition'],
  },
];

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
    isLoadingCatalog,
    isFavorite,
    toggleFavorite,
    recordVisit,
    queueChatLaunch,
  } = useWorkspaceDirectory();

  const [activeGroup, setActiveGroup] = useState<CompanionDiscoveryTabId>('spiritual_guides');
  const [activeSpecialization, setActiveSpecialization] = useState<string | null>(null);
  const [activeMood, setActiveMood] = useState<string>('all');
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

  const coreCouncilEntries = useMemo(
    () => chatEntries.filter((e) => Boolean(e.expertSlug)),
    [chatEntries]
  );

  // Spotlight hero picks the top featured published consultant (never a draft preview)
  const spotlightCard = useMemo(() => {
    const published = visibleCompanions.filter((c) => !c.is_admin_preview);
    if (published.length === 0) return null;
    return published.find((c) => c.sort_order === 0) || published[0];
  }, [visibleCompanions]);

  const spotlightEntry = useMemo<ExperienceEntry | null>(() => {
    if (!spotlightCard) return null;
    return (
      chatEntries.find((e) => e.id === makeExperienceKey('chat', spotlightCard.slug)) || {
        id: makeExperienceKey('chat', spotlightCard.slug),
        slug: spotlightCard.slug,
        type: 'chat',
        title: spotlightCard.name,
        subtitle: spotlightCard.card_subtitle || spotlightCard.tagline,
        category: 'guides_companions',
        categoryLabel: COMPANION_LABEL_SINGULAR,
        tags: [],
        aliases: [],
        avatarUrl: spotlightCard.avatar_url,
        monogramPalette: spotlightCard.monogram_palette,
        destination: `/app/chat?companion=${encodeURIComponent(spotlightCard.slug)}`,
        publishStatus: 'published',
        featured: true,
        companionCard: spotlightCard,
      }
    );
  }, [spotlightCard, chatEntries]);

  // Combined alias-aware search + mood + specialization filter
  const filteredCompanions = useMemo(() => {
    const q = searchQuery.trim();
    const aliasMatchedSlugs = q
      ? new Set(
          searchExperienceDirectory(chatEntries, q, 'chat').chatMatches.map((e) => e.slug.toLowerCase())
        )
      : null;

    const moodDef = CHAT_MOOD_CHIPS.find((m) => m.id === activeMood);

    return visibleCompanions.filter((card) => {
      if (!CONSULTANTS_ONLY_MODE) {
        if (
          !matchesCompanionDiscoveryFilter(card, {
            groupTab: activeGroup,
            specializationSlug: activeSpecialization,
            searchQuery: '',
          })
        ) {
          return false;
        }
      } else if (activeSpecialization) {
        if (
          !matchesCompanionDiscoveryFilter(card, {
            groupTab: 'spiritual_guides',
            specializationSlug: activeSpecialization,
            searchQuery: '',
          })
        ) {
          return false;
        }
      }

      if (moodDef && moodDef.queryTerms.length > 0) {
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
        if (!moodDef.queryTerms.some((term) => haystack.includes(term))) {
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
  }, [visibleCompanions, chatEntries, searchQuery, activeGroup, activeSpecialization, activeMood]);

  const handleStartCoreExpert = (entry: ExperienceEntry) => {
    recordVisit(entry);
    queueChatLaunch({
      kind: 'expert',
      expertSlug: entry.expertSlug,
      profileId: activeProfileCtx?.activeProfileId || null,
    });
    navigate(entry.destination);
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

  const showSpotlight = Boolean(
    spotlightCard &&
      spotlightEntry &&
      !searchQuery.trim() &&
      activeMood === 'all' &&
      !activeSpecialization
  );

  const hasFilters = Boolean(searchQuery.trim() || activeMood !== 'all' || activeSpecialization);

  return (
    <div className="space-y-6 sm:space-y-9 pb-8 min-w-0">
      {/* Editorial Magazine Masthead */}
      <header className="border-b border-[rgba(61,56,48,0.10)] pb-5 sm:pb-7 space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
          Explore Chat · The Observatory Council
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-sans text-2xl sm:text-3xl lg:text-[38px] font-bold text-[#2D2923] tracking-[-0.028em] leading-[1.1]">
              Choose a voice for the question on your mind
            </h1>
            <p className="text-sm text-[#5C5449] leading-relaxed">
              Thoughtful conversations grounded in distinct traditions and styles. Each {COMPANION_LABEL_SINGULAR.toLowerCase()} is AI software designed for reflection and perspective—without human lived experience.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 text-xs font-medium text-[#6E665B]">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#B8965A]" aria-hidden="true" />
            <span>{visibleCompanions.length + coreCouncilEntries.length} voices available</span>
          </div>
        </div>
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

      {/* Editorial Spotlight Hero */}
      {showSpotlight && spotlightCard && spotlightEntry && (
        <section
          aria-label="Featured conversation voice"
          className="relative overflow-hidden rounded-[26px] border border-[rgba(61,56,48,0.12)] bg-[#F7F1E5] p-5 sm:p-8 lg:p-9 shadow-[0_14px_34px_-18px_rgba(61,56,48,0.22)]"
        >
          {/* Subtle migrated artwork wash */}
          <img
            src={CHAT_HERO_WASH}
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover opacity-[0.12]"
            loading="lazy"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl opacity-[0.55]"
            style={{ backgroundColor: spotlightCard.monogram_palette?.bg || '#EAE0CB' }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-5 sm:gap-7 items-center">
            <div className="flex items-start justify-between gap-3 lg:block">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="rounded-full p-1 inline-flex shrink-0"
                  style={{
                    boxShadow: `0 0 0 1px ${(spotlightCard.monogram_palette?.ring || '#B8965A')}55, 0 10px 26px -10px rgba(61,56,48,0.26)`,
                    backgroundColor: '#FAF7F2',
                  }}
                >
                  <CompanionAvatar
                    name={spotlightCard.name}
                    avatarUrl={spotlightCard.avatar_url}
                    palette={spotlightCard.monogram_palette}
                    size="xl"
                    shape="circle"
                  />
                </div>
                <div className="lg:hidden min-w-0 space-y-0.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8B7355]">
                    Featured Voice
                  </p>
                  <h2 className="font-sans text-xl font-bold text-[#2D2923] leading-tight tracking-[-0.02em]">
                    {spotlightCard.name}
                  </h2>
                  <p className="text-xs text-[#6E665B]">
                    {spotlightCard.card_subtitle || spotlightCard.primary_expertise}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => handleToggleCardFavorite(e, spotlightCard)}
                aria-pressed={isFavorite(spotlightEntry.id)}
                aria-label={
                  isFavorite(spotlightEntry.id)
                    ? `Remove ${spotlightCard.name} from favourites`
                    : `Pin ${spotlightCard.name} to favourites`
                }
                className={`lg:hidden shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  isFavorite(spotlightEntry.id)
                    ? 'border-[rgba(194,109,92,0.45)] bg-[rgba(194,109,92,0.12)] text-[#B85A47]'
                    : 'border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] text-[#6E665B] hover:text-[#B85A47]'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite(spotlightEntry.id) ? 'fill-current' : ''}`}
                />
              </button>
            </div>

            <div className="space-y-4 min-w-0">
              <div className="hidden lg:flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#8B7355]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Featured Voice</span>
                  </p>
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <h2 className="font-sans text-2xl sm:text-[26px] font-bold text-[#2D2923] tracking-[-0.025em]">
                      {spotlightCard.name}
                    </h2>
                    <span className="text-xs font-medium text-[#6E665B]">
                      {spotlightCard.card_subtitle || spotlightCard.primary_expertise}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleToggleCardFavorite(e, spotlightCard)}
                  aria-pressed={isFavorite(spotlightEntry.id)}
                  aria-label={
                    isFavorite(spotlightEntry.id)
                      ? `Remove ${spotlightCard.name} from favourites`
                      : `Pin ${spotlightCard.name} to favourites`
                  }
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                    isFavorite(spotlightEntry.id)
                      ? 'border-[rgba(194,109,92,0.45)] bg-[rgba(194,109,92,0.12)] text-[#B85A47]'
                      : 'border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] text-[#6E665B] hover:text-[#B85A47]'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isFavorite(spotlightEntry.id) ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              <blockquote className="font-sans text-[16px] sm:text-[18px] font-medium text-[#2D2923] leading-snug max-w-2xl">
                &ldquo;{spotlightCard.tagline}&rdquo;
              </blockquote>

              {spotlightCard.how_conversations_feel && (
                <p className="text-[13px] text-[#5C5449] leading-relaxed max-w-2xl">
                  {spotlightCard.how_conversations_feel}
                </p>
              )}

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 pt-1 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={startingSlug === spotlightCard.slug}
                  onClick={() => void handleStartPresetCompanion(spotlightCard)}
                  className="cc-obsidian-btn min-h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full disabled:opacity-60 px-2.5 sm:px-5 py-2 text-[11.5px] sm:text-xs font-semibold whitespace-nowrap transition-all active:translate-y-[0.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <MessageCircle className="hidden sm:block h-3.5 w-3.5 shrink-0" />
                  <span>
                    {spotlightCard.last_conversation_id
                      ? `Continue with ${spotlightCard.name}`
                      : `Chat with ${spotlightCard.name}`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheetCompanion(spotlightCard)}
                  className="cc-utility-pill min-h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full text-[#3D3830] px-2.5 sm:px-4 py-2 text-[11.5px] sm:text-xs font-semibold whitespace-nowrap transition-all active:translate-y-[0.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                >
                  <Info className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                  <span>About {spotlightCard.name}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Core Council Astrologers Shelf (strict Vedic vs Western isolation) */}
      {!hasFilters && coreCouncilEntries.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
              Core Astrologers
            </h2>
            <span className="text-xs text-[#6E665B]">Separate classical traditions</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coreCouncilEntries.map((entry, idx) => (
              <div
                key={entry.id}
                className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                style={{ animationDelay: `${Math.min(idx * 42, 420)}ms` }}
              >
                <ExperienceCard
                  variant="chat"
                  title={entry.title}
                  subtitle={entry.subtitle}
                  traditionLabel={entry.tradition === 'vedic' ? 'Vedic Sidereal' : entry.tradition === 'western' ? 'Western Tropical' : null}
                  monogramPalette={entry.monogramPalette}
                  avatarUrl={entry.avatarUrl}
                  actionLabel="Open consultation"
                  isFavorite={isFavorite(entry.id)}
                  onToggleFavorite={(e) => {
                    e.stopPropagation();
                    toggleFavorite(entry);
                  }}
                  onOpen={() => handleStartCoreExpert(entry)}
                  compact
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Shared Discovery Filter Bar (mood chips + alias-aware search + specialization taxonomy) */}
      <section className="rounded-[22px] border border-[rgba(61,56,48,0.10)] bg-[#F3EFE7] p-4 sm:p-5">
        <CompanionDiscoveryControls
          cards={visibleCompanions}
          activeGroup={activeGroup}
          onChangeGroup={setActiveGroup}
          activeSpecialization={activeSpecialization}
          onChangeSpecialization={setActiveSpecialization}
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          moodChips={CHAT_MOOD_CHIPS.map((c) => ({ id: c.id, label: c.label }))}
          activeMood={activeMood}
          onChangeMood={setActiveMood}
          singleRowFiltersOnMobile
        />
      </section>

      {/* Editorial Portrait / Orb Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
            {hasFilters ? `Matching ${COMPANION_LABEL_PLURAL}` : `All ${COMPANION_LABEL_PLURAL}`}
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#6E665B]">
            {filteredCompanions.length}
          </span>
        </div>

        {isLoadingCatalog && visibleCompanions.length === 0 ? (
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
        ) : filteredCompanions.length === 0 ? (
          <div className="rounded-[24px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] px-6 py-12 text-center space-y-3">
            <h3 className="font-sans text-lg font-bold text-[#2D2923] tracking-[-0.02em]">
              No matching voices found
            </h3>
            <p className="text-xs sm:text-sm text-[#5C5449] max-w-md mx-auto leading-relaxed">
              Try a broader topic like &ldquo;love&rdquo;, &ldquo;career&rdquo;, or &ldquo;reflection&rdquo;, or clear your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveMood('all');
                setActiveSpecialization(null);
              }}
              className="cc-obsidian-btn min-h-[38px] rounded-full px-5 py-2 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div
            key={`${activeGroup}:${activeMood}:${activeSpecialization || 'all'}:${searchQuery.trim()}`}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {filteredCompanions.map((card, idx) => {
              const key = makeExperienceKey('chat', card.slug);
              const traditionLabel = inferCompanionTraditionLabel(card);
              const feelCue = card.how_conversations_feel
                ? card.how_conversations_feel.slice(0, 125) +
                  (card.how_conversations_feel.length > 125 ? '…' : '')
                : null;
              return (
                <div
                  key={`${activeGroup}:${activeMood}:${activeSpecialization || 'all'}:${card.id || card.slug}`}
                  className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                  style={{ animationDelay: `${Math.min(idx * 42, 420)}ms` }}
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
