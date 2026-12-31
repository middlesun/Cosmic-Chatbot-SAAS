import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Compass,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import ContextualAnalyticalInspector from '../intelligence/ContextualAnalyticalInspector';
import { IntelligenceProvider, useIntelligence } from '../intelligence/IntelligenceContext';
import {
  getViewLabel,
  getViewPlainEnglish,
  INTELLIGENCE_PILLARS,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
} from '../intelligence/intelligenceTypes';
import TimingIntelligenceWorkspace from '../intelligence/views/TimingIntelligenceWorkspace';
import type { YourTimeOpenTabFn } from './yourTimeTheme';

export interface YourTimeDeepTimingTabProps {
  handoffDateIso?: string | null;
  onConsumeHandoffDate?: () => void;
  onOpenTab?: YourTimeOpenTabFn;
}

const TIMING_PILLAR = INTELLIGENCE_PILLARS.find((p) => p.id === 'timing');
const TIMING_SUB_VIEWS: readonly IntelligenceViewDef[] = TIMING_PILLAR?.views ?? [];

type TimingSubViewId =
  | 'current-period-overview'
  | 'period-lord-deliverability'
  | 'convergence-and-windows'
  | 'temporal-evaluation';

const VALID_SUB_VIEW_IDS = new Set<string>(TIMING_SUB_VIEWS.map((v) => v.id));

function normalizeTimingSubView(raw: string): TimingSubViewId {
  if (raw === 'configuration-activation') return 'period-lord-deliverability';
  if (raw === 'temporal-windows') return 'convergence-and-windows';
  if (VALID_SUB_VIEW_IDS.has(raw)) return raw as TimingSubViewId;
  return 'current-period-overview';
}

interface InnerProps {
  handoffDateIso?: string | null;
  onConsumeHandoffDate?: () => void;
  onOpenTab?: YourTimeOpenTabFn;
}

