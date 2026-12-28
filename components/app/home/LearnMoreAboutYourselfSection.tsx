import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Play, Shuffle, X } from 'lucide-react';
import type {
  KnowledgeDiscoverPlanetName,
  KnowledgeSeekerContextResponse,
  KnowledgeSeekerFeedResponse,
  KnowledgeSeekerLibraryDetailResponse,
  KnowledgeSeekerTopicChip,
} from '../discover/discoverTypes';
import PlanetSnapshotCard from '../discover/PlanetSnapshotCard';
import {
  WhatItMeansBlock,
  useSubjectInterpretationsBatch,
  type WhatItMeansContextValue,
} from '../WhatItMeansBlock';
import { resolveDiscoverSubjectMatch } from '../../../lib/discoverSubjectMatch';
import {
  buildPreviewDiscoverContext,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
} from '../previewFixtures';
import { HomeOverlayTile, HomeSectionHeading } from './HomeVisualPrimitives';
import {
  detectTopicPlanet,
  formatTopicPersonalTitle,
  getTopicCategorySubtitle,
  resolveTopicArtworkUrl,
  selectCuratedTopics,
} from './homeTopicArtwork';

export interface LearnMoreAboutYourselfSectionProps {
  profileId?: string | null;
  profileLabel?: string | null;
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

export const LearnMoreAboutYourselfSection: React.FC<LearnMoreAboutYourselfSectionProps> = ({
  profileId,
  profileLabel,
  isPreviewMode,
  getAccessToken,
}) => {
  const navigate = useNavigate();
  const [shuffleSeed, setShuffleSeed] = useState<string>(() => SESSION_SEED_FALLBACK);
  const [contextData, setContextData] = useState<KnowledgeSeekerContextResponse | null>(() =>
    isPreviewMode ? buildPreviewDiscoverContext() : null
  );
  const [feedTopics, setFeedTopics] = useState<KnowledgeSeekerTopicChip[]>([]);
  const [loading, setLoading] = useState<boolean>(!isPreviewMode);
  const [error, setError] = useState<string | null>(null);

  const [selectedTopic, setSelectedTopic] = useState<KnowledgeSeekerTopicChip | null>(null);
  const [topicDetail, setTopicDetail] = useState<KnowledgeSeekerLibraryDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const detailReqSeqRef = useRef(0);
  const detailCacheRef = useRef<Map<string, KnowledgeSeekerLibraryDetailResponse>>(new Map());

  useEffect(() => {
    setSelectedTopic(null);
    setTopicDetail(null);
    setDetailError(null);
    setLoadingDetail(false);
    detailCacheRef.current.clear();
    detailReqSeqRef.current += 1;
  }, [profileId]);

  useEffect(() => {
    let cancelled = false;

    const loadTopics = async () => {
      if (isPreviewMode) {
        const ctx = buildPreviewDiscoverContext();
        const feed = buildPreviewDiscoverFeed({
          lens: 'my_chart',
          activeCategory: 'all',
          activeTopicSlug: null,
          viewMode: 'library',
          searchQuery: '',
          seed: shuffleSeed,
        });
        if (cancelled) return;
        setContextData(ctx);
        const collected: KnowledgeSeekerTopicChip[] = [];
        for (const lib of feed.libraryItems || []) {
          collected.push({
            slug: lib.slug,
            title: lib.title,
            shortLabel: lib.title,
            category: lib.category,
            videoCount: lib.matchedVideoCount,
            matchedFactLabel: lib.matchedChartFactLabel || lib.subtitle || undefined,
          });
        }
        setFeedTopics(collected);
        setLoading(false);
        setError(null);
        return;
      }

      if (!profileId || !getAccessToken) {
        setContextData(null);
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
        const headers = { Authorization: `Bearer ${token}` };

        const [ctxRes, feedRes] = await Promise.all([
          fetch(`/api/knowledge/context?profileId=${encodeURIComponent(profileId)}`, { headers }),
          fetch(
            `/api/knowledge/feed?profileId=${encodeURIComponent(
              profileId
            )}&lens=my_chart&category=all&includeAllMatched=true&includeContext=0&viewMode=library&seed=${encodeURIComponent(
              shuffleSeed
            )}&page=1&limit=24`,
            { headers }
          ),
        ]);

        if (cancelled) return;

        if (!ctxRes.ok && !feedRes.ok) {
          setError('Unable to load chart-matched topics right now.');
          return;
        }

        const ctxJson = ctxRes.ok
          ? ((await ctxRes.json().catch(() => null)) as KnowledgeSeekerContextResponse | null)
          : null;
        const feedJson = feedRes.ok
          ? ((await feedRes.json().catch(() => null)) as KnowledgeSeekerFeedResponse | null)
          : null;

        if (cancelled) return;
        setContextData(ctxJson);

        const nextTopics: KnowledgeSeekerTopicChip[] = [];
        if (feedJson?.libraryItems && Array.isArray(feedJson.libraryItems)) {
          for (const lib of feedJson.libraryItems) {
            nextTopics.push({
              slug: lib.slug,
              title: lib.title,
              shortLabel: lib.title,
              category: lib.category,
              videoCount: lib.matchedVideoCount,
              matchedFactLabel: lib.matchedChartFactLabel || lib.subtitle || undefined,
            });
          }
        }
        setFeedTopics(nextTopics);
      } catch {
        if (!cancelled) {
          setError('Unable to load chart-matched topics right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadTopics();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken, isPreviewMode, profileId, shuffleSeed]);

  const allChartTopics = useMemo<KnowledgeSeekerTopicChip[]>(() => {
    const merged: KnowledgeSeekerTopicChip[] = [];
    const seen = new Set<string>();
    const push = (t?: KnowledgeSeekerTopicChip | null) => {
      if (!t?.slug || seen.has(t.slug)) return;
      seen.add(t.slug);
      merged.push(t);
    };

    for (const t of contextData?.chartTopics || []) push(t);
    for (const t of contextData?.topMatchedTopics || []) push(t);
    for (const t of feedTopics) push(t);
    return merged;
  }, [contextData?.chartTopics, contextData?.topMatchedTopics, feedTopics]);

  const curatedTopics = useMemo(
    () => selectCuratedTopics(allChartTopics, shuffleSeed, 20),
    [allChartTopics, shuffleSeed]
  );

  const planetProfiles = useMemo(
    () => contextData?.activeProfilePlanetProfiles || [],
    [contextData?.activeProfilePlanetProfiles]
  );

  const activeDiscoverProfile = contextData?.activeProfile || null;

  const openTopicDetail = useCallback(
    async (topic: KnowledgeSeekerTopicChip) => {
      if (selectedTopic?.slug === topic.slug) {
        setSelectedTopic(null);
        setTopicDetail(null);
        setDetailError(null);
        return;
      }

      setSelectedTopic(topic);
      setDetailError(null);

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
      } catch {
        if (seq === detailReqSeqRef.current) {
          setDetailError('Unable to load topic details right now.');
        }
      } finally {
        if (seq === detailReqSeqRef.current) {
          setLoadingDetail(false);
        }
      }
    },
    [getAccessToken, isPreviewMode, profileId, selectedTopic?.slug]
  );

  const selectedTopicMatch = useMemo(() => {
    if (!selectedTopic || !activeDiscoverProfile) return null;
    return resolveDiscoverSubjectMatch({
      topic: selectedTopic,
      activeProfile: activeDiscoverProfile,
      planetProfiles,
    });
  }, [activeDiscoverProfile, planetProfiles, selectedTopic]);

  const batchKeys = useMemo(() => {
    if (!selectedTopicMatch || !selectedTopicMatch.matched) return [];
    return [selectedTopicMatch.canonicalSubjectKey];
  }, [selectedTopicMatch]);

  const { statusByKey, setRecord: updateBatchRecord } = useSubjectInterpretationsBatch({
    profileId: profileId || null,
    keys: batchKeys,
    enabled: Boolean(!isPreviewMode && profileId && batchKeys.length > 0),
    getAccessToken,
  });

  const interpretationContext = useMemo<WhatItMeansContextValue>(
    () => ({
      profileId: profileId || null,
      profileName: profileLabel || activeDiscoverProfile?.name || null,
      isPreviewMode,
      getAccessToken,
      statusByKey,
      onRecordUpdated: updateBatchRecord,
    }),
    [
      activeDiscoverProfile?.name,
      getAccessToken,
      isPreviewMode,
      profileId,
      profileLabel,
      statusByKey,
      updateBatchRecord,
    ]
  );

  const selectedPlanetName = useMemo<KnowledgeDiscoverPlanetName | null>(() => {
    if (!selectedTopic) return null;
    return detectTopicPlanet(selectedTopic);
  }, [selectedTopic]);

  const hasPlanetMatch = useMemo(
    () =>
      Boolean(
        selectedPlanetName &&
          planetProfiles.some((p) => p.planet === selectedPlanetName)
      ),
    [planetProfiles, selectedPlanetName]
  );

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

  const matchedVideos = topicDetail?.videos || [];

  return (
    <section aria-label="Learn more about yourself" className="space-y-4">
      <HomeSectionHeading
        eyebrow="Discover Yourself · Chart-Matched"
        title="Learn more about yourself"
        subtitle={
          profileLabel
            ? `Placements, patterns, and guided study threads tied directly to ${profileLabel}'s birth chart.`
            : 'Chart-matched placements and study threads drawn from your Discover Yourself library.'
        }
        actionLabel="Explore all topics"
        actionTo="/app/videos?lens=my_chart&category=all"
        rightSlot={
          curatedTopics.length > 1 ? (
            <button
              type="button"
              onClick={() => setShuffleSeed(makeSeed('home_shuffle'))}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/16 bg-[#FDFBF7] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
              <span>Shuffle</span>
            </button>
          ) : null
        }
      />

      {loading ? (
        <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 no-scrollbar">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="shrink-0 w-[210px] sm:w-[228px] aspect-[4/3] rounded-2xl bg-[#EAE3D7] animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#5C5449]">{error}</p>
          <Link
            to="/app/videos?lens=my_chart&category=all"
            className="min-h-[38px] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6A5736] hover:text-[#2D2923] whitespace-nowrap"
          >
            <span>Open Discover Yourself</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : curatedTopics.length === 0 ? (
        <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#5C5449]">
            Add a birth chart profile to see placements and study topics matched directly to your sky.
          </p>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#1B2129] px-4 py-2 text-[12.5px] font-semibold text-[#FAF7F2] hover:bg-[#15191E] whitespace-nowrap"
          >
            <span>Add Birth Profile</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x no-scrollbar">
          {curatedTopics.map((topic) => {
            const isSelected = selectedTopic?.slug === topic.slug;
            const artUrl = resolveTopicArtworkUrl(topic);
            return (
              <div
                key={topic.slug}
                className="snap-start shrink-0 w-[212px] sm:w-[232px] lg:w-[244px]"
              >
                <HomeOverlayTile
                  imageUrl={artUrl}
                  title={formatTopicPersonalTitle(topic)}
                  subtitle={getTopicCategorySubtitle(topic)}
                  eyebrow={
                    typeof topic.videoCount === 'number' && topic.videoCount > 0
                      ? `${topic.videoCount} ${topic.videoCount === 1 ? 'video' : 'videos'}`
                      : 'Chart match'
                  }
                  onClick={() => void openTopicDetail(topic)}
                  ariaExpanded={isSelected}
                  className={isSelected ? 'ring-2 ring-[#B8965A] border-[#B8965A]' : ''}
                  ariaLabel={`Preview topic ${formatTopicPersonalTitle(topic)}`}
                />
              </div>
            );
          })}
        </div>
      )}

      {selectedTopic && (
        <div
          role="region"
          aria-label={`Topic preview: ${formatTopicPersonalTitle(selectedTopic)}`}
          className="rounded-2xl sm:rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] shadow-[0_18px_40px_-24px_rgba(21,25,30,0.28)] overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#3D3830]/10 bg-[#F4EFE6]/70 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                {getTopicCategorySubtitle(selectedTopic)}
              </p>
              <h3 className="font-cc-display text-xl sm:text-2xl font-medium text-[#2D2923] truncate">
                {formatTopicPersonalTitle(selectedTopic)}
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/app/videos/library/${encodeURIComponent(selectedTopic.slug)}`}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-full bg-[#1B2129] px-3.5 py-1.5 text-[12px] font-semibold text-[#FAF7F2] hover:bg-[#15191E] transition-colors whitespace-nowrap"
              >
                <span>Open full topic</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSelectedTopic(null);
                  setTopicDetail(null);
                  setDetailError(null);
                }}
                aria-label="Close topic preview"
                className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-[#3D3830]/16 bg-[#FAF7F2] text-[#5C5449] hover:text-[#2D2923] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-5">
            {selectedTopicMatch?.matched && (
              <WhatItMeansBlock
                subjectKey={selectedTopicMatch.canonicalSubjectKey}
                subjectLabel={selectedTopicMatch.subjectLabel}
                context={interpretationContext}
                scope="natal"
                temporalIntervalKey="natal"
              />
            )}

            {hasPlanetMatch && selectedPlanetName && (
              <PlanetSnapshotCard
                planetProfiles={planetProfiles}
                selectedPlanet={selectedPlanetName}
                isPlanetFilterActive
                filteredTopicCount={curatedTopics.length}
                onSelectPlanet={() => undefined}
                onClearPlanetFilter={() => undefined}
                onAskCouncil={handleAskCouncil}
                onSelectTopic={(slug) => {
                  const found = allChartTopics.find((t) => t.slug === slug);
                  if (found) void openTopicDetail(found);
                }}
                planetsTopics={allChartTopics.filter((t) =>
                  (t.category || '').toLowerCase().includes('planet')
                )}
                allChartTopics={allChartTopics}
                interpretationContext={interpretationContext}
              />
            )}

            {loadingDetail ? (
              <div className="flex items-center gap-2 text-sm text-[#5C5449] py-4">
                <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" aria-hidden="true" />
                <span>Loading curated videos for this topic…</span>
              </div>
            ) : detailError ? (
              <p className="text-sm text-[#7A3E36]">{detailError}</p>
            ) : matchedVideos.length > 0 ? (
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  Guided videos ({matchedVideos.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {matchedVideos.slice(0, 6).map((item) => {
                    const durationLabel = formatDuration(item.video.duration_sec);
                    return (
                      <Link
                        key={item.video.id}
                        to={`/app/videos/watch/${encodeURIComponent(item.video.id)}`}
                        className="group flex items-start gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3 hover:border-[#B8965A]/50 hover:bg-[#F4EFE6]/75 transition-all min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                      >
                        <div className="relative h-14 w-16 rounded-xl overflow-hidden shrink-0 bg-[#1B2129]">
                          <img
                            src={resolveTopicArtworkUrl(selectedTopic)}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-[#15191E]/40 flex items-center justify-center">
                            <Play className="h-4 w-4 text-[#FAF7F2] fill-[#FAF7F2]" aria-hidden="true" />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-[13px] font-semibold text-[#2D2923] leading-snug line-clamp-2">
                            {item.video.title}
                          </p>
                          <p className="text-[11.5px] text-[#6B6256] truncate">
                            {item.video.channel_title || 'Curated teaching'}
                            {durationLabel ? ` · ${durationLabel}` : ''}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#5C5449]">
                No linked videos are ready for this topic yet. Open the full topic page to browse related placements.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default LearnMoreAboutYourselfSection;
