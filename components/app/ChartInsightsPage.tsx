import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  MessageSquare,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import CustomSelect, { type CustomSelectOption } from './CustomSelect';
import { VimshottariDashaExplorer } from './dasha/VimshottariDashaExplorer';
import type { CompiledChartJson } from './ChartViewer';
import {
  buildAskCouncilUrl,
  buildExploreVideosUrl,
  formatOrdinal,
  getPlanetColorTheme,
} from '../../lib/vimshottariHelpers';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_NATAL_DOSSIER_V3,
  PREVIEW_PROFILES,
} from './previewFixtures';

type InsightSectionId =
  | 'overview'
  | 'yogas'
  | 'challenges'
  | 'planets'
  | 'houses'
  | 'navamsa'
  | 'special_patterns'
  | 'life_chapters';

const INSIGHT_SECTIONS: Array<{ id: InsightSectionId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'yogas', label: 'Yogas' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'planets', label: 'Planets' },
  { id: 'houses', label: 'Houses' },
  { id: 'navamsa', label: 'Navamsa' },
  { id: 'special_patterns', label: 'Special Patterns' },
  { id: 'life_chapters', label: 'Life Chapters' },
];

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

interface InsightFindingCardProps {
  title: string;
  subtitle?: string;
  summary: string;
  practicalGuidance?: string;
  badgeText?: string;
  accentColor?: string;
  truthSource?: 'verified_engine' | 'verified_deterministic' | 'ai_investigated' | 'ai_synthesis';
  tone?: 'neutral' | 'emerald' | 'terracotta' | 'brass';
  technicalLines?: string[];
  factRefs?: string[];
  factIndex?: Record<string, string>;
  suggestedQuestions?: Array<{ label: string; url: string }>;
  exploreVideosUrl?: string;
  askCouncilUrl?: string;
}

