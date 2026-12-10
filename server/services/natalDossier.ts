import { enrichCompiledChart, type CompiledChartData } from './chartCompiler';
import {
  checkMrityuBhaga,
  checkPushkaraStatus,
  computeGrahaYuddhaPairs,
  getDignity,
  getLagnaFunctionalRoles,
  isGandantaDegree,
  SIGN_LORDS,
  SIGNS,
  WESTERN_MODERN_RULERS,
  WESTERN_TRADITIONAL_RULERS,
  type BadhakaReport,
  type DoubleTransitHouseRow,
  type KPCusp,
  type KPSignificatorRow,
  type PlanetaryConditionRow,
  type PlanetaryHealthRow,
  type PlanetPosition,
  type ScoredYogaItem,
  type StructuralDoshaItem,
  type WesternAspectConfiguration,
  type WesternAspectItem,
  type WesternChartData,
  type WesternChartRulerInfo,
  type WesternMutualReceptionItem,
  type WesternPlanetPosition,
  type WesternSectInfo,
} from './jyotishMath';
import type { LifeContextData } from './lifeContextGuard';
import {
  createOpenRouterCompletion,
  getUtilityModelAsync,
  isOpenRouterConfiguredAsync,
  safeExtractJson,
} from './openrouter';
import {
  DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
  DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
} from './enginePromptDefaults';
import {
  getBirthChartConversionConfig,
  getEnginePromptOverrides,
} from './platformSettings';

export const CURRENT_NATAL_DOSSIER_VERSION = 3;

export type KpHouseVerdict = 'supportive' | 'conditional' | 'delayed' | 'mixed' | 'obstructed';

export interface NatalTruthDossierLayerA {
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
      kp_verdict: KpHouseVerdict;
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
  // Phase B1 Citation-Addressable Relational Fact Graph (D1-authoritative, D9 strictly sign/house)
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
    sourceChart: 'D1';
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
    sourceChart: 'D1';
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
    planet_to_planet: Array<{
      factRef: string;
      from: string;
      to: string;
      houseFrom: number;
      houseTo: number;
      isMutual: boolean;
    }>;
    planet_to_house: Array<{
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
    vargaSignIndex: number;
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
    sourceChart: 'D1';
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
      sourceChart: 'D1';
    }>;
    arudhas: Array<{
      factRef: string;
      code: string;
      padaSign: string;
      houseFromLagna: number;
    }>;
  };
  fact_index?: Record<string, string>;
}

export interface NatalNarrativeKernel {
  core_identity_summary: string;
  top_3_structural_tensions: string[];
  active_life_arc: string;
  d1_d9_contrast: string;
  ascendant_degree_maturity: string;
  bhava_chalit_shifts: string;
  d2_hora_and_al_note: string;
  indu_shri_lagna_note: string;
  key_latent_yogas_if_triggered: string[];
  anti_hype_caveats: string[];
  narrative_kernel: string;
  model_used: string;
  generated_by: 'llm' | 'deterministic_fallback';
}

export interface WesternTruthDossierV1 {
  schema_version: 'western_truth_v1';
  sect_and_ruler: {
    chart_type: 'Diurnal' | 'Nocturnal';
    sun_house: number;
    sect_light: 'Sun' | 'Moon';
    benefic_of_sect: 'Jupiter' | 'Venus';
    malefic_of_sect: 'Saturn' | 'Mars';
    ascendant_sign: string;
    ascendant_dms: string;
    midheaven_sign: string;
    midheaven_dms: string;
    angle_cusp_minute_sensitive: boolean;
    dominant_element: string;
    dominant_modality: string;
    chart_ruler: WesternChartRulerInfo;
  };
  dignity_hierarchy: {
    powerhouse_planets: Array<{
      planet: string;
      sign: string;
      house: number;
      dignity: string;
      sect_alignment: string;
      solar_condition: string;
      strength_score: number;
      why_dominant: string;
    }>;
    strained_planets: Array<{
      planet: string;
      sign: string;
      house: number;
      dignity: string;
      vulnerability: string;
      offset_or_protection: string;
    }>;
    mutual_receptions: WesternMutualReceptionItem[];
    dispositor_backbone: {
      traditional_finals: string[];
      modern_finals: string[];
      traditional_loops: string[][];
      summary: string;
    };
  };
  tight_structural_aspects: Array<{
    bodyA: string;
    aspect: string;
    bodyB: string;
    orb: number;
    orbTier: string;
    weightScore: number;
  }>;
  configurations: WesternAspectConfiguration[];
  house_promises: Record<
    string,
    {
      cusp_sign: string;
      traditional_ruler: string;
      modern_ruler: string;
      occupants: string[];
      verdict: 'supportive' | 'conditional' | 'mixed' | 'strained';
      score: number;
      note: string;
    }
  >;
  domain_pre_audits: {
    love_and_partnership: {
      structural_verdict: string;
      positive_weights_0_100: number;
      friction_weights_0_100: number;
      key_anchors: string[];
    };
    vocation_and_authority: {
      structural_verdict: string;
      positive_weights_0_100: number;
      friction_weights_0_100: number;
      key_anchors: string[];
    };
    resources_and_worth: {
      structural_verdict: string;
      positive_weights_0_100: number;
      friction_weights_0_100: number;
      key_anchors: string[];
    };
    mind_and_vitality: {
      physical_resilience: string;
      mental_pattern: string;
      key_anchors: string[];
    };
    growth_and_relocation: {
      promise_level: string;
      key_anchors: string[];
    };
  };
  unresolved_contradictions: string[];
  narrative_kernel: string;
}

export interface NatalTruthDossierV1 {
  version: number;
  generated_at: string;
  layer_a: NatalTruthDossierLayerA;
  layer_b: NatalNarrativeKernel | null;
  western_dossier?: WesternTruthDossierV1;
}

const PLANET_DOMAINS: Record<string, string[]> = {
  Sun: ['authority', 'vitality', 'leadership'],
  Moon: ['mind', 'emotional_security', 'home'],
  Mars: ['drive', 'property', 'courage'],
  Mercury: ['intellect', 'commerce', 'communication'],
  Jupiter: ['wisdom', 'wealth', 'dharma'],
  Venus: ['partnership', 'comforts', 'creativity'],
  Saturn: ['career', 'longevity', 'endurance'],
  Rahu: ['ambition', 'foreign', 'innovation'],
  Ketu: ['detachment', 'research', 'intuition'],
};

