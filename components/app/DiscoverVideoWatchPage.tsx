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
import AdminVideoInspectDrawer from './discover/AdminVideoInspectDrawer';
import {
  DISCOVER_SAVED_STATE_KEY,
  FRIENDLY_VIDEO_FETCH_ERROR,
  buildAskCouncilVideoPrompt,
  formatVideoDuration,
  safeFetchJson,
  type DiscoverBrowseSavedState,
  type KnowledgeSeekerWatchResponse,
} from './discover/discoverTypes';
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
        <button
          type="button"
          onClick={handleBackToBrowse}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-3.5 py-2 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Videos</span>
        </button>

        {isAllowedAdmin && data?.video && (
          <button
            type="button"
            onClick={() => setInspectOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/10 hover:bg-[#7A3E36]/18 px-3.5 py-2 text-xs font-semibold text-[#7A3E36] transition-colors cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Inspect / Fix Topic</span>
          </button>
        )}
      </div>

      {isPreviewMode && previewLoginPrompt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FDFBF7] border border-[#B8965A]/35 px-4 py-3 text-xs text-[#3D3830] shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 text-[#B8965A] shrink-0" />
            <span>{previewLoginPrompt}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/app/login')}
              className="rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setPreviewLoginPrompt(null)}
              aria-label="Dismiss sign in prompt"
              className="px-2 py-1 text-xs text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="space-y-4 animate-pulse">
          <div className="aspect-video w-full rounded-2xl bg-[#EAE3D7]" />
          <div className="h-6 w-2/3 rounded bg-[#EAE3D7]" />
          <div className="h-4 w-1/3 rounded bg-[#EAE3D7]/70" />
        </div>
      )}

      {errorMsg && !loading && (
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#7A3E36]/20 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#7A3E36]">{errorMsg}</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadVideoDetail()}
              className="rounded-xl border border-[#3D3830]/15 bg-[#F1ECE3] hover:bg-[#EAE3D7] px-5 py-2 text-xs font-semibold text-[#3D3830] cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/videos')}
              className="rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-5 py-2 text-xs font-semibold text-[#FAF7F2] cursor-pointer"
            >
              Return to Videos
            </button>
          </div>
        </div>
      )}

      {!loading && data?.video && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Video Column */}
          <div className="lg:col-span-8 min-w-0 space-y-4">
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

                {/* Action Strip */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleCollection('watch_later')}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      data.video.isWatchLater
                        ? 'bg-[#2D6A4F]/12 border-[#2D6A4F]/30 text-[#2D6A4F]'
                        : 'bg-[#FDFBF7] border-[#3D3830]/12 text-[#3D3830] hover:bg-[#F1ECE3]'
                    }`}
                  >
                    {data.video.isWatchLater ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5 text-[#8B7355]" />
                    )}
                    <span>{data.video.isWatchLater ? 'Saved' : 'Watch Later'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleCollection('favourite')}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      data.video.isFavourite
                        ? 'bg-[#7A3E36]/12 border-[#7A3E36]/30 text-[#7A3E36]'
                        : 'bg-[#FDFBF7] border-[#3D3830]/12 text-[#3D3830] hover:bg-[#F1ECE3]'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        data.video.isFavourite ? 'fill-[#7A3E36] text-[#7A3E36]' : 'text-[#8B7355]'
                      }`}
                    />
                    <span>{data.video.isFavourite ? 'Favourited' : 'Favourite'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-3 py-2 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span>Share</span>
                  </button>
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

            {/* Curated Chapters / Timestamps */}
            {data.video.timestamps.length > 0 && (
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8B8275]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Key Timestamps</span>
                </div>
                <div className="divide-y divide-[#3D3830]/8">
                  {data.video.timestamps.map((ts, idx) => (
                    <button
                      key={`${ts.start_seconds}-${idx}`}
                      type="button"
                      onClick={() => handleSeekChapter(ts.start_seconds, idx)}
                      className={`w-full flex items-center justify-between gap-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        activeChapterIdx === idx
                          ? 'text-[#3D3830] font-semibold'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      <span className="truncate">{ts.label}</span>
                      <span className="font-mono tabular-nums text-[#8B7355] shrink-0">
                        {formatVideoDuration(ts.start_seconds) || '0:00'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Context Column: "How does this apply to your chart?" + Related Libraries */}
          <div className="lg:col-span-4 min-w-0 space-y-5">
            {/* The CosmicCouncil Chart Application Loop */}
            <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-4">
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

              <button
                type="button"
                onClick={handleAskCouncil}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-3 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Ask your Council about this</span>
              </button>
            </section>

            {/* Explore Related Topic Libraries */}
            {data.relatedLibraries.length > 0 && (
              <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8B8275]">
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
                      className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F1ECE3] border border-[#3D3830]/10 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#3D3830] truncate">
                          {lib.title}
                        </div>
                        <div className="text-[11px] text-[#8B8275] truncate">
                          {lib.chartFactLabel || `${lib.videoCount} videos`}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#8B7355] shrink-0" />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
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
