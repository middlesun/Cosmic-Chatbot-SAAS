import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import type {
  CompiledChartJson,
  DailyTransitsPayload,
  NatalTruthDossierClient,
} from '../ChartViewer';
import { PREVIEW_DAILY_TRANSITS } from '../previewFixtures';
import {
  getPreviewChartJson,
  getPreviewLineage,
  getPreviewSlice,
  getPreviewSummary,
  PREVIEW_INTELLIGENCE_PROFILES,
} from './intelligencePreviewFixture';
import type {
  ChartIntelligenceHouseFrame,
  ChartIntelligenceSliceKey,
  IntelligenceProfileMeta,
  IntelligenceSliceResponse,
  IntelligenceSummaryResponse,
  LabProviderDiffReportClient,
  LineageInspectionPayloadClient,
} from './intelligenceTypes';
import {
  DEFAULT_WORKSTATION_STATE,
  fromSavedWorkspaceConfig,
  getInvestigativePresetById,
  MAX_SAVED_WORKSPACES,
  serializeWorkspaceConfigFingerprint,
  toSavedWorkspaceConfig,
  WORKSPACE_LAYOUT_VERSION,
  type SavedWorkspaceConfig,
  type SavedWorkspaceRecord,
  type WorkstationState,
} from './workstationPresets';

const WORKSTATION_STATE_STORAGE_KEY = 'cc_ci_workstation_state_v1';
const WORKSTATION_META_STORAGE_KEY = 'cc_ci_active_workspace_meta_v1';
const CHART_STYLE_STORAGE_KEY = 'cc_ci_chart_style_v1';

export interface CachedProfileChartEntry {
  profileId: string;
  chart: CompiledChartJson | null;
  dailyTransits: DailyTransitsPayload | null;
  gender: string | null;
  dossier: NatalTruthDossierClient | null;
  lifeContextCompleteness: number;
  fetchedAt: string;
}

export interface ChartProvenanceAudit {
  profileIdMatches: boolean;
  chartAscendantSign: string | null;
  summaryAscendantSign: string | null;
  ascendantMatches: boolean | null;
  ayanamsha: string;
  providerLabel: string | null;
  generatedAt: string | null;
  nodeConvention: 'mean' | 'true' | 'unspecified';
  nodeConventionExplicit: boolean;
  activeHouseFrame: ChartIntelligenceHouseFrame;
  houseFrameNote: string | null;
  shadbalaNote: string;
  provenanceMismatchNote: string | null;
}

interface StoredWorkspaceMeta {
  activeWorkspaceId: string | null;
  activePresetId: string | null;
}

export interface WorkspaceMutationResult {
  ok: boolean;
  workspace?: SavedWorkspaceRecord;
  error?: string;
  requiresAuth?: boolean;
  limitReached?: boolean;
}

export type WorkspacesModalInitialTab = 'saved' | 'presets' | 'save-as';

export interface SliceQueryOptions {
  houseFrame?: ChartIntelligenceHouseFrame;
  targetDate?: string;
}

export interface SnapshotPreparingState {
  active: boolean;
  code: string;
  message: string;
  retryAfterMs: number;
  source: 'bootstrap' | 'slice' | 'batch' | 'refresh';
}

export interface EntitlementRequiredState {
  active: boolean;
  code: string;
  profileId: string;
  message: string;
  activationCostCredits: number;
  creditsBalance?: number;
  isAdminExempt: boolean;
  profile?: {
    id: string;
    name: string;
    short_name?: string | null;
    birth_date?: string | null;
    birth_time?: string | null;
    birth_city?: string | null;
    birth_state?: string | null;
    birth_country?: string | null;
    is_activated?: boolean;
  };
}

const MAX_BATCH_SLICE_KEYS = 6;

function parseEntitlementRequiredPayload(
  status: number,
  json: unknown,
  fallbackProfileId: string
): EntitlementRequiredState | null {
  const rec = json && typeof json === 'object' ? (json as Record<string, unknown>) : null;
  if (
    status === 402 ||
    rec?.status === 'entitlement_required' ||
    rec?.code === 'ENTITLEMENT_REQUIRED' ||
    rec?.entitlementRequired === true
  ) {
    const profileObj =
      rec?.profile && typeof rec.profile === 'object'
        ? (rec.profile as EntitlementRequiredState['profile'])
        : undefined;
    return {
      active: true,
      code: typeof rec?.code === 'string' ? rec.code : 'ENTITLEMENT_REQUIRED',
      profileId:
        typeof rec?.profileId === 'string' && rec.profileId.trim()
          ? rec.profileId
          : fallbackProfileId,
      message:
        typeof rec?.message === 'string' && rec.message.trim()
          ? rec.message
          : typeof rec?.error === 'string' && rec.error.trim()
            ? rec.error
            : 'Activate this birth chart to unlock Chart Intelligence.',
      activationCostCredits:
        typeof rec?.activationCostCredits === 'number' ? rec.activationCostCredits : 5000,
      creditsBalance:
        typeof rec?.creditsBalance === 'number' ? rec.creditsBalance : undefined,
      isAdminExempt: Boolean(rec?.isAdminExempt),
      profile: profileObj,
    };
  }
  return null;
}

function parseSnapshotPendingPayload(
  status: number,
  json: unknown,
  source: 'bootstrap' | 'slice' | 'batch' | 'refresh'
): SnapshotPreparingState | null {
  const rec = json && typeof json === 'object' ? (json as Record<string, unknown>) : null;
  if (
    status === 202 ||
    rec?.status === 'preparing' ||
    rec?.code === 'SNAPSHOT_PENDING'
  ) {
    return {
      active: true,
      code: typeof rec?.code === 'string' ? rec.code : 'SNAPSHOT_PENDING',
      message:
        typeof rec?.message === 'string' && rec.message.trim()
          ? rec.message
          : 'Chart intelligence snapshot is being prepared.',
      retryAfterMs: typeof rec?.retryAfterMs === 'number' ? rec.retryAfterMs : 2000,
      source,
    };
  }
  return null;
}

