import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Layers,
  RefreshCw,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from './CustomSelect';
import { VimshottariDashaExplorer } from './dasha/VimshottariDashaExplorer';
import type { CompiledChartJson } from './ChartViewer';
import { buildChartInsightsViewModel } from '../../lib/chartInsightsViewModel';
import InsightsOverviewPanel from './insights/InsightsOverviewPanel';
import {
  ChallengesDetailView,
  HousesDetailView,
  NavamsaDetailView,
  PlanetsDetailView,
  SpecialPatternsDetailView,
  StrengthsDetailView,
} from './insights/InsightsDetailTabs';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_NATAL_DOSSIER_V3,
  PREVIEW_PROFILES,
} from './previewFixtures';

type InsightSectionId =
  | 'overview'
  | 'strengths'
  | 'challenges'
  | 'planets'
  | 'houses'
  | 'navamsa'
  | 'special_patterns'
  | 'life_chapters';

const INSIGHT_SECTIONS: Array<{ id: InsightSectionId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'strengths', label: 'Strengths' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'planets', label: 'Planets' },
  { id: 'houses', label: 'Houses' },
  { id: 'navamsa', label: 'Navamsa' },
  { id: 'special_patterns', label: 'Special Patterns' },
  { id: 'life_chapters', label: 'Dasha' },
];

function normalizeTabParam(rawTab: string | null): InsightSectionId {
  if (!rawTab) return 'overview';
  if (rawTab === 'yogas') return 'strengths';
  if (rawTab === 'dasha') return 'life_chapters';
  const match = INSIGHT_SECTIONS.find((s) => s.id === rawTab);
  return match ? match.id : 'overview';
}

