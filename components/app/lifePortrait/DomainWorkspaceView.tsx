import React from 'react';
import { ArrowRight, BookOpen, Compass, Loader2, Lock, RotateCw, Sparkles } from 'lucide-react';
import type {
  LifePortraitCardSummary,
  LifePortraitDomainBlueprint,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
} from '../../../lib/lifePortraitTypes';
import LifePortraitIllustration from './LifePortraitIllustration';

interface DomainWorkspaceViewProps {
  domains: LifePortraitDomainBlueprint[];
  activeDomainKey: LifePortraitDomainKey;
  domainStates?: Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState> | null;
  onSelectDomain: (key: LifePortraitDomainKey) => void;
  onOpenCard: (card: LifePortraitCardSummary) => void;
  onRequestUnlockPreview: (domain: LifePortraitDomainBlueprint) => void;
  onRetryDomain?: (domainKey: LifePortraitDomainKey) => void;
  onSwitchToReportMode: (domainKey: LifePortraitDomainKey) => void;
  retryingDomainKey?: LifePortraitDomainKey | null;
}

const DiscoveryCardItem: React.FC<{
  card: LifePortraitCardSummary;
  onOpenCard: (card: LifePortraitCardSummary) => void;
  onRequestUnlockPreview: () => void;
  onRetryDomain?: () => void;
}> = ({ card, onOpenCard, onRequestUnlockPreview, onRetryDomain }) => {
  const canReadFull = card.isUnlocked && card.hasArticle;
  const isComposing =
    card.isUnlocked &&
    !card.hasArticle &&
    (card.generationStatus === 'pending' || card.generationStatus === 'generating');
  const isFailed = card.isUnlocked && !card.hasArticle && card.generationStatus === 'failed';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden transition-colors hover:border-[#B8965A]/55">
      <div>
        <div className="relative h-24 overflow-hidden border-b border-[#3D3830]/10">
          <LifePortraitIllustration
            planetAnchor={card.planetAnchor}
            domainKey={card.domainKey}
            illustrationKey={card.illustrationKey}
            variant="card"
            className="h-full w-full"
          />
          <div className="relative z-10 flex h-full flex-col justify-between p-4">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#D8CEBE]">
              <span className="truncate">{card.kickerLabel}</span>
              {card.readMinutesEstimate && canReadFull ? (
                <span className="shrink-0 tabular-nums">{card.readMinutesEstimate} min read</span>
              ) : isComposing ? (
                <span className="shrink-0 text-[#E3C893]">Composing...</span>
              ) : isFailed ? (
                <span className="shrink-0 text-[#E6AE9F]">Retry Available</span>
              ) : (
                <span className="shrink-0 text-[#E3C893]">Discovery Ready</span>
              )}
            </div>
            <p className="text-xs font-medium text-[#F4EFE6] truncate">
              {card.astrologicalSignature}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-2">
          <h4 className="lp-serif text-[19px] font-medium text-[#3D3830] leading-snug">
            {card.title}
          </h4>
          <p className="text-xs text-[#8B8275] leading-relaxed">{card.subtitle}</p>
          <p className="text-[13.5px] text-[#5C5449] leading-[1.6] pt-1">
            {card.summaryHook}
          </p>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-[#3D3830]/8 bg-[#FAF7F2]/60 flex items-center justify-between gap-2">
        {canReadFull ? (
          <button
            type="button"
            onClick={() => onOpenCard(card)}
            className="inline-flex items-center gap-1.5 min-h-[38px] text-[13px] font-semibold text-[#3D3830] hover:text-[#8B6A37] transition-colors cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#8B6A37]" />
            <span>Read Interpretation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : isComposing ? (
          <div className="inline-flex items-center gap-2 min-h-[38px] text-[13px] font-medium text-[#8B6A37]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Composing section essay...</span>
          </div>
        ) : isFailed && onRetryDomain ? (
          <button
            type="button"
            onClick={onRetryDomain}
            className="inline-flex items-center gap-1.5 min-h-[38px] text-[13px] font-semibold text-[#7A3E36] hover:text-[#3D3830] transition-colors cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Retry Generation (No Charge)</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequestUnlockPreview}
            className="inline-flex items-center gap-1.5 min-h-[38px] text-[13px] font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5 text-[#8B8275]" />
            <span>Full Essay Unlocks in Chapter</span>
          </button>
        )}
      </div>
    </article>
  );
};

export const DomainWorkspaceView: React.FC<DomainWorkspaceViewProps> = ({
  domains,
  activeDomainKey,
  domainStates,
  onSelectDomain,
  onOpenCard,
  onRequestUnlockPreview,
  onRetryDomain,
  onSwitchToReportMode,
  retryingDomainKey,
}) => {
  const activeDomain =
    domains.find((d) => d.meta.key === activeDomainKey) ?? domains[0];

  if (!activeDomain) return null;

  const { meta, overviewCard, foundationalCards, patternCards } = activeDomain;
  const activeState = domainStates?.[meta.key] ?? null;

  const unlockCtaLabel = activeState
    ? activeState.complimentaryEligible
      ? 'Unlock Complimentary Chapter (0 Credits)'
      : `Unlock Full Chapter · ${activeState.creditCost} Credits`
    : 'Unlock Full Essays';

  return (
    <section
      aria-labelledby="lp-domain-heading"
      className="space-y-6 pt-2"
    >
      {/* 6 Life Domain Navigation Toggles */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B8275]">
            Six Chapters of Your Life Portrait
          </p>
          <p className="hidden sm:block text-xs text-[#8B8275]">
            {activeDomain.editorialNote}
          </p>
        </div>

        <nav
          aria-label="Life Portrait chapters"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin"
        >
          {domains.map((dom) => {
            const isActive = dom.meta.key === activeDomain.meta.key;
            const st = domainStates?.[dom.meta.key];
            const isGen = st?.generationStatus === 'generating';
            return (
              <button
                key={dom.meta.key}
                type="button"
                onClick={() => onSelectDomain(dom.meta.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-[#4A453D] text-[#FAF7F2] border-[#4A453D]'
                    : 'bg-[#FDFBF7] text-[#5C5449] border-[#3D3830]/12 hover:border-[#B8965A]/60 hover:text-[#3D3830]'
                }`}
              >
                <span className={isActive ? 'text-[#E3C893]' : 'text-[#8B8275]'}>
                  {dom.meta.chapterRoman}.
                </span>
                <span>{dom.meta.navLabel}</span>
                {isGen ? (
                  <Loader2
                    className={`h-3 w-3 animate-spin ${isActive ? 'text-[#E3C893]' : 'text-[#8B6A37]'}`}
                    aria-label="Composing chapter"
                  />
                ) : !dom.isUnlocked ? (
                  <Lock
                    className={`h-3 w-3 ${isActive ? 'text-[#E3C893]' : 'text-[#8B8275]'}`}
                    aria-label="Discoveries mapped; full essay locked"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Illustrated Domain Editorial Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#3D3830]/15 bg-[#25221E] text-[#F4EFE6]">
        <LifePortraitIllustration
          planetAnchor={meta.planetAnchor}
          domainKey={meta.key}
          illustrationKey={meta.illustrationKey}
          variant="banner"
          className="absolute inset-0 h-full w-full"
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D5C9B6]">
              <span>Chapter {meta.chapterRoman}</span>
              <span aria-hidden="true">·</span>
              <span>{activeDomain.unlockStateLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeDomain.discoveryCount} Chart Topics</span>
            </div>

            <h2
              id="lp-domain-heading"
              className="lp-serif text-2xl sm:text-3xl font-medium text-[#FAF7F2] leading-tight"
            >
              {meta.editorialTitle}
            </h2>

            <p className="text-sm text-[#E4DDD0] leading-[1.65]">{meta.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {activeDomain.isUnlocked ? (
              <>
                {(activeState?.generationStatus === 'partial' ||
                  activeState?.generationStatus === 'failed') &&
                  onRetryDomain && (
                    <button
                      type="button"
                      disabled={retryingDomainKey === meta.key}
                      onClick={() => onRetryDomain(meta.key)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE8DB] text-[#3D3830] text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <RotateCw
                        className={`h-3.5 w-3.5 text-[#8B6A37] ${
                          retryingDomainKey === meta.key ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Retry Unfinished Sections (No Charge)</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => onSwitchToReportMode(meta.key)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-xs sm:text-[13px] font-medium text-[#FAF7F2] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Compass className="h-4 w-4 text-[#E3C893]" />
                  <span>Read Chapter in Report Mode</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onRequestUnlockPreview(activeDomain)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE8DB] text-[#3D3830] text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {activeState?.complimentaryEligible ? (
                  <Sparkles className="h-3.5 w-3.5 text-[#8B6A37]" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[#8B6A37]" />
                )}
                <span>{unlockCtaLabel}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Progressive Generation Status Strip */}
      {activeState && activeState.generationStatus === 'generating' && (
        <div className="rounded-2xl border border-[#B8965A]/30 bg-[#FDFBF7] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Loader2 className="h-4 w-4 text-[#8B6A37] animate-spin shrink-0" />
            <div>
              <p className="text-sm font-medium text-[#3D3830]">
                Composing your personalised {meta.navLabel} edition
              </p>
              <p className="text-xs text-[#5C5449] tabular-nums">
                {activeState.completedSections} of {activeState.totalSections} sections ready — finished essays open immediately below.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-44 h-1.5 rounded-full bg-[#EAE3D7] overflow-hidden">
            <div
              className="h-full bg-[#8B6A37] transition-all duration-500"
              style={{
                width: `${Math.max(
                  8,
                  Math.round(
                    (activeState.completedSections / Math.max(1, activeState.totalSections)) * 100
                  )
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Prominent Integrated Domain Overview Card */}
      {overviewCard && (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B6A37]">
              {overviewCard.kickerLabel} · {overviewCard.astrologicalSignature}
            </p>
            <h3 className="lp-serif text-2xl font-medium text-[#3D3830]">
              {overviewCard.title}
            </h3>
            <p className="text-sm text-[#5C5449] leading-[1.65]">
              {overviewCard.summaryHook}
            </p>
          </div>

          <div className="shrink-0">
            {overviewCard.isUnlocked && overviewCard.hasArticle ? (
              <button
                type="button"
                onClick={() => onOpenCard(overviewCard)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Open Domain Synthesis</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : overviewCard.isUnlocked &&
              (overviewCard.generationStatus === 'pending' ||
                overviewCard.generationStatus === 'generating') ? (
              <div className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#B8965A]/30 bg-[#F1ECE3] text-[#8B6A37] text-sm font-semibold">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Composing Overview...</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onRequestUnlockPreview(activeDomain)}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#3D3830]/20 bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Lock className="h-4 w-4 text-[#8B8275]" />
                <span>{unlockCtaLabel}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Foundational Planetary Placements Grid */}
      {foundationalCards.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#3D3830]/10 pb-2.5">
            <h3 className="lp-serif text-xl font-medium text-[#3D3830]">
              Foundational Planetary Placements
            </h3>
            <p className="text-xs text-[#8B8275]">
              {foundationalCards.length} chart-specific{' '}
              {foundationalCards.length === 1 ? 'placement' : 'placements'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {foundationalCards.map((card) => (
              <DiscoveryCardItem
                key={card.id}
                card={card}
                onOpenCard={onOpenCard}
                onRequestUnlockPreview={() => onRequestUnlockPreview(activeDomain)}
                onRetryDomain={onRetryDomain ? () => onRetryDomain(meta.key) : undefined}
              />
            ))}
          </div>
        </div>
      )}

      {/* Distinctive Yogas, Varga Contrasts & Chart Patterns Grid */}
      {patternCards.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#3D3830]/10 pb-2.5">
            <h3 className="lp-serif text-xl font-medium text-[#3D3830]">
              Distinctive Yogas, Varga Contrasts & Karmic Patterns
            </h3>
            <p className="text-xs text-[#8B8275]">
              {patternCards.length} chart-verified{' '}
              {patternCards.length === 1 ? 'formation' : 'formations'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {patternCards.map((card) => (
              <DiscoveryCardItem
                key={card.id}
                card={card}
                onOpenCard={onOpenCard}
                onRequestUnlockPreview={() => onRequestUnlockPreview(activeDomain)}
                onRetryDomain={onRetryDomain ? () => onRetryDomain(meta.key) : undefined}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default DomainWorkspaceView;
