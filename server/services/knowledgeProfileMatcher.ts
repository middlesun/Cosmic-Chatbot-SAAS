import type {
  KnowledgeAboutMePillars,
  KnowledgeApplicabilityClause,
  KnowledgeApplicabilityTransitMeta,
  KnowledgeCollectionScope,
  KnowledgeContentChannel,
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
  KnowledgeTeachingCondition,
  KnowledgeTopicCardGroupKey,
  KnowledgeVideoApplicabilityPredicate,
  KnowledgeVideoTimestamp,
  VedicBrowseCategoryKey,
} from '../../lib/knowledgeTypes';
import {
  KNOWLEDGE_LIFE_AREAS,
  KNOWLEDGE_LIFE_AREA_LABELS,
  VEDIC_BROWSE_CATEGORIES,
  matchesChartSearchQuery,
  resolveSupportingFoundationSlugs,
  slugifyKnowledgeThemeGroupKey,
} from '../../lib/knowledgeTypes';
export { VEDIC_BROWSE_CATEGORIES, type VedicBrowseCategoryKey };
import {
  compileBirthChartLocalDeterministicFallback,
  hasMinimalBirthCoordinates,
  type CompiledChartData,
} from './chartCompiler';
import {
  checkMrityuBhaga,
  checkPushkaraStatus,
  computeGrahaYuddhaPairs,
  getLagnaFunctionalRoles,
  isGandantaDegree,
  SIGN_LORDS,
  SIGNS,
} from './jyotishMath';
import type { NatalTruthDossierLayerA } from './natalDossier';
import {
  formatConciseTopicShortTitle,
  formatPlainEnglishBeginnerCue,
} from './knowledgeTaxonomy';
import {
  extractPlanetKarakaMatches,
  extractTitlePlanetConditionClauses,
  hasNonTransitForbiddenDateOrTransitTitle,
  isComprehensiveMultiSurveyTitle,
  isConceptualKarakaOverviewTitle,
} from '../../lib/knowledgeDictionary';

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
  language?: string | null;
  publication_status: KnowledgePublicationStatus;
  classification_status: string;
  classification_evidence_json: Record<string, unknown>;
  editorial_manual_lock: boolean;
  applicability_json?: KnowledgeVideoApplicabilityPredicate | null;
  content_channel?: KnowledgeContentChannel | null;
  transit_meta_json?: KnowledgeApplicabilityTransitMeta | null;
  is_short?: boolean;
  is_horoscope_or_ephemeral?: boolean;
  created_at: string;
  updated_at: string;
}

