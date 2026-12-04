import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ContextualAnalyticalInspector from './ContextualAnalyticalInspector';
import { IntelligenceProvider, useIntelligence } from './IntelligenceContext';
import IntelligenceHeaderBar from './IntelligenceHeaderBar';
import IntelligenceViewRenderer from './IntelligenceViewRenderer';
import DiscoveryHighlightsStrip from './DiscoveryHighlightsStrip';
import WorkstationCanvas from './WorkstationCanvas';
import type { PanelInstanceConfig } from './PanelShellCard';
import { computeAnalyticalDiscoveries } from './discoveryEngine';
import {
  ALL_INTELLIGENCE_VIEWS,
  INTELLIGENCE_PILLARS,
  resolvePillarAndView,
  type ChartIntelligenceCategoryId,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
} from './intelligenceTypes';

const LAST_ROUTE_STORAGE_KEY = 'cc_ci_last_route_v1';

interface WorkspaceShellInnerProps {
  routeCategoryCandidate?: string;
}

const WorkspaceShellInner: React.FC<WorkspaceShellInnerProps> = ({
  routeCategoryCandidate,
}) => {
  const { pillar: pillarParam, view: viewParam } = useParams<{
    pillar?: string;
    view?: string;
    profileId?: string;
  }>();
  const navigate = useNavigate();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const {
    profiles,
    activeProfileId,
    targetDate,
    houseFrame,
    isLabMode,
    canUseLabMode,
    isPreviewMode,
    loadingProfiles,
    loadingSummary,
    loadingSlice,
    error,
    profilesError,
    summaryError,
    getSliceError,
    summary,
    getCachedSlice,
    loadSlice,
    retryProfiles,
    retrySummary,
    retrySlice,
    activeInspectorRef,
    inspectorOpen,
    inspectorLoading,
    inspectorError,
    inspectorData,
    openInspector,
    closeInspector,
    fontSizeMode,
    isWorkstationMode,
  } = useIntelligence();

  // Resolve target category/view, restoring last destination when opening bare /app/intelligence
  let effectivePillarParam = pillarParam || routeCategoryCandidate;
  let effectiveViewParam = viewParam;
  if (!effectivePillarParam && !effectiveViewParam) {
    try {
      const saved = localStorage.getItem(LAST_ROUTE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { pillar?: string; view?: string };
        if (parsed?.pillar && parsed?.view) {
          effectivePillarParam = parsed.pillar;
          effectiveViewParam = parsed.view;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const { pillar: activePillar, view: activeView } = resolvePillarAndView(
    effectivePillarParam,
    effectiveViewParam,
    isLabMode
  );

  // Persist last active destination (excluding Lab views when Lab mode is off)
  useEffect(() => {
    if (activePillar.adminOnly && !isLabMode) return;
    try {
      localStorage.setItem(
        LAST_ROUTE_STORAGE_KEY,
        JSON.stringify({ pillar: activePillar.id, view: activeView.id })
      );
    } catch {
      // ignore storage errors
    }
  }, [activePillar.adminOnly, activePillar.id, activeView.id, isLabMode]);

  // Trigger slice fetch on view/profile/date/frame/lab change (overview is served by fetchSummary)
  useEffect(() => {
    if (!activeProfileId) return;
    if (activeView.sliceKey === 'overview') return;
    void loadSlice(activeView.sliceKey);
  }, [activeProfileId, activeView.sliceKey, loadSlice, targetDate, houseFrame, isLabMode]);

  const handleNavigateView = useCallback(
    (nextPillar: ChartIntelligencePillarId, nextView: ChartIntelligenceViewId) => {
      const resolved = resolvePillarAndView(nextPillar, nextView, isLabMode);
      navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}`);
    },
    [isLabMode, navigate]
  );

  const handleNavigateCategory = useCallback(
    (nextCategory: ChartIntelligenceCategoryId, nextView: ChartIntelligenceViewId) => {
      const resolved = resolvePillarAndView(nextCategory, nextView, isLabMode);
      navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}`);
    },
    [isLabMode, navigate]
  );

  const handleCrossNavigate = useCallback(
    (
      nextPillar: ChartIntelligencePillarId,
      nextView: ChartIntelligenceViewId,
      entityRef?: string
    ) => {
      const resolved = resolvePillarAndView(nextPillar, nextView, isLabMode);
      navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}`);
      if (entityRef) {
        openInspector(entityRef);
      }
    },
    [isLabMode, navigate, openInspector]
  );

  const activeSlice = getCachedSlice(activeView.sliceKey);
  const hasMatchingOverview =
    activeView.sliceKey === 'overview' &&
    Boolean(summary?.overview) &&
    (!summary?.profile?.id || summary.profile.id === activeProfileId);
  const sliceData: Record<string, unknown> =
    activeSlice?.data || (hasMatchingOverview && summary ? summary.overview : {});

  const isLoadingView =
    loadingProfiles ||
    (!activeSlice && (loadingSlice || (activeView.sliceKey === 'overview' && loadingSummary)));

  const activeSliceError = getSliceError(activeView.sliceKey);
  const viewFatalError =
    profilesError ||
    (activeView.sliceKey === 'overview'
      ? !hasMatchingOverview
        ? summaryError
        : null
      : !activeSlice
      ? activeSliceError
      : null);

  const bannerError = !viewFatalError ? error : null;

  const handleRetryActiveView = useCallback(() => {
    if (profilesError) {
      void retryProfiles();
      return;
    }
    if (activeView.sliceKey === 'overview') {
      void retrySummary();
      return;
    }
    void retrySlice(activeView.sliceKey);
  }, [activeView.sliceKey, profilesError, retryProfiles, retrySlice, retrySummary]);

  const discoveries = useMemo(
    () => computeAnalyticalDiscoveries(summary, getCachedSlice),
    [summary, getCachedSlice]
  );

  const effectiveLabMode = Boolean(isLabMode && canUseLabMode && !isPreviewMode);

  const renderPanelContent = (panel: PanelInstanceConfig) => {
    const sliceKey =
      panel.panelTypeId === 'house-matrix'
        ? 'houses'
        : panel.panelTypeId === 'divisional-comparison'
        ? 'vargas'
        : panel.panelTypeId === 'life-domains'
        ? 'domains'
        : panel.panelTypeId === 'timing-intelligence'
        ? 'temporal'
        : panel.panelTypeId === 'conflict-reconciliation'
        ? 'conflicts'
        : panel.panelTypeId === 'structural-cores'
        ? 'structural'
        : 'planets';

    const panelSlice = getCachedSlice(sliceKey as any);
    const panelData = panelSlice?.data || sliceData;

    return (
      <IntelligenceViewRenderer
        viewId={
          panel.panelTypeId === 'house-matrix'
            ? 'houses'
            : panel.panelTypeId === 'divisional-comparison'
            ? 'vargas'
            : panel.panelTypeId === 'life-domains'
            ? 'domains'
            : panel.panelTypeId === 'timing-intelligence'
            ? 'verification'
            : panel.panelTypeId === 'conflict-reconciliation'
            ? 'conflicts'
            : panel.panelTypeId === 'structural-cores'
            ? 'criticality'
            : 'planets'
        }
        sliceKey={sliceKey as any}
        data={panelData}
        epistemic={panelSlice?.epistemic || activeSlice?.epistemic || null}
        bridge={summary?.bridge || null}
        houseFrame={houseFrame}
        isLabMode={effectiveLabMode}
        onInspectEntity={openInspector}
        onNavigateView={handleNavigateView}
      />
    );
  };

  return (
    <div className={`ci-workspace ci-font-size-${fontSizeMode} h-full min-h-0 flex flex-col bg-[#F7F4EE] text-[#302E29] overflow-hidden`}>
      {isPreviewMode && (
        <div className="shrink-0 border-b border-[#A68B5E]/25 bg-[#E9DDC7]/60 px-4 py-1.5 text-center text-xs text-[#716B60]">
          Preview Sample Chart — Sign in to explore your own saved birth charts.
        </div>
      )}

      <IntelligenceHeaderBar
        activePillarId={activePillar.id}
        activeViewId={activeView.id}
        onNavigate={handleNavigateCategory}
      />

      <main className="flex-1 min-w-0 h-full min-h-0 overflow-y-auto bg-[#F7F4EE] px-3.5 py-3.5 sm:px-6 sm:py-4">
        <div className="mx-auto max-w-[1360px] space-y-4 pb-8">
          {/* Compact Active View Heading */}
          <div className="flex flex-wrap items-end justify-between gap-2.5 border-b border-[#DED6C8]/80 pb-2.5">
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#716B60]">
                {activePillar.label} / {activeView.label}
              </p>
              <h1 className="ci-display text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#302E29] leading-tight [text-wrap:balance]">
                {activeView.title}
              </h1>
              <p className="text-[12.5px] text-[#5C5449] leading-snug max-w-3xl">
                {activeView.plainEnglish}
              </p>
            </div>

            {effectiveLabMode && summary?.cache && (
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-medium text-[#716B60] shrink-0">
                {summary.cache.engineBundleVersion}
              </p>
            )}
          </div>

          {/* Deterministic Analytical Discovery Layer */}
          <DiscoveryHighlightsStrip
            discoveries={discoveries}
            onNavigateView={(viewId) => {
              const targetView = ALL_INTELLIGENCE_VIEWS.find((v) => v.id === viewId);
              if (targetView) {
                handleNavigateCategory(targetView.categoryId, targetView.id);
              }
            }}
            onInspectEntity={openInspector}
          />

            {bannerError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#A65349]/30 bg-[#A65349]/[0.06] px-4 py-3 text-xs text-[#A65349]">
                <span>{bannerError}</span>
                <button
                  type="button"
                  onClick={() => void retrySummary()}
                  className="rounded-lg border border-[#A65349]/30 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#A65349] hover:bg-[#EBE5DA] transition-colors cursor-pointer"
                >
                  Retry Summary
                </button>
              </div>
            )}

            {isLoadingView ? (
              <div className="space-y-4">
                <div className="h-40 w-full animate-pulse rounded-3xl bg-[#EBE5DA]/80" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="h-28 animate-pulse rounded-2xl bg-[#EBE5DA]/60" />
                  <div className="h-28 animate-pulse rounded-2xl bg-[#EBE5DA]/60" />
                  <div className="h-28 animate-pulse rounded-2xl bg-[#EBE5DA]/60" />
                </div>
              </div>
            ) : viewFatalError ? (
              <div className="rounded-3xl border border-[#A65349]/25 bg-[#FDFBF7] p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A65349]">
                      Request Failed
                    </p>
                    <h3 className="ci-display text-xl font-semibold text-[#302E29]">
                      Unable to Load Analytical Data
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleRetryActiveView}
                    className="rounded-xl bg-[#37342E] px-4 py-2 text-xs font-medium text-[#F7F4EE] hover:bg-[#302E29] transition-colors cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
                <p className="text-xs text-[#716B60]">{viewFatalError}</p>
              </div>
            ) : !loadingProfiles && profiles.length === 0 ? (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-6 space-y-3">
                <h3 className="ci-display text-xl font-semibold text-[#302E29]">
                  No Saved Birth Profiles Available
                </h3>
                <p className="text-xs text-[#716B60]">
                  Create or activate a birth profile in Profiles before opening Chart Intelligence.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/app/profiles')}
                  className="rounded-xl bg-[#37342E] px-4 py-2 text-xs font-medium text-[#F7F4EE] hover:bg-[#302E29] transition-colors cursor-pointer"
                >
                  Open Profiles
                </button>
              </div>
            ) : isWorkstationMode ? (
              <WorkstationCanvas renderPanelContent={renderPanelContent} />
            ) : (
              <IntelligenceViewRenderer
                viewId={activeView.rendererViewId}
                destination={activeView}
                sliceKey={activeView.sliceKey}
                data={sliceData}
                epistemic={activeSlice?.epistemic || null}
                bridge={
                  summary?.bridge && (!summary.profile?.id || summary.profile.id === activeProfileId)
                    ? summary.bridge
                    : null
                }
                houseFrame={houseFrame}
                isLabMode={effectiveLabMode}
                onInspectEntity={openInspector}
                onNavigateView={handleNavigateView}
              />
            )}
          </div>
        </main>

      <ContextualAnalyticalInspector
        isOpen={inspectorOpen}
        loading={inspectorLoading}
        error={inspectorError}
        activeRef={activeInspectorRef}
        data={inspectorData}
        isLabMode={effectiveLabMode}
        onClose={closeInspector}
        onInspectEntity={openInspector}
        onCrossNavigate={handleCrossNavigate}
      />
    </div>
  );
};

const ChartIntelligenceWorkspace: React.FC = () => {
  const { profileId } = useParams<{ profileId?: string }>();
  const [searchParams] = useSearchParams();

  // Distinguish /app/intelligence/:categorySlug from /app/intelligence/:profileId
  const normalizedSegment = String(profileId || '').trim().toLowerCase();
  const isCategorySlug = INTELLIGENCE_PILLARS.some((p) => p.id === normalizedSegment);

  const initialProfileId =
    (!isCategorySlug && profileId) || searchParams.get('profileId') || undefined;
  const routeCategoryCandidate = isCategorySlug ? normalizedSegment : undefined;

  return (
    <IntelligenceProvider initialProfileId={initialProfileId}>
      <WorkspaceShellInner routeCategoryCandidate={routeCategoryCandidate} />
    </IntelligenceProvider>
  );
};

export default ChartIntelligenceWorkspace;
