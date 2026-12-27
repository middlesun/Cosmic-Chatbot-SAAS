import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  Heart,
  MessageSquare,
  Share2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { AppButton, SurfaceCard } from './ui/primitives';
import AdminVideoInspectDrawer from './discover/AdminVideoInspectDrawer';
import {
  DISCOVER_SAVED_STATE_KEY,
  FRIENDLY_VIDEO_FETCH_ERROR,
  buildAskCouncilVideoPrompt,
  formatVideoDuration,
  resolveDiscoverSubjectMatch,
  safeFetchJson,
  type DiscoverBrowseSavedState,
  type DiscoverSubjectMatchResult,
  type KnowledgeSeekerWatchResponse,
} from './discover/discoverTypes';
import {
  WhatItMeansBlock,
  getEditorialActionButtonClass,
  getEditorialActionIconClass,
  useSubjectInterpretationsBatch,
} from './WhatItMeansBlock';
import {
  formatWhatItMeansCostLabel,
  makeSubjectLookupKey,
  type SubjectLookupKeyInput,
} from '../../lib/subjectInterpretationKey';
import { buildPreviewDiscoverWatch } from './previewFixtures';

const DiscoverVideoWatchPage: React.FC = () => {
  const { videoId } = useParams<{ videoId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { appUser, isPreviewMode, getAccessToken } = useAuth();

  const profileId = searchParams.get('profileId') || null;
  const shouldOpenInspect = searchParams.get('inspect') === '1';

  const [data, setData] = useState<KnowledgeSeekerWatchResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(!isPreviewMode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [inspectOpen, setInspectOpen] = useState<boolean>(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number | null>(null);
  const [previewLoginPrompt, setPreviewLoginPrompt] = useState<string | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const recordedWatchedRef = useRef<string | null>(null);

  const isAllowedAdmin = Boolean(appUser?.is_admin && !isPreviewMode);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const loadVideoDetail = useCallback(async () => {
    if (!videoId) {
      setLoading(false);
      return;
    }
    if (isPreviewMode) {
      setLoading(true);
      setErrorMsg(null);
      try {
        const body = await safeFetchJson<
          KnowledgeSeekerWatchResponse & { live?: boolean }
        >(`/api/public/knowledge/video/${encodeURIComponent(videoId)}`);
        if (body?.live === true && body.video) {
          setData(body as KnowledgeSeekerWatchResponse);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback cleanly to offline fixture
      }
      const previewDetail = buildPreviewDiscoverWatch(videoId, 'en');
      setData(previewDetail);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
      const body = await safeFetchJson<KnowledgeSeekerWatchResponse>(
        `/api/knowledge/video/${encodeURIComponent(videoId)}${qs}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setData(body);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : FRIENDLY_VIDEO_FETCH_ERROR);
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, isPreviewMode, profileId, videoId]);

  useEffect(() => {
    void loadVideoDetail();
  }, [loadVideoDetail]);

  // Open admin inspection drawer when deep-linked with ?inspect=1
  useEffect(() => {
    if (shouldOpenInspect && isAllowedAdmin && data?.adminInspection) {
      setInspectOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('inspect');
      setSearchParams(next, { replace: true });
    }
  }, [data?.adminInspection, isAllowedAdmin, searchParams, setSearchParams, shouldOpenInspect]);

  // Record 'watched' once per video load
  useEffect(() => {
    if (!data?.video?.id || isPreviewMode) return;
    if (recordedWatchedRef.current === data.video.id) return;
    recordedWatchedRef.current = data.video.id;

    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        await fetch('/api/knowledge/collections', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            videoId: data.video.id,
            collectionType: 'watched',
          }),
        });
      } catch {
        // non-fatal
      }
    })();
  }, [data?.video?.id, getAccessToken, isPreviewMode]);

  const handleToggleCollection = async (
    collectionType: 'watch_later' | 'favourite'
  ) => {
    if (isPreviewMode) {
      setPreviewLoginPrompt('Sign in to save Watch Later & personalise across your charts');
      return;
    }
    if (!data?.video?.id) return;
    const token = await getAccessToken();
    if (!token) return;

    const currentlyActive =
      collectionType === 'watch_later' ? data.video.isWatchLater : data.video.isFavourite;

    setData((prev) =>
      prev
        ? {
            ...prev,
            video: {
              ...prev.video,
              isWatchLater:
                collectionType === 'watch_later' ? !currentlyActive : prev.video.isWatchLater,
              isFavourite:
                collectionType === 'favourite' ? !currentlyActive : prev.video.isFavourite,
            },
          }
        : prev
    );

    try {
      const res = currentlyActive
        ? await fetch(
            `/api/knowledge/collections/${encodeURIComponent(data.video.id)}/${collectionType}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            }
          )
        : await fetch('/api/knowledge/collections', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              videoId: data.video.id,
              collectionType,
            }),
          });

      if (!res.ok) throw new Error('Failed saving bookmark');
      showToast(
        currentlyActive
          ? collectionType === 'watch_later'
            ? 'Removed from Watch Later'
            : 'Removed from Favourites'
          : collectionType === 'watch_later'
          ? 'Saved to Watch Later'
          : 'Added to Favourite Videos'
      );
    } catch {
      showToast('Could not update saved state');
      void loadVideoDetail();
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url).then(() => {
        showToast('Watch link copied to clipboard');
      });
    } else {
      showToast('Share link ready in address bar');
    }
  };

  const handleSeekChapter = (seconds: number, index: number) => {
    setActiveChapterIdx(index);
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }),
        'https://www.youtube-nocookie.com'
      );
      win.postMessage(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        'https://www.youtube-nocookie.com'
      );
    } catch {
      // ignore cross-origin postMessage hiccups
    }
  };

  const handleAskCouncil = () => {
    if (!data?.video) return;
    const primaryFact = data.chartApplicationFacts[0];
    const primaryLib = data.relatedLibraries[0];
    const prompt = buildAskCouncilVideoPrompt({
      title: data.video.title,
      primaryLibraryTitle:
        primaryFact?.libraryTitle || primaryLib?.title || 'Vedic Astrology',
      chartFactLabel: primaryFact?.detail || null,
    });
    const params = new URLSearchParams();
    if (profileId || data.profile?.id) {
      params.set('profileId', profileId || data.profile?.id || '');
    }
    params.set('pillar', 'vedic');
    params.set('new', '1');
    params.set('prompt', prompt);
    navigate(`/app/chat?${params.toString()}`);
  };

  const lang = data?.preferredVideoLanguage || 'en';
  const embedSrc = useMemo(() => {
    if (!data?.video?.youtubeVideoId) return '';
    const params = new URLSearchParams({
      rel: '0',
      modestbranding: '1',
      enablejsapi: '1',
      cc_lang_pref: lang,
      hl: lang,
      cc_load_policy: lang !== 'en' ? '1' : '0',
    });
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
      data.video.youtubeVideoId
    )}?${params.toString()}`;
  }, [data?.video?.youtubeVideoId, lang]);

  const profileOwnerLabel = data?.profile
    ? data.profile.isDefault
      ? 'your'
      : `${data.profile.shortName || data.profile.name}'s`
    : 'your';

  const activeProfileIdForInterpretations =
    data?.profile?.id || profileId || undefined;

  const watchSubjectMatch = useMemo<DiscoverSubjectMatchResult>(() => {
    if (!data?.profile) {
      return { matched: false, reason: 'No active birth profile loaded.' };
    }
    const facts = [...(data.chartApplicationFacts || [])].sort(
      (a, b) => (a.tier ?? 9) - (b.tier ?? 9)
    );
    for (const fact of facts) {
      const m = resolveDiscoverSubjectMatch({
        topic: {
          slug: fact.librarySlug,
          title: fact.libraryTitle,
          chartFactLabel: fact.detail,
        },
        activeProfile: data.profile,
        planetProfiles: data.planetProfiles || null,
      });
      if (m.matched) return m;
    }
    for (const lib of data.relatedLibraries || []) {
      if (!lib.chartFactLabel) continue;
      const m = resolveDiscoverSubjectMatch({
        topic: {
          slug: lib.slug,
          title: lib.title,
          subtitle: lib.subtitle,
          category: lib.category,
          chartFactLabel: lib.chartFactLabel,
        },
        activeProfile: data.profile,
        planetProfiles: data.planetProfiles || null,
      });
      if (m.matched) return m;
    }
    return { matched: false, reason: 'No chart-verified natal subject matched this video.' };
  }, [data?.chartApplicationFacts, data?.planetProfiles, data?.profile, data?.relatedLibraries]);

  const watchInterpretationKeys = useMemo<SubjectLookupKeyInput[]>(() => {
    if (!watchSubjectMatch.matched) return [];
    return [
      {
        canonicalSubjectKey: watchSubjectMatch.canonicalSubjectKey,
        scope: 'natal',
        temporalIntervalKey: 'natal',
      },
    ];
  }, [watchSubjectMatch]);

  const interpretationsBatch = useSubjectInterpretationsBatch({
    profileId: activeProfileIdForInterpretations,
    keys: watchInterpretationKeys,
    enabled: Boolean(
      watchSubjectMatch.matched && (activeProfileIdForInterpretations || isPreviewMode)
    ),
  });

  const showWhatItMeans = Boolean(
    interpretationsBatch.isVisible && watchSubjectMatch.matched
  );

  const watchLookupKey = watchSubjectMatch.matched
    ? makeSubjectLookupKey({
        canonicalSubjectKey: watchSubjectMatch.canonicalSubjectKey,
        scope: 'natal',
        temporalIntervalKey: 'natal',
      })
    : null;

  const watchCostLabel = useMemo(
    () =>
      formatWhatItMeansCostLabel({
        policy: interpretationsBatch.policy,
        isPreviewMode,
      }),
    [interpretationsBatch.policy, isPreviewMode]
  );

  const handleBackToBrowse = () => {
    try {
      const raw = sessionStorage.getItem(DISCOVER_SAVED_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DiscoverBrowseSavedState;
        if (parsed.libraryRouteSlug) {
          const qs = parsed.profileId ? `?profileId=${encodeURIComponent(parsed.profileId)}` : '';
          navigate(`/app/videos/library/${encodeURIComponent(parsed.libraryRouteSlug)}${qs}`);
          return;
        }
      }
    } catch {
      // ignore
    }
    navigate('/app/videos');
  };

  return (
    <div className="w-full min-w-0 pb-16 space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <AppButton
          variant="secondary"
          size="sm"
          onClick={handleBackToBrowse}
          leadingIcon={<ArrowLeft className="h-3.5 w-3.5" />}
        >
          Back to Videos
        </AppButton>

        {isAllowedAdmin && data?.video && (
          <AppButton
            variant="destructive"
            size="sm"
            onClick={() => setInspectOpen(true)}
            leadingIcon={<ShieldAlert className="h-3.5 w-3.5" />}
          >
            Inspect / Fix Topic
          </AppButton>
        )}
      </div>

      {isPreviewMode && previewLoginPrompt && (
        <SurfaceCard
          level="feature"
          radius="xl"
          padding="sm"
          className="flex flex-wrap items-center justify-between gap-3 border-[#B8965A]/35 text-xs text-[#3D3830]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 text-[#B8965A] shrink-0" />
            <span>{previewLoginPrompt}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AppButton
              variant="primary"
              size="xs"
              onClick={() => navigate('/app/login')}
            >
              Sign in
            </AppButton>
            <AppButton
              variant="tertiary"
              size="xs"
              onClick={() => setPreviewLoginPrompt(null)}
              aria-label="Dismiss sign in prompt"
            >
              Dismiss
            </AppButton>
          </div>
        </SurfaceCard>
      )}

      {loading && (
        <div className="space-y-4 animate-pulse">
          <div className="aspect-video w-full rounded-2xl bg-[#EFEAE0]" />
          <div className="h-6 w-2/3 rounded bg-[#EFEAE0]" />
          <div className="h-4 w-1/3 rounded bg-[#EFEAE0]/70" />
        </div>
      )}

      {errorMsg && !loading && (
        <SurfaceCard
          level="elevated"
          radius="2xl"
          padding="lg"
          className="border-[#7A3E36]/20 text-center space-y-3"
        >
          <p className="text-sm font-semibold text-[#7A3E36]">{errorMsg}</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <AppButton
              variant="secondary"
              size="sm"
              onClick={() => void loadVideoDetail()}
            >
              Try again
            </AppButton>
            <AppButton
              variant="primary"
              size="sm"
              onClick={() => navigate('/app/videos')}
            >
              Return to Videos
            </AppButton>
          </div>
        </SurfaceCard>
      )}

      {!loading && data?.video && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Primary Video Column */}
          <div className="order-1 lg:col-span-8 lg:col-start-1 lg:row-start-1 min-w-0 space-y-4">
            {/* Edge-to-edge on mobile, crisp rounded-2xl on desktop */}
            <div className="-mx-4 sm:-mx-6 lg:mx-0 overflow-hidden bg-[#1F2229] lg:rounded-2xl shadow-md">
              <div className="aspect-video w-full">
                <iframe
                  ref={iframeRef}
                  src={embedSrc}
                  title={data.video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            </div>

            {/* Title, Attribution & Action Buttons */}
            <div className="space-y-3">
              <h1 className="font-cc-display text-xl sm:text-2xl font-bold leading-snug text-[#3D3830]">
                {data.video.title}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5449]">
                  {data.video.channelTitle && (
                    <span>Creator: {data.video.channelTitle}</span>
                  )}
                  <span aria-hidden="true">·</span>
                  <a
                    href={data.video.youtubeWatchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#8B7355] hover:text-[#3D3830] hover:underline"
                  >
                    <span>View on YouTube</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {/* Mobile single-row scrollable action strip */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5 max-w-full">
                  <AppButton
                    variant="secondary"
                    size="sm"
                    selected={data.video.isWatchLater}
                    onClick={() => void handleToggleCollection('watch_later')}
                    leadingIcon={
                      data.video.isWatchLater ? (
                        <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5 text-[#8B7355]" />
                      )
                    }
                    className={`whitespace-nowrap shrink-0 ${
                      data.video.isWatchLater
                        ? '!bg-[#2D6A4F]/12 !border-[#2D6A4F]/30 !text-[#2D6A4F]'
                        : ''
                    }`}
                  >
                    {data.video.isWatchLater ? 'Saved' : 'Watch Later'}
                  </AppButton>

                  <AppButton
                    variant="secondary"
                    size="sm"
                    selected={data.video.isFavourite}
                    onClick={() => void handleToggleCollection('favourite')}
                    leadingIcon={
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          data.video.isFavourite ? 'fill-[#7A3E36] text-[#7A3E36]' : 'text-[#8B7355]'
                        }`}
                      />
                    }
                    className={`whitespace-nowrap shrink-0 ${
                      data.video.isFavourite
                        ? '!bg-[#7A3E36]/12 !border-[#7A3E36]/30 !text-[#7A3E36]'
                        : ''
                    }`}
                  >
                    {data.video.isFavourite ? 'Favourited' : 'Favourite'}
                  </AppButton>

                  <AppButton
                    variant="secondary"
                    size="sm"
                    onClick={handleShare}
                    leadingIcon={<Share2 className="h-3.5 w-3.5 text-[#8B7355]" />}
                    className="whitespace-nowrap shrink-0"
                  >
                    Share
                  </AppButton>
                </div>
              </div>

              {/* Audio & Subtitles Language Note */}
              <div className="flex items-start gap-2 rounded-2xl bg-[#F1ECE3]/80 border border-[#3D3830]/10 px-3.5 py-2.5 text-xs text-[#5C5449]">
                <Globe className="h-4 w-4 text-[#8B7355] shrink-0 mt-0.5" />
                <span>
                  Subtitles preferred:{' '}
                  <strong className="font-semibold text-[#3D3830] uppercase">{lang}</strong>. For
                  dubbed audio tracks when available, open Settings inside the video player.
                </span>
              </div>
            </div>
          </div>

          {/* Right Context Column (appears right beneath player on mobile, sticky right column on desktop) */}
          <div className="order-2 lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-3 lg:sticky lg:top-5 min-w-0 space-y-5">
            {/* The CosmicCouncil Chart Application Loop */}
            <SurfaceCard level="elevated" radius="2xl" padding="md" className="space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B8965A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Personal Chart Context</span>
                </div>
                <h2 className="text-base font-bold text-[#3D3830]">
                  How does this apply to {profileOwnerLabel} chart?
                </h2>
              </div>

              {data.chartApplicationFacts.length > 0 ? (
                <div className="space-y-2.5">
                  {data.chartApplicationFacts.map((fact, idx) => (
                    <div
                      key={`${fact.librarySlug}-${idx}`}
                      className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3 space-y-0.5"
                    >
                      <div className="text-xs font-semibold text-[#3D3830]">
                        {fact.libraryTitle}
                      </div>
                      <p className="text-xs text-[#5C5449]">{fact.detail}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  Explore how these Vedic principles interact with your Lagna, Moon, Dashas, and
                  overall planetary dignity in conversation with your Council.
                </p>
              )}

              {showWhatItMeans && watchSubjectMatch.matched ? (
                <WhatItMeansBlock
                  profileId={activeProfileIdForInterpretations}
                  chartVersion={interpretationsBatch.chartVersion}
                  conventionsHash={interpretationsBatch.conventionsHash}
                  canonicalSubjectKey={watchSubjectMatch.canonicalSubjectKey}
                  scope="natal"
                  temporalIntervalKey="natal"
                  subjectLabel={watchSubjectMatch.subjectLabel}
                  subjectSummary={watchSubjectMatch.subjectSummary}
                  themeVariant="learning"
                  presentation="sheet"
                  showTeaser
                  stretchActions
                  actionsClassName="flex items-center gap-2 min-w-0"
                  sheetEyebrow="Personal Chart Context"
                  onAskCouncil={handleAskCouncil}
                  creditCostLabel={watchCostLabel}
                  creditCost={interpretationsBatch.policy?.creditCost ?? null}
                  isAdminTestRun={Boolean(interpretationsBatch.policy?.isAdminTestRun)}
                  isPreviewMode={isPreviewMode}
                  initialStatus={
                    watchLookupKey
                      ? interpretationsBatch.itemsByKey[watchLookupKey] || null
                      : null
                  }
                  onStatusChange={interpretationsBatch.onStatusChange}
                  trailingAction={
                    <button
                      type="button"
                      onClick={handleAskCouncil}
                      className={`${getEditorialActionButtonClass({
                        role: 'council',
                      })} flex-1 sm:flex-none`}
                    >
                      <MessageSquare
                        className={getEditorialActionIconClass({
                          role: 'council',
                        })}
                        aria-hidden="true"
                      />
                      <span>Ask</span>
                    </button>
                  }
                />
              ) : (
                <button
                  type="button"
                  onClick={handleAskCouncil}
                  className={`${getEditorialActionButtonClass({
                    role: 'council',
                  })} w-full justify-center`}
                >
                  <MessageSquare
                    className={getEditorialActionIconClass({
                      role: 'council',
                    })}
                    aria-hidden="true"
                  />
                  <span>Ask your Council about this</span>
                </button>
              )}
            </SurfaceCard>

            {/* Explore Related Topic Libraries */}
            {data.relatedLibraries.length > 0 && (
              <SurfaceCard level="elevated" radius="2xl" padding="md" className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6E665B]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Explore Related Libraries</span>
                </div>

                <div className="space-y-2">
                  {data.relatedLibraries.map((lib) => (
                    <button
                      key={lib.libraryId}
                      type="button"
                      onClick={() => {
                        const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
                        navigate(`/app/videos/library/${encodeURIComponent(lib.slug)}${qs}`);
                      }}
                      className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#EFEAE0]/70 border border-[#3D3830]/10 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#3D3830] truncate">
                          {lib.title}
                        </div>
                        <div className="text-[11px] text-[#6E665B] truncate">
                          {lib.chartFactLabel || `${lib.videoCount} videos`}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#8B7355] shrink-0" />
                    </button>
                  ))}
                </div>
              </SurfaceCard>
            )}
          </div>

          {/* Curated Chapters / Timestamps (under player on desktop, below Personal Context on mobile) */}
          {data.video.timestamps.length > 0 && (
            <div className="order-3 lg:col-span-8 lg:col-start-1 lg:row-start-2 min-w-0">
              <SurfaceCard level="elevated" radius="xl" padding="md" className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6E665B]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Key Timestamps</span>
                </div>
                <div className="divide-y divide-[#3D3830]/8">
                  {data.video.timestamps.map((ts, idx) => (
                    <button
                      key={`${ts.start_seconds}-${idx}`}
                      type="button"
                      onClick={() => handleSeekChapter(ts.start_seconds, idx)}
                      className={`w-full flex items-center justify-between gap-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        activeChapterIdx === idx
                          ? 'text-[#3D3830] font-bold'
                          : 'text-[#5C5449] hover:text-[#3D3830] font-medium'
                      }`}
                    >
                      <span className="truncate">{ts.label}</span>
                      <span className="font-mono tabular-nums text-[#8B7355] shrink-0">
                        {formatVideoDuration(ts.start_seconds) || '0:00'}
                      </span>
                    </button>
                  ))}
                </div>
              </SurfaceCard>
            </div>
          )}
        </div>
      )}

      {/* Admin-Only Live Inspection Drawer */}
      {isAllowedAdmin && data?.video && (
        <AdminVideoInspectDrawer
          isOpen={inspectOpen}
          videoId={data.video.id}
          videoTitle={data.video.title}
          profileId={profileId || data.profile?.id || null}
          primaryLibrarySlug={data.relatedLibraries[0]?.slug || null}
          chartFactLabel={data.chartApplicationFacts[0]?.detail || null}
          onClose={() => setInspectOpen(false)}
          onMutated={(summary) => {
            showToast(summary);
            void loadVideoDetail();
          }}
        />
      )}

      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#3D3830] text-[#FAF7F2] px-4 py-2 text-xs font-medium shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  );
};

export default DiscoverVideoWatchPage;