export interface EligibleVideoLibraryLinkRow {
  video_id: string;
  library_id: string;
  teaching_scope: string;
  condition_json?: KnowledgeTeachingCondition | null;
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

const VEDIC_BROWSE_CATEGORY_LABEL_BY_KEY = new Map<string, string>(
  VEDIC_BROWSE_CATEGORIES.map((c) => [c.key, c.label])
);

export function normalizeCollectionScope(
  lib: Pick<KnowledgeLibraryRecord, 'collection_scope'> | null | undefined
): KnowledgeCollectionScope {
  return lib?.collection_scope === 'astrology' ? 'astrology' : 'placement';
}

export function slugifyThemeGroupKey(themeGroup: string | null | undefined): string {
  return slugifyKnowledgeThemeGroupKey(themeGroup);
}

const NON_KARAKA_JAIMINI_METHODS = new Set(['arudha_lagna', 'upapada_lagna', 'chara_dasha']);

export function resolveTopicCardGroup(lib: KnowledgeLibraryRecord): {
  categoryKey: KnowledgeTopicCardGroupKey;
  categoryLabel: string;
} {
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  if (
    spec.kind === 'ascendant' ||
    spec.kind === 'ascendant_nakshatra' ||
    spec.kind === 'ascendant_lord' ||
    spec.kind === 'ascendant_conditional' ||
    (spec.kind === 'house_lordship' && spec.lordOfHouse === 1)
  ) {
    return { categoryKey: 'ascendant', categoryLabel: 'Ascendant & Lord' };
  }
  if (
    spec.kind === 'karaka_in_varga' ||
    (spec.kind === 'jaimini' && !NON_KARAKA_JAIMINI_METHODS.has(String(spec.methodTag || '')))
  ) {
    return { categoryKey: 'jaimini_karakas', categoryLabel: 'Jaimini Karakas' };
  }
  switch (lib.category) {
    case 'ascendant_lord':
    case 'ascendant_conditional':
      return { categoryKey: 'ascendant', categoryLabel: 'Ascendant & Lord' };
    case 'house_lordship':
      return { categoryKey: 'lordships', categoryLabel: 'House Lordships' };
    case 'planet_house':
      return { categoryKey: 'planets_in_houses', categoryLabel: 'Planets in Houses' };
    case 'planet_sign':
      return { categoryKey: 'planets_in_signs', categoryLabel: 'Planets in Signs' };
    case 'planetary_condition':
      return { categoryKey: 'special_placements', categoryLabel: 'Special Placements' };
    case 'sign_house':
      return { categoryKey: 'houses', categoryLabel: 'Houses & Signs' };
    case 'planetary_relationship':
      if (spec.kind === 'conjunction') {
        return { categoryKey: 'conjunctions', categoryLabel: 'Conjunctions' };
      }
      if (spec.kind === 'aspect') {
        return { categoryKey: 'aspects', categoryLabel: 'Aspects & Drishti' };
      }
      return { categoryKey: 'special_placements', categoryLabel: 'Special Placements' };
    case 'nakshatra':
    case 'nakshatra_pada':
    case 'planet_nakshatra':
      return { categoryKey: 'nakshatras', categoryLabel: 'Nakshatras' };
    case 'yoga_dosha':
      return { categoryKey: 'yogas', categoryLabel: 'Yogas & Doshas' };
    case 'dasha_timing':
      return { categoryKey: 'dashas', categoryLabel: 'Dashas & Timing' };
    case 'transit_principles':
      return { categoryKey: 'transits', categoryLabel: 'Transits' };
    case 'divisional':
      if (
        spec.divisionalChart === 'D9' ||
        spec.kind === 'divisional_ascendant' ||
        spec.kind === 'divisional_lordship' ||
        spec.kind === 'divisional_conjunction'
      ) {
        return { categoryKey: 'd9', categoryLabel: 'D9 Navamsa' };
      }
      return { categoryKey: 'divisional', categoryLabel: 'Divisional Charts' };
    case 'foundations':
      if (spec.kind === 'house') {
        return { categoryKey: 'houses', categoryLabel: 'Houses & Signs' };
      }
      return { categoryKey: 'foundations', categoryLabel: 'Foundations' };
    case 'specialised_method':
      return { categoryKey: 'special_placements', categoryLabel: 'Special Placements' };
    default:
      return { categoryKey: 'foundations', categoryLabel: 'Foundations' };
  }
}

export interface ExtractedVedicChartFacts {
  ascendantSign: string | null;
  ascendantSignIndex: number | null;
  ascendantNakshatra: string | null;
  ascendantPada: number | null;
  ascendantLord: string | null;
  ascendantLordHouse: number | null;
  ascendantIsGandanta: boolean;
  sunSign: string | null;
  sunHouse: number | null;
  moonSign: string | null;
  moonHouse: number | null;
  moonNakshatra: string | null;
  planets: Array<{
    name: string;
    sign: string;
    signIndex: number;
    house: number;
    chalitHouse?: number;
    degreeInSign: number | null;
    nakshatra: string;
    pada: number;
    dignity: string;
    isRetrograde: boolean;
    baladiAvastha?: string;
    jagradadiAvastha?: string;
    deeptaadiAvastha?: string;
  }>;
  houseSigns: Map<number, string>; // 1..12 -> Sign
  houseLordPlacements: Array<{
    lordOfHouse: number;
    lordPlanet: string;
    inHouse: number;
  }>;
  conjunctions: Set<string>; // sorted `PlanetA|PlanetB`
  planetAspectsHouse: Set<string>; // `Planet|House`
  planetAspectsPlanet: Set<string>; // `Aspector|Target`
  retrogradePlanets: Set<string>;
  combustPlanets: Set<string>;
  vargottamaPlanets: Set<string>;
  gandantaPlanets: Set<string>;
  pushkaraNavamshaPlanets: Set<string>;
  pushkaraBhagaPlanets: Set<string>;
  mrityuBhagaPlanets: Set<string>;
  grahaYuddhaPlanets: Set<string>;
  neechaBhangaPlanets: Set<string>;
  exaltedPlanets: Set<string>;
  debilitatedPlanets: Set<string>;
  ownSignPlanets: Set<string>;
  planetaryAvasthas: Map<string, { baladi?: string; jagradadi?: string; deeptaadi?: string }>;
  mutualAspects: Set<string>; // sorted `PlanetA|PlanetB`
  parivartanaPairs: Set<string>; // sorted `PlanetA|PlanetB`
  hasParivartana: boolean;
  yogakarakaPlanets: Set<string>;
  functionalBeneficPlanets: Set<string>;
  functionalMaleficPlanets: Set<string>;
  marakaPlanets: Set<string>;
  badhakaPlanets: Set<string>;
  atmakaraka: string | null;
  amatyakaraka: string | null;
  darakaraka: string | null;
  detectedYogaKeys: Set<string>;
  detectedYogaTitles: Map<string, string>;
  d9AscendantSign: string | null;
  d9AscendantSignIndex: number | null;
  d9AscendantLordHouse: number | null;
  d9HouseLordships: Array<{
    lordOfHouse: number;
    lordPlanet: string;
    inHouse: number;
    inSign: string;
  }>;
  d9Conjunctions: Set<string>; // sorted `PlanetA|PlanetB` in D9
  d9Placements: Array<{ planet: string; house: number; sign: string; signIndex: number }>;
  d10Placements: Array<{ planet: string; house: number; sign: string }>;
  allVargaPlacements: Map<
    string,
    Array<{ planet: string; house: number; sign: string; signIndex: number }>
  >;
  d1LordInVargaHouse: Array<{
    d1House: number;
    lordPlanet: string;
    varga: string;
    vargaHouse: number;
    vargaSign: string;
    indexKey: string;
    factRef: string;
  }>;
  vargaLordD1Nakshatra: Array<{
    varga: string;
    vargaHouse: number;
    vargaHouseSign: string;
    lordPlanet: string;
    d1Nakshatra: string;
    d1Pada: number;
    sourceChart: 'D1';
    indexKey: string;
    factRef: string;
  }>;
  karakaPlacements: Array<{
    code: string;
    planet: string;
    d1House: number;
    d1Sign: string;
    d1Nakshatra: string;
    d1Pada: number;
    d9House: number;
    d9Sign: string;
    karakamshaSign: string;
    sourceChart: 'D1';
  }>;
  factRefs: Set<string>;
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
  if (s.includes('punarphoo') || s.includes('punarphu')) keys.push('punarphoo-dosha');
  if (s.includes('angarak')) keys.push('angarak-yoga');
  if (s === 'vish' || s.includes('vish-yoga') || s.includes('visha-yoga') || s.includes('vish-dosha') || s.includes('visha-dosha')) {
    keys.push('vish-yoga');
  }
  if (s.includes('chandal')) keys.push('guru-chandal-yoga');
  if (s.includes('saraswati') || s.includes('saraswathi')) keys.push('saraswati-yoga');
  if (s.includes('lakshmi')) keys.push('lakshmi-yoga');
  if (s.includes('parvata') || s.includes('parvat')) keys.push('parvata-yoga');
  if (s.includes('kahala')) keys.push('kahala-yoga');
  if (s.includes('amala')) keys.push('amala-yoga');
  if (s.includes('vasumati') || s.includes('vasuman')) keys.push('vasumati-yoga');
  if (s.includes('dharma-karmadhipati') || s.includes('dharmakarmadhipati')) {
    keys.push('dharma-karmadhipati-yoga');
  }
  if (s.includes('daridra') || s.includes('daridraya')) keys.push('daridra-yoga');
  return keys;
}

const NON_LATIN_CATALOG_SCRIPT_RE =
  /[\u0400-\u04FF\u0600-\u06FF\u0900-\u0DFF\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

export function isEnglishCatalogVideo(video: {
  language?: string | null;
  title?: string | null;
}): boolean {
  const rawLang = typeof video.language === 'string' ? video.language.trim().toLowerCase() : '';
  if (rawLang && rawLang !== 'und' && !/^en(?:[-_]|$)/.test(rawLang)) {
    return false;
  }
  const title = typeof video.title === 'string' ? video.title : '';
  if (title && NON_LATIN_CATALOG_SCRIPT_RE.test(title)) {
    return false;
  }
  if (title) {
    const hasHinglishCue =
      /\b(?:kya|kaise|kaun|kaisa|kyu|kyunki|kab|kahan|hamare|aapka|aapke|janam|kundali)\b/i.test(
        title
      );
    const particleMatches = title.match(
      /\b(?:mein|ka|ki|ke|ko|se|aur|hai|hain|hota|hoti|milega|banega|faladesh)\b/gi
    );
    if (hasHinglishCue && (particleMatches?.length ?? 0) >= 2) {
      return false;
    }
  }
  return true;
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

function isGandantaPlacement(signIndex: number | null, degreeInSign: number | null): boolean {
  if (signIndex === null || degreeInSign === null || !Number.isFinite(degreeInSign)) return false;
  return isGandantaDegree(signIndex, degreeInSign);
}

function resolveDegreeInSign(p: { degreeInSign?: number; longitude?: number } | null | undefined): number | null {
  if (!p) return null;
  if (typeof p.degreeInSign === 'number' && Number.isFinite(p.degreeInSign)) {
    return ((p.degreeInSign % 30) + 30) % 30;
  }
  if (typeof p.longitude === 'number' && Number.isFinite(p.longitude)) {
    return ((p.longitude % 30) + 30) % 30;
  }
  return null;
}

function computeParashariAspectsForPlanet(planetName: string, house: number): number[] {
  if (!Number.isInteger(house) || house < 1 || house > 12) return [];
  const targets = new Set<number>([((house + 6 - 1) % 12) + 1]);
  if (planetName === 'Mars') {
    targets.add(((house + 3 - 1) % 12) + 1);
    targets.add(((house + 7 - 1) % 12) + 1);
  } else if (planetName === 'Jupiter' || planetName === 'Rahu' || planetName === 'Ketu') {
    targets.add(((house + 4 - 1) % 12) + 1);
    targets.add(((house + 8 - 1) % 12) + 1);
  } else if (planetName === 'Saturn') {
    targets.add(((house + 2 - 1) % 12) + 1);
    targets.add(((house + 9 - 1) % 12) + 1);
  }
  return Array.from(targets).sort((a, b) => a - b);
}

export function extractVedicChartFacts(
  chart: CompiledChartData | null,
  layerA?: NatalTruthDossierLayerA | null
): ExtractedVedicChartFacts {
  const empty: ExtractedVedicChartFacts = {
    ascendantSign: null,
    ascendantSignIndex: null,
    ascendantNakshatra: null,
    ascendantPada: null,
    ascendantLord: null,
    ascendantLordHouse: null,
    ascendantIsGandanta: false,
    sunSign: null,
    sunHouse: null,
    moonSign: null,
    moonHouse: null,
    moonNakshatra: null,
    planets: [],
    houseSigns: new Map(),
    houseLordPlacements: [],
    conjunctions: new Set(),
    planetAspectsHouse: new Set(),
    planetAspectsPlanet: new Set(),
    retrogradePlanets: new Set(),
    combustPlanets: new Set(),
    vargottamaPlanets: new Set(),
    gandantaPlanets: new Set(),
    pushkaraNavamshaPlanets: new Set(),
    pushkaraBhagaPlanets: new Set(),
    mrityuBhagaPlanets: new Set(),
    grahaYuddhaPlanets: new Set(),
    neechaBhangaPlanets: new Set(),
    exaltedPlanets: new Set(),
    debilitatedPlanets: new Set(),
    ownSignPlanets: new Set(),
    planetaryAvasthas: new Map(),
    mutualAspects: new Set(),
    parivartanaPairs: new Set(),
    hasParivartana: false,
    yogakarakaPlanets: new Set(),
    functionalBeneficPlanets: new Set(),
    functionalMaleficPlanets: new Set(),
    marakaPlanets: new Set(),
    badhakaPlanets: new Set(),
    atmakaraka: null,
    amatyakaraka: null,
    darakaraka: null,
    detectedYogaKeys: new Set(),
    detectedYogaTitles: new Map(),
    d9AscendantSign: null,
    d9AscendantSignIndex: null,
    d9AscendantLordHouse: null,
    d9HouseLordships: [],
    d9Conjunctions: new Set(),
    d9Placements: [],
    d10Placements: [],
    allVargaPlacements: new Map(),
    d1LordInVargaHouse: [],
    vargaLordD1Nakshatra: [],
    karakaPlacements: [],
    factRefs: new Set(),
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
    (layerA?.ascendant_fact?.sign ? String(layerA.ascendant_fact.sign).trim() : null) ||
    (ascSignIndex !== null ? SIGNS[ascSignIndex] : ascRow?.sign || null);
  const ascendantNakshatra =
    (layerA?.ascendant_fact?.nakshatra ? String(layerA.ascendant_fact.nakshatra).trim() : null) ||
    (ascRow?.nakshatra ? String(ascRow.nakshatra).trim() : null);
  const ascendantPada =
    typeof layerA?.ascendant_fact?.pada === 'number' &&
    layerA.ascendant_fact.pada >= 1 &&
    layerA.ascendant_fact.pada <= 4
      ? layerA.ascendant_fact.pada
      : typeof ascRow?.pada === 'number' && ascRow.pada >= 1 && ascRow.pada <= 4
      ? ascRow.pada
      : null;
  const ascendantIsGandanta =
    typeof layerA?.ascendant_fact?.isGandanta === 'boolean'
      ? layerA.ascendant_fact.isGandanta
      : isGandantaPlacement(ascSignIndex, resolveDegreeInSign(ascRow));

  const layerAPlanetaryByName = new Map(
    Array.isArray(layerA?.planetary_facts)
      ? layerA.planetary_facts.map((pf) => [pf.planet, pf])
      : []
  );

  const chartCondByName = new Map(
    Array.isArray(chart.conditions)
      ? chart.conditions.map((c) => [c.planet, c])
      : []
  );

  const planets = chart.planets
    .filter((p) => p.name !== 'Ascendant' && p.name !== 'Midheaven')
    .map((p) => {
      const pf = layerAPlanetaryByName.get(p.name);
      const condRow = chartCondByName.get(p.name);
      const baladiAvastha = pf?.baladiAvastha || condRow?.baladiAvastha || undefined;
      const jagradadiAvastha = pf?.jagradadiAvastha || condRow?.jagradadiAvastha || undefined;
      const deeptaadiAvastha = pf?.deeptaadiAvastha || condRow?.deeptaadiAvastha || undefined;
      return {
        name: p.name,
        sign: p.sign,
        signIndex:
          typeof p.signIndex === 'number'
            ? ((p.signIndex % 12) + 12) % 12
            : Math.max(0, SIGNS.findIndex((s) => norm(s) === norm(p.sign))),
        house: p.house,
        ...(typeof pf?.chalitHouse === 'number' ? { chalitHouse: pf.chalitHouse } : {}),
        degreeInSign: resolveDegreeInSign(p),
        nakshatra: pf?.nakshatra || p.nakshatra,
        pada: typeof pf?.pada === 'number' && pf.pada >= 1 && pf.pada <= 4 ? pf.pada : p.pada,
        dignity: pf?.dignity || p.dignity || '',
        isRetrograde: typeof pf?.isRetrograde === 'boolean' ? pf.isRetrograde : Boolean(p.isRetrograde),
        ...(baladiAvastha ? { baladiAvastha } : {}),
        ...(jagradadiAvastha ? { jagradadiAvastha } : {}),
        ...(deeptaadiAvastha ? { deeptaadiAvastha } : {}),
      };
    });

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

  const sunPos = planetByName.get('Sun');
  const sunSign = sunPos?.sign || null;
  const sunHouse = sunPos?.house ?? null;

  const moonPos = planetByName.get('Moon');
  const moonSign = moonPos?.sign || null;
  const moonHouse = moonPos?.house ?? null;
  const moonNakshatra = moonPos?.nakshatra || null;

  // D1 Conjunctions (same house/sign)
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

  // D1 Parashari Aspects (Graha Drishti)
  const conditionByPlanet = new Map(
    Array.isArray(chart.conditions)
      ? chart.conditions.map((c) => [c.planet, c])
      : []
  );
  const planetAspectsHouse = new Set<string>();
  const planetAspectsPlanet = new Set<string>();

  for (const p of planets) {
    const cond = conditionByPlanet.get(p.name);
    const aspectedHouses =
      cond && Array.isArray(cond.aspectsHouses) && cond.aspectsHouses.length > 0
        ? cond.aspectsHouses
        : computeParashariAspectsForPlanet(p.name, p.house);

    for (const targetHouse of aspectedHouses) {
      if (!Number.isInteger(targetHouse) || targetHouse < 1 || targetHouse > 12) continue;
      planetAspectsHouse.add(`${p.name}|${targetHouse}`);
      const targetsInHouse = byHouse.get(targetHouse) || [];
      for (const targetPlanet of targetsInHouse) {
        if (targetPlanet !== p.name) {
          planetAspectsPlanet.add(`${p.name}|${targetPlanet}`);
        }
      }
    }
  }

  // Planetary conditions + Gandanta + Pushkara + Mrityu Bhaga + Graha Yuddha + Parivartana + Functional Roles
  const retrogradePlanets = new Set<string>();
  const combustPlanets = new Set<string>();
  const vargottamaPlanets = new Set<string>();
  const gandantaPlanets = new Set<string>();
  const pushkaraNavamshaPlanets = new Set<string>();
  const pushkaraBhagaPlanets = new Set<string>();
  const mrityuBhagaPlanets = new Set<string>();
  const grahaYuddhaPlanets = new Set<string>();
  const neechaBhangaPlanets = new Set<string>();
  const exaltedPlanets = new Set<string>();
  const debilitatedPlanets = new Set<string>();
  const ownSignPlanets = new Set<string>();

  for (const p of planets) {
    if (p.isRetrograde) retrogradePlanets.add(p.name);
    if (isGandantaPlacement(p.signIndex, p.degreeInSign)) {
      gandantaPlanets.add(p.name);
    }
    if (p.degreeInSign !== null) {
      const pk = checkPushkaraStatus(p.signIndex, p.degreeInSign);
      if (pk.isPushkaraNavamsha) pushkaraNavamshaPlanets.add(p.name);
      if (pk.isPushkaraBhaga) pushkaraBhagaPlanets.add(p.name);
      const mb = checkMrityuBhaga(p.name, p.signIndex, p.degreeInSign);
      if (mb.isMrityuBhaga) mrityuBhagaPlanets.add(p.name);
    }
    const d = norm(p.dignity);
    if (d.includes('exalt')) exaltedPlanets.add(p.name);
    if (d.includes('debilit')) debilitatedPlanets.add(p.name);
    if (d.includes('own') || d.includes('swakshetra') || d.includes('mool')) {
      ownSignPlanets.add(p.name);
    }
  }

  for (const pair of computeGrahaYuddhaPairs(chart.planets)) {
    grahaYuddhaPlanets.add(pair.planets[0]);
    grahaYuddhaPlanets.add(pair.planets[1]);
  }

  if (Array.isArray(chart.conditions)) {
    for (const c of chart.conditions) {
      if (c.isRetrograde) retrogradePlanets.add(c.planet);
      if (c.isCombust) combustPlanets.add(c.planet);
      if (c.isVargottama) vargottamaPlanets.add(c.planet);
      if (c.isGandanta) gandantaPlanets.add(c.planet);
      if (c.isPushkaraNavamsha) pushkaraNavamshaPlanets.add(c.planet);
      if (c.isPushkaraBhaga) pushkaraBhagaPlanets.add(c.planet);
      if (c.isMrityuBhaga) mrityuBhagaPlanets.add(c.planet);
      if (c.inGrahaYuddha) grahaYuddhaPlanets.add(c.planet);
      const d = norm(c.dignity);
      if (d.includes('exalt')) exaltedPlanets.add(c.planet);
      if (d.includes('debilit')) debilitatedPlanets.add(c.planet);
      if (d.includes('own') || d.includes('swakshetra') || d.includes('mool')) {
        ownSignPlanets.add(c.planet);
      }
      if (d.includes('neecha bhanga')) {
        neechaBhangaPlanets.add(c.planet);
      }
    }
  }

  if (Array.isArray(chart.structuralFlags?.neechaBhanga)) {
    for (const nb of chart.structuralFlags.neechaBhanga) {
      if (nb.isCancelled && nb.planet) {
        neechaBhangaPlanets.add(nb.planet);
      }
    }
  }

  if (Array.isArray(layerA?.planetary_facts)) {
    for (const pf of layerA.planetary_facts) {
      if (pf.isRetrograde) retrogradePlanets.add(pf.planet);
      if (pf.isCombust) combustPlanets.add(pf.planet);
      if (pf.isVargottama) vargottamaPlanets.add(pf.planet);
      if (pf.isGandanta) gandantaPlanets.add(pf.planet);
      if (pf.isPushkaraNavamsha) pushkaraNavamshaPlanets.add(pf.planet);
      if (pf.isPushkaraBhaga) pushkaraBhagaPlanets.add(pf.planet);
      if (pf.isMrityuBhaga) mrityuBhagaPlanets.add(pf.planet);
      if (pf.inGrahaYuddha) grahaYuddhaPlanets.add(pf.planet);
      if (pf.isNeechaBhanga) neechaBhangaPlanets.add(pf.planet);
      if (pf.isExalted) exaltedPlanets.add(pf.planet);
      if (pf.isDebilitated) debilitatedPlanets.add(pf.planet);
      if (pf.isOwnSign) ownSignPlanets.add(pf.planet);
    }
  }

  const planetaryAvasthas = new Map<string, { baladi?: string; jagradadi?: string; deeptaadi?: string }>();
  for (const p of planets) {
    if (p.baladiAvastha || p.jagradadiAvastha || p.deeptaadiAvastha) {
      planetaryAvasthas.set(p.name, {
        ...(p.baladiAvastha ? { baladi: p.baladiAvastha } : {}),
        ...(p.jagradadiAvastha ? { jagradadi: p.jagradadiAvastha } : {}),
        ...(p.deeptaadiAvastha ? { deeptaadi: p.deeptaadiAvastha } : {}),
      });
    }
  }

  const mutualAspects = new Set<string>();
  for (const edge of planetAspectsPlanet) {
    const [fromP, toP] = edge.split('|');
    if (fromP && toP && planetAspectsPlanet.has(`${toP}|${fromP}`)) {
      mutualAspects.add([fromP, toP].sort().join('|'));
    }
  }

  const parivartanaPairs = new Set<string>();
  const classicalSeven = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  for (let i = 0; i < planets.length; i++) {
    const a = planets[i];
    if (!classicalSeven.includes(a.name)) continue;
    const lordOfA = SIGN_LORDS[a.signIndex];
    if (!lordOfA || lordOfA === a.name) continue;
    const b = planetByName.get(lordOfA);
    if (!b) continue;
    const lordOfB = SIGN_LORDS[b.signIndex];
    if (lordOfB === a.name) {
      parivartanaPairs.add([a.name, b.name].sort().join('|'));
    }
  }
  const hasParivartana = parivartanaPairs.size > 0;

  const yogakarakaPlanets = new Set<string>();
  const functionalBeneficPlanets = new Set<string>();
  const functionalMaleficPlanets = new Set<string>();
  const marakaPlanets = new Set<string>();
  const badhakaPlanets = new Set<string>();

  if (ascSignIndex !== null) {
    for (const info of getLagnaFunctionalRoles(ascSignIndex)) {
      const planetName = info.planet;
      if (info.isYogakaraka) yogakarakaPlanets.add(planetName);
      if (info.functionalNature === 'Functional Benefic') {
        functionalBeneficPlanets.add(planetName);
      } else if (info.functionalNature === 'Functional Malefic') {
        functionalMaleficPlanets.add(planetName);
      }
      if (info.isMaraka) marakaPlanets.add(planetName);
      if (info.isBadhaka) badhakaPlanets.add(planetName);
    }
  }

  if (Array.isArray(layerA?.planetary_facts)) {
    for (const pf of layerA.planetary_facts) {
      const fNat = norm(pf.functionalNature);
      if (fNat.includes('yogakaraka')) yogakarakaPlanets.add(pf.planet);
      if (fNat.includes('benefic')) functionalBeneficPlanets.add(pf.planet);
      if (fNat.includes('malefic')) functionalMaleficPlanets.add(pf.planet);
      if (Array.isArray(pf.functionalRoles)) {
        for (const r of pf.functionalRoles) {
          const rn = norm(r);
          if (rn.includes('yogakaraka')) yogakarakaPlanets.add(pf.planet);
          if (rn.includes('maraka')) marakaPlanets.add(pf.planet);
          if (rn.includes('badhaka') || rn.includes('badhak')) badhakaPlanets.add(pf.planet);
        }
      }
    }
  }

  // Jaimini Chara Karakas (AK, AmK, DK) — supports Layer A + compiled chart
  let atmakaraka: string | null = null;
  let amatyakaraka: string | null = null;
  let darakaraka: string | null = null;
  if (Array.isArray(layerA?.karaka_placements?.karakas) && layerA.karaka_placements.karakas.length > 0) {
    for (const k of layerA.karaka_placements.karakas) {
      const code = norm(k.code);
      if (code === 'ak' && k.planet) atmakaraka = k.planet;
      if (code === 'amk' && k.planet) amatyakaraka = k.planet;
      if (code === 'dk' && k.planet) darakaraka = k.planet;
    }
  }
  if ((!atmakaraka || !darakaraka) && Array.isArray(chart.jaimini?.karakas) && chart.jaimini.karakas.length > 0) {
    const findKarakaPlanet = (targets: string[]): string | null => {
      const hit = (chart.jaimini!.karakas as unknown as Array<Record<string, unknown>>).find((k) => {
        const tag = norm(k.code ?? k.karaka);
        return targets.includes(tag);
      });
      return hit && typeof hit.planet === 'string' && hit.planet.trim() ? hit.planet.trim() : null;
    };
    atmakaraka = atmakaraka || findKarakaPlanet(['ak', 'atmakaraka']);
    amatyakaraka = amatyakaraka || findKarakaPlanet(['amk', 'amatyakaraka']);
    darakaraka = darakaraka || findKarakaPlanet(['dk', 'darakaraka']);
  }
  if (!atmakaraka || !darakaraka) {
    const ranked = planets
      .filter((p) => classicalSeven.includes(p.name) && typeof p.degreeInSign === 'number')
      .sort((a, b) => (b.degreeInSign ?? 0) - (a.degreeInSign ?? 0));
    if (ranked.length >= 3) {
      atmakaraka = atmakaraka || ranked[0].name;
      amatyakaraka = amatyakaraka || ranked[1].name;
      darakaraka = darakaraka || ranked[ranked.length - 1].name;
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

  const rawDoshas = Array.isArray((chart as unknown as Record<string, any>)?.structuralFlags?.doshas)
    ? ((chart as unknown as Record<string, any>).structuralFlags.doshas as Array<{
        slug?: string;
        name?: string;
        summary?: string;
        active?: boolean;
      }>)
    : [];
  for (const d of rawDoshas) {
    if (!d || d.active === false) continue;
    const rawNames = [d.slug, d.name].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    for (const rawName of rawNames) {
      for (const key of matchYogaKeyFromItemName(rawName)) {
        detectedYogaKeys.add(key);
        if (!detectedYogaTitles.has(key)) {
          detectedYogaTitles.set(key, d.summary || d.name || rawName);
        }
      }
    }
  }

  // Layer A Dossier enrichment: add validated yogas + doshas, strictly suppress downgraded/cosmetic yogas
  if (layerA) {
    const validatedKeys = new Set<string>();
    if (Array.isArray(layerA.validated_yogas)) {
      for (const vy of layerA.validated_yogas) {
        if (!vy?.name) continue;
        for (const key of matchYogaKeyFromItemName(vy.name)) {
          validatedKeys.add(key);
          detectedYogaKeys.add(key);
          detectedYogaTitles.set(key, vy.real_world_expression || vy.formula_proof || vy.name);
        }
      }
    }
    if (Array.isArray(layerA.suppressed_or_cosmetic_yogas)) {
      for (const sy of layerA.suppressed_or_cosmetic_yogas) {
        if (!sy?.name) continue;
        for (const key of matchYogaKeyFromItemName(sy.name)) {
          if (!validatedKeys.has(key)) {
            detectedYogaKeys.delete(key);
            detectedYogaTitles.delete(key);
          }
        }
      }
    }
    if (Array.isArray(layerA.doshas_and_hidden_risks)) {
      for (const dr of layerA.doshas_and_hidden_risks) {
        if (!dr?.name) continue;
        for (const key of matchYogaKeyFromItemName(dr.name)) {
          detectedYogaKeys.add(key);
          if (!detectedYogaTitles.has(key)) {
            detectedYogaTitles.set(key, dr.d1_trigger || dr.name);
          }
        }
      }
    }
  }

  // D9 Navamsa Complete Extraction (Strictly isolated from D1)
  const d9RawAsc = chart.vargas?.D9?.placements?.find((p) => p.name === 'Ascendant');
  const d9AscendantSignIndex =
    typeof chart.vargas?.D9?.ascendantSignIndex === 'number'
      ? ((chart.vargas.D9.ascendantSignIndex % 12) + 12) % 12
      : typeof d9RawAsc?.signIndex === 'number'
      ? ((d9RawAsc.signIndex % 12) + 12) % 12
      : null;
  const d9AscendantSign =
    d9AscendantSignIndex !== null ? SIGNS[d9AscendantSignIndex] : d9RawAsc?.sign || null;

  const d9Placements = Array.isArray(chart.vargas?.D9?.placements)
    ? chart.vargas.D9.placements
        .filter((p) => p.name !== 'Ascendant' && p.name !== 'Midheaven')
        .map((p) => ({
          planet: p.name,
          house: p.house,
          sign: p.sign,
          signIndex:
            typeof p.signIndex === 'number'
              ? ((p.signIndex % 12) + 12) % 12
              : Math.max(0, SIGNS.findIndex((s) => norm(s) === norm(p.sign))),
        }))
    : [];

  // Fallback Vargottama inference when chart.conditions omitted
  if (d9Placements.length > 0 && vargottamaPlanets.size === 0) {
    const d9ByName = new Map(d9Placements.map((d) => [d.planet, d]));
    for (const p of planets) {
      const d9p = d9ByName.get(p.name);
      if (d9p && norm(d9p.sign) === norm(p.sign)) {
        vargottamaPlanets.add(p.name);
      }
    }
  }

  const d9ByHouse = new Map<number, string[]>();
  const d9ByName = new Map<string, (typeof d9Placements)[number]>();
  for (const d9p of d9Placements) {
    d9ByName.set(d9p.planet, d9p);
    const list = d9ByHouse.get(d9p.house) || [];
    list.push(d9p.planet);
    d9ByHouse.set(d9p.house, list);
  }
  const d9Conjunctions = new Set<string>();
  for (const names of d9ByHouse.values()) {
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        d9Conjunctions.add([names[i], names[j]].sort().join('|'));
      }
    }
  }

  const d9HouseLordships: ExtractedVedicChartFacts['d9HouseLordships'] = [];
  if (d9AscendantSignIndex !== null) {
    for (let h = 1; h <= 12; h++) {
      const sIdx = (d9AscendantSignIndex + h - 1) % 12;
      const lordPlanet = SIGN_LORDS[sIdx];
      const placed = d9ByName.get(lordPlanet);
      if (placed && placed.house >= 1 && placed.house <= 12) {
        d9HouseLordships.push({
          lordOfHouse: h,
          lordPlanet,
          inHouse: placed.house,
          inSign: placed.sign,
        });
      }
    }
  }
  const d9AscendantLordHouse =
    d9HouseLordships.find((l) => l.lordOfHouse === 1)?.inHouse ?? null;

  const d10Placements = Array.isArray(chart.vargas?.D10?.placements)
    ? chart.vargas.D10.placements
        .filter((p) => p.name !== 'Ascendant' && p.name !== 'Midheaven')
        .map((p) => ({ planet: p.name, house: p.house, sign: p.sign }))
    : [];

  // All available Varga placements (D1..D60) + Varga Ascendant signs
  const allVargaPlacements = new Map<
    string,
    Array<{ planet: string; house: number; sign: string; signIndex: number }>
  >();
  const vargaAscSignIdxMap = new Map<string, number>();
  if (chart.vargas && typeof chart.vargas === 'object') {
    for (const [vKey, vChart] of Object.entries(chart.vargas)) {
      if (!vChart || !Array.isArray(vChart.placements)) continue;
      const code = vKey.toUpperCase();
      if (typeof vChart.ascendantSignIndex === 'number') {
        vargaAscSignIdxMap.set(code, ((vChart.ascendantSignIndex % 12) + 12) % 12);
      } else {
        const ascEntry = vChart.placements.find((pl) => pl.name === 'Ascendant');
        if (typeof ascEntry?.signIndex === 'number') {
          vargaAscSignIdxMap.set(code, ((ascEntry.signIndex % 12) + 12) % 12);
        }
      }
      allVargaPlacements.set(
        code,
        vChart.placements
          .filter((p) => p.name !== 'Ascendant' && p.name !== 'Midheaven')
          .map((p) => ({
            planet: p.name,
            house: p.house,
            sign: p.sign,
            signIndex:
              typeof p.signIndex === 'number'
                ? ((p.signIndex % 12) + 12) % 12
                : Math.max(0, SIGNS.findIndex((s) => norm(s) === norm(p.sign))),
          }))
      );
    }
  }

  // Cross-divisional relational index: D1 House Lord placed inside target Varga house/sign
  const d1LordInVargaHouse: ExtractedVedicChartFacts['d1LordInVargaHouse'] =
    Array.isArray(layerA?.d1_lord_in_varga_house) && layerA.d1_lord_in_varga_house.length > 0
      ? layerA.d1_lord_in_varga_house.map((row) => ({
          d1House: row.d1House,
          lordPlanet: row.lordPlanet,
          varga: row.varga.toUpperCase(),
          vargaHouse: row.vargaHouse,
          vargaSign: row.vargaSign,
          indexKey: row.indexKey,
          factRef: row.factRef,
        }))
      : [];

  if (d1LordInVargaHouse.length === 0 && houseLordPlacements.length > 0) {
    for (const vCode of ['D9', 'D10', 'D2', 'D4', 'D7', 'D12']) {
      const placements = allVargaPlacements.get(vCode);
      if (!placements || placements.length === 0) continue;
      const pMap = new Map(placements.map((pl) => [pl.planet, pl]));
      for (const hl of houseLordPlacements) {
        const vp = pMap.get(hl.lordPlanet);
        if (!vp || vp.house < 1 || vp.house > 12) continue;
        const vLower = vCode.toLowerCase();
        d1LordInVargaHouse.push({
          d1House: hl.lordOfHouse,
          lordPlanet: hl.lordPlanet,
          varga: vCode,
          vargaHouse: vp.house,
          vargaSign: vp.sign,
          indexKey: `d1_${hl.lordOfHouse}l_in_${vLower}_h${vp.house}`,
          factRef: `fact:cross_varga:d1_${hl.lordOfHouse}l:${vLower}`,
        });
      }
    }
  }

  // Varga house lord -> D1 Natal Nakshatra (NEVER fabricates varga nakshatras; strictly sourceChart: 'D1')
  const vargaLordD1Nakshatra: ExtractedVedicChartFacts['vargaLordD1Nakshatra'] =
    Array.isArray(layerA?.varga_lord_d1_nakshatra) && layerA.varga_lord_d1_nakshatra.length > 0
      ? layerA.varga_lord_d1_nakshatra.map((row) => ({
          varga: row.varga.toUpperCase(),
          vargaHouse: row.vargaHouse,
          vargaHouseSign: row.vargaHouseSign,
          lordPlanet: row.lordPlanet,
          d1Nakshatra: row.d1Nakshatra,
          d1Pada: row.d1Pada,
          sourceChart: 'D1',
          indexKey: row.indexKey,
          factRef: row.factRef,
        }))
      : [];

  if (vargaLordD1Nakshatra.length === 0) {
    for (const vCode of ['D9', 'D10']) {
      const vAscIdx = vargaAscSignIdxMap.get(vCode);
      if (vAscIdx === undefined) continue;
      for (let h = 1; h <= 12; h++) {
        const signIdx = (vAscIdx + h - 1) % 12;
        const lordPlanet = SIGN_LORDS[signIdx];
        const d1Lord = planetByName.get(lordPlanet);
        if (!d1Lord || !d1Lord.nakshatra) continue;
        const vLower = vCode.toLowerCase();
        vargaLordD1Nakshatra.push({
          varga: vCode,
          vargaHouse: h,
          vargaHouseSign: SIGNS[signIdx],
          lordPlanet,
          d1Nakshatra: d1Lord.nakshatra,
          d1Pada: d1Lord.pada,
          sourceChart: 'D1',
          indexKey: `${vLower}_${h}l_nak_${slugPart(d1Lord.nakshatra)}`,
          factRef: `fact:varga_lord_d1_nakshatra:${vLower}:h${h}`,
        });
      }
    }
  }

  // Jaimini Karaka Cross-Varga Placements
  const karakaPlacements: ExtractedVedicChartFacts['karakaPlacements'] =
    Array.isArray(layerA?.karaka_placements?.karakas) && layerA.karaka_placements.karakas.length > 0
      ? layerA.karaka_placements.karakas.map((k) => ({
          code: k.code,
          planet: k.planet,
          d1House: k.d1House,
          d1Sign: k.d1Sign,
          d1Nakshatra: k.d1Nakshatra,
          d1Pada: k.d1Pada,
          d9House: k.d9House,
          d9Sign: k.d9Sign,
          karakamshaSign: k.karakamshaSign,
          sourceChart: 'D1',
        }))
      : [];

  if (karakaPlacements.length === 0) {
    const rawKarakas = Array.isArray(chart.jaimini?.karakas)
      ? (chart.jaimini!.karakas as unknown as Array<Record<string, unknown>>)
      : [];
    const karakaMap = new Map<string, string>();
    for (const rk of rawKarakas) {
      const c = String(rk.code ?? '').trim();
      const pl = String(rk.planet ?? '').trim();
      if (c && pl) karakaMap.set(c, pl);
    }
    if (karakaMap.size === 0) {
      const ranked = planets
        .filter((p) => classicalSeven.includes(p.name) && typeof p.degreeInSign === 'number')
        .sort((a, b) => (b.degreeInSign ?? 0) - (a.degreeInSign ?? 0));
      const codes = ['AK', 'AmK', 'BK', 'MK', 'PK', 'GK', 'DK'];
      ranked.slice(0, 7).forEach((p, idx) => {
        if (codes[idx]) karakaMap.set(codes[idx], p.name);
      });
    }
    const akPlanet = karakaMap.get('AK') || atmakaraka;
    const karakamshaSign =
      (akPlanet ? d9ByName.get(akPlanet)?.sign : null) ||
      chart.jaimini?.karakamshaSign ||
      '';
    for (const [code, plName] of karakaMap.entries()) {
      const d1p = planetByName.get(plName);
      const d9p = d9ByName.get(plName);
      if (!d1p) continue;
      karakaPlacements.push({
        code,
        planet: plName,
        d1House: d1p.house,
        d1Sign: d1p.sign,
        d1Nakshatra: d1p.nakshatra,
        d1Pada: d1p.pada,
        d9House: d9p?.house ?? 0,
        d9Sign: d9p?.sign ?? '',
        karakamshaSign,
        sourceChart: 'D1',
      });
    }
  }

  const factRefs = new Set<string>();
  if (layerA?.fact_index) {
    for (const ref of Object.keys(layerA.fact_index)) {
      if (ref) factRefs.add(ref);
    }
  }
  if (ascSign) factRefs.add('fact:ascendant');
  for (const p of planets) factRefs.add(`fact:planet:${slugPart(p.name)}`);
  for (const hl of houseLordPlacements) factRefs.add(`fact:house_lord:${hl.lordOfHouse}`);
  for (const cv of d1LordInVargaHouse) factRefs.add(cv.factRef);
  for (const vn of vargaLordD1Nakshatra) factRefs.add(vn.factRef);

  const md = chart.vimshottari?.currentStack?.mahadasha || null;
  const ad = chart.vimshottari?.currentStack?.antardasha || null;
  const currentDashaLabel =
    md && ad ? `${md}–${ad}` : md ? `${md} Mahadasha` : null;

  return {
    ascendantSign: ascSign,
    ascendantSignIndex: ascSignIndex,
    ascendantNakshatra,
    ascendantPada,
    ascendantLord,
    ascendantLordHouse,
    ascendantIsGandanta,
    sunSign,
    sunHouse,
    moonSign,
    moonHouse,
    moonNakshatra,
    planets,
    houseSigns,
    houseLordPlacements,
    conjunctions,
    planetAspectsHouse,
    planetAspectsPlanet,
    retrogradePlanets,
    combustPlanets,
    vargottamaPlanets,
    gandantaPlanets,
    pushkaraNavamshaPlanets,
    pushkaraBhagaPlanets,
    mrityuBhagaPlanets,
    grahaYuddhaPlanets,
    neechaBhangaPlanets,
    exaltedPlanets,
    debilitatedPlanets,
    ownSignPlanets,
    planetaryAvasthas,
    mutualAspects,
    parivartanaPairs,
    hasParivartana,
    yogakarakaPlanets,
    functionalBeneficPlanets,
    functionalMaleficPlanets,
    marakaPlanets,
    badhakaPlanets,
    atmakaraka,
    amatyakaraka,
    darakaraka,
    detectedYogaKeys,
    detectedYogaTitles,
    d9AscendantSign,
    d9AscendantSignIndex,
    d9AscendantLordHouse,
    d9HouseLordships,
    d9Conjunctions,
    d9Placements,
    d10Placements,
    allVargaPlacements,
    d1LordInVargaHouse,
    vargaLordD1Nakshatra,
    karakaPlacements,
    factRefs,
    currentMahadasha: md,
    currentAntardasha: ad,
    currentDashaLabel,
  };
}

export function buildProfileSummary(
  profile: LightweightProfileRow,
  facts?: ExtractedVedicChartFacts | null
): KnowledgeSeekerProfileSummary {
  return {
    id: profile.id,
    name: profile.name,
    shortName: profile.short_name || null,
    isDefault: Boolean(profile.is_default),
    isActivated: Boolean(profile.is_activated),
    ascendantSign: facts?.ascendantSign ?? null,
    moonSign: facts?.moonSign ?? null,
    currentDashaLabel: facts?.currentDashaLabel ?? null,
  };
}

export function buildAboutMePillars(
  facts: ExtractedVedicChartFacts
): KnowledgeAboutMePillars {
  const ascSign = facts.ascendantSign;
  const sunSign = facts.sunSign;
  const moonSign = facts.moonSign;
  const d9AscSign = facts.d9AscendantSign;

  return {
    ascendant: {
      key: 'ascendant',
      title: 'Lagna (Ascendant)',
      sign: ascSign,
      shortCue: ascSign
        ? `${ascSign} Rising · Outer path & vitality`
        : 'Birth-time chart lens',
      librarySlug: ascSign
        ? `vedic-ascendant-${ascSign.toLowerCase()}`
        : 'vedic-ascendant-foundations',
    },
    sun: {
      key: 'sun',
      title: 'Surya (Sun Sign)',
      sign: sunSign,
      shortCue: sunSign
        ? facts.sunHouse
          ? `${sunSign} · House ${facts.sunHouse} · Core purpose`
          : `${sunSign} · Core purpose`
        : 'Solar identity & direction',
      librarySlug: sunSign ? `vedic-sun-in-${sunSign.toLowerCase()}` : 'vedic-planet-sun',
    },
    moon: {
      key: 'moon',
      title: 'Chandra (Moon Sign)',
      sign: moonSign,
      shortCue: moonSign
        ? facts.moonNakshatra
          ? `${moonSign} · ${facts.moonNakshatra}`
          : `${moonSign} · Mind & emotional rhythm`
        : 'Emotional mind & instinct',
      librarySlug: moonSign ? `vedic-moon-in-${moonSign.toLowerCase()}` : 'vedic-planet-moon',
    },
    d9Ascendant: {
      key: 'd9Ascendant',
      title: 'D9 Navamsa Lagna',
      sign: d9AscSign,
      shortCue: d9AscSign
        ? `${d9AscSign} D9 · Inner dharma & bonds`
        : 'Deeper maturity & marriage lens',
      librarySlug: d9AscSign
        ? `vedic-d9-ascendant-${d9AscSign.toLowerCase()}`
        : 'vedic-divisional-d9',
    },
  };
}

function slugPart(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Deterministically computes exact candidate library slugs for a chart in <1 ms
 * so read endpoints only retrieve relevant libraries & linked videos instead of
 * scanning all 1,870+ taxonomy libraries and 3,500+ videos.
 */
export function computeTargetLibrarySlugsFromFacts(
  facts: ExtractedVedicChartFacts
): string[] {
  const slugs = new Set<string>();
  const add = (s: string | null | undefined) => {
    if (s) slugs.add(s);
  };

  if (facts.ascendantSign) {
    add(`vedic-ascendant-${slugPart(facts.ascendantSign)}`);
  }
  if (facts.ascendantNakshatra) {
    const ascNakSlug = slugPart(facts.ascendantNakshatra);
    add(`vedic-ascendant-nakshatra-${ascNakSlug}`);
    add(`vedic-ascendant-${ascNakSlug}`);
    if (facts.ascendantPada && facts.ascendantPada >= 1 && facts.ascendantPada <= 4) {
      add(`vedic-nakshatra-${ascNakSlug}-pada-${facts.ascendantPada}`);
    }
  }

  if (facts.ascendantLordHouse && facts.ascendantLordHouse >= 1 && facts.ascendantLordHouse <= 12) {
    add(`vedic-ascendant-lord-in-${HOUSE_ORDINALS[facts.ascendantLordHouse - 1]}-house`);
  }

  if (facts.ascendantLord) {
    const ascLordSlug = slugPart(facts.ascendantLord);
    const d1AscLord = facts.planets.find((p) => norm(p.name) === norm(facts.ascendantLord));
    if (d1AscLord?.nakshatra) {
      add(`vedic-${ascLordSlug}-in-nakshatra-${slugPart(d1AscLord.nakshatra)}`);
    }
    const d9AscLord = facts.d9Placements.find((d) => norm(d.planet) === norm(facts.ascendantLord));
    if (d9AscLord) {
      if (d9AscLord.house >= 1 && d9AscLord.house <= 12) {
        const ord = HOUSE_ORDINALS[d9AscLord.house - 1];
        add(`vedic-d9-${ascLordSlug}-in-${ord}-house`);
        add(`vedic-d1-1st-lord-in-d9-${ord}-house`);
        add(`vedic-d1-ascendant-lord-in-d9-${ord}-house`);
      }
      if (d9AscLord.sign) {
        const signSlug = slugPart(d9AscLord.sign);
        add(`vedic-d9-${ascLordSlug}-in-${signSlug}`);
        add(`vedic-d1-1st-lord-in-d9-${signSlug}`);
        add(`vedic-d1-ascendant-lord-in-d9-${signSlug}`);
      }
    }
  }

  for (const [h, sign] of facts.houseSigns.entries()) {
    if (h >= 1 && h <= 12 && sign) {
      add(`vedic-${slugPart(sign)}-in-${HOUSE_ORDINALS[h - 1]}-house`);
    }
  }

  for (const l of facts.houseLordPlacements) {
    if (l.lordOfHouse >= 1 && l.lordOfHouse <= 12 && l.inHouse >= 1 && l.inHouse <= 12) {
      add(
        `vedic-${HOUSE_ORDINALS[l.lordOfHouse - 1]}-lord-in-${HOUSE_ORDINALS[l.inHouse - 1]}-house`
      );
    }
  }

  for (const p of facts.planets) {
    const pSlug = slugPart(p.name);
    if (p.house >= 1 && p.house <= 12) {
      add(`vedic-${pSlug}-in-${HOUSE_ORDINALS[p.house - 1]}-house`);
    }
    if (p.sign) {
      add(`vedic-${pSlug}-in-${slugPart(p.sign)}`);
    }
    if (p.nakshatra) {
      const nSlug = slugPart(p.nakshatra);
      add(`vedic-${pSlug}-in-nakshatra-${nSlug}`);
      if (p.pada >= 1 && p.pada <= 4) {
        add(`vedic-nakshatra-${nSlug}-pada-${p.pada}`);
      }
    }
  }

  for (const pair of facts.conjunctions) {
    const [a, b] = pair.split('|');
    if (a && b) {
      add(`vedic-conjunction-${slugPart(a)}-${slugPart(b)}`);
      add(`vedic-conjunction-${slugPart(b)}-${slugPart(a)}`);
    }
  }

  for (const edge of facts.planetAspectsPlanet) {
    const [aspector, target] = edge.split('|');
    if (aspector && target) {
      add(`vedic-aspect-${slugPart(aspector)}-on-${slugPart(target)}`);
    }
  }

  for (const p of facts.retrogradePlanets) {
    add(`vedic-condition-retrograde-${slugPart(p)}`);
  }
  for (const p of facts.combustPlanets) {
    add(`vedic-condition-combust-${slugPart(p)}`);
  }
  for (const p of facts.vargottamaPlanets) {
    add(`vedic-condition-vargottama-${slugPart(p)}`);
  }
  for (const p of facts.gandantaPlanets) {
    add(`vedic-condition-gandanta-${slugPart(p)}`);
  }
  for (const p of facts.exaltedPlanets) {
    add(`vedic-condition-exalted-${slugPart(p)}`);
  }
  for (const p of facts.debilitatedPlanets) {
    add(`vedic-condition-debilitated-${slugPart(p)}`);
  }
  for (const p of facts.ownSignPlanets) {
    add(`vedic-condition-own-sign-${slugPart(p)}`);
  }
  for (const p of facts.pushkaraNavamshaPlanets) {
    add(`vedic-condition-pushkara-${slugPart(p)}`);
  }
  for (const p of facts.pushkaraBhagaPlanets) {
    add(`vedic-condition-pushkara-${slugPart(p)}`);
  }
  for (const p of facts.mrityuBhagaPlanets) {
    add(`vedic-condition-mrityu-bhaga-${slugPart(p)}`);
  }
  for (const p of facts.grahaYuddhaPlanets) {
    add(`vedic-condition-graha-yuddha-${slugPart(p)}`);
  }
  for (const p of facts.neechaBhangaPlanets) {
    add(`vedic-condition-neecha-bhanga-${slugPart(p)}`);
    add('vedic-yoga-neecha-bhanga-raja-yoga');
  }
  for (const p of facts.yogakarakaPlanets) {
    add(`vedic-role-yogakaraka-${slugPart(p)}`);
  }
  for (const kp of facts.karakaPlacements) {
    if (norm(kp.code) === 'ak' && kp.karakamshaSign) {
      add(`vedic-jaimini-karakamsha-${slugPart(kp.karakamshaSign)}`);
    }
  }

  for (const yKey of facts.detectedYogaKeys) {
    add(`vedic-yoga-${yKey}`);
  }

  if (facts.d9AscendantSign) {
    add(`vedic-d9-ascendant-${slugPart(facts.d9AscendantSign)}`);
  }
  if (facts.d9AscendantLordHouse && facts.d9AscendantLordHouse >= 1 && facts.d9AscendantLordHouse <= 12) {
    add(`vedic-d9-ascendant-lord-in-${HOUSE_ORDINALS[facts.d9AscendantLordHouse - 1]}-house`);
  }
  for (const d9p of facts.d9Placements) {
    const pSlug = slugPart(d9p.planet);
    if (d9p.house >= 1 && d9p.house <= 12) {
      add(`vedic-d9-${pSlug}-in-${HOUSE_ORDINALS[d9p.house - 1]}-house`);
    }
    if (d9p.sign) {
      add(`vedic-d9-${pSlug}-in-${slugPart(d9p.sign)}`);
    }
  }
  for (const d9Pair of facts.d9Conjunctions) {
    const [a, b] = d9Pair.split('|');
    if (a && b) {
      add(`vedic-d9-conjunction-${slugPart(a)}-${slugPart(b)}`);
      add(`vedic-d9-conjunction-${slugPart(b)}-${slugPart(a)}`);
    }
  }

  for (const d10p of facts.d10Placements) {
    if (d10p.house >= 1 && d10p.house <= 12) {
      add(`vedic-d10-${slugPart(d10p.planet)}-in-${HOUSE_ORDINALS[d10p.house - 1]}-house`);
    }
  }

  for (const [vCode, vPlacements] of facts.allVargaPlacements.entries()) {
    if (vCode === 'D1' || vCode === 'D9') continue;
    const vLower = vCode.toLowerCase();
    for (const vp of vPlacements) {
      const pSlug = slugPart(vp.planet);
      if (vp.house >= 1 && vp.house <= 12) {
        add(`vedic-${vLower}-${pSlug}-in-${HOUSE_ORDINALS[vp.house - 1]}-house`);
      }
      if (vp.sign) {
        add(`vedic-${vLower}-${pSlug}-in-${slugPart(vp.sign)}`);
      }
    }
  }

  if (facts.currentMahadasha) {
    add(`vedic-mahadasha-${slugPart(facts.currentMahadasha)}`);
    if (facts.currentAntardasha) {
      add(
        `vedic-dasha-${slugPart(facts.currentMahadasha)}-md-${slugPart(facts.currentAntardasha)}-ad`
      );
    }
  }

  return Array.from(slugs);
}

/**
 * Emits supporting foundational / entity / concept library slugs needed to hydrate
 * `Learn More` primers and `All Feed` chart-matched specialized videos (`feed_discovery` sweep)
 * without polluting `My Chart` (`By Library` / `topics`).
 */
export function computeLearnMoreFoundationSlugsFromFacts(
  facts: ExtractedVedicChartFacts
): string[] {
  const slugs = new Set<string>();
  const add = (s: string | null | undefined) => {
    if (s) slugs.add(s);
  };

  for (const coreSlug of [
    'vedic-ascendant-foundations',
    'vedic-concept-birth-chart-basics',
    'vedic-concept-kendra-houses',
    'vedic-concept-trikona-houses',
    'vedic-concept-dusthana-houses',
    'vedic-concept-upachaya-houses',
    'vedic-concept-functional-nature',
    'vedic-concept-maraka-planets',
    'vedic-concept-bhava-chalit',
    'vedic-concept-panchang-elements',
    'vedic-aspects-drishti-basics',
    'vedic-dispositor-chains',
    'vedic-ashtakavarga-sav-bav',
    'vedic-kp-sub-lord-basics',
    'vedic-kp-significators-ruling-planets',
    'vedic-jaimini-karakas',
    'vedic-jaimini-atmakaraka',
    'vedic-jaimini-amatyakaraka',
    'vedic-jaimini-darakaraka',
    'vedic-jaimini-arudha-lagna',
    'vedic-jaimini-upapada-lagna',
    'vedic-jaimini-chara-dasha',
    'vedic-dasha-sandhi',
    'vedic-pratyantardasha-principles',
    'vedic-divisional-d9',
    'vedic-divisional-d10',
    'vedic-divisional-d2',
    'vedic-divisional-d4',
    'vedic-divisional-d7',
    'vedic-divisional-d12',
    'vedic-divisional-d24',
    'vedic-divisional-d60',
    'vedic-mars-special-aspects',
    'vedic-jupiter-special-aspects',
    'vedic-saturn-special-aspects',
    'vedic-rahu-ketu-aspects',
    'vedic-role-yogakaraka',
    'vedic-role-maraka',
    'vedic-role-badhaka',
    'vedic-parivartana-yoga',
  ]) {
    add(coreSlug);
  }

  for (let h = 1; h <= 12; h++) {
    add(`vedic-house-${HOUSE_ORDINALS[h - 1]}`);
  }

  if (facts.ascendantSign) {
    add(`vedic-sign-${slugPart(facts.ascendantSign)}`);
  }
  if (facts.ascendantNakshatra) {
    add(`vedic-nakshatra-${slugPart(facts.ascendantNakshatra)}`);
  }
  if (facts.d9AscendantSign) {
    add(`vedic-sign-${slugPart(facts.d9AscendantSign)}`);
  }

  for (const p of facts.planets) {
    add(`vedic-planet-${slugPart(p.name)}`);
    if (p.sign) add(`vedic-sign-${slugPart(p.sign)}`);
    if (p.nakshatra) add(`vedic-nakshatra-${slugPart(p.nakshatra)}`);
  }
  for (const d9p of facts.d9Placements) {
    if (d9p.sign) add(`vedic-sign-${slugPart(d9p.sign)}`);
  }

  if (facts.retrogradePlanets.size > 0) add('vedic-condition-retrogression');
  if (facts.combustPlanets.size > 0) add('vedic-condition-combustion');
  if (facts.vargottamaPlanets.size > 0) add('vedic-condition-vargottama');
  if (facts.gandantaPlanets.size > 0 || facts.ascendantIsGandanta) add('vedic-condition-gandanta');
  if (facts.exaltedPlanets.size > 0) add('vedic-condition-exaltation');
  if (facts.debilitatedPlanets.size > 0) add('vedic-condition-debilitation');
  if (facts.ownSignPlanets.size > 0) add('vedic-condition-own-sign');
  if (facts.pushkaraNavamshaPlanets.size > 0 || facts.pushkaraBhagaPlanets.size > 0) {
    add('vedic-condition-pushkara');
  }
  if (facts.mrityuBhagaPlanets.size > 0) add('vedic-condition-mrityu-bhaga');
  if (facts.grahaYuddhaPlanets.size > 0) add('vedic-condition-graha-yuddha');
  if (facts.neechaBhangaPlanets.size > 0) add('vedic-condition-neecha-bhanga');
  if (facts.planetaryAvasthas.size > 0) add('vedic-condition-avasthas');

  return Array.from(slugs);
}

function hasSetPlanet(set: Set<string>, planetName: string | undefined): boolean {
  if (!planetName) return false;
  const target = norm(planetName);
  for (const item of set) {
    if (norm(item) === target) return true;
  }
  return false;
}

function hasPairInSet(set: Set<string>, a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false;
  const na = norm(a);
  const nb = norm(b);
  for (const entry of set) {
    const [x, y] = entry.split('|');
    if (!x || !y) continue;
    const nx = norm(x);
    const ny = norm(y);
    if ((nx === na && ny === nb) || (nx === nb && ny === na)) {
      return true;
    }
  }
  return false;
}

function hasDirectedEdgeInSet(
  set: Set<string>,
  from: string | undefined,
  to: string | number | undefined
): boolean {
  if (!from || to === undefined || to === null) return false;
  const nf = norm(from);
  const nt = norm(String(to));
  for (const entry of set) {
    const [x, y] = entry.split('|');
    if (norm(x) === nf && norm(y) === nt) {
      return true;
    }
  }
  return false;
}

function normalizeKarakaCodeInput(raw: string | undefined): string {
  const k = norm(raw);
  if (k === 'ak' || k === 'atmakaraka') return 'AK';
  if (k === 'amk' || k === 'amatyakaraka') return 'AmK';
  if (k === 'bk' || k === 'bhratrukaraka') return 'BK';
  if (k === 'mk' || k === 'matrikaraka') return 'MK';
  if (k === 'pk' || k === 'putrakaraka') return 'PK';
  if (k === 'gk' || k === 'gnatikaraka') return 'GK';
  if (k === 'dk' || k === 'darakaraka') return 'DK';
  return '';
}

function matchesSpecialPlanetCondition(
  facts: ExtractedVedicChartFacts,
  condRaw: string,
  planetName?: string
): boolean {
  const cond = norm(condRaw).replace(/-/g, '_');
  if (!cond) return false;
  const check = (set: Set<string>): boolean =>
    planetName ? hasSetPlanet(set, planetName) : set.size > 0;

  if (cond === 'retrograde' || cond === 'retrogression') return check(facts.retrogradePlanets);
  if (cond === 'combust' || cond === 'combustion') return check(facts.combustPlanets);
  if (cond === 'vargottama') return check(facts.vargottamaPlanets);
  if (cond === 'gandanta') {
    return planetName
      ? hasSetPlanet(facts.gandantaPlanets, planetName)
      : facts.gandantaPlanets.size > 0 || facts.ascendantIsGandanta;
  }
  if (cond === 'pushkara' || cond === 'pushkara_navamsha') {
    return check(facts.pushkaraNavamshaPlanets);
  }
  if (cond === 'pushkara_bhaga') return check(facts.pushkaraBhagaPlanets);
  if (cond === 'mrityu_bhaga' || cond === 'mrityu') return check(facts.mrityuBhagaPlanets);
  if (cond === 'graha_yuddha' || cond === 'planetary_war') return check(facts.grahaYuddhaPlanets);
  if (cond === 'neecha_bhanga') return check(facts.neechaBhangaPlanets);
  if (cond === 'exalted' || cond === 'exaltation') return check(facts.exaltedPlanets);
  if (cond === 'debilitated' || cond === 'debilitation') return check(facts.debilitatedPlanets);
  if (cond === 'own_sign') return check(facts.ownSignPlanets);
  if (
    cond === 'avastha' ||
    cond === 'avasthas' ||
    cond === 'baladi_avastha' ||
    cond === 'jagradadi' ||
    cond === 'jagradadi_avastha' ||
    cond === 'deeptaadi' ||
    cond === 'deeptaadi_avastha'
  ) {
    if (!planetName) return facts.planetaryAvasthas.size > 0;
    const pNorm = norm(planetName);
    for (const [k] of facts.planetaryAvasthas.entries()) {
      if (norm(k) === pNorm) return true;
    }
    return false;
  }
  return false;
}

function matchesFunctionalRole(
  facts: ExtractedVedicChartFacts,
  roleRaw: string,
  planetName?: string
): boolean {
  const role = norm(roleRaw).replace(/-/g, '_');
  if (!role) return false;
  const check = (set: Set<string>): boolean =>
    planetName ? hasSetPlanet(set, planetName) : set.size > 0;
  if (role === 'yogakaraka') return check(facts.yogakarakaPlanets);
  if (role === 'functional_benefic') return check(facts.functionalBeneficPlanets);
  if (role === 'functional_malefic') return check(facts.functionalMaleficPlanets);
  if (role === 'maraka') return check(facts.marakaPlanets);
  if (role === 'badhaka') return check(facts.badhakaPlanets);
  return false;
}

/**
 * Evaluates one structured applicability clause against extracted Vedic chart facts.
 * Strictly isolates D9 Navamsa from D1 Rashi and fails closed on unknown/incomplete predicates.
 */
export function evaluateClauseAgainstChart(
  clause: KnowledgeApplicabilityClause,
  facts: ExtractedVedicChartFacts
): boolean {
  if (!clause || !clause.kind) return false;

  // Optional ascendant constraint attached alongside a placement/compound clause
  if (
    clause.ascendantSign &&
    clause.kind !== 'ascendant' &&
    clause.kind !== 'divisional_ascendant' &&
    (!facts.ascendantSign || norm(facts.ascendantSign) !== norm(clause.ascendantSign))
  ) {
    return false;
  }

  // Phase B1 Extensible Compound Relational Clauses (evaluated before D9/D10 legacy guards)
  if (clause.kind === 'cross_varga_lord') {
    const lordH = clause.lordOfHouse;
    if (!lordH || lordH < 1 || lordH > 12) return false;
    const targetVarga = (clause.targetVarga || clause.divisionalChart || 'D9').toUpperCase();
    const expectedH = clause.vargaHouse ?? clause.inHouse ?? clause.house;
    if (!expectedH && !clause.sign) return false;
    let hit = facts.d1LordInVargaHouse.find(
      (entry) => entry.d1House === lordH && entry.varga === targetVarga
    );
    if (!hit) {
      const hl = facts.houseLordPlacements.find((l) => l.lordOfHouse === lordH);
      const vp = hl
        ? facts.allVargaPlacements.get(targetVarga)?.find((p) => p.planet === hl.lordPlanet)
        : undefined;
      if (hl && vp) {
        hit = {
          d1House: lordH,
          lordPlanet: hl.lordPlanet,
          varga: targetVarga,
          vargaHouse: vp.house,
          vargaSign: vp.sign,
          indexKey: `d1_${lordH}l_in_${targetVarga.toLowerCase()}_h${vp.house}`,
          factRef: `fact:cross_varga:d1_${lordH}l:${targetVarga.toLowerCase()}`,
        };
      }
    }
    if (!hit) return false;
    if (clause.planet && norm(hit.lordPlanet) !== norm(clause.planet)) return false;
    if (expectedH && hit.vargaHouse !== expectedH) return false;
    if (clause.sign && norm(hit.vargaSign) !== norm(clause.sign)) return false;
    return true;
  }

  if (clause.kind === 'varga_lord_d1_nakshatra') {
    const targetVarga = (clause.divisionalChart || clause.targetVarga || 'D9').toUpperCase();
    const vargaH = clause.lordOfHouse ?? clause.vargaHouse ?? clause.house;
    if (!vargaH || vargaH < 1 || vargaH > 12 || !clause.nakshatra) return false;
    const hit = facts.vargaLordD1Nakshatra.find(
      (entry) => entry.varga === targetVarga && entry.vargaHouse === vargaH
    );
    if (!hit) return false;
    if (clause.planet && norm(hit.lordPlanet) !== norm(clause.planet)) return false;
    if (norm(hit.d1Nakshatra) !== norm(clause.nakshatra)) return false;
    if (clause.pada && hit.d1Pada !== clause.pada) return false;
    return true;
  }

  if (clause.kind === 'karaka_in_varga') {
    const canonicalCode = normalizeKarakaCodeInput(
      clause.karakaCode || clause.methodTag || clause.condition
    );
    if (!canonicalCode) return false;
    const entry = facts.karakaPlacements.find((k) => norm(k.code) === norm(canonicalCode));
    if (!entry) return false;
    if (clause.planet && norm(entry.planet) !== norm(clause.planet)) return false;

    const targetVarga = (clause.targetVarga || clause.divisionalChart || 'D1').toUpperCase();
    const expectedH = clause.vargaHouse ?? clause.inHouse ?? clause.house;
    if (!expectedH && !clause.sign && !clause.nakshatra) return false;

    if (targetVarga === 'KARAKAMSHA') {
      if (!entry.karakamshaSign) return false;
      if (clause.sign && norm(entry.karakamshaSign) !== norm(clause.sign)) return false;
      return !clause.nakshatra;
    }
    if (targetVarga === 'D1') {
      if (expectedH && entry.d1House !== expectedH) return false;
      if (clause.sign && norm(entry.d1Sign) !== norm(clause.sign)) return false;
      if (clause.nakshatra && norm(entry.d1Nakshatra) !== norm(clause.nakshatra)) return false;
      if (clause.pada && entry.d1Pada !== clause.pada) return false;
      return true;
    }
    // Divisional vargas (D9, D10, etc.) stay strictly sign & house level — never fabricate varga nakshatras
    if (clause.nakshatra) return false;
    if (targetVarga === 'D9') {
      if (expectedH && entry.d9House !== expectedH) return false;
      if (clause.sign && norm(entry.d9Sign) !== norm(clause.sign)) return false;
      return entry.d9House > 0 || Boolean(entry.d9Sign);
    }
    const vPlacements = facts.allVargaPlacements.get(targetVarga);
    const vp = vPlacements?.find((x) => norm(x.planet) === norm(entry.planet));
    if (!vp) return false;
    if (expectedH && vp.house !== expectedH) return false;
    if (clause.sign && norm(vp.sign) !== norm(clause.sign)) return false;
    return true;
  }

  if (clause.kind === 'aspect_relationship') {
    const p1 = clause.planet;
    if (!p1) return false;
    const p2 = clause.targetPlanet || clause.secondaryPlanet;
    if (clause.mutualAspect) {
      return Boolean(p2 && hasPairInSet(facts.mutualAspects, p1, p2));
    }
    if (p2) {
      return hasDirectedEdgeInSet(facts.planetAspectsPlanet, p1, p2);
    }
    const targetH = clause.targetHouse ?? clause.house;
    if (targetH) {
      return hasDirectedEdgeInSet(facts.planetAspectsHouse, p1, targetH);
    }
    return false;
  }

  if (clause.kind === 'special_condition') {
    const condRaw = clause.planetCondition || clause.condition || '';
    const roleRaw = clause.functionalRole || '';
    if (!condRaw && !roleRaw) return false;

    let targetPlanet = clause.planet;
    if (!targetPlanet && clause.lordOfHouse) {
      const hl = facts.houseLordPlacements.find((l) => l.lordOfHouse === clause.lordOfHouse);
      if (!hl) return false;
      targetPlanet = hl.lordPlanet;
    }

    if (targetPlanet) {
      if (condRaw && !matchesSpecialPlanetCondition(facts, condRaw, targetPlanet)) return false;
      if (roleRaw && !matchesFunctionalRole(facts, roleRaw, targetPlanet)) return false;
      return true;
    }

    if (condRaw && roleRaw) {
      return facts.planets.some(
        (p) =>
          matchesSpecialPlanetCondition(facts, condRaw, p.name) &&
          matchesFunctionalRole(facts, roleRaw, p.name)
      );
    }
    if (condRaw) return matchesSpecialPlanetCondition(facts, condRaw);
    return matchesFunctionalRole(facts, roleRaw);
  }

  const div = clause.divisionalChart ? clause.divisionalChart.toUpperCase() : null;
  const isLegacyDivKind =
    clause.kind === 'divisional_ascendant' ||
    clause.kind === 'divisional_lordship' ||
    clause.kind === 'divisional_conjunction';

  if (clause.kind === 'divisional_concept') {
    const targetDiv = div || 'D9';
    if (targetDiv === 'D9') {
      return Boolean(
        facts.d9AscendantSign ||
          facts.d9Placements.length > 0 ||
          facts.allVargaPlacements.has('D9') ||
          facts.ascendantSign ||
          facts.planets.length > 0
      );
    }
    return Boolean(
      facts.allVargaPlacements.has(targetDiv) ||
        facts.ascendantSign ||
        facts.planets.length > 0
    );
  }

  if (div === 'D9' || (!div && isLegacyDivKind)) {
    switch (clause.kind) {
      case 'divisional_ascendant':
      case 'ascendant': {
        const targetSign = clause.ascendantSign || clause.sign;
        return Boolean(targetSign && facts.d9AscendantSign && norm(facts.d9AscendantSign) === norm(targetSign));
      }
      case 'divisional_lordship':
      case 'ascendant_lord':
      case 'house_lordship': {
        const lordH = clause.lordOfHouse ?? 1;
        const inH = clause.inHouse ?? clause.house;
        if (!inH) return false;
        return facts.d9HouseLordships.some(
          (l) => l.lordOfHouse === lordH && l.inHouse === inH
        );
      }
      case 'divisional_conjunction':
      case 'conjunction': {
        const list =
          Array.isArray(clause.planets) && clause.planets.length >= 2
            ? clause.planets
            : clause.planet && clause.secondaryPlanet
            ? [clause.planet, clause.secondaryPlanet]
            : [];
        if (list.length < 2) return false;
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            if (!hasPairInSet(facts.d9Conjunctions, list[i], list[j])) return false;
          }
        }
        if (clause.house) {
          for (const pn of list) {
            const d9p = facts.d9Placements.find((x) => norm(x.planet) === norm(pn));
            if (!d9p || d9p.house !== clause.house) return false;
          }
        }
        if (clause.sign) {
          for (const pn of list) {
            const d9p = facts.d9Placements.find((x) => norm(x.planet) === norm(pn));
            if (!d9p || norm(d9p.sign) !== norm(clause.sign)) return false;
          }
        }
        return true;
      }
      case 'divisional_placement':
      case 'planet_house':
      case 'planet_sign': {
        if (!clause.planet) return false;
        const d9p = facts.d9Placements.find((x) => norm(x.planet) === norm(clause.planet));
        if (!d9p) return false;
        if (!clause.house && !clause.sign) return false;
        if (clause.house && d9p.house !== clause.house) return false;
        if (clause.sign && norm(d9p.sign) !== norm(clause.sign)) return false;
        return true;
      }
      default:
        return false;
    }
  }

  // Strictly isolate D10, D2, D4, D7, D12, D24, D60 and other divisional charts from D1
  if (div && div !== 'D1') {
    const vPlacements =
      facts.allVargaPlacements.get(div) ||
      (div === 'D10'
        ? facts.d10Placements.map((p) => ({
            ...p,
            signIndex: Math.max(0, SIGNS.findIndex((s) => norm(s) === norm(p.sign))),
          }))
        : undefined);
    if (!vPlacements || vPlacements.length === 0) return false;

    if (
      clause.kind === 'divisional_placement' ||
      clause.kind === 'planet_house' ||
      clause.kind === 'planet_sign'
    ) {
      if (!clause.planet) return false;
      const vp = vPlacements.find((x) => norm(x.planet) === norm(clause.planet));
      if (!vp) return false;
      if (!clause.house && !clause.sign) return false;
      if (clause.house && vp.house !== clause.house) return false;
      if (clause.sign && norm(vp.sign) !== norm(clause.sign)) return false;
      return true;
    }

    if (clause.kind === 'divisional_conjunction' || clause.kind === 'conjunction') {
      const list =
        Array.isArray(clause.planets) && clause.planets.length >= 2
          ? clause.planets
          : clause.planet && clause.secondaryPlanet
          ? [clause.planet, clause.secondaryPlanet]
          : [];
      if (list.length < 2) return false;
      const mapped = list.map((pn) => vPlacements.find((x) => norm(x.planet) === norm(pn)));
      if (mapped.some((x) => !x)) return false;
      const firstHouse = mapped[0]!.house;
      if (!mapped.every((x) => x!.house === firstHouse)) return false;
      if (clause.house && firstHouse !== clause.house) return false;
      if (clause.sign && !mapped.every((x) => norm(x!.sign) === norm(clause.sign))) return false;
      return true;
    }

    return false;
  }

  // Optional ascendant constraint attached alongside a placement clause
  if (
    clause.ascendantSign &&
    clause.kind !== 'ascendant' &&
    (!facts.ascendantSign || norm(facts.ascendantSign) !== norm(clause.ascendantSign))
  ) {
    return false;
  }

  switch (clause.kind) {
    case 'ascendant': {
      const target = clause.ascendantSign || clause.sign;
      return Boolean(target && facts.ascendantSign && norm(facts.ascendantSign) === norm(target));
    }
    case 'ascendant_nakshatra': {
      if (!clause.nakshatra || !facts.ascendantNakshatra) return false;
      if (norm(facts.ascendantNakshatra) !== norm(clause.nakshatra)) return false;
      if (clause.pada && facts.ascendantPada !== clause.pada) return false;
      return true;
    }
    case 'ascendant_lord': {
      const inH = clause.inHouse ?? clause.house;
      return Boolean(inH && facts.ascendantLordHouse === inH);
    }
    case 'ascendant_conditional': {
      if (
        clause.ascendantSign &&
        (!facts.ascendantSign || norm(facts.ascendantSign) !== norm(clause.ascendantSign))
      ) {
        return false;
      }
      if (clause.lordOfHouse || clause.inHouse) {
        const lh = clause.lordOfHouse ?? 1;
        const ih = clause.inHouse ?? clause.house;
        if (ih) {
          if (!facts.houseLordPlacements.some((l) => l.lordOfHouse === lh && l.inHouse === ih)) {
            return false;
          }
        } else if (!facts.houseLordPlacements.some((l) => l.lordOfHouse === lh)) {
          return false;
        }
      }
      if (clause.planet) {
        const p = facts.planets.find((x) => norm(x.name) === norm(clause.planet));
        if (!p) return false;
        if (clause.house && !clause.lordOfHouse && !clause.inHouse && p.house !== clause.house) {
          return false;
        }
        if (clause.sign && norm(p.sign) !== norm(clause.sign)) return false;
        if (clause.nakshatra && norm(p.nakshatra) !== norm(clause.nakshatra)) return false;
        if (clause.pada && p.pada !== clause.pada) return false;
      } else if (clause.sign && clause.house && !clause.lordOfHouse) {
        const hs = facts.houseSigns.get(clause.house);
        if (!hs || norm(hs) !== norm(clause.sign)) return false;
      }
      if (clause.condition && !matchesSpecialPlanetCondition(facts, clause.condition, clause.planet)) {
        return false;
      }
      if (clause.yogaName && !facts.detectedYogaKeys.has(slugifyYogaKey(clause.yogaName))) {
        return false;
      }
      return Boolean(
        clause.ascendantSign ||
          clause.planet ||
          clause.lordOfHouse ||
          clause.condition ||
          clause.yogaName
      );
    }
    case 'house_lordship': {
      const lordH = clause.lordOfHouse;
      const inH = clause.inHouse ?? clause.house;
      if (!lordH || !inH) return false;
      return facts.houseLordPlacements.some(
        (l) => l.lordOfHouse === lordH && l.inHouse === inH
      );
    }
    case 'planet_house': {
      if (!clause.planet || !clause.house) return false;
      const p = facts.planets.find((x) => norm(x.name) === norm(clause.planet));
      if (!p || p.house !== clause.house) return false;
      if (clause.sign && norm(p.sign) !== norm(clause.sign)) return false;
      return true;
    }
    case 'planet_sign': {
      if (!clause.planet || !clause.sign) return false;
      const p = facts.planets.find((x) => norm(x.name) === norm(clause.planet));
      if (!p || norm(p.sign) !== norm(clause.sign)) return false;
      if (clause.house && p.house !== clause.house) return false;
      return true;
    }
    case 'sign_house': {
      if (!clause.sign || !clause.house) return false;
      const houseSign = facts.houseSigns.get(clause.house);
      return Boolean(houseSign && norm(houseSign) === norm(clause.sign));
    }
    case 'planet_nakshatra': {
      if (!clause.planet || !clause.nakshatra) return false;
      const p = facts.planets.find((x) => norm(x.name) === norm(clause.planet));
      if (!p || norm(p.nakshatra) !== norm(clause.nakshatra)) return false;
      if (clause.pada && p.pada !== clause.pada) return false;
      return true;
    }
    case 'nakshatra': {
      if (!clause.nakshatra) return false;
      return facts.planets.some((p) => norm(p.nakshatra) === norm(clause.nakshatra));
    }
    case 'nakshatra_pada': {
      if (!clause.nakshatra || !clause.pada) return false;
      return facts.planets.some(
        (p) => norm(p.nakshatra) === norm(clause.nakshatra) && p.pada === clause.pada
      );
    }
    case 'conjunction': {
      const list =
        Array.isArray(clause.planets) && clause.planets.length >= 2
          ? clause.planets
          : clause.planet && clause.secondaryPlanet
          ? [clause.planet, clause.secondaryPlanet]
          : [];
      if (list.length < 2) return false;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          if (!hasPairInSet(facts.conjunctions, list[i], list[j])) return false;
        }
      }
      if (clause.house) {
        for (const pn of list) {
          const p = facts.planets.find((x) => norm(x.name) === norm(pn));
          if (!p || p.house !== clause.house) return false;
        }
      }
      if (clause.sign) {
        for (const pn of list) {
          const p = facts.planets.find((x) => norm(x.name) === norm(pn));
          if (!p || norm(p.sign) !== norm(clause.sign)) return false;
        }
      }
      return true;
    }
    case 'aspect': {
      const aspector = clause.planet;
      if (!aspector) return false;
      const targetPlanet = clause.targetPlanet || clause.secondaryPlanet;
      if (targetPlanet) {
        return hasDirectedEdgeInSet(facts.planetAspectsPlanet, aspector, targetPlanet);
      }
      const targetHouse = clause.targetHouse || clause.house;
      if (targetHouse) {
        return hasDirectedEdgeInSet(facts.planetAspectsHouse, aspector, targetHouse);
      }
      return facts.planets.some((p) => norm(p.name) === norm(aspector));
    }
    case 'condition': {
      const cond = norm(clause.condition);
      const pName = clause.planet;
      return matchesSpecialPlanetCondition(facts, cond, pName);
    }
    case 'jaimini': {
      const tag = norm(clause.karakaCode || clause.methodTag || clause.condition);
      const karakaCode = normalizeKarakaCodeInput(tag);
      if (karakaCode) {
        const entry = facts.karakaPlacements.find((k) => norm(k.code) === norm(karakaCode));
        if (entry) {
          return clause.planet ? norm(entry.planet) === norm(clause.planet) : true;
        }
        if (karakaCode === 'AK' && facts.atmakaraka) {
          return clause.planet ? norm(facts.atmakaraka) === norm(clause.planet) : true;
        }
        if (karakaCode === 'AmK' && facts.amatyakaraka) {
          return clause.planet ? norm(facts.amatyakaraka) === norm(clause.planet) : true;
        }
        if (karakaCode === 'DK' && facts.darakaraka) {
          return clause.planet ? norm(facts.darakaraka) === norm(clause.planet) : true;
        }
        return false;
      }
      return Boolean(facts.ascendantSign || facts.planets.length > 0);
    }
    case 'exchange':
      return facts.hasParivartana;
    case 'yoga_dosha':
      return Boolean(clause.yogaName && facts.detectedYogaKeys.has(slugifyYogaKey(clause.yogaName)));
    case 'mahadasha':
      return Boolean(
        clause.dashaPlanet &&
          facts.currentMahadasha &&
          norm(clause.dashaPlanet) === norm(facts.currentMahadasha)
      );
    case 'mahadasha_antardasha':
      return Boolean(
        clause.dashaPlanet &&
          clause.antardashaPlanet &&
          facts.currentMahadasha &&
          facts.currentAntardasha &&
          norm(clause.dashaPlanet) === norm(facts.currentMahadasha) &&
          norm(clause.antardashaPlanet) === norm(facts.currentAntardasha)
      );
    case 'planet':
      return Boolean(clause.planet && facts.planets.some((p) => norm(p.name) === norm(clause.planet)));
    case 'sign':
      return Boolean(
        clause.sign &&
          (norm(facts.ascendantSign) === norm(clause.sign) ||
            facts.planets.some((p) => norm(p.sign) === norm(clause.sign)))
      );
    case 'house':
      return Boolean(
        clause.house && clause.house >= 1 && clause.house <= 12 && facts.houseSigns.has(clause.house)
      );
    case 'concept':
    case 'dispositor':
    case 'ashtakavarga':
    case 'kp':
      return Boolean(facts.ascendantSign || facts.planets.length > 0);
    case 'transit':
    default:
      return false;
  }
}

export type KnowledgeVideoEvaluationMode = 'exact_topic' | 'feed_discovery';

function normalizeSignatureDivision(raw?: string | null, fallbackDiv = 'D1'): string {
  const cleaned = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return cleaned || fallbackDiv;
}

function normalizeConditionToken(raw?: string | null): string {
  const c = norm(raw).replace(/-/g, '_');
  if (!c) return '';
  if (c === 'exaltation' || c === 'exalted') return 'exalted';
  if (c === 'debilitation' || c === 'debilitated') return 'debilitated';
  if (c === 'retrogression' || c === 'retrograde') return 'retrograde';
  if (c === 'combustion' || c === 'combust') return 'combust';
  if (c === 'own_sign') return 'own_sign';
  if (c === 'mrityu' || c === 'mrityu_bhaga') return 'mrityu_bhaga';
  if (c === 'planetary_war' || c === 'graha_yuddha') return 'graha_yuddha';
  if (c === 'pushkara' || c === 'pushkara_navamsha') return 'pushkara_navamsha';
  if (
    c === 'avastha' ||
    c === 'avasthas' ||
    c === 'baladi_avastha' ||
    c === 'jagradadi' ||
    c === 'jagradadi_avastha' ||
    c === 'deeptaadi' ||
    c === 'deeptaadi_avastha'
  ) {
    return 'avastha';
  }
  return c;
}

function normalizeFunctionalRoleToken(raw?: string | null): string {
  const r = norm(raw).replace(/-/g, '_').replace(/\s+/g, '_');
  if (!r) return '';
  return r.startsWith('badhak') ? 'badhaka' : r;
}

function isGeneralConceptLibrarySpec(spec?: KnowledgeMatchSpec | null): boolean {
  if (!spec || !spec.kind) return true;
  switch (spec.kind) {
    case 'concept':
    case 'planet':
    case 'house':
    case 'sign':
    case 'nakshatra':
    case 'divisional_concept':
    case 'dasha_concept':
    case 'dispositor':
    case 'ashtakavarga':
    case 'kp':
    case 'transit_concept':
      return true;
    case 'condition':
      return !spec.planet && !spec.ascendantSign;
    case 'jaimini':
      return !spec.planet && !spec.ascendantSign;
    case 'exchange':
      return (
        !spec.planet &&
        !spec.secondaryPlanet &&
        (!Array.isArray(spec.planets) || spec.planets.length === 0) &&
        !spec.ascendantSign
      );
    case 'aspect':
      return (
        !spec.targetPlanet &&
        !spec.secondaryPlanet &&
        !spec.targetHouse &&
        !spec.house &&
        !spec.ascendantSign
      );
    case 'special_condition':
      return !spec.planet && !spec.lordOfHouse && !spec.ascendantSign;
    default:
      return false;
  }
}

type SignatureLikeInput = Pick<
  KnowledgeMatchSpec,
  | 'kind'
  | 'divisionalChart'
  | 'targetVarga'
  | 'planet'
  | 'secondaryPlanet'
  | 'planets'
  | 'house'
  | 'inHouse'
  | 'vargaHouse'
  | 'lordOfHouse'
  | 'sign'
  | 'ascendantSign'
  | 'nakshatra'
  | 'pada'
  | 'condition'
  | 'planetCondition'
  | 'functionalRole'
  | 'karakaCode'
  | 'mutualAspect'
  | 'targetHouse'
  | 'targetPlanet'
  | 'yogaName'
  | 'dashaPlanet'
  | 'antardashaPlanet'
  | 'methodTag'
  | 'conceptKey'
>;

function extractTokensFromSingleSpecOrClause(c: SignatureLikeInput): Set<string> | null {
  if (!c || !c.kind) return null;
  const tokens = new Set<string>();
  const isDivKind =
    c.kind === 'divisional_ascendant' ||
    c.kind === 'divisional_lordship' ||
    c.kind === 'divisional_conjunction' ||
    c.kind === 'divisional_placement' ||
    c.kind === 'divisional_concept';
  const div = normalizeSignatureDivision(c.divisionalChart, isDivKind ? 'D9' : 'D1');

  if (
    c.ascendantSign &&
    c.kind !== 'ascendant' &&
    c.kind !== 'divisional_ascendant' &&
    c.kind !== 'ascendant_conditional'
  ) {
    tokens.add(`asc_cond:${norm(c.ascendantSign)}`);
  }

  switch (c.kind) {
    case 'ascendant': {
      const s = norm(c.ascendantSign || c.sign);
      if (!s) return null;
      tokens.add(`ascendant:${div}:${s}`);
      break;
    }
    case 'divisional_ascendant': {
      const d = normalizeSignatureDivision(c.divisionalChart, 'D9');
      const s = norm(c.ascendantSign || c.sign);
      if (!s) return null;
      tokens.add(`ascendant:${d}:${s}`);
      break;
    }
    case 'ascendant_nakshatra': {
      const nak = norm(c.nakshatra);
      if (!nak) return null;
      tokens.add(`asc_nak:${div}:${nak}`);
      if (c.pada) tokens.add(`asc_nak_pada:${c.pada}`);
      break;
    }
    case 'ascendant_lord': {
      const inH = c.inHouse ?? c.house;
      tokens.add(inH ? `lordship:${div}:1->${inH}` : `lordship_bare:${div}:1`);
      if (c.sign) tokens.add(`lordship_sign:${norm(c.sign)}`);
      if (c.planet) tokens.add(`lordship_planet:${norm(c.planet)}`);
      break;
    }
    case 'house_lordship': {
      const lordH = c.lordOfHouse;
      const inH = c.inHouse ?? c.house;
      if (!lordH) return null;
      tokens.add(inH ? `lordship:${div}:${lordH}->${inH}` : `lordship_bare:${div}:${lordH}`);
      if (c.sign) tokens.add(`lordship_sign:${norm(c.sign)}`);
      if (c.planet) tokens.add(`lordship_planet:${norm(c.planet)}`);
      break;
    }
    case 'divisional_lordship': {
      const d = normalizeSignatureDivision(c.divisionalChart, 'D9');
      const lordH = c.lordOfHouse ?? 1;
      const inH = c.inHouse ?? c.house;
      tokens.add(inH ? `lordship:${d}:${lordH}->${inH}` : `lordship_bare:${d}:${lordH}`);
      if (c.sign) tokens.add(`lordship_sign:${norm(c.sign)}`);
      if (c.planet) tokens.add(`lordship_planet:${norm(c.planet)}`);
      break;
    }
    case 'ascendant_conditional': {
      const hasOther = Boolean(
        c.planet ||
          c.house ||
          c.sign ||
          c.lordOfHouse ||
          c.inHouse ||
          c.condition ||
          c.yogaName ||
          c.nakshatra
      );
      if (c.ascendantSign) {
        tokens.add(
          hasOther ? `asc_cond:${norm(c.ascendantSign)}` : `ascendant:${div}:${norm(c.ascendantSign)}`
        );
      }
      if (c.lordOfHouse || c.inHouse) {
        const lh = c.lordOfHouse ?? 1;
        const ih = c.inHouse ?? c.house;
        tokens.add(ih ? `lordship:${div}:${lh}->${ih}` : `lordship_bare:${div}:${lh}`);
      }
      if (c.planet && c.house) tokens.add(`planet_house:${div}:${norm(c.planet)}:${c.house}`);
      if (c.planet && c.sign) tokens.add(`planet_sign:${div}:${norm(c.planet)}:${norm(c.sign)}`);
      if (c.planet && c.nakshatra) {
        tokens.add(`planet_nakshatra:${div}:${norm(c.planet)}:${norm(c.nakshatra)}`);
      }
      if (c.pada) tokens.add(`planet_nak_pada:${norm(c.planet || '')}:${c.pada}`);
      if (c.condition) {
        tokens.add(`cond:${div}:${norm(c.planet) || 'any'}:${normalizeConditionToken(c.condition)}`);
      }
      if (c.yogaName) tokens.add(`yoga:${div}:${slugifyYogaKey(c.yogaName)}`);
      break;
    }
    case 'planet_house': {
      const p = norm(c.planet);
      if (!p || !c.house) return null;
      tokens.add(`planet_house:${div}:${p}:${c.house}`);
      if (c.sign) tokens.add(`planet_sign:${div}:${p}:${norm(c.sign)}`);
      break;
    }
    case 'planet_sign': {
      const p = norm(c.planet);
      const s = norm(c.sign);
      if (!p || !s) return null;
      tokens.add(`planet_sign:${div}:${p}:${s}`);
      if (c.house) tokens.add(`planet_house:${div}:${p}:${c.house}`);
      break;
    }
    case 'divisional_placement': {
      const d = normalizeSignatureDivision(c.divisionalChart, 'D9');
      const p = norm(c.planet);
      if (!p || (!c.house && !c.sign)) return null;
      if (c.house) tokens.add(`planet_house:${d}:${p}:${c.house}`);
      if (c.sign) tokens.add(`planet_sign:${d}:${p}:${norm(c.sign)}`);
      break;
    }
    case 'sign_house': {
      const s = norm(c.sign);
      if (!s || !c.house) return null;
      tokens.add(`sign_house:${div}:${s}:${c.house}`);
      break;
    }
    case 'planet_nakshatra': {
      const p = norm(c.planet);
      const nak = norm(c.nakshatra);
      if (!p || !nak) return null;
      tokens.add(`planet_nakshatra:${div}:${p}:${nak}`);
      if (c.pada) tokens.add(`planet_nak_pada:${p}:${c.pada}`);
      break;
    }
    case 'nakshatra': {
      const nak = norm(c.nakshatra);
      if (!nak) return null;
      tokens.add(`nakshatra:${div}:${nak}`);
      break;
    }
    case 'nakshatra_pada': {
      const nak = norm(c.nakshatra);
      if (!nak || !c.pada) return null;
      tokens.add(`nakshatra_pada:${div}:${nak}:${c.pada}`);
      break;
    }
    case 'conjunction':
    case 'divisional_conjunction': {
      const d = normalizeSignatureDivision(
        c.divisionalChart,
        c.kind === 'divisional_conjunction' ? 'D9' : 'D1'
      );
      const rawList =
        Array.isArray(c.planets) && c.planets.length >= 2
          ? c.planets
          : c.planet && c.secondaryPlanet
          ? [c.planet, c.secondaryPlanet]
          : [];
      const sortedUnique = Array.from(new Set(rawList.map((x) => norm(x)).filter(Boolean))).sort();
      if (sortedUnique.length < 2) return null;
      tokens.add(`conjunction:${d}:${sortedUnique.join('+')}`);
      if (c.house) tokens.add(`conjunction_house:${d}:${c.house}`);
      if (c.sign) tokens.add(`conjunction_sign:${d}:${norm(c.sign)}`);
      if (c.nakshatra) tokens.add(`conjunction_nakshatra:${norm(c.nakshatra)}`);
      break;
    }
    case 'aspect':
    case 'aspect_relationship': {
      const aspector = norm(c.planet);
      const targetP = norm(c.targetPlanet || c.secondaryPlanet);
      const targetH = c.targetHouse ?? c.house;
      if (aspector && targetP) {
        if (c.mutualAspect) {
          const sorted = [aspector, targetP].sort();
          tokens.add(`aspect_mutual:${div}:${sorted[0]}+${sorted[1]}`);
        } else {
          tokens.add(`aspect_planet:${div}:${aspector}->${targetP}`);
        }
        if (targetH) tokens.add(`aspect_target_house:${div}:${targetH}`);
        if (c.sign) tokens.add(`aspect_target_sign:${div}:${norm(c.sign)}`);
      } else if (aspector && targetH) {
        tokens.add(`aspect_house:${div}:${aspector}->${targetH}`);
        if (c.sign) tokens.add(`aspect_target_sign:${div}:${norm(c.sign)}`);
      } else if (aspector) {
        tokens.add(`aspect_planet_any:${div}:${aspector}`);
      } else {
        tokens.add('aspect_general');
      }
      break;
    }
    case 'condition': {
      const cond = normalizeConditionToken(c.condition || c.planetCondition);
      if (!cond) return null;
      const p = norm(c.planet) || 'any';
      tokens.add(`cond:${div}:${p}:${cond}`);
      break;
    }
    case 'special_condition': {
      const cond = normalizeConditionToken(c.planetCondition || c.condition);
      const role = normalizeFunctionalRoleToken(c.functionalRole);
      const target = norm(c.planet) || (c.lordOfHouse ? `${c.lordOfHouse}l` : 'any');
      if (cond) tokens.add(`cond:${div}:${target}:${cond}`);
      if (role) tokens.add(`role:${div}:${target}:${role}`);
      break;
    }
    case 'yoga_dosha': {
      const yk = c.yogaName ? slugifyYogaKey(c.yogaName) : '';
      if (!yk) return null;
      tokens.add(`yoga:${div}:${yk}`);
      if (c.house) tokens.add(`yoga_house:${div}:${c.house}`);
      if (c.sign) tokens.add(`yoga_sign:${div}:${norm(c.sign)}`);
      break;
    }
    case 'mahadasha': {
      const md = norm(c.dashaPlanet);
      if (!md) return null;
      tokens.add(`dasha_md:${md}`);
      break;
    }
    case 'mahadasha_antardasha': {
      const md = norm(c.dashaPlanet);
      const ad = norm(c.antardashaPlanet);
      if (md) tokens.add(`dasha_md:${md}`);
      if (ad) tokens.add(`dasha_ad:${ad}`);
      break;
    }
    case 'jaimini': {
      const kCode = normalizeKarakaCodeInput(c.karakaCode || c.methodTag || c.condition);
      const tag = kCode ? kCode.toLowerCase() : norm(c.methodTag || c.condition);
      if (!tag) return null;
      const p = norm(c.planet);
      tokens.add(`jaimini:${tag}${p ? `:${p}` : ''}`);
      break;
    }
    case 'karaka_in_varga': {
      const kCode =
        normalizeKarakaCodeInput(c.karakaCode || c.methodTag || c.condition) || norm(c.methodTag);
      const tv = normalizeSignatureDivision(c.targetVarga || c.divisionalChart, 'D1');
      const vh = c.vargaHouse ?? c.inHouse ?? c.house;
      if (!kCode) return null;
      tokens.add(
        `karaka_in_varga:${kCode}:${tv}${c.planet ? `:${norm(c.planet)}` : ''}${vh ? `:h${vh}` : ''}${
          c.sign ? `:${norm(c.sign)}` : ''
        }${c.nakshatra ? `:${norm(c.nakshatra)}` : ''}`
      );
      break;
    }
    case 'cross_varga_lord': {
      const tv = normalizeSignatureDivision(c.targetVarga || c.divisionalChart, 'D9');
      const lordH = c.lordOfHouse;
      const vh = c.vargaHouse ?? c.inHouse ?? c.house;
      if (!lordH) return null;
      tokens.add(
        `cross_varga_lord:${lordH}:${tv}${vh ? `:h${vh}` : ''}${c.sign ? `:${norm(c.sign)}` : ''}${
          c.planet ? `:${norm(c.planet)}` : ''
        }`
      );
      break;
    }
    case 'varga_lord_d1_nakshatra': {
      const d = normalizeSignatureDivision(c.divisionalChart || c.targetVarga, 'D9');
      const lordH = c.lordOfHouse ?? c.vargaHouse ?? c.house;
      if (!lordH || !c.nakshatra) return null;
      tokens.add(
        `varga_lord_d1_nakshatra:${d}:${lordH}:${norm(c.nakshatra)}${c.pada ? `:p${c.pada}` : ''}${
          c.planet ? `:${norm(c.planet)}` : ''
        }`
      );
      break;
    }
    case 'planet': {
      const p = norm(c.planet);
      if (!p) return null;
      tokens.add(`planet:${p}`);
      break;
    }
    case 'sign': {
      const s = norm(c.sign);
      if (!s) return null;
      tokens.add(`sign:${s}`);
      break;
    }
    case 'house': {
      if (!c.house) return null;
      tokens.add(`house:${c.house}`);
      break;
    }
    case 'divisional_concept': {
      tokens.add(`div_concept:${normalizeSignatureDivision(c.divisionalChart, 'D9')}`);
      break;
    }
    case 'concept': {
      tokens.add(`concept:${norm(c.conceptKey || 'general')}`);
      break;
    }
    case 'dasha_concept': {
      tokens.add(`dasha_concept:${norm(c.methodTag || c.conceptKey || 'general')}`);
      break;
    }
    case 'dispositor':
    case 'ashtakavarga':
    case 'kp':
    case 'exchange':
    case 'transit':
    case 'transit_concept': {
      tokens.add(`framework:${norm(c.kind)}`);
      break;
    }
    default:
      return null;
  }
  return tokens.size > 0 ? tokens : null;
}

function extractTokensFromClauseList(
  clauses: KnowledgeApplicabilityClause[],
  linkConditionJson?: KnowledgeTeachingCondition | null,
  librarySpec?: KnowledgeMatchSpec | null
): Set<string> | null {
  const tokens = new Set<string>();
  const hasNonAscendantClause = clauses.some(
    (cl) => cl.kind !== 'ascendant' && cl.kind !== 'divisional_ascendant'
  );

  for (const clause of clauses) {
    const sub = extractTokensFromSingleSpecOrClause(clause);
    if (!sub) return null;
    for (const tok of sub) {
      if (hasNonAscendantClause && tok.startsWith('ascendant:D1:')) {
        tokens.add(`asc_cond:${tok.slice('ascendant:D1:'.length)}`);
      } else {
        tokens.add(tok);
      }
    }
  }

  if (linkConditionJson?.ascendantSign) {
    const ascNorm = norm(linkConditionJson.ascendantSign);
    if (!tokens.has(`ascendant:D1:${ascNorm}`)) {
      tokens.add(`asc_cond:${ascNorm}`);
    }
  }

  if (linkConditionJson?.divisionalChart && librarySpec) {
    const linkDiv = normalizeSignatureDivision(linkConditionJson.divisionalChart, 'D1');
    const isDivLib =
      librarySpec.kind === 'divisional_ascendant' ||
      librarySpec.kind === 'divisional_lordship' ||
      librarySpec.kind === 'divisional_conjunction' ||
      librarySpec.kind === 'divisional_placement' ||
      librarySpec.kind === 'divisional_concept';
    const libDiv = normalizeSignatureDivision(librarySpec.divisionalChart, isDivLib ? 'D9' : 'D1');
    if (linkDiv !== libDiv) {
      tokens.add(`div_mismatch:${linkDiv}`);
    }
  }

  if (linkConditionJson?.customCondition) {
    const rawCustom = linkConditionJson.customCondition.trim();
    if (rawCustom) {
      const hMatch = rawCustom.match(/^House\s+(\d{1,2})$/i);
      const sMatch = rawCustom.match(/^In\s+([A-Za-z]+)$/i);
      const adMatch = rawCustom.match(/^Antardasha:\s*([A-Za-z]+)$/i);
      const arr = Array.from(tokens);
      if (hMatch) {
        const hNum = Number(hMatch[1]);
        const covered = arr.some(
          (t) =>
            t.endsWith(`:${hNum}`) ||
            t.includes(`->${hNum}`) ||
            t.includes(`:h${hNum}`) ||
            t === `house:${hNum}`
        );
        if (!covered) tokens.add(`extra_custom:house_${hNum}`);
      } else if (sMatch) {
        const sNorm = norm(sMatch[1]);
        const covered = arr.some(
          (t) =>
            t.endsWith(`:${sNorm}`) ||
            t.includes(`:${sNorm}:`) ||
            t === `lordship_sign:${sNorm}`
        );
        if (!covered) tokens.add(`extra_custom:in_${sNorm}`);
      } else if (adMatch) {
        const pNorm = norm(adMatch[1]);
        if (!tokens.has(`dasha_ad:${pNorm}`)) {
          tokens.add(`extra_custom:ad_${pNorm}`);
        }
      } else {
        tokens.add(`extra_custom:${norm(rawCustom)}`);
      }
    }
  }

  return tokens;
}

function tokenSetsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const item of a) {
    if (!b.has(item)) return false;
  }
  return true;
}

