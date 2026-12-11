import type { CompiledChartData } from './chartCompiler';
import { SIGNS, type DoubleTransitHouseRow } from './jyotishMath';
import type { LifeContextData } from './lifeContextGuard';
import {
  createOpenRouterCompletion,
  getConsultationModelAsync,
  getUtilityModelAsync,
  isOpenRouterConfiguredAsync,
  safeExtractJson,
  type OpenRouterUsageTelemetry,
} from './openrouter';
import {
  DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
  DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
  DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
  DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
  DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
  DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
} from './enginePromptDefaults';
import {
  BIRTH_CHART_METHODOLOGY_PROMPT_KEYS,
  ENGINE_PROMPT_OVERRIDE_MAX_CHARS,
  getBirthChartConversionConfig,
  getEnginePromptOverrides,
  sanitizeBirthChartConversionConfig,
  type BirthChartConversionConfig,
  type BirthChartMethodologyPromptKey,
  type BirthChartMethodologyVersionSnapshot,
  type EnginePromptOverrides,
} from './platformSettings';
import {
  buildDeterministicNarrativeKernel,
  buildNatalTruthDossierLayerA,
  buildWesternTruthDossier,
  CURRENT_NATAL_DOSSIER_VERSION,
  getClassicalDignityDetailed,
  getDignityRank,
  HOUSE_NOTES,
  PLANET_DOMAINS,
  type KpHouseVerdict,
  type NatalNarrativeKernel,
  type NatalTruthDossierLayerA,
  type WesternTruthDossierV1,
} from './natalDossierDeterministic';

export {
  buildNatalTruthDossierLayerA,
  buildWesternTruthDossier,
  CURRENT_NATAL_DOSSIER_VERSION,
  type KpHouseVerdict,
  type NatalNarrativeKernel,
  type NatalTruthDossierLayerA,
  type WesternTruthDossierV1,
};

export type InvestigationVerificationStatus =
  | 'verified_deterministic'
  | 'ai_investigated'
  | 'rejected_fact_mismatch';

export type InvestigationCategory =
  | 'yoga'
  | 'dosha'
  | 'hidden_weakness'
  | 'special_formation'
  | 'contradiction_resolved'
  | 'functional_priority';

export interface InvestigationItem {
  id: string;
  title: string;
  category: InvestigationCategory;
  involvedPlanets: string[];
  citedFactRefs: string[];
  qualificationNotes: string;
  mitigatingConditions: string[];
  verificationStatus: InvestigationVerificationStatus;
  rejectionReason?: string | null;
}

export interface InsightsInvestigation {
  ysis_or_formations_version?: string;
  yogas: InvestigationItem[];
  doshas: InvestigationItem[];
  hidden_weaknesses: InvestigationItem[];
  special_formations: InvestigationItem[];
  contradictions_resolved: InvestigationItem[];
  functional_priorities: InvestigationItem[];
  verification_summary?: {
    total_checked: number;
    verified_deterministic: number;
    ai_investigated: number;
    rejected_count: number;
    latency_ms: number;
  };
}

export interface Stage2VerificationReport {
  passed: boolean;
  checkedCount: number;
  strippedClaimsCount: number;
  strippedDetails: string[];
  latencyMs: number;
}

export interface InsightsBundleStrengthItem {
  id: string;
  title: string;
  summary: string;
  citedFactRefs: string[];
}

export interface InsightsBundleNavigateItem {
  id: string;
  title: string;
  summary: string;
  safeguard: string;
  citedFactRefs: string[];
}

export interface InsightsBundleFormationEntry {
  summary: string;
  practical_guidance: string;
  citedFactRefs: string[];
  verificationStatus: InvestigationVerificationStatus;
}

export interface InsightsBundleDoshaEntry {
  summary: string;
  mitigating_context: string;
  practical_safeguard: string;
  citedFactRefs: string[];
}

export interface InsightsBundle {
  chart_at_a_glance: string;
  natural_strengths: InsightsBundleStrengthItem[];
  areas_to_navigate: InsightsBundleNavigateItem[];
  formation_insights_by_id: Record<string, InsightsBundleFormationEntry>;
  dosha_insights_by_id: Record<string, InsightsBundleDoshaEntry>;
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

export interface StageTelemetry {
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  actualCostUsd: number | null;
  latencyMs: number;
  generatedBy: 'llm' | 'deterministic_fallback';
}

export interface DossierCostTelemetry {
  stage1?: StageTelemetry | null;
  stage2?: StageTelemetry | null;
  totalTokens: number;
  totalActualCostUsd: number | null;
  totalLatencyMs: number;
}

export type DossierStageRole = 'stage1_investigation' | 'stage2_understanding' | 'narrative_kernel';

export type CompletionRunnerFn = (params: {
  stage: DossierStageRole;
  model: string;
  temperature: number;
  maxTokens: number;
  jsonMode: boolean;
  system: string;
  userContent: string;
}) => Promise<{
  text: string;
  tokensIn: number;
  tokensOut: number;
  usage: OpenRouterUsageTelemetry;
}>;

export interface NatalTruthDossierV1 {
  version: number;
  generated_at: string;
  layer_a: NatalTruthDossierLayerA;
  layer_b: NatalNarrativeKernel | null;
  western_dossier?: WesternTruthDossierV1;
  insights_investigation?: InsightsInvestigation | null;
  insights_bundle?: InsightsBundle | null;
  stage2_verification?: Stage2VerificationReport | null;
  methodology_version?: number;
  birth_signature?: string;
  investigation_model?: string | null;
  understanding_model?: string | null;
  cost_telemetry?: DossierCostTelemetry | null;
}

export type CompileDossierSafeResult =
  | {
      ok: true;
      dossier: NatalTruthDossierV1;
      error?: undefined;
      preservedExisting?: undefined;
    }
  | {
      ok: false;
      dossier?: undefined;
      error: string;
      preservedExisting: boolean;
    };




/**
 * Generates concise Layer B narrative kernel (~500-700 tokens) using a single utility model call
 * when OpenRouter is configured, falling back cleanly to deterministic synthesis if unavailable.
 */
export async function generateNatalNarrativeKernel(
  layerA: NatalTruthDossierLayerA
): Promise<NatalNarrativeKernel> {
  const fallback = buildDeterministicNarrativeKernel(layerA);

  try {
    const [conversionCfg, engineOverrides, configured] = await Promise.all([
      getBirthChartConversionConfig(),
      getEnginePromptOverrides(),
      isOpenRouterConfiguredAsync(),
    ]);
    if (!configured || !conversionCfg.narrative_kernel_enabled) {
      return fallback;
    }

    const model =
      conversionCfg.narrative_kernel_model_id?.trim() || (await getUtilityModelAsync());
    const compactInput = {
      birth_time_sensitivity: layerA.birth_time_sensitivity,
      snapshot_scores: layerA.snapshot_scores,
      lagnesh_profile: layerA.lagnesh_profile,
      command_hierarchy: layerA.command_hierarchy,
      validated_yogas: layerA.validated_yogas.slice(0, conversionCfg.include_validated_yogas_limit),
      suppressed_or_cosmetic_yogas: layerA.suppressed_or_cosmetic_yogas.slice(
        0,
        conversionCfg.include_suppressed_yogas_limit
      ),
      doshas_and_hidden_risks: layerA.doshas_and_hidden_risks.slice(
        0,
        conversionCfg.include_doshas_limit
      ),
      special_points_summary: layerA.special_points_summary,
      domain_pre_audits: layerA.domain_pre_audits,
      unresolved_contradictions: layerA.unresolved_contradictions,
    };

    const systemPrompt =
      engineOverrides.natal_narrative_kernel_system_prompt?.trim() ||
      DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT;
    const userTemplate =
      engineOverrides.natal_narrative_kernel_user_prompt?.trim() ||
      DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT;
    const compactJsonStr = JSON.stringify(compactInput);
    const userContent = userTemplate.includes('{{VERIFIED_LAYER_A_JSON}}')
      ? userTemplate.replace('{{VERIFIED_LAYER_A_JSON}}', compactJsonStr)
      : `${userTemplate}\n\nVERIFIED LAYER A JSON:\n${compactJsonStr}`;

    const completion = await createOpenRouterCompletion({
      model,
      temperature: conversionCfg.narrative_kernel_temperature,
      maxTokens: conversionCfg.narrative_kernel_max_tokens,
      jsonMode: true,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userContent,
        },
      ],
    });

    const parsed = safeExtractJson<Partial<NatalNarrativeKernel>>(completion.text, {});
    if (!parsed || typeof parsed.narrative_kernel !== 'string' || parsed.narrative_kernel.trim().length < 40) {
      return fallback;
    }

    return {
      core_identity_summary:
        typeof parsed.core_identity_summary === 'string' && parsed.core_identity_summary.trim()
          ? parsed.core_identity_summary.trim()
          : fallback.core_identity_summary,
      top_3_structural_tensions: Array.isArray(parsed.top_3_structural_tensions)
        ? parsed.top_3_structural_tensions.map(String).slice(0, 4)
        : fallback.top_3_structural_tensions,
      active_life_arc:
        typeof parsed.active_life_arc === 'string' && parsed.active_life_arc.trim()
          ? parsed.active_life_arc.trim()
          : fallback.active_life_arc,
      d1_d9_contrast:
        typeof parsed.d1_d9_contrast === 'string' && parsed.d1_d9_contrast.trim()
          ? parsed.d1_d9_contrast.trim()
          : fallback.d1_d9_contrast,
      ascendant_degree_maturity:
        typeof parsed.ascendant_degree_maturity === 'string' && parsed.ascendant_degree_maturity.trim()
          ? parsed.ascendant_degree_maturity.trim()
          : fallback.ascendant_degree_maturity,
      bhava_chalit_shifts:
        typeof parsed.bhava_chalit_shifts === 'string' && parsed.bhava_chalit_shifts.trim()
          ? parsed.bhava_chalit_shifts.trim()
          : fallback.bhava_chalit_shifts,
      d2_hora_and_al_note:
        typeof parsed.d2_hora_and_al_note === 'string' && parsed.d2_hora_and_al_note.trim()
          ? parsed.d2_hora_and_al_note.trim()
          : fallback.d2_hora_and_al_note,
      indu_shri_lagna_note:
        typeof parsed.indu_shri_lagna_note === 'string' && parsed.indu_shri_lagna_note.trim()
          ? parsed.indu_shri_lagna_note.trim()
          : fallback.indu_shri_lagna_note,
      key_latent_yogas_if_triggered: Array.isArray(parsed.key_latent_yogas_if_triggered)
        ? parsed.key_latent_yogas_if_triggered.map(String).slice(0, 6)
        : fallback.key_latent_yogas_if_triggered,
      anti_hype_caveats: Array.isArray(parsed.anti_hype_caveats)
        ? parsed.anti_hype_caveats.map(String).slice(0, 5)
        : fallback.anti_hype_caveats,
      narrative_kernel: parsed.narrative_kernel.trim(),
      model_used: model,
      generated_by: 'llm',
    };
  } catch {
    return fallback;
  }
}


function nowHiResMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function computeBirthSignature(params: {
  birthDate: string;
  birthTime: string;
  latitude: number;
  longitude: number;
  ayanamsha?: string | null;
}): string {
  const lat = Number.isFinite(params.latitude) ? params.latitude.toFixed(4) : '0.0000';
  const lon = Number.isFinite(params.longitude) ? params.longitude.toFixed(4) : '0.0000';
  const ayanamsha = (params.ayanamsha || 'lahiri').trim().toLowerCase() || 'lahiri';
  const canonical = `${(params.birthDate || '').trim()}|${(params.birthTime || '').trim()}|${lat}|${lon}|${ayanamsha}`;

  // Dual-lane 32-bit FNV-1a pure-TS hash (zero node:* dependencies for Cloudflare Workers)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < canonical.length; i++) {
    const code = canonical.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${hex1}${hex2}`;
}

export function computeBirthSignatureFromChart(chart: CompiledChartData): string {
  return computeBirthSignature({
    birthDate: chart.meta?.birthDate || '',
    birthTime: chart.meta?.birthTime || '',
    latitude: Number(chart.meta?.location?.latitude ?? 0),
    longitude: Number(chart.meta?.location?.longitude ?? 0),
    ayanamsha: chart.meta?.ayanamsha || 'lahiri',
  });
}

const CANONICAL_PLANETS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const PANCHA_MAHAPURUSHA_MAP: Record<string, string> = {
  ruchaka: 'Mars',
  bhadra: 'Mercury',
  hamsa: 'Jupiter',
  malavya: 'Venus',
  sasa: 'Saturn',
  shasha: 'Saturn',
};

const KNOWN_CLASSIC_FORMATIONS = [
  'gajakesari',
  'budhaditya',
  'ruchaka',
  'bhadra',
  'hamsa',
  'malavya',
  'shasha',
  'sasa',
  'kaal sarp',
  'kala sarpa',
  'kemadruma',
  'manglik',
  'kuja dosha',
  'nadi dosha',
  'pitra dosha',
  'shrapit',
  'guru chandal',
  'chandal dosha',
  'grahan',
  'vish yoga',
  'vish dosha',
  'sade sati',
  'punarphoo',
  'vipareeta raj',
  'viparita raja',
  'neecha bhanga',
  'chandra mangala',
  'adhi yoga',
  'amala yoga',
  'lakshmi yoga',
  'saraswati yoga',
  'parvata yoga',
  'kahal yoga',
  'dharma karmadhipati',
];

const SIGN_REGEX_PART = SIGNS.join('|');
const PLANET_REGEX_PART = CANONICAL_PLANETS.join('|');
const NO_OTHER_PLANET_GAP = `(?:(?!\\b(?:${PLANET_REGEX_PART})\\b)[^.\\n;,]){0,24}`;
const SIGN_PLACE_REGEX = new RegExp(
  `\\b(${PLANET_REGEX_PART})\\b${NO_OTHER_PLANET_GAP}\\b(?:in|placed in|sits in|occupies|occupying|posited in)\\s+(?:the\\s+sign\\s+of\\s+|sign\\s+)?(${SIGN_REGEX_PART})\\b`,
  'gi'
);
const HOUSE_PLACE_REGEX = new RegExp(
  `\\b(${PLANET_REGEX_PART})\\b${NO_OTHER_PLANET_GAP}\\b(?:in|placed in|sits in|occupies|occupying|posited in)\\s+(?:the\\s+)?(?:house\\s+|H)(\\d{1,2})\\b|\\b(${PLANET_REGEX_PART})\\b${NO_OTHER_PLANET_GAP}\\b(?:in|placed in|sits in|occupies|occupying|posited in)\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)\\s+house\\b`,
  'gi'
);
const PLANET_WORD_REGEXES: Array<{ planet: string; regex: RegExp }> = CANONICAL_PLANETS.map((p) => ({
  planet: p,
  regex: new RegExp(`\\b${p}\\b`, 'i'),
}));
const GATE1_COND_DEFS: Array<{
  label: string;
  regex: RegExp;
  check: (pf: NonNullable<NatalTruthDossierLayerA['planetary_facts']>[number]) => boolean;
  checkAsc?: (layerA: NatalTruthDossierLayerA) => boolean;
}> = [
  {
    label: 'combust',
    regex: /\bcombust(?:ion)?\b/i,
    check: (pf) => pf.isCombust,
  },
  {
    label: 'gandanta',
    regex: /\bgandanta\b/i,
    check: (pf) => pf.isGandanta,
    checkAsc: (layerA) => Boolean(layerA.ascendant_fact?.isGandanta),
  },
  {
    label: 'debilitated',
    regex: /\bdebilitat(?:ed|ion)\b/i,
    check: (pf) => pf.isDebilitated,
  },
  {
    label: 'exalted',
    regex: /\bexalt(?:ed|ation)\b/i,
    check: (pf) => pf.isExalted,
  },
  {
    label: 'vargottama',
    regex: /\bvargottama\b/i,
    check: (pf) => pf.isVargottama,
    checkAsc: (layerA) =>
      Boolean(
        layerA.ascendant_fact &&
          layerA.ascendant_fact.sign &&
          layerA.ascendant_fact.sign === layerA.ascendant_fact.d9Sign
      ),
  },
];

function splitD1TestableClauses(text: string): string[] {
  return text
    .split(/[.;\n]+|(?:\b(?:while|whereas|although|though)\b)/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !/\b(?:d9|d10|d2|navamsha|navamsa|dashamsha|varga|gochar|transit)\b/i.test(s));
}

function isNegatedBeforeIndex(clause: string, index: number): boolean {
  const prefix = clause.slice(Math.max(0, index - 28), index).toLowerCase();
  return /\b(?:not|no|never|without|free\s+of|free\s+from|avoid(?:s|ed|ing)?|non|lack(?:s|ing)?|absent)\s*$/.test(prefix);
}

function resolvePlanetFactRefs(layerA: NatalTruthDossierLayerA, planets: string[]): string[] {
  const refs: string[] = [];
  const pFacts = layerA.planetary_facts || [];
  for (const name of planets) {
    const found = pFacts.find((p) => p.planet.toLowerCase() === name.toLowerCase());
    if (found?.factRef) refs.push(found.factRef);
  }
  if (refs.length === 0 && layerA.ascendant_fact?.factRef) {
    refs.push(layerA.ascendant_fact.factRef);
  }
  return Array.from(new Set(refs));
}

function buildCompactLayerAPayloadForAi(
  layerA: NatalTruthDossierLayerA,
  limits: { validatedYogas: number; suppressedYogas: number; doshas: number }
): Record<string, unknown> {
  return {
    birth_time_sensitivity: layerA.birth_time_sensitivity,
    lagnesh_profile: layerA.lagnesh_profile,
    ascendant_fact: layerA.ascendant_fact,
    planetary_facts: layerA.planetary_facts,
    house_lordships: layerA.house_lordships,
    aspects_matrix: layerA.aspects_matrix,
    command_hierarchy: layerA.command_hierarchy,
    validated_yogas: layerA.validated_yogas.slice(0, limits.validatedYogas),
    suppressed_or_cosmetic_yogas: layerA.suppressed_or_cosmetic_yogas.slice(0, limits.suppressedYogas),
    doshas_and_hidden_risks: layerA.doshas_and_hidden_risks.slice(0, limits.doshas),
    house_promises: layerA.house_promises,
    special_points_summary: layerA.special_points_summary,
    domain_pre_audits: layerA.domain_pre_audits,
    unresolved_contradictions: layerA.unresolved_contradictions,
    karaka_placements: layerA.karaka_placements,
    d9_lord_placements: (layerA.d1_lord_in_varga_house || []).filter((x) => x.varga === 'D9'),
    elemental_guna_modality_counts: layerA.elemental_guna_modality_counts,
    fact_index_keys: layerA.fact_index ? Object.keys(layerA.fact_index) : [],
  };
}

export function buildDeterministicInsightsInvestigation(
  layerA: NatalTruthDossierLayerA
): InsightsInvestigation {
  const pFacts = layerA.planetary_facts || [];
  const findPF = (name: string) =>
    pFacts.find((p) => p.planet.toLowerCase() === name.toLowerCase());

  const yogas: InvestigationItem[] = layerA.validated_yogas.map((y, idx) => {
    const involved = CANONICAL_PLANETS.filter((p) =>
      `${y.name} ${y.formula_proof}`.toLowerCase().includes(p.toLowerCase())
    );
    return {
      id: `yoga_${idx + 1}`,
      title: y.name,
      category: 'yoga',
      involvedPlanets: involved.slice(0, 4),
      citedFactRefs: resolvePlanetFactRefs(layerA, involved),
      qualificationNotes: `${y.classification}: ${y.formula_proof} (${y.status}). ${y.real_world_expression}`,
      mitigatingConditions: [],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    };
  });

  const doshas: InvestigationItem[] = layerA.doshas_and_hidden_risks.map((d, idx) => {
    const involved = CANONICAL_PLANETS.filter((p) =>
      `${d.name} ${d.d1_trigger}`.toLowerCase().includes(p.toLowerCase())
    );
    return {
      id: `dosha_${idx + 1}`,
      title: d.name,
      category: 'dosha',
      involvedPlanets: involved.slice(0, 4),
      citedFactRefs: resolvePlanetFactRefs(layerA, involved),
      qualificationNotes: `${d.d1_trigger}. ${d.d9_status}`,
      mitigatingConditions: d.offset_present ? [d.offset_present] : [],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    };
  });

  const hiddenWeaknesses: InvestigationItem[] = [];
  for (const pf of pFacts) {
    const flags: string[] = [];
    if (pf.isCombust) flags.push('Combust near Sun');
    if (pf.isGandanta) flags.push('Gandanta junction');
    if (pf.isMrityuBhaga) flags.push('Mrityu Bhaga sensitive degree');
    if (pf.isDebilitated) flags.push(`Debilitated in ${pf.sign}`);
    if (pf.house !== pf.chalitHouse) flags.push(`Bhava Chalit shift H${pf.house}->H${pf.chalitHouse}`);
    if (flags.length > 0) {
      hiddenWeaknesses.push({
        id: `weakness_${hiddenWeaknesses.length + 1}`,
        title: `${pf.planet}: ${flags[0]}`,
        category: 'hidden_weakness',
        involvedPlanets: [pf.planet],
        citedFactRefs: [pf.factRef],
        qualificationNotes: `${pf.planet} in D1 ${pf.sign} House ${pf.house} (${pf.dignity}): ${flags.join('; ')}.`,
        mitigatingConditions: pf.isNeechaBhanga ? ['Neecha Bhanga cancellation conditions present in D1.'] : [],
        verificationStatus: 'verified_deterministic',
        rejectionReason: null,
      });
    }
  }
  if (layerA.ascendant_fact?.isSandhi || layerA.ascendant_fact?.isGandanta) {
    hiddenWeaknesses.push({
      id: `weakness_${hiddenWeaknesses.length + 1}`,
      title: `Ascendant Boundary Sensitivity (${layerA.ascendant_fact.sign})`,
      category: 'hidden_weakness',
      involvedPlanets: [layerA.ascendant_fact.lagnesh],
      citedFactRefs: [layerA.ascendant_fact.factRef],
      qualificationNotes: `Ascendant at ${layerA.ascendant_fact.dms} in ${layerA.ascendant_fact.sign} sits near sign cusp boundary.`,
      mitigatingConditions: ['Verify birth time within +/- 5 minutes before relying on borderline divisional shifts.'],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    });
  }

  const specialFormations: InvestigationItem[] = [];
  for (const ex of layerA.aspects_matrix?.parivartana_exchanges || []) {
    specialFormations.push({
      id: `formation_${specialFormations.length + 1}`,
      title: `Parivartana Exchange: ${ex.planets[0]} <-> ${ex.planets[1]}`,
      category: 'special_formation',
      involvedPlanets: [...ex.planets],
      citedFactRefs: ex.factRef ? [ex.factRef] : resolvePlanetFactRefs(layerA, ex.planets),
      qualificationNotes: `Mutual sign exchange linking House ${ex.houses[0]} (${ex.signs[0]}) and House ${ex.houses[1]} (${ex.signs[1]}).`,
      mitigatingConditions: [],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    });
  }
  for (const gy of layerA.aspects_matrix?.graha_yuddha || []) {
    specialFormations.push({
      id: `formation_${specialFormations.length + 1}`,
      title: `Graha Yuddha: ${gy.planets.join(' & ')}`,
      category: 'special_formation',
      involvedPlanets: [...gy.planets],
      citedFactRefs: gy.factRef ? [gy.factRef] : resolvePlanetFactRefs(layerA, gy.planets),
      qualificationNotes: `Close planetary conjunction within ${gy.orbDeg}° in ${gy.sign} House ${gy.house}.`,
      mitigatingConditions: ['Requires conscious prioritization rather than competing goals.'],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    });
  }

  // Stelliums (3+ planets in the same D1 house/sign)
  for (const conj of layerA.aspects_matrix?.conjunctions || []) {
    if (conj.planets.length >= 3) {
      specialFormations.push({
        id: `formation_${specialFormations.length + 1}`,
        title: `H${conj.house} Stellium: ${conj.planets.join(' + ')} in ${conj.sign}`,
        category: 'special_formation',
        involvedPlanets: [...conj.planets],
        citedFactRefs: Array.from(
          new Set([conj.factRef, ...resolvePlanetFactRefs(layerA, conj.planets)].filter(Boolean))
        ),
        qualificationNotes: `${conj.planets.length} planets concentrate in ${conj.sign} House ${conj.house}, amplifying shared house and lordship themes.`,
        mitigatingConditions: ['Requires deliberate pacing so closely grouped drives do not crowd one another.'],
        verificationStatus: 'verified_deterministic',
        rejectionReason: null,
      });
    }
  }

  // Vargottama Ascendant & Ascendant Pushkara nourishment
  const ascFact = layerA.ascendant_fact;
  if (ascFact) {
    const ascIsVargottama = Boolean(ascFact.sign && ascFact.sign === ascFact.d9Sign);
    const ascPushkaraTags = [
      ascFact.isPushkaraNavamsha ? 'Pushkara Navamsha' : null,
      ascFact.isPushkaraBhaga ? 'Pushkara Bhaga' : null,
    ].filter((t): t is string => Boolean(t));
    if (ascIsVargottama || ascPushkaraTags.length > 0) {
      const title = ascIsVargottama
        ? `Vargottama Ascendant (${ascFact.sign})${
            ascPushkaraTags.length > 0 ? ` & ${ascPushkaraTags.join(' & ')}` : ''
          }`
        : `Ascendant ${ascPushkaraTags.join(' & ')} (${ascFact.sign})`;
      const noteParts: string[] = [];
      if (ascIsVargottama) {
        noteParts.push(
          `Ascendant holds ${ascFact.sign} in both D1 (${ascFact.dms || `${ascFact.degreeInSign}°`}) and D9 Navamsa, reinforcing baseline self-consistency across life chapters.`
        );
      }
      if (ascPushkaraTags.length > 0) {
        noteParts.push(
          `Ascendant degree (${ascFact.dms || `${ascFact.degreeInSign}°`}) sits in ${ascPushkaraTags.join(' and ')} nourishment.`
        );
      }
      specialFormations.push({
        id: `formation_${specialFormations.length + 1}`,
        title,
        category: 'special_formation',
        involvedPlanets: [ascFact.lagnesh],
        citedFactRefs: [ascFact.factRef],
        qualificationNotes: noteParts.join(' '),
        mitigatingConditions: [],
        verificationStatus: 'verified_deterministic',
        rejectionReason: null,
      });
    }
  }

  // Planetary Vargottama, Pushkara Navamsha, Pushkara Bhaga
  for (const pf of pFacts.filter((p) => p.isVargottama || p.isPushkaraNavamsha || p.isPushkaraBhaga)) {
    const tags = [
      pf.isVargottama ? 'Vargottama' : null,
      pf.isPushkaraNavamsha ? 'Pushkara Navamsha' : null,
      pf.isPushkaraBhaga ? 'Pushkara Bhaga' : null,
    ].filter((t): t is string => Boolean(t));
    specialFormations.push({
      id: `formation_${specialFormations.length + 1}`,
      title: `${pf.planet} ${tags.join(' & ')}`,
      category: 'special_formation',
      involvedPlanets: [pf.planet],
      citedFactRefs: [pf.factRef],
      qualificationNotes: `${pf.planet} in ${pf.sign} House ${pf.house} carries ${tags.join(', ')} amplification.`,
      mitigatingConditions: [],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    });
  }

  // D9 Exalted & Own Sign placements (deduplicated per planet from D9 lordships + karakas)
  const d9InfoByPlanet = new Map<
    string,
    { sign: string; signIndex: number; house: number; dignity: string; factRef: string }
  >();
  for (const row of layerA.d1_lord_in_varga_house || []) {
    if (row.varga !== 'D9' || d9InfoByPlanet.has(row.lordPlanet)) continue;
    const sIdx =
      typeof row.vargaSignIndex === 'number'
        ? row.vargaSignIndex
        : SIGNS.findIndex((s) => s.toLowerCase() === String(row.vargaSign || '').toLowerCase());
    const computedDig =
      sIdx >= 0 ? getClassicalDignityDetailed(row.lordPlanet, sIdx) : row.vargaDignity || 'Neutral';
    d9InfoByPlanet.set(row.lordPlanet, {
      sign: row.vargaSign,
      signIndex: sIdx,
      house: row.vargaHouse,
      dignity: computedDig,
      factRef: row.factRef,
    });
  }
  for (const k of layerA.karaka_placements?.karakas || []) {
    if (d9InfoByPlanet.has(k.planet)) continue;
    const sIdx = SIGNS.findIndex((s) => s.toLowerCase() === String(k.d9Sign || '').toLowerCase());
    if (sIdx < 0) continue;
    d9InfoByPlanet.set(k.planet, {
      sign: k.d9Sign,
      signIndex: sIdx,
      house: k.d9House,
      dignity: getClassicalDignityDetailed(k.planet, sIdx),
      factRef: k.factRef,
    });
  }

  for (const [planet, d9Info] of d9InfoByPlanet.entries()) {
    if (d9Info.dignity !== 'Exalted' && d9Info.dignity !== 'Own Sign') continue;
    const pf = findPF(planet);
    const cited = Array.from(new Set([pf?.factRef, d9Info.factRef].filter((x): x is string => Boolean(x))));
    const isD1Debil = Boolean(pf?.isDebilitated);
    const hasNb = Boolean(pf?.isNeechaBhanga);
    const qualNote = isD1Debil
      ? hasNb
        ? `${planet} reaches ${d9Info.dignity} dignity in D9 Navamsa (${d9Info.sign}, House ${d9Info.house}), reinforcing active D1 Neecha Bhanga cancellation.`
        : `${planet} attains ${d9Info.dignity} dignity in D9 Navamsa (${d9Info.sign}, House ${d9Info.house}), offering inner Navamsa support and gradual developmental maturation rather than classical D1 Neecha Bhanga cancellation.`
      : `${planet} attains ${d9Info.dignity} dignity in D9 Navamsa (${d9Info.sign}, House ${d9Info.house}), strengthening long-term resilience and maturation.`;
    specialFormations.push({
      id: `formation_${specialFormations.length + 1}`,
      title: `D9 ${d9Info.dignity}: ${planet} in ${d9Info.sign} (Navamsa H${d9Info.house})`,
      category: 'special_formation',
      involvedPlanets: [planet],
      citedFactRefs: cited,
      qualificationNotes: qualNote,
      mitigatingConditions:
        isD1Debil && !hasNb
          ? ['D9 elevation supports developmental maturation and does not replace classical D1 Neecha Bhanga criteria.']
          : [],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    });
  }

  // Lagnesh D1 -> D9 Elevation
  const lagneshName = ascFact?.lagnesh || layerA.lagnesh_profile?.lagnesh;
  const lagneshPf = lagneshName ? findPF(lagneshName) : undefined;
  const lagneshD9 = lagneshName ? d9InfoByPlanet.get(lagneshName) : undefined;
  if (lagneshName && lagneshPf && lagneshD9) {
    const d1Dig = getClassicalDignityDetailed(lagneshName, lagneshPf.signIndex);
    const d1Rank = getDignityRank(d1Dig);
    const d9Rank = getDignityRank(lagneshD9.dignity);
    if (d9Rank > d1Rank && d9Rank >= 3) {
      const cited = Array.from(
        new Set([lagneshPf.factRef, lagneshD9.factRef, ascFact?.factRef].filter((x): x is string => Boolean(x)))
      );
      const nbNote =
        lagneshPf.isDebilitated && !lagneshPf.isNeechaBhanga
          ? ' Supports inner maturation over time without constituting classical D1 Neecha Bhanga.'
          : '';
      specialFormations.push({
        id: `formation_${specialFormations.length + 1}`,
        title: `Lagnesh D1→D9 Elevation: ${lagneshName} rises to ${lagneshD9.dignity} in D9 ${lagneshD9.sign}`,
        category: 'special_formation',
        involvedPlanets: [lagneshName],
        citedFactRefs: cited,
        qualificationNotes: `Ascendant lord ${lagneshName} moves from ${d1Dig} in D1 (${lagneshPf.sign}, House ${lagneshPf.house}) to ${lagneshD9.dignity} in D9 Navamsa (${lagneshD9.sign}, House ${lagneshD9.house}).${nbNote}`,
        mitigatingConditions: [],
        verificationStatus: 'verified_deterministic',
        rejectionReason: null,
      });
    }
  }

  const contradictionsResolved: InvestigationItem[] = layerA.unresolved_contradictions.slice(0, 4).map((c, idx) => {
    const involved = CANONICAL_PLANETS.filter((p) => c.toLowerCase().includes(p.toLowerCase()));
    return {
      id: `contradiction_${idx + 1}`,
      title: c.slice(0, 90),
      category: 'contradiction_resolved',
      involvedPlanets: involved.slice(0, 4),
      citedFactRefs: resolvePlanetFactRefs(layerA, involved),
      qualificationNotes: c,
      mitigatingConditions: ['Reconcile D1 visible structure with D9 inner maturation before forcing timing conclusions.'],
      verificationStatus: 'verified_deterministic',
      rejectionReason: null,
    };
  });

  const functionalPriorities: InvestigationItem[] = layerA.command_hierarchy.top_powerhouse_planets
    .slice(0, 3)
    .map((tp, idx) => {
      const pf = findPF(tp.planet);
      return {
        id: `priority_${idx + 1}`,
        title: `Functional Anchor: ${tp.planet}`,
        category: 'functional_priority',
        involvedPlanets: [tp.planet],
        citedFactRefs: pf?.factRef ? [pf.factRef] : resolvePlanetFactRefs(layerA, [tp.planet]),
        qualificationNotes: `${tp.planet}${pf ? ` (${pf.sign}, House ${pf.house}, ${pf.dignity})` : ''}: ${tp.why_dominant}`,
        mitigatingConditions: [`Primary domains: ${tp.primary_domains.join(', ')}`],
        verificationStatus: 'verified_deterministic',
        rejectionReason: null,
      };
    });

  const totalChecked =
    yogas.length +
    doshas.length +
    hiddenWeaknesses.length +
    specialFormations.length +
    contradictionsResolved.length +
    functionalPriorities.length;

  return {
    ysis_or_formations_version: 'deterministic_v1',
    yogas,
    doshas,
    hidden_weaknesses: hiddenWeaknesses.slice(0, 6),
    special_formations: specialFormations,
    contradictions_resolved: contradictionsResolved,
    functional_priorities: functionalPriorities,
    verification_summary: {
      total_checked: totalChecked,
      verified_deterministic: totalChecked,
      ai_investigated: 0,
      rejected_count: 0,
      latency_ms: 0,
    },
  };
}

export function verifyInsightsInvestigationGate1(
  rawInvestigation: Partial<InsightsInvestigation> | null | undefined,
  layerA: NatalTruthDossierLayerA
): {
  investigation: InsightsInvestigation;
  approved: InsightsInvestigation;
  rejectedCount: number;
} {
  const startMs = nowHiResMs();
  const factIndexKeys = new Set(Object.keys(layerA.fact_index || {}));
  const pMap = new Map(
    (layerA.planetary_facts || []).map((pf) => [pf.planet.toLowerCase(), pf])
  );
  const deterministicYogaTitles = layerA.validated_yogas.map((y) => y.name.toLowerCase());
  const deterministicDoshaTitles = layerA.doshas_and_hidden_risks.map((d) => d.name.toLowerCase());

  let totalChecked = 0;
  let verifiedDeterministic = 0;
  let aiInvestigated = 0;
  let rejectedCount = 0;

  const verifyList = (
    items: unknown,
    category: InvestigationCategory,
    idPrefix: string
  ): { all: InvestigationItem[]; kept: InvestigationItem[] } => {
    const arr = Array.isArray(items) ? items : [];
    const all: InvestigationItem[] = [];
    const kept: InvestigationItem[] = [];

    for (let i = 0; i < arr.length; i++) {
      const raw = arr[i];
      if (!raw || typeof raw !== 'object') continue;
      const obj = raw as Record<string, unknown>;
      const id =
        typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 80) : `${idPrefix}_${i + 1}`;
      const title =
        typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim().slice(0, 180) : '';
      const qualificationNotes =
        typeof obj.qualificationNotes === 'string'
          ? obj.qualificationNotes.trim().slice(0, 1000)
          : '';
      if (!title) continue;

      totalChecked++;
      const involvedPlanets = Array.isArray(obj.involvedPlanets)
        ? obj.involvedPlanets
            .map((p) => String(p).trim())
            .filter((p) => CANONICAL_PLANETS.some((cp) => cp.toLowerCase() === p.toLowerCase()))
        : [];
      const rawRefs = Array.isArray(obj.citedFactRefs)
        ? obj.citedFactRefs.map((r) => String(r).trim()).filter(Boolean)
        : [];
      const mitigatingConditions = Array.isArray(obj.mitigatingConditions)
        ? obj.mitigatingConditions.map((m) => String(m).trim()).filter(Boolean).slice(0, 6)
        : [];

      let rejectionReason: string | null = null;

      // 1. FactRef integrity check
      if (factIndexKeys.size > 0) {
        const badRefs = rawRefs.filter((ref) => !factIndexKeys.has(ref));
        if (badRefs.length > 0) {
          rejectionReason = `Fabricated or unknown factRef: ${badRefs[0]}`;
        }
      }

      // 2. D1 Planet-in-Sign & Planet-in-House consistency checks on non-Varga/non-Transit clauses
      const inspectText = `${title}. ${qualificationNotes}`;
      const d1Clauses = splitD1TestableClauses(inspectText);

      if (!rejectionReason) {
        for (const clause of d1Clauses) {
          SIGN_PLACE_REGEX.lastIndex = 0;
          let match: RegExpExecArray | null;
          while ((match = SIGN_PLACE_REGEX.exec(clause)) !== null) {
            if (isNegatedBeforeIndex(clause, match.index)) continue;
            const planetName = match[1].toLowerCase();
            const claimedSign = match[2].toLowerCase();
            const pf = pMap.get(planetName);
            if (pf && pf.sign.toLowerCase() !== claimedSign) {
              rejectionReason = `D1 sign mismatch: ${pf.planet} is in ${pf.sign}, not ${match[2]}`;
              break;
            }
          }
          if (rejectionReason) break;
        }
      }

      if (!rejectionReason) {
        for (const clause of d1Clauses) {
          HOUSE_PLACE_REGEX.lastIndex = 0;
          let match: RegExpExecArray | null;
          while ((match = HOUSE_PLACE_REGEX.exec(clause)) !== null) {
            if (isNegatedBeforeIndex(clause, match.index)) continue;
            const planetName = (match[1] || match[3] || '').toLowerCase();
            const claimedHouse = Number(match[2] || match[4] || 0);
            const pf = pMap.get(planetName);
            if (
              pf &&
              claimedHouse >= 1 &&
              claimedHouse <= 12 &&
              claimedHouse !== pf.house &&
              claimedHouse !== pf.chalitHouse
            ) {
              rejectionReason = `D1 house mismatch: ${pf.planet} is in House ${pf.house}, not House ${claimedHouse}`;
              break;
            }
          }
          if (rejectionReason) break;
        }
      }

      // 3. Pancha Mahapurusha Kendra [1,4,7,10] + Own/Exalted rule
      if (!rejectionReason && (category === 'yoga' || category === 'special_formation')) {
        const mahapurushaMatch = /\b(ruchaka|bhadra|hamsa|malavya|sasa|shasha)\b/i.exec(title);
        if (mahapurushaMatch) {
          const targetPlanet = PANCHA_MAHAPURUSHA_MAP[mahapurushaMatch[1].toLowerCase()];
          const pf = targetPlanet ? pMap.get(targetPlanet.toLowerCase()) : undefined;
          if (pf) {
            const inKendra = [1, 4, 7, 10].includes(pf.house);
            const isOwnOrExalted = pf.isOwnSign || pf.isExalted;
            if (!inKendra || !isOwnOrExalted) {
              rejectionReason = `Pancha Mahapurusha rule failed: ${pf.planet} in House ${pf.house} (${pf.dignity}) is not Kendra Own/Exalted in D1`;
            }
          }
        }
      }

      // 4. Gandanta / Combust / Debilitated / Exalted / Vargottama truthfulness check
      if (!rejectionReason) {
        for (const clause of d1Clauses) {
          for (const cond of GATE1_COND_DEFS) {
            cond.regex.lastIndex = 0;
            const cMatch = cond.regex.exec(clause);
            if (!cMatch) continue;
            if (isNegatedBeforeIndex(clause, cMatch.index)) continue;

            // Find planet(s) explicitly tied to this condition in the same clause
            const clausePlanets = PLANET_WORD_REGEXES.filter((pr) => pr.regex.test(clause)).map(
              (pr) => pr.planet
            );
            const isAscClause = /\b(?:ascendant|lagna)\b/i.test(clause) && clausePlanets.length === 0;
            if (isAscClause && cond.checkAsc) {
              if (!cond.checkAsc(layerA)) {
                rejectionReason = `Condition mismatch: Ascendant is not ${cond.label} in D1`;
                break;
              }
              continue;
            }
            const targetPlanets =
              clausePlanets.length > 0
                ? clausePlanets
                : involvedPlanets.length === 1
                ? involvedPlanets
                : [];
            if (targetPlanets.length === 1) {
              const pf = pMap.get(targetPlanets[0].toLowerCase());
              if (pf && !cond.check(pf)) {
                rejectionReason = `Condition mismatch: ${pf.planet} is not ${cond.label} in D1`;
                break;
              }
            } else if (targetPlanets.length > 1) {
              // If none of the mentioned planets have that condition, flag mismatch
              const anyHas = targetPlanets.some((tp) => {
                const pf = pMap.get(tp.toLowerCase());
                return pf ? cond.check(pf) : true;
              });
              if (!anyHas) {
                rejectionReason = `Condition mismatch: none of [${targetPlanets.join(', ')}] are ${cond.label} in D1`;
                break;
              }
            }
          }
          if (rejectionReason) break;
        }
      }

      // 5. Missing factRefs when Layer A fact_index is populated & not matched to deterministic yoga/dosha
      const lowerTitle = title.toLowerCase();
      const matchesDeterministicYoga = deterministicYogaTitles.some(
        (dt) => dt.includes(lowerTitle) || lowerTitle.includes(dt)
      );
      const matchesDeterministicDosha = deterministicDoshaTitles.some(
        (dt) => dt.includes(lowerTitle) || lowerTitle.includes(dt)
      );

      if (!rejectionReason && factIndexKeys.size > 0 && rawRefs.length === 0 && !matchesDeterministicYoga && !matchesDeterministicDosha) {
        rejectionReason = 'Missing valid citedFactRefs grounded in Layer A';
      }

      const validRefs = rawRefs.filter((r) => factIndexKeys.size === 0 || factIndexKeys.has(r));
      const status: InvestigationVerificationStatus = rejectionReason
        ? 'rejected_fact_mismatch'
        : matchesDeterministicYoga || matchesDeterministicDosha
        ? 'verified_deterministic'
        : 'ai_investigated';

      if (status === 'rejected_fact_mismatch') rejectedCount++;
      else if (status === 'verified_deterministic') verifiedDeterministic++;
      else aiInvestigated++;

      const verifiedItem: InvestigationItem = {
        id,
        title,
        category,
        involvedPlanets,
        citedFactRefs:
          validRefs.length > 0
            ? validRefs
            : !rejectionReason
            ? resolvePlanetFactRefs(layerA, involvedPlanets)
            : rawRefs,
        qualificationNotes,
        mitigatingConditions,
        verificationStatus: status,
        rejectionReason,
      };
      all.push(verifiedItem);
      if (status !== 'rejected_fact_mismatch') {
        kept.push(verifiedItem);
      }
    }

    return { all, kept };
  };

  const yRes = verifyList(rawInvestigation?.yogas, 'yoga', 'yoga');
  const dRes = verifyList(rawInvestigation?.doshas, 'dosha', 'dosha');
  const wRes = verifyList(rawInvestigation?.hidden_weaknesses, 'hidden_weakness', 'weakness');
  const sRes = verifyList(rawInvestigation?.special_formations, 'special_formation', 'formation');
  const cRes = verifyList(rawInvestigation?.contradictions_resolved, 'contradiction_resolved', 'contradiction');
  const fRes = verifyList(rawInvestigation?.functional_priorities, 'functional_priority', 'priority');

  const latencyMs = Math.round((nowHiResMs() - startMs) * 1000) / 1000;
  const summary = {
    total_checked: totalChecked,
    verified_deterministic: verifiedDeterministic,
    ai_investigated: aiInvestigated,
    rejected_count: rejectedCount,
    latency_ms: latencyMs,
  };

  const versionStr =
    typeof rawInvestigation?.ysis_or_formations_version === 'string' &&
    rawInvestigation.ysis_or_formations_version.trim()
      ? rawInvestigation.ysis_or_formations_version.trim()
      : 'stage1_v1';

  return {
    investigation: {
      ysis_or_formations_version: versionStr,
      yogas: yRes.all,
      doshas: dRes.all,
      hidden_weaknesses: wRes.all,
      special_formations: sRes.all,
      contradictions_resolved: cRes.all,
      functional_priorities: fRes.all,
      verification_summary: summary,
    },
    approved: {
      ysis_or_formations_version: versionStr,
      yogas: yRes.kept,
      doshas: dRes.kept,
      hidden_weaknesses: wRes.kept,
      special_formations: sRes.kept,
      contradictions_resolved: cRes.kept,
      functional_priorities: fRes.kept,
      verification_summary: {
        ...summary,
        rejected_count: 0,
      },
    },
    rejectedCount,
  };
}

export function buildDeterministicInsightsBundle(
  layerA: NatalTruthDossierLayerA,
  approvedInvestigation: InsightsInvestigation
): InsightsBundle {
  const pFacts = layerA.planetary_facts || [];
  const ascSign = layerA.lagnesh_profile.ascendant_sign;
  const lagnesh = layerA.lagnesh_profile.lagnesh;

  const naturalStrengths: InsightsBundleStrengthItem[] = [
    ...approvedInvestigation.yogas.slice(0, 3).map((y, idx) => ({
      id: `strength_${idx + 1}`,
      title: y.title,
      summary: y.qualificationNotes,
      citedFactRefs: y.citedFactRefs,
    })),
    ...approvedInvestigation.functional_priorities.slice(0, 2).map((fp, idx) => ({
      id: `strength_priority_${idx + 1}`,
      title: fp.title,
      summary: fp.qualificationNotes,
      citedFactRefs: fp.citedFactRefs,
    })),
  ];

  const areasToNavigate: InsightsBundleNavigateItem[] = [
    ...approvedInvestigation.doshas.slice(0, 2).map((d, idx) => ({
      id: `navigate_${idx + 1}`,
      title: d.title,
      summary: d.qualificationNotes,
      safeguard: d.mitigatingConditions[0] || 'Work intentionally with disciplined pacing and clear expectations.',
      citedFactRefs: d.citedFactRefs,
    })),
    ...approvedInvestigation.hidden_weaknesses.slice(0, 2).map((w, idx) => ({
      id: `navigate_edge_${idx + 1}`,
      title: w.title,
      summary: w.qualificationNotes,
      safeguard: w.mitigatingConditions[0] || 'Allow steady preparation before major commitments in this area.',
      citedFactRefs: w.citedFactRefs,
    })),
  ];

  const formationInsightsById: Record<string, InsightsBundleFormationEntry> = {};
  for (const item of [...approvedInvestigation.yogas, ...approvedInvestigation.special_formations]) {
    formationInsightsById[item.id] = {
      summary: item.qualificationNotes,
      practical_guidance:
        item.mitigatingConditions[0] ||
        `Lean into ${item.involvedPlanets.join(' & ') || 'these chart anchors'} steadily during supportive Dasha windows.`,
      citedFactRefs: item.citedFactRefs,
      verificationStatus: item.verificationStatus,
    };
  }

  const doshaInsightsById: Record<string, InsightsBundleDoshaEntry> = {};
  for (const item of [...approvedInvestigation.doshas, ...approvedInvestigation.hidden_weaknesses]) {
    doshaInsightsById[item.id] = {
      summary: item.qualificationNotes,
      mitigating_context:
        item.mitigatingConditions[0] || 'Evaluated alongside full chart dispositor support and D9 context.',
      practical_safeguard: 'Channel energy consciously through structured habits and clear communication.',
      citedFactRefs: item.citedFactRefs,
    };
  }

  const planetSummariesByName: Record<string, string> = {};
  for (const pName of CANONICAL_PLANETS) {
    const pf = pFacts.find((p) => p.planet === pName);
    if (pf) {
      planetSummariesByName[pName] = `${pf.planet} occupies ${pf.sign} in House ${pf.house} (${pf.dignity}, ${pf.nakshatra} Pada ${pf.pada}), guiding ${(PLANET_DOMAINS[pName] || ['core themes']).join(', ')}.`;
    }
  }

  const houseSummariesByNum: Record<string, string> = {};
  for (let h = 1; h <= 12; h++) {
    const hp = layerA.house_promises[String(h)];
    const lord = layerA.house_lordships?.find((hl) => hl.house === h);
    houseSummariesByNum[String(h)] = lord
      ? `${lord.houseSign} on House ${h}, ruled by ${lord.lordPlanet} in House ${lord.lordPlacedInHouse} (${lord.lordDignity}). ${hp?.note || HOUSE_NOTES[h] || ''}`.trim()
      : hp?.note || HOUSE_NOTES[h] || `House ${h} focus.`;
  }

  const suggestedQuestionsById: Record<string, string[]> = {};
  if (naturalStrengths[0]) {
    suggestedQuestionsById[naturalStrengths[0].id] = [
      `How can I best activate ${naturalStrengths[0].title} in my current Dasha period?`,
    ];
  }
  if (areasToNavigate[0]) {
    suggestedQuestionsById[areasToNavigate[0].id] = [
      `What practical habits help balance ${areasToNavigate[0].title}?`,
    ];
  }

  return {
    chart_at_a_glance: `Your ${ascSign} Ascendant is guided by ${lagnesh} (${layerA.lagnesh_profile.d1_state}), shaping a ${layerA.snapshot_scores.chart_archetype_label.toLowerCase()} architecture. ${layerA.lagnesh_profile.core_implication}`,
    natural_strengths: naturalStrengths,
    areas_to_navigate: areasToNavigate,
    formation_insights_by_id: formationInsightsById,
    dosha_insights_by_id: doshaInsightsById,
    planet_summaries_by_name: planetSummariesByName,
    house_summaries_by_num: houseSummariesByNum,
    navamsa_summary: `${lagnesh} moves from ${layerA.lagnesh_profile.d1_state} in D1 to ${layerA.lagnesh_profile.d9_state} in D9. ${layerA.domain_pre_audits.marriage.d1_vs_d9_contrast}`,
    life_areas: {
      career: `${layerA.domain_pre_audits.career.structural_verdict}. Best mode: ${layerA.domain_pre_audits.career.best_mode}.`,
      wealth: `${layerA.domain_pre_audits.wealth.structural_verdict}. ${layerA.domain_pre_audits.wealth.d2_hora_and_al_note}`,
      relationships: `${layerA.domain_pre_audits.marriage.structural_verdict}. ${layerA.domain_pre_audits.marriage.d1_vs_d9_contrast}`,
      health_and_mind: `${layerA.domain_pre_audits.health_and_mind.physical_resilience}. ${layerA.domain_pre_audits.health_and_mind.mental_pattern}.`,
      growth_and_relocation: `Foreign & higher growth alignment sits at ${layerA.domain_pre_audits.foreign_and_relocation.promise_level}.`,
    },
    final_synthesis: `Your chart centers on ${layerA.command_hierarchy.top_powerhouse_planets.slice(0, 2).map((p) => p.planet).join(' and ') || lagnesh} while inviting steady pacing around ${layerA.command_hierarchy.vulnerable_or_afflicted_planets[0]?.planet || 'reactive stress'}. Timing shifts gradually through your Vimshottari Dasha sequence, rewarding deliberate, real-world choices.`,
    suggested_questions_by_id: suggestedQuestionsById,
  };
}

export function verifyInsightsBundleGate2(
  rawBundle: Partial<InsightsBundle> | null | undefined,
  layerA: NatalTruthDossierLayerA,
  approvedInvestigation: InsightsInvestigation
): {
  bundle: InsightsBundle;
  verification: Stage2VerificationReport;
} {
  const startMs = nowHiResMs();
  const fallback = buildDeterministicInsightsBundle(layerA, approvedInvestigation);
  const factIndexKeys = new Set(Object.keys(layerA.fact_index || {}));
  const pMap = new Map(
    (layerA.planetary_facts || []).map((pf) => [pf.planet.toLowerCase(), pf])
  );

  const approvedFormationItems = [
    ...approvedInvestigation.yogas,
    ...approvedInvestigation.special_formations,
  ];
  const approvedDoshaItems = [
    ...approvedInvestigation.doshas,
    ...approvedInvestigation.hidden_weaknesses,
  ];
  const approvedFormationMap = new Map(approvedFormationItems.map((item) => [item.id, item]));
  const approvedDoshaMap = new Map(approvedDoshaItems.map((item) => [item.id, item]));

  const allowedFormationNames = [
    ...layerA.validated_yogas.map((y) => y.name.toLowerCase()),
    ...layerA.doshas_and_hidden_risks.map((d) => d.name.toLowerCase()),
    ...approvedFormationItems.map((f) => f.title.toLowerCase()),
    ...approvedDoshaItems.map((d) => d.title.toLowerCase()),
  ];

  let checkedCount = 0;
  let strippedClaimsCount = 0;
  const strippedDetails: string[] = [];

  const recordStrip = (reason: string) => {
    strippedClaimsCount++;
    if (strippedDetails.length < 25) strippedDetails.push(reason);
  };

  const sanitizeProse = (rawText: unknown, fieldName: string): string => {
    if (typeof rawText !== 'string') return '';
    let text = rawText.trim();
    if (!text) return '';
    checkedCount++;

    // 1. Strip invented probability percentages (%)
    text = text.replace(
      /\b\d{1,3}(?:\.\d+)?\s*%\s*(?:chance|probability|likelihood|odds|certainty|risk|compatibility|success|guaranteed|likely)?/gi,
      (m) => {
        recordStrip(`${fieldName}: stripped probability percentage "${m.trim()}"`);
        return 'not quantified numerically';
      }
    );

    // 2. Strip scalar overall chart/life scores (/100, /10, out of 100)
    text = text.replace(
      /\b(?:overall|chart|life|marriage|career|wealth|compatibility)?\s*(?:score|rating|index)?\s*(?:is|of|:)?\s*\d{1,3}(?:\.\d+)?\s*(?:\/|out\s+of)\s*(?:100|10)\b/gi,
      (m) => {
        recordStrip(`${fieldName}: stripped scalar overall score "${m.trim()}"`);
        return 'structural pattern';
      }
    );

    // 3. Strip D9 / Navamsa degree or nakshatra claims
    text = text.replace(
      /\b(?:d9|navamsha|navamsa)\b[^.!?\n]{0,80}(?:\d{1,2}\s*°(?:\s*\d{1,2}['′])?|\b(?:ashwini|bharani|krittika|rohini|mrigashira|ardra|punarvasu|pushya|ashlesha|magha|purva phalguni|uttara phalguni|hasta|chitra|swati|vishakha|anuradha|jyeshtha|mula|purva ashadha|uttara ashadha|shravana|dhanishta|shatabhisha|purva bhadrapada|uttara bhadrapada|revati)\b)/gi,
      (m) => {
        recordStrip(`${fieldName}: stripped D9 degree/nakshatra claim "${m.trim().slice(0, 60)}"`);
        return 'D9 sign and house alignment';
      }
    );

    // 4. Sentence-level check for contradictory D1 placements or ungrounded Yoga/Dosha names
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    const keptSentences: string[] = [];

    for (const sentence of sentences) {
      let dropSentence = false;
      const d1Clauses = splitD1TestableClauses(sentence);

      for (const clause of d1Clauses) {
        SIGN_PLACE_REGEX.lastIndex = 0;
        let sMatch: RegExpExecArray | null;
        while ((sMatch = SIGN_PLACE_REGEX.exec(clause)) !== null) {
          if (!isNegatedBeforeIndex(clause, sMatch.index)) {
            const pf = pMap.get(sMatch[1].toLowerCase());
            if (pf && pf.sign.toLowerCase() !== sMatch[2].toLowerCase()) {
              recordStrip(`${fieldName}: stripped wrong D1 sign claim (${pf.planet} in ${sMatch[2]})`);
              dropSentence = true;
              break;
            }
          }
        }
        if (dropSentence) break;

        HOUSE_PLACE_REGEX.lastIndex = 0;
        let hMatch: RegExpExecArray | null;
        while ((hMatch = HOUSE_PLACE_REGEX.exec(clause)) !== null) {
          if (!isNegatedBeforeIndex(clause, hMatch.index)) {
            const pName = (hMatch[1] || hMatch[3] || '').toLowerCase();
            const hNum = Number(hMatch[2] || hMatch[4] || 0);
            const pf = pMap.get(pName);
            if (pf && hNum >= 1 && hNum <= 12 && hNum !== pf.house && hNum !== pf.chalitHouse) {
              recordStrip(`${fieldName}: stripped wrong D1 house claim (${pf.planet} in House ${hNum})`);
              dropSentence = true;
              break;
            }
          }
        }
        if (dropSentence) break;
      }

      if (!dropSentence) {
        const lowerSentence = sentence.toLowerCase();
        for (const classicName of KNOWN_CLASSIC_FORMATIONS) {
          const idx = lowerSentence.indexOf(classicName);
          if (idx !== -1 && !isNegatedBeforeIndex(lowerSentence, idx)) {
            const isGrounded = allowedFormationNames.some((allowed) => allowed.includes(classicName));
            if (!isGrounded) {
              recordStrip(`${fieldName}: stripped ungrounded formation claim "${classicName}"`);
              dropSentence = true;
              break;
            }
          }
        }
      }

      if (!dropSentence) {
        keptSentences.push(sentence.trim());
      }
    }

    return keptSentences.join(' ').replace(/\s{2,}/g, ' ').trim();
  };

  const filterFactRefs = (refs: unknown, fieldName: string): string[] => {
    if (!Array.isArray(refs)) return [];
    const valid: string[] = [];
    for (const rawRef of refs) {
      const ref = String(rawRef).trim();
      if (!ref) continue;
      if (factIndexKeys.size === 0 || factIndexKeys.has(ref)) {
        valid.push(ref);
      } else {
        recordStrip(`${fieldName}: stripped fabricated factRef "${ref}"`);
      }
    }
    return Array.from(new Set(valid));
  };

  const rawChartGlance = sanitizeProse(rawBundle?.chart_at_a_glance, 'chart_at_a_glance');
  const rawFinalSynth = sanitizeProse(rawBundle?.final_synthesis, 'final_synthesis');
  const chartAtAGlance = rawChartGlance || fallback.chart_at_a_glance;
  const finalSynthesis = rawFinalSynth || fallback.final_synthesis;

  const naturalStrengths: InsightsBundleStrengthItem[] = Array.isArray(rawBundle?.natural_strengths)
    ? rawBundle!.natural_strengths
        .map((item, idx) => {
          if (!item || typeof item !== 'object') return null;
          const title = sanitizeProse(item.title, `natural_strengths[${idx}].title`);
          const summary = sanitizeProse(item.summary, `natural_strengths[${idx}].summary`);
          if (!title || !summary) return null;
          return {
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `strength_${idx + 1}`,
            title,
            summary,
            citedFactRefs: filterFactRefs(item.citedFactRefs, `natural_strengths[${idx}]`),
          };
        })
        .filter((x): x is InsightsBundleStrengthItem => Boolean(x))
    : fallback.natural_strengths;

  const areasToNavigate: InsightsBundleNavigateItem[] = Array.isArray(rawBundle?.areas_to_navigate)
    ? rawBundle!.areas_to_navigate
        .map((item, idx) => {
          if (!item || typeof item !== 'object') return null;
          const title = sanitizeProse(item.title, `areas_to_navigate[${idx}].title`);
          const summary = sanitizeProse(item.summary, `areas_to_navigate[${idx}].summary`);
          const safeguard = sanitizeProse(item.safeguard, `areas_to_navigate[${idx}].safeguard`);
          if (!title || !summary) return null;
          return {
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `navigate_${idx + 1}`,
            title,
            summary,
            safeguard: safeguard || 'Take steady, practical steps while observing how timing unfolds.',
            citedFactRefs: filterFactRefs(item.citedFactRefs, `areas_to_navigate[${idx}]`),
          };
        })
        .filter((x): x is InsightsBundleNavigateItem => Boolean(x))
    : fallback.areas_to_navigate;

  const formationInsightsById: Record<string, InsightsBundleFormationEntry> = {};
  if (rawBundle?.formation_insights_by_id && typeof rawBundle.formation_insights_by_id === 'object') {
    for (const [id, entry] of Object.entries(rawBundle.formation_insights_by_id)) {
      checkedCount++;
      const approvedItem = approvedFormationMap.get(id);
      if (!approvedItem) {
        recordStrip(`formation_insights_by_id: dropped unapproved/rejected id "${id}"`);
        continue;
      }
      if (!entry || typeof entry !== 'object') continue;
      const summary = sanitizeProse(entry.summary, `formation_insights_by_id.${id}.summary`);
      const guidance = sanitizeProse(
        entry.practical_guidance,
        `formation_insights_by_id.${id}.practical_guidance`
      );
      if (!summary) continue;
      const refs = filterFactRefs(entry.citedFactRefs, `formation_insights_by_id.${id}`);
      formationInsightsById[id] = {
        summary,
        practical_guidance: guidance || 'Apply this strength consistently in practical life decisions.',
        citedFactRefs: refs.length > 0 ? refs : approvedItem.citedFactRefs,
        verificationStatus: approvedItem.verificationStatus,
      };
    }
  }
  for (const [id, fbEntry] of Object.entries(fallback.formation_insights_by_id)) {
    if (!formationInsightsById[id]) formationInsightsById[id] = fbEntry;
  }

  const doshaInsightsById: Record<string, InsightsBundleDoshaEntry> = {};
  if (rawBundle?.dosha_insights_by_id && typeof rawBundle.dosha_insights_by_id === 'object') {
    for (const [id, entry] of Object.entries(rawBundle.dosha_insights_by_id)) {
      checkedCount++;
      const approvedItem = approvedDoshaMap.get(id);
      if (!approvedItem) {
        recordStrip(`dosha_insights_by_id: dropped unapproved/rejected id "${id}"`);
        continue;
      }
      if (!entry || typeof entry !== 'object') continue;
      const summary = sanitizeProse(entry.summary, `dosha_insights_by_id.${id}.summary`);
      if (!summary) continue;
      const mitigating = sanitizeProse(
        entry.mitigating_context,
        `dosha_insights_by_id.${id}.mitigating_context`
      );
      const safeguard = sanitizeProse(
        entry.practical_safeguard,
        `dosha_insights_by_id.${id}.practical_safeguard`
      );
      const refs = filterFactRefs(entry.citedFactRefs, `dosha_insights_by_id.${id}`);
      doshaInsightsById[id] = {
        summary,
        mitigating_context:
          mitigating || approvedItem.mitigatingConditions[0] || 'Context varies with planetary Dasha.',
        practical_safeguard: safeguard || 'Respond thoughtfully with calm pacing.',
        citedFactRefs: refs.length > 0 ? refs : approvedItem.citedFactRefs,
      };
    }
  }
  for (const [id, fbEntry] of Object.entries(fallback.dosha_insights_by_id)) {
    if (!doshaInsightsById[id]) doshaInsightsById[id] = fbEntry;
  }

  const planetSummariesByName: Record<string, string> = {};
  for (const pName of CANONICAL_PLANETS) {
    const rawText = rawBundle?.planet_summaries_by_name?.[pName];
    const clean = sanitizeProse(rawText, `planet_summaries_by_name.${pName}`);
    planetSummariesByName[pName] = clean || fallback.planet_summaries_by_name[pName] || '';
  }

  const houseSummariesByNum: Record<string, string> = {};
  for (let h = 1; h <= 12; h++) {
    const key = String(h);
    const rawText = rawBundle?.house_summaries_by_num?.[key];
    const clean = sanitizeProse(rawText, `house_summaries_by_num.${key}`);
    houseSummariesByNum[key] = clean || fallback.house_summaries_by_num[key] || '';
  }

  const navamsaSummary =
    sanitizeProse(rawBundle?.navamsa_summary, 'navamsa_summary') || fallback.navamsa_summary;

  const lifeAreas = {
    career:
      sanitizeProse(rawBundle?.life_areas?.career, 'life_areas.career') ||
      fallback.life_areas.career,
    wealth:
      sanitizeProse(rawBundle?.life_areas?.wealth, 'life_areas.wealth') ||
      fallback.life_areas.wealth,
    relationships:
      sanitizeProse(rawBundle?.life_areas?.relationships, 'life_areas.relationships') ||
      fallback.life_areas.relationships,
    health_and_mind:
      sanitizeProse(rawBundle?.life_areas?.health_and_mind, 'life_areas.health_and_mind') ||
      fallback.life_areas.health_and_mind,
    growth_and_relocation:
      sanitizeProse(
        rawBundle?.life_areas?.growth_and_relocation,
        'life_areas.growth_and_relocation'
      ) || fallback.life_areas.growth_and_relocation,
  };

  const suggestedQuestionsById: Record<string, string[]> = {};
  if (rawBundle?.suggested_questions_by_id && typeof rawBundle.suggested_questions_by_id === 'object') {
    for (const [key, qList] of Object.entries(rawBundle.suggested_questions_by_id)) {
      if (!Array.isArray(qList)) continue;
      const cleanList = qList
        .map((q) => sanitizeProse(q, `suggested_questions_by_id.${key}`))
        .filter(Boolean)
        .slice(0, 3);
      if (cleanList.length > 0) suggestedQuestionsById[key] = cleanList;
    }
  }
  if (Object.keys(suggestedQuestionsById).length === 0) {
    Object.assign(suggestedQuestionsById, fallback.suggested_questions_by_id);
  }

  const latencyMs = Math.round((nowHiResMs() - startMs) * 1000) / 1000;
  const passed = Boolean(rawChartGlance.trim() && rawFinalSynth.trim()) || !rawBundle;

  return {
    bundle: {
      chart_at_a_glance: chartAtAGlance,
      natural_strengths: naturalStrengths,
      areas_to_navigate: areasToNavigate,
      formation_insights_by_id: formationInsightsById,
      dosha_insights_by_id: doshaInsightsById,
      planet_summaries_by_name: planetSummariesByName,
      house_summaries_by_num: houseSummariesByNum,
      navamsa_summary: navamsaSummary,
      life_areas: lifeAreas,
      final_synthesis: finalSynthesis,
      suggested_questions_by_id: suggestedQuestionsById,
    },
    verification: {
      passed,
      checkedCount,
      strippedClaimsCount,
      strippedDetails,
      latencyMs,
    },
  };
}

function synthesizeLayerBFromInsightsBundle(
  layerA: NatalTruthDossierLayerA,
  bundle: InsightsBundle,
  modelUsed: string,
  generatedBy: 'llm' | 'deterministic_fallback'
): NatalNarrativeKernel {
  const det = buildDeterministicNarrativeKernel(layerA);
  return {
    ...det,
    core_identity_summary: bundle.chart_at_a_glance || det.core_identity_summary,
    active_life_arc: `${bundle.life_areas.career} ${bundle.life_areas.relationships}`.trim() || det.active_life_arc,
    d1_d9_contrast: bundle.navamsa_summary || det.d1_d9_contrast,
    narrative_kernel: bundle.final_synthesis || det.narrative_kernel,
    model_used: modelUsed,
    generated_by: generatedBy,
  };
}

export function partitionInsightsInvestigationFindings(
  investigation: InsightsInvestigation | null | undefined
): {
  verified: InvestigationItem[];
  rejected: InvestigationItem[];
} {
  if (!investigation) return { verified: [], rejected: [] };
  const all: InvestigationItem[] = [
    ...(investigation.yogas || []),
    ...(investigation.doshas || []),
    ...(investigation.hidden_weaknesses || []),
    ...(investigation.special_formations || []),
    ...(investigation.contradictions_resolved || []),
    ...(investigation.functional_priorities || []),
  ];
  return {
    verified: all.filter((item) => item.verificationStatus !== 'rejected_fact_mismatch'),
    rejected: all.filter((item) => item.verificationStatus === 'rejected_fact_mismatch'),
  };
}

export async function compileNatalTruthDossierSafe(
  chart: CompiledChartData,
  options?: {
    lifeContext?: LifeContextData | null;
    includeNarrativeKernel?: boolean;
    existingDossier?: NatalTruthDossierV1 | null;
    birthSignature?: string | null;
    completionRunner?: CompletionRunnerFn;
    configOverride?: Partial<BirthChartConversionConfig>;
    promptOverridesOverride?: Partial<EnginePromptOverrides>;
  }
): Promise<CompileDossierSafeResult> {
  const layerA = buildNatalTruthDossierLayerA(chart, options?.lifeContext);
  const westernDossier = buildWesternTruthDossier(chart, options?.lifeContext);
  const birthSignature = options?.birthSignature || computeBirthSignatureFromChart(chart);

  const [baseConversionCfg, baseEngineOverrides, openRouterConfigured] = await Promise.all([
    getBirthChartConversionConfig(),
    getEnginePromptOverrides(),
    options?.completionRunner ? Promise.resolve(true) : isOpenRouterConfiguredAsync(),
  ]);

  const conversionCfg = options?.configOverride
    ? sanitizeBirthChartConversionConfig(
        { ...baseConversionCfg, ...options.configOverride },
        baseConversionCfg
      )
    : baseConversionCfg;

  const engineOverrides: EnginePromptOverrides = { ...baseEngineOverrides };
  if (options?.promptOverridesOverride) {
    for (const [key, val] of Object.entries(options.promptOverridesOverride)) {
      if (typeof val === 'string' && val.trim()) {
        (engineOverrides as Record<string, unknown>)[key] = val
          .trim()
          .slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
      } else if (val === '' || val === null) {
        delete (engineOverrides as Record<string, unknown>)[key];
      }
    }
  }

  const wantsAi =
    options?.includeNarrativeKernel !== false &&
    (Boolean(options?.completionRunner) || openRouterConfigured);

  const executeCompletion: CompletionRunnerFn =
    options?.completionRunner ||
    (async (params) => {
      const res = await createOpenRouterCompletion({
        model: params.model,
        temperature: params.temperature,
        maxTokens: params.maxTokens,
        jsonMode: params.jsonMode,
        system: params.system,
        messages: [{ role: 'user', content: params.userContent }],
      });
      return {
        text: res.text,
        tokensIn: res.tokensIn,
        tokensOut: res.tokensOut,
        usage: res.usage,
      };
    });

  if (!wantsAi) {
    const detInvestigation = buildDeterministicInsightsInvestigation(layerA);
    const gate1 = verifyInsightsInvestigationGate1(detInvestigation, layerA);
    const gate2 = verifyInsightsBundleGate2(null, layerA, gate1.approved);
    const layerB = buildDeterministicNarrativeKernel(layerA);

    return {
      ok: true,
      dossier: {
        version: CURRENT_NATAL_DOSSIER_VERSION,
        generated_at: new Date().toISOString(),
        layer_a: layerA,
        layer_b: layerB,
        western_dossier: westernDossier,
        insights_investigation: gate1.investigation,
        insights_bundle: gate2.bundle,
        stage2_verification: gate2.verification,
        methodology_version: conversionCfg.methodology_version,
        birth_signature: birthSignature,
        investigation_model: 'deterministic',
        understanding_model: 'deterministic',
        cost_telemetry: {
          stage1: {
            model: 'deterministic',
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            actualCostUsd: null,
            latencyMs: 0,
            generatedBy: 'deterministic_fallback',
          },
          stage2: {
            model: 'deterministic',
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            actualCostUsd: null,
            latencyMs: 0,
            generatedBy: 'deterministic_fallback',
          },
          totalTokens: 0,
          totalActualCostUsd: null,
          totalLatencyMs: 0,
        },
      },
    };
  }

  const defaultConsultModel = options?.completionRunner
    ? conversionCfg.insights_investigation_model_id || 'mock/default-model'
    : await getConsultationModelAsync();
  const defaultUtilModel = options?.completionRunner
    ? conversionCfg.insights_understanding_model_id || 'mock/default-model'
    : await getUtilityModelAsync();

  const compactLayerA = buildCompactLayerAPayloadForAi(layerA, {
    validatedYogas: conversionCfg.include_validated_yogas_limit,
    suppressedYogas: conversionCfg.include_suppressed_yogas_limit,
    doshas: conversionCfg.include_doshas_limit,
  });
  const compactLayerAStr = JSON.stringify(compactLayerA);

  // ---------------- STAGE 1: AI CHART INVESTIGATION ----------------
  let rawInvestigation: Partial<InsightsInvestigation>;
  let stage1Telemetry: StageTelemetry;
  const stage1Model =
    conversionCfg.insights_investigation_model_id?.trim() || defaultConsultModel;

  if (conversionCfg.insights_investigation_enabled) {
    try {
      const stage1System =
        engineOverrides.insights_investigation_system_prompt?.trim() ||
        DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT;
      const stage1UserTpl =
        engineOverrides.insights_investigation_user_prompt?.trim() ||
        DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT;
      const stage1UserContent = stage1UserTpl.includes('{{VERIFIED_LAYER_A_JSON}}')
        ? stage1UserTpl.replace('{{VERIFIED_LAYER_A_JSON}}', compactLayerAStr)
        : `${stage1UserTpl}\n\nVERIFIED LAYER A JSON:\n${compactLayerAStr}`;

      const completion = await executeCompletion({
        stage: 'stage1_investigation',
        model: stage1Model,
        temperature: conversionCfg.insights_investigation_temperature,
        maxTokens: conversionCfg.insights_investigation_max_tokens,
        jsonMode: true,
        system: stage1System,
        userContent: stage1UserContent,
      });

      const parsed = safeExtractJson<Partial<InsightsInvestigation>>(completion.text, {});
      const hasAnySection =
        parsed &&
        typeof parsed === 'object' &&
        (Array.isArray(parsed.yogas) ||
          Array.isArray(parsed.doshas) ||
          Array.isArray(parsed.hidden_weaknesses) ||
          Array.isArray(parsed.special_formations) ||
          Array.isArray(parsed.contradictions_resolved) ||
          Array.isArray(parsed.functional_priorities));

      if (!hasAnySection) {
        return {
          ok: false,
          error: 'Stage 1 Investigation returned invalid or empty JSON.',
          preservedExisting: Boolean(options?.existingDossier),
        };
      }

      rawInvestigation = parsed;
      stage1Telemetry = {
        model: stage1Model,
        promptTokens: completion.usage.promptTokens,
        completionTokens: completion.usage.completionTokens,
        totalTokens: completion.usage.totalTokens,
        actualCostUsd: completion.usage.actualCostUsd,
        latencyMs: completion.usage.latencyMs,
        generatedBy: 'llm',
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Stage 1 Investigation failed.',
        preservedExisting: Boolean(options?.existingDossier),
      };
    }
  } else {
    rawInvestigation = buildDeterministicInsightsInvestigation(layerA);
    stage1Telemetry = {
      model: 'deterministic',
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      actualCostUsd: null,
      latencyMs: 0,
      generatedBy: 'deterministic_fallback',
    };
  }

  // ---------------- VERIFICATION GATE 1 (< 1 ms) ----------------
  const gate1 = verifyInsightsInvestigationGate1(rawInvestigation, layerA);

  // Merge any deterministic special_formations omitted by Stage 1 LLM without touching AI rejections or telemetry
  if (conversionCfg.insights_investigation_enabled) {
    const detSpecials = buildDeterministicInsightsInvestigation(layerA).special_formations;
    const signatureFor = (item: InvestigationItem): string => {
      const t = item.title.toLowerCase();
      const planetsKey = [...(item.involvedPlanets || [])].map((p) => p.toLowerCase()).sort().join(',');
      if (t.includes('vargottama') && t.includes('ascendant')) return 'vargottama:ascendant';
      if (t.includes('vargottama')) return `vargottama:${planetsKey}`;
      if (t.includes('d9') && t.includes('exalted')) return `d9_exalted:${planetsKey}`;
      if (t.includes('d9') && t.includes('own')) return `d9_own:${planetsKey}`;
      if (t.includes('lagnesh') && (t.includes('elevation') || t.includes('d9'))) return `lagnesh_d9:${planetsKey}`;
      if (t.includes('parivartana')) return `parivartana:${planetsKey}`;
      if (t.includes('graha yuddha')) return `graha_yuddha:${planetsKey}`;
      if (t.includes('stellium')) return `stellium:${planetsKey}`;
      if (t.includes('pushkara')) return `pushkara:${t.includes('ascendant') ? 'ascendant' : planetsKey}`;
      return `title:${t}`;
    };
    const existingSigs = new Set(gate1.approved.special_formations.map(signatureFor));
    const usedIds = new Set(gate1.investigation.special_formations.map((i) => i.id));
    let mergedCount = 0;
    for (const detItem of detSpecials) {
      const sig = signatureFor(detItem);
      if (existingSigs.has(sig)) continue;
      existingSigs.add(sig);
      const uniqueId = usedIds.has(detItem.id) ? `det_${detItem.id}` : detItem.id;
      usedIds.add(uniqueId);
      const entry: InvestigationItem = { ...detItem, id: uniqueId };
      gate1.investigation.special_formations.push(entry);
      gate1.approved.special_formations.push(entry);
      mergedCount++;
    }
    if (mergedCount > 0) {
      gate1.investigation.verification_summary.total_checked += mergedCount;
      gate1.investigation.verification_summary.verified_deterministic += mergedCount;
      gate1.approved.verification_summary.total_checked += mergedCount;
      gate1.approved.verification_summary.verified_deterministic += mergedCount;
    }
  }

  // ---------------- STAGE 2: CONSUMER CHART UNDERSTANDING ----------------
  let rawBundle: Partial<InsightsBundle> | null = null;
  let stage2Telemetry: StageTelemetry;
  const stage2Model =
    conversionCfg.insights_understanding_model_id?.trim() || defaultUtilModel;

  if (conversionCfg.insights_understanding_enabled) {
    try {
      const stage2System =
        engineOverrides.insights_understanding_system_prompt?.trim() ||
        DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT;
      const stage2UserTpl =
        engineOverrides.insights_understanding_user_prompt?.trim() ||
        DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT;
      const approvedStage1Str = JSON.stringify(gate1.approved);
      let stage2UserContent = stage2UserTpl.includes('{{VERIFIED_LAYER_A_JSON}}')
        ? stage2UserTpl.replace('{{VERIFIED_LAYER_A_JSON}}', compactLayerAStr)
        : `${stage2UserTpl}\n\nVERIFIED LAYER A JSON:\n${compactLayerAStr}`;
      stage2UserContent = stage2UserContent.includes('{{VERIFIED_STAGE1_JSON}}')
        ? stage2UserContent.replace('{{VERIFIED_STAGE1_JSON}}', approvedStage1Str)
        : `${stage2UserContent}\n\nVERIFIED STAGE 1 INVESTIGATION JSON:\n${approvedStage1Str}`;

      const completion = await executeCompletion({
        stage: 'stage2_understanding',
        model: stage2Model,
        temperature: conversionCfg.insights_understanding_temperature,
        maxTokens: conversionCfg.insights_understanding_max_tokens,
        jsonMode: true,
        system: stage2System,
        userContent: stage2UserContent,
      });

      const parsed = safeExtractJson<Partial<InsightsBundle>>(completion.text, {});
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof parsed.chart_at_a_glance !== 'string' ||
        parsed.chart_at_a_glance.trim().length < 20 ||
        typeof parsed.final_synthesis !== 'string' ||
        parsed.final_synthesis.trim().length < 20
      ) {
        return {
          ok: false,
          error: 'Stage 2 Understanding returned invalid or empty JSON.',
          preservedExisting: Boolean(options?.existingDossier),
        };
      }

      rawBundle = parsed;
      stage2Telemetry = {
        model: stage2Model,
        promptTokens: completion.usage.promptTokens,
        completionTokens: completion.usage.completionTokens,
        totalTokens: completion.usage.totalTokens,
        actualCostUsd: completion.usage.actualCostUsd,
        latencyMs: completion.usage.latencyMs,
        generatedBy: 'llm',
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Stage 2 Understanding failed.',
        preservedExisting: Boolean(options?.existingDossier),
      };
    }
  } else {
    rawBundle = buildDeterministicInsightsBundle(layerA, gate1.approved);
    stage2Telemetry = {
      model: 'deterministic',
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      actualCostUsd: null,
      latencyMs: 0,
      generatedBy: 'deterministic_fallback',
    };
  }

  // ---------------- VERIFICATION GATE 2 (< 1 ms) ----------------
  const gate2 = verifyInsightsBundleGate2(rawBundle, layerA, gate1.approved);
  if (!gate2.verification.passed) {
    return {
      ok: false,
      error: 'Stage 2 output failed grounded verification gate.',
      preservedExisting: Boolean(options?.existingDossier),
    };
  }

  const totalTokens = stage1Telemetry.totalTokens + stage2Telemetry.totalTokens;
  const totalActualCostUsd =
    stage1Telemetry.actualCostUsd !== null || stage2Telemetry.actualCostUsd !== null
      ? Number(
          ((stage1Telemetry.actualCostUsd || 0) + (stage2Telemetry.actualCostUsd || 0)).toFixed(6)
        )
      : null;
  const totalLatencyMs = stage1Telemetry.latencyMs + stage2Telemetry.latencyMs;

  const layerB = synthesizeLayerBFromInsightsBundle(
    layerA,
    gate2.bundle,
    stage2Telemetry.model,
    stage2Telemetry.generatedBy
  );

  return {
    ok: true,
    dossier: {
      version: CURRENT_NATAL_DOSSIER_VERSION,
      generated_at: new Date().toISOString(),
      layer_a: layerA,
      layer_b: layerB,
      western_dossier: westernDossier,
      insights_investigation: gate1.investigation,
      insights_bundle: gate2.bundle,
      stage2_verification: gate2.verification,
      methodology_version: conversionCfg.methodology_version,
      birth_signature: birthSignature,
      investigation_model: stage1Telemetry.model,
      understanding_model: stage2Telemetry.model,
      cost_telemetry: {
        stage1: stage1Telemetry,
        stage2: stage2Telemetry,
        totalTokens,
        totalActualCostUsd,
        totalLatencyMs,
      },
    },
  };
}

export async function compileNatalTruthDossier(
  chart: CompiledChartData,
  options?: {
    lifeContext?: LifeContextData | null;
    includeNarrativeKernel?: boolean;
    existingDossier?: NatalTruthDossierV1 | null;
    birthSignature?: string | null;
    completionRunner?: CompletionRunnerFn;
    configOverride?: Partial<BirthChartConversionConfig>;
    promptOverridesOverride?: Partial<EnginePromptOverrides>;
  }
): Promise<NatalTruthDossierV1> {
  const result = await compileNatalTruthDossierSafe(chart, options);
  if (result.ok) {
    return result.dossier;
  }
  if (options?.existingDossier) {
    throw new Error(result.error);
  }
  // Safe fallback for non-destructive single-shot callers when AI fails and no existing bundle existed
  const detResult = await compileNatalTruthDossierSafe(chart, {
    lifeContext: options?.lifeContext,
    birthSignature: options?.birthSignature,
    includeNarrativeKernel: false,
  });
  if (detResult.ok) return detResult.dossier;
  throw new Error(result.error);
}

export interface InsightsDryRunVariantSpec {
  mode: 'active' | 'version' | 'draft';
  versionId?: string;
  label?: string;
  config?: Partial<BirthChartConversionConfig>;
  prompts?: Partial<Record<BirthChartMethodologyPromptKey, string>>;
}

export interface InsightsDryRunVariantResult {
  ok: boolean;
  label: string;
  mode: 'active' | 'version' | 'draft';
  methodology_version: number;
  error?: string;
  layer_a_summary?: {
    ascendant_sign: string;
    lagnesh: string;
    fact_count: number;
    validated_yogas_count: number;
    suppressed_yogas_count: number;
    doshas_count: number;
  };
  stage1_findings?: {
    verified: InvestigationItem[];
    rejected: InvestigationItem[];
    verification_summary: InsightsInvestigation['verification_summary'] | null;
  };
  insights_bundle?: InsightsBundle | null;
  stage2_verification?: Stage2VerificationReport | null;
  investigation_model?: string | null;
  understanding_model?: string | null;
  cost_telemetry?: DossierCostTelemetry | null;
}

function buildVersionPromptClearMap(
  snapshotOverrides: Partial<Record<BirthChartMethodologyPromptKey, string>> | undefined
): Partial<EnginePromptOverrides> {
  const out: Partial<EnginePromptOverrides> = {};
  for (const key of BIRTH_CHART_METHODOLOGY_PROMPT_KEYS) {
    out[key] = snapshotOverrides?.[key] || '';
  }
  return out;
}

export async function executeInsightsDryRunVariant(params: {
  chart: CompiledChartData;
  lifeContext?: LifeContextData | null;
  spec: InsightsDryRunVariantSpec;
  versions?: BirthChartMethodologyVersionSnapshot[];
  completionRunner?: CompletionRunnerFn;
  baseConfig?: BirthChartConversionConfig;
}): Promise<InsightsDryRunVariantResult> {
  const { chart, lifeContext, spec, versions = [], completionRunner } = params;
  const activeConfig = params.baseConfig || (await getBirthChartConversionConfig());

  let resolvedLabel = spec.label?.trim() || '';
  let configOverride: Partial<BirthChartConversionConfig> | undefined;
  let promptOverridesOverride: Partial<EnginePromptOverrides> | undefined;
  let expectedMethodologyVersion = activeConfig.methodology_version;

  if (spec.mode === 'version') {
    const match = versions.find((v) => v.versionId === spec.versionId);
    if (!match) {
      return {
        ok: false,
        label: resolvedLabel || `Version ${spec.versionId || ''}`.trim(),
        mode: 'version',
        methodology_version: activeConfig.methodology_version,
        error: `Methodology snapshot "${spec.versionId || ''}" was not found.`,
      };
    }
    configOverride = match.configSnapshot;
    promptOverridesOverride = buildVersionPromptClearMap(match.promptOverridesSnapshot);
    expectedMethodologyVersion = match.methodology_version;
    if (!resolvedLabel) {
      resolvedLabel = `Snapshot v${match.methodology_version} (${match.label})`;
    }
  } else if (spec.mode === 'draft') {
    configOverride = spec.config;
    if (spec.prompts) {
      promptOverridesOverride = buildVersionPromptClearMap(spec.prompts);
    }
    expectedMethodologyVersion =
      typeof spec.config?.methodology_version === 'number'
        ? spec.config.methodology_version
        : activeConfig.methodology_version;
    if (!resolvedLabel) {
      resolvedLabel = `Unsaved Draft (v${expectedMethodologyVersion})`;
    }
  } else {
    if (!resolvedLabel) {
      resolvedLabel = `Active Config (v${activeConfig.methodology_version})`;
    }
  }

  const res = await compileNatalTruthDossierSafe(chart, {
    lifeContext,
    includeNarrativeKernel: true,
    completionRunner,
    configOverride,
    promptOverridesOverride,
  });

  if (!res.ok) {
    return {
      ok: false,
      label: resolvedLabel,
      mode: spec.mode,
      methodology_version: expectedMethodologyVersion,
      error: res.error,
    };
  }

  const d = res.dossier;
  const partitioned = partitionInsightsInvestigationFindings(d.insights_investigation);

  return {
    ok: true,
    label: resolvedLabel,
    mode: spec.mode,
    methodology_version: d.methodology_version ?? expectedMethodologyVersion,
    layer_a_summary: {
      ascendant_sign: d.layer_a.lagnesh_profile.ascendant_sign,
      lagnesh: d.layer_a.lagnesh_profile.lagnesh,
      fact_count: Object.keys(d.layer_a.fact_index || {}).length,
      validated_yogas_count: d.layer_a.validated_yogas.length,
      suppressed_yogas_count: d.layer_a.suppressed_or_cosmetic_yogas.length,
      doshas_count: d.layer_a.doshas_and_hidden_risks.length,
    },
    stage1_findings: {
      verified: partitioned.verified,
      rejected: partitioned.rejected,
      verification_summary: d.insights_investigation?.verification_summary || null,
    },
    insights_bundle: d.insights_bundle || null,
    stage2_verification: d.stage2_verification || null,
    investigation_model: d.investigation_model || null,
    understanding_model: d.understanding_model || null,
    cost_telemetry: d.cost_telemetry || null,
  };
}

export async function runInsightsDryRunComparison(params: {
  chart: CompiledChartData;
  lifeContext?: LifeContextData | null;
  variantA: InsightsDryRunVariantSpec;
  variantB?: InsightsDryRunVariantSpec | null;
  versions?: BirthChartMethodologyVersionSnapshot[];
  completionRunner?: CompletionRunnerFn;
  baseConfig?: BirthChartConversionConfig;
}): Promise<{
  variantA: InsightsDryRunVariantResult;
  variantB: InsightsDryRunVariantResult | null;
}> {
  const [variantA, variantB] = await Promise.all([
    executeInsightsDryRunVariant({
      chart: params.chart,
      lifeContext: params.lifeContext,
      spec: params.variantA,
      versions: params.versions,
      completionRunner: params.completionRunner,
      baseConfig: params.baseConfig,
    }),
    params.variantB
      ? executeInsightsDryRunVariant({
          chart: params.chart,
          lifeContext: params.lifeContext,
          spec: params.variantB,
          versions: params.versions,
          completionRunner: params.completionRunner,
          baseConfig: params.baseConfig,
        })
      : Promise.resolve(null),
  ]);

  return { variantA, variantB };
}

/**
 * Helper to format Double Transit + SAV context snippet cleanly for future Stage 2 slicing.
 */
export function summarizeDoubleTransitFocus(rows: DoubleTransitHouseRow[] | undefined): string[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r) => r.doubleTransitActive)
    .map((r) => `H${r.house} (${r.sign}, SAV ${r.savBindus} - ${r.savVolumeBand})`);
}
