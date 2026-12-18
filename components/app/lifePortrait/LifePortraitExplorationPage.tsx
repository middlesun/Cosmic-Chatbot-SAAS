import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Compass,
  MessageSquare,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import type { CompiledChartJson } from '../ChartViewer';
import type { ChartInsightsDossierV3 } from '../ChartInsightsPage';
import KundliChartCanvas, { KUNDLI_SIGN_NAMES_SHORT } from '../KundliChartCanvas';
import { SlidingSegmentedControl } from '../intelligence/ui/SlidingSegmentedControl';
import { buildChartInsightsViewModel } from '../../../lib/chartInsightsViewModel';
import { VEDIC_SIGNS, resolveCompleteVargas } from '../../../lib/chartMetaAndVarga';
import {
  buildAskCouncilUrl,
  buildExploreVideosUrl,
  formatOrdinal,
  getPlanetColorTheme,
} from '../../../lib/vimshottariHelpers';
import {
  ChallengesDetailView,
  HousesDetailView,
  NavamsaDetailView,
  PlanetsDetailView,
  SpecialPatternsDetailView,
  StrengthsDetailView,
} from '../insights/InsightsDetailTabs';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_NATAL_DOSSIER_V3,
  PREVIEW_PROFILES,
} from '../previewFixtures';
import {
  BIRTH_CHART_EXPLORATION_ART,
  LIFE_PORTRAIT_PLANET_ART,
} from './LifePortraitIllustration';
import type {
  LifePortraitExplorationKey,
  LifePortraitNinePlanet,
} from '../../../lib/lifePortraitTypes';

const CHART_STYLE_STORAGE_KEY = 'cc_ci_chart_style';
const CHART_STYLE_FALLBACK_KEY = 'cc_ci_chart_style_v1';

interface ProfileSummaryItem {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  is_activated?: boolean;
  birth_date?: string;
  birth_city?: string;
  natal_dossier_version?: number | null;
}

interface LoadedExplorationProfile extends ProfileSummaryItem {
  chart_json?: CompiledChartJson | null;
  natal_truth_dossier_json?: ChartInsightsDossierV3 | null;
}

interface ExplorationTopicMeta {
  slug: LifePortraitExplorationKey;
  title: string;
  shortLabel: string;
  subtitle: string;
  artSrc: string;
}

const EXPLORATION_TOPICS: readonly ExplorationTopicMeta[] = [
  {
    slug: 'ascendant',
    title: 'Ascendant',
    shortLabel: 'Ascendant',
    subtitle: 'Rising sign, Lagna lord, Nakshatra degree condition, and outward orientation.',
    artSrc: BIRTH_CHART_EXPLORATION_ART.ascendant,
  },
  {
    slug: 'd1-analysis',
    title: 'D1 Analysis',
    shortLabel: 'D1 Analysis',
    subtitle: 'Primary Rashi birth chart geometry, planetary placements, and bhava occupancy.',
    artSrc: BIRTH_CHART_EXPLORATION_ART['d1-analysis'],
  },
  {
    slug: 'd9-analysis',
    title: 'D9 Analysis',
    shortLabel: 'D9 Analysis',
    subtitle: 'Navamsa divisional chart, D1-to-D9 planetary shifts, and Jaimini Karakas.',
    artSrc: BIRTH_CHART_EXPLORATION_ART['d9-analysis'],
  },
  {
    slug: 'planets',
    title: 'Planets',
    shortLabel: 'Planets',
    subtitle: 'Nine-planet graha dignities, Avasthas, aspects, and relative chart strength.',
    artSrc: BIRTH_CHART_EXPLORATION_ART.planets,
  },
  {
    slug: 'houses',
    title: 'Houses',
    shortLabel: 'Houses',
    subtitle: 'Twelve-bhava capacity, house lordships, Sarvashtakavarga bindus, and KP promise.',
    artSrc: BIRTH_CHART_EXPLORATION_ART.houses,
  },
  {
    slug: 'yogas-strengths',
    title: 'Yogas & Strengths',
    shortLabel: 'Yogas & Strengths',
    subtitle: 'Validated classical yogas, Parivartana exchanges, and supportive reinforcements.',
    artSrc: BIRTH_CHART_EXPLORATION_ART['yogas-strengths'],
  },
  {
    slug: 'doshas-weaknesses',
    title: 'Doshas & Weaknesses',
    shortLabel: 'Doshas & Weaknesses',
    subtitle: 'Classical friction patterns paired transparently with D9 and benefic offsets.',
    artSrc: BIRTH_CHART_EXPLORATION_ART['doshas-weaknesses'],
  },
  {
    slug: 'unique-patterns',
    title: 'Unique Patterns',
    shortLabel: 'Unique Patterns',
    subtitle: 'Dispositor chains, stellium clusters, sensitive degrees, and domain balance.',
    artSrc: BIRTH_CHART_EXPLORATION_ART['unique-patterns'],
  },
];

const NINE_PLANETS: readonly LifePortraitNinePlanet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

function isExplorationTopicSlug(raw: string | undefined): raw is LifePortraitExplorationKey {
  return Boolean(raw && EXPLORATION_TOPICS.some((t) => t.slug === raw));
}

function normalizePlanetParam(raw: string | null): LifePortraitNinePlanet | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  const match = NINE_PLANETS.find((p) => p.toLowerCase() === cleaned);
  return match || null;
}

function readStoredChartStyle(): 'north' | 'south' {
  if (typeof window === 'undefined') return 'north';
  try {
    const primary = localStorage.getItem(CHART_STYLE_STORAGE_KEY);
    if (primary === 'north' || primary === 'south') return primary;
    const legacy = localStorage.getItem(CHART_STYLE_FALLBACK_KEY);
    if (legacy === 'north' || legacy === 'south') return legacy;
  } catch {
    // ignore storage errors
  }
  return 'north';
}