export interface ChartInsightsDossierV3 {
  version: number;
  generated_at: string;
  layer_a: {
    schema_version: 'natal_truth_v1';
    birth_time_sensitivity: {
      lagna_near_sandhi: boolean;
      d9_or_d10_boundary_risk: boolean;
      kp_sublord_minute_sensitive: boolean;
      caution_note: string | null;
    };
    snapshot_scores: {
      overall_natal_power_0_100: number;
      stability_index_0_10: number;
      career_potential_0_10: number;
      wealth_potential_0_10: number;
      marriage_support_0_10: number;
      health_resilience_0_10: number;
      d9_amplification_0_10: number;
      chart_archetype_label: string;
    };
    lagnesh_profile: {
      ascendant_sign: string;
      ascendant_degree_maturity: string;
      lagnesh: string;
      health_score_0_100: number;
      d1_state: string;
      d9_state: string;
      core_implication: string;
    };
    command_hierarchy: {
      top_powerhouse_planets: Array<{
        planet: string;
        composite_health_0_100: number;
        authority_index_0_10: number;
        why_dominant: string;
        primary_domains: string[];
      }>;
      vulnerable_or_afflicted_planets: Array<{
        planet: string;
        composite_health_0_100: number;
        primary_vulnerability: string;
        offset_or_protection: string;
      }>;
      dispositor_backbone: {
        final_dispositor_or_loop: string;
        bhava_chalit_shifts: string[];
        net_control_note: string;
      };
    };
    validated_yogas: Array<{
      name: string;
      classification: string;
      formula_proof: string;
      ysi_score_0_110: number;
      status: string;
      domains: string[];
      real_world_expression: string;
    }>;
    suppressed_or_cosmetic_yogas: Array<{
      name: string;
      reason_downgraded: string;
    }>;
    doshas_and_hidden_risks: Array<{
      name: string;
      severity_0_10: number;
      d1_trigger: string;
      d9_status: string;
      offset_present: string;
      domains: string[];
    }>;
    house_promises: Record<
      string,
      {
        score: number;
        sav: number;
        kp_verdict: string;
        note: string;
      }
    >;
    special_points_summary: {
      indu_lagna: string;
      shri_lagna: string;
      khara_64_moon: string;
      khara_64_lagna: string;
      khara_22_lagna: string;
      badhaka_note: string;
      kendradhipati_notes: string[];
    };
    domain_pre_audits: {
      marriage: {
        structural_verdict: string;
        positive_weights_0_100: number;
        friction_weights_0_100: number;
        d1_vs_d9_contrast: string;
        priority_rule_triggered: string;
        key_anchors: string[];
      };
      career: {
        structural_verdict: string;
        positive_weights_0_100: number;
        friction_weights_0_100: number;
        d1_vs_d10_contrast: string;
        best_mode: string;
        key_anchors: string[];
      };
      wealth: {
        structural_verdict: string;
        positive_weights_0_100: number;
        friction_weights_0_100: number;
        d2_hora_and_al_note: string;
        indu_shri_lagna_note: string;
        leakage_flags: string[];
      };
      health_and_mind: {
        physical_resilience: string;
        mental_pattern: string;
        key_anchors: string[];
      };
      foreign_and_relocation: {
        promise_level: string;
        key_anchors: string[];
      };
    };
    unresolved_contradictions: string[];
    ascendant_fact?: {
      factRef: string;
      sign: string;
      signIndex: number;
      degreeInSign: number;
      dms: string;
      nakshatra: string;
      pada: number;
      nakshatraLord: string;
      signLord: string;
      lagnesh: string;
      d9Sign: string;
      d9SignIndex: number;
      isGandanta: boolean;
      isSandhi: boolean;
      isPushkaraNavamsha: boolean;
      isPushkaraBhaga: boolean;
      isMrityuBhaga: boolean;
      mrityuBhagaDegree: number | null;
      sourceChart?: 'D1';
    };
    planetary_facts?: Array<{
      factRef: string;
      planet: string;
      sign: string;
      signIndex: number;
      house: number;
      chalitHouse: number;
      degreeInSign: number;
      dms: string;
      nakshatra: string;
      pada: number;
      nakshatraLord: string;
      signDispositor: string;
      nakshatraDispositor: string;
      dignity: string;
      isExalted: boolean;
      isDebilitated: boolean;
      isOwnSign: boolean;
      isNeechaBhanga: boolean;
      isRetrograde: boolean;
      isCombust: boolean;
      sunSeparationDeg: number | null;
      combustionOrbDeg: number | null;
      inGrahaYuddha: boolean;
      grahaYuddhaWith: string[];
      baladiAvastha: string;
      jagradadiAvastha: string;
      deeptaadiAvastha: string;
      isVargottama: boolean;
      isGandanta: boolean;
      isPushkaraNavamsha: boolean;
      isPushkaraBhaga: boolean;
      isMrityuBhaga: boolean;
      mrityuBhagaDegree: number | null;
      functionalNature: string;
      functionalRoles: string[];
      aspectsHouses: number[];
      aspectsPlanets: string[];
      conjunctWith: string[];
      conjunctionsWithOrbs: Array<{ planet: string; orbDeg: number }>;
      shadbalaVirupas: number | null;
      ashtakavargaBindusTotal: number | null;
      sourceChart?: 'D1';
    }>;
    house_lordships?: Array<{
      factRef: string;
      house: number;
      houseSign: string;
      houseSignIndex: number;
      lordPlanet: string;
      lordPlacedInHouse: number;
      lordPlacedInSign: string;
      lordDignity: string;
      lordFunctionalRoles: string[];
      occupants: string[];
      aspectedByPlanets: string[];
      mutualAspectWithLordPlanets: string[];
    }>;
    aspects_matrix?: {
      planet_to_planet?: Array<{
        factRef: string;
        from: string;
        to: string;
        houseFrom: number;
        houseTo: number;
        isMutual: boolean;
      }>;
      planet_to_house?: Array<{
        factRef: string;
        planet: string;
        house: number;
      }>;
      mutual_aspects: Array<{
        factRef: string;
        planets: [string, string];
      }>;
      conjunctions: Array<{
        factRef: string;
        house: number;
        sign: string;
        planets: string[];
        pairsWithOrbs: Array<{ pair: [string, string]; orbDeg: number }>;
      }>;
      graha_yuddha: Array<{
        factRef: string;
        planets: [string, string];
        orbDeg: number;
        sign: string;
        house: number;
      }>;
      parivartana_exchanges: Array<{
        factRef: string;
        planets: [string, string];
        houses: [number, number];
        signs: [string, string];
      }>;
    };
    elemental_guna_modality_counts?: {
      scope: 'ascendant_and_9_planets';
      elements: Record<'Fire' | 'Earth' | 'Air' | 'Water', number>;
      modalities: Record<'Movable' | 'Fixed' | 'Dual', number>;
      gunas: Record<'Sattva' | 'Rajas' | 'Tamas', number>;
    };
    d1_lord_in_varga_house?: Array<{
      factRef: string;
      indexKey: string;
      d1House: number;
      lordPlanet: string;
      varga: string;
      vargaHouse: number;
      vargaSign: string;
      vargaSignIndex?: number;
      vargaDignity: string;
    }>;
    varga_lord_d1_nakshatra?: Array<{
      factRef: string;
      indexKey: string;
      varga: string;
      vargaHouse: number;
      vargaHouseSign: string;
      lordPlanet: string;
      d1Nakshatra: string;
      d1Pada: number;
      d1NakshatraLord: string;
      d1House: number;
      d1Sign: string;
      sourceChart?: 'D1';
    }>;
    karaka_placements?: {
      karakas: Array<{
        factRef: string;
        code: string;
        title: string;
        planet: string;
        degreeInSign: number;
        dms: string;
        d1Sign: string;
        d1House: number;
        d1Nakshatra: string;
        d1Pada: number;
        d9Sign: string;
        d9House: number;
        karakamshaSign: string;
        sourceChart?: 'D1';
      }>;
      arudhas: Array<{
        factRef: string;
        code: string;
        padaSign: string;
        houseFromLagna: number;
      }>;
    };
    fact_index?: Record<string, string>;
  };
  layer_b?: {
    core_identity_summary?: string;
    top_3_structural_tensions?: string[];
    active_life_arc?: string;
    d1_d9_contrast?: string;
    ascendant_degree_maturity?: string;
    bhava_chalit_shifts?: string;
    d2_hora_and_al_note?: string;
    indu_shri_lagna_note?: string;
    key_latent_yogas_if_triggered?: string[];
    anti_hype_caveats?: string[];
    narrative_kernel?: string;
    model_used?: string;
    generated_by?: 'llm' | 'deterministic_fallback';
  } | null;
  western_dossier?: Record<string, unknown> | null;
  insights_investigation?: InsightsInvestigationClient | null;
  insights_bundle?: InsightsBundleClient | null;
  stage2_verification?: Stage2VerificationReportClient | null;
  methodology_version?: number;
  investigation_model?: string | null;
  understanding_model?: string | null;
}

