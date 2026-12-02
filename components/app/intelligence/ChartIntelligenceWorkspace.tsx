import React, { useCallback, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import AnalyticalSidebarNav from './AnalyticalSidebarNav';
import ContextualAnalyticalInspector from './ContextualAnalyticalInspector';
import { IntelligenceProvider, useIntelligence } from './IntelligenceContext';
import IntelligenceHeaderBar from './IntelligenceHeaderBar';
import IntelligenceViewRenderer from './IntelligenceViewRenderer';
import {
  resolvePillarAndView,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
} from './intelligenceTypes';

const WorkspaceShellInner: React.FC = () => {
  const { pillar: pillarParam, view: viewParam } = useParams<{
    pillar?: string;
    view?: string;
    profileId?: string;
  }>();
  const navigate = useNavigate();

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
  } = useIntelligence();

  const { pillar: activePillar, view: activeView } = resolvePillarAndView(
    pillarParam,
    viewParam,
    isLabMode
  );

  // Trigger slice fetch on view/profile/date/frame/lab change (overview is served by fetchSummary)
  useEffect(() => {
    if (!activeProfileId) return;
    if (activeView.sliceKey === 'overview') return;
    void loadSlice(activeView.sliceKey);
  }, [activeProfileId, activeView.sliceKey, loadSlice, targetDate, houseFrame, isLabMode]);

  const handleNavigateView = useCallback(
    (nextPillar: ChartIntelligencePillarId, nextView: ChartIntelligenceViewId) => {
      navigate(`/app/intelligence/${nextPillar}/${nextView}`);
    },
    [navigate]
  );

  const handleCrossNavigate = useCallback(
    (
      nextPillar: ChartIntelligencePillarId,
      nextView: ChartIntelligenceViewId,
      entityRef?: string
    ) => {
      navigate(`/app/intelligence/${nextPillar}/${nextView}`);
      if (entityRef) {
        openInspector(entityRef);
      }
    },
    [navigate, openInspector]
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

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex flex-col bg-[#FAF7F2] text-[#3D3830]">
      {isPreviewMode && (
        <div className="border-b border-[#B8965A]/25 bg-[#F7F0E2] px-4 py-2 text-center text-xs text-[#7D5E22]">
          Preview Sample Chart (Static Epistemic Dossier) — Sign in to evaluate your own saved birth charts.
        </div>
      )}

      <IntelligenceHeaderBar />

      <div className="flex flex-1 flex-col md:flex-row min-w-0">
        <AnalyticalSidebarNav
          activePillarId={activePillar.id}
          activeViewId={activeView.id}
          isLabMode={isLabMode}
          onNavigate={handleNavigateView}
        />

        <main className="flex-1 min-w-0 px-3.5 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1160px] space-y-5">
            {/* Active View Heading */}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B8275]">
                  {activePillar.label} · {activeView.label}
                </p>
                <h1 className="font-['Cormorant_Garamond',serif] text-2xl sm:text-3xl font-medium text-[#3D3830]">
                  {activeView.title}
                </h1>
                <p className="text-xs text-[#5C5449]">{activeView.plainEnglish}</p>
              </div>
              {summary?.cache && (
                <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#8B8275]">
                  {summary.cache.engineBundleVersion}
                </p>
              )}
            </div>

            {bannerError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/[0.05] px-4 py-3 text-xs text-[#7A3E36]">
                <span>{bannerError}</span>
                <button
                  type="button"
                  onClick={() => void retrySummary()}
                  className="rounded-lg border border-[#7A3E36]/30 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#7A3E36] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                >
                  Retry Summary
                </button>
              </div>
            )}

            {isLoadingView ? (
              <div className="space-y-4">
                <div className="h-40 w-full animate-pulse rounded-3xl bg-[#EAE3D7]/60" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="h-28 animate-pulse rounded-2xl bg-[#F1ECE3]" />
                  <div className="h-28 animate-pulse rounded-2xl bg-[#F1ECE3]" />
                  <div className="h-28 animate-pulse rounded-2xl bg-[#F1ECE3]" />
                </div>
              </div>
            ) : viewFatalError ? (
              <div className="rounded-3xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#7A3E36]">
                      Request Failed
                    </p>
                    <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
                      Unable to Load Analytical Data
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleRetryActiveView}
                    className="rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
                <p className="text-xs text-[#5C5449]">{viewFatalError}</p>
              </div>
            ) : !loadingProfiles && profiles.length === 0 ? (
              <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 space-y-3">
                <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
                  No Saved Birth Profiles Available
                </h3>
                <p className="text-xs text-[#5C5449]">
                  Create or activate a birth profile in Profiles before opening Chart Intelligence.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/app/profiles')}
                  className="rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                >
                  Open Profiles
                </button>
              </div>
            ) : (
              <IntelligenceViewRenderer
                viewId={activeView.id}
                sliceKey={activeView.sliceKey}
                data={sliceData}
                epistemic={activeSlice?.epistemic || null}
                bridge={
                  summary?.bridge && (!summary.profile?.id || summary.profile.id === activeProfileId)
                    ? summary.bridge
                    : null
                }
                houseFrame={houseFrame}
                isLabMode={Boolean(isLabMode && canUseLabMode && !isPreviewMode)}
                onInspectEntity={openInspector}
                onNavigateView={handleNavigateView}
              />
            )}
          </div>
        </main>
      </div>

      <ContextualAnalyticalInspector
        isOpen={inspectorOpen}
        loading={inspectorLoading}
        error={inspectorError}
        activeRef={activeInspectorRef}
        data={inspectorData}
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
  const initialProfileId = profileId || searchParams.get('profileId') || undefined;

  return (
    <IntelligenceProvider initialProfileId={initialProfileId}>
      <WorkspaceShellInner />
    </IntelligenceProvider>
  );
};

export default ChartIntelligenceWorkspace;
