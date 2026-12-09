import type {
  KnowledgeCollectionScope,
  KnowledgeDiscoveryLens,
  KnowledgeLibraryCategory,
  KnowledgeLibraryRecord,
  KnowledgeLifeArea,
  KnowledgeMatchSpec,
  KnowledgeMatchTier,
  KnowledgePublicationMode,
  KnowledgePublicationStatus,
  KnowledgeSeekerCategoryTab,
  KnowledgeSeekerLibrarySection,
  KnowledgeSeekerProfileSummary,
  KnowledgeSeekerTopicCard,
  KnowledgeSeekerTopicChip,
  KnowledgeSeekerVideoCard,
  KnowledgeTopicCardGroupKey,
  KnowledgeVideoTimestamp,
} from '../../lib/knowledgeTypes';
import {
  KNOWLEDGE_LIFE_AREAS,
  KNOWLEDGE_LIFE_AREA_LABELS,
  resolveSupportingFoundationSlugs,
} from '../../lib/knowledgeTypes';
import {
  compileBirthChartLocalDeterministicFallback,
  hasMinimalBirthCoordinates,
  type CompiledChartData,
} from './chartCompiler';
import { SIGN_LORDS, SIGNS } from './jyotishMath';

export interface LightweightProfileRow {
  id: string;
  user_id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean | null;
  is_activated?: boolean | null;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_state?: string | null;
  birth_country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone_offset?: number | null;
  chart_json?: CompiledChartData | null;
}

export interface EligibleVideoRow {
  id: string;
  youtube_video_id: string;
  title: string;
  thumbnail_url: string;
  duration_sec: number | null;
  channel_id: string | null;
  channel_title: string | null;
  published_at: string | null;
  publication_status: KnowledgePublicationStatus;
  classification_status: string;
  classification_evidence_json: Record<string, unknown>;
  editorial_manual_lock: boolean;
  created_at: string;
  updated_at: string;
}

export interface EligibleVideoLibraryLinkRow {
  video_id: string;
  library_id: string;
  teaching_scope: string;
  assignment_source: string;
  is_locked_by_editor: boolean;
  editorial_rank: number;
  is_recommended_start: boolean;
  timestamps_json: KnowledgeVideoTimestamp[];
}

export interface MatchedLibraryResult {
  library: KnowledgeLibraryRecord;
  tier: KnowledgeMatchTier;
  relevanceScore: number;
  chartFactLabel: string | null;
  myChartCategories: VedicBrowseCategoryKey[];
}

export type VedicBrowseCategoryKey =
  | 'all'
  | 'ascendant'
  | 'planets'
  | 'houses'
  | 'lordships'
  | 'nakshatras'
  | 'yogas'
  | 'divisional'
  | 'dashas'
  | 'learn';

export const VEDIC_BROWSE_CATEGORIES: ReadonlyArray<{
  key: VedicBrowseCategoryKey;
  label: string;
}> = [
  { key: 'all', label: 'All' },
  { key: 'ascendant', label: 'Ascendant' },
  { key: 'planets', label: 'Planets' },
  { key: 'houses', label: 'Houses' },
  { key: 'lordships', label: 'Lordships' },
  { key: 'nakshatras', label: 'Nakshatras' },
  { key: 'yogas', label: 'Yogas' },
  { key: 'divisional', label: 'Divisional Charts' },
  { key: 'dashas', label: 'Dashas' },
  { key: 'learn', label: 'Foundations' },
] as const;

export function normalizeCollectionScope(
  lib: Pick<KnowledgeLibraryRecord, 'collection_scope'> | null | undefined
): KnowledgeCollectionScope {
  return lib?.collection_scope === 'astrology' ? 'astrology' : 'placement';
}

