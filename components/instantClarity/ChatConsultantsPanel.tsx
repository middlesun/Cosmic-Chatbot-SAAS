import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, MessageCircle } from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import CompanionAvatar from '../app/CompanionAvatar';
import { PREVIEW_CONVERSATIONS, PREVIEW_PUBLIC_COMPANIONS } from '../app/previewFixtures';
import {
  isConsultantCatalogEntryAllowed,
  type PublicCompanionCard,
} from '../app/chatTypes';

function formatRelativeDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return null;
  const diffMs = Date.now() - ts;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface ConsultantCardItem extends PublicCompanionCard {
  last_conversation_id?: string | null;
  last_interaction_at?: string | null;
  thread_count?: number;
}

/**
 * Reuses the existing astrologer catalog (`/api/chat/companions` or `/api/public/companions`),
 * CompanionAvatar, and `/api/chat/companions/start` to jump directly into `/app/chat`.
 * Never creates duplicate astrologer records or a separate chat engine.
 */
const ChatConsultantsPanel: React.FC = () => {
  const navigate = useNavigate();
  const { session, isPreviewMode, getAccessToken } = useAuth();
  const isAuthenticated = Boolean(session && !isPreviewMode);

  const [consultants, setConsultants] = useState<ConsultantCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingSlug, setStartingSlug] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        if (isPreviewMode) {
          const pastBySlug = new Map<string, { id: string; updatedAt: string | null }>();
          for (const conv of PREVIEW_CONVERSATIONS) {
            if (conv.pillar !== 'companion' && !conv.companion_persona_json) continue;
            const slug = (conv.companion_slug || conv.companion_persona_json?.slug || '').toLowerCase();
            if (slug && !pastBySlug.has(slug)) {
              pastBySlug.set(slug, { id: conv.id, updatedAt: conv.updated_at || null });
            }
          }
          const enriched: ConsultantCardItem[] = PREVIEW_PUBLIC_COMPANIONS
            .filter(isConsultantCatalogEntryAllowed)
            .map((card) => {
              const past = pastBySlug.get(card.slug.toLowerCase());
              return past
                ? {
                    ...card,
                    last_conversation_id: past.id,
                    last_interaction_at: past.updatedAt,
                    thread_count: 1,
                  }
                : card;
            });
          if (active) setConsultants(enriched);
          return;
        }

        if (isAuthenticated) {
          const token = await getAccessToken();
          if (!token) {
            if (active) setConsultants([]);
            return;
          }
          const res = await fetch('/api/chat/companions', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.error || 'Unable to load astrologers right now.');
          }
          const list = Array.isArray(data.companions)
            ? (data.companions as ConsultantCardItem[]).filter(
                (c) => isConsultantCatalogEntryAllowed(c) || Boolean(c.is_admin_preview)
              )
            : [];
          if (active) setConsultants(list);
          return;
        }

        // Guest discovery via existing public catalog
        const res = await fetch('/api/public/companions');
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Unable to load astrologers right now.');
        }
        const list = Array.isArray(data.companions)
          ? (data.companions as ConsultantCardItem[]).filter(isConsultantCatalogEntryAllowed)
          : [];
        if (active) setConsultants(list);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load astrologers right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isPreviewMode, getAccessToken]);

  const { previousConsultants, discoverConsultants } = useMemo(() => {
    const previous = consultants
      .filter((c) => Boolean(c.last_conversation_id))
      .sort((a, b) => {
        const ta = a.last_interaction_at ? Date.parse(a.last_interaction_at) : 0;
        const tb = b.last_interaction_at ? Date.parse(b.last_interaction_at) : 0;
        return tb - ta;
      });
    const discover = [...consultants].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    return { previousConsultants: previous, discoverConsultants: discover };
  }, [consultants]);

  const handleOpenConversation = async (card: ConsultantCardItem, resumeExisting: boolean) => {
    setError(null);

    if (resumeExisting && card.last_conversation_id) {
      navigate(`/app/chat/${encodeURIComponent(card.last_conversation_id)}`);
      return;
    }

    if (isPreviewMode) {
      navigate(`/app/chat?pillar=companion&companion=${encodeURIComponent(card.slug)}`);
      return;
    }

    if (!isAuthenticated) {
      navigate(`/app/login?redirect=${encodeURIComponent('/app/reports?tab=chat')}`);
      return;
    }

    setStartingSlug(card.slug);
    try {
      const token = await getAccessToken();
      if (!token) {
        navigate(`/app/login?redirect=${encodeURIComponent('/app/reports?tab=chat')}`);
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
          clientLocalHour: new Date().getHours(),
          pinAsTab: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.conversation?.id) {
        throw new Error(data.error || 'Could not start conversation right now.');
      }
      navigate(`/app/chat/${encodeURIComponent(data.conversation.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open conversation.');
    } finally {
      setStartingSlug(null);
    }
  };

  if (loading) {
    return (
      <section className="rounded-[24px] border border-[#3D3830]/12 bg-[#FDFBF7] px-6 py-14 text-center space-y-2.5">
        <Loader2 className="h-5 w-5 animate-spin text-[#B8965A] mx-auto" />
        <p className="text-sm text-[#5C5449]">Loading astrologers…</p>
      </section>
    );
  }

  return (
    <div className="space-y-7">
      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Continue a conversation (hidden when user has no prior history) */}
      {previousConsultants.length > 0 && (
        <section className="space-y-3" aria-label="Continue a conversation">
          <div className="space-y-0.5">
            <h2 className="font-cc-display text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#3D3830]">
              Continue a conversation
            </h2>
            <p className="text-xs text-[#8B8275]">
              Pick up where you left off with an astrologer you have consulted.
            </p>
          </div>

          <div className="space-y-2.5">
            {previousConsultants.map((card) => {
              const lastLabel = formatRelativeDate(card.last_interaction_at);
              return (
                <button
                  key={`resume-${card.slug}`}
                  type="button"
                  onClick={() => void handleOpenConversation(card, true)}
                  className="w-full rounded-[20px] border border-[#3D3830]/14 bg-[#FDFBF7] hover:bg-[#FAF7F2] p-4 flex items-center justify-between gap-3.5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CompanionAvatar
                      name={card.name}
                      avatarUrl={card.avatar_url}
                      palette={card.monogram_palette}
                      size="md"
                      shape="rounded"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[15px] font-semibold text-[#3D3830] truncate">
                        {card.name}
                      </p>
                      <p className="text-xs text-[#6E6559] truncate">
                        {card.primary_expertise || card.card_subtitle || card.tagline}
                      </p>
                      {lastLabel && (
                        <p className="text-[11px] text-[#8B8275]">Last active {lastLabel}</p>
                      )}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3D3830] shrink-0">
                    <span className="hidden sm:inline">Resume</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Discover astrologers */}
      <section className="space-y-3" aria-label="Discover astrologers">
        <div className="space-y-0.5">
          <h2 className="font-cc-display text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#3D3830]">
            Discover astrologers
          </h2>
          <p className="text-xs text-[#8B8275]">
            Choose a voice for an ongoing conversation grounded in your birth chart.
          </p>
        </div>

        {discoverConsultants.length === 0 ? (
          <div className="rounded-[22px] border border-[#3D3830]/12 bg-[#FDFBF7] px-6 py-10 text-center space-y-2">
            <MessageCircle className="h-6 w-6 text-[#8B8275] mx-auto" />
            <p className="text-sm font-medium text-[#3D3830]">No astrologers available right now</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {discoverConsultants.map((card) => {
              const isStarting = startingSlug === card.slug;
              const hasHistory = Boolean(card.last_conversation_id);
              const specs = [
                card.primary_expertise,
                ...(Array.isArray(card.secondary_expertise) ? card.secondary_expertise.slice(0, 1) : []),
              ].filter(Boolean);

              return (
                <article
                  key={card.slug}
                  className="rounded-[22px] border border-[#3D3830]/14 bg-[#FDFBF7] p-4 sm:p-5 flex flex-col gap-4 h-full"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <CompanionAvatar
                      name={card.name}
                      avatarUrl={card.avatar_url}
                      palette={card.monogram_palette}
                      size="lg"
                      shape="rounded"
                    />
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-cc-display text-[18px] font-semibold tracking-[-0.015em] text-[#3D3830] leading-tight">
                        {card.name}
                      </h3>
                      {(card.card_subtitle || card.tagline) && (
                        <p className="text-xs font-medium text-[#6B5733] leading-snug">
                          {card.card_subtitle || card.tagline}
                        </p>
                      )}
                      {specs.length > 0 && (
                        <p className="text-[11.5px] text-[#8B8275] leading-snug">
                          {specs.join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {card.short_bio && (
                    <p className="text-[13px] leading-relaxed text-[#5C5449] line-clamp-3 flex-1">
                      {card.short_bio}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isStarting}
                    onClick={() => void handleOpenConversation(card, hasHistory)}
                    className="w-full min-h-[44px] rounded-[13px] border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#EAE3D7] px-4 inline-flex items-center justify-center gap-2 text-[13px] font-semibold text-[#3D3830] transition-colors disabled:opacity-60 cursor-pointer mt-auto"
                  >
                    {isStarting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Opening chat…</span>
                      </>
                    ) : (
                      <>
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{hasHistory ? 'Continue conversation' : 'Start conversation'}</span>
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default ChatConsultantsPanel;