export type InsightVerificationStatus =
  | 'verified_deterministic'
  | 'ai_investigated'
  | 'rejected_fact_mismatch';

export interface InsightInvestigationItem {
  id: string;
  title: string;
  category:
    | 'yoga'
    | 'dosha'
    | 'hidden_weakness'
    | 'special_formation'
    | 'contradiction_resolved'
    | 'functional_priority';
  involvedPlanets: string[];
  citedFactRefs: string[];
  qualificationNotes: string;
  mitigatingConditions: string[];
  verificationStatus: InsightVerificationStatus;
  rejectionReason?: string | null;
}

export interface InsightsInvestigationClient {
  ysis_or_formations_version?: string;
  yogas: InsightInvestigationItem[];
  doshas: InsightInvestigationItem[];
  hidden_weaknesses: InsightInvestigationItem[];
  special_formations: InsightInvestigationItem[];
  contradictions_resolved: InsightInvestigationItem[];
  functional_priorities: InsightInvestigationItem[];
  verification_summary?: {
    total_checked: number;
    verified_deterministic: number;
    ai_investigated: number;
    rejected_count: number;
    latency_ms: number;
  };
}

export interface Stage2VerificationReportClient {
  passed: boolean;
  checkedCount: number;
  strippedClaimsCount: number;
  strippedDetails: string[];
  latencyMs: number;
}

export interface InsightsBundleClient {
  chart_at_a_glance: string;
  natural_strengths: Array<{
    id: string;
    title: string;
    summary: string;
    citedFactRefs: string[];
  }>;
  areas_to_navigate: Array<{
    id: string;
    title: string;
    summary: string;
    safeguard: string;
    citedFactRefs: string[];
  }>;
  formation_insights_by_id: Record<
    string,
    {
      summary: string;
      practical_guidance: string;
      citedFactRefs: string[];
      verificationStatus: InsightVerificationStatus;
    }
  >;
  dosha_insights_by_id: Record<
    string,
    {
      summary: string;
      mitigating_context: string;
      practical_safeguard: string;
      citedFactRefs: string[];
    }
  >;
  planet_summaries_by_name: Record<string, string>;
  house_summaries_by_num: Record<string, string>;
  navamsa_summary: string;
  life_areas: {
    career: string;
    wealth: string;
    relationships: string;
    health_and_mind: string;
    growth_and_relocation: string;
  };
  final_synthesis: string;
  suggested_questions_by_id: Record<string, string[]>;
}