export function slugifyThemeGroupKey(themeGroup: string | null | undefined): string {
  const clean = String(themeGroup || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'general-astrology';
}

export function resolveTopicCardGroup(lib: KnowledgeLibraryRecord): {
  categoryKey: KnowledgeTopicCardGroupKey;
  categoryLabel: string;
} {
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  switch (lib.category) {
    case 'ascendant_lord':
    case 'ascendant_conditional':
      return { categoryKey: 'ascendant', categoryLabel: 'Ascendant & Lord' };
    case 'house_lordship':
      return { categoryKey: 'lordships', categoryLabel: 'House Lordships' };
    case 'planet_house':
    case 'planet_sign':
    case 'planetary_condition':
      return { categoryKey: 'planets', categoryLabel: 'Planetary Placement' };
    case 'sign_house':
      return { categoryKey: 'houses', categoryLabel: 'Houses & Signs' };
    case 'planetary_relationship':
      return spec.kind === 'conjunction'
        ? { categoryKey: 'yogas', categoryLabel: 'Yogas & Doshas' }
        : { categoryKey: 'planets', categoryLabel: 'Planetary Dynamics' };
    case 'nakshatra':
    case 'nakshatra_pada':
    case 'planet_nakshatra':
      return { categoryKey: 'nakshatras', categoryLabel: 'Nakshatras' };
    case 'yoga_dosha':
      return { categoryKey: 'yogas', categoryLabel: 'Yogas & Doshas' };
    case 'dasha_timing':
    case 'transit_principles':
      return { categoryKey: 'dashas', categoryLabel: 'Dashas & Timing' };
    case 'divisional':
      return { categoryKey: 'divisional', categoryLabel: 'Divisional Charts' };
    case 'foundations':
      if (spec.kind === 'ascendant') {
        return { categoryKey: 'ascendant', categoryLabel: 'Ascendant & Lord' };
      }
      if (spec.kind === 'house') {
        return { categoryKey: 'houses', categoryLabel: 'Houses & Signs' };
      }
      if (spec.kind === 'planet') {
        return { categoryKey: 'planets', categoryLabel: 'Planets' };
      }
      return { categoryKey: 'foundations', categoryLabel: 'Foundations' };
    default:
      return { categoryKey: 'foundations', categoryLabel: 'Foundations' };
  }
}

export interface ExtractedVedicChartFacts {
  ascendantSign: string | null;
  ascendantSignIndex: number | null;
  ascendantLord: string | null;
  ascendantLordHouse: number | null;
  moonSign: string | null;
  moonNakshatra: string | null;
  planets: Array<{
    name: string;
    sign: string;
    signIndex: number;
    house: number;
    nakshatra: string;
    pada: number;
    dignity: string;
    isRetrograde: boolean;
  }>;
  houseSigns: Map<number, string>; // 1..12 -> Sign
  houseLordPlacements: Array<{
    lordOfHouse: number;
    lordPlanet: string;
    inHouse: number;
  }>;
  conjunctions: Set<string>; // sorted `PlanetA|PlanetB`
  retrogradePlanets: Set<string>;
  combustPlanets: Set<string>;
  vargottamaPlanets: Set<string>;
  exaltedPlanets: Set<string>;
  debilitatedPlanets: Set<string>;
  ownSignPlanets: Set<string>;
  detectedYogaKeys: Set<string>;
  detectedYogaTitles: Map<string, string>;
  d9Placements: Array<{ planet: string; house: number; sign: string }>;
  d10Placements: Array<{ planet: string; house: number; sign: string }>;
  currentMahadasha: string | null;
  currentAntardasha: string | null;
  currentDashaLabel: string | null;
}

const HOUSE_ORDINALS = [
  '1st', '2nd', '3rd', '4th', '5th', '6th',
  '7th', '8th', '9th', '10th', '11th', '12th',
] as const;

function norm(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function slugifyYogaKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function matchYogaKeyFromItemName(rawName: string): string[] {
  const s = slugifyYogaKey(rawName);
  const keys: string[] = [s];
  if (s.includes('gajakesari')) keys.push('gajakesari-yoga');
  if (s.includes('neecha-bhanga') || s.includes('neechabhanga')) keys.push('neecha-bhanga-raja-yoga');
  if (s.includes('vipreet') || s.includes('viparita')) keys.push('vipreet-raja-yoga');
  if (s.includes('budhaditya')) keys.push('budhaditya-yoga');
  if (s.includes('ruchaka')) keys.push('ruchaka-yoga');
  if (s.includes('bhadra')) keys.push('bhadra-yoga');
  if (s.includes('hamsa')) keys.push('hamsa-yoga');
  if (s.includes('malavya')) keys.push('malavya-yoga');
  if (s.includes('sasa') || s.includes('shasha')) keys.push('sasa-yoga');
  if (s.includes('dhana')) keys.push('dhana-yoga');
  if (s.includes('raja-yoga') || s === 'raja') keys.push('raja-yoga');
  if (s.includes('chandra-mangal')) keys.push('chandra-mangala-yoga');
  if (s.includes('kemadruma')) keys.push('kemadruma-yoga');
  if (s.includes('manglik') || s.includes('kuja') || s.includes('mangal-dosha')) keys.push('manglik-dosha');
  if (s.includes('kaal-sarp') || s.includes('kalsarpa')) keys.push('kaal-sarp-dosha');
  if (s.includes('shrapit')) keys.push('shrapit-yoga');
  if (s.includes('grahan')) keys.push('grahan-yoga');
  if (s.includes('pitru')) keys.push('pitru-dosha');
  if (s.includes('kartari')) keys.push('kartari-yoga');
  if (s.includes('adhi')) keys.push('adhi-yoga');
  return keys;
}

export function allowedPublicationStatusesForMode(
  mode: KnowledgePublicationMode
): KnowledgePublicationStatus[] {
  return mode === 'curated' ? ['approved'] : ['classified', 'approved'];
}

/**
 * Safely resolves CompiledChartData directly from saved `profiles.chart_json`
 * OR deterministic coordinate fallback — strictly independent of `profile_analytical_snapshots`.
 */
export function resolveProfileCompiledChart(
  profile: LightweightProfileRow | null
): CompiledChartData | null {
  if (!profile) return null;
  if (
    profile.chart_json &&
    typeof profile.chart_json === 'object' &&
    Array.isArray(profile.chart_json.planets) &&
    profile.chart_json.planets.length > 0
  ) {
    return profile.chart_json;
  }

  if (
    hasMinimalBirthCoordinates({
      birthDate: profile.birth_date,
      latitude: profile.latitude,
      longitude: profile.longitude,
    })
  ) {
    try {
      const compiled = compileBirthChartLocalDeterministicFallback({
        name: profile.name || 'Chart',
        birthDate: String(profile.birth_date),
        birthTime: String(profile.birth_time || '12:00:00'),
        birthCity: String(profile.birth_city || ''),
        birthState: profile.birth_state || null,
        birthCountry: String(profile.birth_country || ''),
        latitude: profile.latitude,
        longitude: profile.longitude,
        timezoneOffset: profile.timezone_offset,
        mode: 'vedic',
      });
      return compiled.chartJson;
    } catch {
      return null;
    }
  }

  return null;
}

export function extractVedicChartFacts(
  chart: CompiledChartData | null
): ExtractedVedicChartFacts {
  const empty: ExtractedVedicChartFacts = {
    ascendantSign: null,
    ascendantSignIndex: null,
    ascendantLord: null,
    ascendantLordHouse: null,
    moonSign: null,
    moonNakshatra: null,
    planets: [],
    houseSigns: new Map(),
    houseLordPlacements: [],
    conjunctions: new Set(),
    retrogradePlanets: new Set(),
    combustPlanets: new Set(),
    vargottamaPlanets: new Set(),
    exaltedPlanets: new Set(),
    debilitatedPlanets: new Set(),
    ownSignPlanets: new Set(),
    detectedYogaKeys: new Set(),
    detectedYogaTitles: new Map(),
    d9Placements: [],
    d10Placements: [],
    currentMahadasha: null,
    currentAntardasha: null,
    currentDashaLabel: null,
  };
  if (!chart || !Array.isArray(chart.planets)) return empty;

  const ascRow = chart.planets.find((p) => p.name === 'Ascendant');
  const ascSignIndex =
    typeof chart.vargas?.D1?.ascendantSignIndex === 'number'
      ? ((chart.vargas.D1.ascendantSignIndex % 12) + 12) % 12
      : typeof ascRow?.signIndex === 'number'
      ? ((ascRow.signIndex % 12) + 12) % 12
      : null;
  const ascSign =
    ascSignIndex !== null ? SIGNS[ascSignIndex] : ascRow?.sign || null;

  const planets = chart.planets
    .filter((p) => p.name !== 'Ascendant' && p.name !== 'Midheaven')
    .map((p) => ({
      name: p.name,
      sign: p.sign,
      signIndex: p.signIndex,
      house: p.house,
      nakshatra: p.nakshatra,
      pada: p.pada,
      dignity: p.dignity || '',
      isRetrograde: Boolean(p.isRetrograde),
    }));

  const planetByName = new Map(planets.map((p) => [p.name, p]));
  const houseSigns = new Map<number, string>();
  const houseLordPlacements: ExtractedVedicChartFacts['houseLordPlacements'] = [];

  if (ascSignIndex !== null) {
    for (let h = 1; h <= 12; h++) {
      const signIdx = (ascSignIndex + h - 1) % 12;
      houseSigns.set(h, SIGNS[signIdx]);
      const lordPlanet = SIGN_LORDS[signIdx];
      const placed = planetByName.get(lordPlanet);
      if (placed && placed.house >= 1 && placed.house <= 12) {
        houseLordPlacements.push({
          lordOfHouse: h,
          lordPlanet,
          inHouse: placed.house,
        });
      }
    }
  }

  const ascendantLord =
    ascSignIndex !== null ? SIGN_LORDS[ascSignIndex] : null;
  const ascLordPos = ascendantLord ? planetByName.get(ascendantLord) : undefined;
  const ascendantLordHouse = ascLordPos?.house ?? null;

  const moonPos = planetByName.get('Moon');
  const moonSign = moonPos?.sign || null;
  const moonNakshatra = moonPos?.nakshatra || null;

  // Conjunctions (same house/sign)
  const byHouse = new Map<number, string[]>();
  for (const p of planets) {
    const list = byHouse.get(p.house) || [];
    list.push(p.name);
    byHouse.set(p.house, list);
  }
  const conjunctions = new Set<string>();
  for (const names of byHouse.values()) {
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const pair = [names[i], names[j]].sort().join('|');
        conjunctions.add(pair);
      }
    }
  }

  const retrogradePlanets = new Set<string>();
  const combustPlanets = new Set<string>();
  const vargottamaPlanets = new Set<string>();
  const exaltedPlanets = new Set<string>();
  const debilitatedPlanets = new Set<string>();
  const ownSignPlanets = new Set<string>();

  for (const p of planets) {
    if (p.isRetrograde) retrogradePlanets.add(p.name);
    const d = norm(p.dignity);
    if (d.includes('exalt')) exaltedPlanets.add(p.name);
    if (d.includes('debilit')) debilitatedPlanets.add(p.name);
    if (d.includes('own') || d.includes('swakshetra') || d.includes('mool')) {
      ownSignPlanets.add(p.name);
    }
  }

  if (Array.isArray(chart.conditions)) {
    for (const c of chart.conditions) {
      if (c.isRetrograde) retrogradePlanets.add(c.planet);
      if (c.isCombust) combustPlanets.add(c.planet);
      if (c.isVargottama) vargottamaPlanets.add(c.planet);
      const d = norm(c.dignity);
      if (d.includes('exalt')) exaltedPlanets.add(c.planet);
      if (d.includes('debilit')) debilitatedPlanets.add(c.planet);
      if (d.includes('own') || d.includes('swakshetra') || d.includes('mool')) {
        ownSignPlanets.add(c.planet);
      }
    }
  }

  const detectedYogaKeys = new Set<string>();
  const detectedYogaTitles = new Map<string, string>();
  const allYogas = [
    ...(Array.isArray(chart.yogas) ? chart.yogas : []),
    ...(Array.isArray(chart.scoredYogas) ? chart.scoredYogas : []),
  ];
  for (const y of allYogas) {
    if (!y?.name) continue;
    for (const key of matchYogaKeyFromItemName(y.name)) {
      detectedYogaKeys.add(key);
      if (!detectedYogaTitles.has(key)) {
        detectedYogaTitles.set(key, y.summary || y.name);
      }
    }
  }

  const d9Placements = Array.isArray(chart.vargas?.D9?.placements)
    ? chart.vargas.D9.placements
        .filter((p) => p.name !== 'Ascendant')
        .map((p) => ({ planet: p.name, house: p.house, sign: p.sign }))
    : [];
  const d10Placements = Array.isArray(chart.vargas?.D10?.placements)
    ? chart.vargas.D10.placements
        .filter((p) => p.name !== 'Ascendant')
        .map((p) => ({ planet: p.name, house: p.house, sign: p.sign }))
    : [];

  const md = chart.vimshottari?.currentStack?.mahadasha || null;
  const ad = chart.vimshottari?.currentStack?.antardasha || null;
  const currentDashaLabel =
    md && ad ? `${md}–${ad}` : md ? `${md} Mahadasha` : null;

  return {
    ascendantSign: ascSign,
    ascendantSignIndex: ascSignIndex,
    ascendantLord,
    ascendantLordHouse,
    moonSign,
    moonNakshatra,
    planets,
    houseSigns,
    houseLordPlacements,
    conjunctions,
    retrogradePlanets,
    combustPlanets,
    vargottamaPlanets,
    exaltedPlanets,
    debilitatedPlanets,
    ownSignPlanets,
    detectedYogaKeys,
    detectedYogaTitles,
    d9Placements,
    d10Placements,
    currentMahadasha: md,
    currentAntardasha: ad,
    currentDashaLabel,
  };
}

