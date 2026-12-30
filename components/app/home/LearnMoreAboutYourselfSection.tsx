import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Loader2,
  MessageSquare,
  Play,
  Shuffle,
  X,
} from 'lucide-react';
import type {
  KnowledgeDiscoverPlanetProfile,
  KnowledgeSeekerFeedResponse,
  KnowledgeSeekerLibraryDetailResponse,
  KnowledgeSeekerProfileSummary,
  KnowledgeSeekerTopicChip,
} from '../discover/discoverTypes';
import {
  WhatItMeansBlock,
  getEditorialActionButtonClass,
  getEditorialActionIconClass,
  useSubjectInterpretationsBatch,
} from '../WhatItMeansBlock';
import {
  formatWhatItMeansCostLabel,
  makeSubjectLookupKey,
} from '../../../lib/subjectInterpretationKey';
import { resolveDiscoverSubjectMatch } from '../../../lib/discoverSubjectMatch';
import {
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
} from '../previewFixtures';
import { ObsidianBrassTextPlate } from '../lifePortrait/ExplorationPainterlyCard';
import { HOME_BUTTON_STYLES, HomeSectionHeading } from './HomeVisualPrimitives';
import {
  buildStratifiedTopicDeck,
  formatTopicPersonalTitle,
  getTopicCategorySubtitle,
  resolveTopicArtworkUrl,
} from './homeTopicArtwork';

export interface LearnMoreAboutYourselfSectionProps {
  profileId?: string | null;
  profileLabel?: string | null;
  savedProfilesCount?: number;
  profilesLoading?: boolean;
  isPreviewMode: boolean;
  getAccessToken?: () => Promise<string | null>;
}

const SESSION_SEED_FALLBACK = 'home_v1';

function makeSeed(base = SESSION_SEED_FALLBACK): string {
  return `${base}_${Math.floor(Math.random() * 1_000_000).toString(36)}`;
}

function formatDuration(sec?: number | null): string | null {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec <= 0) return null;
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function extractTopicsFromFeed(feed: KnowledgeSeekerFeedResponse | null): KnowledgeSeekerTopicChip[] {
  if (!feed) return [];
  const merged: KnowledgeSeekerTopicChip[] = [];
  const seen = new Set<string>();
  const push = (t: KnowledgeSeekerTopicChip) => {
    if (!t?.slug || seen.has(t.slug)) return;
    seen.add(t.slug);
    merged.push(t);
  };

  if (Array.isArray(feed.topics)) {
    for (const t of feed.topics) push(t);
  }
  if (Array.isArray(feed.topicCards)) {
    for (const card of feed.topicCards) {
      push({
        slug: card.slug,
        title: card.title,
        shortTitle: card.shortTitle,
        beginnerCue: card.beginnerCue,
        subtitle: card.subtitle,
        category: card.category,
        browseCategories: card.browseCategories,
        lifeAreas: card.lifeAreas,
        tier: card.tier,
        chartFactLabel: card.chartFactLabel,
        videoCount: card.videoCount,
        themeGroup: card.themeGroup,
        coverAccent: card.coverAccent,
      });
    }
  }
  if (Array.isArray(feed.librarySections)) {
    for (const sec of feed.librarySections) {
      push({
        slug: sec.slug,
        title: sec.title,
        subtitle: sec.subtitle,
        category: sec.category,
        browseCategories: sec.browseCategories,
        lifeAreas: sec.lifeAreas,
        tier: sec.tier,
        chartFactLabel: sec.chartFactLabel,
        videoCount: sec.totalVideos,
        themeGroup: sec.themeGroup,
        coverAccent: sec.coverAccent,
      });
    }
  }

  return merged;
}