function readInitialWorkstationState(): WorkstationState {
  if (typeof window === 'undefined') return DEFAULT_WORKSTATION_STATE;
  try {
    const raw = localStorage.getItem(WORKSTATION_STATE_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSTATION_STATE;
    const parsed = JSON.parse(raw) as Partial<SavedWorkspaceConfig & WorkstationState>;
    if (
      Array.isArray(parsed.columns) &&
      parsed.columns.length > 0 &&
      parsed.panelsById &&
      typeof parsed.panelsById === 'object'
    ) {
      return fromSavedWorkspaceConfig({
        columns: parsed.columns,
        panelsById: parsed.panelsById,
        syncDefaults: parsed.syncDefaults,
        compareConfig: parsed.compareConfig,
        panelCount: Object.keys(parsed.panelsById).length,
        columnCount: parsed.columns.length,
      });
    }
  } catch {
    // ignore corrupt draft
  }
  return DEFAULT_WORKSTATION_STATE;
}

function readInitialWorkspaceMeta(): StoredWorkspaceMeta {
  if (typeof window === 'undefined') {
    return { activeWorkspaceId: null, activePresetId: null };
  }
  try {
    const raw = localStorage.getItem(WORKSTATION_META_STORAGE_KEY);
    if (!raw) return { activeWorkspaceId: null, activePresetId: null };
    const parsed = JSON.parse(raw) as Partial<StoredWorkspaceMeta>;
    return {
      activeWorkspaceId: typeof parsed.activeWorkspaceId === 'string' ? parsed.activeWorkspaceId : null,
      activePresetId: typeof parsed.activePresetId === 'string' ? parsed.activePresetId : null,
    };
  } catch {
    return { activeWorkspaceId: null, activePresetId: null };
  }
}

export interface IntelligenceContextValue {
  profiles: IntelligenceProfileMeta[];
  activeProfileId: string;
  setActiveProfileId: (id: string) => void;
  targetDate: string;
  setTargetDate: (dateIso: string) => void;
  houseFrame: ChartIntelligenceHouseFrame;
  setHouseFrame: (frame: ChartIntelligenceHouseFrame) => void;
  isLabMode: boolean;
  setIsLabMode: (enabled: boolean) => void;
  canUseLabMode: boolean;
  isPreviewMode: boolean;
  loadingProfiles: boolean;
  loadingSummary: boolean;
  loadingSlice: boolean;
  refreshing: boolean;
  error: string | null;
  profilesError: string | null;
  summaryError: string | null;
  preparingState: SnapshotPreparingState | null;
  entitlementRequiredState: EntitlementRequiredState | null;
  hasBootstrappedCurrentConfig: boolean;
  setActiveViewSliceKey: (sliceKey: ChartIntelligenceSliceKey) => void;
  getSliceError: (
    sliceKey: ChartIntelligenceSliceKey,
    options?: SliceQueryOptions
  ) => string | null;
  summary: IntelligenceSummaryResponse | null;
  getCachedSlice: (
    sliceKey: ChartIntelligenceSliceKey,
    options?: SliceQueryOptions
  ) => IntelligenceSliceResponse | null;
  loadSlice: (
    sliceKey: ChartIntelligenceSliceKey,
    force?: boolean,
    options?: SliceQueryOptions
  ) => Promise<void>;
  loadSlicesBatch: (
    sliceKeys: ChartIntelligenceSliceKey[],
    options?: SliceQueryOptions & { force?: boolean }
  ) => Promise<void>;
  retryProfiles: () => Promise<void>;
  retrySummary: () => Promise<void>;
  checkSnapshotReady: () => Promise<void>;
  retrySlice: (
    sliceKey: ChartIntelligenceSliceKey,
    options?: SliceQueryOptions
  ) => Promise<void>;
  refreshSnapshot: () => Promise<void>;
  activeInspectorRef: string | null;
  inspectorOpen: boolean;
  inspectorLoading: boolean;
  inspectorError: string | null;
  inspectorData: LineageInspectionPayloadClient | null;
  openInspector: (entityRef: string) => void;
  closeInspector: () => void;
  runLabProviderDiff: () => Promise<LabProviderDiffReportClient | null>;
  acquireTransits: (targetDateOverride?: string) => Promise<{
    ok: boolean;
    ephemerisStatus?: string;
    message?: string;
  }>;
  comparedEntities: string[];
  setComparedEntities: (refs: string[]) => void;
  toggleComparedEntity: (entityRef: string) => void;
  clearComparedEntities: () => void;
  focusedHouse: number | null;
  setFocusedHouse: (houseNumber: number | null) => void;
  focusedDomain: string | null;
  setFocusedDomain: (domainId: string | null) => void;
  timeHorizonPreset: 'current' | '1y' | '5y' | 'full_md';
  setTimeHorizonPreset: (preset: 'current' | '1y' | '5y' | 'full_md') => void;
  fontSizeMode: 'small' | 'medium' | 'large';
  setFontSize: (mode: 'small' | 'medium' | 'large') => void;
  isWorkstationMode: boolean;
  setIsWorkstationMode: (val: boolean) => void;

  // Phase 5: Profile-independent Workstation Canvas & Saved Custom Workspaces (max 20)
  workstationState: WorkstationState;
  updateWorkstationState: (
    updater: WorkstationState | ((prev: WorkstationState) => WorkstationState)
  ) => void;
  resetWorkstationState: () => void;
  savedWorkspaces: SavedWorkspaceRecord[];
  savedWorkspacesLimit: number;
  loadingSavedWorkspaces: boolean;
  savingWorkspace: boolean;
  savedWorkspacesError: string | null;
  activeWorkspaceId: string | null;
  activePresetId: string | null;
  activeWorkspaceName: string;
  isWorkspaceDirty: boolean;
  workspacesModalOpen: boolean;
  workspacesModalTab: WorkspacesModalInitialTab;
  openWorkspacesModal: (tab?: WorkspacesModalInitialTab) => void;
  closeWorkspacesModal: () => void;
  loadSavedWorkspaces: () => Promise<void>;
  applyWorkspacePreset: (presetId: string) => void;
  loadSavedWorkspace: (workspaceId: string) => void;
  saveCurrentWorkspaceAsNew: (
    name: string,
    description?: string,
    overrideConfig?: SavedWorkspaceConfig
  ) => Promise<WorkspaceMutationResult>;
  overwriteSavedWorkspace: (
    workspaceId: string,
    overrides?: { name?: string; description?: string }
  ) => Promise<WorkspaceMutationResult>;
  renameSavedWorkspace: (
    workspaceId: string,
    name: string,
    description?: string
  ) => Promise<WorkspaceMutationResult>;
  duplicateSavedWorkspace: (workspaceId: string) => Promise<WorkspaceMutationResult>;
  deleteSavedWorkspace: (workspaceId: string) => Promise<WorkspaceMutationResult>;

  // Phase P3: Native Birth Chart (chart_json) Bridge & North/South Style Sync
  chartStyle: 'north' | 'south';
  setChartStyle: (style: 'north' | 'south') => void;
  chartJson: CompiledChartJson | null;
  chartJsonProfileId: string | null;
  chartDailyTransits: DailyTransitsPayload | null;
  chartProfileGender: string | null;
  chartDossier: NatalTruthDossierClient | null;
  chartLifeContextCompleteness: number;
  loadingChartJson: boolean;
  chartJsonError: string | null;
  loadChartJson: (force?: boolean) => Promise<void>;
  retryChartJson: () => Promise<void>;
  updateCachedDossier: (profileId: string, nextDossier: NatalTruthDossierClient) => void;
  chartProvenance: ChartProvenanceAudit | null;
}

export const IntelligenceContext = createContext<IntelligenceContextValue | undefined>(undefined);

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const IntelligenceProvider: React.FC<{
  initialProfileId?: string;
  initialTargetDate?: string;
  initialHouseFrame?: ChartIntelligenceHouseFrame;
  initialSliceKey?: ChartIntelligenceSliceKey;
  initialWorkstationMode?: boolean;
  children: React.ReactNode;
}> = ({
  initialProfileId,
  initialTargetDate,
  initialHouseFrame,
  initialSliceKey,
  initialWorkstationMode,
  children,
}) => {
  const { appUser, isPreviewMode, getAccessToken } = useAuth();
  const sharedProfileCtx = useOptionalActiveProfile();
  const canUseLabMode = Boolean(appUser?.is_admin && !isPreviewMode);

  const [profiles, setProfiles] = useState<IntelligenceProfileMeta[]>([]);
  const [activeProfileId, setActiveProfileIdState] = useState<string>(
    initialProfileId || sharedProfileCtx?.activeProfileId || ''
  );
  const sharedProfileIdRef = useRef<string>(sharedProfileCtx?.activeProfileId || '');
  sharedProfileIdRef.current = sharedProfileCtx?.activeProfileId || '';
  const prevSharedProfileIdRef = useRef<string>(sharedProfileCtx?.activeProfileId || '');

  const setActiveProfileId = useCallback(
    (id: string) => {
      const trimmed = id.trim();
      if (!trimmed) return;
      prevSharedProfileIdRef.current = trimmed;
      setActiveProfileIdState(trimmed);
      sharedProfileCtx?.setActiveProfileId(trimmed);
    },
    [sharedProfileCtx]
  );

  const [targetDate, setTargetDate] = useState<string>(initialTargetDate || getTodayIso);
  const [houseFrame, setHouseFrame] = useState<ChartIntelligenceHouseFrame>(
    initialHouseFrame || 'whole_sign'
  );
  const [isLabModeState, setIsLabModeState] = useState<boolean>(false);

  const [loadingProfiles, setLoadingProfiles] = useState<boolean>(true);
  const [loadingSummary, setLoadingSummary] = useState<boolean>(false);
  const [loadingSlice, setLoadingSlice] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [preparingState, setPreparingState] = useState<SnapshotPreparingState | null>(null);
  const [entitlementRequiredState, setEntitlementRequiredState] =
    useState<EntitlementRequiredState | null>(null);
  const [sliceErrors, setSliceErrors] = useState<Record<string, string | null>>({});
  const [summary, setSummary] = useState<IntelligenceSummaryResponse | null>(null);
  const [bootstrappedConfigKey, setBootstrappedConfigKey] = useState<string>('');

  // Client-side Map cache keyed by `${profileId}:${sliceKey}:${targetDate}:${houseFrame}:${isLabMode}`
  const sliceCacheRef = useRef<Map<string, IntelligenceSliceResponse>>(new Map());
  const [cacheVersion, setCacheVersion] = useState<number>(0);
  const profilesRef = useRef<IntelligenceProfileMeta[]>([]);
  const activeViewSliceKeyRef = useRef<ChartIntelligenceSliceKey>(initialSliceKey || 'overview');
  const setActiveViewSliceKey = useCallback((sliceKey: ChartIntelligenceSliceKey) => {
    activeViewSliceKeyRef.current = sliceKey;
  }, []);
  const inFlightSummaryRef = useRef<Map<string, Promise<void>>>(new Map());
  const inFlightSliceRef = useRef<Map<string, Promise<void>>>(new Map());

  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  // Shared comparative & focal state preserved across workspace switches
  const [comparedEntities, setComparedEntitiesState] = useState<string[]>([]);
  const [focusedHouse, setFocusedHouse] = useState<number | null>(null);
  const [focusedDomain, setFocusedDomain] = useState<string | null>(null);
  const [timeHorizonPreset, setTimeHorizonPreset] = useState<'current' | '1y' | '5y' | 'full_md'>('current');
  const [fontSizeMode, setFontSizeModeState] = useState<'small' | 'medium' | 'large'>(() => {
    if (typeof window === 'undefined') return 'small';
    try {
      const saved = localStorage.getItem('cc_ci_font_size');
      if (saved === 'small' || saved === 'medium' || saved === 'large') return saved;
    } catch {}
    return 'small';
  });

  const setFontSize = useCallback((mode: 'small' | 'medium' | 'large') => {
    setFontSizeModeState(mode);
    try {
      localStorage.setItem('cc_ci_font_size', mode);
    } catch {}
  }, []);

  const [isWorkstationMode, setIsWorkstationMode] = useState<boolean>(() => {
    if (typeof initialWorkstationMode === 'boolean') {
      return initialWorkstationMode;
    }
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('cc_ci_workstation_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('cc_ci_workstation_mode', String(isWorkstationMode));
    } catch {}
  }, [isWorkstationMode]);

  // ─── Phase P3: Synchronized Kundli Style & Lazy Per-Profile chart_json Cache ─
  const [chartStyle, setChartStyleState] = useState<'north' | 'south'>(() => {
    if (typeof window === 'undefined') return 'north';
    try {
      const saved = localStorage.getItem(CHART_STYLE_STORAGE_KEY);
      if (saved === 'north' || saved === 'south') return saved;
    } catch {}
    return 'north';
  });

  const setChartStyle = useCallback((nextStyle: 'north' | 'south') => {
    setChartStyleState(nextStyle);
    try {
      localStorage.setItem(CHART_STYLE_STORAGE_KEY, nextStyle);
    } catch {}
  }, []);

  const chartCacheRef = useRef<Map<string, CachedProfileChartEntry>>(new Map());
  const inFlightChartRef = useRef<Map<string, Promise<void>>>(new Map());
  const [chartCacheVersion, setChartCacheVersion] = useState<number>(0);
  const [loadingChartJson, setLoadingChartJson] = useState<boolean>(false);
  const [chartJsonErrors, setChartJsonErrors] = useState<Record<string, string | null>>({});

  // ─── Phase 5: Workstation Layout & Account-Level Saved Workspaces ──────────
  const initialMeta = useMemo(() => readInitialWorkspaceMeta(), []);
  const [workstationState, setWorkstationState] = useState<WorkstationState>(readInitialWorkstationState);
  const [savedWorkspaces, setSavedWorkspaces] = useState<SavedWorkspaceRecord[]>([]);
  const [savedWorkspacesLimit, setSavedWorkspacesLimit] = useState<number>(MAX_SAVED_WORKSPACES);
  const [loadingSavedWorkspaces, setLoadingSavedWorkspaces] = useState<boolean>(false);
  const [savingWorkspace, setSavingWorkspace] = useState<boolean>(false);
  const [savedWorkspacesError, setSavedWorkspacesError] = useState<string | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(initialMeta.activeWorkspaceId);
  const [activePresetId, setActivePresetId] = useState<string | null>(initialMeta.activePresetId);
  const [workspacesModalOpen, setWorkspacesModalOpen] = useState<boolean>(false);
  const [workspacesModalTab, setWorkspacesModalTab] = useState<WorkspacesModalInitialTab>('saved');

  // Persist active workstation draft & meta in localStorage (profile-independent!)
  useEffect(() => {
    try {
      const clean = toSavedWorkspaceConfig(workstationState);
      localStorage.setItem(WORKSTATION_STATE_STORAGE_KEY, JSON.stringify(clean));
    } catch {}
  }, [workstationState]);

  useEffect(() => {
    try {
      localStorage.setItem(
        WORKSTATION_META_STORAGE_KEY,
        JSON.stringify({ activeWorkspaceId, activePresetId })
      );
    } catch {}
  }, [activeWorkspaceId, activePresetId]);

  const updateWorkstationState = useCallback(
    (updater: WorkstationState | ((prev: WorkstationState) => WorkstationState)) => {
      setWorkstationState((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    },
    []
  );

  const resetWorkstationState = useCallback(() => {
    setWorkstationState(
      JSON.parse(JSON.stringify(DEFAULT_WORKSTATION_STATE)) as WorkstationState
    );
    setActiveWorkspaceId(null);
    setActivePresetId(null);
  }, []);

  const openWorkspacesModal = useCallback((tab?: WorkspacesModalInitialTab) => {
    if (tab) {
      setWorkspacesModalTab(tab);
    } else {
      setWorkspacesModalTab(isPreviewMode ? 'presets' : 'saved');
    }
    setWorkspacesModalOpen(true);
  }, [isPreviewMode]);

  const closeWorkspacesModal = useCallback(() => {
    setWorkspacesModalOpen(false);
  }, []);

  const buildCurrentSavedConfig = useCallback((): SavedWorkspaceConfig => {
    return toSavedWorkspaceConfig({
      ...workstationState,
      syncDefaults: {
        houseFrame,
        timeHorizonPreset,
      },
      compareConfig: {
        entities: comparedEntities.slice(0, 3),
        ...(workstationState.compareConfig?.mode
          ? { mode: workstationState.compareConfig.mode }
          : {}),
      },
    });
  }, [comparedEntities, houseFrame, timeHorizonPreset, workstationState]);

  const loadSavedWorkspaces = useCallback(async () => {
    if (isPreviewMode) {
      setSavedWorkspaces([]);
      setSavedWorkspacesError(null);
      setLoadingSavedWorkspaces(false);
      return;
    }

    setLoadingSavedWorkspaces(true);
    setSavedWorkspacesError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setSavedWorkspaces([]);
        setLoadingSavedWorkspaces(false);
        return;
      }
      const res = await fetch('/api/intelligence/workspaces', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSavedWorkspacesError(json.error || `Unable to load saved workspaces (${res.status}).`);
        return;
      }
      const list = Array.isArray(json.workspaces)
        ? (json.workspaces as SavedWorkspaceRecord[])
        : [];
      setSavedWorkspaces(list);
      if (typeof json.maxLimit === 'number' && json.maxLimit > 0) {
        setSavedWorkspacesLimit(json.maxLimit);
      }
      setActiveWorkspaceId((prevId) => {
        if (!prevId) return null;
        return list.some((w) => w.id === prevId) ? prevId : null;
      });
      setSavedWorkspacesError(null);
    } catch {
      setSavedWorkspacesError('Network error loading saved workspaces.');
    } finally {
      setLoadingSavedWorkspaces(false);
    }
  }, [getAccessToken, isPreviewMode]);

  useEffect(() => {
    void loadSavedWorkspaces();
  }, [loadSavedWorkspaces]);

  const applyWorkspacePreset = useCallback((presetId: string) => {
    const preset = getInvestigativePresetById(presetId);
    if (!preset) return;
    const nextState = fromSavedWorkspaceConfig(preset.config);
    setWorkstationState(nextState);
    if (nextState.syncDefaults?.houseFrame) {
      setHouseFrame(nextState.syncDefaults.houseFrame);
    }
    if (nextState.syncDefaults?.timeHorizonPreset) {
      setTimeHorizonPreset(nextState.syncDefaults.timeHorizonPreset);
    }
    if (Array.isArray(nextState.compareConfig?.entities)) {
      setComparedEntitiesState(nextState.compareConfig.entities.slice(0, 3));
    }
    setActiveWorkspaceId(null);
    setActivePresetId(preset.id);
    setIsWorkstationMode(true);
  }, []);

  const loadSavedWorkspace = useCallback(
    (workspaceId: string) => {
      const target = savedWorkspaces.find((w) => w.id === workspaceId);
      if (!target) return;
      const nextState = fromSavedWorkspaceConfig(target.config_json);
      setWorkstationState(nextState);
      if (nextState.syncDefaults?.houseFrame) {
        setHouseFrame(nextState.syncDefaults.houseFrame);
      }
      if (nextState.syncDefaults?.timeHorizonPreset) {
        setTimeHorizonPreset(nextState.syncDefaults.timeHorizonPreset);
      }
      if (Array.isArray(nextState.compareConfig?.entities)) {
        setComparedEntitiesState(nextState.compareConfig.entities.slice(0, 3));
      }
      setActiveWorkspaceId(target.id);
      setActivePresetId(null);
      setIsWorkstationMode(true);
    },
    [savedWorkspaces]
  );

  const saveCurrentWorkspaceAsNew = useCallback(
    async (
      name: string,
      description = '',
      overrideConfig?: SavedWorkspaceConfig
    ): Promise<WorkspaceMutationResult> => {
      if (isPreviewMode) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Sign in to save custom workspaces to your account.',
        };
      }
      const trimmedName = name.trim();
      if (!trimmedName) {
        return { ok: false, error: 'Please enter a workspace name.' };
      }
      if (savedWorkspaces.length >= savedWorkspacesLimit) {
        return {
          ok: false,
          limitReached: true,
          error: `You have reached the maximum of ${savedWorkspacesLimit} saved workspaces. Update or delete an existing workspace first.`,
        };
      }

      setSavingWorkspace(true);
      setSavedWorkspacesError(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          return {
            ok: false,
            requiresAuth: true,
            error: 'Please sign in to save custom workspaces.',
          };
        }
        const configToSave = overrideConfig
          ? toSavedWorkspaceConfig(fromSavedWorkspaceConfig(overrideConfig))
          : buildCurrentSavedConfig();

        const res = await fetch('/api/intelligence/workspaces', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: trimmedName,
            description: description.trim(),
            layout_version: WORKSPACE_LAYOUT_VERSION,
            config_json: configToSave,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = json.error || `Unable to save workspace (${res.status}).`;
          setSavedWorkspacesError(msg);
          return {
            ok: false,
            error: msg,
            limitReached: res.status === 409 || json.code === 'WORKSPACE_LIMIT_REACHED',
          };
        }
        const created = json.workspace as SavedWorkspaceRecord;
        setSavedWorkspaces((prev) => [created, ...prev.filter((w) => w.id !== created.id)]);
        if (!overrideConfig) {
          setActiveWorkspaceId(created.id);
          setActivePresetId(null);
          setWorkstationState(fromSavedWorkspaceConfig(created.config_json));
        }
        return { ok: true, workspace: created };
      } catch {
        const msg = 'Network error saving workspace.';
        setSavedWorkspacesError(msg);
        return { ok: false, error: msg };
      } finally {
        setSavingWorkspace(false);
      }
    },
    [
      buildCurrentSavedConfig,
      getAccessToken,
      isPreviewMode,
      savedWorkspaces.length,
      savedWorkspacesLimit,
    ]
  );

  const overwriteSavedWorkspace = useCallback(
    async (
      workspaceId: string,
      overrides?: { name?: string; description?: string }
    ): Promise<WorkspaceMutationResult> => {
      if (isPreviewMode) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Sign in to update saved workspaces.',
        };
      }
      setSavingWorkspace(true);
      setSavedWorkspacesError(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          return {
            ok: false,
            requiresAuth: true,
            error: 'Please sign in to update saved workspaces.',
          };
        }
        const configToSave = buildCurrentSavedConfig();
        const payload: Record<string, unknown> = {
          layout_version: WORKSPACE_LAYOUT_VERSION,
          config_json: configToSave,
        };
        if (overrides?.name !== undefined) payload.name = overrides.name.trim();
        if (overrides?.description !== undefined) payload.description = overrides.description.trim();

        const res = await fetch(`/api/intelligence/workspaces/${encodeURIComponent(workspaceId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = json.error || `Unable to update workspace (${res.status}).`;
          setSavedWorkspacesError(msg);
          return { ok: false, error: msg };
        }
        const updated = json.workspace as SavedWorkspaceRecord;
        setSavedWorkspaces((prev) => [
          updated,
          ...prev.filter((w) => w.id !== updated.id),
        ]);
        setActiveWorkspaceId(updated.id);
        setActivePresetId(null);
        setWorkstationState(fromSavedWorkspaceConfig(updated.config_json));
        return { ok: true, workspace: updated };
      } catch {
        const msg = 'Network error updating workspace.';
        setSavedWorkspacesError(msg);
        return { ok: false, error: msg };
      } finally {
        setSavingWorkspace(false);
      }
    },
    [buildCurrentSavedConfig, getAccessToken, isPreviewMode]
  );

  const renameSavedWorkspace = useCallback(
    async (
      workspaceId: string,
      name: string,
      description?: string
    ): Promise<WorkspaceMutationResult> => {
      if (isPreviewMode) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Sign in to rename saved workspaces.',
        };
      }
      const trimmedName = name.trim();
      if (!trimmedName) {
        return { ok: false, error: 'Workspace name cannot be empty.' };
      }
      setSavingWorkspace(true);
      setSavedWorkspacesError(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          return {
            ok: false,
            requiresAuth: true,
            error: 'Please sign in to rename saved workspaces.',
          };
        }
        const payload: Record<string, unknown> = { name: trimmedName };
        if (description !== undefined) payload.description = description.trim();

        const res = await fetch(`/api/intelligence/workspaces/${encodeURIComponent(workspaceId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = json.error || `Unable to rename workspace (${res.status}).`;
          setSavedWorkspacesError(msg);
          return { ok: false, error: msg };
        }
        const updated = json.workspace as SavedWorkspaceRecord;
        setSavedWorkspaces((prev) =>
          prev.map((w) => (w.id === updated.id ? updated : w))
        );
        return { ok: true, workspace: updated };
      } catch {
        const msg = 'Network error renaming workspace.';
        setSavedWorkspacesError(msg);
        return { ok: false, error: msg };
      } finally {
        setSavingWorkspace(false);
      }
    },
    [getAccessToken, isPreviewMode]
  );

  const duplicateSavedWorkspace = useCallback(
    async (workspaceId: string): Promise<WorkspaceMutationResult> => {
      if (isPreviewMode) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Sign in to duplicate saved workspaces.',
        };
      }
      if (savedWorkspaces.length >= savedWorkspacesLimit) {
        return {
          ok: false,
          limitReached: true,
          error: `You have reached the maximum of ${savedWorkspacesLimit} saved workspaces. Delete an existing workspace before duplicating.`,
        };
      }
      setSavingWorkspace(true);
      setSavedWorkspacesError(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          return {
            ok: false,
            requiresAuth: true,
            error: 'Please sign in to duplicate saved workspaces.',
          };
        }
        const res = await fetch('/api/intelligence/workspaces', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ sourceWorkspaceId: workspaceId }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = json.error || `Unable to duplicate workspace (${res.status}).`;
          setSavedWorkspacesError(msg);
          return {
            ok: false,
            error: msg,
            limitReached: res.status === 409 || json.code === 'WORKSPACE_LIMIT_REACHED',
          };
        }
        const created = json.workspace as SavedWorkspaceRecord;
        setSavedWorkspaces((prev) => [created, ...prev]);
        return { ok: true, workspace: created };
      } catch {
        const msg = 'Network error duplicating workspace.';
        setSavedWorkspacesError(msg);
        return { ok: false, error: msg };
      } finally {
        setSavingWorkspace(false);
      }
    },
    [getAccessToken, isPreviewMode, savedWorkspaces.length, savedWorkspacesLimit]
  );

  const deleteSavedWorkspace = useCallback(
    async (workspaceId: string): Promise<WorkspaceMutationResult> => {
      if (isPreviewMode) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Sign in to delete saved workspaces.',
        };
      }
      setSavingWorkspace(true);
      setSavedWorkspacesError(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          return {
            ok: false,
            requiresAuth: true,
            error: 'Please sign in to delete saved workspaces.',
          };
        }
        const res = await fetch(`/api/intelligence/workspaces/${encodeURIComponent(workspaceId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = json.error || `Unable to delete workspace (${res.status}).`;
          setSavedWorkspacesError(msg);
          return { ok: false, error: msg };
        }
        setSavedWorkspaces((prev) => prev.filter((w) => w.id !== workspaceId));
        setActiveWorkspaceId((prev) => (prev === workspaceId ? null : prev));
        return { ok: true };
      } catch {
        const msg = 'Network error deleting workspace.';
        setSavedWorkspacesError(msg);
        return { ok: false, error: msg };
      } finally {
        setSavingWorkspace(false);
      }
    },
    [getAccessToken, isPreviewMode]
  );

  const activeSavedRecord = useMemo(
    () => (activeWorkspaceId ? savedWorkspaces.find((w) => w.id === activeWorkspaceId) || null : null),
    [activeWorkspaceId, savedWorkspaces]
  );

  const activePresetRecord = useMemo(
    () => (activePresetId ? getInvestigativePresetById(activePresetId) : null),
    [activePresetId]
  );

  const activeWorkspaceName = useMemo(() => {
    if (activeSavedRecord) return activeSavedRecord.name;
    if (activePresetRecord) return activePresetRecord.name;
    return 'Custom Layout';
  }, [activePresetRecord, activeSavedRecord]);

  const isWorkspaceDirty = useMemo(() => {
    const currentFp = serializeWorkspaceConfigFingerprint(buildCurrentSavedConfig());
    if (activeSavedRecord) {
      return currentFp !== serializeWorkspaceConfigFingerprint(activeSavedRecord.config_json);
    }
    if (activePresetRecord) {
      return currentFp !== serializeWorkspaceConfigFingerprint(activePresetRecord.config);
    }
    return (
      currentFp !==
      serializeWorkspaceConfigFingerprint(toSavedWorkspaceConfig(DEFAULT_WORKSTATION_STATE))
    );
  }, [activePresetRecord, activeSavedRecord, buildCurrentSavedConfig]);

  const prevProfileIdRef = useRef<string>(activeProfileId);

  const setComparedEntities = useCallback((refs: string[]) => {
    const clean = Array.from(new Set(refs.map((r) => r.trim()).filter(Boolean))).slice(0, 3);
    setComparedEntitiesState(clean);
  }, []);

  const toggleComparedEntity = useCallback((entityRef: string) => {
    const clean = entityRef.trim();
    if (!clean) return;
    setComparedEntitiesState((prev) => {
      if (prev.includes(clean)) {
        return prev.filter((item) => item !== clean);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), clean];
      }
      return [...prev, clean];
    });
  }, []);

  const clearComparedEntities = useCallback(() => {
    setComparedEntitiesState([]);
  }, []);

  const isLabMode = canUseLabMode && isLabModeState;

  const setIsLabMode = useCallback(
    (enabled: boolean) => {
      if (!canUseLabMode) {
        setIsLabModeState(false);
        return;
      }
      setIsLabModeState(enabled);
    },
    [canUseLabMode]
  );

  // Clear stale summary, preparing state, and profile-local focus when config/profile changes.
  // Saved workspace layout & dynamic bindings remain strictly profile-independent!
  useEffect(() => {
    setSummary((prev) => {
      if (!activeProfileId) return null;
      if (prev?.profile?.id && prev.profile.id !== activeProfileId) return null;
      return prev;
    });
    setSummaryError(null);
    setRefreshError(null);
    setPreparingState(null);
    setEntitlementRequiredState(null);
    if (prevProfileIdRef.current !== activeProfileId) {
      prevProfileIdRef.current = activeProfileId;
      setFocusedHouse(null);
      setFocusedDomain(null);
    }
  }, [activeProfileId, targetDate, houseFrame, isLabMode]);

  // Contextual Inspector state
  const [activeInspectorRef, setActiveInspectorRef] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [inspectorLoading, setInspectorLoading] = useState<boolean>(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);
  const [inspectorData, setInspectorData] = useState<LineageInspectionPayloadClient | null>(null);

  // Sync external initialProfileId / initialTargetDate / initialHouseFrame if provided
  useEffect(() => {
    if (initialProfileId && profiles.some((p) => p.id === initialProfileId)) {
      setActiveProfileIdState(initialProfileId);
    }
  }, [initialProfileId, profiles]);

  // Sync external ActiveProfileContext changes (e.g., global sidebar profile switcher)
  useEffect(() => {
    const sharedId = sharedProfileCtx?.activeProfileId || '';
    if (!sharedId || sharedId === prevSharedProfileIdRef.current) return;
    prevSharedProfileIdRef.current = sharedId;
    if (profiles.length === 0 || profiles.some((p) => p.id === sharedId)) {
      setActiveProfileIdState(sharedId);
    }
  }, [profiles, sharedProfileCtx?.activeProfileId]);

  useEffect(() => {
    if (initialTargetDate && /^\d{4}-\d{2}-\d{2}$/.test(initialTargetDate)) {
      setTargetDate(initialTargetDate);
    }
  }, [initialTargetDate]);

  useEffect(() => {
    if (
      initialHouseFrame === 'whole_sign' ||
      initialHouseFrame === 'sripati' ||
      initialHouseFrame === 'placidus'
    ) {
      setHouseFrame(initialHouseFrame);
    }
  }, [initialHouseFrame]);

  // 1. Load Profile List
  const loadProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    if (isPreviewMode) {
      setProfiles(PREVIEW_INTELLIGENCE_PROFILES);
      const sharedId = sharedProfileIdRef.current;
      setActiveProfileIdState((prev) => {
        if (initialProfileId && PREVIEW_INTELLIGENCE_PROFILES.some((p) => p.id === initialProfileId)) {
          return initialProfileId;
        }
        if (prev && PREVIEW_INTELLIGENCE_PROFILES.some((p) => p.id === prev)) {
          return prev;
        }
        if (sharedId && PREVIEW_INTELLIGENCE_PROFILES.some((p) => p.id === sharedId)) {
          return sharedId;
        }
        return PREVIEW_INTELLIGENCE_PROFILES[0]?.id || '';
      });
      setProfilesError(null);
      setLoadingProfiles(false);
      return;
    }

    try {
      const token = await getAccessToken();
      if (!token) {
        setLoadingProfiles(false);
        return;
      }
      const res = await fetch('/api/intelligence/profiles', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProfilesError(json.error || `Unable to load profiles for Chart Intelligence (${res.status}).`);
        setLoadingProfiles(false);
        return;
      }
      const list = (json.profiles || []) as IntelligenceProfileMeta[];
      setProfiles(list);
      const sharedId = sharedProfileIdRef.current;
      const preferred =
        (initialProfileId && list.some((p) => p.id === initialProfileId) && initialProfileId) ||
        (sharedId && list.some((p) => p.id === sharedId) && sharedId) ||
        json.defaultProfileId ||
        list[0]?.id ||
        '';
      setActiveProfileIdState(preferred);
      setProfilesError(null);
    } catch {
      setProfilesError('Network error loading Chart Intelligence profiles.');
    } finally {
      setLoadingProfiles(false);
    }
  }, [getAccessToken, initialProfileId, isPreviewMode]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const activeConfigKey = activeProfileId
    ? `${activeProfileId}:${targetDate}:${houseFrame}:${isLabMode}`
    : '';
  const hasBootstrappedCurrentConfig = Boolean(
    activeConfigKey && bootstrappedConfigKey === activeConfigKey
  );

  // 2. Bootstrap Summary + Initial Slice in 1 roundtrip whenever profile / date / houseFrame / labMode changes
  const fetchBootstrap = useCallback(
    async (sliceKeyOverride?: ChartIntelligenceSliceKey) => {
      if (!activeProfileId) return;
      const currentProfile = profilesRef.current.find((p) => p.id === activeProfileId);
      const targetSliceKey = sliceKeyOverride || activeViewSliceKeyRef.current || 'overview';
      const summaryKey = `${activeProfileId}:${targetDate}:${houseFrame}:${isLabMode}`;

      if (isPreviewMode && currentProfile) {
        const previewSummary = getPreviewSummary(currentProfile, targetDate, houseFrame);
        setSummary(previewSummary);
        const overviewKey = `${activeProfileId}:overview:${targetDate}:${houseFrame}:${isLabMode}`;
        sliceCacheRef.current.set(overviewKey, {
          profileId: activeProfileId,
          sliceKey: 'overview',
          houseFrame,
          targetDateIso: targetDate,
          laboratoryActive: previewSummary.laboratoryActive,
          cache: previewSummary.cache,
          epistemic: {
            epistemicCategory: 'classical',
            epistemicLabel: 'Analytical Synthesis',
            measurementState: 'measured',
            trustCeiling: 'usable',
            empiricalStatus: 'not_validated',
            compositeAuthorized: false,
            conventionTags: [],
            caveats: [],
          },
          data: previewSummary.overview,
        });
        if (targetSliceKey !== 'overview') {
          const sliceKeyCache = `${activeProfileId}:${targetSliceKey}:${targetDate}:${houseFrame}:${isLabMode}`;
          sliceCacheRef.current.set(
            sliceKeyCache,
            getPreviewSlice(currentProfile, targetSliceKey, houseFrame, targetDate)
          );
        }
        setPreparingState(null);
        setEntitlementRequiredState(null);
        setSummaryError(null);
        setBootstrappedConfigKey(summaryKey);
        setCacheVersion((v) => v + 1);
        return;
      }

      const existingFlight = inFlightSummaryRef.current.get(summaryKey);
      if (existingFlight) return existingFlight;

      const task = (async () => {
        setLoadingSummary(true);
        setSummaryError(null);
        try {
          const token = await getAccessToken();
          if (!token) return;
          const labQuery = isLabMode ? '&labMode=true' : '';
          const res = await fetch(
            `/api/intelligence/profiles/${activeProfileId}/bootstrap?sliceKey=${encodeURIComponent(
              targetSliceKey
            )}&targetDateIso=${encodeURIComponent(
              targetDate
            )}&houseFrame=${encodeURIComponent(houseFrame)}${labQuery}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const json = await res.json().catch(() => ({}));
          const entitlementReq = parseEntitlementRequiredPayload(
            res.status,
            json,
            activeProfileId
          );
          if (entitlementReq) {
            setEntitlementRequiredState(entitlementReq);
            setPreparingState(null);
            setSummaryError(null);
            return;
          }
          const pending = parseSnapshotPendingPayload(res.status, json, 'bootstrap');
          if (pending) {
            setEntitlementRequiredState(null);
            setPreparingState(pending);
            setSummaryError(null);
            return;
          }
          if (!res.ok) {
            setSummaryError(json.error || `Unable to load analytical summary (${res.status}).`);
          } else {
            const bootstrapPayload = json as IntelligenceSummaryResponse & {
              initialSlice?: IntelligenceSliceResponse | null;
            };
            setEntitlementRequiredState(null);
            setPreparingState(null);
            setSummary(bootstrapPayload);
            if (bootstrapPayload?.overview) {
              const overviewKey = `${activeProfileId}:overview:${targetDate}:${houseFrame}:${isLabMode}`;
              const overviewEpistemic =
                bootstrapPayload.initialSlice?.sliceKey === 'overview' &&
                bootstrapPayload.initialSlice.epistemic
                  ? bootstrapPayload.initialSlice.epistemic
                  : {
                      epistemicCategory: 'classical' as const,
                      epistemicLabel: 'Analytical Synthesis',
                      measurementState: 'measured' as const,
                      trustCeiling: 'usable' as const,
                      empiricalStatus: 'not_validated' as const,
                      compositeAuthorized: false as const,
                      conventionTags: [],
                      caveats: [],
                    };
              sliceCacheRef.current.set(overviewKey, {
                profileId: activeProfileId,
                sliceKey: 'overview',
                houseFrame,
                targetDateIso: targetDate,
                laboratoryActive: bootstrapPayload.laboratoryActive,
                cache: bootstrapPayload.cache,
                epistemic: overviewEpistemic,
                data: bootstrapPayload.overview,
              });
            }
            if (bootstrapPayload?.initialSlice?.sliceKey) {
              const initialKey = `${activeProfileId}:${bootstrapPayload.initialSlice.sliceKey}:${targetDate}:${houseFrame}:${isLabMode}`;
              sliceCacheRef.current.set(initialKey, bootstrapPayload.initialSlice);
              setSliceErrors((prev) => ({ ...prev, [initialKey]: null }));
            }
            setBootstrappedConfigKey(summaryKey);
            setCacheVersion((v) => v + 1);
            setSummaryError(null);
          }
        } catch {
          setSummaryError('Network error loading analytical summary.');
        } finally {
          setLoadingSummary(false);
        }
      })().finally(() => {
        inFlightSummaryRef.current.delete(summaryKey);
      });

      inFlightSummaryRef.current.set(summaryKey, task);
      return task;
    },
    [activeProfileId, getAccessToken, houseFrame, isLabMode, isPreviewMode, targetDate]
  );

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const makeCacheKey = useCallback(
    (sliceKey: ChartIntelligenceSliceKey, options?: SliceQueryOptions) => {
      const effDate = options?.targetDate || targetDate;
      const effFrame = options?.houseFrame || houseFrame;
      return `${activeProfileId}:${sliceKey}:${effDate}:${effFrame}:${isLabMode}`;
    },
    [activeProfileId, houseFrame, isLabMode, targetDate]
  );

  const getCachedSlice = useCallback(
    (
      sliceKey: ChartIntelligenceSliceKey,
      options?: SliceQueryOptions
    ): IntelligenceSliceResponse | null => {
      if (!activeProfileId) return null;
      const key = makeCacheKey(sliceKey, options);
      return sliceCacheRef.current.get(key) ?? null;
    },
    // cacheVersion ensures consumers re-read cleanly on cache updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProfileId, makeCacheKey, cacheVersion]
  );

  const getSliceError = useCallback(
    (
      sliceKey: ChartIntelligenceSliceKey,
      options?: SliceQueryOptions
    ): string | null => {
      if (!activeProfileId) return null;
      const key = makeCacheKey(sliceKey, options);
      return sliceErrors[key] ?? null;
    },
    [activeProfileId, makeCacheKey, sliceErrors]
  );

  const loadSlice = useCallback(
    async (
      sliceKey: ChartIntelligenceSliceKey,
      force = false,
      options?: SliceQueryOptions
    ) => {
      if (!activeProfileId) return;
      const effDate = options?.targetDate || targetDate;
      const effFrame = options?.houseFrame || houseFrame;
      const key = makeCacheKey(sliceKey, { targetDate: effDate, houseFrame: effFrame });
      if (!force && sliceCacheRef.current.has(key)) return;
      if (force) {
        sliceCacheRef.current.delete(key);
        setCacheVersion((v) => v + 1);
      }

      const existingFlight = inFlightSliceRef.current.get(key);
      if (existingFlight) return existingFlight;

      const currentProfile = profilesRef.current.find((p) => p.id === activeProfileId);
      if (isPreviewMode && currentProfile) {
        const previewSlice = getPreviewSlice(currentProfile, sliceKey, effFrame, effDate);
        sliceCacheRef.current.set(key, previewSlice);
        setCacheVersion((v) => v + 1);
        setSliceErrors((prev) => ({ ...prev, [key]: null }));
        return;
      }

      const task = (async () => {
        setLoadingSlice(true);
        setSliceErrors((prev) => ({ ...prev, [key]: null }));
        try {
          const token = await getAccessToken();
          if (!token) return;
          const labQuery = isLabMode ? '&labMode=true' : '';
          const res = await fetch(
            `/api/intelligence/profiles/${activeProfileId}/slice/${sliceKey}?houseFrame=${encodeURIComponent(
              effFrame
            )}&targetDateIso=${encodeURIComponent(effDate)}${labQuery}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const json = await res.json().catch(() => ({}));
          const entitlementReq = parseEntitlementRequiredPayload(
            res.status,
            json,
            activeProfileId
          );
          if (entitlementReq) {
            setEntitlementRequiredState(entitlementReq);
            setPreparingState(null);
            setSliceErrors((prev) => ({ ...prev, [key]: null }));
            return;
          }
          const pending = parseSnapshotPendingPayload(res.status, json, 'slice');
          if (pending) {
            setEntitlementRequiredState(null);
            setPreparingState(pending);
            setSliceErrors((prev) => ({ ...prev, [key]: null }));
            return;
          }
          if (!res.ok) {
            setSliceErrors((prev) => ({
              ...prev,
              [key]: json.error || `Unable to load ${sliceKey} analytical slice (${res.status}).`,
            }));
          } else {
            setEntitlementRequiredState(null);
            setPreparingState(null);
            sliceCacheRef.current.set(key, json as IntelligenceSliceResponse);
            setCacheVersion((v) => v + 1);
            setSliceErrors((prev) => ({ ...prev, [key]: null }));
          }
        } catch {
          setSliceErrors((prev) => ({ ...prev, [key]: 'Network error loading analytical view.' }));
        } finally {
          setLoadingSlice(false);
        }
      })().finally(() => {
        inFlightSliceRef.current.delete(key);
      });

      inFlightSliceRef.current.set(key, task);
      return task;
    },
    [activeProfileId, getAccessToken, houseFrame, isLabMode, isPreviewMode, makeCacheKey, targetDate]
  );

  const loadSlicesBatch = useCallback(
    async (
      sliceKeys: ChartIntelligenceSliceKey[],
      options?: SliceQueryOptions & { force?: boolean }
    ) => {
      if (!activeProfileId || sliceKeys.length === 0) return;
      const effDate = options?.targetDate || targetDate;
      const effFrame = options?.houseFrame || houseFrame;
      const force = Boolean(options?.force);

      const deduped: ChartIntelligenceSliceKey[] = [];
      const seen = new Set<ChartIntelligenceSliceKey>();
      for (const sk of sliceKeys) {
        if (!seen.has(sk)) {
          seen.add(sk);
          deduped.push(sk);
        }
      }

      const inFlightToAwait: Promise<void>[] = [];
      const missingKeys: ChartIntelligenceSliceKey[] = [];
      for (const sk of deduped) {
        const key = makeCacheKey(sk, { targetDate: effDate, houseFrame: effFrame });
        if (force) {
          sliceCacheRef.current.delete(key);
        } else if (sliceCacheRef.current.has(key)) {
          continue;
        }
        const existing = inFlightSliceRef.current.get(key);
        if (existing) {
          inFlightToAwait.push(existing);
          continue;
        }
        missingKeys.push(sk);
      }

      if (force) {
        setCacheVersion((v) => v + 1);
      }

      if (missingKeys.length === 0) {
        if (inFlightToAwait.length > 0) {
          await Promise.all(inFlightToAwait);
        }
        return;
      }

      const currentProfile = profilesRef.current.find((p) => p.id === activeProfileId);
      if (isPreviewMode && currentProfile) {
        const clearedErrors: Record<string, string | null> = {};
        for (const sk of missingKeys) {
          const key = makeCacheKey(sk, { targetDate: effDate, houseFrame: effFrame });
          sliceCacheRef.current.set(key, getPreviewSlice(currentProfile, sk, effFrame, effDate));
          clearedErrors[key] = null;
        }
        setSliceErrors((prev) => ({ ...prev, ...clearedErrors }));
        setCacheVersion((v) => v + 1);
        if (inFlightToAwait.length > 0) {
          await Promise.all(inFlightToAwait);
        }
        return;
      }

      const chunks: ChartIntelligenceSliceKey[][] = [];
      for (let i = 0; i < missingKeys.length; i += MAX_BATCH_SLICE_KEYS) {
        chunks.push(missingKeys.slice(i, i + MAX_BATCH_SLICE_KEYS));
      }

      const chunkTasks = chunks.map((chunk) => {
        const chunkKeys = chunk.map((sk) =>
          makeCacheKey(sk, { targetDate: effDate, houseFrame: effFrame })
        );
        const clearedErrors: Record<string, string | null> = {};
        for (const k of chunkKeys) clearedErrors[k] = null;
        setSliceErrors((prev) => ({ ...prev, ...clearedErrors }));

        const task = (async () => {
          setLoadingSlice(true);
          try {
            const token = await getAccessToken();
            if (!token) return;
            const res = await fetch(
              `/api/intelligence/profiles/${activeProfileId}/slices/batch`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  slices: chunk,
                  houseFrame: effFrame,
                  targetDateIso: effDate,
                  labMode: isLabMode,
                }),
              }
            );
            const json = await res.json().catch(() => ({}));
            const entitlementReq = parseEntitlementRequiredPayload(
              res.status,
              json,
              activeProfileId
            );
            if (entitlementReq) {
              setEntitlementRequiredState(entitlementReq);
              setPreparingState(null);
              return;
            }
            const pending = parseSnapshotPendingPayload(res.status, json, 'batch');
            if (pending) {
              setEntitlementRequiredState(null);
              setPreparingState(pending);
              return;
            }
            if (!res.ok) {
              const errMsg =
                json.error || `Unable to load analytical slices (${res.status}).`;
              const errPatch: Record<string, string | null> = {};
              for (const k of chunkKeys) errPatch[k] = errMsg;
              setSliceErrors((prev) => ({ ...prev, ...errPatch }));
              return;
            }
            setEntitlementRequiredState(null);
            setPreparingState(null);
            const results = (json.results || {}) as Record<string, IntelligenceSliceResponse>;
            const successPatch: Record<string, string | null> = {};
            for (const sk of chunk) {
              const k = makeCacheKey(sk, { targetDate: effDate, houseFrame: effFrame });
              if (results[sk]) {
                sliceCacheRef.current.set(k, results[sk]);
                successPatch[k] = null;
              }
            }
            setSliceErrors((prev) => ({ ...prev, ...successPatch }));
            setCacheVersion((v) => v + 1);
          } catch {
            const errPatch: Record<string, string | null> = {};
            for (const k of chunkKeys) {
              errPatch[k] = 'Network error loading analytical views.';
            }
            setSliceErrors((prev) => ({ ...prev, ...errPatch }));
          } finally {
            setLoadingSlice(false);
          }
        })().finally(() => {
          for (const k of chunkKeys) {
            inFlightSliceRef.current.delete(k);
          }
        });

        for (const k of chunkKeys) {
          inFlightSliceRef.current.set(k, task);
        }
        return task;
      });

      await Promise.all([...inFlightToAwait, ...chunkTasks]);
    },
    [activeProfileId, getAccessToken, houseFrame, isLabMode, isPreviewMode, makeCacheKey, targetDate]
  );

  const retryProfiles = useCallback(async () => {
    await loadProfiles();
  }, [loadProfiles]);

  const retrySummary = useCallback(async () => {
    await fetchBootstrap();
  }, [fetchBootstrap]);

  const checkSnapshotReady = useCallback(async () => {
    setPreparingState(null);
    setSummaryError(null);
    setBootstrappedConfigKey('');
    await fetchBootstrap();
  }, [fetchBootstrap]);

  const retrySlice = useCallback(
    async (sliceKey: ChartIntelligenceSliceKey, options?: SliceQueryOptions) => {
      await loadSlice(sliceKey, true, options);
    },
    [loadSlice]
  );

  const refreshSnapshot = useCallback(async () => {
    if (!activeProfileId || isPreviewMode) return;
    setRefreshing(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/intelligence/profiles/${activeProfileId}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetDateIso: targetDate,
          labMode: isLabMode,
        }),
      });
      const json = await res.json().catch(() => ({}));
      const entitlementReq = parseEntitlementRequiredPayload(
        res.status,
        json,
        activeProfileId
      );
      if (entitlementReq) {
        setEntitlementRequiredState(entitlementReq);
        setPreparingState(null);
        setSummaryError(null);
        setRefreshError(null);
        return;
      }
      const pending = parseSnapshotPendingPayload(res.status, json, 'refresh');
      if (pending) {
        setEntitlementRequiredState(null);
        for (const key of Array.from(sliceCacheRef.current.keys())) {
          if (key.startsWith(`${activeProfileId}:`)) {
            sliceCacheRef.current.delete(key);
          }
        }
        chartCacheRef.current.delete(activeProfileId);
        setSliceErrors({});
        setChartJsonErrors((prev) => ({ ...prev, [activeProfileId]: null }));
        setCacheVersion((v) => v + 1);
        setChartCacheVersion((v) => v + 1);
        setSummary(null);
        setBootstrappedConfigKey('');
        setPreparingState(pending);
        setSummaryError(null);
        setRefreshError(null);
        return;
      }
      if (res.ok) {
        // Clear cached slices & birth chart cache for this profile
        for (const key of Array.from(sliceCacheRef.current.keys())) {
          if (key.startsWith(`${activeProfileId}:`)) {
            sliceCacheRef.current.delete(key);
          }
        }
        chartCacheRef.current.delete(activeProfileId);
        setSliceErrors({});
        setChartJsonErrors((prev) => ({ ...prev, [activeProfileId]: null }));
        setPreparingState(null);
        setCacheVersion((v) => v + 1);
        setChartCacheVersion((v) => v + 1);
        setSummary(json as IntelligenceSummaryResponse);
        if (activeConfigKey) {
          setBootstrappedConfigKey(activeConfigKey);
        }
        setSummaryError(null);
        setRefreshError(null);
      } else {
        setRefreshError(json.error || 'Failed to recompute Chart Intelligence snapshot.');
      }
    } catch {
      setRefreshError('Network error recomputing snapshot.');
    } finally {
      setRefreshing(false);
    }
  }, [activeConfigKey, activeProfileId, getAccessToken, isLabMode, isPreviewMode, targetDate]);

  const loadChartJson = useCallback(
    async (force = false) => {
      if (!activeProfileId) return;
      if (!force && chartCacheRef.current.has(activeProfileId)) {
        return;
      }
      if (force) {
        chartCacheRef.current.delete(activeProfileId);
        setChartCacheVersion((v) => v + 1);
      }

      if (isPreviewMode) {
        chartCacheRef.current.set(activeProfileId, {
          profileId: activeProfileId,
          chart: getPreviewChartJson(activeProfileId),
          dailyTransits: PREVIEW_DAILY_TRANSITS,
          gender: activeProfileId === 'preview-prof-2' ? 'female' : 'male',
          dossier: null,
          lifeContextCompleteness: 80,
          fetchedAt: new Date().toISOString(),
        });
        setChartJsonErrors((prev) => ({ ...prev, [activeProfileId]: null }));
        setChartCacheVersion((v) => v + 1);
        return;
      }

      const existingFlight = inFlightChartRef.current.get(activeProfileId);
      if (existingFlight) return existingFlight;

      const requestedProfileId = activeProfileId;
      const task = (async () => {
        setLoadingChartJson(true);
        setChartJsonErrors((prev) => ({ ...prev, [requestedProfileId]: null }));
        try {
          const token = await getAccessToken();
          if (!token) {
            setChartJsonErrors((prev) => ({
              ...prev,
              [requestedProfileId]: 'Authentication session required to load the full birth chart.',
            }));
            return;
          }
          const res = await fetch(`/api/profiles/${encodeURIComponent(requestedProfileId)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            setChartJsonErrors((prev) => ({
              ...prev,
              [requestedProfileId]: json.error || `Unable to load birth chart (${res.status}).`,
            }));
            return;
          }
          const profilePayload = (json.profile || null) as {
            id?: string;
            chart_json?: CompiledChartJson | null;
            gender?: string | null;
            natal_truth_dossier_json?: NatalTruthDossierClient | null;
            life_context_completeness?: number | null;
          } | null;

          chartCacheRef.current.set(requestedProfileId, {
            profileId: requestedProfileId,
            chart: profilePayload?.chart_json ?? null,
            dailyTransits: (json.dailyTransits || null) as DailyTransitsPayload | null,
            gender: profilePayload?.gender ?? null,
            dossier: profilePayload?.natal_truth_dossier_json ?? null,
            lifeContextCompleteness:
              typeof profilePayload?.life_context_completeness === 'number'
                ? profilePayload.life_context_completeness
                : 0,
            fetchedAt: new Date().toISOString(),
          });
          setChartJsonErrors((prev) => ({ ...prev, [requestedProfileId]: null }));
          setChartCacheVersion((v) => v + 1);
        } catch {
          setChartJsonErrors((prev) => ({
            ...prev,
            [requestedProfileId]: 'Network error loading birth chart data.',
          }));
        } finally {
          setLoadingChartJson(false);
        }
      })().finally(() => {
        inFlightChartRef.current.delete(requestedProfileId);
      });

      inFlightChartRef.current.set(requestedProfileId, task);
      return task;
    },
    [activeProfileId, getAccessToken, isPreviewMode]
  );

  const retryChartJson = useCallback(async () => {
    await loadChartJson(true);
  }, [loadChartJson]);

  const updateCachedDossier = useCallback(
    (profileId: string, nextDossier: NatalTruthDossierClient) => {
      const existing = chartCacheRef.current.get(profileId);
      if (!existing) return;
      chartCacheRef.current.set(profileId, {
        ...existing,
        dossier: nextDossier,
      });
      setChartCacheVersion((v) => v + 1);
    },
    []
  );

  const activeChartEntry = useMemo(() => {
    if (!activeProfileId) return null;
    return chartCacheRef.current.get(activeProfileId) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfileId, chartCacheVersion]);

  const chartJson = activeChartEntry?.profileId === activeProfileId ? activeChartEntry.chart : null;
  const chartJsonProfileId = activeChartEntry?.profileId ?? null;
  const chartDailyTransits =
    activeChartEntry?.profileId === activeProfileId ? activeChartEntry.dailyTransits : null;
  const chartProfileGender =
    activeChartEntry?.profileId === activeProfileId ? activeChartEntry.gender : null;
  const chartDossier =
    activeChartEntry?.profileId === activeProfileId ? activeChartEntry.dossier : null;
  const chartLifeContextCompleteness =
    activeChartEntry?.profileId === activeProfileId ? activeChartEntry.lifeContextCompleteness : 0;
  const chartJsonError = activeProfileId ? chartJsonErrors[activeProfileId] ?? null : null;

  const chartProvenance = useMemo<ChartProvenanceAudit | null>(() => {
    if (!activeProfileId || !chartJson || chartJsonProfileId !== activeProfileId) {
      return null;
    }
    const chartAsc = chartJson.planets?.find((p) => p.name === 'Ascendant')?.sign?.trim() || null;
    const matchingSummary = summary && summary.profile?.id === activeProfileId ? summary : null;
    const overviewAnchors =
      matchingSummary?.overview && typeof matchingSummary.overview.anchors === 'object'
        ? (matchingSummary.overview.anchors as Record<string, unknown>)
        : null;
    const summaryAscRaw =
      overviewAnchors && typeof overviewAnchors.ascendant === 'object'
        ? (overviewAnchors.ascendant as Record<string, unknown>).sign
        : null;
    const summaryAsc =
      typeof summaryAscRaw === 'string' && summaryAscRaw.trim() ? summaryAscRaw.trim() : null;

    const ascendantMatches =
      chartAsc && summaryAsc
        ? chartAsc.toLowerCase() === summaryAsc.toLowerCase()
        : null;

    const rawNodeConvention = matchingSummary?.bridge?.nodeConvention ?? 'unspecified';
    const nodeConventionExplicit =
      rawNodeConvention === 'mean' || rawNodeConvention === 'true';
    const nodeConvention: 'mean' | 'true' | 'unspecified' = nodeConventionExplicit
      ? rawNodeConvention
      : 'mean';

    const ayanamsha =
      matchingSummary?.bridge?.ayanamsa || chartJson.meta?.ayanamsha || 'Lahiri Sidereal';

    const houseFrameNote =
      houseFrame === 'sripati'
        ? 'CI analytics are viewing Sripati Bhava uneven mid-cusps; traditional Rashi Kundli diagrams stay sign-based (Whole-Sign).'
        : houseFrame === 'placidus'
        ? 'CI analytics are viewing KP Placidus cusps; traditional Rashi Kundli stays sign-based while the KP tab displays Placidus cuspal Sub-Lords.'
        : null;

    const shadbalaNote =
      'Birth Chart Shadbala displays saved chart_json.shadbala snapshots; Chart Intelligence strength ranks run the Local V2 Canonical Engine.';

    let provenanceMismatchNote: string | null = null;
    if (ascendantMatches === false) {
      provenanceMismatchNote = `Birth chart Lagna (${chartAsc}) differs from the cached CI summary Lagna (${summaryAsc}). Use Refresh Snapshot to synchronize both caches.`;
    } else if (!isPreviewMode && matchingSummary?.profile?.updated_at && chartJson.meta?.generatedAt) {
      const profileUpdatedMs = Date.parse(matchingSummary.profile.updated_at);
      const chartGenMs = Date.parse(chartJson.meta.generatedAt);
      if (
        Number.isFinite(profileUpdatedMs) &&
        Number.isFinite(chartGenMs) &&
        profileUpdatedMs - chartGenMs > 60_000
      ) {
        provenanceMismatchNote =
          'Profile birth metadata was updated after this chart snapshot was generated. Refresh if planetary degrees look outdated.';
      }
    }

    return {
      profileIdMatches: chartJsonProfileId === activeProfileId,
      chartAscendantSign: chartAsc,
      summaryAscendantSign: summaryAsc,
      ascendantMatches,
      ayanamsha,
      providerLabel: chartJson.meta?.astrologyProviderLabel || chartJson.meta?.astrologyProvider || null,
      generatedAt: chartJson.meta?.generatedAt || null,
      nodeConvention,
      nodeConventionExplicit,
      activeHouseFrame: houseFrame,
      houseFrameNote,
      shadbalaNote,
      provenanceMismatchNote,
    };
  }, [activeProfileId, chartJson, chartJsonProfileId, houseFrame, isPreviewMode, summary]);

  const openInspector = useCallback(
    async (entityRef: string) => {
      if (!activeProfileId || !entityRef) return;
      setActiveInspectorRef(entityRef);
      setInspectorOpen(true);
      setInspectorError(null);

      if (isPreviewMode) {
        setInspectorLoading(false);
        setInspectorData(getPreviewLineage(entityRef, houseFrame));
        return;
      }

      setInspectorLoading(true);
      setInspectorData(null);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const labQuery = isLabMode ? '&labMode=true' : '';
        const res = await fetch(
          `/api/intelligence/profiles/${activeProfileId}/lineage?entityRef=${encodeURIComponent(
            entityRef
          )}&targetDateIso=${encodeURIComponent(targetDate)}${labQuery}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setInspectorError(json.error || 'Unable to resolve lineage for this element.');
        } else {
          setInspectorData(json.lineage as LineageInspectionPayloadClient);
        }
      } catch {
        setInspectorError('Network error loading entity lineage.');
      } finally {
        setInspectorLoading(false);
      }
    },
    [activeProfileId, getAccessToken, houseFrame, isLabMode, isPreviewMode, targetDate]
  );

  const closeInspector = useCallback(() => {
    setInspectorOpen(false);
  }, []);

  const runLabProviderDiff = useCallback(async (): Promise<LabProviderDiffReportClient | null> => {
    if (!canUseLabMode || isPreviewMode || !activeProfileId) {
      return null;
    }
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Authentication token required for admin provider diff.');
    }
    const res = await fetch(
      `/api/intelligence/profiles/${activeProfileId}/lab/provider-diff`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetDateIso: targetDate }),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || 'Failed to compute cross-provider diff.');
    }
    return json as LabProviderDiffReportClient;
  }, [activeProfileId, canUseLabMode, getAccessToken, isPreviewMode, targetDate]);

  const acquireTransits = useCallback(
    async (
      targetDateOverride?: string
    ): Promise<{
      ok: boolean;
      ephemerisStatus?: string;
      message?: string;
    }> => {
      const effDate = targetDateOverride || targetDate;
      if (!activeProfileId) {
        return { ok: false, message: 'No active chart profile selected.' };
      }
      if (isPreviewMode) {
        return {
          ok: false,
          ephemerisStatus: 'preview_static',
          message: 'Preview mode uses deterministic static Gochar positions. Sign in to acquire live sky ephemeris transits.',
        };
      }
      try {
        const token = await getAccessToken();
        if (!token) {
          return { ok: false, message: 'Authentication token required to acquire sky transits.' };
        }
        const res = await fetch(`/api/intelligence/profiles/${activeProfileId}/transits/acquire`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            targetDateIso: effDate,
            labMode: isLabMode,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            ok: false,
            message: json.error || `Unable to acquire transit ephemeris (${res.status}).`,
          };
        }
        for (const key of Array.from(sliceCacheRef.current.keys())) {
          if (
            key.startsWith(`${activeProfileId}:temporal:${effDate}:`) ||
            key.startsWith(`${activeProfileId}:domains:${effDate}:`) ||
            key.startsWith(`${activeProfileId}:overview:${effDate}:`)
          ) {
            sliceCacheRef.current.delete(key);
          }
        }
        setCacheVersion((v) => v + 1);
        await loadSlice('temporal', true, { targetDate: effDate });
        const status = String(json.ephemerisStatus || 'offline_ephemeris_unavailable');
        return {
          ok: true,
          ephemerisStatus: status,
          message:
            status === 'live_acquired'
              ? `Live sky transits acquired and synchronized for ${effDate}.`
              : `Computed using deterministic offline Meeus/Swiss fallback ephemeris for ${effDate}.`,
        };
      } catch {
        return { ok: false, message: 'Network error acquiring sky transits.' };
      }
    },
    [activeProfileId, getAccessToken, isLabMode, isPreviewMode, loadSlice, targetDate]
  );

  const combinedError = profilesError || summaryError || refreshError;

  const value = useMemo<IntelligenceContextValue>(
    () => ({
      profiles,
      activeProfileId,
      setActiveProfileId,
      targetDate,
      setTargetDate,
      houseFrame,
      setHouseFrame,
      isLabMode,
      setIsLabMode,
      canUseLabMode,
      isPreviewMode,
      loadingProfiles,
      loadingSummary,
      loadingSlice,
      refreshing,
      error: combinedError,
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
      refreshSnapshot,
      activeInspectorRef,
      inspectorOpen,
      inspectorLoading,
      inspectorError,
      inspectorData,
      openInspector,
      closeInspector,
      runLabProviderDiff,
      acquireTransits,
      comparedEntities,
      setComparedEntities,
      toggleComparedEntity,
      clearComparedEntities,
      focusedHouse,
      setFocusedHouse,
      focusedDomain,
      setFocusedDomain,
      timeHorizonPreset,
      setTimeHorizonPreset,
      fontSizeMode,
      setFontSize,
      isWorkstationMode,
      setIsWorkstationMode,
      workstationState,
      updateWorkstationState,
      resetWorkstationState,
      savedWorkspaces,
      savedWorkspacesLimit,
      loadingSavedWorkspaces,
      savingWorkspace,
      savedWorkspacesError,
      activeWorkspaceId,
      activePresetId,
      activeWorkspaceName,
      isWorkspaceDirty,
      workspacesModalOpen,
      workspacesModalTab,
      openWorkspacesModal,
      closeWorkspacesModal,
      loadSavedWorkspaces,
      applyWorkspacePreset,
      loadSavedWorkspace,
      saveCurrentWorkspaceAsNew,
      overwriteSavedWorkspace,
      renameSavedWorkspace,
      duplicateSavedWorkspace,
      deleteSavedWorkspace,
      chartStyle,
      setChartStyle,
      chartJson,
      chartJsonProfileId,
      chartDailyTransits,
      chartProfileGender,
      chartDossier,
      chartLifeContextCompleteness,
      loadingChartJson,
      chartJsonError,
      loadChartJson,
      retryChartJson,
      updateCachedDossier,
      chartProvenance,
    }),
    [
      profiles,
      activeProfileId,
      setActiveProfileId,
      targetDate,
      houseFrame,
      isLabMode,
      setIsLabMode,
      canUseLabMode,
      isPreviewMode,
      loadingProfiles,
      loadingSummary,
      loadingSlice,
      refreshing,
      combinedError,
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
      refreshSnapshot,
      activeInspectorRef,
      inspectorOpen,
      inspectorLoading,
      inspectorError,
      inspectorData,
      openInspector,
      closeInspector,
      runLabProviderDiff,
      acquireTransits,
      comparedEntities,
      setComparedEntities,
      toggleComparedEntity,
      clearComparedEntities,
      focusedHouse,
      focusedDomain,
      timeHorizonPreset,
      fontSizeMode,
      setFontSize,
      isWorkstationMode,
      workstationState,
      updateWorkstationState,
      resetWorkstationState,
      savedWorkspaces,
      savedWorkspacesLimit,
      loadingSavedWorkspaces,
      savingWorkspace,
      savedWorkspacesError,
      activeWorkspaceId,
      activePresetId,
      activeWorkspaceName,
      isWorkspaceDirty,
      workspacesModalOpen,
      workspacesModalTab,
      openWorkspacesModal,
      closeWorkspacesModal,
      loadSavedWorkspaces,
      applyWorkspacePreset,
      loadSavedWorkspace,
      saveCurrentWorkspaceAsNew,
      overwriteSavedWorkspace,
      renameSavedWorkspace,
      duplicateSavedWorkspace,
      deleteSavedWorkspace,
      chartStyle,
      setChartStyle,
      chartJson,
      chartJsonProfileId,
      chartDailyTransits,
      chartProfileGender,
      chartDossier,
      chartLifeContextCompleteness,
      loadingChartJson,
      chartJsonError,
      loadChartJson,
      retryChartJson,
      updateCachedDossier,
      chartProvenance,
    ]
  );

  return <IntelligenceContext.Provider value={value}>{children}</IntelligenceContext.Provider>;
};

export const useIntelligence = (): IntelligenceContextValue => {
  const ctx = useContext(IntelligenceContext);
  if (!ctx) {
    throw new Error('useIntelligence must be used inside IntelligenceProvider');
  }
  return ctx;
};

export const useOptionalIntelligence = (): IntelligenceContextValue | null => {
  return useContext(IntelligenceContext);
};
