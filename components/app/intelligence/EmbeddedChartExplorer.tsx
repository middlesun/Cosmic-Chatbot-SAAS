import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  Lock,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import AnalyticalKundliPanel from './AnalyticalKundliPanel';
import BirthChartFullView from './BirthChartFullView';
import ContextualAnalyticalInspector from './ContextualAnalyticalInspector';
import { IntelligenceProvider, useIntelligence } from './IntelligenceContext';
import IntelligenceViewRenderer from './IntelligenceViewRenderer';
import { ModuleTabBar } from './ui/ModuleTabBar';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import {
  ALL_INTELLIGENCE_VIEWS,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
} from './intelligenceTypes';

export interface EmbeddedChartExplorerProps {
  isOpen: boolean;
  profileId: string | null;
  profileLabel?: string | null;
  expectedChartVersion?: string | null;
  initialEntityRef?: string | null;
  initialSliceKey?: ChartIntelligenceSliceKey | null;
  initialPillarId?: string | null;
  initialViewId?: string | null;
  onClose: () => void;
  onAskAboutEntity: (payload: {
    entityRef: string;
    label: string;
    chartVersion: string | null;
    prompt: string;
  }) => void;
}

interface ExplorerTabDef {
  id: string;
  label: string;
  sliceKey: ChartIntelligenceSliceKey;
  pillarId: ChartIntelligencePillarId;
  viewId: ChartIntelligenceViewId;
}

const EXPLORER_TABS: readonly ExplorerTabDef[] = [
  {
    id: 'overview',
    label: 'Overview',
    sliceKey: 'overview',
    pillarId: 'overview',
    viewId: 'chart-intelligence-overview',
  },
  {
    id: 'birth_chart',
    label: 'Birth Chart',
    sliceKey: 'overview',
    pillarId: 'overview',
    viewId: 'chart-intelligence-overview',
  },
  {
    id: 'planets',
    label: 'Planets',
    sliceKey: 'planets',
    pillarId: 'planets',
    viewId: 'planet-by-planet-explorer',
  },
  {
    id: 'houses',
    label: 'Houses',
    sliceKey: 'houses',
    pillarId: 'houses',
    viewId: 'house-overview',
  },
  {
    id: 'yogas_doshas',
    label: 'Yogas & Doshas',
    sliceKey: 'yogas_doshas',
    pillarId: 'yogas-doshas',
    viewId: 'qualified-yoga-inventory',
  },
  {
    id: 'deliverability',
    label: 'Deliverability',
    sliceKey: 'deliverability',
    pillarId: 'potential',
    viewId: 'functional-expression-pathways',
  },
  {
    id: 'domains',
    label: 'Domains',
    sliceKey: 'domains',
    pillarId: 'domains',
    viewId: 'life-domain-overview',
  },
  {
    id: 'temporal',
    label: 'Timing',
    sliceKey: 'temporal',
    pillarId: 'timing',
    viewId: 'current-period-overview',
  },
  {
    id: 'evidence',
    label: 'Reliability',
    sliceKey: 'conflicts',
    pillarId: 'reliability',
    viewId: 'conflict-reconciliation',
  },
];

const HOUSE_FRAME_OPTIONS: ReadonlyArray<{
  value: ChartIntelligenceHouseFrame;
  label: string;
}> = [
  { value: 'whole_sign', label: 'Whole-Sign' },
  { value: 'sripati', label: 'Sripati' },
  { value: 'placidus', label: 'KP Placidus' },
];

function resolveInitialTabId(params: {
  initialEntityRef?: string | null;
  initialSliceKey?: ChartIntelligenceSliceKey | null;
  initialPillarId?: string | null;
}): string {
  const { initialEntityRef, initialSliceKey, initialPillarId } = params;
  if (initialSliceKey) {
    const bySlice = EXPLORER_TABS.find((t) => t.sliceKey === initialSliceKey);
    if (bySlice) return bySlice.id;
    if (initialSliceKey === 'ascendant') return 'overview';
    if (initialSliceKey === 'modifications') return 'yogas_doshas';
    if (initialSliceKey === 'dependability') return 'evidence';
  }
  if (initialEntityRef) {
    if (initialEntityRef.startsWith('planet:')) return 'planets';
    if (initialEntityRef.startsWith('house:')) return 'houses';
    if (
      initialEntityRef.startsWith('config:') ||
      initialEntityRef.startsWith('yoga:') ||
      initialEntityRef.startsWith('dosha:')
    ) {
      return 'yogas_doshas';
    }
    if (initialEntityRef.startsWith('pathway:')) return 'deliverability';
    if (initialEntityRef.startsWith('domain:')) return 'domains';
    if (
      initialEntityRef.startsWith('period:') ||
      initialEntityRef.startsWith('transit:') ||
      initialEntityRef.startsWith('phase:') ||
      initialEntityRef.startsWith('window:')
    ) {
      return 'temporal';
    }
    if (
      initialEntityRef.startsWith('conflict:') ||
      initialEntityRef.startsWith('integrity:')
    ) {
      return 'evidence';
    }
  }
  if (initialPillarId) {
    const byPillar = EXPLORER_TABS.find((t) => t.pillarId === initialPillarId);
    if (byPillar) return byPillar.id;
  }
  return 'overview';
}