export const LearnMoreAboutYourselfSection: React.FC<LearnMoreAboutYourselfSectionProps> = ({
  profileId,
  savedProfilesCount = 0,
  profilesLoading = false,
  isPreviewMode,
  getAccessToken,
}) => {
  const navigate = useNavigate();
  const [shuffleSeed, setShuffleSeed] = useState<string>(() => makeSeed('home_load'));
  const [deckOffset, setDeckOffset] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [feedProfile, setFeedProfile] = useState<KnowledgeSeekerProfileSummary | null>(null);
  const [planetProfiles, setPlanetProfiles] = useState<KnowledgeDiscoverPlanetProfile[]>([]);
  const [feedTopics, setFeedTopics] = useState<KnowledgeSeekerTopicChip[]>([]);
  const [loading, setLoading] = useState<boolean>(!isPreviewMode);
  const [error, setError] = useState<string | null>(null);

  const [selectedTopic, setSelectedTopic] = useState<KnowledgeSeekerTopicChip | null>(null);
  const [topicDetail, setTopicDetail] = useState<KnowledgeSeekerLibraryDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [collectionOverrides, setCollectionOverrides] = useState<
    Record<string, { isWatchLater?: boolean; isFavourite?: boolean }>
  >({});

  const detailReqSeqRef = useRef(0);
  const detailAbortRef = useRef<AbortController | null>(null);
  const detailCacheRef = useRef<Map<string, KnowledgeSeekerLibraryDetailResponse>>(new Map());
  const rowRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateRowScrollEdges = useCallback(() => {
    const el = rowRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const handleScrollRow = useCallback((direction: 'prev' | 'next') => {
    const el = rowRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'next' ? distance : -distance,
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    detailAbortRef.current?.abort();
    detailAbortRef.current = null;
    setFeedProfile(null);
    setPlanetProfiles([]);
    setFeedTopics([]);
    setSelectedTopic(null);
    setTopicDetail(null);
    setDetailError(null);
    setLoadingDetail(false);
    setPlayingVideoId(null);
    detailCacheRef.current.clear();
    detailReqSeqRef.current += 1;
    setDeckOffset(0);
  }, [isPreviewMode, profileId]);

  useEffect(() => {
    if (!selectedTopic) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="menu"], [role="listbox"], [role="dialog"]')) return;
      detailAbortRef.current?.abort();
      detailAbortRef.current = null;
      setSelectedTopic(null);
      setTopicDetail(null);
      setDetailError(null);
      setPlayingVideoId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTopic]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadTopics = async () => {
      if (isPreviewMode) {
        const feed = buildPreviewDiscoverFeed({
          lens: 'my_chart',
          activeCategory: 'all',
          activeTopicSlug: null,
          viewMode: 'library',
          searchQuery: '',
          seed: shuffleSeed,
        });
        if (cancelled) return;
        setFeedProfile(feed.profile || null);
        setPlanetProfiles(Array.isArray(feed.planetProfiles) ? feed.planetProfiles : []);
        setFeedTopics(extractTopicsFromFeed(feed));
        setLoading(false);
        setError(null);
        return;
      }

      if (profilesLoading) {
        setLoading(true);
        setError(null);
        return;
      }

      if (!profileId || !getAccessToken) {
        setFeedProfile(null);
        setPlanetProfiles([]);
        setFeedTopics([]);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;

        const params = new URLSearchParams({
          profileId,
          lens: 'my_chart',
          category: 'all',
          includeAllMatched: 'true',
          includeContext: '0',
          viewMode: 'library',
          seed: shuffleSeed,
          page: '1',
          limit: '48',
        });

        const res = await fetch(`/api/knowledge/feed?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (cancelled) return;

        if (!res.ok) {
          setError('Unable to load chart-matched topics right now.');
          return;
        }

        const feedJson = (await res.json().catch(() => null)) as KnowledgeSeekerFeedResponse | null;
        if (cancelled || !feedJson) {
          if (!cancelled) setError('Unable to load chart-matched topics right now.');
          return;
        }

        setFeedProfile(feedJson.profile || null);
        if (Array.isArray(feedJson.planetProfiles)) {
          setPlanetProfiles(feedJson.planetProfiles);
        }
        setFeedTopics(extractTopicsFromFeed(feedJson));
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        setError('Unable to load chart-matched topics right now.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadTopics();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [getAccessToken, isPreviewMode, profileId, profilesLoading, reloadNonce, shuffleSeed]);

  const fullTopicDeck = useMemo(
    () => buildStratifiedTopicDeck(feedTopics, shuffleSeed),
    [feedTopics, shuffleSeed]
  );

  const WINDOW_SIZE = 20;
  const curatedTopics = useMemo(() => {
    if (fullTopicDeck.length <= WINDOW_SIZE) return fullTopicDeck;
    const out: KnowledgeSeekerTopicChip[] = [];
    for (let i = 0; i < WINDOW_SIZE; i++) {
      out.push(fullTopicDeck[(deckOffset + i) % fullTopicDeck.length]);
    }
    return out;
  }, [deckOffset, fullTopicDeck]);

  const handleShuffle = useCallback(() => {
    if (fullTopicDeck.length <= WINDOW_SIZE) {
      setDeckOffset(0);
      setShuffleSeed(makeSeed('home_shuffle'));
      if (rowRef.current) rowRef.current.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    const nextOffset = deckOffset + WINDOW_SIZE;
    if (nextOffset >= fullTopicDeck.length) {
      setDeckOffset(0);
      setShuffleSeed(makeSeed('home_shuffle'));
    } else {
      setDeckOffset(nextOffset);
    }
    if (rowRef.current) rowRef.current.scrollTo({ left: 0, behavior: 'smooth' });
  }, [deckOffset, fullTopicDeck.length]);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const frame = requestAnimationFrame(updateRowScrollEdges);
    const onResize = () => updateRowScrollEdges();
    window.addEventListener('resize', onResize);
    el.addEventListener('scroll', updateRowScrollEdges, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('scroll', updateRowScrollEdges);
    };
  }, [curatedTopics.length, shuffleSeed, deckOffset, updateRowScrollEdges]);

  const openTopicDetail = useCallback(
    async (topic: KnowledgeSeekerTopicChip) => {
      if (selectedTopic?.slug === topic.slug) {
        detailAbortRef.current?.abort();
        detailAbortRef.current = null;
        setSelectedTopic(null);
        setTopicDetail(null);
        setDetailError(null);
        setPlayingVideoId(null);
        return;
      }

      detailAbortRef.current?.abort();
      const controller = new AbortController();
      detailAbortRef.current = controller;

      setSelectedTopic(topic);
      setDetailError(null);
      setPlayingVideoId(null);

      const cacheKey = `${profileId || 'preview'}|${topic.slug}`;
      const cached = detailCacheRef.current.get(cacheKey);
      if (cached) {
        setTopicDetail(cached);
        setLoadingDetail(false);
        return;
      }

      const seq = ++detailReqSeqRef.current;
      setLoadingDetail(true);
      setTopicDetail(null);

      try {
        if (isPreviewMode) {
          const detail = buildPreviewDiscoverLibraryDetail(topic.slug, 'my_chart');
          if (seq !== detailReqSeqRef.current) return;
          if (!detail) {
            setDetailError('This topic preview is not available offline.');
            return;
          }
          detailCacheRef.current.set(cacheKey, detail);
          setTopicDetail(detail);
          return;
        }

        if (!profileId || !getAccessToken) {
          setDetailError('Select a birth chart to inspect this topic.');
          return;
        }
        const token = await getAccessToken();
        if (!token || seq !== detailReqSeqRef.current) return;
        const res = await fetch(
          `/api/knowledge/library/${encodeURIComponent(topic.slug)}?profileId=${encodeURIComponent(
            profileId
          )}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }
        );
        if (seq !== detailReqSeqRef.current) return;
        if (!res.ok) {
          setDetailError('Unable to load topic details right now.');
          return;
        }
        const json = (await res.json()) as KnowledgeSeekerLibraryDetailResponse;
        detailCacheRef.current.set(cacheKey, json);
        setTopicDetail(json);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || seq !== detailReqSeqRef.current) {
          return;
        }
        setDetailError('Unable to load topic details right now.');
      } finally {
        if (seq === detailReqSeqRef.current) {
          setLoadingDetail(false);
        }
      }
    },
    [getAccessToken, isPreviewMode, profileId, selectedTopic?.slug]
  );

  const effectivePlanetProfiles = useMemo(
    () =>
      Array.isArray(topicDetail?.planetProfiles) && topicDetail.planetProfiles.length > 0
        ? topicDetail.planetProfiles
        : planetProfiles,
    [planetProfiles, topicDetail?.planetProfiles]
  );

  const selectedTopicMatch = useMemo(() => {
    if (!selectedTopic || !feedProfile) return null;
    return resolveDiscoverSubjectMatch({
      topic: {
        slug: selectedTopic.slug,
        title: selectedTopic.title,
        subtitle: selectedTopic.subtitle,
        category: selectedTopic.category,
        chartFactLabel: selectedTopic.chartFactLabel,
      },
      activeProfile: {
        id: feedProfile.id,
        ascendantSign: feedProfile.ascendantSign,
        d9AscendantSign: feedProfile.d9AscendantSign,
        moonSign: feedProfile.moonSign,
      },
      planetProfiles: effectivePlanetProfiles,
    });
  }, [effectivePlanetProfiles, feedProfile, selectedTopic]);

  const batchKeys = useMemo(() => {
    if (!selectedTopicMatch || !selectedTopicMatch.matched) return [];
    return [
      {
        canonicalSubjectKey: selectedTopicMatch.canonicalSubjectKey,
        scope: 'natal' as const,
        temporalIntervalKey: 'natal',
      },
    ];
  }, [selectedTopicMatch]);

  const batchState = useSubjectInterpretationsBatch({
    profileId: profileId || undefined,
    keys: batchKeys,
    enabled: Boolean(!isPreviewMode && profileId && batchKeys.length > 0),
  });

  const topicCostLabel = formatWhatItMeansCostLabel({
    policy: batchState.policy,
    isPreviewMode,
  });
  const selectedTopicLookupKey = selectedTopicMatch?.matched
    ? makeSubjectLookupKey({
        canonicalSubjectKey: selectedTopicMatch.canonicalSubjectKey,
        scope: 'natal',
        temporalIntervalKey: 'natal',
      })
    : null;

  const handleAskCouncil = useCallback(
    (prompt: string) => {
      const qs = new URLSearchParams();
      if (profileId) qs.set('profileId', profileId);
      qs.set('prompt', prompt);
      qs.set('pillar', 'council');
      qs.set('new', '1');
      navigate(`/app/chat?${qs.toString()}`);
    },
    [navigate, profileId]
  );

  const handleToggleCollection = useCallback(
    async (
      videoId: string,
      collectionType: 'watch_later' | 'favourite',
      currentlyActive: boolean
    ) => {
      // Optimistically reflect toggle across player & video cards
      setCollectionOverrides((prev) => ({
        ...prev,
        [videoId]: {
          ...prev[videoId],
          ...(collectionType === 'watch_later'
            ? { isWatchLater: !currentlyActive }
            : { isFavourite: !currentlyActive }),
        },
      }));

      if (isPreviewMode || !getAccessToken) return;
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = currentlyActive
          ? await fetch(
              `/api/knowledge/collections/${encodeURIComponent(videoId)}/${collectionType}`,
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
              body: JSON.stringify({ videoId, collectionType }),
            });
        if (!res.ok) {
          throw new Error('Collection update failed');
        }
      } catch {
        // Revert optimistic update on failure
        setCollectionOverrides((prev) => ({
          ...prev,
          [videoId]: {
            ...prev[videoId],
            ...(collectionType === 'watch_later'
              ? { isWatchLater: currentlyActive }
              : { isFavourite: currentlyActive }),
          },
        }));
      }
    },
    [getAccessToken, isPreviewMode]
  );

  const matchedVideos = topicDetail?.library?.videos || [];
  const resolveVideoFlags = useCallback(
    (video: (typeof matchedVideos)[number]) => {
      const ov = collectionOverrides[video.id];
      return {
        isWatchLater:
          ov?.isWatchLater !== undefined ? ov.isWatchLater : Boolean(video.isWatchLater),
        isFavourite:
          ov?.isFavourite !== undefined ? ov.isFavourite : Boolean(video.isFavourite),
      };
    },
    [collectionOverrides]
  );
  const isBusy = !isPreviewMode && (profilesLoading || loading);
  const missingCompiledChart =
    Boolean(profileId) &&
    Boolean(feedProfile) &&
    !feedProfile?.ascendantSign &&
    !feedProfile?.moonSign &&
    curatedTopics.length === 0;

  return (
    <section aria-label="Learn about your placements" className="space-y-2.5">
      <HomeSectionHeading
        title="Learn about your placements"
        actionLabel="Explore all"
        actionTo="/app/videos?lens=my_chart&category=all"
        rightSlot={
          fullTopicDeck.length > 1 ? (
            <button
              type="button"
              onClick={handleShuffle}
              aria-label="Shuffle chart-matched topics"
              className="h-8 sm:h-7 min-w-[32px] -my-1 sm:my-0 px-2 sm:px-2.5 inline-flex items-center justify-center gap-1 rounded-full text-[11px] sm:text-[11.5px] font-semibold text-[#6A5736] hover:text-[#2D2923] hover:bg-[#EFEAE0]/80 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
            >
              <Shuffle className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#8B7355]" aria-hidden="true" />
              <span className="hidden sm:inline">Shuffle</span>
            </button>
          ) : null
        }
      />

      {isBusy ? (
        <div className="flex flex-nowrap gap-2 sm:gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="shrink-0 w-[144px] sm:w-[168px] md:w-[190px] aspect-[4/3] rounded-2xl bg-[#EAE3D7] animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-[12.5px] text-[#5C5449]">{error}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[11.5px]`}
            >
              Retry
            </button>
            <Link
              to="/app/videos?lens=my_chart&category=all"
              className="h-8 inline-flex items-center gap-1 text-[11.5px] sm:text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1"
            >
              <span>Open Discover</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : !isPreviewMode && savedProfilesCount === 0 && !profileId ? (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-[12.5px] text-[#5C5449]">
            Add a birth chart profile to see placements and study topics matched directly to your sky.
          </p>
          <Link
            to="/app/profiles?new=1"
            className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3.5 text-[11.5px] sm:text-[12px] shrink-0 self-start sm:self-center`}
          >
            <span>Add Birth Profile</span>
            <ArrowRight className="h-3 w-3 text-[#D2B478]" aria-hidden="true" />
          </Link>
        </div>
      ) : !isPreviewMode && savedProfilesCount > 0 && !profileId ? (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-[12.5px] text-[#5C5449]">
            Choose one of your saved birth charts to load matching discovery topics.
          </p>
          <Link
            to="/app/profiles"
            className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3.5 text-[11.5px] sm:text-[12px] shrink-0 self-start sm:self-center`}
          >
            <span>Select Birth Chart</span>
            <ArrowRight className="h-3 w-3 text-[#D2B478]" aria-hidden="true" />
          </Link>
        </div>
      ) : missingCompiledChart ? (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-[12.5px] text-[#5C5449]">
            Your birth chart details are still preparing for topic matching. Check back shortly or browse Discover Yourself.
          </p>
          <Link
            to="/app/videos?lens=my_chart&category=all"
            className="h-8 inline-flex items-center gap-1 text-[11.5px] sm:text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1"
          >
            <span>Open Discover</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      ) : curatedTopics.length === 0 ? (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-[12.5px] text-[#5C5449]">
            No chart-matched topics are ready right now. Browse the full Discover library anytime.
          </p>
          <Link
            to="/app/videos?lens=my_chart&category=all"
            className="h-8 inline-flex items-center gap-1 text-[11.5px] sm:text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1"
          >
            <span>Open Discover</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="relative group/placements-row">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => handleScrollRow('prev')}
              aria-label="Previous placements"
              className="hidden md:inline-flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full border border-[#CBB894]/35 bg-[#12161C]/88 backdrop-blur-md text-[#F2ECE0] shadow-[0_8px_22px_-6px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(244,236,220,0.12)] hover:bg-[#1C212A]/95 hover:border-[#DFC7A0]/65 hover:text-[#FAF7F2] hover:scale-105 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2]" aria-hidden="true" />
            </button>
          )}

          <div
            ref={rowRef}
            className="flex flex-nowrap gap-2 sm:gap-2.5 overflow-x-auto overscroll-x-contain pb-1 pt-0.5 snap-x no-scrollbar scroll-smooth"
          >
            {curatedTopics.map((topic) => {
              const isSelected = selectedTopic?.slug === topic.slug;
              const titleText = formatTopicPersonalTitle(topic);
              return (
                <button
                  key={topic.slug}
                  type="button"
                  onClick={() => void openTopicDetail(topic)}
                  aria-expanded={isSelected}
                  aria-controls={isSelected ? 'home-topic-preview-panel' : undefined}
                  aria-label={titleText}
                  className={`group snap-start shrink-0 relative block aspect-[4/3] w-[144px] sm:w-[168px] md:w-[190px] overflow-hidden rounded-2xl border bg-[#0E1114] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-16px_rgba(21,25,30,0.44)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980] min-w-0 ${
                    isSelected
                      ? 'ring-2 ring-[#B8A680] border-[#B8A680]'
                      : 'border-[#3D3830]/14 hover:border-[#BFA980]/55'
                  }`}
                >
                  <ObsidianBrassTextPlate
                    label={titleText}
                    fontClassName="font-sans"
                    allowWrap
                    showPlayHint
                  />
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <button
              type="button"
              onClick={() => handleScrollRow('next')}
              aria-label="Next placements"
              className="hidden md:inline-flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full border border-[#CBB894]/35 bg-[#12161C]/88 backdrop-blur-md text-[#F2ECE0] shadow-[0_8px_22px_-6px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(244,236,220,0.12)] hover:bg-[#1C212A]/95 hover:border-[#DFC7A0]/65 hover:text-[#FAF7F2] hover:scale-105 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
            >
              <ChevronRight className="h-4 w-4 stroke-[2]" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {selectedTopic && (
        <div
          id="home-topic-preview-panel"
          role="region"
          aria-label={`Topic preview: ${formatTopicPersonalTitle(selectedTopic)}`}
          className="rounded-2xl sm:rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] shadow-[0_12px_28px_-20px_rgba(21,25,30,0.24)] overflow-hidden"
        >
          {/* Compact header: Open topic matches Open Chat button identically */}
          <div className="flex flex-nowrap items-start justify-between gap-2 border-b border-[#3D3830]/10 bg-gradient-to-b from-[#F8F4EC] to-[#F1ECE2] px-3 py-2.5 sm:px-4 sm:py-3">
            <div className="min-w-0 flex-1 pr-1">
              <p className="text-[10.5px] sm:text-[11px] font-medium text-[#6B6256] truncate">
                {getTopicCategorySubtitle(selectedTopic)}
              </p>
              <h3 className="font-sans text-[14.5px] sm:text-[17px] font-bold tracking-[-0.02em] text-[#2D2923] leading-snug line-clamp-2">
                {formatTopicPersonalTitle(selectedTopic)}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
              <Link
                to={`/app/videos/library/${encodeURIComponent(selectedTopic.slug)}`}
                className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3 text-[11.5px] sm:text-[12px]`}
              >
                <span>Open topic</span>
                <ArrowRight className="h-3 w-3 text-[#CCBB98]" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  detailAbortRef.current?.abort();
                  detailAbortRef.current = null;
                  setSelectedTopic(null);
                  setTopicDetail(null);
                  setDetailError(null);
                  setPlayingVideoId(null);
                }}
                aria-label="Close topic preview"
                className={HOME_BUTTON_STYLES.iconCircle}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3 sm:p-4 space-y-3">
            {/* Inline playable video + compact topic video list */}
            {loadingDetail ? (
              <div className="flex items-center gap-2 text-[12.5px] text-[#5C5449] py-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" aria-hidden="true" />
                <span>Loading guided videos…</span>
              </div>
            ) : detailError ? (
              <p className="text-[12.5px] text-[#7A3E36]">{detailError}</p>
            ) : matchedVideos.length > 0 ? (
              <div className="space-y-3.5">
                {(() => {
                  const activeVideo = matchedVideos.find((v) => v.id === playingVideoId) || null;
                  if (!activeVideo?.youtubeVideoId) return null;
                  const activeFlags = resolveVideoFlags(activeVideo);
                  const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
                    activeVideo.youtubeVideoId
                  )}?rel=0&modestbranding=1&autoplay=1&enablejsapi=1`;
                  return (
                    <div className="rounded-2xl border border-[#3D3830]/16 bg-[#0E1114] overflow-hidden shadow-[0_12px_28px_-16px_rgba(14,17,20,0.55)]">
                      <div className="flex flex-nowrap items-center justify-between gap-2 px-3 py-2 border-b border-white/10 bg-[#15191E]">
                        <p className="min-w-0 flex-1 text-[12px] sm:text-[12.5px] font-semibold text-[#FAF7F2] truncate">
                          {activeVideo.title}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleCollection(
                                activeVideo.id,
                                'watch_later',
                                activeFlags.isWatchLater
                              )
                            }
                            aria-label={
                              activeFlags.isWatchLater
                                ? 'Remove from Watch Later'
                                : 'Save to Watch Later'
                            }
                            aria-pressed={activeFlags.isWatchLater}
                            title={activeFlags.isWatchLater ? 'Saved to Watch Later' : 'Watch Later'}
                            className={`h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
                              activeFlags.isWatchLater
                                ? 'bg-[#2D6A4F]/90 text-white'
                                : 'bg-white/10 text-[#FAF7F2] hover:bg-white/20'
                            }`}
                          >
                            {activeFlags.isWatchLater ? (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleCollection(
                                activeVideo.id,
                                'favourite',
                                activeFlags.isFavourite
                              )
                            }
                            aria-label={
                              activeFlags.isFavourite
                                ? 'Remove from Favourites'
                                : 'Add to Favourites'
                            }
                            aria-pressed={activeFlags.isFavourite}
                            title={activeFlags.isFavourite ? 'Favourited' : 'Favourite'}
                            className={`h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
                              activeFlags.isFavourite
                                ? 'bg-[#7A3E36]/92 text-white'
                                : 'bg-white/10 text-[#FAF7F2] hover:bg-white/20'
                            }`}
                          >
                            <Heart
                              className={`h-3.5 w-3.5 ${activeFlags.isFavourite ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                          <Link
                            to={`/app/videos/watch/${encodeURIComponent(activeVideo.id)}`}
                            className="cc-smoked-glass-btn inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-semibold whitespace-nowrap"
                          >
                            <span className="hidden sm:inline">Full view</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPlayingVideoId(null)}
                            aria-label="Close video player"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#D8D1C5] hover:text-[#FAF7F2] hover:bg-white/15 transition-colors cursor-pointer"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <div className="relative aspect-video w-full bg-[#0E1114]">
                        <iframe
                          key={activeVideo.id}
                          src={embedSrc}
                          title={activeVideo.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                          className="h-full w-full border-0"
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* Large real 16:9 YouTube thumbnail video cards matching DiscoverVideosPage */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
                  {matchedVideos.slice(0, 6).map((video) => {
                    const durationLabel = formatDuration(video.durationSec);
                    const isPlaying = playingVideoId === video.id;
                    const canPlayInline = Boolean(video.youtubeVideoId);
                    const flags = resolveVideoFlags(video);
                    const thumbSrc =
                      video.thumbnailUrl ||
                      (video.youtubeVideoId
                        ? `https://i.ytimg.com/vi/${encodeURIComponent(video.youtubeVideoId)}/hqdefault.jpg`
                        : resolveTopicArtworkUrl(selectedTopic));

                    const thumbBlock = (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#15191E] ring-1 ring-[#3D3830]/12">
                        {canPlayInline ? (
                          <button
                            type="button"
                            onClick={() => setPlayingVideoId(isPlaying ? null : video.id)}
                            aria-pressed={isPlaying}
                            aria-label={isPlaying ? `Pause ${video.title}` : `Play ${video.title}`}
                            className="group relative block h-full w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
                          >
                            <img
                              src={thumbSrc}
                              alt={video.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                            />
                            <div className="absolute inset-0 bg-[#15191E]/22 group-hover:bg-[#15191E]/32 transition-colors flex items-center justify-center">
                              <span className="h-10 w-10 rounded-full bg-[#15191E]/75 backdrop-blur-xs border border-white/25 flex items-center justify-center text-[#FAF7F2] shadow-md group-hover:scale-105 transition-transform">
                                <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />
                              </span>
                            </div>
                          </button>
                        ) : (
                          <Link
                            to={`/app/videos/watch/${encodeURIComponent(video.id)}`}
                            className="group relative block h-full w-full"
                          >
                            <img
                              src={thumbSrc}
                              alt={video.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </Link>
                        )}

                        {/* Exact Watch Later & Favourite corner quick-toggles from DiscoverVideosPage */}
                        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleCollection(video.id, 'watch_later', flags.isWatchLater);
                            }}
                            aria-label={
                              flags.isWatchLater ? 'Remove from Watch Later' : 'Save to Watch Later'
                            }
                            aria-pressed={flags.isWatchLater}
                            title={flags.isWatchLater ? 'Saved to Watch Later' : 'Watch Later'}
                            className={`h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
                              flags.isWatchLater
                                ? 'bg-[#2D6A4F]/90 text-white'
                                : 'bg-[#1F2229]/70 text-[#FAF7F2] hover:bg-[#1F2229]/90'
                            }`}
                          >
                            {flags.isWatchLater ? (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleCollection(video.id, 'favourite', flags.isFavourite);
                            }}
                            aria-label={
                              flags.isFavourite ? 'Remove from Favourites' : 'Add to Favourites'
                            }
                            aria-pressed={flags.isFavourite}
                            title={flags.isFavourite ? 'Favourited' : 'Favourite'}
                            className={`h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
                              flags.isFavourite
                                ? 'bg-[#7A3E36]/92 text-white'
                                : 'bg-[#1F2229]/70 text-[#FAF7F2] hover:bg-[#1F2229]/90'
                            }`}
                          >
                            <Heart
                              className={`h-3.5 w-3.5 ${flags.isFavourite ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {durationLabel && (
                          <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-[#1F2229]/85 px-1.5 py-0.5 text-[10.5px] font-mono tabular-nums text-[#FAF7F2]">
                            {durationLabel}
                          </span>
                        )}
                      </div>
                    );

                    return (
                      <article
                        key={video.id}
                        className={`flex flex-col gap-2 rounded-2xl p-2 transition-all border min-w-0 ${
                          isPlaying
                            ? 'border-[#B8A680] bg-[#F4EFE6]'
                            : 'border-[#3D3830]/10 bg-[#FAF7F2]/60 hover:border-[#BFA980]/50'
                        }`}
                      >
                        {thumbBlock}
                        <div className="px-0.5 space-y-0.5 min-w-0">
                          {canPlayInline ? (
                            <button
                              type="button"
                              onClick={() => setPlayingVideoId(isPlaying ? null : video.id)}
                              className="text-left text-[12.5px] sm:text-[13px] font-semibold text-[#2D2923] leading-snug line-clamp-2 hover:text-[#111418] cursor-pointer"
                            >
                              {video.title}
                            </button>
                          ) : (
                            <Link
                              to={`/app/videos/watch/${encodeURIComponent(video.id)}`}
                              className="block text-[12.5px] sm:text-[13px] font-semibold text-[#2D2923] leading-snug line-clamp-2 hover:text-[#111418]"
                            >
                              {video.title}
                            </Link>
                          )}
                          <p className="text-[11px] text-[#6E665B] truncate">
                            {isPlaying ? 'Playing above' : video.primaryLibraryTitle || 'Curated teaching'}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-[12.5px] text-[#5C5449]">
                No linked videos are ready for this topic yet.
              </p>
            )}

            {/* Slim editorial action bar at the bottom of the drawer */}
            <div className="pt-3 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-end gap-1.5">
              {(() => {
                const topicTitle = formatTopicPersonalTitle(selectedTopic);
                const askPrompt = selectedTopic.chartFactLabel
                  ? `Explain what "${topicTitle}" (${selectedTopic.chartFactLabel}) means in my Vedic birth chart, how it interacts with the rest of my chart, and key practical takeaways.`
                  : `Explain what "${topicTitle}" means in my Vedic birth chart and how it interacts with the rest of my chart.`;
                const askBtn = (
                  <button
                    type="button"
                    onClick={() => handleAskCouncil(askPrompt)}
                    className={getEditorialActionButtonClass({ role: 'council', compact: true })}
                  >
                    <MessageSquare
                      className={getEditorialActionIconClass({ role: 'council' })}
                      aria-hidden="true"
                    />
                    <span>Ask Council</span>
                  </button>
                );

                if (selectedTopicMatch?.matched && batchState.isVisible) {
                  return (
                    <WhatItMeansBlock
                      profileId={profileId || undefined}
                      chartVersion={batchState.chartVersion}
                      conventionsHash={batchState.conventionsHash}
                      canonicalSubjectKey={selectedTopicMatch.canonicalSubjectKey}
                      subjectLabel={selectedTopicMatch.subjectLabel}
                      subjectSummary={selectedTopicMatch.subjectSummary}
                      scope="natal"
                      temporalIntervalKey="natal"
                      themeVariant="learning"
                      compact
                      presentation="sheet"
                      showTeaser={false}
                      onAskCouncil={() => handleAskCouncil(askPrompt)}
                      askCouncilLabel="Ask Council"
                      creditCostLabel={topicCostLabel}
                      creditCost={batchState.policy?.creditCost ?? null}
                      isAdminTestRun={Boolean(batchState.policy?.isAdminTestRun)}
                      isPreviewMode={isPreviewMode}
                      initialStatus={
                        selectedTopicLookupKey
                          ? batchState.itemsByKey[selectedTopicLookupKey] || null
                          : null
                      }
                      onStatusChange={batchState.onStatusChange}
                      actionsClassName="flex flex-wrap items-center justify-end gap-1.5 min-w-0"
                      trailingAction={askBtn}
                    />
                  );
                }
                return askBtn;
              })()}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default LearnMoreAboutYourselfSection;
