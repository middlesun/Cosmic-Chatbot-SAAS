import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Sparkles, Users, X } from 'lucide-react';
import AstrologerAvatar, {
  getCouncilTraditionBadge,
  resolveCouncilExpertAvatarUrl,
} from './AstrologerAvatar';
import {
  COMPANION_LABEL_SINGULAR,
  isConsultantCatalogEntryAllowed,
  normalizeCouncilSlug,
  type ActiveChatTab,
  type ChatCatalog,
  type PublicCompanionCard,
} from './chatTypes';

export interface AskAnotherTarget {
  kind: 'council' | 'companion';
  slug: string;
  displayName: string;
  traditionBadge: string;
  avatarUrl: string | null;
  subtitle?: string;
  existingTabId?: string;
  companionCard?: PublicCompanionCard;
  astrologyMode?: 'vedic' | 'western';
}

interface AskAnotherAstrologerModalProps {
  isOpen: boolean;
  initialQuestion: string;
  currentPillar: 'council' | 'companion' | 'clarity';
  currentExpertSlug?: string | null;
  currentCompanionSlug?: string | null;
  activeTabs: ActiveChatTab[];
  catalog: ChatCatalog | null;
  companionCatalog: PublicCompanionCard[];
  profileLabel: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (payload: { target: AskAnotherTarget; questionText: string }) => void;
}

function inferCouncilAstrologyMode(slug: string): 'vedic' | 'western' {
  const norm = normalizeCouncilSlug(slug);
  if (
    norm === 'western_astrologer' ||
    norm === 'modern_astrologer' ||
    norm === 'hellenistic_astrologer'
  ) {
    return 'western';
  }
  return 'vedic';
}