const YourTimeDeepTimingInner: React.FC<InnerProps> = ({
  handoffDateIso,
  onConsumeHandoffDate,
  onOpenTab,
}) => {
  const navigate = useNavigate();
  const {
    activeProfileId,
    targetDate,
    setTargetDate,
    houseFrame,
    isLabMode,
    isPreviewMode,
    loadingProfiles,
    loadingSummary,
    loadingSlice,
    refreshing,
    error,
    profilesError,
    summaryError,
    preparingState,
    entitlementRequiredState,
    hasBootstrappedCurrentConfig,
    setActiveViewSliceKey,
    getCachedSlice,
    getSliceError,
    loadSlice,
    retryProfiles,
    retrySummary,
    checkSnapshotReady,
    retrySlice,
    refreshSnapshot,
    activeInspectorRef,
    inspectorOpen,
    inspectorLoading,
    inspectorError,
    inspectorData,
    openInspector,
    closeInspector,
  } = useIntelligence();

  const [activeSubView, setActiveSubView] = useState<TimingSubViewId>('current-period-overview');
  const subTabRefs = useRef<Partial<Record<TimingSubViewId, HTMLButtonElement | null>>>({});

  // Consume deliberate cross-tab handoff date once without overwriting targetDate on routine tab switches
  useEffect(() => {
    if (!handoffDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(handoffDateIso)) return;
    setTargetDate(handoffDateIso);
    onConsumeHandoffDate?.();
  }, [handoffDateIso, onConsumeHandoffDate, setTargetDate]);

  // Keep IntelligenceContext informed that all 4 sub-views share the single 'temporal' slice
  useEffect(() => {
    setActiveViewSliceKey('temporal');
  }, [setActiveViewSliceKey]);

  // Fetch the single shared 'temporal' slice once per (profile, targetDate, houseFrame)
  useEffect(() => {
    if (!activeProfileId) return;
    if (preparingState?.active || entitlementRequiredState?.active) return;
    if (!hasBootstrappedCurrentConfig) return;
    void loadSlice('temporal');
  }, [
    activeProfileId,
    entitlementRequiredState?.active,
    hasBootstrappedCurrentConfig,
    houseFrame,
    loadSlice,
    preparingState?.active,
    targetDate,
  ]);

  const activeViewDef = useMemo<IntelligenceViewDef | undefined>(
    () => TIMING_SUB_VIEWS.find((v) => v.id === activeSubView) ?? TIMING_SUB_VIEWS[0],
    [activeSubView]
  );

  const sliceOpts = useMemo(
    () => ({ houseFrame, targetDate }),
    [houseFrame, targetDate]
  );

  const temporalSlice = getCachedSlice('temporal', sliceOpts);
  const temporalSliceError = getSliceError('temporal', sliceOpts);
  const temporalData = useMemo(
    () =>
      temporalSlice?.data && typeof temporalSlice.data === 'object'
        ? (temporalSlice.data as Record<string, unknown>)
        : {},
    [temporalSlice?.data]
  );

  const handleNavigateView = useCallback(
    (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => {
      if (pillar === 'timing') {
        setActiveSubView(normalizeTimingSubView(view));
        return;
      }
      const query = activeProfileId ? `?profileId=${encodeURIComponent(activeProfileId)}` : '';
      navigate(`/app/intelligence/${pillar}/${view}${query}`);
    },
    [activeProfileId, navigate]
  );

  const handleCrossNavigate = useCallback(
    (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId, entityRef?: string) => {
      closeInspector();
      if (pillar === 'timing') {
        setActiveSubView(normalizeTimingSubView(view));
        if (entityRef) {
          openInspector(entityRef);
        }
        return;
      }
      const params = new URLSearchParams();
      if (activeProfileId) params.set('profileId', activeProfileId);
      if (entityRef) params.set('inspect', entityRef);
      const qs = params.toString();
      navigate(`/app/intelligence/${pillar}/${view}${qs ? `?${qs}` : ''}`);
    },
    [activeProfileId, closeInspector, navigate, openInspector]
  );

  const handleSubTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (TIMING_SUB_VIEWS.length === 0) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (currentIndex + 1) % TIMING_SUB_VIEWS.length;
    else if (e.key === 'ArrowLeft')
      nextIdx = (currentIndex - 1 + TIMING_SUB_VIEWS.length) % TIMING_SUB_VIEWS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TIMING_SUB_VIEWS.length - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    const targetId = normalizeTimingSubView(TIMING_SUB_VIEWS[nextIdx].id);
    setActiveSubView(targetId);
    subTabRefs.current[targetId]?.focus();
  };

  const observatoryUrl = `/app/intelligence/timing/${activeSubView}${
    activeProfileId ? `?profileId=${encodeURIComponent(activeProfileId)}` : ''
  }`;

  const topError = profilesError || summaryError || error;
  const isWaitingForSlice =
    !temporalSlice &&
    !temporalSliceError &&
    !entitlementRequiredState?.active &&
    !preparingState?.active &&
    !topError &&
    (loadingProfiles || loadingSummary || loadingSlice || !hasBootstrappedCurrentConfig);

  return (
    <div className="yt-violet yt-violet-deep rounded-2xl sm:rounded-3xl bg-[#171B21] p-4 sm:p-6 lg:p-7 space-y-5 shadow-[0_24px_60px_-28px_rgba(14,17,22,0.85)]">
      {/* Header Row: Title, Preview Notice, and Subtle Observatory Link */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D2BD96]">
              Deep Timing · Multi-Clock Intelligence
            </span>
            {isPreviewMode && (
              <span className="rounded-full bg-[#12151B] px-2.5 py-0.5 text-[10.5px] font-bold text-[#C4B5FD]">
                Sample Preview
              </span>
            )}
          </div>
          <h2 className="font-['Plus_Jakarta_Sans',sans-serif] font-extrabold text-xl sm:text-2xl tracking-[-0.02em] text-[#FAF7F2]">
            {activeViewDef ? getViewLabel(activeViewDef, isLabMode) : 'Deep Timing'}
          </h2>
          {activeViewDef && (
            <p className="text-xs sm:text-[13px] text-[#D9D2C5] leading-relaxed max-w-2xl">
              {getViewPlainEnglish(activeViewDef, isLabMode)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isPreviewMode && !entitlementRequiredState?.active && (
            <button
              type="button"
              disabled={refreshing || loadingSlice}
              onClick={() => void refreshSnapshot()}
              title="Refresh temporal snapshot"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#12151B] hover:bg-[#231B38] px-3 py-1.5 text-xs font-semibold text-[#D9D2C5] hover:text-[#FAF7F2] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#D2BD96] ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          )}
          <Link
            to={observatoryUrl}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#12151B] hover:bg-[#231B38] px-3.5 py-1.5 text-xs font-bold text-[#D2BD96] transition-colors whitespace-nowrap"
          >
            <span>Open in Chart Intelligence</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* 4 Sub-View Switcher (single shared 'temporal' slice — zero redundant roundtrips) */}
      <div
        role="tablist"
        aria-label="Deep Timing analytical views"
        className="flex items-center gap-1.5 overflow-x-auto yt-violet-scroll flex-nowrap rounded-2xl bg-[#101318] p-1.5"
      >
        {TIMING_SUB_VIEWS.map((view, idx) => {
          const normalizedId = normalizeTimingSubView(view.id);
          const isSelected = activeSubView === normalizedId;
          return (
            <button
              key={view.id}
              ref={(el) => {
                subTabRefs.current[normalizedId] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              title={getViewPlainEnglish(view, isLabMode)}
              onClick={() => setActiveSubView(normalizedId)}
              onKeyDown={(e) => handleSubTabKeyDown(e, idx)}
              className={`min-h-[40px] shrink-0 lg:flex-1 rounded-xl px-3.5 sm:px-4 py-2 text-xs whitespace-nowrap transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D2BD96]/70 ${
                isSelected
                  ? 'yt-brass-pill bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] font-bold text-[#171512] shadow-[inset_0_1px_0_rgba(255,250,235,0.6)]'
                  : 'font-semibold text-[#D9D2C5] hover:text-[#FAF7F2] hover:bg-white/[0.06]'
              }`}
            >
              {getViewLabel(view, isLabMode)}
            </button>
          );
        })}
      </div>

      {/* Preview Mode Banner */}
      {isPreviewMode && (
        <div className="rounded-2xl bg-[#12151B] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#D9D2C5]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 text-[#D2BD96] shrink-0" aria-hidden="true" />
            <span>
              Viewing deterministic sample data. Sign in to inspect your personal Dasha stacks, convergence windows, and life-event anchors.
            </span>
          </div>
          <Link
            to="/app/login"
            className="min-h-[34px] inline-flex items-center rounded-lg bg-[#D2BD96] px-3 py-1.5 text-xs font-bold text-[#171512] shrink-0 hover:brightness-105 transition-all"
          >
            Sign in
          </Link>
        </div>
      )}

      {/* State 1: Entitlement Required (402 / unactivated chart) */}
      {entitlementRequiredState?.active && (
        <div className="rounded-2xl bg-[#14181E] p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#231B38] text-[#D2BD96]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#D2BD96]">
                Chart Activation Required
              </p>
              <h3 className="text-lg font-bold text-[#FAF7F2]">
                Unlock Deep Timing for this birth profile
              </h3>
              <p className="text-sm text-[#D9D2C5] leading-relaxed max-w-xl">
                {entitlementRequiredState.message}
              </p>
              {entitlementRequiredState.creditsBalance != null && (
                <p className="text-xs text-[#A7A094] tabular-nums pt-0.5">
                  Activation cost: {entitlementRequiredState.activationCostCredits.toLocaleString()} credits · Available balance: {entitlementRequiredState.creditsBalance.toLocaleString()} credits
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={observatoryUrl}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#171512] hover:brightness-105 transition-all"
            >
              <Compass className="h-4 w-4 text-[#171512]" aria-hidden="true" />
              <span>Activate in Chart Intelligence</span>
            </Link>
            {onOpenTab && (
              <button
                type="button"
                onClick={() => onOpenTab('overview', { source: 'deep' })}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#12151B] hover:bg-[#231B38] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#D9D2C5] hover:text-[#FAF7F2] transition-colors cursor-pointer"
              >
                <span>Back to Overview</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* State 2: Snapshot Preparing (202 pending) */}
      {!entitlementRequiredState?.active && preparingState?.active && (
        <div className="rounded-2xl bg-[#14181E] p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#231B38] text-[#D2BD96]">
              <Clock className="h-5 w-5 animate-pulse" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#D2BD96]">
                Preparing Temporal Snapshot
              </p>
              <h3 className="text-lg font-bold text-[#FAF7F2]">
                Computing multi-clock periods and convergence windows…
              </h3>
              <p className="text-sm text-[#D9D2C5] leading-relaxed max-w-xl">
                {preparingState.message}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void checkSnapshotReady()}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-4 py-2 text-xs sm:text-sm font-bold text-[#171512] hover:brightness-105 transition-all cursor-pointer"
            >
              <RefreshCw className="h-4 w-4 text-[#171512]" aria-hidden="true" />
              <span>Check Ready Status</span>
            </button>
          </div>
        </div>
      )}

      {/* State 3: Error State (Profiles / Summary / Slice) */}
      {!entitlementRequiredState?.active &&
        !preparingState?.active &&
        (topError || temporalSliceError) && (
          <div
            role="alert"
            className="rounded-2xl bg-[rgba(90,33,38,0.38)] p-5 sm:p-6 space-y-3 text-[#FAF7F2]"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[#FCA5A5]">
                  Unable to load Deep Timing data
                </h3>
                <p className="text-xs sm:text-sm text-[#FAF7F2]/90 leading-relaxed">
                  {profilesError || summaryError || temporalSliceError || error}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (profilesError) void retryProfiles();
                  else if (summaryError) void retrySummary();
                  else void retrySlice('temporal', sliceOpts);
                }}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-[#12151B] hover:bg-[#231B38] px-4 py-2 text-xs font-bold text-[#FAF7F2] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#D2BD96]" aria-hidden="true" />
                <span>Try Again</span>
              </button>
              <Link
                to={observatoryUrl}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#12151B]/70 hover:bg-[#231B38] px-4 py-2 text-xs font-semibold text-[#D9D2C5] hover:text-[#FAF7F2] transition-colors"
              >
                <span>Open in Chart Intelligence</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

      {/* State 4: Loading Skeleton */}
      {isWaitingForSlice && (
        <div className="rounded-2xl bg-[#14181E] p-8 sm:p-12 text-center space-y-3">
          <Loader2
            className="h-6 w-6 text-[#D2BD96] animate-spin mx-auto"
            aria-hidden="true"
          />
          <p className="text-sm sm:text-base font-bold text-[#FAF7F2]">
            Loading multi-clock temporal intelligence…
          </p>
          <p className="text-xs text-[#A7A094] max-w-md mx-auto">
            Resolving active Dasha stacks, transit bindings, and separate Support / Constraint evidence channels.
          </p>
        </div>
      )}

      {/* State 5: Authoritative TimingIntelligenceWorkspace (Zero Duplication) */}
      {!entitlementRequiredState?.active &&
        !preparingState?.active &&
        !topError &&
        !temporalSliceError &&
        temporalSlice && (
          <div className="min-w-0 space-y-4">
            <TimingIntelligenceWorkspace
              destination={activeViewDef}
              viewId={activeSubView}
              data={temporalData}
              onInspectEntity={openInspector}
              onNavigateView={handleNavigateView}
            />

            <footer className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.08] text-[11px] text-[#A7A094]">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                <span>
                  Reflective deterministic guidance · Support &amp; Constraint kept strictly separate · No fabricated event probabilities
                </span>
              </div>
              <span className="tabular-nums text-[#D2BD96]">
                Shared temporal slice · {targetDate}
              </span>
            </footer>
          </div>
        )}

      {/* Scoped Contextual Analytical Inspector inside .yt-violet-deep */}
      <ContextualAnalyticalInspector
        isOpen={inspectorOpen}
        loading={inspectorLoading}
        error={inspectorError}
        activeRef={activeInspectorRef}
        data={inspectorData}
        isLabMode={isLabMode}
        onClose={closeInspector}
        onInspectEntity={openInspector}
        onCrossNavigate={handleCrossNavigate}
      />
    </div>
  );
};

export const YourTimeDeepTimingTab: React.FC<YourTimeDeepTimingTabProps> = ({
  handoffDateIso,
  onConsumeHandoffDate,
  onOpenTab,
}) => {
  const activeProfileCtx = useOptionalActiveProfile();
  const activeProfileId = activeProfileCtx?.activeProfileId || undefined;

  return (
    <IntelligenceProvider
      initialProfileId={activeProfileId}
      initialSliceKey="temporal"
      initialTargetDate={handoffDateIso || undefined}
    >
      <YourTimeDeepTimingInner
        handoffDateIso={handoffDateIso}
        onConsumeHandoffDate={onConsumeHandoffDate}
        onOpenTab={onOpenTab}
      />
    </IntelligenceProvider>
  );
};

export default YourTimeDeepTimingTab;