export function buildProfileSummary(
  profile: LightweightProfileRow,
  facts: ExtractedVedicChartFacts
): KnowledgeSeekerProfileSummary {
  return {
    id: profile.id,
    name: profile.name,
    shortName: profile.short_name || null,
    isDefault: Boolean(profile.is_default),
    isActivated: Boolean(profile.is_activated),
    ascendantSign: facts.ascendantSign,
    moonSign: facts.moonSign,
    currentDashaLabel: facts.currentDashaLabel,
  };
}

function categoriesForLibrarySpec(
  lib: KnowledgeLibraryRecord,
  facts: ExtractedVedicChartFacts
): VedicBrowseCategoryKey[] {
  const cats = new Set<VedicBrowseCategoryKey>();
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  const cat: KnowledgeLibraryCategory = lib.category;

  switch (cat) {
    case 'ascendant_lord':
      cats.add('ascendant');
      cats.add('lordships');
      break;
    case 'ascendant_conditional':
      cats.add('ascendant');
      break;
    case 'planet_house':
      cats.add('planets');
      cats.add('houses');
      if (spec.house === 1) cats.add('ascendant');
      break;
    case 'planet_sign':
      cats.add('planets');
      break;
    case 'sign_house':
      cats.add('houses');
      if (spec.house === 1) cats.add('ascendant');
      break;
    case 'house_lordship':
      cats.add('lordships');
      if (spec.lordOfHouse === 1) cats.add('ascendant');
      break;
    case 'nakshatra':
    case 'nakshatra_pada':
    case 'planet_nakshatra':
      cats.add('nakshatras');
      break;
    case 'planetary_condition':
      cats.add('planets');
      break;
    case 'planetary_relationship':
      cats.add('planets');
      if (spec.kind === 'conjunction') cats.add('yogas');
      if (spec.kind !== 'conjunction') cats.add('learn');
      break;
    case 'yoga_dosha':
      cats.add('yogas');
      break;
    case 'divisional':
      cats.add('divisional');
      break;
    case 'dasha_timing':
    case 'transit_principles':
      cats.add('dashas');
      break;
    case 'foundations':
      cats.add('learn');
      if (spec.kind === 'ascendant') cats.add('ascendant');
      if (spec.kind === 'planet') cats.add('planets');
      if (spec.kind === 'house') cats.add('houses');
      if (spec.kind === 'sign' && spec.sign === facts.ascendantSign) cats.add('ascendant');
      break;
    case 'specialised_method':
      cats.add('learn');
      break;
    default:
      cats.add('learn');
      break;
  }
  return Array.from(cats);
}

/**
 * Deterministically evaluates every active Vedic library against the profile's chart facts
 * and assigns Tier 1 (Exact placement), Tier 2 (Broader parent/context), or Tier 3 (Foundation).
 */
