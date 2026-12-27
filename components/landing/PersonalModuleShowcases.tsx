import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { VimshottariDashaExplorer } from '../app/dasha/VimshottariDashaExplorer';
import {
  PREVIEW_NATAL_DOSSIER_V3,
  buildPreviewDiscoverContext,
  buildPreviewDiscoverFeed,
} from '../app/previewFixtures';
import { SAMPLE_PREVIEW_CHART_JSON } from '../../lib/previewSampleChart';
import { buildChartInsightsViewModel } from '../../lib/chartInsightsViewModel';
import { getPlanetColorTheme } from '../../lib/vimshottariHelpers';
import PlanetSnapshotCard from '../app/discover/PlanetSnapshotCard';
import {
  deriveFilteredDiscoveryView,
  filterDiscoverFeedByPlanet,
  formatVideoDuration,
  orderDiscoveryCategories,
  type KnowledgeDiscoverPlanetName,
  type KnowledgeSeekerVideoCard,
} from '../app/discover/discoverTypes';

const PREVIEW_PROFILE_ID = 'preview-prof-1';

function bandToneClasses(band: 'Strong' | 'Moderate' | 'Challenged'): string {
  if (band === 'Strong') return 'text-[#35674C]';
  if (band === 'Challenged') return 'text-[#A45E50]';
  return 'text-[#7A5D28]';
}

export const TimeTrackerShowcaseModule: React.FC = () => {
  return (
    <div className="w-full min-w-0">
      <VimshottariDashaExplorer
        variant="compact"
        chart={SAMPLE_PREVIEW_CHART_JSON}
        profileId={PREVIEW_PROFILE_ID}
        profileName="Aditya"
        birthDate="1992-08-14"
        previewMode
      />
    </div>
  );
};

