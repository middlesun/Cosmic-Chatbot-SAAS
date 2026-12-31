import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Clock, Lock, MessageSquare, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { formatBalanceUsd, formatFixedUsd } from '../../../lib/currency';
import type { VedicTabId } from '../ChartViewer';
import ChartActivationShowcase from '../ChartActivationShowcase';
import BirthChartFullView from './BirthChartFullView';
import ContextualAnalyticalInspector from './ContextualAnalyticalInspector';
import { IntelligenceProvider, useIntelligence } from './IntelligenceContext';
import IntelligenceHeaderBar from './IntelligenceHeaderBar';
import IntelligenceViewRenderer from './IntelligenceViewRenderer';
import MyWorkspacesModal from './MyWorkspacesModal';
import type { PanelInstanceConfig } from './PanelShellCard';
import WorkstationCanvas from './WorkstationCanvas';
import { AdaptiveSplitHeader } from './ui/AdaptiveSplitHeader';
import type { AnalyticalViewMenuSelectionOptions } from './ui/AnalyticalViewMenuList';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import {
  getSlicesNeededForDynamicRole,
  resolveDynamicEntity,
} from './dynamicEntityResolver';
import {
  getPillarLabel,
  getViewLabel,
  getViewPlainEnglish,
  getViewTitle,
  isKnownIntelligenceCategorySlug,
  resolvePillarAndView,
  type ChartIntelligenceCategoryId,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type PanelRenderContext,
} from './intelligenceTypes';
import {
  isEntityBindingCompatibleWithView,
  resolvePanelViewDef,
  sanitizeFiltersForViewChange,
  supportsPanelHouseFrameOverride,
  supportsPanelTargetDateOverride,
} from './panelRegistry';

const LAST_ROUTE_STORAGE_KEY = 'cc_ci_last_route_v1';

const VALID_VEDIC_TABS: readonly VedicTabId[] = [
  'chart',
  'overview',
  'vargas',
  'planets',
  'kp',
  'dasha',
  'jaimini',
  'shadbala',
  'lalkitab',
];