const AskAnotherAstrologerModal: React.FC<AskAnotherAstrologerModalProps> = ({
  isOpen,
  initialQuestion,
  currentPillar,
  currentExpertSlug,
  currentCompanionSlug,
  activeTabs,
  catalog,
  companionCatalog,
  profileLabel,
  isSubmitting = false,
  onClose,
  onConfirm,
}) => {
  const [questionText, setQuestionText] = useState(initialQuestion);
  const [selectedKey, setSelectedKey] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setQuestionText(initialQuestion);
      setSelectedKey('');
    }
  }, [isOpen, initialQuestion]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

  const currentNormCouncil =
    currentPillar === 'council' ? normalizeCouncilSlug(currentExpertSlug) : '';
  const currentNormCompanion =
    currentPillar === 'companion' ? (currentCompanionSlug || '').trim().toLowerCase() : '';

  const { yourAstrologers, exploreOthers } = useMemo(() => {
    const yourList: AskAnotherTarget[] = [];
    const seenKeys = new Set<string>();

    // Exclude the exact current astrologer from both sections
    if (currentPillar === 'council' && currentNormCouncil) {
      seenKeys.add(`council:${currentNormCouncil}`);
    } else if (currentPillar === 'companion' && currentNormCompanion) {
      seenKeys.add(`companion:${currentNormCompanion}`);
    }

    // 1. Active tabs ("Your astrologers")
    for (const tab of activeTabs) {
      if (tab.pillar === 'council') {
        const slug = normalizeCouncilSlug(tab.expertSlug || 'vedic_astrologer');
        const key = `council:${slug}`;
        if (seenKeys.has(key)) continue;
        const meta = catalog?.experts?.find((e) => normalizeCouncilSlug(e.slug) === slug);
        yourList.push({
          kind: 'council',
          slug,
          displayName: meta?.displayName || tab.label || 'Astrologer',
          traditionBadge: getCouncilTraditionBadge(slug),
          avatarUrl: resolveCouncilExpertAvatarUrl(slug, catalog),
          subtitle: meta?.subtitle,
          existingTabId: tab.tabId,
          astrologyMode: inferCouncilAstrologyMode(slug),
        });
        seenKeys.add(key);
      } else if (tab.pillar === 'companion' && tab.companionSlug) {
        const normSlug = tab.companionSlug.trim().toLowerCase();
        const key = `companion:${normSlug}`;
        if (seenKeys.has(key)) continue;
        const card = companionCatalog.find(
          (c) => (c.slug || '').trim().toLowerCase() === normSlug
        );
        if (card && !isConsultantCatalogEntryAllowed(card)) continue;
        yourList.push({
          kind: 'companion',
          slug: card?.slug || tab.companionSlug,
          displayName: card?.name || tab.companionPersona?.name || tab.label,
          traditionBadge: COMPANION_LABEL_SINGULAR,
          avatarUrl: card?.avatar_url ?? tab.companionPersona?.avatar_url ?? null,
          subtitle: card?.primary_expertise || card?.tagline,
          existingTabId: tab.tabId,
          companionCard: card,
        });
        seenKeys.add(key);
      }
    }

    // 2. Other active Council astrologers + eligible published Consultants
    const exploreList: AskAnotherTarget[] = [];
    for (const exp of catalog?.experts || []) {
      const slug = normalizeCouncilSlug(exp.slug);
      if (slug === 'learn_astrology') continue;
      const key = `council:${slug}`;
      if (seenKeys.has(key)) continue;
      exploreList.push({
        kind: 'council',
        slug,
        displayName: exp.displayName,
        traditionBadge: getCouncilTraditionBadge(slug),
        avatarUrl: exp.avatar_url ?? null,
        subtitle: exp.subtitle,
        astrologyMode: inferCouncilAstrologyMode(slug),
      });
      seenKeys.add(key);
    }

    for (const card of companionCatalog) {
      if (!isConsultantCatalogEntryAllowed(card)) continue;
      const normSlug = (card.slug || '').trim().toLowerCase();
      if (!normSlug) continue;
      const key = `companion:${normSlug}`;
      if (seenKeys.has(key)) continue;
      exploreList.push({
        kind: 'companion',
        slug: card.slug,
        displayName: card.name,
        traditionBadge: COMPANION_LABEL_SINGULAR,
        avatarUrl: card.avatar_url ?? null,
        subtitle: card.primary_expertise || card.tagline,
        companionCard: card,
      });
      seenKeys.add(key);
    }

    return { yourAstrologers: yourList, exploreOthers: exploreList };
  }, [
    activeTabs,
    catalog,
    companionCatalog,
    currentPillar,
    currentNormCouncil,
    currentNormCompanion,
  ]);

  const allTargets = useMemo(
    () => [...yourAstrologers, ...exploreOthers],
    [yourAstrologers, exploreOthers]
  );

  const selectedTarget = useMemo(
    () => allTargets.find((t) => `${t.kind}:${t.slug}` === selectedKey) || null,
    [allTargets, selectedKey]
  );

  if (!isOpen) return null;

  const canSubmit = Boolean(selectedTarget && questionText.trim().length > 0 && !isSubmitting);

  const renderTargetRow = (target: AskAnotherTarget) => {
    const key = `${target.kind}:${target.slug}`;
    const isSelected = selectedKey === key;
    return (
      <button
        key={key}
        type="button"
        onClick={() => setSelectedKey(key)}
        className={`w-full flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
          isSelected
            ? 'border-[#B8965A] bg-[#F1ECE3] shadow-[0_1px_3px_rgba(61,56,48,0.06)]'
            : 'border-[#3D3830]/10 bg-[#FDFBF7] hover:bg-[#F1ECE3]/60 hover:border-[#3D3830]/20'
        }`}
      >
        <AstrologerAvatar
          name={target.displayName}
          slug={target.kind === 'council' ? target.slug : undefined}
          avatarUrl={target.avatarUrl}
          palette={target.companionCard?.monogram_palette ?? null}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium text-[#3D3830] truncate">
              {target.displayName}
            </span>
            <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8B7355] border border-[#B8965A]/30 bg-[#FAF7F2] px-1.5 py-0.5 rounded-md">
              {target.traditionBadge}
            </span>
          </div>
          {target.subtitle && (
            <p className="text-[11px] text-[#8B8275] truncate mt-0.5">
              {target.subtitle}
            </p>
          )}
        </div>
        <span
          className={`h-4 w-4 rounded-full border shrink-0 flex items-center justify-center transition-colors ${
            isSelected
              ? 'border-[#4A453D] bg-[#4A453D]'
              : 'border-[#3D3830]/25 bg-transparent'
          }`}
        >
          {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-[#FAF7F2]" />}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3D3830]/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-another-title"
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#3D3830]/10 bg-[#FDFBF7]">
          <div className="min-w-0">
            <h2
              id="ask-another-title"
              className="font-cc-display text-lg font-medium text-[#3D3830]"
            >
              Ask another astrologer
            </h2>
            <p className="text-xs text-[#8B8275] mt-0.5">
              Starts a fresh, independent thread for <span className="text-[#5C5449] font-medium">{profileLabel}</span> with no prior context carried over.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl text-[#8B8275] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-5">
          {/* Question Preview */}
          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8B8275]">
              Question to send
            </span>
            <textarea
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Refine your question before sending..."
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2.5 text-sm text-[#3D3830] placeholder:text-[#8B8275]/70 focus:border-[#B8965A] focus:outline-none resize-none"
            />
          </label>

          {/* Section 1: Your astrologers */}
          {yourAstrologers.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#8B8275]">
                <Users className="h-3.5 w-3.5 text-[#B8965A]" />
                <span>Your astrologers</span>
              </div>
              <div className="space-y-2">{yourAstrologers.map(renderTargetRow)}</div>
            </section>
          )}

          {/* Section 2: Explore other astrologers */}
          {exploreOthers.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#8B8275]">
                <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
                <span>Explore other astrologers</span>
              </div>
              <div className="space-y-2">{exploreOthers.map(renderTargetRow)}</div>
            </section>
          )}

          {allTargets.length === 0 && (
            <p className="text-xs text-[#8B8275] text-center py-6">
              No other astrologers are currently available.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#3D3830]/10 bg-[#FDFBF7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[11px] text-[#8B8275] leading-snug">
            Uses your standard consultation credits on a new thread.
          </p>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => {
                if (!selectedTarget || !questionText.trim()) return;
                onConfirm({
                  target: selectedTarget,
                  questionText: questionText.trim(),
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <span>
                {isSubmitting
                  ? 'Starting…'
                  : selectedTarget
                  ? `Ask ${selectedTarget.displayName}`
                  : 'Ask astrologer'}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AskAnotherAstrologerModal;
