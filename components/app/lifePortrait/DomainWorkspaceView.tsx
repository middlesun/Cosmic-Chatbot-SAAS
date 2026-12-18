import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Loader2,
  Lock,
  RotateCw,
  Sparkles,
  LayoutGrid,
} from 'lucide-react';
import type {
  LifePortraitCardSummary,
  LifePortraitDiscoveryCategory,
  LifePortraitDomainBlueprint,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
  LifePortraitSignatureDiscovery,
} from '../../../lib/lifePortraitTypes';
import LifePortraitIllustration, {
  LIFE_PORTRAIT_CATEGORY_ART,
} from './LifePortraitIllustration';
import LifePortraitGalleryHome from './LifePortraitGalleryHome';
import {
  formatHouseOrdinals,
  getDiscoveryDualTitle,
  stripChapterRomanPrefix,
} from './lifePortraitFormatters';

interface DomainWorkspaceViewProps {
  domains: LifePortraitDomainBlueprint[];
  activeDomainKey: LifePortraitDomainKey;
  domainStates?: Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState> | null;
  signatureDiscoveries: LifePortraitSignatureDiscovery[];
  chartSummary?: any;
  onSelectDomain: (key: LifePortraitDomainKey) => void;
  onOpenCard: (card: LifePortraitCardSummary) => void;
  onSelectDiscovery: (discovery: LifePortraitSignatureDiscovery) => void;
  onRequestUnlockPreview: (domain: LifePortraitDomainBlueprint) => void;
  onRetryDomain?: (domainKey: LifePortraitDomainKey) => void;
  onSwitchToReportMode: (domainKey: LifePortraitDomainKey) => void;
  retryingDomainKey?: LifePortraitDomainKey | null;
}

const FULL_PORTRAIT_UNLOCK_CTA = 'Full Life Portrait - 20,000 Credits';

const DISCOVERY_GROUP_LABEL: Record<LifePortraitDiscoveryCategory, string> = {
  core_axis: 'Core Axis',
  planetary_strength: 'Planetary Strength',
  varga_contrast: 'Navamsa Shift',
  yoga: 'Classical Yoga',
  karmic_knot: 'Special Placement',
  house_architecture: 'Structural Aspect',
};

/**
 * Tier 3 — Calm Warm Ivory Foundational Placement / Special Pattern Card
 */
const WarmIvoryPlacementCard: React.FC<{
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
  const isLocked = !card.isUnlocked;

  const formattedTitle = formatHouseOrdinals(stripChapterRomanPrefix(card.title), {
    expandShortH: true,
  });
  const formattedSubtitle = formatHouseOrdinals(card.subtitle, { expandShortH: true });

  const handleClick = () => {
    if (canReadFull) {
      onOpenCard(card);
    } else if (isFailed && onRetryDomain) {
      onRetryDomain();
    } else if (isLocked) {
      onRequestUnlockPreview();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isComposing}
      className={`group relative w-full h-full rounded-2xl border bg-[#FDFBF7] p-4 sm:p-5 text-left transition-all duration-200 flex items-start gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] ${
        isComposing
          ? 'border-[#B8965A]/45 cursor-wait'
          : isFailed
          ? 'border-[#7A3E36]/35 hover:border-[#7A3E36] cursor-pointer'
          : 'border-[#3D3830]/12 hover:border-[#B8965A]/60 hover:bg-[#FAF6EE] hover:shadow-xs cursor-pointer'
      }`}
    >
      {/* Framed Celestial Thumbnail */}
      <div className="relative h-14 w-14 sm:h-16 sm:w-16 rounded-xl overflow-hidden shrink-0 border border-[#3D3830]/12 bg-[#221F1A] shadow-2xs">
        <LifePortraitIllustration
          planetAnchor={card.planetAnchor}
          domainKey={card.domainKey}
          illustrationKey={card.illustrationKey}
          variant="thumbnail"
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.06]"
        />
      </div>

      {/* Left-aligned Title + Astrological Subtitle */}
      <div className="min-w-0 flex-1 pr-7 space-y-1">
        <h4 className="font-cc-display text-[14.5px] sm:text-[15px] font-semibold text-[#3D3830] leading-[1.35] text-pretty group-hover:text-[#2F2A24]">
          {formattedTitle}
        </h4>
        <p
          className={`text-[12.5px] leading-[1.48] text-pretty ${
            isComposing
              ? 'text-[#8B6A37] font-medium'
              : isFailed
              ? 'text-[#7A3E36] font-medium'
              : 'text-[#6B6255]'
          }`}
        >
          {isComposing
            ? 'Composing reading...'
            : isFailed
            ? 'Tap to retry generation'
            : formattedSubtitle}
        </p>
      </div>

      {/* Subtle Top-Right Action / Lock Indicator */}
      <span className="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-[#F1ECE3]/85 border border-[#3D3830]/10 transition-colors group-hover:border-[#B8965A]/45">
        {isLocked ? (
          <Lock className="h-3 w-3 text-[#8B8275]" aria-label="Locked" />
        ) : isComposing ? (
          <Loader2 className="h-3 w-3 animate-spin text-[#8B6A37]" aria-label="Composing" />
        ) : isFailed ? (
          <RotateCw className="h-3 w-3 text-[#7A3E36]" aria-label="Retry" />
        ) : (
          <ArrowRight
            className="h-3 w-3 text-[#8B8275] group-hover:text-[#8B6A37] group-hover:translate-x-0.5 transition-all"
            aria-hidden="true"
          />
        )}
      </span>
    </button>
  );
};

