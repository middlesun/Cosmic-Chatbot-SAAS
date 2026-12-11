/**
 * CosmicCouncil Astrological Terminology Dictionary (Phase 3)
 *
 * Pre-compiled lookup maps and RegExps initialized once at module load for
 * <1 ms runtime matching per video inside Cloudflare Workers Free (10 ms CPU ceiling).
 *
 * Phase 3 covers English + standard Sanskrit-in-English transliteration ('en').
 * Lexicon structures are keyed by language code so future language packs
 * (e.g. Hindi/Hinglish) can be registered without refactoring classifier logic.
 */

export type KnowledgeDictionaryLanguage = 'en';

export interface LanguageLexiconPack {
  language: KnowledgeDictionaryLanguage;
  planetAliases: Record<string, readonly string[]>;
  signAliases: Record<string, readonly string[]>;
  nakshatraAliases: Record<string, readonly string[]>;
  divisionalAliases: Record<string, readonly string[]>;
  yogaAliases: Record<string, readonly string[]>;
  conditionAliases: Record<string, readonly string[]>;
  vedicCueTerms: readonly string[];
  westernCueTerms: readonly string[];
}

export const DICTIONARY_VEDIC_PLANETS = [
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

export const DICTIONARY_CLASSICAL_SEVEN = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export const DICTIONARY_WESTERN_OUTER_PLANETS = [
  'Uranus',
  'Neptune',
  'Pluto',
] as const;

export const DICTIONARY_ALL_PLANETS = [
  ...DICTIONARY_VEDIC_PLANETS,
  ...DICTIONARY_WESTERN_OUTER_PLANETS,
] as const;

export const DICTIONARY_SIGNS = [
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

export const DICTIONARY_HOUSE_ORDINALS = [
  '1st',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '11th',
  '12th',
] as const;

export const DICTIONARY_HOUSE_WORDS = [
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
] as const;

export const DICTIONARY_NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

export const ENGLISH_LEXICON_PACK: LanguageLexiconPack = {
  language: 'en',
  planetAliases: {
    Sun: ['sun', 'surya', 'soorya', 'ravi', 'aditya'],
    Moon: ['moon', 'chandra', 'chandrama', 'soma'],
    Mars: ['mars', 'mangal', 'mangala', 'kuja', 'bhauma', 'angaraka'],
    Mercury: ['mercury', 'budha', 'budh', 'saumya'],
    Jupiter: ['jupiter', 'guru', 'brihaspati', 'brhaspati', 'devaguru'],
    Venus: ['venus', 'shukra', 'sukra', 'bhargava'],
    Saturn: ['saturn', 'shani', 'sani', 'shanidev', 'manda'],
    Rahu: ['rahu', 'north node', 'north lunar node', "dragon's head", 'dragons head'],
    Ketu: ['ketu', 'south node', 'south lunar node', "dragon's tail", 'dragons tail'],
    Uranus: ['uranus'],
    Neptune: ['neptune'],
    Pluto: ['pluto'],
  },
  signAliases: {
    Aries: ['aries', 'mesha', 'mesh'],
    Taurus: ['taurus', 'vrishabha', 'vrishabh', 'vrishaba'],
    Gemini: ['gemini', 'mithuna', 'mithun'],
    Cancer: ['cancer', 'karka', 'karkata', 'kark'],
    Leo: ['leo', 'simha', 'singh'],
    Virgo: ['virgo', 'kanya'],
    Libra: ['libra', 'tula'],
    Scorpio: ['scorpio', 'vrishchika', 'vrischika', 'vrishchik'],
    Sagittarius: ['sagittarius', 'dhanu', 'dhanus', 'dhanur'],
    Capricorn: ['capricorn', 'makara', 'makar'],
    Aquarius: ['aquarius', 'kumbha', 'kumbh'],
    Pisces: ['pisces', 'meena', 'meen'],
  },
  nakshatraAliases: {
    Ashwini: ['ashwini', 'aswini', 'ashvini'],
    Bharani: ['bharani'],
    Krittika: ['krittika', 'kritika', 'krithika'],
    Rohini: ['rohini'],
    Mrigashira: ['mrigashira', 'mrigashirsha', 'mrigasira', 'mrighashira'],
    Ardra: ['ardra', 'arudra'],
    Punarvasu: ['punarvasu'],
    Pushya: ['pushya', 'pushyami'],
    Ashlesha: ['ashlesha', 'aslesha', 'aashlesha'],
    Magha: ['magha'],
    'Purva Phalguni': ['purva phalguni', 'poorva phalguni', 'purvaphalguni'],
    'Uttara Phalguni': ['uttara phalguni', 'uttaraphalguni'],
    Hasta: ['hasta'],
    Chitra: ['chitra', 'chithra'],
    Swati: ['swati', 'svati'],
    Vishakha: ['vishakha', 'visakha', 'vishaka'],
    Anuradha: ['anuradha'],
    Jyeshtha: ['jyeshtha', 'jyeshta'],
    Mula: ['mula', 'moola'],
    'Purva Ashadha': ['purva ashadha', 'poorva ashadha', 'purvashadha'],
    'Uttara Ashadha': ['uttara ashadha', 'uttarashadha'],
    Shravana: ['shravana', 'sravana', 'shravan'],
    Dhanishta: ['dhanishta', 'dhanishtha', 'dhanista'],
    Shatabhisha: ['shatabhisha', 'satabhisha', 'shatabhishak', 'shatabisha'],
    'Purva Bhadrapada': ['purva bhadrapada', 'poorva bhadrapada', 'purvabhadrapada'],
    'Uttara Bhadrapada': ['uttara bhadrapada', 'uttarabhadrapada'],
    Revati: ['revati', 'revathi'],
  },
  divisionalAliases: {
    D9: ['d9', 'd-9', 'd 9', 'navamsa', 'navamsha'],
    D10: ['d10', 'd-10', 'd 10', 'dashamsha', 'dasamsa', 'dashamsa', 'dasamsha'],
    D2: ['d2', 'd-2', 'd 2', 'hora chart', 'd2 hora'],
    D4: ['d4', 'd-4', 'd 4', 'chaturthamsha', 'chaturthamsa'],
    D7: ['d7', 'd-7', 'd 7', 'saptamsha', 'saptamsa'],
    D12: ['d12', 'd-12', 'd 12', 'dwadashamsha', 'dwadasamsa', 'dvadashamsa'],
    D24: ['d24', 'd-24', 'd 24', 'chaturvimshamsha', 'chaturvimsamsa'],
    D60: ['d60', 'd-60', 'd 60', 'shashtiamsha', 'shastiamsa', 'shashtiamsa'],
  },
  yogaAliases: {
    'gajakesari-yoga': ['gajakesari', 'gaja kesari', 'gaj kesari'],
    'neecha-bhanga-raja-yoga': [
      'neecha bhanga raja yoga',
      'neecha bhanga raj yoga',
      'neechabhanga raja yoga',
      'neechabhanga rajayoga',
      'neecha bhanga yoga',
    ],
    'vipreet-raja-yoga': ['vipreet raja', 'viparita raja', 'vipareeta raja', 'vipreet raj'],
    'budhaditya-yoga': ['budhaditya', 'budh aditya', 'budha aditya'],
    'ruchaka-yoga': ['ruchaka yoga', 'ruchaka mahapurusha'],
    'bhadra-yoga': ['bhadra yoga', 'bhadra mahapurusha'],
    'hamsa-yoga': ['hamsa yoga', 'hamsa mahapurusha'],
    'malavya-yoga': ['malavya yoga', 'malavya mahapurusha'],
    'sasa-yoga': ['sasa yoga', 'shasha yoga', 'sasa mahapurusha', 'shasha mahapurusha'],
    'dhana-yoga': ['dhana yoga', 'dhana yogas', 'wealth yoga'],
    'raja-yoga': ['raja yoga', 'raj yoga', 'raja yogas', 'kendra trikona raj'],
    'chandra-mangala-yoga': ['chandra mangala', 'chandra mangal'],
    'kemadruma-yoga': ['kemadruma', 'kemdrum'],
    'manglik-dosha': ['manglik', 'kuja dosha', 'mangal dosha', 'bhauma dosha'],
    'kaal-sarp-dosha': ['kaal sarp', 'kal sarp', 'kala sarpa', 'kaal sarpa'],
    'shrapit-yoga': ['shrapit yoga', 'shrapit dosha'],
    'grahan-yoga': ['grahan yoga', 'grahan dosha'],
    'pitru-dosha': ['pitru dosha', 'pitra dosha', 'pitri dosha'],
    'kartari-yoga': ['shubha kartari', 'papa kartari', 'shubhakartari', 'papakartari', 'kartari yoga'],
    'adhi-yoga': ['adhi yoga'],
    'punarphoo-dosha': ['punarphoo', 'punarphoo yoga', 'punarphoo dosha', 'punarphu'],
    'angarak-yoga': ['angarak yoga', 'angarak dosha', 'angaraka yoga', 'angaraka dosha'],
    'vish-yoga': ['vish yoga', 'visha yoga', 'vish dosha', 'visha dosha'],
    'guru-chandal-yoga': ['guru chandal', 'guru chandala', 'chandal yoga', 'chandal dosha'],
    'saraswati-yoga': ['saraswati yoga', 'saraswathi yoga'],
    'lakshmi-yoga': ['lakshmi yoga', 'mahalakshmi yoga'],
    'parvata-yoga': ['parvata yoga', 'parvat yoga'],
    'kahala-yoga': ['kahala yoga'],
    'amala-yoga': ['amala yoga', 'amala kirti yoga'],
    'vasumati-yoga': ['vasumati yoga', 'vasuman yoga'],
    'dharma-karmadhipati-yoga': ['dharma karmadhipati', 'dharma-karmadhipati', 'dharma karma adhipati'],
    'daridra-yoga': ['daridra yoga', 'daridraya yoga'],
  },
  conditionAliases: {
    exaltation: ['exaltation', 'exalted', 'uchcha', 'uccha'],
    debilitation: ['debilitation', 'debilitated', 'neecha', 'neech'],
    combustion: ['combustion', 'combust', 'ast', 'asta'],
    retrogression: ['retrogression', 'retrograde', 'vakri', 'vakra'],
    'own-sign': ['own sign', 'swakshetra', 'svakshetra', 'mooltrikona', 'moolatrikona'],
    vargottama: ['vargottama', 'vargottam'],
    digbala: ['digbala', 'dig bala', 'directional strength'],
    gandanta: ['gandanta'],
    pushkara: ['pushkara navamsha', 'pushkara navamsa', 'pushkara bhaga', 'pushkara'],
    'graha-yuddha': ['graha yuddha', 'planetary war'],
    'mrityu-bhaga': ['mrityu bhaga', 'mrityubhaga', 'mrityu degree'],
    'neecha-bhanga': ['neecha bhanga', 'neechabhanga', 'neech bhanga', 'cancellation of debilitation'],
    avasthas: ['avastha', 'avasthas', 'baladi avastha', 'jagradadi'],
  },
  vedicCueTerms: [
    'vedic',
    'jyotish',
    'sidereal',
    'lahiri',
    'nakshatra',
    'pada',
    'mahadasha',
    'maha dasha',
    'antardasha',
    'antar dasha',
    'pratyantardasha',
    'dasha',
    'lagna',
    'lagnesh',
    'bhava',
    'rashi',
    'navamsa',
    'navamsha',
    'dashamsha',
    'dasamsa',
    'varga',
    'gochar',
    'sade sati',
    'sadesati',
    'dhaiya',
    'ashtama shani',
    'jaimini',
    'atmakaraka',
    'darakaraka',
    'amatyakaraka',
    'arudha lagna',
    'upapada lagna',
    'karakamsha',
    'ashtakavarga',
    'sarvashtakavarga',
    'krishnamurti',
    'kp astrology',
    'sub-lord',
    'sub lord',
    'drishti',
    'vakri',
    'uchcha',
    'neecha',
    'vargottama',
    'swakshetra',
    'parivartana',
    'parashari',
    'bphs',
    'manglik',
    'kuja dosha',
    'kaal sarp',
    'gajakesari',
    'neecha bhanga',
    'vipreet raja',
    'panchang',
    'yoga',
    'dosha',
    'mangal',
    'kuja',
    'shani',
    'guru',
    'brihaspati',
    'shukra',
    'budha',
    'chandra',
    'surya',
    'rahu',
    'ketu',
  ],
  westernCueTerms: [
    'western astrology',
    'tropical',
    'placidus',
    'sun sign',
    'sun signs',
    'rising sign',
    'midheaven',
    'uranus',
    'neptune',
    'pluto',
    'saturn return',
    'annual profection',
    'profections',
    'solar return',
    'synastry',
    'composite chart',
    'cazimi',
    'under the sunbeams',
    'day chart',
    'night chart',
    'square',
    'trine',
    'opposition',
    'sextile',
    'fire element',
    'earth element',
    'air element',
    'water element',
    'cardinal sign',
    'fixed sign',
    'mutable sign',
    'cardinal modality',
    'fixed modality',
    'mutable modality',
  ],
};

export const LANGUAGE_LEXICON_PACKS: Record<KnowledgeDictionaryLanguage, LanguageLexiconPack> = {
  en: ENGLISH_LEXICON_PACK,
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildAliasMapAndPattern(
  groups: Record<string, readonly string[]>
): {
  aliasToCanonical: Map<string, string>;
  alternation: string;
} {
  const aliasToCanonical = new Map<string, string>();
  const allTokens: string[] = [];

  for (const [canonical, aliases] of Object.entries(groups)) {
    for (const rawAlias of aliases) {
      const norm = rawAlias.trim().toLowerCase();
      if (!norm) continue;
      aliasToCanonical.set(norm, canonical);
      allTokens.push(norm);
    }
  }

  // Sort longest first so multi-word terms ("north node", "purva phalguni") match before shorter tokens
  const uniqueSorted = Array.from(new Set(allTokens)).sort((a, b) => b.length - a.length);
  const alternation = uniqueSorted.map(escapeRegExp).join('|');
  return { aliasToCanonical, alternation };
}

// Pre-compiled Lookup Maps
const PLANET_BUILT = buildAliasMapAndPattern(ENGLISH_LEXICON_PACK.planetAliases);
const SIGN_BUILT = buildAliasMapAndPattern(ENGLISH_LEXICON_PACK.signAliases);
const NAKSHATRA_BUILT = buildAliasMapAndPattern(ENGLISH_LEXICON_PACK.nakshatraAliases);
const DIVISIONAL_BUILT = buildAliasMapAndPattern(ENGLISH_LEXICON_PACK.divisionalAliases);
const YOGA_BUILT = buildAliasMapAndPattern(ENGLISH_LEXICON_PACK.yogaAliases);
const CONDITION_BUILT = buildAliasMapAndPattern(ENGLISH_LEXICON_PACK.conditionAliases);

const HOUSE_ALIAS_MAP = new Map<string, number>();
for (let h = 1; h <= 12; h++) {
  HOUSE_ALIAS_MAP.set(String(h), h);
  HOUSE_ALIAS_MAP.set(DICTIONARY_HOUSE_ORDINALS[h - 1], h);
  HOUSE_ALIAS_MAP.set(DICTIONARY_HOUSE_WORDS[h - 1], h);
  HOUSE_ALIAS_MAP.set(`h${h}`, h);
}

const HOUSE_NUM_OR_WORD_ALT = [
  ...DICTIONARY_HOUSE_WORDS,
  ...DICTIONARY_HOUSE_ORDINALS,
  '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1',
].join('|');

const HOUSE_STRICT_ALT = [
  ...DICTIONARY_HOUSE_WORDS,
  ...DICTIONARY_HOUSE_ORDINALS,
  'h12', 'h11', 'h10', 'h9', 'h8', 'h7', 'h6', 'h5', 'h4', 'h3', 'h2', 'h1',
].join('|');

const WESTERN_ASPECT_MAP = new Map<string, 'Conjunction' | 'Opposition' | 'Square' | 'Trine' | 'Sextile'>([
  ['conjunction', 'Conjunction'],
  ['conjunct', 'Conjunction'],
  ['opposition', 'Opposition'],
  ['opposite', 'Opposition'],
  ['opposing', 'Opposition'],
  ['square', 'Square'],
  ['squaring', 'Square'],
  ['trine', 'Trine'],
  ['trining', 'Trine'],
  ['sextile', 'Sextile'],
  ['sextiling', 'Sextile'],
]);

export const PRECOMPILED_PATTERNS = {
  planetPattern: PLANET_BUILT.alternation,
  signPattern: SIGN_BUILT.alternation,
  nakshatraPattern: NAKSHATRA_BUILT.alternation,
  divisionalPattern: DIVISIONAL_BUILT.alternation,
  yogaPattern: YOGA_BUILT.alternation,
  conditionPattern: CONDITION_BUILT.alternation,
  houseStrictPattern: HOUSE_STRICT_ALT,
  houseAnyPattern: HOUSE_NUM_OR_WORD_ALT,

  planetGlobalRe: new RegExp(`\\b(${PLANET_BUILT.alternation})\\b`, 'gi'),
  signGlobalRe: new RegExp(`\\b(${SIGN_BUILT.alternation})\\b`, 'gi'),
  nakshatraGlobalRe: new RegExp(`\\b(${NAKSHATRA_BUILT.alternation})\\b`, 'gi'),
  divisionalGlobalRe: new RegExp(`\\b(${DIVISIONAL_BUILT.alternation})\\b`, 'gi'),
  yogaGlobalRe: new RegExp(`\\b(${YOGA_BUILT.alternation})\\b`, 'gi'),
  conditionGlobalRe: new RegExp(`\\b(${CONDITION_BUILT.alternation})\\b`, 'gi'),
  vedicCueGlobalRe: new RegExp(
    `\\b(${ENGLISH_LEXICON_PACK.vedicCueTerms.map(escapeRegExp).sort((a, b) => b.length - a.length).join('|')})\\b`,
    'gi'
  ),
  westernCueGlobalRe: new RegExp(
    `\\b(${ENGLISH_LEXICON_PACK.westernCueTerms.map(escapeRegExp).sort((a, b) => b.length - a.length).join('|')})\\b`,
    'gi'
  ),

  // Context & Structural Clause Patterns (all compiled once)
  ascendantConditionRe: new RegExp(
    `\\b(?:for|with|in)\\s+(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)\\b|\\b(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)\\s*(?::|\\||-|–|—)`,
    'gi'
  ),
  standaloneAscendantRe: new RegExp(
    `\\b(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)\\b`,
    'gi'
  ),
  divisionalAscendantRe: new RegExp(
    `\\b(?:(${DIVISIONAL_BUILT.alternation})\\s+(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)|(${SIGN_BUILT.alternation})\\s+(${DIVISIONAL_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)|(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)(?:\\s+chart)?\\s+(?:in|of)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation}))\\b`,
    'gi'
  ),

  // Sky Transit, Station, Ingress & Dated Forecast Patterns (must run before natal sign/house extraction)
  transitStationEventRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:goes|turns|is\\s+turning|turning|going|becomes)\\s+(direct|retrograde|vakri|margi)(?:\\s+(?:in|into)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation}))?\\b`,
    'gi'
  ),
  planetIngressTransitRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:enters|entering|transiting|transit\\s+in(?:to)?|moves\\s+into|moving\\s+into)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?:\\s+(20\\d{2}(?:\\s*[-–—]\\s*20\\d{2})?))?\\b`,
    'gi'
  ),
  transitPlanetInSignYearRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|entering|enters|transiting|transit\\s+in(?:to)?)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})\\s+(20\\d{2}(?:\\s*(?:-|–|—|to)\\s*20\\d{2})?)\\b`,
    'gi'
  ),
  datedTransitOrForecastRe: new RegExp(
    `\\b(?:(${PLANET_BUILT.alternation})\\s+transit(?:\\s+(?:in|into)\\s+(${SIGN_BUILT.alternation}))?\\s*(20\\d{2}(?:\\s*(?:-|–|—|to)\\s*20\\d{2})?|(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\\s+20\\d{2}))\\b|\\b(20\\d{2}(?:\\s*(?:-|–|—|to)\\s*20\\d{2})?)\\s+(?:(${PLANET_BUILT.alternation})\\s+)?transits?(?:\\s+(?:predictions?|forecast|update))?\\b|\\b(?:new\\s+year\\s*(?:-|–|—|:)?\\s*)?(20\\d{2}(?:\\s*(?:-|–|—|to)\\s*20\\d{2})?)\\s+(?:astrology\\s+|vedic\\s+|yearly\\s+|annual\\s+)?(?:predictions?|forecasts?|outlook)\\b|\\b(?:yearly|annual)\\s+(?:predictions?|forecasts?)\\s+(?:for\\s+)?(?:all\\s+(?:12\\s+)?(?:zodiac\\s+)?signs?|20\\d{2})\\b|\\b(?:predictions?|forecasts?)\\s+for\\s+all\\s+(?:12\\s+)?(?:zodiac\\s+)?signs?\\b`,
    'gi'
  ),

  // Multi-subject comprehensive survey patterns (must mask BEFORE single-house or single-lord rules)
  houseLordInMultiHousesRe: new RegExp(
    `\\b(?:(?:ascendant|lagna|chart)\\s+(?:lord|ruler)|lagnesh|(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler)|lord\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?)\\s+(?:in|placed\\s+in|through|across|for)\\s+(?:(?:all|different|various)\\s+(?:the\\s+)?(?:12|twelve)(?:\\s+(?:different|various))?|(?:12|twelve)(?:\\s+(?:different|various))?|all|different|various)\\s+(?:houses?|bhavas?)\\b`,
    'gi'
  ),
  planetAll12HousesRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|through|across|for)\\s+(?:all\\s+|different\\s+|various\\s+|each\\s+(?:of\\s+)?)?(?:the\\s+)?(?:12|twelve)(?:\\s+(?:different|various))?\\s+(?:houses?|bhavas?)\\b|\\b(${PLANET_BUILT.alternation})\\s+(?:in|through|across)\\s+(?:all|different|various)\\s+(?:houses?|bhavas?)\\b|\\b(?:all|different|various)\\s+(?:12|twelve)\\s+(?:houses?|bhavas?)\\s+(?:for|of|with)\\s+(${PLANET_BUILT.alternation})\\b`,
    'gi'
  ),
  allPlanetsInHouseRe: new RegExp(
    `\\b(?:all|every|nine|9)\\s+planets?\\s+(?:in|occupying|placed\\s+in)\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house|bhava)\\b`,
    'gi'
  ),
  allNakshatrasSurveyRe: new RegExp(
    `\\b(?:(?:(${PLANET_BUILT.alternation})|(?:ascendant|lagna|chart)\\s+(?:lord|ruler)|lagnesh|(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler))\\s+)?(?:in|through|across|for)\\s+(?:the\\s+)?(?:all|different|various|27)(?:\\s+(?:different|various))?\\s+nakshatras?\\b|\\b(?:all|27|different)\\s+nakshatras?\\b`,
    'gi'
  ),
  allAscendantsOrSignsSurveyRe:
    /\b(?:for\s+|across\s+|of\s+|in\s+)?(?:all|12|twelve|different|various)\s+(?:the\s+)?(?:12\s+)?(?:different\s+)?(ascendants|lagnas|rising\s+signs|zodiac\s+signs|signs|rashis)\b/gi,
  planetMultiHousesRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|ruling)\\s+(?:the\\s+)?(?:houses?\\s+)?((?:(?:${HOUSE_NUM_OR_WORD_ALT})(?:\\s*,\\s*(?:and\\s+|&\\s*)?|\\s+(?:and|&|or|\\/)\\s+|\\s*&\\s*)){1,11}(?:${HOUSE_NUM_OR_WORD_ALT}))\\s*(?:houses?|bhavas?)\\b`,
    'gi'
  ),

  // Aspect / Drishti patterns (matched and stripped before planet_house!)
  vedicAspectToHouseRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:is\\s+)?(?:aspects?|aspecting|casts?\\s+(?:an?\\s+)?(?:\\d+(?:st|nd|rd|th)\\s+)?aspect\\s+(?:on|to|upon)|drishti\\s+(?:on|to|upon))\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house|bhava)?\\b`,
    'gi'
  ),
  vedicOrdinalAspectOfPlanetRe: new RegExp(
    `\\b(?:(?:${HOUSE_STRICT_ALT})|special|full)\\s+(?:aspect|drishti)\\s+of\\s+(${PLANET_BUILT.alternation})(?:\\s+(?:on|to|upon|in)\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house|bhava))?\\b`,
    'gi'
  ),
  vedicAspectToPlanetRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:(?:\\d+(?:st|nd|rd|th)|special|full)\\s+)?(?:aspects?|aspecting|drishti\\s+(?:on|to|upon))\\s+(${PLANET_BUILT.alternation})\\b`,
    'gi'
  ),
  westernAspectBetweenPlanetsRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})(?:\\s+in\\s+(?:the\\s+)?(${HOUSE_STRICT_ALT})(?:\\s+house)?)?\\s+(conjunct|conjunction|square|squaring|trine|trining|opposite|opposition|sextile|sextiling)\\s+(?:to\\s+|with\\s+)?(${PLANET_BUILT.alternation})\\b`,
    'gi'
  ),

  // House Lordship patterns (matched and stripped before planet_house & sign_house!)
  ascendantLordInHouseRe: new RegExp(
    `\\b(?:ascendant\\s+lord|lagna\\s+lord|lagnesh|chart\\s+ruler)\\s+(?:in|placed\\s+in|sitting\\s+in|goes\\s+to|in\\s+the)\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house|bhava)?\\b`,
    'gi'
  ),
  houseLordInHouseRe: new RegExp(
    `\\b(?:(?:${PLANET_BUILT.alternation})\\s+as\\s+)?(?:the\\s+)?(?:(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler)|lord\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?)\\s+(?:in|placed\\s+in|sitting\\s+in|goes\\s+to)\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house|bhava)?\\b`,
    'gi'
  ),

  // Conjunctions (with optional 3rd planet & attached house/sign/divisional context)
  planetConjunctionWithContextRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s*(?:\\+|and|&|with|conjunct|conjunction|,)?\\s*(${PLANET_BUILT.alternation})(?:\\s*(?:\\+|and|&|with|,)\\s*(${PLANET_BUILT.alternation}))?(?:\\s+(?:conjunction|yuti|together))?(?:\\s+in\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava)))?(?:\\s+in\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising)))?(?:\\s+(?:in|of)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)?\\b`,
    'gi'
  ),
  planetConjunctionRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s*(?:\\+|and|&|with|conjunct|conjunction)\\s*(${PLANET_BUILT.alternation})(?:\\s+(?:conjunction|yuti|together))?\\b`,
    'gi'
  ),

  // Dasha & Antardasha patterns
  mdAndAdRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:mahadasha|maha\\s+dasha|maha-dasha|md|dasha)\\s*(?:[-–—,/|&]|and|with)?\\s*(${PLANET_BUILT.alternation})\\s+(?:antardasha|antar\\s+dasha|antar-dasha|ad|bhukti)\\b`,
    'gi'
  ),
  adInMdRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:antardasha|antar\\s+dasha|antar-dasha|ad|bhukti)\\s+(?:in|of|under|during)\\s+(${PLANET_BUILT.alternation})\\s+(?:mahadasha|maha\\s+dasha|maha-dasha|md|dasha)\\b`,
    'gi'
  ),
  standaloneMdRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:mahadasha|maha\\s+dasha|maha-dasha|md)\\b`,
    'gi'
  ),
  standaloneAdRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:antardasha|antar\\s+dasha|antar-dasha|ad|bhukti)\\b`,
    'gi'
  ),
  standaloneDashaRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+dasha\\b`,
    'gi'
  ),

  // Ascendant in Nakshatra (must run before generic standalone nakshatra/ascendant rules)
  ascendantInNakshatraRe: new RegExp(
    `(?:\\b(${SIGN_BUILT.alternation})\\s+)?\\b(?:ascendant|lagna|rising(?:\\s+sign)?)\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(${NAKSHATRA_BUILT.alternation})(?:\\s+(?:nakshatra|star))?(?:\\s+(?:pada\\s*([1-4])|([1-4])(?:st|nd|rd|th)\\s+pada|quarter\\s*([1-4])))?\\b|\\b(${NAKSHATRA_BUILT.alternation})(?:\\s+(?:nakshatra|star))?\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)(?:\\s+(?:pada\\s*([1-4])|([1-4])(?:st|nd|rd|th)\\s+pada|quarter\\s*([1-4])))?\\b`,
    'gi'
  ),
  // Nakshatra + Pada + Planet-in-Nakshatra
  planetInNakshatraRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in)\\s+(?:the\\s+)?(${NAKSHATRA_BUILT.alternation})(?:\\s+(?:nakshatra|star))?(?:\\s+(?:pada\\s*([1-4])|([1-4])(?:st|nd|rd|th)\\s+pada|quarter\\s*([1-4])))?\\b`,
    'gi'
  ),
  nakshatraPlanetRe: new RegExp(
    `\\b(${NAKSHATRA_BUILT.alternation})\\s+(?:(?:nakshatra|star)\\s+)?(?:pada\\s*([1-4])|([1-4])(?:st|nd|rd|th)\\s+pada|quarter\\s*([1-4]))\\s+(?:for\\s+|of\\s+|with\\s+)?(${PLANET_BUILT.alternation})\\b|\\b(${NAKSHATRA_BUILT.alternation})\\s+(?:nakshatra|star)\\s+(?:for\\s+|of\\s+|with\\s+)?(${PLANET_BUILT.alternation})\\b`,
    'gi'
  ),
  nakshatraPadaRe: new RegExp(
    `\\b(${NAKSHATRA_BUILT.alternation})\\s+(?:(?:nakshatra|star)\\s+)?(?:pada\\s*([1-4])|([1-4])(?:st|nd|rd|th)\\s+pada|quarter\\s*([1-4]))\\b`,
    'gi'
  ),
  nakshatraWithSuffixRe: new RegExp(
    `\\b(${NAKSHATRA_BUILT.alternation})\\s+(?:nakshatra|star)\\b`,
    'gi'
  ),

  // Planetary conditions with planet
  conditionWithPlanetRe: new RegExp(
    `\\b(${CONDITION_BUILT.alternation})\\s+(${PLANET_BUILT.alternation})\\b|\\b(${PLANET_BUILT.alternation})\\s+(?:in\\s+)?(${CONDITION_BUILT.alternation})\\b`,
    'gi'
  ),

  // Functional roles (with optional planet, e.g. "Yogakaraka Mars", "Badhaka Venus", "Maraka Saturn")
  functionalRoleWithPlanetRe: new RegExp(
    `\\b(yogakaraka|maraka|badhaka|badhak|functional\\s+benefic|functional\\s+malefic)\\s+(${PLANET_BUILT.alternation})\\b|\\b(${PLANET_BUILT.alternation})\\s+(?:as\\s+)?(yogakaraka|maraka|badhaka|badhak|functional\\s+benefic|functional\\s+malefic)\\b`,
    'gi'
  ),

  // Cross-varga lordship (e.g. "D1 10th lord in 6th house of D10", "10th lord in 6th of D10")
  crossVargaLordRe: new RegExp(
    `\\b(?:(?:d1|rashi|lagna)\\s+)?(?:(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler)|lord\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?)\\s+(?:in|placed\\s+in|goes\\s+to)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))(?:\\s+(?:in|of)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)\\b`,
    'gi'
  ),

  // Varga house lord in D1 Nakshatra (e.g. "D9 7th lord in Rohini nakshatra")
  vargaLordD1NakshatraRe: new RegExp(
    `\\b(${DIVISIONAL_BUILT.alternation})\\s+(?:(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler)|lord\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?)\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(${NAKSHATRA_BUILT.alternation})(?:\\s+(?:nakshatra|star))?(?:\\s+(?:pada\\s*([1-4])|([1-4])(?:st|nd|rd|th)\\s+pada|quarter\\s*([1-4])))?\\b`,
    'gi'
  ),

  // Jaimini Karaka in Varga / Karakamsha Sign (e.g. "Atmakaraka in Pisces D9", "Karakamsha in Pisces", "Amatyakaraka in 10th house of D10")
  karakaInVargaRe: new RegExp(
    `\\b(karakamsha|karakamsa)\\s+(?:in|sign\\s+of)\\s+(${SIGN_BUILT.alternation})\\b|\\b(atmakaraka|amatyakaraka|bhratrukaraka|matrikaraka|putrakaraka|gnatikaraka|darakaraka|ak|amk|bk|mk|pk|gk|dk)\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?(?:\\s+(?:of|in)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)?|(${SIGN_BUILT.alternation})(?:\\s+(?:in|of)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)?)\\b`,
    'gi'
  ),

  // Divisional placement explicit phrase: e.g. "Mars in 9th House in D9" / "Mars in 9th House Navamsa"
  divisionalPlanetHouseRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT}))(?:\\s*(?:house|bhava))?(?:\\s+(?:of|in))?\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?\\b`,
    'gi'
  ),

  // Compound Planet + House + Sign (or Sign + House) BEFORE single planet_house / planet_sign!
  planetHouseAndSignRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in|occupying)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\s+(?:in|of)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b|\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in|occupying)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\s+(?:in|inside|occupying)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b`,
    'gi'
  ),

  // Standard placements: Planet in House, Planet in Sign, Sign in House
  planetInHouseRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in|occupying)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b`,
    'gi'
  ),
  signInHouseRe: new RegExp(
    `\\b(${SIGN_BUILT.alternation})\\s+(?:in|on|occupying)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})\\s+(?:house|bhava|cusp)|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava|cusp))\\b`,
    'gi'
  ),
  planetInSignRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b`,
    'gi'
  ),

  // Western Sun / Moon / Rising foundation patterns
  westernSignRoleRe: new RegExp(
    `\\b(${SIGN_BUILT.alternation})\\s+(sun\\s+sign|moon\\s+sign|rising(?:\\s+sign)?)\\b|\\b(sun\\s+sign|moon\\s+sign|rising\\s+sign)\\s+(?:in\\s+)?(${SIGN_BUILT.alternation})\\b`,
    'gi'
  ),

  // Explicit OR alternatives (e.g. "Jupiter in 5th or 9th House", "Saturn in Capricorn or Aquarius", "Aries or Scorpio Ascendant")
  planetOrHousesRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:or|\\/)\\s*(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:houses?|bhavas?)?\\b`,
    'gi'
  ),
  planetOrSignsRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in)\\s+(${SIGN_BUILT.alternation})\\s*(?:or|\\/)\\s*(${SIGN_BUILT.alternation})\\b`,
    'gi'
  ),
  ascendantOrSignsRe: new RegExp(
    `\\b(${SIGN_BUILT.alternation})\\s*(?:or|\\/)\\s*(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)\\b`,
    'gi'
  ),

  // Standalone House mention
  standaloneHouseRe: new RegExp(
    `\\b(?:the\\s+)?(${HOUSE_STRICT_ALT})\\s+(?:house|bhava)\\b|\\b(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})\\b`,
    'gi'
  ),
};

