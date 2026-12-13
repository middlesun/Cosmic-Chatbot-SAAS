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
    `\\b(?:for|with|in)\\s+(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)\\b|\\b(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)\\s*(?::|\\||-|–|—)|\\(\\s*(${SIGN_BUILT.alternation})\\s+(?:ascendant|lagna|rising(?:\\s+sign)?)\\s*\\)`,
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
    `\\b(?:(?:ascendant|lagna|chart)\\s+(?:lords?|rulers?)|lagnesh|house\\s+(?:lords?|rulers?)|(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lords?|rulers?)|lords?\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?)(?:\\s+and\\s+their\\s+[a-z\\s]{1,28})?\\s+(?:in|placed\\s+in|through|across|for)\\s+(?:(?:all|different|various)\\s+(?:the\\s+)?(?:12|twelve)(?:\\s+(?:different|various))?(?:\\s+(?:houses?|bhavas?))?|(?:(?:12|twelve)(?:\\s+(?:different|various))?|all|different|various)\\s+(?:houses?|bhavas?))\\b`,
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

  // Conjunctions (supports 3+ planets with optional separators & preposition-optional house context)
  planetConjunctionWithContextRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s*(?:\\+|and|&|with|conjunct|conjunction|,|-)?\\s*(${PLANET_BUILT.alternation})(?:\\s*(?:\\+|and|&|with|conjunct|conjunction|,|-)?\\s*(${PLANET_BUILT.alternation}))?(?:\\s+(?:conjunction|yuti|together|stellium))?(?:\\s+(?:(?:in|inside|occupying|of|at)\\s+)?(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava)))?(?:\\s+(?:in|inside|occupying|of)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising)))?(?:\\s+(?:(?:in|of)\\s+)?(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)?\\b`,
    'gi'
  ),
  planetConjunctionRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s*(?:\\+|and|&|with|conjunct|conjunction)\\s*(${PLANET_BUILT.alternation})(?:\\s+(?:conjunction|yuti|together|stellium))?\\b`,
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

  // Cross-varga lordship (e.g. "D1 10th lord in 6th house of D10", "10th lord in 6th of D10", "D1 Lagna Lord in 7th of D9")
  crossVargaLordRe: new RegExp(
    `\\b(?:(?:d1|rashi|lagna(?:\\s+chart)?)\\s+(?:(?:ascendant|lagna|chart)\\s+(?:lord|ruler)|lagnesh)|(?:(?:d1|rashi|lagna)\\s+)?(?:(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler)|lord\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?))\\s+(?:in|placed\\s+in|goes\\s+to|sitting\\s+in)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))(?:\\s+(?:in|of)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)\\b`,
    'gi'
  ),

  // Varga house lord in D1 Nakshatra (e.g. "D9 7th lord in Rohini nakshatra")
  vargaLordD1NakshatraRe: new RegExp(
    `\\b(${DIVISIONAL_BUILT.alternation})\\s+(?:(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler)|lord\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?)\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(${NAKSHATRA_BUILT.alternation})(?:\\s+(?:nakshatra|star))?(?:\\s+(?:pada\\s*([1-4])|([1-4])(?:st|nd|rd|th)\\s+pada|quarter\\s*([1-4])))?\\b`,
    'gi'
  ),

  // Jaimini Karaka in Varga / Karakamsha Sign (e.g. "Atmakaraka in Pisces D9", "Karakamsha in Pisces", "Amatyakaraka in 10th house of D10")
  karakaInVargaRe: new RegExp(
    `\\b(karakamsha|karakamsa)\\s+(?:in|sign\\s+of)\\s+(${SIGN_BUILT.alternation})\\b|\\b(atmakaraka|atmakarka|amatyakaraka|amatyakarka|bhratrukaraka|bhratrukarka|matrikaraka|matrikarka|putrakaraka|putrakarka|gnatikaraka|gnatikarka|darakaraka|darakarka|ak|amk|bk|mk|pk|gk|dk)\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?(?:\\s+(?:of|in)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)?|(${SIGN_BUILT.alternation})(?:\\s+(?:in|of)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)?)\\b`,
    'gi'
  ),

  // Divisional placement explicit phrase: e.g. "Mars in 9th House in D9" / "Mars in 9th House Navamsa"
  divisionalPlanetHouseRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT}))(?:\\s*(?:house|bhava))?(?:\\s+(?:of|in))?\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?\\b`,
    'gi'
  ),

  // Compound Planet + House + Sign (or Sign + House) BEFORE single planet_house / planet_sign!
  planetHouseAndSignRe: new RegExp(
    `\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in|occupying)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))(?:\\s*,\\s*|\\s+(?:in|of|inside)\\s+)(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b|\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in|occupying)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))(?:\\s*,\\s*|\\s+(?:in|inside|occupying)\\s+)(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b|\\b(${PLANET_BUILT.alternation})\\s+(?:in|placed\\s+in|sitting\\s+in|occupying)\\s+(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\s+(?:(${HOUSE_STRICT_ALT})\\s+(?:house|bhava)|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b`,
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
    .replace(/[\u2013\u2014]/g, '-')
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

// ---------------------------------------------------------------------------
// Phase 1 Strict Non-Transit / Survey / Karaka / Condition Purity Helpers
// ---------------------------------------------------------------------------

export const CALENDAR_YEAR_2018_2030_RE = /\b(?:201[89]|202\d|2030)\b/;

export const EXPLICIT_TRANSIT_OR_GOCHAR_RE = /\b(?:transits?|transiting|gochar)\b/i;

const UNAMBIGUOUS_FULL_MONTH_RE =
  /\b(?:january|february|april|june|july|august|september|october|november|december)\b/i;

const STANDALONE_ABBREV_MONTH_RE =
  /\b(?:jan|feb|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.?(?=\b|\s|$|[)\],])/i;

const CONTEXTUAL_MONTH_DATE_PATTERNS: readonly RegExp[] = [
  // Month + Day ("May 13", "March 5th", "May 13-June 25")
  /\b(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s+\d{1,2}(?:st|nd|rd|th)?\b/i,
  // Day + Month ("13 May", "2nd June")
  /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i,
  // Month + Year ("May 2025", "Mar 2026")
  /\b(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s+(?:201[89]|202\d|2030)\b/i,
  // Month-to-Month range ("May-June", "May to June", "Jan-Dec")
  /\b(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s*(?:-|\/|to)\s*(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i,
  // Preposition + Month ("in May", "during March", "from May", "until June")
  /\b(?:in|during|from|through|thru|until|till)\s+(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i,
  // Parenthesized / bracketed month ("(May 13 - June 25)", "(May)")
  /(?:\(|\[)\s*(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\.?\b/i,
  // Month + Forecast/Transit noun ("May transit", "March retrograde", "May horoscope") without catching modal "Saturn may direct/retrograde"
  /\b(?:jan|feb|mar|march|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s+(?:transits?|horoscope|forecast|predictions?|retrograde|direct|update|eclipse|full\s+moon|new\s+moon)\b|(?<!\b(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu|planets?|houses?|lords?|it|you|we|they|he|she|this|that|which|who|also)\s+)\bmay\s+(?:transits?|horoscope|forecast|predictions?|retrograde|eclipse|full\s+moon|new\s+moon)\b/i,
];

export function hasCalendarYear2018To2030(title: string): boolean {
  return CALENDAR_YEAR_2018_2030_RE.test(String(title || ''));
}

export function hasMonthOrDateForecastSignal(title: string): boolean {
  const normalized = normalizeAstroText(title);
  if (!normalized) return false;
  if (UNAMBIGUOUS_FULL_MONTH_RE.test(normalized)) return true;
  if (STANDALONE_ABBREV_MONTH_RE.test(normalized)) return true;
  return CONTEXTUAL_MONTH_DATE_PATTERNS.some((re) => re.test(normalized));
}

export function hasExplicitTransitOrGocharWording(title: string): boolean {
  return EXPLICIT_TRANSIT_OR_GOCHAR_RE.test(normalizeAstroText(title));
}

export function hasNonTransitForbiddenDateOrTransitTitle(title: string): boolean {
  return (
    hasCalendarYear2018To2030(title) ||
    hasMonthOrDateForecastSignal(title) ||
    hasExplicitTransitOrGocharWording(title)
  );
}

export function extractFirstDateWindowLabel(title: string): string | null {
  const normalized = normalizeAstroText(title);
  if (!normalized) return null;
  const spanParen = normalized.match(/\(([^)]*(?:jan|feb|mar|march|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|20\d{2})[^)]*)\)/i);
  if (spanParen?.[1]) return spanParen[1].trim();
  for (const re of CONTEXTUAL_MONTH_DATE_PATTERNS) {
    const m = normalized.match(re);
    if (m?.[0]) return m[0].trim();
  }
  const fullMonth = normalized.match(UNAMBIGUOUS_FULL_MONTH_RE);
  if (fullMonth?.[0]) return fullMonth[0].trim();
  const abbrevMonth = normalized.match(STANDALONE_ABBREV_MONTH_RE);
  if (abbrevMonth?.[0]) return abbrevMonth[0].trim();
  const yr = normalized.match(CALENDAR_YEAR_2018_2030_RE);
  if (yr?.[0]) return yr[0].trim();
  return null;
}

const COMPREHENSIVE_SURVEY_TITLE_PATTERNS: readonly RegExp[] = [
  // "12 houses", "all 12 houses", "12 different houses", "all twelve houses", "12 signs", etc. (never "12th house")
  /\b(?:all\s+(?:the\s+)?(?:12|twelve)|(?:12|twelve))\s+(?:different\s+|various\s+)?(?:houses?|bhavas?|signs?|rashis?|zodiac\s+signs?|ascendants?|lagnas?|rising\s+signs?)\b/i,
  // Truncated "... in all 12..." / "connections in all 12..."
  /\b(?:in|on|of|for|across|through)\s+all\s+(?:the\s+)?(?:12|twelve)\b/i,
  // "in different houses", "through different houses", "in various signs", etc.
  /\b(?:in|through|across|for|on)\s+(?:all|different|various)\s+(?:the\s+)?(?:houses?|bhavas?|signs?|rashis?|ascendants?|lagnas?|nakshatras?)\b/i,
  // "all nakshatras", "27 nakshatras", "different nakshatras"
  /\b(?:all|27|different|various)\s+nakshatras?\b/i,
  // "of all planets", "for all signs", "energies of All..." (including truncated trailing "of All...")
  /\b(?:of|for|across|among)\s+all\s+(?:the\s+)?(?:(?:9|nine|7|seven|12|twelve)\s+)?(?:planets?|grahas?|signs?|rashis?|houses?|bhavas?|ascendants?|lagnas?)\b/i,
  /\b(?:energies|results|effects|secrets|power)\s+of\s+all(?:\s+(?:the\s+)?(?:planets?|grahas?|signs?|houses?)|\s*\.\.\.|\s*…|\s*$)/i,
  // "all 9 planets in ..."
  /\b(?:all|every|nine|9)\s+planets?\s+(?:in|occupying|placed\s+in)\b/i,
];

export function isComprehensiveMultiSurveyTitle(title: string): boolean {
  const normalized = normalizeAstroText(title);
  if (!normalized) return false;
  return COMPREHENSIVE_SURVEY_TITLE_PATTERNS.some((re) => re.test(normalized));
}

const KARAKA_ANY_WORD_RE =
  /\b(?:atmakaraka|atmakarka|amatyakaraka|amatyakarka|bhratrukaraka|bhratrukarka|matrikaraka|matrikarka|putrakaraka|putrakarka|gnatikaraka|gnatikarka|darakaraka|darakarka|chara\s+karakas?|jaimini\s+karakas?)\b/gi;
const KARAKA_CONCEPT_QUESTION_OR_COMPARE_RE =
  /\b(?:which|what|who|how|why|mistakes?|myths?|compatibility|compare|comparison|difference|versus|vs|understanding|basics?|explained|guide|secrets?|finding|calculate|meaning)\b/i;

export function isConceptualKarakaOverviewTitle(title: string): boolean {
  const normalized = normalizeAstroText(title);
  if (!normalized) return false;
  KARAKA_ANY_WORD_RE.lastIndex = 0;
  const karakaHits = Array.from(normalized.matchAll(KARAKA_ANY_WORD_RE));
  if (karakaHits.length === 0) return false;
  // Never mark if title specifies an explicit planet, sign, house, or divisional placement
  if (extractPlanetKarakaMatches(normalized).length > 0) return false;
  PRECOMPILED_PATTERNS.planetGlobalRe.lastIndex = 0;
  if (PRECOMPILED_PATTERNS.planetGlobalRe.test(normalized)) return false;
  PRECOMPILED_PATTERNS.karakaInVargaRe.lastIndex = 0;
  if (PRECOMPILED_PATTERNS.karakaInVargaRe.test(normalized)) return false;
  PRECOMPILED_PATTERNS.signGlobalRe.lastIndex = 0;
  if (PRECOMPILED_PATTERNS.signGlobalRe.test(normalized)) return false;
  PRECOMPILED_PATTERNS.divisionalGlobalRe.lastIndex = 0;
  if (PRECOMPILED_PATTERNS.divisionalGlobalRe.test(normalized)) return false;

  if (karakaHits.length >= 2) return true;
  if (normalized.trim().endsWith('?')) return true;
  return KARAKA_CONCEPT_QUESTION_OR_COMPARE_RE.test(normalized);
}

export type CanonicalKarakaCode = 'AK' | 'AmK' | 'BK' | 'MK' | 'PK' | 'GK' | 'DK';

export interface ExtractedPlanetKarakaMatch {
  start: number;
  end: number;
  planet: string;
  karakaCode: CanonicalKarakaCode;
  methodTag: string;
  librarySlug: string;
  house?: number;
  sign?: string;
  targetVarga?: string;
}

const KARAKA_WORD_ALT =
  'atmakaraka|atmakarka|amatyakaraka|amatyakarka|bhratrukaraka|bhratrukarka|matrikaraka|matrikarka|putrakaraka|putrakarka|gnatikaraka|gnatikarka|darakaraka|darakarka|ak|amk|bk|mk|pk|gk|dk';

function canonicalizeKarakaWord(raw: string): {
  code: CanonicalKarakaCode;
  methodTag: string;
  librarySlug: string;
} | null {
  const k = raw.trim().toLowerCase();
  if (k === 'atmakaraka' || k === 'atmakarka' || k === 'ak') {
    return { code: 'AK', methodTag: 'atmakaraka', librarySlug: 'vedic-jaimini-atmakaraka' };
  }
  if (k === 'amatyakaraka' || k === 'amatyakarka' || k === 'amk') {
    return { code: 'AmK', methodTag: 'amatyakaraka', librarySlug: 'vedic-jaimini-amatyakaraka' };
  }
  if (k === 'bhratrukaraka' || k === 'bhratrukarka' || k === 'bk') {
    return { code: 'BK', methodTag: 'chara_karakas', librarySlug: 'vedic-jaimini-karakas' };
  }
  if (k === 'matrikaraka' || k === 'matrikarka' || k === 'mk') {
    return { code: 'MK', methodTag: 'chara_karakas', librarySlug: 'vedic-jaimini-karakas' };
  }
  if (k === 'putrakaraka' || k === 'putrakarka' || k === 'pk') {
    return { code: 'PK', methodTag: 'chara_karakas', librarySlug: 'vedic-jaimini-karakas' };
  }
  if (k === 'gnatikaraka' || k === 'gnatikarka' || k === 'gk') {
    return { code: 'GK', methodTag: 'chara_karakas', librarySlug: 'vedic-jaimini-karakas' };
  }
  if (k === 'darakaraka' || k === 'darakarka' || k === 'dk') {
    return { code: 'DK', methodTag: 'darakaraka', librarySlug: 'vedic-jaimini-darakaraka' };
  }
  return null;
}

const LOCATION_BEFORE_KARAKA_PART =
  `(?:in|placed\\s+in|sitting\\s+in)?\\s*(?:the\\s+)?(?:ascendant|lagna|(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava)|(?:sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising)))`;

const LOCATION_AFTER_KARAKA_PART =
  `(?:in|placed\\s+in|sitting\\s+in)\\s+(?:the\\s+)?(?:(?:(ascendant|lagna)|(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava)|(?:sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising)))(?:\\s+(?:of|in)\\s+(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)?|(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?)`;

const PLANET_THEN_KARAKA_RE = new RegExp(
  `\\b(${PLANET_BUILT.alternation})(?:\\s+${LOCATION_BEFORE_KARAKA_PART})?(?:\\s+(?:as(?:\\s+(?:the|your|a|an))?|is(?:\\s+(?:the|your|a|an))?|becomes))?\\s+(${KARAKA_WORD_ALT})(?:\\s+${LOCATION_AFTER_KARAKA_PART})?\\b`,
  'gi'
);

const KARAKA_THEN_PLANET_RE = new RegExp(
  `\\b(${KARAKA_WORD_ALT})\\s+(?:(?:planet|is|as)(?:\\s+(?:the|your))?\\s+)?(${PLANET_BUILT.alternation})(?:\\s+${LOCATION_AFTER_KARAKA_PART})?\\b`,
  'gi'
);

export function extractPlanetKarakaMatches(
  text: string,
  options?: { preserveSpacing?: boolean }
): ExtractedPlanetKarakaMatch[] {
  const normalized = options?.preserveSpacing ? String(text || '') : normalizeAstroText(text);
  if (!normalized) return [];
  const out: ExtractedPlanetKarakaMatch[] = [];
  const occupied: Array<[number, number]> = [];

  const overlaps = (start: number, end: number) =>
    occupied.some(([s, e]) => start < e && end > s);

  const parseLocationFromFragment = (
    rawHouseOrSign: { asc?: boolean; houseTok?: string; signTok?: string; vargaTok?: string }
  ): { house?: number; sign?: string; targetVarga?: string } => {
    const house = rawHouseOrSign.asc
      ? 1
      : rawHouseOrSign.houseTok
      ? resolveHouseToken(rawHouseOrSign.houseTok) ?? undefined
      : undefined;
    const sign = rawHouseOrSign.signTok
      ? resolveSignAlias(rawHouseOrSign.signTok) ?? undefined
      : undefined;
    const targetVarga = rawHouseOrSign.vargaTok
      ? resolveDivisionalAlias(rawHouseOrSign.vargaTok) ?? undefined
      : undefined;
    return {
      ...(house ? { house } : {}),
      ...(sign ? { sign } : {}),
      ...(targetVarga ? { targetVarga } : {}),
    };
  };

  PLANET_THEN_KARAKA_RE.lastIndex = 0;
  for (const m of normalized.matchAll(PLANET_THEN_KARAKA_RE)) {
    const full = m[0] || '';
    const start = m.index ?? 0;
    const end = start + full.length;
    const planet = resolvePlanetAlias(m[1] || '');
    const karakaInfo = canonicalizeKarakaWord(m[6] || '');
    if (!planet || !karakaInfo) continue;

    // Group breakdown for PLANET_THEN_KARAKA_RE:
    // m[1]=planet, m[2]=pre-house-strict, m[3]=pre-house-N, m[4]=pre-N-house, m[5]=pre-sign
    // m[6]=karaka, m[7]=post-asc/lagna, m[8]=post-house-strict, m[9]=post-house-N, m[10]=post-N-house, m[11]=post-sign, m[12]=post-varga
    const preAsc = !m[2] && !m[3] && !m[4] && !m[5] && /\b(?:ascendant|lagna)\b/i.test(full.slice(0, full.toLowerCase().indexOf((m[6] || '').toLowerCase())));
    const preLoc = parseLocationFromFragment({
      asc: preAsc,
      houseTok: m[2] || m[3] || m[4],
      signTok: m[5],
    });
    const postLoc = parseLocationFromFragment({
      asc: Boolean(m[7]),
      houseTok: m[8] || m[9] || m[10],
      signTok: m[11],
      vargaTok: m[12],
    });

    const house = postLoc.house ?? preLoc.house;
    const sign = postLoc.sign ?? preLoc.sign;
    const targetVarga = postLoc.targetVarga;

    occupied.push([start, end]);
    out.push({
      start,
      end,
      planet,
      karakaCode: karakaInfo.code,
      methodTag: karakaInfo.methodTag,
      librarySlug: karakaInfo.librarySlug,
      ...(house ? { house } : {}),
      ...(sign ? { sign } : {}),
      ...(targetVarga ? { targetVarga } : {}),
    });
  }

  KARAKA_THEN_PLANET_RE.lastIndex = 0;
  for (const m of normalized.matchAll(KARAKA_THEN_PLANET_RE)) {
    const full = m[0] || '';
    const start = m.index ?? 0;
    const end = start + full.length;
    if (overlaps(start, end)) continue;
    const karakaInfo = canonicalizeKarakaWord(m[1] || '');
    const planet = resolvePlanetAlias(m[2] || '');
    if (!planet || !karakaInfo) continue;

    // m[3]=post-asc, m[4]=post-house-strict, m[5]=post-house-N, m[6]=post-N-house, m[7]=post-sign, m[8]=post-varga, m[9]=post-standalone-varga
    const loc = parseLocationFromFragment({
      asc: Boolean(m[3]),
      houseTok: m[4] || m[5] || m[6],
      signTok: m[7],
      vargaTok: m[8] || m[9],
    });

    occupied.push([start, end]);
    out.push({
      start,
      end,
      planet,
      karakaCode: karakaInfo.code,
      methodTag: karakaInfo.methodTag,
      librarySlug: karakaInfo.librarySlug,
      ...loc,
    });
  }

  return out.sort((a, b) => a.start - b.start);
}

export interface ExtractedPlanetConditionMatch {
  start: number;
  end: number;
  maskStart: number;
  maskEnd: number;
  planet: string;
  conditionKey: string;
}

const PLANET_TO_EXTENDED_COND_RE = new RegExp(
  `\\b(${PLANET_BUILT.alternation})(?:'s)?(?:(?:\\s+|\\s*,\\s*)[a-z]+){0,4}(?:\\s+|\\s*,\\s*)(${CONDITION_BUILT.alternation})\\b`,
  'gi'
);
const COND_TO_EXTENDED_PLANET_RE = new RegExp(
  `\\b(${CONDITION_BUILT.alternation})\\s+(?:(?:of|for|in|results?\\s+of|effects?\\s+of|planet)\\s+){1,3}(${PLANET_BUILT.alternation})\\b`,
  'gi'
);
const GAP_DISALLOWED_JOIN_RE = /[;|?!():]|\b(?:vs|versus|and|or|not|never|neither|nor|without)\b/i;
const TRAILING_COND_COPULA_RE = /\b(?:is|are|was|were|becomes?|turns?|in)\s+$/i;

export function extractExtendedPlanetConditionMatches(
  text: string,
  options?: { preserveSpacing?: boolean }
): ExtractedPlanetConditionMatch[] {
  const normalized = options?.preserveSpacing ? String(text || '') : normalizeAstroText(text);
  if (!normalized) return [];
  const results: ExtractedPlanetConditionMatch[] = [];
  const occupied: Array<[number, number]> = [];
  const overlaps = (start: number, end: number) =>
    occupied.some(([s, e]) => start < e && end > s);

  PLANET_TO_EXTENDED_COND_RE.lastIndex = 0;
  for (const m of normalized.matchAll(PLANET_TO_EXTENDED_COND_RE)) {
    const full = m[0] || '';
    const start = m.index ?? 0;
    const end = start + full.length;
    const planetRaw = m[1] || '';
    const condRaw = m[2] || '';
    const planet = resolvePlanetAlias(planetRaw);
    const conditionKey = resolveConditionAlias(condRaw);
    if (!planet || !conditionKey) continue;

    const gapStart = planetRaw.length;
    const gapEnd = full.length - condRaw.length;
    const gap = full.slice(gapStart, gapEnd);
    if (GAP_DISALLOWED_JOIN_RE.test(gap)) continue;
    PRECOMPILED_PATTERNS.planetGlobalRe.lastIndex = 0;
    if (PRECOMPILED_PATTERNS.planetGlobalRe.test(gap)) continue;

    const copulaM = gap.match(TRAILING_COND_COPULA_RE);
    const maskStart = copulaM
      ? start + gapEnd - copulaM[0].length
      : start + gapEnd;

    occupied.push([start, end]);
    results.push({ start, end, maskStart, maskEnd: end, planet, conditionKey });
  }

  COND_TO_EXTENDED_PLANET_RE.lastIndex = 0;
  for (const m of normalized.matchAll(COND_TO_EXTENDED_PLANET_RE)) {
    const full = m[0] || '';
    const start = m.index ?? 0;
    const end = start + full.length;
    if (overlaps(start, end)) continue;
    const condRaw = m[1] || '';
    const planetRaw = m[2] || '';
    const planet = resolvePlanetAlias(planetRaw);
    const conditionKey = resolveConditionAlias(condRaw);
    if (!planet || !conditionKey) continue;

    const maskEnd = Math.max(start + condRaw.length, end - planetRaw.length);
    occupied.push([start, end]);
    results.push({ start, end, maskStart: start, maskEnd, planet, conditionKey });
  }

  return results.sort((a, b) => a.start - b.start);
}

export function extractTitlePlanetConditionClauses(
  title: string
): Array<{ kind: 'condition'; divisionalChart: string; planet: string; condition: string }> {
  const normalized = normalizeAstroText(title);
  if (!normalized) return [];
  const out: Array<{ kind: 'condition'; divisionalChart: string; planet: string; condition: string }> = [];
  const seen = new Set<string>();

  const pushClause = (planet: string | null, conditionKey: string | null) => {
    if (!planet || !conditionKey) return;
    const key = `${planet.toLowerCase()}|${conditionKey.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      kind: 'condition',
      divisionalChart: 'D1',
      planet,
      condition: conditionKey,
    });
  };

  PRECOMPILED_PATTERNS.conditionWithPlanetRe.lastIndex = 0;
  for (const m of normalized.matchAll(PRECOMPILED_PATTERNS.conditionWithPlanetRe)) {
    pushClause(resolvePlanetAlias(m[2] || m[3] || ''), resolveConditionAlias(m[1] || m[4] || ''));
  }
  for (const m of extractExtendedPlanetConditionMatches(normalized)) {
    pushClause(m.planet, m.conditionKey);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Phase 1 Multi-Condition Compound Extractors (Conjunction, Lordship, Aspect)
// ---------------------------------------------------------------------------

export interface ExtractedPlanetConjunctionMatch {
  start: number;
  end: number;
  planets: string[];
  house?: number;
  sign?: string;
  divisionalChart?: string;
  nakshatra?: string;
}

const CONJ_CUE_TOKEN_RE = /\b(?:conjunct|conjunction|yuti|together|with|stellium)\b|[+&]/i;
const CONJ_NOUN_RE = /\b(?:conjunction|yuti|together|stellium)\b/i;
const CONJ_PLANET_CHAIN_RE = new RegExp(
  `(?:(?:conjunction|yuti|stellium)\\s+(?:of|between)\\s+)?\\b(${PLANET_BUILT.alternation})(?:(?:\\s*(?:\\+|and|&|with|conjunct|conjunction|yuti|,|-)\\s*|\\s+)(?:${PLANET_BUILT.alternation})){1,5}(?:\\s+(?:conjunction|yuti|together|stellium))?\\b`,
  'gi'
);
const CONJ_TRAILING_HOUSE_PREP_RE = new RegExp(
  `^\\s*(?:in|inside|occupying|of|at)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b`,
  'i'
);
const CONJ_TRAILING_HOUSE_BARE_RE = new RegExp(
  `^\\s*(?:,\\s*)?(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})\\s+(?:house|bhava)|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b`,
  'i'
);
const CONJ_TRAILING_SIGN_RE = new RegExp(
  `^\\s*(?:,\\s*|\\s+(?:in|inside|occupying|of)\\s+)(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b`,
  'i'
);
const CONJ_TRAILING_SIGN_BARE_RE = new RegExp(
  `^\\s*(?:,\\s*|\\s+)(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b`,
  'i'
);
const CONJ_TRAILING_DIV_RE = new RegExp(
  `^\\s*(?:(?:in|of)\\s+)?(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?\\b`,
  'i'
);
const CONJ_TRAILING_NAK_RE = new RegExp(
  `^\\s*(?:in|placed\\s+in|sitting\\s+in)\\s+(?:the\\s+)?(${NAKSHATRA_BUILT.alternation})(?:\\s+(?:nakshatra|star))?\\b`,
  'i'
);

export function extractPlanetConjunctionMatches(
  text: string,
  options?: { preserveSpacing?: boolean }
): ExtractedPlanetConjunctionMatch[] {
  const normalized = options?.preserveSpacing ? String(text || '') : normalizeAstroText(text);
  if (!normalized) return [];

  const out: ExtractedPlanetConjunctionMatch[] = [];
  CONJ_PLANET_CHAIN_RE.lastIndex = 0;

  for (const m of normalized.matchAll(CONJ_PLANET_CHAIN_RE)) {
    const coreSpan = m[0] || '';
    const start = m.index ?? 0;
    let end = start + coreSpan.length;

    if (!CONJ_CUE_TOKEN_RE.test(coreSpan)) continue;

    PRECOMPILED_PATTERNS.planetGlobalRe.lastIndex = 0;
    const planetsList: string[] = [];
    for (const pm of coreSpan.matchAll(PRECOMPILED_PATTERNS.planetGlobalRe)) {
      const p = resolvePlanetAlias(pm[1] || '');
      if (p && !planetsList.includes(p)) {
        planetsList.push(p);
      }
    }
    if (planetsList.length < 2) continue;
    if (planetsList.length === 2 && planetsList.includes('Rahu') && planetsList.includes('Ketu')) {
      continue;
    }

    const hasConjNoun = CONJ_NOUN_RE.test(coreSpan);
    let house: number | undefined;
    let sign: string | undefined;
    let divisionalChart: string | undefined;
    let nakshatra: string | undefined;

    for (let step = 0; step < 4; step++) {
      const rest = normalized.slice(end);
      if (!rest) break;

      if (!house) {
        const hm =
          rest.match(CONJ_TRAILING_HOUSE_PREP_RE) ||
          (hasConjNoun ? rest.match(CONJ_TRAILING_HOUSE_BARE_RE) : null);
        if (hm) {
          const parsedH = resolveHouseToken(hm[1] || hm[2] || hm[3] || '');
          if (parsedH) {
            house = parsedH;
            end += hm[0].length;
            continue;
          }
        }
      }

      if (!divisionalChart) {
        const dm = rest.match(CONJ_TRAILING_DIV_RE);
        if (dm) {
          const parsedD = resolveDivisionalAlias(dm[1] || '');
          if (parsedD) {
            divisionalChart = parsedD;
            end += dm[0].length;
            continue;
          }
        }
      }

      if (!nakshatra) {
        const nm = rest.match(CONJ_TRAILING_NAK_RE);
        if (nm) {
          const parsedN = resolveNakshatraAlias(nm[1] || '');
          if (parsedN) {
            nakshatra = parsedN;
            end += nm[0].length;
            continue;
          }
        }
      }

      if (!sign) {
        const sm =
          rest.match(CONJ_TRAILING_SIGN_RE) ||
          (hasConjNoun || house || divisionalChart || nakshatra
            ? rest.match(CONJ_TRAILING_SIGN_BARE_RE)
            : null);
        if (sm) {
          const parsedS = resolveSignAlias(sm[1] || '');
          if (parsedS) {
            sign = parsedS;
            end += sm[0].length;
            continue;
          }
        }
      }

      break;
    }

    out.push({
      start,
      end,
      planets: planetsList,
      ...(house ? { house } : {}),
      ...(sign ? { sign } : {}),
      ...(divisionalChart ? { divisionalChart } : {}),
      ...(nakshatra ? { nakshatra } : {}),
    });
  }

  return out;
}

export interface ExtractedHouseLordshipMatch {
  start: number;
  end: number;
  lordOfHouse: number;
  isAscendantLord: boolean;
  inHouse?: number;
  sign?: string;
  planet?: string;
  divisionalChart?: string;
}

const HOUSE_LORD_CORE_RE = new RegExp(
  `\\b(?:(${PLANET_BUILT.alternation})\\s+as\\s+)?(?:the\\s+)?(?:(ascendant\\s+lord|lagna\\s+lord|lagnesh|chart\\s+ruler)|(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house\\s+)?(?:lord|ruler)|lord\\s+of\\s+(?:the\\s+)?(${HOUSE_NUM_OR_WORD_ALT})(?:\\s+house|\\s+bhava)?)\\s+(?:in|placed\\s+in|sitting\\s+in|goes\\s+to)\\s+`,
  'gi'
);
const LORD_LOC_HOUSE_RE = new RegExp(
  `^(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s*(?:house|bhava)?)\\b`,
  'i'
);
const LORD_LOC_SIGN_RE = new RegExp(
  `^(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b`,
  'i'
);
const LORD_NEXT_HOUSE_RE = new RegExp(
  `^\\s*(?:,\\s*|\\s+(?:in|inside|occupying|of)\\s+)(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b`,
  'i'
);
const LORD_NEXT_SIGN_RE = new RegExp(
  `^\\s*(?:,\\s*|\\s+(?:in|inside|occupying|of)\\s+)(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b`,
  'i'
);
const LORD_NEXT_DIV_RE = new RegExp(
  `^\\s*(?:(?:in|of)\\s+)?(?:the\\s+)?(${DIVISIONAL_BUILT.alternation})(?:\\s+chart)?\\b`,
  'i'
);

export function extractHouseLordshipMatches(
  text: string,
  options?: { preserveSpacing?: boolean }
): ExtractedHouseLordshipMatch[] {
  const normalized = options?.preserveSpacing ? String(text || '') : normalizeAstroText(text);
  if (!normalized) return [];

  const out: ExtractedHouseLordshipMatch[] = [];
  HOUSE_LORD_CORE_RE.lastIndex = 0;

  for (const m of normalized.matchAll(HOUSE_LORD_CORE_RE)) {
    const start = m.index ?? 0;
    let end = start + (m[0] || '').length;
    const planet = m[1] ? resolvePlanetAlias(m[1]) || undefined : undefined;
    const isAscendantLord = Boolean(m[2]);
    const lordOfHouse = isAscendantLord
      ? 1
      : resolveHouseToken(m[3] || m[4] || '');
    if (!lordOfHouse) continue;

    let inHouse: number | undefined;
    let sign: string | undefined;
    let divisionalChart: string | undefined;

    const rest0 = normalized.slice(end);
    const firstSign = rest0.match(LORD_LOC_SIGN_RE);
    const firstHouse = !firstSign ? rest0.match(LORD_LOC_HOUSE_RE) : null;

    if (firstSign) {
      const parsedS = resolveSignAlias(firstSign[1] || '');
      if (!parsedS) continue;
      sign = parsedS;
      end += firstSign[0].length;
    } else if (firstHouse) {
      const parsedH = resolveHouseToken(firstHouse[1] || firstHouse[2] || firstHouse[3] || '');
      if (!parsedH) continue;
      inHouse = parsedH;
      end += firstHouse[0].length;
    } else {
      continue;
    }

    for (let step = 0; step < 3; step++) {
      const rest = normalized.slice(end);
      if (!rest) break;
      if (!inHouse) {
        const hm = rest.match(LORD_NEXT_HOUSE_RE);
        if (hm) {
          const parsedH = resolveHouseToken(hm[1] || hm[2] || hm[3] || '');
          if (parsedH) {
            inHouse = parsedH;
            end += hm[0].length;
            continue;
          }
        }
      }
      if (!sign) {
        const sm = rest.match(LORD_NEXT_SIGN_RE);
        if (sm) {
          const parsedS = resolveSignAlias(sm[1] || '');
          if (parsedS) {
            sign = parsedS;
            end += sm[0].length;
            continue;
          }
        }
      }
      if (!divisionalChart) {
        const dm = rest.match(LORD_NEXT_DIV_RE);
        if (dm) {
          const parsedD = resolveDivisionalAlias(dm[1] || '');
          if (parsedD) {
            divisionalChart = parsedD;
            end += dm[0].length;
            continue;
          }
        }
      }
      break;
    }

    if (!inHouse && !sign) continue;
    out.push({
      start,
      end,
      lordOfHouse,
      isAscendantLord,
      ...(inHouse ? { inHouse } : {}),
      ...(sign ? { sign } : {}),
      ...(planet ? { planet } : {}),
      ...(divisionalChart ? { divisionalChart } : {}),
    });
  }

  return out;
}

export interface ExtractedVedicAspectToPlanetMatch {
  start: number;
  end: number;
  planet: string;
  targetPlanet: string;
  sourceHouse?: number;
  sourceSign?: string;
  targetHouse?: number;
  targetSign?: string;
}

const ASPECT_TARGET_HOUSE_RE = new RegExp(
  `^\\s*(?:in|placed\\s+in|occupying)\\s+(?:the\\s+)?(?:(${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${HOUSE_NUM_OR_WORD_ALT})|(${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava))\\b`,
  'i'
);
const ASPECT_TARGET_SIGN_RE = new RegExp(
  `^\\s*(?:,\\s*|\\s+(?:in|placed\\s+in|occupying)\\s+)(?:the\\s+sign\\s+of\\s+)?(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b`,
  'i'
);
const ASPECT_SRC_HOUSE_EXTRACT_RE = new RegExp(
  `\\b(?:${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(?:${HOUSE_NUM_OR_WORD_ALT})|(?:${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava)\\b`,
  'i'
);
const ASPECT_SRC_SIGN_EXTRACT_RE = new RegExp(
  `\\b(${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising))\\b`,
  'i'
);
const VEDIC_ASPECT_PLANET_ENHANCED_RE = new RegExp(
  `\\b(${PLANET_BUILT.alternation})((?:\\s+(?:in|placed\\s+in)\\s+(?:the\\s+)?(?:(?:${HOUSE_STRICT_ALT})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(?:${HOUSE_NUM_OR_WORD_ALT})|(?:${HOUSE_NUM_OR_WORD_ALT})\\s+(?:house|bhava)|(?:the\\s+sign\\s+of\\s+)?(?:${SIGN_BUILT.alternation})(?!\\s+(?:ascendant|lagna|rising)))){0,2})\\s+(?:(?:\\d+(?:st|nd|rd|th)|special|full)\\s+)?(?:aspects?|aspecting|drishti\\s+(?:on|to|upon))\\s+(${PLANET_BUILT.alternation})\\b`,
  'gi'
);

export function extractVedicAspectToPlanetMatches(
  text: string,
  options?: { preserveSpacing?: boolean }
): ExtractedVedicAspectToPlanetMatch[] {
  const normalized = options?.preserveSpacing ? String(text || '') : normalizeAstroText(text);
  if (!normalized) return [];

  const out: ExtractedVedicAspectToPlanetMatch[] = [];
  VEDIC_ASPECT_PLANET_ENHANCED_RE.lastIndex = 0;
  for (const m of normalized.matchAll(VEDIC_ASPECT_PLANET_ENHANCED_RE)) {
    const start = m.index ?? 0;
    const full = m[0] || '';
    let end = start + full.length;
    const planet = resolvePlanetAlias(m[1] || '');
    const srcQual = m[2] || '';
    const targetPlanet = resolvePlanetAlias(m[3] || '');
    if (!planet || !targetPlanet || planet === targetPlanet) continue;

    let sourceHouse: number | undefined;
    let sourceSign: string | undefined;
    if (srcQual) {
      const shM = srcQual.match(ASPECT_SRC_HOUSE_EXTRACT_RE);
      if (shM) {
        const cleaned = shM[0]
          .replace(/^(?:house|bhava)\s+/i, '')
          .replace(/\s+(?:house|bhava)$/i, '')
          .trim();
        sourceHouse = resolveHouseToken(cleaned) ?? undefined;
      }
      const ssM = srcQual.match(ASPECT_SRC_SIGN_EXTRACT_RE);
      if (ssM) {
        sourceSign = resolveSignAlias(ssM[1] || '') ?? undefined;
      }
    }

    let targetHouse: number | undefined;
    let targetSign: string | undefined;
    for (let step = 0; step < 2; step++) {
      const rest = normalized.slice(end);
      if (!rest) break;
      if (!targetHouse) {
        const hm = rest.match(ASPECT_TARGET_HOUSE_RE);
        if (hm) {
          const parsedH = resolveHouseToken(hm[1] || hm[2] || hm[3] || '');
          if (parsedH) {
            targetHouse = parsedH;
            end += hm[0].length;
            continue;
          }
        }
      }
      if (!targetSign) {
        const sm = rest.match(ASPECT_TARGET_SIGN_RE);
        if (sm) {
          const parsedS = resolveSignAlias(sm[1] || '');
          if (parsedS) {
            targetSign = parsedS;
            end += sm[0].length;
            continue;
          }
        }
      }
      break;
    }

    out.push({
      start,
      end,
      planet,
      targetPlanet,
      ...(sourceHouse ? { sourceHouse } : {}),
      ...(sourceSign ? { sourceSign } : {}),
      ...(targetHouse ? { targetHouse } : {}),
      ...(targetSign ? { targetSign } : {}),
    });
  }

  return out;
}


