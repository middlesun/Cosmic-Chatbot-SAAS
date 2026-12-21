/**
 * CosmicCouncil Life Portrait — Deterministic Discovery Blueprint Engine
 *
 * ZERO `node:*` imports. Pure TypeScript compatible with Express & Cloudflare Workers.
 * Reuses `buildNatalTruthDossierLayerA` and `extractVedicChartFacts` to extract
 * prominence-ranked Signature Discoveries and all 6 domain discovery catalogs
 * with zero AI calls and zero fabricated scalar scores/event probabilities.
 */

import type { KnowledgeApplicabilityClause } from '../../../lib/knowledgeTypes';
import type {
  LifePortraitAdminConfig,
  LifePortraitCardSummary,
  LifePortraitDiscoveryBlueprint,
  LifePortraitDiscoveryCategory,
  LifePortraitDomainBlueprint,
  LifePortraitDomainKey,
  LifePortraitDomainMeta,
  LifePortraitPlanetAnchor,
  LifePortraitScrubbedChartSummary,
  LifePortraitSignatureDiscovery,
  LifePortraitTopicAdminRecord,
} from '../../../lib/lifePortraitTypes';
import type { CompiledChartData } from '../chartCompiler';
import { FORMULA_CARTRIDGES_SEED } from '../formulaCartridgesSeed';
import { formatDMS, getDignity, getNakshatraAndSubs } from '../jyotishMath';
import {
  evaluateClauseAgainstChart,
  extractVedicChartFacts,
  type ExtractedVedicChartFacts,
} from '../knowledgeProfileMatcher';
import {
  buildNatalTruthDossierLayerA,
  type NatalTruthDossierLayerA,
} from '../natalDossierDeterministic';

export const LIFE_PORTRAIT_DOMAINS: readonly LifePortraitDomainMeta[] = [
  {
    key: 'life',
    chapterRoman: 'I',
    navLabel: 'Life',
    editorialTitle: "Life's Purpose & Karmic Patterns",
    subtitle:
      'Your core compass, Ascendant architecture, inner emotional anchor, and the long arc linking early tension to earned coherence.',
    leadQuestion: 'What is the central organising logic of this birth chart?',
    planetAnchor: 'Sun',
    illustrationKey: 'domain-life',
    housesFocused: [1, 5, 9, 12],
    sortOrder: 1,
  },
  {
    key: 'relationships',
    chapterRoman: 'II',
    navLabel: 'Relationships',
    editorialTitle: 'Love, Marriage & Relationship Destiny',
    subtitle:
      'Partnership mirrors, emotional steadiness versus protective distance, and how intimacy matures between Rashi promise and Navamsa truth.',
    leadQuestion: 'How do closeness, loyalty, and relational timing unfold across life?',
    planetAnchor: 'Venus',
    illustrationKey: 'domain-relationships',
    housesFocused: [7, 2, 4, 11],
    sortOrder: 2,
  },
  {
    key: 'career',
    chapterRoman: 'III',
    navLabel: 'Career',
    editorialTitle: 'Vocation, Ambition & Professional Destiny',
    subtitle:
      'Public craft, strategic leadership behind the scenes, vocational turning points, and the D10 executive structure.',
    leadQuestion: 'Where does lasting authority, craft, and meaningful work take shape?',
    planetAnchor: 'Saturn',
    illustrationKey: 'domain-career',
    housesFocused: [10, 6, 11, 2],
    sortOrder: 3,
  },
  {
    key: 'wealth',
    chapterRoman: 'IV',
    navLabel: 'Wealth',
    editorialTitle: 'Wealth, Prosperity & Material Fortune',
    subtitle:
      'Resource accumulation, liquidity versus fixed reserves, special prosperity points, and where financial discipline prevents quiet leakage.',
    leadQuestion: 'How are resources built, preserved, and compounded over time?',
    planetAnchor: 'Jupiter',
    illustrationKey: 'domain-wealth',
    housesFocused: [2, 11, 5, 9],
    sortOrder: 4,
  },
  {
    key: 'wellbeing',
    chapterRoman: 'V',
    navLabel: 'Wellbeing',
    editorialTitle: 'Vitality, Mind & Inner Balance',
    subtitle:
      'Nervous-system pacing, physical stamina versus sensitivity, emotional recovery habits, and the lunar mind.',
    leadQuestion: 'What sustains steadiness of body, breath, and inner composure?',
    planetAnchor: 'Moon',
    illustrationKey: 'domain-wellbeing',
    housesFocused: [1, 4, 6, 8],
    sortOrder: 5,
  },
  {
    key: 'evolution',
    chapterRoman: 'VI',
    navLabel: 'Evolution',
    editorialTitle: 'Life Lessons & Spiritual Evolution',
    subtitle:
      'Atmakaraka curriculum, nodal edges of growth and release, solitude as alchemy, and second-half wisdom.',
    leadQuestion: 'What deep transformation is this life inviting over decades?',
    planetAnchor: 'Ketu',
    illustrationKey: 'domain-evolution',
    housesFocused: [9, 12, 8, 5],
    sortOrder: 6,
  },
] as const;

export interface BuildDiscoveryBlueprintOptions {
  label?: string;
  unlockedDomains?: LifePortraitDomainKey[];
  complimentaryDomains?: LifePortraitDomainKey[];
  availableArticleIds?: ReadonlySet<string>;
  topics?: LifePortraitTopicAdminRecord[];
  adminConfig?: Partial<LifePortraitAdminConfig> | null;
}

const CLASSICAL_PLANET_RANK: Record<string, number> = {
  Sun: 1,
  Moon: 2,
  Mars: 3,
  Mercury: 4,
  Jupiter: 5,
  Venus: 6,
  Saturn: 7,
  Rahu: 8,
  Ketu: 9,
  Ascendant: 10,
};

/**
 * Deterministically evaluates admin-authored topic applicability clauses against
 * extracted Vedic chart facts. Supports empty/{} (universal), single clause,
 * array of clauses (all must match), or `{ clauses, matchMode }` / `{ requiredClauses, anyOfClauses }`.
 * Zero `node:*` imports.
 */
export function evaluateTopicApplicabilityClauses(
  rawClauses: unknown,
  facts: ExtractedVedicChartFacts
): boolean {
  if (rawClauses == null) return true;

  if (Array.isArray(rawClauses)) {
    if (rawClauses.length === 0) return true;
    return rawClauses.every((c) => {
      if (!c || typeof c !== 'object') return false;
      return evaluateClauseAgainstChart(c as KnowledgeApplicabilityClause, facts);
    });
  }

  if (typeof rawClauses !== 'object') return false;
  const obj = rawClauses as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length === 0 || obj.alwaysInclude === true || obj.always === true) return true;

  if (typeof obj.kind === 'string' && obj.kind.trim()) {
    return evaluateClauseAgainstChart(obj as unknown as KnowledgeApplicabilityClause, facts);
  }

  if (Array.isArray(obj.clauses)) {
    if (obj.clauses.length === 0) return true;
    const matchMode = obj.matchMode === 'any' ? 'any' : 'all';
    const evalItem = (c: unknown) =>
      Boolean(c && typeof c === 'object' && evaluateClauseAgainstChart(c as KnowledgeApplicabilityClause, facts));
    return matchMode === 'any' ? obj.clauses.some(evalItem) : obj.clauses.every(evalItem);
  }

  const req = Array.isArray(obj.requiredClauses) ? obj.requiredClauses : null;
  const anyOf = Array.isArray(obj.anyOfClauses) ? obj.anyOfClauses : null;
  if (req || anyOf) {
    if (req && req.length > 0) {
      const okReq = req.every(
        (c) => Boolean(c && typeof c === 'object' && evaluateClauseAgainstChart(c as KnowledgeApplicabilityClause, facts))
      );
      if (!okReq) return false;
    }
    if (anyOf && anyOf.length > 0) {
      return anyOf.some(
        (c) => Boolean(c && typeof c === 'object' && evaluateClauseAgainstChart(c as KnowledgeApplicabilityClause, facts))
      );
    }
    return true;
  }

  return false;
}

