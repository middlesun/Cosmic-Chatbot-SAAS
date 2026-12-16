import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Coins,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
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
import SignatureDiscoveriesShowcase from './SignatureDiscoveriesShowcase';
import DomainWorkspaceView from './DomainWorkspaceView';
import ExploreArticleModal from './ExploreArticleModal';
import ReportModeReader from './ReportModeReader';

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

export const LifePortraitPage: React.FC = () => {
  const { appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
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
    setActiveArticleId(null);
    setUnlockTargetDomain(null);
    setUnlockError(null);
    setSelectedSourceId(nextId);
    if (nextId !== PROTOTYPE_SELECTION_ID && profileCtx?.setActiveProfileId) {
      profileCtx.setActiveProfileId(nextId);
    }
    syncQuery(readingMode, activeDomainKey, nextId);
  };

  const loadPortrait = useCallback(
    async (silent = false) => {
      if (isPreviewMode) {
        if (!silent) {
          setLoading(true);
          setError(null);
        }
        try {
          const { getAaravDemoPortraitPayload } = await import('./aaravDemoPortrait');
          const demoPayload = getAaravDemoPortraitPayload();
          setData(demoPayload);
          if (!searchParams.get('mode') && demoPayload.defaultReadingMode) {
            setReadingMode(demoPayload.defaultReadingMode);
          }
          setError(null);
        } catch (err) {
          if (!silent) {
            setError(err instanceof Error ? err.message : 'Unable to load sample Life Portrait.');
          }
        } finally {
          if (!silent) {
            setLoading(false);
          }
        }
        return;
      }

      if (!selectedSourceId) {
        if (profileCtx?.isLoading) return;
        setData(null);
        setError(null);
        setLoading(false);
        return;
      }

      if (selectedSourceId === PROTOTYPE_SELECTION_ID && !isAdmin) {
        setData(null);
        setError(null);
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
        setError(null);
      }

      try {
        const token = await getAccessToken();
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
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body?.error || 'Unable to load Life Portrait.');
        }
        const loadedPayload = body as LoadedPortraitData;
        setData(loadedPayload);
        if (!searchParams.get('mode') && loadedPayload.defaultReadingMode) {
          setReadingMode(loadedPayload.defaultReadingMode);
        }
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Unable to load Life Portrait.');
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [getAccessToken, isAdmin, isPreviewMode, profileCtx?.isLoading, selectedSourceId]
  );

  useEffect(() => {
    void loadPortrait(false);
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
      setActiveArticleId(discovery.targetSectionId);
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
      setActiveArticleId(card.id);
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
    const profileItems: CustomSelectOption[] = (profileCtx?.profiles || []).map((p) => ({
      value: p.id,
      label: p.short_name ? `${p.short_name} (${p.name})` : p.name,
      hint: p.is_activated
        ? p.is_default
          ? 'Primary Profile · Activated'
          : 'Activated Chart'
        : 'Needs Activation',
    }));
    if (isAdmin) {
      profileItems.push({
        value: PROTOTYPE_SELECTION_ID,
        label: 'Editorial Reference Chart · Prototype',
        hint: 'Admin Reference Showcase',
      });
    }
    return profileItems;
  }, [isAdmin, profileCtx?.profiles]);

  if (loading) {
    return (
      <div className="lp-editorial min-h-[70vh] bg-[#FAF7F2] px-5 sm:px-8 py-12 flex items-center justify-center">
        <div className="max-w-md text-center space-y-2">
          <p className="lp-serif text-2xl font-medium text-[#3D3830]">
            Composing your Life Portrait...
          </p>
          <p className="text-xs text-[#8B8275]">
            Extracting deterministic chart signatures and editorial chapters
          </p>
        </div>
      </div>
    );
  }

  if (!error && !data) {
    return (
      <div className="lp-editorial min-h-[70vh] bg-[#FAF7F2] px-5 sm:px-8 py-12 flex items-center justify-center">
        <div className="max-w-xl w-full rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] p-8 sm:p-10 space-y-5 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B6A37]">
            Life Portrait · Personal Observatory Library
          </p>
          <h1 className="lp-serif text-3xl font-medium text-[#3D3830] leading-tight">
            Create &amp; Activate a Birth Profile
          </h1>
          <p className="text-sm text-[#5C5449] leading-relaxed">
            Life Portrait maps chart-verified Signature Discoveries and editorial chapters directly
            from an activated Vedic birth chart. Your first profile&rsquo;s Chapter I (
            <span className="font-medium text-[#3D3830]">Life</span>) is complimentary.
          </p>
          <div className="pt-2 flex justify-center">
            <Link
              to="/app/profiles?new=1"
              className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-sm font-semibold transition-colors"
            >
              <span>Create &amp; Activate a Birth Profile</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="lp-editorial min-h-[70vh] bg-[#FAF7F2] px-5 sm:px-8 py-12 flex items-center justify-center">
        <div className="max-w-md rounded-2xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-6 text-center space-y-3">
          <p className="lp-serif text-xl font-medium text-[#3D3830]">
            Unable to open Life Portrait
          </p>
          <p className="text-xs text-[#7A3E36]">{error || 'Unexpected empty response'}</p>
          <button
            type="button"
            onClick={() => void loadPortrait(false)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const blueprint = data.blueprint;
  const chartSummary = blueprint?.chartSummary ?? null;
  const userBalance = liveData
    ? liveData.userCreditsBalance
    : appUser?.credits_balance ?? 0;

  const targetUnlockState =
    unlockTargetDomain && domainStates
      ? domainStates[unlockTargetDomain.meta.key]
      : null;

  return (
    <div className="lp-editorial min-h-screen bg-[#FAF7F2] text-[#3D3830] overflow-x-hidden">
      <div className="mx-auto max-w-[1260px] px-4 sm:px-8 py-6 sm:py-10 space-y-10">
        {/* Editorial Publication Masthead + Profile Switcher */}
        <header className="border-b border-[#3D3830]/14 pb-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#8B8275]">
                <span className="font-semibold text-[#8B6A37]">Life Portrait</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isPreviewMode
                    ? 'Aarav (Sample Edition)'
                    : liveData
                    ? liveData.profileLabel
                    : `${chartSummary?.label ?? 'Editorial'} Reference Edition`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{chartSummary?.traditionalSystem ?? 'Vedic Sidereal'}</span>
                {chartSummary?.currentDashaLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Active Dasha: {chartSummary.currentDashaLabel}</span>
                  </>
                )}
              </div>

              <h1 className="lp-serif text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#3D3830] tracking-[-0.02em] leading-[1.12]">
                {chartSummary?.archetypeLabel ?? `${liveData ? liveData.profileLabel : 'Your'} Birth Chart Library`}
              </h1>

              {chartSummary && (
                <p className="text-sm sm:text-[15px] text-[#5C5449] leading-relaxed">
                  {chartSummary.chartSummaryNote}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 self-start lg:self-end shrink-0 w-full sm:w-auto">
              <div className="w-full sm:w-64">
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

              {/* Mode Switcher: Explore Mode vs Report Mode */}
              {blueprint && (
                <div
                  role="tablist"
                  aria-label="Reading experience mode"
                  className="inline-flex items-center p-1 rounded-xl border border-[#3D3830]/15 bg-[#F1ECE3] shrink-0 self-start"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={readingMode === 'explore'}
                    onClick={() => handleChangeMode('explore')}
                    className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      readingMode === 'explore'
                        ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    <Compass className="h-4 w-4 text-[#8B6A37]" />
                    <span>Explore Mode</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={readingMode === 'report'}
                    onClick={() => handleChangeMode('report')}
                    className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      readingMode === 'report'
                        ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 text-[#8B6A37]" />
                    <span>Report Mode</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {isPreviewMode && (
            <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-[13px] text-[#5C5449] leading-relaxed">
                <span className="font-semibold text-[#3D3830]">Interactive Sample Portrait (Aarav):</span>{' '}
                Chapter I (<span className="font-medium text-[#3D3830]">Life</span>) is open to read in full across Explore and Report modes, and all mapped discoveries across Chapters II–VI are live from Aarav&rsquo;s chart.
              </p>
              <Link
                to="/app/login"
                className="inline-flex items-center justify-center min-h-[36px] px-4 py-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold whitespace-nowrap transition-colors shrink-0"
              >
                Sign in for your own chart
              </Link>
            </div>
          )}

          {liveData && liveData.isStale && (
            <div className="rounded-2xl border border-[#B8965A]/45 bg-[#FDFBF7] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 text-[#8B6A37] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#3D3830]">
                    Birth details changed since this edition was composed
                  </p>
                  <p className="text-xs text-[#5C5449]">
                    Refresh this Life Portrait blueprint to realign all discoveries and unlocked chapters with the updated chart at no extra credit cost.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isRefreshingBlueprint}
                onClick={() => void handleRefreshBlueprint()}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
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

          {chartSummary?.birthTimeCaution && (
            <p className="text-xs text-[#7A3E36] bg-[#FDFBF7] border border-[#7A3E36]/20 rounded-xl px-4 py-2.5 max-w-3xl">
              Birth-time precision note: {chartSummary.birthTimeCaution}
            </p>
          )}
        </header>

        {/* Non-activated / Non-Vedic Guard States */}
        {liveData && liveData.notActivated ? (
          <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-8 sm:p-10 max-w-2xl space-y-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B6A37]">
              Profile Activation Required
            </p>
            <h2 className="lp-serif text-2xl font-medium text-[#3D3830]">
              Activate {liveData.profileLabel} to build its Discovery Blueprint
            </h2>
            <p className="text-sm text-[#5C5449] leading-relaxed">
              Life Portrait maps placements, Navamsa dignities, and classical yogas directly
              from an activated Vedic birth chart. Activate this profile first—your first
              profile’s Chapter I (<span className="font-medium text-[#3D3830]">Life</span>) is
              complimentary.
            </p>
            <div className="pt-1 flex flex-wrap gap-3">
              <Link
                to="/app/profiles"
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold transition-colors"
              >
                <span>Open Birth Profiles</span>
              </Link>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleSelectSource(PROTOTYPE_SELECTION_ID)}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] text-xs font-semibold text-[#3D3830] cursor-pointer"
                >
                  <span>View Editorial Reference Prototype</span>
                </button>
              )}
            </div>
          </div>
        ) : liveData && liveData.unsupportedMethodology ? (
          <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-8 sm:p-10 max-w-2xl space-y-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B6A37]">
              Vedic Sidereal Only
            </p>
            <h2 className="lp-serif text-2xl font-medium text-[#3D3830]">
              {liveData.unsupportedMethodology}
            </h2>
            <p className="text-sm text-[#5C5449] leading-relaxed">
              This vertical is strictly grounded in Vedic Sidereal astronomical kernels and
              classical Jyotish rules. Switch to an activated Vedic profile above to open your
              Life Portrait.
            </p>
          </div>
        ) : blueprint ? (
          readingMode === 'explore' ? (
            <div className="space-y-12">
              {/* CENTREPIECE: Prominent Chart-Specific Signature Discoveries Directly on Main Dashboard */}
              <SignatureDiscoveriesShowcase
                discoveries={blueprint.signatureDiscoveries}
                onSelectDiscovery={handleSelectDiscovery}
                onJumpToDomain={(dom) => {
                  handleSelectDomain(dom);
                  const target = document.getElementById('lp-domain-heading');
                  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />

              {/* Six Life Domains Workspace */}
              <DomainWorkspaceView
                domains={blueprint.domains}
                activeDomainKey={activeDomainKey}
                domainStates={domainStates}
                onSelectDomain={handleSelectDomain}
                onOpenCard={handleOpenCard}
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
            </div>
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

        {/* Quiet Epistemic Footnote */}
        <footer className="border-t border-[#3D3830]/12 pt-6 pb-8 text-xs text-[#8B8275] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            {chartSummary?.traditionalSystem ?? 'Vedic Sidereal'} ·{' '}
            {chartSummary?.ayanamsha ?? 'Lahiri'} · Analytical computation is not empirically
            validated predictive probability.
          </span>
          <span>CosmicCouncil Editorial Observatory</span>
        </footer>
      </div>

      {/* Explore Mode Deep Essay Slide-Over Reader */}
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
        aiPreviewAvailable={data.isPrototype ? (data as LifePortraitPrototypeResponse).aiPreviewAvailable : false}
        isGeneratingAiPreview={isGeneratingAiPreview}
        aiPreviewError={aiPreviewError}
        onRunAiPreview={data.isPrototype ? handleRunAiPreview : undefined}
      />

      {/* Unlock Chapter Confirmation Modal (Live Credit / Complimentary Flow or Prototype Preview) */}
      {unlockTargetDomain && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lp-locked-domain-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B17]/55 backdrop-blur-[2px] p-4"
          onClick={() => !isUnlocking && setUnlockTargetDomain(null)}
        >
          <div
            className="lp-editorial max-w-lg w-full rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] p-6 sm:p-8 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B6A37]">
                  Chapter {unlockTargetDomain.meta.chapterRoman} ·{' '}
                  {isPreviewMode
                    ? 'Sample Edition Preview'
                    : data.isPrototype
                    ? 'Prototype Showcase'
                    : targetUnlockState?.complimentaryEligible
                    ? 'Complimentary First-Profile Offer'
                    : `${targetUnlockState?.creditCost ?? 500} Credits`}
                </p>
                <h2
                  id="lp-locked-domain-title"
                  className="lp-serif text-2xl font-medium text-[#3D3830]"
                >
                  {unlockTargetDomain.meta.editorialTitle}
                </h2>
              </div>
              <button
                type="button"
                disabled={isUnlocking}
                onClick={() => setUnlockTargetDomain(null)}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-[#5C5449] leading-relaxed">
              {isPreviewMode ? (
                <>
                  You are browsing Aarav&rsquo;s sample Life Portrait, which mapped{' '}
                  <strong className="text-[#3D3830]">
                    {unlockTargetDomain.discoveryCount} chart-specific topics
                  </strong>{' '}
                  in {unlockTargetDomain.meta.navLabel}. Chapter I (
                  <span className="font-medium text-[#3D3830]">Life</span>) is open to read in
                  full right now; sign in to compose your own birth chart and unlock every chapter
                  (your first <span className="font-medium text-[#3D3830]">Life</span> chapter is
                  complimentary).
                </>
              ) : data.isPrototype ? (
                <>
                  This reference prototype mapped{' '}
                  <strong className="text-[#3D3830]">
                    {unlockTargetDomain.discoveryCount} chart-specific topics
                  </strong>{' '}
                  in {unlockTargetDomain.meta.navLabel}. Select your own activated birth profile
                  above to unlock any chapter with your account credits (your first{' '}
                  <span className="font-medium text-[#3D3830]">Life</span> chapter is complimentary).
                </>
              ) : (
                <>
                  Unlocking composes full whole-chart editorial essays for every one of the{' '}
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
                  <p className="font-semibold text-[#3D3830]">{c.title}</p>
                  <p className="text-[#8B8275]">{c.astrologicalSignature}</p>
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
                      {userBalance} credits
                    </strong>
                  </span>
                </div>
                <span className="font-semibold text-[#3D3830] tabular-nums">
                  {targetUnlockState.complimentaryEligible
                    ? '0 credits (Complimentary)'
                    : `${targetUnlockState.creditCost} credits`}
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
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-xs font-semibold text-[#3D3830] cursor-pointer"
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
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-[#3D3830]/15 bg-[#F1ECE3] hover:bg-[#EAE3D7] text-xs font-semibold text-[#3D3830] cursor-pointer"
                  >
                    Read Chapter I (Life)
                  </button>
                  <Link
                    to="/app/login"
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold transition-colors"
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
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E3C893]" />
                  <span>Read Unlocked Life Edition</span>
                </button>
              ) : targetUnlockState &&
                !targetUnlockState.complimentaryEligible &&
                userBalance < targetUnlockState.creditCost ? (
                <Link
                  to="/app/billing"
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold"
                >
                  <Coins className="h-3.5 w-3.5 text-[#E3C893]" />
                  <span>Add Credits to Unlock</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={isUnlocking}
                  onClick={() => void handleConfirmUnlock()}
                  className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isUnlocking ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E3C893]" />
                      <span>Starting Chapter...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[#E3C893]" />
                      <span>
                        {targetUnlockState?.complimentaryEligible
                          ? 'Unlock Complimentary Chapter'
                          : `Unlock Chapter (${targetUnlockState?.creditCost ?? 500} Credits)`}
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
