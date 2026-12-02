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
    summary,
    getCachedSlice,
    loadSlice,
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
    summary?.overview &&
    (!summary.profile?.id || summary.profile.id === activeProfileId);
  const sliceData: Record<string, unknown> =
    activeSlice?.data || (hasMatchingOverview ? summary.overview : {});

  const isLoadingView =
    loadingProfiles ||
    (!activeSlice && (loadingSlice || (activeView.sliceKey === 'overview' && loadingSummary)));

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

            {error && (
              <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/[0.05] px-4 py-3 text-xs text-[#7A3E36]">
                {error}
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
            ) : (
              <IntelligenceViewRenderer
                viewId={activeView.id}
                sliceKey={activeView.sliceKey}
                data={sliceData}
                epistemic={activeSlice?.epistemic || null}
                bridge={summary?.bridge || null}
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