const InsightFindingCard: React.FC<InsightFindingCardProps> = ({
  title,
  subtitle,
  summary,
  practicalGuidance,
  badgeText,
  accentColor,
  truthSource = 'verified_engine',
  tone = 'neutral',
  technicalLines = [],
  factRefs = [],
  factIndex,
  suggestedQuestions = [],
  exploreVideosUrl,
  askCouncilUrl,
}) => {
  const [expanded, setExpanded] = useState(false);

  const toneBorder =
    tone === 'emerald'
      ? 'border-[#2D6A4F]/25'
      : tone === 'terracotta'
      ? 'border-[#7A3E36]/25'
      : tone === 'brass'
      ? 'border-[#B8965A]/35'
      : 'border-[#3D3830]/14';

  const badgeTone =
    tone === 'emerald'
      ? 'bg-[#2D6A4F]/10 text-[#2D6A4F]'
      : tone === 'terracotta'
      ? 'bg-[#7A3E36]/10 text-[#7A3E36]'
      : tone === 'brass'
      ? 'bg-[#B8965A]/15 text-[#775B2B]'
      : 'bg-[#EAE3D7] text-[#3D3830]';

  const resolvedFacts = useMemo(() => {
    if (!factIndex || factRefs.length === 0) return [];
    return factRefs
      .map((ref) => ({
        ref,
        value: factIndex[ref] || null,
      }))
      .filter((x): x is { ref: string; value: string } => Boolean(x.value));
  }, [factIndex, factRefs]);

  const hasTechnicalDetails = technicalLines.length > 0 || resolvedFacts.length > 0 || factRefs.length > 0;

  return (
    <article
      className={`rounded-3xl bg-[#FDFBF7] border ${toneBorder} p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            {subtitle && (
              <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#8B7355]">
                {subtitle}
              </p>
            )}
            <h3 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] leading-snug flex items-center gap-2">
              {accentColor && (
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: accentColor }}
                  aria-hidden="true"
                />
              )}
              <span>{title}</span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {badgeText && (
              <span
                className={`rounded-lg px-2.5 py-1 font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${badgeTone}`}
              >
                {badgeText}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-1 text-[11px] font-medium text-[#5C5449] whitespace-nowrap">
              {truthSource === 'ai_investigated' ? (
                <>
                  <Sparkles className="h-3 w-3 text-[#B8965A]" />
                  <span>AI Investigated</span>
                </>
              ) : truthSource === 'ai_synthesis' ? (
                <>
                  <Sparkles className="h-3 w-3 text-[#B8965A]" />
                  <span>AI Synthesis</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3 text-[#2D6A4F]" />
                  <span>Verified Engine</span>
                </>
              )}
            </span>
          </div>
        </div>

        <p className="text-base text-[#5C5449] leading-relaxed">{summary}</p>
        {practicalGuidance && (
          <p className="text-base text-[#3D3830] leading-relaxed rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3.5 py-2.5">
            <strong className="font-semibold text-[#3D3830]">Guidance:</strong> {practicalGuidance}
          </p>
        )}
        {suggestedQuestions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {suggestedQuestions.slice(0, 2).map((sq, idx) => (
              <Link
                key={idx}
                to={sq.url}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/30 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F7F0E2] transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                <span>{sq.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {hasTechnicalDetails && expanded && (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5 text-sm text-[#5C5449]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
            Technical Proof &amp; Chart Citations
          </p>
          {technicalLines.map((line, i) => (
            <p key={i} className="leading-relaxed text-[#3D3830]">
              {line}
            </p>
          ))}
          {resolvedFacts.length > 0 && (
            <div className="pt-2 border-t border-[#3D3830]/10 space-y-1">
              {resolvedFacts.map((rf) => (
                <div key={rf.ref} className="text-xs font-mono text-[#5C5449] break-words">
                  <span className="font-semibold text-[#3D3830]">{rf.ref}:</span> {rf.value}
                </div>
              ))}
            </div>
          )}
          {resolvedFacts.length === 0 && factRefs.length > 0 && (
            <p className="text-xs font-mono text-[#8B8275] break-words">
              Refs: {factRefs.join(', ')}
            </p>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-2.5">
        {hasTechnicalDetails ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors cursor-pointer"
          >
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            <span>{expanded ? 'Hide Technical Proof' : 'View Technical Proof & Citations'}</span>
          </button>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-2">
          {exploreVideosUrl && (
            <Link
              to={exploreVideosUrl}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap"
            >
              <PlayCircle className="h-3.5 w-3.5 text-[#B8965A]" />
              <span>Explore Videos</span>
            </Link>
          )}
          {askCouncilUrl && (
            <Link
              to={askCouncilUrl}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Ask Council</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

function kpVerdictTone(verdict: string): 'emerald' | 'terracotta' | 'brass' | 'neutral' {
  if (verdict === 'supportive') return 'emerald';
  if (verdict === 'obstructed' || verdict === 'delayed') return 'terracotta';
  if (verdict === 'conditional') return 'brass';
  return 'neutral';
}

const ChartInsightsPage: React.FC = () => {
  const { isPreviewMode, getAccessToken } = useAuth();
  const navigate = useNavigate();
  const { profileId: routeProfileId } = useParams<{ profileId?: string }>();
  const [searchParams] = useSearchParams();
  const queryProfileId = searchParams.get('profileId');
  const queryTab = searchParams.get('tab') as InsightSectionId | null;

  const [profiles, setProfiles] = useState<ProfileSummaryItem[]>(() =>
    isPreviewMode ? PREVIEW_PROFILES : []
  );
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    () =>
      routeProfileId ||
      queryProfileId ||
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
  const [loadingProfiles, setLoadingProfiles] = useState(!isPreviewMode);
  const [loadingDetail, setLoadingDetail] = useState(!isPreviewMode);
  const [compilingInsights, setCompilingInsights] = useState(false);
  const [staleMethodology, setStaleMethodology] = useState(false);
  const [currentMethodologyVersion, setCurrentMethodologyVersion] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<InsightSectionId>(
    queryTab && INSIGHT_SECTIONS.some((s) => s.id === queryTab) ? queryTab : 'overview'
  );
  const [showSuppressedYogas, setShowSuppressedYogas] = useState(false);

  const autoCompiledIdsRef = useRef<Set<string>>(new Set());
  const scrolledTabRef = useRef<string | null>(null);

  // Sync URL param updates cleanly
  useEffect(() => {
    if (routeProfileId && routeProfileId !== selectedProfileId) {
      setSelectedProfileId(routeProfileId);
    } else if (!routeProfileId && queryProfileId && queryProfileId !== selectedProfileId) {
      setSelectedProfileId(queryProfileId);
    }
  }, [routeProfileId, queryProfileId, selectedProfileId]);

  useEffect(() => {
    if (queryTab && INSIGHT_SECTIONS.some((s) => s.id === queryTab)) {
      setActiveSection(queryTab);
      scrolledTabRef.current = null;
    }
  }, [queryTab]);

  // 1. Load Profile Summaries
  useEffect(() => {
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
  }, [isPreviewMode, getAccessToken, routeProfileId, queryProfileId]);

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

  // 2. Load Selected Profile Detail + Lazy First-Open v3 Generation
  useEffect(() => {
    if (isPreviewMode) {
      setLoadedProfile({
        ...PREVIEW_PROFILES[0],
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
        setLoadedProfile(data.profile);
        setStaleMethodology(Boolean(data.staleMethodology));
        setCurrentMethodologyVersion(
          typeof data.currentMethodologyVersion === 'number'
            ? data.currentMethodologyVersion
            : null
        );

        // Preserve any existing valid v3 bundle cleanly; trigger lazy generation only if missing/older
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

  // Smooth jump on `?tab=life_chapters` etc. once content finishes loading
  useEffect(() => {
    if (!queryTab || loadingDetail || !loadedProfile?.chart_json) return;
    if (scrolledTabRef.current === queryTab) return;
    const el = document.getElementById(`insight-section-${queryTab}`);
    if (el) {
      scrolledTabRef.current = queryTab;
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [queryTab, loadingDetail, loadedProfile]);

  const handleJumpSection = (sectionId: InsightSectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(`insight-section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleProfileChange = (nextId: string) => {
    setSelectedProfileId(nextId);
    const nextSearch = queryTab ? `?tab=${encodeURIComponent(queryTab)}` : '';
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
  const layerA = dossier?.layer_a ?? null;
  const layerB = dossier?.layer_b ?? null;
  const insightsInvestigation = dossier?.insights_investigation ?? null;
  const insightsBundle = dossier?.insights_bundle ?? null;
  const factIndex = layerA?.fact_index;
  const profileLabel =
    loadedProfile?.short_name || loadedProfile?.name || 'Selected Profile';
  const isAiHeroSynthesis = Boolean(
    (insightsBundle &&
      dossier?.understanding_model &&
      dossier.understanding_model !== 'deterministic' &&
      dossier.understanding_model !== 'deterministic_fallback') ||
      layerB?.generated_by === 'llm'
  );

  type ChartWithOptionalHealth = CompiledChartJson & {
    planetaryHealth?: Array<{
      planet: string;
      totalScore: number;
      tier: string;
      factors?: string[];
    }>;
  };
  const chartWithHealth = chart as ChartWithOptionalHealth | null;

  // Derived data cleanly memoized from Layer A + chart_json
  const influentialPlanets = useMemo(() => {
    const map = new Map<
      string,
      { planet: string; score: number; grade?: string; note: string }
    >();
    if (chartWithHealth?.planetaryHealth && chartWithHealth.planetaryHealth.length > 0) {
      for (const row of chartWithHealth.planetaryHealth) {
        map.set(row.planet, {
          planet: row.planet,
          score: Math.round(row.totalScore),
          grade: row.tier,
          note: row.factors?.[0] || 'Structural dignity & varga balance',
        });
      }
    }
    for (const p of layerA?.command_hierarchy?.top_powerhouse_planets || []) {
      if (!map.has(p.planet)) {
        map.set(p.planet, {
          planet: p.planet,
          score: Math.round(p.composite_health_0_100),
          note: p.why_dominant,
        });
      }
    }
    for (const p of layerA?.command_hierarchy?.vulnerable_or_afflicted_planets || []) {
      if (!map.has(p.planet)) {
        map.set(p.planet, {
          planet: p.planet,
          score: Math.round(p.composite_health_0_100),
          note: p.primary_vulnerability,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.score - a.score);
  }, [chartWithHealth?.planetaryHealth, layerA]);

  const exaltDebilRows = useMemo(() => {
    const facts = layerA?.planetary_facts || [];
    return facts.filter((pf) => pf.isExalted || pf.isDebilitated || pf.isOwnSign || pf.isNeechaBhanga);
  }, [layerA]);

  const navamsaRows = useMemo(() => {
    const facts = layerA?.planetary_facts || [];
    const d1ToD9 = (layerA?.d1_lord_in_varga_house || []).filter(
      (x) => x.varga === 'D9'
    );
    const d9LordNak = (layerA?.varga_lord_d1_nakshatra || []).filter(
      (x) => x.varga === 'D9'
    );
    const d9Planets = chart?.vargas?.D9?.placements || [];
    return {
      vargottama: facts.filter((f) => f.isVargottama),
      d1ToD9,
      d9LordNak,
      d9Planets,
    };
  }, [layerA, chart?.vargas?.D9?.placements]);

  const specialFormationItems = useMemo(() => {
    const facts = layerA?.planetary_facts || [];
    const asc = layerA?.ascendant_fact;
    const pushkara: string[] = [];
    const gandanta: string[] = [];
    const mrityu: string[] = [];
    const combust: string[] = [];

    if (asc?.isPushkaraNavamsha || asc?.isPushkaraBhaga) {
      pushkara.push(
        `Ascendant (${asc.sign} ${asc.dms}) holds ${
          asc.isPushkaraBhaga ? 'Pushkara Bhaga' : 'Pushkara Navamsha'
        } nourishment.`
      );
    }
    if (asc?.isGandanta) {
      gandanta.push(`Ascendant (${asc.sign} ${asc.dms}) sits near a Gandanta water-fire junction.`);
    }
    if (asc?.isMrityuBhaga) {
      mrityu.push(`Ascendant touches Mrityu Bhaga sensitive degree (${asc.dms}).`);
    }

    for (const pf of facts) {
      if (pf.isPushkaraNavamsha || pf.isPushkaraBhaga) {
        pushkara.push(
          `${pf.planet} in ${pf.sign} H${pf.house} (${pf.dms}) gains ${
            pf.isPushkaraBhaga ? 'Pushkara Bhaga' : 'Pushkara Navamsha'
          } grace.`
        );
      }
      if (pf.isGandanta) {
        gandanta.push(
          `${pf.planet} (${pf.sign} ${pf.dms} · H${pf.house}) sits in Gandanta junction degree.`
        );
      }
      if (pf.isMrityuBhaga) {
        mrityu.push(
          `${pf.planet} (${pf.sign} ${pf.dms} · H${pf.house}) sits on Mrityu Bhaga degree (${
            pf.mrityuBhagaDegree ?? 'sensitive'
          }°).`
        );
      }
      if (pf.isCombust) {
        combust.push(
          `${pf.planet} combust within ${
            pf.sunSeparationDeg !== null ? `${pf.sunSeparationDeg.toFixed(1)}°` : 'orb'
          } of the Sun (H${pf.house}).`
        );
      }
    }

    const stelliums: Array<{
      id: string;
      house: number;
      sign: string;
      planets: string[];
      factRef: string;
      orbsSummary: string;
    }> = [];
    const matrixConjunctions = layerA?.aspects_matrix?.conjunctions || [];
    for (const conj of matrixConjunctions) {
      if (conj.planets.length >= 3) {
        stelliums.push({
          id: `stellium_h${conj.house}_${conj.sign.toLowerCase()}`,
          house: conj.house,
          sign: conj.sign,
          planets: conj.planets,
          factRef: conj.factRef,
          orbsSummary: conj.pairsWithOrbs
            .map((po) => `${po.pair[0]}–${po.pair[1]} ${po.orbDeg.toFixed(1)}°`)
            .join(', '),
        });
      }
    }
    if (stelliums.length === 0 && facts.length > 0) {
      const byHouseSign = new Map<string, { house: number; sign: string; planets: string[]; factRef: string }>();
      for (const pf of facts) {
        const key = `${pf.house}:${pf.sign}`;
        const existing = byHouseSign.get(key) || {
          house: pf.house,
          sign: pf.sign,
          planets: [],
          factRef: pf.factRef,
        };
        existing.planets.push(pf.planet);
        byHouseSign.set(key, existing);
      }
      for (const entry of byHouseSign.values()) {
        if (entry.planets.length >= 3) {
          stelliums.push({
            id: `stellium_h${entry.house}_${entry.sign.toLowerCase()}`,
            house: entry.house,
            sign: entry.sign,
            planets: entry.planets,
            factRef: entry.factRef,
            orbsSummary: '',
          });
        }
      }
    }

    return { pushkara, gandanta, mrityu, combust, stelliums };
  }, [layerA]);

  // Empty / Unloaded State
  if (!loadingProfiles && profiles.length === 0 && !isPreviewMode) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/10 flex items-center justify-center text-[#B8965A]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
            Add a Birth Profile to Unlock Chart Insights
          </h1>
          <p className="text-base text-[#5C5449] max-w-lg mx-auto leading-relaxed">
            Chart Insights translates your verified placements, Yogas, Houses, Navamsa D9 shifts, and interactive Vimshottari Life Chapters into clear, grounded guidance.
          </p>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            <span>Create Birth Profile</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 min-w-0">
      {/* HEADER BAR + PROFILE SWITCHER */}
      <header className="border-b border-[#3D3830]/10 pb-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8B7355]">
              Personal Vedic Reading · Observatory Insights
            </p>
            <h1 className="font-cc-display text-3xl sm:text-4xl md:text-5xl font-semibold text-[#3D3830] tracking-[-0.025em]">
              Chart Insights
            </h1>
            <p className="text-base text-[#5C5449] max-w-2xl leading-relaxed">
              Plain-English insights anchored in deterministic Sidereal calculations, expandable technical proof, and interactive Vimshottari life chapters.
            </p>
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
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#3D3830]/18 bg-[#FDFBF7] px-4 py-2.5 text-sm font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 text-[#B8965A] ${compilingInsights ? 'animate-spin' : ''}`}
                />
                <span>{compilingInsights ? 'Refreshing…' : 'Refresh Insights'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sticky Horizontal Scrollable Section Navigation */}
        <nav
          aria-label="Chart Insights sections"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {INSIGHT_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleJumpSection(sec.id)}
                className={`min-h-[40px] shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#25221E] text-[#F4EFE6]'
                    : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Error / Compiling Banners */}
      {errorMsg && (
        <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-5 py-4 text-sm text-[#7A3E36] flex flex-wrap items-center justify-between gap-3">
          <span>{errorMsg}</span>
          {selectedProfileId && !isPreviewMode && (
            <button
              type="button"
              onClick={() => void recomputeDossier(selectedProfileId, false)}
              className="rounded-full bg-[#7A3E36] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {(loadingDetail || compilingInsights) && (
        <div className="rounded-3xl border border-[#B8965A]/30 bg-[#F7F0E2] px-5 py-4 flex items-center gap-3 text-sm text-[#3D3830]">
          <RefreshCw className="h-4 w-4 animate-spin text-[#B8965A] shrink-0" />
          <span>
            {compilingInsights
              ? 'Compiling verified v3 Chart Insights & relational citations for your profile…'
              : 'Loading chart profile…'}
          </span>
        </div>
      )}

      {staleMethodology && !isPreviewMode && !compilingInsights && !loadingDetail && Boolean(chart) && (
        <div className="rounded-3xl border border-[#B8965A]/40 bg-[#F7F0E2] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#775B2B]">
              Update available
              {currentMethodologyVersion !== null ? ` · Methodology v${currentMethodologyVersion}` : ''}
            </p>
            <p className="text-base text-[#3D3830] leading-relaxed">
              Your existing Chart Insights remain ready below. Refresh anytime to apply the latest insights methodology.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void recomputeDossier(selectedProfileId, false)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 text-[#B8965A]" />
            <span>Refresh Insights</span>
          </button>
        </div>
      )}

      {!loadingDetail && loadedProfile && !chart && (
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-8 text-center space-y-3">
          <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
            Chart Not Compiled Yet
          </h2>
          <p className="text-base text-[#5C5449] max-w-lg mx-auto">
            Open Birth Charts to compile {profileLabel}’s astronomical positions, or update their birth details.
          </p>
          <Link
            to="/app/profiles"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2]"
          >
            <span>Open Birth Charts</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* MAIN BENTO CONTENT */}
      {chart && (
        <div className="space-y-12">
          {/* ===============================================================
              SECTION 1: OVERVIEW
             =============================================================== */}
          <section id="insight-section-overview" className="scroll-mt-6 space-y-6">
            {/* Warm Obsidian Hero: YOUR CHART AT A GLANCE */}
            <div className="rounded-3xl bg-[#25221E] text-[#F4EFE6] p-6 sm:p-8 shadow-[0_20px_44px_-24px_rgba(37,34,30,0.45)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B8965A]">
                    Your Chart at a Glance · {profileLabel}
                  </p>
                  <h2 className="font-cc-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#F4EFE6]">
                    {layerA?.snapshot_scores?.chart_archetype_label ||
                      `${layerA?.lagnesh_profile?.ascendant_sign || 'Vedic'} Chart Profile`}
                  </h2>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#F4EFE6]/15 bg-[#2F2B26] px-3 py-1.5 text-xs font-medium text-[#E6D3B3]">
                  {isAiHeroSynthesis ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span>AI Synthesis</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span>Deterministic Synthesis</span>
                    </>
                  )}
                </span>
              </div>

              <p className="text-base sm:text-lg text-[#EAE3D7] leading-relaxed max-w-4xl">
                {insightsBundle?.chart_at_a_glance ||
                  layerB?.narrative_kernel ||
                  layerB?.core_identity_summary ||
                  layerA?.lagnesh_profile?.core_implication ||
                  'Your verified Sidereal chart architecture blends Ascendant dignity, planetary placements, and Navamsa maturation.'}
              </p>

              {/* Key Triad + Quick Actions */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#F4EFE6]/12">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#C7BFA9]">
                  {chart.planets?.find((p) => p.name === 'Ascendant') && (
                    <span>
                      Ascendant:{' '}
                      <strong className="text-[#F4EFE6]">
                        {chart.planets.find((p) => p.name === 'Ascendant')?.sign}{' '}
                        {chart.planets.find((p) => p.name === 'Ascendant')?.dms}
                      </strong>
                    </span>
                  )}
                  {chart.planets?.find((p) => p.name === 'Moon') && (
                    <span>
                      Moon:{' '}
                      <strong className="text-[#F4EFE6]">
                        {chart.planets.find((p) => p.name === 'Moon')?.sign} (
                        {chart.planets.find((p) => p.name === 'Moon')?.nakshatra})
                      </strong>
                    </span>
                  )}
                  {chart.planets?.find((p) => p.name === 'Sun') && (
                    <span>
                      Sun:{' '}
                      <strong className="text-[#F4EFE6]">
                        {chart.planets.find((p) => p.name === 'Sun')?.sign}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={buildExploreVideosUrl({
                      profileId: loadedProfile?.id,
                      lens: 'my_chart',
                      category: 'ascendant',
                    })}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#F4EFE6]/25 bg-[#2F2B26] px-4 py-2 text-xs font-semibold text-[#F4EFE6] hover:bg-[#3A352E] transition-colors whitespace-nowrap"
                  >
                    <PlayCircle className="h-3.5 w-3.5 text-[#B8965A]" />
                    <span>Explore Videos</span>
                  </Link>
                  <Link
                    to={buildAskCouncilUrl({
                      profileId: loadedProfile?.id,
                      prompt: `Give me an executive overview of ${profileLabel}'s chart strengths, primary tensions, and active priorities.`,
                      entityRef: 'overview:chart-summary',
                    })}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#B8965A] px-4 py-2 text-xs font-semibold text-[#25221E] hover:bg-[#CAA76A] transition-colors whitespace-nowrap"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Ask Council</span>
                  </Link>
                </div>
              </div>

              {layerA?.birth_time_sensitivity?.caution_note && (
                <div className="rounded-2xl border border-[#B8965A]/40 bg-[#2F2B26] px-4 py-3 text-base text-[#E6D3B3] flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-[#B8965A] shrink-0 mt-1" />
                  <span>
                    <strong>Birth-Time Sensitivity:</strong>{' '}
                    {layerA.birth_time_sensitivity.caution_note}
                  </span>
                </div>
              )}
            </div>

            {/* Emerald Natural Strengths vs Terracotta Areas to Navigate */}
            {(layerA || insightsBundle) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-3xl bg-[#FDFBF7] border border-[#2D6A4F]/25 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-8 w-8 rounded-xl bg-[#2D6A4F]/12 text-[#2D6A4F] flex items-center justify-center">
                        <ShieldCheck className="h-4 w-4" />
                      </span>
                      <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                        Natural Strengths
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-[#2D6A4F]">Supportive Pillars</span>
                  </div>

                  <ul className="space-y-3 text-base text-[#5C5449] leading-relaxed">
                    {insightsBundle?.natural_strengths?.length ? (
                      insightsBundle.natural_strengths.slice(0, 4).map((ns) => {
                        const followups = insightsBundle.suggested_questions_by_id?.[ns.id] || [];
                        return (
                          <li
                            key={ns.id}
                            className="rounded-2xl bg-[#EBF4EE]/60 border border-[#2D6A4F]/15 p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-[#21523C]">{ns.title}</strong>
                              {ns.citedFactRefs[0] && (
                                <span className="font-mono text-[11px] font-medium text-[#2D6A4F] whitespace-nowrap">
                                  {ns.citedFactRefs[0]}
                                </span>
                              )}
                            </div>
                            <p className="text-base text-[#3D3830] leading-relaxed">{ns.summary}</p>
                            {followups[0] && (
                              <Link
                                to={buildAskCouncilUrl({
                                  profileId: loadedProfile?.id,
                                  prompt: followups[0],
                                  entityRef: ns.citedFactRefs[0] || `strength:${ns.id}`,
                                  formationId: ns.id,
                                })}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F] hover:underline"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>{followups[0]}</span>
                              </Link>
                            )}
                          </li>
                        );
                      })
                    ) : (
                      <>
                        {(layerA?.command_hierarchy?.top_powerhouse_planets || [])
                          .slice(0, 3)
                          .map((tp) => (
                            <li
                              key={tp.planet}
                              className="rounded-2xl bg-[#EBF4EE]/60 border border-[#2D6A4F]/15 p-4"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <strong className="text-[#21523C]">{tp.planet} Authority</strong>
                                <span className="font-mono tabular-nums text-xs font-semibold text-[#2D6A4F]">
                                  Index {Math.round(tp.composite_health_0_100)}/100
                                </span>
                              </div>
                              <p className="text-base text-[#3D3830] leading-relaxed">
                                {tp.why_dominant}
                              </p>
                            </li>
                          ))}
                        {layerA?.domain_pre_audits?.career && (
                          <li className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-4 text-base text-[#3D3830] leading-relaxed">
                            <strong className="text-[#2D6A4F]">Career Direction:</strong>{' '}
                            {layerA.domain_pre_audits.career.structural_verdict} (
                            {layerA.domain_pre_audits.career.best_mode})
                          </li>
                        )}
                      </>
                    )}
                  </ul>
                </div>

                <div className="rounded-3xl bg-[#FDFBF7] border border-[#7A3E36]/25 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-8 w-8 rounded-xl bg-[#7A3E36]/12 text-[#7A3E36] flex items-center justify-center">
                        <ShieldAlert className="h-4 w-4" />
                      </span>
                      <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                        Areas to Navigate
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-[#7A3E36]">Conscious Growth</span>
                  </div>

                  <ul className="space-y-3 text-base text-[#5C5449] leading-relaxed">
                    {insightsBundle?.areas_to_navigate?.length ? (
                      insightsBundle.areas_to_navigate.slice(0, 4).map((an) => {
                        const followups = insightsBundle.suggested_questions_by_id?.[an.id] || [];
                        return (
                          <li
                            key={an.id}
                            className="rounded-2xl bg-[#F9ECEA]/65 border border-[#7A3E36]/15 p-4 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-[#7A3E36]">{an.title}</strong>
                              {an.citedFactRefs[0] && (
                                <span className="font-mono text-[11px] font-medium text-[#7A3E36] whitespace-nowrap">
                                  {an.citedFactRefs[0]}
                                </span>
                              )}
                            </div>
                            <p className="text-base text-[#3D3830] leading-relaxed">{an.summary}</p>
                            {an.safeguard && (
                              <p className="text-base text-[#5C5449] leading-relaxed">
                                <strong className="text-[#3D3830]">Safeguard:</strong> {an.safeguard}
                              </p>
                            )}
                            {followups[0] && (
                              <Link
                                to={buildAskCouncilUrl({
                                  profileId: loadedProfile?.id,
                                  prompt: followups[0],
                                  entityRef: an.citedFactRefs[0] || `navigate:${an.id}`,
                                  formationId: an.id,
                                })}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A3E36] hover:underline"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>{followups[0]}</span>
                              </Link>
                            )}
                          </li>
                        );
                      })
                    ) : (
                      <>
                        {(layerA?.command_hierarchy?.vulnerable_or_afflicted_planets || [])
                          .slice(0, 2)
                          .map((vp) => (
                            <li
                              key={vp.planet}
                              className="rounded-2xl bg-[#F9ECEA]/65 border border-[#7A3E36]/15 p-4 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <strong className="text-[#7A3E36]">{vp.planet} Sensitivity</strong>
                                <span className="font-mono tabular-nums text-xs font-semibold text-[#7A3E36]">
                                  Index {Math.round(vp.composite_health_0_100)}/100
                                </span>
                              </div>
                              <p className="text-base text-[#3D3830] leading-relaxed">
                                {vp.primary_vulnerability}
                              </p>
                              <p className="text-sm text-[#5C5449]">
                                Balance: {vp.offset_or_protection}
                              </p>
                            </li>
                          ))}
                        {(layerA?.unresolved_contradictions || []).slice(0, 2).map((item, idx) => (
                          <li
                            key={idx}
                            className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-4 text-base text-[#3D3830] leading-relaxed"
                          >
                            {item}
                          </li>
                        ))}
                      </>
                    )}
                  </ul>
                </div>
              </div>
            )}

            {/* Ascendant & Ascendant Lord + Most Influential Planets */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {layerA?.lagnesh_profile && (
                <div className="lg:col-span-5">
                  <InsightFindingCard
                    title={`${layerA.lagnesh_profile.ascendant_sign} Rising · Lord ${layerA.lagnesh_profile.lagnesh}`}
                    subtitle="Ascendant & Ascendant Lord"
                    summary={layerA.lagnesh_profile.core_implication}
                    badgeText={`Lagnesh ${Math.round(layerA.lagnesh_profile.health_score_0_100)}/100`}
                    tone="brass"
                    technicalLines={[
                      `D1 State: ${layerA.lagnesh_profile.d1_state}`,
                      `D9 State: ${layerA.lagnesh_profile.d9_state}`,
                      `Ascendant Degree Maturity: ${layerA.lagnesh_profile.ascendant_degree_maturity}`,
                      layerA.ascendant_fact
                        ? `${layerA.ascendant_fact.sign} ${layerA.ascendant_fact.dms} · ${layerA.ascendant_fact.nakshatra} Pada ${layerA.ascendant_fact.pada} (D9 ${layerA.ascendant_fact.d9Sign})`
                        : '',
                    ].filter(Boolean)}
                    factRefs={layerA.ascendant_fact ? [layerA.ascendant_fact.factRef] : []}
                    factIndex={factIndex}
                    exploreVideosUrl={buildExploreVideosUrl({
                      profileId: loadedProfile?.id,
                      lens: 'my_chart',
                      category: 'ascendant',
                    })}
                    askCouncilUrl={buildAskCouncilUrl({
                      profileId: loadedProfile?.id,
                      prompt: `Explain how ${layerA.lagnesh_profile.ascendant_sign} Ascendant and Lagnesh ${layerA.lagnesh_profile.lagnesh} (${layerA.lagnesh_profile.d1_state}) shape life direction and resilience.`,
                      entityRef: layerA.ascendant_fact?.factRef || 'ascendant:lagnesh',
                    })}
                  />
                </div>
              )}

              {influentialPlanets.length > 0 && (
                <div className="lg:col-span-7 rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                      Structural Balance Ranking
                    </p>
                    <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                      Most Influential Planets
                    </h3>
                    <p className="text-xs text-[#6B6256]">
                      Planetary Health Index (0–100) reflects traditional structural dignity, Shadbala/Ashtakavarga balance &amp; varga support — not empirical predictive probability.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {influentialPlanets.map((row) => {
                      const theme = getPlanetColorTheme(row.planet);
                      return (
                        <div key={row.planet} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-[#3D3830] flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: theme.accent }}
                                aria-hidden="true"
                              />
                              <span>{row.planet}</span>
                            </span>
                            <span className="font-mono tabular-nums text-xs font-semibold text-[#3D3830]">
                              {row.score}/100{row.grade ? ` · ${row.grade}` : ''}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, Math.max(4, row.score))}%`,
                                backgroundColor: theme.bar,
                              }}
                            />
                          </div>
                          <p className="text-xs text-[#6B6256] leading-snug">{row.note}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* ===============================================================
              SECTION 2: YOGAS
             =============================================================== */}
          {layerA && (
            <section id="insight-section-yogas" className="scroll-mt-6 space-y-5 pt-4 border-t border-[#3D3830]/10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                    Classical Planetary Combinations
                  </p>
                  <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                    Most Important Yogas
                  </h2>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#5C5449]">
                  {layerA.validated_yogas.length} validated ·{' '}
                  {layerA.suppressed_or_cosmetic_yogas.length} conditioned
                </span>
              </div>

              {(() => {
                const matchedInvIds = new Set<string>();
                const invYogas = insightsInvestigation?.yogas || [];
                const extraAiYogas: InsightInvestigationItem[] = [];

                const deterministicYogaCards = layerA.validated_yogas.map((yoga, idx) => {
                  const invItem =
                    invYogas.find(
                      (iy) =>
                        iy.id === `yoga_${idx + 1}` ||
                        iy.title.trim().toLowerCase() === yoga.name.trim().toLowerCase()
                    ) || null;
                  if (invItem) matchedInvIds.add(invItem.id);
                  const formationId = invItem?.id || `yoga_${idx + 1}`;
                  const bundleEntry = insightsBundle?.formation_insights_by_id?.[formationId];
                  const status =
                    invItem?.verificationStatus || bundleEntry?.verificationStatus || 'verified_deterministic';
                  const factRefs = bundleEntry?.citedFactRefs?.length
                    ? bundleEntry.citedFactRefs
                    : invItem?.citedFactRefs || [];
                  const entityRef =
                    factRefs[0] || `yoga:${yoga.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                  const questions = (insightsBundle?.suggested_questions_by_id?.[formationId] || []).map(
                    (q) => ({
                      label: q,
                      url: buildAskCouncilUrl({
                        profileId: loadedProfile?.id,
                        prompt: q,
                        entityRef,
                        formationId,
                      }),
                    })
                  );

                  return {
                    key: `${formationId}-${yoga.name}`,
                    title: yoga.name,
                    subtitle: `${yoga.classification} · ${yoga.status}`,
                    summary: bundleEntry?.summary || yoga.real_world_expression,
                    practicalGuidance: bundleEntry?.practical_guidance,
                    badgeText: `YSI ${Math.round(yoga.ysi_score_0_110)}/110`,
                    tone: (yoga.ysi_score_0_110 >= 65 ? 'emerald' : 'brass') as 'emerald' | 'brass',
                    truthSource: (status === 'ai_investigated'
                      ? 'ai_investigated'
                      : 'verified_engine') as 'ai_investigated' | 'verified_engine',
                    technicalLines: [
                      `Formula Proof: ${yoga.formula_proof}`,
                      yoga.domains.length > 0 ? `Active Domains: ${yoga.domains.join(', ')}` : '',
                      invItem?.qualificationNotes && invItem.qualificationNotes !== bundleEntry?.summary
                        ? invItem.qualificationNotes
                        : '',
                    ].filter(Boolean),
                    factRefs,
                    questions,
                    askUrl: buildAskCouncilUrl({
                      profileId: loadedProfile?.id,
                      prompt: `How does ${yoga.name} (${yoga.formula_proof}) manifest in ${profileLabel}'s life, and which Dashas activate it strongest?`,
                      entityRef,
                      formationId,
                    }),
                  };
                });

                for (const iy of invYogas) {
                  if (!matchedInvIds.has(iy.id)) {
                    extraAiYogas.push(iy);
                  }
                }

                const aiYogaCards = extraAiYogas.map((iy) => {
                  const bundleEntry = insightsBundle?.formation_insights_by_id?.[iy.id];
                  const factRefs = bundleEntry?.citedFactRefs?.length
                    ? bundleEntry.citedFactRefs
                    : iy.citedFactRefs || [];
                  const entityRef =
                    factRefs[0] || `yoga:${iy.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                  const questions = (insightsBundle?.suggested_questions_by_id?.[iy.id] || []).map((q) => ({
                    label: q,
                    url: buildAskCouncilUrl({
                      profileId: loadedProfile?.id,
                      prompt: q,
                      entityRef,
                      formationId: iy.id,
                    }),
                  }));
                  return {
                    key: iy.id,
                    title: iy.title,
                    subtitle: iy.involvedPlanets.join(' · ') || 'Investigated Combination',
                    summary: bundleEntry?.summary || iy.qualificationNotes,
                    practicalGuidance: bundleEntry?.practical_guidance,
                    badgeText: iy.involvedPlanets.slice(0, 3).join(' + ') || undefined,
                    tone: 'brass' as const,
                    truthSource: (iy.verificationStatus === 'ai_investigated'
                      ? 'ai_investigated'
                      : 'verified_engine') as 'ai_investigated' | 'verified_engine',
                    technicalLines: [
                      iy.qualificationNotes,
                      ...iy.mitigatingConditions,
                    ].filter(Boolean),
                    factRefs,
                    questions,
                    askUrl: buildAskCouncilUrl({
                      profileId: loadedProfile?.id,
                      prompt: `How does ${iy.title} show up in ${profileLabel}'s chart, and what Dasha periods highlight it?`,
                      entityRef,
                      formationId: iy.id,
                    }),
                  };
                });

                const allYogaCards = [...deterministicYogaCards, ...aiYogaCards];
                if (allYogaCards.length === 0) {
                  return (
                    <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 text-base text-[#5C5449]">
                      This chart expresses strength primarily through individual house lordships and steady dasha pacing rather than dramatic classical Yoga stacks.
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {allYogaCards.map((card) => (
                      <InsightFindingCard
                        key={card.key}
                        title={card.title}
                        subtitle={card.subtitle}
                        summary={card.summary}
                        practicalGuidance={card.practicalGuidance}
                        badgeText={card.badgeText}
                        tone={card.tone}
                        truthSource={card.truthSource}
                        technicalLines={card.technicalLines}
                        factRefs={card.factRefs}
                        factIndex={factIndex}
                        suggestedQuestions={card.questions}
                        exploreVideosUrl={buildExploreVideosUrl({
                          profileId: loadedProfile?.id,
                          lens: 'my_chart',
                          category: 'yogas',
                        })}
                        askCouncilUrl={card.askUrl}
                      />
                    ))}
                  </div>
                );
              })()}

              {layerA.suppressed_or_cosmetic_yogas.length > 0 && (
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/70 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowSuppressedYogas((prev) => !prev)}
                    className="w-full min-h-[44px] px-5 py-3.5 flex items-center justify-between text-sm font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/60 transition-colors cursor-pointer"
                  >
                    <span>
                      Secondary &amp; Conditioned Yogas ({layerA.suppressed_or_cosmetic_yogas.length})
                    </span>
                    {showSuppressedYogas ? (
                      <ChevronUp className="h-4 w-4 text-[#5C5449]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#5C5449]" />
                    )}
                  </button>
                  {showSuppressedYogas && (
                    <div className="px-5 pb-4 pt-1 space-y-2.5 border-t border-[#3D3830]/10">
                      {layerA.suppressed_or_cosmetic_yogas.map((sy) => (
                        <div key={sy.name} className="rounded-xl bg-[#FDFBF7] border border-[#3D3830]/10 p-3.5">
                          <p className="font-semibold text-base text-[#3D3830]">{sy.name}</p>
                          <p className="text-base text-[#5C5449] mt-0.5 leading-relaxed">
                            {sy.reason_downgraded}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* ===============================================================
              SECTION 3: CHALLENGES (DOSHAS + HIDDEN WEAKNESSES + DIGNITIES)
             =============================================================== */}
          {layerA && (
            <section id="insight-section-challenges" className="scroll-mt-6 space-y-5 pt-4 border-t border-[#3D3830]/10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A3E36]">
                  Friction Patterns, Hidden Signals &amp; Dignities
                </p>
                <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                  Challenges, Doshas &amp; Dignity Cancellations
                </h2>
              </div>

              {(() => {
                const matchedDoshaIds = new Set<string>();
                const invDoshas = insightsInvestigation?.doshas || [];
                const deterministicDoshaCards = layerA.doshas_and_hidden_risks.map((dosha, idx) => {
                  const invItem =
                    invDoshas.find(
                      (idItem) =>
                        idItem.id === `dosha_${idx + 1}` ||
                        idItem.title.trim().toLowerCase() === dosha.name.trim().toLowerCase()
                    ) || null;
                  if (invItem) matchedDoshaIds.add(invItem.id);
                  const formationId = invItem?.id || `dosha_${idx + 1}`;
                  const bundleDosha = insightsBundle?.dosha_insights_by_id?.[formationId];
                  const factRefs = bundleDosha?.citedFactRefs?.length
                    ? bundleDosha.citedFactRefs
                    : invItem?.citedFactRefs || [];
                  const entityRef =
                    factRefs[0] || `dosha:${dosha.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                  const questions = (insightsBundle?.suggested_questions_by_id?.[formationId] || []).map(
                    (q) => ({
                      label: q,
                      url: buildAskCouncilUrl({
                        profileId: loadedProfile?.id,
                        prompt: q,
                        entityRef,
                        formationId,
                      }),
                    })
                  );
                  return {
                    key: `${formationId}-${dosha.name}`,
                    title: dosha.name,
                    subtitle: `Domains: ${dosha.domains.join(', ') || 'General'}`,
                    summary:
                      bundleDosha?.summary ||
                      `${dosha.d1_trigger}. Mitigating factor: ${dosha.offset_present}.`,
                    practicalGuidance:
                      bundleDosha?.practical_safeguard || bundleDosha?.mitigating_context,
                    badgeText: `Severity ${dosha.severity_0_10}/10`,
                    tone: (dosha.severity_0_10 >= 6 ? 'terracotta' : 'neutral') as
                      | 'terracotta'
                      | 'neutral',
                    truthSource: (invItem?.verificationStatus === 'ai_investigated'
                      ? 'ai_investigated'
                      : 'verified_engine') as 'ai_investigated' | 'verified_engine',
                    technicalLines: [
                      `D1 Trigger: ${dosha.d1_trigger}`,
                      `D9 Navamsa Status: ${dosha.d9_status}`,
                      `Offset / Protection: ${dosha.offset_present}`,
                      bundleDosha?.mitigating_context &&
                      bundleDosha.mitigating_context !== dosha.offset_present
                        ? `Mitigating Context: ${bundleDosha.mitigating_context}`
                        : '',
                    ].filter(Boolean),
                    factRefs,
                    questions,
                    askUrl: buildAskCouncilUrl({
                      profileId: loadedProfile?.id,
                      prompt: `Help me understand ${dosha.name} in ${profileLabel}'s chart (${dosha.d1_trigger}) without fear or fatalism, focusing on the offset (${dosha.offset_present}).`,
                      entityRef,
                      formationId,
                    }),
                  };
                });

                const extraDoshaCards = invDoshas
                  .filter((idItem) => !matchedDoshaIds.has(idItem.id))
                  .map((idItem) => {
                    const bundleDosha = insightsBundle?.dosha_insights_by_id?.[idItem.id];
                    const factRefs = bundleDosha?.citedFactRefs?.length
                      ? bundleDosha.citedFactRefs
                      : idItem.citedFactRefs || [];
                    const entityRef =
                      factRefs[0] || `dosha:${idItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                    const questions = (insightsBundle?.suggested_questions_by_id?.[idItem.id] || []).map(
                      (q) => ({
                        label: q,
                        url: buildAskCouncilUrl({
                          profileId: loadedProfile?.id,
                          prompt: q,
                          entityRef,
                          formationId: idItem.id,
                        }),
                      })
                    );
                    return {
                      key: idItem.id,
                      title: idItem.title,
                      subtitle: idItem.involvedPlanets.join(' · ') || 'Dosha Signal',
                      summary: bundleDosha?.summary || idItem.qualificationNotes,
                      practicalGuidance:
                        bundleDosha?.practical_safeguard || idItem.mitigatingConditions[0],
                      badgeText: undefined,
                      tone: 'terracotta' as const,
                      truthSource: (idItem.verificationStatus === 'ai_investigated'
                        ? 'ai_investigated'
                        : 'verified_engine') as 'ai_investigated' | 'verified_engine',
                      technicalLines: [
                        idItem.qualificationNotes,
                        ...idItem.mitigatingConditions,
                      ].filter(Boolean),
                      factRefs,
                      questions,
                      askUrl: buildAskCouncilUrl({
                        profileId: loadedProfile?.id,
                        prompt: `Help me understand ${idItem.title} in ${profileLabel}'s chart constructively and practically.`,
                        entityRef,
                        formationId: idItem.id,
                      }),
                    };
                  });

                const allDoshaCards = [...deterministicDoshaCards, ...extraDoshaCards];
                if (allDoshaCards.length === 0) {
                  return (
                    <div className="rounded-3xl border border-[#2D6A4F]/20 bg-[#EBF4EE]/50 p-5 text-base text-[#21523C]">
                      No high-severity classical Dosha signatures detected in this chart’s Layer A structural audit.
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {allDoshaCards.map((card) => (
                      <InsightFindingCard
                        key={card.key}
                        title={card.title}
                        subtitle={card.subtitle}
                        summary={card.summary}
                        practicalGuidance={card.practicalGuidance}
                        badgeText={card.badgeText}
                        tone={card.tone}
                        truthSource={card.truthSource}
                        technicalLines={card.technicalLines}
                        factRefs={card.factRefs}
                        factIndex={factIndex}
                        suggestedQuestions={card.questions}
                        exploreVideosUrl={buildExploreVideosUrl({
                          profileId: loadedProfile?.id,
                          lens: 'my_chart',
                          category: 'yogas',
                        })}
                        askCouncilUrl={card.askUrl}
                      />
                    ))}
                  </div>
                );
              })()}

              {(insightsInvestigation?.hidden_weaknesses?.length ?? 0) > 0 && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7A3E36]">
                      Subtle Chart Sensitivities
                    </p>
                    <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                      Hidden Weaknesses &amp; Safeguards
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {insightsInvestigation!.hidden_weaknesses.map((hw) => {
                      const bundleDosha = insightsBundle?.dosha_insights_by_id?.[hw.id];
                      const factRefs = bundleDosha?.citedFactRefs?.length
                        ? bundleDosha.citedFactRefs
                        : hw.citedFactRefs || [];
                      const entityRef = factRefs[0] || `weakness:${hw.id}`;
                      const questions = (insightsBundle?.suggested_questions_by_id?.[hw.id] || []).map(
                        (q) => ({
                          label: q,
                          url: buildAskCouncilUrl({
                            profileId: loadedProfile?.id,
                            prompt: q,
                            entityRef,
                            formationId: hw.id,
                          }),
                        })
                      );
                      return (
                        <InsightFindingCard
                          key={hw.id}
                          title={hw.title}
                          subtitle={hw.involvedPlanets.join(' · ') || 'Hidden Sensitivity'}
                          summary={bundleDosha?.summary || hw.qualificationNotes}
                          practicalGuidance={
                            bundleDosha?.practical_safeguard ||
                            hw.mitigatingConditions[0] ||
                            bundleDosha?.mitigating_context
                          }
                          tone="neutral"
                          truthSource={
                            hw.verificationStatus === 'ai_investigated'
                              ? 'ai_investigated'
                              : 'verified_engine'
                          }
                          technicalLines={[
                            hw.qualificationNotes,
                            ...hw.mitigatingConditions,
                          ].filter(Boolean)}
                          factRefs={factRefs}
                          factIndex={factIndex}
                          suggestedQuestions={questions}
                          exploreVideosUrl={buildExploreVideosUrl({
                            profileId: loadedProfile?.id,
                            lens: 'my_chart',
                            category: 'special_placements',
                          })}
                          askCouncilUrl={buildAskCouncilUrl({
                            profileId: loadedProfile?.id,
                            prompt: `Walk me through ${hw.title} (${hw.involvedPlanets.join(', ')}) in ${profileLabel}'s chart and how to work with it constructively.`,
                            entityRef,
                            formationId: hw.id,
                          })}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {exaltDebilRows.length > 0 && (
                <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                    Exaltation, Own Sign &amp; Debilitation / Neecha Bhanga
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {exaltDebilRows.map((pf) => (
                      <div
                        key={pf.factRef}
                        className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="font-cc-display text-xl text-[#3D3830]">
                            {pf.planet}
                          </strong>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-lg ${
                              pf.isExalted || pf.isOwnSign
                                ? 'bg-[#2D6A4F]/12 text-[#2D6A4F]'
                                : pf.isNeechaBhanga
                                ? 'bg-[#B8965A]/18 text-[#775B2B]'
                                : 'bg-[#7A3E36]/12 text-[#7A3E36]'
                            }`}
                          >
                            {pf.isNeechaBhanga
                              ? 'Neecha Bhanga'
                              : pf.dignity}
                          </span>
                        </div>
                        <p className="text-base text-[#3D3830]">
                          {pf.sign} · House {pf.house} ({pf.dms})
                        </p>
                        <p className="text-xs text-[#6B6256]">
                          Dispositor: {pf.signDispositor} · Role: {pf.functionalNature}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ===============================================================
              SECTION 4: PLANETS
             =============================================================== */}
          <section id="insight-section-planets" className="scroll-mt-6 space-y-5 pt-4 border-t border-[#3D3830]/10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                D1 Rashi Planetary Hierarchy
              </p>
              <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                Planetary Positions &amp; Dignities
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(layerA?.planetary_facts || []).map((pf) => {
                const pTheme = getPlanetColorTheme(pf.planet);
                const isNode = pf.planet === 'Rahu' || pf.planet === 'Ketu';
                const statusNotes: string[] = [pf.dignity];
                if (pf.isVargottama) statusNotes.push('Vargottama');
                if (pf.isRetrograde) statusNotes.push('Retrograde');
                if (pf.isCombust) statusNotes.push('Combust');
                if (pf.isNeechaBhanga) statusNotes.push('Neecha Bhanga');
                const stage2PlanetSummary = insightsBundle?.planet_summaries_by_name?.[pf.planet];

                return (
                  <InsightFindingCard
                    key={pf.factRef}
                    title={`${pf.planet} in ${pf.sign}`}
                    subtitle={`House ${pf.house} · ${pf.nakshatra} Pada ${pf.pada}`}
                    summary={
                      stage2PlanetSummary ||
                      `${pf.planet} operates as a ${pf.functionalNature.toLowerCase()} influence here (${statusNotes.join(', ')}), disposed by ${pf.signDispositor} and star lord ${pf.nakshatraDispositor}.`
                    }
                    badgeText={pf.dms}
                    accentColor={pTheme.accent}
                    truthSource={
                      stage2PlanetSummary && isAiHeroSynthesis ? 'ai_synthesis' : 'verified_engine'
                    }
                    technicalLines={[
                      `Chalit House: H${pf.chalitHouse} · Functional Roles: ${pf.functionalRoles.join(', ') || 'General'}`,
                      `Avasthas: ${pf.baladiAvastha} / ${pf.jagradadiAvastha} / ${pf.deeptaadiAvastha}`,
                      isNode
                        ? 'Shadbala / Ashtakavarga: N/A (Lunar Node)'
                        : `Shadbala: ${pf.shadbalaVirupas !== null ? `${pf.shadbalaVirupas.toFixed(1)} virupas` : 'N/A'} · Ashtakavarga Total: ${pf.ashtakavargaBindusTotal !== null ? pf.ashtakavargaBindusTotal : 'N/A'}`,
                      pf.aspectsHouses.length > 0
                        ? `Aspects Houses: ${pf.aspectsHouses.map((h) => `H${h}`).join(', ')}`
                        : '',
                      pf.conjunctWith.length > 0
                        ? `Conjunct: ${pf.conjunctWith.join(', ')}`
                        : '',
                    ].filter(Boolean)}
                    factRefs={[pf.factRef]}
                    factIndex={factIndex}
                    exploreVideosUrl={buildExploreVideosUrl({
                      profileId: loadedProfile?.id,
                      lens: 'my_chart',
                      category: 'planets',
                    })}
                    askCouncilUrl={buildAskCouncilUrl({
                      profileId: loadedProfile?.id,
                      prompt: `Interpret ${pf.planet} in ${pf.sign} House ${pf.house} (${pf.nakshatra} Pada ${pf.pada}, ${pf.dignity}) in ${profileLabel}'s chart.`,
                      entityRef: pf.factRef,
                    })}
                  />
                );
              })}
            </div>
          </section>

          {/* ===============================================================
              SECTION 5: HOUSES (12-HOUSE VISUAL BENTO GRID)
             =============================================================== */}
          {layerA && (
            <section id="insight-section-houses" className="scroll-mt-6 space-y-5 pt-4 border-t border-[#3D3830]/10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                    Bhava Capacity &amp; Lordships
                  </p>
                  <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                    12-House Strength &amp; Promise
                  </h2>
                </div>
                <Link
                  to={buildExploreVideosUrl({
                    profileId: loadedProfile?.id,
                    lens: 'my_chart',
                    category: 'houses',
                  })}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3D3830] hover:text-[#B8965A]"
                >
                  <PlayCircle className="h-4 w-4 text-[#B8965A]" />
                  <span>Explore House Videos</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((hNum) => {
                  const promise = layerA.house_promises?.[String(hNum)];
                  const lordship = layerA.house_lordships?.find((l) => l.house === hNum);
                  const tone = kpVerdictTone(promise?.kp_verdict || 'mixed');
                  const borderCls =
                    tone === 'emerald'
                      ? 'border-[#2D6A4F]/25'
                      : tone === 'terracotta'
                      ? 'border-[#7A3E36]/25'
                      : 'border-[#3D3830]/14';

                  return (
                    <div
                      key={hNum}
                      className={`rounded-3xl bg-[#FDFBF7] border ${borderCls} p-5 flex flex-col justify-between gap-3 min-w-0`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.11em] text-[#8B7355]">
                              {formatOrdinal(hNum)} House
                              {lordship ? ` · ${lordship.houseSign}` : ''}
                            </p>
                            <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
                              {lordship
                                ? `Lord ${lordship.lordPlanet} in H${lordship.lordPlacedInHouse}`
                                : `House ${hNum}`}
                            </h3>
                          </div>
                          {promise && (
                            <span className="font-mono tabular-nums text-xs font-semibold rounded-lg bg-[#EAE3D7] px-2.5 py-1 text-[#3D3830] shrink-0">
                              {promise.sav} SAV
                            </span>
                          )}
                        </div>

                        {promise && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="capitalize font-semibold text-[#5C5449]">
                                KP: {promise.kp_verdict}
                              </span>
                              <span className="font-mono tabular-nums text-[#3D3830]">
                                {Math.round(promise.score)}/100
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min(100, Math.max(4, promise.score))}%`,
                                  backgroundColor:
                                    tone === 'emerald'
                                      ? '#2D6A4F'
                                      : tone === 'terracotta'
                                      ? '#7A3E36'
                                      : '#B8965A',
                                }}
                              />
                            </div>
                            <p className="text-base text-[#5C5449] pt-1 leading-relaxed">
                              {insightsBundle?.house_summaries_by_num?.[String(hNum)] ||
                                promise.note}
                            </p>
                          </div>
                        )}

                        {!promise && insightsBundle?.house_summaries_by_num?.[String(hNum)] && (
                          <p className="text-base text-[#5C5449] pt-1 leading-relaxed">
                            {insightsBundle.house_summaries_by_num[String(hNum)]}
                          </p>
                        )}

                        {lordship && (
                          <div className="text-xs text-[#6B6256] space-y-0.5 pt-1">
                            <p>
                              Occupants:{' '}
                              {lordship.occupants.length > 0
                                ? lordship.occupants.join(', ')
                                : 'Unoccupied'}
                            </p>
                            {lordship.aspectedByPlanets.length > 0 && (
                              <p>Drishti from: {lordship.aspectedByPlanets.join(', ')}</p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#3D3830]/10 flex items-center justify-end gap-2">
                        <Link
                          to={buildAskCouncilUrl({
                            profileId: loadedProfile?.id,
                            prompt: `Walk me through ${profileLabel}'s ${formatOrdinal(hNum)} house (${lordship?.houseSign || ''}, lord ${lordship?.lordPlanet || ''} in House ${lordship?.lordPlacedInHouse || ''}, SAV ${promise?.sav ?? 'N/A'}, KP ${promise?.kp_verdict || ''}).`,
                            entityRef: lordship?.factRef || `house:${hNum}`,
                          })}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] hover:text-[#B8965A]"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>Ask Council</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ===============================================================
              SECTION 6: NAVAMSA (D1 vs D9) & JAIMINI KARAKAS
             =============================================================== */}
          {layerA && (
            <section id="insight-section-navamsa" className="scroll-mt-6 space-y-5 pt-4 border-t border-[#3D3830]/10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                    Inner Maturation &amp; Dharma Lens
                  </p>
                  <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                    Navamsa (D1 vs D9) &amp; Jaimini Karakas
                  </h2>
                </div>
                <Link
                  to={buildExploreVideosUrl({
                    profileId: loadedProfile?.id,
                    lens: 'my_chart',
                    category: 'd9',
                  })}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3D3830] hover:text-[#B8965A]"
                >
                  <PlayCircle className="h-4 w-4 text-[#B8965A]" />
                  <span>Explore D9 Videos</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <InsightFindingCard
                  title="D1 Rashi vs D9 Navamsa Synthesis"
                  subtitle="Inner Strength & Relational Continuity"
                  summary={
                    insightsBundle?.navamsa_summary ||
                    layerB?.d1_d9_contrast ||
                    layerA.domain_pre_audits?.marriage?.d1_vs_d9_contrast ||
                    'Compares surface Rashi placements with underlying D9 Navamsa maturation.'
                  }
                  badgeText={`${navamsaRows.vargottama.length} Vargottama`}
                  tone="brass"
                  truthSource={
                    insightsBundle?.navamsa_summary && isAiHeroSynthesis
                      ? 'ai_synthesis'
                      : 'verified_engine'
                  }
                  technicalLines={[
                    navamsaRows.vargottama.length > 0
                      ? `Vargottama Planets (Same sign D1 & D9): ${navamsaRows.vargottama
                          .map((v) => `${v.planet} (${v.sign})`)
                          .join(', ')}`
                      : 'No planets share identical D1 & D9 signs.',
                    `Lagnesh D1 (${layerA.lagnesh_profile.d1_state}) → D9 (${layerA.lagnesh_profile.d9_state})`,
                    ...navamsaRows.d1ToD9.slice(0, 4).map(
                      (row) =>
                        `D1 ${formatOrdinal(row.d1House)} lord ${row.lordPlanet} → D9 House ${row.vargaHouse} (${row.vargaSign}, ${row.vargaDignity})`
                    ),
                  ]}
                  exploreVideosUrl={buildExploreVideosUrl({
                    profileId: loadedProfile?.id,
                    lens: 'my_chart',
                    category: 'd9',
                  })}
                  askCouncilUrl={buildAskCouncilUrl({
                    profileId: loadedProfile?.id,
                    prompt: `Compare ${profileLabel}'s D1 Rashi and D9 Navamsa placements, including Vargottama strength and Lagnesh maturation.`,
                    entityRef: 'varga:D9:comparison',
                  })}
                />

                {layerA.karaka_placements && (
                  <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                          Jaimini Sutras
                        </p>
                        <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                          Chara Karakas &amp; Arudhas
                        </h3>
                      </div>
                      <Link
                        to={buildExploreVideosUrl({
                          profileId: loadedProfile?.id,
                          lens: 'my_chart',
                          category: 'special_placements',
                        })}
                        className="text-xs font-semibold text-[#3D3830] hover:text-[#B8965A]"
                      >
                        Videos →
                      </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {layerA.karaka_placements.karakas.map((k) => (
                        <div
                          key={k.code}
                          className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3.5 py-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#B8965A]">
                              {k.code}
                            </span>
                            <span className="font-mono tabular-nums text-xs text-[#6B6256]">
                              {k.dms}
                            </span>
                          </div>
                          <p className="font-semibold text-base text-[#3D3830] mt-0.5">
                            {k.planet} · {k.title}
                          </p>
                          <p className="text-xs text-[#5C5449] mt-0.5">
                            D1 {k.d1Sign} H{k.d1House} → D9 {k.d9Sign} H{k.d9House}
                          </p>
                        </div>
                      ))}
                    </div>

                    {layerA.karaka_placements.arudhas.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#3D3830]/10 text-xs text-[#5C5449]">
                        {layerA.karaka_placements.arudhas.map((a) => (
                          <span
                            key={a.code}
                            className="rounded-lg bg-[#F1ECE3] px-2.5 py-1 font-mono"
                          >
                            {a.code}: {a.padaSign} (H{a.houseFromLagna})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ===============================================================
              SECTION 7: SPECIAL PATTERNS & FINAL SYNTHESIS
             =============================================================== */}
          {layerA && (
            <section id="insight-section-special_patterns" className="scroll-mt-6 space-y-5 pt-4 border-t border-[#3D3830]/10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  Sensitive Degrees, Exchanges &amp; Synthesis
                </p>
                <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                  Special Formations &amp; Final Synthesis
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 space-y-3">
                  <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                    Sensitive Degrees &amp; Planetary Meetings
                  </h3>
                  <div className="space-y-3 text-base text-[#5C5449] leading-relaxed">
                    {specialFormationItems.pushkara.length > 0 && (
                      <div className="rounded-2xl bg-[#EBF4EE]/60 border border-[#2D6A4F]/15 p-3.5 space-y-1">
                        <p className="font-semibold text-[#21523C]">Pushkara Grace</p>
                        {specialFormationItems.pushkara.map((item, idx) => (
                          <p key={idx} className="text-base text-[#3D3830]">
                            {item}
                          </p>
                        ))}
                      </div>
                    )}
                    {(specialFormationItems.gandanta.length > 0 ||
                      specialFormationItems.mrityu.length > 0 ||
                      specialFormationItems.combust.length > 0) && (
                      <div className="rounded-2xl bg-[#F9ECEA]/55 border border-[#7A3E36]/15 p-3.5 space-y-1.5">
                        <p className="font-semibold text-[#7A3E36]">
                          Gandanta, Mrityu Bhaga &amp; Combustion
                        </p>
                        {specialFormationItems.gandanta.map((item, idx) => (
                          <p key={`g-${idx}`} className="text-base text-[#3D3830]">
                            {item}
                          </p>
                        ))}
                        {specialFormationItems.mrityu.map((item, idx) => (
                          <p key={`m-${idx}`} className="text-base text-[#3D3830]">
                            {item}
                          </p>
                        ))}
                        {specialFormationItems.combust.map((item, idx) => (
                          <p key={`c-${idx}`} className="text-base text-[#3D3830]">
                            {item}
                          </p>
                        ))}
                      </div>
                    )}
                    {specialFormationItems.stelliums.map((st) => (
                      <div
                        key={st.id}
                        className="rounded-2xl bg-[#F7F0E2]/70 border border-[#B8965A]/25 p-3.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-[#3D3830]">
                            Stellium in {st.sign} (House {st.house}): {st.planets.join(' + ')}
                          </p>
                          <Link
                            to={buildAskCouncilUrl({
                              profileId: loadedProfile?.id,
                              prompt: `Explain the ${st.planets.length}-planet Stellium (${st.planets.join(', ')}) in ${st.sign} House ${st.house} for ${profileLabel}.`,
                              entityRef: st.factRef,
                              formationId: st.id,
                            })}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#775B2B] hover:underline whitespace-nowrap"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Ask Council</span>
                          </Link>
                        </div>
                        <p className="text-base text-[#5C5449]">
                          Three or more planets concentrate priorities in {st.sign} House {st.house}.
                        </p>
                        {st.orbsSummary && (
                          <p className="text-xs font-mono text-[#6B6256]">Orbs: {st.orbsSummary}</p>
                        )}
                      </div>
                    ))}
                    {(layerA.aspects_matrix?.graha_yuddha || []).map((gy, idx) => {
                      const fId = `graha_yuddha_${idx + 1}`;
                      return (
                        <div
                          key={gy.factRef || fId}
                          className="rounded-2xl bg-[#F9ECEA]/65 border border-[#7A3E36]/20 p-3.5 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-[#7A3E36]">
                              Graha Yuddha (Planetary War): {gy.planets.join(' vs ')}
                            </p>
                            <Link
                              to={buildAskCouncilUrl({
                                profileId: loadedProfile?.id,
                                prompt: `How does the Graha Yuddha (planetary war) between ${gy.planets.join(' and ')} (${gy.orbDeg.toFixed(2)}° orb in ${gy.sign} House ${gy.house}) work in ${profileLabel}'s chart?`,
                                entityRef: gy.factRef,
                                formationId: fId,
                              })}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A3E36] hover:underline whitespace-nowrap"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>Ask Council</span>
                            </Link>
                          </div>
                          <p className="text-base text-[#3D3830]">
                            Tight proximity within {gy.orbDeg.toFixed(2)}° in {gy.sign} (House {gy.house}) highlights competing priorities requiring conscious balance.
                          </p>
                        </div>
                      );
                    })}
                    {(layerA.aspects_matrix?.mutual_aspects || []).map((ma, idx) => {
                      const fId = `mutual_aspect_${idx + 1}`;
                      return (
                        <div
                          key={ma.factRef || fId}
                          className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-3.5 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-[#3D3830]">
                              Mutual Aspect (Samasaptaka Drishti): {ma.planets[0]} ↔ {ma.planets[1]}
                            </p>
                            <Link
                              to={buildAskCouncilUrl({
                                profileId: loadedProfile?.id,
                                prompt: `Interpret the mutual 7th-aspect link between ${ma.planets[0]} and ${ma.planets[1]} in ${profileLabel}'s chart.`,
                                entityRef: ma.factRef,
                                formationId: fId,
                              })}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3D3830] hover:underline whitespace-nowrap"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>Ask Council</span>
                            </Link>
                          </div>
                          <p className="text-base text-[#5C5449]">
                            Direct mutual planetary dialogue tying {ma.planets[0]} and {ma.planets[1]} themes together.
                          </p>
                        </div>
                      );
                    })}
                    {(layerA.aspects_matrix?.conjunctions || []).map((c, idx) => (
                      <div
                        key={c.factRef}
                        className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-[#3D3830]">
                            House {c.house} Conjunction ({c.sign}): {c.planets.join(' + ')}
                          </p>
                          <Link
                            to={buildAskCouncilUrl({
                              profileId: loadedProfile?.id,
                              prompt: `How do ${c.planets.join(', ')} blend in ${c.sign} House ${c.house} for ${profileLabel}?`,
                              entityRef: c.factRef,
                              formationId: `conjunction_${idx + 1}`,
                            })}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#3D3830] hover:underline whitespace-nowrap"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Ask Council</span>
                          </Link>
                        </div>
                        {c.pairsWithOrbs.length > 0 && (
                          <p className="text-xs font-mono text-[#6B6256]">
                            Orbs:{' '}
                            {c.pairsWithOrbs
                              .map((po) => `${po.pair[0]}–${po.pair[1]} ${po.orbDeg.toFixed(1)}°`)
                              .join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                    {(layerA.aspects_matrix?.parivartana_exchanges || []).map((ex, idx) => (
                      <div
                        key={ex.factRef}
                        className="rounded-2xl bg-[#F7F0E2] border border-[#B8965A]/25 p-3.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <p className="font-semibold text-[#775B2B]">
                          Parivartana Exchange: {ex.planets[0]} ↔ {ex.planets[1]} (Houses{' '}
                          {ex.houses[0]} &amp; {ex.houses[1]})
                        </p>
                        <Link
                          to={buildAskCouncilUrl({
                            profileId: loadedProfile?.id,
                            prompt: `Explain the Parivartana sign exchange between ${ex.planets[0]} (House ${ex.houses[0]}) and ${ex.planets[1]} (House ${ex.houses[1]}) in ${profileLabel}'s chart.`,
                            entityRef: ex.factRef,
                            formationId: `parivartana_${idx + 1}`,
                          })}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#775B2B] hover:underline whitespace-nowrap"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>Ask Council</span>
                        </Link>
                      </div>
                    ))}
                    {(insightsInvestigation?.special_formations || [])
                      .filter(
                        (sf) =>
                          !/^(parivartana|graha yuddha)/i.test(sf.title)
                      )
                      .map((sf) => {
                        const sfBundle = insightsBundle?.formation_insights_by_id?.[sf.id];
                        const entityRef = sf.citedFactRefs?.[0] || `formation:${sf.id}`;
                        return (
                          <div
                            key={sf.id}
                            className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-3.5 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-[#3D3830]">{sf.title}</p>
                              <Link
                                to={buildAskCouncilUrl({
                                  profileId: loadedProfile?.id,
                                  prompt: `Tell me more about ${sf.title} in ${profileLabel}'s chart.`,
                                  entityRef,
                                  formationId: sf.id,
                                })}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#3D3830] hover:underline whitespace-nowrap"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>Ask Council</span>
                              </Link>
                            </div>
                            <p className="text-base text-[#5C5449]">
                              {sfBundle?.summary || sf.qualificationNotes}
                            </p>
                          </div>
                        );
                      })}
                  </div>
                </div>

                <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 space-y-4">
                  <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
                    Special Points &amp; Domain Synthesis
                  </h3>
                  <div className="space-y-2.5 text-base text-[#5C5449] leading-relaxed">
                    <p>
                      <strong className="text-[#3D3830]">Indu Lagna:</strong>{' '}
                      {layerA.special_points_summary.indu_lagna}
                    </p>
                    <p>
                      <strong className="text-[#3D3830]">Shri Lagna:</strong>{' '}
                      {layerA.special_points_summary.shri_lagna}
                    </p>
                    <p>
                      <strong className="text-[#3D3830]">Badhaka Principle:</strong>{' '}
                      {layerA.special_points_summary.badhaka_note}
                    </p>
                    {layerA.special_points_summary.kendradhipati_notes.length > 0 && (
                      <p>
                        <strong className="text-[#3D3830]">Kendradhipati Notes:</strong>{' '}
                        {layerA.special_points_summary.kendradhipati_notes.join('; ')}
                      </p>
                    )}
                    <div className="pt-3 border-t border-[#3D3830]/10 space-y-2">
                      {insightsBundle?.life_areas ? (
                        <>
                          <p>
                            <strong className="text-[#3D3830]">Career:</strong>{' '}
                            {insightsBundle.life_areas.career}
                          </p>
                          <p>
                            <strong className="text-[#3D3830]">Wealth:</strong>{' '}
                            {insightsBundle.life_areas.wealth}
                          </p>
                          <p>
                            <strong className="text-[#3D3830]">Relationships:</strong>{' '}
                            {insightsBundle.life_areas.relationships}
                          </p>
                          <p>
                            <strong className="text-[#3D3830]">Mind &amp; Resilience:</strong>{' '}
                            {insightsBundle.life_areas.health_and_mind}
                          </p>
                          <p>
                            <strong className="text-[#3D3830]">Growth &amp; Relocation:</strong>{' '}
                            {insightsBundle.life_areas.growth_and_relocation}
                          </p>
                        </>
                      ) : (
                        <>
                          <p>
                            <strong className="text-[#3D3830]">Marriage Audit:</strong>{' '}
                            {layerA.domain_pre_audits.marriage.structural_verdict}
                          </p>
                          <p>
                            <strong className="text-[#3D3830]">Wealth Audit:</strong>{' '}
                            {layerA.domain_pre_audits.wealth.structural_verdict}
                          </p>
                          <p>
                            <strong className="text-[#3D3830]">Mind &amp; Resilience:</strong>{' '}
                            {layerA.domain_pre_audits.health_and_mind.mental_pattern}
                          </p>
                        </>
                      )}
                    </div>
                    {(insightsBundle?.final_synthesis || layerB?.active_life_arc) && (
                      <div className="pt-3 border-t border-[#3D3830]/10 text-base text-[#3D3830] leading-relaxed">
                        <strong>Final Synthesis:</strong>{' '}
                        {insightsBundle?.final_synthesis || layerB?.active_life_arc}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ===============================================================
              SECTION 8: LIFE CHAPTERS (REUSABLE VIMSHOTTARI DASHA EXPLORER)
             =============================================================== */}
          <section id="insight-section-life_chapters" className="scroll-mt-6 space-y-5 pt-4 border-t border-[#3D3830]/10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  Planetary Timing Arc (Birth to Age 80+)
                </p>
                <h2 className="font-cc-display text-3xl font-semibold text-[#3D3830]">
                  Life Chapters — Interactive Vimshottari Explorer
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#6B6256]">
                <Layers className="h-4 w-4 text-[#B8965A]" />
                <span>Mahadasha › Antardasha › Pratyantardasha</span>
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

          {/* Footer link to deep practitioner Chart Intelligence */}
          <footer className="rounded-3xl bg-[#F1ECE3] border border-[#3D3830]/12 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                Practitioner Observatory
              </p>
              <p className="text-base text-[#3D3830] font-medium">
                Want deep Shadbala, KP Significators, Vargas D1–D60, or Audit Logs?
              </p>
            </div>
            <Link
              to={`/app/intelligence${loadedProfile?.id ? `/${encodeURIComponent(loadedProfile.id)}` : ''}`}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="h-4 w-4 text-[#B8965A]" />
              <span>Open Chart Intelligence</span>
            </Link>
          </footer>
        </div>
      )}
    </div>
  );
};

export default ChartInsightsPage;