export const ChartBreakdownShowcaseModule: React.FC = () => {
  const vm = useMemo(
    () =>
      buildChartInsightsViewModel({
        dossier: PREVIEW_NATAL_DOSSIER_V3,
        chart: SAMPLE_PREVIEW_CHART_JSON,
      }),
    []
  );

  const { planetsRanked, housesRanked } = vm.d1Rankings;

  return (
    <section
      aria-label="Planetary Health Index and House Health Index"
      className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 min-w-0"
    >
      {/* Planetary Health Index */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 space-y-4 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[#7A634C]">
              D1 Structural Balance · Highest to Lowest
            </p>
            <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
              Planetary Health Index
            </h3>
          </div>
          <Link
            to={`/app/insights/${PREVIEW_PROFILE_ID}?preview=1&tab=planets`}
            className="min-h-[38px] inline-flex items-center gap-1 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] whitespace-nowrap shrink-0 transition-colors"
          >
            <span>All Planets</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <p className="text-sm text-[#5C5449] leading-relaxed">
          Index (0–100) summarizes structural dignity, Shadbala/Ashtakavarga balance, and varga support — not empirical predictive probability.
        </p>

        <div className="space-y-3 pt-1">
          {planetsRanked.map((row) => {
            const theme = getPlanetColorTheme(row.planet);
            const score = row.healthScore !== null ? Math.round(row.healthScore) : 50;
            return (
              <div key={row.planet} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#3D3830] flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: theme.accent }}
                      aria-hidden="true"
                    />
                    <span>{row.planet}</span>
                    <span className="text-xs font-normal text-[#5C5449] truncate">
                      {row.sign} · H{row.house}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#3D3830] whitespace-nowrap shrink-0">
                    {row.healthScore !== null ? `${score}/100` : '—'}{' '}
                    <span className={bandToneClasses(row.band)}>· {row.band}</span>
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-[#E9DDCA] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(5, score))}%`,
                      backgroundColor: theme.bar,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* House Health Index */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 space-y-4 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[#7A634C]">
              12 Bhavas · SAV &amp; KP Promise
            </p>
            <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
              House Health Index
            </h3>
          </div>
          <Link
            to={`/app/insights/${PREVIEW_PROFILE_ID}?preview=1&tab=houses`}
            className="min-h-[38px] inline-flex items-center gap-1 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830] whitespace-nowrap shrink-0 transition-colors"
          >
            <span>All Houses</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <p className="text-sm text-[#5C5449] leading-relaxed">
          Ranked by structural house promise, Sarvashtakavarga bindus, lord condition, and KP significator flow.
        </p>

        <div className="space-y-3 pt-1">
          {housesRanked.map((h) => {
            const score = Math.round(h.score);
            const barColor =
              h.kpVerdict === 'supportive' || score >= 65
                ? '#35674C'
                : h.kpVerdict === 'obstructed' || h.kpVerdict === 'delayed' || score < 45
                ? '#A45E50'
                : '#C0A36C';

            return (
              <div key={h.house} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#3D3830] truncate min-w-0">
                    H{h.house} · {h.domainLabel}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#3D3830] whitespace-nowrap shrink-0">
                    {score}/100 · {h.sav} SAV ·{' '}
                    <span className="capitalize text-[#5C5449]">{h.kpVerdict}</span>
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-[#E9DDCA] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(5, score))}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const ShowcaseVideoCard: React.FC<{ video: KnowledgeSeekerVideoCard }> = ({ video }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const durationLabel = formatVideoDuration(video.durationSec);
  const thumbSrc =
    video.thumbnailUrl?.trim() ||
    (video.youtubeVideoId
      ? `https://i.ytimg.com/vi/${encodeURIComponent(video.youtubeVideoId)}/hqdefault.jpg`
      : '');

  return (
    <Link
      to={`/app/videos/watch/${encodeURIComponent(video.id)}?preview=1&profileId=${PREVIEW_PROFILE_ID}`}
      className="group flex flex-col min-w-0"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#EAE3D7] ring-1 ring-[#3D3830]/10">
        {thumbSrc && !imgFailed ? (
          <img
            src={thumbSrc}
            alt={video.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F1ECE3] to-[#E6DEC8] text-[#8B7355]">
            <Play className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
        {video.isRecommendedStart && (
          <span className="absolute top-2 left-2 rounded-md bg-[#25221E]/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#FBE4B4]">
            Start Here
          </span>
        )}
        {durationLabel && (
          <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-[#1F2229]/85 px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-[#FAF7F2]">
            {durationLabel}
          </span>
        )}
      </div>

      <div className="pt-2.5 space-y-1 min-w-0">
        <h4 className="text-[13.5px] font-semibold leading-snug text-[#3D3830] line-clamp-2 group-hover:text-[#1F1C18]">
          {video.title}
        </h4>
        {video.chartFactLabel && (
          <p className="text-[11.5px] text-[#8B8275] truncate">{video.chartFactLabel}</p>
        )}
      </div>
    </Link>
  );
};

type ShowcaseVideoLens = 'my_chart' | 'life_areas' | 'astrology';

export const VideosShowcaseModule: React.FC = () => {
  const [lens, setLens] = useState<ShowcaseVideoLens>('my_chart');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeTopicSlug, setActiveTopicSlug] = useState<string | null>(null);
  const [snapshotPlanet, setSnapshotPlanet] = useState<KnowledgeDiscoverPlanetName>('Sun');
  const [filterByPlanet, setFilterByPlanet] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const previewContext = useMemo(() => buildPreviewDiscoverContext(), []);

  const baseFeed = useMemo(
    () =>
      buildPreviewDiscoverFeed({
        lens,
        activeCategory: 'all',
        activeTopicSlug: null,
        viewMode: 'feed',
        searchQuery: searchQuery.trim(),
        seed: 'landing-showcase-v1',
      }),
    [lens, searchQuery]
  );

  const unfilteredPlanetsFeed = useMemo(() => {
    if (lens !== 'my_chart' || activeCategory !== 'planets') return null;
    return deriveFilteredDiscoveryView(baseFeed, {
      activeCategory: 'planets',
      activeTopicSlug: null,
    });
  }, [activeCategory, baseFeed, lens]);

  const activePlanetProfile = useMemo(() => {
    const list = baseFeed.planetProfiles || [];
    return list.find((p) => p.planet === snapshotPlanet) || list[0] || null;
  }, [baseFeed.planetProfiles, snapshotPlanet]);

  const derivedFeed = useMemo(() => {
    let filtered = deriveFilteredDiscoveryView(baseFeed, {
      activeCategory,
      activeTopicSlug,
    });
    if (lens === 'my_chart' && activeCategory === 'planets' && filterByPlanet) {
      filtered = filterDiscoverFeedByPlanet(filtered, snapshotPlanet, activePlanetProfile);
    }
    return filtered;
  }, [activeCategory, activePlanetProfile, activeTopicSlug, baseFeed, filterByPlanet, lens, snapshotPlanet]);

  const orderedCategories = useMemo(
    () => orderDiscoveryCategories(lens, derivedFeed.categories || []),
    [derivedFeed.categories, lens]
  );

  const visibleVideos = derivedFeed.feedVideos.slice(0, 8);
  const activeProfileLabel = previewContext.profiles[0]?.shortName || 'Aditya';

  const handleSelectLens = (nextLens: ShowcaseVideoLens) => {
    setLens(nextLens);
    setActiveCategory(nextLens === 'life_areas' ? 'about_me' : 'all');
    setActiveTopicSlug(null);
    setFilterByPlanet(false);
  };

  const handleSelectCategory = (key: string) => {
    setActiveCategory(key);
    setActiveTopicSlug(null);
    if (key !== 'planets') {
      setFilterByPlanet(false);
    }
  };

  return (
    <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-6 space-y-4 min-w-0">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#3D3830]/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAE3D7] text-[#8B7355] shrink-0">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#3D3830] truncate">
              Personalised Videos · {activeProfileLabel} (Sample Virgo Chart)
            </p>
            <p className="text-xs text-[#8B8275] truncate">
              {derivedFeed.feedVideos.length} chart-matched explorations across Vedic placements &amp; life areas
            </p>
          </div>
        </div>

        <Link
          to="/app/videos?preview=1"
          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] hover:bg-[#38342E] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors whitespace-nowrap shrink-0"
        >
          <span>Open Full Videos</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Lens Switcher & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Videos sections"
          className="inline-flex items-center gap-0.5 rounded-xl bg-[#EAE3D7]/80 border border-[#3D3830]/10 p-0.5 self-start overflow-x-auto max-w-full no-scrollbar"
        >
          {(
            [
              { key: 'my_chart', label: 'My Chart' },
              { key: 'life_areas', label: 'Life Areas' },
              { key: 'astrology', label: 'Cosmic Library' },
            ] as const
          ).map((tab) => {
            const active = lens === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectLens(tab.key)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8B8275]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search placements or topics..."
            className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] pl-9 pr-8 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#4A453D]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear video search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Category Chips */}
      {orderedCategories.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {orderedCategories.map((cat) => {
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleSelectCategory(cat.key)}
                className={`min-h-[32px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#7A634C] text-[#FAF7F2]'
                    : 'bg-[#EAE3D7]/70 text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Planet Snapshot Card when viewing My Chart -> Planets */}
      {lens === 'my_chart' &&
        activeCategory === 'planets' &&
        Boolean(derivedFeed.planetProfiles && derivedFeed.planetProfiles.length > 0) && (
          <PlanetSnapshotCard
            planetProfiles={derivedFeed.planetProfiles!}
            selectedPlanet={snapshotPlanet}
            isPlanetFilterActive={filterByPlanet}
            filteredTopicCount={derivedFeed.topics.length}
            onSelectPlanet={(p) => {
              setSnapshotPlanet(p);
              setFilterByPlanet(true);
            }}
            onClearPlanetFilter={() => setFilterByPlanet(false)}
            onAskCouncil={() => {
              window.location.href = `/app/chat?preview=1&pillar=vedic&new=1&profileId=${PREVIEW_PROFILE_ID}`;
            }}
            onSelectTopic={(slug) => setActiveTopicSlug(slug)}
            planetsTopics={unfilteredPlanetsFeed?.topics || []}
            allChartTopics={baseFeed.topics}
          />
        )}

      {/* Video Grid */}
      {visibleVideos.length === 0 ? (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-6 py-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#3D3830]">
            No matching videos found for this filter
          </p>
          <p className="text-xs text-[#5C5449]">
            Clear your search or choose another category chip above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {visibleVideos.map((video) => (
            <ShowcaseVideoCard key={video.id} video={video} />
          ))}
        </div>
      )}

      {/* Bottom View All Link */}
      {derivedFeed.feedVideos.length > visibleVideos.length && (
        <div className="flex justify-center pt-1">
          <Link
            to="/app/videos?preview=1"
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] hover:bg-[#EAE3D7]/70 px-5 py-2 text-xs font-semibold text-[#3D3830] transition-colors"
          >
            <span>Explore all {derivedFeed.feedVideos.length} matched videos</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
};