export const LifePortraitExplorationPage: React.FC = () => {
  const { topicSlug } = useParams<{ topicSlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isPreviewMode, getAccessToken } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const hasSharedProfilesCtx = Boolean(activeProfileCtx);

  const validTopic = useMemo(
    () => EXPLORATION_TOPICS.find((t) => t.slug === topicSlug) || null,
    [topicSlug]
  );

  const queryProfileId = searchParams.get('profileId')?.trim() || '';
  const queryPlanet = normalizePlanetParam(searchParams.get('planet'));

  const [profiles, setProfiles] = useState<ProfileSummaryItem[]>(() =>
    isPreviewMode ? PREVIEW_PROFILES : []
  );
  const [loadingProfiles, setLoadingProfiles] = useState<boolean>(
    () => (hasSharedProfilesCtx ? Boolean(activeProfileCtx?.isLoading) : !isPreviewMode)
  );
  const [selectedProfileId, setSelectedProfileId] = useState<string>(() => {
    if (queryProfileId) return queryProfileId;
    if (activeProfileCtx?.activeProfileId) return activeProfileCtx.activeProfileId;
    if (isPreviewMode && PREVIEW_PROFILES.length > 0) {
      return PREVIEW_PROFILES.find((p) => p.is_default)?.id || PREVIEW_PROFILES[0].id;
    }
    return '';
  });

  const [loadedProfile, setLoadedProfile] = useState<LoadedExplorationProfile | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(true);
  const [compilingInsights, setCompilingInsights] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [chartStyle, setChartStyle] = useState<'north' | 'south'>(readStoredChartStyle);
  const [d1SelectedHouse, setD1SelectedHouse] = useState<number | null>(null);
  const [d1SelectedPlanet, setD1SelectedPlanet] = useState<string | null>(null);

  const detailCacheRef = useRef<Map<string, LoadedExplorationProfile>>(new Map());
  const autoCompiledIdsRef = useRef<Set<string>>(new Set());
  const prevCtxProfileIdRef = useRef<string>(activeProfileCtx?.activeProfileId || '');
  const planetStripRef = useRef<HTMLDivElement | null>(null);

  const handleChartStyleChange = useCallback((nextStyle: 'north' | 'south') => {
    setChartStyle(nextStyle);
    try {
      localStorage.setItem(CHART_STYLE_STORAGE_KEY, nextStyle);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setD1SelectedHouse(null);
    setD1SelectedPlanet(null);
  }, [topicSlug]);

  // Sync from ActiveProfileContext
  useEffect(() => {
    if (!activeProfileCtx) return;
    const list = activeProfileCtx.profiles as ProfileSummaryItem[];
    setProfiles(list);
    setLoadingProfiles(activeProfileCtx.isLoading);
    if (activeProfileCtx.error && !errorMsg) {
      setErrorMsg(activeProfileCtx.error);
    }

    const ctxId = activeProfileCtx.activeProfileId;
    const ctxChangedExternally = Boolean(ctxId && ctxId !== prevCtxProfileIdRef.current);
    if (ctxChangedExternally) {
      prevCtxProfileIdRef.current = ctxId;
      if (ctxId !== selectedProfileId) {
        setSelectedProfileId(ctxId);
      }
      return;
    }

    if (!selectedProfileId && list.length > 0) {
      const desired =
        (queryProfileId && list.find((p) => p.id === queryProfileId)?.id) ||
        (ctxId && list.find((p) => p.id === ctxId)?.id) ||
        list.find((p) => p.is_default)?.id ||
        list[0].id;
      if (desired) {
        setSelectedProfileId(desired);
      }
    }
  }, [activeProfileCtx, errorMsg, queryProfileId, selectedProfileId]);

  // Fallback profile list fetch if rendered outside ActiveProfileProvider
  useEffect(() => {
    if (hasSharedProfilesCtx) return;
    if (isPreviewMode) {
      setProfiles(PREVIEW_PROFILES);
      setLoadingProfiles(false);
      return;
    }
    let active = true;
    (async () => {
      setLoadingProfiles(true);
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) setLoadingProfiles(false);
          return;
        }
        const res = await fetch('/api/profiles', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          profiles?: ProfileSummaryItem[];
        };
        if (!active) return;
        const list = Array.isArray(data.profiles) ? data.profiles : [];
        setProfiles(list);
        if (list.length > 0) {
          const desired =
            (queryProfileId && list.find((p) => p.id === queryProfileId)?.id) ||
            list.find((p) => p.is_default)?.id ||
            list[0].id;
          setSelectedProfileId((prev) => prev || desired);
        }
      } catch {
        if (active) setErrorMsg('Unable to load your saved profiles right now.');
      } finally {
        if (active) setLoadingProfiles(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [getAccessToken, hasSharedProfilesCtx, isPreviewMode, queryProfileId]);

  const recomputeDossier = useCallback(
    async (targetProfileId: string, isAutoLazy = false) => {
      if (isPreviewMode || !targetProfileId) return;
      const token = await getAccessToken();
      if (!token) return;
      setCompilingInsights(true);
      if (!isAutoLazy) setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/profiles/${encodeURIComponent(targetProfileId)}/recompute-dossier`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = (await res.json().catch(() => ({}))) as {
          natal_truth_dossier_json?: ChartInsightsDossierV3;
          natal_dossier_version?: number;
          error?: string;
        };
        if (res.ok && data.natal_truth_dossier_json) {
          const cached = detailCacheRef.current.get(targetProfileId);
          if (cached) {
            detailCacheRef.current.set(targetProfileId, {
              ...cached,
              natal_truth_dossier_json: data.natal_truth_dossier_json,
              natal_dossier_version: data.natal_dossier_version ?? 3,
            });
          }
          setLoadedProfile((prev) =>
            prev && prev.id === targetProfileId
              ? {
                  ...prev,
                  natal_truth_dossier_json: data.natal_truth_dossier_json,
                  natal_dossier_version: data.natal_dossier_version ?? 3,
                }
              : prev
          );
          setErrorMsg(null);
        } else if (!isAutoLazy) {
          setErrorMsg(data.error || 'Could not refresh chart analysis.');
        }
      } catch {
        if (!isAutoLazy) setErrorMsg('Network error while refreshing chart analysis.');
      } finally {
        setCompilingInsights(false);
      }
    },
    [getAccessToken, isPreviewMode]
  );

  // Load selected profile chart_json & dossier
  useEffect(() => {
    if (isPreviewMode) {
      const matched =
        PREVIEW_PROFILES.find((p) => p.id === selectedProfileId) || PREVIEW_PROFILES[0];
      setLoadedProfile({
        ...matched,
        chart_json: PREVIEW_CHART_JSON,
        natal_truth_dossier_json: PREVIEW_NATAL_DOSSIER_V3,
        natal_dossier_version: 3,
      });
      setErrorMsg(null);
      setLoadingDetail(false);
      return;
    }

    if (!selectedProfileId) {
      setLoadingDetail(false);
      return;
    }

    const cached = detailCacheRef.current.get(selectedProfileId);
    if (cached) {
      setLoadedProfile(cached);
      setErrorMsg(null);
      setLoadingDetail(false);
      return;
    }

    let active = true;
    (async () => {
      setLoadingDetail(true);
      setErrorMsg(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) setLoadingDetail(false);
          return;
        }
        const res = await fetch(`/api/profiles/${encodeURIComponent(selectedProfileId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          profile?: LoadedExplorationProfile;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !data.profile) {
          setErrorMsg(data.error || 'Unable to load chart profile details.');
          setLoadedProfile(null);
          return;
        }
        detailCacheRef.current.set(selectedProfileId, data.profile);
        setLoadedProfile(data.profile);

        const hasValidV3 =
          (data.profile.natal_dossier_version ?? 0) >= 3 &&
          Boolean(data.profile.natal_truth_dossier_json?.layer_a?.planetary_facts?.length);
        if (
          !hasValidV3 &&
          data.profile.is_activated &&
          data.profile.chart_json &&
          !autoCompiledIdsRef.current.has(selectedProfileId)
        ) {
          autoCompiledIdsRef.current.add(selectedProfileId);
          void recomputeDossier(selectedProfileId, true);
        }
      } catch {
        if (active) setErrorMsg('Unable to load chart analysis right now.');
      } finally {
        if (active) setLoadingDetail(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [getAccessToken, isPreviewMode, recomputeDossier, selectedProfileId]);

  const handleProfileChange = (nextId: string) => {
    prevCtxProfileIdRef.current = nextId;
    setSelectedProfileId(nextId);
    activeProfileCtx?.setActiveProfileId(nextId);
    const next = new URLSearchParams(searchParams);
    next.set('profileId', nextId);
    setSearchParams(next, { replace: true });
  };

  const activePlanet: LifePortraitNinePlanet = queryPlanet || 'Sun';

  const handleSelectPlanet = useCallback(
    (planet: LifePortraitNinePlanet) => {
      const next = new URLSearchParams(searchParams);
      next.set('planet', planet);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Center active planet chip in strip on mobile when ?planet= changes
  useEffect(() => {
    if (topicSlug !== 'planets') return;
    const strip = planetStripRef.current;
    if (!strip) return;
    const raf = window.requestAnimationFrame(() => {
      const btn = strip.querySelector<HTMLElement>('[data-planet-active="true"]');
      if (!btn) return;
      const stripRect = strip.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      const desiredLeft =
        btnRect.left - stripRect.left + strip.scrollLeft - (strip.clientWidth - btnRect.width) / 2;
      const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
      const clamped = Math.max(0, Math.min(maxScroll, desiredLeft));
      if (Math.abs(clamped - strip.scrollLeft) > 4) {
        strip.scrollTo({ left: clamped, behavior: 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activePlanet, topicSlug]);

  const profileOptions = useMemo<CustomSelectOption[]>(
    () =>
      profiles.map((p) => ({
        value: p.id,
        label: p.is_default
          ? p.short_name
            ? `You (${p.short_name})`
            : 'You'
          : p.short_name || p.name,
        hint: [p.birth_date, p.birth_city].filter(Boolean).join(' · ') || undefined,
      })),
    [profiles]
  );

  const chart = loadedProfile?.chart_json ?? null;
  const dossier = loadedProfile?.natal_truth_dossier_json ?? null;
  const profileLabel =
    loadedProfile?.short_name?.trim() || loadedProfile?.name || 'Selected Profile';
  const isAiHeroSynthesis = Boolean(
    (dossier?.insights_bundle &&
      dossier?.understanding_model &&
      dossier.understanding_model !== 'deterministic' &&
      dossier.understanding_model !== 'deterministic_fallback') ||
      dossier?.layer_b?.generated_by === 'llm'
  );

  const vm = useMemo(() => {
    if (!chart) return null;
    return buildChartInsightsViewModel({ dossier, chart });
  }, [chart, dossier]);

  const allVargas = useMemo(() => {
    if (!chart) return null;
    return resolveCompleteVargas(chart);
  }, [chart]);

  const profileQueryStr = useMemo(() => {
    if (!selectedProfileId || isPreviewMode) return '';
    return `?profileId=${encodeURIComponent(selectedProfileId)}`;
  }, [isPreviewMode, selectedProfileId]);

  const backToPortraitHref = `/app/life-portrait${profileQueryStr}`;

  // Topic-specific D1 house occupancy helper
  const d1Houses = useMemo(() => {
    if (!chart || !allVargas?.D1) return [];
    const ascIdx = allVargas.D1.ascendantSignIndex;
    const ascFactMap = new Map<number, string[]>();
    for (let h = 1; h <= 12; h++) ascFactMap.set(h, []);
    for (const p of chart.planets) {
      if (p.name === 'Ascendant') continue;
      if (ascFactMap.has(p.house)) {
        ascFactMap.get(p.house)!.push(p.name);
      }
    }
    const rowMap = new Map(
      (vm?.d1Rankings.housesTraditional || []).map((hr) => [hr.house, hr])
    );

    return Array.from({ length: 12 }, (_, idx) => {
      const house = idx + 1;
      const signIndex = (ascIdx + idx) % 12;
      const signName = VEDIC_SIGNS[signIndex];
      const vmHouse = rowMap.get(house);
      const occupants = ascFactMap.get(house) || [];
      return {
        house,
        signName,
        domainLabel: vmHouse?.domainLabel || formatOrdinal(house) + ' House',
        lordPlanet: vmHouse?.lordPlanet || '',
        lordPlacedInHouse: vmHouse?.lordPlacedInHouse ?? null,
        sav: vmHouse?.sav ?? null,
        occupants,
      };
    });
  }, [allVargas?.D1, chart, vm?.d1Rankings.housesTraditional]);

  // Selected Planet spotlight model for the 'planets' topic
  const selectedPlanetSpotlight = useMemo(() => {
    if (!vm) return null;
    const pfRow =
      vm.d1Rankings.planetsTraditional.find(
        (p) => p.planet.toLowerCase() === activePlanet.toLowerCase()
      ) || vm.d1Rankings.planetsTraditional[0];
    if (!pfRow) return null;
    const layerAFact = dossier?.layer_a?.planetary_facts?.find(
      (f) => f.planet.toLowerCase() === pfRow.planet.toLowerCase()
    );
    const d1d9Row = vm.d9SnapshotAndMatrix.d1D9Matrix.find(
      (m) => m.planet.toLowerCase() === pfRow.planet.toLowerCase()
    );
    const aiSummary = dossier?.insights_bundle?.planet_summaries_by_name?.[pfRow.planet];

    const flags: string[] = [];
    if (pfRow.isVargottama) flags.push('Vargottama');
    if (pfRow.isRetrograde) flags.push('Retrograde');
    if (pfRow.isCombust) {
      flags.push(
        layerAFact?.sunSeparationDeg !== null && layerAFact?.sunSeparationDeg !== undefined
          ? `Combust (${layerAFact.sunSeparationDeg.toFixed(1)}° from Sun)`
          : 'Combust'
      );
    }
    if (pfRow.isNeechaBhanga) flags.push('Neecha Bhanga');
    if (layerAFact?.isPushkaraBhaga) flags.push('Pushkara Bhaga');
    else if (layerAFact?.isPushkaraNavamsha) flags.push('Pushkara Navamsha');
    if (layerAFact?.isGandanta) flags.push('Gandanta');
    if (layerAFact?.isMrityuBhaga) flags.push('Mrityu Bhaga');
    if (layerAFact?.inGrahaYuddha) flags.push('Graha Yuddha');

    return {
      pfRow,
      layerAFact,
      d1d9Row,
      summary: aiSummary || pfRow.summary,
      isAiSummary: Boolean(aiSummary && isAiHeroSynthesis),
      flags,
      theme: getPlanetColorTheme(pfRow.planet),
    };
  }, [activePlanet, dossier, isAiHeroSynthesis, vm]);

  if (!isExplorationTopicSlug(topicSlug) || !validTopic) {
    return <Navigate to="/app/life-portrait/explore/ascendant" replace />;
  }

  // Empty state when user has no saved profiles yet
  if (!loadingProfiles && profiles.length === 0 && !isPreviewMode) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] font-sans py-10 px-4 sm:px-8 overflow-x-hidden">
        <div className="max-w-3xl mx-auto space-y-6">
          <Link
            to="/app/life-portrait"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Life Portrait</span>
          </Link>
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-8 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#E9DDCA] border border-[#92775B]/25 flex items-center justify-center text-[#7A634C]">
              <Sparkles className="h-6 w-6" />
            </div>
            <h1 className="font-cc-recoleta text-3xl font-semibold text-[#3D3830]">
              Add a Birth Profile to Explore Your Chart
            </h1>
            <p className="text-base text-[#5C5449] max-w-lg mx-auto leading-relaxed">
              Create your birth profile to open dedicated Ascendant, D1, Navamsa D9, Planets, Houses, Yoga, Dosha, and pattern explorations inside Life Portrait.
            </p>
            <Link
              to="/app/profiles?new=1"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              <span>Create Birth Profile</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const ascFact = dossier?.layer_a?.ascendant_fact;
  const showChartStyleSwitch =
    validTopic.slug === 'ascendant' ||
    validTopic.slug === 'd1-analysis' ||
    validTopic.slug === 'd9-analysis';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] font-sans overflow-x-hidden">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 py-5 sm:py-8 space-y-6 pb-16 min-w-0">
        {/* Top Masthead Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
          <Link
            to={backToPortraitHref}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors self-start"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Life Portrait</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {profileOptions.length > 0 && (
              <div className="w-full sm:w-64">
                <CustomSelect
                  value={selectedProfileId}
                  onChange={handleProfileChange}
                  options={profileOptions}
                  placeholder="Select profile"
                  ariaLabel="Select birth profile for chart exploration"
                />
              </div>
            )}

            {!isPreviewMode && selectedProfileId && (
              <button
                type="button"
                disabled={compilingInsights || loadingDetail}
                onClick={() => void recomputeDossier(selectedProfileId, false)}
                title="Refresh natal analysis"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#92775B]/35 bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#E9DDCA]/60 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#92775B] ${compilingInsights ? 'animate-spin' : ''}`}
                />
                <span>{compilingInsights ? 'Refreshing…' : 'Refresh Analysis'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Horizontal Topic Switcher across all 8 Exploration Pages */}
        <nav
          aria-label="Birth Chart Exploration sections"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {EXPLORATION_TOPICS.map((topic) => {
            const isActive = topic.slug === validTopic.slug;
            return (
              <Link
                key={topic.slug}
                to={`/app/life-portrait/explore/${topic.slug}${profileQueryStr}`}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[44px] inline-flex items-center rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#4A453D] text-[#FAF7F2]'
                    : 'bg-[#F1ECE3] text-[#5C5449] border border-[#3D3830]/10 hover:bg-[#E9DDCA] hover:text-[#3D3830]'
                }`}
              >
                {topic.shortLabel}
              </Link>
            );
          })}
        </nav>

        {/* Dedicated Exploration Plate Banner */}
        <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 sm:p-6 shadow-2xs">
          <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)] gap-5 sm:gap-7 items-center">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#221F1A] ring-1 ring-[#3D3830]/10 shadow-xs">
              <img
                src={validTopic.artSrc}
                alt={validTopic.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            </div>

            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B8275]">
                  Birth Chart Exploration · {profileLabel}
                </p>

                {showChartStyleSwitch && (
                  <SlidingSegmentedControl
                    size="sm"
                    variant="card-pill"
                    shape="pill"
                    ariaLabel="Kundli chart layout style"
                    activeId={chartStyle}
                    onChange={(id) => {
                      if (id === 'north' || id === 'south') {
                        handleChartStyleChange(id);
                      }
                    }}
                    items={[
                      { id: 'north', label: 'North' },
                      { id: 'south', label: 'South' },
                    ]}
                  />
                )}
              </div>

              <h1 className="font-cc-recoleta text-3xl sm:text-4xl font-semibold text-[#3D3830] tracking-[-0.02em] leading-tight">
                {validTopic.title}
              </h1>

              <p className="text-sm sm:text-base text-[#5C5449] leading-relaxed max-w-3xl">
                {validTopic.subtitle}
              </p>

              {chart && vm && (
                <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-[#5C5449]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#3D3830]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
                    <span>
                      {vm.ascendantSummary.sign} Ascendant · {chart.meta.ayanamsha}
                    </span>
                  </span>
                  {chart.meta.location?.locationLabel && (
                    <span className="text-[#8B8275]">· {chart.meta.location.locationLabel}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Error / Loading / Missing Chart States */}
        {errorMsg && (
          <div className="rounded-2xl border border-[#A45E50]/35 bg-[#F2E5DE] px-5 py-4 text-sm sm:text-base text-[#844539] flex flex-wrap items-center justify-between gap-3">
            <span>{errorMsg}</span>
            {selectedProfileId && !isPreviewMode && (
              <button
                type="button"
                onClick={() => void recomputeDossier(selectedProfileId, false)}
                className="min-h-[44px] rounded-full bg-[#A45E50] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#8B4D41] cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {(loadingDetail || compilingInsights) && (
          <div className="rounded-2xl border border-[#C0A36C]/40 bg-[#F5EBD6] px-5 py-4 flex items-center gap-3 text-sm sm:text-base text-[#3D3830]">
            <RefreshCw className="h-4 w-4 animate-spin text-[#7A634C] shrink-0" />
            <span>
              {compilingInsights
                ? 'Preparing verified chart analysis for this profile…'
                : 'Loading chart data…'}
            </span>
          </div>
        )}

        {!loadingDetail && loadedProfile && !chart && (
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-8 text-center space-y-3">
            <h2 className="font-cc-recoleta text-2xl font-semibold text-[#3D3830]">
              Chart Not Compiled Yet
            </h2>
            <p className="text-base text-[#5C5449] max-w-lg mx-auto leading-relaxed">
              Open Profiles to compile {profileLabel}’s astronomical positions before exploring this chart section.
            </p>
            <Link
              to="/app/profiles"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#38342E]"
            >
              <span>Open Profiles</span>
            </Link>
          </div>
        )}

        {/* MAIN TOPIC CONTENT */}
        {chart && vm && allVargas && (
          <div className="space-y-6 min-w-0">
            {/* 1. ASCENDANT PAGE */}
            {validTopic.slug === 'ascendant' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-6 items-start">
                  {allVargas.D1 && (
                    <KundliChartCanvas
                      chartStyle={chartStyle}
                      title="Lagna Focus (D1)"
                      subtitle={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D1.ascendantSignIndex]} Lagna · Lagnesh ${vm.ascendantSummary.lagnesh}`}
                      centerTitle="D1 Lagna"
                      centerSub={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D1.ascendantSignIndex]} Asc`}
                      ascendantSignIndex={allVargas.D1.ascendantSignIndex}
                      placements={allVargas.D1.placements}
                      natalPlanets={chart.planets}
                      selectedHouse={1}
                      selectedPlanet={vm.ascendantSummary.lagnesh}
                      enableZoom
                    />
                  )}

                  <section className="rounded-3xl bg-[#E9DDCA] border border-[#92775B]/25 p-5 sm:p-7 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3D3830]/12 pb-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                          Rising Sign &amp; Lagnesh Foundation
                        </p>
                        <h2 className="font-cc-recoleta text-2xl sm:text-3xl font-semibold text-[#3D3830] mt-0.5">
                          {vm.ascendantSummary.sign} Ascendant · {vm.ascendantSummary.lagnesh} Lagnesh
                        </h2>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35674C]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Verified</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8B8275]">
                          Rising Degree
                        </p>
                        <p className="font-mono tabular-nums text-sm font-semibold text-[#3D3830] mt-1">
                          {vm.ascendantSummary.sign} {vm.ascendantSummary.dms}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8B8275]">
                          Lagna Nakshatra
                        </p>
                        <p className="text-sm font-semibold text-[#3D3830] mt-1">
                          {vm.ascendantSummary.nakshatra}
                          {vm.ascendantSummary.pada ? ` P${vm.ascendantSummary.pada}` : ''}
                        </p>
                        <p className="text-xs text-[#5C5449]">
                          Lord: {vm.ascendantSummary.nakshatraLord}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8B8275]">
                          Lagnesh D1 → D9
                        </p>
                        <p className="text-sm font-semibold text-[#3D3830] mt-1">
                          {vm.ascendantSummary.lagnesh}
                        </p>
                        <p className="text-xs text-[#5C5449]">
                          {vm.ascendantSummary.d1State} → {vm.ascendantSummary.d9State}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8B8275]">
                          D9 Navamsa Lagna
                        </p>
                        <p className="text-sm font-semibold text-[#3D3830] mt-1">
                          {vm.ascendantSummary.d9Sign}
                        </p>
                        <p className="text-xs text-[#5C5449]">
                          {vm.ascendantSummary.isVargottama ? 'Vargottama Lagna' : 'Navamsa shift'}
                        </p>
                      </div>
                    </div>

                    {/* Special Degree Indicators */}
                    <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#7A634C]">
                        Degree Condition &amp; Classical Markers
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {vm.ascendantSummary.isVargottama && (
                          <span className="inline-flex items-center rounded-lg border border-[#35674C]/25 bg-[#E8EFE3] px-2.5 py-1 text-xs font-semibold text-[#35674C]">
                            Vargottama Ascendant (Same sign in D1 &amp; D9)
                          </span>
                        )}
                        {vm.ascendantSummary.isPushkaraBhaga && (
                          <span className="inline-flex items-center rounded-lg border border-[#35674C]/25 bg-[#E8EFE3] px-2.5 py-1 text-xs font-semibold text-[#35674C]">
                            Pushkara Bhaga Degree
                          </span>
                        )}
                        {vm.ascendantSummary.isPushkaraNavamsha && (
                          <span className="inline-flex items-center rounded-lg border border-[#35674C]/25 bg-[#E8EFE3] px-2.5 py-1 text-xs font-semibold text-[#35674C]">
                            Pushkara Navamsha
                          </span>
                        )}
                        {ascFact?.isSandhi && (
                          <span className="inline-flex items-center rounded-lg border border-[#C0A36C]/40 bg-[#F5EBD6] px-2.5 py-1 text-xs font-semibold text-[#7A5D28]">
                            Rashi Sandhi Junction
                          </span>
                        )}
                        {ascFact?.isGandanta && (
                          <span className="inline-flex items-center rounded-lg border border-[#A45E50]/30 bg-[#F2E5DE] px-2.5 py-1 text-xs font-semibold text-[#844539]">
                            Gandanta Degree
                          </span>
                        )}
                        {ascFact?.isMrityuBhaga && (
                          <span className="inline-flex items-center rounded-lg border border-[#A45E50]/30 bg-[#F2E5DE] px-2.5 py-1 text-xs font-semibold text-[#844539]">
                            Mrityu Bhaga Degree
                          </span>
                        )}
                        {!vm.ascendantSummary.isVargottama &&
                          !vm.ascendantSummary.isPushkaraBhaga &&
                          !vm.ascendantSummary.isPushkaraNavamsha &&
                          !ascFact?.isSandhi &&
                          !ascFact?.isGandanta &&
                          !ascFact?.isMrityuBhaga && (
                            <span className="inline-flex items-center rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-1 text-xs font-medium text-[#5C5449]">
                              Steady middle-sign degree · No edge-junction flags
                            </span>
                          )}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-3">
                      <p className="text-base text-[#3D3830] leading-relaxed">
                        {vm.chartAtAGlance}
                      </p>
                      <p className="text-base text-[#5C5449] leading-relaxed">
                        {vm.ascendantSummary.coreImplication}
                      </p>
                      {vm.ascendantSummary.ascendantMaturity && (
                        <p className="text-sm text-[#5C5449] leading-relaxed">
                          <strong className="text-[#3D3830]">Degree Maturity: </strong>
                          {vm.ascendantSummary.ascendantMaturity}
                        </p>
                      )}
                    </div>

                    {vm.ascendantSummary.birthTimeSensitivityCaution && (
                      <div className="rounded-xl border border-[#C0A36C]/45 bg-[#F5EBD6]/80 px-4 py-3 text-sm text-[#3D3830] flex items-start gap-2.5 leading-relaxed">
                        <AlertTriangle className="h-4 w-4 text-[#7A5D28] shrink-0 mt-0.5" />
                        <span>
                          <strong className="font-semibold">Birth-Time Sensitivity: </strong>
                          {vm.ascendantSummary.birthTimeSensitivityCaution}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <Link
                        to={buildExploreVideosUrl({
                          profileId: loadedProfile?.id,
                          lens: 'my_chart',
                          category: 'ascendant',
                        })}
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#92775B]/40 bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#7A634C] hover:bg-[#FAF7F2] transition-colors whitespace-nowrap"
                      >
                        <PlayCircle className="h-4 w-4 text-[#92775B]" />
                        <span>Explore Ascendant Videos</span>
                      </Link>
                      <Link
                        to={buildAskCouncilUrl({
                          profileId: loadedProfile?.id,
                          prompt: `Walk me through ${profileLabel}'s ${vm.ascendantSummary.sign} Ascendant (${vm.ascendantSummary.dms}, ${vm.ascendantSummary.nakshatra}) and Lagnesh ${vm.ascendantSummary.lagnesh}.`,
                          entityRef: vm.ascendantSummary.factRef || 'ascendant:lagnesh',
                        })}
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>Ask Council about Ascendant</span>
                      </Link>
                    </div>
                  </section>
                </div>

                {/* Core Triad & Chara Karaka Anchors */}
                <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7A634C]">
                      Lagna Triad &amp; Primary Karakas
                    </p>
                    <h3 className="font-cc-recoleta text-xl sm:text-2xl font-semibold text-[#3D3830]">
                      How Your Ascendant Anchors Sun, Moon &amp; Soul Significators
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {vm.coreTriadAndKarakas.triad.map((item) => (
                      <div
                        key={item.body}
                        className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-3.5 py-3 min-w-0"
                      >
                        <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#7A634C] block">
                          {item.body}
                        </span>
                        <p className="font-cc-display text-lg font-semibold text-[#3D3830] mt-0.5 truncate">
                          {item.sign}
                        </p>
                        <p className="text-xs text-[#5C5449] leading-snug">
                          {item.nakshatra}
                          {item.pada ? ` P${item.pada}` : ''} · D9 {item.d9Sign}
                        </p>
                      </div>
                    ))}

                    {vm.coreTriadAndKarakas.charaKarakas
                      .filter((k) => k.code === 'AK' || k.code === 'AmK' || k.code === 'DK')
                      .slice(0, 3)
                      .map((k) => (
                        <Link
                          key={k.code}
                          to={`/app/life-portrait/explore/planets?planet=${encodeURIComponent(k.planet)}${
                            profileQueryStr ? `&profileId=${encodeURIComponent(selectedProfileId)}` : ''
                          }`}
                          className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 hover:border-[#B8965A]/55 px-3.5 py-3 min-w-0 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#7A634C] truncate">
                              {k.role}
                            </span>
                            <span className="text-[11px] font-semibold text-[#8B8275] shrink-0">
                              {k.code}
                            </span>
                          </div>
                          <p className="font-cc-display text-lg font-semibold text-[#3D3830] mt-0.5 truncate">
                            {k.planet}
                          </p>
                          <p className="text-xs text-[#5C5449] leading-snug">
                            D1 {k.d1Sign} H{k.d1House} · D9 {k.d9Sign}
                          </p>
                        </Link>
                      ))}
                  </div>
                </section>
              </div>
            )}

            {/* 2. D1 ANALYSIS PAGE */}
            {validTopic.slug === 'd1-analysis' && (
              <div className="space-y-6">
                <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                        Interactive Rashi Chart · Tap Any House or Planet
                      </p>
                      <h2 className="font-cc-recoleta text-2xl font-semibold text-[#3D3830]">
                        D1 Natal Birth Chart
                      </h2>
                    </div>

                    {(d1SelectedHouse !== null || d1SelectedPlanet !== null) && (
                      <button
                        type="button"
                        onClick={() => {
                          setD1SelectedHouse(null);
                          setD1SelectedPlanet(null);
                        }}
                        className="min-h-[44px] rounded-full border border-[#92775B]/35 bg-[#FAF7F2] px-4 py-1.5 text-xs font-semibold text-[#7A634C] hover:bg-[#E9DDCA]/60 cursor-pointer"
                      >
                        Reset selection
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] gap-6 items-start">
                    {allVargas.D1 && (
                      <KundliChartCanvas
                        chartStyle={chartStyle}
                        title="Lagna Chart (D1)"
                        subtitle={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D1.ascendantSignIndex]} Lagna`}
                        centerTitle="D1 Rashi"
                        centerSub={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D1.ascendantSignIndex]} Asc`}
                        ascendantSignIndex={allVargas.D1.ascendantSignIndex}
                        placements={allVargas.D1.placements}
                        natalPlanets={chart.planets}
                        selectedHouse={d1SelectedHouse}
                        selectedPlanet={d1SelectedPlanet}
                        onHouseClick={(h) => {
                          setD1SelectedHouse((prev) => (prev === h ? null : h));
                          setD1SelectedPlanet(null);
                        }}
                        onPlanetClick={(planetName, h) => {
                          setD1SelectedPlanet((prev) =>
                            prev === planetName ? null : planetName
                          );
                          setD1SelectedHouse(h);
                        }}
                        enableZoom
                      />
                    )}

                    {/* 12 Houses Interactive Occupancy Map */}
                    <div className="space-y-3 min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#7A634C]">
                        House Occupancy &amp; Sign Architecture (Houses 1–12)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {d1Houses.map((hRow) => {
                          const isSelected = d1SelectedHouse === hRow.house;
                          return (
                            <button
                              key={hRow.house}
                              type="button"
                              onClick={() => {
                                setD1SelectedHouse((prev) =>
                                  prev === hRow.house ? null : hRow.house
                                );
                                setD1SelectedPlanet(null);
                              }}
                              className={`text-left rounded-2xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-[#B8965A] bg-[#F5EBD6]/70'
                                  : 'border-[#3D3830]/12 bg-[#FAF7F2] hover:border-[#B8965A]/45'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#3D3830]">
                                  H{hRow.house} · {hRow.signName}
                                </span>
                                {hRow.sav !== null && (
                                  <span className="font-mono tabular-nums text-[11px] font-semibold text-[#7A634C]">
                                    {hRow.sav} SAV
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#8B8275] mt-0.5 truncate">
                                {hRow.domainLabel}
                                {hRow.lordPlanet
                                  ? ` · Lord ${hRow.lordPlanet}${
                                      hRow.lordPlacedInHouse ? ` in H${hRow.lordPlacedInHouse}` : ''
                                    }`
                                  : ''}
                              </p>
                              <p className="text-xs font-medium text-[#3D3830] mt-1">
                                {hRow.occupants.length > 0
                                  ? hRow.occupants.join(', ')
                                  : 'Unoccupied'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Planetary Placements Matrix */}
                <section className="rounded-3xl bg-[#E9DDCA] border border-[#92775B]/25 p-4 sm:p-7 space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                        Sidereal Longitudes &amp; Nakshatras
                      </p>
                      <h2 className="font-cc-recoleta text-2xl font-semibold text-[#3D3830]">
                        D1 Planetary Positions
                      </h2>
                    </div>
                    <Link
                      to={`/app/life-portrait/explore/planets${profileQueryStr}`}
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A634C] hover:text-[#3D3830]"
                    >
                      <span>Open Full Planetary Matrix</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F4EEE4] text-[11px] font-semibold uppercase tracking-[0.1em] text-[#5C5449]">
                          <th className="py-3 pl-4 pr-3">Planet</th>
                          <th className="py-3 px-3">Sign &amp; Degree</th>
                          <th className="py-3 px-3">House</th>
                          <th className="py-3 px-3">Nakshatra</th>
                          <th className="py-3 px-3 pr-4">Dignity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#3D3830]/10 text-sm">
                        {vm.d1Rankings.planetsTraditional.map((row) => {
                          const isPlanetFocused =
                            d1SelectedPlanet?.toLowerCase() === row.planet.toLowerCase();
                          const planetQuery = new URLSearchParams();
                          planetQuery.set('planet', row.planet);
                          if (selectedProfileId && !isPreviewMode) {
                            planetQuery.set('profileId', selectedProfileId);
                          }
                          return (
                            <tr
                              key={row.planet}
                              className={
                                isPlanetFocused ? 'bg-[#F5EBD6]/55' : 'hover:bg-[#FAF5EC]'
                              }
                            >
                              <td className="py-1 pl-4 pr-3 font-semibold text-[#3D3830]">
                                <Link
                                  to={`/app/life-portrait/explore/planets?${planetQuery.toString()}`}
                                  className="inline-flex items-center min-h-[44px] hover:underline decoration-[#B8965A]"
                                >
                                  {row.planet}
                                </Link>
                                {row.isRetrograde ? ' (R)' : ''}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-medium text-[#3D3830]">{row.sign}</span>{' '}
                                <span className="font-mono tabular-nums text-xs text-[#5C5449]">
                                  {row.dms}
                                </span>
                              </td>
                              <td className="py-3 px-3 font-mono tabular-nums text-[#3D3830]">
                                H{row.house}
                                {row.chalitHouse !== row.house ? ` (C: H${row.chalitHouse})` : ''}
                              </td>
                              <td className="py-3 px-3 text-[#3D3830]">
                                {row.nakshatra}
                                {row.pada ? ` P${row.pada}` : ''}
                              </td>
                              <td className="py-3 px-3 pr-4 text-[#5C5449]">{row.dignity}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* 3. D9 ANALYSIS PAGE */}
            {validTopic.slug === 'd9-analysis' && (
              <div className="space-y-6">
                <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 sm:p-6 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                      Visual D1 vs. D9 Navamsa Comparison
                    </p>
                    <h2 className="font-cc-recoleta text-2xl font-semibold text-[#3D3830]">
                      Lagna (D1) &amp; Navamsa (D9) Charts
                    </h2>
                  </div>
                  <div className="ci-cq">
                    <div className="ci-cq-chart-pair gap-5">
                      {allVargas.D1 && (
                        <KundliChartCanvas
                          chartStyle={chartStyle}
                          title="Lagna Chart (D1)"
                          subtitle={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D1.ascendantSignIndex]} Lagna`}
                          centerTitle="D1 Lagna"
                          centerSub={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D1.ascendantSignIndex]} Asc`}
                          ascendantSignIndex={allVargas.D1.ascendantSignIndex}
                          placements={allVargas.D1.placements}
                          natalPlanets={chart.planets}
                          enableZoom
                        />
                      )}
                      {allVargas.D9 && (
                        <KundliChartCanvas
                          chartStyle={chartStyle}
                          title="Navamsa Chart (D9)"
                          subtitle={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D9.ascendantSignIndex]} Navamsa Lagna`}
                          centerTitle="D9 Navamsa"
                          centerSub={`${KUNDLI_SIGN_NAMES_SHORT[allVargas.D9.ascendantSignIndex]} Asc`}
                          ascendantSignIndex={allVargas.D9.ascendantSignIndex}
                          placements={allVargas.D9.placements}
                          natalPlanets={chart.planets}
                          enableZoom
                        />
                      )}
                    </div>
                  </div>
                </section>

                <NavamsaDetailView
                  vm={vm}
                  chart={chart}
                  dossier={dossier}
                  profileId={loadedProfile?.id}
                  profileLabel={profileLabel}
                  isAiHeroSynthesis={isAiHeroSynthesis}
                />
              </div>
            )}

            {/* 4. PLANETS PAGE */}
            {validTopic.slug === 'planets' && (
              <div className="space-y-6">
                {/* Interactive 9-Planet Visual Selector */}
                <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                        Select a Graha to Inspect
                      </p>
                      <h2 className="font-cc-recoleta text-2xl font-semibold text-[#3D3830]">
                        The Nine Planets
                      </h2>
                    </div>
                  </div>

                  <div
                    ref={planetStripRef}
                    role="group"
                    aria-label="Select planet for detail spotlight"
                    className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1"
                  >
                    {NINE_PLANETS.map((planet) => {
                      const row = vm.d1Rankings.planetsTraditional.find(
                        (p) => p.planet === planet
                      );
                      const isSelected = activePlanet === planet;
                      return (
                        <button
                          key={planet}
                          type="button"
                          data-planet-active={isSelected ? 'true' : undefined}
                          aria-pressed={isSelected}
                          onClick={() => handleSelectPlanet(planet)}
                          className={`group flex flex-col w-[112px] sm:w-[124px] shrink-0 text-left rounded-2xl p-1.5 transition-all cursor-pointer border ${
                            isSelected
                              ? 'border-[#B8965A] bg-[#F5EBD6]/70 shadow-xs'
                              : 'border-[#3D3830]/10 bg-[#FAF7F2] hover:border-[#B8965A]/45'
                          }`}
                        >
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#221F1A]">
                            <img
                              src={LIFE_PORTRAIT_PLANET_ART[planet]}
                              alt={planet}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
                            />
                          </div>
                          <div className="px-1 pt-2 pb-1">
                            <p className="text-sm font-semibold text-[#3D3830] leading-tight">
                              {planet}
                            </p>
                            {row && (
                              <p className="text-[11px] text-[#8B8275] truncate mt-0.5">
                                {row.sign} · H{row.house}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Active Planet Spotlight */}
                {selectedPlanetSpotlight && (
                  <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-7 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] gap-5 sm:gap-6 items-start">
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#221F1A] ring-1 ring-[#3D3830]/12">
                        <img
                          src={
                            LIFE_PORTRAIT_PLANET_ART[
                              selectedPlanetSpotlight.pfRow.planet as LifePortraitNinePlanet
                            ] || LIFE_PORTRAIT_PLANET_ART.Sun
                          }
                          alt={selectedPlanetSpotlight.pfRow.planet}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center"
                        />
                      </div>

                      <div className="space-y-4 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                              {selectedPlanetSpotlight.pfRow.functionalNature}
                            </p>
                            <h3 className="font-cc-recoleta text-2xl sm:text-3xl font-semibold text-[#3D3830] flex items-center gap-2.5 mt-0.5">
                              <span
                                className="h-3 w-3 rounded-full shrink-0"
                                style={{ backgroundColor: selectedPlanetSpotlight.theme.accent }}
                                aria-hidden="true"
                              />
                              <span>{selectedPlanetSpotlight.pfRow.planet}</span>
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {selectedPlanetSpotlight.pfRow.healthScore !== null && (
                              <span className="inline-flex items-center rounded-lg border border-[#92775B]/30 bg-[#FAF7F2] px-3 py-1 font-mono tabular-nums text-xs font-semibold text-[#3D3830]">
                                {selectedPlanetSpotlight.pfRow.band} ·{' '}
                                {Math.round(selectedPlanetSpotlight.pfRow.healthScore)}/100
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                              D1 Sign &amp; Degree
                            </p>
                            <p className="text-sm font-semibold text-[#3D3830] mt-0.5">
                              {selectedPlanetSpotlight.pfRow.sign}
                            </p>
                            <p className="font-mono tabular-nums text-xs text-[#5C5449]">
                              {selectedPlanetSpotlight.pfRow.dms}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                              House &amp; Dignity
                            </p>
                            <p className="text-sm font-semibold text-[#3D3830] mt-0.5">
                              House {selectedPlanetSpotlight.pfRow.house}
                              {selectedPlanetSpotlight.pfRow.chalitHouse !==
                              selectedPlanetSpotlight.pfRow.house
                                ? ` (Chalit H${selectedPlanetSpotlight.pfRow.chalitHouse})`
                                : ''}
                            </p>
                            <p className="text-xs text-[#5C5449]">
                              {selectedPlanetSpotlight.pfRow.dignity}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                              Nakshatra
                            </p>
                            <p className="text-sm font-semibold text-[#3D3830] mt-0.5">
                              {selectedPlanetSpotlight.pfRow.nakshatra}
                            </p>
                            {selectedPlanetSpotlight.pfRow.pada && (
                              <p className="text-xs text-[#5C5449]">
                                Pada {selectedPlanetSpotlight.pfRow.pada}
                              </p>
                            )}
                          </div>

                          <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                              D9 Navamsa
                            </p>
                            <p className="text-sm font-semibold text-[#3D3830] mt-0.5">
                              {selectedPlanetSpotlight.pfRow.d9Sign}
                              {selectedPlanetSpotlight.pfRow.d9House
                                ? ` · H${selectedPlanetSpotlight.pfRow.d9House}`
                                : ''}
                            </p>
                            <p className="text-xs text-[#5C5449]">
                              {selectedPlanetSpotlight.pfRow.d9Dignity}
                            </p>
                          </div>
                        </div>

                        {selectedPlanetSpotlight.flags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedPlanetSpotlight.flags.map((flag) => (
                              <span
                                key={flag}
                                className="inline-flex items-center rounded-lg border border-[#92775B]/30 bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold text-[#5C5449]"
                              >
                                {flag}
                              </span>
                            ))}
                          </div>
                        )}

                        {selectedPlanetSpotlight.summary && (
                          <p className="text-base text-[#3D3830] leading-relaxed">
                            {selectedPlanetSpotlight.summary}
                          </p>
                        )}

                        {selectedPlanetSpotlight.layerAFact && (
                          <div className="text-xs sm:text-sm text-[#5C5449] space-y-1">
                            <p>
                              <strong className="text-[#3D3830]">Avasthas: </strong>
                              {selectedPlanetSpotlight.layerAFact.baladiAvastha} /{' '}
                              {selectedPlanetSpotlight.layerAFact.jagradadiAvastha} /{' '}
                              {selectedPlanetSpotlight.layerAFact.deeptaadiAvastha}
                            </p>
                            {selectedPlanetSpotlight.layerAFact.aspectsHouses.length > 0 && (
                              <p>
                                <strong className="text-[#3D3830]">Aspects Houses: </strong>
                                {selectedPlanetSpotlight.layerAFact.aspectsHouses
                                  .map((h) => `H${h}`)
                                  .join(', ')}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <Link
                            to={buildExploreVideosUrl({
                              profileId: loadedProfile?.id,
                              lens: 'my_chart',
                              category: 'planets',
                            })}
                            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[#92775B]/40 bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#7A634C] hover:bg-[#E9DDCA]/55 transition-colors whitespace-nowrap"
                          >
                            <PlayCircle className="h-4 w-4 text-[#92775B]" />
                            <span>Explore Planet Videos</span>
                          </Link>
                          <Link
                            to={buildAskCouncilUrl({
                              profileId: loadedProfile?.id,
                              prompt: `Interpret ${selectedPlanetSpotlight.pfRow.planet} in ${selectedPlanetSpotlight.pfRow.sign} House ${selectedPlanetSpotlight.pfRow.house} (${selectedPlanetSpotlight.pfRow.nakshatra}${
                                selectedPlanetSpotlight.pfRow.pada
                                  ? ` Pada ${selectedPlanetSpotlight.pfRow.pada}`
                                  : ''
                              }, ${selectedPlanetSpotlight.pfRow.dignity}) in ${profileLabel}'s chart.`,
                              entityRef: selectedPlanetSpotlight.pfRow.factRef,
                            })}
                            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap"
                          >
                            <MessageSquare className="h-4 w-4" />
                            <span>Ask Council about {selectedPlanetSpotlight.pfRow.planet}</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                <PlanetsDetailView
                  vm={vm}
                  chart={chart}
                  dossier={dossier}
                  profileId={loadedProfile?.id}
                  profileLabel={profileLabel}
                  isAiHeroSynthesis={isAiHeroSynthesis}
                  selectedPlanet={activePlanet}
                />
              </div>
            )}

            {/* 5. HOUSES PAGE */}
            {validTopic.slug === 'houses' && (
              <HousesDetailView
                vm={vm}
                chart={chart}
                dossier={dossier}
                profileId={loadedProfile?.id}
                profileLabel={profileLabel}
                isAiHeroSynthesis={isAiHeroSynthesis}
              />
            )}

            {/* 6. YOGAS & STRENGTHS PAGE */}
            {validTopic.slug === 'yogas-strengths' && (
              <StrengthsDetailView
                vm={vm}
                chart={chart}
                dossier={dossier}
                profileId={loadedProfile?.id}
                profileLabel={profileLabel}
                isAiHeroSynthesis={isAiHeroSynthesis}
              />
            )}

            {/* 7. DOSHAS & WEAKNESSES PAGE */}
            {validTopic.slug === 'doshas-weaknesses' && (
              <ChallengesDetailView
                vm={vm}
                chart={chart}
                dossier={dossier}
                profileId={loadedProfile?.id}
                profileLabel={profileLabel}
                isAiHeroSynthesis={isAiHeroSynthesis}
              />
            )}

            {/* 8. UNIQUE PATTERNS PAGE */}
            {validTopic.slug === 'unique-patterns' && (
              <SpecialPatternsDetailView
                vm={vm}
                chart={chart}
                dossier={dossier}
                profileId={loadedProfile?.id}
                profileLabel={profileLabel}
                isAiHeroSynthesis={isAiHeroSynthesis}
              />
            )}

            {/* Observatory Footer */}
            <footer className="rounded-3xl bg-[#E9DDCA]/70 border border-[#92775B]/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                  Practitioner Observatory
                </p>
                <p className="text-sm sm:text-base text-[#3D3830] font-medium">
                  Want deep Shadbala, KP Significators, Vargas D1–D60, or Audit Logs?
                </p>
              </div>
              <Link
                to={`/app/intelligence${loadedProfile?.id ? `/${encodeURIComponent(loadedProfile.id)}` : ''}`}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
              >
                <Compass className="h-4 w-4 text-[#E9DDCA]" />
                <span>Open Chart Intelligence</span>
              </Link>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
};

export default LifePortraitExplorationPage;
