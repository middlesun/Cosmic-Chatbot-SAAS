import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MessageSquare, X } from 'lucide-react';
import BirthChartFullView from './BirthChartFullView';
import ContextualAnalyticalInspector from './ContextualAnalyticalInspector';
import DiscoveryHighlightsStrip from './DiscoveryHighlightsStrip';
import { IntelligenceProvider, useIntelligence } from './IntelligenceContext';
import IntelligenceHeaderBar from './IntelligenceHeaderBar';
import IntelligenceViewRenderer from './IntelligenceViewRenderer';
import MyWorkspacesModal from './MyWorkspacesModal';
import type { PanelInstanceConfig } from './PanelShellCard';
import WorkstationCanvas from './WorkstationCanvas';
import { computeAnalyticalDiscoveries } from './discoveryEngine';
import {
  ALL_INTELLIGENCE_VIEWS,
  INTELLIGENCE_PILLARS,
  resolvePillarAndView,
  type ChartIntelligenceCategoryId,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
} from './intelligenceTypes';
import { PANEL_REGISTRY } from './panelRegistry';

const LAST_ROUTE_STORAGE_KEY = 'cc_ci_last_route_v1';

function resolvePanelDestination(panel: PanelInstanceConfig): IntelligenceViewDef | undefined {
  const meta = PANEL_REGISTRY[panel.panelTypeId];
  if (!meta) return undefined;

  if (panel.panelTypeId === 'life-domains' && panel.presetLens) {
    const lensMatch = ALL_INTELLIGENCE_VIEWS.find(
      (v) => v.categoryId === 'domains' && v.presetLens === panel.presetLens
    );
    if (lensMatch) return lensMatch;
  }

  if (panel.panelTypeId === 'yogas-doshas' && panel.presetLens === 'doshas') {
    const doshaMatch = ALL_INTELLIGENCE_VIEWS.find((v) => v.id === 'dosha-inventory');
    if (doshaMatch) return doshaMatch;
  }

  return ALL_INTELLIGENCE_VIEWS.find((v) => v.id === meta.destinationViewId);
}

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
  const [searchParams, setSearchParams] = useSearchParams();
  const seededEntityRefKey = useRef<string>('');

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
    workstationState,
    chartStyle,
    setChartStyle,
  } = useIntelligence();

  const [birthChartModalOpen, setBirthChartModalOpen] = useState(false);

  useEffect(() => {
    if (!birthChartModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBirthChartModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [birthChartModalOpen]);

  const activeProfileMeta = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || summary?.profile || null,
    [profiles, activeProfileId, summary?.profile]
  );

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

  // Auto-open Contextual Inspector when deep-linked from Chat with ?entityRef=...
  const deepLinkedEntityRef = searchParams.get('entityRef');
  useEffect(() => {
    if (!deepLinkedEntityRef || !activeProfileId) return;
    const key = `${activeProfileId}::${deepLinkedEntityRef}`;
    if (seededEntityRefKey.current === key) return;
    seededEntityRefKey.current = key;
    openInspector(deepLinkedEntityRef);

    const next = new URLSearchParams(searchParams);
    next.delete('entityRef');
    setSearchParams(next, { replace: true });
  }, [activeProfileId, deepLinkedEntityRef, openInspector, searchParams, setSearchParams]);

  // Trigger slice fetch for standard single-view mode (overview is served by fetchSummary)
  useEffect(() => {
    if (!activeProfileId || isWorkstationMode) return;
    if (activeView.sliceKey === 'overview') return;
    void loadSlice(activeView.sliceKey);
  }, [
    activeProfileId,
    activeView.sliceKey,
    houseFrame,
    isLabMode,
    isWorkstationMode,
    loadSlice,
    targetDate,
  ]);

  // Deduplicated unique slice loader for all mounted Workstation Canvas panels
  const neededWorkstationSlices = useMemo<ChartIntelligenceSliceKey[]>(() => {
    if (!isWorkstationMode) return [];
    const set = new Set<ChartIntelligenceSliceKey>();
    for (const panel of Object.values(workstationState.panelsById)) {
      const meta = PANEL_REGISTRY[panel.panelTypeId];
      if (!meta) continue;
      for (const sk of meta.sliceKeys) {
        if (sk !== 'overview') set.add(sk);
      }
    }
    return Array.from(set).sort();
  }, [isWorkstationMode, workstationState.panelsById]);

  const neededSlicesKey = neededWorkstationSlices.join(',');

  useEffect(() => {
    if (!activeProfileId || !isWorkstationMode || neededWorkstationSlices.length === 0) return;
    for (const sliceKey of neededWorkstationSlices) {
      void loadSlice(sliceKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfileId, houseFrame, isLabMode, isWorkstationMode, loadSlice, neededSlicesKey, targetDate]);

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
    Boolean(summary?.overview) &&
    (!summary?.profile?.id || summary.profile.id === activeProfileId);
  const sliceData: Record<string, unknown> =
    activeSlice?.data ||
    (activeView.sliceKey === 'overview' && hasMatchingOverview && summary ? summary.overview : {});

  const isLoadingView = isWorkstationMode
    ? loadingProfiles || (!hasMatchingOverview && loadingSummary)
    : loadingProfiles ||
      (!activeSlice && (loadingSlice || (activeView.sliceKey === 'overview' && loadingSummary)));

  const activeSliceError = getSliceError(activeView.sliceKey);
  const viewFatalError = isWorkstationMode
    ? profilesError || (!hasMatchingOverview ? summaryError : null)
    : profilesError ||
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
    if (isWorkstationMode || activeView.sliceKey === 'overview') {
      void retrySummary();
      return;
    }
    void retrySlice(activeView.sliceKey);
  }, [activeView.sliceKey, isWorkstationMode, profilesError, retryProfiles, retrySlice, retrySummary]);

  const discoveries = useMemo(
    () => computeAnalyticalDiscoveries(summary, getCachedSlice),
    [summary, getCachedSlice]
  );

  const effectiveLabMode = Boolean(isLabMode && canUseLabMode && !isPreviewMode);
  const activeBridge =
    summary?.bridge && (!summary.profile?.id || summary.profile.id === activeProfileId)
      ? summary.bridge
      : null;

  const renderPanelContent = useCallback(
    (panel: PanelInstanceConfig) => {
      const meta = PANEL_REGISTRY[panel.panelTypeId] || PANEL_REGISTRY['planetary-strength'];
      const sliceKey = meta.sliceKeys[0] || 'planets';
      const destination = resolvePanelDestination(panel);

      if (sliceKey === 'overview') {
        if (!hasMatchingOverview || !summary) {
          return (
            <div className="space-y-3 py-4">
              <div className="h-24 animate-pulse rounded-2xl bg-[#EBE5DA]/80" />
              <div className="h-16 animate-pulse rounded-2xl bg-[#EBE5DA]/60" />
            </div>
          );
        }
        return (
          <IntelligenceViewRenderer
            viewId="synthesis"
            destination={destination}
            sliceKey="overview"
            data={summary.overview}
            epistemic={null}
            bridge={activeBridge}
            houseFrame={houseFrame}
            isLabMode={effectiveLabMode}
            onInspectEntity={openInspector}
            onNavigateView={handleNavigateView}
          />
        );
      }

      const panelSlice = getCachedSlice(sliceKey);
      const panelError = getSliceError(sliceKey);

      if (!panelSlice) {
        if (panelError) {
          return (
            <div className="rounded-2xl border border-[#A65349]/25 bg-[#FAF7F2] p-4 space-y-2">
              <p className="text-xs font-medium text-[#A65349]">{panelError}</p>
              <button
                type="button"
                onClick={() => void retrySlice(sliceKey)}
                className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
              >
                Retry Panel
              </button>
            </div>
          );
        }
        return (
          <div className="space-y-3 py-4">
            <div className="h-24 animate-pulse rounded-2xl bg-[#EBE5DA]/80" />
            <div className="h-16 animate-pulse rounded-2xl bg-[#EBE5DA]/60" />
          </div>
        );
      }

      return (
        <IntelligenceViewRenderer
          viewId={meta.rendererViewId}
          destination={destination}
          sliceKey={sliceKey}
          data={panelSlice.data}
          epistemic={panelSlice.epistemic}
          bridge={activeBridge}
          houseFrame={houseFrame}
          isLabMode={effectiveLabMode}
          onInspectEntity={openInspector}
          onNavigateView={handleNavigateView}
        />
      );
    },
    [
      activeBridge,
      effectiveLabMode,
      getCachedSlice,
      getSliceError,
      handleNavigateView,
      hasMatchingOverview,
      houseFrame,
      openInspector,
      retrySlice,
      summary,
    ]
  );

  return (
    <div
      className={`ci-workspace ci-font-size-${fontSizeMode} h-full min-h-0 flex flex-col bg-[#FAF7F2] text-[#3D3830] overflow-hidden`}
    >
      {isPreviewMode && (
        <div className="shrink-0 border-b border-[#B8965A]/25 bg-[#F1ECE3]/85 px-4 py-1.5 text-center text-xs text-[#5C5449]">
          Preview Sample Chart — Switch between sample profiles or test Investigative Presets. Sign in to save custom workspaces.
        </div>
      )}

      <IntelligenceHeaderBar
        activePillarId={activePillar.id}
        activeViewId={activeView.id}
        onNavigate={handleNavigateCategory}
        onOpenBirthChart={() => setBirthChartModalOpen(true)}
      />

      <main className="flex-1 min-w-0 h-full min-h-0 overflow-y-auto bg-[#FAF7F2] px-3.5 py-3.5 sm:px-6 sm:py-4">
        <div
          className={`mx-auto ${
            isWorkstationMode ? 'max-w-[1480px]' : 'max-w-[1360px]'
          } space-y-4 pb-8`}
        >
          {/* Compact Active View Heading */}
          {!isWorkstationMode && (
            <div className="flex flex-wrap items-end justify-between gap-2.5 border-b border-[#3D3830]/12 pb-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  {activePillar.label} / {activeView.label}
                </p>
                <h1 className="ci-serif-display text-[25px] sm:text-[30px] font-semibold tracking-tight text-[#3D3830] leading-tight [text-wrap:balance]">
                  {activeView.title}
                </h1>
                <p className="text-[12.5px] text-[#5C5449] leading-snug max-w-3xl">
                  {activeView.plainEnglish}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isPreviewMode && activeProfileId && !activePillar.adminOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      const resolvedChartVersion =
                        summary?.cache?.natalCacheIdentityHash &&
                        summary?.cache?.engineBundleVersion
                          ? `${summary.cache.engineBundleVersion}:${summary.cache.natalCacheIdentityHash.slice(
                              0,
                              16
                            )}:${summary.profile?.updated_at || 'v0'}`
                          : summary?.cache?.natalCacheIdentityHash || '';
                      const query = new URLSearchParams({
                        pillar: 'council',
                        new: '1',
                        profileId: activeProfileId,
                        prompt: `Walk me through ${activeView.title} in my birth chart — highlight what matters most right now.`,
                      });
                      if (activeInspectorRef) {
                        query.set('entityRef', activeInspectorRef);
                      }
                      if (resolvedChartVersion) {
                        query.set('chartVersion', resolvedChartVersion);
                      }
                      navigate(`/app/chat?${query.toString()}`);
                    }}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#B8965A]" />
                    <span>Ask in Chat</span>
                  </button>
                )}

                {effectiveLabMode && summary?.cache && (
                  <p className="ci-num tabular-nums text-[10.5px] font-medium text-[#8B8275] shrink-0">
                    {summary.cache.engineBundleVersion}
                  </p>
                )}
              </div>
            </div>
          )}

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
            <div className="rounded-3xl border border-[#9E4438]/25 bg-[#FDFBF7] p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E4438]">
                    Request Failed
                  </p>
                  <h3 className="ci-serif-display text-2xl font-semibold text-[#3D3830]">
                    Unable to Load Analytical Data
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleRetryActiveView}
                  className="rounded-xl bg-[#25221E] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#332E28] transition-colors cursor-pointer"
                >
                  Retry
                </button>
              </div>
              <p className="text-xs text-[#5C5449]">{viewFatalError}</p>
            </div>
          ) : !loadingProfiles && profiles.length === 0 ? (
            <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 space-y-3">
              <h3 className="ci-serif-display text-2xl font-semibold text-[#3D3830]">
                No Saved Birth Profiles Available
              </h3>
              <p className="text-xs text-[#5C5449]">
                Create or activate a birth profile in Profiles before opening Chart Intelligence.
              </p>
              <button
                type="button"
                onClick={() => navigate('/app/profiles')}
                className="rounded-xl bg-[#25221E] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#332E28] transition-colors cursor-pointer"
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
              bridge={activeBridge}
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

      <MyWorkspacesModal />

      {birthChartModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ci-birth-chart-modal-title"
        >
          <div
            aria-hidden="true"
            onClick={() => setBirthChartModalOpen(false)}
            className="fixed inset-0 bg-[#3D3830]/45 backdrop-blur-[2px] transition-opacity"
          />

          <div className="relative z-10 flex h-full max-h-[90dvh] w-[96vw] max-w-[1380px] flex-col overflow-hidden rounded-3xl border border-[#DED6C8] bg-[#FAF7F2] text-[#3D3830] shadow-2xl">
            <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C8] bg-[#F1ECE3]/90 backdrop-blur-md px-4 py-3 sm:px-6">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  Complete Original Birth Chart Engine · D1–D60
                </p>
                <h2
                  id="ci-birth-chart-modal-title"
                  className="ci-serif-display text-xl sm:text-2xl font-semibold tracking-tight text-[#3D3830] truncate"
                >
                  {activeProfileMeta?.short_name?.trim() || activeProfileMeta?.name || 'Birth Chart'}
                </h2>
                {activeProfileMeta && (
                  <p className="ci-num tabular-nums text-[11px] text-[#5C5449] truncate">
                    {activeProfileMeta.birth_date} · {activeProfileMeta.birth_time} ·{' '}
                    {activeProfileMeta.birth_city}
                    {activeProfileMeta.birth_country ? `, ${activeProfileMeta.birth_country}` : ''}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="Kundli diagram style"
                  className="inline-flex items-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={chartStyle === 'north'}
                    onClick={() => setChartStyle('north')}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      chartStyle === 'north'
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    North
                  </button>
                  <button
                    type="button"
                    aria-pressed={chartStyle === 'south'}
                    onClick={() => setChartStyle('south')}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      chartStyle === 'south'
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    South
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setBirthChartModalOpen(false)}
                  aria-label="Close Birth Chart modal"
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449] hover:border-[#A68B5E] hover:text-[#3D3830] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 sm:px-6 sm:py-5">
              <BirthChartFullView initialVedicTab="chart" compactHeader />
            </div>
          </div>
        </div>
      )}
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

  const rawDate = searchParams.get('targetDateIso');
  const initialTargetDate =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;

  const rawFrame = searchParams.get('houseFrame');
  const initialHouseFrame: ChartIntelligenceHouseFrame | undefined =
    rawFrame === 'whole_sign' || rawFrame === 'sripati' || rawFrame === 'placidus'
      ? rawFrame
      : undefined;

  return (
    <IntelligenceProvider
      initialProfileId={initialProfileId}
      initialTargetDate={initialTargetDate}
      initialHouseFrame={initialHouseFrame}
    >
      <WorkspaceShellInner routeCategoryCandidate={routeCategoryCandidate} />
    </IntelligenceProvider>
  );
};

export default ChartIntelligenceWorkspace;