const HOUSE_NOTES: Record<number, string> = {
  1: 'Self-direction, vitality, and personal agency',
  2: 'Savings, speech, family roots, and resources',
  3: 'Initiative, skills, siblings, and self-effort',
  4: 'Emotional anchor, home, mother, and fixed assets',
  5: 'Creativity, discernment, romance, and children',
  6: 'Service, routines, competition, and health recovery',
  7: 'Committed partnership, contracts, and public interface',
  8: 'Deep transformation, shared assets, and resilience',
  9: 'Dharma, mentors, higher learning, and fortune',
  10: 'Career vocation, reputation, and public authority',
  11: 'Gains, alliances, income streams, and fulfillment',
  12: 'Foreign ties, retreat, expenditure, and inner release',
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function getHouseLord(ascSignIdx: number, houseNum: number): string {
  const lords = [
    'Mars',
    'Venus',
    'Mercury',
    'Moon',
    'Sun',
    'Mercury',
    'Venus',
    'Mars',
    'Jupiter',
    'Saturn',
    'Saturn',
    'Jupiter',
  ];
  return lords[(ascSignIdx + houseNum - 1) % 12];
}

function getVargaDignitySimple(planet: string, signIdx: number): string {
  const ownSigns: Record<string, number[]> = {
    Sun: [4],
    Moon: [3],
    Mars: [0, 7],
    Mercury: [2, 5],
    Jupiter: [8, 11],
    Venus: [1, 6],
    Saturn: [9, 10],
  };
  const exalt: Record<string, number> = {
    Sun: 0,
    Moon: 1,
    Mars: 9,
    Mercury: 5,
    Jupiter: 3,
    Venus: 11,
    Saturn: 6,
  };
  const debil: Record<string, number> = {
    Sun: 6,
    Moon: 7,
    Mars: 3,
    Mercury: 11,
    Jupiter: 9,
    Venus: 5,
    Saturn: 0,
  };
  if (exalt[planet] === signIdx) return 'Exalted';
  if (ownSigns[planet]?.includes(signIdx)) return 'Own Sign';
  if (debil[planet] === signIdx) return 'Debilitated';
  return 'Neutral';
}

function evaluateKpHouseVerdict(
  houseNum: number,
  cusps: KPCusp[],
  significators: KPSignificatorRow[]
): KpHouseVerdict {
  const cusp = cusps.find((c) => c.house === houseNum);
  if (!cusp) return 'mixed';
  const cslSig = significators.find((s) => s.planet === cusp.subLord);
  const sigHouses = new Set(cslSig?.signifiesHouses || []);

  const favorableMap: Record<number, number[]> = {
    1: [1, 5, 9, 11],
    2: [2, 6, 11],
    3: [3, 9, 11],
    4: [4, 11, 2],
    5: [5, 2, 11, 9],
    6: [6, 10, 11],
    7: [7, 2, 11, 5],
    8: [8, 11, 9],
    9: [9, 5, 11, 1],
    10: [10, 6, 11, 2],
    11: [11, 2, 6, 10],
    12: [12, 9, 3, 11],
  };

  const obstructionMap: Record<number, number[]> = {
    1: [6, 8, 12],
    2: [5, 8, 12],
    4: [3, 8, 12],
    5: [4, 10, 12],
    7: [1, 6, 10],
    9: [8, 12],
    10: [5, 8, 12],
    11: [8, 12],
  };

  const favCount = (favorableMap[houseNum] || [houseNum, 11]).filter((h) => sigHouses.has(h)).length;
  const obsCount = (obstructionMap[houseNum] || [8, 12]).filter((h) => sigHouses.has(h)).length;

  if (favCount >= 2 && obsCount === 0) return 'supportive';
  if (favCount >= 1 && obsCount >= 1) return sigHouses.has(11) ? 'conditional' : 'mixed';
  if (favCount === 0 && obsCount >= 2) return 'obstructed';
  if (sigHouses.has(6) || sigHouses.has(12)) return 'delayed';
  return favCount >= 1 ? 'supportive' : 'conditional';
}

function classifyYogaDomains(y: ScoredYogaItem): string[] {
  const txt = `${y.name} ${y.category} ${y.summary}`.toLowerCase();
  const domains: string[] = [];
  if (/dhana|wealth|lakshmi|indu|shri/.test(txt)) domains.push('wealth');
  if (/raj|amatyakaraka|career|bhadr|sasa|ruchaka|hamsa/.test(txt)) domains.push('career');
  if (/gajakesari|budh|saraswati|mind/.test(txt)) domains.push('wisdom');
  if (/malavya|marriage|kalatra|venus/.test(txt)) domains.push('marriage');
  if (/vipareeta|neecha/.test(txt)) domains.push('resilience');
  if (domains.length === 0) domains.push('life_arc');
  return domains;
}

function classifyDoshaDomains(d: StructuralDoshaItem): string[] {
  const txt = `${d.slug} ${d.name}`.toLowerCase();
  if (/7l|punarphoo|marriage/.test(txt)) return ['marriage', 'mental_wellness'];
  if (/10l/.test(txt)) return ['career'];
  if (/2l|daridra/.test(txt)) return ['wealth'];
  if (/grahan|kemadruma/.test(txt)) return ['mental_wellness', 'clarity'];
  return ['general_caution'];
}

function deriveArchetypeLabel(params: {
  lagneshPhi: number;
  strongestPlanet: string;
  careerScore: number;
  marriageScore: number;
  wealthScore: number;
  hasDelayed7H: boolean;
  lagneshAligned: boolean;
}): string {
  const { strongestPlanet, careerScore, wealthScore, hasDelayed7H, lagneshAligned } = params;
  if (strongestPlanet === 'Saturn' && careerScore >= 7) {
    return 'Slow-Burn Institutional Builder';
  }
  if (strongestPlanet === 'Jupiter' && lagneshAligned) {
    return 'Steady Ethical Advisor & Mentor';
  }
  if ((strongestPlanet === 'Mercury' || strongestPlanet === 'Rahu') && careerScore >= 6.8) {
    return 'Adaptive Strategist & Problem-Solver';
  }
  if (strongestPlanet === 'Venus' && wealthScore >= 7) {
    return 'Refined Creator & Relationship Steward';
  }
  if (strongestPlanet === 'Mars') {
    return 'Decisive Pioneer & Field Builder';
  }
  if (hasDelayed7H) {
    return 'Self-Forged Path Toward Mature Partnership';
  }
  return 'Balanced Self-Directed Growth Arc';
}

/**
 * Pure deterministic Stage-0 / Activation compiler ($0, 0ms).
 * Consumes Phase 1 chart metrics and optionally Desh-Kaal-Patra life context.
 */
export function buildNatalTruthDossierLayerA(
  rawChart: CompiledChartData,
  lifeContext?: LifeContextData | null
): NatalTruthDossierLayerA {
  // Ensure Phase 1 + Phase B1 precision fields exist even for legacy saved charts (zero API calls)
  const needsUpgrade =
    !rawChart.planetaryHealth ||
    !rawChart.scoredYogas ||
    !rawChart.structuralFlags ||
    !rawChart.ascendantMaturity ||
    !rawChart.specialPoints ||
    !rawChart.bhavaChalit ||
    !rawChart.dispositorChain ||
    !Array.isArray(rawChart.conditions) ||
    rawChart.conditions.length === 0 ||
    rawChart.conditions[0]?.deeptaadiAvastha === undefined;
  const chart = needsUpgrade ? enrichCompiledChart(rawChart).chartJson : rawChart;

  const planets = chart.planets || [];
  const asc = planets.find((p) => p.name === 'Ascendant');
  const ascSignIdx = asc?.signIndex ?? 0;
  const healthRows: PlanetaryHealthRow[] = chart.planetaryHealth || [];
  const scoredYogas: ScoredYogaItem[] = chart.scoredYogas || [];
  const flags = chart.structuralFlags;
  const maturity = chart.ascendantMaturity;
  const special = chart.specialPoints;
  const chalit = chart.bhavaChalit;
  const disp = chart.dispositorChain;
  const savArr = chart.ashtakavarga?.sarva || Array(12).fill(28);
  const d9 = chart.vargas?.D9;
  const d10 = chart.vargas?.D10;
  const d2 = chart.vargas?.D2;

  const findPhi = (name: string): PlanetaryHealthRow | undefined =>
    healthRows.find((r) => r.planet === name);
  const findPlanet = (name: string): PlanetPosition | undefined =>
    planets.find((p) => p.name === name);

  // 1. Birth-time sensitivity
  const ascDeg = maturity?.degreeInSign ?? asc?.degreeInSign ?? 15;
  const lagnaNearSandhi = Boolean(maturity?.isSandhi || maturity?.isGandanta);
  // 3°20' per Navamsa (D9 boundary sensitivity ~0.25°); 3° per D10 boundary
  const d9SlotDist = Math.min(ascDeg % (30 / 9), 30 / 9 - (ascDeg % (30 / 9)));
  const d10SlotDist = Math.min(ascDeg % 3, 3 - (ascDeg % 3));
  const d9OrD10BoundaryRisk = d9SlotDist < 0.4 || d10SlotDist < 0.35;
  const bta = lifeContext?.birth_time_accuracy;
  const kpMinuteSensitive =
    bta === 'approximate' || bta === 'sunrise_unknown' || d9OrD10BoundaryRisk || lagnaNearSandhi;

  let cautionNote: string | null = null;
  if (bta === 'approximate' || bta === 'sunrise_unknown') {
    cautionNote =
      'Birth time is approximate/unknown; prioritize Chandra Lagna (Moon), active Mahadasha/Antardasha, and broad house signifiers over minute-sensitive KP Sub-Lords or borderline D9/D10 cusps.';
  } else if (lagnaNearSandhi || d9OrD10BoundaryRisk) {
    const boundaryKind = maturity?.isGandanta
      ? 'Gandanta junction'
      : lagnaNearSandhi
      ? 'sign/cusp'
      : 'D9/D10 Navamsa-Dasamsa';
    cautionNote = `Ascendant sits near a ${boundaryKind} boundary (${ascDeg.toFixed(2)}°); confirm past life anchors if timing precision matters.`;
  }

  // 2. Lagnesh Profile
  const lagnesh = maturity?.lagnesh || getHouseLord(ascSignIdx, 1);
  const lagneshPos = findPlanet(lagnesh);
  const lagneshPhi = findPhi(lagnesh)?.totalScore ?? 60;
  const lagneshNb = flags?.neechaBhanga.find((n) => n.planet === lagnesh && n.isCancelled);
  const d1StateStr = lagneshPos
    ? `${lagneshPos.dignity} in ${lagneshPos.sign} (H${lagneshPos.house})${
        lagneshPos.isRetrograde ? ' · Retrograde' : ''
      }${lagneshNb ? ' · Neecha Bhanga active' : ''}`
    : 'Placed normally';
  const d9StateStr = maturity
    ? `${maturity.lagneshD9Dignity} in ${maturity.lagneshD9Sign} (D9)`
    : 'Balanced in D9';

  const coreImplication =
    lagneshPhi >= 72
      ? `${lagnesh} as Lagnesh gives durable self-direction and steady recovery through challenges.`
      : lagneshNb
      ? `Initial self-questioning converts into earned resilience and specialized authority over time (${lagnesh} Neecha Bhanga).`
      : lagneshPhi < 50
      ? `${lagnesh} requires pacing, structured routines, and supportive allies so energy is not scattered.`
      : `${lagnesh} balances practical adaptability with steady growth across Dashas.`;

  const ascMaturityLabel = maturity
    ? `${
        maturity.maturityBand === 'early_immature'
          ? 'Early-degree (<5°)'
          : maturity.maturityBand === 'late_mature'
          ? 'Late-degree (>25°)'
          : 'Mid-degree (5°–25°)'
      } (${maturity.degreeInSign}°, ${maturity.nakshatra} P${maturity.pada})${
        maturity.isSandhi ? ' — Sandhi sensitivity' : ''
      }`
    : `${ascDeg.toFixed(1)}° in ${asc?.sign || 'Aries'}`;

  // 3. House Promises (1..12)
  const housePromises: NatalTruthDossierLayerA['house_promises'] = {};
  const houseScores: Record<number, number> = {};

  for (let h = 1; h <= 12; h++) {
    const signIdx = (ascSignIdx + h - 1) % 12;
    const sav = savArr[signIdx] ?? 26;
    const lord = getHouseLord(ascSignIdx, h);
    const lordPhi = findPhi(lord)?.totalScore ?? 58;
    const occupants = planets.filter((p) => p.name !== 'Ascendant' && p.house === h);
    const kpVerdict = evaluateKpHouseVerdict(h, chart.kp?.cusps || [], chart.kp?.significators || []);

    let occAdj = 0;
    for (const o of occupants) {
      const oPhi = findPhi(o.name)?.totalScore ?? 55;
      if (['Jupiter', 'Venus', 'Mercury', 'Moon'].includes(o.name)) {
        occAdj += oPhi >= 60 ? 5 : 2;
      } else {
        occAdj += oPhi >= 70 ? 2 : -4;
      }
    }

    const kpAdj =
      kpVerdict === 'supportive'
        ? 9
        : kpVerdict === 'conditional'
        ? 2
        : kpVerdict === 'mixed'
        ? -2
        : kpVerdict === 'delayed'
        ? -4
        : -10;
    const savAdj = sav >= 30 ? 8 : sav >= 26 ? 3 : sav < 22 ? -7 : 0;

    const score = clamp(Math.round(lordPhi * 0.65 + 22 + occAdj + kpAdj + savAdj), 28, 96);
    houseScores[h] = score;

    const baseNote = HOUSE_NOTES[h] || 'Domain structure';
    const noteSuffix =
      kpVerdict === 'supportive'
        ? 'well-backed by KP Sub-Lord and SAV'
        : kpVerdict === 'delayed'
        ? 'matures patiently after initial effort'
        : kpVerdict === 'obstructed'
        ? 'requires realistic expectations and careful timing'
        : 'responsive during supportive Dasha windows';

    housePromises[String(h)] = {
      score,
      sav,
      kp_verdict: kpVerdict,
      note: `${baseNote} — ${noteSuffix}`,
    };
  }

  // 4. Command Hierarchy (Top Powerhouse & Vulnerable Planets)
  const sortedByPhi = [...healthRows].sort((a, b) => b.totalScore - a.totalScore);
  const karakaMap = new Map((chart.jaimini?.karakas || []).map((k) => [k.planet, k.code]));

  const topPowerhouse = sortedByPhi
    .filter((r) => r.totalScore >= 64)
    .slice(0, 3)
    .map((r) => {
      const p = findPlanet(r.planet);
      const akCode = karakaMap.get(r.planet);
      const cond = chart.conditions?.find((c) => c.planet === r.planet);
      const reasons: string[] = [];
      if (p?.dignity === 'Exalted' || p?.dignity === 'Own Sign') reasons.push(p.dignity);
      if (cond?.isVargottama) reasons.push('Vargottama');
      if (r.isNeechaBhanga) reasons.push('Neecha Bhanga');
      if (akCode) reasons.push(`Jaimini ${akCode}`);
      if (p) reasons.push(`H${p.house}`);
      return {
        planet: r.planet,
        composite_health_0_100: r.totalScore,
        authority_index_0_10: round1(r.totalScore / 10),
        why_dominant: reasons.join(' + ') || r.factors.slice(0, 3).join(', ') || 'High multi-varga strength',
        primary_domains: PLANET_DOMAINS[r.planet] || ['general'],
      };
    });

  const vulnerable = [...healthRows]
    .sort((a, b) => a.totalScore - b.totalScore)
    .filter((r) => r.totalScore < 56)
    .slice(0, 3)
    .map((r) => {
      const p = findPlanet(r.planet);
      const d9Pl = d9?.placements.find((pl) => pl.name === r.planet);
      const d9Dig = d9Pl ? getVargaDignitySimple(r.planet, d9Pl.signIndex) : 'Neutral';
      const jup = findPlanet('Jupiter');
      const hasJupShield = Boolean(jup && p && [0, 4, 6, 8].includes((p.signIndex - jup.signIndex + 12) % 12));
      return {
        planet: r.planet,
        composite_health_0_100: r.totalScore,
        primary_vulnerability: r.factors.slice(0, 3).join(' · ') || `Dusthana/low Shadbala in H${p?.house ?? '?'}`,
        offset_or_protection: r.isNeechaBhanga
          ? 'Neecha Bhanga cancellation converts early strain into competence'
          : d9Dig === 'Exalted' || d9Dig === 'Own Sign'
          ? `Uplifted in D9 Navamsa (${d9Dig})`
          : hasJupShield
          ? 'Jupiter aspect moderates downside pressure'
          : 'Improves when paired with conscious pacing and Dasha awareness',
      };
    });

  const dispNote = disp?.finalDispositors.length
    ? `Final dispositor(s): ${disp.finalDispositors.join(', ')}`
    : disp?.mutualReceptions.length
    ? `Mutual reception anchor(s): ${disp.mutualReceptions.map(([a, b]) => `${a}-${b}`).join(', ')}`
    : 'Circular dispositor flow across houses';

  const chalitNotes = (chalit?.shifts || [])
    .filter((s) => s.shifted)
    .map((s) => `${s.planet} shifts from H${s.rashiHouse} (Rashi) to H${s.chalitHouse} (Bhava Chalit)`);

  // 5. Yogas Split (YSI >= 50 vs suppressed)
  const validatedYogas = scoredYogas
    .filter((y) => y.ysiTotal >= 50 && y.status !== 'Blocked')
    .slice(0, 10)
    .map((y) => ({
      name: y.name,
      classification: y.category || 'Classical',
      formula_proof: y.summary,
      ysi_score_0_110: y.ysiTotal,
      status: y.status,
      domains: classifyYogaDomains(y),
      real_world_expression: `${y.status} combination (${y.ysiTotal}/110 YSI) — expresses clearest during Dashas of ${y.planets.join('/')}.`,
    }));

  const suppressedYogas = scoredYogas
    .filter((y) => y.ysiTotal < 50 || y.status === 'Blocked')
    .slice(0, 6)
    .map((y) => ({
      name: y.name,
      reason_downgraded: `YSI ${y.ysiTotal}/110 (${y.status}) — secondary nuance rather than primary chart driver.`,
    }));

  // 6. Doshas & Hidden Risks with offsets
  const doshasList = (flags?.doshas || []).map((d) => {
    const jup = findPlanet('Jupiter');
    const offset = d.cancelledOrMitigated
      ? 'Structural mitigation present — moderates harsh extremes'
      : jup && (findPhi('Jupiter')?.totalScore ?? 0) >= 65
      ? 'Strong natal Jupiter supports steady correction'
      : 'Manageable through awareness and favorable Dasha timing';
    return {
      name: d.name,
      severity_0_10: d.severity,
      d1_trigger: d.notes,
      d9_status: d9 ? 'Cross-checked against D9 Navamsa placements' : 'D1 check',
      offset_present: offset,
      domains: classifyDoshaDomains(d),
    };
  });

  // 7. Snapshot Scores (0-100 & 0-10)
  const avgPhi = healthRows.length
    ? healthRows.reduce((s, r) => s + r.totalScore, 0) / healthRows.length
    : 60;
  const d9StrongCount = (d9?.placements || []).filter((pl) => {
    if (pl.name === 'Ascendant') return false;
    const dig = getVargaDignitySimple(pl.name, pl.signIndex);
    return dig === 'Exalted' || dig === 'Own Sign';
  }).length;
  const d9Amp = clamp(round1(4.8 + d9StrongCount * 0.9 + (maturity?.lagneshD1D9Aligned ? 1.2 : 0)), 3.0, 9.8);

  const careerPositive = clamp(
    Math.round((houseScores[10] * 0.45 + houseScores[6] * 0.25 + houseScores[11] * 0.3)),
    25,
    95
  );
  const wealthPositive = clamp(
    Math.round(houseScores[2] * 0.35 + houseScores[11] * 0.4 + houseScores[9] * 0.25),
    25,
    95
  );
  const marriagePositive = clamp(
    Math.round(houseScores[7] * 0.5 + houseScores[2] * 0.2 + (findPhi('Venus')?.totalScore ?? 60) * 0.3),
    25,
    95
  );
  const healthPositive = clamp(Math.round(houseScores[1] * 0.55 + lagneshPhi * 0.45), 25, 95);

  const topYogaBoost = validatedYogas.some((y) => y.status === 'Foundational') ? 6 : validatedYogas.length > 0 ? 3 : 0;
  const overallPower = clamp(Math.round(avgPhi * 0.72 + d9Amp * 2.2 + topYogaBoost), 35, 95);
  const stabilityIndex = clamp(
    round1((houseScores[1] + houseScores[4] + (findPhi('Moon')?.totalScore ?? 60)) / 30),
    3.0,
    9.6
  );

  // 8. Domain Pre-Audits
  const venD1 = findPlanet('Venus');
  const venD9Pl = d9?.placements.find((p) => p.name === 'Venus');
  const venD9Dig = venD9Pl ? getVargaDignitySimple('Venus', venD9Pl.signIndex) : 'Neutral';
  const satPhi = findPhi('Saturn')?.totalScore ?? 60;
  const has7lDusthana = Boolean(flags?.doshas.some((d) => d.slug === '7l_dusthana'));
  const hasPunarphoo = Boolean(flags?.doshas.some((d) => d.slug === 'punarphoo'));
  const marriageVerdict =
    housePromises['7'].kp_verdict === 'supportive' && !has7lDusthana && !hasPunarphoo
      ? 'Clear Relational Support'
      : marriagePositive >= 62
      ? 'Delayed or Deliberate but Supported'
      : 'Requires Conscious Selection & Patience';

  const marriageFriction = clamp(
    100 - marriagePositive + (hasPunarphoo ? 10 : 0) + (has7lDusthana ? 8 : 0),
    18,
    85
  );

  const l10Name = getHouseLord(ascSignIdx, 10);
  const l10D10 = d10?.placements.find((p) => p.name === l10Name);
  const l10D10Dig = l10D10 ? getVargaDignitySimple(l10Name, l10D10.signIndex) : 'Neutral';
  const careerFriction = clamp(100 - careerPositive + (flags?.doshas.some((d) => d.slug === '10l_combust') ? 8 : 0), 15, 82);
  const bestCareerMode =
    houseScores[7] > houseScores[6] + 6 || (findPhi('Mercury')?.totalScore ?? 0) >= 72
      ? 'Independent consulting, ownership, or strategic advisory blends well'
      : houseScores[6] >= houseScores[7]
      ? 'Structured mastery, specialization, or institutional leadership excels'
      : 'Hybrid expertise combining steady execution with autonomous scope';

  const d2Placements = d2?.placements || [];
  const sunHoraCount = d2Placements.filter((p) => p.name !== 'Ascendant' && p.signIndex === 4).length;
  const moonHoraCount = d2Placements.filter((p) => p.name !== 'Ascendant' && p.signIndex === 3).length;
  const al = chart.jaimini?.arudhaPadas?.find((a) => a.code === 'AL');
  const d2HoraNote = `${
    sunHoraCount > moonHoraCount
      ? 'Sun Hora (Leo) majority favors self-earned authority'
      : moonHoraCount > sunHoraCount
      ? 'Moon Hora (Cancer) majority favors steady liquid reserves & partnerships'
      : 'Balanced Sun/Moon Hora energy'
  }; Arudha Lagna (AL) in ${al?.padaSign || 'D1'} shapes public material standing.`;

  const induNote = special?.induLagna
    ? `Indu Lagna in ${special.induLagna.sign} (H${special.induLagna.houseFromLagna}, lord ${special.induLagna.lord})${
        special.induLagna.occupants.length > 0 ? ` occupied by ${special.induLagna.occupants.join(', ')}` : ''
      }; Shri Lagna in ${special.shriLagna.sign} (H${special.shriLagna.houseFromLagna}).`
    : 'Indu/Shri Lagna computed at baseline.';

  const leakageFlags = (flags?.doshas || [])
    .filter((d) => d.slug === '2l_in_12h' || d.slug === 'daridra_11l')
    .map((d) => d.notes);

  const foreignScore = Math.round((houseScores[9] + houseScores[12] + houseScores[3]) / 3);

  // 9. Unresolved Contradictions (Feeds Stage 4 Deeper Analysis suggestions)
  const contradictions: string[] = [];
  if ((houseScores[7] < 60 || has7lDusthana) && (venD9Dig === 'Exalted' || venD9Dig === 'Own Sign' || marriagePositive >= 62)) {
    contradictions.push(
      `D1 7th house/lord shows caution or delay, while D9 Venus (${venD9Dig}) and deeper weights support durable commitment.`
    );
  }
  if (lagneshPhi < 58 && careerPositive >= 70) {
    contradictions.push(
      `Strong 10th/11th career architecture (${careerPositive}/100) contrasts with lower Lagnesh confidence (${lagneshPhi}/100).`
    );
  }
  if (chalitNotes.length > 0) {
    contradictions.push(`Bhava-Chalit house shift active: ${chalitNotes[0]}.`);
  }
  if (suppressedYogas.length > 0 && validatedYogas.length > 0) {
    contradictions.push(
      `Operative ${validatedYogas[0].name} dominates over softer textbook combinations (${suppressedYogas[0].name}).`
    );
  }
  if (contradictions.length === 0) {
    contradictions.push(
      `${topPowerhouse[0]?.planet || 'Primary lord'} leadership balances ${
        vulnerable[0]?.planet ? `vulnerability in ${vulnerable[0].planet}` : 'multi-house pacing'
      } across Dashas.`
    );
  }

  const badhaka: BadhakaReport | undefined = flags?.badhaka;
  const kendraNotes = (flags?.kendradhipati || []).map((k) => k.notes);

  // 10. Phase B1 Citation-Addressable Relational Fact Graph
  const factIndex: Record<string, string> = {};
  const slugToken = (v: string) =>
    v
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

  const functionalRoles = getLagnaFunctionalRoles(ascSignIdx);
  const functionalByPlanet = new Map(functionalRoles.map((r) => [r.planet, r]));
  const conditionByPlanet = new Map<string, PlanetaryConditionRow>(
    (chart.conditions || []).map((c) => [c.planet, c])
  );
  const chalitByPlanet = new Map((chalit?.shifts || []).map((s) => [s.planet, s]));
  const shadbalaByPlanet = new Map(
    (chart.shadbala?.planets || []).map((r) => [r.planet, r])
  );
  const realPlanets = planets.filter((p) => p.name !== 'Ascendant' && p.name !== 'Midheaven');

  const ascPushkara = checkPushkaraStatus(ascSignIdx, ascDeg);
  const ascMrityu = checkMrityuBhaga('Ascendant', ascSignIdx, ascDeg);
  const ascIsGandanta = Boolean(maturity?.isGandanta ?? isGandantaDegree(ascSignIdx, ascDeg));
  const ascIsSandhi = Boolean(maturity?.isSandhi ?? (ascDeg < 1.0 || ascDeg > 29.0));
  const d9AscIdx = d9?.ascendantSignIndex ?? ascSignIdx;
  const ascendantFact: NonNullable<NatalTruthDossierLayerA['ascendant_fact']> = {
    factRef: 'fact:ascendant',
    sign: asc?.sign || SIGNS[ascSignIdx] || 'Aries',
    signIndex: ascSignIdx,
    degreeInSign: Number(ascDeg.toFixed(2)),
    dms: asc?.dms || maturity?.dms || '',
    nakshatra: asc?.nakshatra || maturity?.nakshatra || 'Ashwini',
    pada: asc?.pada || maturity?.pada || 1,
    nakshatraLord: asc?.nakshatraLord || maturity?.nakshatraLord || 'Ketu',
    signLord: SIGN_LORDS[ascSignIdx],
    lagnesh,
    d9Sign: SIGNS[d9AscIdx] || 'Aries',
    d9SignIndex: d9AscIdx,
    isGandanta: ascIsGandanta,
    isSandhi: ascIsSandhi,
    isPushkaraNavamsha: ascPushkara.isPushkaraNavamsha,
    isPushkaraBhaga: ascPushkara.isPushkaraBhaga,
    isMrityuBhaga: ascMrityu.isMrityuBhaga,
    mrityuBhagaDegree: ascMrityu.mrityuBhagaDegree,
    sourceChart: 'D1',
  };
  factIndex[ascendantFact.factRef] = `Ascendant in ${ascendantFact.sign} ${ascendantFact.degreeInSign}° (${ascendantFact.nakshatra} P${ascendantFact.pada}), Lord ${ascendantFact.lagnesh}, D9 ${ascendantFact.d9Sign}`;

  // Precompute planet-to-house & planet-to-planet aspect edges
  const aspectHousesMap = new Map<string, number[]>();
  for (const p of realPlanets) {
    const cond = conditionByPlanet.get(p.name);
    if (cond?.aspectsHouses && cond.aspectsHouses.length > 0) {
      aspectHousesMap.set(p.name, cond.aspectsHouses);
    } else {
      const s = new Set<number>([((p.house + 6 - 1) % 12) + 1]);
      if (p.name === 'Mars') {
        s.add(((p.house + 3 - 1) % 12) + 1);
        s.add(((p.house + 7 - 1) % 12) + 1);
      } else if (p.name === 'Jupiter' || p.name === 'Rahu' || p.name === 'Ketu') {
        s.add(((p.house + 4 - 1) % 12) + 1);
        s.add(((p.house + 8 - 1) % 12) + 1);
      } else if (p.name === 'Saturn') {
        s.add(((p.house + 2 - 1) % 12) + 1);
        s.add(((p.house + 9 - 1) % 12) + 1);
      }
      aspectHousesMap.set(p.name, Array.from(s).sort((a, b) => a - b));
    }
  }

  const planetToPlanetDirected = new Set<string>();
  const aspectsPlanetsMap = new Map<string, string[]>();
  const aspectedByHouseMap = new Map<number, string[]>();

  for (const p of realPlanets) {
    const targetsH = aspectHousesMap.get(p.name) || [];
    const hitPlanets: string[] = [];
    for (const h of targetsH) {
      const hList = aspectedByHouseMap.get(h) || [];
      hList.push(p.name);
      aspectedByHouseMap.set(h, hList);
      for (const other of realPlanets) {
        if (other.name !== p.name && other.house === h) {
          hitPlanets.push(other.name);
          planetToPlanetDirected.add(`${p.name}|${other.name}`);
        }
      }
    }
    aspectsPlanetsMap.set(p.name, hitPlanets);
  }

  const warPairs = computeGrahaYuddhaPairs(realPlanets);

  const planetaryFacts: NonNullable<NatalTruthDossierLayerA['planetary_facts']> = realPlanets.map((p) => {
    const cond = conditionByPlanet.get(p.name);
    const func = functionalByPlanet.get(p.name);
    const chalitRow = chalitByPlanet.get(p.name);
    const isNode = p.name === 'Rahu' || p.name === 'Ketu';
    const sb = !isNode ? shadbalaByPlanet.get(p.name) : undefined;
    const bavRow = !isNode ? chart.ashtakavarga?.bhinna?.[p.name] : undefined;
    const bavTotal =
      !isNode && Array.isArray(bavRow)
        ? bavRow.reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0)
        : null;

    const pushkara = checkPushkaraStatus(p.signIndex, p.degreeInSign);
    const mrityu = checkMrityuBhaga(p.name, p.signIndex, p.degreeInSign);
    const isGandanta = Boolean(cond?.isGandanta ?? isGandantaDegree(p.signIndex, p.degreeInSign));
    const isPushkaraNavamsha = Boolean(cond?.isPushkaraNavamsha ?? pushkara.isPushkaraNavamsha);
    const isPushkaraBhaga = Boolean(cond?.isPushkaraBhaga ?? pushkara.isPushkaraBhaga);
    const isMrityuBhaga = Boolean(cond?.isMrityuBhaga ?? mrityu.isMrityuBhaga);
    const mrityuBhagaDegree = cond?.mrityuBhagaDegree ?? mrityu.mrityuBhagaDegree;
    const yuddhaWith =
      cond?.grahaYuddhaWith ??
      warPairs
        .filter((pair) => pair.planets[0] === p.name || pair.planets[1] === p.name)
        .map((pair) => (pair.planets[0] === p.name ? pair.planets[1] : pair.planets[0]));
    const inGrahaYuddha = Boolean(cond?.inGrahaYuddha ?? yuddhaWith.length > 0);
    const isNeechaBhanga = Boolean(flags?.neechaBhanga.some((n) => n.planet === p.name && n.isCancelled));
    const d9Match = d9?.placements.find((pl) => pl.name === p.name);
    const isVargottama = Boolean(cond?.isVargottama ?? (d9Match && d9Match.signIndex === p.signIndex));
    const aspectsHouses = aspectHousesMap.get(p.name) || [];
    const aspectsPlanets = aspectsPlanetsMap.get(p.name) || [];
    const conjunctWith = cond?.conjunctWith || [];
    const conjunctionsWithOrbs = cond?.conjunctionsWithOrbs || [];
    const factRef = `fact:planet:${slugToken(p.name)}`;

    const row = {
      factRef,
      planet: p.name,
      sign: p.sign,
      signIndex: p.signIndex,
      house: p.house,
      chalitHouse: chalitRow?.chalitHouse ?? p.house,
      degreeInSign: Number(p.degreeInSign.toFixed(2)),
      dms: p.dms,
      nakshatra: p.nakshatra,
      pada: p.pada,
      nakshatraLord: p.nakshatraLord,
      signDispositor: SIGN_LORDS[p.signIndex],
      nakshatraDispositor: p.nakshatraLord,
      dignity: p.dignity,
      isExalted: p.dignity === 'Exalted',
      isDebilitated: p.dignity === 'Debilitated',
      isOwnSign: p.dignity === 'Own Sign',
      isNeechaBhanga,
      isRetrograde: Boolean(p.isRetrograde),
      isCombust: Boolean(cond?.isCombust),
      sunSeparationDeg: cond?.sunSeparationDeg ?? null,
      combustionOrbDeg: cond?.combustionOrbDeg ?? null,
      inGrahaYuddha,
      grahaYuddhaWith: yuddhaWith,
      baladiAvastha: cond?.baladiAvastha || 'Yuva (Adult)',
      jagradadiAvastha: cond?.jagradadiAvastha || 'Swapna (Dreaming)',
      deeptaadiAvastha: cond?.deeptaadiAvastha || 'Shanta (Composed)',
      isVargottama,
      isGandanta,
      isPushkaraNavamsha,
      isPushkaraBhaga,
      isMrityuBhaga,
      mrityuBhagaDegree,
      functionalNature: func?.functionalNature || 'Mixed / Neutral',
      functionalRoles: func?.roles || [],
      aspectsHouses,
      aspectsPlanets,
      conjunctWith,
      conjunctionsWithOrbs,
      shadbalaVirupas: isNode ? null : sb ? Number(sb.totalVirupas.toFixed(1)) : null,
      ashtakavargaBindusTotal: isNode ? null : bavTotal,
      sourceChart: 'D1' as const,
    };

    factIndex[factRef] = `${p.name} in ${p.sign} (H${p.house}, ${row.degreeInSign}°), ${p.nakshatra} P${p.pada}, Dispositor ${row.signDispositor}, ${row.dignity}, ${row.deeptaadiAvastha}`;
    return row;
  });

  // House Lordships
  const houseLordships: NonNullable<NatalTruthDossierLayerA['house_lordships']> = [];
  for (let h = 1; h <= 12; h++) {
    const signIdx = (ascSignIdx + h - 1) % 12;
    const lordName = SIGN_LORDS[signIdx];
    const lordPos = findPlanet(lordName);
    const lordFunc = functionalByPlanet.get(lordName);
    const occupants = realPlanets.filter((p) => p.house === h).map((p) => p.name);
    const aspectedBy = aspectedByHouseMap.get(h) || [];
    const mutualAspectWithLordPlanets = realPlanets
      .filter(
        (other) =>
          other.name !== lordName &&
          planetToPlanetDirected.has(`${lordName}|${other.name}`) &&
          planetToPlanetDirected.has(`${other.name}|${lordName}`)
      )
      .map((other) => other.name);
    const factRef = `fact:house_lord:${h}`;
    houseLordships.push({
      factRef,
      house: h,
      houseSign: SIGNS[signIdx],
      houseSignIndex: signIdx,
      lordPlanet: lordName,
      lordPlacedInHouse: lordPos?.house ?? h,
      lordPlacedInSign: lordPos?.sign ?? SIGNS[signIdx],
      lordDignity: lordPos?.dignity ?? 'Neutral',
      lordFunctionalRoles: lordFunc?.roles || [],
      occupants,
      aspectedByPlanets: aspectedBy,
      mutualAspectWithLordPlanets,
    });
    factIndex[factRef] = `H${h} (${SIGNS[signIdx]}) lord ${lordName} placed in H${lordPos?.house ?? h} (${lordPos?.sign ?? SIGNS[signIdx]}, ${lordPos?.dignity ?? 'Neutral'})`;
  }

  // Aspects Matrix, Conjunctions, Graha Yuddha, Parivartana
  const planetToPlanetList: NonNullable<NatalTruthDossierLayerA['aspects_matrix']>['planet_to_planet'] = [];
  const mutualAspects: NonNullable<NatalTruthDossierLayerA['aspects_matrix']>['mutual_aspects'] = [];
  const seenMutual = new Set<string>();
  const planetToHouseList: NonNullable<NatalTruthDossierLayerA['aspects_matrix']>['planet_to_house'] = [];

  for (const p of realPlanets) {
    const targetsH = aspectHousesMap.get(p.name) || [];
    for (const h of targetsH) {
      const factRef = `fact:aspect:${slugToken(p.name)}_house_${h}`;
      planetToHouseList.push({ factRef, planet: p.name, house: h });
    }
    for (const target of aspectsPlanetsMap.get(p.name) || []) {
      const targetPos = findPlanet(target);
      if (!targetPos) continue;
      const isMutual = planetToPlanetDirected.has(`${target}|${p.name}`);
      const factRef = `fact:aspect:${slugToken(p.name)}_on_${slugToken(target)}`;
      planetToPlanetList.push({
        factRef,
        from: p.name,
        to: target,
        houseFrom: p.house,
        houseTo: targetPos.house,
        isMutual,
      });
      factIndex[factRef] = `${p.name} (H${p.house}) aspects ${target} (H${targetPos.house})${isMutual ? ' [Mutual]' : ''}`;
      if (isMutual) {
        const pairKey = [p.name, target].sort().join('|');
        if (!seenMutual.has(pairKey)) {
          seenMutual.add(pairKey);
          const sorted = [p.name, target].sort() as [string, string];
          const mRef = `fact:mutual_aspect:${slugToken(sorted[0])}_${slugToken(sorted[1])}`;
          mutualAspects.push({ factRef: mRef, planets: sorted });
          factIndex[mRef] = `Mutual aspect between ${sorted[0]} and ${sorted[1]}`;
        }
      }
    }
  }

  const conjunctionGroups: NonNullable<NatalTruthDossierLayerA['aspects_matrix']>['conjunctions'] = [];
  const byHouse = new Map<number, PlanetPosition[]>();
  for (const p of realPlanets) {
    const arr = byHouse.get(p.house) || [];
    arr.push(p);
    byHouse.set(p.house, arr);
  }
  for (const [house, group] of byHouse.entries()) {
    if (group.length < 2) continue;
    const names = group.map((g) => g.name);
    const pairsWithOrbs: Array<{ pair: [string, string]; orbDeg: number }> = [];
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const rawDist = Math.abs(group[i].longitude - group[j].longitude);
        const orbDeg = Number((rawDist > 180 ? 360 - rawDist : rawDist).toFixed(2));
        pairsWithOrbs.push({ pair: [group[i].name, group[j].name], orbDeg });
      }
    }
    const factRef = `fact:conjunction:h${house}:${names.map(slugToken).join('_')}`;
    conjunctionGroups.push({
      factRef,
      house,
      sign: group[0].sign,
      planets: names,
      pairsWithOrbs,
    });
    factIndex[factRef] = `Conjunction in H${house} (${group[0].sign}): ${names.join(' + ')}`;
  }

  const grahaYuddhaList = warPairs.map((pair) => {
    const factRef = `fact:graha_yuddha:${slugToken(pair.planets[0])}_${slugToken(pair.planets[1])}`;
    factIndex[factRef] = `Graha Yuddha (Planetary War) between ${pair.planets[0]} and ${pair.planets[1]} in ${pair.sign} H${pair.house} (orb ${pair.orbDeg}°)`;
    return { factRef, ...pair };
  });

  const parivartanaExchanges: NonNullable<NatalTruthDossierLayerA['aspects_matrix']>['parivartana_exchanges'] = [];
  for (const [pA, pB] of disp?.mutualReceptions || []) {
    const posA = findPlanet(pA);
    const posB = findPlanet(pB);
    if (!posA || !posB) continue;
    const factRef = `fact:parivartana:${slugToken(pA)}_${slugToken(pB)}`;
    parivartanaExchanges.push({
      factRef,
      planets: [pA, pB],
      houses: [posA.house, posB.house],
      signs: [posA.sign, posB.sign],
    });
    factIndex[factRef] = `Parivartana exchange: ${pA} in ${posA.sign} (H${posA.house}) ↔ ${pB} in ${posB.sign} (H${posB.house})`;
  }

  // Elemental / Guna / Modality Counts (Ascendant + 9 Planets)
  const elementsCount: Record<'Fire' | 'Earth' | 'Air' | 'Water', number> = {
    Fire: 0,
    Earth: 0,
    Air: 0,
    Water: 0,
  };
  const modalitiesCount: Record<'Movable' | 'Fixed' | 'Dual', number> = {
    Movable: 0,
    Fixed: 0,
    Dual: 0,
  };
  const gunasCount: Record<'Sattva' | 'Rajas' | 'Tamas', number> = {
    Sattva: 0,
    Rajas: 0,
    Tamas: 0,
  };
  const elemOrder = ['Fire', 'Earth', 'Air', 'Water'] as const;
  const modOrder = ['Movable', 'Fixed', 'Dual'] as const;
  const sattvaSigns = new Set([3, 4, 8, 11]);
  const rajasSigns = new Set([1, 2, 5, 6]);
  for (const body of [asc, ...realPlanets]) {
    if (!body) continue;
    const sIdx = ((body.signIndex % 12) + 12) % 12;
    elementsCount[elemOrder[sIdx % 4]] += 1;
    modalitiesCount[modOrder[sIdx % 3]] += 1;
    if (sattvaSigns.has(sIdx)) gunasCount.Sattva += 1;
    else if (rajasSigns.has(sIdx)) gunasCount.Rajas += 1;
    else gunasCount.Tamas += 1;
  }

  // Cross-Divisional Links: d1_lord_in_varga_house + varga_lord_d1_nakshatra
  const d1LordInVargaHouse: NonNullable<NatalTruthDossierLayerA['d1_lord_in_varga_house']> = [];
  for (const vCode of ['D9', 'D10', 'D2', 'D4', 'D7', 'D12']) {
    const vData = chart.vargas?.[vCode];
    if (!vData || !Array.isArray(vData.placements)) continue;
    for (let h = 1; h <= 12; h++) {
      const lordPlanet = SIGN_LORDS[(ascSignIdx + h - 1) % 12];
      const vPl = vData.placements.find((pl) => pl.name === lordPlanet);
      if (!vPl) continue;
      const vDig = getDignity(lordPlanet, vPl.signIndex);
      const indexKey = `d1_${h}l_in_${vCode.toLowerCase()}_h${vPl.house}`;
      const factRef = `fact:${indexKey}`;
      d1LordInVargaHouse.push({
        factRef,
        indexKey,
        d1House: h,
        lordPlanet,
        varga: vCode,
        vargaHouse: vPl.house,
        vargaSign: vPl.sign,
        vargaSignIndex: vPl.signIndex,
        vargaDignity: vDig,
      });
      if (vCode === 'D9' || vCode === 'D10') {
        factIndex[factRef] = `D1 H${h} lord ${lordPlanet} sits in ${vCode} H${vPl.house} (${vPl.sign}, ${vDig})`;
      }
    }
  }

  const vargaLordD1Nakshatra: NonNullable<NatalTruthDossierLayerA['varga_lord_d1_nakshatra']> = [];
  for (const vCode of ['D9', 'D10']) {
    const vData = chart.vargas?.[vCode];
    if (!vData) continue;
    const vAscIdx = ((vData.ascendantSignIndex % 12) + 12) % 12;
    for (let vh = 1; vh <= 12; vh++) {
      const vSignIdx = (vAscIdx + vh - 1) % 12;
      const vSign = SIGNS[vSignIdx];
      const lordPlanet = SIGN_LORDS[vSignIdx];
      const d1Pl = findPlanet(lordPlanet);
      if (!d1Pl) continue;
      const indexKey = `${vCode.toLowerCase()}_${vh}l_nak_${slugToken(d1Pl.nakshatra)}`;
      const factRef = `fact:${vCode.toLowerCase()}_${vh}l_d1_nak`;
      vargaLordD1Nakshatra.push({
        factRef,
        indexKey,
        varga: vCode,
        vargaHouse: vh,
        vargaHouseSign: vSign,
        lordPlanet,
        d1Nakshatra: d1Pl.nakshatra,
        d1Pada: d1Pl.pada,
        d1NakshatraLord: d1Pl.nakshatraLord,
        d1House: d1Pl.house,
        d1Sign: d1Pl.sign,
        sourceChart: 'D1',
      });
      factIndex[factRef] = `${vCode} H${vh} (${vSign}) lord ${lordPlanet} occupies D1 Natal Nakshatra ${d1Pl.nakshatra} Pada ${d1Pl.pada} (sourceChart: D1)`;
    }
  }

  // Jaimini Karaka Placements (D1 + D9 + Karakamsha + Arudhas)
  const karakamshaSign = chart.jaimini?.karakamshaSign || d9?.placements.find((pl) => pl.name === (chart.jaimini?.karakas?.[0]?.planet || ''))?.sign || asc?.sign || 'Aries';
  const karakaList: NonNullable<NatalTruthDossierLayerA['karaka_placements']>['karakas'] = (
    chart.jaimini?.karakas || []
  ).map((k) => {
    const d1Pl = findPlanet(k.planet);
    const d9Pl = d9?.placements.find((pl) => pl.name === k.planet);
    const factRef = `fact:karaka:${slugToken(k.code)}`;
    factIndex[factRef] = `${k.code} (${k.title}): ${k.planet} in D1 ${d1Pl?.sign || k.sign} H${d1Pl?.house ?? '?'} (${d1Pl?.nakshatra || '—'} P${d1Pl?.pada ?? '?'}), D9 ${d9Pl?.sign || '—'} H${d9Pl?.house ?? '?'}`;
    return {
      factRef,
      code: k.code,
      title: k.title,
      planet: k.planet,
      degreeInSign: Number(k.degreeInSign.toFixed(2)),
      dms: k.dms,
      d1Sign: d1Pl?.sign || k.sign,
      d1House: d1Pl?.house ?? 1,
      d1Nakshatra: d1Pl?.nakshatra || 'Ashwini',
      d1Pada: d1Pl?.pada ?? 1,
      d9Sign: d9Pl?.sign || d1Pl?.sign || k.sign,
      d9House: d9Pl?.house ?? 1,
      karakamshaSign,
      sourceChart: 'D1',
    };
  });

  const arudhaList = (chart.jaimini?.arudhaPadas || []).map((a) => {
    const factRef = `fact:arudha:${slugToken(a.code)}`;
    factIndex[factRef] = `${a.code} in ${a.padaSign} (H${a.padaHouseFromLagna} from Lagna)`;
    return {
      factRef,
      code: a.code,
      padaSign: a.padaSign,
      houseFromLagna: a.padaHouseFromLagna,
    };
  });

  return {
    schema_version: 'natal_truth_v1',
    birth_time_sensitivity: {
      lagna_near_sandhi: lagnaNearSandhi,
      d9_or_d10_boundary_risk: d9OrD10BoundaryRisk,
      kp_sublord_minute_sensitive: kpMinuteSensitive,
      caution_note: cautionNote,
    },
    snapshot_scores: {
      overall_natal_power_0_100: overallPower,
      stability_index_0_10: stabilityIndex,
      career_potential_0_10: round1(careerPositive / 10),
      wealth_potential_0_10: round1(wealthPositive / 10),
      marriage_support_0_10: round1(marriagePositive / 10),
      health_resilience_0_10: round1(healthPositive / 10),
      d9_amplification_0_10: d9Amp,
      chart_archetype_label: deriveArchetypeLabel({
        lagneshPhi,
        strongestPlanet: topPowerhouse[0]?.planet || chart.shadbala?.strongestPlanet || lagnesh,
        careerScore: round1(careerPositive / 10),
        marriageScore: round1(marriagePositive / 10),
        wealthScore: round1(wealthPositive / 10),
        hasDelayed7H: has7lDusthana || hasPunarphoo,
        lagneshAligned: Boolean(maturity?.lagneshD1D9Aligned),
      }),
    },
    lagnesh_profile: {
      ascendant_sign: asc?.sign || 'Aries',
      ascendant_degree_maturity: ascMaturityLabel,
      lagnesh,
      health_score_0_100: lagneshPhi,
      d1_state: d1StateStr,
      d9_state: d9StateStr,
      core_implication: coreImplication,
    },
    command_hierarchy: {
      top_powerhouse_planets: topPowerhouse,
      vulnerable_or_afflicted_planets: vulnerable,
      dispositor_backbone: {
        final_dispositor_or_loop: dispNote,
        bhava_chalit_shifts: chalitNotes,
        net_control_note:
          disp?.finalDispositors.length
            ? `Chart energy concentrates cleanly through ${disp.finalDispositors.join(', ')}.`
            : 'Planetary lords circulate responsibility across mutual house links.',
      },
    },
    validated_yogas: validatedYogas,
    suppressed_or_cosmetic_yogas: suppressedYogas,
    doshas_and_hidden_risks: doshasList,
    house_promises: housePromises,
    special_points_summary: {
      indu_lagna: special
        ? `${special.induLagna.sign} (H${special.induLagna.houseFromLagna}, lord ${special.induLagna.lord})`
        : '—',
      shri_lagna: special
        ? `${special.shriLagna.sign} (H${special.shriLagna.houseFromLagna}, ${special.shriLagna.nakshatra})`
        : '—',
      khara_64_moon: special
        ? `${special.khara64NavamsaMoon.sign} (lord ${special.khara64NavamsaMoon.lord})`
        : '—',
      khara_64_lagna: special
        ? `${special.khara64NavamsaLagna.sign} (lord ${special.khara64NavamsaLagna.lord})`
        : '—',
      khara_22_lagna: special
        ? `${special.khara22DrekkanaLagna.sign} (lord ${special.khara22DrekkanaLagna.lord})`
        : '—',
      badhaka_note: badhaka
        ? `${badhaka.lagnaModality} Lagna -> ${badhaka.badhakaHouse}H Badhaka (${badhaka.badhakesh} in H${badhaka.badhakeshHouse})`
        : '—',
      kendradhipati_notes: kendraNotes,
    },
    domain_pre_audits: {
      marriage: {
        structural_verdict: marriageVerdict,
        positive_weights_0_100: marriagePositive,
        friction_weights_0_100: marriageFriction,
        d1_vs_d9_contrast: `D1 Venus sits in ${venD1?.sign || '—'} (H${venD1?.house || '?'}); D9 Venus holds ${venD9Dig} dignity.`,
        priority_rule_triggered:
          hasPunarphoo || has7lDusthana ? 'Signature_Delay_Validation' : 'Standard_7H_D9_Balance',
        key_anchors: [
          `7H KP verdict: ${housePromises['7'].kp_verdict}`,
          `D9 Venus: ${venD9Dig}`,
          `Saturn PHI: ${satPhi}/100`,
        ],
      },
      career: {
        structural_verdict:
          careerPositive >= 74
            ? 'Strong Institutional or Specialist Rise'
            : careerPositive >= 58
            ? 'Steady Earned Ascent'
            : 'Requires Niche Alignment & Consistency',
        positive_weights_0_100: careerPositive,
        friction_weights_0_100: careerFriction,
        d1_vs_d10_contrast: `10th lord ${l10Name} in D1 H${findPlanet(l10Name)?.house ?? '?'}; holds ${l10D10Dig} status in D10.`,
        best_mode: bestCareerMode,
        key_anchors: [
          `10H SAV: ${housePromises['10'].sav}`,
          `10H KP verdict: ${housePromises['10'].kp_verdict}`,
          `10L D10: ${l10D10Dig}`,
        ],
      },
      wealth: {
        structural_verdict:
          wealthPositive >= 72
            ? 'Compounding Resource Potential'
            : wealthPositive >= 56
            ? 'Steady Earned Accumulation'
            : 'Disciplined Cash-Flow Management Needed',
        positive_weights_0_100: wealthPositive,
        friction_weights_0_100: clamp(100 - wealthPositive + leakageFlags.length * 8, 15, 82),
        d2_hora_and_al_note: d2HoraNote,
        indu_shri_lagna_note: induNote,
        leakage_flags: leakageFlags,
      },
      health_and_mind: {
        physical_resilience:
          healthPositive >= 68
            ? 'Solid baseline vitality with steady stamina'
            : 'Sensitive constitution rewarding consistent sleep and pacing',
        mental_pattern:
          (findPhi('Moon')?.totalScore ?? 60) >= 65
            ? 'Composed emotional processing under pressure'
            : 'Reflective or sensitive nervous rhythm requiring grounding routines',
        key_anchors: [
          `Lagnesh ${lagnesh} PHI: ${lagneshPhi}/100`,
          `Moon PHI: ${findPhi('Moon')?.totalScore ?? 60}/100`,
          `6H SAV: ${housePromises['6'].sav}`,
        ],
      },
      foreign_and_relocation: {
        promise_level:
          foreignScore >= 72 ? 'High' : foreignScore >= 58 ? 'Moderate-High' : 'Selective / Dasha-Dependent',
        key_anchors: [
          `9H KP: ${housePromises['9'].kp_verdict}`,
          `12H KP: ${housePromises['12'].kp_verdict}`,
          `12H SAV: ${housePromises['12'].sav}`,
        ],
      },
    },
    unresolved_contradictions: contradictions,
    ascendant_fact: ascendantFact,
    planetary_facts: planetaryFacts,
    house_lordships: houseLordships,
    aspects_matrix: {
      planet_to_planet: planetToPlanetList,
      planet_to_house: planetToHouseList,
      mutual_aspects: mutualAspects,
      conjunctions: conjunctionGroups,
      graha_yuddha: grahaYuddhaList,
      parivartana_exchanges: parivartanaExchanges,
    },
    elemental_guna_modality_counts: {
      scope: 'ascendant_and_9_planets',
      elements: elementsCount,
      modalities: modalitiesCount,
      gunas: gunasCount,
    },
    d1_lord_in_varga_house: d1LordInVargaHouse,
    varga_lord_d1_nakshatra: vargaLordD1Nakshatra,
    karaka_placements: {
      karakas: karakaList,
      arudhas: arudhaList,
    },
    fact_index: factIndex,
  };
}