function isValidVedicTab(raw: string | null | undefined): raw is VedicTabId {
  return Boolean(raw && (VALID_VEDIC_TABS as readonly string[]).includes(raw));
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
  const { appUser, getAccessToken, refreshUser } = useAuth();

  const [ciUnlockStatus, setCiUnlockStatus] = useState<{
    profileId: string;
    paywallEnabled: boolean;
    isUnlocked: boolean;
    unlockCredits: number;
    creditsBalance: number;
    isAdminExempt: boolean;
  } | null>(null);
  const [ciUnlocking, setCiUnlocking] = useState(false);
  const [ciUnlockError, setCiUnlockError] = useState<string | null>(null);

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
    preparingState,
    entitlementRequiredState,
    hasBootstrappedCurrentConfig,
    setActiveViewSliceKey,
    getSliceError,
    summary,
    getCachedSlice,
    loadSlice,
    loadSlicesBatch,
    retryProfiles,
    retrySummary,
    checkSnapshotReady,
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
    setIsWorkstationMode,
    workstationState,
    updateWorkstationState,
    chartStyle,
    setChartStyle,
  } = useIntelligence();

  const routeKey = `${pillarParam || ''}:${viewParam || ''}:${routeCategoryCandidate || ''}`;
  const prevRouteKeyRef = useRef<string>(routeKey);
  const prevWorkstationParamRef = useRef<string | null>(searchParams.get('workstation'));
  const prevWorkstationModeRef = useRef<boolean>(isWorkstationMode);

  useEffect(() => {
    const paramVal = searchParams.get('workstation');
    const routeChanged = routeKey !== prevRouteKeyRef.current;
    if (routeChanged) {
      prevRouteKeyRef.current = routeKey;
    }

    if (paramVal !== prevWorkstationParamRef.current) {
      const prevParamVal = prevWorkstationParamRef.current;
      prevWorkstationParamRef.current = paramVal;
      if (paramVal === '1' && !isWorkstationMode) {
        prevWorkstationModeRef.current = true;
        setIsWorkstationMode(true);
        return;
      }
      if (paramVal === '0' && isWorkstationMode) {
        prevWorkstationModeRef.current = false;
        setIsWorkstationMode(false);
        return;
      }
      if (paramVal === null && prevParamVal === '1' && isWorkstationMode) {
        prevWorkstationModeRef.current = false;
        setIsWorkstationMode(false);
        return;
      }
    }

    if (
      routeChanged &&
      (pillarParam || viewParam || routeCategoryCandidate) &&
      paramVal !== '1' &&
      isWorkstationMode
    ) {
      prevWorkstationModeRef.current = false;
      setIsWorkstationMode(false);
      return;
    }

    if (isWorkstationMode !== prevWorkstationModeRef.current) {
      prevWorkstationModeRef.current = isWorkstationMode;
      if (paramVal === '1' || paramVal === '0') {
        const nextVal = isWorkstationMode ? '1' : '0';
        if (paramVal !== nextVal) {
          prevWorkstationParamRef.current = nextVal;
          const next = new URLSearchParams(searchParams);
          next.set('workstation', nextVal);
          setSearchParams(next, { replace: true });
        }
      }
    }
  }, [
    isWorkstationMode,
    pillarParam,
    routeCategoryCandidate,
    routeKey,
    searchParams,
    setIsWorkstationMode,
    setSearchParams,
    viewParam,
  ]);

  const effectiveLabMode = Boolean(isLabMode && canUseLabMode && !isPreviewMode);

  const [birthChartModalOpen, setBirthChartModalOpen] = useState(false);
  const [focusedPanelId, setFocusedPanelId] = useState<string | null>(null);
  const [requestedMobilePanelId, setRequestedMobilePanelId] = useState<string | null>(null);
  const focusTimerRef = useRef<number | null>(null);

  const focusPanelTemporarily = useCallback((panelId: string) => {
    setFocusedPanelId(panelId);
    setRequestedMobilePanelId(panelId);
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      setFocusedPanelId((curr) => (curr === panelId ? null : curr));
      focusTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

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
    effectiveLabMode
  );

  // Persist last active destination (excluding Lab views when Lab mode is off)
  useEffect(() => {
    if (activePillar.adminOnly && !effectiveLabMode) return;
    try {
      localStorage.setItem(
        LAST_ROUTE_STORAGE_KEY,
        JSON.stringify({ pillar: activePillar.id, view: activeView.id })
      );
    } catch {
      // ignore storage errors
    }
  }, [activePillar.adminOnly, activePillar.id, activeView.id, effectiveLabMode]);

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

  const isBirthChartView =
    activeView.categoryId === 'birth-chart' || activeView.rendererViewId === 'birth-chart';

  const rawTabParam = searchParams.get('tab');
  const activeBirthChartTab: VedicTabId = isValidVedicTab(rawTabParam) ? rawTabParam : 'chart';

  useEffect(() => {
    const nextSliceKey: ChartIntelligenceSliceKey =
      isWorkstationMode || isBirthChartView ? 'overview' : activeView.sliceKey;
    setActiveViewSliceKey(nextSliceKey);
  }, [activeView.sliceKey, isBirthChartView, isWorkstationMode, setActiveViewSliceKey]);

  // Load Chart Intelligence per-profile unlock status
  useEffect(() => {
    if (isPreviewMode || !activeProfileId) {
      setCiUnlockStatus(null);
      return;
    }
    let cancelled = false;
    setCiUnlockError(null);
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(
          `/api/intelligence/profiles/${encodeURIComponent(activeProfileId)}/unlock-status`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          paywallEnabled?: boolean;
          isUnlocked?: boolean;
          unlockCredits?: number;
          creditsBalance?: number;
          isAdminExempt?: boolean;
        };
        if (!cancelled) {
          setCiUnlockStatus({
            profileId: activeProfileId,
            paywallEnabled: data.paywallEnabled !== false,
            isUnlocked: Boolean(data.isUnlocked),
            unlockCredits: Number(data.unlockCredits ?? 20000),
            creditsBalance: Number(data.creditsBalance ?? appUser?.credits_balance ?? 0),
            isAdminExempt: Boolean(data.isAdminExempt),
          });
        }
      } catch {
        // non-blocking; server enforces lock authoritatively on slice routes
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeProfileId, appUser?.credits_balance, getAccessToken, isPreviewMode]);

  const isCiViewLocked =
    !isPreviewMode &&
    !isBirthChartView &&
    activeView.sliceKey !== 'overview' &&
    !activePillar.adminOnly &&
    ciUnlockStatus?.profileId === activeProfileId &&
    ciUnlockStatus.paywallEnabled &&
    !ciUnlockStatus.isUnlocked;

  const handleUnlockChartIntelligence = useCallback(async () => {
    if (!activeProfileId || isPreviewMode) return;
    setCiUnlocking(true);
    setCiUnlockError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Please sign in to unlock Chart Intelligence.');
      const res = await fetch(
        `/api/intelligence/profiles/${encodeURIComponent(activeProfileId)}/unlock`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 402 && data.code === 'INSUFFICIENT_CREDITS') {
          setCiUnlockError(
            `Insufficient wallet balance. Required: ${formatFixedUsd(
              Number(data.requiredCredits ?? ciUnlockStatus?.unlockCredits ?? 20000)
            )}. Please add funds in Billing.`
          );
          return;
        }
        throw new Error(data.error || 'Unable to unlock Chart Intelligence right now.');
      }
      setCiUnlockStatus((prev) => ({
        profileId: activeProfileId,
        paywallEnabled: prev?.paywallEnabled ?? true,
        isUnlocked: true,
        unlockCredits: prev?.unlockCredits ?? 20000,
        creditsBalance: Number(data.creditsBalanceAfter ?? prev?.creditsBalance ?? 0),
        isAdminExempt: Boolean(prev?.isAdminExempt),
      }));
      await refreshUser();
      if (!isWorkstationMode && !isBirthChartView && activeView.sliceKey !== 'overview') {
        void loadSlice(activeView.sliceKey);
      }
    } catch (err) {
      setCiUnlockError(
        err instanceof Error ? err.message : 'Unable to unlock Chart Intelligence.'
      );
    } finally {
      setCiUnlocking(false);
    }
  }, [
    activeProfileId,
    activeView.sliceKey,
    ciUnlockStatus?.unlockCredits,
    getAccessToken,
    isBirthChartView,
    isPreviewMode,
    isWorkstationMode,
    loadSlice,
    refreshUser,
  ]);

  // Trigger slice fetch for standard single-view mode once initial bootstrap for current config completes
  useEffect(() => {
    if (!activeProfileId || isWorkstationMode) return;
    if (isBirthChartView || activeView.sliceKey === 'overview') return;
    if (isCiViewLocked) return;
    if (preparingState?.active) return;
    if (!hasBootstrappedCurrentConfig) return;
    void loadSlice(activeView.sliceKey);
  }, [
    activeProfileId,
    activeView.sliceKey,
    hasBootstrappedCurrentConfig,
    houseFrame,
    isBirthChartView,
    isCiViewLocked,
    isLabMode,
    isWorkstationMode,
    loadSlice,
    preparingState?.active,
    targetDate,
  ]);

  // Deduplicated unique (sliceKey, houseFrame, targetDate) loader for all mounted Workstation Canvas panels
  const isCiProfileLocked =
    !isPreviewMode &&
    ciUnlockStatus?.profileId === activeProfileId &&
    ciUnlockStatus.paywallEnabled &&
    !ciUnlockStatus.isUnlocked;

  const neededWorkstationSliceRequests = useMemo<
    Array<{
      sliceKey: ChartIntelligenceSliceKey;
      houseFrame: ChartIntelligenceHouseFrame;
      targetDate: string;
    }>
  >(() => {
    if (!isWorkstationMode) return [];
    const reqMap = new Map<
      string,
      {
        sliceKey: ChartIntelligenceSliceKey;
        houseFrame: ChartIntelligenceHouseFrame;
        targetDate: string;
      }
    >();
    const addReq = (
      sliceKey: ChartIntelligenceSliceKey,
      effFrame: ChartIntelligenceHouseFrame,
      effDate: string
    ) => {
      if (isCiProfileLocked && sliceKey !== 'overview') return;
      const k = `${sliceKey}::${effFrame}::${effDate}`;
      if (!reqMap.has(k)) {
        reqMap.set(k, { sliceKey, houseFrame: effFrame, targetDate: effDate });
      }
    };

    for (const panel of Object.values(workstationState.panelsById)) {
      const effFrame = panel.houseFrameOverride || houseFrame;
      const effDate = panel.targetDateOverride || targetDate;

      if (panel.entityBinding?.mode === 'dynamic') {
        for (const extraSlice of getSlicesNeededForDynamicRole(panel.entityBinding.roleKey)) {
          addReq(extraSlice, effFrame, effDate);
        }
      }
      const resolvedView = resolvePanelViewDef(panel, effectiveLabMode);
      if (
        resolvedView.categoryId === 'birth-chart' ||
        resolvedView.rendererViewId === 'birth-chart'
      ) {
        continue;
      }
      if (resolvedView.adminOnly && !effectiveLabMode) {
        continue;
      }
      if (resolvedView.sliceKey) {
        if (
          resolvedView.sliceKey !== 'overview' ||
          effFrame !== houseFrame ||
          effDate !== targetDate
        ) {
          addReq(resolvedView.sliceKey, effFrame, effDate);
        }
        if (resolvedView.sliceKey === 'houses') {
          addReq('planets', effFrame, effDate);
          addReq('modifications', effFrame, effDate);
          addReq('domains', effFrame, effDate);
          addReq('structural', effFrame, effDate);
        } else if (
          resolvedView.id === 'planet-by-planet-explorer' ||
          resolvedView.id === 'authority-influence-rankings'
        ) {
          addReq('dispositors', effFrame, effDate);
          if (resolvedView.id === 'planet-by-planet-explorer') {
            addReq('modifications', effFrame, effDate);
            addReq('vargas', effFrame, effDate);
          }
        }
      }
    }
    return Array.from(reqMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);
  }, [effectiveLabMode, houseFrame, isWorkstationMode, targetDate, workstationState.panelsById]);

  const neededSlicesKey = neededWorkstationSliceRequests
    .map((r) => `${r.sliceKey}:${r.houseFrame}:${r.targetDate}`)
    .join(',');

  useEffect(() => {
    if (!activeProfileId || !isWorkstationMode || neededWorkstationSliceRequests.length === 0) return;
    if (preparingState?.active) return;

    const missingByGroup = new Map<
      string,
      {
        houseFrame: ChartIntelligenceHouseFrame;
        targetDate: string;
        sliceKeys: ChartIntelligenceSliceKey[];
      }
    >();

    for (const req of neededWorkstationSliceRequests) {
      const opts = { houseFrame: req.houseFrame, targetDate: req.targetDate };
      if (getCachedSlice(req.sliceKey, opts)) continue;
      const groupKey = `${req.houseFrame}::${req.targetDate}`;
      let group = missingByGroup.get(groupKey);
      if (!group) {
        group = {
          houseFrame: req.houseFrame,
          targetDate: req.targetDate,
          sliceKeys: [],
        };
        missingByGroup.set(groupKey, group);
      }
      if (!group.sliceKeys.includes(req.sliceKey)) {
        group.sliceKeys.push(req.sliceKey);
      }
    }

    for (const group of missingByGroup.values()) {
      void loadSlicesBatch(group.sliceKeys, {
        houseFrame: group.houseFrame,
        targetDate: group.targetDate,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeProfileId,
    houseFrame,
    isLabMode,
    isWorkstationMode,
    loadSlicesBatch,
    neededSlicesKey,
    preparingState?.active,
    targetDate,
  ]);

  const handleNavigateView = useCallback(
    (nextPillar: ChartIntelligencePillarId, nextView: ChartIntelligenceViewId) => {
      const resolved = resolvePillarAndView(nextPillar, nextView, effectiveLabMode);
      navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}`);
    },
    [effectiveLabMode, navigate]
  );

  const handleNavigatePanelView = useCallback(
    (
      panelId: string,
      nextPillar: ChartIntelligencePillarId,
      nextView: ChartIntelligenceViewId
    ) => {
      const resolved = resolvePillarAndView(nextPillar, nextView, effectiveLabMode);
      updateWorkstationState((prev) => {
        const existing = prev.panelsById[panelId];
        if (!existing) return prev;
        const prevViewDef = resolvePanelViewDef(existing, effectiveLabMode);
        const keepBinding = isEntityBindingCompatibleWithView(
          existing.entityBinding,
          resolved.view
        );
        const nextFilters = sanitizeFiltersForViewChange(
          existing.filters,
          prevViewDef.categoryId,
          resolved.view
        );
        const isSameView = prevViewDef.id === resolved.view.id;

        return {
          ...prev,
          panelsById: {
            ...prev.panelsById,
            [panelId]: {
              ...existing,
              panelTypeId: resolved.view.id,
              presetLens: resolved.view.presetLens,
              customTitle: isSameView ? existing.customTitle : undefined,
              entityBinding: keepBinding ? existing.entityBinding : { mode: 'synced' },
              linkMode: keepBinding ? existing.linkMode : 'synced',
              isEntityPinned: keepBinding ? existing.isEntityPinned : undefined,
              filters: nextFilters,
              houseFrameOverride: supportsPanelHouseFrameOverride(resolved.view.sliceKey)
                ? existing.houseFrameOverride
                : undefined,
              targetDateOverride: supportsPanelTargetDateOverride(resolved.view.sliceKey)
                ? existing.targetDateOverride
                : undefined,
            },
          },
        };
      });
    },
    [effectiveLabMode, updateWorkstationState]
  );

  const handleNavigateCategory = useCallback(
    (
      nextCategory: ChartIntelligenceCategoryId,
      nextView: ChartIntelligenceViewId,
      options?: AnalyticalViewMenuSelectionOptions
    ) => {
      const resolved = resolvePillarAndView(nextCategory, nextView, effectiveLabMode);
      if (resolved.pillar.id === 'birth-chart' && options?.vedicTab) {
        navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}?tab=${options.vedicTab}`);
        return;
      }
      navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}`);
    },
    [effectiveLabMode, navigate]
  );

  const handleSingleViewVedicTabChange = useCallback(
    (nextTab: VedicTabId) => {
      if (!isBirthChartView || isWorkstationMode) return;
      if (searchParams.get('tab') === nextTab) return;
      const next = new URLSearchParams(searchParams);
      next.set('tab', nextTab);
      setSearchParams(next, { replace: true });
    },
    [isBirthChartView, isWorkstationMode, searchParams, setSearchParams]
  );

  const handleCrossNavigate = useCallback(
    (
      nextPillar: ChartIntelligencePillarId,
      nextView: ChartIntelligenceViewId,
      entityRef?: string
    ) => {
      const resolved = resolvePillarAndView(nextPillar, nextView, effectiveLabMode);

      if (isWorkstationMode) {
        const orderedPanelIds = workstationState.columns.flatMap((c) => c.panelIds);
        const orderedPanels = orderedPanelIds
          .map((id) => workstationState.panelsById[id])
          .filter((p): p is PanelInstanceConfig => Boolean(p));

        let chosenPanelId: string | null = null;
        let alreadyShowingTarget = false;

        if (
          workstationState.expandedPanelId &&
          workstationState.panelsById[workstationState.expandedPanelId]
        ) {
          chosenPanelId = workstationState.expandedPanelId;
        } else {
          const matchingPanel = orderedPanels.find(
            (p) => resolvePanelViewDef(p, effectiveLabMode).id === resolved.view.id
          );
          if (matchingPanel) {
            chosenPanelId = matchingPanel.id;
            alreadyShowingTarget = true;
          } else {
            const preferredTarget =
              orderedPanels.find(
                (p) =>
                  p.linkMode === 'synced' &&
                  resolvePanelViewDef(p, effectiveLabMode).categoryId !== 'birth-chart'
              ) ||
              orderedPanels.find(
                (p) =>
                  !p.isEntityPinned &&
                  resolvePanelViewDef(p, effectiveLabMode).categoryId !== 'birth-chart'
              ) ||
              orderedPanels[0];
            chosenPanelId = preferredTarget?.id || null;
          }
        }

        if (chosenPanelId) {
          if (!alreadyShowingTarget) {
            handleNavigatePanelView(chosenPanelId, resolved.pillar.id, resolved.view.id);
          }
          focusPanelTemporarily(chosenPanelId);
        } else {
          navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}`);
        }

        if (entityRef) {
          openInspector(entityRef);
        }
        return;
      }

      navigate(`/app/intelligence/${resolved.pillar.id}/${resolved.view.id}`);
      if (entityRef) {
        openInspector(entityRef);
      }
    },
    [
      effectiveLabMode,
      focusPanelTemporarily,
      handleNavigatePanelView,
      isWorkstationMode,
      navigate,
      openInspector,
      workstationState.columns,
      workstationState.expandedPanelId,
      workstationState.panelsById,
    ]
  );

  const activeSlice = getCachedSlice(activeView.sliceKey);
  const hasMatchingOverview =
    Boolean(summary?.overview) &&
    (!summary?.profile?.id || summary.profile.id === activeProfileId);
  const sliceData: Record<string, unknown> =
    activeSlice?.data ||
    (activeView.sliceKey === 'overview' && hasMatchingOverview && summary ? summary.overview : {});

  const isPreparingSnapshot = Boolean(preparingState?.active);

  const isLoadingView = isPreparingSnapshot
    ? false
    : isWorkstationMode
    ? loadingProfiles || (!hasMatchingOverview && loadingSummary)
    : isBirthChartView
    ? loadingProfiles
    : loadingProfiles ||
      (!activeSlice && (loadingSlice || (activeView.sliceKey === 'overview' && loadingSummary)));

  const activeSliceError = getSliceError(activeView.sliceKey);
  const viewFatalError = isPreparingSnapshot
    ? profilesError
    : isWorkstationMode
    ? profilesError || (!hasMatchingOverview ? summaryError : null)
    : isBirthChartView
    ? profilesError
    : profilesError ||
      (activeView.sliceKey === 'overview'
        ? !hasMatchingOverview
          ? summaryError
          : null
        : !activeSlice
        ? activeSliceError
        : null);

  const bannerError = !viewFatalError && !isPreparingSnapshot ? error : null;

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

  const activeBridge =
    summary?.bridge && (!summary.profile?.id || summary.profile.id === activeProfileId)
      ? summary.bridge
      : null;

  const renderPanelContent = useCallback(
    (panel: PanelInstanceConfig) => {
      const resolvedView = resolvePanelViewDef(panel, effectiveLabMode);
      const onPanelNavigate = (
        nextPillar: ChartIntelligencePillarId,
        nextView: ChartIntelligenceViewId
      ) => handleNavigatePanelView(panel.id, nextPillar, nextView);

      const effFrame: ChartIntelligenceHouseFrame = panel.houseFrameOverride || houseFrame;
      const effDate: string = panel.targetDateOverride || targetDate;
      const sliceOpts = { houseFrame: effFrame, targetDate: effDate };
      const getPanelSlice = (sk: ChartIntelligenceSliceKey) => getCachedSlice(sk, sliceOpts);

      let boundEntityRef: string | null = null;
      let boundEntityLabel: string | undefined;
      let boundEntityDetail: string | undefined;

      if (panel.entityBinding.mode === 'fixed') {
        boundEntityRef = panel.entityBinding.entityRef;
        boundEntityLabel = panel.entityBinding.label || panel.entityBinding.entityRef;
        boundEntityDetail = 'Fixed';
      } else if (panel.entityBinding.mode === 'dynamic') {
        const resolvedEntity = resolveDynamicEntity(
          panel.entityBinding.roleKey,
          summary,
          getPanelSlice
        );
        if (resolvedEntity && resolvedEntity.entityRef !== 'planet:Lagnesh') {
          boundEntityRef = resolvedEntity.entityRef;
          boundEntityLabel = resolvedEntity.label;
          boundEntityDetail = resolvedEntity.detail;
        }
      }

      const panelContext: PanelRenderContext = {
        panelId: panel.id,
        boundEntityRef,
        boundEntityLabel,
        boundEntityDetail,
        entityBindingMode: panel.entityBinding.mode,
        isEntityPinned: Boolean(panel.isEntityPinned && boundEntityRef),
        panelFilters: panel.filters,
        presetLens: panel.presetLens,
        houseFrameOverride: panel.houseFrameOverride,
        targetDateOverride: panel.targetDateOverride,
        effectiveHouseFrame: effFrame,
        effectiveTargetDate: effDate,
        onUpdatePanelHouseFrame: (nextFrame?: ChartIntelligenceHouseFrame) => {
          updateWorkstationState((prev) => {
            const cur = prev.panelsById[panel.id];
            if (!cur) return prev;
            const cleaned = nextFrame === houseFrame ? undefined : nextFrame;
            return {
              ...prev,
              panelsById: {
                ...prev.panelsById,
                [panel.id]: { ...cur, houseFrameOverride: cleaned },
              },
            };
          });
        },
        onUpdatePanelTargetDate: (nextDateIso?: string) => {
          updateWorkstationState((prev) => {
            const cur = prev.panelsById[panel.id];
            if (!cur) return prev;
            const cleaned = nextDateIso === targetDate ? undefined : nextDateIso;
            return {
              ...prev,
              panelsById: {
                ...prev.panelsById,
                [panel.id]: { ...cur, targetDateOverride: cleaned },
              },
            };
          });
        },
        onClearPanelFilters: () => {
          updateWorkstationState((prev) => {
            const cur = prev.panelsById[panel.id];
            if (!cur) return prev;
            return {
              ...prev,
              panelsById: {
                ...prev.panelsById,
                [panel.id]: { ...cur, filters: undefined },
              },
            };
          });
        },
        onTogglePinEntity: () => {
          updateWorkstationState((prev) => {
            const cur = prev.panelsById[panel.id];
            if (!cur) return prev;
            return {
              ...prev,
              panelsById: {
                ...prev.panelsById,
                [panel.id]: {
                  ...cur,
                  isEntityPinned: !cur.isEntityPinned,
                },
              },
            };
          });
        },
      };

      if (
        resolvedView.categoryId === 'birth-chart' ||
        resolvedView.rendererViewId === 'birth-chart'
      ) {
        const panelVedicTab =
          typeof panel.filters?.vedicTab === 'string' && isValidVedicTab(panel.filters.vedicTab)
            ? panel.filters.vedicTab
            : 'chart';
        return (
          <BirthChartFullView
            initialVedicTab={panelVedicTab}
            compactHeader
            hostContext="panel"
            onVedicTabChange={(nextTab) => {
              updateWorkstationState((prev) => {
                const cur = prev.panelsById[panel.id];
                if (!cur) return prev;
                if (cur.filters?.vedicTab === nextTab) return prev;
                return {
                  ...prev,
                  panelsById: {
                    ...prev.panelsById,
                    [panel.id]: {
                      ...cur,
                      filters: { ...(cur.filters || {}), vedicTab: nextTab },
                    },
                  },
                };
              });
            }}
            onNavigateIntelligence={(pillar, view, opts) => {
              handleNavigatePanelView(panel.id, pillar, view);
              focusPanelTemporarily(panel.id);
              if (opts?.entityRef) openInspector(opts.entityRef);
            }}
          />
        );
      }

      if (resolvedView.adminOnly && !effectiveLabMode) {
        return (
          <IntelligenceViewRenderer
            viewId={resolvedView.rendererViewId}
            destination={resolvedView}
            sliceKey={resolvedView.sliceKey}
            data={{}}
            epistemic={null}
            bridge={activeBridge}
            houseFrame={effFrame}
            isLabMode={false}
            panelContext={panelContext}
            onInspectEntity={openInspector}
            onNavigateView={onPanelNavigate}
          />
        );
      }

      const sliceKey = resolvedView.sliceKey || 'planets';
      const hasOverviewOverride = effFrame !== houseFrame || effDate !== targetDate;

      if (sliceKey === 'overview') {
        if (hasOverviewOverride) {
          const overriddenOverview = getCachedSlice('overview', sliceOpts);
          const overriddenErr = getSliceError('overview', sliceOpts);
          if (!overriddenOverview) {
            if (overriddenErr) {
              return (
                <div className="rounded-2xl border border-[#A65349]/25 bg-[#FAF7F2] p-4 space-y-2">
                  <p className="text-xs font-medium text-[#A65349]">{overriddenErr}</p>
                  <button
                    type="button"
                    onClick={() => void retrySlice('overview', sliceOpts)}
                    className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    Retry Panel
                  </button>
                </div>
              );
            }
              if (preparingState?.active) {
                return (
                  <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-[#3D3830]">
                      <Clock className="h-4 w-4 text-[#B8965A]" />
                      <p className="text-xs font-semibold">Preparing Chart Intelligence</p>
                    </div>
                    <p className="text-[11px] text-[#5C5449] leading-relaxed">
                      {preparingState.message}
                    </p>
                    <button
                      type="button"
                      onClick={() => void checkSnapshotReady()}
                      className="rounded-lg bg-[#4A453D] px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                    >
                      Check again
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
                viewId={resolvedView.rendererViewId}
                destination={resolvedView}
                sliceKey="overview"
                data={overriddenOverview.data}
                epistemic={overriddenOverview.epistemic}
                bridge={activeBridge}
                houseFrame={effFrame}
                isLabMode={effectiveLabMode}
                panelContext={panelContext}
                onInspectEntity={openInspector}
                onNavigateView={onPanelNavigate}
              />
            );
          }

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
              viewId={resolvedView.rendererViewId}
              destination={resolvedView}
              sliceKey="overview"
              data={summary.overview}
              epistemic={null}
              bridge={activeBridge}
              houseFrame={effFrame}
              isLabMode={effectiveLabMode}
              panelContext={panelContext}
              onInspectEntity={openInspector}
              onNavigateView={onPanelNavigate}
            />
          );
        }

        if (isCiProfileLocked && sliceKey !== 'overview' && ciUnlockStatus) {
          return (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 space-y-3 text-left">
              <div className="flex items-center gap-2 text-[#6A5736]">
                <Lock className="h-4 w-4 shrink-0" />
                <p className="text-xs font-semibold">Chart Intelligence Locked</p>
              </div>
              <p className="text-[11.5px] text-[#5C5449] leading-relaxed">
                Overview and Birth Chart remain open. Unlock this profile once for{' '}
                <strong className="font-mono tabular-nums text-[#3D3830]">
                  {formatFixedUsd(ciUnlockStatus.unlockCredits)}
                </strong>{' '}
                to open this panel.
              </p>
              <button
                type="button"
                disabled={ciUnlocking}
                onClick={() =>
                  ciUnlockStatus.creditsBalance < ciUnlockStatus.unlockCredits &&
                  !ciUnlockStatus.isAdminExempt
                    ? navigate('/app/billing')
                    : void handleUnlockChartIntelligence()
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-60 cursor-pointer"
              >
                <Lock className="h-3 w-3 text-[#C9B48C]" />
                <span>
                  {ciUnlocking
                    ? 'Unlocking…'
                    : ciUnlockStatus.creditsBalance < ciUnlockStatus.unlockCredits &&
                      !ciUnlockStatus.isAdminExempt
                    ? 'Add Funds to Unlock'
                    : `Unlock (${formatFixedUsd(ciUnlockStatus.unlockCredits)})`}
                </span>
              </button>
            </div>
          );
        }

        const panelSlice = getCachedSlice(sliceKey, sliceOpts);
        const panelError = getSliceError(sliceKey, sliceOpts);

        if (!panelSlice) {
          if (panelError) {
            return (
              <div className="rounded-2xl border border-[#A65349]/25 bg-[#FAF7F2] p-4 space-y-2">
                <p className="text-xs font-medium text-[#A65349]">{panelError}</p>
                <button
                  type="button"
                  onClick={() => void retrySlice(sliceKey, sliceOpts)}
                  className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                >
                  Retry Panel
                </button>
              </div>
            );
          }
          if (preparingState?.active) {
            return (
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-[#3D3830]">
                  <Clock className="h-4 w-4 text-[#B8965A]" />
                  <p className="text-xs font-semibold">Preparing Chart Intelligence</p>
                </div>
                <p className="text-[11px] text-[#5C5449] leading-relaxed">
                  {preparingState.message}
                </p>
                <button
                  type="button"
                  onClick={() => void checkSnapshotReady()}
                  className="rounded-lg bg-[#4A453D] px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                >
                  Check again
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
          viewId={resolvedView.rendererViewId}
          destination={resolvedView}
          sliceKey={sliceKey}
          data={panelSlice.data}
          epistemic={panelSlice.epistemic}
          bridge={activeBridge}
          houseFrame={effFrame}
          isLabMode={effectiveLabMode}
          panelContext={panelContext}
          onInspectEntity={openInspector}
          onNavigateView={onPanelNavigate}
        />
      );
    },
    [
      activeBridge,
      checkSnapshotReady,
      ciUnlockStatus,
      ciUnlocking,
      effectiveLabMode,
      focusPanelTemporarily,
      getCachedSlice,
      getSliceError,
      handleNavigatePanelView,
      handleUnlockChartIntelligence,
      hasMatchingOverview,
      houseFrame,
      isCiProfileLocked,
      navigate,
      openInspector,
      preparingState,
      retrySlice,
      summary,
      targetDate,
      updateWorkstationState,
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
        activeVedicTab={isBirthChartView ? activeBirthChartTab : undefined}
        onNavigate={handleNavigateCategory}
        onOpenBirthChart={() => setBirthChartModalOpen(true)}
      />

      <main className="flex-1 min-w-0 h-full min-h-0 overflow-y-auto bg-[#FAF7F2] px-3.5 py-3.5 sm:px-6 sm:py-4">
        <div
          className={`mx-auto min-w-0 ${
            isWorkstationMode ? 'max-w-[1480px]' : 'ci-cq max-w-[1360px]'
          } space-y-4 pb-8`}
        >
          {/* Compact Active View Heading */}
          {!isWorkstationMode && (
            <AdaptiveSplitHeader
              align="center"
              className="border-b border-[#3D3830]/[0.12] pb-2.5"
              eyebrow={
                isBirthChartView || activeView.id === 'chart-intelligence-overview'
                  ? undefined
                  : `${getPillarLabel(activePillar, effectiveLabMode)} / ${getViewLabel(
                      activeView,
                      effectiveLabMode
                    )}`
              }
              title={
                <h1 className="ci-serif-display text-[24px] sm:text-[28px] font-bold tracking-tight text-[#3D3830] leading-tight [text-wrap:balance]">
                  {getViewTitle(activeView, effectiveLabMode)}
                </h1>
              }
              subtitle={
                isBirthChartView || activeView.id === 'chart-intelligence-overview' ? undefined : (
                  <p className="text-[12.5px] text-[#5C5449] leading-snug max-w-3xl">
                    {getViewPlainEnglish(activeView, effectiveLabMode)}
                  </p>
                )
              }
              actions={
                <>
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
                          prompt: `Walk me through ${getViewTitle(
                            activeView,
                            effectiveLabMode
                          )} in my birth chart — highlight what matters most right now.`,
                        });
                        if (activeInspectorRef) {
                          query.set('entityRef', activeInspectorRef);
                        }
                        if (resolvedChartVersion) {
                          query.set('chartVersion', resolvedChartVersion);
                        }
                        navigate(`/app/chat?${query.toString()}`);
                      }}
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/[0.16] bg-[#FFFFFF] px-3 py-1.5 text-[11.5px] font-bold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] hover:border-[#C5A357] hover:bg-[#F7F2E8] transition-colors cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#C5A357]" />
                      <span>Ask in Chat</span>
                    </button>
                  )}

                  {effectiveLabMode && summary?.cache && (
                    <p className="ci-num tabular-nums text-[10.5px] font-medium text-[#8B8275] shrink-0">
                      {summary.cache.engineBundleVersion}
                    </p>
                  )}
                </>
              }
            />
          )}

          {bannerError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#A65349]/30 bg-[#A65349]/[0.06] px-4 py-3 text-xs text-[#A65349]">
              <span>{bannerError}</span>
              <button
                type="button"
                onClick={() => void retrySummary()}
                className="rounded-lg border border-[#A65349]/30 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#A65349] hover:bg-[#EBE5DA] transition-colors cursor-pointer"
              >
                Retry Summary
              </button>
            </div>
          )}

          {entitlementRequiredState?.active && !isPreviewMode ? (
            <div className="py-2 sm:py-4">
              <ChartActivationShowcase
                profile={
                  entitlementRequiredState.profile ||
                  activeProfileMeta || {
                    id: entitlementRequiredState.profileId || activeProfileId,
                    name: 'Selected Birth Chart',
                  }
                }
                activationCostCredits={entitlementRequiredState.activationCostCredits}
                creditsBalance={entitlementRequiredState.creditsBalance}
                isAdminExempt={entitlementRequiredState.isAdminExempt}
                mode="inline"
                onActivated={async () => {
                  await retryProfiles();
                  await retrySummary();
                }}
              />
            </div>
          ) : isPreparingSnapshot && !viewFatalError ? (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3.5 max-w-2xl">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#DED6C8] bg-[#F1ECE3] text-[#B8965A]">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                      Observatory Preparation
                    </p>
                    <h3 className="ci-serif-display text-2xl font-semibold text-[#3D3830]">
                      Preparing Chart Intelligence
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#5C5449] leading-relaxed">
                      {preparingState?.message || 'Chart intelligence snapshot is being prepared.'}{' '}
                      Your planetary anchors, divisional harmonies, and timing cycles will appear here once ready.
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => void checkSnapshotReady()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#4A453D] px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Check again</span>
                  </button>
                </div>
              </div>
            </div>
          ) : isLoadingView ? (
            <div className="ci-cq space-y-4">
              <div className="h-40 w-full animate-pulse motion-reduce:animate-none rounded-3xl bg-[#EBE5DA]/80" />
              <div className="ci-cq-grid-3 gap-4">
                <div className="h-28 animate-pulse motion-reduce:animate-none rounded-2xl bg-[#EBE5DA]/60" />
                <div className="h-28 animate-pulse motion-reduce:animate-none rounded-2xl bg-[#EBE5DA]/60" />
                <div className="h-28 animate-pulse motion-reduce:animate-none rounded-2xl bg-[#EBE5DA]/60" />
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
                  className="rounded-xl bg-[#25221E] px-4 py-2 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] transition-colors cursor-pointer"
                >
                  Retry
                </button>
              </div>
              <p className="text-xs text-[#5C5449]">{viewFatalError}</p>
            </div>
          ) : !loadingProfiles && profiles.length === 0 ? (
            <div className="rounded-3xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] p-6 space-y-3">
              <h3 className="ci-serif-display text-2xl font-semibold text-[#3D3830]">
                No Saved Birth Profiles Available
              </h3>
              <p className="text-xs text-[#5C5449]">
                Create or activate a birth profile in Profiles before opening Chart Intelligence.
              </p>
              <button
                type="button"
                onClick={() => navigate('/app/profiles')}
                className="rounded-xl bg-[#25221E] px-4 py-2 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] transition-colors cursor-pointer"
              >
                Open Profiles
              </button>
            </div>
          ) : isCiViewLocked && ciUnlockStatus ? (
            <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden shadow-[0_18px_42px_-26px_rgba(45,41,35,0.28)]">
              <div className="bg-gradient-to-br from-[#1F2229] via-[#262A32] to-[#302C25] px-6 py-7 sm:px-8 text-[#FAF7F2]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C9B48C]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>One-Time Profile Unlock</span>
                    </p>
                    <h2 className="ci-serif-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#FAF7F2]">
                      Unlock Full Chart Intelligence
                    </h2>
                    <p className="text-xs sm:text-[13px] text-[#FAF7F2]/80 leading-relaxed">
                      Overview and your complete Vedic birth chart remain open. Unlock full Chart Intelligence once for{' '}
                      <strong className="text-[#FAF7F2]">
                        {activeProfileMeta?.name || 'this profile'}
                      </strong>{' '}
                      to permanently access every planetary strength analysis, divisional harmony, yoga ledger, and temporal timing view.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#C9B48C]/30 bg-[#FAF7F2]/[0.06] px-5 py-3.5 text-left sm:text-right shrink-0">
                    <p className="text-[10.5px] uppercase tracking-[0.1em] text-[#C9B48C]">
                      One-time price
                    </p>
                    <p className="font-mono tabular-nums text-2xl font-semibold text-[#FAF7F2] mt-0.5">
                      {formatFixedUsd(ciUnlockStatus.unlockCredits)}
                    </p>
                    <p className="text-[11px] text-[#FAF7F2]/70 mt-0.5">
                      Balance: {formatBalanceUsd(ciUnlockStatus.creditsBalance)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-5 sm:px-8 space-y-4">
                {ciUnlockError && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
                    <span>{ciUnlockError}</span>
                    <button
                      type="button"
                      onClick={() => navigate('/app/billing')}
                      className="font-semibold underline underline-offset-4 cursor-pointer shrink-0"
                    >
                      Add funds
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#5C5449]">
                    Permanent entitlement scoped to this profile. Charged atomically from your USD wallet.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ciUnlockStatus.creditsBalance < ciUnlockStatus.unlockCredits &&
                    !ciUnlockStatus.isAdminExempt ? (
                      <button
                        type="button"
                        onClick={() => navigate('/app/billing')}
                        className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                      >
                        <span>Add Funds to Unlock</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={ciUnlocking}
                        onClick={() => void handleUnlockChartIntelligence()}
                        className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <Lock className="h-3.5 w-3.5 text-[#C9B48C]" />
                        <span>
                          {ciUnlocking
                            ? 'Unlocking…'
                            : `Unlock Chart Intelligence (${formatFixedUsd(
                                ciUnlockStatus.unlockCredits
                              )})`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          ) : isWorkstationMode ? (
            <WorkstationCanvas
              renderPanelContent={renderPanelContent}
              focusedPanelId={focusedPanelId}
              requestedMobilePanelId={requestedMobilePanelId}
              onClearRequestedMobilePanelId={() => setRequestedMobilePanelId(null)}
            />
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
              initialVedicTab={isBirthChartView ? activeBirthChartTab : undefined}
              onVedicTabChange={isBirthChartView ? handleSingleViewVedicTabChange : undefined}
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
                <SlidingSegmentedControl
                  size="sm"
                  variant="oat-bar"
                  shape="pill"
                  ariaLabel="Chart layout style"
                  activeId={chartStyle}
                  onChange={(id) => {
                    if (id === 'north' || id === 'south') setChartStyle(id);
                  }}
                  items={[
                    { id: 'north', label: 'North' },
                    { id: 'south', label: 'South' },
                  ]}
                />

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

            <div className="ci-cq flex-1 min-h-0 overflow-y-auto px-3.5 py-4 sm:px-6 sm:py-5">
              <BirthChartFullView
                initialVedicTab="chart"
                compactHeader
                hostContext="modal"
                onNavigateIntelligence={(pillar, view, opts) => {
                  setBirthChartModalOpen(false);
                  handleCrossNavigate(pillar, view, opts?.entityRef);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ChartIntelligenceWorkspace: React.FC = () => {
  const { profileId, pillar: pillarParam, view: viewParam } = useParams<{
    profileId?: string;
    pillar?: string;
    view?: string;
  }>();
  const [searchParams] = useSearchParams();

  // Distinguish /app/intelligence/:categorySlug (including legacy category aliases) from /app/intelligence/:profileId
  const normalizedSegment = String(profileId || '').trim().toLowerCase();
  const isCategorySlug = isKnownIntelligenceCategorySlug(profileId);

  const initialProfileId =
    (!isCategorySlug && profileId) || searchParams.get('profileId') || undefined;
  const routeCategoryCandidate = isCategorySlug ? normalizedSegment : undefined;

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

  const rawWorkstation = searchParams.get('workstation');
  const hasExplicitViewRoute = Boolean(pillarParam || routeCategoryCandidate || viewParam);
  let initialWorkstationMode = false;
  if (rawWorkstation === '1') {
    initialWorkstationMode = true;
  } else if (rawWorkstation === '0' || hasExplicitViewRoute) {
    initialWorkstationMode = false;
  } else {
    try {
      initialWorkstationMode = localStorage.getItem('cc_ci_workstation_mode') === 'true';
    } catch {
      initialWorkstationMode = false;
    }
  }

  const { view: initialView } = resolvePillarAndView(
    effectivePillarParam,
    effectiveViewParam,
    false
  );
  const initialIsBirthChart =
    initialView.categoryId === 'birth-chart' || initialView.rendererViewId === 'birth-chart';
  const initialSliceKey: ChartIntelligenceSliceKey =
    initialWorkstationMode || initialIsBirthChart ? 'overview' : initialView.sliceKey;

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
      initialSliceKey={initialSliceKey}
      initialWorkstationMode={initialWorkstationMode}
    >
      <WorkspaceShellInner routeCategoryCandidate={routeCategoryCandidate} />
    </IntelligenceProvider>
  );
};

export default ChartIntelligenceWorkspace;
