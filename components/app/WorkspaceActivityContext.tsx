import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import type { MiniAppRunResponse } from './miniAppsTypes';
import { normalizeStorageScope } from '../../lib/scopedStorage';

export type BackgroundRunStatus = 'running' | 'ready' | 'error';

export interface BackgroundAppRun {
  runKey: string;
  appSlug: string;
  appTitle: string;
  profileId: string | null;
  partnerProfileId: string | null;
  astrologyMode: 'vedic' | 'western';
  outputFormat: 'narrative' | 'structured_dossier';
  status: BackgroundRunStatus;
  startedAt: number;
  completedAt: number | null;
  result: MiniAppRunResponse | null;
  errorMsg: string | null;
  insufficientCredits: boolean;
  viewed: boolean;
}

export interface ChatActivityState {
  isStreaming: boolean;
  conversationId: string | null;
  label: string;
  completedUnread: boolean;
  completedAt: number | null;
}

export interface StartMiniAppRunParams {
  appSlug: string;
  appTitle: string;
  profileId: string | null;
  partnerProfileId?: string | null;
  forceRefresh?: boolean;
  astrologyMode: 'vedic' | 'western';
  outputFormat: 'narrative' | 'structured_dossier';
  inputs?: Record<string, unknown>;
  creditCost?: number;
}

export interface ExperienceNavTint {
  navBg: string;
  navInk: string;
  accent: string;
}

interface WorkspaceActivityContextValue {
  scopeKey: string;
  chatActivity: ChatActivityState;
  updateChatActivity: (next: {
    isStreaming: boolean;
    conversationId: string | null;
    label: string;
    isChatVisible: boolean;
  }) => void;
  markChatViewed: () => void;
  activeExperienceNav: ExperienceNavTint | null;
  setActiveExperienceNav: (next: ExperienceNavTint | null) => void;
  appRuns: BackgroundAppRun[];
  startMiniAppRun: (params: StartMiniAppRunParams) => Promise<BackgroundAppRun>;
  getRunForContext: (
    appSlug: string,
    profileId: string | null,
    astrologyMode: 'vedic' | 'western',
    outputFormat: 'narrative' | 'structured_dossier',
    partnerProfileId?: string | null
  ) => BackgroundAppRun | null;
  markAppRunViewed: (runKey: string) => void;
  dismissAppRun: (runKey: string) => void;
}

const DEFAULT_CHAT_ACTIVITY: ChatActivityState = {
  isStreaming: false,
  conversationId: null,
  label: 'Chat',
  completedUnread: false,
  completedAt: null,
};

const WorkspaceActivityContext = createContext<WorkspaceActivityContextValue | null>(null);

export function buildMiniAppRunKey(
  appSlug: string,
  profileId: string | null,
  astrologyMode: 'vedic' | 'western',
  outputFormat: 'narrative' | 'structured_dossier',
  partnerProfileId?: string | null
): string {
  return `${appSlug}::${profileId || 'none'}::${partnerProfileId || 'none'}::${astrologyMode}::${outputFormat}`;
}

