import React, { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  MessageSquare,
  PlayCircle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildAskCouncilUrl,
  buildExploreVideosUrl,
  buildTimelineWithAges,
  computeAgeAtDate,
  computePeriodProgress,
  extractPlanetDashaInsight,
  formatDashaDate,
  formatDashaDateRange,
  formatDaysRemaining,
  formatDurationLabel,
  formatOrdinal,
  getGrahaAtmosphereToken,
  getTodayIsoUtc,
  parseUtcDateMs,
  resolveDashaAtDate,
  type ChartJsonLike,
  type VimshottariNode,
} from '../../../lib/vimshottariHelpers';
import {
  buildDashaPeriodStackIdentities,
  formatWhatItMeansCostLabel,
  makeSubjectLookupKey,
  type DashaPeriodLevel,
  type DashaPeriodSubjectIdentity,
} from '../../../lib/subjectInterpretationKey';
import {
  WhatItMeansBlock,
  getObservatoryActionButtonClass,
  getObservatoryActionIconClass,
  useSubjectInterpretationsBatch,
} from '../WhatItMeansBlock';
import { useOptionalAuth } from '../AuthContext';

export type CompactDashaPreviewLevel = 'mahadasha' | 'antardasha' | 'pratyantardasha';

export interface CompactDashaTimelinePreviewProps {
  level: CompactDashaPreviewLevel;
  chart: ChartJsonLike;
  profileId: string;
  birthDate?: string | null;
  onClose?: () => void;
}

export interface DashaPeriodInterpretationPanelProps {
  profileId?: string | null;
  profileName?: string | null;
  selectedMd: VimshottariNode | null;
  selectedAd: VimshottariNode | null;
  selectedPd: VimshottariNode | null;
  selectedDateIso?: string | null;
  themeVariant?: 'ivory' | 'violet';
  previewMode?: boolean;
  compact?: boolean;
  className?: string;
  leadingAction?: React.ReactNode;
  buildAskCouncilAction?: (identity: DashaPeriodSubjectIdentity) => React.ReactNode;
  /** Optional content rendered between the level selector bar and the bottom What it means / action bar. */
  middleSlot?: React.ReactNode;
  /** Render the 3-button action group at the bottom as large, centered warm-brass buttons on desktop and full-width one-per-row on mobile. */
  footerProminent?: boolean;
}

/**
 * Shared inline "What it means" panel for selected Vimshottari Dasha chapters
 * (Mahadasha / Antardasha / Pratyantardasha). Uses one batched status lookup,
 * strict half-open `[start, end)` canonical identities, and zero cross-period bleed.
 */
export const DashaPeriodInterpretationPanel: React.FC<
  DashaPeriodInterpretationPanelProps