interface ProfileSummaryItem {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  birth_date?: string | null;
  birth_city?: string | null;
  birth_country?: string | null;
  is_activated?: boolean;
  natal_dossier_version?: number | null;
}

interface LoadedProfileDetail extends ProfileSummaryItem {
  chart_json?: CompiledChartJson | null;
  natal_truth_dossier_json?: ChartInsightsDossierV3 | null;
}

const ChartInsightsPage: React.FC = () => {
  const { isPreviewMode, getAccessToken } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const hasSharedProfilesCtx = Boolean(activeProfileCtx);
  const navigate = useNavigate();
  const { profileId: routeProfileId } = useParams<{ profileId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryProfileId = searchParams.get('profileId');
  const rawQueryTab = searchParams.get('tab');
  const queryTab = useMemo(() => normalizeTabParam(rawQueryTab), [rawQueryTab]);

  const [profiles, setProfiles] = useState<ProfileSummaryItem[]>(() =>
    hasSharedProfilesCtx
      ? (activeProfileCtx?.profiles as ProfileSummaryItem[]) || []
      : isPreviewMode
      ? PREVIEW_PROFILES
      : []
  );
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    () =>
      routeProfileId ||
      queryProfileId ||
      activeProfileCtx?.activeProfileId ||
      (isPreviewMode ? PREVIEW_PROFILES[0]?.id || 'preview-prof-1' : '')
  );
  const [loadedProfile, setLoadedProfile] = useState<LoadedProfileDetail | null>(() =>
    isPreviewMode
      ? {
          ...PREVIEW_PROFILES[0],
          chart_json: PREVIEW_CHART_JSON,
          natal_truth_dossier_json: PREVIEW_NATAL_DOSSIER_V3,
          natal_dossier_version: 3,
        }
      : null
  );
  const [loadingProfiles, setLoadingProfiles] = useState(
    hasSharedProfilesCtx ? Boolean(activeProfileCtx?.isLoading) : !isPreviewMode
  );
  const [loadingDetail, setLoadingDetail] = useState(!isPreviewMode);
  const [compilingInsights, setCompilingInsights] = useState(false);
  const [staleMethodology, setStaleMethodology] = useState(false);
  const [currentMethodologyVersion, setCurrentMethodologyVersion] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<InsightSectionId>(() =>
    normalizeTabParam(rawQueryTab)
  );

  const autoCompiledIdsRef = useRef<Set<string>>(new Set());
  const detailCacheRef = useRef<
    Map<
      string,
      {
        profile: LoadedProfileDetail;
        staleMethodology: boolean;
        currentMethodologyVersion: number | null;
      }
    >
  >(new Map());
  const prevCtxProfileIdRef = useRef<string>(activeProfileCtx?.activeProfileId || '');

  // Sync URL params cleanly (both explicit route/query overrides and Back/Forward ?tab= transitions)
  useEffect(() => {
    if (routeProfileId && routeProfileId !== selectedProfileId) {
      setSelectedProfileId(routeProfileId);
    } else if (!routeProfileId && queryProfileId && queryProfileId !== selectedProfileId) {
      setSelectedProfileId(queryProfileId);
    }
  }, [routeProfileId, queryProfileId, selectedProfileId]);

  useEffect(() => {
    setActiveTab(queryTab);
  }, [queryTab]);

  // 1. Reuse ActiveProfileContext metadata when present (only fall back to /api/profiles if absent)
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
        if (routeProfileId) {
          const nextSearch = rawQueryTab ? `?tab=${encodeURIComponent(activeTab)}` : '';
          navigate(`/app/insights/${encodeURIComponent(ctxId)}${nextSearch}`, { replace: true });
        }
      }
      return;
    }

    if (!selectedProfileId && list.length > 0) {
      const desired =
        (routeProfileId && list.find((p) => p.id === routeProfileId)?.id) ||
        (queryProfileId && list.find((p) => p.id === queryProfileId)?.id) ||
        (ctxId && list.find((p) => p.id === ctxId)?.id) ||
        list.find((p) => p.is_default)?.id ||
        list[0].id;
      if (desired) {
        setSelectedProfileId(desired);
      }
    }
  }, [
    activeProfileCtx,
    activeTab,
    errorMsg,
    navigate,
    queryProfileId,
    rawQueryTab,
    routeProfileId,
    selectedProfileId,
  ]);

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
            (routeProfileId && list.find((p) => p.id === routeProfileId)?.id) ||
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
  }, [hasSharedProfilesCtx, isPreviewMode, getAccessToken, routeProfileId, queryProfileId]);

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
              profile: {
                ...cached.profile,
                natal_truth_dossier_json: data.natal_truth_dossier_json,
                natal_dossier_version: data.natal_dossier_version ?? 3,
              },
              staleMethodology: false,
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
          setProfiles((prev) =>
            prev.map((p) =>
              p.id === targetProfileId
                ? { ...p, natal_dossier_version: data.natal_dossier_version ?? 3 }
                : p
            )
          );
          setStaleMethodology(false);
          setErrorMsg(null);
        } else if (!isAutoLazy) {
          setErrorMsg(data.error || 'Could not refresh Chart Insights.');
        }
      } catch {
        if (!isAutoLazy) setErrorMsg('Network error while refreshing Chart Insights.');
      } finally {
        setCompilingInsights(false);
      }
    },
    [getAccessToken, isPreviewMode]
  );

  // 2. Load Selected Profile Detail + Lazy First-Open v3 Generation (using in-memory detailCacheRef)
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
      setStaleMethodology(false);
      setCurrentMethodologyVersion(null);
      setLoadingDetail(false);
      return;
    }
    if (!selectedProfileId) {
      setLoadingDetail(false);
      return;
    }
    const cached = detailCacheRef.current.get(selectedProfileId);
    if (cached) {
      setLoadedProfile(cached.profile);
      setStaleMethodology(cached.staleMethodology);
      setCurrentMethodologyVersion(cached.currentMethodologyVersion);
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
          profile?: LoadedProfileDetail;
          staleMethodology?: boolean;
          currentMethodologyVersion?: number;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !data.profile) {
          setErrorMsg(data.error || 'Unable to load chart profile details.');
          setLoadedProfile(null);
          setStaleMethodology(false);
          return;
        }
        const staleFlag = Boolean(data.staleMethodology);
        const methVer =
          typeof data.currentMethodologyVersion === 'number'
            ? data.currentMethodologyVersion
            : null;
        detailCacheRef.current.set(selectedProfileId, {
          profile: data.profile,
          staleMethodology: staleFlag,
          currentMethodologyVersion: methVer,
        });
        setLoadedProfile(data.profile);
        setStaleMethodology(staleFlag);
        setCurrentMethodologyVersion(methVer);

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
        if (active) setErrorMsg('Unable to load Chart Insights right now.');
      } finally {
        if (active) setLoadingDetail(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isPreviewMode, selectedProfileId, getAccessToken, recomputeDossier]);

  const handleSelectTab = useCallback(
    (tabId: InsightSectionId) => {
      setActiveTab(tabId);
      const next = new URLSearchParams(searchParams);
      if (tabId === 'overview') {
        next.delete('tab');
      } else {
        next.set('tab', tabId);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleProfileChange = (nextId: string) => {
    prevCtxProfileIdRef.current = nextId;
    setSelectedProfileId(nextId);
    activeProfileCtx?.setActiveProfileId(nextId);
    const nextSearch = activeTab !== 'overview' ? `?tab=${encodeURIComponent(activeTab)}` : '';
    navigate(`/app/insights/${encodeURIComponent(nextId)}${nextSearch}`);
  };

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
  const layerB = dossier?.layer_b ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;
  const profileLabel =
    loadedProfile?.short_name || loadedProfile?.name || 'Selected Profile';
  const isAiHeroSynthesis = Boolean(
    (insightsBundle &&
      dossier?.understanding_model &&
      dossier.understanding_model !== 'deterministic' &&
      dossier.understanding_model !== 'deterministic_fallback') ||
      layerB?.generated_by === 'llm'
  );

  const vm = useMemo(() => {
    if (!chart) return null;
    return buildChartInsightsViewModel({ dossier, chart });
  }, [dossier, chart]);

  // Empty / Unloaded State
  if (!loadingProfiles && profiles.length === 0 && !isPreviewMode) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#E9DDCA] border border-[#92775B]/25 flex items-center justify-center text-[#7A634C]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
            Add a Birth Profile to Unlock Chart Insights
          </h1>
          <p className="text-base text-[#5C5449] max-w-lg mx-auto leading-relaxed">
            Chart Insights translates your verified placements, strengths, challenges, Navamsa D9 shifts, and interactive Vimshottari Life Chapters into clear, grounded guidance.
          </p>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#7A634C] px-6 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#65513E] transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            <span>Create Birth Profile</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 min-w-0">
      {/* HEADER BAR + PROFILE SWITCHER + TRUE TABS */}
      <header className="border-b border-[#3D3830]/12 pb-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-cc-display text-3xl sm:text-4xl md:text-5xl font-semibold text-[#3D3830] tracking-[-0.025em]">
              Chart Insights
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
            {profileOptions.length > 0 && (
              <div className="w-full sm:w-64">
                <CustomSelect
                  value={selectedProfileId}
                  onChange={handleProfileChange}
                  options={profileOptions}
                  placeholder="Select profile"
                  ariaLabel="Select birth profile for Chart Insights"
                />
              </div>
            )}

            {!isPreviewMode && selectedProfileId && (
              <button
                type="button"
                disabled={compilingInsights || loadingDetail}
                onClick={() => void recomputeDossier(selectedProfileId, false)}
                title={
                  staleMethodology
                    ? `Methodology${currentMethodologyVersion !== null ? ` v${currentMethodologyVersion}` : ''} update available`
                    : 'Refresh chart insights'
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#92775B]/35 bg-[#FDFBF7] px-4 py-2.5 text-sm font-medium text-[#3D3830] hover:bg-[#E9DDCA]/60 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 text-[#92775B] ${compilingInsights ? 'animate-spin' : ''}`}
                />
                <span>
                  {compilingInsights
                    ? 'Refreshing…'
                    : staleMethodology
                    ? 'Refresh Insights · Update'
                    : 'Refresh Insights'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* True Tab-Switching Journal Bar */}
        <nav
          role="tablist"
          aria-label="Chart Insights tabs"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {INSIGHT_SECTIONS.map((sec) => {
            const isActive = activeTab === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(sec.id)}
                className={`min-h-[42px] shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#7A634C] text-[#FAF7F2]'
                    : 'bg-[#E9DDCA]/65 text-[#5C5449] hover:text-[#3D3830] hover:bg-[#E9DDCA]'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Error / Compiling States */}
      {errorMsg && (
        <div className="rounded-2xl border border-[#A45E50]/35 bg-[#F2E5DE] px-5 py-4 text-base text-[#844539] flex flex-wrap items-center justify-between gap-3">
          <span>{errorMsg}</span>
          {selectedProfileId && !isPreviewMode && (
            <button
              type="button"
              onClick={() => void recomputeDossier(selectedProfileId, false)}
              className="min-h-[40px] rounded-full bg-[#A45E50] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#8B4D41] cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {(loadingDetail || compilingInsights) && (
        <div className="rounded-2xl border border-[#C0A36C]/40 bg-[#F5EBD6] px-5 py-4 flex items-center gap-3 text-base text-[#3D3830]">
          <RefreshCw className="h-4 w-4 animate-spin text-[#7A634C] shrink-0" />
          <span>
            {compilingInsights
              ? 'Compiling verified Chart Insights for your profile…'
              : 'Loading chart profile…'}
          </span>
        </div>
      )}

      {!loadingDetail && loadedProfile && !chart && (
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-8 text-center space-y-3">
          <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
            Chart Not Compiled Yet
          </h2>
          <p className="text-base text-[#5C5449] max-w-lg mx-auto leading-relaxed">
            Open Birth Charts to compile {profileLabel}’s astronomical positions, or update their birth details.
          </p>
          <Link
            to="/app/profiles"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#7A634C] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#65513E]"
          >
            <span>Open Birth Charts</span>
          </Link>
        </div>
      )}

      {/* TAB PANEL CONTENT — ONLY SELECTED TAB RENDERS BELOW HEADER */}
      {chart && vm && (
        <div role="tabpanel" className="space-y-6">
          {/* ===============================================================
              TAB 1: OVERVIEW (7-Part Journal Report)
             =============================================================== */}
          {activeTab === 'overview' && (
            <InsightsOverviewPanel
              vm={vm}
              chart={chart}
              dossier={dossier}
              profileId={loadedProfile?.id}
              profileLabel={profileLabel}
              birthDate={loadedProfile?.birth_date}
              isAiHeroSynthesis={isAiHeroSynthesis}
              onSelectTab={handleSelectTab}
            />
          )}

          {activeTab === 'strengths' && (
            <StrengthsDetailView
              vm={vm}
              chart={chart}
              dossier={dossier}
              profileId={loadedProfile?.id}
              profileLabel={profileLabel}
              isAiHeroSynthesis={isAiHeroSynthesis}
            />
          )}

          {activeTab === 'challenges' && (
            <ChallengesDetailView
              vm={vm}
              chart={chart}
              dossier={dossier}
              profileId={loadedProfile?.id}
              profileLabel={profileLabel}
              isAiHeroSynthesis={isAiHeroSynthesis}
            />
          )}

          {activeTab === 'planets' && (
            <PlanetsDetailView
              vm={vm}
              chart={chart}
              dossier={dossier}
              profileId={loadedProfile?.id}
              profileLabel={profileLabel}
              isAiHeroSynthesis={isAiHeroSynthesis}
            />
          )}

          {activeTab === 'houses' && (
            <HousesDetailView
              vm={vm}
              chart={chart}
              dossier={dossier}
              profileId={loadedProfile?.id}
              profileLabel={profileLabel}
              isAiHeroSynthesis={isAiHeroSynthesis}
            />
          )}

          {activeTab === 'navamsa' && (
            <NavamsaDetailView
              vm={vm}
              chart={chart}
              dossier={dossier}
              profileId={loadedProfile?.id}
              profileLabel={profileLabel}
              isAiHeroSynthesis={isAiHeroSynthesis}
            />
          )}

          {activeTab === 'special_patterns' && (
            <SpecialPatternsDetailView
              vm={vm}
              chart={chart}
              dossier={dossier}
              profileId={loadedProfile?.id}
              profileLabel={profileLabel}
              isAiHeroSynthesis={isAiHeroSynthesis}
            />
          )}

          {/* ===============================================================
              TAB 8: LIFE CHAPTERS (Untouched VimshottariDashaExplorer)
             =============================================================== */}
          {activeTab === 'life_chapters' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                    Planetary Timing Arc (Birth to Age 80+)
                  </p>
                  <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                    Dasha — Interactive Vimshottari Explorer
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C5449]">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#92775B]" />
                    <span>Mahadasha › Antardasha › Pratyantardasha</span>
                  </div>
                  <Link
                    to="/app/timing/time-tracker"
                    className="inline-flex items-center gap-1 font-semibold text-[#7A634C] hover:text-[#3D3830] underline underline-offset-4 transition-colors"
                  >
                    <span>Open in Time Tracker →</span>
                  </Link>
                </div>
              </div>

              <VimshottariDashaExplorer
                variant="comprehensive"
                chart={chart}
                profileId={loadedProfile?.id}
                profileName={profileLabel}
                birthDate={loadedProfile?.birth_date}
                chartVersion={chart.meta?.ayanamsha}
              />
            </section>
          )}

          {/* Footer link to deep practitioner Chart Intelligence */}
          <footer className="rounded-3xl bg-[#E9DDCA]/70 border border-[#92775B]/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A634C]">
                Practitioner Observatory
              </p>
              <p className="text-base text-[#3D3830] font-medium">
                Want deep Shadbala, KP Significators, Vargas D1–D60, or Audit Logs?
              </p>
            </div>
            <Link
              to={`/app/intelligence${loadedProfile?.id ? `/${encodeURIComponent(loadedProfile.id)}` : ''}`}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#7A634C] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#65513E] transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="h-4 w-4 text-[#E9DDCA]" />
              <span>Open Chart Intelligence</span>
            </Link>
          </footer>
        </div>
      )}
    </div>
  );
};

export default ChartInsightsPage;