export const WorkspaceActivityProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { appUser, session, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const scopeKey = normalizeStorageScope(appUser?.id || session?.user?.id, isPreviewMode);
  const scopeRef = useRef<string>(scopeKey);
  scopeRef.current = scopeKey;

  const [chatActivity, setChatActivity] = useState<ChatActivityState>(DEFAULT_CHAT_ACTIVITY);
  const [activeExperienceNav, setActiveExperienceNavState] = useState<ExperienceNavTint | null>(null);
  const [appRunsMap, setAppRunsMap] = useState<Record<string, BackgroundAppRun>>({});
  const inFlightPromisesRef = useRef<Record<string, Promise<BackgroundAppRun>>>({});
  const prevStreamingRef = useRef<boolean>(false);

  // Completely clear cross-route activity state on logout or account switch
  useEffect(() => {
    setChatActivity(DEFAULT_CHAT_ACTIVITY);
    setActiveExperienceNavState(null);
    setAppRunsMap({});
    inFlightPromisesRef.current = {};
    prevStreamingRef.current = false;
  }, [scopeKey]);

  const setActiveExperienceNav = useCallback((next: ExperienceNavTint | null) => {
    setActiveExperienceNavState((prev) => {
      if (!prev && !next) return prev;
      if (
        prev &&
        next &&
        prev.navBg === next.navBg &&
        prev.navInk === next.navInk &&
        prev.accent === next.accent
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const updateChatActivity = useCallback(
    (next: {
      isStreaming: boolean;
      conversationId: string | null;
      label: string;
      isChatVisible: boolean;
    }) => {
      const wasStreaming = prevStreamingRef.current;
      prevStreamingRef.current = next.isStreaming;

      setChatActivity((prev) => {
        const justFinishedWhileAway =
          wasStreaming && !next.isStreaming && !next.isChatVisible;
        const completedUnread = next.isChatVisible
          ? false
          : justFinishedWhileAway
          ? true
          : next.isStreaming
          ? false
          : prev.completedUnread;
        const nextLabel = next.label || prev.label || 'Chat';
        const nextCompletedAt = justFinishedWhileAway
          ? Date.now()
          : next.isChatVisible
          ? null
          : prev.completedAt;

        if (
          prev.isStreaming === next.isStreaming &&
          prev.conversationId === next.conversationId &&
          prev.label === nextLabel &&
          prev.completedUnread === completedUnread &&
          prev.completedAt === nextCompletedAt
        ) {
          return prev;
        }

        return {
          isStreaming: next.isStreaming,
          conversationId: next.conversationId,
          label: nextLabel,
          completedUnread,
          completedAt: nextCompletedAt,
        };
      });
    },
    []
  );

  const markChatViewed = useCallback(() => {
    setChatActivity((prev) => {
      if (!prev.completedUnread) return prev;
      return {
        ...prev,
        completedUnread: false,
        completedAt: null,
      };
    });
  }, []);

  const startMiniAppRun = useCallback(
    (params: StartMiniAppRunParams): Promise<BackgroundAppRun> => {
      const runKey = buildMiniAppRunKey(
        params.appSlug,
        params.profileId,
        params.astrologyMode,
        params.outputFormat,
        params.partnerProfileId || null
      );

      // Deduplicate accidental double-clicks while the exact same run is already in flight
      const existingPromise = inFlightPromisesRef.current[runKey];
      if (existingPromise) {
        return existingPromise;
      }

      const launchedScope = scopeRef.current;
      const initialRun: BackgroundAppRun = {
        runKey,
        appSlug: params.appSlug,
        appTitle: params.appTitle,
        profileId: params.profileId,
        partnerProfileId: params.partnerProfileId || null,
        astrologyMode: params.astrologyMode,
        outputFormat: params.outputFormat,
        status: 'running',
        startedAt: Date.now(),
        completedAt: null,
        result: null,
        errorMsg: null,
        insufficientCredits: false,
        viewed: true,
      };

      setAppRunsMap((prev) => ({
        ...prev,
        [runKey]: initialRun,
      }));

      const promise = (async (): Promise<BackgroundAppRun> => {
        try {
          const token = await getAccessToken();
          if (!token) {
            const failRun: BackgroundAppRun = {
              ...initialRun,
              status: 'error',
              completedAt: Date.now(),
              errorMsg: 'Please sign in to run this app.',
              viewed: false,
            };
            if (scopeRef.current === launchedScope) {
              setAppRunsMap((prev) => ({ ...prev, [runKey]: failRun }));
            }
            return failRun;
          }

          const res = await fetch(`/api/apps/${encodeURIComponent(params.appSlug)}/run`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              profileId: params.profileId || null,
              partnerProfileId: params.partnerProfileId || null,
              forceRefresh: Boolean(params.forceRefresh),
              astrologyMode: params.astrologyMode,
              outputFormat: params.outputFormat,
              action: 'run',
              inputs: params.inputs || {},
            }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            const insufficientCredits =
              res.status === 402 || data?.code === 'INSUFFICIENT_CREDITS';
            const costLabel =
              typeof params.creditCost === 'number' && params.creditCost > 0
                ? params.creditCost
                : null;
            const errMessage = insufficientCredits
              ? data?.error ||
                (costLabel
                  ? `You need ${costLabel} credits to generate a fresh reading for this app.`
                  : 'Insufficient credits to generate this reading.')
              : data?.error || 'Could not generate this reading right now.';
            const failRun: BackgroundAppRun = {
              ...initialRun,
              status: 'error',
              completedAt: Date.now(),
              errorMsg: errMessage,
              insufficientCredits,
              viewed: false,
            };
            if (scopeRef.current === launchedScope) {
              setAppRunsMap((prev) => ({ ...prev, [runKey]: failRun }));
            }
            return failRun;
          }

          const typed = data as MiniAppRunResponse;
          const readyRun: BackgroundAppRun = {
            ...initialRun,
            status: 'ready',
            completedAt: Date.now(),
            result: typed,
            errorMsg: null,
            insufficientCredits: false,
            viewed: false,
          };

          if (scopeRef.current === launchedScope) {
            setAppRunsMap((prev) => ({ ...prev, [runKey]: readyRun }));
            if (typeof typed.creditsCharged === 'number' && typed.creditsCharged > 0) {
              void refreshUser();
            }
          }
          return readyRun;
        } catch {
          const failRun: BackgroundAppRun = {
            ...initialRun,
            status: 'error',
            completedAt: Date.now(),
            errorMsg: 'Connection interrupted. Please try again.',
            viewed: false,
          };
          if (scopeRef.current === launchedScope) {
            setAppRunsMap((prev) => ({ ...prev, [runKey]: failRun }));
          }
          return failRun;
        } finally {
          if (inFlightPromisesRef.current[runKey] === promise) {
            delete inFlightPromisesRef.current[runKey];
          }
        }
      })();

      inFlightPromisesRef.current[runKey] = promise;
      return promise;
    },
    [getAccessToken, refreshUser]
  );

  const getRunForContext = useCallback(
    (
      appSlug: string,
      profileId: string | null,
      astrologyMode: 'vedic' | 'western',
      outputFormat: 'narrative' | 'structured_dossier',
      partnerProfileId?: string | null
    ): BackgroundAppRun | null => {
      const key = buildMiniAppRunKey(
        appSlug,
        profileId,
        astrologyMode,
        outputFormat,
        partnerProfileId || null
      );
      return appRunsMap[key] || null;
    },
    [appRunsMap]
  );

  const markAppRunViewed = useCallback((runKey: string) => {
    setAppRunsMap((prev) => {
      const target = prev[runKey];
      if (!target || target.viewed) return prev;
      return {
        ...prev,
        [runKey]: { ...target, viewed: true },
      };
    });
  }, []);

  const dismissAppRun = useCallback((runKey: string) => {
    setAppRunsMap((prev) => {
      if (!(runKey in prev)) return prev;
      const next = { ...prev };
      delete next[runKey];
      return next;
    });
  }, []);

  const appRuns = useMemo(
    () =>
      Object.values(appRunsMap).sort((a, b) => {
        const aTime = a.completedAt ?? a.startedAt;
        const bTime = b.completedAt ?? b.startedAt;
        return bTime - aTime;
      }),
    [appRunsMap]
  );

  const value = useMemo<WorkspaceActivityContextValue>(
    () => ({
      scopeKey,
      chatActivity,
      updateChatActivity,
      markChatViewed,
      activeExperienceNav,
      setActiveExperienceNav,
      appRuns,
      startMiniAppRun,
      getRunForContext,
      markAppRunViewed,
      dismissAppRun,
    }),
    [
      scopeKey,
      chatActivity,
      updateChatActivity,
      markChatViewed,
      activeExperienceNav,
      setActiveExperienceNav,
      appRuns,
      startMiniAppRun,
      getRunForContext,
      markAppRunViewed,
      dismissAppRun,
    ]
  );

  return (
    <WorkspaceActivityContext.Provider value={value}>
      {children}
    </WorkspaceActivityContext.Provider>
  );
};

export function useWorkspaceActivity(): WorkspaceActivityContextValue {
  const ctx = useContext(WorkspaceActivityContext);
  if (!ctx) {
    throw new Error('useWorkspaceActivity must be used inside WorkspaceActivityProvider.');
  }
  return ctx;
}

export function useOptionalWorkspaceActivity(): WorkspaceActivityContextValue | null {
  return useContext(WorkspaceActivityContext) ?? null;
}