function buildDeterministicNarrativeKernel(layerA: NatalTruthDossierLayerA): NatalNarrativeKernel {
  const topPower = layerA.command_hierarchy.top_powerhouse_planets
    .map((p) => `${p.planet} (${p.composite_health_0_100}/100)`)
    .join(', ');
  const vuln = layerA.command_hierarchy.vulnerable_or_afflicted_planets
    .map((p) => `${p.planet} (${p.primary_vulnerability})`)
    .join('; ');
  const topYogas = layerA.validated_yogas.slice(0, 3).map((y) => `${y.name} (${y.ysi_score_0_110}/110)`);

  return {
    core_identity_summary: `${layerA.lagnesh_profile.ascendant_sign} Ascendant steered by ${layerA.lagnesh_profile.lagnesh} (${layerA.lagnesh_profile.d1_state}). Archetype: ${layerA.snapshot_scores.chart_archetype_label}.`,
    top_3_structural_tensions: layerA.unresolved_contradictions.slice(0, 3),
    active_life_arc: `${layerA.domain_pre_audits.career.structural_verdict}; ${layerA.domain_pre_audits.marriage.structural_verdict}.`,
    d1_d9_contrast: `${layerA.lagnesh_profile.lagnesh} moves from ${layerA.lagnesh_profile.d1_state} to ${layerA.lagnesh_profile.d9_state}. ${layerA.domain_pre_audits.marriage.d1_vs_d9_contrast}`,
    ascendant_degree_maturity: layerA.lagnesh_profile.ascendant_degree_maturity,
    bhava_chalit_shifts:
      layerA.command_hierarchy.dispositor_backbone.bhava_chalit_shifts.join('; ') ||
      'All planets hold identical Whole-Sign and Placidus Chalit houses.',
    d2_hora_and_al_note: layerA.domain_pre_audits.wealth.d2_hora_and_al_note,
    indu_shri_lagna_note: layerA.domain_pre_audits.wealth.indu_shri_lagna_note,
    key_latent_yogas_if_triggered: topYogas,
    anti_hype_caveats: [
      ...(layerA.birth_time_sensitivity.caution_note ? [layerA.birth_time_sensitivity.caution_note] : []),
      ...(layerA.suppressed_or_cosmetic_yogas.slice(0, 2).map((y) => `${y.name}: ${y.reason_downgraded}`)),
    ],
    narrative_kernel: `Core engine: ${layerA.lagnesh_profile.core_implication} Dominant supports: ${
      topPower || 'balanced distribution'
    }. Key areas needing deliberate pacing: ${
      vuln || 'no severe planetary impairment detected'
    }. Overall structural power sits at ${layerA.snapshot_scores.overall_natal_power_0_100}/100 with D9 amplification at ${layerA.snapshot_scores.d9_amplification_0_10}/10.`,
    model_used: 'deterministic',
    generated_by: 'deterministic_fallback',
  };
}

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