interface InnerProps {
  profileId: string;
  profileLabel?: string | null;
  expectedChartVersion?: string | null;
  initialEntityRef?: string | null;
  initialSliceKey?: ChartIntelligenceSliceKey | null;
  initialPillarId?: string | null;
  initialViewId?: string | null;
  onClose: () => void;
  onAskAboutEntity: EmbeddedChartExplorerProps['onAskAboutEntity'];
}

const EmbeddedChartExplorerInner: React.FC<InnerProps> = ({
  profileId,
  profileLabel,
  expectedChartVersion,
  initialEntityRef,
  initialSliceKey,
  initialPillarId,
  initialViewId,
  onClose,
  onAskAboutEntity,
}) => {
  const { getAccessToken, isPreviewMode } = useAuth();
  const {
    profiles,
    activeProfileId,
    setActiveProfileId,
    targetDate,
    houseFrame,
    setHouseFrame,
    isLabMode,
    canUseLabMode,
    loadingProfiles,
    loadingSummary,
    loadingSlice,
    refreshing,
    summary,
    summaryError,
    getCachedSlice,
    getSliceError,
    loadSlice,
    retrySummary,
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

  const [activeTabId, setActiveTabId] = useState<string>(() =>
    resolveInitialTabId({ initialEntityRef, initialSliceKey, initialPillarId })
  );
  const [birthChartSubMode, setBirthChartSubMode] = useState<'analytical' | 'full'>('analytical');
  const [selectedViewOverride, setSelectedViewOverride] = useState<{
    pillarId: ChartIntelligencePillarId;
    viewId: ChartIntelligenceViewId;
  } | null>(
    initialPillarId && initialViewId
      ? { pillarId: initialPillarId as ChartIntelligencePillarId, viewId: initialViewId }
      : null
  );
  const [versionMismatchNote, setVersionMismatchNote] = useState<string | null>(null);
  const [entityVerifyError, setEntityVerifyError] = useState<string | null>(null);
  const lastVerifiedRefKey = useRef<string>('');

  // Lock explorer tightly to the conversation's profileId
  useEffect(() => {
    if (profileId && activeProfileId !== profileId) {
      setActiveProfileId(profileId);
    }
  }, [activeProfileId, profileId, setActiveProfileId]);

  // Update tab/inspector when user clicks a new EntityRef citation inside Chat
  useEffect(() => {
    const nextTab = resolveInitialTabId({
      initialEntityRef,
      initialSliceKey,
      initialPillarId,
    });
    setActiveTabId(nextTab);
    if (initialPillarId && initialViewId) {
      setSelectedViewOverride({
        pillarId: initialPillarId as ChartIntelligencePillarId,
        viewId: initialViewId,
      });
    } else {
      setSelectedViewOverride(null);
    }
  }, [initialEntityRef, initialPillarId, initialSliceKey, initialViewId]);

  // Verify authorized EntityRef endpoint (0 LLM calls) and focus Contextual Inspector
  useEffect(() => {
    if (!profileId || !initialEntityRef) {
      setEntityVerifyError(null);
      setVersionMismatchNote(null);
      return;
    }

    const verifyKey = `${profileId}:${initialEntityRef}:${expectedChartVersion || ''}:${houseFrame}`;
    if (lastVerifiedRefKey.current === verifyKey) return;
    lastVerifiedRefKey.current = verifyKey;

    if (isPreviewMode) {
      openInspector(initialEntityRef);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;
        const q = new URLSearchParams({
          entityRef: initialEntityRef,
          houseFrame,
          targetDateIso: targetDate,
        });
        if (expectedChartVersion) {
          q.set('chartVersion', expectedChartVersion);
        }
        const res = await fetch(
          `/api/intelligence/profiles/${encodeURIComponent(profileId)}/entity-ref?${q.toString()}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (cancelled) return;
        const json = await res.json().catch(() => ({}));
        if (res.status === 409 && json.code === 'CHART_VERSION_MISMATCH') {
          setVersionMismatchNote(
            'This chart has been updated since the message was sent. Showing the current deterministic calculation.'
          );
          openInspector(initialEntityRef);
          return;
        }
        if (!res.ok) {
          setEntityVerifyError(json.error || `Unable to open chart reference (${res.status}).`);
          return;
        }
        setVersionMismatchNote(null);
        setEntityVerifyError(null);
        openInspector(initialEntityRef);
      } catch {
        if (!cancelled) {
          openInspector(initialEntityRef);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    expectedChartVersion,
    getAccessToken,
    houseFrame,
    initialEntityRef,
    isPreviewMode,
    openInspector,
    profileId,
    targetDate,
  ]);

  const activeTab = useMemo(
    () => EXPLORER_TABS.find((t) => t.id === activeTabId) || EXPLORER_TABS[0],
    [activeTabId]
  );

  const effectiveViewDef = useMemo(() => {
    const viewIdToFind = selectedViewOverride?.viewId || activeTab.viewId;
    return (
      ALL_INTELLIGENCE_VIEWS.find((v) => v.id === viewIdToFind) ||
      ALL_INTELLIGENCE_VIEWS.find((v) => v.id === activeTab.viewId)
    );
  }, [activeTab.viewId, selectedViewOverride]);

  const isBirthChartTab = activeTabId === 'birth_chart' && !selectedViewOverride;

  const effectiveSliceKey: ChartIntelligenceSliceKey =
    effectiveViewDef?.sliceKey || activeTab.sliceKey;

  useEffect(() => {
    if (!profileId || effectiveSliceKey === 'overview' || isBirthChartTab) return;
    void loadSlice(effectiveSliceKey);
  }, [effectiveSliceKey, houseFrame, isBirthChartTab, loadSlice, profileId, targetDate]);

  const handleNavigateInExplorer = useCallback(
    (nextPillar: ChartIntelligencePillarId, nextView: ChartIntelligenceViewId) => {
      const targetDef = ALL_INTELLIGENCE_VIEWS.find(
        (v) => v.id === nextView && !v.adminOnly
      );
      if (targetDef) {
        const tabMatch = EXPLORER_TABS.find((t) => t.sliceKey === targetDef.sliceKey);
        if (tabMatch) {
          setActiveTabId(tabMatch.id);
        }
        setSelectedViewOverride({ pillarId: targetDef.categoryId, viewId: targetDef.id });
        if (targetDef.sliceKey !== 'overview') {
          void loadSlice(targetDef.sliceKey);
        }
        return;
      }
      const pillarTab = EXPLORER_TABS.find((t) => t.pillarId === nextPillar);
      if (pillarTab) {
        setActiveTabId(pillarTab.id);
        setSelectedViewOverride(null);
      }
    },
    [loadSlice]
  );

  const activeProfileMeta = useMemo(
    () => profiles.find((p) => p.id === profileId) || summary?.profile || null,
    [profiles, profileId, summary?.profile]
  );

  const displayProfileName =
    activeProfileMeta?.short_name?.trim() ||
    activeProfileMeta?.name ||
    profileLabel ||
    'Active Chart';

  const resolvedChartVersion = useMemo(() => {
    if (!summary?.cache?.natalCacheIdentityHash || !summary?.cache?.engineBundleVersion) {
      return expectedChartVersion || null;
    }
    return `${summary.cache.engineBundleVersion}:${summary.cache.natalCacheIdentityHash.slice(
      0,
      16
    )}:${summary.profile?.updated_at || 'v0'}`;
  }, [expectedChartVersion, summary]);

  const activeSlice = getCachedSlice(effectiveSliceKey);
  const hasMatchingOverview =
    Boolean(summary?.overview) && (!summary?.profile?.id || summary.profile.id === profileId);

  const sliceData: Record<string, unknown> =
    activeSlice?.data ||
    (effectiveSliceKey === 'overview' && hasMatchingOverview && summary ? summary.overview : {});

  const isLoading = isBirthChartTab
    ? false
    : loadingProfiles ||
      (!activeSlice &&
        (loadingSlice || (effectiveSliceKey === 'overview' && loadingSummary && !hasMatchingOverview)));

  const sliceError = isBirthChartTab
    ? null
    : effectiveSliceKey === 'overview'
    ? !hasMatchingOverview
      ? summaryError
      : null
    : !activeSlice
    ? getSliceError(effectiveSliceKey)
    : null;

  const fullWorkspaceHref = useMemo(() => {
    const pillar = effectiveViewDef?.categoryId || activeTab.pillarId;
    const view = effectiveViewDef?.id || activeTab.viewId;
    const q = new URLSearchParams({
      profileId,
      houseFrame,
      targetDateIso: targetDate,
    });
    if (activeInspectorRef) {
      q.set('entityRef', activeInspectorRef);
    }
    return `/app/intelligence/${encodeURIComponent(pillar)}/${encodeURIComponent(view)}?${q.toString()}`;
  }, [activeInspectorRef, activeTab.pillarId, activeTab.viewId, effectiveViewDef, houseFrame, profileId, targetDate]);

  return (
    <div className="ci-cq relative flex h-full min-h-0 min-w-0 flex-col bg-[#FAF7F2] text-[#3D3830] overflow-x-hidden">
      {/* Header */}
      <header className="shrink-0 border-b border-[#3D3830]/[0.12] bg-[#F1ECE3]/90 backdrop-blur-md ci-cq-explorer-header-pad">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-[#8B8275]">
              <span className="inline-flex items-center gap-1 text-[#5C5449]">
                <Compass className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                <span>Chart Explorer</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#5C5449]">
                <Lock className="h-3 w-3 text-[#8B8275] shrink-0" />
                <span>Locked to thread chart</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Deterministic · 0 AI calls</span>
            </div>

            <h2 className="font-cc-display ci-cq-title-xl font-semibold tracking-tight text-[#3D3830] truncate">
              {displayProfileName}
            </h2>

            <p className="ci-num tabular-nums text-[10.5px] text-[#8B8275] truncate">
              {activeProfileMeta
                ? `${activeProfileMeta.birth_date} · ${activeProfileMeta.birth_city}${
                    resolvedChartVersion ? ` · ${resolvedChartVersion.slice(0, 26)}` : ''
                  }`
                : 'Loading natal coordinates…'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to={fullWorkspaceHref}
              onClick={onClose}
              className="ci-cq-link-btn inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] py-1.5 text-[11px] font-extrabold text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap"
            >
              <span className="ci-cq-hide-narrow">Full Workspace</span>
              <span className="ci-cq-only-narrow">Full View</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Chart Explorer"
              className="ci-cq-close-btn inline-flex items-center justify-center rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* House Frame Switcher + Sliding Segmented Section Tabs */}
        <div className="mt-3 flex flex-col gap-2 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap min-w-0">
            <SlidingSegmentedControl
              size="sm"
              variant="card-pill"
              shape="pill"
              layout="scroll"
              className="max-w-full"
              ariaLabel="House calculation frame"
              activeId={houseFrame}
              onChange={(id) => setHouseFrame(id as ChartIntelligenceHouseFrame)}
              items={HOUSE_FRAME_OPTIONS.map((opt) => ({ id: opt.value, label: opt.label }))}
            />

            {!isPreviewMode && (
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void refreshSnapshot()}
                className="min-h-[32px] inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh Snapshot</span>
              </button>
            )}
          </div>

          <ModuleTabBar
            size="sm"
            variant="oat-bar"
            shape="pill"
            className="max-w-full"
            ariaLabel="Chart Explorer sections"
            activeId={activeTab.id}
            onChange={(id) => {
              setActiveTabId(id);
              setSelectedViewOverride(null);
            }}
            items={EXPLORER_TABS.map((tab) => ({ id: tab.id, label: tab.label }))}
          />
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto ci-cq-explorer-body-pad space-y-4">
        {versionMismatchNote && (
          <div className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] px-3.5 py-2.5 text-xs text-[#5C5449]">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{versionMismatchNote}</p>
            </div>
            <button
              type="button"
              onClick={() => setVersionMismatchNote(null)}
              aria-label="Dismiss version notice"
              className="text-[#8B8275] hover:text-[#3D3830] shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {entityVerifyError && (
          <div className="rounded-2xl border border-[#9E4438]/25 bg-[#9E4438]/[0.06] px-3.5 py-2.5 text-xs text-[#9E4438]">
            {entityVerifyError}
          </div>
        )}

        {effectiveSliceKey === 'temporal' && (
          <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] px-3.5 py-2.5 text-xs text-[#5C5449]">
            <span className="font-semibold text-[#3D3830]">
              {isLabMode ? 'Unified T01–T08 Timing Intelligence' : 'Unified Timing Intelligence'}
            </span>{' '}
            {isLabMode
              ? '— Deterministic active Dasha periods, Gochar sky alignments, dual-channel T05 phases, T06 multi-method convergence, and T07 action/event windows (non-predictive; zero % event probabilities).'
              : '— Active Dasha periods, Gochar sky alignments, dual-channel timing phases, multi-method convergence, and timing windows (non-predictive; zero % event probabilities).'}
          </div>
        )}

        {isBirthChartTab ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <SlidingSegmentedControl
                size="sm"
                variant="oat-bar"
                shape="pill"
                layout="scroll"
                className="max-w-full"
                ariaLabel="Birth chart display mode"
                activeId={birthChartSubMode}
                onChange={(id) => setBirthChartSubMode(id as 'analytical' | 'full')}
                items={[
                  { id: 'analytical', label: '10-Lens Analytical Kundli' },
                  { id: 'full', label: 'Full Birth Chart (D1–D60)' },
                ]}
              />
            </div>
            {birthChartSubMode === 'analytical' ? (
              <AnalyticalKundliPanel
                initialLens="standard"
                title="Interactive Kundli Overlays"
                onInspectEntity={openInspector}
              />
            ) : (
              <BirthChartFullView initialVedicTab="chart" compactHeader />
            )}
          </div>
        ) : isLoading ? (
          <div className="space-y-3 py-2">
            <div className="h-28 animate-pulse rounded-2xl bg-[#EAE3D7]/80" />
            <div className="h-20 animate-pulse rounded-2xl bg-[#EAE3D7]/60" />
            <div className="h-20 animate-pulse rounded-2xl bg-[#EAE3D7]/50" />
          </div>
        ) : sliceError ? (
          <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-4 space-y-2.5">
            <p className="text-xs font-medium text-[#7A3E36]">{sliceError}</p>
            <button
              type="button"
              onClick={() =>
                effectiveSliceKey === 'overview'
                  ? void retrySummary()
                  : void retrySlice(effectiveSliceKey)
              }
              className="min-h-[38px] rounded-xl bg-[#4A453D] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <IntelligenceViewRenderer
            viewId={effectiveViewDef?.rendererViewId || 'synthesis'}
            destination={effectiveViewDef}
            sliceKey={effectiveSliceKey}
            data={sliceData}
            epistemic={activeSlice?.epistemic || null}
            bridge={summary?.bridge || null}
            houseFrame={houseFrame}
            isLabMode={Boolean(isLabMode && canUseLabMode && !isPreviewMode)}
            onInspectEntity={openInspector}
            onNavigateView={handleNavigateInExplorer}
          />
        )}
      </div>

      {/* Nested Contextual Entity & Lineage Inspector (reuses CI Inspector directly) */}
      <ContextualAnalyticalInspector
        isOpen={inspectorOpen}
        loading={inspectorLoading}
        error={inspectorError}
        activeRef={activeInspectorRef}
        data={inspectorData}
        isLabMode={Boolean(isLabMode && canUseLabMode && !isPreviewMode)}
        onClose={closeInspector}
        onInspectEntity={openInspector}
        onCrossNavigate={(pillar, view, ref) => {
          handleNavigateInExplorer(pillar, view);
          if (ref) openInspector(ref);
        }}
        onAskInChat={onAskAboutEntity}
      />
    </div>
  );
};

const EmbeddedChartExplorer: React.FC<EmbeddedChartExplorerProps> = ({
  isOpen,
  profileId,
  profileLabel,
  expectedChartVersion,
  initialEntityRef,
  initialSliceKey,
  initialPillarId,
  initialViewId,
  onClose,
  onAskAboutEntity,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !profileId) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="Embedded Chart Explorer"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#3D3830]/35 backdrop-blur-[1px] transition-opacity"
      />

      <aside className="ci-workspace ci-cq relative z-10 flex h-[100dvh] w-full max-w-full min-w-0 flex-col bg-[#FAF7F2] shadow-2xl md:h-full md:w-[680px] lg:w-[760px] xl:w-[840px] md:rounded-l-3xl md:border-l md:border-[#3D3830]/15 overflow-hidden">
        <IntelligenceProvider initialProfileId={profileId}>
          <EmbeddedChartExplorerInner
            profileId={profileId}
            profileLabel={profileLabel}
            expectedChartVersion={expectedChartVersion}
            initialEntityRef={initialEntityRef}
            initialSliceKey={initialSliceKey}
            initialPillarId={initialPillarId}
            initialViewId={initialViewId}
            onClose={onClose}
            onAskAboutEntity={onAskAboutEntity}
          />
        </IntelligenceProvider>
      </aside>
    </div>
  );
};

export default EmbeddedChartExplorer;