export function normalizeAstroText(input: string): string {
  return String(input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyAstroEntity(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function houseNumberToOrdinal(house: number): string {
  if (house >= 1 && house <= 12) {
    return DICTIONARY_HOUSE_ORDINALS[house - 1];
  }
  return `${house}th`;
}

export function resolvePlanetAlias(token: string): string | null {
  return PLANET_BUILT.aliasToCanonical.get(token.trim().toLowerCase()) || null;
}

export function resolveSignAlias(token: string): string | null {
  return SIGN_BUILT.aliasToCanonical.get(token.trim().toLowerCase()) || null;
}

export function resolveNakshatraAlias(token: string): string | null {
  return NAKSHATRA_BUILT.aliasToCanonical.get(token.trim().toLowerCase()) || null;
}

export function resolveDivisionalAlias(token: string): string | null {
  return DIVISIONAL_BUILT.aliasToCanonical.get(token.trim().toLowerCase()) || null;
}

export function resolveYogaAlias(token: string): string | null {
  return YOGA_BUILT.aliasToCanonical.get(token.trim().toLowerCase()) || null;
}

export function resolveConditionAlias(token: string): string | null {
  return CONDITION_BUILT.aliasToCanonical.get(token.trim().toLowerCase()) || null;
}

export function resolveHouseToken(token: string): number | null {
  const clean = token.trim().toLowerCase();
  return HOUSE_ALIAS_MAP.get(clean) ?? null;
}

export function resolveWesternAspectToken(
  token: string
): 'Conjunction' | 'Opposition' | 'Square' | 'Trine' | 'Sextile' | null {
  return WESTERN_ASPECT_MAP.get(token.trim().toLowerCase()) ?? null;
}

/**
 * Splits titles or cleaned descriptions into structural clauses without breaking
 * enumerated house/planet lists such as "6th, 8th & 12th Houses".
 */
export function splitAstroClauses(text: string): string[] {
  const normalized = normalizeAstroText(text);
  if (!normalized) return [];
  return normalized
    .split(/\s*(?:\||•|\n|;|\s-\s|\. )\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}
