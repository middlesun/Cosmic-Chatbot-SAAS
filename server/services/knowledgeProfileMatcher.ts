import type {
  KnowledgeAboutMePillars,
  KnowledgeApplicabilityClause,
  KnowledgeApplicabilityTransitMeta,
  KnowledgeCollectionScope,
  KnowledgeContentChannel,
  KnowledgeDiscoverPlanetName,
  KnowledgeDiscoverPlanetProfile,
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
  COSMIC_AREA_DEFINITIONS,
  KNOWLEDGE_LIFE_AREAS,
  KNOWLEDGE_LIFE_AREA_LABELS,
  VEDIC_BROWSE_CATEGORIES,
  isDoshaLibraryOrSlug,
  isGenericCosmicEducationalLibrary,
  matchesChartSearchQuery,
  resolveCosmicLibraryHierarchy,
  resolveSupportingFoundationSlugs,
  slugifyKnowledgeThemeGroupKey,
} from '../../lib/knowledgeTypes';
export { VEDIC_BROWSE_CATEGORIES, type VedicBrowseCategoryKey };
import {
  compileBirthChartLocalDeterministicFallback,
  hasMinimalBirthCoordinates,
  type CompiledChartData,
} from './chartCompilerDeterministic';
import {
  checkMrityuBhaga,
  checkPushkaraStatus,
  computeGrahaYuddhaPairs,
  computeMajorYogas,
  computeNeechaBhangaReports,
  computeParivartanaExchanges,
  getDignity,
  getLagnaFunctionalRoles,
  isGandantaDegree,
  type PlanetPosition,
  scanClassicalDoshasDeterministic,
  SIGN_LORDS,
  SIGNS,
} from './jyotishMath';
import type { NatalTruthDossierLayerA } from './natalDossier';
import {
  formatConciseTopicShortTitle,
  formatPlainEnglishBeginnerCue,
} from './knowledgeTaxonomy';
import {
  PRECOMPILED_PATTERNS,
  extractHouseLordshipMatches,
  extractPlanetConjunctionMatches,
  extractPlanetKarakaMatches,
  extractTitlePlanetConditionClauses,
  hasCalendarYear2018To2030,
  hasMonthOrDateForecastSignal,
  hasNonTransitForbiddenDateOrTransitTitle,
  isComprehensiveMultiSurveyTitle,
  isConceptualKarakaOverviewTitle,
  resolveDivisionalAlias,
  resolveHouseToken,
  resolveNakshatraAlias,
  resolvePlanetAlias,
  resolveSignAlias,
} from '../../lib/knowledgeDictionary';

export type KnowledgeVideoEvaluationMode = 'exact_topic' | 'feed_discovery';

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

function isJaiminiKarakaLibrary(lib: KnowledgeLibraryRecord): boolean {
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  const slug = String(lib.slug || '').toLowerCase();
  if (spec.kind === 'karaka_in_varga') return true;
  if (spec.kind === 'jaimini') {
    return !NON_KARAKA_JAIMINI_METHODS.has(String(spec.methodTag || '').toLowerCase());
  }
  return (
    slug === 'vedic-jaimini-karakas' ||
    slug.startsWith('vedic-jaimini-atmakaraka') ||
    slug.startsWith('vedic-jaimini-amatyakaraka') ||
    slug.startsWith('vedic-jaimini-darakaraka') ||
    slug.startsWith('vedic-jaimini-karakamsha') ||
    slug.startsWith('vedic-atmakaraka-') ||
    slug.startsWith('vedic-amatyakaraka-') ||
    slug.startsWith('vedic-darakaraka-')
  );
}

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
    (spec.kind === 'house_lordship' && spec.lordOfHouse === 1) ||
    (spec.kind === 'cross_varga_lord' &&
      spec.lordOfHouse === 1 &&
      String(spec.targetVarga || spec.divisionalChart || 'D9').toUpperCase() === 'D9')
  ) {
    return { categoryKey: 'ascendant', categoryLabel: 'Ascendant & Lord' };
  }
  if (isJaiminiKarakaLibrary(lib)) {
    return { categoryKey: 'jaimini_karakas', categoryLabel: 'Jaimini Karakas' };
  }
  if (spec.kind === 'jaimini' && String(spec.methodTag || '').toLowerCase() === 'chara_dasha') {
    return { categoryKey: 'dashas', categoryLabel: 'Dashas & Timing' };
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
      if (isDoshaLibraryOrSlug(lib)) {
        return { categoryKey: 'doshas', categoryLabel: 'Doshas' };
      }
      return { categoryKey: 'yogas', categoryLabel: 'Yogas' };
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
    inSign?: string;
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
  detectedYogaPlanets?: Map<string, Set<string>>;
  planetClassicalYogas?: Map<string, string[]>;
  planetDoshas?: Map<string, string[]>;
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
  if (!s) return [];
  const spaced = s.replace(/-/g, ' ');
  const keys = new Set<string>([s]);
  if (s.includes('gajakesari') || s.includes('gaja-kesari')) keys.add('gajakesari-yoga');
  if (s.includes('neecha-bhanga') || s.includes('neechabhanga')) keys.add('neecha-bhanga-raja-yoga');
  if (
    s.includes('vipreet') ||
    s.includes('viparita') ||
    /\b(?:harsha|sarala|vimala)\b/.test(spaced)
  ) {
    keys.add('vipreet-raja-yoga');
  }
  if (s.includes('budhaditya')) keys.add('budhaditya-yoga');
  if (s.includes('ruchaka')) keys.add('ruchaka-yoga');
  if (s.includes('bhadra') && !s.includes('bhadrapada')) keys.add('bhadra-yoga');
  if (s.includes('hamsa')) keys.add('hamsa-yoga');
  if (s.includes('malavya')) keys.add('malavya-yoga');
  if (s.includes('sasa') || s.includes('shasha')) keys.add('sasa-yoga');
  if (s.includes('dhana') && !s.includes('dhanishta')) keys.add('dhana-yoga');
  if (
    (s.includes('raja-yoga') || s === 'raja') &&
    !s.includes('neecha-bhanga') &&
    !s.includes('vipreet') &&
    !s.includes('viparita')
  ) {
    keys.add('raja-yoga');
  }
  if (s.includes('trikona-lord-in-kendra') || s.includes('trine-lord-in-kendra')) {
    keys.add('trikona-lord-in-kendra');
    keys.add('raja-yoga');
  }
  if (s.includes('kendra-lord-in-trikona') || s.includes('kendra-lord-in-trine')) {
    keys.add('kendra-lord-in-trikona');
    keys.add('raja-yoga');
  }
  if (s.includes('yogakaraka')) {
    keys.add('yogakaraka-yoga');
    keys.add('raja-yoga');
  }
  if (s.includes('maha-parivartana') || s.includes('parivartana-maha')) {
    keys.add('parivartana-maha');
  }
  if (s.includes('kahala-parivartana') || s.includes('parivartana-kahala')) {
    keys.add('parivartana-kahala');
  }
  if (s.includes('dainya-parivartana') || s.includes('parivartana-dainya')) {
    keys.add('parivartana-dainya');
  }
  if (s.includes('chandra-mangal')) keys.add('chandra-mangala-yoga');
  if (s.includes('kemadruma')) keys.add('kemadruma-yoga');
  if (
    !s.includes('chandra') &&
    (s.includes('manglik') || s.includes('kuja') || s.includes('mangal-dosha') || s === 'mangal')
  ) {
    keys.add('manglik-dosha');
  }
  if (s.includes('kaal-sarp') || s.includes('kalsarp') || s.includes('kala-sarpa')) {
    keys.add('kaal-sarp-dosha');
  }
  if (s.includes('shrapit')) keys.add('shrapit-yoga');
  if (s.includes('grahan')) keys.add('grahan-yoga');
  if (s.includes('pitru') || s.includes('pitra') || s.includes('pitri')) keys.add('pitru-dosha');
  if (s.includes('papakartari') || s.includes('papa-kartari')) {
    keys.add('papakartari-dosha');
  } else if (s.includes('kartari')) {
    keys.add('kartari-yoga');
  }
  if (
    (s === 'adhi' || s.includes('adhi-yoga') || /\badhi\b/.test(spaced)) &&
    !s.includes('karmadhipati')
  ) {
    keys.add('adhi-yoga');
  }
  if (s.includes('punarphoo') || s.includes('punarphu')) keys.add('punarphoo-dosha');
  if (s.includes('angarak')) keys.add('angarak-yoga');
  if (
    s === 'vish' ||
    s.includes('vish-yoga') ||
    s.includes('visha-yoga') ||
    s.includes('vish-dosha') ||
    s.includes('visha-dosha')
  ) {
    keys.add('vish-yoga');
  }
  if (s.includes('chandal')) keys.add('guru-chandal-yoga');
  if (s.includes('saraswati') || s.includes('saraswathi')) keys.add('saraswati-yoga');
  if (s.includes('lakshmi')) keys.add('lakshmi-yoga');
  if (s.includes('parvata') || s.includes('parvat')) keys.add('parvata-yoga');
  if (s.includes('kahala') && !s.includes('parivartana')) keys.add('kahala-yoga');
  if (/\bamala\b/.test(spaced)) keys.add('amala-yoga');
  if (s.includes('vasumati') || s.includes('vasuman')) keys.add('vasumati-yoga');
  if (s.includes('dharma-karmadhipati') || s.includes('dharmakarmadhipati')) {
    keys.add('dharma-karmadhipati-yoga');
    keys.add('raja-yoga');
  }
  if (s.includes('daridra') || s.includes('daridraya')) keys.add('daridra-yoga');
  return Array.from(keys);
}

const VEDIC_NINE_PLANETS: readonly KnowledgeDiscoverPlanetName[] = [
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

const VEDIC_PLANET_ORDER = new Map<string, number>(
  VEDIC_NINE_PLANETS.map((planet, index) => [planet, index])
);

const KNOWN_YOGA_PLANETS: Record<string, readonly KnowledgeDiscoverPlanetName[]> = {
  'gajakesari-yoga': ['Jupiter', 'Moon'],
  'budhaditya-yoga': ['Sun', 'Mercury'],
  'ruchaka-yoga': ['Mars'],
  'bhadra-yoga': ['Mercury'],
  'hamsa-yoga': ['Jupiter'],
  'malavya-yoga': ['Venus'],
  'sasa-yoga': ['Saturn'],
  'chandra-mangala-yoga': ['Moon', 'Mars'],
  'kemadruma-yoga': ['Moon'],
  'manglik-dosha': ['Mars'],
  'kaal-sarp-dosha': ['Rahu', 'Ketu'],
  'shrapit-yoga': ['Saturn', 'Rahu'],
  'punarphoo-dosha': ['Saturn', 'Moon'],
  'angarak-yoga': ['Mars', 'Rahu'],
  'vish-yoga': ['Saturn', 'Moon'],
  'guru-chandal-yoga': ['Jupiter', 'Rahu', 'Ketu'],
  'grahan-yoga': ['Sun', 'Moon', 'Rahu', 'Ketu'],
  'saraswati-yoga': ['Jupiter', 'Venus', 'Mercury'],
  'lakshmi-yoga': ['Venus'],
  'adhi-yoga': ['Mercury', 'Jupiter', 'Venus'],
};

const KARAKA_FULL_TITLES: Record<string, string> = {
  AK: 'Atmakaraka (AK)',
  AmK: 'Amatyakaraka (AmK)',
  BK: 'Bhratrukaraka (BK)',
  MK: 'Matrukaraka (MK)',
  PK: 'Putrakaraka (PK)',
  GK: 'Gnatikaraka (GK)',
  DK: 'Darakaraka (DK)',
};

function normalizeVedicPlanetName(raw: unknown): KnowledgeDiscoverPlanetName | null {
  const n = norm(raw);
  if (!n) return null;
  for (const p of VEDIC_NINE_PLANETS) {
    if (p.toLowerCase() === n) return p;
  }
  return null;
}

function extractCanonicalPlanetsFromNames(
  names: string[],
  keys: string[]
): KnowledgeDiscoverPlanetName[] {
  const out = new Set<KnowledgeDiscoverPlanetName>();
  for (const key of keys) {
    const known = KNOWN_YOGA_PLANETS[key];
    if (known) {
      for (const p of known) out.add(p);
    }
  }
  for (const name of names) {
    if (!name) continue;
    for (const p of VEDIC_NINE_PLANETS) {
      if (new RegExp(`\\b${p}\\b`, 'i').test(name)) {
        out.add(p);
      }
    }
  }
  return Array.from(out).sort(
    (a, b) => (VEDIC_PLANET_ORDER.get(a) ?? 99) - (VEDIC_PLANET_ORDER.get(b) ?? 99)
  );
}

function normalizeYogaDisplayKey(label: string): string {
  return label
    .replace(/\s*[—–-]\s*(?:Conditional|Latent|Blocked|Mitigated).*$/i, '')
    .replace(/\s*\((?:Mitigated|Cancelled|Conditional[^)]*)\)/gi, '')
    .replace(/\bconjunction\b/gi, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function hasQualifierTag(label: string): boolean {
  return /\b(?:Conditional|Latent|Blocked|Mitigated|Cancelled)\b/i.test(label);
}

function formatYogaLabelWithConditional(
  name: string,
  opts?: { summary?: string | null; status?: string | null }
): string {
  const cleanName = name.trim();
  const status = opts?.status?.trim();
  if (status === 'Conditional' || status === 'Latent' || status === 'Blocked') {
    if (/\b(?:Conditional|Latent|Blocked)\b/i.test(cleanName)) return cleanName;
    const condMatch = opts?.summary?.match(/\((Conditional[^)]+)\)/i);
    return condMatch ? `${cleanName} — ${condMatch[1]}` : `${cleanName} — ${status}`;
  }
  const condMatch = opts?.summary?.match(/\((Conditional[^)]+)\)/i);
  if (condMatch && !/\bConditional\b/i.test(cleanName)) {
    return `${cleanName} — ${condMatch[1]}`;
  }
  return cleanName;
}