export function buildWesternTruthDossier(
  chart: CompiledChartData,
  lifeContext?: LifeContextData | null
): WesternTruthDossierV1 {
  const enriched =
    !chart.western || !chart.western.sect || !chart.western.configurations
      ? enrichCompiledChart(chart).chartJson
      : chart;
  const w: WesternChartData = enriched.western!;

  const findW = (name: string): WesternPlanetPosition | undefined =>
    w.planets.find((p) => p.name === name);
  const aspectsFor = (name: string): WesternAspectItem[] =>
    w.aspects.filter((a) => a.bodyA === name || a.bodyB === name);

  const mrSet = new Set<string>();
  for (const mr of w.mutualReceptions || []) {
    mrSet.add(mr.planetA);
    mrSet.add(mr.planetB);
  }

  const sect: WesternSectInfo = w.sect || {
    chartType: 'Diurnal',
    sunHouse: 10,
    sectLight: 'Sun',
    beneficOfSect: 'Jupiter',
    beneficContrary: 'Venus',
    maleficOfSect: 'Saturn',
    maleficContrary: 'Mars',
    summary: 'Diurnal chart baseline.',
  };

  const chartRuler: WesternChartRulerInfo = w.chartRuler || {
    ascSign: w.angles.ascendant.sign,
    traditional: WESTERN_TRADITIONAL_RULERS[0],
    modern: WESTERN_MODERN_RULERS[0],
    traditionalHouse: 1,
    traditionalDignity: 'Peregrine',
    modernHouse: 1,
    modernDignity: 'Peregrine',
  };

  const ascDeg = w.angles.ascendant.longitude % 30;
  const angleSensitive = ascDeg <= 1.5 || ascDeg >= 28.5;

  const corePlanets = w.planets.filter(
    (p) => !['Ascendant', 'Midheaven', 'North Node', 'South Node', 'Lilith'].includes(p.name)
  );

  const scored = corePlanets.map((p) => {
    const ess = p.essentialScore ?? 0;
    const acc = p.accidentalScore ?? 0;
    const sectBonus = p.sectAlignment === 'In Sect' ? 6 : p.sectAlignment === 'Contrary to Sect' ? -4 : 0;
    const tightSoft = aspectsFor(p.name).filter(
      (a) => a.orb <= 3.0 && ['Conjunction', 'Trine', 'Sextile'].includes(a.aspect)
    ).length;
    const tightHard = aspectsFor(p.name).filter(
      (a) => a.orb <= 3.0 && ['Square', 'Opposition', 'Quincunx'].includes(a.aspect)
    ).length;
    const isMr = mrSet.has(p.name) ? 8 : 0;
    const score = clamp(Math.round(52 + ess * 5 + acc * 4 + sectBonus + isMr + tightSoft * 4 - tightHard * 3), 10, 100);
    return { p, score, tightSoft, tightHard };
  });

  scored.sort((a, b) => b.score - a.score);

  const powerhouse_planets = scored.slice(0, 4).map(({ p, score }) => {
    const reasons: string[] = [];
    if (p.dignity !== 'Peregrine') reasons.push(p.dignity);
    if (p.houseClass === 'Angular') reasons.push(`Angular H${p.house}`);
    if (p.sectAlignment === 'In Sect') reasons.push('In Sect');
    if (p.solarCondition === 'Cazimi') reasons.push('Cazimi');
    if (mrSet.has(p.name)) reasons.push('Mutual Reception');
    return {
      planet: p.name,
      sign: p.sign,
      house: p.house,
      dignity: p.dignity,
      sect_alignment: p.sectAlignment || 'Neutral',
      solar_condition: p.solarCondition || 'Free',
      strength_score: score,
      why_dominant: reasons.join(', ') || `Active in ${p.sign} H${p.house}`,
    };
  });

  const strained_planets = scored
    .filter(
      ({ p, tightHard }) =>
        p.dignity === 'Detriment' ||
        p.dignity === 'Fall' ||
        p.solarCondition === 'Combust' ||
        (p.sectAlignment === 'Contrary to Sect' && (p.name === sect.maleficContrary || tightHard >= 1)) ||
        tightHard >= 2
    )
    .slice(0, 4)
    .map(({ p, tightHard }) => {
      const vulns: string[] = [];
      if (p.dignity === 'Detriment' || p.dignity === 'Fall') vulns.push(`${p.dignity} in ${p.sign}`);
      if (p.solarCondition === 'Combust') vulns.push('Combust near Sun');
      if (p.sectAlignment === 'Contrary to Sect') vulns.push('Contrary to Sect');
      if (tightHard >= 1) vulns.push(`${tightHard} tight hard aspect(s)`);

      const offsets: string[] = [];
      if (mrSet.has(p.name)) offsets.push('Rescued via Mutual Reception');
      if (p.houseClass === 'Angular') offsets.push('Angular visibility increases agency');
      const beneficSupport = aspectsFor(p.name).some(
        (a) =>
          ['Trine', 'Sextile'].includes(a.aspect) &&
          a.orb <= 4.0 &&
          (a.bodyA === sect.beneficOfSect || a.bodyB === sect.beneficOfSect)
      );
      if (beneficSupport) offsets.push(`Supported by ${sect.beneficOfSect} (Benefic of Sect)`);

      return {
        planet: p.name,
        sign: p.sign,
        house: p.house,
        dignity: p.dignity,
        vulnerability: vulns.join(' · ') || 'Aspect tension',
        offset_or_protection:
          offsets.join(' · ') || 'Stabilized through conscious pacing and deliberate effort',
      };
    });

  const tradFinals = w.dispositorTree?.traditional.finalDispositors || [];
  const modFinals = w.dispositorTree?.modern.finalDispositors || [];
  const tradLoops = w.dispositorTree?.traditional.loops || [];
  const dispSummaryParts: string[] = [];
  if (tradFinals.length > 0) dispSummaryParts.push(`Traditional final dispositor(s): ${tradFinals.join(', ')}`);
  if (tradLoops.length > 0) dispSummaryParts.push(`Dispositor loop(s): ${tradLoops.map((l) => l.join('↔')).join('; ')}`);
  if (modFinals.length > 0 && modFinals.join(',') !== tradFinals.join(',')) {
    dispSummaryParts.push(`Modern final dispositor(s): ${modFinals.join(', ')}`);
  }

  const tight_structural_aspects = w.aspects
    .filter((a) => a.orb <= 3.0)
    .slice(0, 14)
    .map((a) => ({
      bodyA: a.bodyA,
      aspect: a.aspect,
      bodyB: a.bodyB,
      orb: a.orb,
      orbTier: a.orbTier || (a.orb <= 2.0 ? 'core_structural' : 'active'),
      weightScore: a.weightScore ?? 60,
    }));

  const house_promises: WesternTruthDossierV1['house_promises'] = {};
  for (let h = 1; h <= 12; h++) {
    const cusp = w.cusps.find((c) => c.house === h);
    const signIdx = cusp?.signIndex ?? (Math.floor(w.angles.ascendant.longitude / 30) + h - 1) % 12;
    const tradRuler = WESTERN_TRADITIONAL_RULERS[signIdx];
    const modRuler = WESTERN_MODERN_RULERS[signIdx];
    const rulerObj = findW(tradRuler);
    const occupants = w.planets
      .filter((p) => !['Ascendant', 'Midheaven'].includes(p.name) && p.house === h)
      .map((p) => p.name);

    let score = 60;
    if (rulerObj) {
      score += (rulerObj.essentialScore ?? 0) * 3;
      if (rulerObj.houseClass === 'Angular') score += 8;
      if (rulerObj.sectAlignment === 'In Sect') score += 5;
      if (mrSet.has(rulerObj.name)) score += 8;
    }
    for (const occName of occupants) {
      const occ = findW(occName);
      if (!occ) continue;
      if (occ.name === sect.beneficOfSect) score += 12;
      else if (occ.name === 'Venus' || occ.name === 'Jupiter' || occ.name === 'Sun') score += 6;
      else if (occ.name === sect.maleficContrary || occ.name === 'Pluto') score -= 7;
      else if (occ.name === sect.maleficOfSect) score -= 2;
      score += (occ.essentialScore ?? 0) * 2;
    }
    const clampedScore = clamp(Math.round(score), 20, 96);
    const verdict: 'supportive' | 'conditional' | 'mixed' | 'strained' =
      clampedScore >= 72
        ? 'supportive'
        : clampedScore >= 58
        ? 'conditional'
        : clampedScore >= 44
        ? 'mixed'
        : 'strained';

    house_promises[String(h)] = {
      cusp_sign: cusp?.sign || 'Aries',
      traditional_ruler: tradRuler,
      modern_ruler: modRuler,
      occupants,
      verdict,
      score: clampedScore,
      note: `${HOUSE_NOTES[h] || `House ${h}`}; ${cusp?.sign || 'Sign'} cusp steered by ${tradRuler}${
        rulerObj ? ` in H${rulerObj.house} (${rulerObj.dignity})` : ''
      }.`,
    };
  }

  // Domain pre-audits
  const venus = findW('Venus');
  const mars = findW('Mars');
  const moon = findW('Moon');
  const sun = findW('Sun');
  const mercury = findW('Mercury');
  const jupiter = findW('Jupiter');
  const saturn = findW('Saturn');

  const h7 = house_promises['7'];
  const h5 = house_promises['5'];
  const h10 = house_promises['10'];
  const h6 = house_promises['6'];
  const h2 = house_promises['2'];
  const h8 = house_promises['8'];
  const h11 = house_promises['11'];
  const h1 = house_promises['1'];
  const h9 = house_promises['9'];
  const h12 = house_promises['12'];

  const relPos = clamp(
    Math.round(
      (h7.score + h5.score) * 0.45 +
        (venus ? (venus.essentialScore ?? 0) * 3 + (venus.sectAlignment === 'In Sect' ? 8 : 2) : 5)
    ),
    25,
    95
  );
  const relHardCount = [venus, moon, findW(h7.traditional_ruler)]
    .filter(Boolean)
    .reduce(
      (acc, p) =>
        acc +
        aspectsFor(p!.name).filter(
          (a) =>
            a.orb <= 3.5 &&
            ['Square', 'Opposition', 'Quincunx'].includes(a.aspect) &&
            ['Saturn', 'Uranus', 'Pluto', 'Mars', 'Neptune'].includes(a.bodyA === p!.name ? a.bodyB : a.bodyA)
        ).length,
      0
    );
  const relFric = clamp(22 + relHardCount * 12 + (h7.verdict === 'strained' ? 18 : 0), 10, 90);

  const carPos = clamp(
    Math.round(
      (h10.score + h6.score) * 0.48 +
        (saturn && saturn.sectAlignment === 'In Sect' ? 10 : 0) +
        (sun && (sun.house === 10 || sun.house === 1) ? 8 : 0)
    ),
    25,
    96
  );
  const carFric = clamp(
    18 +
      (h10.verdict === 'strained' ? 20 : 0) +
      (saturn && saturn.sectAlignment === 'Contrary to Sect' && saturn.house === 10 ? 15 : 0),
    10,
    85
  );

  const wealthPos = clamp(Math.round((h2.score + h11.score + h8.score) * 0.34), 25, 95);
  const wealthFric = clamp(20 + (h2.verdict === 'strained' ? 18 : 0) + (h8.verdict === 'strained' ? 14 : 0), 10, 85);

  const contradictions: string[] = [];
  for (const sp of strained_planets.slice(0, 2)) {
    contradictions.push(`${sp.planet} in ${sp.sign} H${sp.house} (${sp.vulnerability}) — ${sp.offset_or_protection}`);
  }
  for (const cfg of (w.configurations || []).slice(0, 2)) {
    if (cfg.type === 'T-Square' || cfg.type === 'Grand Cross' || cfg.type === 'Yod') {
      contradictions.push(cfg.summary);
    }
  }
  for (const mr of (w.mutualReceptions || []).slice(0, 2)) {
    contradictions.push(mr.summary);
  }
  if (contradictions.length === 0 && tight_structural_aspects[0]) {
    const ta = tight_structural_aspects[0];
    contradictions.push(
      `Core structural signature: ${ta.bodyA} ${ta.aspect} ${ta.bodyB} (${ta.orb.toFixed(1)}° orb)`
    );
  }

  const narrative_kernel = `${sect.chartType} Tropical chart with ${w.angles.ascendant.sign} Rising (Chart Ruler: ${
    chartRuler.traditional
  } in H${chartRuler.traditionalHouse}, ${chartRuler.traditionalDignity}) and Midheaven in ${
    w.angles.midheaven.sign
  }. Dominant ${w.dominantElement} / ${w.dominantModality} temperament; ${
    sect.beneficOfSect
  } serves as Benefic of Sect while ${sect.maleficOfSect} structures discipline. Core anchor: ${
    powerhouse_planets[0]
      ? `${powerhouse_planets[0].planet} in ${powerhouse_planets[0].sign} H${powerhouse_planets[0].house}`
      : 'balanced chart distribution'
  }${
    tight_structural_aspects[0]
      ? `; tightest natal aspect is ${tight_structural_aspects[0].bodyA} ${tight_structural_aspects[0].aspect} ${tight_structural_aspects[0].bodyB} (${tight_structural_aspects[0].orb.toFixed(1)}°)`
      : ''
  }.${
    lifeContext?.relationship_status ? ` Confirmed reality anchor: ${lifeContext.relationship_status}.` : ''
  }`;

  return {
    schema_version: 'western_truth_v1',
    sect_and_ruler: {
      chart_type: sect.chartType,
      sun_house: sect.sunHouse,
      sect_light: sect.sectLight,
      benefic_of_sect: sect.beneficOfSect,
      malefic_of_sect: sect.maleficOfSect,
      ascendant_sign: w.angles.ascendant.sign,
      ascendant_dms: w.angles.ascendant.dms,
      midheaven_sign: w.angles.midheaven.sign,
      midheaven_dms: w.angles.midheaven.dms,
      angle_cusp_minute_sensitive: angleSensitive,
      dominant_element: w.dominantElement,
      dominant_modality: w.dominantModality,
      chart_ruler: chartRuler,
    },
    dignity_hierarchy: {
      powerhouse_planets,
      strained_planets,
      mutual_receptions: w.mutualReceptions || [],
      dispositor_backbone: {
        traditional_finals: tradFinals,
        modern_finals: modFinals,
        traditional_loops: tradLoops,
        summary: dispSummaryParts.join(' | ') || 'Chain dispositor flow without single terminal planet.',
      },
    },
    tight_structural_aspects,
    configurations: w.configurations || [],
    house_promises,
    domain_pre_audits: {
      love_and_partnership: {
        structural_verdict:
          relPos >= 68 && relFric < 45
            ? 'Strong relational capacity with natural warmth'
            : relPos >= 55
            ? 'Conditional partnership promise — grows stronger with emotional maturity'
            : 'Requires conscious boundary pacing and honest selection',
        positive_weights_0_100: relPos,
        friction_weights_0_100: relFric,
        key_anchors: [
          `Descendant / 7H: ${h7.cusp_sign} (Ruler ${h7.traditional_ruler})`,
          ...(venus ? [`Venus in ${venus.sign} H${venus.house} (${venus.dignity})`] : []),
          ...(mars ? [`Mars in ${mars.sign} H${mars.house} (${mars.dignity})`] : []),
        ],
      },
      vocation_and_authority: {
        structural_verdict:
          carPos >= 70
            ? 'Strong vocational authority and durable public traction'
            : carPos >= 56
            ? 'Steady career build rewarding specialized craft and endurance'
            : 'Non-linear career path favoring deliberate skill compounding',
        positive_weights_0_100: carPos,
        friction_weights_0_100: carFric,
        key_anchors: [
          `Midheaven / 10H: ${h10.cusp_sign} (Ruler ${h10.traditional_ruler})`,
          ...(saturn ? [`Saturn in ${saturn.sign} H${saturn.house} (${saturn.sectAlignment})`] : []),
          ...(sun ? [`Sun in ${sun.sign} H${sun.house}`] : []),
        ],
      },
      resources_and_worth: {
        structural_verdict:
          wealthPos >= 68
            ? 'Constructive resource accumulation across 2H/8H/11H'
            : 'Earned steadiness favors structured budgeting over speculative leaps',
        positive_weights_0_100: wealthPos,
        friction_weights_0_100: wealthFric,
        key_anchors: [
          `2H Cusp: ${h2.cusp_sign} (${h2.traditional_ruler})`,
          `8H Cusp: ${h8.cusp_sign} (${h8.traditional_ruler})`,
          ...(jupiter ? [`Jupiter in ${jupiter.sign} H${jupiter.house} (${jupiter.dignity})`] : []),
        ],
      },
      mind_and_vitality: {
        physical_resilience: `1H ${h1.cusp_sign} + 6H ${h6.cusp_sign} (${h1.verdict} vitality baseline)`,
        mental_pattern: `${moon ? `Moon in ${moon.sign} H${moon.house}` : 'Moon baseline'} · ${
          mercury ? `Mercury in ${mercury.sign} H${mercury.house}` : 'Mercury baseline'
        }`,
        key_anchors: [
          `Ascendant ${w.angles.ascendant.sign} ${w.angles.ascendant.dms}`,
          ...(moon ? [`Moon in ${moon.sign} H${moon.house} (${moon.dignity})`] : []),
          ...(mercury ? [`Mercury in ${mercury.sign} H${mercury.house}`] : []),
        ],
      },
      growth_and_relocation: {
        promise_level:
          h9.score >= 68 || h12.score >= 68
            ? 'Strong horizon expansion, travel, or cross-cultural resonance'
            : 'Moderate travel/study signature activated cleanly during 9H/12H Profections',
        key_anchors: [
          `9H Cusp: ${h9.cusp_sign} (${h9.traditional_ruler})`,
          `12H Cusp: ${h12.cusp_sign} (${h12.traditional_ruler})`,
        ],
      },
    },
    unresolved_contradictions: contradictions.slice(0, 4),
    narrative_kernel,
  };
}

export async function compileNatalTruthDossier(
  chart: CompiledChartData,
  options?: {
    lifeContext?: LifeContextData | null;
    includeNarrativeKernel?: boolean;
  }
): Promise<NatalTruthDossierV1> {
  const layerA = buildNatalTruthDossierLayerA(chart, options?.lifeContext);
  const westernDossier = buildWesternTruthDossier(chart, options?.lifeContext);
  const layerB =
    options?.includeNarrativeKernel === false
      ? buildDeterministicNarrativeKernel(layerA)
      : await generateNatalNarrativeKernel(layerA);

  return {
    version: CURRENT_NATAL_DOSSIER_VERSION,
    generated_at: new Date().toISOString(),
    layer_a: layerA,
    layer_b: layerB,
    western_dossier: westernDossier,
  };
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