const LEGACY_SAFEGUARD_PLANET_WORDS_RE =
  /\b(sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)\b/gi;
const LEGACY_SAFEGUARD_HOUSE_PHRASE_RE =
  /\b(?:in|into)\s+(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+house\b|\b(?:conjunction|yoga)\s+(?:in\s+)?(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+house\b/i;
const LEGACY_SAFEGUARD_SIGN_PHRASE_RE =
  /\bin\s+(?:the\s+sign\s+(?:of\s+)?)?(?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces)\b(?!\s+(?:ascendant|lagna|rising))/i;
const LEGACY_SAFEGUARD_ASC_QUALIFIER_RE =
  /\b(?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces)\s+(?:ascendant|lagna|rising)\b/i;
const LEGACY_SAFEGUARD_AD_RE =
  /\b(?:antardasha|bhukti|sub[-\s]?period|md\s*[+\-&/]\s*ad)\b/i;
const LEGACY_SAFEGUARD_NAKSHATRA_RE =
  /\b(?:ashwini|bharani|krittika|rohini|mrigashira|ardra|punarvasu|pushya|ashlesha|magha|purva\s*phalguni|uttara\s*phalguni|vishakha|anuradha|jyeshtha|purva\s*ashadha|uttara\s*ashadha|shravana|dhanishta|shatabhisha|purva\s*bhadrapada|uttara\s*bhadrapada|revati)\b|\b(?:hasta|chitra|swati|mula)\s+nakshatra\b/i;
const LEGACY_SAFEGUARD_D9_RE = /\b(?:d9|d-9|navamsa|navamsha|d10|d-10|dashamsa|dasamsa)\b/i;
const LEGACY_SAFEGUARD_D1_RE = /\b(?:d1|d-1|rashi\s+chart|lagna\s+chart|birth\s+chart)\b/i;

/**
 * TEMPORARY LEGACY RUNTIME SAFEGUARD (Phase 2 — remove after Phase 4 catalogue backfill):
 * For pre-Phase-1 rows (`applicability_json` missing or having `<= 1` clause), catches
 * obvious unparsed title qualifiers so specialized videos do not leak into simpler exact topics.
 */
function hasLegacyTitleQualifierMismatch(
  title: string,
  librarySpec: KnowledgeMatchSpec
): boolean {
  if (!title || isComprehensiveMultiSurveyTitle(title) || /\bacross\s+(?:all\s+)?(?:12\s+)?houses?\b/i.test(title)) {
    return false;
  }

  const isDivLib =
    librarySpec.kind === 'divisional_ascendant' ||
    librarySpec.kind === 'divisional_lordship' ||
    librarySpec.kind === 'divisional_conjunction' ||
    librarySpec.kind === 'divisional_placement' ||
    librarySpec.kind === 'divisional_concept';
  const libDiv = normalizeSignatureDivision(librarySpec.divisionalChart, isDivLib ? 'D9' : 'D1');

  if (libDiv === 'D1' && LEGACY_SAFEGUARD_D9_RE.test(title)) {
    return true;
  }
  if (libDiv !== 'D1' && LEGACY_SAFEGUARD_D1_RE.test(title) && !LEGACY_SAFEGUARD_D9_RE.test(title)) {
    return true;
  }

  if (
    !librarySpec.ascendantSign &&
    librarySpec.kind !== 'ascendant' &&
    librarySpec.kind !== 'divisional_ascendant' &&
    librarySpec.kind !== 'ascendant_conditional' &&
    LEGACY_SAFEGUARD_ASC_QUALIFIER_RE.test(title)
  ) {
    return true;
  }

  if (librarySpec.kind === 'conjunction' || librarySpec.kind === 'divisional_conjunction') {
    const expectedPlanets = new Set(
      (Array.isArray(librarySpec.planets) && librarySpec.planets.length >= 2
        ? librarySpec.planets
        : librarySpec.planet && librarySpec.secondaryPlanet
        ? [librarySpec.planet, librarySpec.secondaryPlanet]
        : []
      ).map((p) => norm(p))
    );
    const mentionedPlanets = new Set<string>();
    const matches = title.match(LEGACY_SAFEGUARD_PLANET_WORDS_RE) || [];
    for (const m of matches) mentionedPlanets.add(norm(m));
    if (mentionedPlanets.size > Math.max(2, expectedPlanets.size)) {
      return true;
    }
    if (!librarySpec.house && LEGACY_SAFEGUARD_HOUSE_PHRASE_RE.test(title)) {
      return true;
    }
    if (!librarySpec.sign && LEGACY_SAFEGUARD_SIGN_PHRASE_RE.test(title)) {
      return true;
    }
  }

  if (librarySpec.kind === 'mahadasha' && LEGACY_SAFEGUARD_AD_RE.test(title)) {
    return true;
  }

  if (
    (librarySpec.kind === 'house_lordship' || librarySpec.kind === 'ascendant_lord') &&
    !librarySpec.sign &&
    LEGACY_SAFEGUARD_SIGN_PHRASE_RE.test(title)
  ) {
    return true;
  }

  if (librarySpec.kind === 'planet_sign') {
    if (!librarySpec.house && LEGACY_SAFEGUARD_HOUSE_PHRASE_RE.test(title)) {
      return true;
    }
    if (!librarySpec.nakshatra && LEGACY_SAFEGUARD_NAKSHATRA_RE.test(title)) {
      return true;
    }
  }

  if (librarySpec.kind === 'planet_house') {
    if (!librarySpec.sign && LEGACY_SAFEGUARD_SIGN_PHRASE_RE.test(title)) {
      return true;
    }
    if (!librarySpec.nakshatra && LEGACY_SAFEGUARD_NAKSHATRA_RE.test(title)) {
      return true;
    }
  }

  if (librarySpec.kind === 'condition' && librarySpec.planet) {
    if (!librarySpec.house && LEGACY_SAFEGUARD_HOUSE_PHRASE_RE.test(title)) {
      return true;
    }
    if (!librarySpec.sign && LEGACY_SAFEGUARD_SIGN_PHRASE_RE.test(title)) {
      return true;
    }
  }

  if (librarySpec.kind === 'nakshatra') {
    if (/\b(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)\s+in\b/i.test(title)) {
      return true;
    }
  }

  return false;
}

/**
 * Verifies exact topic-level condition signature parity in `'exact_topic'` mode so videos with
 * extra restrictive conditions do NOT leak into simpler placement topics.
 * Does NOT reject solely on `linkTeachingScope === 'specialized_conditional'`.
 */
export function doesVideoMatchLibrarySignature(
  video: Pick<EligibleVideoRow, 'applicability_json' | 'content_channel'> & { title?: string | null },
  librarySpec: KnowledgeMatchSpec,
  linkConditionJson?: KnowledgeTeachingCondition | null,
  _linkTeachingScope?: string | null
): { ok: true } | { ok: false; reason: string } {
  const pred = video.applicability_json || null;
  const channel = video.content_channel || null;
  const title = video.title || '';

  if (librarySpec.kind === 'custom') {
    return { ok: true };
  }

  const libTokens = extractTokensFromSingleSpecOrClause(librarySpec);
  if (!libTokens) {
    return { ok: true };
  }

  const isGeneralLib = isGeneralConceptLibrarySpec(librarySpec);

  if (!pred) {
    if (channel === 'foundational' && !isGeneralLib) {
      return {
        ok: false,
        reason: 'Excluded general foundational video from specific placement topic.',
      };
    }
    const legacyExtraClauses: KnowledgeApplicabilityClause[] = [];
    const legacyTokens = extractTokensFromClauseList(
      legacyExtraClauses,
      linkConditionJson,
      librarySpec
    );
    if (legacyTokens && legacyTokens.size > 0) {
      return {
        ok: false,
        reason: 'Excluded: link condition adds extra restriction beyond topic signature.',
      };
    }
    if (hasLegacyTitleQualifierMismatch(title, librarySpec)) {
      return {
        ok: false,
        reason: 'Excluded by legacy runtime safeguard: title specifies extra astrological qualifier.',
      };
    }
    return { ok: true };
  }

  if (pred.mode === 'general_educational') {
    if (!isGeneralLib) {
      return {
        ok: false,
        reason: 'Excluded general_educational video from specific placement topic.',
      };
    }
    const reqClauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    if (reqClauses.length > 0) {
      const vidTokens = extractTokensFromClauseList(reqClauses, linkConditionJson, librarySpec);
      if (!vidTokens || !tokenSetsEqual(libTokens, vidTokens)) {
        return {
          ok: false,
          reason: 'Excluded: video condition signature does not match general topic entity.',
        };
      }
    }
    return { ok: true };
  }

  if (pred.mode === 'any_of') {
    const reqClauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    const anyOfClauses = Array.isArray(pred.anyOfClauses) ? pred.anyOfClauses : [];
    if (reqClauses.length > 0 || anyOfClauses.length === 0) {
      return {
        ok: false,
        reason: 'Excluded multi-placement any_of video from exact single-placement topic.',
      };
    }
    for (const cand of anyOfClauses) {
      const candTokens = extractTokensFromClauseList([cand], linkConditionJson, librarySpec);
      if (!candTokens || !tokenSetsEqual(libTokens, candTokens)) {
        return {
          ok: false,
          reason: 'Excluded any_of multi-placement video from exact topic.',
        };
      }
    }
    return { ok: true };
  }

  if (pred.mode === 'exact_all') {
    const clauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    if (clauses.length === 0) {
      return { ok: false, reason: 'Excluded: exact_all predicate has 0 clauses.' };
    }
    const vidTokens = extractTokensFromClauseList(clauses, linkConditionJson, librarySpec);
    if (!vidTokens || !tokenSetsEqual(libTokens, vidTokens)) {
      return {
        ok: false,
        reason: `Excluded from exact topic: complete condition signature (${Array.from(vidTokens || []).join(', ') || 'unparsed'}) does not match library (${Array.from(libTokens).join(', ')}).`,
      };
    }
    if (clauses.length <= 1 && hasLegacyTitleQualifierMismatch(title, librarySpec)) {
      return {
        ok: false,
        reason: 'Excluded by legacy runtime safeguard: title specifies unparsed extra astrological qualifier.',
      };
    }
    return { ok: true };
  }

  return { ok: false, reason: `Excluded: predicate mode=${pred.mode} invalid for exact topic.` };
}

function evaluateTitleAndScopePurity(
  video: Pick<
    EligibleVideoRow,
    | 'applicability_json'
    | 'content_channel'
  > & { title?: string | null },
  facts: ExtractedVedicChartFacts,
  linkConditionJson?: KnowledgeTeachingCondition | null,
  librarySpec?: KnowledgeMatchSpec | null,
  contextLens: KnowledgeDiscoveryLens | 'foundational_context' = 'my_chart',
  linkTeachingScope?: string | null
): { ok: true; reason?: string } | { ok: false; reason: string } {
  const title = video.title || '';
  const pred = video.applicability_json || null;

  if (contextLens !== 'transits') {
    if (hasNonTransitForbiddenDateOrTransitTitle(title)) {
      return {
        ok: false,
        reason:
          'Isolated to Transits channel: contains calendar year, month/date window, or explicit Transit/Gochar wording.',
      };
    }
  }

  if (
    contextLens === 'foundational_context' ||
    contextLens === 'my_chart' ||
    contextLens === 'life_areas'
  ) {
    if (
      pred?.mode === 'comprehensive_multi' ||
      linkTeachingScope === 'comprehensive_multi' ||
      isComprehensiveMultiSurveyTitle(title)
    ) {
      return {
        ok: false,
        reason:
          'Routed to Cosmic Library only: comprehensive multi-house / multi-planet survey.',
      };
    }
  }

  if (contextLens === 'my_chart' || contextLens === 'life_areas') {
    // Reject conceptual / comparative Karaka overviews ("Which Darakaraka?", "Darakaraka Compatibility Mistakes")
    // from chart-specific AK / AmK / DK libraries while allowing "Atmakaraka in Jaimini Astrology"
    if (librarySpec?.kind === 'jaimini') {
      const libTag = norm(librarySpec.karakaCode || librarySpec.methodTag);
      if (
        libTag === 'atmakaraka' ||
        libTag === 'ak' ||
        libTag === 'amatyakaraka' ||
        libTag === 'amk' ||
        libTag === 'darakaraka' ||
        libTag === 'dk'
      ) {
        if (
          pred?.mode === 'general_educational' ||
          isConceptualKarakaOverviewTitle(title)
        ) {
          return {
            ok: false,
            reason:
              'Excluded conceptual/comparative Karaka video from chart-specific Karaka library.',
          };
        }
      }
    }

    // Defense-in-depth for any title naming an explicit Planet + Karaka (AK / AmK / DK)
    const titleKarakaMatches = extractPlanetKarakaMatches(title);
    for (const km of titleKarakaMatches) {
      const karakaClause: KnowledgeApplicabilityClause =
        km.house || km.sign
          ? {
              kind: 'karaka_in_varga',
              karakaCode: km.karakaCode,
              targetVarga: km.targetVarga || linkConditionJson?.divisionalChart || 'D1',
              planet: km.planet,
              ...(km.house ? { vargaHouse: km.house } : {}),
              ...(km.sign ? { sign: km.sign } : {}),
            }
          : {
              kind: 'jaimini',
              divisionalChart: 'D1',
              methodTag: km.methodTag,
              karakaCode: km.karakaCode,
              planet: km.planet,
            };
      if (!evaluateClauseAgainstChart(karakaClause, facts)) {
        return {
          ok: false,
          reason: `Excluded: ${km.planet} as ${km.karakaCode} does not match active chart.`,
        };
      }
    }

    // Defense-in-depth for planet-specific conditions (Exalted, Debilitated, Retrograde, Combust, etc.)
    if (
      !pred ||
      pred.mode === 'general_educational' ||
      librarySpec?.kind === 'condition'
    ) {
      const titleCondClauses = extractTitlePlanetConditionClauses(title);
      if (titleCondClauses.length > 0) {
        const failedCond = titleCondClauses.find(
          (c) => !evaluateClauseAgainstChart(c, facts)
        );
        if (failedCond) {
          return {
            ok: false,
            reason: `Excluded: ${failedCond.planet} ${failedCond.condition} is not present in active chart.`,
          };
        }
      }
      if (librarySpec?.kind === 'condition' && librarySpec.condition) {
        if (
          !matchesSpecialPlanetCondition(
            facts,
            librarySpec.condition,
            librarySpec.planet
          )
        ) {
          return {
            ok: false,
            reason: `Excluded: ${librarySpec.planet ? `${librarySpec.planet} ` : ''}${librarySpec.condition} is not present in active chart.`,
          };
        }
      }
    }
  }

  return { ok: true };
}

/**
 * Shared fail-closed video applicability evaluator enforced across every discovery surface
 * (Feed, Library View, Grid, Library Detail, Watch Detail, Foundational Context, Public Preview).
 */
export function doesVideoSatisfyChart(
  video: Pick<
    EligibleVideoRow,
    | 'publication_status'
    | 'applicability_json'
    | 'content_channel'
    | 'is_short'
    | 'is_horoscope_or_ephemeral'
  > & { language?: string | null; title?: string | null },
  facts: ExtractedVedicChartFacts,
  linkConditionJson?: KnowledgeTeachingCondition | null,
  librarySpec?: KnowledgeMatchSpec | null,
  contextLens: KnowledgeDiscoveryLens | 'foundational_context' = 'my_chart',
  collectionScope: KnowledgeCollectionScope = 'placement',
  linkAssignmentSource?: string | null,
  linkTeachingScope?: string | null,
  evaluationMode: KnowledgeVideoEvaluationMode = 'exact_topic'
): boolean {
  if (
    video.publication_status !== 'approved' &&
    video.publication_status !== 'classified'
  ) {
    return false;
  }
  if (video.is_short || video.is_horoscope_or_ephemeral) {
    return false;
  }
  if (!isEnglishCatalogVideo(video)) {
    return false;
  }

  // Link-level Ascendant condition (works even on pre-035 rows)
  if (linkConditionJson?.ascendantSign) {
    if (
      !facts.ascendantSign ||
      norm(facts.ascendantSign) !== norm(linkConditionJson.ascendantSign)
    ) {
      return false;
    }
  }

  const pred = video.applicability_json || null;
  const channel = video.content_channel || null;

  // Hard non-transit / survey / special-placement purity guards
  const purityCheck = evaluateTitleAndScopePurity(
    video,
    facts,
    linkConditionJson,
    librarySpec,
    contextLens,
    linkTeachingScope
  );
  if (!purityCheck.ok) {
    return false;
  }

  // Dedicated Foundational Context strict purity
  if (contextLens === 'foundational_context') {
    if (channel === 'cosmic_library') {
      return false;
    }
    if (
      linkTeachingScope === 'specialized_conditional' ||
      linkTeachingScope === 'comprehensive_multi'
    ) {
      return false;
    }
    if (
      linkConditionJson &&
      (linkConditionJson.ascendantSign ||
        linkConditionJson.customCondition ||
        (linkConditionJson.divisionalChart &&
          linkConditionJson.divisionalChart.toUpperCase() !== 'D1' &&
          librarySpec?.kind !== 'divisional_concept'))
    ) {
      return false;
    }
    const isPureFoundationalClause = (c: KnowledgeApplicabilityClause): boolean => {
      if (c.ascendantSign) return false;
      switch (c.kind) {
        case 'planet':
          return !c.house && !c.sign && !c.nakshatra && !c.condition && !c.planetCondition;
        case 'house':
          return !c.planet && !c.sign && !c.lordOfHouse && !c.inHouse;
        case 'sign':
          return !c.planet && !c.house;
        case 'nakshatra':
          return !c.planet && !c.house && !c.sign && !c.pada;
        case 'concept':
        case 'divisional_concept':
        case 'dasha_concept':
        case 'dispositor':
        case 'ashtakavarga':
        case 'kp':
          return true;
        case 'condition':
          return !c.planet && !c.house && !c.sign;
        case 'jaimini':
          return !c.planet;
        case 'aspect':
          return !c.targetPlanet && !c.secondaryPlanet && !c.targetHouse && !c.house;
        default:
          return false;
      }
    };
    if (pred) {
      if (
        pred.mode === 'ambiguous_needs_review' ||
        pred.mode === 'comprehensive_multi' ||
        pred.mode === 'cosmic_curated' ||
        pred.mode === 'transit_forecast' ||
        pred.mode === 'transit_evergreen' ||
        pred.mode === 'exact_all' ||
        pred.mode === 'any_of'
      ) {
        return false;
      }
      if (pred.mode === 'general_educational') {
        const reqs = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
        if (reqs.some((c) => !isPureFoundationalClause(c))) {
          return false;
        }
        return true;
      }
      return channel === 'foundational';
    }
    const title = video.title || '';
    if (
      LEGACY_SAFEGUARD_ASC_QUALIFIER_RE.test(title) ||
      /\b(?:lord|conjunction|mahadasha|antardasha)\b/i.test(title) ||
      (/\b(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)\b/i.test(title) &&
        (LEGACY_SAFEGUARD_HOUSE_PHRASE_RE.test(title) ||
          LEGACY_SAFEGUARD_SIGN_PHRASE_RE.test(title) ||
          /\bin\s+(?:[a-z]+\s+)?nakshatra\b/i.test(title)))
    ) {
      return false;
    }
    return channel === 'foundational' || !channel;
  }

  // Cosmic Library / Astrology curated collections: allow curated & approved/classified
  // videos explicitly linked into the Astrology collection (excluding ephemeral horoscopes/shorts/dated forecasts)
  if (contextLens === 'astrology' || collectionScope === 'astrology') {
    if (
      (channel === 'transit_forecast' || pred?.mode === 'transit_forecast') &&
      linkAssignmentSource !== 'manual'
    ) {
      return false;
    }
    if (pred?.mode === 'ambiguous_needs_review' && linkAssignmentSource !== 'manual') {
      return false;
    }
    return true;
  }

  // Transits lens strictly isolates transit channels
  if (contextLens === 'transits') {
    if (pred) {
      return (
        pred.mode === 'transit_evergreen' ||
        pred.mode === 'transit_forecast' ||
        channel === 'transit_evergreen' ||
        channel === 'transit_forecast'
      );
    }
    return (
      channel === 'transit_evergreen' ||
      channel === 'transit_forecast' ||
      librarySpec?.kind === 'transit_concept'
    );
  }

  // Reject transit-channel and Cosmic Library videos from personal chart & life areas lenses
  if (contextLens === 'my_chart' || contextLens === 'life_areas') {
    if (
      channel === 'transit_forecast' ||
      channel === 'transit_evergreen' ||
      channel === 'cosmic_library' ||
      pred?.mode === 'transit_forecast' ||
      pred?.mode === 'transit_evergreen' ||
      pred?.mode === 'cosmic_curated'
    ) {
      return false;
    }
  }

  // Requirement B (Phase 2): Enforce exact complete-signature parity for exact topic / By Library contexts
  if (
    evaluationMode === 'exact_topic' &&
    (contextLens === 'my_chart' || contextLens === 'life_areas') &&
    librarySpec
  ) {
    const sigCheck = doesVideoMatchLibrarySignature(
      video,
      librarySpec,
      linkConditionJson,
      linkTeachingScope
    );
    if (!sigCheck.ok) {
      return false;
    }
  }

  if (!pred) {
    // Legacy pre-035 row without structured predicate:
    // fail-closed unless video is explicitly foundational or its parent library itself matches the active chart.
    if (contextLens === 'my_chart' || contextLens === 'life_areas') {
      if (librarySpec?.kind === 'transit_concept') return false;
      if (channel === 'foundational') {
        return !librarySpec || isGeneralConceptLibrarySpec(librarySpec);
      }
      if (librarySpec?.kind === 'condition') {
        return matchesSpecialPlanetCondition(
          facts,
          librarySpec.condition || '',
          librarySpec.planet
        );
      }
      if (
        librarySpec &&
        (librarySpec.kind === 'concept' ||
          librarySpec.kind === 'dispositor' ||
          librarySpec.kind === 'dasha_concept' ||
          librarySpec.kind === 'ashtakavarga' ||
          librarySpec.kind === 'kp' ||
          librarySpec.kind === 'divisional_concept' ||
          librarySpec.kind === 'exchange')
      ) {
        return true;
      }
      if (librarySpec) {
        return evaluateClauseAgainstChart(
          librarySpec as unknown as KnowledgeApplicabilityClause,
          facts
        );
      }
      return false;
    }
    return true;
  }

  // Fail closed on ambiguous review predicates
  if (pred.mode === 'ambiguous_needs_review') {
    return false;
  }

  // Reject plural/multi-subject surveys (e.g. "in 12 Houses", "in Different Nakshatras")
  // from specific placement feeds & specific placement libraries ("1st in 12th", "House 12", etc.)
  if (pred.mode === 'comprehensive_multi') {
    return false;
  }

  if (pred.mode === 'general_educational') {
    if (
      (contextLens === 'my_chart' || contextLens === 'life_areas') &&
      librarySpec &&
      !isGeneralConceptLibrarySpec(librarySpec)
    ) {
      return false;
    }
    return true;
  }

  if (pred.mode === 'exact_all') {
    const clauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    if (clauses.length === 0) return false;
    return clauses.every((c) => evaluateClauseAgainstChart(c, facts));
  }

  if (pred.mode === 'any_of') {
    const required = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    const anyOf = Array.isArray(pred.anyOfClauses) ? pred.anyOfClauses : [];
    if (anyOf.length === 0) return false;
    if (required.length > 0 && !required.every((c) => evaluateClauseAgainstChart(c, facts))) {
      return false;
    }
    return anyOf.some((c) => evaluateClauseAgainstChart(c, facts));
  }

  return false;
}

export function formatApplicabilityClauseLabel(clause: KnowledgeApplicabilityClause): string {
  const parts: string[] = [clause.kind];
  if (clause.divisionalChart) parts.push(clause.divisionalChart);
  if (clause.targetVarga && clause.targetVarga !== clause.divisionalChart) {
    parts.push(`→${clause.targetVarga}`);
  }
  if (clause.ascendantSign) parts.push(`Asc:${clause.ascendantSign}`);
  if (clause.karakaCode) parts.push(clause.karakaCode);
  if (clause.planet) parts.push(clause.planet);
  if (clause.secondaryPlanet) parts.push(`+${clause.secondaryPlanet}`);
  if (Array.isArray(clause.planets) && clause.planets.length > 0) {
    parts.push(`[${clause.planets.join('+')}]`);
  }
  if (clause.targetPlanet) parts.push(`${clause.mutualAspect ? '↔' : '→'}${clause.targetPlanet}`);
  if (clause.lordOfHouse) parts.push(`${clause.lordOfHouse}L`);
  if (clause.vargaHouse) parts.push(`VargaH${clause.vargaHouse}`);
  if (clause.inHouse) parts.push(`in H${clause.inHouse}`);
  if (clause.house && !clause.inHouse) parts.push(`H${clause.house}`);
  if (clause.targetHouse) parts.push(`→H${clause.targetHouse}`);
  if (clause.sign) parts.push(clause.sign);
  if (clause.nakshatra) parts.push(clause.nakshatra);
  if (clause.pada) parts.push(`P${clause.pada}`);
  if (clause.planetCondition) parts.push(clause.planetCondition);
  if (clause.functionalRole) parts.push(clause.functionalRole);
  if (clause.condition) parts.push(clause.condition);
  if (clause.yogaName) parts.push(clause.yogaName);
  if (clause.dashaPlanet) parts.push(`${clause.dashaPlanet}MD`);
  if (clause.antardashaPlanet) parts.push(`${clause.antardashaPlanet}AD`);
  if (clause.methodTag) parts.push(clause.methodTag);
  return parts.join(' · ');
}

export function explainVideoSatisfyChart(
  video: Pick<
    EligibleVideoRow,
    | 'publication_status'
    | 'applicability_json'
    | 'content_channel'
    | 'is_short'
    | 'is_horoscope_or_ephemeral'
  > & { language?: string | null; title?: string | null },
  facts: ExtractedVedicChartFacts,
  linkConditionJson?: KnowledgeTeachingCondition | null,
  librarySpec?: KnowledgeMatchSpec | null,
  contextLens: KnowledgeDiscoveryLens | 'foundational_context' = 'my_chart',
  collectionScope: KnowledgeCollectionScope = 'placement',
  linkAssignmentSource?: string | null,
  linkTeachingScope?: string | null,
  evaluationMode: KnowledgeVideoEvaluationMode = 'exact_topic'
): { satisfied: boolean; reason: string } {
  const satisfied = doesVideoSatisfyChart(
    video,
    facts,
    linkConditionJson,
    librarySpec,
    contextLens,
    collectionScope,
    linkAssignmentSource,
    linkTeachingScope,
    evaluationMode
  );

  if (video.publication_status !== 'approved' && video.publication_status !== 'classified') {
    return { satisfied, reason: `Blocked: publication status is "${video.publication_status}".` };
  }
  if (video.is_short) {
    return { satisfied, reason: 'Blocked: flagged as YouTube Short.' };
  }
  if (video.is_horoscope_or_ephemeral) {
    return { satisfied, reason: 'Blocked: flagged as ephemeral horoscope.' };
  }
  if (!isEnglishCatalogVideo(video)) {
    return {
      satisfied,
      reason: `Blocked: non-English catalog video (language="${video.language || 'detected'}").`,
    };
  }
  if (
    linkConditionJson?.ascendantSign &&
    (!facts.ascendantSign || norm(facts.ascendantSign) !== norm(linkConditionJson.ascendantSign))
  ) {
    return {
      satisfied,
      reason: `Excluded: link requires ${linkConditionJson.ascendantSign} Lagna (active chart: ${facts.ascendantSign || 'none'}).`,
    };
  }

  const purityCheck = evaluateTitleAndScopePurity(
    video,
    facts,
    linkConditionJson,
    librarySpec,
    contextLens,
    linkTeachingScope
  );
  if (!purityCheck.ok) {
    return {
      satisfied: false,
      reason: 'reason' in purityCheck && purityCheck.reason ? purityCheck.reason : 'Excluded by Phase 1 purity guard.',
    };
  }

  const pred = video.applicability_json || null;
  const channel = video.content_channel || null;

  if (contextLens === 'foundational_context') {
    return {
      satisfied,
      reason: satisfied
        ? 'Allowed in Foundational Context (pure beginner concept).'
        : `Excluded from Foundational Context (mode=${pred?.mode || 'none'}, channel=${channel || 'none'}).`,
    };
  }

  if (contextLens === 'astrology' || collectionScope === 'astrology') {
    return {
      satisfied,
      reason: satisfied
        ? 'Allowed inside Cosmic Library curated collection.'
        : 'Excluded from Cosmic Library collection.',
    };
  }

  if (contextLens === 'transits') {
    return {
      satisfied,
      reason: satisfied
        ? `Matched Transits feed (${channel || pred?.mode || 'transit'}).`
        : 'Excluded from Transits feed (not a transit channel/predicate).',
    };
  }

  if (
    (contextLens === 'my_chart' || contextLens === 'life_areas') &&
    (channel === 'transit_forecast' ||
      channel === 'transit_evergreen' ||
      channel === 'cosmic_library' ||
      pred?.mode === 'transit_forecast' ||
      pred?.mode === 'transit_evergreen' ||
      pred?.mode === 'cosmic_curated')
  ) {
    return {
      satisfied,
      reason: `Isolated to ${channel === 'cosmic_library' || pred?.mode === 'cosmic_curated' ? 'Cosmic Library' : 'Transits'} (${channel || pred?.mode}); excluded from personal chart.`,
    };
  }

  if (
    evaluationMode === 'exact_topic' &&
    (contextLens === 'my_chart' || contextLens === 'life_areas') &&
    librarySpec
  ) {
    const sigCheck = doesVideoMatchLibrarySignature(
      video,
      librarySpec,
      linkConditionJson,
      linkTeachingScope
    );
    if (!sigCheck.ok) {
      return {
        satisfied: false,
        reason: 'reason' in sigCheck ? sigCheck.reason : 'Excluded from exact topic by signature check.',
      };
    }
  }

  if (!pred) {
    return {
      satisfied,
      reason: satisfied
        ? 'Allowed via chart-aligned library match (no structured predicate yet).'
        : 'Fail-closed: missing structured applicability predicate for this chart/surface.',
    };
  }

  if (pred.mode === 'ambiguous_needs_review') {
    return { satisfied: false, reason: 'Fail-closed: predicate mode is ambiguous_needs_review.' };
  }

  if (pred.mode === 'comprehensive_multi') {
    return {
      satisfied: false,
      reason: `Routed to Cosmic Library only: comprehensive multi-subject survey (${pred.multiSubjectType || 'multi'}).`,
    };
  }

  if (pred.mode === 'general_educational') {
    return {
      satisfied,
      reason: satisfied
        ? `Allowed (${pred.mode}).`
        : 'Excluded general_educational video from specific placement topic.',
    };
  }

  if (pred.mode === 'exact_all') {
    const clauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    if (clauses.length === 0) {
      return { satisfied: false, reason: 'Fail-closed: exact_all predicate has 0 clauses.' };
    }
    const failed = clauses.filter((c) => !evaluateClauseAgainstChart(c, facts));
    if (failed.length === 0) {
      return {
        satisfied: true,
        reason: `Matched all ${clauses.length} required clause(s) (${clauses.map(formatApplicabilityClauseLabel).join('; ')}).`,
      };
    }
    return {
      satisfied: false,
      reason: `Excluded for ${facts.ascendantSign || 'active'} chart — failed clause(s): ${failed.map(formatApplicabilityClauseLabel).join('; ')}.`,
    };
  }

  if (pred.mode === 'any_of') {
    const required = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    const anyOf = Array.isArray(pred.anyOfClauses) ? pred.anyOfClauses : [];
    const failedReq = required.filter((c) => !evaluateClauseAgainstChart(c, facts));
    if (failedReq.length > 0) {
      return {
        satisfied: false,
        reason: `Excluded — failed required clause(s): ${failedReq.map(formatApplicabilityClauseLabel).join('; ')}.`,
      };
    }
    const matchedAny = anyOf.filter((c) => evaluateClauseAgainstChart(c, facts));
    if (matchedAny.length > 0) {
      return {
        satisfied: true,
        reason: `Matched clause(s): ${matchedAny.map(formatApplicabilityClauseLabel).join('; ')}.`,
      };
    }
    return {
      satisfied: false,
      reason: `Excluded — none of ${anyOf.length} candidate clause(s) matched active chart.`,
    };
  }

  return { satisfied, reason: `Evaluated mode=${pred.mode}.` };
}

function categoriesForLibrarySpec(
  lib: KnowledgeLibraryRecord,
  facts: ExtractedVedicChartFacts
): VedicBrowseCategoryKey[] {
  const cats = new Set<VedicBrowseCategoryKey>();
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  const cat: KnowledgeLibraryCategory = lib.category;

  if (spec.kind === 'ascendant_nakshatra') {
    cats.add('ascendant');
    cats.add('nakshatras');
    return Array.from(cats);
  }

  if (
    spec.kind === 'planet_nakshatra' &&
    facts.ascendantLord &&
    norm(spec.planet) === norm(facts.ascendantLord)
  ) {
    cats.add('ascendant');
  }

  if (
    spec.kind === 'cross_varga_lord' &&
    spec.lordOfHouse === 1 &&
    normalizeSignatureDivision(spec.targetVarga || spec.divisionalChart, 'D9') === 'D9'
  ) {
    cats.add('ascendant');
    cats.add('d9');
  }

  if (
    spec.kind === 'divisional_placement' &&
    normalizeSignatureDivision(spec.divisionalChart, 'D9') === 'D9' &&
    facts.ascendantLord &&
    norm(spec.planet) === norm(facts.ascendantLord)
  ) {
    cats.add('ascendant');
    cats.add('d9');
  }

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
      cats.add('special_placements');
      break;
    case 'planetary_relationship':
      if (spec.kind === 'conjunction') {
        cats.add('conjunctions');
      } else if (spec.kind === 'aspect') {
        cats.add('aspects');
      } else if (spec.kind === 'exchange') {
        cats.add('yogas');
        cats.add('special_placements');
      } else {
        cats.add('special_placements');
      }
      break;
    case 'yoga_dosha':
      cats.add('yogas');
      break;
    case 'divisional':
      if (
        normalizeSignatureDivision(spec.divisionalChart || spec.targetVarga, 'D9') === 'D9' ||
        spec.kind === 'divisional_ascendant' ||
        spec.kind === 'divisional_lordship' ||
        spec.kind === 'divisional_conjunction'
      ) {
        cats.add('d9');
      } else {
        cats.add('special_placements');
      }
      if (spec.kind === 'varga_lord_d1_nakshatra') {
        cats.add('nakshatras');
      }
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
      cats.add('special_placements');
      break;
    default:
      cats.add('learn');
      break;
  }
  return Array.from(cats);
}

/**
 * Deterministically evaluates active Vedic libraries against the profile's chart facts
 * and emits strictly chart-specific Tier 1 libraries for `My Chart` / `By Library`.
 */
export function matchLibrariesToChartFacts(
  libraries: KnowledgeLibraryRecord[],
  facts: ExtractedVedicChartFacts,
  tradition: 'vedic' | 'western' = 'vedic'
): MatchedLibraryResult[] {
  const results: MatchedLibraryResult[] = [];
  const hasChart = facts.planets.length > 0 || Boolean(facts.ascendantSign);
  if (!hasChart) {
    return results;
  }

  const planetMap = new Map(facts.planets.map((p) => [norm(p.name), p]));
  const lordshipSet = new Set(
    facts.houseLordPlacements.map((l) => `${l.lordOfHouse}->${l.inHouse}`)
  );

  for (const lib of libraries) {
    if (!lib.is_active) continue;
    if (normalizeCollectionScope(lib) === 'astrology') continue;
    if (tradition === 'vedic' && lib.tradition === 'western') continue;
    if (tradition === 'western' && lib.tradition === 'vedic') continue;
    if (lib.slug === 'vedic-ascendant-foundations' || lib.slug === 'vedic-aspects-drishti-basics') {
      continue;
    }

    const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
    if (
      spec.ascendantSign &&
      spec.kind !== 'ascendant' &&
      spec.kind !== 'divisional_ascendant' &&
      (!facts.ascendantSign || norm(spec.ascendantSign) !== norm(facts.ascendantSign))
    ) {
      continue;
    }
    let tier: KnowledgeMatchTier | null = null;
    let relevanceScore = 0;
    let chartFactLabel: string | null = null;

    switch (spec.kind) {
      case 'ascendant': {
        if (spec.ascendantSign && norm(spec.ascendantSign) === norm(facts.ascendantSign)) {
          tier = 1;
          relevanceScore = 100;
          chartFactLabel = `${facts.ascendantSign} Ascendant in your chart (Lord: ${facts.ascendantLord || '—'})`;
        }
        break;
      }
      case 'ascendant_nakshatra': {
        if (
          spec.nakshatra &&
          facts.ascendantNakshatra &&
          norm(spec.nakshatra) === norm(facts.ascendantNakshatra) &&
          (!spec.pada || spec.pada === facts.ascendantPada)
        ) {
          tier = 1;
          relevanceScore = 98;
          chartFactLabel = `Ascendant in ${facts.ascendantNakshatra} Nakshatra${facts.ascendantPada ? ` (Pada ${facts.ascendantPada})` : ''}`;
        }
        break;
      }
      case 'ascendant_lord': {
        if (spec.inHouse && spec.inHouse === facts.ascendantLordHouse) {
          tier = 1;
          relevanceScore = 85;
          chartFactLabel = `Your Ascendant Lord (${facts.ascendantLord}) sits in House ${spec.inHouse}`;
        }
        break;
      }
      case 'ascendant_conditional': {
        if (evaluateClauseAgainstChart(spec as unknown as KnowledgeApplicabilityClause, facts)) {
          tier = 1;
          relevanceScore = 95;
          const detailParts: string[] = [];
          if (spec.planet) detailParts.push(spec.planet);
          if (spec.house) detailParts.push(`House ${spec.house}`);
          if (spec.lordOfHouse && spec.inHouse) {
            detailParts.push(`${HOUSE_ORDINALS[spec.lordOfHouse - 1]} Lord in House ${spec.inHouse}`);
          }
          if (spec.sign) detailParts.push(spec.sign);
          if (spec.nakshatra) detailParts.push(spec.nakshatra);
          if (spec.condition) detailParts.push(spec.condition);
          if (spec.yogaName) detailParts.push(spec.yogaName);
          chartFactLabel = `${facts.ascendantSign} Ascendant${detailParts.length > 0 ? ` · ${detailParts.join(' · ')}` : ''}`;
        }
        break;
      }
      case 'planet_house': {
        const p = planetMap.get(norm(spec.planet));
        if (p && spec.house === p.house) {
          tier = 1;
          relevanceScore = 92;
          chartFactLabel = `${p.name} occupies House ${p.house} in ${p.sign}`;
        }
        break;
      }
      case 'planet_sign': {
        const p = planetMap.get(norm(spec.planet));
        if (p && norm(spec.sign) === norm(p.sign)) {
          tier = 1;
          relevanceScore = 88;
          chartFactLabel = `${p.name} is placed in ${p.sign} (House ${p.house})`;
        }
        break;
      }
      case 'sign_house': {
        if (spec.house && facts.houseSigns.get(spec.house) && norm(facts.houseSigns.get(spec.house)) === norm(spec.sign)) {
          tier = 1;
          relevanceScore = 82;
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
          relevanceScore = 85;
          chartFactLabel = `${HOUSE_ORDINALS[spec.lordOfHouse - 1]} Lord (${match?.lordPlanet || ''}) sits in House ${spec.inHouse}`;
        }
        break;
      }
      case 'planet_nakshatra': {
        const p = planetMap.get(norm(spec.planet));
        if (p && norm(p.nakshatra) === norm(spec.nakshatra)) {
          const isAscLord = Boolean(facts.ascendantLord && norm(p.name) === norm(facts.ascendantLord));
          tier = 1;
          relevanceScore = p.name === 'Moon' ? 97 : isAscLord ? 94 : 86;
          chartFactLabel = isAscLord
            ? `Ascendant Lord (${p.name}) in ${p.nakshatra} Nakshatra (Pada ${p.pada})`
            : `${p.name} in ${p.nakshatra} Nakshatra (Pada ${p.pada})`;
        }
        break;
      }
      case 'nakshatra_pada': {
        const matching = facts.planets.filter(
          (p) => norm(p.nakshatra) === norm(spec.nakshatra) && p.pada === spec.pada
        );
        const ascPadaMatch = Boolean(
          facts.ascendantNakshatra &&
            norm(facts.ascendantNakshatra) === norm(spec.nakshatra) &&
            facts.ascendantPada === spec.pada
        );
        if (matching.length > 0 || ascPadaMatch) {
          const labels = [
            ...(ascPadaMatch ? ['Ascendant'] : []),
            ...matching.map((p) => p.name),
          ];
          tier = 1;
          relevanceScore = 88;
          chartFactLabel = `${labels.join(', ')} in ${spec.nakshatra} Pada ${spec.pada}`;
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
        if (!pName) break;
        const matchPlanetCondition = (set: Set<string>, label: string): boolean => {
          if (hasSetPlanet(set, pName)) {
            tier = 1;
            relevanceScore = 88;
            chartFactLabel = `${pName} is ${label} in your chart`;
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
        } else if (cond === 'gandanta') {
          matchPlanetCondition(facts.gandantaPlanets, 'Gandanta');
        } else if (cond === 'pushkara' || cond === 'pushkara_navamsha') {
          matchPlanetCondition(facts.pushkaraNavamshaPlanets, 'Pushkara Navamsha');
        } else if (cond === 'pushkara_bhaga') {
          matchPlanetCondition(facts.pushkaraBhagaPlanets, 'Pushkara Bhaga');
        } else if (cond === 'mrityu_bhaga' || cond === 'mrityu-bhaga' || cond === 'mrityu') {
          matchPlanetCondition(facts.mrityuBhagaPlanets, 'Mrityu Bhaga');
        } else if (cond === 'graha-yuddha' || cond === 'graha_yuddha' || cond === 'planetary_war') {
          matchPlanetCondition(facts.grahaYuddhaPlanets, 'in Graha Yuddha');
        } else if (cond === 'neecha_bhanga' || cond === 'neecha-bhanga') {
          matchPlanetCondition(facts.neechaBhangaPlanets, 'Neecha Bhanga');
        } else if (cond === 'exalted' || cond === 'exaltation') {
          matchPlanetCondition(facts.exaltedPlanets, 'Exalted');
        } else if (cond === 'debilitated' || cond === 'debilitation') {
          matchPlanetCondition(facts.debilitatedPlanets, 'Debilitated');
        } else if (cond === 'own_sign' || cond === 'own-sign') {
          matchPlanetCondition(facts.ownSignPlanets, 'in Own Sign');
        } else if (cond === 'avasthas' || cond === 'avastha') {
          const pNorm = norm(pName);
          for (const [k, av] of facts.planetaryAvasthas.entries()) {
            if (norm(k) === pNorm) {
              tier = 1;
              relevanceScore = 82;
              const parts = [av.baladi, av.jagradadi, av.deeptaadi].filter(Boolean);
              chartFactLabel = parts.length > 0 ? `${k}: ${parts.join(' · ')}` : `${k} Avastha active`;
              break;
            }
          }
        }
        break;
      }
      case 'divisional_ascendant': {
        const targetSign = spec.ascendantSign || spec.sign;
        if (targetSign && facts.d9AscendantSign && norm(targetSign) === norm(facts.d9AscendantSign)) {
          tier = 1;
          relevanceScore = 96;
          chartFactLabel = `D9 Navamsa Ascendant is ${facts.d9AscendantSign}`;
        }
        break;
      }
      case 'divisional_lordship': {
        const lordH = spec.lordOfHouse ?? 1;
        const inH = spec.inHouse ?? spec.house;
        if (inH) {
          const match = facts.d9HouseLordships.find(
            (l) => l.lordOfHouse === lordH && l.inHouse === inH
          );
          if (match) {
            tier = 1;
            relevanceScore = 92;
            chartFactLabel = `D9 ${HOUSE_ORDINALS[lordH - 1]} Lord (${match.lordPlanet}) sits in D9 House ${inH}`;
          }
        }
        break;
      }
      case 'divisional_conjunction': {
        const pair =
          Array.isArray(spec.planets) && spec.planets.length >= 2
            ? [spec.planets[0], spec.planets[1]].sort().join('|')
            : spec.planet && spec.secondaryPlanet
            ? [spec.planet, spec.secondaryPlanet].sort().join('|')
            : '';
        if (pair && facts.d9Conjunctions.has(pair)) {
          const [a, b] = pair.split('|');
          const d9A = facts.d9Placements.find((p) => norm(p.planet) === norm(a));
          tier = 1;
          relevanceScore = 90;
          chartFactLabel = `D9 ${a} + ${b} share House ${d9A?.house || ''} (${d9A?.sign || ''})`.trim();
        }
        break;
      }
      case 'divisional_placement': {
        const code = String(spec.divisionalChart || '').toUpperCase();
        const vPlacements =
          code === 'D9'
            ? facts.d9Placements
            : facts.allVargaPlacements.get(code) ||
              (code === 'D10'
                ? facts.d10Placements.map((p) => ({
                    ...p,
                    signIndex: Math.max(0, SIGNS.findIndex((s) => norm(s) === norm(p.sign))),
                  }))
                : undefined);
        if (vPlacements && vPlacements.length > 0 && spec.planet) {
          const pNorm = norm(spec.planet);
          const vp = vPlacements.find((entry) => {
            if (norm(entry.planet) !== pNorm) return false;
            if (spec.house && entry.house === spec.house) return true;
            if (spec.sign && norm(entry.sign) === norm(spec.sign)) return true;
            return false;
          });
          if (vp) {
            const isD9AscLord = Boolean(
              code === 'D9' && facts.ascendantLord && norm(spec.planet) === norm(facts.ascendantLord)
            );
            tier = 1;
            relevanceScore = isD9AscLord ? 93 : 87;
            chartFactLabel = isD9AscLord
              ? `Ascendant Lord (${spec.planet}) in D9 (House ${vp.house}, ${vp.sign})`
              : `${spec.planet} in ${code} (House ${vp.house}, ${vp.sign})`;
          }
        }
        break;
      }
      case 'aspect': {
        const aspector = spec.planet;
        const targetPlanet = spec.targetPlanet || spec.secondaryPlanet;
        const targetHouse = spec.targetHouse || spec.house;
        if (aspector && targetPlanet) {
          if (hasDirectedEdgeInSet(facts.planetAspectsPlanet, aspector, targetPlanet)) {
            tier = 1;
            relevanceScore = 88;
            chartFactLabel = `${aspector} aspects ${targetPlanet} in your D1 chart`;
          }
        } else if (aspector && targetHouse) {
          if (hasDirectedEdgeInSet(facts.planetAspectsHouse, aspector, targetHouse)) {
            tier = 1;
            relevanceScore = 86;
            chartFactLabel = `${aspector} aspects House ${targetHouse} in your chart`;
          }
        }
        break;
      }
      case 'jaimini': {
        if (!spec.planet) break;
        const tag = norm(spec.karakaCode || spec.methodTag || spec.condition);
        const kCode = normalizeKarakaCodeInput(tag);
        if (!kCode) break;
        const karakaEntry = facts.karakaPlacements.find((k) => norm(k.code) === norm(kCode));
        const matchedPlanet =
          karakaEntry?.planet ||
          (kCode === 'AK'
            ? facts.atmakaraka
            : kCode === 'AmK'
            ? facts.amatyakaraka
            : kCode === 'DK'
            ? facts.darakaraka
            : null);
        if (matchedPlanet && norm(matchedPlanet) === norm(spec.planet)) {
          tier = 1;
          relevanceScore = kCode === 'AK' ? 91 : kCode === 'DK' ? 88 : 86;
          const karakaLabel =
            kCode === 'AK'
              ? 'Atmakaraka (AK)'
              : kCode === 'AmK'
              ? 'Amatyakaraka (AmK)'
              : kCode === 'DK'
              ? 'Darakaraka (DK)'
              : kCode;
          chartFactLabel = `${matchedPlanet} is your ${karakaLabel}`;
        }
        break;
      }
      case 'cross_varga_lord':
      case 'varga_lord_d1_nakshatra':
      case 'karaka_in_varga':
      case 'aspect_relationship':
      case 'special_condition': {
        if (
          spec.kind === 'special_condition' &&
          !spec.planet &&
          !spec.lordOfHouse &&
          !spec.ascendantSign
        ) {
          break;
        }
        if (evaluateClauseAgainstChart(spec as unknown as KnowledgeApplicabilityClause, facts)) {
          tier = 1;
          relevanceScore =
            spec.kind === 'cross_varga_lord' && spec.lordOfHouse === 1 ? 94 : 90;
          if (spec.kind === 'special_condition' && spec.functionalRole) {
            if (spec.planet) {
              chartFactLabel = `${spec.planet} acts as ${spec.functionalRole} in your chart`;
            }
          } else if (spec.kind === 'karaka_in_varga' && spec.targetVarga === 'Karakamsha') {
            chartFactLabel = facts.atmakaraka
              ? `Karakamsha in ${spec.sign} (AK: ${facts.atmakaraka})`
              : `Karakamsha in ${spec.sign}`;
          } else if (spec.kind === 'cross_varga_lord') {
            const tv = normalizeSignatureDivision(spec.targetVarga || spec.divisionalChart, 'D9');
            const lordH = spec.lordOfHouse ?? 1;
            const hl = facts.houseLordPlacements.find((l) => l.lordOfHouse === lordH);
            const vp = hl
              ? facts.allVargaPlacements.get(tv)?.find((p) => norm(p.planet) === norm(hl.lordPlanet))
              : undefined;
            if (lordH === 1 && tv === 'D9') {
              chartFactLabel = vp
                ? `D1 Ascendant Lord (${hl!.lordPlanet}) in D9 House ${vp.house} (${vp.sign})`
                : `D1 Ascendant Lord in D9${
                    spec.vargaHouse || spec.inHouse || spec.house
                      ? ` House ${spec.vargaHouse ?? spec.inHouse ?? spec.house}`
                      : ''
                  }`;
            } else {
              chartFactLabel = vp
                ? `D1 ${HOUSE_ORDINALS[lordH - 1]} Lord (${hl!.lordPlanet}) in ${tv} House ${vp.house} (${vp.sign})`
                : `D1 ${HOUSE_ORDINALS[lordH - 1]} Lord in ${tv}${
                    spec.vargaHouse || spec.inHouse || spec.house
                      ? ` House ${spec.vargaHouse ?? spec.inHouse ?? spec.house}`
                      : ''
                  }`;
            }
          }
          if (!chartFactLabel) {
            chartFactLabel = formatApplicabilityClauseLabel(
              spec as unknown as KnowledgeApplicabilityClause
            );
          }
        }
        break;
      }
      default:
        break;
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

  const CLASSICAL_PLANET_RANK: Record<string, number> = {
    sun: 1,
    moon: 2,
    mars: 3,
    mercury: 4,
    jupiter: 5,
    venus: 6,
    saturn: 7,
    rahu: 8,
    ketu: 9,
  };

  const resolveSeqGroup = (
    lib: KnowledgeLibraryRecord
  ): 'planets_in_houses' | 'planets_in_signs' | 'houses' | 'lordships' | null => {
    const kind = lib.match_spec_json?.kind;
    if (kind === 'planet_house' || lib.category === 'planet_house') return 'planets_in_houses';
    if (kind === 'planet_sign' || lib.category === 'planet_sign') return 'planets_in_signs';
    if (kind === 'house' || kind === 'sign_house') return 'houses';
    if (kind === 'ascendant_lord' || kind === 'house_lordship') return 'lordships';
    return null;
  };

  const resolveSeqOrder = (lib: KnowledgeLibraryRecord): number => {
    const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
    if (spec.kind === 'planet_house') return spec.house ?? 99;
    if (spec.kind === 'planet_sign' || spec.kind === 'planet') {
      return planetMap.get(norm(spec.planet))?.house ?? 99;
    }
    if (spec.kind === 'house' || spec.kind === 'sign_house') return spec.house ?? 99;
    if (spec.kind === 'ascendant_lord') return 100 + (spec.inHouse ?? spec.house ?? 99);
    if (spec.kind === 'house_lordship') {
      return (spec.lordOfHouse ?? 99) * 100 + (spec.inHouse ?? spec.house ?? 99);
    }
    return 9999;
  };

  const resolvePlanetOrderRank = (lib: KnowledgeLibraryRecord): number => {
    const p = norm(lib.match_spec_json?.planet);
    return CLASSICAL_PLANET_RANK[p] ?? 99;
  };

  const resolvePlanetSubRank = (lib: KnowledgeLibraryRecord): number => {
    const kind = lib.match_spec_json?.kind;
    if (kind === 'planet_house') return 0;
    if (kind === 'planet_sign') return 1;
    if (kind === 'sign_house') return 0;
    if (kind === 'house') return 1;
    return 2;
  };

  // Sort strictly: Tier -> House-Sequential ordering (1st -> 12th) -> classical planet order -> relevanceScore -> sort_order
  results.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    const grpA = resolveSeqGroup(a.library);
    const grpB = resolveSeqGroup(b.library);
    if (grpA && grpA === grpB) {
      const seqDiff = resolveSeqOrder(a.library) - resolveSeqOrder(b.library);
      if (seqDiff !== 0) return seqDiff;
      const planetDiff = resolvePlanetOrderRank(a.library) - resolvePlanetOrderRank(b.library);
      if (planetDiff !== 0) return planetDiff;
      const subDiff = resolvePlanetSubRank(a.library) - resolvePlanetSubRank(b.library);
      if (subDiff !== 0) return subDiff;
      return (a.library.sort_order ?? 1000) - (b.library.sort_order ?? 1000);
    }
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
  aboutMePillars?: KnowledgeAboutMePillars | null;
  categories: KnowledgeSeekerCategoryTab[];
  topics: KnowledgeSeekerTopicChip[];
  topicCards: KnowledgeSeekerTopicCard[];
  feedVideos: KnowledgeSeekerVideoCard[];
  librarySections: KnowledgeSeekerLibrarySection[];
  totalFeedVideos: number;
  allFeedVideos?: KnowledgeSeekerVideoCard[];
}

function isPureFoundationalConceptLibrary(lib: KnowledgeLibraryRecord): boolean {
  if (lib.category === 'foundations' && lib.match_spec_json?.kind !== 'ascendant') return true;
  if (lib.category === 'nakshatra' && lib.match_spec_json?.kind === 'nakshatra') return true;
  if (lib.slug === 'vedic-jaimini-karakas') return true;
  if (lib.slug === 'vedic-aspects-drishti-basics') return true;
  if (lib.slug.startsWith('vedic-concept-')) return true;
  if (lib.category === 'divisional' && lib.match_spec_json?.kind === 'divisional_concept') {
    return true;
  }
  if (lib.category === 'planetary_condition' && !lib.match_spec_json?.planet) {
    return true;
  }
  if (lib.category === 'dasha_timing' && lib.match_spec_json?.kind === 'dasha_concept') {
    return true;
  }
  return false;
}

/**
 * Deterministically resolves supporting beginner/foundational videos relevant to a target library.
 * Enforces strict Foundational Context purity: only `foundational` / `general_educational` videos
 * linked to pure supporting foundation concepts (never conjunctions, D9 12-house surveys, or conditional placements).
 */
export function resolveFoundationalVideosForLibrary(params: {
  targetLibrary: KnowledgeLibraryRecord;
  allActiveLibraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
  facts?: ExtractedVedicChartFacts;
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
    facts,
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
      normalizeCollectionScope(lib) === 'placement' &&
      isPureFoundationalConceptLibrary(lib)
    ) {
      activeBySlug.set(lib.slug, lib);
    }
  }

  const candidateSlugs = resolveSupportingFoundationSlugs(targetLibrary);
  const perLibrarySortedCards: KnowledgeSeekerVideoCard[][] = [];
  const seenVideoIds = new Set<string>(excludeVideoIds);
  const fallbackFacts: ExtractedVedicChartFacts =
    facts || extractVedicChartFacts(null);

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
      if (
        link.teaching_scope === 'comprehensive_multi' ||
        link.teaching_scope === 'specialized_conditional'
      ) {
        continue;
      }
      const video = videosById.get(link.video_id);
      if (!video || seenVideoIds.has(video.id)) continue;
      if (
        !doesVideoSatisfyChart(
          video,
          fallbackFacts,
          link.condition_json,
          foundLib.match_spec_json,
          'foundational_context',
          'placement',
          link.assignment_source,
          link.teaching_scope
        )
      ) {
        continue;
      }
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

function isAboutMeIdentityLibrary(lib: KnowledgeLibraryRecord): boolean {
  if (lib.life_areas.includes('identity')) return true;
  const kind = lib.match_spec_json?.kind;
  if (
    kind === 'ascendant' ||
    kind === 'ascendant_lord' ||
    kind === 'divisional_ascendant'
  ) {
    return true;
  }
  if (
    (kind === 'planet_house' || kind === 'planet_sign' || kind === 'planet_nakshatra') &&
    (lib.match_spec_json?.planet === 'Sun' || lib.match_spec_json?.planet === 'Moon')
  ) {
    return true;
  }
  return false;
}

function isTransitForecastVideo(
  video: EligibleVideoRow,
  lib: KnowledgeLibraryRecord
): boolean {
  if (
    video.content_channel === 'transit_forecast' ||
    video.applicability_json?.mode === 'transit_forecast'
  ) {
    return true;
  }
  if (video.content_channel === 'transit_evergreen' || video.applicability_json?.mode === 'transit_evergreen') {
    return false;
  }
  return lib.slug === 'vedic-transit-dated-forecasts';
}

/**
 * Combines matched libraries + eligible videos + editorial links + user bookmarks
 * into strictly deduplicated Video Feed or editorially ordered Library View sections,
 * enforcing `doesVideoSatisfyChart()` on every card and section.
 */
export function assembleDiscoveryView(params: {
  matchedLibraries: MatchedLibraryResult[];
  allActiveLibraries: KnowledgeLibraryRecord[];
  videosById: Map<string, EligibleVideoRow>;
  linksByLibraryId: Map<string, EligibleVideoLibraryLinkRow[]>;
  facts?: ExtractedVedicChartFacts;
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
  includeAllMatched?: boolean;
  feedOnly?: boolean;
  includeFullFeedList?: boolean;
}): AssembledDiscoveryPayload {
  const {
    matchedLibraries,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    facts,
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
    includeAllMatched = false,
    feedOnly = false,
    includeFullFeedList = false,
  } = params;

  const evalFacts: ExtractedVedicChartFacts = facts || extractVedicChartFacts(null);
  const q = searchQuery.trim().toLowerCase();

  // Build candidate library list according to selected lens (strict scope & channel separation)
  let universeLibraries: MatchedLibraryResult[] = [];
  if (lens === 'my_chart' || lens === 'life_areas') {
    universeLibraries = matchedLibraries.filter(
      (m) =>
        normalizeCollectionScope(m.library) === 'placement' &&
        m.library.category !== 'transit_principles' &&
        m.library.match_spec_json?.kind !== 'transit_concept'
    );
  } else if (lens === 'transits') {
    universeLibraries = allActiveLibraries
      .filter(
        (l) =>
          l.is_active &&
          l.tradition !== 'western' &&
          normalizeCollectionScope(l) === 'placement' &&
          (l.category === 'transit_principles' || l.match_spec_json?.kind === 'transit_concept')
      )
      .sort((a, b) => {
        const orderDiff = (a.sort_order ?? 1000) - (b.sort_order ?? 1000);
        if (orderDiff !== 0) return orderDiff;
        return a.title.localeCompare(b.title);
      })
      .map((l) => ({
        library: l,
        tier: 2 as KnowledgeMatchTier,
        relevanceScore: 70,
        chartFactLabel: l.slug === 'vedic-transit-dated-forecasts' ? 'Transit Forecast' : 'Evergreen Gochar Principle',
        myChartCategories: ['dashas' as VedicBrowseCategoryKey],
      }));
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

  // Helper to resolve editorially sorted eligible videos for a library (filtering by applicability & optional search query)
  const resolveLibraryVideos = (
    match: MatchedLibraryResult,
    evaluationMode: KnowledgeVideoEvaluationMode = 'exact_topic'
  ): KnowledgeSeekerVideoCard[] => {
    const rawLinks = linksByLibraryId.get(match.library.id) || [];
    const sortedLinks = [...rawLinks].sort((a, b) => {
      if (a.is_recommended_start !== b.is_recommended_start) {
        return a.is_recommended_start ? -1 : 1;
      }
      if (a.editorial_rank !== b.editorial_rank) {
        return a.editorial_rank - b.editorial_rank;
      }
      return 0;
    });

    const scope = normalizeCollectionScope(match.library);
    const primaryLifeArea = match.library.life_areas[0] || null;
    const cards: KnowledgeSeekerVideoCard[] = [];
    const seenVideoIds = new Set<string>();

    for (const link of sortedLinks) {
      const video = videosById.get(link.video_id);
      if (!video || seenVideoIds.has(video.id)) continue;

      if (
        !doesVideoSatisfyChart(
          video,
          evalFacts,
          link.condition_json,
          match.library.match_spec_json,
          lens,
          scope,
          link.assignment_source,
          link.teaching_scope,
          evaluationMode
        )
      ) {
        continue;
      }

      if (q) {
        const categoryLabels = match.myChartCategories.map(
          (key) => VEDIC_BROWSE_CATEGORY_LABEL_BY_KEY.get(key) || String(key)
        );
        const lifeAreaLabels = match.library.life_areas.map(
          (area) => KNOWLEDGE_LIFE_AREA_LABELS[area] || String(area)
        );
        const applicabilityClauses = [
          ...(video.applicability_json?.requiredClauses || []),
          ...(video.applicability_json?.anyOfClauses || []),
        ];
        const matchesSearch = matchesChartSearchQuery(q, {
          videoTitle: video.title,
          libraryTitle: match.library.title,
          librarySubtitle: match.library.subtitle,
          librarySlug: match.library.slug,
          themeGroup: match.library.theme_group,
          coverAccent: match.library.cover_accent,
          aliases: match.library.aliases,
          searchKeywords: match.library.search_keywords,
          chartFactLabel: match.chartFactLabel,
          categoryLabels,
          lifeAreaLabels,
          beginnerCue: formatPlainEnglishBeginnerCue(match.library),
          matchSpec: match.library.match_spec_json,
          applicabilityClauses,
        });
        if (!matchesSearch) continue;
      }

      seenVideoIds.add(video.id);
      const transitScope =
        lens === 'transits'
          ? isTransitForecastVideo(video, match.library)
            ? ('forecasts' as const)
            : ('evergreen_principles' as const)
          : undefined;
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
        ...(transitScope ? { transitScope } : {}),
        isWatchLater: watchLaterSet.has(video.id),
        isFavourite: favouriteSet.has(video.id),
        isWatched: watchedSet.has(video.id),
      });
    }
    return cards;
  };

  // Hide empty libraries from seeker view & deduplicate synonymous 1st-lord entries (strictly exact_topic)
  const rawNonEmpty: Array<{
    match: MatchedLibraryResult;
    cards: KnowledgeSeekerVideoCard[];
  }> = [];

  if (!feedOnly) {
    for (const m of universeLibraries) {
      const cards = resolveLibraryVideos(m, 'exact_topic');
      if (cards.length > 0) {
        rawNonEmpty.push({ match: m, cards });
      }
    }
  } else if (activeTopicSlug || (lens !== 'my_chart' && lens !== 'life_areas')) {
    for (const m of universeLibraries) {
      if (activeTopicSlug && m.library.slug !== activeTopicSlug) continue;
      const cards = resolveLibraryVideos(m, 'exact_topic');
      if (cards.length > 0) {
        rawNonEmpty.push({ match: m, cards });
      }
    }
  }

  const resolveSemanticPlacementSlotKey = (lib: KnowledgeLibraryRecord): string | null => {
    const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
    if (spec.kind === 'ascendant_lord' && spec.inHouse) {
      return `1st_lord_in_${spec.inHouse}`;
    }
    if (spec.kind === 'house_lordship' && spec.lordOfHouse === 1 && spec.inHouse) {
      return `1st_lord_in_${spec.inHouse}`;
    }
    return null;
  };

  const nonEmptyEntries: Array<{
    match: MatchedLibraryResult;
    cards: KnowledgeSeekerVideoCard[];
  }> = [];
  const slotIndexMap = new Map<string, number>();

  for (const entry of rawNonEmpty) {
    const slotKey =
      lens === 'my_chart' || lens === 'life_areas'
        ? resolveSemanticPlacementSlotKey(entry.match.library)
        : null;
    if (!slotKey) {
      nonEmptyEntries.push(entry);
      continue;
    }
    const existingIdx = slotIndexMap.get(slotKey);
    if (existingIdx === undefined) {
      slotIndexMap.set(slotKey, nonEmptyEntries.length);
      nonEmptyEntries.push(entry);
      continue;
    }
    // Prefer canonical `vedic-1st-lord-in-*-house` over `vedic-ascendant-lord-in-*-house`,
    // and merge unique video cards so zero videos are dropped.
    const current = nonEmptyEntries[existingIdx];
    const preferIncoming =
      entry.match.library.match_spec_json?.kind === 'house_lordship' &&
      current.match.library.match_spec_json?.kind === 'ascendant_lord';
    const primary = preferIncoming ? entry : current;
    const secondary = preferIncoming ? current : entry;
    const seenCardIds = new Set(primary.cards.map((c) => c.id));
    const mergedCards = [...primary.cards];
    for (const c of secondary.cards) {
      if (!seenCardIds.has(c.id)) {
        seenCardIds.add(c.id);
        mergedCards.push(c);
      }
    }
    const mergedCategories = Array.from(
      new Set([...primary.match.myChartCategories, ...secondary.match.myChartCategories])
    );
    nonEmptyEntries[existingIdx] = {
      match: {
        ...primary.match,
        myChartCategories: mergedCategories,
      },
      cards: mergedCards,
    };
  }

  // Row 1 categories with counts (skipped when feedOnly=true for pagination fast path)
  const categories: KnowledgeSeekerCategoryTab[] = [];
  if (!feedOnly) {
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

      const aboutMeEntries = nonEmptyEntries.filter((e) =>
        isAboutMeIdentityLibrary(e.match.library)
      );
      const aboutMeVids = new Set<string>();
      for (const e of aboutMeEntries) {
        for (const c of e.cards) aboutMeVids.add(c.id);
      }
      if (!q || aboutMeEntries.length > 0) {
        categories.push({
          key: 'about_me',
          label: 'About Me',
          videoCount: aboutMeVids.size,
          libraryCount: aboutMeEntries.length,
        });
      }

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
    } else if (lens === 'transits') {
      const allDistinct = new Set<string>();
      const evergreenDistinct = new Set<string>();
      const forecastDistinct = new Set<string>();
      let evergreenLibCount = 0;
      let forecastLibCount = 0;

      for (const e of nonEmptyEntries) {
        let hasEvergreen = false;
        let hasForecast = false;
        for (const c of e.cards) {
          allDistinct.add(c.id);
          const vid = videosById.get(c.id);
          if (vid && isTransitForecastVideo(vid, e.match.library)) {
            forecastDistinct.add(c.id);
            hasForecast = true;
          } else {
            evergreenDistinct.add(c.id);
            hasEvergreen = true;
          }
        }
        if (hasEvergreen) evergreenLibCount += 1;
        if (hasForecast) forecastLibCount += 1;
      }

      categories.push({
        key: 'all',
        label: 'All Transits',
        videoCount: allDistinct.size,
        libraryCount: nonEmptyEntries.length,
      });
      if (evergreenDistinct.size > 0) {
        categories.push({
          key: 'evergreen_principles',
          label: 'Evergreen Principles',
          videoCount: evergreenDistinct.size,
          libraryCount: evergreenLibCount,
        });
      }
      if (forecastDistinct.size > 0) {
        categories.push({
          key: 'forecasts',
          label: 'Forecasts & Ingresses',
          videoCount: forecastDistinct.size,
          libraryCount: forecastLibCount,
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
  }

  // Filter entries by Row 1 activeCategory
  let categoryFilteredEntries: Array<{
    match: MatchedLibraryResult;
    cards: KnowledgeSeekerVideoCard[];
  }> = [];

  if (activeCategory === 'all') {
    categoryFilteredEntries = nonEmptyEntries;
  } else if (lens === 'life_areas') {
    if (activeCategory === 'about_me') {
      categoryFilteredEntries = nonEmptyEntries.filter((e) =>
        isAboutMeIdentityLibrary(e.match.library)
      );
    } else {
      categoryFilteredEntries = nonEmptyEntries.filter((e) =>
        e.match.library.life_areas.includes(activeCategory as KnowledgeLifeArea)
      );
    }
  } else if (lens === 'transits') {
    if (activeCategory === 'evergreen_principles' || activeCategory === 'forecasts') {
      const wantForecast = activeCategory === 'forecasts';
      categoryFilteredEntries = nonEmptyEntries
        .map((e) => ({
          match: e.match,
          cards: e.cards.filter((c) => {
            const vid = videosById.get(c.id);
            const isFc = vid ? isTransitForecastVideo(vid, e.match.library) : false;
            return wantForecast ? isFc : !isFc;
          }),
        }))
        .filter((e) => e.cards.length > 0);
    } else {
      categoryFilteredEntries = nonEmptyEntries;
    }
  } else if (lens === 'astrology') {
    categoryFilteredEntries = nonEmptyEntries.filter(
      (e) => slugifyThemeGroupKey(e.match.library.theme_group) === activeCategory
    );
  } else {
    categoryFilteredEntries = nonEmptyEntries.filter((e) =>
      e.match.myChartCategories.includes(activeCategory as VedicBrowseCategoryKey)
    );
  }

  if (activeCategory !== 'all' && categoryFilteredEntries.length > 1) {
    const seenShortTitles = new Set<string>();
    categoryFilteredEntries = categoryFilteredEntries.filter((e) => {
      const key = formatConciseTopicShortTitle(e.match.library).trim().toLowerCase();
      if (!key) return true;
      if (seenShortTitles.has(key)) return false;
      seenShortTitles.add(key);
      return true;
    });
  }

  const topicLimit = includeAllMatched ? 250 : 30;
  const cardLimit = includeAllMatched ? 250 : 60;

  const resolveEntryBrowseCategories = (entry: {
    match: MatchedLibraryResult;
    cards: KnowledgeSeekerVideoCard[];
  }): string[] => {
    if (lens === 'life_areas') {
      const areas: string[] = [...entry.match.library.life_areas];
      if (isAboutMeIdentityLibrary(entry.match.library)) {
        areas.unshift('about_me');
      }
      return Array.from(new Set(areas));
    }
    if (lens === 'transits') {
      const scopes = new Set<string>();
      for (const c of entry.cards) {
        if (c.transitScope) scopes.add(c.transitScope);
      }
      return Array.from(scopes);
    }
    if (lens === 'astrology') {
      return [slugifyThemeGroupKey(entry.match.library.theme_group?.trim() || 'General Astrology')];
    }
    return [...entry.match.myChartCategories];
  };

  // Row 2 topics derived from categoryFilteredEntries (skipped when feedOnly=true)
  const topics: KnowledgeSeekerTopicChip[] = feedOnly
    ? []
    : categoryFilteredEntries.slice(0, topicLimit).map((e) => {
        const scope = normalizeCollectionScope(e.match.library);
        const themeLabel =
          scope === 'astrology' ? e.match.library.theme_group?.trim() || 'General Astrology' : undefined;
        const coverAccent =
          scope === 'astrology' ? e.match.library.cover_accent?.trim() || '' : undefined;
        return {
          slug: e.match.library.slug,
          title: e.match.library.title,
          shortTitle: formatConciseTopicShortTitle(e.match.library),
          beginnerCue: formatPlainEnglishBeginnerCue(e.match.library),
          subtitle: e.match.library.subtitle,
          category: e.match.library.category,
          browseCategories: resolveEntryBrowseCategories(e),
          lifeAreas: e.match.library.life_areas,
          tier: e.match.tier,
          chartFactLabel: e.match.chartFactLabel,
          videoCount: e.cards.length,
          ...(themeLabel ? { themeGroup: themeLabel } : {}),
          ...(coverAccent ? { coverAccent } : {}),
        };
      });

  // Personalised Topic Cards / Curated Astrology Cards (skipped when feedOnly=true)
  const topicCards: KnowledgeSeekerTopicCard[] = feedOnly
    ? []
    : categoryFilteredEntries.slice(0, cardLimit).map((e) => {
        const scope = normalizeCollectionScope(e.match.library);
        const shortTitle = formatConciseTopicShortTitle(e.match.library);
        const beginnerCue = formatPlainEnglishBeginnerCue(e.match.library);
        const browseCategories = resolveEntryBrowseCategories(e);
        if (scope === 'astrology') {
          const themeLabel = e.match.library.theme_group?.trim() || 'General Astrology';
          const coverAccent = e.match.library.cover_accent?.trim() || '';
          return {
            slug: e.match.library.slug,
            title: e.match.library.title,
            shortTitle,
            beginnerCue,
            subtitle: e.match.library.subtitle,
            category: e.match.library.category,
            categoryKey: slugifyThemeGroupKey(themeLabel),
            categoryLabel: themeLabel,
            browseCategories,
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
          shortTitle,
          beginnerCue,
          subtitle: e.match.library.subtitle,
          category: e.match.library.category,
          categoryKey: group.categoryKey,
          categoryLabel: group.categoryLabel,
          browseCategories,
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

  // Library View sections (skipped when feedOnly=true)
  const librarySections: KnowledgeSeekerLibrarySection[] = feedOnly
    ? []
    : topicFilteredEntries.map((e) => {
        const scope = normalizeCollectionScope(e.match.library);
        const themeLabel =
          scope === 'astrology' ? e.match.library.theme_group?.trim() || 'General Astrology' : undefined;
        const coverAccent =
          scope === 'astrology' ? e.match.library.cover_accent?.trim() || '' : undefined;
        const sectionVideos = activeTopicSlug ? e.cards : e.cards.slice(0, limitPerLibrarySection);
        const foundationalVideos =
          activeTopicSlug && scope === 'placement'
            ? resolveFoundationalVideosForLibrary({
                targetLibrary: e.match.library,
                allActiveLibraries,
                videosById,
                linksByLibraryId,
                facts: evalFacts,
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
          browseCategories: resolveEntryBrowseCategories(e),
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

  if ((lens === 'my_chart' || lens === 'life_areas') && !activeTopicSlug) {
    const feedMatchedLibraries =
      activeCategory === 'all'
        ? universeLibraries
        : lens === 'life_areas'
        ? activeCategory === 'about_me'
          ? universeLibraries.filter((m) => isAboutMeIdentityLibrary(m.library))
          : universeLibraries.filter((m) =>
              m.library.life_areas.includes(activeCategory as KnowledgeLifeArea)
            )
        : universeLibraries.filter((m) =>
            m.myChartCategories.includes(activeCategory as VedicBrowseCategoryKey)
          );

    // Prefer canonical `vedic-1st-lord-in-*-house` before `vedic-ascendant-lord-in-*-house` when deduplicating cards
    const orderedFeedMatchedLibraries = [...feedMatchedLibraries].sort((a, b) => {
      const aSyn = a.library.match_spec_json?.kind === 'ascendant_lord' ? 1 : 0;
      const bSyn = b.library.match_spec_json?.kind === 'ascendant_lord' ? 1 : 0;
      return aSyn - bSyn;
    });

    for (const m of orderedFeedMatchedLibraries) {
      const feedCards = resolveLibraryVideos(m, 'feed_discovery');
      for (const card of feedCards) {
        const videoRow = videosById.get(card.id);
        if (!videoRow) continue;
        const candScore = scoreVideoCandidateForFeed(videoRow, m.tier, watchedSet, seed);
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

    // When viewing personalised All Feed (`activeCategory === 'all'`), also surface chart-matched
    // specialized `exact_all` / `any_of` videos linked to non-Tier-1 placement/method libraries
    // (e.g., Moon as Atmakaraka on `vedic-jaimini-atmakaraka`, or specialized videos on component libraries)
    if (activeCategory === 'all') {
      const matchedLibIds = new Set(universeLibraries.map((m) => m.library.id));
      for (const lib of allActiveLibraries) {
        if (!lib.is_active || lib.tradition === 'western') continue;
        if (matchedLibIds.has(lib.id)) continue;
        if (normalizeCollectionScope(lib) !== 'placement') continue;
        if (lib.category === 'transit_principles' || lib.match_spec_json?.kind === 'transit_concept') {
          continue;
        }
        const rawLinks = linksByLibraryId.get(lib.id) || [];
        if (rawLinks.length === 0) continue;

        const firstFactLabel = (lib: KnowledgeLibraryRecord, video: EligibleVideoRow): string => {
          const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
          if (spec.kind === 'jaimini') {
            const kCode = normalizeKarakaCodeInput(spec.karakaCode || spec.methodTag);
            if (kCode === 'AK' && evalFacts.atmakaraka) {
              return `${evalFacts.atmakaraka} is your Atmakaraka (AK)`;
            }
            if (kCode === 'AmK' && evalFacts.amatyakaraka) {
              return `${evalFacts.amatyakaraka} is your Amatyakaraka (AmK)`;
            }
            if (kCode === 'DK' && evalFacts.darakaraka) {
              return `${evalFacts.darakaraka} is your Darakaraka (DK)`;
            }
          }
          const req = video.applicability_json?.requiredClauses?.[0];
          if (req) return formatApplicabilityClauseLabel(req);
          return lib.title;
        };

        const auxMatch: MatchedLibraryResult = {
          library: lib,
          tier: 2 as KnowledgeMatchTier,
          relevanceScore: 76,
          chartFactLabel: lib.title,
          myChartCategories: categoriesForLibrarySpec(lib, evalFacts),
        };

        const auxCards = resolveLibraryVideos(auxMatch, 'feed_discovery');
        for (const card of auxCards) {
          const videoRow = videosById.get(card.id);
          if (!videoRow) continue;
          const mode = videoRow.applicability_json?.mode;
          if (mode !== 'exact_all' && mode !== 'any_of') continue;
          const factLabel = firstFactLabel(lib, videoRow);
          const candCard: KnowledgeSeekerVideoCard = {
            ...card,
            chartFactLabel: factLabel,
          };
          const candScore = scoreVideoCandidateForFeed(videoRow, 2, watchedSet, seed);
          const existing = bestCandidateByVideoId.get(card.id);
          if (!existing || candScore > existing.score) {
            bestCandidateByVideoId.set(card.id, {
              card: candCard,
              score: candScore,
              channelKey: (
                videoRow.channel_id ||
                videoRow.channel_title ||
                'unknown'
              ).toLowerCase(),
            });
          }
        }
      }
    }
  } else {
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

  const hasAnyFacts =
    !feedOnly &&
    (Boolean(evalFacts.ascendantSign) ||
      Boolean(evalFacts.d9AscendantSign) ||
      evalFacts.planets.length > 0);

  return {
    aboutMePillars: hasAnyFacts ? buildAboutMePillars(evalFacts) : null,
    categories,
    topics,
    topicCards,
    feedVideos: pagedFeed,
    librarySections,
    totalFeedVideos: interleavedFeed.length,
    ...(includeFullFeedList ? { allFeedVideos: interleavedFeed } : {}),
  };
}