const VALID_PLANETS = new Set<LifePortraitPlanetAnchor>([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
  'Ascendant',
]);

function normalizePlanetAnchor(
  raw: string | null | undefined,
  fallback: LifePortraitPlanetAnchor
): LifePortraitPlanetAnchor {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (VALID_PLANETS.has(trimmed as LifePortraitPlanetAnchor)) {
    return trimmed as LifePortraitPlanetAnchor;
  }
  const lower = trimmed.toLowerCase();
  for (const candidate of VALID_PLANETS) {
    if (lower.includes(candidate.toLowerCase())) return candidate;
  }
  return fallback;
}

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toOrdinalNum(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function toOrdinalHouse(n: number | string | null | undefined): string {
  const num = typeof n === 'number' ? n : Number(n);
  if (!Number.isFinite(num) || num <= 0) return n ? `${n}th House` : 'House';
  return `${toOrdinalNum(num)} House`;
}

function domainLabel(
  key: LifePortraitDomainKey,
  domainOverrides?: Partial<Record<LifePortraitDomainKey, { editorialTitle?: string }>>
): string {
  return (
    domainOverrides?.[key]?.editorialTitle ||
    LIFE_PORTRAIT_DOMAINS.find((d) => d.key === key)?.editorialTitle ||
    key
  );
}

function mapLayerADomainToKey(rawDomain: string, titleHint = ''): LifePortraitDomainKey {
  const combined = `${rawDomain} ${titleHint}`.toLowerCase();
  if (/marriage|relationship|spouse|love|partner|punarphoo|7h/.test(combined)) {
    return 'relationships';
  }
  if (/career|vocation|d10|work|profession|vipareeta|raja/.test(combined)) {
    return 'career';
  }
  if (/wealth|finance|dhana|prosperity|income|2h|11h/.test(combined)) {
    return 'wealth';
  }
  if (/health|mind|mental|vitality|lunar|kemadruma|moon|wellbeing/.test(combined)) {
    return 'wellbeing';
  }
  if (/spiritual|moksha|ketu|rahu|atmakaraka|karmic|evolution|12h|9h/.test(combined)) {
    return 'evolution';
  }
  return 'life';
}

function mapPlanetPrimaryDomains(
  planetName: string,
  house: number,
  ownedHouses: number[]
): LifePortraitDomainKey[] {
  const result = new Set<LifePortraitDomainKey>();
  const hSet = new Set<number>([house, ...ownedHouses]);

  if (hSet.has(1) || planetName === 'Sun') result.add('life');
  if (hSet.has(7) || planetName === 'Venus') result.add('relationships');
  if (hSet.has(10) || hSet.has(6) || planetName === 'Saturn') result.add('career');
  if (hSet.has(2) || hSet.has(11) || planetName === 'Jupiter') result.add('wealth');
  if (hSet.has(1) || hSet.has(4) || hSet.has(6) || planetName === 'Moon') result.add('wellbeing');
  if (hSet.has(9) || hSet.has(12) || hSet.has(8) || planetName === 'Ketu' || planetName === 'Rahu') {
    result.add('evolution');
  }
  if (result.size === 0) result.add('life');
  return Array.from(result);
}

export function sanitizeChartSummary(
  chart: CompiledChartData,
  layerA: NatalTruthDossierLayerA,
  facts: ExtractedVedicChartFacts,
  label = 'Chart Profile'
): LifePortraitScrubbedChartSummary {
  const sunPlacement = facts.planets.find((p) => p.name === 'Sun');
  const moonPlacement = facts.planets.find((p) => p.name === 'Moon');

  const ayanamshaRaw =
    typeof chart.meta?.ayanamsha === 'string' && chart.meta.ayanamsha.trim()
      ? chart.meta.ayanamsha.trim()
      : 'Lahiri (Chitrapaksha)';

  const lagnesh = layerA.lagnesh_profile.lagnesh;
  const ascSign = layerA.lagnesh_profile.ascendant_sign || facts.ascendantSign || 'Vedic';
  const ascNak = facts.ascendantNakshatra
    ? `${facts.ascendantNakshatra}${facts.ascendantPada ? ` Pada ${facts.ascendantPada}` : ''}`
    : 'Verified Nakshatra';
  const moonSign = facts.moonSign || moonPlacement?.sign || 'Verified Sign';
  const moonNak = facts.moonNakshatra
    ? `${facts.moonNakshatra}${moonPlacement?.pada ? ` Pada ${moonPlacement.pada}` : ''}`
    : 'Verified Nakshatra';

  return {
    label,
    traditionalSystem: 'Vedic Sidereal',
    ayanamsha: ayanamshaRaw,
    ascendantSign: ascSign,
    ascendantNakshatra: ascNak,
    ascendantDegreeMaturity: layerA.lagnesh_profile.ascendant_degree_maturity,
    lagnesh,
    moonSign,
    moonNakshatra: moonNak,
    sunSign: facts.sunSign || sunPlacement?.sign || 'Verified Sign',
    currentDashaLabel: facts.currentDashaLabel,
    archetypeLabel: layerA.snapshot_scores.chart_archetype_label,
    birthTimeCaution: layerA.birth_time_sensitivity.caution_note,
    chartSummaryNote: `${ascSign} Rising (${ascNak}) steered by ${lagnesh}, paired with ${moonSign} Moon (${moonNak}).`,
    canonicalEventProbability: null,
    canonicalCompositeScore: null,
    empiricalStatus: 'not_validated',
  };
}

function buildD1D9ContrastDiscoveries(
  layerA: NatalTruthDossierLayerA,
  facts: ExtractedVedicChartFacts
): Array<{
  id: string;
  planet: LifePortraitPlanetAnchor;
  title: string;
  signature: string;
  hook: string;
  supportHint: string;
  constraintHint: string;
  domainKey: LifePortraitDomainKey;
  rankScore: number;
  factRefs: string[];
}> {
  const results: Array<{
    id: string;
    planet: LifePortraitPlanetAnchor;
    title: string;
    signature: string;
    hook: string;
    supportHint: string;
    constraintHint: string;
    domainKey: LifePortraitDomainKey;
    rankScore: number;
    factRefs: string[];
  }> = [];

  const d9Map = new Map(facts.d9Placements.map((p) => [p.planet, p]));
  const d1Map = new Map(facts.planets.map((p) => [p.name, p]));

  const rankDignity = (dignity: string): number => {
    const d = dignity.toLowerCase();
    if (d.includes('exalt')) return 5;
    if (d.includes('own') || d.includes('moola')) return 4;
    if (d.includes('friend')) return 3;
    if (d.includes('neutral')) return 2;
    if (d.includes('enemy')) return 1;
    if (d.includes('debil')) return 0;
    return 2;
  };

  for (const pName of ['Mars', 'Jupiter', 'Venus', 'Saturn', 'Mercury', 'Sun', 'Moon'] as const) {
    const d1 = d1Map.get(pName);
    const d9 = d9Map.get(pName);
    if (!d1 || !d9) continue;

    const d1Dignity = d1.dignity || getDignity(pName, d1.signIndex) || 'Neutral';
    const d9Dignity =
      typeof d9.signIndex === 'number'
        ? getDignity(pName, d9.signIndex) || 'Neutral'
        : 'Neutral';

    const d1Score = rankDignity(d1Dignity);
    const d9Score = rankDignity(d9Dignity);
    const isLagnesh = layerA.lagnesh_profile.lagnesh === pName;

    if (d9Score - d1Score >= 2 || (isLagnesh && d9Score > d1Score)) {
      const refKey = `fact:planet:${pName.toLowerCase()}`;
      const isAk = facts.atmakaraka === pName;
      results.push({
        id: `pattern-d1-d9-${pName.toLowerCase()}`,
        planet: pName,
        title: `${pName}${isAk ? ' (Atmakaraka)' : ''}: Hidden Rise from D1 ${d1Dignity} to D9 ${d9Dignity}`,
        signature: `${pName} in ${d1.sign} ${toOrdinalHouse(d1.house)} (${d1Dignity}) → ${d9.sign} ${toOrdinalHouse(d9.house)} (${d9Dignity}) in Navamsa`,
        hook: `${pName} starts unobtrusively in Rashi (${d1.sign}, ${toOrdinalHouse(d1.house)}) before rising to ${d9Dignity} stature in Navamsa (${d9.sign}) — rewarding persistence over early shortcuts.`,
        supportHint: `Navamsa elevation (${d9Dignity} in ${d9.sign}) matures results significantly in the second half of life and key Dashas.`,
        constraintHint: `Early Rashi expression (${d1Dignity} in ${toOrdinalHouse(d1.house)}) can trigger self-doubt or detours before structural footing forms.`,
        domainKey: isLagnesh ? 'life' : pName === 'Jupiter' ? 'career' : 'evolution',
        rankScore: isLagnesh ? 92 : isAk ? 90 : 82,
        factRefs: [refKey, 'fact:ascendant'],
      });
    } else if (d1Score - d9Score >= 2) {
      const refKey = `fact:planet:${pName.toLowerCase()}`;
      results.push({
        id: `pattern-d1-d9-${pName.toLowerCase()}`,
        planet: pName,
        title: `${pName}: Balancing Visible Rashi Promise with Inner Navamsa Craft`,
        signature: `${pName} in ${d1.sign} ${toOrdinalHouse(d1.house)} (${d1Dignity}) → ${d9.sign} ${toOrdinalHouse(d9.house)} (${d9Dignity}) in Navamsa`,
        hook: `${pName} offers clear visible expression in ${d1.sign} (${toOrdinalHouse(d1.house)}), while Navamsa (${d9.sign}, ${toOrdinalHouse(d9.house)}) asks for deliberate grounding so gains endure.`,
        supportHint: `Strong initial Rashi visibility in the ${toOrdinalHouse(d1.house)} creates accessible entry points.`,
        constraintHint: `Navamsa shift into ${d9.sign} warns against relying purely on surface polish without structural follow-through.`,
        domainKey: pName === 'Venus' ? 'relationships' : 'wealth',
        rankScore: 78,
        factRefs: [refKey],
      });
    }
  }

  return results;
}

const SIGN_NAME_LIST = [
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

function resolveNormalizedSignIndex(raw: Record<string, unknown>): number | null {
  const rawIdx = Number(raw.signIndex ?? raw.sign_index);
  if (Number.isFinite(rawIdx) && rawIdx >= 0 && rawIdx < 12) {
    return Math.floor(rawIdx);
  }
  const signStr = String(raw.sign || '').trim().toLowerCase();
  if (signStr) {
    const found = SIGN_NAME_LIST.findIndex(
      (s) => s.toLowerCase() === signStr || s.slice(0, 3).toLowerCase() === signStr.slice(0, 3)
    );
    if (found >= 0) return found;
  }
  const lon = Number(raw.longitude ?? raw.fullDegree ?? raw.absolute_degree);
  if (Number.isFinite(lon)) {
    return Math.floor((((lon % 360) + 360) % 360) / 30);
  }
  return null;
}

/**
 * Safely normalizes legacy, double-encoded, or partially populated `chart_json`
 * payloads before handing them to `buildNatalTruthDossierLayerA` so missing
 * `longitude`/`degreeInSign` or `null` entries never crash enrichment helpers
 * (e.g. `getEgyptianBoundLord(NaN, NaN)` throwing `table is not iterable`).
 */
export function normalizeChartForBlueprint(rawChart: unknown): CompiledChartData | null {
  let obj: unknown = rawChart;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const rec = obj as Record<string, unknown>;
  const rawPlanets = Array.isArray(rec.planets) ? rec.planets : [];
  const cleanPlanets = rawPlanets
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object' && !Array.isArray(entry)))
    .map((p) => {
      const signIndex = resolveNormalizedSignIndex(p);
      if (signIndex === null) return null;
      const name = (typeof p.name === 'string' ? p.name : String(p.planet || '')).trim();
      if (!name) return null;
      const rawDegInSign = Number(p.degreeInSign ?? p.degree_in_sign ?? p.normDegree);
      const rawLon = Number(p.longitude ?? p.fullDegree ?? p.absolute_degree);
      const degreeInSign = Number.isFinite(rawDegInSign)
        ? ((rawDegInSign % 30) + 30) % 30
        : Number.isFinite(rawLon)
        ? (((rawLon % 360) + 360) % 360) % 30
        : 0;
      const longitude = Number.isFinite(rawLon)
        ? ((rawLon % 360) + 360) % 360
        : signIndex * 30 + degreeInSign;
      const rawHouse = Number(p.house);
      const house =
        Number.isFinite(rawHouse) && rawHouse >= 1 && rawHouse <= 12
          ? Math.floor(rawHouse)
          : 1;
      const sign =
        typeof p.sign === 'string' && p.sign.trim()
          ? p.sign.trim()
          : SIGN_NAME_LIST[signIndex];
      const nakInfo = getNakshatraAndSubs(longitude);
      const dms = typeof p.dms === 'string' && p.dms.trim() ? p.dms : formatDMS(degreeInSign);
      const nakshatra =
        typeof p.nakshatra === 'string' && p.nakshatra.trim() ? p.nakshatra : nakInfo.nakshatra;
      const nakshatraLord =
        typeof p.nakshatraLord === 'string' && p.nakshatraLord.trim()
          ? p.nakshatraLord
          : nakInfo.nakshatraLord;
      const pada =
        typeof p.pada === 'number' && Number.isFinite(p.pada) && p.pada >= 1 && p.pada <= 4
          ? Math.floor(p.pada)
          : nakInfo.pada;
      const subLord =
        typeof p.subLord === 'string' && p.subLord.trim() ? p.subLord : nakInfo.subLord;
      const subSubLord =
        typeof p.subSubLord === 'string' && p.subSubLord.trim() ? p.subSubLord : nakInfo.subSubLord;
      const dignity =
        typeof p.dignity === 'string' && p.dignity.trim() ? p.dignity : getDignity(name, signIndex);
      return {
        ...p,
        name,
        sign,
        signIndex,
        degreeInSign,
        longitude,
        house,
        dms,
        nakshatra,
        nakshatraIndex:
          typeof p.nakshatraIndex === 'number' && Number.isFinite(p.nakshatraIndex)
            ? p.nakshatraIndex
            : nakInfo.nakshatraIndex,
        nakshatraLord,
        pada,
        subLord,
        subSubLord,
        dignity,
        isRetrograde: Boolean(p.isRetrograde),
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  if (cleanPlanets.length === 0) return null;

  const rawVargas =
    rec.vargas && typeof rec.vargas === 'object' && !Array.isArray(rec.vargas)
      ? (rec.vargas as Record<string, unknown>)
      : null;
  const cleanVargas = rawVargas ? { ...rawVargas } : undefined;
  if (cleanVargas) {
    for (const [vk, vv] of Object.entries(cleanVargas)) {
      if (vv && typeof vv === 'object' && !Array.isArray(vv)) {
        const vRec = vv as Record<string, unknown>;
        if (Array.isArray(vRec.placements)) {
          cleanVargas[vk] = {
            ...vRec,
            placements: vRec.placements.filter((pl) => Boolean(pl && typeof pl === 'object')),
          };
        }
      } else {
        delete cleanVargas[vk];
      }
    }
  }

  return {
    ...(rec as unknown as CompiledChartData),
    planets: cleanPlanets as unknown as CompiledChartData['planets'],
    ...(cleanVargas ? { vargas: cleanVargas as unknown as CompiledChartData['vargas'] } : {}),
  };
}

export function buildDiscoveryBlueprint(
  chart: CompiledChartData,
  options?: BuildDiscoveryBlueprintOptions
): LifePortraitDiscoveryBlueprint {
  const safeChart = normalizeChartForBlueprint(chart) ?? chart;
  const layerA = buildNatalTruthDossierLayerA(safeChart);
  const facts = extractVedicChartFacts(safeChart, layerA);
  const label = options?.label || 'Chart Profile';

  const unlockedSet = new Set<LifePortraitDomainKey>(
    options?.unlockedDomains ?? ['life']
  );
  const complimentarySet = new Set<LifePortraitDomainKey>(
    options?.complimentaryDomains ?? ['life']
  );
  const availableArticleIds = options?.availableArticleIds;
  const adminConfig = options?.adminConfig ?? null;
  const sectionOrdering = adminConfig?.sectionOrdering ?? 'prominence';
  const domainOverrides = adminConfig?.domains;

  const resolvedDomainsMeta: LifePortraitDomainMeta[] = LIFE_PORTRAIT_DOMAINS.map((base) => {
    const ov = domainOverrides?.[base.key];
    return {
      ...base,
      editorialTitle: ov?.editorialTitle?.trim() || base.editorialTitle,
      subtitle: ov?.subtitle?.trim() || base.subtitle,
      leadQuestion: ov?.leadQuestion?.trim() || base.leadQuestion,
      illustrationKey: ov?.illustrationKey?.trim() || base.illustrationKey,
      sortOrder: typeof ov?.sortOrder === 'number' ? ov.sortOrder : base.sortOrder,
    };
  })
    .filter((d) => domainOverrides?.[d.key]?.isActive !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const activeTopics = (options?.topics ?? []).filter((t) => t && t.is_active !== false);
  const matchedTopics = activeTopics.filter((topic) =>
    evaluateTopicApplicabilityClauses(topic.applicability_clauses_jsonb, facts)
  );
  const matchedTopicBySlug = new Map(matchedTopics.map((t) => [t.slug, t]));

  const chartSummary = sanitizeChartSummary(chart, layerA, facts, label);

  // 1. Collect Signature Discoveries (Main Dashboard Centrepiece)
  const rawSignatures: Array<{
    score: number;
    item: Omit<LifePortraitSignatureDiscovery, 'prominenceRank'>;
  }> = [];

  const lagnesh = normalizePlanetAnchor(layerA.lagnesh_profile.lagnesh, 'Mars');
  const lagneshFact = facts.planets.find((p) => p.name === lagnesh);
  const lagneshD9 = facts.d9Placements.find((p) => p.planet === lagnesh);
  const lagneshSectionId = `life-foundational-lagnesh-${slugifyId(lagnesh)}`;

  rawSignatures.push({
    score: 98,
    item: {
      id: `sig-lagnesh-${slugifyId(lagnesh)}`,
      title:
        lagneshFact?.house === 12
          ? `Ascendant Lord ${lagnesh} in the 12th House — Strength Forged Behind the Scenes`
          : `${layerA.lagnesh_profile.ascendant_sign} Rising & Lagnesh ${lagnesh}`,
      editorialTitle:
        lagneshFact?.house === 12
          ? `Strength Forged Behind the Scenes`
          : `${layerA.lagnesh_profile.ascendant_sign} Rising & the ${lagnesh} Compass`,
      subtitle: `${layerA.lagnesh_profile.ascendant_sign} Ascendant (${facts.ascendantNakshatra || 'Vedic'}) steered by ${lagnesh}`,
      category: 'core_axis',
      categoryLabel: 'Core Chart Axis',
      domainKey: 'life',
      domainTitle: domainLabel('life'),
      targetSectionId: lagneshSectionId,
      significanceReason:
        lagneshD9 && getDignity(lagnesh, lagneshD9.signIndex) !== lagneshFact?.dignity
          ? `Chart ruler journeys from ${layerA.lagnesh_profile.d1_state} to ${layerA.lagnesh_profile.d9_state} in Navamsa.`
          : `Primary Ascendant ruler anchors vitality, temperament, and self-direction.`,
      astrologicalSignature: `${lagnesh} in ${lagneshFact?.sign ?? ''} ${toOrdinalHouse(lagneshFact?.house)} (D1) → ${layerA.lagnesh_profile.d9_state}`,
      hook:
        lagneshFact?.house === 12
          ? `Your chart ruler operates quietly from the 12th House (${lagneshFact.sign}) before rising to ${layerA.lagnesh_profile.d9_state} — making solitude, cross-border scope, and deep private preparation your hidden engine.`
          : layerA.lagnesh_profile.core_implication,
      supportHint: `${layerA.lagnesh_profile.d9_state} provides deep structural maturity and durability across ${lagnesh} periods.`,
      constraintHint:
        lagneshFact?.house === 12
          ? 'Twelfth-house Lagnesh needs intentional boundaries so energy is not quietly leaked into peripheral obligations.'
          : 'Requires consistent personal pacing matched to Lagnesh condition.',
      planetAnchor: lagnesh,
      illustrationKey: `planet-${lagnesh.toLowerCase()}`,
      factRefs: ['fact:ascendant', `fact:planet:${lagnesh.toLowerCase()}`, 'fact:house_lord:1'],
      isUnlocked: unlockedSet.has('life'),
      isComplimentaryPreview: complimentarySet.has('life'),
    },
  });

  // Top powerhouse planets (Exalted / Vargottama / Anchor)
  for (const ph of layerA.command_hierarchy.top_powerhouse_planets.slice(0, 2)) {
    const pAnchor = normalizePlanetAnchor(ph.planet, 'Moon');
    const pObj = facts.planets.find((p) => p.name === pAnchor);
    const isVarg = facts.vargottamaPlanets.has(pAnchor);
    const targetDomain: LifePortraitDomainKey =
      pAnchor === 'Moon' && pObj?.house === 7
        ? 'life'
        : mapLayerADomainToKey(ph.primary_domains.join(' '), ph.why_dominant);
    const sectionId = `${targetDomain}-foundational-${slugifyId(pAnchor)}`;

    rawSignatures.push({
      score: Math.min(97, ph.composite_health_0_100),
      item: {
        id: `sig-power-${slugifyId(pAnchor)}`,
        title: `${pAnchor}${isVarg ? ' Vargottama' : ''}${pObj?.dignity === 'Exalted' ? ' Exalted' : ''} in ${pObj?.sign ?? ''} (${toOrdinalHouse(pObj?.house)})`,
        editorialTitle: isVarg
          ? `${pAnchor}’s Undivided Footing Across Inner & Outer Worlds`
          : pObj?.dignity === 'Exalted'
          ? `Sovereign Clarity: ${pAnchor} Exalted in ${pObj.sign}`
          : `${pAnchor} as a Quiet Pillar in ${pObj?.sign ?? 'Your Chart'}`,
        subtitle: ph.why_dominant,
        category: 'planetary_strength',
        categoryLabel: 'Anchor Placement',
        domainKey: targetDomain,
        domainTitle: domainLabel(targetDomain),
        targetSectionId: sectionId,
        significanceReason: `Holds identical ${pObj?.sign ?? ''} resonance across Rashi and Navamsa with foundational authority.`,
        astrologicalSignature: `${pAnchor} in ${pObj?.sign ?? ''} ${toOrdinalHouse(pObj?.house)} (${pObj?.nakshatra ?? ''}${pObj?.pada ? ` P${pObj.pada}` : ''})${isVarg ? ' · Vargottama' : ''}`,
        hook: `${pAnchor} sits unwavering in ${pObj?.sign ?? ''} across both outer temperament (D1) and inner architecture (D9), supplying steady emotional intelligence and relational poise.`,
        supportHint: `${ph.why_dominant} provides rare consistency under shifting life demands.`,
        constraintHint:
          pAnchor === 'Moon' && layerA.doshas_and_hidden_risks.some((d) => d.name.toLowerCase().includes('punarphoo'))
            ? 'Receives Saturn’s steady gaze, adding emotional sobriety and high caution before full trust is given.'
            : 'High planetary gravity can heighten expectations placed on this area of life.',
        planetAnchor: pAnchor,
        illustrationKey: `planet-${pAnchor.toLowerCase()}`,
        factRefs: [`fact:planet:${pAnchor.toLowerCase()}`],
        isUnlocked: unlockedSet.has(targetDomain),
        isComplimentaryPreview: complimentarySet.has(targetDomain),
      },
    });
  }

  // Validated classical yogas (Vipareeta Raja Yoga, Kemadruma Bhanga, Neecha Bhanga, etc.)
  for (const yoga of layerA.validated_yogas) {
    const domainKey = mapLayerADomainToKey(yoga.domains.join(' '), yoga.name);
    const matchedPlanet =
      (['Mars', 'Moon', 'Jupiter', 'Venus', 'Saturn', 'Mercury', 'Sun', 'Rahu', 'Ketu'] as const).find(
        (p) => yoga.name.toLowerCase().includes(p.toLowerCase()) || yoga.formula_proof.toLowerCase().includes(p.toLowerCase())
      ) || (yoga.name.toLowerCase().includes('kemadruma') ? 'Moon' : 'Jupiter');

    const sectionId = `${domainKey}-pattern-${slugifyId(yoga.name)}`;
    rawSignatures.push({
      score: Math.min(96, yoga.ysi_score_0_110),
      item: {
        id: `sig-yoga-${slugifyId(yoga.name)}`,
        title: yoga.name,
        editorialTitle: /vipareeta/i.test(yoga.name)
          ? 'Authority Forged Through Quiet Resilience'
          : /kemadruma/i.test(yoga.name)
          ? 'Self-Reliance Sustained by Steady Shelter'
          : /neecha/i.test(yoga.name)
          ? 'Earned Poise Rising From Early Friction'
          : /gajakesari/i.test(yoga.name)
          ? 'Measured Counsel & Generous Perspective'
          : /dhana/i.test(yoga.name)
          ? 'Woven Channels of Compounding Value'
          : yoga.name,
        subtitle: `${yoga.classification} · ${yoga.status} Formation`,
        category: 'yoga',
        categoryLabel: yoga.classification,
        domainKey,
        domainTitle: domainLabel(domainKey),
        targetSectionId: sectionId,
        significanceReason: yoga.formula_proof,
        astrologicalSignature: `${matchedPlanet} · ${yoga.classification} (${yoga.status})`,
        hook: yoga.formula_proof,
        supportHint: yoga.real_world_expression,
        constraintHint:
          yoga.name.toLowerCase().includes('vipareeta')
            ? 'Vipareeta formations rarely hand out effortless windfalls; they reward grit forged through friction or unconventional environments.'
            : yoga.name.toLowerCase().includes('neecha')
            ? 'Earned authority arrives only after working through early hesitation or proving competence step by step.'
            : 'Requires conscious cultivation during its ruling planetary chapters.',
        planetAnchor: matchedPlanet,
        illustrationKey: `yoga-${slugifyId(matchedPlanet)}`,
        factRefs: [`fact:planet:${matchedPlanet.toLowerCase()}`],
        isUnlocked: unlockedSet.has(domainKey),
        isComplimentaryPreview: complimentarySet.has(domainKey),
      },
    });
  }

  // D1 vs D9 Dignity Contrasts & Atmakaraka
  const contrasts = buildD1D9ContrastDiscoveries(layerA, facts);
  for (const c of contrasts) {
    // Avoid duplicating Lagnesh card if already highlighted
    if (c.planet === lagnesh && rawSignatures.some((s) => s.item.id === `sig-lagnesh-${slugifyId(lagnesh)}`)) {
      continue;
    }
    rawSignatures.push({
      score: c.rankScore,
      item: {
        id: `sig-${c.id}`,
        title: c.title,
        editorialTitle: c.title.includes(':')
          ? c.title.split(':').slice(1).join(':').trim()
          : c.title,
        subtitle: 'Rashi vs. Navamsa Structural Contrast',
        category: 'varga_contrast',
        categoryLabel: 'Rashi · Navamsa Shift',
        domainKey: c.domainKey,
        domainTitle: domainLabel(c.domainKey),
        targetSectionId: `${c.domainKey}-${c.id}`,
        significanceReason: 'Sharp divergence between early D1 visibility and enduring D9 divisional strength.',
        astrologicalSignature: c.signature,
        hook: c.hook,
        supportHint: c.supportHint,
        constraintHint: c.constraintHint,
        planetAnchor: c.planet,
        illustrationKey: `varga-${c.planet.toLowerCase()}`,
        factRefs: c.factRefs,
        isUnlocked: unlockedSet.has(c.domainKey),
        isComplimentaryPreview: complimentarySet.has(c.domainKey),
      },
    });
  }

  // Vulnerable / Chalit / Nodal & Mitigated Dosha patterns
  for (const vuln of layerA.command_hierarchy.vulnerable_or_afflicted_planets.slice(0, 2)) {
    const pAnchor = normalizePlanetAnchor(vuln.planet, 'Venus');
    const pObj = facts.planets.find((p) => p.name === pAnchor);
    const domainKey: LifePortraitDomainKey =
      pAnchor === 'Venus'
        ? 'relationships'
        : pAnchor === 'Rahu' || pAnchor === 'Ketu'
        ? 'evolution'
        : 'wellbeing';
    rawSignatures.push({
      score: 79,
      item: {
        id: `sig-vuln-${slugifyId(pAnchor)}`,
        title:
          pAnchor === 'Venus' && facts.combustPlanets.has(pAnchor) && pObj
            ? `Combust Venus in ${pObj.sign} & Bhava Chalit Shift`
            : `${pAnchor} in ${toOrdinalHouse(pObj?.house)} (${pObj?.sign ?? ''}) — Karmic Calibration`,
        editorialTitle:
          pAnchor === 'Venus' && facts.combustPlanets.has(pAnchor)
            ? 'Refining Heartfelt Expression Beneath Solar Intensity'
            : `Calibrating ${pAnchor}’s Expression Through Discernment`,
        subtitle: vuln.primary_vulnerability,
        category: pAnchor === 'Rahu' || pAnchor === 'Ketu' ? 'karmic_knot' : 'house_architecture',
        categoryLabel: 'Karmic Pattern & Mitigation',
        domainKey,
        domainTitle: domainLabel(domainKey),
        targetSectionId: `${domainKey}-pattern-${slugifyId(pAnchor)}`,
        significanceReason: vuln.primary_vulnerability,
        astrologicalSignature: `${pAnchor} in ${pObj?.sign ?? ''} ${toOrdinalHouse(pObj?.house)} (Chalit ${toOrdinalHouse(pObj?.chalitHouse ?? pObj?.house)})`,
        hook: `${pAnchor} carries subtle friction (${vuln.primary_vulnerability}), reshaping direct outward expression into deeper inner discrimination.`,
        supportHint: vuln.offset_or_protection,
        constraintHint: vuln.primary_vulnerability,
        planetAnchor: pAnchor,
        illustrationKey: `planet-${pAnchor.toLowerCase()}`,
        factRefs: [`fact:planet:${pAnchor.toLowerCase()}`],
        isUnlocked: unlockedSet.has(domainKey),
        isComplimentaryPreview: complimentarySet.has(domainKey),
      },
    });
  }

  for (const dosha of layerA.doshas_and_hidden_risks) {
    if (dosha.name.toLowerCase().includes('kemadruma')) continue; // Already featured in Yoga list cleanly
    const domainKey = mapLayerADomainToKey(dosha.domains.join(' '), dosha.name);
    const anchor: LifePortraitPlanetAnchor = dosha.name.toLowerCase().includes('moon') || dosha.name.toLowerCase().includes('punarphoo')
      ? 'Saturn'
      : 'Mars';
    rawSignatures.push({
      score: 76,
      item: {
        id: `sig-dosha-${slugifyId(dosha.name)}`,
        title: dosha.name,
        editorialTitle: /punarphoo/i.test(dosha.name)
          ? 'Measured Devotion That Deepens With Patience'
          : /kartari/i.test(dosha.name)
          ? 'Focused Precision Amid Competing Expectations'
          : `Navigating ${dosha.name} With Deliberate Care`,
        subtitle: dosha.offset_present,
        category: 'karmic_knot',
        categoryLabel: 'Mitigated Friction Pattern',
        domainKey,
        domainTitle: domainLabel(domainKey),
        targetSectionId: `${domainKey}-pattern-${slugifyId(dosha.name)}`,
        significanceReason: dosha.d1_trigger,
        astrologicalSignature: `${dosha.d1_trigger} (${dosha.d9_status})`,
        hook: dosha.d1_trigger,
        supportHint: dosha.offset_present,
        constraintHint: `Invites patience around pacing rather than rushing emotional decisions.`,
        planetAnchor: anchor,
        illustrationKey: `dosha-${anchor.toLowerCase()}`,
        factRefs: [`fact:planet:${anchor.toLowerCase()}`, 'fact:planet:moon'],
        isUnlocked: unlockedSet.has(domainKey),
        isComplimentaryPreview: complimentarySet.has(domainKey),
      },
    });
  }

  // Inject high-priority matched Admin Catalog topics into Signature Discoveries (or boost existing)
  for (const topic of matchedTopics) {
    const existingSig = rawSignatures.find((s) => s.item.targetSectionId === topic.slug);
    if (existingSig) {
      existingSig.score += Math.round((topic.priority_weight - 50) * 0.25);
      if (topic.illustration_key) existingSig.item.illustrationKey = topic.illustration_key;
      continue;
    }
    if (topic.priority_weight >= 85) {
      const pAnchor = normalizePlanetAnchor(
        topic.title,
        LIFE_PORTRAIT_DOMAINS.find((d) => d.key === topic.domain_key)?.planetAnchor ?? 'Sun'
      );
      rawSignatures.push({
        score: Math.min(99, Math.max(75, topic.priority_weight)),
        item: {
          id: `sig-topic-${slugifyId(topic.slug)}`,
          title: topic.title,
          subtitle: `${domainLabel(topic.domain_key, domainOverrides)} · Curated Placement`,
          category: topic.category === 'foundational' ? 'planetary_strength' : 'house_architecture',
          categoryLabel: 'Curated Chart Discovery',
          domainKey: topic.domain_key,
          domainTitle: domainLabel(topic.domain_key, domainOverrides),
          targetSectionId: topic.slug,
          significanceReason: topic.short_hook,
          astrologicalSignature: `${pAnchor} · Matched Chart Predicate`,
          hook: topic.short_hook,
          supportHint: 'Confirmed directly against your deterministic chart placements.',
          constraintHint: 'Read alongside full Lagnesh and Navamsa context inside the chapter.',
          planetAnchor: pAnchor,
          illustrationKey: topic.illustration_key || `planet-${pAnchor.toLowerCase()}`,
          factRefs: ['fact:ascendant'],
          isUnlocked: unlockedSet.has(topic.domain_key),
          isComplimentaryPreview: complimentarySet.has(topic.domain_key),
        },
      });
    }
  }

  rawSignatures.sort((a, b) => b.score - a.score);
  const seenSigIds = new Set<string>();
  const signatureDiscoveries: LifePortraitSignatureDiscovery[] = [];
  for (const entry of rawSignatures) {
    if (seenSigIds.has(entry.item.id)) continue;
    seenSigIds.add(entry.item.id);
    signatureDiscoveries.push({
      ...entry.item,
      domainTitle: domainLabel(entry.item.domainKey, domainOverrides),
      prominenceRank: signatureDiscoveries.length + 1,
    });
  }

  // 2. Build All Active Domain Discovery Blueprints (zero fixed article-count cap)
  const domains: LifePortraitDomainBlueprint[] = resolvedDomainsMeta.map((meta) => {
    const isUnlocked = unlockedSet.has(meta.key);
    const isComplimentary = complimentarySet.has(meta.key);
    const overviewId = `${meta.key}-overview`;

    const overviewCard: LifePortraitCardSummary = {
      id: overviewId,
      domainKey: meta.key,
      sectionKind: 'overview',
      title: `Integrated Reading: ${meta.editorialTitle}`,
      subtitle: meta.leadQuestion,
      prominenceRank: 1,
      kickerLabel: `Chapter ${meta.chapterRoman} · Domain Synthesis`,
      astrologicalSignature: `${meta.housesFocused.map((h) => toOrdinalHouse(h)).join(' · ')} & Key Karakas`,
      summaryHook: meta.subtitle,
      planetAnchor: meta.planetAnchor,
      illustrationKey: meta.illustrationKey,
      isUnlocked,
      hasArticle: availableArticleIds ? availableArticleIds.has(overviewId) : isUnlocked,
      readMinutesEstimate: 7,
      factRefs: meta.housesFocused.map((h) => `fact:house_lord:${h}`),
    };

    const foundationalCards: LifePortraitCardSummary[] = [];
    const patternCards: LifePortraitCardSummary[] = [];
    const seenCardIds = new Set<string>([overviewId]);

    const pushCard = (
      targetArr: LifePortraitCardSummary[],
      card: Omit<LifePortraitCardSummary, 'hasArticle' | 'prominenceRank'>
    ) => {
      if (seenCardIds.has(card.id)) return;
      seenCardIds.add(card.id);
      targetArr.push({
        ...card,
        prominenceRank: targetArr.length + 1,
        hasArticle: availableArticleIds ? availableArticleIds.has(card.id) : isUnlocked,
      });
    };

    // Add Lagnesh in Life domain first
    if (meta.key === 'life' && lagneshFact) {
      pushCard(foundationalCards, {
        id: lagneshSectionId,
        domainKey: 'life',
        sectionKind: 'foundational',
        title: `${layerA.lagnesh_profile.ascendant_sign} Lagna & Lagnesh ${lagnesh} in ${toOrdinalHouse(lagneshFact.house)}`,
        subtitle: `Navamsa ${layerA.lagnesh_profile.d9_state}`,
        kickerLabel: 'Foundational Axis',
        astrologicalSignature: `Ascendant ${layerA.lagnesh_profile.ascendant_sign} (${facts.ascendantNakshatra || ''}) · ${lagnesh} in ${lagneshFact.sign} ${toOrdinalHouse(lagneshFact.house)}`,
        summaryHook:
          lagneshFact.house === 12
            ? `Your Ascendant ruler sits in the 12th House (${lagneshFact.sign}) before rising to ${layerA.lagnesh_profile.d9_state} — shaping a quietly sovereign temperament.`
            : layerA.lagnesh_profile.core_implication,
        planetAnchor: lagnesh,
        illustrationKey: `planet-${lagnesh.toLowerCase()}`,
        isUnlocked,
        readMinutesEstimate: 6,
        factRefs: ['fact:ascendant', `fact:planet:${lagnesh.toLowerCase()}`, 'fact:house_lord:1'],
      });
    }

    // Foundational planetary placements mapped dynamically to each domain
    for (const p of facts.planets) {
      if (p.name === 'Ascendant') continue;
      if (meta.key === 'life' && p.name === lagnesh) continue;
      const pAnchor = normalizePlanetAnchor(p.name, meta.planetAnchor);
      const owned = facts.houseLordPlacements
        .filter((hl) => hl.lordPlanet === p.name)
        .map((hl) => hl.lordOfHouse);
      const mappedDomains = mapPlanetPrimaryDomains(p.name, p.house, owned);
      const isPowerAnchorInLife =
        meta.key === 'life' &&
        layerA.command_hierarchy.top_powerhouse_planets.some((ph) => ph.planet === p.name);
      if (!mappedDomains.includes(meta.key) && !isPowerAnchorInLife) continue;

      const cardId = `${meta.key}-foundational-${slugifyId(p.name)}`;
      const isVarg = facts.vargottamaPlanets.has(p.name);
      const isNb = facts.neechaBhangaPlanets.has(p.name);
      const d9p = facts.d9Placements.find((d) => d.planet === p.name);
      const d9Dig =
        d9p && typeof d9p.signIndex === 'number'
          ? getDignity(p.name, d9p.signIndex)
          : '';

      const isComb = facts.combustPlanets.has(p.name);
      pushCard(foundationalCards, {
        id: cardId,
        domainKey: meta.key,
        sectionKind: 'foundational',
        title: `${p.name} in ${p.sign} (${toOrdinalHouse(p.house)})${isVarg ? ' — Vargottama' : ''}${isComb ? ' · Combust' : ''}${isNb ? ' · Neecha Bhanga' : ''}`,
        subtitle: `${p.nakshatra || 'Nakshatra'}${p.pada ? ` Pada ${p.pada}` : ''} · Lords of ${owned.length ? owned.map((h) => toOrdinalHouse(h)).join(', ') : 'Nodal Axis'}`,
        kickerLabel: 'Foundational Placement',
        astrologicalSignature: `D1 ${p.sign} ${toOrdinalHouse(p.house)} (${p.dignity || 'Neutral'})${d9p ? ` → D9 ${d9p.sign} ${toOrdinalHouse(d9p.house)}${d9Dig ? ` (${d9Dig})` : ''}` : ''}`,
        summaryHook: `${p.name} channels ${owned.length ? `the ${owned.map((h) => toOrdinalNum(h)).join(' & ')} Houses` : `the ${toOrdinalHouse(p.house)}`} through ${p.sign} (${p.nakshatra || 'verified Nakshatra'}), bringing ${p.dignity || 'balanced'} focus to ${meta.navLabel.toLowerCase()}.`,
        planetAnchor: pAnchor,
        illustrationKey: `planet-${pAnchor.toLowerCase()}`,
        isUnlocked,
        readMinutesEstimate: 5,
        factRefs: [`fact:planet:${p.name.toLowerCase()}`, ...owned.map((h) => `fact:house_lord:${h}`)],
      });
    }

    // Domain Yogas, Doshas, and Cross-Varga / Chalit Patterns
    for (const sig of signatureDiscoveries) {
      if (sig.domainKey !== meta.key) continue;
      if (sig.targetSectionId === lagneshSectionId) continue;
      if (foundationalCards.some((c) => c.id === sig.targetSectionId)) continue;

      const targetBucket =
        sig.category === 'planetary_strength' ? foundationalCards : patternCards;
      pushCard(targetBucket, {
        id: sig.targetSectionId,
        domainKey: meta.key,
        sectionKind: sig.category === 'planetary_strength' ? 'foundational' : 'pattern',
        title: sig.title,
        subtitle: sig.subtitle,
        kickerLabel: sig.categoryLabel,
        astrologicalSignature: sig.astrologicalSignature,
        summaryHook: sig.hook,
        planetAnchor: sig.planetAnchor,
        illustrationKey: sig.illustrationKey,
        isUnlocked,
        readMinutesEstimate: 5,
        factRefs: sig.factRefs,
      });
    }

    // Core Lagna Axis & Bhava-Chalit structural patterns for Life domain
    if (meta.key === 'life') {
      if (layerA.unresolved_contradictions.length > 0) {
        const chalitNote = layerA.unresolved_contradictions[0];
        const isH2ToH1 = /H2\b.*H1\b|2nd.*1st/i.test(chalitNote);
        pushCard(patternCards, {
          id: 'life-pattern-bhava-chalit-projection',
          domainKey: 'life',
          sectionKind: 'pattern',
          title: isH2ToH1
            ? 'Bhava Chalit Cusp Shift: Where Inner Voice Moves Front and Centre'
            : 'Bhava Chalit Cusp Shift: Where Rashi Promise Meets Cuspal Reality',
          subtitle: layerA.command_hierarchy.dispositor_backbone.final_dispositor_or_loop,
          kickerLabel: 'Chalit & Dispositor Dynamics',
          astrologicalSignature: chalitNote,
          summaryHook: isH2ToH1
            ? 'Placidus Bhava Chalit re-anchors key 2nd-house placements closer to the 1st-house identity, turning private values into immediate personal presence.'
            : `${chalitNote} — highlighting where whole-sign house placement shifts in cuspal Bhava-Chalit expression.`,
          planetAnchor: /Rahu/i.test(chalitNote) ? 'Rahu' : /Ketu/i.test(chalitNote) ? 'Ketu' : 'Sun',
          illustrationKey: 'domain-life',
          isUnlocked,
          readMinutesEstimate: 5,
          factRefs: isH2ToH1
            ? ['fact:ascendant', 'fact:planet:sun', 'fact:planet:venus']
            : ['fact:ascendant', 'fact:planet:rahu'],
        });
      }
      if ((layerA.aspects_matrix?.mutual_aspects?.length ?? 0) > 0) {
        const pair = layerA.aspects_matrix!.mutual_aspects[0];
        const pA = facts.planets.find((p) => p.name === pair.planets[0]);
        const pB = facts.planets.find((p) => p.name === pair.planets[1]);
        const hA = pA?.house ?? 1;
        const hB = pB?.house ?? 7;
        const [lowH, highH] = hA <= hB ? [hA, hB] : [hB, hA];
        const isLagnaAxis = lowH === 1 && highH === 7;
        const primaryAnchor = isLagnaAxis
          ? 'Moon'
          : normalizePlanetAnchor(pair.planets[0], 'Sun');
        pushCard(patternCards, {
          id: 'life-pattern-1st-7th-axis-dialogue',
          domainKey: 'life',
          sectionKind: 'pattern',
          title: isLagnaAxis
            ? 'The 1st–7th House Mirror: Depth Meets Emotional Steadiness'
            : `The ${toOrdinalNum(lowH)}–${toOrdinalNum(highH)} House Mutual Axis: ${pair.planets.join(' & ')} Counterbalance`,
          subtitle: isLagnaAxis
            ? 'Mutual planetary gaze across Lagna and Descendant'
            : `Mutual planetary gaze between the ${toOrdinalHouse(lowH)} and ${toOrdinalHouse(highH)}`,
          kickerLabel: isLagnaAxis ? 'Relational Axis' : 'Planetary Polarity',
          astrologicalSignature: isLagnaAxis
            ? `${pair.planets.join(' ↔ ')} mutual aspect across Ascendant & Descendant`
            : `${pair.planets.join(' ↔ ')} mutual aspect across the ${toOrdinalNum(lowH)} & ${toOrdinalNum(highH)} Houses`,
          summaryHook: isLagnaAxis
            ? 'A direct axis across the 1st and 7th Houses pairs analytical self-control with serene, grounded warmth — making key conversations and partnerships mirrors of personal integration.'
            : `A direct axis across the ${toOrdinalNum(lowH)} and ${toOrdinalNum(highH)} Houses pairs ${pair.planets[0]} (${pA?.sign ?? 'D1'}) with ${pair.planets[1]} (${pB?.sign ?? 'D1'}), balancing personal discipline with collective ambition.`,
          planetAnchor: primaryAnchor,
          illustrationKey: isLagnaAxis
            ? 'planet-moon'
            : `planet-${primaryAnchor.toLowerCase()}`,
          isUnlocked,
          readMinutesEstimate: 6,
          factRefs: isLagnaAxis
            ? ['fact:ascendant', 'fact:planet:moon', 'fact:planet:saturn', 'fact:planet:mercury']
            : [
                'fact:ascendant',
                `fact:planet:${pair.planets[0].toLowerCase()}`,
                `fact:planet:${pair.planets[1].toLowerCase()}`,
              ],
        });
      }
    }

    // Include Bhava Chalit / Contradiction pattern cards where relevant
    if (meta.key === 'wealth' && layerA.domain_pre_audits.wealth.leakage_flags.length > 0) {
      pushCard(patternCards, {
        id: 'wealth-pattern-chalit-combust-discipline',
        domainKey: 'wealth',
        sectionKind: 'pattern',
        title: 'Second-House Accumulation & Chalit Boundary Discipline',
        subtitle: layerA.domain_pre_audits.wealth.d2_hora_and_al_note,
        kickerLabel: 'Resource Architecture',
        astrologicalSignature: layerA.domain_pre_audits.wealth.indu_shri_lagna_note,
        summaryHook: layerA.domain_pre_audits.wealth.structural_verdict,
        planetAnchor: 'Jupiter',
        illustrationKey: 'domain-wealth',
        isUnlocked,
        readMinutesEstimate: 5,
        factRefs: ['fact:house_lord:2', 'fact:house_lord:11'],
      });
    }

    // Include Nodal / Atmakaraka pattern card for Evolution
    if (meta.key === 'evolution' && facts.atmakaraka) {
      const ak = facts.atmakaraka;
      const akRow = facts.karakaPlacements.find((k) => k.code === 'AK');
      pushCard(patternCards, {
        id: `evolution-pattern-atmakaraka-${slugifyId(ak)}`,
        domainKey: 'evolution',
        sectionKind: 'pattern',
        title: `Atmakaraka ${ak} & Karakamsha ${akRow?.karakamshaSign || ''}: The Soul Curriculum`,
        subtitle: 'Jaimini Soul Significator across D1 & D9',
        kickerLabel: 'Jaimini Soul Axis',
        astrologicalSignature: `AK ${ak} in ${akRow?.d1Sign || ''} ${toOrdinalHouse(akRow?.d1House)} → D9 ${akRow?.d9Sign || ''} (Karakamsha)`,
        summaryHook: `With ${ak} serving as your Atmakaraka, long-term growth matures through turning early questions of worth into grounded wisdom.`,
        planetAnchor: normalizePlanetAnchor(ak, 'Jupiter'),
        illustrationKey: 'domain-evolution',
        isUnlocked,
        readMinutesEstimate: 6,
        factRefs: [`fact:planet:${ak.toLowerCase()}`, 'fact:ascendant'],
      });
    }

    // Inject matched admin-governed topics for this domain (or apply overrides to existing cards)
    for (const topic of matchedTopics) {
      if (topic.domain_key !== meta.key) continue;
      const existingCard =
        (overviewCard.id === topic.slug ? overviewCard : null) ||
        foundationalCards.find((c) => c.id === topic.slug) ||
        patternCards.find((c) => c.id === topic.slug);

      if (existingCard) {
        if (topic.title) existingCard.title = topic.title;
        if (topic.short_hook) existingCard.summaryHook = topic.short_hook;
        if (topic.illustration_key) existingCard.illustrationKey = topic.illustration_key;
        continue;
      }

      if (topic.category === 'overview') continue;
      const pAnchor = normalizePlanetAnchor(topic.title, meta.planetAnchor);
      const bucket = topic.category === 'foundational' ? foundationalCards : patternCards;
      pushCard(bucket, {
        id: topic.slug,
        domainKey: meta.key,
        sectionKind: topic.category,
        title: topic.title,
        subtitle: `${meta.navLabel} · Chart Discovery`,
        kickerLabel:
          topic.category === 'foundational' ? 'Foundational Placement' : 'Chart Pattern',
        astrologicalSignature: `${pAnchor} · Matched Chart Pattern`,
        summaryHook: topic.short_hook,
        planetAnchor: pAnchor,
        illustrationKey: topic.illustration_key || meta.illustrationKey,
        isUnlocked,
        readMinutesEstimate: 5,
        factRefs: ['fact:ascendant'],
      });
    }

    // Apply Admin sectionOrdering & priority weights
    const sigScoreMap = new Map(
      signatureDiscoveries.map((s) => [s.targetSectionId, Math.max(1, 100 - s.prominenceRank)])
    );
    const scoreForCard = (card: LifePortraitCardSummary): number => {
      const topicWeight = matchedTopicBySlug.get(card.id)?.priority_weight;
      const sigBonus = sigScoreMap.get(card.id) ?? 40;
      return typeof topicWeight === 'number' ? Math.max(sigBonus, topicWeight) : sigBonus;
    };

    if (sectionOrdering === 'prominence') {
      foundationalCards.sort((a, b) => scoreForCard(b) - scoreForCard(a));
      patternCards.sort((a, b) => scoreForCard(b) - scoreForCard(a));
    } else {
      foundationalCards.sort((a, b) => {
        if (a.id === lagneshSectionId) return -1;
        if (b.id === lagneshSectionId) return 1;
        return (
          (CLASSICAL_PLANET_RANK[a.planetAnchor] ?? 99) -
          (CLASSICAL_PLANET_RANK[b.planetAnchor] ?? 99)
        );
      });
      patternCards.sort((a, b) => {
        const oa = matchedTopicBySlug.get(a.id)?.sort_order ?? 500;
        const ob = matchedTopicBySlug.get(b.id)?.sort_order ?? 500;
        return oa - ob;
      });
    }

    foundationalCards.forEach((c, idx) => {
      c.prominenceRank = idx + 1;
    });
    patternCards.forEach((c, idx) => {
      c.prominenceRank = idx + 1;
    });

    const totalCount = 1 + foundationalCards.length + patternCards.length;

    return {
      meta,
      isUnlocked,
      isComplimentary,
      unlockStateLabel: isComplimentary
        ? 'Complimentary Edition'
        : isUnlocked
        ? 'Unlocked Showcase'
        : 'Discoveries Mapped · Unlock Full Essays',
      overviewCard,
      foundationalCards,
      patternCards,
      discoveryCount: totalCount,
      editorialNote: `${totalCount} chart-verified ${totalCount === 1 ? 'section' : 'sections'} mapped directly from this birth chart.`,
    };
  });

  // Reference formula laws count safely in case callers want to confirm cartridge availability
  void FORMULA_CARTRIDGES_SEED;

  return {
    chartSummary,
    signatureDiscoveries,
    domains,
    factIndex: layerA.fact_index,
  };
}
