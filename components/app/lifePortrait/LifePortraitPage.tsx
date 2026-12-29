import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  Compass,
  Coins,
  Loader2,
  RefreshCw,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import { formatBalanceUsd, formatFixedUsd } from '../../../lib/currency';
import type {
  LifePortraitArticle,
  LifePortraitCardSummary,
  LifePortraitDomainBlueprint,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
  LifePortraitPreviewGenerateResponse,
  LifePortraitProfileResponse,
  LifePortraitPrototypeResponse,
  LifePortraitReadingMode,
  LifePortraitSignatureDiscovery,
  LifePortraitUnlockResponse,
} from '../../../lib/lifePortraitTypes';
import DomainWorkspaceView from './DomainWorkspaceView';
import ExploreArticleModal from './ExploreArticleModal';
import ReportModeReader from './ReportModeReader';
import { formatHouseOrdinals } from './lifePortraitFormatters';

const VALID_DOMAIN_KEYS = new Set<LifePortraitDomainKey>([
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
]);

const PROTOTYPE_SELECTION_ID = 'prototype:reference';

type LoadedPortraitData = LifePortraitPrototypeResponse | LifePortraitProfileResponse;

function isLivePortraitProfile(
  d: LoadedPortraitData | null
): d is LifePortraitProfileResponse {
  return Boolean(d && d.isPrototype === false);
}

interface BodyErrorBoundaryProps {
  profileLabel: string;
  canSwitchProfile: boolean;
  onRetry: () => void;
  onSwitchProfile: () => void;
  resetKey: string;
  children: React.ReactNode;
}

interface BodyErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

class LifePortraitBodyErrorBoundary extends React.Component<
  BodyErrorBoundaryProps,
  BodyErrorBoundaryState