function formatDoshaLabelWithMitigation(
  name: string,
  cancelledOrMitigated?: boolean
): string {
  const cleanName = name.trim();
  if (
    cancelledOrMitigated &&
    !/\b(?:Mitigated|Cancelled)\b/i.test(cleanName)
  ) {
    return `${cleanName} (Mitigated)`;
  }
  return cleanName;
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
    detectedYogaPlanets: new Map(),
    planetClassicalYogas: new Map(),
    planetDoshas: new Map(),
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
          inSign: placed.sign,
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
  const detectedYogaPlanets = new Map<string, Set<string>>();
  const planetClassicalYogas = new Map<string, string[]>();
  const planetDoshas = new Map<string, string[]>();

  const addPlanetDisplayEntry = (
    targetMap: Map<string, string[]>,
    planet: KnowledgeDiscoverPlanetName,
    displayLabel: string
  ) => {
    const clean = displayLabel.trim();
    if (!clean) return;
    const existing = targetMap.get(planet) || [];
    const normNew = normalizeYogaDisplayKey(clean);
    const matchIdx = existing.findIndex((item) => normalizeYogaDisplayKey(item) === normNew);
    if (matchIdx >= 0) {
      if (!hasQualifierTag(existing[matchIdx]) && hasQualifierTag(clean)) {
        existing[matchIdx] = clean;
        targetMap.set(planet, existing);
      }
      return;
    }
    targetMap.set(planet, [...existing, clean]);
  };

  const registerYogaOrDosha = (
    rawName: string,
    titleOrSummary?: string | null,
    opts?: {
      overwriteTitle?: boolean;
      explicitPlanets?: string[];
      isDosha?: boolean;
      displayLabel?: string | null;
    }
  ) => {
    const keys = matchYogaKeyFromItemName(rawName);
    const explicitResolved = Array.isArray(opts?.explicitPlanets)
      ? opts!.explicitPlanets
          .map((p) => normalizeVedicPlanetName(p))
          .filter((p): p is KnowledgeDiscoverPlanetName => Boolean(p))
      : [];
    const resolvedPlanets =
      explicitResolved.length > 0
        ? Array.from(new Set(explicitResolved))
        : extractCanonicalPlanetsFromNames([rawName], keys);

    for (const key of keys) {
      detectedYogaKeys.add(key);
      if (opts?.overwriteTitle || !detectedYogaTitles.has(key)) {
        detectedYogaTitles.set(key, titleOrSummary || rawName);
      }
      if (resolvedPlanets.length > 0) {
        const pSet = detectedYogaPlanets.get(key) || new Set<string>();
        for (const p of resolvedPlanets) pSet.add(p);
        detectedYogaPlanets.set(key, pSet);
      }
    }

    if (opts?.displayLabel !== null && resolvedPlanets.length > 0) {
      const displayLabel = opts?.displayLabel ?? rawName;
      const targetMap = opts?.isDosha ? planetDoshas : planetClassicalYogas;
      for (const p of resolvedPlanets) {
        addPlanetDisplayEntry(targetMap, p, displayLabel);
      }
    }
  };

  const rawDoshas = Array.isArray((chart as unknown as Record<string, any>)?.structuralFlags?.doshas)
    ? ((chart as unknown as Record<string, any>).structuralFlags.doshas as Array<{
        slug?: string;
        name?: string;
        summary?: string;
        notes?: string;
        active?: boolean;
        planets?: string[];
        cancelledOrMitigated?: boolean;
      }>)
    : [];
  const explicitInactiveDoshaKeys = new Set<string>();
  for (const d of rawDoshas) {
    if (!d || d.active !== false) continue;
    const rawNames = [d.slug, d.name].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    for (const rawName of rawNames) {
      if (norm(rawName).includes('bhanga')) continue;
      for (const key of matchYogaKeyFromItemName(rawName)) {
        explicitInactiveDoshaKeys.add(key);
      }
    }
  }

  const allYogas = [
    ...(Array.isArray(chart.yogas) ? chart.yogas : []),
    ...(Array.isArray(chart.scoredYogas) ? chart.scoredYogas : []),
  ];
  for (const y of allYogas) {
    if (!y?.name) continue;
    const status = (y as { status?: string }).status;
    const isConditionalStatus =
      status === 'Conditional' || status === 'Latent' || status === 'Blocked';
    const label = isConditionalStatus
      ? `${y.name} — ${status}${y.summary ? ` (${y.summary})` : ''}`
      : y.summary || y.name;
    const displayLabel = formatYogaLabelWithConditional(y.name, {
      summary: y.summary,
      status,
    });
    const rawPlanets = Array.isArray((y as { planets?: string[] }).planets)
      ? (y as { planets?: string[] }).planets
      : undefined;
    registerYogaOrDosha(y.name, label, {
      explicitPlanets: rawPlanets,
      isDosha: isDoshaLibraryOrSlug({ slug: y.name, title: y.name }),
      displayLabel,
    });
  }

  for (const d of rawDoshas) {
    if (!d || d.active === false) continue;
    const rawNames = [d.slug, d.name].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    const displayLabel = formatDoshaLabelWithMitigation(
      d.name || d.slug || '',
      d.cancelledOrMitigated
    );
    rawNames.forEach((rawName, idx) => {
      registerYogaOrDosha(rawName, d.summary || d.notes || d.name || rawName, {
        explicitPlanets: Array.isArray(d.planets) ? d.planets : undefined,
        isDosha: true,
        displayLabel: idx === 0 ? displayLabel : null,
      });
    });
  }

  // Deterministic jyotishMath fallback/floor so pre-existing saved charts also surface all classical Yogas,
  // Maha/Kahala/Dainya Parivartana exchanges, Neecha Bhanga, and Doshas (Manglik, Kaal Sarp, Pitru, Guru Chandal, Vish).
  if (ascSignIndex !== null && planets.length > 0) {
    const deterministicPlanets: PlanetPosition[] = [];
    const ascDeg = resolveDegreeInSign(ascRow) ?? 15;
    const ascLon =
      typeof ascRow?.longitude === 'number' && Number.isFinite(ascRow.longitude)
        ? ascRow.longitude
        : ascSignIndex * 30 + ascDeg;
    deterministicPlanets.push({
      name: 'Ascendant',
      longitude: ascLon,
      signIndex: ascSignIndex,
      sign: SIGNS[ascSignIndex],
      degreeInSign: ascDeg,
      dms: ascRow?.dms || '',
      nakshatra: ascendantNakshatra || ascRow?.nakshatra || '',
      nakshatraIndex: typeof ascRow?.nakshatraIndex === 'number' ? ascRow.nakshatraIndex : 0,
      nakshatraLord: ascRow?.nakshatraLord || '',
      pada: ascendantPada ?? 1,
      subLord: ascRow?.subLord || '',
      subSubLord: ascRow?.subSubLord || '',
      isRetrograde: false,
      house: 1,
      dignity: '',
    });
    for (const p of planets) {
      const rawP = chart.planets.find((cp) => cp.name === p.name);
      const deg = typeof p.degreeInSign === 'number' && Number.isFinite(p.degreeInSign) ? p.degreeInSign : 15;
      const lon =
        typeof rawP?.longitude === 'number' && Number.isFinite(rawP.longitude)
          ? rawP.longitude
          : p.signIndex * 30 + deg;
      deterministicPlanets.push({
        name: p.name,
        longitude: lon,
        signIndex: p.signIndex,
        sign: p.sign || SIGNS[p.signIndex],
        degreeInSign: deg,
        dms: rawP?.dms || '',
        nakshatra: p.nakshatra || '',
        nakshatraIndex: typeof rawP?.nakshatraIndex === 'number' ? rawP.nakshatraIndex : 0,
        nakshatraLord: rawP?.nakshatraLord || '',
        pada: p.pada || 1,
        subLord: rawP?.subLord || '',
        subSubLord: rawP?.subSubLord || '',
        isRetrograde: p.isRetrograde,
        house: p.house,
        dignity: p.dignity || '',
      });
    }

    const rawD9 = chart.vargas?.D9;
    const d9AscIdxForScanner =
      typeof rawD9?.ascendantSignIndex === 'number'
        ? ((rawD9.ascendantSignIndex % 12) + 12) % 12
        : null;
    const d9ForScanner =
      d9AscIdxForScanner !== null && Array.isArray(rawD9?.placements)
        ? {
            ascendantSignIndex: d9AscIdxForScanner,
            placements: rawD9.placements.map((pl) => ({
              name: pl.name,
              signIndex:
                typeof pl.signIndex === 'number'
                  ? ((pl.signIndex % 12) + 12) % 12
                  : Math.max(0, SIGNS.findIndex((s) => norm(s) === norm(pl.sign))),
              sign: pl.sign,
              house: pl.house,
            })),
          }
        : undefined;

    for (const y of computeMajorYogas(deterministicPlanets)) {
      registerYogaOrDosha(y.name, y.summary || y.name, {
        explicitPlanets: Array.isArray(y.planets) ? y.planets : undefined,
        isDosha: isDoshaLibraryOrSlug({ slug: y.name, title: y.name }),
        displayLabel: formatYogaLabelWithConditional(y.name, { summary: y.summary }),
      });
    }
    for (const exch of computeParivartanaExchanges(deterministicPlanets)) {
      registerYogaOrDosha(exch.name, exch.summary || exch.name, {
        explicitPlanets: Array.isArray(exch.planets) ? exch.planets : undefined,
        isDosha: false,
        displayLabel: exch.name,
      });
    }
    for (const nb of computeNeechaBhangaReports(deterministicPlanets, d9ForScanner)) {
      if (nb.isCancelled) {
        neechaBhangaPlanets.add(nb.planet);
        const nbName = `Neecha Bhanga Raja Yoga (${nb.planet})`;
        registerYogaOrDosha(
          nbName,
          `${nb.planet} debilitation cancelled (${nb.conditionsMet[0] || 'classical cancel'})`,
          {
            explicitPlanets: [nb.planet],
            isDosha: false,
            displayLabel: nbName,
          }
        );
      }
    }
    for (const d of scanClassicalDoshasDeterministic({
      planets: deterministicPlanets,
      d9: d9ForScanner,
      conditions: Array.isArray(chart.conditions) ? (chart.conditions as any) : undefined,
      ashtakavarga: chart.ashtakavarga as any,
    })) {
      if (!d.active) continue;
      const candidateKeys = [
        ...matchYogaKeyFromItemName(d.slug),
        ...matchYogaKeyFromItemName(d.name),
      ];
      if (candidateKeys.some((k) => explicitInactiveDoshaKeys.has(k))) continue;
      const displayLabel = formatDoshaLabelWithMitigation(d.name, d.cancelledOrMitigated);
      const rawNames = [d.slug, d.name].filter(Boolean);
      rawNames.forEach((rawName, idx) => {
        registerYogaOrDosha(rawName, d.notes || d.name, {
          explicitPlanets: Array.isArray(d.planets) ? d.planets : undefined,
          isDosha: true,
          displayLabel: idx === rawNames.length - 1 ? displayLabel : null,
        });
      });
    }
  }

  // Layer A Dossier enrichment: surface validated yogas, retain conditional/weak yogas with status labels, and include doshas
  if (layerA) {
    const validatedKeys = new Set<string>();
    if (Array.isArray(layerA.validated_yogas)) {
      for (const vy of layerA.validated_yogas) {
        if (!vy?.name) continue;
        const rawVyPlanets = Array.isArray((vy as { planets?: string[] }).planets)
          ? (vy as { planets?: string[] }).planets
          : undefined;
        registerYogaOrDosha(vy.name, vy.real_world_expression || vy.formula_proof || vy.name, {
          overwriteTitle: true,
          explicitPlanets: rawVyPlanets,
          isDosha: isDoshaLibraryOrSlug({ slug: vy.name, title: vy.name }),
          displayLabel: vy.name,
        });
        for (const key of matchYogaKeyFromItemName(vy.name)) {
          validatedKeys.add(key);
        }
      }
    }
    if (Array.isArray(layerA.suppressed_or_cosmetic_yogas)) {
      for (const sy of layerA.suppressed_or_cosmetic_yogas) {
        if (!sy?.name) continue;
        const conditionalLabel = sy.reason_downgraded
          ? `${sy.name} — Conditional (${sy.reason_downgraded})`
          : `${sy.name} — Conditional`;
        const keys = matchYogaKeyFromItemName(sy.name);
        const rawSyPlanets = Array.isArray((sy as { planets?: string[] }).planets)
          ? (sy as { planets?: string[] }).planets
          : undefined;
        const resolvedPlanets = rawSyPlanets?.length
          ? rawSyPlanets
              .map((p) => normalizeVedicPlanetName(p))
              .filter((p): p is KnowledgeDiscoverPlanetName => Boolean(p))
          : extractCanonicalPlanetsFromNames([sy.name], keys);
        const isDoshaItem = isDoshaLibraryOrSlug({ slug: sy.name, title: sy.name });
        for (const key of keys) {
          if (!validatedKeys.has(key)) {
            detectedYogaKeys.add(key);
            detectedYogaTitles.set(key, conditionalLabel);
          }
          if (resolvedPlanets.length > 0) {
            const pSet = detectedYogaPlanets.get(key) || new Set<string>();
            for (const p of resolvedPlanets) pSet.add(p);
            detectedYogaPlanets.set(key, pSet);
          }
        }
        const targetMap = isDoshaItem ? planetDoshas : planetClassicalYogas;
        for (const p of resolvedPlanets) {
          addPlanetDisplayEntry(targetMap, p, conditionalLabel);
        }
      }
    }
    if (Array.isArray(layerA.doshas_and_hidden_risks)) {
      for (const dr of layerA.doshas_and_hidden_risks) {
        if (!dr?.name) continue;
        const rawDrPlanets = Array.isArray((dr as { planets?: string[] }).planets)
          ? (dr as { planets?: string[] }).planets
          : undefined;
        registerYogaOrDosha(dr.name, dr.d1_trigger || dr.name, {
          explicitPlanets: rawDrPlanets,
          isDosha: true,
          displayLabel: dr.name,
        });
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
    detectedYogaPlanets,
    planetClassicalYogas,
    planetDoshas,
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
    d9AscendantSign: facts?.d9AscendantSign ?? null,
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

export function buildDiscoverPlanetProfiles(
  facts: ExtractedVedicChartFacts
): KnowledgeDiscoverPlanetProfile[] {
  const planetByName = new Map(
    facts.planets.map((p) => [p.name, p])
  );
  const lagnaRoles =
    facts.ascendantSignIndex !== null
      ? new Map(getLagnaFunctionalRoles(facts.ascendantSignIndex).map((r) => [r.planet, r]))
      : null;
  const d9List = facts.allVargaPlacements.get('D9') || facts.d9Placements;
  const d10List =
    facts.allVargaPlacements.get('D10') ||
    facts.d10Placements.map((p) => ({
      ...p,
      signIndex: Math.max(0, SIGNS.findIndex((s) => norm(s) === norm(p.sign))),
    }));

  const sortPlanetsCanonical = (list: string[]): string[] =>
    Array.from(new Set(list)).sort(
      (a, b) => (VEDIC_PLANET_ORDER.get(a) ?? 99) - (VEDIC_PLANET_ORDER.get(b) ?? 99)
    );

  return VEDIC_NINE_PLANETS.map((planetName) => {
    const p = planetByName.get(planetName);
    const sign = p?.sign ? `${planetName} in ${p.sign}` : '—';
    const house =
      p && p.house >= 1 && p.house <= 12
        ? `${planetName} in ${HOUSE_ORDINALS[p.house - 1]} House`
        : '—';
    const nakshatra = p?.nakshatra ? p.nakshatra : '—';
    const pada = p && p.pada >= 1 && p.pada <= 4 ? `Pada ${p.pada}` : '—';

    let dignity = p?.dignity?.trim() || '';
    if (!dignity && p) {
      dignity = getDignity(planetName, p.signIndex);
    }
    if (!dignity) dignity = '—';

    // Row 6: Special Conditions
    const specialConditions: string[] = [];
    if (facts.retrogradePlanets.has(planetName)) specialConditions.push('Retrograde');
    if (facts.combustPlanets.has(planetName)) specialConditions.push('Combust');
    if (facts.vargottamaPlanets.has(planetName)) specialConditions.push('Vargottama');
    if (facts.neechaBhangaPlanets.has(planetName)) specialConditions.push('Neecha Bhanga');
    if (facts.gandantaPlanets.has(planetName)) specialConditions.push('Gandanta');
    if (facts.pushkaraNavamshaPlanets.has(planetName)) specialConditions.push('Pushkara Navamsha');
    if (facts.pushkaraBhagaPlanets.has(planetName)) specialConditions.push('Pushkara Bhaga');
    if (facts.mrityuBhagaPlanets.has(planetName)) specialConditions.push('Mrityu Bhaga');
    if (facts.grahaYuddhaPlanets.has(planetName)) specialConditions.push('Graha Yuddha');
    for (const pair of facts.parivartanaPairs) {
      const [a, b] = pair.split('|');
      if (a === planetName || b === planetName) {
        const partner = a === planetName ? b : a;
        specialConditions.push(partner ? `Parivartana (${partner})` : 'Parivartana');
      }
    }

    // Row 7: Functional Role & Lordship (Rahu/Ketu classically distinct)
    const functionalLordship: string[] = [];
    if (planetName === 'Rahu' || planetName === 'Ketu') {
      functionalLordship.push('Shadow Node (No Rashi Lordship)');
    } else {
      const ownedHouses = facts.houseLordPlacements
        .filter((hl) => hl.lordPlanet === planetName)
        .map((hl) => hl.lordOfHouse)
        .sort((a, b) => a - b);
      if (ownedHouses.length > 0) {
        functionalLordship.push(
          `Lord of ${ownedHouses.map((h) => HOUSE_ORDINALS[h - 1]).join(' & ')}`
        );
      }
      if (facts.yogakarakaPlanets.has(planetName)) functionalLordship.push('Yogakaraka');
      else if (facts.functionalBeneficPlanets.has(planetName)) {
        functionalLordship.push('Functional Benefic');
      } else if (facts.functionalMaleficPlanets.has(planetName)) {
        functionalLordship.push('Functional Malefic');
      } else {
        const roleInfo = lagnaRoles?.get(planetName);
        if (roleInfo?.functionalNature) {
          functionalLordship.push(roleInfo.functionalNature);
        }
      }
      if (facts.marakaPlanets.has(planetName)) functionalLordship.push('Maraka');
      if (facts.badhakaPlanets.has(planetName)) functionalLordship.push('Badhaka');
    }

    // Row 8: Conjunctions
    const conjunctionPartners: string[] = [];
    for (const pair of facts.conjunctions) {
      const [a, b] = pair.split('|');
      if (a === planetName && b) conjunctionPartners.push(b);
      else if (b === planetName && a) conjunctionPartners.push(a);
    }
    const conjunctions = sortPlanetsCanonical(conjunctionPartners);

    // Row 9: Aspects
    const housesAspectedNums: number[] = [];
    for (const edge of facts.planetAspectsHouse) {
      const [fromP, houseStr] = edge.split('|');
      if (fromP !== planetName) continue;
      const h = Number(houseStr);
      if (Number.isInteger(h) && h >= 1 && h <= 12) housesAspectedNums.push(h);
    }
    const housesAspected = Array.from(new Set(housesAspectedNums))
      .sort((a, b) => a - b)
      .map((h) => `${HOUSE_ORDINALS[h - 1]} House`);

    const planetsAspectedRaw: string[] = [];
    const aspectedByRaw: string[] = [];
    for (const edge of facts.planetAspectsPlanet) {
      const [fromP, toP] = edge.split('|');
      if (fromP === planetName && toP) planetsAspectedRaw.push(toP);
      if (toP === planetName && fromP) aspectedByRaw.push(fromP);
    }
    const aspects = {
      housesAspected,
      planetsAspected: sortPlanetsCanonical(planetsAspectedRaw),
      aspectedBy: sortPlanetsCanonical(aspectedByRaw),
    };

    // Row 10: Classical Yogas
    const classicalYogas = [...(facts.planetClassicalYogas?.get(planetName) || [])];

    // Row 11: Doshas
    const doshas = [...(facts.planetDoshas?.get(planetName) || [])];

    // Row 12: Jaimini Karakas
    const jaiminiKarakas: string[] = facts.karakaPlacements
      .filter((k) => norm(k.planet) === norm(planetName))
      .map((k) => KARAKA_FULL_TITLES[k.code] || k.code);
    if (jaiminiKarakas.length === 0) {
      if (facts.atmakaraka && norm(facts.atmakaraka) === norm(planetName)) {
        jaiminiKarakas.push(KARAKA_FULL_TITLES.AK);
      }
      if (facts.amatyakaraka && norm(facts.amatyakaraka) === norm(planetName)) {
        jaiminiKarakas.push(KARAKA_FULL_TITLES.AmK);
      }
      if (facts.darakaraka && norm(facts.darakaraka) === norm(planetName)) {
        jaiminiKarakas.push(KARAKA_FULL_TITLES.DK);
      }
    }

    // Row 13: Divisional Charts (D9 / D10)
    const divisionalCharts: string[] = [];
    const d9Pos = d9List.find((item) => norm(item.planet) === norm(planetName));
    if (d9Pos && d9Pos.sign) {
      const d9Dig = getDignity(planetName, d9Pos.signIndex);
      const showDig = d9Dig && d9Dig !== 'Neutral' && d9Dig !== 'Lagna';
      divisionalCharts.push(
        showDig
          ? `D9 ${d9Pos.sign} (H${d9Pos.house}, ${d9Dig})`
          : `D9 ${d9Pos.sign} (H${d9Pos.house})`
      );
    }
    const d10Pos = d10List.find((item) => norm(item.planet) === norm(planetName));
    if (d10Pos && d10Pos.sign) {
      const d10Dig = getDignity(planetName, d10Pos.signIndex);
      const showDig = d10Dig && d10Dig !== 'Neutral' && d10Dig !== 'Lagna';
      divisionalCharts.push(
        showDig
          ? `D10 ${d10Pos.sign} (H${d10Pos.house}, ${d10Dig})`
          : `D10 ${d10Pos.sign} (H${d10Pos.house})`
      );
    }

    // Row 14: Timing (Vimshottari MD / AD)
    const currentDashaLabel = facts.currentDashaLabel ?? null;
    const isMd = Boolean(
      facts.currentMahadasha && norm(facts.currentMahadasha) === norm(planetName)
    );
    const isAd = Boolean(
      facts.currentAntardasha && norm(facts.currentAntardasha) === norm(planetName)
    );
    const timing: KnowledgeDiscoverPlanetProfile['timing'] =
      isMd && isAd
        ? {
            status: 'Active MD & AD',
            label: currentDashaLabel
              ? `Active MD & AD (${currentDashaLabel})`
              : 'Active MD & AD',
            currentDashaLabel,
          }
        : isMd
        ? {
            status: 'Active Mahadasha',
            label: currentDashaLabel
              ? `Active Mahadasha (${currentDashaLabel})`
              : 'Active Mahadasha',
            currentDashaLabel,
          }
        : isAd
        ? {
            status: 'Active Antardasha',
            label: currentDashaLabel
              ? `Active Antardasha (${currentDashaLabel})`
              : 'Active Antardasha',
            currentDashaLabel,
          }
        : {
            status: 'Upcoming / Inactive',
            label: currentDashaLabel
              ? `Upcoming / Inactive (Current: ${currentDashaLabel})`
              : 'Upcoming / Inactive',
            currentDashaLabel,
          };

    return {
      planet: planetName,
      sign,
      house,
      nakshatra,
      pada,
      dignity,
      specialConditions,
      functionalLordship,
      conjunctions,
      aspects,
      classicalYogas,
      doshas,
      jaiminiKarakas,
      divisionalCharts,
      timing,
    };
  });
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
    if (facts.ascendantPada && facts.ascendantPada >= 1 && facts.ascendantPada <= 4) {
      add(`vedic-nakshatra-${ascNakSlug}-pada-${facts.ascendantPada}`);
    }
  }

  if (facts.ascendantLordHouse && facts.ascendantLordHouse >= 1 && facts.ascendantLordHouse <= 12) {
    const ascLordHouseOrd = HOUSE_ORDINALS[facts.ascendantLordHouse - 1];
    add(`vedic-ascendant-lord-in-${ascLordHouseOrd}-house`);
    add(`vedic-1st-lord-in-${ascLordHouseOrd}-house`);
  }
  if (facts.ascendantLord) {
    const ascLordSlug = slugPart(facts.ascendantLord);
    const ascLordPos = facts.planets.find((p) => norm(p.name) === norm(facts.ascendantLord));
    if (ascLordPos?.nakshatra) {
      add(`vedic-${ascLordSlug}-in-nakshatra-${slugPart(ascLordPos.nakshatra)}`);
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
        add(`vedic-d9-${ascLordSlug}-in-${slugPart(d9AscLord.sign)}`);
      }
    }
  }
  for (const cv of facts.d1LordInVargaHouse) {
    if (cv.d1House >= 1 && cv.d1House <= 12 && cv.vargaHouse >= 1 && cv.vargaHouse <= 12) {
      const lordOrd = HOUSE_ORDINALS[cv.d1House - 1];
      const vHouseOrd = HOUSE_ORDINALS[cv.vargaHouse - 1];
      const vLower = cv.varga.toLowerCase();
      add(`vedic-d1-${lordOrd}-lord-in-${vLower}-${vHouseOrd}-house`);
      if (cv.d1House === 1 && cv.varga === 'D9') {
        add(`vedic-d1-ascendant-lord-in-d9-${vHouseOrd}-house`);
        if (cv.lordPlanet) {
          add(`vedic-d9-${slugPart(cv.lordPlanet)}-in-${vHouseOrd}-house`);
          if (cv.vargaSign) {
            add(`vedic-d9-${slugPart(cv.lordPlanet)}-in-${slugPart(cv.vargaSign)}`);
          }
        }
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
  if (facts.yogakarakaPlanets.size > 0) {
    add('vedic-role-yogakaraka');
    for (const p of facts.yogakarakaPlanets) {
      add(`vedic-role-yogakaraka-${slugPart(p)}`);
    }
  }
  if (facts.marakaPlanets.size > 0) {
    add('vedic-role-maraka');
  }
  if (facts.badhakaPlanets.size > 0) {
    add('vedic-role-badhaka');
  }
  if (facts.atmakaraka) {
    add('vedic-jaimini-atmakaraka');
    add(`vedic-atmakaraka-${slugPart(facts.atmakaraka)}`);
  }
  if (facts.amatyakaraka) {
    add('vedic-jaimini-amatyakaraka');
    add(`vedic-amatyakaraka-${slugPart(facts.amatyakaraka)}`);
  }
  if (facts.darakaraka) {
    add('vedic-jaimini-darakaraka');
    add(`vedic-darakaraka-${slugPart(facts.darakaraka)}`);
  }
  for (const kp of facts.karakaPlacements) {
    if (norm(kp.code) === 'ak' && kp.karakamshaSign) {
      add(`vedic-jaimini-karakamsha-${slugPart(kp.karakamshaSign)}`);
    }
  }
  if (facts.hasParivartana) {
    add('vedic-parivartana-yoga');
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
        return facts.d9HouseLordships.some((l) => {
          if (l.lordOfHouse !== lordH || l.inHouse !== inH) return false;
          if (clause.planet && norm(l.lordPlanet) !== norm(clause.planet)) return false;
          if (clause.sign) {
            const d9Sign =
              l.inSign ||
              facts.d9Placements.find((d) => norm(d.planet) === norm(l.lordPlanet))?.sign ||
              '';
            if (!d9Sign || norm(d9Sign) !== norm(clause.sign)) return false;
          }
          return true;
        });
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
      if (!inH || facts.ascendantLordHouse !== inH) return false;
      if (clause.planet && (!facts.ascendantLord || norm(facts.ascendantLord) !== norm(clause.planet))) {
        return false;
      }
      if (clause.sign) {
        const ascLordSign =
          facts.houseLordPlacements.find((l) => l.lordOfHouse === 1)?.inSign ||
          (facts.ascendantLord
            ? facts.planets.find((p) => norm(p.name) === norm(facts.ascendantLord))?.sign
            : undefined) ||
          '';
        if (!ascLordSign || norm(ascLordSign) !== norm(clause.sign)) return false;
      }
      return true;
    }
    case 'house_lordship': {
      const lordH = clause.lordOfHouse;
      const inH = clause.inHouse ?? clause.house;
      if (!lordH || !inH) return false;
      return facts.houseLordPlacements.some((l) => {
        if (l.lordOfHouse !== lordH || l.inHouse !== inH) return false;
        if (clause.planet && norm(l.lordPlanet) !== norm(clause.planet)) return false;
        if (clause.sign) {
          const placedSign =
            l.inSign ||
            facts.planets.find((p) => norm(p.name) === norm(l.lordPlanet))?.sign ||
            '';
          if (!placedSign || norm(placedSign) !== norm(clause.sign)) return false;
        }
        return true;
      });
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
      return Boolean(
        clause.yogaName &&
          matchYogaKeyFromItemName(clause.yogaName).some((k) => facts.detectedYogaKeys.has(k))
      );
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
  linkTeachingScope?: string | null,
  collectionScope: KnowledgeCollectionScope = 'placement'
): { ok: true; reason?: string } | { ok: false; reason: string } {
  const title = video.title || '';
  const pred = video.applicability_json || null;

  if (contextLens !== 'transits') {
    const allowEvergreenTransitWording =
      contextLens === 'astrology' && librarySpec?.kind === 'transit_concept';
    if (allowEvergreenTransitWording) {
      if (hasCalendarYear2018To2030(title) || hasMonthOrDateForecastSignal(title)) {
        return {
          ok: false,
          reason:
            'Isolated to Transits forecasts: contains calendar year or month/date forecast window.',
        };
      }
    } else if (hasNonTransitForbiddenDateOrTransitTitle(title)) {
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

const SPECIFIC_PLACEMENT_SPEC_KINDS = new Set<KnowledgeMatchSpec['kind']>([
  'planet_house',
  'planet_sign',
  'conjunction',
  'ascendant',
  'ascendant_nakshatra',
  'ascendant_lord',
  'ascendant_conditional',
  'sign_house',
  'house_lordship',
  'nakshatra_pada',
  'planet_nakshatra',
  'divisional_ascendant',
  'divisional_lordship',
  'divisional_conjunction',
  'divisional_placement',
  'mahadasha',
  'mahadasha_antardasha',
  'cross_varga_lord',
  'varga_lord_d1_nakshatra',
  'karaka_in_varga',
  'yoga_dosha',
]);

function isSpecificPlacementLibrarySpec(spec: KnowledgeMatchSpec | null | undefined): boolean {
  if (!spec) return false;
  if (SPECIFIC_PLACEMENT_SPEC_KINDS.has(spec.kind)) return true;
  if (spec.kind === 'condition' || spec.kind === 'special_condition') {
    return Boolean(spec.planet);
  }
  if (spec.kind === 'aspect' || spec.kind === 'aspect_relationship') {
    return Boolean(spec.targetPlanet || spec.targetHouse || spec.house || spec.secondaryPlanet);
  }
  if (spec.kind === 'jaimini') {
    const mTag = norm(spec.methodTag);
    return mTag !== 'chara_karakas' && mTag !== 'karakas';
  }
  return false;
}

function normalizeConditionKey(raw: string | undefined | null): string {
  const cond = norm(raw).replace(/-/g, '_');
  if (!cond) return '';
  if (cond === 'exalted' || cond === 'exaltation') return 'exalted';
  if (cond === 'debilitated' || cond === 'debilitation') return 'debilitated';
  if (cond === 'combust' || cond === 'combustion') return 'combust';
  if (cond === 'retrograde' || cond === 'retrogression') return 'retrograde';
  if (cond === 'own_sign') return 'own_sign';
  if (cond === 'pushkara' || cond === 'pushkara_navamsha' || cond === 'pushkara_bhaga') return 'pushkara';
  if (cond === 'mrityu' || cond === 'mrityu_bhaga') return 'mrityu_bhaga';
  if (cond === 'graha_yuddha' || cond === 'planetary_war') return 'graha_yuddha';
  if (cond === 'neecha_bhanga') return 'neecha_bhanga';
  if (cond === 'vargottama') return 'vargottama';
  if (cond === 'gandanta') return 'gandanta';
  if (cond === 'digbala') return 'digbala';
  if (
    cond === 'avastha' ||
    cond === 'avasthas' ||
    cond === 'baladi_avastha' ||
    cond === 'jagradadi' ||
    cond === 'jagradadi_avastha' ||
    cond === 'deeptaadi' ||
    cond === 'deeptaadi_avastha'
  ) {
    return 'avasthas';
  }
  return cond;
}

function extractNormalizedConjunctionPlanets(source: {
  planets?: string[];
  planet?: string;
  secondaryPlanet?: string;
}): string[] {
  const raw =
    Array.isArray(source.planets) && source.planets.length >= 2
      ? source.planets
      : source.planet && source.secondaryPlanet
      ? [source.planet, source.secondaryPlanet]
      : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of raw) {
    const n = norm(p);
    if (n && !seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  return out;
}

function areNormalizedPlanetSetsEqual(a: string[], b: string[]): boolean {
  if (a.length === 0 || a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((item) => setB.has(item));
}

function getEffectiveDivisionalChart(source: {
  kind?: string;
  divisionalChart?: string;
  targetVarga?: string;
}): string {
  const raw = (source.divisionalChart || source.targetVarga || '').toUpperCase().trim();
  if (raw) return raw;
  if (
    source.kind === 'divisional_ascendant' ||
    source.kind === 'divisional_lordship' ||
    source.kind === 'divisional_conjunction'
  ) {
    return 'D9';
  }
  return 'D1';
}

function checkExtraLinkConditionAgainstSpec(
  linkConditionJson: KnowledgeTeachingCondition | null | undefined,
  spec: KnowledgeMatchSpec
): { ok: true } | { ok: false; reason: string } {
  if (!linkConditionJson) return { ok: true };

  if (linkConditionJson.ascendantSign) {
    if (!spec.ascendantSign || norm(spec.ascendantSign) !== norm(linkConditionJson.ascendantSign)) {
      return {
        ok: false,
        reason: `Excluded from exact topic: link restricts to ${linkConditionJson.ascendantSign} Ascendant.`,
      };
    }
  }

  if (linkConditionJson.divisionalChart) {
    const linkDiv = linkConditionJson.divisionalChart.toUpperCase().trim();
    const specDiv = getEffectiveDivisionalChart(spec);
    if (linkDiv && linkDiv !== specDiv) {
      return {
        ok: false,
        reason: `Excluded from exact topic: link restricts chart scope to ${linkDiv} (topic is ${specDiv}).`,
      };
    }
  }

  if (
    linkConditionJson.customCondition &&
    spec.kind !== 'ascendant_conditional' &&
    spec.kind !== 'custom' &&
    !spec.conceptKey
  ) {
    const custom = linkConditionJson.customCondition.trim();
    const houseMatch = custom.match(/\bhouse\s*(\d{1,2})\b/i);
    if (houseMatch) {
      const h = Number(houseMatch[1]);
      const specHouse = spec.house ?? spec.inHouse ?? spec.vargaHouse;
      if (!specHouse || specHouse !== h) {
        return {
          ok: false,
          reason: `Excluded from exact topic: link carries extra house restriction ("${custom}").`,
        };
      }
    }
    const signMatch = custom.match(/\bin\s+([A-Za-z]+)\b/i);
    if (signMatch) {
      const resolvedSign = resolveSignAlias(signMatch[1]);
      if (resolvedSign && (!spec.sign || norm(spec.sign) !== norm(resolvedSign))) {
        return {
          ok: false,
          reason: `Excluded from exact topic: link carries extra sign restriction ("${custom}").`,
        };
      }
    }
  }

  return { ok: true };
}

function checkExtraClauseFields(
  clause: KnowledgeApplicabilityClause,
  spec: KnowledgeMatchSpec,
  opts: {
    allowHouse?: boolean;
    allowSign?: boolean;
    allowPlanet?: boolean;
    allowAscendantSign?: boolean;
    allowNakshatra?: boolean;
    allowPada?: boolean;
    allowCondition?: boolean;
  } = {}
): string | null {
  const clauseHouse = clause.house ?? clause.inHouse;
  const specHouse = spec.house ?? spec.inHouse ?? spec.vargaHouse;
  if (!opts.allowHouse && (clauseHouse || clause.vargaHouse)) {
    return `extra house restriction (${clauseHouse ?? clause.vargaHouse})`;
  }
  if (!opts.allowSign && clause.sign) {
    return `extra sign restriction (${clause.sign})`;
  }
  if (!opts.allowPlanet && clause.planet) {
    return `extra planet restriction (${clause.planet})`;
  }
  if (!opts.allowAscendantSign && clause.ascendantSign) {
    return `extra ascendant restriction (${clause.ascendantSign})`;
  }
  if (!opts.allowNakshatra && clause.nakshatra) {
    return `extra nakshatra restriction (${clause.nakshatra})`;
  }
  if (!opts.allowPada && clause.pada) {
    return `extra pada restriction (Pada ${clause.pada})`;
  }
  if (!opts.allowCondition && (clause.condition || clause.planetCondition || clause.functionalRole)) {
    return `extra condition restriction (${clause.condition || clause.planetCondition || clause.functionalRole})`;
  }
  if (opts.allowHouse && clauseHouse && specHouse && clauseHouse !== specHouse) {
    return `house mismatch (${clauseHouse} vs ${specHouse})`;
  }
  if (opts.allowSign && clause.sign && spec.sign && norm(clause.sign) !== norm(spec.sign)) {
    return `sign mismatch (${clause.sign} vs ${spec.sign})`;
  }
  return null;
}

function isClauseAllowedInExactTopic(
  clause: KnowledgeApplicabilityClause,
  spec: KnowledgeMatchSpec
): { ok: true } | { ok: false; reason: string } {
  const specDiv = getEffectiveDivisionalChart(spec);
  const clauseDiv = getEffectiveDivisionalChart(clause);

  if (
    clause.ascendantSign &&
    clause.kind !== 'ascendant' &&
    clause.kind !== 'divisional_ascendant' &&
    (!spec.ascendantSign || norm(spec.ascendantSign) !== norm(clause.ascendantSign))
  ) {
    return {
      ok: false,
      reason: `Excluded from exact topic: clause restricts to ${clause.ascendantSign} Ascendant.`,
    };
  }

  switch (spec.kind) {
    case 'conjunction': {
      if (clause.kind !== 'conjunction' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected D1 conjunction clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      const specPlanets = extractNormalizedConjunctionPlanets(spec);
      const clausePlanets = extractNormalizedConjunctionPlanets(clause);
      if (!areNormalizedPlanetSetsEqual(specPlanets, clausePlanets)) {
        return {
          ok: false,
          reason: `Excluded from exact topic: conjunction planet set [${clausePlanets.join('+')}] does not match [${specPlanets.join('+')}].`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: true,
        allowHouse: Boolean(spec.house ?? spec.inHouse),
        allowSign: Boolean(spec.sign),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: conjunction has ${extra}.` };
      return { ok: true };
    }

    case 'divisional_conjunction': {
      if (
        (clause.kind !== 'divisional_conjunction' && clause.kind !== 'conjunction') ||
        clauseDiv !== specDiv
      ) {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected ${specDiv} conjunction clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      const specPlanets = extractNormalizedConjunctionPlanets(spec);
      const clausePlanets = extractNormalizedConjunctionPlanets(clause);
      if (!areNormalizedPlanetSetsEqual(specPlanets, clausePlanets)) {
        return {
          ok: false,
          reason: `Excluded from exact topic: ${specDiv} conjunction [${clausePlanets.join('+')}] does not match [${specPlanets.join('+')}].`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: true,
        allowHouse: Boolean(spec.house ?? spec.inHouse),
        allowSign: Boolean(spec.sign),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: ${specDiv} conjunction has ${extra}.` };
      return { ok: true };
    }

    case 'planet_house': {
      if (clause.kind !== 'planet_house' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected D1 planet_house clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      if (
        norm(clause.planet) !== norm(spec.planet) ||
        (clause.house ?? clause.inHouse) !== (spec.house ?? spec.inHouse)
      ) {
        return {
          ok: false,
          reason: `Excluded from exact topic: ${clause.planet} in H${clause.house ?? clause.inHouse} does not match ${spec.planet} in H${spec.house ?? spec.inHouse}.`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: true,
        allowHouse: true,
        allowSign: Boolean(spec.sign),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: placement has ${extra}.` };
      return { ok: true };
    }

    case 'planet_sign': {
      if (clause.kind !== 'planet_sign' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected D1 planet_sign clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      if (norm(clause.planet) !== norm(spec.planet) || norm(clause.sign) !== norm(spec.sign)) {
        return {
          ok: false,
          reason: `Excluded from exact topic: ${clause.planet} in ${clause.sign} does not match ${spec.planet} in ${spec.sign}.`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: true,
        allowSign: true,
        allowHouse: Boolean(spec.house ?? spec.inHouse),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: placement has ${extra}.` };
      return { ok: true };
    }

    case 'ascendant': {
      if (clause.kind !== 'ascendant' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected D1 ascendant clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      const cSign = clause.ascendantSign || clause.sign;
      const sSign = spec.ascendantSign || spec.sign;
      if (norm(cSign) !== norm(sSign)) {
        return {
          ok: false,
          reason: `Excluded from exact topic: ${cSign} Ascendant does not match ${sSign} Ascendant.`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowSign: true,
        allowAscendantSign: true,
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: ascendant has ${extra}.` };
      return { ok: true };
    }

    case 'ascendant_nakshatra': {
      if (clause.kind !== 'ascendant_nakshatra' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected ascendant_nakshatra clause (got ${clause.kind}).`,
        };
      }
      if (norm(clause.nakshatra) !== norm(spec.nakshatra)) {
        return { ok: false, reason: `Excluded from exact topic: Lagna nakshatra ${clause.nakshatra} !== ${spec.nakshatra}.` };
      }
      if (spec.ascendantSign || spec.sign) {
        if (norm(clause.ascendantSign || clause.sign) !== norm(spec.ascendantSign || spec.sign)) {
          return { ok: false, reason: `Excluded from exact topic: ascendant sign mismatch.` };
        }
      } else if (clause.ascendantSign || clause.sign) {
        return { ok: false, reason: `Excluded from exact topic: extra ascendant sign restriction.` };
      }
      if (spec.pada) {
        if (clause.pada !== spec.pada) {
          return { ok: false, reason: `Excluded from exact topic: pada ${clause.pada} !== ${spec.pada}.` };
        }
      } else if (clause.pada) {
        return { ok: false, reason: `Excluded from exact topic: extra pada restriction.` };
      }
      return { ok: true };
    }

    case 'ascendant_lord': {
      const isMatchingLord =
        clause.kind === 'ascendant_lord' ||
        (clause.kind === 'house_lordship' && clause.lordOfHouse === 1);
      if (!isMatchingLord || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected D1 ascendant_lord clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      if ((clause.inHouse ?? clause.house) !== (spec.inHouse ?? spec.house)) {
        return { ok: false, reason: `Excluded from exact topic: Ascendant Lord house mismatch.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowHouse: true,
        allowSign: Boolean(spec.sign),
        allowPlanet: Boolean(spec.planet),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: ascendant lord has ${extra}.` };
      if (spec.planet && clause.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: ascendant lord planet mismatch.` };
      }
      return { ok: true };
    }

    case 'house_lordship': {
      const isMatchingLord =
        clause.kind === 'house_lordship' ||
        (spec.lordOfHouse === 1 && clause.kind === 'ascendant_lord');
      if (!isMatchingLord || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected D1 house_lordship clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      const clauseLordH = clause.lordOfHouse ?? (clause.kind === 'ascendant_lord' ? 1 : 0);
      const clauseInH = clause.inHouse ?? clause.house;
      if (clauseLordH !== spec.lordOfHouse || clauseInH !== (spec.inHouse ?? spec.house)) {
        return {
          ok: false,
          reason: `Excluded from exact topic: ${clauseLordH}L in H${clauseInH} does not match ${spec.lordOfHouse}L in H${spec.inHouse ?? spec.house}.`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowHouse: true,
        allowSign: Boolean(spec.sign),
        allowPlanet: Boolean(spec.planet),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: house lordship has ${extra}.` };
      if (spec.planet && clause.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: lord planet mismatch.` };
      }
      return { ok: true };
    }

    case 'sign_house': {
      if (clause.kind !== 'sign_house' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected D1 sign_house clause (got ${clause.kind}).`,
        };
      }
      if (
        norm(clause.sign) !== norm(spec.sign) ||
        (clause.house ?? clause.inHouse) !== (spec.house ?? spec.inHouse)
      ) {
        return { ok: false, reason: `Excluded from exact topic: sign_house mismatch.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowSign: true,
        allowHouse: true,
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: sign_house has ${extra}.` };
      return { ok: true };
    }

    case 'nakshatra': {
      if (clause.kind !== 'nakshatra' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected bare nakshatra clause (got ${clause.kind}).`,
        };
      }
      if (norm(clause.nakshatra) !== norm(spec.nakshatra)) {
        return { ok: false, reason: `Excluded from exact topic: nakshatra mismatch (${clause.nakshatra} !== ${spec.nakshatra}).` };
      }
      const extra = checkExtraClauseFields(clause, spec, { allowNakshatra: true });
      if (extra) return { ok: false, reason: `Excluded from exact topic: nakshatra has ${extra}.` };
      return { ok: true };
    }

    case 'nakshatra_pada': {
      if (clause.kind !== 'nakshatra_pada' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected nakshatra_pada clause (got ${clause.kind}).`,
        };
      }
      if (norm(clause.nakshatra) !== norm(spec.nakshatra) || clause.pada !== spec.pada) {
        return { ok: false, reason: `Excluded from exact topic: nakshatra/pada mismatch.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowNakshatra: true,
        allowPada: true,
        allowPlanet: Boolean(spec.planet),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: nakshatra_pada has ${extra}.` };
      return { ok: true };
    }

    case 'planet_nakshatra': {
      if (clause.kind !== 'planet_nakshatra' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected planet_nakshatra clause (got ${clause.kind}).`,
        };
      }
      if (
        norm(clause.planet) !== norm(spec.planet) ||
        norm(clause.nakshatra) !== norm(spec.nakshatra)
      ) {
        return { ok: false, reason: `Excluded from exact topic: planet_nakshatra mismatch.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: true,
        allowNakshatra: true,
        allowPada: Boolean(spec.pada),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: planet_nakshatra has ${extra}.` };
      if (spec.pada && clause.pada && clause.pada !== spec.pada) {
        return { ok: false, reason: `Excluded from exact topic: pada ${clause.pada} !== ${spec.pada}.` };
      }
      return { ok: true };
    }

    case 'divisional_ascendant': {
      const isDivAsc =
        clause.kind === 'divisional_ascendant' ||
        (clause.kind === 'ascendant' && clauseDiv !== 'D1');
      if (!isDivAsc || clauseDiv !== specDiv) {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected ${specDiv} divisional_ascendant (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      if (norm(clause.ascendantSign || clause.sign) !== norm(spec.ascendantSign || spec.sign)) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} ascendant sign mismatch.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowSign: true,
        allowAscendantSign: true,
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: ${specDiv} ascendant has ${extra}.` };
      return { ok: true };
    }

    case 'divisional_lordship': {
      const isDivLord =
        clause.kind === 'divisional_lordship' ||
        ((clause.kind === 'ascendant_lord' || clause.kind === 'house_lordship') &&
          clauseDiv !== 'D1');
      if (!isDivLord || clauseDiv !== specDiv) {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected ${specDiv} divisional_lordship (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      const clauseLordH = clause.lordOfHouse ?? (clause.kind === 'ascendant_lord' ? 1 : 0);
      const specLordH = spec.lordOfHouse ?? 1;
      if (
        clauseLordH !== specLordH ||
        (clause.inHouse ?? clause.house) !== (spec.inHouse ?? spec.house)
      ) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} lordship mismatch.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowHouse: true,
        allowSign: Boolean(spec.sign),
        allowPlanet: Boolean(spec.planet),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: ${specDiv} lordship has ${extra}.` };
      if (spec.planet && clause.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} lord planet mismatch.` };
      }
      return { ok: true };
    }

    case 'divisional_placement': {
      const isDivPlace =
        clause.kind === 'divisional_placement' ||
        ((clause.kind === 'planet_house' || clause.kind === 'planet_sign') && clauseDiv !== 'D1');
      if (!isDivPlace || clauseDiv !== specDiv) {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected ${specDiv} divisional_placement (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      if (norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} planet ${clause.planet} !== ${spec.planet}.` };
      }
      const expectedH = spec.house ?? spec.inHouse ?? spec.vargaHouse;
      const clauseH = clause.house ?? clause.inHouse ?? clause.vargaHouse;
      if (expectedH && clauseH !== expectedH) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} house mismatch.` };
      }
      if (!expectedH && clauseH) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} placement adds extra house H${clauseH}.` };
      }
      if (spec.sign && norm(clause.sign) !== norm(spec.sign)) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} sign mismatch.` };
      }
      if (!spec.sign && clause.sign) {
        return { ok: false, reason: `Excluded from exact topic: ${specDiv} placement adds extra sign ${clause.sign}.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: true,
        allowHouse: Boolean(expectedH),
        allowSign: Boolean(spec.sign),
        allowAscendantSign: Boolean(spec.ascendantSign),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: ${specDiv} placement has ${extra}.` };
      return { ok: true };
    }

    case 'divisional_concept': {
      if (clauseDiv !== specDiv) {
        return {
          ok: false,
          reason: `Excluded from exact topic: clause chart ${clauseDiv} does not match ${specDiv}.`,
        };
      }
      return { ok: true };
    }

    case 'mahadasha': {
      if (clause.kind !== 'mahadasha' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected mahadasha clause (got ${clause.kind}).`,
        };
      }
      if (norm(clause.dashaPlanet) !== norm(spec.dashaPlanet)) {
        return { ok: false, reason: `Excluded from exact topic: Mahadasha planet mismatch (${clause.dashaPlanet} !== ${spec.dashaPlanet}).` };
      }
      if (clause.antardashaPlanet) {
        return { ok: false, reason: `Excluded from exact topic: video adds Antardasha restriction (${clause.antardashaPlanet}).` };
      }
      const extra = checkExtraClauseFields(clause, spec);
      if (extra) return { ok: false, reason: `Excluded from exact topic: mahadasha has ${extra}.` };
      return { ok: true };
    }

    case 'mahadasha_antardasha': {
      if (clause.kind !== 'mahadasha_antardasha' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected mahadasha_antardasha clause (got ${clause.kind}).`,
        };
      }
      if (
        norm(clause.dashaPlanet) !== norm(spec.dashaPlanet) ||
        norm(clause.antardashaPlanet) !== norm(spec.antardashaPlanet)
      ) {
        return { ok: false, reason: `Excluded from exact topic: Mahadasha-Antardasha mismatch.` };
      }
      const extra = checkExtraClauseFields(clause, spec);
      if (extra) return { ok: false, reason: `Excluded from exact topic: dasha pair has ${extra}.` };
      return { ok: true };
    }

    case 'condition': {
      if (clause.kind !== 'condition' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected condition clause (got ${clause.kind} in ${clauseDiv}).`,
        };
      }
      const specCond = normalizeConditionKey(spec.condition || spec.planetCondition);
      const clauseCond = normalizeConditionKey(clause.condition || clause.planetCondition);
      if (!specCond || clauseCond !== specCond) {
        return { ok: false, reason: `Excluded from exact topic: condition ${clauseCond} !== ${specCond}.` };
      }
      if (spec.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: condition planet ${clause.planet} !== ${spec.planet}.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowCondition: true,
        allowPlanet: true,
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: condition has ${extra}.` };
      return { ok: true };
    }

    case 'special_condition': {
      if (clause.kind !== 'special_condition' && clause.kind !== 'condition') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected special_condition clause (got ${clause.kind}).`,
        };
      }
      if (spec.functionalRole && norm(clause.functionalRole).replace(/-/g, '_') !== norm(spec.functionalRole).replace(/-/g, '_')) {
        return { ok: false, reason: `Excluded from exact topic: functionalRole mismatch.` };
      }
      if (!spec.functionalRole && clause.functionalRole) {
        return { ok: false, reason: `Excluded from exact topic: unexpected functionalRole ${clause.functionalRole}.` };
      }
      const specCond = normalizeConditionKey(spec.planetCondition || spec.condition);
      const clauseCond = normalizeConditionKey(clause.planetCondition || clause.condition);
      if (specCond && clauseCond !== specCond) {
        return { ok: false, reason: `Excluded from exact topic: condition mismatch.` };
      }
      if (spec.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: planet mismatch.` };
      }
      if (spec.lordOfHouse && clause.lordOfHouse !== spec.lordOfHouse) {
        return { ok: false, reason: `Excluded from exact topic: lordOfHouse mismatch.` };
      }
      if (!spec.lordOfHouse && clause.lordOfHouse) {
        return { ok: false, reason: `Excluded from exact topic: extra lordOfHouse restriction.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowCondition: true,
        allowPlanet: true,
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: special_condition has ${extra}.` };
      return { ok: true };
    }

    case 'yoga_dosha': {
      if (clause.kind !== 'yoga_dosha' || clauseDiv !== 'D1') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected yoga_dosha clause (got ${clause.kind}).`,
        };
      }
      const specKey = slugifyYogaKey(spec.yogaName || '');
      const clauseKeys = matchYogaKeyFromItemName(clause.yogaName || '');
      if (!specKey || !clauseKeys.includes(specKey)) {
        return { ok: false, reason: `Excluded from exact topic: yoga mismatch (${clause.yogaName} vs ${spec.yogaName}).` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: Boolean(spec.planet),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: yoga_dosha has ${extra}.` };
      return { ok: true };
    }

    case 'aspect':
    case 'aspect_relationship': {
      if (clause.kind !== 'aspect' && clause.kind !== 'aspect_relationship') {
        return {
          ok: false,
          reason: `Excluded from exact topic: expected aspect clause (got ${clause.kind}).`,
        };
      }
      const specTargetP = spec.targetPlanet || spec.secondaryPlanet;
      const clauseTargetP = clause.targetPlanet || clause.secondaryPlanet;
      const specTargetH = spec.targetHouse ?? spec.house;
      const clauseTargetH = clause.targetHouse ?? clause.house;
      if (spec.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: aspector planet mismatch.` };
      }
      if (specTargetP) {
        if (norm(clauseTargetP) !== norm(specTargetP)) {
          return { ok: false, reason: `Excluded from exact topic: aspect target planet mismatch.` };
        }
      } else if (clauseTargetP) {
        return { ok: false, reason: `Excluded from exact topic: aspect restricts to target planet ${clauseTargetP}.` };
      }
      if (specTargetH) {
        if (clauseTargetH !== specTargetH) {
          return { ok: false, reason: `Excluded from exact topic: aspect target house mismatch.` };
        }
      } else if (clauseTargetH) {
        return { ok: false, reason: `Excluded from exact topic: aspect restricts to target house ${clauseTargetH}.` };
      }
      if (spec.mutualAspect && !clause.mutualAspect) {
        return { ok: false, reason: `Excluded from exact topic: expected mutual aspect.` };
      }
      if (!spec.mutualAspect && clause.mutualAspect) {
        return { ok: false, reason: `Excluded from exact topic: clause requires mutual aspect.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowPlanet: true,
        allowHouse: Boolean(specTargetH),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: aspect has ${extra}.` };
      return { ok: true };
    }

    case 'jaimini': {
      const specTag = norm(spec.karakaCode || spec.methodTag);
      const specKaraka = normalizeKarakaCodeInput(specTag);

      if (!spec.planet && (specTag === 'chara_karakas' || specTag === 'karakas')) {
        if (clause.kind !== 'jaimini') {
          return { ok: false, reason: `Excluded from exact topic: expected jaimini overview clause (got ${clause.kind}).` };
        }
        const extra = checkExtraClauseFields(clause, spec);
        if (extra) return { ok: false, reason: `Excluded from exact topic: chara karakas overview has ${extra}.` };
        return { ok: true };
      }

      if (specKaraka) {
        // When the library spec has NO planet (e.g. generic vedic-jaimini-atmakaraka), allow matching D1 jaimini
        // or D1 karaka_in_varga clauses (excluding Karakamsha / non-D1 vargas which belong to dedicated libraries).
        if (!spec.planet && clause.kind === 'karaka_in_varga') {
          const cKaraka = normalizeKarakaCodeInput(clause.karakaCode || clause.methodTag);
          const cVarga = (clause.targetVarga || clause.divisionalChart || 'D1').toUpperCase();
          if (cKaraka !== specKaraka || cVarga !== 'D1' || clause.ascendantSign || clause.nakshatra) {
            return {
              ok: false,
              reason: `Excluded from exact topic: ${cVarga} karaka_in_varga does not belong to D1 ${specKaraka} library.`,
            };
          }
          return { ok: true };
        }
        if (clause.kind !== 'jaimini') {
          return { ok: false, reason: `Excluded from exact topic: expected jaimini clause (got ${clause.kind}).` };
        }
        const cKaraka = normalizeKarakaCodeInput(clause.karakaCode || clause.methodTag || clause.condition);
        if (cKaraka !== specKaraka) {
          return { ok: false, reason: `Excluded from exact topic: karaka mismatch (${cKaraka} !== ${specKaraka}).` };
        }
        if (spec.planet && norm(clause.planet) !== norm(spec.planet)) {
          return { ok: false, reason: `Excluded from exact topic: karaka planet mismatch.` };
        }
        const extra = checkExtraClauseFields(clause, spec, { allowPlanet: true });
        if (extra) return { ok: false, reason: `Excluded from exact topic: jaimini clause has ${extra}.` };
        return { ok: true };
      }

      if (clause.kind !== 'jaimini' || norm(clause.methodTag) !== norm(spec.methodTag)) {
        return { ok: false, reason: `Excluded from exact topic: expected jaimini ${spec.methodTag} clause.` };
      }
      const extra = checkExtraClauseFields(clause, spec, { allowPlanet: Boolean(spec.planet) });
      if (extra) return { ok: false, reason: `Excluded from exact topic: jaimini clause has ${extra}.` };
      return { ok: true };
    }

    case 'karaka_in_varga': {
      if (clause.kind !== 'karaka_in_varga') {
        return { ok: false, reason: `Excluded from exact topic: expected karaka_in_varga clause (got ${clause.kind}).` };
      }
      const specKaraka = normalizeKarakaCodeInput(spec.karakaCode || spec.methodTag);
      const clauseKaraka = normalizeKarakaCodeInput(clause.karakaCode || clause.methodTag || clause.condition);
      if (specKaraka !== clauseKaraka) {
        return { ok: false, reason: `Excluded from exact topic: karaka code mismatch.` };
      }
      const specTarget = (spec.targetVarga || spec.divisionalChart || 'D1').toUpperCase();
      const clauseTarget = (clause.targetVarga || clause.divisionalChart || 'D1').toUpperCase();
      if (specTarget !== clauseTarget) {
        return { ok: false, reason: `Excluded from exact topic: target varga ${clauseTarget} !== ${specTarget}.` };
      }
      const extra = checkExtraClauseFields(clause, spec, {
        allowSign: Boolean(spec.sign),
        allowHouse: Boolean(spec.vargaHouse ?? spec.inHouse ?? spec.house),
        allowPlanet: Boolean(spec.planet),
        allowNakshatra: Boolean(spec.nakshatra),
      });
      if (extra) return { ok: false, reason: `Excluded from exact topic: karaka_in_varga has ${extra}.` };
      if (spec.sign && norm(clause.sign) !== norm(spec.sign)) {
        return { ok: false, reason: `Excluded from exact topic: sign mismatch.` };
      }
      if ((spec.vargaHouse ?? spec.inHouse ?? spec.house) && (clause.vargaHouse ?? clause.inHouse ?? clause.house) !== (spec.vargaHouse ?? spec.inHouse ?? spec.house)) {
        return { ok: false, reason: `Excluded from exact topic: varga house mismatch.` };
      }
      if (spec.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: planet mismatch.` };
      }
      return { ok: true };
    }

    case 'cross_varga_lord': {
      if (clause.kind !== 'cross_varga_lord') {
        return { ok: false, reason: `Excluded from exact topic: expected cross_varga_lord clause (got ${clause.kind}).` };
      }
      if (
        clause.lordOfHouse !== spec.lordOfHouse ||
        (clause.targetVarga || clause.divisionalChart || 'D9').toUpperCase() !==
          (spec.targetVarga || spec.divisionalChart || 'D9').toUpperCase()
      ) {
        return { ok: false, reason: `Excluded from exact topic: cross-varga lord/chart mismatch.` };
      }
      const expectedH = spec.vargaHouse ?? spec.inHouse ?? spec.house;
      const clauseH = clause.vargaHouse ?? clause.inHouse ?? clause.house;
      if (expectedH && clauseH !== expectedH) {
        return { ok: false, reason: `Excluded from exact topic: cross-varga house mismatch.` };
      }
      if (!expectedH && clauseH) {
        return { ok: false, reason: `Excluded from exact topic: extra cross-varga house restriction.` };
      }
      if (spec.sign && norm(clause.sign) !== norm(spec.sign)) {
        return { ok: false, reason: `Excluded from exact topic: cross-varga sign mismatch.` };
      }
      if (!spec.sign && clause.sign) {
        return { ok: false, reason: `Excluded from exact topic: extra cross-varga sign restriction.` };
      }
      if (spec.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: cross-varga planet mismatch.` };
      }
      if (!spec.planet && clause.planet) {
        return { ok: false, reason: `Excluded from exact topic: extra cross-varga planet restriction.` };
      }
      return { ok: true };
    }

    case 'varga_lord_d1_nakshatra': {
      if (clause.kind !== 'varga_lord_d1_nakshatra') {
        return { ok: false, reason: `Excluded from exact topic: expected varga_lord_d1_nakshatra clause (got ${clause.kind}).` };
      }
      if (
        (clause.divisionalChart || clause.targetVarga || 'D9').toUpperCase() !==
          (spec.divisionalChart || spec.targetVarga || 'D9').toUpperCase() ||
        (clause.lordOfHouse ?? clause.vargaHouse ?? clause.house) !==
          (spec.lordOfHouse ?? spec.vargaHouse ?? spec.house) ||
        norm(clause.nakshatra) !== norm(spec.nakshatra)
      ) {
        return { ok: false, reason: `Excluded from exact topic: varga_lord_d1_nakshatra mismatch.` };
      }
      if (spec.pada && clause.pada !== spec.pada) {
        return { ok: false, reason: `Excluded from exact topic: pada mismatch.` };
      }
      if (!spec.pada && clause.pada) {
        return { ok: false, reason: `Excluded from exact topic: extra pada restriction.` };
      }
      if (spec.planet && norm(clause.planet) !== norm(spec.planet)) {
        return { ok: false, reason: `Excluded from exact topic: planet mismatch.` };
      }
      if (!spec.planet && clause.planet) {
        return { ok: false, reason: `Excluded from exact topic: extra planet restriction.` };
      }
      return { ok: true };
    }

    case 'ascendant_conditional': {
      // Dedicated ascendant-conditional libraries represent combined Lagna + placement signatures
      // (even when linked with teaching_scope === 'specialized_conditional').
      if (specDiv !== clauseDiv) {
        return { ok: false, reason: `Excluded from exact topic: chart scope ${clauseDiv} !== ${specDiv}.` };
      }
      if (clause.kind === 'ascendant') {
        if (!spec.ascendantSign || norm(clause.ascendantSign || clause.sign) !== norm(spec.ascendantSign)) {
          return { ok: false, reason: `Excluded from exact topic: ascendant sign does not match ${spec.ascendantSign}.` };
        }
        return { ok: true };
      }
      if (spec.lordOfHouse && (spec.inHouse ?? spec.house)) {
        return isClauseAllowedInExactTopic(clause, { ...spec, kind: 'house_lordship' });
      }
      const specConjPlanets = extractNormalizedConjunctionPlanets(spec);
      if (specConjPlanets.length >= 2) {
        return isClauseAllowedInExactTopic(clause, { ...spec, kind: 'conjunction' });
      }
      if (spec.planet && (spec.house ?? spec.inHouse) && !spec.sign) {
        return isClauseAllowedInExactTopic(clause, { ...spec, kind: 'planet_house' });
      }
      if (spec.planet && spec.sign && !(spec.house ?? spec.inHouse)) {
        return isClauseAllowedInExactTopic(clause, { ...spec, kind: 'planet_sign' });
      }
      if (spec.planet && spec.sign && (spec.house ?? spec.inHouse)) {
        if (clause.kind === 'planet_house') {
          return isClauseAllowedInExactTopic(clause, { ...spec, kind: 'planet_house' });
        }
        if (clause.kind === 'planet_sign') {
          return isClauseAllowedInExactTopic(clause, { ...spec, kind: 'planet_sign' });
        }
        return { ok: false, reason: `Excluded from exact topic: unexpected clause ${clause.kind} for ascendant_conditional.` };
      }
      if (spec.functionalRole || spec.condition || spec.planetCondition) {
        return isClauseAllowedInExactTopic(clause, {
          ...spec,
          kind: spec.functionalRole ? 'special_condition' : 'condition',
        });
      }
      if (spec.yogaName) {
        return isClauseAllowedInExactTopic(clause, { ...spec, kind: 'yoga_dosha' });
      }
      if (spec.ascendantSign && clause.ascendantSign && norm(clause.ascendantSign) !== norm(spec.ascendantSign)) {
        return { ok: false, reason: `Excluded from exact topic: ascendant sign mismatch.` };
      }
      return { ok: true };
    }

    case 'planet': {
      if (clause.kind !== 'planet' || clauseDiv !== 'D1' || norm(clause.planet) !== norm(spec.planet)) {
        return {
          ok: false,
          reason: `Excluded from exact topic: specific ${clause.kind} placement does not match generic planet topic ${spec.planet}.`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, { allowPlanet: true });
      if (extra) return { ok: false, reason: `Excluded from exact topic: planet topic cannot carry ${extra}.` };
      return { ok: true };
    }

    case 'sign': {
      if (clause.kind !== 'sign' || clauseDiv !== 'D1' || norm(clause.sign) !== norm(spec.sign)) {
        return {
          ok: false,
          reason: `Excluded from exact topic: specific ${clause.kind} placement does not match generic sign topic ${spec.sign}.`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, { allowSign: true });
      if (extra) return { ok: false, reason: `Excluded from exact topic: sign topic cannot carry ${extra}.` };
      return { ok: true };
    }

    case 'house': {
      if (
        clause.kind !== 'house' ||
        clauseDiv !== 'D1' ||
        (clause.house ?? clause.inHouse) !== (spec.house ?? spec.inHouse)
      ) {
        return {
          ok: false,
          reason: `Excluded from exact topic: specific ${clause.kind} placement does not match generic house topic H${spec.house ?? spec.inHouse}.`,
        };
      }
      const extra = checkExtraClauseFields(clause, spec, { allowHouse: true });
      if (extra) return { ok: false, reason: `Excluded from exact topic: house topic cannot carry ${extra}.` };
      return { ok: true };
    }

    case 'concept':
    case 'dispositor':
    case 'dasha_concept':
    case 'ashtakavarga':
    case 'kp':
    case 'exchange': {
      if (clause.kind !== spec.kind && clause.kind !== 'concept') {
        return {
          ok: false,
          reason: `Excluded from exact topic: specific ${clause.kind} clause does not belong in ${spec.kind} library.`,
        };
      }
      return { ok: true };
    }

    case 'custom':
    default:
      return { ok: true };
  }
}

/**
 * TEMPORARY, BOUNDED LEGACY RUNTIME SAFEGUARD (Requirement B).
 *
 * (a) Computational cost: Runs ONLY inside `evaluationMode === 'exact_topic'` when
 *     `!pred || ((pred.requiredClauses?.length ?? 0) <= 1 && !pred.anyOfClauses?.length)`.
 *     Uses O(1) module-level compiled `PRECOMPILED_PATTERNS` / dictionary extractors on `video.title`
 *     alone (never scans descriptions/tags, never calls `classifyVideoDeterministic()`, 0 `node:*` imports).
 * (b) Known limitations: Inspects English title phrasing only; compound conditions mentioned solely in
 *     descriptions/tags/transcripts require structured `applicability_json` from classifier backfill.
 * (c) Exact retirement condition: Remove once Phase 4 finishes full `applicability_json` backfill across
 *     100% of active `placement` videos (verified by SQL audit showing 0 active placement rows with
 *     `applicability_json IS NULL` or uncaptured compound titles).
 */
function evaluateLegacyTitleExtraConditionSafeguard(
  title: string,
  spec: KnowledgeMatchSpec
): { ok: true } | { ok: false; reason: string } {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return { ok: true };
  if (isComprehensiveMultiSurveyTitle(cleanTitle)) {
    return {
      ok: false,
      reason: 'Excluded from exact topic (legacy safeguard): comprehensive multi-subject title.',
    };
  }

  const specDiv = getEffectiveDivisionalChart(spec);
  const specCond = normalizeConditionKey(spec.condition || spec.planetCondition);

  const isAscendantLordTopic =
    spec.kind === 'ascendant_lord' ||
    ((spec.kind === 'house_lordship' || spec.kind === 'cross_varga_lord' || spec.kind === 'divisional_lordship') &&
      spec.lordOfHouse === 1);

  // 1. Extra Ascendant / Lagna condition check
  if (
    spec.kind !== 'ascendant_conditional' &&
    spec.kind !== 'ascendant' &&
    spec.kind !== 'divisional_ascendant' &&
    spec.kind !== 'ascendant_nakshatra' &&
    !spec.ascendantSign
  ) {
    const hasAscSignCond =
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.ascendantConditionRe)).length > 0;
    const hasStandaloneAsc =
      !isAscendantLordTopic &&
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.standaloneAscendantRe)).length > 0;
    if (hasAscSignCond || hasStandaloneAsc) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title specifies an Ascendant/Lagna qualifier absent from topic spec.',
      };
    }
  }

  // 2. Non-matching Divisional Chart (D2..D60 / Navamsa / Dashamsa) check
  //    (Vargottama naturally references Navamsa/D9 equality as its definition, so exempt it here;
  //     cross_varga_lord naturally spans both source D1 and targetVarga.)
  if (spec.kind !== 'custom' && specCond !== 'vargottama') {
    const allowedDivs = new Set<string>([specDiv]);
    if (spec.kind === 'cross_varga_lord' && spec.targetVarga) {
      allowedDivs.add(String(spec.targetVarga).toUpperCase().trim());
    }
    for (const m of cleanTitle.matchAll(PRECOMPILED_PATTERNS.divisionalGlobalRe)) {
      const div = resolveDivisionalAlias(m[1] || m[0]);
      if (div && !allowedDivs.has(div)) {
        return {
          ok: false,
          reason: `Excluded from exact topic (legacy safeguard): title specifies ${div} chart (topic is ${specDiv}).`,
        };
      }
    }
  }

  // 3. Conjunction arity / house / sign extra condition check
  if (spec.kind === 'conjunction' || spec.kind === 'divisional_conjunction') {
    const specPlanets = extractNormalizedConjunctionPlanets(spec);
    const conjMatches = extractPlanetConjunctionMatches(cleanTitle);
    for (const cm of conjMatches) {
      const matchPlanets = cm.planets.map((p) => norm(p));
      if (!areNormalizedPlanetSetsEqual(specPlanets, matchPlanets)) {
        return {
          ok: false,
          reason: `Excluded from exact topic (legacy safeguard): title conjunction [${cm.planets.join('+')}] has extra/different planets.`,
        };
      }
      if (cm.house && !(spec.house ?? spec.inHouse)) {
        return {
          ok: false,
          reason: `Excluded from exact topic (legacy safeguard): title adds House ${cm.house} qualifier to conjunction.`,
        };
      }
      if (cm.sign && !spec.sign) {
        return {
          ok: false,
          reason: `Excluded from exact topic (legacy safeguard): title adds Sign ${cm.sign} qualifier to conjunction.`,
        };
      }
    }
  }

  // 4. Extra house qualifier check on non-house-scoped specs
  const specHouses = new Set<number>(
    [spec.house, spec.inHouse, spec.vargaHouse, spec.lordOfHouse, spec.targetHouse].filter(
      (n): n is number => typeof n === 'number' && n >= 1 && n <= 12
    )
  );
  const houseExemptKinds = new Set<KnowledgeMatchSpec['kind']>([
    'concept',
    'custom',
    'divisional_concept',
    'dasha_concept',
    'transit_concept',
    'dispositor',
    'ashtakavarga',
    'kp',
    'exchange',
  ]);
  const isGenericJaiminiKarakaSpec =
    spec.kind === 'jaimini' &&
    !spec.planet &&
    !spec.house &&
    !spec.inHouse &&
    !spec.vargaHouse &&
    Boolean(normalizeKarakaCodeInput(spec.karakaCode || spec.methodTag));
  if (!houseExemptKinds.has(spec.kind) && !isGenericJaiminiKarakaSpec) {
    for (const m of cleanTitle.matchAll(PRECOMPILED_PATTERNS.planetInHouseRe)) {
      const h = resolveHouseToken(m[2] || m[3] || m[4] || '');
      if (h && !specHouses.has(h)) {
        return {
          ok: false,
          reason: `Excluded from exact topic (legacy safeguard): title adds House ${h} placement qualifier.`,
        };
      }
    }
    for (const m of cleanTitle.matchAll(PRECOMPILED_PATTERNS.standaloneHouseRe)) {
      const h = resolveHouseToken(m[1] || m[2] || '');
      if (h && !specHouses.has(h)) {
        return {
          ok: false,
          reason: `Excluded from exact topic (legacy safeguard): title adds House ${h} qualifier.`,
        };
      }
    }
  }

  // 5. Extra sign qualifier check on sign-less specific placement specs
  const signSensitiveKinds = new Set<KnowledgeMatchSpec['kind']>([
    'planet_house',
    'conjunction',
    'house_lordship',
    'ascendant_lord',
    'mahadasha',
    'mahadasha_antardasha',
    'condition',
    'special_condition',
    'nakshatra',
    'nakshatra_pada',
    'planet_nakshatra',
    'divisional_placement',
    'divisional_lordship',
    'divisional_conjunction',
  ]);
  if (!spec.sign && !spec.ascendantSign && signSensitiveKinds.has(spec.kind)) {
    if (Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.planetInSignRe)).length > 0) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title adds zodiac sign qualifier.',
      };
    }
    for (const m of cleanTitle.matchAll(/\b(?:in|placed\s+in|inside)\s+(?:the\s+sign\s+of\s+)?([A-Za-z]+)\b/gi)) {
      if (resolveSignAlias(m[1])) {
        return {
          ok: false,
          reason: `Excluded from exact topic (legacy safeguard): title adds ${m[1]} sign qualifier.`,
        };
      }
    }
  }

  // 6. Mahadasha + Antardasha leak guard
  if (spec.kind === 'mahadasha') {
    const hasAd =
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.mdAndAdRe)).length > 0 ||
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.adInMdRe)).length > 0 ||
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.standaloneAdRe)).length > 0;
    if (hasAd) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title specifies Antardasha/Bhukti inside Mahadasha library.',
      };
    }
  }

  // 7. Nakshatra bare-topic vs planet-in-nakshatra / pada leak guard
  if (spec.kind === 'nakshatra') {
    const hasPlanetOrPada =
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.planetInNakshatraRe)).length > 0 ||
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.nakshatraPlanetRe)).length > 0 ||
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.nakshatraPadaRe)).length > 0;
    if (hasPlanetOrPada) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title restricts Nakshatra by planet or pada.',
      };
    }
  } else if (spec.kind === 'planet_nakshatra' && !spec.pada) {
    if (Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.nakshatraPadaRe)).length > 0) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title restricts planet-in-nakshatra by Pada.',
      };
    }
  }

  // 8. House lordship extra lordPlanet / sign check
  if ((spec.kind === 'house_lordship' || spec.kind === 'ascendant_lord') && !spec.planet) {
    const lordMatches = extractHouseLordshipMatches(cleanTitle);
    if (lordMatches.some((lm) => lm.planet || (lm.sign && !spec.sign))) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title specifies lord planet or sign.',
      };
    }
  }

  // 9. Extra planetary condition check on plain planet_house / planet_sign / ascendant libraries
  if (spec.kind === 'planet_house' || spec.kind === 'planet_sign' || spec.kind === 'ascendant') {
    if (extractTitlePlanetConditionClauses(cleanTitle).length > 0) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title restricts placement with an extra planetary condition.',
      };
    }
  }

  // 10. Bare Ascendant topic must not absorb specific planet/lordship placements
  if (spec.kind === 'ascendant') {
    const hasPlacement =
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.planetInHouseRe)).length > 0 ||
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.planetInSignRe)).length > 0 ||
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.houseLordInHouseRe)).length > 0 ||
      Array.from(cleanTitle.matchAll(PRECOMPILED_PATTERNS.ascendantLordInHouseRe)).length > 0;
    if (hasPlacement) {
      return {
        ok: false,
        reason: 'Excluded from exact topic (legacy safeguard): title teaches a specific placement rather than the Ascendant itself.',
      };
    }
  }

  return { ok: true };
}

/**
 * Requirement B (Topic Signature Equivalence): Ensures that within any exact placement topic
 * (`evaluationMode === 'exact_topic'`), the video introduces NO extra restrictive conditions
 * absent from `librarySpec` (while allowing matching `specialized_conditional` links).
 */
function evaluateExactTopicSignature(
  video: Pick<EligibleVideoRow, 'applicability_json' | 'content_channel'> & {
    title?: string | null;
  },
  linkConditionJson: KnowledgeTeachingCondition | null | undefined,
  librarySpec: KnowledgeMatchSpec
): { ok: true } | { ok: false; reason: string } {
  const linkCheck = checkExtraLinkConditionAgainstSpec(linkConditionJson, librarySpec);
  if (!linkCheck.ok) return linkCheck;

  const pred = video.applicability_json || null;
  const channel = video.content_channel || null;
  const isSpecificLib = isSpecificPlacementLibrarySpec(librarySpec);

  if (isSpecificLib && (pred?.mode === 'general_educational' || channel === 'foundational')) {
    return {
      ok: false,
      reason: `Excluded from exact topic: general_educational/foundational content does not belong in specific ${librarySpec.kind} placement library.`,
    };
  }

  if (pred) {
    if (pred.mode === 'exact_all') {
      const clauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
      if (clauses.length === 0) {
        return { ok: false, reason: 'Excluded from exact topic: empty exact_all predicate.' };
      }
      for (const clause of clauses) {
        const res = isClauseAllowedInExactTopic(clause, librarySpec);
        if (!res.ok) return res;
      }

      // Bounded legacy safeguard on single-clause predicates in case an older row has uncaptured
      // compound phrasing in its title (e.g. a second condition omitted by an earlier classifier).
      if (clauses.length <= 1 && video.title) {
        const legacyRes = evaluateLegacyTitleExtraConditionSafeguard(video.title, librarySpec);
        if (!legacyRes.ok) return legacyRes;
      }
      return { ok: true };
    }

    if (pred.mode === 'any_of') {
      const req = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
      const anyOf = Array.isArray(pred.anyOfClauses) ? pred.anyOfClauses : [];
      if (anyOf.length === 0) {
        return { ok: false, reason: 'Excluded from exact topic: empty any_of predicate.' };
      }
      for (const clause of req) {
        const res = isClauseAllowedInExactTopic(clause, librarySpec);
        if (!res.ok) return res;
      }
      for (const clause of anyOf) {
        const res = isClauseAllowedInExactTopic(clause, librarySpec);
        if (!res.ok) {
          const reason = 'reason' in res ? res.reason : 'extra clause restriction';
          return {
            ok: false,
            reason: `Excluded from exact topic: any_of alternative introduces non-topic condition (${reason}).`,
          };
        }
      }
      return { ok: true };
    }

    if (pred.mode === 'general_educational') {
      return { ok: true };
    }
  }

  // Legacy pre-035 row without applicability_json
  if (video.title) {
    return evaluateLegacyTitleExtraConditionSafeguard(video.title, librarySpec);
  }
  return { ok: true };
}

/**
 * Shared fail-closed video applicability evaluator enforced across discovery & inspection surfaces.
 *
 * - `evaluationMode = 'exact_topic'` (default): Enforces Requirement A (chart satisfies all mandatory
 *   clauses) AND Requirement B (topic signature equivalence — zero extra restrictive conditions absent
 *   from `librarySpec`).
 * - `evaluationMode = 'feed_discovery'`: Enforces Requirement A across all chart-matched videos so
 *   specialised multi-condition videos remain eligible in `All Feed` even when excluded from simpler
 *   exact placement libraries.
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
  evaluationMode: KnowledgeVideoEvaluationMode = 'exact_topic',
  targetLibrary?: KnowledgeLibraryRecord | null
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
    linkTeachingScope,
    collectionScope
  );
  if (!purityCheck.ok) {
    return false;
  }

  // Dedicated Foundational Context strict purity
  if (contextLens === 'foundational_context') {
    if (channel === 'cosmic_library') {
      return false;
    }
    if (pred) {
      if (
        pred.mode === 'ambiguous_needs_review' ||
        pred.mode === 'comprehensive_multi' ||
        pred.mode === 'cosmic_curated'
      ) {
        return false;
      }
      if (pred.mode === 'transit_forecast' || pred.mode === 'transit_evergreen') {
        return false;
      }
      if (pred.mode === 'exact_all' || pred.mode === 'any_of') {
        return false;
      }
      return channel === 'foundational' || pred.mode === 'general_educational';
    }
    return channel === 'foundational' || !channel;
  }

  // Cosmic Library (`astrology` lens):
  // - Curated `collection_scope === 'astrology'` collections preserve editorial curation
  //   (excluding ephemeral horoscopes/shorts/dated forecasts unless manually attached).
  // - Generic educational entity libraries (`collection_scope === 'placement'` included under
  //   Cosmic Library) MUST pass the strict Pure-General Purity Gate so placement/conjunction/
  //   conditional/dated videos NEVER leak into general educational topics.
  if (contextLens === 'astrology' || collectionScope === 'astrology') {
    if (collectionScope === 'astrology') {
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

    const effectiveLibrary: KnowledgeLibraryRecord = targetLibrary || {
      id: '',
      slug: '',
      title: '',
      subtitle: '',
      category:
        librarySpec?.kind === 'nakshatra'
          ? 'nakshatra'
          : librarySpec?.kind === 'yoga_dosha'
          ? 'yoga_dosha'
          : librarySpec?.kind === 'divisional_concept'
          ? 'divisional'
          : librarySpec?.kind === 'dasha_concept'
          ? 'dasha_timing'
          : librarySpec?.kind === 'transit_concept'
          ? 'transit_principles'
          : librarySpec?.kind === 'condition' || librarySpec?.kind === 'special_condition'
          ? 'planetary_condition'
          : librarySpec?.kind === 'aspect' ||
            librarySpec?.kind === 'exchange' ||
            librarySpec?.kind === 'dispositor'
          ? 'planetary_relationship'
          : librarySpec?.kind === 'jaimini' ||
            librarySpec?.kind === 'ashtakavarga' ||
            librarySpec?.kind === 'kp'
          ? 'specialised_method'
          : 'foundations',
      tradition: 'vedic',
      collection_scope: collectionScope,
      theme_group: '',
      cover_accent: '',
      life_areas: [],
      match_spec_json: librarySpec || { kind: 'concept' },
      aliases: [],
      search_keywords: [],
      parent_slug: null,
      sort_order: 1000,
      is_system_generated: true,
      is_active: true,
      editorial_notes: '',
      created_at: '',
      updated_at: '',
    };

    if (!isGenericCosmicEducationalLibrary(effectiveLibrary)) {
      return false;
    }

    const syntheticVideo: EligibleVideoRow = {
      id: '',
      youtube_video_id: '',
      title: video.title || '',
      thumbnail_url: '',
      duration_sec: null,
      channel_id: null,
      channel_title: null,
      published_at: null,
      language: video.language,
      publication_status: video.publication_status,
      classification_status: 'clear',
      classification_evidence_json: {},
      editorial_manual_lock: false,
      applicability_json: pred,
      content_channel: channel,
      is_short: video.is_short,
      is_horoscope_or_ephemeral: video.is_horoscope_or_ephemeral,
      created_at: '',
      updated_at: '',
    };
    const syntheticLink: EligibleVideoLibraryLinkRow = {
      video_id: '',
      library_id: effectiveLibrary.id,
      teaching_scope: linkTeachingScope || 'direct',
      condition_json: linkConditionJson || undefined,
      assignment_source: linkAssignmentSource || 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 100,
      is_recommended_start: false,
      timestamps_json: [],
    };
    return isPureGeneralCosmicLibraryTeaching(syntheticVideo, syntheticLink, effectiveLibrary);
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

  // Requirement A: Evaluate chart applicability
  let requirementASatisfied = false;

  if (!pred) {
    // Legacy pre-035 row without structured predicate:
    // fail-closed unless video is explicitly foundational or its parent library itself matches the active chart.
    if (contextLens === 'my_chart' || contextLens === 'life_areas') {
      if (librarySpec?.kind === 'transit_concept') return false;
      if (channel === 'foundational') {
        requirementASatisfied = true;
      } else if (librarySpec?.kind === 'condition') {
        requirementASatisfied = matchesSpecialPlanetCondition(
          facts,
          librarySpec.condition || '',
          librarySpec.planet
        );
      } else if (
        librarySpec &&
        (librarySpec.kind === 'concept' ||
          librarySpec.kind === 'dispositor' ||
          librarySpec.kind === 'dasha_concept' ||
          librarySpec.kind === 'ashtakavarga' ||
          librarySpec.kind === 'kp' ||
          librarySpec.kind === 'divisional_concept' ||
          librarySpec.kind === 'exchange')
      ) {
        requirementASatisfied = true;
      } else if (librarySpec) {
        requirementASatisfied = evaluateClauseAgainstChart(
          librarySpec as unknown as KnowledgeApplicabilityClause,
          facts
        );
      } else {
        requirementASatisfied = false;
      }
    } else {
      requirementASatisfied = true;
    }
  } else if (pred.mode === 'ambiguous_needs_review' || pred.mode === 'comprehensive_multi') {
    return false;
  } else if (pred.mode === 'general_educational') {
    requirementASatisfied = true;
  } else if (pred.mode === 'exact_all') {
    const clauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    if (clauses.length === 0) return false;
    requirementASatisfied = clauses.every((c) => evaluateClauseAgainstChart(c, facts));
  } else if (pred.mode === 'any_of') {
    const required = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    const anyOf = Array.isArray(pred.anyOfClauses) ? pred.anyOfClauses : [];
    if (anyOf.length === 0) return false;
    if (required.length > 0 && !required.every((c) => evaluateClauseAgainstChart(c, facts))) {
      return false;
    }
    requirementASatisfied = anyOf.some((c) => evaluateClauseAgainstChart(c, facts));
  }

  if (!requirementASatisfied) {
    return false;
  }

  // Requirement B: Exact Topic Signature Equivalence (when inside an exact placement library)
  if (
    evaluationMode === 'exact_topic' &&
    (contextLens === 'my_chart' || contextLens === 'life_areas') &&
    collectionScope === 'placement' &&
    librarySpec
  ) {
    const sigCheck = evaluateExactTopicSignature(video, linkConditionJson, librarySpec);
    if (!sigCheck.ok) {
      return false;
    }
  }

  return true;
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
  evaluationMode: KnowledgeVideoEvaluationMode = 'exact_topic',
  targetLibrary?: KnowledgeLibraryRecord | null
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
    evaluationMode,
    targetLibrary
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
    linkTeachingScope,
    collectionScope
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
    if (collectionScope === 'astrology') {
      return {
        satisfied,
        reason: satisfied
          ? 'Allowed inside Cosmic Library curated collection.'
          : 'Excluded from Cosmic Library collection.',
      };
    }
    return {
      satisfied,
      reason: satisfied
        ? 'Allowed inside Cosmic Library as a pure general educational entity teaching.'
        : 'Excluded from Cosmic Library generic educational entity (placement, conditional, survey, or dated forecast).',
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

  if (pred?.mode === 'ambiguous_needs_review') {
    return { satisfied: false, reason: 'Fail-closed: predicate mode is ambiguous_needs_review.' };
  }

  if (pred?.mode === 'comprehensive_multi') {
    return {
      satisfied: false,
      reason: `Routed to Cosmic Library only: comprehensive multi-subject survey (${pred.multiSubjectType || 'multi'}).`,
    };
  }

  // Requirement A explanation
  let reqAReason = '';
  let reqAOk = false;

  if (!pred) {
    reqAOk = doesVideoSatisfyChart(
      video,
      facts,
      linkConditionJson,
      librarySpec,
      contextLens,
      collectionScope,
      linkAssignmentSource,
      linkTeachingScope,
      'feed_discovery'
    );
    if (!reqAOk) {
      return {
        satisfied: false,
        reason: 'Fail-closed: missing structured applicability predicate for this chart/surface.',
      };
    }
    reqAReason = 'Allowed via chart-aligned library match (legacy predicate)';
  } else if (pred.mode === 'general_educational') {
    reqAOk = true;
    reqAReason = `Allowed (${pred.mode})`;
  } else if (pred.mode === 'exact_all') {
    const clauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    if (clauses.length === 0) {
      return { satisfied: false, reason: 'Fail-closed: exact_all predicate has 0 clauses.' };
    }
    const failed = clauses.filter((c) => !evaluateClauseAgainstChart(c, facts));
    if (failed.length > 0) {
      return {
        satisfied: false,
        reason: `Excluded for ${facts.ascendantSign || 'active'} chart — failed clause(s): ${failed.map(formatApplicabilityClauseLabel).join('; ')}.`,
      };
    }
    reqAOk = true;
    reqAReason = `Matched all ${clauses.length} required clause(s) (${clauses.map(formatApplicabilityClauseLabel).join('; ')})`;
  } else if (pred.mode === 'any_of') {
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
    if (matchedAny.length === 0) {
      return {
        satisfied: false,
        reason: `Excluded — none of ${anyOf.length} candidate clause(s) matched active chart.`,
      };
    }
    reqAOk = true;
    reqAReason = `Matched clause(s): ${matchedAny.map(formatApplicabilityClauseLabel).join('; ')}`;
  }

  if (
    reqAOk &&
    evaluationMode === 'exact_topic' &&
    (contextLens === 'my_chart' || contextLens === 'life_areas') &&
    collectionScope === 'placement' &&
    librarySpec
  ) {
    const sigCheck = evaluateExactTopicSignature(video, linkConditionJson, librarySpec);
    if (!sigCheck.ok) {
      return {
        satisfied: false,
        reason: 'reason' in sigCheck ? sigCheck.reason : 'Excluded from exact topic.',
      };
    }
  }

  return {
    satisfied,
    reason: reqAReason ? `${reqAReason}.` : `Evaluated mode=${pred?.mode || 'none'}.`,
  };
}

function jaiminiLibraryMapsToPlanet(
  lib: KnowledgeLibraryRecord,
  facts: ExtractedVedicChartFacts
): boolean {
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  if (spec.planet) return true;
  const tag = norm(spec.karakaCode || spec.methodTag);
  if (spec.kind === 'karaka_in_varga') {
    if (tag && facts.karakaPlacements.some((k) => norm(k.code) === tag && Boolean(k.planet))) {
      return true;
    }
    if (String(spec.targetVarga || '').toLowerCase() === 'karakamsha' && Boolean(facts.atmakaraka)) {
      return true;
    }
    return false;
  }
  if (spec.kind === 'jaimini') {
    if (tag === 'atmakaraka' || tag === 'ak') return Boolean(facts.atmakaraka);
    if (tag === 'amatyakaraka' || tag === 'amk') return Boolean(facts.amatyakaraka);
    if (tag === 'darakaraka' || tag === 'dk') return Boolean(facts.darakaraka);
    if (tag && facts.karakaPlacements.some((k) => norm(k.code) === tag && Boolean(k.planet))) {
      return true;
    }
  }
  const slug = String(lib.slug || '').toLowerCase();
  if (slug.startsWith('vedic-jaimini-atmakaraka') && facts.atmakaraka) return true;
  if (slug.startsWith('vedic-jaimini-amatyakaraka') && facts.amatyakaraka) return true;
  if (slug.startsWith('vedic-jaimini-darakaraka') && facts.darakaraka) return true;
  if (slug.startsWith('vedic-jaimini-karakamsha') && facts.atmakaraka) return true;
  return false;
}

function yogaDoshaLibraryHasSpecificPlanets(
  lib: KnowledgeLibraryRecord,
  facts: ExtractedVedicChartFacts
): boolean {
  const spec = lib.match_spec_json || ({} as KnowledgeMatchSpec);
  if (spec.planet) return true;
  if (Array.isArray(spec.planets) && spec.planets.length > 0) return true;
  const candidateNames = [spec.yogaName, lib.slug, lib.title].filter(
    (v): v is string => typeof v === 'string' && v.trim().length > 0
  );
  const keys = new Set<string>();
  for (const name of candidateNames) {
    for (const k of matchYogaKeyFromItemName(name)) {
      keys.add(k);
    }
  }
  for (const key of keys) {
    if ((facts.detectedYogaPlanets?.get(key)?.size ?? 0) > 0) return true;
    if ((KNOWN_YOGA_PLANETS[key]?.length ?? 0) > 0) return true;
  }
  return (
    extractCanonicalPlanetsFromNames(
      [spec.yogaName || '', lib.title || ''],
      Array.from(keys)
    ).length > 0
  );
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
  if (spec.kind === 'planet_nakshatra') {
    cats.add('nakshatras');
    cats.add('planets');
    if (facts.ascendantLord && spec.planet && norm(spec.planet) === norm(facts.ascendantLord)) {
      const ascLordPos = facts.planets.find((p) => norm(p.name) === norm(facts.ascendantLord));
      if (
        ascLordPos?.nakshatra &&
        (!spec.nakshatra || norm(ascLordPos.nakshatra) === norm(spec.nakshatra))
      ) {
        cats.add('ascendant');
      }
    }
    return Array.from(cats);
  }
  if (spec.kind === 'cross_varga_lord') {
    const effVarga = String(spec.targetVarga || spec.divisionalChart || 'D9').toUpperCase();
    if (effVarga === 'D9') {
      cats.add('d9');
    } else {
      cats.add('special_placements');
    }
    if (spec.lordOfHouse === 1 && effVarga === 'D9') {
      cats.add('ascendant');
    }
    return Array.from(cats);
  }
  if (spec.kind === 'divisional_placement') {
    const effVarga = String(spec.divisionalChart || '').toUpperCase();
    if (effVarga === 'D9') {
      cats.add('d9');
      if (facts.ascendantLord && spec.planet && norm(spec.planet) === norm(facts.ascendantLord)) {
        const d9AscLord = facts.d9Placements.find(
          (d) => norm(d.planet) === norm(facts.ascendantLord)
        );
        const matchesHouse = Boolean(spec.house && d9AscLord && d9AscLord.house === spec.house);
        const matchesSign = Boolean(
          spec.sign && d9AscLord && norm(d9AscLord.sign) === norm(spec.sign)
        );
        if (matchesHouse || matchesSign) {
          cats.add('ascendant');
        }
      }
    } else {
      cats.add('special_placements');
    }
    return Array.from(cats);
  }

  if (isJaiminiKarakaLibrary(lib)) {
    cats.add('karakas');
    if (jaiminiLibraryMapsToPlanet(lib, facts)) {
      cats.add('planets');
    }
    if (cat === 'foundations') cats.add('learn');
    return Array.from(cats);
  }
  if (spec.kind === 'jaimini' && String(spec.methodTag || '').toLowerCase() === 'chara_dasha') {
    cats.add('dashas');
    return Array.from(cats);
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
      if (cat === 'planet_nakshatra') cats.add('planets');
      break;
    case 'planetary_condition':
      cats.add('special_placements');
      break;
    case 'planetary_relationship':
      if (spec.kind === 'conjunction') {
        cats.add('conjunctions');
        if (
          (Array.isArray(spec.planets) && spec.planets.length > 0) ||
          Boolean(spec.planet) ||
          Boolean(spec.secondaryPlanet)
        ) {
          cats.add('planets');
        }
      } else if (spec.kind === 'aspect') {
        cats.add('aspects');
        if (spec.planet) cats.add('planets');
      } else if (spec.kind === 'exchange') {
        cats.add('yogas');
        cats.add('special_placements');
      } else {
        cats.add('special_placements');
      }
      break;
    case 'yoga_dosha':
      cats.add(isDoshaLibraryOrSlug(lib) ? 'doshas' : 'yogas');
      if (yogaDoshaLibraryHasSpecificPlanets(lib, facts)) {
        cats.add('planets');
      }
      break;
    case 'divisional':
      if (
        spec.divisionalChart === 'D9' ||
        spec.kind === 'divisional_ascendant' ||
        spec.kind === 'divisional_lordship' ||
        spec.kind === 'divisional_conjunction'
      ) {
        cats.add('d9');
      } else {
        cats.add('special_placements');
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

  if ((spec.kind === 'condition' || spec.kind === 'special_condition') && spec.planet) {
    cats.add('planets');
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
    if (
      hasChart &&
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
            relevanceScore = p.name === 'Moon' ? 97 : isAscLord ? 90 : 86;
            chartFactLabel = `${p.name}${isAscLord ? ' (D1 Ascendant Lord)' : ''} in ${p.nakshatra} Nakshatra (Pada ${p.pada})`;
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
          // Unbound condition libraries (without a specific planet) belong in Cosmic Library / Learn More, not My Chart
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
          const divCode = String(spec.divisionalChart || 'D9').toUpperCase();
          if (divCode !== 'D9') break;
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
              tier = 1;
              const isD1AscLordInD9 =
                code === 'D9' &&
                Boolean(facts.ascendantLord) &&
                norm(spec.planet) === norm(facts.ascendantLord);
              relevanceScore = isD1AscLordInD9 ? 91 : 87;
              chartFactLabel = isD1AscLordInD9
                ? `D1 Ascendant Lord (${vp.planet}) in D9 (House ${vp.house}, ${vp.sign})`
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
        case 'exchange': {
          if (facts.hasParivartana) {
            tier = 1;
            relevanceScore = 87;
            chartFactLabel = 'Parivartana (Sign Exchange) present in your chart';
          }
          break;
        }
        case 'jaimini': {
          const tag = norm(spec.karakaCode || spec.methodTag);
          if ((tag === 'atmakaraka' || tag === 'ak') && facts.atmakaraka) {
            if (!spec.planet || norm(spec.planet) === norm(facts.atmakaraka)) {
              tier = 1;
              relevanceScore = 91;
              chartFactLabel = `${facts.atmakaraka} is your Atmakaraka (AK)`;
            }
          } else if ((tag === 'amatyakaraka' || tag === 'amk') && facts.amatyakaraka) {
            if (!spec.planet || norm(spec.planet) === norm(facts.amatyakaraka)) {
              tier = 1;
              relevanceScore = 86;
              chartFactLabel = `${facts.amatyakaraka} is your Amatyakaraka (AmK)`;
            }
          } else if ((tag === 'darakaraka' || tag === 'dk') && facts.darakaraka) {
            if (!spec.planet || norm(spec.planet) === norm(facts.darakaraka)) {
              tier = 1;
              relevanceScore = 88;
              chartFactLabel = `${facts.darakaraka} is your Darakaraka (DK)`;
            }
          }
          break;
        }
        case 'cross_varga_lord':
        case 'varga_lord_d1_nakshatra':
        case 'karaka_in_varga':
        case 'aspect_relationship':
        case 'special_condition': {
          if (evaluateClauseAgainstChart(spec as unknown as KnowledgeApplicabilityClause, facts)) {
            tier = 1;
            relevanceScore = 90;
            if (spec.kind === 'special_condition' && spec.functionalRole) {
              const role = spec.functionalRole.toLowerCase();
              const matchingSet =
                role === 'yogakaraka'
                  ? facts.yogakarakaPlanets
                  : role === 'maraka'
                  ? facts.marakaPlanets
                  : role === 'badhaka'
                  ? facts.badhakaPlanets
                  : null;
              if (spec.planet) {
                chartFactLabel = `${spec.planet} acts as ${spec.functionalRole} in your chart`;
              } else if (matchingSet && matchingSet.size > 0) {
                chartFactLabel = `${Array.from(matchingSet).join(', ')} in your chart`;
              }
            } else if (spec.kind === 'karaka_in_varga' && spec.targetVarga === 'Karakamsha') {
              chartFactLabel = facts.atmakaraka
                ? `Karakamsha in ${spec.sign} (AK: ${facts.atmakaraka})`
                : `Karakamsha in ${spec.sign}`;
            } else if (spec.kind === 'cross_varga_lord') {
              const lordH = spec.lordOfHouse;
              const targetVarga = String(spec.targetVarga || spec.divisionalChart || 'D9').toUpperCase();
              if (lordH && lordH >= 1 && lordH <= 12) {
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
                if (hit) {
                  chartFactLabel =
                    lordH === 1
                      ? `D1 Ascendant Lord (${hit.lordPlanet}) in ${targetVarga} (House ${hit.vargaHouse}, ${hit.vargaSign})`
                      : `D1 ${HOUSE_ORDINALS[lordH - 1]} Lord (${hit.lordPlanet}) in ${targetVarga} (House ${hit.vargaHouse}, ${hit.vargaSign})`;
                }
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
        case 'ascendant_conditional': {
          if (
            spec.ascendantSign &&
            (!facts.ascendantSign || norm(spec.ascendantSign) !== norm(facts.ascendantSign))
          ) {
            break;
          }
          let condMatched = Boolean(spec.ascendantSign);
          const detailParts: string[] = [];
          if (facts.ascendantSign && spec.ascendantSign) {
            detailParts.push(`${facts.ascendantSign} Ascendant`);
          }
          const conjPlanets = extractNormalizedConjunctionPlanets(spec);
          if (conjPlanets.length >= 2) {
            let allPairs = true;
            for (let i = 0; i < conjPlanets.length && allPairs; i++) {
              for (let j = i + 1; j < conjPlanets.length; j++) {
                if (!hasPairInSet(facts.conjunctions, conjPlanets[i], conjPlanets[j])) {
                  allPairs = false;
                  break;
                }
              }
            }
            const targetH = spec.house ?? spec.inHouse;
            if (
              !allPairs ||
              (targetH && !conjPlanets.every((pn) => planetMap.get(pn)?.house === targetH)) ||
              (spec.sign && !conjPlanets.every((pn) => norm(planetMap.get(pn)?.sign) === norm(spec.sign)))
            ) {
              condMatched = false;
            } else {
              detailParts.push(conjPlanets.map((pn) => planetMap.get(pn)?.name || pn).join(' + '));
            }
          } else if (spec.lordOfHouse && (spec.inHouse ?? spec.house)) {
            const targetH = spec.inHouse ?? spec.house;
            if (!lordshipSet.has(`${spec.lordOfHouse}->${targetH}`)) {
              condMatched = false;
            } else {
              const hl = facts.houseLordPlacements.find(
                (l) => l.lordOfHouse === spec.lordOfHouse && l.inHouse === targetH
              );
              detailParts.push(
                `${HOUSE_ORDINALS[spec.lordOfHouse - 1]} Lord (${hl?.lordPlanet || ''}) in House ${targetH}`
              );
            }
          } else if (spec.planet && (spec.house ?? spec.inHouse ?? spec.sign)) {
            const p = planetMap.get(norm(spec.planet));
            const targetH = spec.house ?? spec.inHouse;
            if (
              !p ||
              (targetH && p.house !== targetH) ||
              (spec.sign && norm(p.sign) !== norm(spec.sign))
            ) {
              condMatched = false;
            } else {
              const loc = [targetH ? `House ${p.house}` : null, spec.sign ? p.sign : null]
                .filter(Boolean)
                .join(' · ');
              detailParts.push(`${p.name} in ${loc}`);
            }
          } else if (spec.functionalRole || spec.condition || spec.planetCondition) {
            const condRaw = spec.planetCondition || spec.condition || '';
            const roleRaw = spec.functionalRole || '';
            const okCond = !condRaw || matchesSpecialPlanetCondition(facts, condRaw, spec.planet);
            const okRole = !roleRaw || matchesFunctionalRole(facts, roleRaw, spec.planet);
            if (!okCond || !okRole) {
              condMatched = false;
            } else {
              detailParts.push([spec.planet, condRaw, roleRaw].filter(Boolean).join(' '));
            }
          } else if (spec.yogaName) {
            const yKey = slugifyYogaKey(spec.yogaName);
            if (!yKey || !facts.detectedYogaKeys.has(yKey)) {
              condMatched = false;
            } else {
              detailParts.push(spec.yogaName);
            }
          }
          if (condMatched && detailParts.length > 0) {
            tier = 1;
            relevanceScore = 95;
            chartFactLabel = detailParts.join(' · ');
          }
          break;
        }
        default:
          break;
      }
    } else if (
      tradition !== 'vedic' &&
      (lib.category === 'foundations' ||
        lib.category === 'specialised_method' ||
        lib.category === 'transit_principles' ||
        spec.kind === 'dasha_concept')
    ) {
      tier = 3;
      relevanceScore = 45;
      chartFactLabel = 'Foundational teaching';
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
  planetProfiles?: KnowledgeDiscoverPlanetProfile[] | null;
  categories: KnowledgeSeekerCategoryTab[];
  topics: KnowledgeSeekerTopicChip[];
  topicCards: KnowledgeSeekerTopicCard[];
  feedVideos: KnowledgeSeekerVideoCard[];
  librarySections: KnowledgeSeekerLibrarySection[];
  totalFeedVideos: number;
  allFeedVideos?: KnowledgeSeekerVideoCard[];
}

function isPureFoundationalConceptLibrary(lib: KnowledgeLibraryRecord): boolean {
  if (lib.category === 'foundations') return true;
  if (
    lib.slug === 'vedic-aspects-drishti-basics' ||
    lib.slug === 'vedic-dispositor-chains' ||
    lib.slug === 'vedic-ashtakavarga-sav-bav' ||
    lib.slug === 'vedic-kp-sub-lord-basics' ||
    lib.slug === 'vedic-gochar-principles'
  ) {
    return true;
  }
  if (lib.slug.startsWith('vedic-concept-')) return true;
  if (lib.category === 'divisional' && lib.match_spec_json?.kind === 'divisional_concept') {
    return true;
  }
  if (lib.category === 'nakshatra' && lib.match_spec_json?.kind === 'nakshatra') {
    return true;
  }
  if (lib.category === 'planetary_condition' && !lib.match_spec_json?.planet) {
    return true;
  }
  if (
    lib.category === 'dasha_timing' &&
    (lib.match_spec_json?.kind === 'dasha_concept' || lib.match_spec_json?.kind === 'mahadasha')
  ) {
    return true;
  }
  if (
    (lib.slug === 'vedic-jaimini-karakas' ||
      lib.slug === 'vedic-jaimini-atmakaraka' ||
      lib.slug === 'vedic-jaimini-amatyakaraka' ||
      lib.slug === 'vedic-jaimini-darakaraka') &&
    !lib.match_spec_json?.planet
  ) {
    return true;
  }
  return false;
}

const GENERIC_BIRTH_CHART_OVERVIEW_RE =
  /\b(?:how\s+to\s+read\s+(?:a\s+|your\s+)?(?:vedic\s+|natal\s+|janam\s+)?(?:birth\s+chart|horoscope|kundli|kundali)|birth\s+chart\s+basics|beginners?\s+guide\s+to\s+(?:reading\s+)?(?:a\s+)?(?:birth\s+chart|kundli|astrology)|astrology\s+for\s+beginners|what\s+is\s+(?:a\s+)?(?:birth\s+chart|kundli))\b/i;

const NON_RESTRICTIVE_FOUNDATION_CLAUSE_KINDS = new Set<KnowledgeApplicabilityClause['kind']>([
  'planet',
  'sign',
  'house',
  'nakshatra',
  'divisional_concept',
  'concept',
  'jaimini',
]);

function matchesRegexAny(re: RegExp, input: string): boolean {
  re.lastIndex = 0;
  return re.test(input);
}

function collectResolvedMatches(
  re: RegExp,
  input: string,
  resolver: (token: string) => string | null
): string[] {
  re.lastIndex = 0;
  const out = new Set<string>();
  for (const m of input.matchAll(re)) {
    const resolved = resolver(m[1] || m[0] || '');
    if (resolved) out.add(norm(resolved));
  }
  return Array.from(out);
}

function isSingleClausePureForGenericLibrary(
  clause: KnowledgeApplicabilityClause,
  foundSpec: KnowledgeMatchSpec,
  allowEvergreenTransit: boolean
): boolean {
  if (!clause) return false;
  if (
    clause.ascendantSign ||
    clause.lordOfHouse ||
    clause.secondaryPlanet ||
    clause.targetPlanet ||
    clause.targetHouse ||
    clause.vargaHouse ||
    clause.pada ||
    clause.antardashaPlanet ||
    clause.dashaPlanet ||
    (Array.isArray(clause.planets) && clause.planets.length > 0)
  ) {
    return false;
  }

  if (
    clause.divisionalChart &&
    foundSpec.kind !== 'divisional_concept' &&
    norm(clause.divisionalChart) !== 'd1'
  ) {
    return false;
  }

  switch (clause.kind) {
    case 'planet':
      return (
        foundSpec.kind === 'planet' &&
        Boolean(foundSpec.planet) &&
        norm(clause.planet) === norm(foundSpec.planet) &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra &&
        !clause.condition &&
        !clause.planetCondition &&
        !clause.functionalRole
      );
    case 'sign':
      return (
        foundSpec.kind === 'sign' &&
        Boolean(foundSpec.sign) &&
        norm(clause.sign) === norm(foundSpec.sign) &&
        !clause.planet &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'house':
      return (
        foundSpec.kind === 'house' &&
        Boolean(foundSpec.house) &&
        (clause.house ?? clause.inHouse) === foundSpec.house &&
        !clause.planet &&
        !clause.sign &&
        !clause.nakshatra
      );
    case 'nakshatra':
      return (
        foundSpec.kind === 'nakshatra' &&
        Boolean(foundSpec.nakshatra) &&
        norm(clause.nakshatra) === norm(foundSpec.nakshatra) &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse
      );
    case 'divisional_concept':
      return (
        foundSpec.kind === 'divisional_concept' &&
        (!foundSpec.divisionalChart ||
          norm(clause.divisionalChart || 'D9') === norm(foundSpec.divisionalChart)) &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'yoga_dosha': {
      if (
        foundSpec.kind !== 'yoga_dosha' ||
        clause.planet ||
        clause.sign ||
        clause.house ||
        clause.inHouse ||
        clause.nakshatra
      ) {
        return false;
      }
      if (foundSpec.yogaName) {
        const specKey = slugifyYogaKey(foundSpec.yogaName);
        const clauseKeys = clause.yogaName ? matchYogaKeyFromItemName(clause.yogaName) : [];
        if (!specKey || !clauseKeys.includes(specKey)) {
          return false;
        }
      }
      return true;
    }
    case 'condition':
      return (
        foundSpec.kind === 'condition' &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra &&
        (!foundSpec.condition ||
          !clause.condition ||
          normalizeConditionKey(clause.condition) === normalizeConditionKey(foundSpec.condition))
      );
    case 'special_condition':
      return (
        foundSpec.kind === 'special_condition' &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra &&
        (!foundSpec.functionalRole ||
          !clause.functionalRole ||
          norm(clause.functionalRole) === norm(foundSpec.functionalRole))
      );
    case 'aspect':
      return (
        foundSpec.kind === 'aspect' &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra &&
        (!foundSpec.planet || !clause.planet || norm(clause.planet) === norm(foundSpec.planet))
      );
    case 'exchange':
      return (
        foundSpec.kind === 'exchange' &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'dispositor':
      return (
        foundSpec.kind === 'dispositor' &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'mahadasha':
      return (
        foundSpec.kind === 'dasha_concept' &&
        !clause.dashaPlanet &&
        !clause.antardashaPlanet &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'transit':
      return (
        allowEvergreenTransit &&
        foundSpec.kind === 'transit_concept' &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'ashtakavarga':
      return (
        foundSpec.kind === 'ashtakavarga' &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'kp':
      return (
        foundSpec.kind === 'kp' &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra
      );
    case 'jaimini':
      return (
        foundSpec.kind === 'jaimini' &&
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra &&
        (!foundSpec.methodTag ||
          (!clause.methodTag && !clause.karakaCode) ||
          norm(clause.methodTag) === norm(foundSpec.methodTag) ||
          norm(clause.karakaCode) === norm(foundSpec.methodTag))
      );
    case 'concept':
      return (
        !clause.planet &&
        !clause.sign &&
        !clause.house &&
        !clause.inHouse &&
        !clause.nakshatra &&
        (!clause.condition ||
          (foundSpec.kind === 'condition' &&
            (!foundSpec.condition ||
              normalizeConditionKey(clause.condition) === normalizeConditionKey(foundSpec.condition))))
      );
    default:
      return false;
  }
}

interface PureGeneralTeachingOptions {
  allowCosmicChannel?: boolean;
  allowEvergreenTransit?: boolean;
  allowMatchingSingleClause?: boolean;
}

function isPureGeneralEntityTeaching(
  video: EligibleVideoRow,
  link: EligibleVideoLibraryLinkRow,
  foundLib: KnowledgeLibraryRecord,
  targetLibrary: KnowledgeLibraryRecord,
  options: PureGeneralTeachingOptions = {}
): boolean {
  const {
    allowCosmicChannel = false,
    allowEvergreenTransit = false,
    allowMatchingSingleClause = false,
  } = options;

  if (
    link.teaching_scope === 'comprehensive_multi' ||
    link.teaching_scope === 'specialized_conditional'
  ) {
    return false;
  }

  const foundSpec = foundLib.match_spec_json || ({} as KnowledgeMatchSpec);
  const effectiveFoundDiv =
    foundSpec.kind === 'divisional_concept' && foundSpec.divisionalChart
      ? norm(foundSpec.divisionalChart)
      : null;

  if (link.condition_json) {
    if (link.condition_json.ascendantSign) return false;
    if (link.condition_json.customCondition && link.condition_json.customCondition.trim()) {
      return false;
    }
    if (link.condition_json.divisionalChart) {
      const condDiv = norm(link.condition_json.divisionalChart);
      if (effectiveFoundDiv) {
        if (condDiv !== effectiveFoundDiv) return false;
      } else if (condDiv !== 'd1') {
        return false;
      }
    }
  }

  const channel = video.content_channel || null;
  if (channel === 'transit_forecast') return false;
  if (channel === 'cosmic_library' && !allowCosmicChannel) return false;
  if (channel === 'transit_evergreen' && !allowEvergreenTransit) return false;

  const pred = video.applicability_json || null;
  if (pred) {
    if (
      pred.mode === 'ambiguous_needs_review' ||
      pred.mode === 'comprehensive_multi' ||
      pred.mode === 'transit_forecast' ||
      pred.mode === 'any_of'
    ) {
      return false;
    }
    if (pred.mode === 'cosmic_curated' && !allowCosmicChannel) return false;
    if (pred.mode === 'transit_evergreen' && !allowEvergreenTransit) return false;

    const anyOf = Array.isArray(pred.anyOfClauses) ? pred.anyOfClauses : [];
    if (anyOf.length > 0) return false;

    const reqClauses = Array.isArray(pred.requiredClauses) ? pred.requiredClauses : [];
    if (pred.mode === 'exact_all') {
      if (!allowMatchingSingleClause || reqClauses.length !== 1) {
        return false;
      }
      if (!isSingleClausePureForGenericLibrary(reqClauses[0], foundSpec, allowEvergreenTransit)) {
        return false;
      }
    } else if (
      pred.mode !== 'general_educational' &&
      !(allowCosmicChannel && pred.mode === 'cosmic_curated') &&
      !(allowEvergreenTransit && pred.mode === 'transit_evergreen') &&
      !(channel === 'foundational')
    ) {
      return false;
    } else if (reqClauses.length > 0) {
      for (const clause of reqClauses) {
        if (allowMatchingSingleClause) {
          if (!isSingleClausePureForGenericLibrary(clause, foundSpec, allowEvergreenTransit)) {
            return false;
          }
          continue;
        }
        if (!clause || !NON_RESTRICTIVE_FOUNDATION_CLAUSE_KINDS.has(clause.kind)) {
          return false;
        }
        if (
          clause.ascendantSign ||
          clause.lordOfHouse ||
          clause.secondaryPlanet ||
          clause.targetPlanet ||
          clause.targetHouse ||
          clause.vargaHouse ||
          clause.pada ||
          clause.condition ||
          clause.planetCondition ||
          clause.functionalRole ||
          clause.yogaName ||
          clause.antardashaPlanet ||
          (Array.isArray(clause.planets) && clause.planets.length > 0)
        ) {
          return false;
        }
        if (clause.kind === 'planet' && foundSpec.planet && norm(clause.planet) !== norm(foundSpec.planet)) {
          return false;
        }
        if (clause.kind === 'sign' && foundSpec.sign && norm(clause.sign) !== norm(foundSpec.sign)) {
          return false;
        }
        if (
          clause.kind === 'house' &&
          foundSpec.house &&
          (clause.house ?? clause.inHouse) !== foundSpec.house
        ) {
          return false;
        }
        if (
          clause.kind === 'nakshatra' &&
          foundSpec.nakshatra &&
          norm(clause.nakshatra) !== norm(foundSpec.nakshatra)
        ) {
          return false;
        }
        if (
          clause.kind === 'divisional_concept' &&
          foundSpec.divisionalChart &&
          norm(clause.divisionalChart || 'D9') !== norm(foundSpec.divisionalChart)
        ) {
          return false;
        }
        if (clause.kind === 'jaimini' && clause.planet) {
          return false;
        }
      }
    }
  }

  const title = String(video.title || '').trim();
  if (!title) return false;

  if (isComprehensiveMultiSurveyTitle(title)) {
    return false;
  }

  if (allowEvergreenTransit) {
    if (hasCalendarYear2018To2030(title) || hasMonthOrDateForecastSignal(title)) {
      return false;
    }
  } else if (
    foundLib.slug !== 'vedic-gochar-principles' &&
    hasNonTransitForbiddenDateOrTransitTitle(title)
  ) {
    return false;
  }

  const targetIsBirthChartBasics =
    targetLibrary.slug === 'vedic-concept-birth-chart-basics' ||
    targetLibrary.match_spec_json?.conceptKey === 'birth-chart-basics';
  if (!targetIsBirthChartBasics && GENERIC_BIRTH_CHART_OVERVIEW_RE.test(title)) {
    return false;
  }

  // Reject any placement-specific or conditional patterns in the title
  const placementPatterns: RegExp[] = [
    PRECOMPILED_PATTERNS.planetInHouseRe,
    PRECOMPILED_PATTERNS.planetInSignRe,
    PRECOMPILED_PATTERNS.signInHouseRe,
    PRECOMPILED_PATTERNS.planetHouseAndSignRe,
    PRECOMPILED_PATTERNS.divisionalPlanetHouseRe,
    PRECOMPILED_PATTERNS.planetOrHousesRe,
    PRECOMPILED_PATTERNS.planetOrSignsRe,
    PRECOMPILED_PATTERNS.ascendantOrSignsRe,
    PRECOMPILED_PATTERNS.planetInNakshatraRe,
    PRECOMPILED_PATTERNS.nakshatraPlanetRe,
    PRECOMPILED_PATTERNS.nakshatraPadaRe,
    PRECOMPILED_PATTERNS.ascendantLordInHouseRe,
    PRECOMPILED_PATTERNS.houseLordInHouseRe,
    PRECOMPILED_PATTERNS.crossVargaLordRe,
    PRECOMPILED_PATTERNS.vargaLordD1NakshatraRe,
    PRECOMPILED_PATTERNS.westernAspectBetweenPlanetsRe,
    PRECOMPILED_PATTERNS.mdAndAdRe,
    PRECOMPILED_PATTERNS.adInMdRe,
    PRECOMPILED_PATTERNS.standaloneAdRe,
    PRECOMPILED_PATTERNS.vedicAspectToHouseRe,
    PRECOMPILED_PATTERNS.vedicOrdinalAspectOfPlanetRe,
    PRECOMPILED_PATTERNS.vedicAspectToPlanetRe,
    PRECOMPILED_PATTERNS.ascendantConditionRe,
    PRECOMPILED_PATTERNS.karakaInVargaRe,
  ];
  for (const pat of placementPatterns) {
    if (matchesRegexAny(pat, title)) {
      return false;
    }
  }

  if (foundSpec.kind !== 'transit_concept') {
    const conjMatches = extractPlanetConjunctionMatches(title);
    if (conjMatches.length > 0) {
      if (foundSpec.kind === 'yoga_dosha') {
        const hasYogaKeyword = /\b(?:yoga|dosha)\b/i.test(title);
        const hasPlacedConj = conjMatches.some(
          (cm) => Boolean(cm.house || cm.sign || cm.divisionalChart)
        );
        if (!hasYogaKeyword || hasPlacedConj) {
          return false;
        }
      } else {
        return false;
      }
    }
  }

  if (extractPlanetKarakaMatches(title).length > 0) {
    return false;
  }
  if (extractTitlePlanetConditionClauses(title).length > 0) {
    return false;
  }

  if (matchesRegexAny(PRECOMPILED_PATTERNS.standaloneAscendantRe, title)) {
    if (foundSpec.kind !== 'ascendant') {
      return false;
    }
    const targetAscSign = norm(foundSpec.ascendantSign || foundSpec.sign);
    PRECOMPILED_PATTERNS.standaloneAscendantRe.lastIndex = 0;
    for (const m of title.matchAll(PRECOMPILED_PATTERNS.standaloneAscendantRe)) {
      const sign = resolveSignAlias(m[1] || '');
      if (!sign || norm(sign) !== targetAscSign) {
        return false;
      }
    }
  }

  if (
    matchesRegexAny(PRECOMPILED_PATTERNS.standaloneMdRe, title) ||
    matchesRegexAny(PRECOMPILED_PATTERNS.standaloneDashaRe, title)
  ) {
    if (foundSpec.kind !== 'mahadasha' || !foundSpec.dashaPlanet) {
      return false;
    }
    const targetMdPlanet = norm(foundSpec.dashaPlanet);
    for (const pat of [PRECOMPILED_PATTERNS.standaloneMdRe, PRECOMPILED_PATTERNS.standaloneDashaRe]) {
      pat.lastIndex = 0;
      for (const m of title.matchAll(pat)) {
        const pl = resolvePlanetAlias(m[1] || '');
        if (!pl || norm(pl) !== targetMdPlanet) {
          return false;
        }
      }
    }
  }

  // Entity alignment: ensure the video's title matches foundLib's exact entity
  const isVargottamaCondition =
    (foundSpec.kind === 'condition' || foundSpec.kind === 'special_condition') &&
    normalizeConditionKey(foundSpec.condition || foundSpec.planetCondition) === 'vargottama';
  const mentionedDivs = collectResolvedMatches(
    PRECOMPILED_PATTERNS.divisionalGlobalRe,
    title,
    resolveDivisionalAlias
  );
  if (foundSpec.kind === 'divisional_concept' && foundSpec.divisionalChart) {
    const targetDiv = norm(foundSpec.divisionalChart);
    if (!mentionedDivs.includes(targetDiv) || mentionedDivs.some((d) => d !== targetDiv)) {
      return false;
    }
  } else if (mentionedDivs.some((d) => d !== 'd1' && !(isVargottamaCondition && d === 'd9'))) {
    return false;
  }

  if ((foundSpec.kind === 'planet' || foundSpec.kind === 'aspect') && foundSpec.planet) {
    const targetP = norm(foundSpec.planet);
    const mentionedPlanets = collectResolvedMatches(
      PRECOMPILED_PATTERNS.planetGlobalRe,
      title,
      resolvePlanetAlias
    );
    const isTargetNode = targetP === 'rahu' || targetP === 'ketu';
    if (!mentionedPlanets.includes(targetP)) {
      return false;
    }
    if (
      mentionedPlanets.some(
        (p) => p !== targetP && !(isTargetNode && (p === 'rahu' || p === 'ketu'))
      )
    ) {
      return false;
    }
  }

  if (foundSpec.kind === 'sign' && foundSpec.sign) {
    const targetS = norm(foundSpec.sign);
    const mentionedSigns = collectResolvedMatches(
      PRECOMPILED_PATTERNS.signGlobalRe,
      title,
      resolveSignAlias
    );
    if (!mentionedSigns.includes(targetS) || mentionedSigns.some((s) => s !== targetS)) {
      return false;
    }
  }

  if (foundSpec.kind === 'house' && foundSpec.house) {
    PRECOMPILED_PATTERNS.standaloneHouseRe.lastIndex = 0;
    const mentionedHouses = new Set<number>();
    for (const m of title.matchAll(PRECOMPILED_PATTERNS.standaloneHouseRe)) {
      const h = resolveHouseToken(m[1] || m[2] || '');
      if (h) mentionedHouses.add(h);
    }
    if (!mentionedHouses.has(foundSpec.house) || Array.from(mentionedHouses).some((h) => h !== foundSpec.house)) {
      return false;
    }
  }

  if (foundSpec.kind === 'nakshatra' && foundSpec.nakshatra) {
    const targetN = norm(foundSpec.nakshatra);
    const mentionedNaks = collectResolvedMatches(
      PRECOMPILED_PATTERNS.nakshatraGlobalRe,
      title,
      resolveNakshatraAlias
    );
    if (!mentionedNaks.includes(targetN) || mentionedNaks.some((n) => n !== targetN)) {
      return false;
    }
  }

  if (foundSpec.kind === 'mahadasha' && foundSpec.dashaPlanet) {
    const targetMd = norm(foundSpec.dashaPlanet);
    const mentionedPlanets = collectResolvedMatches(
      PRECOMPILED_PATTERNS.planetGlobalRe,
      title,
      resolvePlanetAlias
    );
    if (!mentionedPlanets.includes(targetMd) || mentionedPlanets.some((p) => p !== targetMd)) {
      return false;
    }
  }

  if (foundSpec.kind === 'ascendant' && (foundSpec.ascendantSign || foundSpec.sign)) {
    const targetAsc = norm(foundSpec.ascendantSign || foundSpec.sign);
    const mentionedSigns = collectResolvedMatches(
      PRECOMPILED_PATTERNS.signGlobalRe,
      title,
      resolveSignAlias
    );
    if (mentionedSigns.length > 0 && (!mentionedSigns.includes(targetAsc) || mentionedSigns.some((s) => s !== targetAsc))) {
      return false;
    }
  }

  return true;
}

export function isPureGeneralCosmicLibraryTeaching(
  video: EligibleVideoRow,
  link: EligibleVideoLibraryLinkRow,
  targetLibrary: KnowledgeLibraryRecord
): boolean {
  if (!isGenericCosmicEducationalLibrary(targetLibrary)) {
    return false;
  }
  const allowEvergreenTransit =
    targetLibrary.category === 'transit_principles' ||
    targetLibrary.match_spec_json?.kind === 'transit_concept';
  return isPureGeneralEntityTeaching(video, link, targetLibrary, targetLibrary, {
    allowCosmicChannel: true,
    allowEvergreenTransit,
    allowMatchingSingleClause: true,
  });
}

/**
 * Deterministically resolves supporting beginner/foundational videos relevant to a target library.
 * Enforces strict Foundational Context purity: only pure `foundational` / `general_educational`
 * single-entity videos linked to supporting component/concept libraries (never placements,
 * conjunctions, D9 12-house surveys, conditional placements, or off-topic chart overviews).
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
      const video = videosById.get(link.video_id);
      if (!video || seenVideoIds.has(video.id)) continue;
      if (!isPureGeneralEntityTeaching(video, link, foundLib, targetLibrary)) {
        continue;
      }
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
    // astrology lens (Cosmic Library):
    // Includes BOTH curated `collection_scope = 'astrology'` collections AND qualifying
    // generic educational entity libraries (`foundations`, `nakshatra`, `planetary_condition`,
    // `planetary_relationship`, `yoga_dosha`, `divisional`, `dasha_timing`, `transit_principles`,
    // `specialised_method`), strictly ordered without personal chart bias.
    const cosmicAreaRank = new Map<string, number>();
    const cosmicSubRank = new Map<string, number>();
    COSMIC_AREA_DEFINITIONS.forEach((areaDef, aIdx) => {
      cosmicAreaRank.set(areaDef.key, aIdx);
      areaDef.subcategories.forEach((subDef, sIdx) => {
        cosmicSubRank.set(`${areaDef.key}::${subDef.key}`, sIdx);
      });
    });

    universeLibraries = allActiveLibraries
      .filter(
        (l) =>
          l.is_active &&
          l.tradition !== 'western' &&
          (normalizeCollectionScope(l) === 'astrology' || isGenericCosmicEducationalLibrary(l))
      )
      .sort((a, b) => {
        const ha = resolveCosmicLibraryHierarchy(a);
        const hb = resolveCosmicLibraryHierarchy(b);
        if (ha.isGenericEntity !== hb.isGenericEntity) {
          return ha.isGenericEntity ? -1 : 1;
        }
        if (ha.isGenericEntity && hb.isGenericEntity) {
          const areaDiff =
            (cosmicAreaRank.get(ha.cosmicAreaKey) ?? 99) -
            (cosmicAreaRank.get(hb.cosmicAreaKey) ?? 99);
          if (areaDiff !== 0) return areaDiff;
          const subDiff =
            (cosmicSubRank.get(`${ha.cosmicAreaKey}::${ha.cosmicSubcategoryKey || ''}`) ?? 99) -
            (cosmicSubRank.get(`${hb.cosmicAreaKey}::${hb.cosmicSubcategoryKey || ''}`) ?? 99);
          if (subDiff !== 0) return subDiff;
        }
        const orderDiff = (a.sort_order ?? 1000) - (b.sort_order ?? 1000);
        if (orderDiff !== 0) return orderDiff;
        return a.title.localeCompare(b.title);
      })
      .map((l) => {
        const hierarchy = resolveCosmicLibraryHierarchy(l);
        const coverAccent = l.cover_accent?.trim() || '';
        const neutralLabel = hierarchy.isCuratedTheme
          ? coverAccent || hierarchy.cosmicAreaLabel
          : hierarchy.cosmicSubcategoryLabel
          ? `${hierarchy.cosmicAreaLabel} · ${hierarchy.cosmicSubcategoryLabel}`
          : l.subtitle || hierarchy.cosmicAreaLabel;
        return {
          library: l,
          tier: 3 as KnowledgeMatchTier,
          relevanceScore: 50,
          chartFactLabel: neutralLabel,
          myChartCategories: [],
        };
      });
  }

  // Helper to resolve editorially sorted eligible videos for a library (filtering by applicability & optional search query)
  const resolveLibraryVideos = (
    match: MatchedLibraryResult,
    evalMode: KnowledgeVideoEvaluationMode = 'exact_topic'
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
          evalMode,
          match.library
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

  // Hide empty libraries from seeker view & deduplicate synonymous 1st-lord entries
  const rawNonEmpty: Array<{
    match: MatchedLibraryResult;
    cards: KnowledgeSeekerVideoCard[];
  }> = [];

  for (const m of universeLibraries) {
    const cards = resolveLibraryVideos(m);
    if (cards.length > 0) {
      rawNonEmpty.push({ match: m, cards });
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
    aliasSlugs?: Set<string>;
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
      nonEmptyEntries.push({
        ...entry,
        aliasSlugs: new Set<string>([entry.match.library.slug]),
      });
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
    const mergedAliases = new Set<string>([
      ...(current.aliasSlugs || [current.match.library.slug]),
      entry.match.library.slug,
    ]);
    nonEmptyEntries[existingIdx] = {
      match: {
        ...primary.match,
        myChartCategories: mergedCategories,
      },
      cards: mergedCards,
      aliasSlugs: mergedAliases,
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
      const curatedThemeBuckets = new Map<
        string,
        { label: string; videoIds: Set<string>; libraryCount: number }
      >();

      for (const e of nonEmptyEntries) {
        for (const c of e.cards) allDistinct.add(c.id);
        const h = resolveCosmicLibraryHierarchy(e.match.library);
        if (h.isCuratedTheme) {
          const rawTheme = h.themeGroup || 'General Astrology';
          const themeKey = h.cosmicAreaKey;
          let bucket = curatedThemeBuckets.get(themeKey);
          if (!bucket) {
            bucket = { label: rawTheme, videoIds: new Set<string>(), libraryCount: 0 };
            curatedThemeBuckets.set(themeKey, bucket);
          }
          bucket.libraryCount += 1;
          for (const c of e.cards) bucket.videoIds.add(c.id);
        }
      }

      categories.push({
        key: 'all',
        label: 'All',
        videoCount: allDistinct.size,
        libraryCount: nonEmptyEntries.length,
      });

      for (const areaDef of COSMIC_AREA_DEFINITIONS) {
        const areaEntries = nonEmptyEntries.filter((e) => {
          const h = resolveCosmicLibraryHierarchy(e.match.library);
          return h.isGenericEntity && h.cosmicAreaKey === areaDef.key;
        });
        if (areaEntries.length === 0) continue;

        const subcategories: KnowledgeSeekerCategoryTab[] = [];
        for (const subDef of areaDef.subcategories) {
          const subEntries = areaEntries.filter((e) => {
            const h = resolveCosmicLibraryHierarchy(e.match.library);
            return h.cosmicSubcategoryKey === subDef.key;
          });
          if (subEntries.length === 0) continue;
          const subVidIds = new Set<string>();
          for (const e of subEntries) {
            for (const c of e.cards) subVidIds.add(c.id);
          }
          subcategories.push({
            key: subDef.key,
            label: subDef.label,
            videoCount: subVidIds.size,
            libraryCount: subEntries.length,
            cosmicAreaKey: areaDef.key,
            cosmicAreaLabel: areaDef.label,
            cosmicSubcategoryKey: subDef.key,
            cosmicSubcategoryLabel: subDef.label,
          });
        }

        const areaVidIds = new Set<string>();
        for (const e of areaEntries) {
          for (const c of e.cards) areaVidIds.add(c.id);
        }
        categories.push({
          key: areaDef.key,
          label: areaDef.label,
          videoCount: areaVidIds.size,
          libraryCount: areaEntries.length,
          cosmicAreaKey: areaDef.key,
          cosmicAreaLabel: areaDef.label,
          ...(subcategories.length > 0 ? { subcategories } : {}),
        });
      }

      for (const [themeKey, bucket] of curatedThemeBuckets.entries()) {
        categories.push({
          key: themeKey,
          label: bucket.label,
          videoCount: bucket.videoIds.size,
          libraryCount: bucket.libraryCount,
          themeGroup: bucket.label,
          cosmicAreaKey: themeKey,
          cosmicAreaLabel: bucket.label,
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
    aliasSlugs?: Set<string>;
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
    categoryFilteredEntries = nonEmptyEntries.filter((e) => {
      const h = resolveCosmicLibraryHierarchy(e.match.library);
      return (
        h.cosmicAreaKey === activeCategory ||
        h.cosmicSubcategoryKey === activeCategory ||
        (h.themeGroup ? slugifyThemeGroupKey(h.themeGroup) === activeCategory : false)
      );
    });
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
      const h = resolveCosmicLibraryHierarchy(entry.match.library);
      return Array.from(
        new Set(
          [
            h.cosmicAreaKey,
            h.cosmicSubcategoryKey,
            h.themeGroup ? slugifyThemeGroupKey(h.themeGroup) : undefined,
          ].filter((x): x is string => Boolean(x))
        )
      );
    }
    return [...entry.match.myChartCategories];
  };

  // Row 2/3 topics derived from categoryFilteredEntries (skipped when feedOnly=true)
  const topics: KnowledgeSeekerTopicChip[] = feedOnly
    ? []
    : categoryFilteredEntries.slice(0, topicLimit).map((e) => {
        const scope = normalizeCollectionScope(e.match.library);
        const h = lens === 'astrology' ? resolveCosmicLibraryHierarchy(e.match.library) : null;
        const themeLabel = h?.isCuratedTheme
          ? h.themeGroup
          : scope === 'astrology'
          ? e.match.library.theme_group?.trim() || 'General Astrology'
          : undefined;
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
          ...(h
            ? {
                cosmicAreaKey: h.cosmicAreaKey,
                cosmicAreaLabel: h.cosmicAreaLabel,
                ...(h.cosmicSubcategoryKey
                  ? {
                      cosmicSubcategoryKey: h.cosmicSubcategoryKey,
                      cosmicSubcategoryLabel: h.cosmicSubcategoryLabel,
                    }
                  : {}),
              }
            : {}),
        };
      });

  // Personalised Topic Cards / Cosmic Library Cards (skipped when feedOnly=true)
  const topicCards: KnowledgeSeekerTopicCard[] = feedOnly
    ? []
    : categoryFilteredEntries.slice(0, cardLimit).map((e) => {
        const scope = normalizeCollectionScope(e.match.library);
        const shortTitle = formatConciseTopicShortTitle(e.match.library);
        const beginnerCue = formatPlainEnglishBeginnerCue(e.match.library);
        const browseCategories = resolveEntryBrowseCategories(e);
        if (lens === 'astrology') {
          const h = resolveCosmicLibraryHierarchy(e.match.library);
          const coverAccent =
            scope === 'astrology' ? e.match.library.cover_accent?.trim() || '' : '';
          const categoryKey = h.cosmicSubcategoryKey
            ? `${h.cosmicAreaKey}__${h.cosmicSubcategoryKey}`
            : h.cosmicAreaKey;
          const categoryLabel = h.cosmicSubcategoryLabel
            ? `${h.cosmicAreaLabel} · ${h.cosmicSubcategoryLabel}`
            : h.cosmicAreaLabel;
          return {
            slug: e.match.library.slug,
            title: e.match.library.title,
            shortTitle,
            beginnerCue,
            subtitle: e.match.library.subtitle,
            category: e.match.library.category,
            categoryKey,
            categoryLabel,
            browseCategories,
            chartFactLabel:
              scope === 'astrology'
                ? coverAccent || e.match.library.subtitle || h.cosmicAreaLabel
                : e.match.chartFactLabel,
            tier: e.match.tier,
            videoCount: e.cards.length,
            lifeAreas: e.match.library.life_areas,
            collectionScope: scope,
            ...(h.themeGroup ? { themeGroup: h.themeGroup } : {}),
            ...(coverAccent ? { coverAccent } : {}),
            cosmicAreaKey: h.cosmicAreaKey,
            cosmicAreaLabel: h.cosmicAreaLabel,
            ...(h.cosmicSubcategoryKey
              ? {
                  cosmicSubcategoryKey: h.cosmicSubcategoryKey,
                  cosmicSubcategoryLabel: h.cosmicSubcategoryLabel,
                }
              : {}),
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

  // Further filter by activeTopicSlug (supports merged synonymous 1st-lord aliases)
  const topicFilteredEntries = activeTopicSlug
    ? categoryFilteredEntries.filter(
        (e) => e.match.library.slug === activeTopicSlug || Boolean(e.aliasSlugs?.has(activeTopicSlug))
      )
    : categoryFilteredEntries;

  // Library View sections (skipped when feedOnly=true)
  const librarySections: KnowledgeSeekerLibrarySection[] = feedOnly
    ? []
    : topicFilteredEntries.map((e) => {
        const scope = normalizeCollectionScope(e.match.library);
        const h = lens === 'astrology' ? resolveCosmicLibraryHierarchy(e.match.library) : null;
        const themeLabel = h?.isCuratedTheme
          ? h.themeGroup
          : scope === 'astrology'
          ? e.match.library.theme_group?.trim() || 'General Astrology'
          : undefined;
        const coverAccent =
          scope === 'astrology' ? e.match.library.cover_accent?.trim() || '' : undefined;
        const sectionVideos = activeTopicSlug ? e.cards : e.cards.slice(0, limitPerLibrarySection);
        const foundationalVideos =
          activeTopicSlug && lens !== 'astrology' && scope === 'placement'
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
          ...(h
            ? {
                cosmicAreaKey: h.cosmicAreaKey,
                cosmicAreaLabel: h.cosmicAreaLabel,
                ...(h.cosmicSubcategoryKey
                  ? {
                      cosmicSubcategoryKey: h.cosmicSubcategoryKey,
                      cosmicSubcategoryLabel: h.cosmicSubcategoryLabel,
                    }
                  : {}),
              }
            : {}),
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

  // In general personalised All Feed (`!activeTopicSlug && activeCategory === 'all'`),
  // also evaluate chart-matched candidates under 'feed_discovery' (Requirement A) so specialised
  // multi-condition videos whose clauses ALL match the chart stay eligible in the feed even when
  // Requirement B excludes them from simpler exact placement libraries. Runs regardless of
  // `feedOnly` so pagination pages remain consistent.
  if ((lens === 'my_chart' || lens === 'life_areas') && !activeTopicSlug && activeCategory === 'all') {
    for (const m of universeLibraries) {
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
    planetProfiles:
      lens === 'my_chart' && hasAnyFacts ? buildDiscoverPlanetProfiles(evalFacts) : null,
    categories,
    topics,
    topicCards,
    feedVideos: pagedFeed,
    librarySections,
    totalFeedVideos: interleavedFeed.length,
    ...(includeFullFeedList ? { allFeedVideos: interleavedFeed } : {}),
  };
}
