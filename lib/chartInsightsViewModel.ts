import type { CompiledChartJson, PlanetPosition } from '../components/app/ChartViewer';
import type {
  ChartInsightsDossierV3,
  InsightInvestigationItem,
} from '../components/app/ChartInsightsPage';

export const VEDIC_SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export const SIGN_LORDS_LIST = [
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
] as const;

export const NINE_GRAHAS = [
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

export const HOUSE_DOMAIN_LABELS: Record<number, string> = {
  1: 'Self & Vitality',
  2: 'Wealth, Speech & Roots',
  3: 'Courage, Effort & Skills',
  4: 'Home, Heart & Peace',
  5: 'Intellect, Creativity & Children',
  6: 'Work, Health & Obstacles',
  7: 'Partnerships & Agreements',
  8: 'Transformation & Shared Assets',
  9: 'Fortune, Dharma & Mentors',
  10: 'Career & Public Authority',
  11: 'Gains, Allies & Ambitions',
  12: 'Rest, Solitude & Global Horizons',
};

const EXALT_SIGNS: Record<string, number> = {
  Sun: 0,
  Moon: 1,
  Mars: 9,
  Mercury: 5,
  Jupiter: 3,
  Venus: 11,
  Saturn: 6,
  Rahu: 1,
  Ketu: 7,
};

const DEBIL_SIGNS: Record<string, number> = {
  Sun: 6,
  Moon: 7,
  Mars: 3,
  Mercury: 11,
  Jupiter: 9,
  Venus: 5,
  Saturn: 0,
  Rahu: 7,
  Ketu: 1,
};

const OWN_SIGNS: Record<string, number[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
  Rahu: [10],
  Ketu: [7],
};

const NATURAL_FRIENDS: Record<string, { friends: string[]; enemies: string[] }> = {
  Sun: { friends: ['Moon', 'Mars', 'Jupiter'], enemies: ['Venus', 'Saturn'] },
  Moon: { friends: ['Sun', 'Mercury'], enemies: [] },
  Mars: { friends: ['Sun', 'Moon', 'Jupiter'], enemies: ['Mercury'] },
  Mercury: { friends: ['Sun', 'Venus'], enemies: ['Moon'] },
  Jupiter: { friends: ['Sun', 'Moon', 'Mars'], enemies: ['Mercury', 'Venus'] },
  Venus: { friends: ['Mercury', 'Saturn'], enemies: ['Sun', 'Moon'] },
  Saturn: { friends: ['Mercury', 'Venus'], enemies: ['Sun', 'Moon', 'Mars'] },
};

const PUSHKARA_NAVAMSHA_PADAS_BY_MOD4: Record<number, number[]> = {
  0: [7, 9],
  1: [3, 5],
  2: [6, 8],
  3: [1, 3],
};

const PUSHKARA_BHAGA_DEG_BY_SIGN = [21, 14, 18, 8, 19, 9, 24, 11, 23, 14, 19, 9] as const;

const MRITYU_BHAGA_DEGREES: Record<string, readonly number[]> = {
  Ascendant: [1, 9, 22, 22, 25, 2, 4, 23, 18, 20, 24, 10],
  Sun: [20, 9, 12, 6, 8, 24, 16, 17, 22, 2, 3, 23],
  Moon: [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12],
  Mars: [19, 28, 25, 23, 29, 28, 14, 21, 2, 15, 11, 6],
  Mercury: [15, 14, 13, 12, 8, 18, 20, 10, 21, 22, 7, 5],
  Jupiter: [19, 29, 12, 27, 6, 4, 13, 10, 17, 11, 15, 28],
  Venus: [28, 15, 11, 17, 10, 13, 4, 6, 27, 12, 29, 19],
  Saturn: [10, 4, 7, 9, 12, 16, 3, 18, 28, 14, 13, 15],
  Rahu: [14, 13, 12, 11, 24, 23, 22, 21, 10, 20, 18, 8],
  Ketu: [8, 18, 20, 10, 21, 22, 23, 24, 11, 12, 13, 14],
};

const DIGBALA_HOUSE_BY_PLANET: Record<string, number> = {
  Mercury: 1,
  Jupiter: 1,
  Moon: 4,
  Venus: 4,
  Saturn: 7,
  Sun: 10,
  Mars: 10,
};

const NATURAL_BENEFICS = new Set(['Jupiter', 'Venus', 'Mercury', 'Moon']);

export type D9DignityTier =
  | 'Exalted'
  | 'Own Sign'
  | 'Friendly'
  | 'Neutral'
  | 'Enemy'
  | 'Debilitated';

export type D1D9ShiftCategory =
  | 'vargottama'
  | 'elevated'
  | 'steady'
  | 'softened'
  | 'challenged';

export type MitigationStatus = 'Cancelled' | 'Mitigated' | 'Conditional' | 'Active';

export type HealthBand = 'Strong' | 'Moderate' | 'Challenged';

export interface AscendantSummaryView {
  sign: string;
  signIndex: number;
  degreeInSign: number | null;
  dms: string;
  nakshatra: string;
  pada: number | null;
  nakshatraLord: string;
  lagnesh: string;
  d1State: string;
  d9Sign: string;
  d9SignIndex: number;
  d9State: string;
  isVargottama: boolean;
  isPushkaraNavamsha: boolean;
  isPushkaraBhaga: boolean;
  lagneshHealthScore: number | null;
  coreImplication: string;
  ascendantMaturity: string;
  birthTimeSensitivityCaution: string | null;
  factRef: string;
  astrologicalDetails: string[];
}

export interface CoreTriadItemView {
  body: 'Ascendant' | 'Moon' | 'Sun';
  sign: string;
  house: number;
  dms: string;
  nakshatra: string;
  pada: number | null;
  d9Sign: string;
  d9House: number | null;
  isVargottama: boolean;
  factRef: string;
}

export interface CharaKarakaView {
  code: string;
  role: string;
  planet: string;
  dms: string;
  d1Sign: string;
  d1House: number;
  d9Sign: string;
  d9House: number | null;
  karakamshaSign: string;
  factRef: string;
  astrologicalDetails: string[];
}

export interface ArudhaView {
  code: string;
  padaSign: string;
  houseFromLagna: number;
  factRef: string;
}

export interface CoreTriadAndKarakasView {
  triad: CoreTriadItemView[];
  charaKarakas: CharaKarakaView[];
  karakamshaSign: string;
  arudhas: ArudhaView[];
}

export interface RankedPlanetRow {
  planet: string;
  sign: string;
  signIndex: number;
  house: number;
  chalitHouse: number;
  dms: string;
  nakshatra: string;
  pada: number | null;
  dignity: string;
  d9Sign: string;
  d9House: number | null;
  d9Dignity: D9DignityTier;
  isVargottama: boolean;
  isRetrograde: boolean;
  isCombust: boolean;
  isNeechaBhanga: boolean;
  functionalNature: string;
  functionalRoles: string[];
  ownedHouses: number[];
  healthScore: number | null;
  band: HealthBand;
  tierLabel: string;
  shadbalaVirupas: number | null;
  shadbalaRatio: number | null;
  ashtakavargaBindusTotal: number | null;
  bavInOccupiedSign: number | null;
  summary: string;
  astrologicalDetails: string[];
  factRef: string;
}

export interface RankedHouseRow {
  house: number;
  domainLabel: string;
  houseSign: string;
  score: number;
  sav: number;
  kpVerdict: string;
  lordPlanet: string;
  lordPlacedInHouse: number | null;
  lordPlacedInSign: string;
  lordDignity: string;
  occupants: string[];
  aspectedByPlanets: string[];
  summary: string;
  astrologicalDetails: string[];
  factRef: string;
}

export interface D1RankingsView {
  planetsRanked: RankedPlanetRow[];
  housesRanked: RankedHouseRow[];
  planetsTraditional: RankedPlanetRow[];
  housesTraditional: RankedHouseRow[];
}

export interface D1D9MatrixRow {
  planet: string;
  d1Sign: string;
  d1SignIndex: number;
  d1House: number;
  d1Dignity: string;
  d9Sign: string;
  d9SignIndex: number;
  d9House: number | null;
  d9Dignity: D9DignityTier;
  isVargottama: boolean;
  shiftCategory: D1D9ShiftCategory;
  shiftLabel: string;
  summary: string;
  astrologicalDetails: string[];
  factRef: string;
}

export interface D9DignityGroup {
  tier: D9DignityTier;
  rows: D1D9MatrixRow[];
}

export interface D9SnapshotAndMatrixView {
  d1D9Matrix: D1D9MatrixRow[];
  d9GroupedOrder: D9DignityGroup[];
  vargottamaAscendant: boolean;
  ascendantD1Sign: string;
  ascendantD9Sign: string;
  navamsaSummary: string;
}

export interface StrengthRowItem {
  id: string;
  title: string;
  categoryLabel: string;
  involvedPlanets: string[];
  placementLabel: string;
  metricBadge?: string;
  summary: string;
  practicalGuidance?: string;
  isConditioned?: boolean;
  conditionedNote?: string;
  verificationStatus?: string;
  astrologicalDetails: string[];
  factRef?: string;
  citedFactRefs: string[];
}

export interface HighlightCounters {
  d9ExaltationsCount: number;
  vargottamaCount: number;
  validatedYogasCount: number;
  specialFormationsCount: number;
}

export interface StrengthsBundleView {
  highlightCounters: HighlightCounters;
  specialPlanetaryStrengths: StrengthRowItem[];
  validatedYogasAndExchanges: StrengthRowItem[];
  pushkaraAndHighHouses: StrengthRowItem[];
}

export interface PlanetaryChallengeRow {
  id: string;
  subject: string;
  planet: string;
  challengeDetail: string;
  mitigatingInfluence: string;
  status: MitigationStatus;
  insightText: string;
  astrologicalDetails: string[];
  factRef?: string;
  citedFactRefs: string[];
}

export interface DoshaHiddenRiskRow {
  id: string;
  title: string;
  category: 'dosha' | 'hidden_weakness';
  involvedPlanets: string[];
  triggerDetail: string;
  offset: string;
  status: MitigationStatus;
  insightText: string;
  practicalSafeguard?: string;
  astrologicalDetails: string[];
  factRef?: string;
  citedFactRefs: string[];
}

export interface ChallengesBundleView {
  planetaryChallenges: PlanetaryChallengeRow[];
  doshasAndHiddenWeaknesses: DoshaHiddenRiskRow[];
}

export interface DistinctivePatternsView {
  dispositorChain: {
    finalDispositorOrLoop: string;
    bhavaChalitShifts: string[];
    netControlNote: string;
  };
  stelliums: Array<{
    id: string;
    house: number;
    sign: string;
    planets: string[];
    orbsSummary: string;
    summary: string;
    astrologicalDetails: string[];
    factRef?: string;
  }>;
  grahaYuddha: Array<{
    id: string;
    planets: [string, string];
    orbDeg: number;
    sign: string;
    house: number;
    summary: string;
    astrologicalDetails: string[];
    factRef?: string;
  }>;
  mutualAspects: Array<{
    id: string;
    planets: [string, string];
    summary: string;
    astrologicalDetails: string[];
    factRef?: string;
  }>;
  specialPoints: {
    induLagna: string;
    shriLagna: string;
    khara64Moon: string;
    khara64Lagna: string;
    khara22Lagna: string;
    badhakaNote: string;
    kendradhipatiNotes: string[];
  };
  specialFormationsList: Array<{
    id: string;
    title: string;
    involvedPlanets: string[];
    qualificationNotes: string;
    mitigatingConditions: string[];
    verificationStatus: string;
    practicalGuidance?: string;
    astrologicalDetails: string[];
    factRef?: string;
    citedFactRefs: string[];
  }>;
  contradictionsResolved: Array<{
    id: string;
    title: string;
    involvedPlanets: string[];
    qualificationNotes: string;
    mitigatingConditions: string[];
    astrologicalDetails: string[];
    factRef?: string;
    citedFactRefs: string[];
  }>;
  lifeAreaSummaries: {
    career: string;
    wealth: string;
    relationships: string;
    healthAndMind: string;
    growthAndRelocation: string;
  };
}

export interface ChartInsightsViewModel {
  chartAtAGlance: string;
  finalSynthesis: string;
  ascendantSummary: AscendantSummaryView;
  coreTriadAndKarakas: CoreTriadAndKarakasView;
  d1Rankings: D1RankingsView;
  d9SnapshotAndMatrix: D9SnapshotAndMatrixView;
  strengthsBundle: StrengthsBundleView;
  challengesBundle: ChallengesBundleView;
  distinctivePatterns: DistinctivePatternsView;
}

function normSignIndex(signName?: string | null, signIndex?: number | null): number {
  if (typeof signIndex === 'number' && Number.isFinite(signIndex)) {
    return ((Math.trunc(signIndex) % 12) + 12) % 12;
  }
  if (signName) {
    const idx = VEDIC_SIGNS.findIndex(
      (s) => s.toLowerCase() === signName.trim().toLowerCase()
    );
    if (idx >= 0) return idx;
  }
  return 0;
}

function getHouseLordByAsc(ascSignIdx: number, houseNum: number): string {
  return SIGN_LORDS_LIST[((ascSignIdx + houseNum - 1) % 12 + 12) % 12];
}

export function getClassicalDignityTier(
  planet: string,
  signIndex: number
): D9DignityTier {
  const sIdx = ((Math.trunc(signIndex) % 12) + 12) % 12;
  if (EXALT_SIGNS[planet] === sIdx) return 'Exalted';
  if (DEBIL_SIGNS[planet] === sIdx) return 'Debilitated';
  if (OWN_SIGNS[planet]?.includes(sIdx)) return 'Own Sign';
  const rel = NATURAL_FRIENDS[planet];
  if (!rel) return 'Neutral';
  const signLord = SIGN_LORDS_LIST[sIdx];
  if (rel.friends.includes(signLord)) return 'Friendly';
  if (rel.enemies.includes(signLord)) return 'Enemy';
  return 'Neutral';
}

function normalizeDignityForTier(planet: string, signIdx: number, raw?: string | null): D9DignityTier {
  const computed = getClassicalDignityTier(planet, signIdx);
  if (!raw) return computed;
  const low = raw.toLowerCase();
  if (low.includes('exalt')) return 'Exalted';
  if (low.includes('debil')) return 'Debilitated';
  if (low.includes('own') || low.includes('moola')) return 'Own Sign';
  if (low.includes('friend')) return 'Friendly';
  if (low.includes('enem')) return 'Enemy';
  // If raw was collapsed to "Neutral" by older getDignity(), preserve Friendly/Enemy nuance
  return computed;
}

function dignityRankScore(tier: string): number {
  const low = tier.toLowerCase();
  if (low.includes('exalt')) return 5;
  if (low.includes('own') || low.includes('moola')) return 4;
  if (low.includes('friend')) return 3;
  if (low.includes('neutral')) return 2;
  if (low.includes('enem')) return 1;
  if (low.includes('debil')) return 0;
  return 2;
}

function checkPushkaraLocal(
  signIndex: number,
  degreeInSign: number
): { isPushkaraNavamsha: boolean; isPushkaraBhaga: boolean; pushkaraBhagaDegree: number } {
  const idx = ((Math.trunc(signIndex) % 12) + 12) % 12;
  const wrapped = ((degreeInSign % 30) + 30) % 30;
  const navamshaPada = Math.min(9, Math.max(1, Math.floor(wrapped / (30 / 9)) + 1));
  const isPushkaraNavamsha = (PUSHKARA_NAVAMSHA_PADAS_BY_MOD4[idx % 4] || []).includes(navamshaPada);
  const pushkaraBhagaDegree = PUSHKARA_BHAGA_DEG_BY_SIGN[idx];
  const isPushkaraBhaga = Math.abs(wrapped - pushkaraBhagaDegree) <= 1.0;
  return { isPushkaraNavamsha, isPushkaraBhaga, pushkaraBhagaDegree };
}

function checkGandantaLocal(signIndex: number, degreeInSign: number): boolean {
  const idx = ((Math.trunc(signIndex) % 12) + 12) % 12;
  const deg = ((degreeInSign % 30) + 30) % 30;
  const isWaterEnd = [3, 7, 11].includes(idx) && deg >= 26.6667;
  const isFireStart = [0, 4, 8].includes(idx) && deg <= 3.3333;
  return isWaterEnd || isFireStart;
}

function checkMrityuLocal(
  body: string,
  signIndex: number,
  degreeInSign: number
): { isMrityuBhaga: boolean; degree: number | null } {
  const table = MRITYU_BHAGA_DEGREES[body];
  if (!table) return { isMrityuBhaga: false, degree: null };
  const idx = ((Math.trunc(signIndex) % 12) + 12) % 12;
  const target = table[idx];
  return {
    isMrityuBhaga: Math.abs(degreeInSign - target) <= 1.0,
    degree: target,
  };
}

function sanitizeDetails(lines: Array<string | null | undefined>): string[] {
  const cleaned: string[] = [];
  for (const raw of lines) {
    if (!raw) continue;
    const trimmed = raw
      .replace(/\bfact:[a-z0-9_:-]+/gi, '')
      .replace(/\(\s*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (trimmed.length > 0 && !cleaned.includes(trimmed)) {
      cleaned.push(trimmed);
    }
  }
  return cleaned;
}

function bandFromScore(score: number | null): HealthBand {
  if (score === null) return 'Moderate';
  if (score >= 70) return 'Strong';
  if (score >= 55) return 'Moderate';
  return 'Challenged';
}

function resolveHumanFacts(
  factRefs: string[] | undefined,
  factIndex: Record<string, string> | undefined
): string[] {
  if (!factIndex || !factRefs?.length) return [];
  const out: string[] = [];
  for (const ref of factRefs) {
    const val = factIndex[ref];
    if (val && typeof val === 'string') {
      out.push(val);
    }
  }
  return out;
}

function formatOwnedHouses(houses: number[]): string {
  if (houses.length === 0) return 'No classical sign lordships (nodal shadow point)';
  return `Rules ${houses.map((h) => `H${h}`).join(' & ')}`;
}

function isKemadrumaCancelledText(text: string): boolean {
  const low = text.toLowerCase();
  if (!low.includes('kemadruma')) return false;
  // Classical Kemadruma cancellation requires planets in Kendra from Lagna/Moon or benefic aspect;
  // never treat Vargottama or exaltation alone as cancelling Kemadruma.
  const hasKendraRule =
    /kendra\s+(?:from|to|of)\s+(?:lagna|ascendant|moon)|planets?\s+in\s+(?:a\s+)?kendra/i.test(text);
  const hasBeneficAspect =
    /(?:jupiter|benefic)\s+aspect|aspected\s+by\s+(?:jupiter|benefic)/i.test(text);
  return hasKendraRule || hasBeneficAspect;
}

function describeShiftCategory(
  d1Dignity: string,
  d9Dignity: D9DignityTier,
  isVargottama: boolean
): { category: D1D9ShiftCategory; label: string } {
  if (isVargottama) {
    return { category: 'vargottama', label: 'Vargottama (Consistent)' };
  }
  const r1 = dignityRankScore(d1Dignity);
  const r9 = dignityRankScore(d9Dignity);
  if (d9Dignity === 'Exalted' || d9Dignity === 'Own Sign' || r9 >= r1 + 2) {
    return { category: 'elevated', label: `Strengthens (${d9Dignity})` };
  }
  if (r9 > r1) {
    return { category: 'elevated', label: 'Improves in D9' };
  }
  if (d9Dignity === 'Debilitated') {
    return { category: 'challenged', label: 'D9 Debilitated' };
  }
  if (r9 < r1) {
    return { category: 'softened', label: 'Moderates in D9' };
  }
  return { category: 'steady', label: 'Steady' };
}

export function buildChartInsightsViewModel(input: {
  dossier?: ChartInsightsDossierV3 | null;
  chart?: CompiledChartJson | null;
}): ChartInsightsViewModel | null {
  const { dossier, chart } = input;
  if (!dossier && !chart) return null;

  const layerA = dossier?.layer_a;
  const layerB = dossier?.layer_b;
  const investigation = dossier?.insights_investigation;
  const bundle = dossier?.insights_bundle;
  const factIndex = layerA?.fact_index || {};

  const chartPlanets: PlanetPosition[] = Array.isArray(chart?.planets) ? chart!.planets : [];
  const findChartPlanet = (name: string) =>
    chartPlanets.find((p) => p.name.toLowerCase() === name.toLowerCase());

  const ascChart = findChartPlanet('Ascendant');
  const ascFact = layerA?.ascendant_fact;
  const ascSign = ascFact?.sign || layerA?.lagnesh_profile?.ascendant_sign || ascChart?.sign || 'Aries';
  const ascSignIdx = normSignIndex(ascSign, ascFact?.signIndex ?? ascChart?.signIndex);
  const ascDeg =
    typeof ascFact?.degreeInSign === 'number'
      ? ascFact.degreeInSign
      : typeof ascChart?.degreeInSign === 'number'
      ? ascChart.degreeInSign
      : null;

  const d9Varga = chart?.vargas?.D9;
  const d9Placements = d9Varga?.placements || [];
  const findD9Placement = (name: string) =>
    d9Placements.find((pl) => pl.name.toLowerCase() === name.toLowerCase());

  const ascD9SignIdx = normSignIndex(
    ascFact?.d9Sign,
    ascFact?.d9SignIndex ?? d9Varga?.ascendantSignIndex ?? ascSignIdx
  );
  const ascD9Sign = ascFact?.d9Sign || VEDIC_SIGNS[ascD9SignIdx] || ascSign;
  const ascIsVargottama = ascSign.toLowerCase() === ascD9Sign.toLowerCase();
  const ascPushkaraDerived =
    ascDeg !== null
      ? checkPushkaraLocal(ascSignIdx, ascDeg)
      : { isPushkaraNavamsha: false, isPushkaraBhaga: false, pushkaraBhagaDegree: 0 };
  const ascIsPushkaraNav = Boolean(
    ascFact?.isPushkaraNavamsha ?? ascPushkaraDerived.isPushkaraNavamsha
  );
  const ascIsPushkaraBhaga = Boolean(
    ascFact?.isPushkaraBhaga ?? ascPushkaraDerived.isPushkaraBhaga
  );

  const lagnesh =
    ascFact?.lagnesh ||
    layerA?.lagnesh_profile?.lagnesh ||
    getHouseLordByAsc(ascSignIdx, 1);

  const pFacts = layerA?.planetary_facts || [];
  const findPF = (name: string) =>
    pFacts.find((p) => p.planet.toLowerCase() === name.toLowerCase());

  // Build D9 info map covering all 9 planets from chart.vargas.D9 first, then layer_a fallback
  const d9ByPlanet = new Map<
    string,
    { sign: string; signIndex: number; house: number | null; dignity: D9DignityTier; factRef?: string }
  >();
  for (const name of NINE_GRAHAS) {
    const vPl = findD9Placement(name);
    if (vPl) {
      const sIdx = normSignIndex(vPl.sign, vPl.signIndex);
      d9ByPlanet.set(name, {
        sign: vPl.sign || VEDIC_SIGNS[sIdx],
        signIndex: sIdx,
        house: typeof vPl.house === 'number' ? vPl.house : null,
        dignity: getClassicalDignityTier(name, sIdx),
      });
    }
  }
  for (const row of layerA?.d1_lord_in_varga_house || []) {
    if (row.varga !== 'D9') continue;
    const sIdx = normSignIndex(row.vargaSign, row.vargaSignIndex);
    const existing = d9ByPlanet.get(row.lordPlanet);
    if (!existing) {
      d9ByPlanet.set(row.lordPlanet, {
        sign: row.vargaSign,
        signIndex: sIdx,
        house: row.vargaHouse,
        dignity: normalizeDignityForTier(row.lordPlanet, sIdx, row.vargaDignity),
        factRef: row.factRef,
      });
    } else if (!existing.factRef) {
      existing.factRef = row.factRef;
    }
  }
  for (const k of layerA?.karaka_placements?.karakas || []) {
    if (!d9ByPlanet.has(k.planet) && k.d9Sign) {
      const sIdx = normSignIndex(k.d9Sign);
      d9ByPlanet.set(k.planet, {
        sign: k.d9Sign,
        signIndex: sIdx,
        house: k.d9House ?? null,
        dignity: getClassicalDignityTier(k.planet, sIdx),
        factRef: k.factRef,
      });
    }
  }

  // Health scores map
  type HealthEntry = { score: number; tier: string; isNeechaBhanga: boolean; factors: string[] };
  const healthByPlanet = new Map<string, HealthEntry>();
  for (const row of chart?.planetaryHealth || []) {
    healthByPlanet.set(row.planet, {
      score: Math.round(row.totalScore),
      tier: row.tier,
      isNeechaBhanga: Boolean(row.isNeechaBhanga),
      factors: row.factors || [],
    });
  }
  for (const tp of layerA?.command_hierarchy?.top_powerhouse_planets || []) {
    if (!healthByPlanet.has(tp.planet)) {
      healthByPlanet.set(tp.planet, {
        score: Math.round(tp.composite_health_0_100),
        tier: tp.composite_health_0_100 >= 70 ? 'Strong' : 'Moderate',
        isNeechaBhanga: false,
        factors: [tp.why_dominant],
      });
    }
  }
  for (const vp of layerA?.command_hierarchy?.vulnerable_or_afflicted_planets || []) {
    if (!healthByPlanet.has(vp.planet)) {
      healthByPlanet.set(vp.planet, {
        score: Math.round(vp.composite_health_0_100),
        tier: vp.composite_health_0_100 < 40 ? 'Compromised' : 'Weak',
        isNeechaBhanga: false,
        factors: [vp.primary_vulnerability],
      });
    }
  }

  // Owned houses map (Sun..Saturn; Rahu/Ketu always [])
  const ownedHousesByPlanet = new Map<string, number[]>();
  for (const name of NINE_GRAHAS) {
    ownedHousesByPlanet.set(name, []);
  }
  for (let h = 1; h <= 12; h++) {
    const lord = getHouseLordByAsc(ascSignIdx, h);
    const list = ownedHousesByPlanet.get(lord) || [];
    list.push(h);
    ownedHousesByPlanet.set(lord, list);
  }
  // Enforce Rahu/Ketu isolation explicitly
  ownedHousesByPlanet.set('Rahu', []);
  ownedHousesByPlanet.set('Ketu', []);

  // Shadbala & Ashtakavarga maps (strict null for Rahu/Ketu)
  const shadbalaByPlanet = new Map(
    (chart?.shadbala?.planets || []).map((r) => [r.planet, r])
  );
  const bavTable = chart?.ashtakavarga?.bhinna || {};
  const savArray = chart?.ashtakavarga?.sarva || [];

  const lagneshPf = findPF(lagnesh);
  const lagneshChart = findChartPlanet(lagnesh);
  const lagneshHealth = healthByPlanet.get(lagnesh);
  const lagneshHealthScore =
    typeof layerA?.lagnesh_profile?.health_score_0_100 === 'number'
      ? Math.round(layerA.lagnesh_profile.health_score_0_100)
      : lagneshHealth?.score ?? null;

  const lagneshD9 = d9ByPlanet.get(lagnesh);
  const lagneshD1House = lagneshPf?.house ?? lagneshChart?.house ?? null;
  const lagneshD1Sign = lagneshPf?.sign ?? lagneshChart?.sign ?? ascSign;
  const lagneshD1Dig = lagneshPf?.dignity ?? lagneshChart?.dignity ?? 'Neutral';

  // Ensure H12 Lagnesh is never framed as automatically weakened
  let coreImplication =
    layerA?.lagnesh_profile?.core_implication ||
    `${lagnesh} as Ascendant lord shapes personal direction through ${lagneshD1Sign}${
      lagneshD1House ? ` (House ${lagneshD1House})` : ''
    }.`;
  if (lagneshD1House === 12) {
    const d9Note = lagneshD9
      ? ` In D9 Navamsa, ${lagnesh} holds ${lagneshD9.dignity} dignity in ${lagneshD9.sign}.`
      : '';
    if (/weak|frail|defeat/i.test(coreImplication) || !layerA?.lagnesh_profile?.core_implication) {
      coreImplication = `${lagnesh} as Ascendant lord placed in House 12 (${lagneshD1Sign}) directs personal agency toward quiet research, global horizons, and reflective mastery rather than surface noise.${d9Note}`;
    }
  }

  const ascendantSummary: AscendantSummaryView = {
    sign: ascSign,
    signIndex: ascSignIdx,
    degreeInSign: ascDeg,
    dms: ascFact?.dms || ascChart?.dms || (ascDeg !== null ? `${ascDeg.toFixed(2)}°` : '—'),
    nakshatra: ascFact?.nakshatra || ascChart?.nakshatra || '—',
    pada: ascFact?.pada ?? ascChart?.pada ?? null,
    nakshatraLord: ascFact?.nakshatraLord || ascChart?.nakshatraLord || '—',
    lagnesh,
    d1State:
      layerA?.lagnesh_profile?.d1_state ||
      `${lagneshD1Dig} in ${lagneshD1Sign}${lagneshD1House ? ` (H${lagneshD1House})` : ''}`,
    d9Sign: ascD9Sign,
    d9SignIndex: ascD9SignIdx,
    d9State:
      layerA?.lagnesh_profile?.d9_state ||
      (lagneshD9 ? `${lagneshD9.dignity} in ${lagneshD9.sign} (D9)` : '—'),
    isVargottama: ascIsVargottama,
    isPushkaraNavamsha: ascIsPushkaraNav,
    isPushkaraBhaga: ascIsPushkaraBhaga,
    lagneshHealthScore,
    coreImplication,
    ascendantMaturity:
      layerA?.lagnesh_profile?.ascendant_degree_maturity ||
      (ascDeg !== null ? `${ascDeg.toFixed(1)}° in ${ascSign}` : ascSign),
    birthTimeSensitivityCaution: layerA?.birth_time_sensitivity?.caution_note || null,
    factRef: ascFact?.factRef || 'fact:ascendant',
    astrologicalDetails: sanitizeDetails([
      `D1 Ascendant: ${ascSign} ${ascFact?.dms || ascChart?.dms || ''} (${ascFact?.nakshatra || ascChart?.nakshatra || '—'} Pada ${ascFact?.pada ?? ascChart?.pada ?? '—'})`,
      `Navamsa (D9) Ascendant: ${ascD9Sign}${ascIsVargottama ? ' — Vargottama (same sign in D1 & D9)' : ''}`,
      ascIsPushkaraBhaga
        ? 'Ascendant degree sits on Pushkara Bhaga nourishing point'
        : ascIsPushkaraNav
        ? 'Ascendant degree occupies Pushkara Navamsha'
        : null,
      `Ascendant Lord (Lagnesh): ${lagnesh} in ${lagneshD1Sign}${lagneshD1House ? ` House ${lagneshD1House}` : ''} (${lagneshD1Dig})`,
      lagneshD9
        ? `Lagnesh in D9: ${lagneshD9.sign}${lagneshD9.house ? ` House ${lagneshD9.house}` : ''} (${lagneshD9.dignity})`
        : null,
      layerA?.birth_time_sensitivity?.caution_note || null,
    ]),
  };

  // Core Triad & Karakas
  const moonPf = findPF('Moon');
  const moonChart = findChartPlanet('Moon');
  const moonD9 = d9ByPlanet.get('Moon');
  const sunPf = findPF('Sun');
  const sunChart = findChartPlanet('Sun');
  const sunD9 = d9ByPlanet.get('Sun');

  const triad: CoreTriadItemView[] = [
    {
      body: 'Ascendant',
      sign: ascSign,
      house: 1,
      dms: ascendantSummary.dms,
      nakshatra: ascendantSummary.nakshatra,
      pada: ascendantSummary.pada,
      d9Sign: ascD9Sign,
      d9House: 1,
      isVargottama: ascIsVargottama,
      factRef: ascendantSummary.factRef,
    },
    {
      body: 'Moon',
      sign: moonPf?.sign || moonChart?.sign || '—',
      house: moonPf?.house ?? moonChart?.house ?? 1,
      dms: moonPf?.dms || moonChart?.dms || '—',
      nakshatra: moonPf?.nakshatra || moonChart?.nakshatra || '—',
      pada: moonPf?.pada ?? moonChart?.pada ?? null,
      d9Sign: moonD9?.sign || '—',
      d9House: moonD9?.house ?? null,
      isVargottama: Boolean(
        moonPf?.isVargottama ??
          ((moonPf?.sign || moonChart?.sign) &&
            moonD9?.sign &&
            (moonPf?.sign || moonChart?.sign) === moonD9.sign)
      ),
      factRef: moonPf?.factRef || 'fact:planet:moon',
    },
    {
      body: 'Sun',
      sign: sunPf?.sign || sunChart?.sign || '—',
      house: sunPf?.house ?? sunChart?.house ?? 1,
      dms: sunPf?.dms || sunChart?.dms || '—',
      nakshatra: sunPf?.nakshatra || sunChart?.nakshatra || '—',
      pada: sunPf?.pada ?? sunChart?.pada ?? null,
      d9Sign: sunD9?.sign || '—',
      d9House: sunD9?.house ?? null,
      isVargottama: Boolean(
        sunPf?.isVargottama ??
          ((sunPf?.sign || sunChart?.sign) &&
            sunD9?.sign &&
            (sunPf?.sign || sunChart?.sign) === sunD9.sign)
      ),
      factRef: sunPf?.factRef || 'fact:planet:sun',
    },
  ];

  const layerAKarakas = layerA?.karaka_placements?.karakas || [];
  const chartKarakas = chart?.jaimini?.karakas || [];
  const karakamshaSign =
    layerAKarakas[0]?.karakamshaSign ||
    chart?.jaimini?.karakamshaSign ||
    (chartKarakas[0]?.planet ? d9ByPlanet.get(chartKarakas[0].planet)?.sign : undefined) ||
    ascD9Sign;

  const charaKarakas: CharaKarakaView[] =
    layerAKarakas.length > 0
      ? layerAKarakas.map((k) => ({
          code: k.code,
          role: k.title,
          planet: k.planet,
          dms: k.dms,
          d1Sign: k.d1Sign,
          d1House: k.d1House,
          d9Sign: d9ByPlanet.get(k.planet)?.sign || k.d9Sign,
          d9House: d9ByPlanet.get(k.planet)?.house ?? k.d9House ?? null,
          karakamshaSign: k.karakamshaSign || karakamshaSign,
          factRef: k.factRef,
          astrologicalDetails: sanitizeDetails([
            `${k.code} (${k.title}): ${k.planet} at ${k.dms} in D1 ${k.d1Sign} House ${k.d1House}`,
            `D1 Nakshatra: ${k.d1Nakshatra} Pada ${k.d1Pada}`,
            `Navamsa (D9): ${d9ByPlanet.get(k.planet)?.sign || k.d9Sign}${
              (d9ByPlanet.get(k.planet)?.house ?? k.d9House)
                ? ` House ${d9ByPlanet.get(k.planet)?.house ?? k.d9House}`
                : ''
            }`,
          ]),
        }))
      : chartKarakas.map((k) => {
          const p = findChartPlanet(k.planet);
          const d9Info = d9ByPlanet.get(k.planet);
          return {
            code: k.code,
            role: k.title,
            planet: k.planet,
            dms: k.dms || p?.dms || '—',
            d1Sign: p?.sign || k.sign,
            d1House: p?.house ?? 1,
            d9Sign: d9Info?.sign || p?.sign || k.sign,
            d9House: d9Info?.house ?? null,
            karakamshaSign,
            factRef: `fact:karaka:${k.code.toLowerCase()}`,
            astrologicalDetails: sanitizeDetails([
              `${k.code} (${k.title}): ${k.planet} at ${k.dms} in D1 ${p?.sign || k.sign}${
                p?.house ? ` House ${p.house}` : ''
              }`,
              p ? `D1 Nakshatra: ${p.nakshatra} Pada ${p.pada}` : null,
              d9Info ? `Navamsa (D9): ${d9Info.sign}${d9Info.house ? ` House ${d9Info.house}` : ''}` : null,
            ]),
          };
        });

  const arudhas: ArudhaView[] =
    (layerA?.karaka_placements?.arudhas || []).length > 0
      ? layerA!.karaka_placements!.arudhas.map((a) => ({
          code: a.code,
          padaSign: a.padaSign,
          houseFromLagna: a.houseFromLagna,
          factRef: a.factRef,
        }))
      : (chart?.jaimini?.arudhaPadas || []).map((a) => ({
          code: a.code,
          padaSign: a.padaSign,
          houseFromLagna: a.padaHouseFromLagna,
          factRef: `fact:arudha:${a.code.toLowerCase()}`,
        }));

  // 9 Planets Traditional & Ranked + D1-D9 Matrix
  const planetsTraditional: RankedPlanetRow[] = NINE_GRAHAS.map((planetName) => {
    const isNode = planetName === 'Rahu' || planetName === 'Ketu';
    const pf = findPF(planetName);
    const cp = findChartPlanet(planetName);
    const d1Sign = pf?.sign || cp?.sign || 'Aries';
    const d1SignIdx = normSignIndex(d1Sign, pf?.signIndex ?? cp?.signIndex);
    const d1House = pf?.house ?? cp?.house ?? 1;
    const chalitHouse = pf?.chalitHouse ?? d1House;
    const d1Dignity = pf?.dignity || cp?.dignity || getClassicalDignityTier(planetName, d1SignIdx);

    const d9Info = d9ByPlanet.get(planetName) || {
      sign: d1Sign,
      signIndex: d1SignIdx,
      house: null,
      dignity: getClassicalDignityTier(planetName, d1SignIdx),
    };
    const isVargottama = Boolean(pf?.isVargottama ?? (d1SignIdx === d9Info.signIndex));
    const health = healthByPlanet.get(planetName);
    const healthScore = health ? health.score : null;
    const band = bandFromScore(healthScore);
    const ownedHouses = ownedHousesByPlanet.get(planetName) || [];

    const sbRow = !isNode ? shadbalaByPlanet.get(planetName) : undefined;
    const shadbalaVirupas = isNode
      ? null
      : pf?.shadbalaVirupas ?? (sbRow ? Number(sbRow.totalVirupas.toFixed(1)) : null);
    const shadbalaRatio = isNode ? null : sbRow ? Number(sbRow.ratio.toFixed(2)) : null;

    const bavRow = !isNode ? bavTable[planetName] : undefined;
    const ashtakavargaBindusTotal = isNode
      ? null
      : pf?.ashtakavargaBindusTotal ??
        (Array.isArray(bavRow)
          ? bavRow.reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0)
          : null);
    const bavInOccupiedSign =
      !isNode && Array.isArray(bavRow) && typeof bavRow[d1SignIdx] === 'number'
        ? bavRow[d1SignIdx]
        : null;

    const factRef = pf?.factRef || `fact:planet:${planetName.toLowerCase()}`;
    const summary =
      bundle?.planet_summaries_by_name?.[planetName] ||
      `${planetName} occupies ${d1Sign} in House ${d1House} (${d1Dignity}) and ${d9Info.sign} (${d9Info.dignity}) in D9 Navamsa.`;

    const astrologicalDetails = sanitizeDetails([
      `D1 Placement: ${d1Sign} House ${d1House}${chalitHouse !== d1House ? ` (Bhava Chalit H${chalitHouse})` : ''} · ${pf?.dms || cp?.dms || '—'}`,
      `Nakshatra: ${pf?.nakshatra || cp?.nakshatra || '—'} Pada ${pf?.pada ?? cp?.pada ?? '—'} (Lord ${pf?.nakshatraLord || cp?.nakshatraLord || '—'})`,
      `Dignity: D1 ${d1Dignity} → D9 ${d9Info.sign}${d9Info.house ? ` H${d9Info.house}` : ''} (${d9Info.dignity})${isVargottama ? ' · Vargottama' : ''}`,
      formatOwnedHouses(ownedHouses),
      !isNode && shadbalaVirupas !== null
        ? `Shadbala: ${shadbalaVirupas.toFixed(1)} Virupas${shadbalaRatio !== null ? ` (${shadbalaRatio}x required)` : ''}`
        : isNode
        ? 'Shadbala / BAV: N/A (lunar node)'
        : null,
      !isNode && bavInOccupiedSign !== null
        ? `Bhinnashtakavarga: ${bavInOccupiedSign}/8 bindus in ${d1Sign}${ashtakavargaBindusTotal !== null ? ` (${ashtakavargaBindusTotal} total)` : ''}`
        : null,
      health?.factors?.length ? `Health signals: ${health.factors.slice(0, 4).join(' · ')}` : null,
    ]);

    return {
      planet: planetName,
      sign: d1Sign,
      signIndex: d1SignIdx,
      house: d1House,
      chalitHouse,
      dms: pf?.dms || cp?.dms || '—',
      nakshatra: pf?.nakshatra || cp?.nakshatra || '—',
      pada: pf?.pada ?? cp?.pada ?? null,
      dignity: d1Dignity,
      d9Sign: d9Info.sign,
      d9House: d9Info.house,
      d9Dignity: d9Info.dignity,
      isVargottama,
      isRetrograde: Boolean(pf?.isRetrograde ?? cp?.isRetrograde),
      isCombust: Boolean(pf?.isCombust),
      isNeechaBhanga: Boolean(pf?.isNeechaBhanga ?? health?.isNeechaBhanga),
      functionalNature: pf?.functionalNature || 'Mixed / Neutral',
      functionalRoles: pf?.functionalRoles || [],
      ownedHouses,
      healthScore,
      band,
      tierLabel: health?.tier || band,
      shadbalaVirupas,
      shadbalaRatio,
      ashtakavargaBindusTotal,
      bavInOccupiedSign,
      summary,
      astrologicalDetails,
      factRef,
    };
  });

  const planetsRanked = [...planetsTraditional].sort(
    (a, b) => (b.healthScore ?? -1) - (a.healthScore ?? -1)
  );

  // Houses 1..12 Traditional & Ranked
  const housesTraditional: RankedHouseRow[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const hp = layerA?.house_promises?.[String(house)];
    const hl = layerA?.house_lordships?.find((x) => x.house === house);
    const signIdx = ((ascSignIdx + idx) % 12 + 12) % 12;
    const houseSign = hl?.houseSign || VEDIC_SIGNS[signIdx];
    const lordPlanet = hl?.lordPlanet || getHouseLordByAsc(ascSignIdx, house);
    const lordRow = planetsTraditional.find((p) => p.planet === lordPlanet);
    const sav =
      typeof hp?.sav === 'number'
        ? hp.sav
        : typeof savArray[signIdx] === 'number'
        ? savArray[signIdx]
        : 28;
    const score = typeof hp?.score === 'number' ? hp.score : Math.round(50 + (sav - 28) * 1.5);
    const kpVerdict = hp?.kp_verdict || 'conditional';
    const occupants =
      hl?.occupants ||
      planetsTraditional.filter((p) => p.house === house).map((p) => p.planet);
    const aspectedByPlanets = hl?.aspectedByPlanets || [];
    const lordPlacedInHouse = hl?.lordPlacedInHouse ?? lordRow?.house ?? null;
    const lordPlacedInSign = hl?.lordPlacedInSign || lordRow?.sign || houseSign;
    const lordDignity = hl?.lordDignity || lordRow?.dignity || 'Neutral';
    const factRef = hl?.factRef || `fact:house_lord:${house}`;
    const summary =
      bundle?.house_summaries_by_num?.[String(house)] ||
      hp?.note ||
      `${HOUSE_DOMAIN_LABELS[house]} (${houseSign}) steered by ${lordPlanet}.`;

    const astrologicalDetails = sanitizeDetails([
      `House ${house} Sign: ${houseSign} (Lord ${lordPlanet} in ${lordPlacedInSign}${lordPlacedInHouse ? ` H${lordPlacedInHouse}` : ''}, ${lordDignity})`,
      `Sarvashtakavarga (SAV): ${sav} bindus · KP Sub-Lord Verdict: ${kpVerdict}`,
      occupants.length > 0 ? `Occupants: ${occupants.join(', ')}` : 'Occupants: Unoccupied in D1 Rashi',
      aspectedByPlanets.length > 0 ? `Aspected by: ${aspectedByPlanets.join(', ')}` : null,
    ]);

    return {
      house,
      domainLabel: HOUSE_DOMAIN_LABELS[house] || `House ${house}`,
      houseSign,
      score,
      sav,
      kpVerdict,
      lordPlanet,
      lordPlacedInHouse,
      lordPlacedInSign,
      lordDignity,
      occupants,
      aspectedByPlanets,
      summary,
      astrologicalDetails,
      factRef,
    };
  });

  const housesRanked = [...housesTraditional].sort((a, b) => b.score - a.score);

  // D1-D9 Matrix (zero invented numeric D9 scores)
  const d1D9Matrix: D1D9MatrixRow[] = planetsTraditional.map((row) => {
    const shift = describeShiftCategory(row.dignity, row.d9Dignity, row.isVargottama);
    return {
      planet: row.planet,
      d1Sign: row.sign,
      d1SignIndex: row.signIndex,
      d1House: row.house,
      d1Dignity: row.dignity,
      d9Sign: row.d9Sign,
      d9SignIndex: normSignIndex(row.d9Sign),
      d9House: row.d9House,
      d9Dignity: row.d9Dignity,
      isVargottama: row.isVargottama,
      shiftCategory: shift.category,
      shiftLabel: shift.label,
      summary: row.summary,
      astrologicalDetails: sanitizeDetails([
        `D1: ${row.sign} House ${row.house} (${row.dignity})`,
        `D9 Navamsa: ${row.d9Sign}${row.d9House ? ` House ${row.d9House}` : ''} (${row.d9Dignity})`,
        row.isVargottama ? 'Vargottama: holds identical sign across D1 and D9' : null,
        row.planet === lagnesh && shift.category === 'elevated'
          ? `Lagnesh elevation from D1 ${row.dignity} to D9 ${row.d9Dignity}`
          : null,
      ]),
      factRef: row.factRef,
    };
  });

  const D9_TIER_ORDER: D9DignityTier[] = [
    'Exalted',
    'Own Sign',
    'Friendly',
    'Neutral',
    'Enemy',
    'Debilitated',
  ];
  const d9GroupedOrder: D9DignityGroup[] = D9_TIER_ORDER.map((tier) => ({
    tier,
    rows: d1D9Matrix
      .filter((r) => r.d9Dignity === tier)
      .sort((a, b) => Number(b.isVargottama) - Number(a.isVargottama)),
  })).filter((g) => g.rows.length > 0);

  const d9SnapshotAndMatrix: D9SnapshotAndMatrixView = {
    d1D9Matrix,
    d9GroupedOrder,
    vargottamaAscendant: ascIsVargottama,
    ascendantD1Sign: ascSign,
    ascendantD9Sign: ascD9Sign,
    navamsaSummary:
      bundle?.navamsa_summary ||
      layerB?.d1_d9_contrast ||
      `Navamsa Ascendant sits in ${ascD9Sign}${ascIsVargottama ? ' (Vargottama)' : ''}.`,
  };

  // Strengths Bundle (untruncated)
  const specialPlanetaryStrengths: StrengthRowItem[] = [];
  const pushStrength = (item: StrengthRowItem) => {
    specialPlanetaryStrengths.push({
      ...item,
      astrologicalDetails: sanitizeDetails(item.astrologicalDetails),
    });
  };

  if (ascIsVargottama) {
    pushStrength({
      id: 'str_vargottama_ascendant',
      title: `Vargottama Ascendant (${ascSign})`,
      categoryLabel: 'Vargottama Lagna',
      involvedPlanets: [lagnesh],
      placementLabel: `D1 ${ascSign} · D9 ${ascD9Sign}`,
      metricBadge: 'D1 = D9',
      summary: `Ascendant occupies ${ascSign} in both D1 and D9 Navamsa, giving durable consistency to life direction and core identity.`,
      verificationStatus: 'verified_deterministic',
      astrologicalDetails: [
        `D1 Ascendant: ${ascSign} (${ascendantSummary.dms}, ${ascendantSummary.nakshatra} P${ascendantSummary.pada ?? '—'})`,
        `D9 Ascendant: ${ascD9Sign} (Vargottama alignment)`,
      ],
      factRef: ascendantSummary.factRef,
      citedFactRefs: [ascendantSummary.factRef],
    });
  }

  for (const row of planetsTraditional) {
    const isLagnesh = row.planet === lagnesh;
    const isNode = row.planet === 'Rahu' || row.planet === 'Ketu';

    if (row.isVargottama) {
      pushStrength({
        id: `str_vargottama_${row.planet.toLowerCase()}`,
        title: `${row.planet} Vargottama`,
        categoryLabel: 'Vargottama',
        involvedPlanets: [row.planet],
        placementLabel: `${row.sign} (D1 H${row.house} & D9${row.d9House ? ` H${row.d9House}` : ''})`,
        metricBadge: 'D1 = D9',
        summary: `${row.planet} holds ${row.sign} in both D1 and D9 Navamsa, stabilizing its core significations over time.`,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: [
          `D1: ${row.sign} House ${row.house} (${row.dignity})`,
          `D9 Navamsa: ${row.d9Sign}${row.d9House ? ` House ${row.d9House}` : ''} (${row.d9Dignity})`,
          formatOwnedHouses(row.ownedHouses),
        ],
        factRef: row.factRef,
        citedFactRefs: [row.factRef],
      });
    }

    if (row.dignity === 'Exalted' || row.dignity === 'Own Sign' || row.dignity === 'Moolatrikona') {
      pushStrength({
        id: `str_d1_${row.dignity.toLowerCase().replace(/\s+/g, '_')}_${row.planet.toLowerCase()}`,
        title: `D1 ${row.dignity}: ${row.planet}`,
        categoryLabel: `D1 ${row.dignity}`,
        involvedPlanets: [row.planet],
        placementLabel: `${row.sign} · H${row.house}`,
        metricBadge: row.dignity,
        summary: `${row.planet} occupies ${row.dignity} dignity in ${row.sign} (House ${row.house}), delivering high natural authority for ${
          row.ownedHouses.length > 0 ? `Houses ${row.ownedHouses.join(' & ')}` : 'its natural domain'
        }.`,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: [
          `D1 Placement: ${row.sign} House ${row.house} (${row.dms})`,
          formatOwnedHouses(row.ownedHouses),
          row.shadbalaVirupas !== null ? `Shadbala: ${row.shadbalaVirupas.toFixed(1)} Virupas` : null,
        ],
        factRef: row.factRef,
        citedFactRefs: [row.factRef],
      });
    }

    if (row.d9Dignity === 'Exalted' || row.d9Dignity === 'Own Sign') {
      const d9FactRef = d9ByPlanet.get(row.planet)?.factRef;
      const isD1Debil = row.dignity === 'Debilitated';
      const d9Summary = isD1Debil
        ? row.isNeechaBhanga
          ? `${row.planet} attains ${row.d9Dignity} dignity in D9 Navamsa (${row.d9Sign}), reinforcing active D1 Neecha Bhanga cancellation.`
          : `${row.planet} reaches ${row.d9Dignity} dignity in D9 Navamsa (${row.d9Sign}), offering developmental maturation over time rather than classical D1 Neecha Bhanga cancellation.`
        : `${row.planet} reaches ${row.d9Dignity} dignity in D9 Navamsa (${row.d9Sign}${row.d9House ? `, H${row.d9House}` : ''}), strengthening inner resilience and second-half fruiting.`;
      pushStrength({
        id: `str_d9_${row.d9Dignity.toLowerCase().replace(/\s+/g, '_')}_${row.planet.toLowerCase()}`,
        title: `D9 ${row.d9Dignity}: ${row.planet}`,
        categoryLabel: `D9 ${row.d9Dignity}`,
        involvedPlanets: [row.planet],
        placementLabel: `D9 ${row.d9Sign}${row.d9House ? ` · H${row.d9House}` : ''}`,
        metricBadge: `D9 ${row.d9Dignity}`,
        summary: d9Summary,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: [
          `D1 State: ${row.sign} House ${row.house} (${row.dignity})`,
          `D9 Navamsa: ${row.d9Sign}${row.d9House ? ` House ${row.d9House}` : ''} (${row.d9Dignity})`,
          isD1Debil && !row.isNeechaBhanga
            ? 'Epistemic note: D9 strength supports maturation and is distinct from D1 Neecha Bhanga'
            : null,
        ],
        factRef: d9FactRef || row.factRef,
        citedFactRefs: [row.factRef, ...(d9FactRef ? [d9FactRef] : [])],
      });
    }

    if (isLagnesh) {
      const d1Rank = dignityRankScore(row.dignity);
      const d9Rank = dignityRankScore(row.d9Dignity);
      if (d9Rank > d1Rank && d9Rank >= 3 && row.d9Dignity !== 'Exalted' && row.d9Dignity !== 'Own Sign') {
        pushStrength({
          id: `str_lagnesh_elevation_${row.planet.toLowerCase()}`,
          title: `Lagnesh D1→D9 Elevation (${row.planet})`,
          categoryLabel: 'Lagnesh Growth',
          involvedPlanets: [row.planet],
          placementLabel: `${row.dignity} D1 → ${row.d9Dignity} D9`,
          metricBadge: `D9 ${row.d9Dignity}`,
          summary: `Ascendant lord ${row.planet} strengthens from ${row.dignity} in D1 (${row.sign} H${row.house}) to ${row.d9Dignity} in D9 Navamsa (${row.d9Sign}), supporting increasing confidence and coherence with experience.`,
          verificationStatus: 'verified_deterministic',
          astrologicalDetails: [
            `D1 Lagnesh: ${row.planet} in ${row.sign} House ${row.house} (${row.dignity})`,
            `D9 Lagnesh: ${row.d9Sign}${row.d9House ? ` House ${row.d9House}` : ''} (${row.d9Dignity})`,
          ],
          factRef: row.factRef,
          citedFactRefs: [row.factRef, ascendantSummary.factRef],
        });
      }
    }

    const digHouse = DIGBALA_HOUSE_BY_PLANET[row.planet];
    const sbRow = !isNode ? shadbalaByPlanet.get(row.planet) : undefined;
    if (!isNode && ((digHouse && row.house === digHouse) || (sbRow && sbRow.digBala >= 48))) {
      pushStrength({
        id: `str_digbala_${row.planet.toLowerCase()}`,
        title: `${row.planet} Directional Strength (Digbala)`,
        categoryLabel: 'Digbala',
        involvedPlanets: [row.planet],
        placementLabel: `${row.sign} · H${row.house}`,
        metricBadge: sbRow ? `Digbala ${sbRow.digBala.toFixed(0)}/60` : `H${row.house} Digbala`,
        summary: `${row.planet} gains natural directional alignment in House ${row.house}, clarifying how effortlessly it focuses intent.`,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: [
          `Classical Digbala house for ${row.planet}: House ${digHouse ?? row.house}`,
          sbRow ? `Shadbala Digbala: ${sbRow.digBala.toFixed(1)} / 60 Virupas` : null,
        ],
        factRef: row.factRef,
        citedFactRefs: [row.factRef],
      });
    }

    if (!isNode && sbRow && (sbRow.isStrong || sbRow.ratio >= 1.05)) {
      pushStrength({
        id: `str_shadbala_${row.planet.toLowerCase()}`,
        title: `High Shadbala: ${row.planet}`,
        categoryLabel: 'Shadbala Peak',
        involvedPlanets: [row.planet],
        placementLabel: `${row.sign} · H${row.house}`,
        metricBadge: `${sbRow.totalVirupas.toFixed(0)} Virupas (${sbRow.ratio.toFixed(2)}x)`,
        summary: `${row.planet} clears classical Shadbala strength requirements (${sbRow.totalRupas.toFixed(2)} / ${sbRow.requiredRupas.toFixed(1)} Rupas), equipping it to sustain effort across demanding transits.`,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: [
          `Total Shadbala: ${sbRow.totalVirupas.toFixed(1)} Virupas (${sbRow.totalRupas.toFixed(2)} Rupas vs ${sbRow.requiredRupas.toFixed(1)} required)`,
          `Rank: #${sbRow.strengthRank} of 7 classical planets`,
        ],
        factRef: row.factRef,
        citedFactRefs: [row.factRef],
      });
    }

    if (!isNode && row.bavInOccupiedSign !== null && row.bavInOccupiedSign >= 5) {
      pushStrength({
        id: `str_bav_${row.planet.toLowerCase()}`,
        title: `Strong Bhinnashtakavarga: ${row.planet}`,
        categoryLabel: 'BAV Peak',
        involvedPlanets: [row.planet],
        placementLabel: `${row.sign} · H${row.house}`,
        metricBadge: `${row.bavInOccupiedSign}/8 Bindus`,
        summary: `${row.planet} receives ${row.bavInOccupiedSign}/8 Ashtakavarga support points in ${row.sign}, easing tangible delivery through House ${row.house}.`,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: [
          `Occupied Sign (${row.sign}) BAV: ${row.bavInOccupiedSign} / 8 bindus`,
          row.ashtakavargaBindusTotal !== null
            ? `Total ${row.planet} BAV across 12 signs: ${row.ashtakavargaBindusTotal}`
            : null,
        ],
        factRef: row.factRef,
        citedFactRefs: [row.factRef],
      });
    }
  }

  // Validated Yogas, AI-investigated yogas, Parivartana exchanges, Mutual benefic aspects, Conditioned yogas
  const validatedYogasAndExchanges: StrengthRowItem[] = [];
  const yogaInsightsMap = bundle?.formation_insights_by_id || {};

  const invYogas = (investigation?.yogas || []).filter(
    (y) => y.verificationStatus !== 'rejected_fact_mismatch'
  );
  const seenYogaTitles = new Set<string>();

  for (const y of layerA?.validated_yogas || []) {
    seenYogaTitles.add(y.name.toLowerCase());
    const invMatch = invYogas.find(
      (item) =>
        item.title.toLowerCase() === y.name.toLowerCase() ||
        item.title.toLowerCase().includes(y.name.toLowerCase()) ||
        y.name.toLowerCase().includes(item.title.toLowerCase())
    );
    const involved =
      invMatch?.involvedPlanets?.length
        ? invMatch.involvedPlanets
        : NINE_GRAHAS.filter((g) => `${y.name} ${y.formula_proof}`.toLowerCase().includes(g.toLowerCase()));
    const citedRefs = invMatch?.citedFactRefs?.length
      ? invMatch.citedFactRefs
      : involved.map((p) => `fact:planet:${p.toLowerCase()}`);
    const fInsight = invMatch ? yogaInsightsMap[invMatch.id] : undefined;

    validatedYogasAndExchanges.push({
      id: invMatch?.id || `validated_yoga_${validatedYogasAndExchanges.length + 1}`,
      title: y.name,
      categoryLabel: y.classification || 'Classical Yoga',
      involvedPlanets: [...involved],
      placementLabel: y.domains.slice(0, 2).join(' · ') || y.status,
      metricBadge: `YSI ${y.ysi_score_0_110}/110`,
      summary: fInsight?.summary || y.real_world_expression || y.formula_proof,
      practicalGuidance: fInsight?.practical_guidance,
      verificationStatus: invMatch?.verificationStatus || 'verified_deterministic',
      astrologicalDetails: sanitizeDetails([
        `Classification: ${y.classification} (${y.status})`,
        `Structural basis: ${y.formula_proof}`,
        ...resolveHumanFacts(citedRefs, factIndex),
        ...(invMatch?.mitigatingConditions || []),
      ]),
      factRef: citedRefs[0],
      citedFactRefs: citedRefs,
    });
  }

  // Also include AI-investigated / verified Yogas that weren't in validated_yogas
  for (const invY of invYogas) {
    const low = invY.title.toLowerCase();
    if (seenYogaTitles.has(low) || Array.from(seenYogaTitles).some((s) => s.includes(low) || low.includes(s))) {
      continue;
    }
    seenYogaTitles.add(low);
    const fInsight = yogaInsightsMap[invY.id];
    validatedYogasAndExchanges.push({
      id: invY.id,
      title: invY.title,
      categoryLabel: invY.verificationStatus === 'ai_investigated' ? 'AI Investigated Yoga' : 'Yoga',
      involvedPlanets: invY.involvedPlanets,
      placementLabel: invY.involvedPlanets.join(' + ') || 'Chart Yoga',
      summary: fInsight?.summary || invY.qualificationNotes,
      practicalGuidance: fInsight?.practical_guidance,
      verificationStatus: invY.verificationStatus,
      astrologicalDetails: sanitizeDetails([
        invY.qualificationNotes,
        ...resolveHumanFacts(invY.citedFactRefs, factIndex),
        ...invY.mitigatingConditions,
      ]),
      factRef: invY.citedFactRefs[0],
      citedFactRefs: invY.citedFactRefs,
    });
  }

  // Parivartana exchanges
  for (const ex of layerA?.aspects_matrix?.parivartana_exchanges || []) {
    const [pA, pB] = ex.planets;
    const isDusthana = [6, 8, 12].includes(ex.houses[0]) || [6, 8, 12].includes(ex.houses[1]);
    validatedYogasAndExchanges.push({
      id: `parivartana_${pA.toLowerCase()}_${pB.toLowerCase()}`,
      title: `${isDusthana ? 'Dainya ' : 'Maha '}Parivartana Exchange (${pA} ↔ ${pB})`,
      categoryLabel: 'Sign Exchange',
      involvedPlanets: [pA, pB],
      placementLabel: `H${ex.houses[0]} (${ex.signs[0]}) ↔ H${ex.houses[1]} (${ex.signs[1]})`,
      metricBadge: isDusthana ? 'Exchange (Adaptive)' : 'Maha Parivartana',
      summary: `${pA} (in ${ex.signs[0]}, H${ex.houses[0]}) and ${pB} (in ${ex.signs[1]}, H${ex.houses[1]}) occupy each other's signs, weaving a mutual reinforcement loop between those houses.`,
      isConditioned: isDusthana,
      conditionedNote: isDusthana
        ? 'Involves House 6, 8, or 12 — blends resourceful adaptation with focused effort.'
        : undefined,
      verificationStatus: 'verified_deterministic',
      astrologicalDetails: sanitizeDetails([
        `${pA} in ${ex.signs[0]} (House ${ex.houses[0]}) ↔ ${pB} in ${ex.signs[1]} (House ${ex.houses[1]})`,
        ...resolveHumanFacts([ex.factRef], factIndex),
      ]),
      factRef: ex.factRef,
      citedFactRefs: [ex.factRef],
    });
  }

  // Mutual benefic aspects
  for (const ma of layerA?.aspects_matrix?.mutual_aspects || []) {
    const [pA, pB] = ma.planets;
    if (NATURAL_BENEFICS.has(pA) && NATURAL_BENEFICS.has(pB)) {
      const rA = planetsTraditional.find((p) => p.planet === pA);
      const rB = planetsTraditional.find((p) => p.planet === pB);
      validatedYogasAndExchanges.push({
        id: `mutual_benefic_${pA.toLowerCase()}_${pB.toLowerCase()}`,
        title: `Mutual Benefic Aspect: ${pA} ↔ ${pB}`,
        categoryLabel: 'Benefic Link',
        involvedPlanets: [pA, pB],
        placementLabel: `H${rA?.house ?? '?'} ↔ H${rB?.house ?? '?'}`,
        summary: `${pA} and ${pB} share a mutual aspect across House ${rA?.house ?? '?'} and House ${rB?.house ?? '?'}, softening friction and supporting constructive collaboration.`,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: sanitizeDetails([
          `${pA} (${rA?.sign || '—'} H${rA?.house ?? '?'}) ↔ ${pB} (${rB?.sign || '—'} H${rB?.house ?? '?'})`,
        ]),
        factRef: ma.factRef,
        citedFactRefs: [ma.factRef],
      });
    }
  }

  // Conditioned / Suppressed Yogas separated clearly
  for (const sy of layerA?.suppressed_or_cosmetic_yogas || []) {
    const involved = NINE_GRAHAS.filter((g) => sy.name.toLowerCase().includes(g.toLowerCase()));
    validatedYogasAndExchanges.push({
      id: `conditioned_yoga_${validatedYogasAndExchanges.length + 1}`,
      title: sy.name,
      categoryLabel: 'Conditioned Yoga',
      involvedPlanets: [...involved],
      placementLabel: 'Conditional',
      metricBadge: 'Conditioned',
      summary: sy.reason_downgraded,
      isConditioned: true,
      conditionedNote: sy.reason_downgraded,
      verificationStatus: 'verified_deterministic',
      astrologicalDetails: sanitizeDetails([sy.reason_downgraded]),
      factRef: involved[0] ? `fact:planet:${involved[0].toLowerCase()}` : undefined,
      citedFactRefs: involved.map((p) => `fact:planet:${p.toLowerCase()}`),
    });
  }

  // Pushkara Degrees & High SAV / KP Supportive Houses
  const pushkaraAndHighHouses: StrengthRowItem[] = [];
  if (ascIsPushkaraNav || ascIsPushkaraBhaga) {
    const label = [
      ascIsPushkaraNav ? 'Pushkara Navamsha' : null,
      ascIsPushkaraBhaga ? 'Pushkara Bhaga' : null,
    ]
      .filter(Boolean)
      .join(' & ');
    pushkaraAndHighHouses.push({
      id: 'pushkara_ascendant',
      title: `Ascendant in ${label}`,
      categoryLabel: 'Pushkara Degree',
      involvedPlanets: [lagnesh],
      placementLabel: `${ascSign} · ${ascendantSummary.dms}`,
      metricBadge: label,
      summary: `Ascendant sits in ${label} (${ascSign} ${ascendantSummary.dms}), offering restorative nourishment to baseline vitality and fresh starts.`,
      verificationStatus: 'verified_deterministic',
      astrologicalDetails: [
        `Ascendant: ${ascSign} ${ascendantSummary.dms} (${ascendantSummary.nakshatra} P${ascendantSummary.pada ?? '—'})`,
      ],
      factRef: ascendantSummary.factRef,
      citedFactRefs: [ascendantSummary.factRef],
    });
  }

  for (const row of planetsTraditional) {
    const pf = findPF(row.planet);
    const cp = findChartPlanet(row.planet);
    const derivedPush =
      typeof cp?.degreeInSign === 'number'
        ? checkPushkaraLocal(row.signIndex, cp.degreeInSign)
        : { isPushkaraNavamsha: false, isPushkaraBhaga: false, pushkaraBhagaDegree: 0 };
    const hasNav = Boolean(pf?.isPushkaraNavamsha ?? derivedPush.isPushkaraNavamsha);
    const hasBhaga = Boolean(pf?.isPushkaraBhaga ?? derivedPush.isPushkaraBhaga);
    if (hasNav || hasBhaga) {
      const label = [
        hasNav ? 'Pushkara Navamsha' : null,
        hasBhaga ? 'Pushkara Bhaga' : null,
      ]
        .filter(Boolean)
        .join(' & ');
      pushkaraAndHighHouses.push({
        id: `pushkara_${row.planet.toLowerCase()}`,
        title: `${row.planet} in ${label}`,
        categoryLabel: 'Pushkara Degree',
        involvedPlanets: [row.planet],
        placementLabel: `${row.sign} H${row.house} · ${row.dms}`,
        metricBadge: label,
        summary: `${row.planet} occupies ${label} in ${row.sign} (House ${row.house}), adding quiet nourishment and recovery capacity to its themes.`,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: [
          `${row.planet}: ${row.sign} House ${row.house} at ${row.dms}`,
          `Dignity: D1 ${row.dignity} · D9 ${row.d9Sign} (${row.d9Dignity})`,
        ],
        factRef: row.factRef,
        citedFactRefs: [row.factRef],
      });
    }
  }

  for (const hRow of housesRanked) {
    if (hRow.sav >= 30 || hRow.kpVerdict === 'supportive') {
      pushkaraAndHighHouses.push({
        id: `high_house_${hRow.house}`,
        title: `House ${hRow.house}: ${hRow.domainLabel}`,
        categoryLabel: hRow.sav >= 30 ? 'High SAV Peak' : 'KP Supportive',
        involvedPlanets: [hRow.lordPlanet],
        placementLabel: `${hRow.houseSign} · Lord ${hRow.lordPlanet}`,
        metricBadge: `SAV ${hRow.sav} · KP ${hRow.kpVerdict}`,
        summary: hRow.summary,
        verificationStatus: 'verified_deterministic',
        astrologicalDetails: hRow.astrologicalDetails,
        factRef: hRow.factRef,
        citedFactRefs: [hRow.factRef],
      });
    }
  }

  // Highlight counters (factual counts only, never labeled "rare")
  const d9ExaltationsCount = d1D9Matrix.filter((r) => r.d9Dignity === 'Exalted').length;
  const vargottamaCount =
    d1D9Matrix.filter((r) => r.isVargottama).length + (ascIsVargottama ? 1 : 0);
  const validatedYogasCount = validatedYogasAndExchanges.filter((y) => !y.isConditioned).length;
  const specialFormationsRaw = (investigation?.special_formations || []).filter(
    (s) => s.verificationStatus !== 'rejected_fact_mismatch'
  );
  const specialFormationsCount = Math.max(
    specialFormationsRaw.length,
    specialPlanetaryStrengths.length
  );

  // Challenges Bundle (Planetary Challenges + Mitigating Offsets)
  const planetaryChallenges: PlanetaryChallengeRow[] = [];
  for (const row of planetsTraditional) {
    const pf = findPF(row.planet);
    const cp = findChartPlanet(row.planet);
    const deg = pf?.degreeInSign ?? cp?.degreeInSign ?? 15;
    const isDebilD1 = row.dignity === 'Debilitated';
    const isDebilD9 = row.d9Dignity === 'Debilitated';
    const isCombust = Boolean(pf?.isCombust);
    const inWar = Boolean(pf?.inGrahaYuddha);
    const isGandanta = Boolean(pf?.isGandanta ?? checkGandantaLocal(row.signIndex, deg));
    const mrityuCheck = checkMrityuLocal(row.planet, row.signIndex, deg);
    const isMrityu = Boolean(pf?.isMrityuBhaga ?? mrityuCheck.isMrityuBhaga);
    const isEnemySign = row.dignity === 'Enemy';
    const vulnNote = layerA?.command_hierarchy?.vulnerable_or_afflicted_planets?.find(
      (v) => v.planet === row.planet
    );

    if (!isDebilD1 && !isDebilD9 && !isCombust && !inWar && !isGandanta && !isMrityu && !isEnemySign && !vulnNote) {
      continue;
    }

    const challengeParts: string[] = [];
    if (isDebilD1) challengeParts.push(`Debilitated in D1 ${row.sign} (H${row.house})`);
    else if (isEnemySign) challengeParts.push(`In Enemy sign ${row.sign} (H${row.house})`);
    if (isDebilD9) challengeParts.push(`Debilitated in D9 ${row.d9Sign}`);
    if (isCombust) {
      challengeParts.push(
        `Combust${pf?.sunSeparationDeg !== null && pf?.sunSeparationDeg !== undefined ? ` (${pf.sunSeparationDeg.toFixed(1)}° from Sun)` : ''}`
      );
    }
    if (inWar) {
      challengeParts.push(
        `Graha Yuddha${pf?.grahaYuddhaWith?.length ? ` with ${pf.grahaYuddhaWith.join(', ')}` : ''}`
      );
    }
    if (isGandanta) challengeParts.push(`Gandanta junction (${row.sign} ${row.dms})`);
    if (isMrityu) {
      challengeParts.push(
        `Mrityu Bhaga sensitive degree (${pf?.mrityuBhagaDegree ?? mrityuCheck.degree ?? row.dms}°)`
      );
    }
    if (challengeParts.length === 0 && vulnNote) {
      challengeParts.push(vulnNote.primary_vulnerability);
    }

    // Strict epistemic mitigation vs cancellation check
    const mitigationParts: string[] = [];
    let status: MitigationStatus = 'Active';

    if (isDebilD1) {
      if (row.isNeechaBhanga) {
        status = 'Cancelled';
        mitigationParts.push('Classical D1 Neecha Bhanga cancellation conditions are active.');
      } else if (row.d9Dignity === 'Exalted' || row.d9Dignity === 'Own Sign' || row.d9Dignity === 'Friendly') {
        status = 'Mitigated';
        mitigationParts.push(
          `Elevated in D9 Navamsa (${row.d9Dignity} in ${row.d9Sign}) — supports gradual developmental maturation rather than classical D1 Neecha Bhanga cancellation.`
        );
      } else if (row.isVargottama) {
        status = 'Conditional';
        mitigationParts.push('Vargottama consistency stabilizes long-term expression despite D1 debilitation.');
      }
    }

    if (row.planet !== 'Jupiter' && pf?.aspectsPlanets) {
      const jupPf = findPF('Jupiter');
      if (jupPf?.aspectsPlanets?.includes(row.planet) || jupPf?.conjunctWith?.includes(row.planet)) {
        if (status === 'Active') status = 'Mitigated';
        mitigationParts.push(`Benefic Jupiter influence (${jupPf.sign} H${jupPf.house}) softens pressure.`);
      }
    }

    if (row.d9Dignity === 'Exalted' || row.d9Dignity === 'Own Sign') {
      if (!isDebilD1) {
        if (status === 'Active') status = 'Mitigated';
        mitigationParts.push(`Strong D9 ${row.d9Dignity} placement (${row.d9Sign}) provides inner resilience.`);
      }
    } else if (row.isVargottama && !isDebilD1) {
      if (status === 'Active') status = 'Mitigated';
      mitigationParts.push(`Vargottama continuity across D1 and D9 stabilizes ${row.planet}.`);
    }

    if (mitigationParts.length === 0 && vulnNote?.offset_or_protection) {
      if (status === 'Active' && /offset|mitigat|protect|cancel|uplift|jupiter/i.test(vulnNote.offset_or_protection)) {
        status = 'Mitigated';
      } else if (status === 'Active') {
        status = 'Conditional';
      }
      mitigationParts.push(vulnNote.offset_or_protection);
    }
    if (mitigationParts.length === 0) {
      mitigationParts.push('Improves with deliberate pacing, structured habits, and favorable Dasha timing.');
    }

    planetaryChallenges.push({
      id: `chal_planet_${row.planet.toLowerCase()}`,
      subject: `${row.planet} (${row.sign} H${row.house})`,
      planet: row.planet,
      challengeDetail: challengeParts.join(' · '),
      mitigatingInfluence: mitigationParts.join(' '),
      status,
      insightText: row.summary,
      astrologicalDetails: sanitizeDetails([
        ...row.astrologicalDetails,
        `Mitigation status: ${status}`,
      ]),
      factRef: row.factRef,
      citedFactRefs: [row.factRef],
    });
  }

  // Doshas & Hidden Weaknesses
  const doshasAndHiddenWeaknesses: DoshaHiddenRiskRow[] = [];
  const doshaInsightsMap = bundle?.dosha_insights_by_id || {};
  const seenRiskTitles = new Set<string>();

  const invDoshas = (investigation?.doshas || []).filter(
    (d) => d.verificationStatus !== 'rejected_fact_mismatch'
  );
  const invWeaknesses = (investigation?.hidden_weaknesses || []).filter(
    (w) => w.verificationStatus !== 'rejected_fact_mismatch'
  );

  for (const d of layerA?.doshas_and_hidden_risks || []) {
    seenRiskTitles.add(d.name.toLowerCase());
    const invMatch = invDoshas.find(
      (item) =>
        item.title.toLowerCase() === d.name.toLowerCase() ||
        item.title.toLowerCase().includes(d.name.toLowerCase()) ||
        d.name.toLowerCase().includes(item.title.toLowerCase())
    );
    const involved =
      invMatch?.involvedPlanets?.length
        ? invMatch.involvedPlanets
        : NINE_GRAHAS.filter((g) => `${d.name} ${d.d1_trigger}`.toLowerCase().includes(g.toLowerCase()));
    const citedRefs = invMatch?.citedFactRefs?.length
      ? invMatch.citedFactRefs
      : involved.map((p) => `fact:planet:${p.toLowerCase()}`);
    const dInsight = invMatch ? doshaInsightsMap[invMatch.id] : undefined;

    const combinedText = `${d.name} ${d.d1_trigger} ${d.offset_present} ${invMatch?.mitigatingConditions?.join(' ') || ''}`;
    let status: MitigationStatus = 'Active';
    if (d.name.toLowerCase().includes('kemadruma')) {
      status = isKemadrumaCancelledText(combinedText) ? 'Cancelled' : 'Active';
    } else if (/cancel/i.test(d.offset_present) || /neecha bhanga/i.test(d.offset_present)) {
      status = 'Cancelled';
    } else if (/mitigat|moderate|protect|strong|offset/i.test(d.offset_present)) {
      status = 'Mitigated';
    } else if (d.offset_present) {
      status = 'Conditional';
    }

    doshasAndHiddenWeaknesses.push({
      id: invMatch?.id || `dosha_layera_${doshasAndHiddenWeaknesses.length + 1}`,
      title: d.name,
      category: 'dosha',
      involvedPlanets: [...involved],
      triggerDetail: d.d1_trigger,
      offset: dInsight?.mitigating_context || d.offset_present,
      status,
      insightText: dInsight?.summary || `${d.d1_trigger} (${d.d9_status}).`,
      practicalSafeguard: dInsight?.practical_safeguard,
      astrologicalDetails: sanitizeDetails([
        `D1 Trigger: ${d.d1_trigger}`,
        `D9 Cross-check: ${d.d9_status}`,
        `Offset: ${d.offset_present}`,
        ...resolveHumanFacts(citedRefs, factIndex),
      ]),
      factRef: citedRefs[0],
      citedFactRefs: citedRefs,
    });
  }

  for (const invD of invDoshas) {
    const low = invD.title.toLowerCase();
    if (seenRiskTitles.has(low) || Array.from(seenRiskTitles).some((s) => s.includes(low) || low.includes(s))) {
      continue;
    }
    seenRiskTitles.add(low);
    const dInsight = doshaInsightsMap[invD.id];
    const mitText = invD.mitigatingConditions.join('; ') || 'Manageable with deliberate pacing.';
    const combined = `${invD.title} ${invD.qualificationNotes} ${mitText}`;
    const status: MitigationStatus = invD.title.toLowerCase().includes('kemadruma')
      ? isKemadrumaCancelledText(combined)
        ? 'Cancelled'
        : 'Active'
      : /cancel/i.test(mitText)
      ? 'Cancelled'
      : invD.mitigatingConditions.length > 0
      ? 'Mitigated'
      : 'Active';
    doshasAndHiddenWeaknesses.push({
      id: invD.id,
      title: invD.title,
      category: 'dosha',
      involvedPlanets: invD.involvedPlanets,
      triggerDetail: invD.qualificationNotes,
      offset: dInsight?.mitigating_context || mitText,
      status,
      insightText: dInsight?.summary || invD.qualificationNotes,
      practicalSafeguard: dInsight?.practical_safeguard,
      astrologicalDetails: sanitizeDetails([
        invD.qualificationNotes,
        ...invD.mitigatingConditions,
        ...resolveHumanFacts(invD.citedFactRefs, factIndex),
      ]),
      factRef: invD.citedFactRefs[0],
      citedFactRefs: invD.citedFactRefs,
    });
  }

  for (const invW of invWeaknesses) {
    const dInsight = doshaInsightsMap[invW.id];
    const mitText = invW.mitigatingConditions.join('; ') || 'Monitor during relevant Dasha windows.';
    const status: MitigationStatus = /neecha bhanga/i.test(mitText)
      ? 'Cancelled'
      : invW.mitigatingConditions.length > 0
      ? 'Mitigated'
      : 'Conditional';
    doshasAndHiddenWeaknesses.push({
      id: invW.id,
      title: invW.title,
      category: 'hidden_weakness',
      involvedPlanets: invW.involvedPlanets,
      triggerDetail: invW.qualificationNotes,
      offset: dInsight?.mitigating_context || mitText,
      status,
      insightText: dInsight?.summary || invW.qualificationNotes,
      practicalSafeguard: dInsight?.practical_safeguard,
      astrologicalDetails: sanitizeDetails([
        invW.qualificationNotes,
        ...invW.mitigatingConditions,
        ...resolveHumanFacts(invW.citedFactRefs, factIndex),
      ]),
      factRef: invW.citedFactRefs[0],
      citedFactRefs: invW.citedFactRefs,
    });
  }

  // Distinctive Patterns
  const stelliums: DistinctivePatternsView['stelliums'] = [];
  const matrixConjs = layerA?.aspects_matrix?.conjunctions || [];
  for (const conj of matrixConjs) {
    if (conj.planets.length >= 3) {
      const orbsSummary = conj.pairsWithOrbs
        .map((po) => `${po.pair[0]}–${po.pair[1]} ${po.orbDeg.toFixed(1)}°`)
        .join(', ');
      stelliums.push({
        id: `stellium_h${conj.house}_${conj.sign.toLowerCase()}`,
        house: conj.house,
        sign: conj.sign,
        planets: conj.planets,
        orbsSummary,
        summary: `${conj.planets.length}-planet concentration in ${conj.sign} House ${conj.house}: ${conj.planets.join(', ')}.`,
        astrologicalDetails: sanitizeDetails([
          `Sign & House: ${conj.sign} House ${conj.house}`,
          `Planets: ${conj.planets.join(', ')}`,
          orbsSummary ? `Angular orbs: ${orbsSummary}` : null,
        ]),
        factRef: conj.factRef,
      });
    }
  }
  if (stelliums.length === 0) {
    const byHouseSign = new Map<string, { house: number; sign: string; planets: string[]; factRef: string }>();
    for (const row of planetsTraditional) {
      const key = `${row.house}:${row.sign}`;
      const existing = byHouseSign.get(key) || {
        house: row.house,
        sign: row.sign,
        planets: [],
        factRef: row.factRef,
      };
      existing.planets.push(row.planet);
      byHouseSign.set(key, existing);
    }
    for (const entry of byHouseSign.values()) {
      if (entry.planets.length >= 3) {
        stelliums.push({
          id: `stellium_h${entry.house}_${entry.sign.toLowerCase()}`,
          house: entry.house,
          sign: entry.sign,
          planets: entry.planets,
          orbsSummary: '',
          summary: `${entry.planets.length}-planet concentration in ${entry.sign} House ${entry.house}: ${entry.planets.join(', ')}.`,
          astrologicalDetails: [
            `Sign & House: ${entry.sign} House ${entry.house}`,
            `Planets: ${entry.planets.join(', ')}`,
          ],
          factRef: entry.factRef,
        });
      }
    }
  }

  const grahaYuddha = (layerA?.aspects_matrix?.graha_yuddha || []).map((gy, idx) => ({
    id: `graha_yuddha_${idx + 1}`,
    planets: gy.planets,
    orbDeg: gy.orbDeg,
    sign: gy.sign,
    house: gy.house,
    summary: `Close planetary conjunction within ${gy.orbDeg}° between ${gy.planets[0]} and ${gy.planets[1]} in ${gy.sign} House ${gy.house}.`,
    astrologicalDetails: sanitizeDetails([
      `Planets: ${gy.planets.join(' & ')} (${gy.orbDeg}° orb)`,
      `Placement: ${gy.sign} House ${gy.house}`,
    ]),
    factRef: gy.factRef,
  }));

  const mutualAspects = (layerA?.aspects_matrix?.mutual_aspects || []).map((ma, idx) => {
    const pA = planetsTraditional.find((p) => p.planet === ma.planets[0]);
    const pB = planetsTraditional.find((p) => p.planet === ma.planets[1]);
    return {
      id: `mutual_aspect_${idx + 1}`,
      planets: ma.planets,
      summary: `${ma.planets[0]} (H${pA?.house ?? '?'}) and ${ma.planets[1]} (H${pB?.house ?? '?'}) mutually aspect one another.`,
      astrologicalDetails: sanitizeDetails([
        `${ma.planets[0]} (${pA?.sign || '—'} H${pA?.house ?? '?'}) ↔ ${ma.planets[1]} (${pB?.sign || '—'} H${pB?.house ?? '?'})`,
      ]),
      factRef: ma.factRef,
    };
  });

  const specialFormationsList = specialFormationsRaw.map((item) => {
    const fInsight = yogaInsightsMap[item.id];
    return {
      id: item.id,
      title: item.title,
      involvedPlanets: item.involvedPlanets,
      qualificationNotes: fInsight?.summary || item.qualificationNotes,
      mitigatingConditions: item.mitigatingConditions,
      verificationStatus: item.verificationStatus,
      practicalGuidance: fInsight?.practical_guidance,
      astrologicalDetails: sanitizeDetails([
        item.qualificationNotes,
        ...item.mitigatingConditions,
        ...resolveHumanFacts(item.citedFactRefs, factIndex),
      ]),
      factRef: item.citedFactRefs[0],
      citedFactRefs: item.citedFactRefs,
    };
  });

  const contradictionsResolved = (investigation?.contradictions_resolved || [])
    .filter((c) => c.verificationStatus !== 'rejected_fact_mismatch')
    .map((c) => ({
      id: c.id,
      title: c.title,
      involvedPlanets: c.involvedPlanets,
      qualificationNotes: c.qualificationNotes,
      mitigatingConditions: c.mitigatingConditions,
      astrologicalDetails: sanitizeDetails([
        c.qualificationNotes,
        ...c.mitigatingConditions,
        ...resolveHumanFacts(c.citedFactRefs, factIndex),
      ]),
      factRef: c.citedFactRefs[0],
      citedFactRefs: c.citedFactRefs,
    }));

  const distinctivePatterns: DistinctivePatternsView = {
    dispositorChain: {
      finalDispositorOrLoop:
        layerA?.command_hierarchy?.dispositor_backbone?.final_dispositor_or_loop || '—',
      bhavaChalitShifts:
        layerA?.command_hierarchy?.dispositor_backbone?.bhava_chalit_shifts || [],
      netControlNote:
        layerA?.command_hierarchy?.dispositor_backbone?.net_control_note ||
        'Planetary dispositors circulate across natal house links.',
    },
    stelliums,
    grahaYuddha,
    mutualAspects,
    specialPoints: {
      induLagna: layerA?.special_points_summary?.indu_lagna || '—',
      shriLagna: layerA?.special_points_summary?.shri_lagna || '—',
      khara64Moon: layerA?.special_points_summary?.khara_64_moon || '—',
      khara64Lagna: layerA?.special_points_summary?.khara_64_lagna || '—',
      khara22Lagna: layerA?.special_points_summary?.khara_22_lagna || '—',
      badhakaNote: layerA?.special_points_summary?.badhaka_note || '—',
      kendradhipatiNotes: layerA?.special_points_summary?.kendradhipati_notes || [],
    },
    specialFormationsList,
    contradictionsResolved,
    lifeAreaSummaries: {
      career:
        bundle?.life_areas?.career ||
        layerA?.domain_pre_audits?.career?.structural_verdict ||
        '',
      wealth:
        bundle?.life_areas?.wealth ||
        layerA?.domain_pre_audits?.wealth?.structural_verdict ||
        '',
      relationships:
        bundle?.life_areas?.relationships ||
        layerA?.domain_pre_audits?.marriage?.structural_verdict ||
        '',
      healthAndMind:
        bundle?.life_areas?.health_and_mind ||
        layerA?.domain_pre_audits?.health_and_mind?.physical_resilience ||
        '',
      growthAndRelocation:
        bundle?.life_areas?.growth_and_relocation ||
        layerA?.domain_pre_audits?.foreign_and_relocation?.promise_level ||
        '',
    },
  };

  return {
    chartAtAGlance:
      bundle?.chart_at_a_glance ||
      layerB?.core_identity_summary ||
      `${ascSign} Ascendant guided by ${lagnesh}.`,
    finalSynthesis:
      bundle?.final_synthesis ||
      layerB?.narrative_kernel ||
      coreImplication,
    ascendantSummary,
    coreTriadAndKarakas: {
      triad,
      charaKarakas,
      karakamshaSign,
      arudhas,
    },
    d1Rankings: {
      planetsRanked,
      housesRanked,
      planetsTraditional,
      housesTraditional,
    },
    d9SnapshotAndMatrix,
    strengthsBundle: {
      highlightCounters: {
        d9ExaltationsCount,
        vargottamaCount,
        validatedYogasCount,
        specialFormationsCount,
      },
      specialPlanetaryStrengths,
      validatedYogasAndExchanges,
      pushkaraAndHighHouses,
    },
    challengesBundle: {
      planetaryChallenges,
      doshasAndHiddenWeaknesses,
    },
    distinctivePatterns,
  };
}