export function matchLibrariesToChartFacts(
  libraries: KnowledgeLibraryRecord[],
  facts: ExtractedVedicChartFacts,
  tradition: 'vedic' | 'western' = 'vedic'
): MatchedLibraryResult[] {
  const results: MatchedLibraryResult[] = [];
  const hasChart = facts.planets.length > 0 || Boolean(facts.ascendantSign);

  const planetMap = new Map(facts.planets.map((p) => [norm(p.name), p]));
  const lordshipSet = new Set(
    facts.houseLordPlacements.map((l) => `${l.lordOfHouse}->${l.inHouse}`)
  );
  const d9Set = new Set(
    facts.d9Placements.map((d) => `${norm(d.planet)}|h${d.house}|${norm(d.sign)}`)
  );
  const d10Set = new Set(
    facts.d10Placements.map((d) => `${norm(d.planet)}|h${d.house}|${norm(d.sign)}`)
  );

  for (const lib of libraries) {
    if (!lib.is_active) continue;
    if (normalizeCollectionScope(lib) === 'astrology') continue;
    if (tradition === 'vedic' && lib.tradition === 'western') continue;
    if (tradition === 'western' && lib.tradition === 'vedic') continue;

    const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
    let tier: KnowledgeMatchTier | null = null;
    let relevanceScore = 0;
    let chartFactLabel: string | null = null;

    if (hasChart) {
      switch (spec.kind) {
        case 'ascendant': {
          if (spec.ascendantSign && norm(spec.ascendantSign) === norm(facts.ascendantSign)) {
            tier = 1;
            relevanceScore = 100;
            chartFactLabel = `${facts.ascendantSign} Ascendant in your chart (Lord: ${facts.ascendantLord || '—'})`;
          }
          break;
        }
        case 'ascendant_lord': {
          if (spec.inHouse && spec.inHouse === facts.ascendantLordHouse) {
            tier = 1;
            relevanceScore = 98;
            chartFactLabel = `Your Ascendant Lord (${facts.ascendantLord}) sits in House ${spec.inHouse}`;
          }
          break;
        }
        case 'planet_house': {
          const p = planetMap.get(norm(spec.planet));
          if (p && spec.house === p.house) {
            tier = 1;
            relevanceScore = p.house === 1 || p.name === 'Moon' || p.name === 'Sun' ? 96 : 92;
            chartFactLabel = `${p.name} occupies House ${p.house} in ${p.sign}`;
          }
          break;
        }
        case 'planet_sign': {
          const p = planetMap.get(norm(spec.planet));
          if (p && norm(spec.sign) === norm(p.sign)) {
            tier = 1;
            relevanceScore = p.name === 'Moon' || p.name === 'Sun' ? 94 : 88;
            chartFactLabel = `${p.name} is placed in ${p.sign} (House ${p.house})`;
          }
          break;
        }
        case 'sign_house': {
          if (spec.house && facts.houseSigns.get(spec.house) && norm(facts.houseSigns.get(spec.house)) === norm(spec.sign)) {
            tier = 1;
            relevanceScore = spec.house === 1 ? 95 : 82;
            chartFactLabel = `${spec.sign} rules your ${HOUSE_ORDINALS[spec.house - 1]} House`;
          }
          break;
        }
        case 'house_lordship': {
          if (spec.lordOfHouse && spec.inHouse && lordshipSet.has(`${spec.lordOfHouse}->${spec.inHouse}`)) {
            const match = facts.houseLordPlacements.find(
              (l) => l.lordOfHouse === spec.lordOfHouse && l.inHouse === spec.inHouse
            );
            tier = 1;
            relevanceScore = spec.lordOfHouse === 1 ? 96 : 85;
            chartFactLabel = `${HOUSE_ORDINALS[spec.lordOfHouse - 1]} Lord (${match?.lordPlanet || ''}) sits in House ${spec.inHouse}`;
          }
          break;
        }
        case 'planet_nakshatra': {
          const p = planetMap.get(norm(spec.planet));
          if (p && norm(p.nakshatra) === norm(spec.nakshatra)) {
            tier = 1;
            relevanceScore = p.name === 'Moon' ? 97 : 86;
            chartFactLabel = `${p.name} in ${p.nakshatra} Nakshatra (Pada ${p.pada})`;
          }
          break;
        }
        case 'nakshatra': {
          const matchingPlanets = facts.planets.filter(
            (p) => norm(p.nakshatra) === norm(spec.nakshatra)
          );
          if (matchingPlanets.length > 0) {
            const hasMoon = matchingPlanets.some((p) => p.name === 'Moon');
            tier = hasMoon ? 1 : 2;
            relevanceScore = hasMoon ? 96 : 80;
            chartFactLabel = `${matchingPlanets.map((p) => p.name).join(', ')} in ${spec.nakshatra}`;
          }
          break;
        }
        case 'nakshatra_pada': {
          const matching = facts.planets.filter(
            (p) => norm(p.nakshatra) === norm(spec.nakshatra) && p.pada === spec.pada
          );
          if (matching.length > 0) {
            tier = 1;
            relevanceScore = 88;
            chartFactLabel = `${matching.map((p) => p.name).join(', ')} in ${spec.nakshatra} Pada ${spec.pada}`;
          }
          break;
        }
        case 'mahadasha': {
          if (norm(spec.dashaPlanet) === norm(facts.currentMahadasha)) {
            tier = 1;
            relevanceScore = 99;
            chartFactLabel = `Active ${facts.currentMahadasha} Mahadasha`;
          }
          break;
        }
        case 'mahadasha_antardasha': {
          if (
            norm(spec.dashaPlanet) === norm(facts.currentMahadasha) &&
            norm(spec.antardashaPlanet) === norm(facts.currentAntardasha)
          ) {
            tier = 1;
            relevanceScore = 100;
            chartFactLabel = `Active chapter: ${facts.currentMahadasha} MD – ${facts.currentAntardasha} AD`;
          }
          break;
        }
        case 'yoga_dosha': {
          const yKey = slugifyYogaKey(spec.yogaName || '');
          if (yKey && facts.detectedYogaKeys.has(yKey)) {
            tier = 1;
            relevanceScore = 91;
            chartFactLabel = facts.detectedYogaTitles.get(yKey) || `Detected in your birth chart`;
          }
          break;
        }
        case 'conjunction': {
          const pair = Array.isArray(spec.planets) && spec.planets.length >= 2
            ? [spec.planets[0], spec.planets[1]].sort().join('|')
            : spec.planet && spec.secondaryPlanet
            ? [spec.planet, spec.secondaryPlanet].sort().join('|')
            : '';
          if (pair && facts.conjunctions.has(pair)) {
            tier = 1;
            relevanceScore = 89;
            const [a, b] = pair.split('|');
            const pA = planetMap.get(norm(a));
            chartFactLabel = `${a} + ${b} share House ${pA?.house || ''}`.trim();
          }
          break;
        }
        case 'condition': {
          const cond = norm(spec.condition);
          const pName = spec.planet || '';
          const matchPlanetCondition = (set: Set<string>, label: string): boolean => {
            if (pName && set.has(pName)) {
              tier = 1;
              relevanceScore = 86;
              chartFactLabel = `${pName} is ${label} in your chart`;
              return true;
            }
            if (!pName && set.size > 0) {
              tier = 2;
              relevanceScore = 72;
              chartFactLabel = `${Array.from(set).join(', ')} ${label} in your chart`;
              return true;
            }
            return false;
          };
          if (cond === 'retrograde' || cond === 'retrogression') {
            matchPlanetCondition(facts.retrogradePlanets, 'Retrograde');
          } else if (cond === 'combust' || cond === 'combustion') {
            matchPlanetCondition(facts.combustPlanets, 'Combust');
          } else if (cond === 'vargottama') {
            matchPlanetCondition(facts.vargottamaPlanets, 'Vargottama');
          } else if (cond === 'exalted' || cond === 'exaltation') {
            matchPlanetCondition(facts.exaltedPlanets, 'Exalted');
          } else if (cond === 'debilitated' || cond === 'debilitation') {
            matchPlanetCondition(facts.debilitatedPlanets, 'Debilitated');
          } else if (cond === 'own_sign' || cond === 'own-sign') {
            matchPlanetCondition(facts.ownSignPlanets, 'in Own Sign');
          } else if (lib.category === 'planetary_condition') {
            tier = 3;
            relevanceScore = 45;
          }
          break;
        }
        case 'divisional_placement': {
          const code = String(spec.divisionalChart || '').toUpperCase();
          const set = code === 'D9' ? d9Set : code === 'D10' ? d10Set : null;
          if (set && spec.planet) {
            const pNorm = norm(spec.planet);
            const matchedEntry = Array.from(set).find((entry) => {
              const [pn, hn, sn] = entry.split('|');
              if (pn !== pNorm) return false;
              if (spec.house && hn === `h${spec.house}`) return true;
              if (spec.sign && sn === norm(spec.sign)) return true;
              return false;
            });
            if (matchedEntry) {
              const [, hn, sn] = matchedEntry.split('|');
              tier = 1;
              relevanceScore = 87;
              chartFactLabel = `${spec.planet} in ${code} (${hn.replace('h', 'House ')}, ${sn.charAt(0).toUpperCase() + sn.slice(1)})`;
            }
          }
          break;
        }
        case 'divisional_concept': {
          tier = 2;
          relevanceScore = spec.divisionalChart === 'D9' || spec.divisionalChart === 'D10' ? 70 : 52;
          chartFactLabel = `Divisional chart framework (${spec.divisionalChart || lib.title})`;
          break;
        }
        case 'planet': {
          const p = planetMap.get(norm(spec.planet));
          if (p) {
            tier = 2;
            relevanceScore = p.name === facts.ascendantLord || p.name === 'Moon' || p.name === 'Sun' ? 76 : 64;
            chartFactLabel = `In your chart: ${p.name} in ${p.sign} (House ${p.house})`;
          }
          break;
        }
        case 'sign': {
          const matching = facts.planets.filter((p) => norm(p.sign) === norm(spec.sign));
          if (norm(spec.sign) === norm(facts.ascendantSign)) {
            tier = 2;
            relevanceScore = 78;
            chartFactLabel = `Your Ascendant sign (${spec.sign})`;
          } else if (matching.length > 0) {
            tier = 2;
            relevanceScore = 62;
            chartFactLabel = `${matching.map((m) => m.name).join(', ')} placed in ${spec.sign}`;
          }
          break;
        }
        case 'house': {
          if (spec.house && spec.house >= 1 && spec.house <= 12) {
            const occupants = facts.planets.filter((p) => p.house === spec.house).map((p) => p.name);
            const hSign = facts.houseSigns.get(spec.house);
            tier = 2;
            relevanceScore = occupants.length > 0 || spec.house === 1 ? 74 : 58;
            chartFactLabel = occupants.length > 0
              ? `${hSign || ''} · Occupied by ${occupants.join(', ')}`.replace(/^ · /, '')
              : hSign
              ? `Ruled by ${hSign} in your chart`
              : null;
          }
          break;
        }
        case 'concept':
        case 'aspect':
        case 'exchange':
        case 'dispositor':
        case 'dasha_concept':
        case 'transit_concept':
        case 'jaimini':
        case 'ashtakavarga':
        case 'kp':
          tier = 3;
          relevanceScore = 48;
          chartFactLabel = 'Foundational Vedic concept';
          break;
        default:
          break;
      }
    } else if (
      lib.category === 'foundations' ||
      lib.category === 'specialised_method' ||
      lib.category === 'transit_principles' ||
      spec.kind === 'dasha_concept'
    ) {
      tier = 3;
      relevanceScore = 45;
      chartFactLabel = 'Foundational Vedic teaching';
    }

    if (tier !== null) {
      results.push({
        library: lib,
        tier,
        relevanceScore,
        chartFactLabel,
        myChartCategories: categoriesForLibrarySpec(lib, facts),
      });
    }
  }

  // Sort strictly: Tier 1 first, highest relevanceScore first, then taxonomy sort_order
  results.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (a.relevanceScore !== b.relevanceScore) return b.relevanceScore - a.relevanceScore;
    return (a.library.sort_order ?? 1000) - (b.library.sort_order ?? 1000);
  });

  return results;
}