export const DomainWorkspaceView: React.FC<DomainWorkspaceViewProps> = ({
  domains,
  activeDomainKey,
  domainStates,
  signatureDiscoveries,
  chartSummary,
  onSelectDomain,
  onOpenCard,
  onSelectDiscovery,
  onRequestUnlockPreview,
  onRetryDomain,
  onSwitchToReportMode,
  retryingDomainKey,
}) => {
  const [isGalleryHome, setIsGalleryHome] = useState<boolean>(true);

  const activeDomain =
    domains.find((d) => d.meta.key === activeDomainKey) ?? domains[0];

  const [failedCatArt, setFailedCatArt] = useState<Record<string, boolean>>({});

  const domainDiscoveries = useMemo(() => {
    if (!activeDomain) return [];
    const pool =
      activeDomain.meta.key === 'life'
        ? signatureDiscoveries
        : signatureDiscoveries.filter((d) => d.domainKey === activeDomain.meta.key);
    return [...pool].sort((a, b) => a.prominenceRank - b.prominenceRank);
  }, [activeDomain, signatureDiscoveries]);

  const lockedPreviewCards = useMemo(() => {
    if (!activeDomain || activeDomain.isUnlocked) return [];
    if (domainDiscoveries.length > 0) {
      return domainDiscoveries.slice(0, 2).map((d) => {
        const dual = getDiscoveryDualTitle(d);
        return {
          id: d.id,
          title: dual.editorialTitle,
          sig: dual.astrologicalSubtitle,
          hook: formatHouseOrdinals(d.hook, { expandShortH: true }),
        };
      });
    }
    return [...activeDomain.foundationalCards, ...activeDomain.patternCards]
      .slice(0, 2)
      .map((c) => ({
        id: c.id,
        title: formatHouseOrdinals(stripChapterRomanPrefix(c.title), { expandShortH: true }),
        sig: formatHouseOrdinals(c.astrologicalSignature, { expandShortH: true }),
        hook: formatHouseOrdinals(c.summaryHook, { expandShortH: true }),
      }));
  }, [activeDomain, domainDiscoveries]);

  if (!activeDomain) return null;

  if (isGalleryHome) {
    return (
      <LifePortraitGalleryHome
        blueprint={{
          domains,
          signatureDiscoveries,
          chartSummary: chartSummary ?? {
            label: 'Birth Chart',
            traditionalSystem: 'Vedic Sidereal',
            ayanamsha: 'Lahiri',
            ascendantSign: 'Aries',
            ascendantNakshatra: 'Ashwini',
            ascendantDegreeMaturity: '15°',
            lagnesh: 'Mars',
            moonSign: 'Taurus',
            moonNakshatra: 'Rohini',
            sunSign: 'Aries',
            currentDashaLabel: 'Jupiter MD',
            archetypeLabel: 'Explorer',
            birthTimeCaution: null,
            chartSummaryNote: '',
            canonicalEventProbability: null,
            canonicalCompositeScore: null,
            empiricalStatus: 'not_validated',
          },
          factIndex: {},
        }}
        domainStates={domainStates}
        onOpenCard={onOpenCard}
        onSelectDiscovery={onSelectDiscovery}
        onRequestUnlockPreview={onRequestUnlockPreview}
        onSwitchToReportMode={onSwitchToReportMode}
        onSelectDomain={(domKey) => {
          setIsGalleryHome(false);
          onSelectDomain(domKey);
        }}
      />
    );
  }

  const { meta, overviewCard, foundationalCards, patternCards } = activeDomain;
  const activeState = domainStates?.[meta.key] ?? null;
  const activeCatArt = LIFE_PORTRAIT_CATEGORY_ART[meta.key];
  const heroArtFailed = Boolean(failedCatArt[`hero-${meta.key}`]);

  const [leadDiscovery, ...supportingDiscoveries] = domainDiscoveries;
  const supportingGridCols =
    supportingDiscoveries.length <= 2 || supportingDiscoveries.length === 4
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  const overviewComposing =
    Boolean(overviewCard?.isUnlocked) &&
    !overviewCard?.hasArticle &&
    (overviewCard?.generationStatus === 'pending' ||
      overviewCard?.generationStatus === 'generating');

  const overviewReady = Boolean(overviewCard?.isUnlocked && overviewCard?.hasArticle);

  return (
    <section aria-labelledby="lp-domain-heading" className="space-y-8 min-w-0">
      {/* Top Bar: Gallery Home Toggle + Standalone Domain Plates */}
      <nav
        aria-label="Explore your life domains"
        role="tablist"
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-3.5"
      >
        {/* Gallery Home Button */}
        <button
          type="button"
          role="tab"
          aria-selected={false}
          onClick={() => setIsGalleryHome(true)}
          className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[20px]"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#3D3830] transition-all duration-200 ease-out group-hover:-translate-y-0.5 ring-1 ring-[#3D3830]/10 flex flex-col items-center justify-center p-3 text-center text-[#FAF7F2]">
            <LayoutGrid className="h-6 w-6 text-[#E3C893] mb-1.5" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E3C893]">
              Overview
            </span>
          </div>
          <div className="pt-2 px-2">
            <p className="font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-[13px] font-bold text-[#3D3830]">
              Gallery Home
            </p>
          </div>
        </button>

        {domains.map((dom) => {
          const isActive = dom.meta.key === activeDomain.meta.key;
          const st = domainStates?.[dom.meta.key];
          const isGen = st?.generationStatus === 'generating';
          const artSrc = LIFE_PORTRAIT_CATEGORY_ART[dom.meta.key];
          const showArt = Boolean(artSrc) && !failedCatArt[dom.meta.key];

          return (
            <button
              key={dom.meta.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setIsGalleryHome(false);
                onSelectDomain(dom.meta.key);
              }}
              className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[20px]"
            >
              <div
                className={`relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#221F1A] transition-all duration-200 ease-out group-hover:-translate-y-0.5 ${
                  isActive
                    ? 'ring-2 ring-[#B8965A] ring-offset-[3px] ring-offset-[#FAF7F2] shadow-[0_10px_24px_-10px_rgba(61,56,48,0.28)]'
                    : 'ring-1 ring-[#3D3830]/10 shadow-[0_2px_8px_-2px_rgba(61,56,48,0.08)] group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_8px_20px_-8px_rgba(61,56,48,0.18)]'
                }`}
              >
                {showArt ? (
                  <img
                    src={artSrc}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedCatArt((prev) => ({ ...prev, [dom.meta.key]: true }))
                    }
                    className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <LifePortraitIllustration
                    planetAnchor={dom.meta.planetAnchor}
                    domainKey={dom.meta.key}
                    illustrationKey={dom.meta.illustrationKey}
                    variant="artwork"
                    className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                )}

                {(isGen || !dom.isUnlocked) && (
                  <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E1B17]/60 backdrop-blur-sm border border-white/15">
                    {isGen ? (
                      <Loader2
                        className="h-3 w-3 animate-spin text-[#E3C893]"
                        aria-label="Composing"
                      />
                    ) : (
                      <Lock
                        className="h-3 w-3 text-[#FAF7F2]/90"
                        aria-label="Locked"
                      />
                    )}
                  </span>
                )}
              </div>

              <div className="pt-2 px-1">
                <p
                  className={`font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-[12.5px] font-bold tracking-[-0.015em] leading-tight truncate transition-colors ${
                    isActive
                      ? 'text-[#2B2721]'
                      : 'text-[#524A3F] group-hover:text-[#3D3830]'
                  }`}
                >
                  {dom.meta.navLabel}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Level 3 — Four-Tier Editorial Workspace Inside the Active Tab */}
      <div
        role="tabpanel"
        aria-label={meta.navLabel}
        className="space-y-9 sm:space-y-10"
      >
        {/* TIER 1 — Domain Hero */}
        <article className="overflow-hidden rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 relative aspect-[4/3] lg:aspect-auto lg:min-h-[300px] overflow-hidden bg-[#221F1A]">
              {activeCatArt && !heroArtFailed ? (
                <img
                  src={activeCatArt}
                  alt={meta.navLabel}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedCatArt((prev) => ({ ...prev, [`hero-${meta.key}`]: true }))
                  }
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <LifePortraitIllustration
                  planetAnchor={meta.planetAnchor}
                  domainKey={meta.key}
                  illustrationKey={meta.illustrationKey}
                  variant="artwork"
                  className="h-full w-full"
                />
              )}
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-9 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#8B6A37]">
                  {meta.navLabel} ·{' '}
                  {activeDomain.isComplimentary
                    ? 'Complimentary Edition'
                    : activeDomain.isUnlocked
                    ? 'Unlocked Domain'
                    : `${activeDomain.discoveryCount} Chart Topics Mapped`}
                </p>

                <h2
                  id="lp-domain-heading"
                  className="font-cc-editorial text-[28px] sm:text-[34px] lg:text-[38px] font-semibold text-[#3D3830] leading-[1.12] tracking-[-0.01em]"
                >
                  {meta.editorialTitle}
                </h2>

                <p className="text-sm sm:text-[15px] text-[#5C5449] leading-[1.68] max-w-2xl">
                  {formatHouseOrdinals(meta.subtitle)}
                </p>

                <p className="text-xs sm:text-[13px] text-[#7D7466] italic leading-relaxed">
                  {formatHouseOrdinals(meta.leadQuestion)}
                </p>
              </div>

              {activeDomain.isUnlocked ? (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {overviewCard && overviewReady ? (
                    <button
                      type="button"
                      onClick={() => onOpenCard(overviewCard)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-[13px] sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
                    >
                      <BookOpen className="h-4 w-4 text-[#E3C893]" />
                      <span>Read Complete Overview</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : overviewComposing ? (
                    <div className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#B8965A]/35 bg-[#F1ECE3] text-[#8B6A37] text-[13px] font-semibold">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Composing Complete Overview...</span>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => onSwitchToReportMode(meta.key)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[13px] font-semibold text-[#3D3830] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-[#8B6A37]" />
                    <span>Switch to Report Mode</span>
                  </button>

                  {(activeState?.generationStatus === 'partial' ||
                    activeState?.generationStatus === 'failed') &&
                    onRetryDomain && (
                      <button
                        type="button"
                        disabled={retryingDomainKey === meta.key}
                        onClick={() => onRetryDomain(meta.key)}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#7A3E36]/30 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[#7A3E36] text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <RotateCw
                          className={`h-3.5 w-3.5 ${
                            retryingDomainKey === meta.key ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Retry Unfinished Sections</span>
                      </button>
                    )}
                </div>
              ) : (
                <div className="space-y-4">
                  {lockedPreviewCards.length > 0 && (
                    <div className="rounded-2xl border border-[#B8965A]/28 bg-[#FAF7F2] p-4 space-y-2.5">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
                        Already Mapped in Your Chart
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {lockedPreviewCards.map((pv) => (
                          <div key={pv.id} className="space-y-0.5">
                            <p className="font-cc-editorial text-[16px] font-semibold text-[#3D3830] leading-snug">
                              {pv.title}
                            </p>
                            <p className="text-[11.5px] text-[#7D7466] leading-snug line-clamp-2">
                              {pv.sig}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onRequestUnlockPreview(activeDomain)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-[13px] sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-xs"
                    >
                      <Sparkles className="h-4 w-4 text-[#E3C893]" />
                      <span>{FULL_PORTRAIT_UNLOCK_CTA}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSwitchToReportMode(meta.key)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[13px] font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Compass className="h-4 w-4 text-[#8B6A37]" />
                      <span>Preview in Report Mode</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </article>

        {/* Progressive Generation Status Strip */}
        {activeState && activeState.generationStatus === 'generating' && (
          <div className="rounded-2xl border border-[#B8965A]/30 bg-[#FDFBF7] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Loader2 className="h-4 w-4 text-[#8B6A37] animate-spin shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#3D3830]">
                  Composing your {meta.navLabel} portrait
                </p>
                <p className="text-xs text-[#5C5449] tabular-nums">
                  {activeState.completedSections} of {activeState.totalSections} readings ready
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

        {/* TIER 2 — Signature Discoveries */}
        {domainDiscoveries.length > 0 && (
          <section aria-labelledby="lp-tab-discoveries-heading" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#3D3830]/12 pb-3.5">
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
                  Signature Discoveries
                </p>
                <h3
                  id="lp-tab-discoveries-heading"
                  className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.015em]"
                >
                  {meta.key === 'life'
                    ? 'Strongest Aspects, Classical Yogas & Defining Placements'
                    : `Key Chart Signatures Shaping ${meta.navLabel}`}
                </h3>
              </div>
              <p className="text-xs text-[#7D7466] max-w-md">
                Ranked deterministically from planetary dignity, Navamsa shifts, and classical yogas.
              </p>
            </div>

            {leadDiscovery && (() => {
              const leadDual = getDiscoveryDualTitle(leadDiscovery);
              const leadGroup =
                DISCOVERY_GROUP_LABEL[leadDiscovery.category] ?? leadDiscovery.categoryLabel;
              return (
                <article className="group overflow-hidden rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] shadow-2xs transition-colors hover:border-[#B8965A]/55">
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-5 relative aspect-[4/3] lg:aspect-auto lg:min-h-[260px] overflow-hidden bg-[#221F1A]">
                      <LifePortraitIllustration
                        planetAnchor={leadDiscovery.planetAnchor}
                        domainKey={leadDiscovery.domainKey}
                        discoveryCategory={leadDiscovery.category}
                        illustrationKey={leadDiscovery.illustrationKey}
                        variant="plate"
                        className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B6A37]">
                          <span>01 · {leadGroup}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7D7466]">{leadDiscovery.domainTitle}</span>
                        </div>

                        <h4 className="font-cc-editorial text-2xl sm:text-[30px] font-semibold text-[#3D3830] leading-[1.14] tracking-[-0.01em]">
                          {leadDual.editorialTitle}
                        </h4>

                        <p className="text-xs sm:text-[13px] font-medium text-[#7A6B57] leading-snug">
                          {leadDual.astrologicalSubtitle}
                        </p>

                        <p className="text-sm text-[#5C5449] leading-[1.66] pt-1">
                          {formatHouseOrdinals(leadDiscovery.hook, { expandShortH: true })}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-[#3D3830]/10">
                          <div className="space-y-1">
                            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#2D6A4F]">
                              Primary Support
                            </p>
                            <p className="text-xs text-[#5C5449] leading-relaxed">
                              {formatHouseOrdinals(leadDiscovery.supportHint, { expandShortH: true })}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#7A3E36]">
                              Where Discipline Counts
                            </p>
                            <p className="text-xs text-[#5C5449] leading-relaxed">
                              {formatHouseOrdinals(leadDiscovery.constraintHint, { expandShortH: true })}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectDiscovery(leadDiscovery)}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {!leadDiscovery.isUnlocked ? (
                            <Lock className="h-3.5 w-3.5 text-[#E3C893]" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5 text-[#E3C893]" />
                          )}
                          <span>
                            {leadDiscovery.isUnlocked ? 'Read Full Essay' : 'Explore Discovery Preview'}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })()}

            {supportingDiscoveries.length > 0 && (
              <div className={`grid gap-4 sm:gap-5 ${supportingGridCols}`}>
                {supportingDiscoveries.map((item) => {
                  const dual = getDiscoveryDualTitle(item);
                  const groupLabel =
                    DISCOVERY_GROUP_LABEL[item.category] ?? item.categoryLabel;
                  const rankStr = String(item.prominenceRank).padStart(2, '0');

                  return (
                    <article
                      key={item.id}
                      className="group flex flex-col justify-between rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden transition-colors hover:border-[#B8965A]/55"
                    >
                      <div>
                        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#3D3830]/10 bg-[#221F1A]">
                          <LifePortraitIllustration
                            planetAnchor={item.planetAnchor}
                            domainKey={item.domainKey}
                            discoveryCategory={item.category}
                            illustrationKey={item.illustrationKey}
                            variant="plate"
                            className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                          {!item.isUnlocked && (
                            <span className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E1B17]/65 backdrop-blur-xs border border-white/15">
                              <Lock className="h-3 w-3 text-[#FAF7F2]/90" aria-label="Locked" />
                            </span>
                          )}
                        </div>

                        <div className="p-5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#8B6A37]">
                            <span>
                              {rankStr} · {groupLabel}
                            </span>
                            {meta.key === 'life' && item.domainKey !== 'life' && (
                              <span className="text-[#8B8275] font-medium normal-case tracking-normal text-[11px]">
                                {item.domainTitle}
                              </span>
                            )}
                          </div>

                          <h4 className="font-cc-editorial text-[21px] sm:text-[22px] font-semibold text-[#3D3830] leading-[1.2]">
                            {dual.editorialTitle}
                          </h4>

                          <p className="text-[12px] font-medium text-[#7A6B57] leading-snug">
                            {dual.astrologicalSubtitle}
                          </p>

                          <p className="text-[13px] text-[#5C5449] leading-[1.6] pt-0.5">
                            {formatHouseOrdinals(item.hook, { expandShortH: true })}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 py-3 border-t border-[#3D3830]/8 bg-[#FAF7F2]/60 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectDiscovery(item)}
                          className="inline-flex items-center gap-1.5 min-h-[44px] text-[13px] font-semibold text-[#3D3830] hover:text-[#8B6A37] transition-colors cursor-pointer"
                        >
                          <span>{item.isUnlocked ? 'Read Essay' : 'Preview Discovery'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TIER 3 — Foundational Planetary Placements */}
        {foundationalCards.length > 0 && (
          <section aria-labelledby="lp-foundational-heading" className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3
                id="lp-foundational-heading"
                className="font-cc-display text-lg sm:text-xl font-semibold text-[#3D3830]"
              >
                Foundational Planetary Placements
              </h3>
              <span className="text-xs text-[#8B8275] tabular-nums">
                {foundationalCards.length} chart placements
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {foundationalCards.map((card) => (
                <WarmIvoryPlacementCard
                  key={card.id}
                  card={card}
                  onOpenCard={onOpenCard}
                  onRequestUnlockPreview={() => onRequestUnlockPreview(activeDomain)}
                  onRetryDomain={onRetryDomain ? () => onRetryDomain(meta.key) : undefined}
                />
              ))}
            </div>
          </section>
        )}

        {/* TIER 3 — Yogas, Doshas & Special Patterns */}
        {patternCards.length > 0 && (
          <section aria-labelledby="lp-patterns-heading" className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3
                id="lp-patterns-heading"
                className="font-cc-display text-lg sm:text-xl font-semibold text-[#3D3830]"
              >
                Yogas, Doshas &amp; Special Patterns
              </h3>
              <span className="text-xs text-[#8B8275] tabular-nums">
                {patternCards.length} charted patterns
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {patternCards.map((card) => (
                <WarmIvoryPlacementCard
                  key={card.id}
                  card={card}
                  onOpenCard={onOpenCard}
                  onRequestUnlockPreview={() => onRequestUnlockPreview(activeDomain)}
                  onRetryDomain={onRetryDomain ? () => onRetryDomain(meta.key) : undefined}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </section>
  );
};

export default DomainWorkspaceView;