> = ({
  profileId,
  profileName,
  selectedMd,
  selectedAd,
  selectedPd,
  selectedDateIso,
  themeVariant = 'violet',
  previewMode: previewModeProp,
  compact = false,
  className = '',
  leadingAction,
  buildAskCouncilAction,
  middleSlot,
  footerProminent = false,
}) => {
  const auth = useOptionalAuth();
  const isPreviewMode = previewModeProp ?? Boolean(auth?.isPreviewMode);
  const isViolet = themeVariant === 'violet';

  const stack = useMemo(
    () =>
      buildDashaPeriodStackIdentities({
        mahadasha: selectedMd,
        antardasha: selectedAd,
        pratyantardasha: selectedPd,
      }),
    [selectedMd, selectedAd, selectedPd]
  );

  const [preferredLevel, setPreferredLevel] = React.useState<DashaPeriodLevel>(() =>
    selectedPd ? 'pd' : selectedAd ? 'ad' : 'md'
  );

  const activeIdentity = useMemo<DashaPeriodSubjectIdentity | null>(() => {
    if (preferredLevel === 'pd' && stack.pd) return stack.pd;
    if (preferredLevel === 'ad' && stack.ad) return stack.ad;
    if (preferredLevel === 'md' && stack.md) return stack.md;
    return stack.pd || stack.ad || stack.md;
  }, [preferredLevel, stack]);

  const batchKeys = useMemo(
    () =>
      stack.all.map((item) => ({
        canonicalSubjectKey: item.canonicalSubjectKey,
        scope: 'dasha' as const,
        temporalIntervalKey: item.temporalIntervalKey,
      })),
    [stack.all]
  );

  const batch = useSubjectInterpretationsBatch({
    profileId: profileId || undefined,
    keys: batchKeys,
    enabled: !isPreviewMode && Boolean(profileId) && batchKeys.length > 0,
  });

  if (!activeIdentity) return null;

  const activeLookupKey = makeSubjectLookupKey({
    canonicalSubjectKey: activeIdentity.canonicalSubjectKey,
    scope: 'dasha',
    temporalIntervalKey: activeIdentity.temporalIntervalKey,
  });
  const activeStatusItem = batch.itemsByKey[activeLookupKey] || null;
  const periodRangeLabel = `${formatDashaDateRange(
    activeIdentity.startIsoDate,
    activeIdentity.endExclIsoDate
  )} · ${formatDurationLabel(activeIdentity.startIsoDate, activeIdentity.endExclIsoDate)}`;
  const halfOpenBoundsLabel = `${formatDashaDate(
    activeIdentity.startIsoDate
  )} – ${formatDashaDate(activeIdentity.endExclIsoDate)} [${activeIdentity.startIsoDate}, ${
    activeIdentity.endExclIsoDate
  })`;

  const costLabel = formatWhatItMeansCostLabel({
    policy: batch.policy,
    isPreviewMode,
  });

  const subjectSummary = [
    profileName ? `Profile: ${profileName}` : '',
    `Vimshottari ${activeIdentity.levelLabel}: ${activeIdentity.lordsDisplay}`,
    `Exact window: [${activeIdentity.startIsoDate}, ${activeIdentity.endExclIsoDate}) UTC (${formatDurationLabel(
      activeIdentity.startIsoDate,
      activeIdentity.endExclIsoDate
    )})`,
  ]
    .filter(Boolean)
    .join('. ');

  const askCouncilAction = buildAskCouncilAction
    ? buildAskCouncilAction(activeIdentity)
    : undefined;

  const levelTabs: Array<{
    level: DashaPeriodLevel;
    shortLabel: string;
    mobileLabel: string;
    identity: DashaPeriodSubjectIdentity;
  }> = [];
  if (stack.md) {
    levelTabs.push({ level: 'md', shortLabel: 'Mahadasha', mobileLabel: 'Maha', identity: stack.md });
  }
  if (stack.ad) {
    levelTabs.push({ level: 'ad', shortLabel: 'Antardasha', mobileLabel: 'Antar', identity: stack.ad });
  }
  if (stack.pd) {
    levelTabs.push({ level: 'pd', shortLabel: 'Pratyantardasha', mobileLabel: 'Pratyantar', identity: stack.pd });
  }

  const prominentBtnClass =
    'w-full lg:w-auto lg:min-w-[196px] min-h-[46px] sm:min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#C7AC7B] bg-[#D2BD96] px-6 sm:px-7 py-3 text-sm sm:text-[15px] font-semibold leading-none text-[#171512] hover:bg-[#DFCCA7] active:scale-[0.98] motion-reduce:transform-none transition-colors duration-150 ease-out whitespace-nowrap cursor-pointer select-none disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D2BD96]';
  const prominentIconClass = 'h-4 w-4 shrink-0 text-[#171512]';
  const prominentActionsRowClass =
    'mt-5 pt-5 border-t border-white/[0.10] flex flex-col items-stretch gap-2.5 w-full lg:flex-row lg:flex-wrap lg:items-center lg:justify-center lg:gap-3.5';

  // When feature flag hides "What it means" (e.g. non-admin during internal testing),
  // keep Explore Videos & Ask Council cleanly visible with zero empty chrome.
  if (!batch.isVisible) {
    if (!middleSlot && !leadingAction && !askCouncilAction) return null;
    return (
      <div className={middleSlot ? `min-w-0 space-y-5 ${className}` : className}>
        {middleSlot}
        {(leadingAction || askCouncilAction) && (
          <div
            className={
              footerProminent
                ? prominentActionsRowClass
                : 'flex flex-wrap items-center justify-end gap-1.5 min-w-0'
            }
          >
            {leadingAction}
            {askCouncilAction}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={
        footerProminent
          ? `min-w-0 space-y-5 ${className}`
          : `min-w-0 space-y-2.5 ${
              isViolet
                ? 'rounded-2xl bg-[#101318]/72 border border-white/[0.08] p-3.5 sm:p-4'
                : 'rounded-2xl bg-[#F5EFE4]/65 border border-[#3D3830]/12 p-3.5 sm:p-4'
            } ${className}`
      }
    >
      {/* Dasha Level Selector (single-row segmented control) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div
          role="tablist"
          aria-label="Select Dasha level for What it means"
          className={`grid w-full lg:w-auto lg:inline-grid items-center gap-1 rounded-xl p-1 ${
            levelTabs.length === 3
              ? 'grid-cols-[minmax(0,0.82fr)_minmax(0,0.88fr)_minmax(0,1.3fr)] lg:grid-cols-3'
              : levelTabs.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-1'
          } ${isViolet ? 'bg-[#0E1115] border border-white/[0.08]' : 'bg-[#EAE2D4] border border-[#3D3830]/10'}`}
        >
          {levelTabs.map((tab) => {
            const isSelected = activeIdentity.level === tab.level;
            const tabKey = makeSubjectLookupKey({
              canonicalSubjectKey: tab.identity.canonicalSubjectKey,
              scope: 'dasha',
              temporalIntervalKey: tab.identity.temporalIntervalKey,
            });
            const isSaved = batch.itemsByKey[tabKey]?.status === 'ready';

            return (
              <button
                key={`${tab.identity.canonicalSubjectKey}|${tab.identity.temporalIntervalKey}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={tab.shortLabel}
                title={tab.shortLabel}
                onClick={() => setPreferredLevel(tab.level)}
                className={`min-h-[34px] lg:min-h-[32px] inline-flex items-center justify-center gap-1 rounded-lg px-1.5 lg:px-3 py-1 text-[11px] lg:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  isViolet
                    ? isSelected
                      ? 'bg-[#D2BD96] text-[#171512]'
                      : 'text-[#D9D2C5] hover:bg-white/[0.06] hover:text-[#FAF7F2]'
                    : isSelected
                    ? 'bg-[#25221E] text-[#F4EFE6]'
                    : 'text-[#4A453D] hover:bg-[#FAF7F2]/65'
                }`}
              >
                <span className="lg:hidden">{tab.mobileLabel}</span>
                <span className="hidden lg:inline">{tab.shortLabel}</span>
                {isSaved && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      isViolet
                        ? isSelected
                          ? 'bg-[#171512]'
                          : 'bg-[#6EE7B7]'
                        : 'bg-[#35674C]'
                    }`}
                    title="Saved interpretation available"
                    aria-label="saved"
                  />
                )}
              </button>
            );
          })}
        </div>

        <span
          className={`font-mono tabular-nums text-[11px] truncate ${
            isViolet ? 'text-[#B8AECB]' : 'text-[#6B6256]'
          }`}
        >
          {activeIdentity.lordsDisplay} · {periodRangeLabel}
        </span>
      </div>

      {middleSlot}

      {/* Inline "What it means" + permanently accessible Videos / Ask Council */}
      <WhatItMeansBlock
        key={`${profileId || ''}|${activeIdentity.canonicalSubjectKey}|${activeIdentity.temporalIntervalKey}`}
        profileId={profileId || undefined}
        chartVersion={batch.chartVersion || undefined}
        conventionsHash={batch.conventionsHash || undefined}
        canonicalSubjectKey={activeIdentity.canonicalSubjectKey}
        scope="dasha"
        temporalIntervalKey={activeIdentity.temporalIntervalKey}
        temporalStart={activeIdentity.temporalStart}
        temporalEndExcl={activeIdentity.temporalEndExcl}
        targetDateIso={selectedDateIso || undefined}
        periodRangeLabel={halfOpenBoundsLabel}
        subjectLabel={activeIdentity.subjectLabel}
        subjectSummary={subjectSummary}
        themeVariant={themeVariant}
        creditCostLabel={costLabel}
        creditCost={batch.policy?.creditCost ?? null}
        isAdminTestRun={Boolean(batch.policy?.isAdminTestRun)}
        isPreviewMode={isPreviewMode}
        initialStatus={activeStatusItem}
        onStatusChange={batch.onStatusChange}
        leadingAction={leadingAction}
        trailingAction={askCouncilAction}
        compact={!footerProminent && compact}
        mobileShortLabel={footerProminent ? undefined : 'Meaning'}
        actionsPlacement="bottom"
        subtleActions={false}
        triggerClassName={footerProminent ? prominentBtnClass : undefined}
        triggerIconClassName={footerProminent ? prominentIconClass : undefined}
        actionsClassName={
          footerProminent
            ? prominentActionsRowClass
            : 'mt-3 grid grid-cols-3 gap-1.5 lg:flex lg:flex-nowrap lg:items-center lg:justify-end lg:gap-2 min-w-0 [&>*]:w-full lg:[&>*]:w-auto [&>*]:min-w-0 [&>*]:px-1.5 lg:[&>*]:px-3 [&>*]:gap-1 lg:[&>*]:gap-1.5 [&>*]:text-[11px] lg:[&>*]:text-xs'
        }
      />
    </div>
  );
};

function findCurrentAndNextIndex<T extends { status: 'past' | 'current' | 'future' }>(
  items: T[]
): { activeIdx: number; nextIdx: number } {
  const activeIdx = items.findIndex((item) => item.status === 'current');
  if (activeIdx !== -1) {
    return {
      activeIdx,
      nextIdx: activeIdx + 1 < items.length ? activeIdx + 1 : -1,
    };
  }
  const firstFuture = items.findIndex((item) => item.status === 'future');
  return { activeIdx: -1, nextIdx: firstFuture };
}

export const CompactDashaTimelinePreview: React.FC<CompactDashaTimelinePreviewProps> = ({
  level,
  chart,
  profileId,
  birthDate,
  onClose,
}) => {
  const scrollStripRef = useRef<HTMLDivElement | null>(null);
  const activeCardRef = useRef<HTMLDivElement | null>(null);

  const todayIso = useMemo(() => getTodayIsoUtc(), []);
  const timeline = useMemo(() => chart?.vimshottari?.timeline || [], [chart]);
  const resolvedBirthDate =
    birthDate || chart?.meta?.birthDate || timeline[0]?.startDate || null;

  const timelineModel = useMemo(
    () => buildTimelineWithAges(timeline, resolvedBirthDate, 85, todayIso),
    [timeline, resolvedBirthDate, todayIso]
  );

  const resolvedStack = useMemo(
    () => resolveDashaAtDate(timeline, todayIso, todayIso, resolvedBirthDate),
    [timeline, todayIso, resolvedBirthDate]
  );

  const activeMd = resolvedStack.mahadasha;
  const activeAd = resolvedStack.antardasha;
  const activePd = resolvedStack.pratyantardasha;
  const activeMdProgress = resolvedStack.mdProgress;
  const activeAdProgress = resolvedStack.adProgress;

  // Horizontally center the active card inside its scroll strip without scrolling the page vertically
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const strip = scrollStripRef.current;
      const card = activeCardRef.current;
      if (!strip || !card) return;
      const targetLeft =
        card.offsetLeft - strip.clientWidth / 2 + card.clientWidth / 2;
      strip.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [level, profileId, activeMd?.lord, activeAd?.lord, activePd?.lord]);

  const dashaTrackerUrl = `/app/timing/dasha-tracker/${encodeURIComponent(profileId)}`;

  if (timeline.length === 0) {
    return (
      <div
        data-preview-slot={level}
        className="rounded-2xl border border-white/[0.14] bg-[#12151B]/78 backdrop-blur-md p-4 sm:p-5 text-[#FAF7F2] space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E6D6B8]">
            Vimshottari Timeline Unavailable
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close timeline preview"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#FAF7F2]/80 hover:bg-white/[0.14] hover:text-[#FAF7F2] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="text-sm text-[#FAF7F2]/78 leading-relaxed">
          Recompile this profile in{' '}
          <Link
            to="/app/profiles"
            className="font-semibold text-[#E6D6B8] underline underline-offset-4 hover:text-[#FAF7F2]"
          >
            Birth Charts
          </Link>{' '}
          to view upcoming Dasha periods.
        </p>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // CASE 1: MAHADASHA LIFE CHAPTERS ARC (Birth to Age 80+)
  // ---------------------------------------------------------------------------
  if (level === 'mahadasha') {
    const mdSegments = timelineModel.segments;
    const { activeIdx, nextIdx } = findCurrentAndNextIndex(mdSegments);

    return (
      <div
        data-preview-slot="mahadasha"
        className="rounded-2xl border border-white/[0.14] bg-[#12151B]/78 backdrop-blur-md p-4 sm:p-5 space-y-3.5 text-[#FAF7F2] min-w-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E6D6B8]">
              Mahadasha Arc (Birth to Age 80+)
            </p>
            {activeMd && activeMdProgress && (
              <p className="text-xs sm:text-[13px] text-[#FAF7F2]/78">
                Active:{' '}
                <strong className="font-semibold text-[#FAF7F2]">{activeMd.lord}</strong>{' '}
                ({formatDashaDateRange(activeMd.startDate, activeMd.endDate)}) ·{' '}
                <span className="font-mono tabular-nums text-[#E6D6B8]">
                  {activeMdProgress.percentElapsed.toFixed(1)}% elapsed
                </span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={dashaTrackerUrl}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold text-[#E6D6B8] hover:bg-white/[0.15] hover:text-[#FAF7F2] transition-colors whitespace-nowrap"
            >
              <span>Open in Dasha Tracker</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Mahadasha preview"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#FAF7F2]/80 hover:bg-white/[0.14] hover:text-[#FAF7F2] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Display-only proportional Mahadasha ribbon with Today marker */}
        <div className="space-y-1.5">
          <div className="relative pt-5 pb-0.5">
            {timelineModel.todayPct !== null && (
              <div
                className="pointer-events-none absolute top-0 bottom-0 z-20 flex flex-col items-center -translate-x-1/2"
                style={{ left: `${timelineModel.todayPct}%` }}
                aria-hidden="true"
              >
                <span className="rounded-md bg-[#E6D6B8] px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#171B21] whitespace-nowrap shadow-xs">
                  Today
                </span>
                <div className="w-0.5 flex-1 bg-[#E6D6B8]" />
              </div>
            )}

            <div className="flex w-full h-9 rounded-xl overflow-hidden border border-white/[0.14] bg-white/[0.05]">
              {mdSegments.map((seg, idx) => {
                const token = getGrahaAtmosphereToken(seg.node.lord);
                const isCurrent = idx === activeIdx;
                return (
                  <div
                    key={`md-bar-${seg.node.lord}-${seg.startDate}`}
                    title={`${seg.node.lord} Mahadasha: ${formatDashaDateRange(
                      seg.startDate,
                      seg.endDate
                    )}`}
                    style={{
                      width: `${Math.max(seg.widthPct, 1.5)}%`,
                      backgroundColor:
                        seg.status === 'future'
                          ? 'rgba(255, 255, 255, 0.04)'
                          : token.softTint,
                      borderRight: '1px solid rgba(255, 255, 255, 0.12)',
                    }}
                    className={`relative h-full flex items-center justify-center overflow-hidden ${
                      isCurrent ? 'ring-1 ring-inset ring-[#E6D6B8]/75 z-10' : ''
                    }`}
                  >
                    <span
                      className="pointer-events-none absolute inset-y-0 left-0"
                      style={{
                        width: `${seg.percentElapsed}%`,
                        background: `linear-gradient(90deg, ${token.highlight} 0%, ${token.orbCore} 100%)`,
                        opacity: isCurrent ? 0.34 : 0.16,
                      }}
                      aria-hidden="true"
                    />
                    {seg.widthPct >= 6.5 && (
                      <span
                        className="relative z-10 px-1 text-[11px] font-semibold truncate"
                        style={{
                          color:
                            seg.status === 'future'
                              ? 'rgba(250, 247, 242, 0.65)'
                              : token.orbCore,
                        }}
                      >
                        {seg.node.lord}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {timelineModel.ageMarkers.length > 0 && (
            <div className="relative h-4 text-[10.5px] font-mono tabular-nums text-[#FAF7F2]/60 select-none">
              {timelineModel.ageMarkers.map((marker) => (
                <span
                  key={marker.age}
                  style={{
                    left: `${marker.pct}%`,
                    transform:
                      marker.pct < 5
                        ? 'translateX(0%)'
                        : marker.pct > 95
                        ? 'translateX(-100%)'
                        : 'translateX(-50%)',
                  }}
                  className={`absolute top-0 whitespace-nowrap ${
                    marker.age % 20 === 0 ? 'inline' : 'hidden sm:inline'
                  }`}
                >
                  {marker.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Horizontal read-only Mahadasha chapter cards */}
        <div
          ref={scrollStripRef}
          className="relative flex items-stretch gap-2.5 overflow-x-auto pb-1 snap-x no-scrollbar"
        >
          {mdSegments.map((seg, idx) => {
            const token = getGrahaAtmosphereToken(seg.node.lord);
            const isCurrent = idx === activeIdx;
            const isNext = idx === nextIdx;

            return (
              <div
                key={`md-card-${seg.node.lord}-${seg.startDate}`}
                ref={isCurrent ? activeCardRef : undefined}
                className={`snap-start shrink-0 w-[166px] sm:w-[178px] rounded-xl border p-3 flex flex-col justify-between gap-2 transition-colors ${
                  isCurrent
                    ? 'border-[#E6D6B8]/70 bg-white/[0.10] shadow-[0_0_24px_-10px_rgba(251,228,180,0.45)]'
                    : isNext
                    ? 'border-[#E6D6B8]/30 bg-white/[0.06]'
                    : 'border-white/[0.12] bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: token.orbCore }}
                      aria-hidden="true"
                    />
                    <span className="text-xs sm:text-[13px] font-semibold text-[#FAF7F2] truncate">
                      {seg.node.lord}
                    </span>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                      isCurrent
                        ? 'text-[#E6D6B8]'
                        : isNext
                        ? 'text-[#E6D3B3]'
                        : 'text-[#FAF7F2]/55'
                    }`}
                  >
                    {isCurrent
                      ? `Active · ${Math.round(seg.percentElapsed)}%`
                      : isNext
                      ? 'Up next'
                      : seg.status === 'past'
                      ? 'Done'
                      : seg.startDate.slice(0, 4)}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-white/[0.12] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${seg.percentElapsed}%`,
                        background: `linear-gradient(90deg, ${token.highlight} 0%, ${token.orbCore} 100%)`,
                      }}
                    />
                  </div>
                  <p className="font-mono tabular-nums text-[11px] text-[#FAF7F2]/80">
                    {seg.startDate.slice(0, 4)}–{seg.endDate.slice(0, 4)}
                  </p>
                  <p className="text-[10.5px] text-[#FAF7F2]/60">
                    {formatDurationLabel(seg.startDate, seg.endDate)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // CASE 2 & CASE 3: SUB-PERIODS (ANTARDASHA / PRATYANTARDASHA)
  // ---------------------------------------------------------------------------
  const isAntardasha = level === 'antardasha';
  const parentNode: VimshottariNode | null = isAntardasha ? activeMd : activeAd;
  const parentProgress = isAntardasha ? activeMdProgress : activeAdProgress;
  const childNodes: VimshottariNode[] = parentNode?.children || [];

  const parentTotalMs = Math.max(
    1,
    parentNode
      ? parseUtcDateMs(parentNode.endDate) - parseUtcDateMs(parentNode.startDate)
      : 1
  );

  const enrichedChildren = childNodes.map((node) => {
    const startMs = parseUtcDateMs(node.startDate);
    const endMs = parseUtcDateMs(node.endDate);
    const widthPct = Math.max(2, ((endMs - startMs) / parentTotalMs) * 100);
    const progress = computePeriodProgress(node.startDate, node.endDate, todayIso);
    return {
      node,
      widthPct,
      progress,
      status: progress.status,
    };
  });

  const { activeIdx, nextIdx } = findCurrentAndNextIndex(enrichedChildren);

  const eyebrow = isAntardasha
    ? `Antardashas inside ${activeMd?.lord || 'Active'} Mahadasha`
    : `Pratyantardashas inside ${activeMd?.lord || 'Active'} › ${activeAd?.lord || ''}`;

  return (
    <div
      data-preview-slot={level}
      className="rounded-2xl border border-white/[0.14] bg-[#12151B]/78 backdrop-blur-md p-4 sm:p-5 space-y-3.5 text-[#FAF7F2] min-w-0"
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="space-y-0.5 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E6D6B8]">
            {eyebrow}
          </p>
          {parentNode && (
            <p className="text-xs sm:text-[13px] text-[#FAF7F2]/78">
              {formatDashaDateRange(parentNode.startDate, parentNode.endDate)} ·{' '}
              <span className="font-mono tabular-nums">
                {formatDurationLabel(parentNode.startDate, parentNode.endDate)}
              </span>
              {parentProgress ? (
                <>
                  {' '}
                  ·{' '}
                  <span className="font-mono tabular-nums text-[#E6D6B8]">
                    {formatDaysRemaining(parentProgress)}
                  </span>
                </>
              ) : null}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={dashaTrackerUrl}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold text-[#E6D6B8] hover:bg-white/[0.15] hover:text-[#FAF7F2] transition-colors whitespace-nowrap"
          >
            <span>Open in Dasha Tracker</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${level} preview`}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#FAF7F2]/80 hover:bg-white/[0.14] hover:text-[#FAF7F2] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {enrichedChildren.length === 0 ? (
        <p className="text-sm text-[#FAF7F2]/75">
          Sub-period breakdown is unavailable for this chart. Recompile the birth profile or open Dasha Tracker to inspect full periods.
        </p>
      ) : (
        <>
          {/* Display-only proportional ribbon */}
          <div
            className={`flex w-full ${
              isAntardasha ? 'h-6' : 'h-5'
            } rounded-xl overflow-hidden border border-white/[0.14] bg-white/[0.05]`}
          >
            {enrichedChildren.map((item, idx) => {
              const token = getGrahaAtmosphereToken(item.node.lord);
              const isCurrent = idx === activeIdx;
              return (
                <div
                  key={`${level}-bar-${item.node.lord}-${item.node.startDate}`}
                  title={`${item.node.lord}: ${formatDashaDateRange(
                    item.node.startDate,
                    item.node.endDate
                  )}`}
                  style={{
                    width: `${item.widthPct}%`,
                    backgroundColor:
                      item.status === 'future'
                        ? 'rgba(255, 255, 255, 0.04)'
                        : token.softTint,
                    borderRight: '1px solid rgba(255, 255, 255, 0.12)',
                  }}
                  className={`relative h-full flex items-center justify-center overflow-hidden ${
                    isCurrent ? 'ring-1 ring-inset ring-[#E6D6B8]/75 z-10' : ''
                  }`}
                >
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0"
                    style={{
                      width: `${item.progress.percentElapsed}%`,
                      background: `linear-gradient(90deg, ${token.highlight} 0%, ${token.orbCore} 100%)`,
                      opacity: isCurrent ? 0.36 : 0.16,
                    }}
                    aria-hidden="true"
                  />
                  {isAntardasha && item.widthPct >= 8 && (
                    <span
                      className="relative z-10 text-[10.5px] font-semibold truncate px-0.5"
                      style={{
                        color:
                          item.status === 'future'
                            ? 'rgba(250, 247, 242, 0.65)'
                            : token.orbCore,
                      }}
                    >
                      {item.node.lord}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Horizontal read-only sub-period card strip */}
          <div
            ref={scrollStripRef}
            className="relative flex items-stretch gap-2.5 overflow-x-auto pb-1 snap-x no-scrollbar"
          >
            {enrichedChildren.map((item, idx) => {
              const token = getGrahaAtmosphereToken(item.node.lord);
              const isCurrent = idx === activeIdx;
              const isNext = idx === nextIdx;

              return (
                <div
                  key={`${level}-card-${item.node.lord}-${item.node.startDate}`}
                  ref={isCurrent ? activeCardRef : undefined}
                  className={`snap-start shrink-0 ${
                    isAntardasha ? 'w-[176px] sm:w-[188px]' : 'w-[164px]'
                  } rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                    isCurrent
                      ? 'border-[#E6D6B8]/70 bg-white/[0.10] shadow-[0_0_24px_-10px_rgba(251,228,180,0.45)]'
                      : isNext
                      ? 'border-[#E6D6B8]/30 bg-white/[0.06]'
                      : 'border-white/[0.12] bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: token.orbCore }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-[#FAF7F2] truncate">
                        {item.node.lord}
                      </span>
                    </div>
                    <span
                      className={`font-mono tabular-nums text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${
                        isCurrent
                          ? 'text-[#E6D6B8]'
                          : isNext
                          ? 'text-[#E6D3B3]'
                          : 'text-[#FAF7F2]/55'
                      }`}
                    >
                      {isCurrent
                        ? `Active ${item.progress.percentElapsed.toFixed(0)}%`
                        : isNext
                        ? 'Up next'
                        : item.status === 'past'
                        ? '100%'
                        : '0%'}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-white/[0.12] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.progress.percentElapsed}%`,
                          background: `linear-gradient(90deg, ${token.highlight} 0%, ${token.orbCore} 100%)`,
                        }}
                      />
                    </div>
                    <p className="font-mono tabular-nums text-[11px] leading-snug text-[#FAF7F2]/80">
                      {formatDashaDate(item.node.startDate)}
                      <br />
                      {formatDashaDate(item.node.endDate)}
                    </p>
                    <p className="text-[10.5px] text-[#FAF7F2]/65">
                      {formatDurationLabel(item.node.startDate, item.node.endDate)}
                      {isCurrent ? ` · ${item.progress.daysRemaining}d left` : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export interface CompactActivePeriodDetailsDrawerProps {
  chart: ChartJsonLike;
  profileId: string;
  profileName?: string | null;
  birthDate?: string | null;
  chartVersion?: string | null;
  onClose?: () => void;
}

export const CompactActivePeriodDetailsDrawer: React.FC<
  CompactActivePeriodDetailsDrawerProps
> = ({ chart, profileId, profileName, birthDate, chartVersion, onClose }) => {
  const todayIso = useMemo(() => getTodayIsoUtc(), []);
  const timeline = useMemo(() => chart?.vimshottari?.timeline || [], [chart]);
  const resolvedBirthDate =
    birthDate || chart?.meta?.birthDate || timeline[0]?.startDate || null;

  const resolvedStack = useMemo(
    () => resolveDashaAtDate(timeline, todayIso, todayIso, resolvedBirthDate),
    [timeline, todayIso, resolvedBirthDate]
  );

  const selectedMd = resolvedStack.mahadasha;
  const selectedAd = resolvedStack.antardasha;
  const selectedPd = resolvedStack.pratyantardasha;

  const selectedAgeYears = useMemo(
    () => computeAgeAtDate(resolvedBirthDate, todayIso),
    [resolvedBirthDate, todayIso]
  );

  const focusedNode = selectedPd || selectedAd || selectedMd;
  const focusedProgress = useMemo(
    () =>
      focusedNode
        ? computePeriodProgress(focusedNode.startDate, focusedNode.endDate, todayIso)
        : null,
    [focusedNode, todayIso]
  );

  const selectedPlanetInsights = useMemo(() => {
    const lords = [selectedMd?.lord, selectedAd?.lord, selectedPd?.lord].filter(
      (x): x is string => Boolean(x)
    );
    return lords.map((lord, idx) => ({
      role:
        idx === 0
          ? 'Mahadasha Lord'
          : idx === 1
          ? 'Antardasha Lord'
          : 'Pratyantardasha Lord',
      insight: extractPlanetDashaInsight(lord, chart),
    }));
  }, [selectedMd?.lord, selectedAd?.lord, selectedPd?.lord, chart]);

  if (timeline.length === 0 || !selectedMd) {
    return (
      <div
        data-details-slot="true"
        className="rounded-2xl border border-white/[0.14] bg-[#12151B]/78 backdrop-blur-md p-4 sm:p-5 text-[#FAF7F2] space-y-2 min-w-0"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E6D6B8]">
            Active Life Period Unavailable
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close active period details"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#FAF7F2]/80 hover:bg-white/[0.14] hover:text-[#FAF7F2] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="text-sm text-[#FAF7F2]/78 leading-relaxed">
          Recompile this profile in{' '}
          <Link
            to="/app/profiles"
            className="font-semibold text-[#E6D6B8] underline underline-offset-4 hover:text-[#FAF7F2]"
          >
            Birth Charts
          </Link>{' '}
          to view natal lordships and planetary period details.
        </p>
      </div>
    );
  }

  const videosTopicSlug =
    selectedMd && selectedAd
      ? `vedic-dasha-${selectedMd.lord.toLowerCase()}-md-${selectedAd.lord.toLowerCase()}-ad`
      : `vedic-mahadasha-${selectedMd.lord.toLowerCase()}`;

  const exploreVideosUrl = buildExploreVideosUrl({
    profileId,
    lens: 'my_chart',
    category: 'dashas',
    topic: videosTopicSlug,
  });

  return (
    <div
      data-details-slot="true"
      className="rounded-2xl border border-white/[0.14] bg-[#12151B]/78 backdrop-blur-md p-4 sm:p-5 space-y-4 text-[#FAF7F2] min-w-0"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3.5 border-b border-white/[0.12] pb-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.14em] text-[#E6D6B8]">
              <Sparkles className="h-3.5 w-3.5 text-[#E6D6B8] shrink-0" />
              <span>Active Life Period</span>
            </span>
            {selectedAgeYears !== null && (
              <>
                <span aria-hidden="true" className="text-[#FAF7F2]/40">
                  ·
                </span>
                <span className="font-mono tabular-nums font-medium text-[#FAF7F2]/88">
                  Age {selectedAgeYears} yrs
                </span>
              </>
            )}
            {focusedProgress && (
              <>
                <span aria-hidden="true" className="text-[#FAF7F2]/40">
                  ·
                </span>
                <span
                  className={`font-semibold tabular-nums ${
                    focusedProgress.status === 'current'
                      ? 'text-[#7EE0B0]'
                      : focusedProgress.status === 'future'
                      ? 'text-[#E6D6B8]'
                      : 'text-[#FAF7F2]/70'
                  }`}
                >
                  {focusedProgress.status === 'current'
                    ? `Active Now (${focusedProgress.percentElapsed.toFixed(1)}%)`
                    : focusedProgress.status === 'future'
                    ? formatDaysRemaining(focusedProgress)
                    : 'Past Period'}
                </span>
              </>
            )}
          </div>

          <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#FAF7F2] leading-snug">
            {selectedMd.lord} Mahadasha
            {selectedAd ? ` · ${selectedAd.lord} Antardasha` : ''}
            {selectedPd ? ` · ${selectedPd.lord} Pratyantardasha` : ''}
          </h3>

          {focusedNode && (
            <p className="text-xs sm:text-[13px] text-[#FAF7F2]/78">
              Window:{' '}
              <span className="font-mono tabular-nums font-medium text-[#E6D6B8]">
                {formatDashaDateRange(focusedNode.startDate, focusedNode.endDate)}
              </span>{' '}
              <span className="text-[#FAF7F2]/70">
                ({formatDurationLabel(focusedNode.startDate, focusedNode.endDate)})
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close active period details"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#FAF7F2]/80 hover:bg-white/[0.14] hover:text-[#FAF7F2] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Level selector → 3 Active Lord Insight Cards & disclaimer → large centered bottom action row */}
      {(() => {
        const prominentBtnClass =
          'w-full lg:w-auto lg:min-w-[196px] min-h-[46px] sm:min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#C7AC7B] bg-[#D2BD96] px-6 sm:px-7 py-3 text-sm sm:text-[15px] font-semibold leading-none text-[#171512] hover:bg-[#DFCCA7] active:scale-[0.98] motion-reduce:transform-none transition-colors duration-150 ease-out whitespace-nowrap cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D2BD96]';
        const prominentIconClass = 'h-4 w-4 shrink-0 text-[#171512]';

        const cardsAndDisclaimer = (
          <div className="space-y-4">
            {/* 3 Active Lord Insight Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {selectedPlanetInsights.map(({ role, insight }) => {
                const token = getGrahaAtmosphereToken(insight.planet);
                const flags: string[] = [];
                if (insight.dignity) flags.push(insight.dignity);
                if (insight.isVargottama) flags.push('Vargottama');
                if (insight.isRetrograde) flags.push('Retrograde');
                if (insight.isCombust) flags.push('Combust');

                return (
                  <div
                    key={`${role}-${insight.planet}`}
                    className="rounded-xl border border-white/[0.12] bg-white/[0.05] p-4 space-y-2.5 min-w-0 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5 min-w-0">
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <span className="block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#FAF7F2]/65">
                            {role}
                          </span>
                          <div className="mt-1 flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: token.orbCore }}
                              aria-hidden="true"
                            />
                            <span className="text-base sm:text-lg font-semibold text-[#FAF7F2] truncate">
                              {insight.planet}
                            </span>
                          </div>
                        </div>
                        {insight.house !== null && (
                          <span className="rounded-lg bg-white/[0.10] border border-white/[0.12] px-2.5 py-1 font-mono tabular-nums text-xs font-semibold text-[#E6D6B8] shrink-0 whitespace-nowrap">
                            House {insight.house}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs sm:text-[13px] text-[#FAF7F2]/78 leading-snug">
                        {insight.sign && (
                          <p className="font-medium text-[#FAF7F2]">
                            {insight.sign}
                            {insight.dms ? ` · ${insight.dms}` : ''}
                          </p>
                        )}
                        {insight.nakshatra && (
                          <p>
                            {insight.nakshatra}
                            {insight.pada ? ` · Pada ${insight.pada}` : ''}
                          </p>
                        )}
                        <p>
                          {insight.ownedHouses.length > 0 ? (
                            <>
                              Rules{' '}
                              <span className="font-medium text-[#FAF7F2]">
                                {insight.ownedHouses.map((h) => formatOrdinal(h)).join(' & ')}{' '}
                                {insight.ownedHouses.length > 1 ? 'houses' : 'house'}
                              </span>
                            </>
                          ) : (
                            <span>Nodal amplifier (transmits dispositor)</span>
                          )}
                        </p>
                        {flags.length > 0 && (
                          <p className="text-xs font-medium text-[#E6D6B8]">
                            {flags.join(' · ')}
                          </p>
                        )}
                        {insight.kpSignifiesHouses.length > 0 && (
                          <p className="font-mono tabular-nums text-xs text-[#FAF7F2]/70">
                            KP Houses: {insight.kpSignifiesHouses.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <p className="pt-2 border-t border-white/[0.10] text-xs sm:text-[13px] text-[#FAF7F2]/75 leading-relaxed">
                      {insight.archetypeNote}.
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Deterministic Calculation Disclaimer */}
            <div className="flex items-start gap-2 text-xs text-[#FAF7F2]/65 pt-0.5 leading-relaxed">
              <Compass className="h-3.5 w-3.5 text-[#E6D6B8] shrink-0 mt-0.5" />
              <span>
                Deterministic Lahiri Vimshottari calculation (Sidereal / 365.2425d/yr). Planetary periods signal developmental timing themes rather than fixed outcomes.
              </span>
            </div>
          </div>
        );

        return (
          <DashaPeriodInterpretationPanel
            profileId={profileId}
            profileName={profileName || chart?.meta?.name || null}
            selectedMd={selectedMd}
            selectedAd={selectedAd}
            selectedPd={selectedPd}
            selectedDateIso={todayIso}
            themeVariant="violet"
            footerProminent
            middleSlot={cardsAndDisclaimer}
            leadingAction={
              <Link to={exploreVideosUrl} className={prominentBtnClass}>
                <PlayCircle className={prominentIconClass} aria-hidden="true" />
                <span>Explore Videos</span>
              </Link>
            }
            buildAskCouncilAction={(identity) => {
              const periodPrompt = `Interpret my active ${identity.subjectLabel} (${formatDashaDateRange(
                identity.startIsoDate,
                identity.endExclIsoDate
              )}${
                selectedAgeYears !== null ? `, around age ${selectedAgeYears} yrs` : ''
              }) for ${profileName || chart?.meta?.name || 'this chart'}. Focus on natal lordships, placement strength, and grounded practical timing themes.`;
              return (
                <Link
                  to={buildAskCouncilUrl({
                    profileId,
                    prompt: periodPrompt,
                    entityRef: `period:dasha:${identity.lordsDisplay.replace(/–/g, '-')}`,
                    chartVersion: chartVersion || chart?.meta?.ayanamsha || null,
                  })}
                  className={prominentBtnClass}
                >
                  <MessageSquare className={prominentIconClass} aria-hidden="true" />
                  <span>Ask Council</span>
                </Link>
              );
            }}
          />
        );
      })()}
    </div>
  );
};