// Deterministic FNV-1a 32-bit hash & PRNG for stable session-seeded feed shuffles
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seedNum: number): () => number {
  let a = seedNum >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scoreVideoCandidateForFeed(
  video: EligibleVideoRow,
  tier: KnowledgeMatchTier,
  watchedSet: Set<string>,
  seed: string
): number {
  let score = tier === 1 ? 100 : tier === 2 ? 65 : 35;

  // Prioritize unwatched content
  if (!watchedSet.has(video.id)) {
    score += 30;
  } else {
    score -= 25;
  }

  // Lightly boost newly imported / recent videos (within 30 days)
  const createdTs = new Date(video.created_at).getTime();
  if (Number.isFinite(createdTs)) {
    const ageDays = Math.max(0, (Date.now() - createdTs) / 86_400_000);
    if (ageDays <= 14) score += 16;
    else if (ageDays <= 45) score += 8;
  }

  // Session-seeded jitter for variety without breaking session back-navigation
  const rand = mulberry32(hashSeed(`${seed}::${video.id}`))();
  score += rand * 28;
  return score;
}

export interface AssembledDiscoveryPayload {
  categories: KnowledgeSeekerCategoryTab[];
  topics: KnowledgeSeekerTopicChip[];
  topicCards: KnowledgeSeekerTopicCard[];
  feedVideos: KnowledgeSeekerVideoCard[];
  librarySections: KnowledgeSeekerLibrarySection[];
  totalFeedVideos: number;
}

/**
 * Deterministically resolves supporting beginner/foundational videos relevant to a target library.
 * Strictly excludes any video ID already in the primary library and preserves editorial order.
 */
export function resolveFoundationalVideosForLibrary(params: {
  targetLibrary: KnowledgeLibraryRecord;
  allActiveLibraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
  watchLaterSet: Set<string>;
  favouriteSet: Set<string>;
  watchedSet: Set<string>;
  excludeVideoIds: Set<string>;
  maxCount?: number;
}): KnowledgeSeekerVideoCard[] {
  const {
    targetLibrary,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet,
    favouriteSet,
    watchedSet,
    excludeVideoIds,
    maxCount = 5,
  } = params;

  const activeBySlug = new Map<string, KnowledgeLibraryRecord>();
  for (const lib of allActiveLibraries) {
    if (
      lib.is_active &&
      lib.tradition !== 'western' &&
      lib.id !== targetLibrary.id &&
      normalizeCollectionScope(lib) === 'placement'
    ) {
      activeBySlug.set(lib.slug, lib);
    }
  }

  const candidateSlugs = resolveSupportingFoundationSlugs(targetLibrary);
  const perLibrarySortedCards: KnowledgeSeekerVideoCard[][] = [];
  const seenVideoIds = new Set<string>(excludeVideoIds);

  for (const slug of candidateSlugs) {
    const foundLib = activeBySlug.get(slug);
    if (!foundLib) continue;
    const rawLinks = linksByLibraryId.get(foundLib.id) || [];
    if (rawLinks.length === 0) continue;

    const sortedLinks = [...rawLinks].sort((a, b) => {
      if (a.is_recommended_start !== b.is_recommended_start) {
        return a.is_recommended_start ? -1 : 1;
      }
      if (a.editorial_rank !== b.editorial_rank) {
        return a.editorial_rank - b.editorial_rank;
      }
      return 0;
    });

    const primaryLifeArea = foundLib.life_areas[0] || null;
    const libCards: KnowledgeSeekerVideoCard[] = [];
    for (const link of sortedLinks) {
      const video = videosById.get(link.video_id);
      if (!video || seenVideoIds.has(video.id)) continue;
      seenVideoIds.add(video.id);
      libCards.push({
        id: video.id,
        youtubeVideoId: video.youtube_video_id,
        title: video.title,
        thumbnailUrl:
          video.thumbnail_url ||
          (video.youtube_video_id
            ? `https://i.ytimg.com/vi/${encodeURIComponent(video.youtube_video_id)}/hqdefault.jpg`
            : ''),
        durationSec: video.duration_sec,
        publishedAt: video.published_at,
        primaryLibrarySlug: foundLib.slug,
        primaryLibraryTitle: foundLib.title,
        primaryLifeArea,
        primaryLifeAreaLabel: primaryLifeArea ? KNOWLEDGE_LIFE_AREA_LABELS[primaryLifeArea] : null,
        chartFactLabel: `Foundational context · ${foundLib.title}`,
        isRecommendedStart: link.is_recommended_start,
        editorialRank: link.editorial_rank,
        publicationStatus: video.publication_status,
        isWatchLater: watchLaterSet.has(video.id),
        isFavourite: favouriteSet.has(video.id),
        isWatched: watchedSet.has(video.id),
      });
    }

    if (libCards.length > 0) {
      perLibrarySortedCards.push(libCards);
    }
  }

  const out: KnowledgeSeekerVideoCard[] = [];
  // First pass: up to 2 primers per supporting foundation library for breadth
  for (const list of perLibrarySortedCards) {
    for (const card of list.slice(0, 2)) {
      if (out.length >= maxCount) return out;
      out.push(card);
    }
  }
  // Second pass: fill remaining capacity up to maxCount if fewer libraries had primers
  for (const list of perLibrarySortedCards) {
    for (const card of list.slice(2)) {
      if (out.length >= maxCount) return out;
      out.push(card);
    }
  }

  return out;
}

/**
 * Combines matched libraries + eligible videos + editorial links + user bookmarks
 * into strictly deduplicated Video Feed or editorially ordered Library View sections.
 */
export function assembleDiscoveryView(params: {
  matchedLibraries: MatchedLibraryResult[];
  allActiveLibraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
  watchLaterSet: Set<string>;
  favouriteSet: Set<string>;
  watchedSet: Set<string>;
  lens: KnowledgeDiscoveryLens;
  activeCategory: string;
  activeTopicSlug: string | null;
  searchQuery: string;
  seed: string;
  limitPerLibrarySection?: number;
  page?: number;
  limit?: number;
}): AssembledDiscoveryPayload {
  const {
    matchedLibraries,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet,
    favouriteSet,
    watchedSet,
    lens,
    activeCategory,
    activeTopicSlug,
    searchQuery,
    seed,
    limitPerLibrarySection = 8,
    page = 1,
    limit = 24,
  } = params;

  const q = searchQuery.trim().toLowerCase();

  // Build candidate library list according to selected lens (strict placement vs astrology scope separation)
  let universeLibraries: MatchedLibraryResult[] = [];
  if (lens === 'my_chart' || lens === 'life_areas') {
    universeLibraries = matchedLibraries.filter(
      (m) => normalizeCollectionScope(m.library) === 'placement'
    );
  } else {
    // astrology lens: strictly curated 'astrology' collections ordered editorially with zero chart-matching bias
    universeLibraries = allActiveLibraries
      .filter(
        (l) =>
          l.is_active &&
          l.tradition !== 'western' &&
          normalizeCollectionScope(l) === 'astrology'
      )
      .sort((a, b) => {
        const orderDiff = (a.sort_order ?? 1000) - (b.sort_order ?? 1000);
        if (orderDiff !== 0) return orderDiff;
        return a.title.localeCompare(b.title);
      })
      .map((l) => {
        const themeLabel = l.theme_group?.trim() || 'General Astrology';
        const coverAccent = l.cover_accent?.trim() || '';
        return {
          library: l,
          tier: 3 as KnowledgeMatchTier,
          relevanceScore: 50,
          chartFactLabel: coverAccent || themeLabel,
          myChartCategories: [],
        };
      });
  }

  // Helper to resolve editorially sorted eligible videos for a library (filtering optional search query)
  const resolveLibraryVideos = (
    match: MatchedLibraryResult
  ): KnowledgeSeekerVideoCard[] => {
    const rawLinks = linksByLibraryId.get(match.library.id) || [];
    // Sort links strictly by editorial order (Start Here first, then editorial_rank ASC)
    const sortedLinks = [...rawLinks].sort((a, b) => {
      if (a.is_recommended_start !== b.is_recommended_start) {
        return a.is_recommended_start ? -1 : 1;
      }
      if (a.editorial_rank !== b.editorial_rank) {
        return a.editorial_rank - b.editorial_rank;
      }
      return 0;
    });

    const primaryLifeArea = match.library.life_areas[0] || null;
    const cards: KnowledgeSeekerVideoCard[] = [];
    const seenVideoIds = new Set<string>();

    for (const link of sortedLinks) {
      const video = videosById.get(link.video_id);
      if (!video || seenVideoIds.has(video.id)) continue;

      if (q) {
        const matchesSearch =
          video.title.toLowerCase().includes(q) ||
          match.library.title.toLowerCase().includes(q) ||
          match.library.subtitle.toLowerCase().includes(q) ||
          (match.library.theme_group || '').toLowerCase().includes(q) ||
          (match.library.cover_accent || '').toLowerCase().includes(q) ||
          match.library.aliases.some((a) => a.toLowerCase().includes(q)) ||
          (Array.isArray(match.library.search_keywords) &&
            match.library.search_keywords.some((k) => k.toLowerCase().includes(q)));
        if (!matchesSearch) continue;
      }

      seenVideoIds.add(video.id);
      cards.push({
        id: video.id,
        youtubeVideoId: video.youtube_video_id,
        title: video.title,
        thumbnailUrl:
          video.thumbnail_url ||
          (video.youtube_video_id
            ? `https://i.ytimg.com/vi/${encodeURIComponent(video.youtube_video_id)}/hqdefault.jpg`
            : ''),
        durationSec: video.duration_sec,
        publishedAt: video.published_at,
        primaryLibrarySlug: match.library.slug,
        primaryLibraryTitle: match.library.title,
        primaryLifeArea,
        primaryLifeAreaLabel: primaryLifeArea ? KNOWLEDGE_LIFE_AREA_LABELS[primaryLifeArea] : null,
        chartFactLabel: match.chartFactLabel,
        isRecommendedStart: link.is_recommended_start,
        editorialRank: link.editorial_rank,
        publicationStatus: video.publication_status,
        isWatchLater: watchLaterSet.has(video.id),
        isFavourite: favouriteSet.has(video.id),
        isWatched: watchedSet.has(video.id),
      });
    }
    return cards;
  };

  // Hide empty libraries from seeker view
  const nonEmptyEntries: Array<{
    match: MatchedLibraryResult;
    cards: KnowledgeSeekerVideoCard[];
  }> = [];

  for (const m of universeLibraries) {
    const cards = resolveLibraryVideos(m);
    if (cards.length > 0) {
      nonEmptyEntries.push({ match: m, cards });
    }
  }

  // Row 1 categories with counts
  const categories: KnowledgeSeekerCategoryTab[] = [];
  if (lens === 'life_areas') {
    const allDistinct = new Set<string>();
    for (const e of nonEmptyEntries) {
      for (const c of e.cards) allDistinct.add(c.id);
    }
    categories.push({
      key: 'all',
      label: 'All',
      videoCount: allDistinct.size,
      libraryCount: nonEmptyEntries.length,
    });
    for (const area of KNOWLEDGE_LIFE_AREAS) {
      const areaEntries = nonEmptyEntries.filter((e) =>
        e.match.library.life_areas.includes(area)
      );
      if (areaEntries.length === 0) continue;
      const vidSet = new Set<string>();
      for (const e of areaEntries) {
        for (const c of e.cards) vidSet.add(c.id);
      }
      categories.push({
        key: area,
        label: KNOWLEDGE_LIFE_AREA_LABELS[area].split(' & ')[0],
        videoCount: vidSet.size,
        libraryCount: areaEntries.length,
      });
    }
  } else if (lens === 'astrology') {
    const allDistinct = new Set<string>();
    const themeBuckets = new Map<
      string,
      { label: string; videoIds: Set<string>; libraryCount: number }
    >();
    for (const e of nonEmptyEntries) {
      const rawTheme = e.match.library.theme_group?.trim() || 'General Astrology';
      const themeKey = slugifyThemeGroupKey(rawTheme);
      let bucket = themeBuckets.get(themeKey);
      if (!bucket) {
        bucket = { label: rawTheme, videoIds: new Set<string>(), libraryCount: 0 };
        themeBuckets.set(themeKey, bucket);
      }
      bucket.libraryCount += 1;
      for (const c of e.cards) {
        allDistinct.add(c.id);
        bucket.videoIds.add(c.id);
      }
    }
    categories.push({
      key: 'all',
      label: 'All Themes',
      videoCount: allDistinct.size,
      libraryCount: nonEmptyEntries.length,
    });
    for (const [themeKey, bucket] of themeBuckets.entries()) {
      categories.push({
        key: themeKey,
        label: bucket.label,
        videoCount: bucket.videoIds.size,
        libraryCount: bucket.libraryCount,
        themeGroup: bucket.label,
      });
    }
  } else {
    for (const catDef of VEDIC_BROWSE_CATEGORIES) {
      if (lens === 'my_chart' && catDef.key === 'learn') {
        continue;
      }
      if (catDef.key === 'all') {
        const allDistinct = new Set<string>();
        for (const e of nonEmptyEntries) {
          for (const c of e.cards) allDistinct.add(c.id);
        }
        categories.push({
          key: 'all',
          label: catDef.label,
          videoCount: allDistinct.size,
          libraryCount: nonEmptyEntries.length,
        });
      } else {
        const matchingEntries = nonEmptyEntries.filter((e) =>
          e.match.myChartCategories.includes(catDef.key)
        );
        if (matchingEntries.length === 0) continue;
        const vidSet = new Set<string>();
        for (const e of matchingEntries) {
          for (const c of e.cards) vidSet.add(c.id);
        }
        categories.push({
          key: catDef.key,
          label: catDef.label,
          videoCount: vidSet.size,
          libraryCount: matchingEntries.length,
        });
      }
    }
  }

  // Filter entries by Row 1 activeCategory
  const categoryFilteredEntries =
    activeCategory === 'all'
      ? nonEmptyEntries
      : lens === 'life_areas'
      ? nonEmptyEntries.filter((e) =>
          e.match.library.life_areas.includes(activeCategory as KnowledgeLifeArea)
        )
      : lens === 'astrology'
      ? nonEmptyEntries.filter(
          (e) => slugifyThemeGroupKey(e.match.library.theme_group) === activeCategory
        )
      : nonEmptyEntries.filter((e) =>
          e.match.myChartCategories.includes(activeCategory as VedicBrowseCategoryKey)
        );

  // Row 2 topics derived from categoryFilteredEntries
  const topics: KnowledgeSeekerTopicChip[] = categoryFilteredEntries.slice(0, 30).map((e) => {
    const scope = normalizeCollectionScope(e.match.library);
    const themeLabel =
      scope === 'astrology' ? e.match.library.theme_group?.trim() || 'General Astrology' : undefined;
    const coverAccent =
      scope === 'astrology' ? e.match.library.cover_accent?.trim() || '' : undefined;
    return {
      slug: e.match.library.slug,
      title: e.match.library.title,
      subtitle: e.match.library.subtitle,
      category: e.match.library.category,
      lifeAreas: e.match.library.life_areas,
      tier: e.match.tier,
      chartFactLabel: e.match.chartFactLabel,
      videoCount: e.cards.length,
      ...(themeLabel ? { themeGroup: themeLabel } : {}),
      ...(coverAccent ? { coverAccent } : {}),
    };
  });

  // Personalised Topic Cards / Curated Astrology Cards for Grid View & Topic Cards strip
  const topicCards: KnowledgeSeekerTopicCard[] = categoryFilteredEntries
    .slice(0, 60)
    .map((e) => {
      const scope = normalizeCollectionScope(e.match.library);
      if (scope === 'astrology') {
        const themeLabel = e.match.library.theme_group?.trim() || 'General Astrology';
        const coverAccent = e.match.library.cover_accent?.trim() || '';
        return {
          slug: e.match.library.slug,
          title: e.match.library.title,
          subtitle: e.match.library.subtitle,
          category: e.match.library.category,
          categoryKey: slugifyThemeGroupKey(themeLabel),
          categoryLabel: themeLabel,
          chartFactLabel: coverAccent || e.match.library.subtitle || themeLabel,
          tier: e.match.tier,
          videoCount: e.cards.length,
          lifeAreas: e.match.library.life_areas,
          collectionScope: 'astrology',
          themeGroup: themeLabel,
          coverAccent,
        };
      }
      const group = resolveTopicCardGroup(e.match.library);
      return {
        slug: e.match.library.slug,
        title: e.match.library.title,
        subtitle: e.match.library.subtitle,
        category: e.match.library.category,
        categoryKey: group.categoryKey,
        categoryLabel: group.categoryLabel,
        chartFactLabel: e.match.chartFactLabel,
        tier: e.match.tier,
        videoCount: e.cards.length,
        lifeAreas: e.match.library.life_areas,
        collectionScope: 'placement',
      };
    });

  // Further filter by Row 2 activeTopicSlug
  const topicFilteredEntries = activeTopicSlug
    ? categoryFilteredEntries.filter((e) => e.match.library.slug === activeTopicSlug)
    : categoryFilteredEntries;

  // Library View sections (STRICTLY editorial order inside each section)
  const librarySections: KnowledgeSeekerLibrarySection[] = topicFilteredEntries.map((e) => {
    const scope = normalizeCollectionScope(e.match.library);
    const themeLabel =
      scope === 'astrology' ? e.match.library.theme_group?.trim() || 'General Astrology' : undefined;
    const coverAccent =
      scope === 'astrology' ? e.match.library.cover_accent?.trim() || '' : undefined;
    const sectionVideos = activeTopicSlug ? e.cards : e.cards.slice(0, limitPerLibrarySection);
    const foundationalVideos = activeTopicSlug
      ? resolveFoundationalVideosForLibrary({
          targetLibrary: e.match.library,
          allActiveLibraries,
          videosById,
          linksByLibraryId,
          watchLaterSet,
          favouriteSet,
          watchedSet,
          excludeVideoIds: new Set(e.cards.map((c) => c.id)),
          maxCount: 5,
        })
      : undefined;

    return {
      libraryId: e.match.library.id,
      slug: e.match.library.slug,
      title: e.match.library.title,
      subtitle: e.match.library.subtitle,
      category: e.match.library.category,
      lifeAreas: e.match.library.life_areas,
      tier: e.match.tier,
      chartFactLabel: e.match.chartFactLabel,
      searchKeywords: e.match.library.search_keywords,
      totalVideos: e.cards.length,
      videos: sectionVideos,
      collectionScope: scope,
      ...(themeLabel ? { themeGroup: themeLabel } : {}),
      ...(coverAccent ? { coverAccent } : {}),
      ...(foundationalVideos && foundationalVideos.length > 0 ? { foundationalVideos } : {}),
    };
  });

  // Video Feed Mode: balanced session-seeded diversity shuffle, deduplicated across libraries
  // Step 1: pick best-scoring association for each unique video ID
  const bestCandidateByVideoId = new Map<
    string,
    { card: KnowledgeSeekerVideoCard; score: number; channelKey: string }
  >();

  for (const e of topicFilteredEntries) {
    for (const card of e.cards) {
      const videoRow = videosById.get(card.id);
      if (!videoRow) continue;
      const candScore = scoreVideoCandidateForFeed(videoRow, e.match.tier, watchedSet, seed);
      const existing = bestCandidateByVideoId.get(card.id);
      if (!existing || candScore > existing.score) {
        bestCandidateByVideoId.set(card.id, {
          card,
          score: candScore,
          channelKey: (videoRow.channel_id || videoRow.channel_title || 'unknown').toLowerCase(),
        });
      }
    }
  }

  // Step 2: Round-robin diversity interleaving across topic slugs & channels
  const bucketsByTopic = new Map<
    string,
    Array<{ card: KnowledgeSeekerVideoCard; score: number; channelKey: string }>
  >();

  const sortedCandidates = Array.from(bestCandidateByVideoId.values()).sort(
    (a, b) => b.score - a.score
  );
  for (const item of sortedCandidates) {
    const slug = item.card.primaryLibrarySlug;
    const arr = bucketsByTopic.get(slug) || [];
    arr.push(item);
    bucketsByTopic.set(slug, arr);
  }

  // Order buckets by seeded hash + top video score
  const topicBuckets = Array.from(bucketsByTopic.entries()).sort((a, b) => {
    const topDiff = b[1][0].score - a[1][0].score;
    return topDiff;
  });

  const interleavedFeed: KnowledgeSeekerVideoCard[] = [];
  let lastChannelKey = '';
  let remaining = sortedCandidates.length;
  const deferred: Array<{ card: KnowledgeSeekerVideoCard; score: number; channelKey: string }> = [];

  while (remaining > 0) {
    let progressed = false;
    for (const [, bucket] of topicBuckets) {
      if (bucket.length === 0) continue;
      // Avoid immediate back-to-back videos from the same channel when other topics/channels exist
      if (bucket[0].channelKey === lastChannelKey && remaining > 3 && bucket.length > 0) {
        const item = bucket.shift()!;
        deferred.push(item);
        remaining--;
        progressed = true;
        continue;
      }
      const next = bucket.shift()!;
      interleavedFeed.push(next.card);
      lastChannelKey = next.channelKey;
      remaining--;
      progressed = true;
    }
    if (!progressed) break;
  }

  for (const d of deferred) {
    interleavedFeed.push(d.card);
  }

  const safePage = Math.max(1, page);
  const safeLimit = Math.min(60, Math.max(1, limit));
  const offset = (safePage - 1) * safeLimit;
  const pagedFeed = interleavedFeed.slice(offset, offset + safeLimit);

  return {
    categories,
    topics,
    topicCards,
    feedVideos: pagedFeed,
    librarySections,
    totalFeedVideos: interleavedFeed.length,
  };
}