> {
  state: BodyErrorBoundaryState = { hasError: false, errorMessage: null };

  static getDerivedStateFromError(err: Error): BodyErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: err?.message || 'Unexpected rendering error.',
    };
  }

  componentDidUpdate(prevProps: BodyErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMessage: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-3xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-6 sm:p-10 max-w-2xl space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#7A3E36] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                Unable to display {this.props.profileLabel}&rsquo;s Life Portrait
              </h2>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                A display error occurred while rendering this chapter. You can try again or select
                another birth profile above.
              </p>
            </div>
          </div>
          <div className="pt-1 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: null });
                this.props.onRetry();
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Try again</span>
            </button>
            {this.props.canSwitchProfile && (
              <button
                type="button"
                onClick={this.props.onSwitchProfile}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-xs font-semibold text-[#3D3830] cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Switch profile</span>
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const LifePortraitPage: React.FC = () => {
  const { appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const navigate = useNavigate();
  const isAdmin = Boolean(appUser?.is_admin);
  const profileCtx = useOptionalActiveProfile();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode: LifePortraitReadingMode =
    searchParams.get('mode') === 'report' ? 'report' : 'explore';
  const rawDomain = searchParams.get('domain');
  const initialDomain: LifePortraitDomainKey =
    rawDomain && VALID_DOMAIN_KEYS.has(rawDomain as LifePortraitDomainKey)
      ? (rawDomain as LifePortraitDomainKey)
      : 'life';

  const [readingMode, setReadingMode] = useState<LifePortraitReadingMode>(initialMode);
  const [activeDomainKey, setActiveDomainKey] = useState<LifePortraitDomainKey>(initialDomain);

  // Selection ID: real profile UUID (or admin-only editorial reference prototype)
  const [selectedSourceId, setSelectedSourceId] = useState<string>(() => {
    const paramPid = searchParams.get('profileId')?.trim();
    if (paramPid) return paramPid;
    if (profileCtx?.activeProfileId) return profileCtx.activeProfileId;
    return '';
  });

  // Sync initial profile selection once profiles load
  const initializedFromContextRef = useRef(false);
  useEffect(() => {
    if (isPreviewMode) {
      if (!selectedSourceId) {
        setSelectedSourceId(profileCtx?.activeProfileId || 'preview-prof-1');
      }
      return;
    }
    if (initializedFromContextRef.current) return;
    const paramPid = searchParams.get('profileId')?.trim();
    if (paramPid) {
      initializedFromContextRef.current = true;
      setSelectedSourceId(paramPid);
      return;
    }
    if (profileCtx && !profileCtx.isLoading) {
      initializedFromContextRef.current = true;
      if (profileCtx.activeProfileId) {
        setSelectedSourceId(profileCtx.activeProfileId);
      } else if (profileCtx.profiles.length > 0) {
        const activated = profileCtx.profiles.find((p) => p.is_activated);
        setSelectedSourceId(activated?.id || profileCtx.profiles[0].id);
      } else {
        setSelectedSourceId(isAdmin ? PROTOTYPE_SELECTION_ID : '');
      }
    }
  }, [isAdmin, isPreviewMode, profileCtx, searchParams, selectedSourceId]);

  const [data, setData] = useState<LoadedPortraitData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [boundaryResetTick, setBoundaryResetTick] = useState<number>(0);

  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const profileSelectWrapRef = useRef<HTMLDivElement | null>(null);

  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [unlockTargetDomain, setUnlockTargetDomain] =
    useState<LifePortraitDomainBlueprint | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [retryingDomainKey, setRetryingDomainKey] =
    useState<LifePortraitDomainKey | null>(null);
  const [isRefreshingBlueprint, setIsRefreshingBlueprint] = useState(false);

  const [isGeneratingAiPreview, setIsGeneratingAiPreview] = useState(false);
  const [aiPreviewError, setAiPreviewError] = useState<string | null>(null);

  const syncQuery = useCallback(
    (
      nextMode: LifePortraitReadingMode,
      nextDomain: LifePortraitDomainKey,
      nextSourceId?: string
    ) => {
      const next = new URLSearchParams(searchParams);
      next.set('mode', nextMode);
      next.set('domain', nextDomain);
      const src = nextSourceId ?? selectedSourceId;
      if (src && src !== PROTOTYPE_SELECTION_ID) {
        next.set('profileId', src);
      } else {
        next.delete('profileId');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, selectedSourceId, setSearchParams]
  );

  const handleChangeMode = (mode: LifePortraitReadingMode) => {
    setReadingMode(mode);
    syncQuery(mode, activeDomainKey);
  };

  const handleSelectDomain = (domainKey: LifePortraitDomainKey) => {
    setActiveDomainKey(domainKey);
    syncQuery(readingMode, domainKey);
  };

  const handleSelectSource = (nextId: string) => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    requestSeqRef.current += 1;
    setActiveArticleId(null);
    setUnlockTargetDomain(null);
    setUnlockError(null);
    setError(null);
    setErrorCode(null);
    setData(null);
    setLoading(Boolean(nextId));
    setSelectedSourceId(nextId);
    if (nextId !== PROTOTYPE_SELECTION_ID && profileCtx?.setActiveProfileId) {
      profileCtx.setActiveProfileId(nextId);
    }
    syncQuery(readingMode, activeDomainKey, nextId);
  };

  const handleOpenProfileSwitcher = useCallback(() => {
    const btn = profileSelectWrapRef.current?.querySelector('button');
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      btn.focus();
      btn.click();
    }
  }, []);

  const loadPortrait = useCallback(
    async (silent = false) => {
      if (!silent) {
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;
      }
      const seq = ++requestSeqRef.current;

      if (isPreviewMode) {
        if (!silent) {
          setLoading(true);
          setError(null);
          setErrorCode(null);
        }
        try {
          const { getAaravDemoPortraitPayload } = await import('./aaravDemoPortrait');
          if (seq !== requestSeqRef.current) return;
          const demoPayload = getAaravDemoPortraitPayload();
          setData(demoPayload);
          if (!searchParams.get('mode') && demoPayload.defaultReadingMode) {
            setReadingMode(demoPayload.defaultReadingMode);
          }
          setError(null);
          setErrorCode(null);
        } catch (err) {
          if (seq !== requestSeqRef.current) return;
          if (!silent) {
            setError(err instanceof Error ? err.message : 'Unable to load sample Life Portrait.');
            setErrorCode('SAMPLE_LOAD_FAILED');
          }
        } finally {
          if (seq === requestSeqRef.current && !silent) {
            setLoading(false);
          }
        }
        return;
      }

      if (!selectedSourceId) {
        if (profileCtx?.isLoading) return;
        setData(null);
        setError(null);
        setErrorCode(null);
        setLoading(false);
        return;
      }

      if (selectedSourceId === PROTOTYPE_SELECTION_ID && !isAdmin) {
        setData(null);
        setError(null);
        setErrorCode(null);
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
        setError(null);
        setErrorCode(null);
      }

      const controller = new AbortController();
      if (!silent) {
        abortControllerRef.current = controller;
      }

      try {
        const token = await getAccessToken();
        if (seq !== requestSeqRef.current) return;
        if (!token) {
          if (!silent) setLoading(false);
          return;
        }
        const endpoint =
          selectedSourceId === PROTOTYPE_SELECTION_ID
            ? '/api/life-portrait/prototype'
            : `/api/life-portrait/profiles/${encodeURIComponent(selectedSourceId)}`;
        const res = await fetch(endpoint, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });
        const body = await res.json().catch(() => ({}));
        if (seq !== requestSeqRef.current) return;
        if (!res.ok) {
          const typedCode = typeof body?.code === 'string' ? body.code : null;
          const err = new Error(body?.error || 'Unable to load Life Portrait.');
          (err as Error & { code?: string | null }).code = typedCode;
          throw err;
        }
        const loadedPayload = body as LoadedPortraitData;
        setData(loadedPayload);
        if (!searchParams.get('mode') && loadedPayload.defaultReadingMode) {
          setReadingMode(loadedPayload.defaultReadingMode);
        }
        setError(null);
        setErrorCode(null);
      } catch (err) {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        if (!silent) {
          setData(null);
          setError(err instanceof Error ? err.message : 'Unable to load Life Portrait.');
          setErrorCode(
            err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
              ? String((err as { code?: unknown }).code)
              : null
          );
        }
      } finally {
        if (seq === requestSeqRef.current && !silent) {
          setLoading(false);
        }
      }
    },
    [getAccessToken, isAdmin, isPreviewMode, profileCtx?.isLoading, selectedSourceId]
  );

  useEffect(() => {
    void loadPortrait(false);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadPortrait]);

  const liveData = isLivePortraitProfile(data) ? data : null;

  // Progressive 2.2s polling while any domain is actively generating
  const isAnyDomainGenerating = useMemo(() => {
    if (!liveData) return false;
    return (Object.values(liveData.domainStates) as LifePortraitDomainEntitlementState[]).some(
      (st) => st.generationStatus === 'generating'
    );
  }, [liveData]);

  useEffect(() => {
    if (!isAnyDomainGenerating || isPreviewMode) return;
    const timer = window.setInterval(() => {
      void loadPortrait(true);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isAnyDomainGenerating, isPreviewMode, loadPortrait]);

  const domainStates = useMemo<Record<
    LifePortraitDomainKey,
    LifePortraitDomainEntitlementState
  > | null>(() => {
    if (!liveData) return null;
    return liveData.domainStates;
  }, [liveData]);

  // Flat ordered reading list for Prev/Next inside ExploreArticleModal
  const orderedDomainArticles = useMemo(() => {
    if (!data?.blueprint) return [] as LifePortraitArticle[];
    const dom = data.blueprint.domains.find((d) => d.meta.key === activeDomainKey);
    if (!dom) return [];
    const ids = [
      ...(dom.overviewCard ? [dom.overviewCard.id] : []),
      ...dom.foundationalCards.map((c) => c.id),
      ...dom.patternCards.map((c) => c.id),
    ];
    return ids
      .map((id) => data.articlesById[id])
      .filter((a): a is LifePortraitArticle => Boolean(a));
  }, [activeDomainKey, data]);

  const activeArticle =
    activeArticleId && data ? data.articlesById[activeArticleId] ?? null : null;

  const activeArticleIdx = activeArticle
    ? orderedDomainArticles.findIndex((a) => a.id === activeArticle.id)
    : -1;

  const handleSelectDiscovery = (discovery: LifePortraitSignatureDiscovery) => {
    setActiveDomainKey(discovery.domainKey);
    syncQuery('explore', discovery.domainKey);
    if (data?.articlesById[discovery.targetSectionId]) {
      navigate(`/app/life-portrait/read/${discovery.targetSectionId}`);
      return;
    }
    const targetDomain = data?.blueprint?.domains.find(
      (d) => d.meta.key === discovery.domainKey
    );
    if (targetDomain && !targetDomain.isUnlocked) {
      setUnlockError(null);
      setUnlockTargetDomain(targetDomain);
    }
  };

  const handleOpenCard = (card: LifePortraitCardSummary) => {
    if (data?.articlesById[card.id]) {
      navigate(`/app/life-portrait/read/${card.id}`);
      return;
    }
    const targetDomain = data?.blueprint?.domains.find(
      (d) => d.meta.key === card.domainKey
    );
    if (targetDomain && !targetDomain.isUnlocked) {
      setUnlockError(null);
      setUnlockTargetDomain(targetDomain);
    }
  };

  const handleConfirmUnlock = async () => {
    if (!unlockTargetDomain || !liveData) return;
    setIsUnlocking(true);
    setUnlockError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(
        `/api/life-portrait/profiles/${encodeURIComponent(liveData.profileId)}/domains/${encodeURIComponent(unlockTargetDomain.meta.key)}/unlock`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const body = (await res.json().catch(() => ({}))) as
        | LifePortraitUnlockResponse
        | { error?: string };
      if (!res.ok || !('unlocked' in body)) {
        throw new Error(('error' in body && body.error) || 'Failed to unlock chapter.');
      }
      setUnlockTargetDomain(null);
      await Promise.all([loadPortrait(true), refreshUser().catch(() => {})]);
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : 'Unable to unlock chapter right now.'
      );
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleRetryDomain = async (domainKey: LifePortraitDomainKey) => {
    if (!liveData) return;
    setRetryingDomainKey(domainKey);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/life-portrait/profiles/${encodeURIComponent(liveData.profileId)}/domains/${encodeURIComponent(domainKey)}/retry`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (res.ok) {
        await loadPortrait(true);
      }
    } finally {
      setRetryingDomainKey(null);
    }
  };

  const handleRefreshBlueprint = async () => {
    if (!liveData) return;
    setIsRefreshingBlueprint(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/life-portrait/profiles/${encodeURIComponent(liveData.profileId)}/refresh-blueprint`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (res.ok) {
        const refreshed = (await res.json()) as LifePortraitProfileResponse;
        setData(refreshed);
      }
    } finally {
      setIsRefreshingBlueprint(false);
    }
  };

  const handleRunAiPreview = async (article: LifePortraitArticle) => {
    setIsGeneratingAiPreview(true);
    setAiPreviewError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/life-portrait/prototype/preview-generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sectionId: article.id,
          domainKey: article.domainKey,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as
        | LifePortraitPreviewGenerateResponse
        | { error?: string };
      if (!res.ok || !('article' in json)) {
        throw new Error(
          ('error' in json && json.error) || 'Failed to generate AI preview'
        );
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              articlesById: {
                ...prev.articlesById,
                [json.article.id]: json.article,
              },
            }
          : prev
      );
    } catch (err) {
      setAiPreviewError(
        err instanceof Error ? err.message : 'Preview synthesis failed.'
      );
    } finally {
      setIsGeneratingAiPreview(false);
    }
  };

  const sourceOptions = useMemo<CustomSelectOption[]>(() => {
    const profileItems: CustomSelectOption[] = (profileCtx?.profiles || []).map((p) => {
      const rawName = (p.name || '').trim();
      const rawShort = (p.short_name || '').trim();
      const label =
        rawShort && rawName.toLowerCase().startsWith(rawShort.toLowerCase())
          ? rawName
          : rawShort && rawShort.toLowerCase() !== rawName.toLowerCase()
          ? `${rawShort} (${rawName})`
          : rawName;
      return {
        value: p.id,
        label,
        hint: p.is_activated
          ? p.is_default
            ? 'Primary Profile · Activated'
            : 'Activated Chart'
          : 'Needs Activation',
      };
    });
    if (isAdmin) {
      profileItems.push({
        value: PROTOTYPE_SELECTION_ID,
        label: 'Editorial Reference Chart · Prototype',
        hint: 'Admin Reference Showcase',
      });
    }
    return profileItems;
  }, [isAdmin, profileCtx?.profiles]);

  const selectedProfileMeta = useMemo(
    () => (profileCtx?.profiles || []).find((p) => p.id === selectedSourceId) || null,
    [profileCtx?.profiles, selectedSourceId]
  );
  const selectedProfileDisplayName =
    liveData?.profileLabel ||
    (selectedProfileMeta?.short_name || selectedProfileMeta?.name || '').trim() ||
    (selectedSourceId === PROTOTYPE_SELECTION_ID ? 'Editorial Reference Chart' : 'Selected profile');
  const canSwitchProfile = sourceOptions.length > 1;

  const blueprint = data?.blueprint ?? null;
  const chartSummary = blueprint?.chartSummary ?? null;
  const userBalance = liveData
    ? liveData.userCreditsBalance
    : appUser?.credits_balance ?? 0;

  const targetUnlockState =
    unlockTargetDomain && domainStates
      ? domainStates[unlockTargetDomain.meta.key]
      : null;

  const portraitHeading =
    chartSummary?.label && chartSummary.label !== 'Chart Profile'
      ? `${chartSummary.label}'s Life Portrait`
      : selectedProfileMeta && selectedSourceId !== PROTOTYPE_SELECTION_ID
      ? `${selectedProfileMeta.short_name || selectedProfileMeta.name}'s Life Portrait`
      : 'Your Life Portrait';

  const isPreparingState = Boolean(
    (liveData && liveData.preparing) || errorCode === 'SNAPSHOT_PENDING'
  );

  return (
    <div className="min-h-full bg-[#FAF7F2] text-[#3D3830] font-sans overflow-x-clip">
      <div className="mx-auto max-w-[1260px] px-4 sm:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {/* Level 1 — Always-Mounted Masthead & Profile Switcher */}
        <header className="border-b border-[#3D3830]/12 pb-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <h1 className="font-sans text-[22px] sm:text-[26px] lg:text-[28px] font-bold text-[#2D2923] tracking-[-0.025em] leading-tight break-words">
                {portraitHeading}
              </h1>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto lg:justify-end min-w-0">
              {sourceOptions.length > 0 && (
                <div ref={profileSelectWrapRef} className="w-full sm:w-56">
                  <CustomSelect
                    value={selectedSourceId}
                    onChange={handleSelectSource}
                    options={sourceOptions}
                    ariaLabel="Select birth profile for Life Portrait"
                    variant="light"
                    surface="elevated"
                    size="md"
                  />
                </div>
              )}

              {isPreviewMode && (
                <Link
                  to="/app/login"
                  className="cc-obsidian-btn inline-flex items-center justify-center w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-all shrink-0"
                >
                  Sign in for your own chart
                </Link>
              )}

              {/* Mode Switcher: Explore Mode vs Report Mode */}
              {blueprint && !loading && !error && (
                <div
                  role="tablist"
                  aria-label="Reading experience mode"
                  className="grid grid-cols-2 w-full sm:inline-flex sm:w-auto items-center p-1 rounded-full border border-[#3D3830]/14 bg-[#F1ECE3] shrink-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readingMode === 'explore'}
                    onClick={() => handleChangeMode('explore')}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      readingMode === 'explore'
                        ? 'bg-[#FFFFFF] text-[#2D2923] shadow-[0_1px_2px_rgba(61,56,48,0.08)]'
                        : 'text-[#5C5449] hover:text-[#2D2923]'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5 text-[#8B6A37] shrink-0" />
                    <span>Explore Mode</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={readingMode === 'report'}
                    onClick={() => handleChangeMode('report')}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      readingMode === 'report'
                        ? 'bg-[#FFFFFF] text-[#2D2923] shadow-[0_1px_2px_rgba(61,56,48,0.08)]'
                        : 'text-[#5C5449] hover:text-[#2D2923]'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#8B6A37] shrink-0" />
                    <span>Report Mode</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {liveData && liveData.isStale && !loading && !error && (
            <div className="rounded-2xl border border-[#B8965A]/45 bg-[#FDFBF7] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 text-[#8B6A37] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#3D3830]">
                    Birth details changed since this edition was composed
                  </p>
                  <p className="text-xs text-[#5C5449]">
                    Refresh this Life Portrait blueprint to realign all discoveries and unlocked sections with the updated chart at no extra charge.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isRefreshingBlueprint}
                onClick={() => void handleRefreshBlueprint()}
                className="cc-obsidian-btn inline-flex items-center justify-center w-full sm:w-auto gap-2 min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshingBlueprint ? 'animate-spin' : ''}`}
                />
                <span>
                  {isRefreshingBlueprint ? 'Refreshing...' : 'Refresh Edition Blueprint'}
                </span>
              </button>
            </div>
          )}

          {chartSummary?.birthTimeCaution && !loading && !error && (
            <p className="text-xs text-[#7A3E36] bg-[#FDFBF7] border border-[#7A3E36]/20 rounded-xl px-4 py-2.5 max-w-3xl">
              Birth-time precision note: {chartSummary.birthTimeCaution}
            </p>
          )}
        </header>

        {/* Body Content Protected by Lightweight Error Boundary (Header & Switcher stay safe) */}
        <LifePortraitBodyErrorBoundary
          profileLabel={selectedProfileDisplayName}
          canSwitchProfile={canSwitchProfile}
          resetKey={`${selectedSourceId}:${readingMode}:${boundaryResetTick}`}
          onRetry={() => {
            setBoundaryResetTick((t) => t + 1);
            void loadPortrait(false);
          }}
          onSwitchProfile={handleOpenProfileSwitcher}
        >
          {loading ? (
            <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 sm:p-12 text-center space-y-2.5 max-w-2xl">
              <Loader2 className="h-5 w-5 animate-spin text-[#8B6A37] mx-auto" />
              <p className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                Composing {selectedProfileDisplayName}&rsquo;s Life Portrait...
              </p>
              <p className="text-xs text-[#8B8275]">
                Extracting deterministic chart signatures and readings. You can switch profiles
                above at any time.
              </p>
            </div>
          ) : !error && !data ? (
            <div className="max-w-xl w-full rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] p-8 sm:p-10 space-y-5">
              <h2 className="font-cc-display text-3xl font-bold text-[#3D3830] leading-tight">
                Create &amp; Activate a Birth Profile
              </h2>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                Life Portrait maps chart-verified discoveries and readings directly from an
                activated Vedic birth chart. Your first profile&rsquo;s{' '}
                <span className="font-semibold text-[#3D3830]">Life</span> section is
                complimentary.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/app/profiles?new=1"
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-sm font-semibold transition-colors"
                >
                  <span>Create &amp; Activate a Birth Profile</span>
                </Link>
              </div>
            </div>
          ) : isPreparingState ? (
            <div className="rounded-3xl border border-[#B8965A]/35 bg-[#FDFBF7] p-6 sm:p-10 max-w-2xl space-y-4">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-[#8B6A37] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                    Still preparing {selectedProfileDisplayName}&rsquo;s Life Portrait
                  </h2>
                  <p className="text-sm text-[#5C5449] leading-relaxed">
                    {liveData?.errorSummary ||
                      error ||
                      'This chart snapshot is still being compiled. Check back shortly or switch to another birth profile.'}
                  </p>
                  {isAdmin && (liveData?.errorCode || errorCode) && (
                    <p className="text-[11px] font-mono text-[#8B8275] pt-1">
                      Admin code: {liveData?.errorCode || errorCode}
                    </p>
                  )}
                </div>
              </div>
              <div className="pt-1 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void loadPortrait(false)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Check again</span>
                </button>
                {canSwitchProfile ? (
                  <button
                    type="button"
                    onClick={handleOpenProfileSwitcher}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-xs font-semibold text-[#3D3830] cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Switch profile</span>
                  </button>
                ) : (
                  <Link
                    to="/app/profiles"
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-xs font-semibold text-[#3D3830]"
                  >
                    <span>Open Birth Profiles</span>
                  </Link>
                )}
              </div>
            </div>
          ) : error || !data ? (
            <div className="rounded-3xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-6 sm:p-10 max-w-2xl space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-[#7A3E36] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                    Unable to load this Life Portrait
                  </h2>
                  <p className="text-sm text-[#5C5449] leading-relaxed">
                    You can try again or select another birth profile for{' '}
                    <span className="font-semibold text-[#3D3830]">
                      {selectedProfileDisplayName}
                    </span>
                    .
                  </p>
                  {error && (
                    <p className="text-xs text-[#7A3E36] pt-0.5">{error}</p>
                  )}
                  {isAdmin && errorCode && (
                    <p className="text-[11px] font-mono text-[#8B8275] pt-0.5">
                      Admin code: {errorCode}
                    </p>
                  )}
                </div>
              </div>
              <div className="pt-1 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void loadPortrait(false)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Try again</span>
                </button>
                {canSwitchProfile ? (
                  <button
                    type="button"
                    onClick={handleOpenProfileSwitcher}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-xs font-semibold text-[#3D3830] cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Switch profile</span>
                  </button>
                ) : (
                  <Link
                    to="/app/profiles"
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-xs font-semibold text-[#3D3830]"
                  >
                    <span>Open Birth Profiles</span>
                  </Link>
                )}
              </div>
            </div>
          ) : liveData && liveData.notActivated ? (
            <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-6 sm:p-10 max-w-2xl space-y-4">
              <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                Activate {liveData.profileLabel} to build its Discovery Blueprint
              </h2>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                Life Portrait maps placements, Navamsa dignities, and classical yogas directly
                from an activated Vedic birth chart. Activate this profile first—your first
                profile&rsquo;s <span className="font-semibold text-[#3D3830]">Life</span> section
                is complimentary.
              </p>
              <div className="pt-1 flex flex-wrap gap-3">
                <Link
                  to="/app/profiles"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold transition-colors"
                >
                  <span>Open Birth Profiles</span>
                </Link>
                {canSwitchProfile && (
                  <button
                    type="button"
                    onClick={handleOpenProfileSwitcher}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] hover:bg-[#F1ECE3] text-xs font-semibold text-[#3D3830] cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Switch profile</span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleSelectSource(PROTOTYPE_SELECTION_ID)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] text-xs font-semibold text-[#3D3830] cursor-pointer"
                  >
                    <span>View Editorial Reference Prototype</span>
                  </button>
                )}
              </div>
            </div>
          ) : liveData && liveData.unsupportedMethodology ? (
            <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-6 sm:p-10 max-w-2xl space-y-4">
              <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                {liveData.unsupportedMethodology}
              </h2>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                This vertical is strictly grounded in Vedic Sidereal astronomical kernels and
                classical Jyotish rules. Switch to an activated Vedic profile to open{' '}
                {liveData.profileLabel}&rsquo;s Life Portrait.
              </p>
              <div className="pt-1 flex flex-wrap gap-3">
                {canSwitchProfile ? (
                  <button
                    type="button"
                    onClick={handleOpenProfileSwitcher}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Switch profile</span>
                  </button>
                ) : (
                  <Link
                    to="/app/profiles"
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold"
                  >
                    <span>Open Birth Profiles</span>
                  </Link>
                )}
              </div>
            </div>
          ) : blueprint ? (
            readingMode === 'explore' ? (
              <DomainWorkspaceView
                domains={blueprint.domains}
                activeDomainKey={activeDomainKey}
                domainStates={domainStates}
                signatureDiscoveries={blueprint.signatureDiscoveries}
                chartSummary={chartSummary}
                onSelectDomain={handleSelectDomain}
                onOpenCard={handleOpenCard}
                onSelectDiscovery={handleSelectDiscovery}
                onRequestUnlockPreview={(dom) => {
                  setUnlockError(null);
                  setUnlockTargetDomain(dom);
                }}
                onRetryDomain={handleRetryDomain}
                onSwitchToReportMode={(domKey) => {
                  setActiveDomainKey(domKey);
                  handleChangeMode('report');
                }}
                retryingDomainKey={retryingDomainKey}
              />
            ) : (
              <ReportModeReader
                blueprint={blueprint}
                articlesById={data.articlesById}
                bookOrder={data.bookOrder}
                focusedDomainKey={activeDomainKey}
                domainStates={domainStates}
                onSelectChapter={handleSelectDomain}
                onRequestUnlockPreview={(dom) => {
                  setUnlockError(null);
                  setUnlockTargetDomain(dom);
                }}
                onRetryDomain={handleRetryDomain}
                onSwitchToExploreMode={() => handleChangeMode('explore')}
              />
            )
          ) : null}
        </LifePortraitBodyErrorBoundary>
      </div>

      {/* Explore Mode Deep Essay Slide-Over Reader */}
      {data && (
        <ExploreArticleModal
          article={activeArticle}
          hasPrev={activeArticleIdx > 0}
          hasNext={activeArticleIdx >= 0 && activeArticleIdx < orderedDomainArticles.length - 1}
          onPrev={() => {
            if (activeArticleIdx > 0) {
              setActiveArticleId(orderedDomainArticles[activeArticleIdx - 1].id);
            }
          }}
          onNext={() => {
            if (
              activeArticleIdx >= 0 &&
              activeArticleIdx < orderedDomainArticles.length - 1
            ) {
              setActiveArticleId(orderedDomainArticles[activeArticleIdx + 1].id);
            }
          }}
          onClose={() => setActiveArticleId(null)}
          onSwitchToReportMode={(domKey) => {
            setActiveArticleId(null);
            setActiveDomainKey(domKey);
            handleChangeMode('report');
          }}
          isAdmin={Boolean(appUser?.is_admin)}
          aiPreviewAvailable={
            data.isPrototype ? (data as LifePortraitPrototypeResponse).aiPreviewAvailable : false
          }
          isGeneratingAiPreview={isGeneratingAiPreview}
          aiPreviewError={aiPreviewError}
          onRunAiPreview={data.isPrototype ? handleRunAiPreview : undefined}
        />
      )}

      {/* Unlock Chapter Confirmation Modal (Live Credit / Complimentary Flow or Prototype Preview) */}
      {data && unlockTargetDomain && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lp-locked-domain-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B17]/55 backdrop-blur-[2px] p-4"
          onClick={() => !isUnlocking && setUnlockTargetDomain(null)}
        >
          <div
            className="max-w-lg w-full rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] p-6 sm:p-8 space-y-5 shadow-2xl font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B6A37]">
                  {unlockTargetDomain.meta.navLabel} ·{' '}
                  {isPreviewMode
                    ? 'Sample Edition Preview'
                    : data.isPrototype
                    ? 'Prototype Showcase'
                    : targetUnlockState?.complimentaryEligible
                    ? 'Complimentary First-Profile Offer'
                    : `Full Life Portrait · ${formatFixedUsd(targetUnlockState?.creditCost ?? 20000)}`}
                </p>
                <h2
                  id="lp-locked-domain-title"
                  className="font-cc-display text-2xl font-semibold text-[#3D3830]"
                >
                  {unlockTargetDomain.meta.editorialTitle}
                </h2>
              </div>
              <button
                type="button"
                disabled={isUnlocking}
                onClick={() => setUnlockTargetDomain(null)}
                aria-label="Close modal"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-[#5C5449] leading-relaxed">
              {isPreviewMode ? (
                <>
                  You are browsing Aditya&rsquo;s sample Life Portrait, which mapped{' '}
                  <strong className="text-[#3D3830]">
                    {unlockTargetDomain.discoveryCount} chart-specific topics
                  </strong>{' '}
                  in {unlockTargetDomain.meta.navLabel}. The{' '}
                  <span className="font-semibold text-[#3D3830]">Life</span> section is open to
                  read in full right now; sign in to compose your own birth chart and unlock
                  every section.
                </>
              ) : data.isPrototype ? (
                <>
                  This reference prototype mapped{' '}
                  <strong className="text-[#3D3830]">
                    {unlockTargetDomain.discoveryCount} chart-specific topics
                  </strong>{' '}
                  in {unlockTargetDomain.meta.navLabel}. Select your own activated birth profile
                  above to unlock any section with your wallet balance.
                </>
              ) : (
                <>
                  Unlocking composes full whole-chart readings for every one of the{' '}
                  <strong className="text-[#3D3830]">
                    {unlockTargetDomain.discoveryCount} mapped discoveries
                  </strong>{' '}
                  in {unlockTargetDomain.meta.navLabel}. Both Explore Mode and Report Mode update
                  together as sections finish, and any failed generation is automatically refunded.
                </>
              )}
            </p>

            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2 max-h-44 overflow-y-auto">
              {[
                ...unlockTargetDomain.foundationalCards,
                ...unlockTargetDomain.patternCards,
              ].map((c) => (
                <div
                  key={c.id}
                  className="text-xs border-b last:border-b-0 border-[#3D3830]/8 pb-2 last:pb-0"
                >
                  <p className="font-semibold text-[#3D3830]">{formatHouseOrdinals(c.title)}</p>
                  <p className="text-[#8B8275]">
                    {formatHouseOrdinals(c.astrologicalSignature, { expandShortH: true })}
                  </p>
                </div>
              ))}
            </div>

            {!isPreviewMode && !data.isPrototype && targetUnlockState && (
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/80 px-4 py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2 text-[#5C5449]">
                  <Coins className="h-4 w-4 text-[#8B6A37]" />
                  <span>
                    Available balance:{' '}
                    <strong className="text-[#3D3830] tabular-nums">
                      {formatBalanceUsd(userBalance)}
                    </strong>
                  </span>
                </div>
                <span className="font-semibold text-[#3D3830] tabular-nums">
                  {targetUnlockState.complimentaryEligible
                    ? `${formatFixedUsd(0)} (Complimentary)`
                    : formatFixedUsd(targetUnlockState.creditCost)}
                </span>
              </div>
            )}

            {unlockError && (
              <p className="text-xs text-[#7A3E36] bg-[#7A3E36]/8 border border-[#7A3E36]/20 rounded-xl px-4 py-2.5">
                {unlockError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isUnlocking}
                onClick={() => setUnlockTargetDomain(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-xs font-semibold text-[#3D3830] cursor-pointer"
              >
                Keep Exploring
              </button>

              {isPreviewMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setUnlockTargetDomain(null);
                      handleSelectDomain('life');
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#3D3830]/15 bg-[#F1ECE3] hover:bg-[#EAE3D7] text-xs font-semibold text-[#3D3830] cursor-pointer"
                  >
                    Read Life Section
                  </button>
                  <Link
                    to="/app/login"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#E3C893]" />
                    <span>Sign In for Your Chart</span>
                  </Link>
                </>
              ) : data.isPrototype ? (
                <button
                  type="button"
                  onClick={() => {
                    setUnlockTargetDomain(null);
                    handleSelectDomain('life');
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E3C893]" />
                  <span>Read Unlocked Life Edition</span>
                </button>
              ) : targetUnlockState &&
                !targetUnlockState.complimentaryEligible &&
                userBalance < targetUnlockState.creditCost ? (
                <Link
                  to="/app/billing"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold"
                >
                  <Coins className="h-3.5 w-3.5 text-[#E3C893]" />
                  <span>Add funds to Unlock</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={isUnlocking}
                  onClick={() => void handleConfirmUnlock()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isUnlocking ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E3C893]" />
                      <span>Starting Generation...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[#E3C893]" />
                      <span>
                        {targetUnlockState?.complimentaryEligible
                          ? 'Unlock Complimentary Section'
                          : `Unlock Life Portrait · ${formatFixedUsd(targetUnlockState?.creditCost ?? 20000)}`}
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LifePortraitPage;
