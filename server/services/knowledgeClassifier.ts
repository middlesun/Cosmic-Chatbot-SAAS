import {
  DICTIONARY_VEDIC_PLANETS,
  DICTIONARY_WESTERN_OUTER_PLANETS,
  PRECOMPILED_PATTERNS,
  extractExtendedPlanetConditionMatches,
  extractFirstDateWindowLabel,
  extractHouseLordshipMatches,
  extractPlanetConjunctionMatches,
  extractPlanetKarakaMatches,
  extractVedicAspectToPlanetMatches,
  hasCalendarYear2018To2030,
  hasExplicitTransitOrGocharWording,
  hasMonthOrDateForecastSignal,
  houseNumberToOrdinal,
  isComprehensiveMultiSurveyTitle,
  isConceptualKarakaOverviewTitle,
  normalizeAstroText,
  resolveConditionAlias,
  resolveDivisionalAlias,
  resolveHouseToken,
  resolveNakshatraAlias,
  resolvePlanetAlias,
  resolveSignAlias,
  resolveWesternAspectToken,
  resolveYogaAlias,
  slugifyAstroEntity,
  splitAstroClauses,
} from '../../lib/knowledgeDictionary';
import type {
  KnowledgeApplicabilityChartScope,
  KnowledgeApplicabilityClause,
  KnowledgeApplicabilityMode,
  KnowledgeApplicabilityTransitMeta,
  KnowledgeAssignmentSource,
  KnowledgeClassificationEvidence,
  KnowledgeClassificationStatus,
  KnowledgeContentChannel,
  KnowledgePublicationStatus,
  KnowledgeSourceType,
  KnowledgeTeachingCondition,
  KnowledgeTeachingScope,
  KnowledgeTradition,
  KnowledgeVideoApplicabilityPredicate,
} from '../../lib/knowledgeTypes';

export interface ClassifierVideoInput {
  youtube_video_id?: string;
  title: string;
  description_excerpt?: string;
  tags_excerpt?: string[];
  duration_sec?: number | null;
  language?: string | null;
  is_short_url?: boolean;
}

export interface ClassifierSourceContext {
  sourceType?: KnowledgeSourceType;
  defaultTradition?: KnowledgeTradition;
  defaultLibrarySlug?: string | null;
  sourceTitle?: string | null;
}

export interface ClassifierLibraryMatch {
  librarySlug: string;
  teachingScope: KnowledgeTeachingScope;
  condition?: KnowledgeTeachingCondition;
  assignmentSource: KnowledgeAssignmentSource;
  editorialNote?: string;
}

export interface DeterministicClassificationResult {
  publicationStatus: KnowledgePublicationStatus;
  classificationStatus: KnowledgeClassificationStatus;
  tradition: KnowledgeTradition;
  isShort: boolean;
  isHoroscopeOrEphemeral: boolean;
  contentChannel: KnowledgeContentChannel;
  applicability: KnowledgeVideoApplicabilityPredicate;
  transitMeta: KnowledgeApplicabilityTransitMeta;
  libraryMatches: ClassifierLibraryMatch[];
  evidence: KnowledgeClassificationEvidence;
  evidenceExplanation: string;
  detectedEntities: NonNullable<KnowledgeClassificationEvidence['detectedEntities']>;
}

const VEDIC_PLANET_INDEX = new Map<string, number>(
  DICTIONARY_VEDIC_PLANETS.map((p, idx) => [p, idx])
);
const WESTERN_OUTER_SET = new Set<string>(DICTIONARY_WESTERN_OUTER_PLANETS);
const COMBUST_PLANETS = new Set(['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
const RETROGRADE_PLANETS = new Set(['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
const CLASSICAL_SEVEN_SET = new Set(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
const AMBIGUOUS_BARE_NAKSHATRAS = new Set(['Hasta', 'Swati', 'Mula']);
const SPECIAL_ASPECT_SLUG_MAP = new Map<string, string>([
  ['Mars', 'vedic-mars-special-aspects'],
  ['Jupiter', 'vedic-jupiter-special-aspects'],
  ['Saturn', 'vedic-saturn-special-aspects'],
  ['Rahu', 'vedic-rahu-ketu-aspects'],
  ['Ketu', 'vedic-rahu-ketu-aspects'],
]);

// Pre-compiled exclusion, transit, foundational & noise patterns
const SHORT_MARKER_RE = /#shorts?\b|\byoutube\s+shorts?\b|\/shorts\//i;
const EVERGREEN_PRINCIPLE_GUARD_RE =
  /\b(principles?|how\s+.+\s+works?|understanding|basics?\s+of|fundamentals?|meaning\s+of|guide\s+to|overview|vedic\s+principles)\b/i;
const FOUNDATIONAL_PRIMER_CUE_RE =
  /\b(what\s+(?:is|are)|meaning\s+of|introduction\s+to|beginners?\s+guide|basics?\s+of|fundamentals?\s+of|how\s+to\s+read|overview|explained|understanding)\b/i;
const EXPLICIT_HOROSCOPE_RE =
  /\b(?:(?:daily|weekly|monthly|weekend|today'?s?|tomorrow'?s?|tonight'?s?|this\s+week'?s?|this\s+month'?s?|next\s+week'?s?|next\s+month'?s?)\s+(?:[a-z]+\s+){0,2}(?:horoscope|forecast|prediction|predictions|rashifal|panchang|tarot|reading)|(?:yearly|annual)\s+(?:[a-z]+\s+){0,2}(?:horoscope|rashifal|tarot|reading))\b/i;
const SIGN_HOROSCOPE_RE = new RegExp(
  `\\b(${PRECOMPILED_PATTERNS.signPattern})\\b.*\\b(horoscope|rashifal|weekly\\s+forecast|monthly\\s+forecast|daily\\s+forecast)\\b`,
  'i'
);
const SIGN_HOROSCOPE_EXPLICIT_RE = new RegExp(
  `\\b(${PRECOMPILED_PATTERNS.signPattern})\\b.*\\b(rashifal|weekly\\s+forecast|monthly\\s+forecast|daily\\s+forecast)\\b`,
  'i'
);
const NATAL_IN_HOROSCOPE_RE = new RegExp(
  `\\b(?:${PRECOMPILED_PATTERNS.planetPattern})\\b.*\\bin\\s+(?:the\\s+|your\\s+|a\\s+)?horoscope\\b`,
  'i'
);
const MONTH_YEAR_RE =
  /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\s+20[2-3]\d\b/i;
const EPHEMERAL_TIME_WORD_RE =
  /\b(?:tomorrow|tonight|this\s+week|this\s+month|next\s+week|next\s+month)\b/i;
const PROMO_OR_NON_ASTRO_RE =
  /\b(?:book\s+(?:a|your)?\s*(?:private\s+)?(?:consultation|reading|session|appointment)|website\s+launch|channel\s+update|patreon|giveaway|discount\s+code|merchandise|subscribe\s+now|meditation\s+music|sleep\s+sounds|yoga\s+flow|unboxing)\b/i;
const NAKSHATRA_CONTEXT_RE = /\b(?:nakshatra|star|pada|jyotish|vedic|moon|lagna|ascendant)\b/i;
const YEAR_EXTRACT_RE = /\b(201[89]|20[2-9]\d)\b/;

// Pre-compiled description sanitizer & concept patterns
const URL_RE = /https?:\/\/\S+|www\.\S+/gi;
const NOISE_LINE_RE =
  /^(?:book\b|follow\b|subscribe\b|watch\s+next|related\s+videos?|courses?:|disclaimer|instagram|twitter|facebook|whatsapp|contact|copyright|links?:)/i;
const JAIMINI_PATTERNS: Array<{ re: RegExp; slug: string; methodTag: string }> = [
  { re: /\batmakaraka\b|\bkarakamsha\b|\b(?:ak)\s+(?:in|planet|jaimini)\b/i, slug: 'vedic-jaimini-atmakaraka', methodTag: 'atmakaraka' },
  { re: /\bamatyakaraka\b|\b(?:amk)\s+(?:in|planet|jaimini)\b/i, slug: 'vedic-jaimini-amatyakaraka', methodTag: 'amatyakaraka' },
  { re: /\bdarakaraka\b|\b(?:dk)\s+(?:in|planet|jaimini)\b/i, slug: 'vedic-jaimini-darakaraka', methodTag: 'darakaraka' },
  { re: /\barudha\s+lagna\b/i, slug: 'vedic-jaimini-arudha-lagna', methodTag: 'arudha_lagna' },
  { re: /\bupapada\s+lagna\b|\bupapada\b/i, slug: 'vedic-jaimini-upapada-lagna', methodTag: 'upapada_lagna' },
  { re: /\bchara\s+dasha\b/i, slug: 'vedic-jaimini-chara-dasha', methodTag: 'chara_dasha' },
  { re: /\bchara\s+karaka\b|\bjaimini\s+karaka\b/i, slug: 'vedic-jaimini-karakas', methodTag: 'chara_karakas' },
];
const ASHTAKAVARGA_RE = /\bashtakavarga\b|\bsarvashtakavarga\b|\bbhinnashtakavarga\b/i;
const KP_SIGNIFICATOR_RE = /\b(?:kp\s+(?:house\s+)?significators?|ruling\s+planets)\b/i;
const KP_BASICS_RE = /\b(?:kp\s+astrology|krishnamurti\s+paddhati|cuspal\s+sub-?lords?|kp\s+sub-?lord)\b/i;
const PARIVARTANA_RE = /\b(?:parivartana|sign\s+exchange|planetary\s+exchange|mutual\s+reception)\b/i;
const DISPOSITOR_RE = /\bdispositors?\b/i;
const DASHA_SANDHI_RE = /\bdasha\s+sandhi\b|\bsandhi\b.*\bdasha\b/i;
const VIMSHOTTARI_CONCEPT_RE = /\b(?:vimshottari|pratyantardasha|pratyantar\s+dasha|antardasha\s+and\s+pratyantardasha)\b/i;
const SADE_SATI_RE = /\b(?:sade\s+sati|sadesati|sade-sati|dhaiya|ashtama\s+shani)\b/i;
const DOUBLE_TRANSIT_RE = /\bdouble\s+transit\b/i;
const JUPITER_TRANSIT_RE = /\b(?:jupiter|guru|brihaspati)\s+(?:transit|gochar)\b|\btransits?\s+of\s+jupiter\b/i;
const SATURN_TRANSIT_RE = /\b(?:saturn|shani)\s+(?:transit|gochar)\b|\btransits?\s+of\s+saturn\b/i;
const RAHU_KETU_TRANSIT_RE = /\b(?:rahu|ketu|nodal)\s+(?:transit|gochar)\b/i;
const MERCURY_TRANSIT_RE = /\b(?:mercury|budha|budh)\s+(?:transit|gochar)\b|\btransits?\s+of\s+mercury\b/i;
const VENUS_MARS_TRANSIT_RE = /\b(?:venus|shukra|mars|mangal|mangala)\s+(?:transit|gochar)\b|\btransits?\s+of\s+(?:venus|mars)\b/i;
const GOCHAR_GENERAL_RE = /\b(?:gochar|vedic\s+transits?|how\s+transits?\s+work|principles?\s+of\s+.*transits?)\b/i;
const SATURN_RETURN_RE = /\bsaturn\s+return\b/i;
const WESTERN_TRANSIT_RE = /\b(?:annual\s+profections?|profections?|western\s+transits?|solar\s+return)\b/i;
const CORE_CONCEPT_PATTERNS: Array<{ re: RegExp; slug: string; conceptKey: string }> = [
  { re: /\bkendra\s+houses?\b/i, slug: 'vedic-concept-kendra-houses', conceptKey: 'kendra-houses' },
  { re: /\btrikona\s+houses?\b/i, slug: 'vedic-concept-trikona-houses', conceptKey: 'trikona-houses' },
  { re: /\bdusthana\s+houses?\b/i, slug: 'vedic-concept-dusthana-houses', conceptKey: 'dusthana-houses' },
  { re: /\bupachaya\s+houses?\b/i, slug: 'vedic-concept-upachaya-houses', conceptKey: 'upachaya-houses' },
  { re: /\bfunctional\s+(?:benefics?|malefics?)\b|\byogakaraka\b/i, slug: 'vedic-concept-functional-nature', conceptKey: 'functional-nature' },
  { re: /\bmaraka\b/i, slug: 'vedic-concept-maraka-planets', conceptKey: 'maraka-planets' },
  { re: /\bbhava\s+chalit\b/i, slug: 'vedic-concept-bhava-chalit', conceptKey: 'bhava-chalit' },
  { re: /\bpanchang\b/i, slug: 'vedic-concept-panchang-elements', conceptKey: 'panchang-elements' },
  { re: /\b(?:read|reading)\s+(?:a\s+)?(?:vedic\s+)?birth\s+chart\b|\bbirth\s+chart\s+basics\b/i, slug: 'vedic-concept-birth-chart-basics', conceptKey: 'birth-chart-basics' },
];
const WESTERN_TEMPERAMENT_PATTERNS: Array<{ re: RegExp; slug: string; conceptKey: string }> = [
  { re: /\bfire\s+(?:element|signs?)\b/i, slug: 'western-temperament-fire', conceptKey: 'fire' },
  { re: /\bearth\s+(?:element|signs?)\b/i, slug: 'western-temperament-earth', conceptKey: 'earth' },
  { re: /\bair\s+(?:element|signs?)\b/i, slug: 'western-temperament-air', conceptKey: 'air' },
  { re: /\bwater\s+(?:element|signs?)\b/i, slug: 'western-temperament-water', conceptKey: 'water' },
  { re: /\bcardinal\s+(?:modality|signs?)\b/i, slug: 'western-temperament-cardinal', conceptKey: 'cardinal' },
  { re: /\bfixed\s+(?:modality|signs?)\b/i, slug: 'western-temperament-fixed', conceptKey: 'fixed' },
  { re: /\bmutable\s+(?:modality|signs?)\b/i, slug: 'western-temperament-mutable', conceptKey: 'mutable' },
];
const INDIVIDUAL_HOUSE_TOKEN_RE = new RegExp(
  `\\b(${PRECOMPILED_PATTERNS.houseAnyPattern})\\b`,
  'gi'
);
const CONJUNCTION_EXPLICIT_WORD_RE = /\b(?:conjunct|conjunction|yuti|together|with|stellium)\b|[+&]/i;
const MD_AD_SEP_MERGE_RE = new RegExp(
  `\\b((?:${PRECOMPILED_PATTERNS.planetPattern})\\s+(?:mahadasha|maha\\s+dasha|maha-dasha|md))\\s*(?:-|–|—|\\|)\\s*((?:${PRECOMPILED_PATTERNS.planetPattern})\\s+(?:antardasha|antar\\s+dasha|antar-dasha|ad|bhukti))\\b`,
  'gi'
);
const PLANET_DASH_CONJ_MERGE_RE = new RegExp(
  `\\b((?:${PRECOMPILED_PATTERNS.planetPattern})(?:\\s*-\\s*(?:${PRECOMPILED_PATTERNS.planetPattern})){1,4})(?=\\s+(?:conjunction|yuti|together|stellium)\\b)`,
  'gi'
);
const EXPLICIT_D1_CHART_RE = /\b(?:d1|d-1|rashi\s+chart|lagna\s+chart)\b/i;
const YOGA_TRAILING_HOUSE_RE = new RegExp(
  `^\\s*(?:in|formed\\s+in|occurring\\s+in|placed\\s+in)\\s+(?:the\\s+)?(?:(${PRECOMPILED_PATTERNS.houseStrictPattern})(?:\\s+(?:house|bhava))?|(?:house|bhava)\\s+(${PRECOMPILED_PATTERNS.houseAnyPattern})|(${PRECOMPILED_PATTERNS.houseAnyPattern})\\s+(?:house|bhava))\\b`,
  'i'
);
const YOGA_TRAILING_SIGN_RE = new RegExp(
  `^\\s*(?:in|formed\\s+in|occurring\\s+in|placed\\s+in|,)\\s*(?:the\\s+sign\\s+of\\s+)?(${PRECOMPILED_PATTERNS.signPattern})(?!\\s+(?:ascendant|lagna|rising))\\b`,
  'i'
);
const TIMESTAMP_LINE_RE = /^\d{1,2}:\d{2}(?::\d{2})?\b/;
const ILLUSTRATIVE_EXAMPLE_RE =
  /\b(?:for\s+example|for\s+instance|e\.g\.|i\.e\.|such\s+as|imagine\s+if|suppose|consider\s+a\s+chart)\b/i;

function matchAllFresh(text: string, re: RegExp): RegExpMatchArray[] {
  re.lastIndex = 0;
  return Array.from(text.matchAll(re));
}

function detectNonEnglishSignal(title: string, language?: string | null): string | null {
  const explicit = String(language || '').trim().toLowerCase();
  if (explicit && explicit !== 'und' && !/^en(?:[-_]|$)/.test(explicit)) {
    return explicit;
  }
  const text = String(title || '');
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  if (/[\u0600-\u06FF]/.test(text)) return 'ur';
  if (/[\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF\u0E00-\u0E7F]/.test(text)) {
    return 'non-en';
  }
  const hasHinglishInterrogative =
    /\b(?:kya|kaise|kaun|kaisa|kyu|kyunki|kab|kahan|hamare|aapka|aapke|janam|kundali)\b/i.test(
      text
    );
  const particleMatches = text.match(
    /\b(?:mein|ka|ki|ke|ko|se|aur|hai|hain|hota|hoti|milega|banega|faladesh)\b/gi
  );
  if (hasHinglishInterrogative && (particleMatches?.length ?? 0) >= 2) {
    return 'hi';
  }
  return null;
}

function maskMatchedSpans(clause: string, re: RegExp): {
  matches: RegExpMatchArray[];
  maskedClause: string;
} {
  const matches = matchAllFresh(clause, re);
  if (matches.length === 0) {
    return { matches, maskedClause: clause };
  }
  re.lastIndex = 0;
  const maskedClause = clause.replace(re, (full) => ' '.repeat(full.length));
  return { matches, maskedClause };
}

function maskRanges(text: string, ranges: Array<[number, number]>): string {
  if (ranges.length === 0) return text;
  let rebuilt = text;
  for (const [start, end] of [...ranges].sort((a, b) => b[0] - a[0])) {
    if (end > start) {
      rebuilt = rebuilt.slice(0, start) + ' '.repeat(end - start) + rebuilt.slice(end);
    }
  }
  return rebuilt;
}

function sanitizeLeadingDescription(rawDescription: string): string {
  if (!rawDescription) return '';
  const lines = rawDescription
    .replace(URL_RE, ' ')
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !NOISE_LINE_RE.test(line));
  return normalizeAstroText(lines.join(' ').slice(0, 500));
}

function sanitizeDescriptionForFallback(rawDescription: string): string {
  if (!rawDescription) return '';
  const lines = rawDescription
    .replace(URL_RE, ' ')
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 0 &&
        !NOISE_LINE_RE.test(line) &&
        !TIMESTAMP_LINE_RE.test(line)
    );
  const keptSentences: string[] = [];
  for (const line of lines) {
    const sentences = line.split(/(?<=[.!?])\s+/);
    for (const sent of sentences) {
      const trimmed = sent.trim();
      if (!trimmed) continue;
      if (ILLUSTRATIVE_EXAMPLE_RE.test(trimmed)) continue;
      keptSentences.push(trimmed);
    }
  }
  return normalizeAstroText(keptSentences.join(' | ').slice(0, 500));
}

function detectTradition(
  title: string,
  tagsText: string,
  descText: string,
  sourceContext: ClassifierSourceContext
): { tradition: KnowledgeTradition; matchedChannelDefault: boolean } {
  let vedicScore = 0;
  let westernScore = 0;

  const scoreText = (text: string, weight: number) => {
    if (!text) return;
    const vedicHits = matchAllFresh(text, PRECOMPILED_PATTERNS.vedicCueGlobalRe).length;
    const westernHits = matchAllFresh(text, PRECOMPILED_PATTERNS.westernCueGlobalRe).length;
    vedicScore += vedicHits * weight;
    westernScore += westernHits * weight;

    const planets = matchAllFresh(text, PRECOMPILED_PATTERNS.planetGlobalRe);
    for (const m of planets) {
      const p = resolvePlanetAlias(m[1]);
      if (p && WESTERN_OUTER_SET.has(p)) {
        westernScore += weight * 2;
      }
    }
  };

  scoreText(title, 3);
  scoreText(tagsText, 1);
  scoreText(descText, 1);

  if (vedicScore > 0 && westernScore === 0) {
    return { tradition: 'vedic', matchedChannelDefault: false };
  }
  if (westernScore > 0 && vedicScore === 0) {
    return { tradition: 'western', matchedChannelDefault: false };
  }
  if (vedicScore > 0 && westernScore > 0) {
    if (vedicScore >= westernScore * 2) {
      return { tradition: 'vedic', matchedChannelDefault: false };
    }
    if (westernScore >= vedicScore * 2) {
      return { tradition: 'western', matchedChannelDefault: false };
    }
    return { tradition: 'shared', matchedChannelDefault: false };
  }

  return {
    tradition: sourceContext.defaultTradition || 'vedic',
    matchedChannelDefault: true,
  };
}

function buildDivisionalPlacementSlug(
  divisionalChart: string,
  planet: string,
  options: { house?: number; sign?: string }
): string {
  const dSlug = slugifyAstroEntity(divisionalChart);
  const pSlug = slugifyAstroEntity(planet);
  if (options.house) {
    return `vedic-${dSlug}-${pSlug}-in-${houseNumberToOrdinal(options.house)}-house`;
  }
  return `vedic-${dSlug}-${pSlug}-in-${slugifyAstroEntity(options.sign || 'aries')}`;
}

function resolvePlanetTransitPrincipleSlug(planet: string | null): string {
  switch (planet) {
    case 'Jupiter':
      return 'vedic-jupiter-transit-principles';
    case 'Saturn':
      return 'vedic-saturn-transit-principles';
    case 'Rahu':
    case 'Ketu':
      return 'vedic-rahu-ketu-transit-principles';
    case 'Mercury':
      return 'vedic-mercury-transit-principles';
    case 'Venus':
    case 'Mars':
      return 'vedic-venus-mars-transit-principles';
    default:
      return 'vedic-gochar-principles';
  }
}

interface ParsedSlugFamily {
  family:
    | 'planet_house'
    | 'planet_sign'
    | 'sign_house'
    | 'house_lordship'
    | 'nakshatra'
    | 'planet_nakshatra'
    | 'mahadasha'
    | 'mahadasha_antardasha'
    | 'divisional_placement'
    | 'divisional_concept'
    | 'foundation_planet'
    | 'foundation_house'
    | 'other';
  tradition: 'vedic' | 'western';
  planet?: string;
  house?: number;
  lordOfHouse?: number;
  sign?: string;
  divisionalChart?: string;
}

function parseSlugFamily(slug: string): ParsedSlugFamily {
  const s = slug.toLowerCase();
  const tradition: 'vedic' | 'western' = s.startsWith('western-') ? 'western' : 'vedic';

  let m = s.match(/^(vedic|western)-d(\d+)-([a-z]+)-in-(\d+)(?:st|nd|rd|th)-house$/);
  if (m) {
    return {
      family: 'divisional_placement',
      tradition: 'vedic',
      divisionalChart: `D${m[2]}`,
      planet: m[3],
      house: Number(m[4]),
    };
  }

  m = s.match(/^vedic-d(\d+)-(?:ascendant|lagna)/);
  if (m) {
    return { family: 'divisional_concept', tradition: 'vedic', divisionalChart: `D${m[1]}` };
  }

  m = s.match(/^vedic-divisional-(d\d+)$/);
  if (m) {
    return { family: 'divisional_concept', tradition: 'vedic', divisionalChart: m[1].toUpperCase() };
  }

  m = s.match(/^(vedic|western)-ascendant-lord-in-(\d+)(?:st|nd|rd|th)-house$/);
  if (m) {
    return { family: 'house_lordship', tradition, lordOfHouse: 1, house: Number(m[2]) };
  }

  m = s.match(/^(vedic|western)-(\d+)(?:st|nd|rd|th)-lord-in-(\d+)(?:st|nd|rd|th)-house$/);
  if (m) {
    return { family: 'house_lordship', tradition, lordOfHouse: Number(m[2]), house: Number(m[3]) };
  }

  m = s.match(/^(vedic|western)-([a-z]+)-in-(\d+)(?:st|nd|rd|th)-house$/);
  if (m) {
    const maybeSign = resolveSignAlias(m[2]);
    if (maybeSign) {
      return { family: 'sign_house', tradition, sign: maybeSign.toLowerCase(), house: Number(m[3]) };
    }
    return { family: 'planet_house', tradition, planet: m[2], house: Number(m[3]) };
  }

  m = s.match(/^(vedic|western)-([a-z]+)-in-([a-z]+)$/);
  if (m) {
    return { family: 'planet_sign', tradition, planet: m[2], sign: m[3] };
  }

  m = s.match(/^vedic-planet-([a-z]+)$/);
  if (m) {
    return { family: 'foundation_planet', tradition: 'vedic', planet: m[1] };
  }

  m = s.match(/^vedic-house-(\d+)(?:st|nd|rd|th)$/);
  if (m) {
    return { family: 'foundation_house', tradition: 'vedic', house: Number(m[1]) };
  }

  m = s.match(/^vedic-mahadasha-([a-z]+)$/);
  if (m) {
    return { family: 'mahadasha', tradition: 'vedic', planet: m[1] };
  }

  return { family: 'other', tradition };
}

function detectPlaylistConflict(
  playlistSlug: string,
  titleMatches: ClassifierLibraryMatch[]
): string | null {
  if (!playlistSlug || titleMatches.length === 0) return null;
  if (titleMatches.some((m) => m.librarySlug === playlistSlug)) {
    return null;
  }

  const pl = parseSlugFamily(playlistSlug);

  for (const tm of titleMatches) {
    const t = parseSlugFamily(tm.librarySlug);

    if (pl.family === 'foundation_planet' && pl.planet && t.planet === pl.planet) {
      continue;
    }
    if (pl.family === 'foundation_house' && pl.house && t.house === pl.house) {
      continue;
    }
    if (pl.family === 'divisional_concept' && pl.divisionalChart && t.divisionalChart === pl.divisionalChart) {
      continue;
    }

    if (
      (pl.family === 'planet_house' && t.family === 'divisional_placement') ||
      (pl.family === 'divisional_placement' && t.family === 'planet_house')
    ) {
      return `Playlist default '${playlistSlug}' conflicts with title divisional/natal placement '${tm.librarySlug}'.`;
    }

    if (pl.family === t.family && pl.family !== 'other') {
      if (pl.family === 'planet_house' && (pl.planet !== t.planet || pl.house !== t.house)) {
        return `Playlist default '${playlistSlug}' conflicts with title placement '${tm.librarySlug}'.`;
      }
      if (pl.family === 'planet_sign' && (pl.planet !== t.planet || pl.sign !== t.sign)) {
        return `Playlist default '${playlistSlug}' conflicts with title sign placement '${tm.librarySlug}'.`;
      }
      if (pl.family === 'sign_house' && (pl.sign !== t.sign || pl.house !== t.house)) {
        return `Playlist default '${playlistSlug}' conflicts with title sign-in-house '${tm.librarySlug}'.`;
      }
      if (pl.family === 'house_lordship' && (pl.lordOfHouse !== t.lordOfHouse || pl.house !== t.house)) {
        return `Playlist default '${playlistSlug}' conflicts with title lordship '${tm.librarySlug}'.`;
      }
      if (pl.family === 'mahadasha' && pl.planet !== t.planet) {
        return `Playlist default '${playlistSlug}' conflicts with title dasha '${tm.librarySlug}'.`;
      }
    }
  }

  return null;
}

function buildTransitMetaSummary(meta: KnowledgeApplicabilityTransitMeta): string {
  const parts: string[] = [];
  if (meta.planets && meta.planets.length > 0) parts.push(meta.planets.join(' + '));
  if (meta.signs && meta.signs.length > 0) parts.push(`in ${meta.signs.join('/')}`);
  if (meta.timeframeLabel) parts.push(`(${meta.timeframeLabel})`);
  else if (meta.year) parts.push(`(${meta.year})`);
  return parts.join(' ').trim() || 'Transit';
}

interface TransitPreCheckResult {
  matched: boolean;
  isExcludedHoroscope: boolean;
  channel: 'transit_evergreen' | 'transit_forecast';
  transitMeta: KnowledgeApplicabilityTransitMeta;
  libraryMatches: ClassifierLibraryMatch[];
  detectedPlanets: string[];
  detectedSigns: string[];
  explanation: string;
}

function evaluateTransitOrForecastTitle(
  title: string,
  tradition: KnowledgeTradition
): TransitPreCheckResult | null {
  const hasDatedSignal =
    hasCalendarYear2018To2030(title) || hasMonthOrDateForecastSignal(title);
  const hasExplicitTransitWording = hasExplicitTransitOrGocharWording(title);
  const isEvergreenPrinciple =
    EVERGREEN_PRINCIPLE_GUARD_RE.test(title) && !hasDatedSignal;

  // A. Explicit daily/weekly/monthly horoscopes & non-transit month-year predictions remain excluded
  const hasSignHoroscope =
    SIGN_HOROSCOPE_EXPLICIT_RE.test(title) ||
    (SIGN_HOROSCOPE_RE.test(title) && !(NATAL_IN_HOROSCOPE_RE.test(title) && !hasDatedSignal));
  const hasExplicitHoroscope =
    EXPLICIT_HOROSCOPE_RE.test(title) ||
    hasSignHoroscope ||
    (MONTH_YEAR_RE.test(title) &&
      !isEvergreenPrinciple &&
      !hasExplicitTransitWording &&
      !PRECOMPILED_PATTERNS.transitStationEventRe.test(title) &&
      !PRECOMPILED_PATTERNS.planetIngressTransitRe.test(title)) ||
    (EPHEMERAL_TIME_WORD_RE.test(title) &&
      !isEvergreenPrinciple &&
      !hasExplicitTransitWording);

  // Extract transit entities if present
  const detectedPlanets = new Set<string>();
  const detectedSigns = new Set<string>();
  const matches: ClassifierLibraryMatch[] = [];
  const seenSlugs = new Set<string>();
  const addTransitMatch = (slug: string, note?: string) => {
    if (!seenSlugs.has(slug)) {
      seenSlugs.add(slug);
      matches.push({
        librarySlug: slug,
        teachingScope: 'direct',
        assignmentSource: 'deterministic',
        ...(note ? { editorialNote: note } : {}),
      });
    }
  };

  if (hasExplicitHoroscope) {
    const yearMatch = title.match(YEAR_EXTRACT_RE);
    const monthMatch = title.match(MONTH_YEAR_RE);
    for (const sm of matchAllFresh(title, PRECOMPILED_PATTERNS.signGlobalRe)) {
      const s = resolveSignAlias(sm[1]);
      if (s) detectedSigns.add(s);
    }
    return {
      matched: true,
      isExcludedHoroscope: true,
      channel: 'transit_forecast',
      transitMeta: {
        year: yearMatch ? Number(yearMatch[1]) : null,
        scope: 'dated_forecast',
        signs: Array.from(detectedSigns),
        planets: [],
        timeframeLabel: monthMatch
          ? monthMatch[0]
          : yearMatch
          ? yearMatch[1]
          : extractFirstDateWindowLabel(title),
      },
      libraryMatches: [],
      detectedPlanets: [],
      detectedSigns: Array.from(detectedSigns),
      explanation: 'Excluded: Horoscope or date-specific forecast (non-evergreen).',
    };
  }

  // B. Planetary Station / Direct / Retrograde Transit Event ("Mercury goes DIRECT in Scorpio")
  const stationMatches = matchAllFresh(title, PRECOMPILED_PATTERNS.transitStationEventRe);
  if (stationMatches.length > 0) {
    let yearNum: number | null = null;
    const yearM = title.match(YEAR_EXTRACT_RE);
    if (yearM) yearNum = Number(yearM[1]);
    const hasDatedWindow = Boolean(yearNum) || hasMonthOrDateForecastSignal(title);
    const windowLabel = yearNum
      ? String(yearNum)
      : hasDatedWindow
      ? extractFirstDateWindowLabel(title)
      : null;

    for (const m of stationMatches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const state = (m[2] || '').toLowerCase();
      const sign = m[3] ? resolveSignAlias(m[3]) : null;
      if (planet) {
        detectedPlanets.add(planet);
        if (sign) detectedSigns.add(sign);
        addTransitMatch(
          'vedic-retrograde-direct-transit-principles',
          `${planet} ${state}${sign ? ` in ${sign}` : ''}`
        );
        if (tradition === 'western' || WESTERN_OUTER_SET.has(planet)) {
          addTransitMatch('western-transit-principles');
        } else {
          addTransitMatch(resolvePlanetTransitPrincipleSlug(planet));
        }
      }
    }

    if (hasDatedWindow) {
      addTransitMatch('vedic-transit-dated-forecasts', windowLabel || undefined);
    }

    const transitMeta: KnowledgeApplicabilityTransitMeta = {
      year: yearNum,
      scope: hasDatedWindow ? 'dated_forecast' : 'retrograde_direct',
      planets: Array.from(detectedPlanets),
      signs: Array.from(detectedSigns),
      timeframeLabel: windowLabel,
    };
    return {
      matched: true,
      isExcludedHoroscope: false,
      channel: hasDatedWindow ? 'transit_forecast' : 'transit_evergreen',
      transitMeta,
      libraryMatches: matches,
      detectedPlanets: Array.from(detectedPlanets),
      detectedSigns: Array.from(detectedSigns),
      explanation: `Classified sky transit station (${buildTransitMetaSummary(transitMeta)}) in Transits channel.`,
    };
  }

  // C. Dated Planetary Transit / Sign + Year / Yearly Predictions
  const signYearMatches = matchAllFresh(title, PRECOMPILED_PATTERNS.transitPlanetInSignYearRe);
  const datedForecastMatches = matchAllFresh(title, PRECOMPILED_PATTERNS.datedTransitOrForecastRe);
  const ingressMatches = matchAllFresh(title, PRECOMPILED_PATTERNS.planetIngressTransitRe);

  if (signYearMatches.length > 0 || datedForecastMatches.length > 0 || ingressMatches.length > 0) {
    let yearNum: number | null = null;
    let timeframeLabel: string | null = null;
    let isDated = false;

    for (const m of signYearMatches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const sign = resolveSignAlias(m[2] || '');
      const tf = (m[3] || '').trim();
      const ym = tf.match(YEAR_EXTRACT_RE);
      if (ym) {
        yearNum = yearNum ?? Number(ym[1]);
        timeframeLabel = timeframeLabel || tf;
        isDated = true;
      }
      if (planet) detectedPlanets.add(planet);
      if (sign) detectedSigns.add(sign);
    }

    for (const m of ingressMatches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const sign = resolveSignAlias(m[2] || '');
      const tf = (m[3] || '').trim();
      const ym = tf.match(YEAR_EXTRACT_RE);
      if (ym) {
        yearNum = yearNum ?? Number(ym[1]);
        timeframeLabel = timeframeLabel || tf;
        isDated = true;
      }
      if (planet) detectedPlanets.add(planet);
      if (sign) detectedSigns.add(sign);
    }

    for (const m of datedForecastMatches) {
      isDated = true;
      const candidatePlanet = resolvePlanetAlias(m[1] || m[5] || '');
      const candidateSign = resolveSignAlias(m[2] || '');
      if (candidatePlanet) detectedPlanets.add(candidatePlanet);
      if (candidateSign) detectedSigns.add(candidateSign);
      const tf = (m[3] || m[4] || m[6] || '').trim();
      if (tf) {
        timeframeLabel = timeframeLabel || tf;
        const ym = tf.match(YEAR_EXTRACT_RE);
        if (ym) yearNum = yearNum ?? Number(ym[1]);
      }
    }

    if (!yearNum) {
      const fallbackYear = title.match(YEAR_EXTRACT_RE);
      if (fallbackYear) {
        yearNum = Number(fallbackYear[1]);
        timeframeLabel = timeframeLabel || fallbackYear[1];
        isDated = true;
      }
    }

    const monthMatch = title.match(MONTH_YEAR_RE);
    if (monthMatch && !timeframeLabel) {
      timeframeLabel = monthMatch[0];
      isDated = true;
    }

    if (hasDatedSignal && !isDated) {
      isDated = true;
      timeframeLabel = timeframeLabel || extractFirstDateWindowLabel(title);
    }

    if (isDated && !isEvergreenPrinciple) {
      addTransitMatch('vedic-transit-dated-forecasts', timeframeLabel || undefined);
      for (const p of detectedPlanets) {
        if (tradition === 'western' || WESTERN_OUTER_SET.has(p)) {
          addTransitMatch('western-transit-principles');
        } else {
          addTransitMatch(resolvePlanetTransitPrincipleSlug(p));
        }
      }
      const transitMeta: KnowledgeApplicabilityTransitMeta = {
        year: yearNum,
        scope: 'dated_forecast',
        planets: Array.from(detectedPlanets),
        signs: Array.from(detectedSigns),
        timeframeLabel,
      };
      return {
        matched: true,
        isExcludedHoroscope: false,
        channel: 'transit_forecast',
        transitMeta,
        libraryMatches: matches,
        detectedPlanets: Array.from(detectedPlanets),
        detectedSigns: Array.from(detectedSigns),
        explanation: `Classified dated transit forecast (${buildTransitMetaSummary(transitMeta)}) in Transits channel.`,
      };
    }

    // Evergreen planet ingress without year ("Mars enters Gemini")
    if (ingressMatches.length > 0) {
      for (const p of detectedPlanets) {
        if (tradition === 'western' || WESTERN_OUTER_SET.has(p)) {
          addTransitMatch('western-transit-principles');
        } else {
          addTransitMatch(resolvePlanetTransitPrincipleSlug(p));
        }
      }
      if (matches.length === 0) {
        addTransitMatch('vedic-gochar-principles');
      }
      const transitMeta: KnowledgeApplicabilityTransitMeta = {
        year: null,
        scope: 'evergreen',
        planets: Array.from(detectedPlanets),
        signs: Array.from(detectedSigns),
        timeframeLabel: null,
      };
      return {
        matched: true,
        isExcludedHoroscope: false,
        channel: 'transit_evergreen',
        transitMeta,
        libraryMatches: matches,
        detectedPlanets: Array.from(detectedPlanets),
        detectedSigns: Array.from(detectedSigns),
        explanation: `Classified evergreen transit cycle (${buildTransitMetaSummary(transitMeta)}) in Transits channel.`,
      };
    }
  }

  // D. Hard Catch-All for ANY remaining dated titles (2018-2030, full/abbreviated months, month-day windows)
  //    or explicit "Transit" / "Gochar" titles so none can ever leak into natal My Chart / Retrograde / Nakshatra libraries
  if (hasDatedSignal || hasExplicitTransitWording) {
    for (const pm of matchAllFresh(title, PRECOMPILED_PATTERNS.planetGlobalRe)) {
      const p = resolvePlanetAlias(pm[1] || '');
      if (p) detectedPlanets.add(p);
    }
    for (const sm of matchAllFresh(title, PRECOMPILED_PATTERNS.signGlobalRe)) {
      const s = resolveSignAlias(sm[1] || '');
      if (s) detectedSigns.add(s);
    }

    if (SADE_SATI_RE.test(title)) {
      detectedPlanets.add('Saturn');
      addTransitMatch('vedic-sade-sati-principles');
    }
    if (DOUBLE_TRANSIT_RE.test(title)) {
      detectedPlanets.add('Jupiter');
      detectedPlanets.add('Saturn');
      addTransitMatch('vedic-double-transit-principle');
    }
    if (/\b(?:retrograde|vakri|direct|margi)\b/i.test(title)) {
      addTransitMatch('vedic-retrograde-direct-transit-principles');
    }
    for (const p of detectedPlanets) {
      if (tradition === 'western' || WESTERN_OUTER_SET.has(p)) {
        addTransitMatch('western-transit-principles');
      } else {
        addTransitMatch(resolvePlanetTransitPrincipleSlug(p));
      }
    }
    if (matches.length === 0) {
      addTransitMatch('vedic-gochar-principles');
    }

    const fallbackYearM = title.match(YEAR_EXTRACT_RE);
    const yearNum = fallbackYearM ? Number(fallbackYearM[1]) : null;
    const windowLabel = hasDatedSignal
      ? extractFirstDateWindowLabel(title) || (yearNum ? String(yearNum) : null)
      : null;

    if (hasDatedSignal) {
      addTransitMatch('vedic-transit-dated-forecasts', windowLabel || undefined);
      const transitMeta: KnowledgeApplicabilityTransitMeta = {
        year: yearNum,
        scope: 'dated_forecast',
        planets: Array.from(detectedPlanets),
        signs: Array.from(detectedSigns),
        timeframeLabel: windowLabel,
      };
      return {
        matched: true,
        isExcludedHoroscope: false,
        channel: 'transit_forecast',
        transitMeta,
        libraryMatches: matches,
        detectedPlanets: Array.from(detectedPlanets),
        detectedSigns: Array.from(detectedSigns),
        explanation: `Classified dated transit/forecast (${buildTransitMetaSummary(transitMeta)}) in Transits channel.`,
      };
    }

    const transitMeta: KnowledgeApplicabilityTransitMeta = {
      year: null,
      scope: 'evergreen',
      planets: Array.from(detectedPlanets),
      signs: Array.from(detectedSigns),
      timeframeLabel: null,
    };
    return {
      matched: true,
      isExcludedHoroscope: false,
      channel: 'transit_evergreen',
      transitMeta,
      libraryMatches: matches,
      detectedPlanets: Array.from(detectedPlanets),
      detectedSigns: Array.from(detectedSigns),
      explanation: `Classified evergreen transit principle (${buildTransitMetaSummary(transitMeta)}) in Transits channel.`,
    };
  }

  return null;
}

interface ClauseParseOutput {
  matches: ClassifierLibraryMatch[];
  isComprehensiveMulti: boolean;
  multiSubjectType: 'all_houses' | 'all_signs' | 'all_nakshatras' | 'all_ascendants' | null;
  requiredClauses: KnowledgeApplicabilityClause[];
  anyOfClauses: KnowledgeApplicabilityClause[];
  hasFoundationalCue: boolean;
  hasChartGatedMatch: boolean;
  hasTransitConceptMatch: boolean;
  hasAmbiguousConflict: boolean;
  chartScope: KnowledgeApplicabilityChartScope;
  detectedEntities: NonNullable<KnowledgeClassificationEvidence['detectedEntities']>;
}

function parseTextClauses(
  rawText: string,
  tradition: KnowledgeTradition,
  assignmentSource: KnowledgeAssignmentSource
): ClauseParseOutput {
  const matches: ClassifierLibraryMatch[] = [];
  const seenSlugs = new Set<string>();
  const requiredClauses: KnowledgeApplicabilityClause[] = [];
  const requiredClauseKeys = new Set<string>();
  const anyOfClauses: KnowledgeApplicabilityClause[] = [];
  const anyOfClauseKeys = new Set<string>();

  let isComprehensiveMulti = false;
  let multiSubjectType: 'all_houses' | 'all_signs' | 'all_nakshatras' | 'all_ascendants' | null = null;
  let hasChartGatedMatch = false;
  let hasTransitConceptMatch = false;
  let hasAmbiguousConflict = false;

  const detectedPlanets = new Set<string>();
  const detectedHouses = new Set<number>();
  const detectedSigns = new Set<string>();
  const detectedNakshatras = new Set<string>();
  const detectedLordships: Array<{ lordOfHouse: number; inHouse?: number }> = [];
  const detectedDivisionals = new Set<string>();
  const detectedYogas = new Set<string>();
  const detectedDashas: Array<{ level: 'md' | 'ad' | 'pd'; planet: string }> = [];
  const ascendantSignsDetected: string[] = [];
  let ascendantCondition: string | null = null;

  const addMatch = (m: ClassifierLibraryMatch) => {
    const condKey = JSON.stringify(m.condition || {});
    const dedupeKey = `${m.librarySlug}|${m.teachingScope}|${condKey}`;
    if (!seenSlugs.has(dedupeKey)) {
      seenSlugs.add(dedupeKey);
      matches.push(m);
    }
  };

  const addRequiredClause = (c: KnowledgeApplicabilityClause) => {
    const key = JSON.stringify(c);
    if (!requiredClauseKeys.has(key)) {
      requiredClauseKeys.add(key);
      requiredClauses.push(c);
    }
  };

  const addAnyOfClause = (c: KnowledgeApplicabilityClause) => {
    const key = JSON.stringify(c);
    if (!anyOfClauseKeys.has(key)) {
      anyOfClauseKeys.add(key);
      anyOfClauses.push(c);
    }
  };

  const normalizedFull = normalizeAstroText(rawText);
  const hasFoundationalCue = FOUNDATIONAL_PRIMER_CUE_RE.test(normalizedFull);

  // Extract global title-level divisional chart & ascendant context modifiers
  let globalDivisional: string | null = null;
  for (const dm of matchAllFresh(normalizedFull, PRECOMPILED_PATTERNS.divisionalGlobalRe)) {
    const resolved = resolveDivisionalAlias(dm[1]);
    if (resolved) {
      globalDivisional = globalDivisional || resolved;
      detectedDivisionals.add(resolved);
    }
  }

  for (const am of matchAllFresh(normalizedFull, PRECOMPILED_PATTERNS.ascendantConditionRe)) {
    const rawSign = am[1] || am[2] || am[3];
    const resolved = rawSign ? resolveSignAlias(rawSign) : null;
    if (resolved) {
      if (!ascendantSignsDetected.includes(resolved)) {
        ascendantSignsDetected.push(resolved);
      }
      ascendantCondition = ascendantCondition || resolved;
      detectedSigns.add(resolved);
    }
  }

  if (ascendantSignsDetected.length > 1) {
    hasAmbiguousConflict = true;
  }

  const clauseSplitInput = normalizedFull
    .replace(MD_AD_SEP_MERGE_RE, '$1 $2')
    .replace(PLANET_DASH_CONJ_MERGE_RE, (full) => full.replace(/\s*-\s*/g, '-'));
  const clauses = splitAstroClauses(clauseSplitInput);

  for (const originalClause of clauses) {
    let clause = originalClause;
    const clauseMatchesStart = matches.length;
    const clauseRequiredStart = requiredClauses.length;
    const baseCondition: KnowledgeTeachingCondition = {};
    if (ascendantCondition) {
      baseCondition.ascendantSign = ascendantCondition;
    }

    let clauseDivisional = globalDivisional;
    let localDivisionalFound: string | null = null;
    for (const dm of matchAllFresh(clause, PRECOMPILED_PATTERNS.divisionalGlobalRe)) {
      const resolved = resolveDivisionalAlias(dm[1]);
      if (resolved) {
        localDivisionalFound = resolved;
        clauseDivisional = resolved;
        detectedDivisionals.add(resolved);
      }
    }
    if (!localDivisionalFound && EXPLICIT_D1_CHART_RE.test(originalClause)) {
      clauseDivisional = null;
    }
    if (clauseDivisional) {
      baseCondition.divisionalChart = clauseDivisional;
    }

    const defaultScope: KnowledgeTeachingScope = ascendantCondition
      ? 'specialized_conditional'
      : 'direct';

    // Match explicit Ascendant-in-Nakshatra BEFORE ascendantConditionRe strips prefix/sign
    const ascNakMatch = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.ascendantInNakshatraRe);
    clause = ascNakMatch.maskedClause;
    for (const m of ascNakMatch.matches) {
      const inlineAscSign = m[1] ? resolveSignAlias(m[1]) : null;
      const nak = resolveNakshatraAlias(m[2] || m[6] || '');
      const padaNum = Number(m[3] || m[4] || m[5] || m[7] || m[8] || m[9] || 0);
      const effAscSign = inlineAscSign || ascendantCondition;
      if (nak) {
        detectedNakshatras.add(nak);
        hasChartGatedMatch = true;
        if (effAscSign) {
          detectedSigns.add(effAscSign);
        }
        addMatch({
          librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}`,
          teachingScope: effAscSign ? 'specialized_conditional' : defaultScope,
          condition: {
            ...baseCondition,
            ...(effAscSign ? { ascendantSign: effAscSign } : {}),
          },
          assignmentSource,
        });
        if (padaNum >= 1 && padaNum <= 4) {
          addMatch({
            librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}-pada-${padaNum}`,
            teachingScope: effAscSign ? 'specialized_conditional' : defaultScope,
            condition: {
              ...baseCondition,
              ...(effAscSign ? { ascendantSign: effAscSign } : {}),
            },
            assignmentSource,
          });
        }
        if (effAscSign) {
          addMatch({
            librarySlug: `vedic-ascendant-${slugifyAstroEntity(effAscSign)}`,
            teachingScope: 'specialized_conditional',
            condition: {
              ...baseCondition,
              ascendantSign: effAscSign,
            },
            assignmentSource,
          });
        }
        addRequiredClause({
          kind: 'ascendant_nakshatra',
          divisionalChart: clauseDivisional || 'D1',
          nakshatra: nak,
          ...(padaNum >= 1 && padaNum <= 4 ? { pada: padaNum } : {}),
          ...(effAscSign ? { ascendantSign: effAscSign } : {}),
        });
      }
    }

    // Strip ascendant condition suffix/prefix inside clause so it doesn't confuse placement regexes
    clause = clause.replace(PRECOMPILED_PATTERNS.ascendantConditionRe, (full) => ' '.repeat(full.length));

    if (ascendantCondition) {
      addRequiredClause({
        kind: clauseDivisional === 'D9' ? 'divisional_ascendant' : 'ascendant',
        divisionalChart: clauseDivisional || 'D1',
        ascendantSign: ascendantCondition,
      });
    }

    // -------------------------------------------------------------------------
    // 0. Multi-Subject Comprehensive Surveys (MUST mask BEFORE single rules!)
    //    Guarantees ZERO single-house leakage (e.g. "12" never becomes House 12)
    // -------------------------------------------------------------------------
    const anyOfCountBefore = anyOfClauses.length;
    const lordMulti = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.houseLordInMultiHousesRe);
    clause = lordMulti.maskedClause;
    for (const m of lordMulti.matches) {
      const rawHouse = m[1] || m[2] || '';
      const lordOfH = rawHouse ? resolveHouseToken(rawHouse) : 1;
      isComprehensiveMulti = true;
      multiSubjectType = multiSubjectType || 'all_houses';
      if (lordOfH) detectedHouses.add(lordOfH);

      if (clauseDivisional) {
        addMatch({
          librarySlug: `vedic-divisional-${slugifyAstroEntity(clauseDivisional)}`,
          teachingScope: 'comprehensive_multi',
          condition: { ...baseCondition, divisionalChart: clauseDivisional },
          assignmentSource,
          editorialNote: `${clauseDivisional} multi-house lordship survey`,
        });
      } else if (lordOfH === 1 || !rawHouse) {
        addMatch({
          librarySlug: 'vedic-ascendant-foundations',
          teachingScope: 'comprehensive_multi',
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: 'Ascendant Lord in 12 houses survey',
        });
      } else if (lordOfH) {
        addMatch({
          librarySlug: `vedic-house-${houseNumberToOrdinal(lordOfH)}`,
          teachingScope: 'comprehensive_multi',
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: `${houseNumberToOrdinal(lordOfH)} Lord in 12 houses survey`,
        });
      }
    }

    const all12 = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetAll12HousesRe);
    clause = all12.maskedClause;
    for (const m of all12.matches) {
      const planet = resolvePlanetAlias(m[1] || m[2] || m[3] || '');
      if (planet) {
        detectedPlanets.add(planet);
        isComprehensiveMulti = true;
        multiSubjectType = multiSubjectType || 'all_houses';
        const pSlug = slugifyAstroEntity(planet);
        if (clauseDivisional) {
          addMatch({
            librarySlug: `vedic-divisional-${slugifyAstroEntity(clauseDivisional)}`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition, divisionalChart: clauseDivisional },
            assignmentSource,
          });
        } else if (tradition !== 'western' && !WESTERN_OUTER_SET.has(planet)) {
          addMatch({
            librarySlug: `vedic-planet-${pSlug}`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
            editorialNote: `${planet} across 12 houses overview`,
          });
        } else {
          addMatch({
            librarySlug: 'western-transit-principles',
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

    const allNaks = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.allNakshatrasSurveyRe);
    clause = allNaks.maskedClause;
    for (const m of allNaks.matches) {
      const subjPlanet = m[1] ? resolvePlanetAlias(m[1]) : null;
      const rawSubjHouse = m[2] || '';
      const fullSpan = m[0] || '';
      const subjHouse = rawSubjHouse
        ? resolveHouseToken(rawSubjHouse)
        : /\b(?:ascendant|lagna|chart)\s+(?:lord|ruler)|lagnesh\b/i.test(fullSpan)
        ? 1
        : null;
      isComprehensiveMulti = true;
      multiSubjectType = multiSubjectType || 'all_nakshatras';

      if (subjPlanet) {
        detectedPlanets.add(subjPlanet);
        addMatch({
          librarySlug: `vedic-planet-${slugifyAstroEntity(subjPlanet)}`,
          teachingScope: 'comprehensive_multi',
          condition: { ...baseCondition },
          assignmentSource,
        });
      } else if (subjHouse) {
        detectedHouses.add(subjHouse);
        addMatch({
          librarySlug:
            subjHouse === 1
              ? 'vedic-ascendant-foundations'
              : `vedic-house-${houseNumberToOrdinal(subjHouse)}`,
          teachingScope: 'comprehensive_multi',
          condition: { ...baseCondition },
          assignmentSource,
        });
      } else {
        addMatch({
          librarySlug: 'vedic-concept-panchang-elements',
          teachingScope: 'comprehensive_multi',
          condition: { ...baseCondition },
          assignmentSource,
        });
      }
    }

    const allAscOrSigns = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.allAscendantsOrSignsSurveyRe);
    clause = allAscOrSigns.maskedClause;
    for (const m of allAscOrSigns.matches) {
      const targetWord = (m[1] || '').toLowerCase();
      isComprehensiveMulti = true;
      const isAsc = targetWord.includes('ascendant') || targetWord.includes('lagna') || targetWord.includes('rising');
      multiSubjectType = multiSubjectType || (isAsc ? 'all_ascendants' : 'all_signs');
      addMatch({
        librarySlug: isAsc ? 'vedic-ascendant-foundations' : 'vedic-concept-birth-chart-basics',
        teachingScope: 'comprehensive_multi',
        condition: { ...baseCondition },
        assignmentSource,
      });
    }

    const allPlanets = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.allPlanetsInHouseRe);
    clause = allPlanets.maskedClause;
    for (const m of allPlanets.matches) {
      const house = resolveHouseToken(m[1] || '');
      if (house) {
        detectedHouses.add(house);
        isComprehensiveMulti = true;
        multiSubjectType = multiSubjectType || 'all_houses';
        const ord = houseNumberToOrdinal(house);
        addMatch({
          librarySlug: `vedic-house-${ord}`,
          teachingScope: 'comprehensive_multi',
          condition: { ...baseCondition },
          assignmentSource,
        });
      }
    }

    // Enumerated 2-4 houses like "Mars in 6th, 8th & 12th Houses" -> anyOfClauses
    const multiHouses = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetMultiHousesRe);
    clause = multiHouses.maskedClause;
    for (const m of multiHouses.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const listStr = m[2] || '';
      if (planet && listStr) {
        const houseTokens = matchAllFresh(listStr, INDIVIDUAL_HOUSE_TOKEN_RE);
        const nums = Array.from(
          new Set(
            houseTokens
              .map((ht) => resolveHouseToken(ht[1] || ''))
              .filter((n): n is number => n !== null && n >= 1 && n <= 12)
          )
        );
        if (nums.length >= 2) {
          detectedPlanets.add(planet);
          isComprehensiveMulti = true;
          hasChartGatedMatch = true;
          const pSlug = slugifyAstroEntity(planet);
          const useWestern = tradition === 'western' || WESTERN_OUTER_SET.has(planet);
          for (const h of nums) {
            detectedHouses.add(h);
            const ord = houseNumberToOrdinal(h);
            addMatch({
              librarySlug: `${useWestern ? 'western' : 'vedic'}-${pSlug}-in-${ord}-house`,
              teachingScope: 'comprehensive_multi',
              condition: { ...baseCondition },
              assignmentSource,
            });
            addAnyOfClause({
              kind: 'planet_house',
              divisionalChart: clauseDivisional || 'D1',
              planet,
              house: h,
            });
          }
        }
      }
    }

    const multiMatchedInSection0 =
      lordMulti.matches.length > 0 ||
      all12.matches.length > 0 ||
      allNaks.matches.length > 0 ||
      allAscOrSigns.matches.length > 0 ||
      allPlanets.matches.length > 0;
    const isSurveyClause = isComprehensiveMultiSurveyTitle(originalClause);

    if (!multiMatchedInSection0 && anyOfClauses.length === anyOfCountBefore && isSurveyClause) {
      isComprehensiveMulti = true;
      multiSubjectType = multiSubjectType || 'all_houses';

      const condM = matchAllFresh(clause, PRECOMPILED_PATTERNS.conditionGlobalRe)
        .map((cm) => resolveConditionAlias(cm[1] || ''))
        .find((c): c is string => Boolean(c));

      const conjSurveyMatches = extractPlanetConjunctionMatches(originalClause);
      let emittedConjSurvey = false;
      if (conjSurveyMatches.length > 0 && tradition !== 'western') {
        const surveyVedicPlanets = conjSurveyMatches[0].planets.filter((p) =>
          VEDIC_PLANET_INDEX.has(p)
        );
        if (surveyVedicPlanets.length >= 2) {
          for (let i = 0; i < surveyVedicPlanets.length; i++) {
            detectedPlanets.add(surveyVedicPlanets[i]);
            for (let j = i + 1; j < surveyVedicPlanets.length; j++) {
              const a = surveyVedicPlanets[i];
              const b = surveyVedicPlanets[j];
              if ((a === 'Rahu' && b === 'Ketu') || (a === 'Ketu' && b === 'Rahu')) continue;
              const ia = VEDIC_PLANET_INDEX.get(a)!;
              const ib = VEDIC_PLANET_INDEX.get(b)!;
              const ordered = ia < ib ? [a, b] : [b, a];
              addMatch({
                librarySlug: `vedic-conjunction-${slugifyAstroEntity(ordered[0])}-${slugifyAstroEntity(ordered[1])}`,
                teachingScope: 'comprehensive_multi',
                condition: { ...baseCondition },
                assignmentSource,
                editorialNote: `${conjSurveyMatches[0].planets.join(' + ')} across all houses survey (Cosmic Library only)`,
              });
              emittedConjSurvey = true;
            }
          }
        }
      }

      if (!emittedConjSurvey) {
        let fallbackSurveySlug = 'vedic-concept-birth-chart-basics';
        if (clauseDivisional) {
          fallbackSurveySlug = `vedic-divisional-${slugifyAstroEntity(clauseDivisional)}`;
        } else if (/\b(?:atmakaraka|atmakarka|amatyakaraka|amatyakarka|darakaraka|darakarka|chara\s+karaka|jaimini\s+karaka)\b/i.test(originalClause)) {
          fallbackSurveySlug = 'vedic-jaimini-karakas';
        } else if (/\b(?:aspects?|drishti)\b/i.test(originalClause)) {
          fallbackSurveySlug = 'vedic-aspects-drishti-basics';
        } else if (condM) {
          fallbackSurveySlug = `vedic-condition-${condM}`;
        } else if (/\b(?:ascendant|lagna)\b/i.test(originalClause)) {
          fallbackSurveySlug = 'vedic-ascendant-foundations';
        }

        addMatch({
          librarySlug: fallbackSurveySlug,
          teachingScope: 'comprehensive_multi',
          condition: {
            ...baseCondition,
            ...(clauseDivisional ? { divisionalChart: clauseDivisional } : {}),
          },
          assignmentSource,
          editorialNote: 'Comprehensive multi-house / multi-planet survey (Cosmic Library only)',
        });
      }
    }

    // If this clause is a multi-house / multi-planet survey (and NOT an explicit 2-4 house anyOf clause),
    // skip Rules 1–11 so zero single-house, lordship, Jaimini, or condition clauses leak!
    if ((multiMatchedInSection0 || isSurveyClause) && anyOfClauses.length === anyOfCountBefore) {
      continue;
    }

    // -------------------------------------------------------------------------
    // 1. Explicit OR Alternatives ("Jupiter in 5th or 9th House", "Aries or Scorpio Ascendant")
    // -------------------------------------------------------------------------
    const orHouses = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetOrHousesRe);
    clause = orHouses.maskedClause;
    for (const m of orHouses.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const h1 = resolveHouseToken(m[2] || '');
      const h2 = resolveHouseToken(m[3] || '');
      if (planet && h1 && h2 && h1 !== h2) {
        detectedPlanets.add(planet);
        detectedHouses.add(h1);
        detectedHouses.add(h2);
        hasChartGatedMatch = true;
        const pSlug = slugifyAstroEntity(planet);
        const prefix = tradition === 'western' || WESTERN_OUTER_SET.has(planet) ? 'western' : 'vedic';
        for (const h of [h1, h2]) {
          addMatch({
            librarySlug: clauseDivisional
              ? buildDivisionalPlacementSlug(clauseDivisional, planet, { house: h })
              : `${prefix}-${pSlug}-in-${houseNumberToOrdinal(h)}-house`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addAnyOfClause({
            kind: clauseDivisional ? 'divisional_placement' : 'planet_house',
            divisionalChart: clauseDivisional || 'D1',
            planet,
            house: h,
          });
        }
      }
    }

    const orSigns = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetOrSignsRe);
    clause = orSigns.maskedClause;
    for (const m of orSigns.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const s1 = resolveSignAlias(m[2] || '');
      const s2 = resolveSignAlias(m[3] || '');
      if (planet && s1 && s2 && s1 !== s2) {
        detectedPlanets.add(planet);
        detectedSigns.add(s1);
        detectedSigns.add(s2);
        hasChartGatedMatch = true;
        const pSlug = slugifyAstroEntity(planet);
        const prefix = tradition === 'western' || WESTERN_OUTER_SET.has(planet) ? 'western' : 'vedic';
        for (const s of [s1, s2]) {
          addMatch({
            librarySlug: clauseDivisional
              ? buildDivisionalPlacementSlug(clauseDivisional, planet, { sign: s })
              : `${prefix}-${pSlug}-in-${slugifyAstroEntity(s)}`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addAnyOfClause({
            kind: clauseDivisional ? 'divisional_placement' : 'planet_sign',
            divisionalChart: clauseDivisional || 'D1',
            planet,
            sign: s,
          });
        }
      }
    }

    const orAsc = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.ascendantOrSignsRe);
    clause = orAsc.maskedClause;
    for (const m of orAsc.matches) {
      const s1 = resolveSignAlias(m[1] || '');
      const s2 = resolveSignAlias(m[2] || '');
      if (s1 && s2 && s1 !== s2) {
        detectedSigns.add(s1);
        detectedSigns.add(s2);
        hasChartGatedMatch = true;
        for (const s of [s1, s2]) {
          addMatch({
            librarySlug: clauseDivisional === 'D9'
              ? `vedic-d9-ascendant-${slugifyAstroEntity(s)}`
              : tradition === 'western'
              ? `western-rising-${slugifyAstroEntity(s)}`
              : `vedic-ascendant-${slugifyAstroEntity(s)}`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addAnyOfClause({
            kind: clauseDivisional === 'D9' ? 'divisional_ascendant' : 'ascendant',
            divisionalChart: clauseDivisional || 'D1',
            ascendantSign: s,
            sign: s,
          });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 1B. Planetary Conditions & Functional Roles (mask ONLY condition/role tokens so Planet remains available for Rules 2-10!)
    // -------------------------------------------------------------------------
    const emitPlanetConditionMatch = (planet: string, condKey: string) => {
      detectedPlanets.add(planet);
      hasChartGatedMatch = true;

      if (tradition === 'western' || WESTERN_OUTER_SET.has(planet)) {
        if (condKey === 'retrogression') {
          addMatch({ librarySlug: 'western-condition-retrograde', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
        } else if (condKey === 'combustion') {
          addMatch({ librarySlug: 'western-condition-cazimi-combust', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
        }
        addRequiredClause({ kind: 'condition', divisionalChart: clauseDivisional || 'D1', planet, condition: condKey });
        return;
      }

      const pSlug = slugifyAstroEntity(planet);
      if (condKey === 'exaltation') {
        addMatch({ librarySlug: `vedic-condition-exalted-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'debilitation') {
        addMatch({ librarySlug: `vedic-condition-debilitated-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'combustion' && COMBUST_PLANETS.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-combust-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'retrogression' && RETROGRADE_PLANETS.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-retrograde-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'own-sign' && CLASSICAL_SEVEN_SET.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-own-sign-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'vargottama' && VEDIC_PLANET_INDEX.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-vargottama-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'gandanta' && VEDIC_PLANET_INDEX.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-gandanta-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'mrityu-bhaga' && VEDIC_PLANET_INDEX.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-mrityu-bhaga-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'pushkara' && VEDIC_PLANET_INDEX.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-pushkara-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'graha-yuddha' && RETROGRADE_PLANETS.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-graha-yuddha-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else if (condKey === 'neecha-bhanga' && CLASSICAL_SEVEN_SET.has(planet)) {
        addMatch({ librarySlug: `vedic-condition-neecha-bhanga-${pSlug}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      } else {
        addMatch({ librarySlug: `vedic-condition-${condKey}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      }

      addRequiredClause({
        kind: 'condition',
        divisionalChart: clauseDivisional || 'D1',
        planet,
        condition: condKey,
      });
    };

    // Guard: never let "Neecha Bhanga Raja Yoga" or "Yogakaraka" without planet trigger anything here;
    // conditionWithPlanetRe requires a planet adjacent to condition.
    const condPlanetRawMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.conditionWithPlanetRe);
    if (condPlanetRawMatches.length > 0) {
      const condRanges: Array<[number, number]> = [];
      for (const m of condPlanetRawMatches) {
        const rawCond = m[1] || m[4] || '';
        const rawPlanet = m[2] || m[3] || '';
        const condKey = resolveConditionAlias(rawCond);
        const planet = resolvePlanetAlias(rawPlanet);
        if (!condKey || !planet) continue;
        emitPlanetConditionMatch(planet, condKey);
        if (m.index !== undefined) {
          const full = m[0] || '';
          if (m[1] && m[2]) {
            // "<Condition> <Planet>" -> mask only <Condition>, keep <Planet>
            condRanges.push([m.index, m.index + m[1].length]);
          } else if (m[3] && m[4]) {
            // "<Planet> (?:in )?<Condition>" -> mask after <Planet>, keep <Planet>
            condRanges.push([m.index + m[3].length, m.index + full.length]);
          }
        }
      }
      clause = maskRanges(clause, condRanges);
    }

    const extCondMatches = extractExtendedPlanetConditionMatches(clause, { preserveSpacing: true });
    if (extCondMatches.length > 0) {
      clause = maskRanges(
        clause,
        extCondMatches.map((em) => [em.maskStart, em.maskEnd])
      );
      for (const em of extCondMatches) {
        emitPlanetConditionMatch(em.planet, em.conditionKey);
      }
    }

    const rolePlanetRawMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.functionalRoleWithPlanetRe);
    if (rolePlanetRawMatches.length > 0) {
      const roleRanges: Array<[number, number]> = [];
      for (const m of rolePlanetRawMatches) {
        const rawRole = (m[1] || m[4] || '').toLowerCase().trim();
        const rawPlanet = m[2] || m[3] || '';
        const planet = resolvePlanetAlias(rawPlanet);
        if (!rawRole || !planet || !VEDIC_PLANET_INDEX.has(planet)) continue;

        detectedPlanets.add(planet);
        hasChartGatedMatch = true;
        const pSlug = slugifyAstroEntity(planet);
        const canonicalRole = rawRole.startsWith('badhak')
          ? 'badhaka'
          : rawRole.replace(/\s+/g, '_');

        if (canonicalRole === 'yogakaraka' && CLASSICAL_SEVEN_SET.has(planet)) {
          addMatch({
            librarySlug: `vedic-role-yogakaraka-${pSlug}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
          addMatch({
            librarySlug: 'vedic-role-yogakaraka',
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        } else if (canonicalRole === 'maraka' || canonicalRole === 'badhaka') {
          addMatch({
            librarySlug: `vedic-role-${canonicalRole}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        } else {
          addMatch({
            librarySlug: 'vedic-concept-functional-nature',
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }

        addRequiredClause({
          kind: 'special_condition',
          divisionalChart: 'D1',
          planet,
          functionalRole: canonicalRole,
        });

        if (m.index !== undefined) {
          const full = m[0] || '';
          if (m[1] && m[2]) {
            roleRanges.push([m.index, m.index + m[1].length]);
          } else if (m[3] && m[4]) {
            roleRanges.push([m.index + m[3].length, m.index + full.length]);
          }
        }
      }
      clause = maskRanges(clause, roleRanges);
    }

    // -------------------------------------------------------------------------
    // 2. Divisional Ascendant & Explicit Divisional Placement (strictly isolated from D1)
    // -------------------------------------------------------------------------
    const divAsc = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.divisionalAscendantRe);
    clause = divAsc.maskedClause;
    for (const m of divAsc.matches) {
      const dRaw = m[1] || m[4] || m[6] || '';
      const sRaw = m[2] || m[3] || m[5] || '';
      const dChart = resolveDivisionalAlias(dRaw) || clauseDivisional || 'D9';
      const sign = resolveSignAlias(sRaw);
      if (sign && dChart) {
        detectedSigns.add(sign);
        detectedDivisionals.add(dChart);
        hasChartGatedMatch = true;
        const cond: KnowledgeTeachingCondition = { ...baseCondition, divisionalChart: dChart };
        if (dChart === 'D9') {
          addMatch({
            librarySlug: `vedic-d9-ascendant-${slugifyAstroEntity(sign)}`,
            teachingScope: defaultScope,
            condition: cond,
            assignmentSource,
          });
        }
        addMatch({
          librarySlug: `vedic-divisional-${slugifyAstroEntity(dChart)}`,
          teachingScope: defaultScope,
          condition: cond,
          assignmentSource,
        });
        addRequiredClause({
          kind: 'divisional_ascendant',
          divisionalChart: dChart,
          ascendantSign: sign,
          sign,
        });
      }
    }

    const divPlace = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.divisionalPlanetHouseRe);
    clause = divPlace.maskedClause;
    for (const m of divPlace.matches) {
      const planet = resolvePlanetAlias(m[1]);
      const house = resolveHouseToken(m[2] || m[3] || '');
      const dChart = resolveDivisionalAlias(m[4] || '') || clauseDivisional || 'D9';
      if (planet && house) {
        detectedPlanets.add(planet);
        detectedHouses.add(house);
        detectedDivisionals.add(dChart);
        hasChartGatedMatch = true;
        const cond: KnowledgeTeachingCondition = { ...baseCondition, divisionalChart: dChart };
        addMatch({
          librarySlug: buildDivisionalPlacementSlug(dChart, planet, { house }),
          teachingScope: defaultScope,
          condition: cond,
          assignmentSource,
        });
        addMatch({
          librarySlug: `vedic-divisional-${slugifyAstroEntity(dChart)}`,
          teachingScope: defaultScope,
          condition: cond,
          assignmentSource,
        });
        addRequiredClause({
          kind: 'divisional_placement',
          divisionalChart: dChart,
          planet,
          house,
        });
      }
    }

    // -------------------------------------------------------------------------
    // 3. Aspects & Drishti (MUST run before planet_house!)
    // -------------------------------------------------------------------------
    const westernAspects = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.westernAspectBetweenPlanetsRe);
    clause = westernAspects.maskedClause;
    for (const m of westernAspects.matches) {
      const p1 = resolvePlanetAlias(m[1] || '');
      const leftHouse = m[2] ? resolveHouseToken(m[2]) : null;
      const aspectType = resolveWesternAspectToken(m[3] || '');
      const p2 = resolvePlanetAlias(m[4] || '');
      if (p1 && aspectType && p2) {
        detectedPlanets.add(p1);
        detectedPlanets.add(p2);
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: `western-aspect-${slugifyAstroEntity(aspectType)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: `${p1} ${aspectType} ${p2}`,
        });
        addRequiredClause({
          kind: 'aspect',
          divisionalChart: 'D1',
          planet: p1,
          targetPlanet: p2,
          aspectType,
        });
        if (leftHouse) {
          detectedHouses.add(leftHouse);
          addMatch({
            librarySlug: `western-${slugifyAstroEntity(p1)}-in-${houseNumberToOrdinal(leftHouse)}-house`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'planet_house',
            divisionalChart: 'D1',
            planet: p1,
            house: leftHouse,
          });
        }
      }
    }

    const aspectToPlanetMatches = extractVedicAspectToPlanetMatches(clause, { preserveSpacing: true });
    if (aspectToPlanetMatches.length > 0) {
      clause = maskRanges(
        clause,
        aspectToPlanetMatches.map((am) => [am.start, am.end])
      );
      for (const am of aspectToPlanetMatches) {
        const hasExtraQual = Boolean(
          am.sourceHouse || am.sourceSign || am.targetHouse || am.targetSign
        );
        const aspScope: KnowledgeTeachingScope =
          hasExtraQual || ascendantCondition ? 'specialized_conditional' : defaultScope;
        detectedPlanets.add(am.planet);
        detectedPlanets.add(am.targetPlanet);
        if (am.sourceHouse) detectedHouses.add(am.sourceHouse);
        if (am.sourceSign) detectedSigns.add(am.sourceSign);
        if (am.targetHouse) detectedHouses.add(am.targetHouse);
        if (am.targetSign) detectedSigns.add(am.targetSign);
        hasChartGatedMatch = true;

        if (
          VEDIC_PLANET_INDEX.has(am.planet) &&
          VEDIC_PLANET_INDEX.has(am.targetPlanet) &&
          tradition !== 'western'
        ) {
          addMatch({
            librarySlug: `vedic-aspect-${slugifyAstroEntity(am.planet)}-on-${slugifyAstroEntity(am.targetPlanet)}`,
            teachingScope: aspScope,
            condition: { ...baseCondition },
            assignmentSource,
            editorialNote: `${am.planet} aspecting ${am.targetPlanet}${am.targetHouse ? ` in H${am.targetHouse}` : ''}${am.targetSign ? ` in ${am.targetSign}` : ''}`,
          });
        } else {
          addMatch({
            librarySlug: SPECIAL_ASPECT_SLUG_MAP.get(am.planet) || 'vedic-aspects-drishti-basics',
            teachingScope: aspScope,
            condition: { ...baseCondition },
            assignmentSource,
            editorialNote: `${am.planet} aspecting ${am.targetPlanet}`,
          });
        }

        const effAspDiv = clauseDivisional || 'D1';
        addRequiredClause({
          kind: 'aspect',
          divisionalChart: effAspDiv,
          planet: am.planet,
          targetPlanet: am.targetPlanet,
          ...(am.targetHouse ? { targetHouse: am.targetHouse } : {}),
          ...(am.targetSign ? { sign: am.targetSign } : {}),
        });

        const useWesternSrc = tradition === 'western' || WESTERN_OUTER_SET.has(am.planet);
        const srcPrefix = useWesternSrc ? 'western' : 'vedic';
        if (am.sourceHouse) {
          addMatch({
            librarySlug: `${srcPrefix}-${slugifyAstroEntity(am.planet)}-in-${houseNumberToOrdinal(am.sourceHouse)}-house`,
            teachingScope: 'specialized_conditional',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'planet_house',
            divisionalChart: effAspDiv,
            planet: am.planet,
            house: am.sourceHouse,
          });
        }
        if (am.sourceSign) {
          addMatch({
            librarySlug: `${srcPrefix}-${slugifyAstroEntity(am.planet)}-in-${slugifyAstroEntity(am.sourceSign)}`,
            teachingScope: 'specialized_conditional',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'planet_sign',
            divisionalChart: effAspDiv,
            planet: am.planet,
            sign: am.sourceSign,
          });
        }

        const useWesternTgt = tradition === 'western' || WESTERN_OUTER_SET.has(am.targetPlanet);
        const tgtPrefix = useWesternTgt ? 'western' : 'vedic';
        if (am.targetHouse) {
          addMatch({
            librarySlug: `${tgtPrefix}-${slugifyAstroEntity(am.targetPlanet)}-in-${houseNumberToOrdinal(am.targetHouse)}-house`,
            teachingScope: 'specialized_conditional',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'planet_house',
            divisionalChart: effAspDiv,
            planet: am.targetPlanet,
            house: am.targetHouse,
          });
        }
        if (am.targetSign) {
          addMatch({
            librarySlug: `${tgtPrefix}-${slugifyAstroEntity(am.targetPlanet)}-in-${slugifyAstroEntity(am.targetSign)}`,
            teachingScope: 'specialized_conditional',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'planet_sign',
            divisionalChart: effAspDiv,
            planet: am.targetPlanet,
            sign: am.targetSign,
          });
        }
      }
    }

    const aspectToHouse = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.vedicAspectToHouseRe);
    clause = aspectToHouse.maskedClause;
    for (const m of aspectToHouse.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const targetHouse = resolveHouseToken(m[2] || '');
      if (planet && targetHouse) {
        detectedPlanets.add(planet);
        detectedHouses.add(targetHouse);
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: SPECIAL_ASPECT_SLUG_MAP.get(planet) || 'vedic-aspects-drishti-basics',
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: `${planet} aspecting ${houseNumberToOrdinal(targetHouse)} House`,
        });
        addRequiredClause({
          kind: 'aspect',
          divisionalChart: clauseDivisional || 'D1',
          planet,
          targetHouse,
        });
      }
    }

    const ordinalAspect = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.vedicOrdinalAspectOfPlanetRe);
    clause = ordinalAspect.maskedClause;
    for (const m of ordinalAspect.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const targetHouse = m[2] ? resolveHouseToken(m[2]) : null;
      if (planet) {
        detectedPlanets.add(planet);
        if (targetHouse) detectedHouses.add(targetHouse);
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: SPECIAL_ASPECT_SLUG_MAP.get(planet) || 'vedic-aspects-drishti-basics',
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: targetHouse
            ? `${planet} aspect on ${houseNumberToOrdinal(targetHouse)} House`
            : `${planet} planetary aspect`,
        });
        addRequiredClause({
          kind: 'aspect',
          divisionalChart: clauseDivisional || 'D1',
          planet,
          ...(targetHouse ? { targetHouse } : {}),
        });
      }
    }

    // -------------------------------------------------------------------------
    // 3B. Varga Lord -> D1 Nakshatra & Cross-Varga Lordship (must run BEFORE standard house lordship)
    // -------------------------------------------------------------------------
    const vargaLordNak = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.vargaLordD1NakshatraRe);
    clause = vargaLordNak.maskedClause;
    for (const m of vargaLordNak.matches) {
      const vChart = resolveDivisionalAlias(m[1] || '');
      const vHouse = resolveHouseToken(m[2] || m[3] || '');
      const nak = resolveNakshatraAlias(m[4] || '');
      const padaNum = Number(m[5] || m[6] || m[7] || 0);
      if (vChart && vHouse && nak) {
        detectedDivisionals.add(vChart);
        detectedHouses.add(vHouse);
        detectedNakshatras.add(nak);
        hasChartGatedMatch = true;
        const cond: KnowledgeTeachingCondition = { ...baseCondition, divisionalChart: vChart };
        addMatch({
          librarySlug: `vedic-divisional-${slugifyAstroEntity(vChart)}`,
          teachingScope: 'specialized_conditional',
          condition: cond,
          assignmentSource,
          editorialNote: `${vChart} ${houseNumberToOrdinal(vHouse)} lord in ${nak}`,
        });
        addMatch({
          librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}`,
          teachingScope: 'specialized_conditional',
          condition: cond,
          assignmentSource,
        });
        addRequiredClause({
          kind: 'varga_lord_d1_nakshatra',
          divisionalChart: vChart,
          lordOfHouse: vHouse,
          vargaHouse: vHouse,
          nakshatra: nak,
          ...(padaNum >= 1 && padaNum <= 4 ? { pada: padaNum } : {}),
        });
      }
    }

    const crossVargaLord = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.crossVargaLordRe);
    clause = crossVargaLord.maskedClause;
    // Cross-varga lordship loop: also support D1 Lagna Lord when m[1]/m[2] omitted
    for (const m of crossVargaLord.matches) {
      const lordOfH = m[1] || m[2] ? resolveHouseToken(m[1] || m[2] || '') : 1;
      const vHouse = resolveHouseToken(m[3] || m[4] || m[5] || '');
      const targetVarga = resolveDivisionalAlias(m[6] || '');
      if (lordOfH && vHouse && targetVarga) {
        detectedDivisionals.add(targetVarga);
        detectedHouses.add(lordOfH);
        detectedHouses.add(vHouse);
        detectedLordships.push({ lordOfHouse: lordOfH, inHouse: vHouse });
        hasChartGatedMatch = true;
        const cond: KnowledgeTeachingCondition = { ...baseCondition, divisionalChart: targetVarga };
        addMatch({
          librarySlug: `vedic-divisional-${slugifyAstroEntity(targetVarga)}`,
          teachingScope: 'specialized_conditional',
          condition: cond,
          assignmentSource,
          editorialNote: `D1 ${houseNumberToOrdinal(lordOfH)} lord in ${houseNumberToOrdinal(vHouse)} of ${targetVarga}`,
        });
        addRequiredClause({
          kind: 'cross_varga_lord',
          divisionalChart: 'D1',
          targetVarga,
          lordOfHouse: lordOfH,
          vargaHouse: vHouse,
        });
      }
    }

    // -------------------------------------------------------------------------
    // 4. House Lordship & Ascendant Lord Placements (with Sign, Planet & Divisional isolation)
    // -------------------------------------------------------------------------
    const lordshipMatches = extractHouseLordshipMatches(clause, { preserveSpacing: true });
    if (lordshipMatches.length > 0) {
      clause = maskRanges(
        clause,
        lordshipMatches.map((lm) => [lm.start, lm.end])
      );
      for (const lm of lordshipMatches) {
        const effLordDiv = lm.divisionalChart || clauseDivisional;
        detectedHouses.add(lm.lordOfHouse);
        if (lm.inHouse) detectedHouses.add(lm.inHouse);
        if (lm.sign) detectedSigns.add(lm.sign);
        if (lm.planet) detectedPlanets.add(lm.planet);
        if (effLordDiv) detectedDivisionals.add(effLordDiv);
        detectedLordships.push({
          lordOfHouse: lm.lordOfHouse,
          ...(lm.inHouse ? { inHouse: lm.inHouse } : {}),
        });
        hasChartGatedMatch = true;

        const hasExtraQualifier = Boolean(lm.sign || lm.planet || ascendantCondition);
        const lordScope: KnowledgeTeachingScope = hasExtraQualifier
          ? 'specialized_conditional'
          : defaultScope;
        const cond: KnowledgeTeachingCondition = {
          ...baseCondition,
          ...(effLordDiv ? { divisionalChart: effLordDiv } : {}),
          ...(lm.sign ? { customCondition: `In ${lm.sign}` } : {}),
        };

        if (effLordDiv && effLordDiv !== 'D1') {
          if (effLordDiv === 'D9' && lm.lordOfHouse === 1 && lm.inHouse) {
            addMatch({
              librarySlug: `vedic-d9-ascendant-lord-in-${houseNumberToOrdinal(lm.inHouse)}-house`,
              teachingScope: lordScope,
              condition: cond,
              assignmentSource,
            });
          }
          addMatch({
            librarySlug: `vedic-divisional-${slugifyAstroEntity(effLordDiv)}`,
            teachingScope: lordScope,
            condition: cond,
            assignmentSource,
            ...(lm.inHouse || lm.sign
              ? {
                  editorialNote: `${effLordDiv} ${houseNumberToOrdinal(lm.lordOfHouse)} lord${lm.inHouse ? ` in H${lm.inHouse}` : ''}${lm.sign ? ` in ${lm.sign}` : ''}`,
                }
              : {}),
          });
          addRequiredClause({
            kind: 'divisional_lordship',
            divisionalChart: effLordDiv,
            lordOfHouse: lm.lordOfHouse,
            ...(lm.inHouse ? { inHouse: lm.inHouse } : {}),
            ...(lm.sign ? { sign: lm.sign } : {}),
            ...(lm.planet ? { planet: lm.planet } : {}),
          });
        } else {
          if (lm.inHouse) {
            if (lm.lordOfHouse === 1) {
              addMatch({
                librarySlug: `vedic-ascendant-lord-in-${houseNumberToOrdinal(lm.inHouse)}-house`,
                teachingScope: lordScope,
                condition: cond,
                assignmentSource,
              });
            }
            if (!lm.isAscendantLord) {
              addMatch({
                librarySlug: `vedic-${houseNumberToOrdinal(lm.lordOfHouse)}-lord-in-${houseNumberToOrdinal(lm.inHouse)}-house`,
                teachingScope: lordScope,
                condition: cond,
                assignmentSource,
              });
            }
          } else {
            addMatch({
              librarySlug:
                lm.lordOfHouse === 1
                  ? 'vedic-ascendant-foundations'
                  : `vedic-house-${houseNumberToOrdinal(lm.lordOfHouse)}`,
              teachingScope: 'specialized_conditional',
              condition: cond,
              assignmentSource,
            });
          }
          addRequiredClause({
            kind: lm.lordOfHouse === 1 ? 'ascendant_lord' : 'house_lordship',
            divisionalChart: 'D1',
            lordOfHouse: lm.lordOfHouse,
            ...(lm.inHouse ? { inHouse: lm.inHouse } : {}),
            ...(lm.sign ? { sign: lm.sign } : {}),
            ...(lm.planet ? { planet: lm.planet } : {}),
          });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 5. Dasha & Transit Timing Principles (MD+AD before standalone MD/AD)
    // -------------------------------------------------------------------------
    const mdAd = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.mdAndAdRe);
    clause = mdAd.maskedClause;
    for (const m of mdAd.matches) {
      const mdP = resolvePlanetAlias(m[1] || '');
      const adP = resolvePlanetAlias(m[2] || '');
      if (mdP && adP && VEDIC_PLANET_INDEX.has(mdP) && VEDIC_PLANET_INDEX.has(adP)) {
        detectedPlanets.add(mdP);
        detectedPlanets.add(adP);
        detectedDashas.push({ level: 'md', planet: mdP }, { level: 'ad', planet: adP });
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: `vedic-dasha-${slugifyAstroEntity(mdP)}-md-${slugifyAstroEntity(adP)}-ad`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
        addRequiredClause({
          kind: 'mahadasha_antardasha',
          divisionalChart: 'D1',
          dashaPlanet: mdP,
          antardashaPlanet: adP,
        });
      }
    }

    const adInMd = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.adInMdRe);
    clause = adInMd.maskedClause;
    for (const m of adInMd.matches) {
      const adP = resolvePlanetAlias(m[1] || '');
      const mdP = resolvePlanetAlias(m[2] || '');
      if (mdP && adP && VEDIC_PLANET_INDEX.has(mdP) && VEDIC_PLANET_INDEX.has(adP)) {
        detectedPlanets.add(mdP);
        detectedPlanets.add(adP);
        detectedDashas.push({ level: 'md', planet: mdP }, { level: 'ad', planet: adP });
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: `vedic-dasha-${slugifyAstroEntity(mdP)}-md-${slugifyAstroEntity(adP)}-ad`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
        addRequiredClause({
          kind: 'mahadasha_antardasha',
          divisionalChart: 'D1',
          dashaPlanet: mdP,
          antardashaPlanet: adP,
        });
      }
    }

    const standaloneMd = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.standaloneMdRe);
    clause = standaloneMd.maskedClause;
    for (const m of standaloneMd.matches) {
      const p = resolvePlanetAlias(m[1] || '');
      if (p && VEDIC_PLANET_INDEX.has(p)) {
        detectedPlanets.add(p);
        detectedDashas.push({ level: 'md', planet: p });
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: `vedic-mahadasha-${slugifyAstroEntity(p)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
        addRequiredClause({
          kind: 'mahadasha',
          divisionalChart: 'D1',
          dashaPlanet: p,
        });
      }
    }

    const standaloneAd = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.standaloneAdRe);
    clause = standaloneAd.maskedClause;
    for (const m of standaloneAd.matches) {
      const p = resolvePlanetAlias(m[1] || '');
      if (p && VEDIC_PLANET_INDEX.has(p)) {
        detectedPlanets.add(p);
        detectedDashas.push({ level: 'ad', planet: p });
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: 'vedic-pratyantardasha-principles',
          teachingScope: 'specialized_conditional',
          condition: { ...baseCondition, customCondition: `Antardasha: ${p}` },
          assignmentSource,
          editorialNote: `${p} Antardasha (sub-period)`,
        });
        addRequiredClause({
          kind: 'mahadasha_antardasha',
          divisionalChart: 'D1',
          antardashaPlanet: p,
        });
      }
    }

    const standaloneDasha = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.standaloneDashaRe);
    clause = standaloneDasha.maskedClause;
    for (const m of standaloneDasha.matches) {
      const p = resolvePlanetAlias(m[1] || '');
      if (p && VEDIC_PLANET_INDEX.has(p)) {
        detectedPlanets.add(p);
        detectedDashas.push({ level: 'md', planet: p });
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: `vedic-mahadasha-${slugifyAstroEntity(p)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
        addRequiredClause({
          kind: 'mahadasha',
          divisionalChart: 'D1',
          dashaPlanet: p,
        });
      }
    }

    if (DASHA_SANDHI_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-dasha-sandhi', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (VIMSHOTTARI_CONCEPT_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-pratyantardasha-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }

    if (SADE_SATI_RE.test(clause)) {
      detectedPlanets.add('Saturn');
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-sade-sati-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }
    if (DOUBLE_TRANSIT_RE.test(clause)) {
      detectedPlanets.add('Jupiter');
      detectedPlanets.add('Saturn');
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-double-transit-principle', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (JUPITER_TRANSIT_RE.test(clause)) {
      detectedPlanets.add('Jupiter');
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-jupiter-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (SATURN_TRANSIT_RE.test(clause)) {
      detectedPlanets.add('Saturn');
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-saturn-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (RAHU_KETU_TRANSIT_RE.test(clause)) {
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-rahu-ketu-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (MERCURY_TRANSIT_RE.test(clause)) {
      detectedPlanets.add('Mercury');
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-mercury-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (VENUS_MARS_TRANSIT_RE.test(clause)) {
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-venus-mars-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (GOCHAR_GENERAL_RE.test(clause)) {
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'vedic-gochar-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }

    if (SATURN_RETURN_RE.test(clause)) {
      detectedPlanets.add('Saturn');
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'western-transit-saturn-return', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (WESTERN_TRANSIT_RE.test(clause)) {
      hasTransitConceptMatch = true;
      addMatch({ librarySlug: 'western-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }

    // -------------------------------------------------------------------------
    // 6. Nakshatras, Padas & Planet-in-Nakshatra (mask ONLY nakshatra suffix so Planet remains available for house/sign!)
    // -------------------------------------------------------------------------
    const planetNakMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.planetInNakshatraRe);
    if (planetNakMatches.length > 0) {
      const nakRanges: Array<[number, number]> = [];
      for (const m of planetNakMatches) {
        const planet = resolvePlanetAlias(m[1] || '');
        const nak = resolveNakshatraAlias(m[2] || '');
        const padaNum = Number(m[3] || m[4] || m[5] || 0);
        if (planet && nak && VEDIC_PLANET_INDEX.has(planet)) {
          detectedPlanets.add(planet);
          detectedNakshatras.add(nak);
          hasChartGatedMatch = true;
          addMatch({
            librarySlug: `vedic-${slugifyAstroEntity(planet)}-in-nakshatra-${slugifyAstroEntity(nak)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
          if (padaNum >= 1 && padaNum <= 4) {
            addMatch({
              librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}-pada-${padaNum}`,
              teachingScope: defaultScope,
              condition: { ...baseCondition },
              assignmentSource,
            });
          }
          addRequiredClause({
            kind: 'planet_nakshatra',
            divisionalChart: 'D1',
            planet,
            nakshatra: nak,
            ...(padaNum >= 1 && padaNum <= 4 ? { pada: padaNum } : {}),
          });
          if (m.index !== undefined) {
            nakRanges.push([m.index + (m[1] || '').length, m.index + (m[0] || '').length]);
          }
        }
      }
      clause = maskRanges(clause, nakRanges);
    }

    const nakPlanetMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.nakshatraPlanetRe);
    if (nakPlanetMatches.length > 0) {
      const nakPRanges: Array<[number, number]> = [];
      for (const m of nakPlanetMatches) {
        const nak = resolveNakshatraAlias(m[1] || m[6] || '');
        const padaNum = Number(m[2] || m[3] || m[4] || 0);
        const planetRaw = m[5] || m[7] || '';
        const planet = resolvePlanetAlias(planetRaw);
        if (planet && nak && VEDIC_PLANET_INDEX.has(planet)) {
          detectedPlanets.add(planet);
          detectedNakshatras.add(nak);
          hasChartGatedMatch = true;
          addMatch({
            librarySlug: `vedic-${slugifyAstroEntity(planet)}-in-nakshatra-${slugifyAstroEntity(nak)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
          if (padaNum >= 1 && padaNum <= 4) {
            addMatch({
              librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}-pada-${padaNum}`,
              teachingScope: defaultScope,
              condition: { ...baseCondition },
              assignmentSource,
            });
          }
          addRequiredClause({
            kind: 'planet_nakshatra',
            divisionalChart: 'D1',
            planet,
            nakshatra: nak,
            ...(padaNum >= 1 && padaNum <= 4 ? { pada: padaNum } : {}),
          });
          if (m.index !== undefined) {
            nakPRanges.push([m.index, m.index + (m[0] || '').length - planetRaw.length]);
          }
        }
      }
      clause = maskRanges(clause, nakPRanges);
    }

    const nakPada = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.nakshatraPadaRe);
    clause = nakPada.maskedClause;
    for (const m of nakPada.matches) {
      const nak = resolveNakshatraAlias(m[1] || '');
      const pada = Number(m[2] || m[3] || m[4] || 0);
      if (nak && pada >= 1 && pada <= 4) {
        detectedNakshatras.add(nak);
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}-pada-${pada}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
        addRequiredClause({
          kind: 'nakshatra_pada',
          divisionalChart: 'D1',
          nakshatra: nak,
          pada,
        });
      }
    }

    // -------------------------------------------------------------------------
    // 7. Yogas, Doshas, Exchanges, Dispositors, Jaimini, Ashtakavarga, KP
    // -------------------------------------------------------------------------
    if (PARIVARTANA_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-parivartana-yoga', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }
    if (DISPOSITOR_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-dispositor-chains', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }

    const yogaMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.yogaGlobalRe);
    if (yogaMatches.length > 0) {
      const yogaRanges: Array<[number, number]> = [];
      for (const ym of yogaMatches) {
        const yogaKey = resolveYogaAlias(ym[1] || '');
        if (!yogaKey) continue;
        const start = ym.index ?? 0;
        let end = start + (ym[0] || '').length;
        const nounAfter = clause.slice(end).match(/^\s+(?:yogas?|doshas?)\b/i);
        if (nounAfter) {
          end += nounAfter[0].length;
        }
        let yogaHouse: number | undefined;
        let yogaSign: string | undefined;

        for (let step = 0; step < 2; step++) {
          const rest = clause.slice(end);
          if (!rest) break;
          if (!yogaHouse) {
            const hm = rest.match(YOGA_TRAILING_HOUSE_RE);
            if (hm) {
              const parsedH = resolveHouseToken(hm[1] || hm[2] || hm[3] || '');
              if (parsedH) {
                yogaHouse = parsedH;
                end += hm[0].length;
                continue;
              }
            }
          }
          if (!yogaSign) {
            const sm = rest.match(YOGA_TRAILING_SIGN_RE);
            if (sm) {
              const parsedS = resolveSignAlias(sm[1] || '');
              if (parsedS) {
                yogaSign = parsedS;
                end += sm[0].length;
                continue;
              }
            }
          }
          break;
        }

        yogaRanges.push([start, end]);
        detectedYogas.add(yogaKey);
        if (yogaHouse) detectedHouses.add(yogaHouse);
        if (yogaSign) detectedSigns.add(yogaSign);
        hasChartGatedMatch = true;

        const yogaScope: KnowledgeTeachingScope =
          yogaHouse || yogaSign || ascendantCondition ? 'specialized_conditional' : defaultScope;
        addMatch({
          librarySlug: `vedic-yoga-${yogaKey}`,
          teachingScope: yogaScope,
          condition: {
            ...baseCondition,
            ...(yogaHouse ? { customCondition: `House ${yogaHouse}` } : {}),
          },
          assignmentSource,
          ...(yogaHouse || yogaSign
            ? {
                editorialNote: `${yogaKey}${yogaHouse ? ` in H${yogaHouse}` : ''}${yogaSign ? ` in ${yogaSign}` : ''}`,
              }
            : {}),
        });
        addRequiredClause({
          kind: 'yoga_dosha',
          divisionalChart: clauseDivisional || 'D1',
          yogaName: yogaKey,
          ...(yogaHouse ? { house: yogaHouse } : {}),
          ...(yogaSign ? { sign: yogaSign } : {}),
        });
      }
      clause = maskRanges(clause, yogaRanges);
    }

    // Planet + Karaka (optionally with House / Ascendant / Sign / Varga) MUST run & mask before karakaInVargaRe and single D1 placement rules!
    const pkMatches = extractPlanetKarakaMatches(clause, { preserveSpacing: true });
    if (pkMatches.length > 0) {
      clause = maskRanges(
        clause,
        pkMatches.map((km) => [km.start, km.end])
      );

      for (const km of pkMatches) {
        hasChartGatedMatch = true;
        detectedPlanets.add(km.planet);
        if (km.house) detectedHouses.add(km.house);
        if (km.sign) detectedSigns.add(km.sign);
        const effVarga = km.targetVarga || clauseDivisional || 'D1';
        if (effVarga !== 'D1') detectedDivisionals.add(effVarga);

        if (km.house || km.sign || effVarga !== 'D1') {
          addMatch({
            librarySlug: km.librarySlug,
            teachingScope: 'specialized_conditional',
            condition: {
              ...baseCondition,
              ...(effVarga !== 'D1' ? { divisionalChart: effVarga } : {}),
            },
            assignmentSource,
            editorialNote: `${km.planet} as ${km.karakaCode}${km.house ? ` in H${km.house}` : ''}${km.sign ? ` in ${km.sign}` : ''}${effVarga !== 'D1' ? ` (${effVarga})` : ''}`,
          });
          if (effVarga !== 'D1') {
            addMatch({
              librarySlug: `vedic-divisional-${slugifyAstroEntity(effVarga)}`,
              teachingScope: 'specialized_conditional',
              condition: { ...baseCondition, divisionalChart: effVarga },
              assignmentSource,
            });
          }
          addRequiredClause({
            kind: 'karaka_in_varga',
            karakaCode: km.karakaCode,
            targetVarga: effVarga,
            planet: km.planet,
            ...(km.house ? { vargaHouse: km.house } : {}),
            ...(km.sign ? { sign: km.sign } : {}),
          });
        } else {
          addMatch({
            librarySlug: km.librarySlug,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
            editorialNote: `${km.planet} as ${km.karakaCode}`,
          });
          addRequiredClause({
            kind: 'jaimini',
            divisionalChart: 'D1',
            methodTag: km.methodTag,
            karakaCode: km.karakaCode,
            planet: km.planet,
          });
        }
      }
    }

    const karakaVargaMatches = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.karakaInVargaRe);
    clause = karakaVargaMatches.maskedClause;
    for (const m of karakaVargaMatches.matches) {
      const isKarakamsha = Boolean(m[1]);
      if (isKarakamsha) {
        const sign = resolveSignAlias(m[2] || '');
        if (sign) {
          detectedSigns.add(sign);
          hasChartGatedMatch = true;
          addMatch({
            librarySlug: `vedic-jaimini-karakamsha-${slugifyAstroEntity(sign)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition, divisionalChart: 'D9' },
            assignmentSource,
          });
          addMatch({
            librarySlug: 'vedic-jaimini-atmakaraka',
            teachingScope: defaultScope,
            condition: { ...baseCondition, divisionalChart: 'D9' },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'karaka_in_varga',
            karakaCode: 'AK',
            targetVarga: 'Karakamsha',
            sign,
          });
        }
        continue;
      }

      const rawKaraka = (m[3] || '').toLowerCase();
      const rawHouse = m[4] || '';
      const rawDivH = m[5] || '';
      const rawSign = m[6] || '';
      const rawDivS = m[7] || '';
      const karakaCode =
        rawKaraka === 'atmakaraka' || rawKaraka === 'atmakarka' || rawKaraka === 'ak'
          ? 'AK'
          : rawKaraka === 'amatyakaraka' || rawKaraka === 'amatyakarka' || rawKaraka === 'amk'
          ? 'AmK'
          : rawKaraka === 'bhratrukaraka' || rawKaraka === 'bhratrukarka' || rawKaraka === 'bk'
          ? 'BK'
          : rawKaraka === 'matrikaraka' || rawKaraka === 'matrikarka' || rawKaraka === 'mk'
          ? 'MK'
          : rawKaraka === 'putrakaraka' || rawKaraka === 'putrakarka' || rawKaraka === 'pk'
          ? 'PK'
          : rawKaraka === 'gnatikaraka' || rawKaraka === 'gnatikarka' || rawKaraka === 'gk'
          ? 'GK'
          : rawKaraka === 'darakaraka' || rawKaraka === 'darakarka' || rawKaraka === 'dk'
          ? 'DK'
          : rawKaraka.slice(0, 3).toUpperCase();
      const karakaSlug =
        karakaCode === 'AK'
          ? 'vedic-jaimini-atmakaraka'
          : karakaCode === 'AmK'
          ? 'vedic-jaimini-amatyakaraka'
          : karakaCode === 'DK'
          ? 'vedic-jaimini-darakaraka'
          : 'vedic-jaimini-karakas';
      const vHouse = rawHouse ? resolveHouseToken(rawHouse) : null;
      const sign = rawSign ? resolveSignAlias(rawSign) : null;
      const targetVarga =
        resolveDivisionalAlias(rawDivH || rawDivS) || clauseDivisional || 'D1';

      if (vHouse || sign) {
        hasChartGatedMatch = true;
        if (vHouse) detectedHouses.add(vHouse);
        if (sign) detectedSigns.add(sign);
        if (targetVarga !== 'D1') detectedDivisionals.add(targetVarga);
        addMatch({
          librarySlug: karakaSlug,
          teachingScope: 'specialized_conditional',
          condition: {
            ...baseCondition,
            ...(targetVarga !== 'D1' ? { divisionalChart: targetVarga } : {}),
          },
          assignmentSource,
        });
        if (targetVarga !== 'D1') {
          addMatch({
            librarySlug: `vedic-divisional-${slugifyAstroEntity(targetVarga)}`,
            teachingScope: 'specialized_conditional',
            condition: { ...baseCondition, divisionalChart: targetVarga },
            assignmentSource,
          });
        }
        addRequiredClause({
          kind: 'karaka_in_varga',
          karakaCode,
          targetVarga,
          ...(vHouse ? { vargaHouse: vHouse } : {}),
          ...(sign ? { sign } : {}),
        });
      }
    }

    if (pkMatches.length === 0 && isConceptualKarakaOverviewTitle(originalClause)) {
      addMatch({
        librarySlug: 'vedic-jaimini-karakas',
        teachingScope: defaultScope,
        condition: { ...baseCondition },
        assignmentSource,
        editorialNote: 'Conceptual / comparative Karaka overview (Foundational)',
      });
    } else {
      for (const jp of JAIMINI_PATTERNS) {
        if (jp.re.test(clause)) {
          addMatch({ librarySlug: jp.slug, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
          addRequiredClause({
            kind: 'jaimini',
            divisionalChart: 'D1',
            methodTag: jp.methodTag,
          });
        }
      }
    }
    if (ASHTAKAVARGA_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-ashtakavarga-sav-bav', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }
    if (KP_SIGNIFICATOR_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-kp-significators-ruling-planets', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (KP_BASICS_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-kp-sub-lord-basics', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }

    // -------------------------------------------------------------------------
    // 8. Conjunctions (2, 3, 4+ planets + attached house/sign/divisional/nakshatra context)
    // -------------------------------------------------------------------------
    const conjMatches = extractPlanetConjunctionMatches(clause, { preserveSpacing: true });
    if (conjMatches.length > 0) {
      clause = maskRanges(
        clause,
        conjMatches.map((cm) => [cm.start, cm.end])
      );
      for (const cm of conjMatches) {
        const planetsList = cm.planets;
        const house = cm.house;
        const sign = cm.sign;
        const nakshatra = cm.nakshatra;
        const effDiv = cm.divisionalChart || clauseDivisional;

        hasChartGatedMatch = true;
        for (const p of planetsList) detectedPlanets.add(p);
        if (house) detectedHouses.add(house);
        if (sign) detectedSigns.add(sign);
        if (nakshatra) detectedNakshatras.add(nakshatra);
        if (effDiv) detectedDivisionals.add(effDiv);

        const cond: KnowledgeTeachingCondition = {
          ...baseCondition,
          ...(effDiv ? { divisionalChart: effDiv } : {}),
          ...(house ? { customCondition: `House ${house}` } : {}),
        };
        const scope: KnowledgeTeachingScope =
          house || sign || nakshatra || ascendantCondition || planetsList.length >= 3
            ? 'specialized_conditional'
            : defaultScope;

        const vedicPlanets = planetsList.filter((p) => VEDIC_PLANET_INDEX.has(p));
        if (vedicPlanets.length === planetsList.length && tradition !== 'western') {
          for (let i = 0; i < vedicPlanets.length; i++) {
            for (let j = i + 1; j < vedicPlanets.length; j++) {
              const a = vedicPlanets[i];
              const b = vedicPlanets[j];
              if ((a === 'Rahu' && b === 'Ketu') || (a === 'Ketu' && b === 'Rahu')) continue;
              const ia = VEDIC_PLANET_INDEX.get(a)!;
              const ib = VEDIC_PLANET_INDEX.get(b)!;
              const ordered = ia < ib ? [a, b] : [b, a];
              addMatch({
                librarySlug:
                  effDiv === 'D9'
                    ? `vedic-d9-conjunction-${slugifyAstroEntity(ordered[0])}-${slugifyAstroEntity(ordered[1])}`
                    : `vedic-conjunction-${slugifyAstroEntity(ordered[0])}-${slugifyAstroEntity(ordered[1])}`,
                teachingScope: scope,
                condition: cond,
                assignmentSource,
                ...(house || sign || nakshatra || planetsList.length >= 3
                  ? {
                      editorialNote: `${planetsList.join(' + ')}${house ? ` in H${house}` : ''}${sign ? ` in ${sign}` : ''}${nakshatra ? ` in ${nakshatra}` : ''}`,
                    }
                  : {}),
              });
            }
          }
          if (effDiv && effDiv !== 'D1') {
            addMatch({
              librarySlug: `vedic-divisional-${slugifyAstroEntity(effDiv)}`,
              teachingScope: scope,
              condition: cond,
              assignmentSource,
            });
          }
        } else {
          addMatch({
            librarySlug: 'western-aspect-conjunction',
            teachingScope: scope,
            condition: cond,
            assignmentSource,
            editorialNote: `${planetsList.join(' + ')} conjunction`,
          });
        }

        addRequiredClause({
          kind: effDiv && effDiv !== 'D1' ? 'divisional_conjunction' : 'conjunction',
          divisionalChart: effDiv || 'D1',
          planets: planetsList,
          ...(house ? { house } : {}),
          ...(sign ? { sign } : {}),
          ...(nakshatra ? { nakshatra } : {}),
        });
      }
    }

    // -------------------------------------------------------------------------
    // 10. Compound & Standard Placements
    // -------------------------------------------------------------------------
    if (tradition === 'western') {
      const wRoles = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.westernSignRoleRe);
      clause = wRoles.maskedClause;
      for (const m of wRoles.matches) {
        const sign = resolveSignAlias(m[1] || m[4] || '');
        const role = (m[2] || m[3] || '').toLowerCase();
        if (sign && role) {
          detectedSigns.add(sign);
          hasChartGatedMatch = true;
          const sSlug = slugifyAstroEntity(sign);
          const roleSlug = role.includes('sun') ? 'sun' : role.includes('moon') ? 'moon' : 'rising';
          addMatch({
            librarySlug: `western-${roleSlug}-${sSlug}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause(
            roleSlug === 'rising'
              ? { kind: 'ascendant', divisionalChart: 'D1', ascendantSign: sign }
              : { kind: 'planet_sign', divisionalChart: 'D1', planet: roleSlug === 'sun' ? 'Sun' : 'Moon', sign }
          );
        }
      }
    }

    // Compound: "Mars in the 12th House in Aries" / "Moon in Virgo in 7th House"
    // Mask ONLY the location suffix so trailing Nakshatras can still bind to <Planet>!
    const compoundPHouseSignMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.planetHouseAndSignRe);
    if (compoundPHouseSignMatches.length > 0) {
      const compRanges: Array<[number, number]> = [];
      for (const m of compoundPHouseSignMatches) {
        const rawPlanet = m[1] || m[6] || m[11] || '';
        const planet = resolvePlanetAlias(rawPlanet);
        const house = resolveHouseToken(
          m[2] || m[3] || m[4] || m[8] || m[9] || m[10] || m[13] || m[14] || m[15] || ''
        );
        const sign = resolveSignAlias(m[5] || m[7] || m[12] || '');
        if (planet && house && sign) {
          detectedPlanets.add(planet);
          detectedHouses.add(house);
          detectedSigns.add(sign);
          hasChartGatedMatch = true;
          const pSlug = slugifyAstroEntity(planet);
          const sSlug = slugifyAstroEntity(sign);
          const ord = houseNumberToOrdinal(house);
          const compoundScope: KnowledgeTeachingScope = 'specialized_conditional';

          if (clauseDivisional) {
            const cond = { ...baseCondition, divisionalChart: clauseDivisional };
            addMatch({ librarySlug: buildDivisionalPlacementSlug(clauseDivisional, planet, { house }), teachingScope: compoundScope, condition: cond, assignmentSource });
            addMatch({ librarySlug: buildDivisionalPlacementSlug(clauseDivisional, planet, { sign }), teachingScope: compoundScope, condition: cond, assignmentSource });
            addMatch({ librarySlug: `vedic-divisional-${slugifyAstroEntity(clauseDivisional)}`, teachingScope: compoundScope, condition: cond, assignmentSource });
            addRequiredClause({ kind: 'divisional_placement', divisionalChart: clauseDivisional, planet, house });
            addRequiredClause({ kind: 'divisional_placement', divisionalChart: clauseDivisional, planet, sign });
          } else {
            const useWestern = tradition === 'western' || WESTERN_OUTER_SET.has(planet);
            const prefix = useWestern ? 'western' : 'vedic';
            addMatch({ librarySlug: `${prefix}-${pSlug}-in-${ord}-house`, teachingScope: compoundScope, condition: { ...baseCondition }, assignmentSource });
            addMatch({ librarySlug: `${prefix}-${pSlug}-in-${sSlug}`, teachingScope: compoundScope, condition: { ...baseCondition }, assignmentSource });
            addRequiredClause({ kind: 'planet_house', divisionalChart: 'D1', planet, house });
            addRequiredClause({ kind: 'planet_sign', divisionalChart: 'D1', planet, sign });
          }

          if (m.index !== undefined && rawPlanet) {
            compRanges.push([m.index + rawPlanet.length, m.index + (m[0] || '').length]);
          }
        }
      }
      clause = maskRanges(clause, compRanges);
    }

    const pHouseMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.planetInHouseRe);
    if (pHouseMatches.length > 0) {
      const pHouseRanges: Array<[number, number]> = [];
      for (const m of pHouseMatches) {
        const rawPlanet = m[1] || '';
        const planet = resolvePlanetAlias(rawPlanet);
        const house = resolveHouseToken(m[2] || m[3] || m[4] || '');
        if (planet && house) {
          detectedPlanets.add(planet);
          detectedHouses.add(house);
          hasChartGatedMatch = true;

          if (clauseDivisional) {
            addMatch({
              librarySlug: buildDivisionalPlacementSlug(clauseDivisional, planet, { house }),
              teachingScope: defaultScope,
              condition: { ...baseCondition, divisionalChart: clauseDivisional },
              assignmentSource,
            });
            addMatch({
              librarySlug: `vedic-divisional-${slugifyAstroEntity(clauseDivisional)}`,
              teachingScope: defaultScope,
              condition: { ...baseCondition, divisionalChart: clauseDivisional },
              assignmentSource,
            });
            addRequiredClause({
              kind: 'divisional_placement',
              divisionalChart: clauseDivisional,
              planet,
              house,
            });
          } else {
            const useWestern = tradition === 'western' || WESTERN_OUTER_SET.has(planet);
            addMatch({
              librarySlug: `${useWestern ? 'western' : 'vedic'}-${slugifyAstroEntity(planet)}-in-${houseNumberToOrdinal(house)}-house`,
              teachingScope: defaultScope,
              condition: { ...baseCondition },
              assignmentSource,
            });
            addRequiredClause({
              kind: 'planet_house',
              divisionalChart: 'D1',
              planet,
              house,
            });
          }
          if (m.index !== undefined && rawPlanet) {
            pHouseRanges.push([m.index + rawPlanet.length, m.index + (m[0] || '').length]);
          }
        }
      }
      clause = maskRanges(clause, pHouseRanges);
    }

    const sHouse = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.signInHouseRe);
    clause = sHouse.maskedClause;
    for (const m of sHouse.matches) {
      const sign = resolveSignAlias(m[1] || '');
      const house = resolveHouseToken(m[2] || m[3] || m[4] || '');
      if (sign && house) {
        detectedSigns.add(sign);
        detectedHouses.add(house);
        hasChartGatedMatch = true;
        addMatch({
          librarySlug: `vedic-${slugifyAstroEntity(sign)}-in-${houseNumberToOrdinal(house)}-house`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
        addRequiredClause({
          kind: 'sign_house',
          divisionalChart: clauseDivisional || 'D1',
          sign,
          house,
        });
      }
    }

    const pSignMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.planetInSignRe);
    if (pSignMatches.length > 0) {
      const pSignRanges: Array<[number, number]> = [];
      for (const m of pSignMatches) {
        const rawPlanet = m[1] || '';
        const planet = resolvePlanetAlias(rawPlanet);
        const sign = resolveSignAlias(m[2] || '');
        if (planet && sign) {
          detectedPlanets.add(planet);
          detectedSigns.add(sign);
          hasChartGatedMatch = true;
          if (clauseDivisional) {
            addMatch({
              librarySlug: buildDivisionalPlacementSlug(clauseDivisional, planet, { sign }),
              teachingScope: defaultScope,
              condition: { ...baseCondition, divisionalChart: clauseDivisional },
              assignmentSource,
            });
            addMatch({
              librarySlug: `vedic-divisional-${slugifyAstroEntity(clauseDivisional)}`,
              teachingScope: defaultScope,
              condition: { ...baseCondition, divisionalChart: clauseDivisional },
              assignmentSource,
            });
            addRequiredClause({
              kind: 'divisional_placement',
              divisionalChart: clauseDivisional,
              planet,
              sign,
            });
          } else {
            const useWestern = tradition === 'western' || WESTERN_OUTER_SET.has(planet);
            addMatch({
              librarySlug: `${useWestern ? 'western' : 'vedic'}-${slugifyAstroEntity(planet)}-in-${slugifyAstroEntity(sign)}`,
              teachingScope: defaultScope,
              condition: { ...baseCondition },
              assignmentSource,
            });
            addRequiredClause({
              kind: 'planet_sign',
              divisionalChart: 'D1',
              planet,
              sign,
            });
          }
          if (m.index !== undefined && rawPlanet) {
            pSignRanges.push([m.index + rawPlanet.length, m.index + (m[0] || '').length]);
          }
        }
      }
      clause = maskRanges(clause, pSignRanges);
    }

    // Post-Rule-10 cleanup pass for Planet-in-Nakshatra when house/sign appeared between Planet and Nakshatra
    const postNakMatches = matchAllFresh(clause, PRECOMPILED_PATTERNS.planetInNakshatraRe);
    if (postNakMatches.length > 0) {
      const postNakRanges: Array<[number, number]> = [];
      for (const m of postNakMatches) {
        const planet = resolvePlanetAlias(m[1] || '');
        const nak = resolveNakshatraAlias(m[2] || '');
        const padaNum = Number(m[3] || m[4] || m[5] || 0);
        if (planet && nak && VEDIC_PLANET_INDEX.has(planet)) {
          detectedPlanets.add(planet);
          detectedNakshatras.add(nak);
          hasChartGatedMatch = true;
          addMatch({
            librarySlug: `vedic-${slugifyAstroEntity(planet)}-in-nakshatra-${slugifyAstroEntity(nak)}`,
            teachingScope: 'specialized_conditional',
            condition: { ...baseCondition },
            assignmentSource,
          });
          if (padaNum >= 1 && padaNum <= 4) {
            addMatch({
              librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}-pada-${padaNum}`,
              teachingScope: 'specialized_conditional',
              condition: { ...baseCondition },
              assignmentSource,
            });
          }
          addRequiredClause({
            kind: 'planet_nakshatra',
            divisionalChart: 'D1',
            planet,
            nakshatra: nak,
            ...(padaNum >= 1 && padaNum <= 4 ? { pada: padaNum } : {}),
          });
          if (m.index !== undefined) {
            postNakRanges.push([m.index, m.index + (m[0] || '').length]);
          }
        }
      }
      clause = maskRanges(clause, postNakRanges);
    }

    // Capture any remaining co-occurring standalone Ascendant (e.g. "Saturn in 1st House Scorpio Ascendant")
    if (matches.length > clauseMatchesStart && !ascendantCondition) {
      const coAsc = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.standaloneAscendantRe);
      clause = coAsc.maskedClause;
      for (const ascM of coAsc.matches) {
        const sign = resolveSignAlias(ascM[1] || '');
        if (sign) {
          detectedSigns.add(sign);
          hasChartGatedMatch = true;
          addMatch({
            librarySlug:
              tradition === 'western'
                ? `western-rising-${slugifyAstroEntity(sign)}`
                : `vedic-ascendant-${slugifyAstroEntity(sign)}`,
            teachingScope: 'specialized_conditional',
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'ascendant',
            divisionalChart: 'D1',
            ascendantSign: sign,
          });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 11. Standalone Concepts & Foundations (when no specific relation consumed clause)
    // -------------------------------------------------------------------------
    if (matches.length === 0) {
      const useAscendantNakshatra = Boolean(ascendantCondition && detectedPlanets.size === 0);
      const hasNakContext = NAKSHATRA_CONTEXT_RE.test(clause);
      for (const nakM of matchAllFresh(clause, PRECOMPILED_PATTERNS.nakshatraWithSuffixRe)) {
        const nak = resolveNakshatraAlias(nakM[1] || '');
        if (nak) {
          detectedNakshatras.add(nak);
          addMatch({
            librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause(
            useAscendantNakshatra
              ? {
                  kind: 'ascendant_nakshatra',
                  divisionalChart: 'D1',
                  ascendantSign: ascendantCondition!,
                  nakshatra: nak,
                }
              : { kind: 'nakshatra', divisionalChart: 'D1', nakshatra: nak }
          );
        }
      }

      if (detectedNakshatras.size === 0) {
        for (const nakM of matchAllFresh(clause, PRECOMPILED_PATTERNS.nakshatraGlobalRe)) {
          const nak = resolveNakshatraAlias(nakM[1] || '');
          if (nak && (!AMBIGUOUS_BARE_NAKSHATRAS.has(nak) || hasNakContext || useAscendantNakshatra)) {
            detectedNakshatras.add(nak);
            addMatch({
              librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}`,
              teachingScope: defaultScope,
              condition: { ...baseCondition },
              assignmentSource,
            });
            addRequiredClause(
              useAscendantNakshatra
                ? {
                    kind: 'ascendant_nakshatra',
                    divisionalChart: 'D1',
                    ascendantSign: ascendantCondition!,
                    nakshatra: nak,
                  }
                : { kind: 'nakshatra', divisionalChart: 'D1', nakshatra: nak }
            );
          }
        }
      }

      for (const cc of CORE_CONCEPT_PATTERNS) {
        if (cc.re.test(clause)) {
          addMatch({ librarySlug: cc.slug, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
        }
      }

      for (const wt of WESTERN_TEMPERAMENT_PATTERNS) {
        if (wt.re.test(clause)) {
          addMatch({ librarySlug: wt.slug, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
        }
      }

      for (const cm of matchAllFresh(clause, PRECOMPILED_PATTERNS.conditionGlobalRe)) {
        const condKey = resolveConditionAlias(cm[1] || '');
        if (condKey) {
          addMatch({
            librarySlug:
              tradition === 'western' && condKey === 'retrogression'
                ? 'western-condition-retrograde'
                : `vedic-condition-${condKey}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }

      if (clauseDivisional) {
        addMatch({
          librarySlug: `vedic-divisional-${slugifyAstroEntity(clauseDivisional)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition, divisionalChart: clauseDivisional },
          assignmentSource,
        });
      }

      for (const ascM of matchAllFresh(clause, PRECOMPILED_PATTERNS.standaloneAscendantRe)) {
        const sign = resolveSignAlias(ascM[1] || '');
        if (sign) {
          detectedSigns.add(sign);
          hasChartGatedMatch = true;
          addMatch({
            librarySlug:
              tradition === 'western'
                ? `western-rising-${slugifyAstroEntity(sign)}`
                : `vedic-ascendant-${slugifyAstroEntity(sign)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
          addRequiredClause({
            kind: 'ascendant',
            divisionalChart: 'D1',
            ascendantSign: sign,
          });
        }
      }

      for (const hm of matchAllFresh(clause, PRECOMPILED_PATTERNS.standaloneHouseRe)) {
        const h = resolveHouseToken(hm[1] || hm[2] || '');
        if (h) {
          detectedHouses.add(h);
          addMatch({
            librarySlug: `vedic-house-${houseNumberToOrdinal(h)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }

      if (matches.length === 0) {
        const planets = matchAllFresh(clause, PRECOMPILED_PATTERNS.planetGlobalRe)
          .map((m) => resolvePlanetAlias(m[1] || ''))
          .filter((p): p is string => Boolean(p));
        const uniquePlanets = Array.from(new Set(planets));
        if (uniquePlanets.length === 1 && VEDIC_PLANET_INDEX.has(uniquePlanets[0])) {
          detectedPlanets.add(uniquePlanets[0]);
          addMatch({
            librarySlug: `vedic-planet-${slugifyAstroEntity(uniquePlanets[0])}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        } else if (uniquePlanets.length >= 2) {
          // Unlinked multiple planets (e.g. "Mars vs Saturn") -> fail-closed ambiguous gate
          for (const p of uniquePlanets) detectedPlanets.add(p);
          hasAmbiguousConflict = true;
        }

        const signs = matchAllFresh(clause, PRECOMPILED_PATTERNS.signGlobalRe)
          .map((m) => resolveSignAlias(m[1] || ''))
          .filter((s): s is string => Boolean(s));
        const uniqueSigns = Array.from(new Set(signs));
        if (uniqueSigns.length === 1 && uniquePlanets.length === 0) {
          detectedSigns.add(uniqueSigns[0]);
          addMatch({
            librarySlug: `vedic-sign-${slugifyAstroEntity(uniqueSigns[0])}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

    // Promote direct matches to specialized_conditional when the clause carries multi-condition restrictions
    const clauseReqs = requiredClauses.slice(clauseRequiredStart);
    const hasCompoundRestriction =
      clauseReqs.length >= 2 ||
      clauseReqs.some(
        (c) =>
          ((c.kind === 'conjunction' || c.kind === 'divisional_conjunction') &&
            Boolean(c.house || c.sign || c.nakshatra || (c.planets && c.planets.length >= 3))) ||
          ((c.kind === 'house_lordship' || c.kind === 'ascendant_lord' || c.kind === 'divisional_lordship') &&
            Boolean(c.sign || c.planet)) ||
          (c.kind === 'yoga_dosha' && Boolean(c.house || c.sign)) ||
          (c.kind === 'aspect' && Boolean(c.sign))
      );
    if (hasCompoundRestriction) {
      for (let idx = clauseMatchesStart; idx < matches.length; idx++) {
        if (matches[idx].teachingScope === 'direct') {
          matches[idx].teachingScope = 'specialized_conditional';
        }
      }
    }
  }

  const resolvedChartScope: KnowledgeApplicabilityChartScope =
    detectedDivisionals.has('D9') && detectedDivisionals.size === 1
      ? 'D9'
      : detectedDivisionals.has('D10') && detectedDivisionals.size === 1
      ? 'D10'
      : detectedDivisionals.size > 0
      ? 'mixed'
      : matches.length === 0 && !hasChartGatedMatch
      ? 'general'
      : 'D1';

  return {
    matches,
    isComprehensiveMulti,
    multiSubjectType,
    requiredClauses,
    anyOfClauses,
    hasFoundationalCue,
    hasChartGatedMatch,
    hasTransitConceptMatch,
    hasAmbiguousConflict,
    chartScope: resolvedChartScope,
    detectedEntities: {
      planets: Array.from(detectedPlanets),
      houses: Array.from(detectedHouses).sort((a, b) => a - b),
      signs: Array.from(detectedSigns),
      nakshatras: Array.from(detectedNakshatras),
      lordships: detectedLordships,
      divisionalCharts: Array.from(detectedDivisionals),
      ascendantCondition,
      yogas: Array.from(detectedYogas),
      dashas: detectedDashas,
    },
  };
}

function buildPredicateSummary(
  mode: KnowledgeApplicabilityMode,
  requiredClauses: KnowledgeApplicabilityClause[],
  anyOfClauses: KnowledgeApplicabilityClause[],
  multiSubjectType: KnowledgeVideoApplicabilityPredicate['multiSubjectType'],
  transitMeta: KnowledgeApplicabilityTransitMeta
): string {
  if (mode === 'transit_forecast' || mode === 'transit_evergreen') {
    return buildTransitMetaSummary(transitMeta);
  }
  if (mode === 'comprehensive_multi') {
    return `Comprehensive survey (${multiSubjectType || 'multi_subject'})`;
  }
  if (mode === 'ambiguous_needs_review') {
    return 'Needs editorial review before personal chart surfacing';
  }
  if (mode === 'general_educational') {
    return 'Foundational / general astrological concept';
  }
  const sourceClauses = mode === 'any_of' ? anyOfClauses : requiredClauses;
  if (sourceClauses.length === 0) return 'Structured placement match';
  return sourceClauses
    .map((c) => {
      if (c.kind === 'conjunction' || c.kind === 'divisional_conjunction') {
        return `${c.divisionalChart && c.divisionalChart !== 'D1' ? `${c.divisionalChart} ` : ''}${(c.planets || []).join(' + ')}${c.house ? ` H${c.house}` : ''}${c.sign ? ` ${c.sign}` : ''}${c.nakshatra ? ` ${c.nakshatra}` : ''}`;
      }
      if (c.kind === 'planet_nakshatra') {
        return `${c.planet} in ${c.nakshatra}${c.pada ? ` P${c.pada}` : ''}`;
      }
      if (c.kind === 'planet_house' || c.kind === 'divisional_placement') {
        return `${c.divisionalChart && c.divisionalChart !== 'D1' ? `${c.divisionalChart} ` : ''}${c.planet || ''}${c.house ? ` H${c.house}` : ''}${c.sign ? ` ${c.sign}` : ''}`.trim();
      }
      if (c.kind === 'planet_sign') return `${c.planet} in ${c.sign}`;
      if (c.kind === 'ascendant' || c.kind === 'divisional_ascendant') {
        return `${c.divisionalChart && c.divisionalChart !== 'D1' ? `${c.divisionalChart} ` : ''}${c.ascendantSign || c.sign} Ascendant`;
      }
      if (c.kind === 'ascendant_nakshatra') {
        return `${c.ascendantSign ? `${c.ascendantSign} ` : ''}Ascendant in ${c.nakshatra}${c.pada ? ` P${c.pada}` : ''}`;
      }
      if (c.kind === 'condition') return `${c.condition} ${c.planet}`;
      if (c.kind === 'aspect') return `${c.planet} -> ${c.targetPlanet || `H${c.targetHouse}`}${c.sign ? ` (${c.sign})` : ''}`;
      if (c.kind === 'ascendant_lord' || c.kind === 'house_lordship' || c.kind === 'divisional_lordship') {
        return `${c.divisionalChart && c.divisionalChart !== 'D1' ? `${c.divisionalChart} ` : ''}${c.lordOfHouse}L${c.inHouse ? ` in H${c.inHouse}` : ''}${c.sign ? ` in ${c.sign}` : ''}`;
      }
      if (c.kind === 'yoga_dosha') {
        return `${c.yogaName || 'yoga'}${c.house ? ` H${c.house}` : ''}${c.sign ? ` ${c.sign}` : ''}`;
      }
      return c.kind;
    })
    .join(mode === 'any_of' ? ' OR ' : ' AND ');
}

/**
 * Deterministic relationship-aware video classifier (0 AI calls, <1 ms per video).
 */
export function classifyVideoDeterministic(
  video: ClassifierVideoInput,
  sourceContext: ClassifierSourceContext = {}
): DeterministicClassificationResult {
  const title = normalizeAstroText(video.title || '');
  const tagsJoined = normalizeAstroText((video.tags_excerpt || []).join(' | '));
  const sanitizedDesc = sanitizeLeadingDescription(video.description_excerpt || '');

  // 1. Shorts Detection
  const hasShortSignal =
    Boolean(video.is_short_url) ||
    (video.duration_sec !== null && video.duration_sec !== undefined && video.duration_sec > 0 && video.duration_sec <= 60) ||
    SHORT_MARKER_RE.test(`${title} ${tagsJoined} ${sanitizedDesc}`);

  const { tradition } = detectTradition(title, tagsJoined, sanitizedDesc, sourceContext);

  if (hasShortSignal) {
    const reason = 'Excluded: YouTube Short (duration <= 60s or #shorts marker).';
    return {
      publicationStatus: 'excluded',
      classificationStatus: 'unmatched',
      tradition,
      isShort: true,
      isHoroscopeOrEphemeral: false,
      contentChannel: 'foundational',
      applicability: {
        version: 1,
        mode: 'general_educational',
        chartScope: 'general',
        requiredClauses: [],
        predicateSummary: reason,
      },
      transitMeta: {},
      libraryMatches: [],
      evidence: {
        matchedFrom: ['title'],
        exclusionReason: reason,
        explanation: reason,
      },
      evidenceExplanation: reason,
      detectedEntities: {},
    };
  }

  // 1B. Non-English Catalog Guard (English-only catalog policy; captions stay user-selectable on Watch)
  const nonEnglishLang = detectNonEnglishSignal(video.title || '', video.language);
  if (nonEnglishLang) {
    const reason = `Excluded: Non-English video (${nonEnglishLang}); catalog is currently English-only.`;
    return {
      publicationStatus: 'excluded',
      classificationStatus: 'unmatched',
      tradition,
      isShort: false,
      isHoroscopeOrEphemeral: false,
      contentChannel: 'foundational',
      applicability: {
        version: 1,
        mode: 'general_educational',
        chartScope: 'general',
        requiredClauses: [],
        predicateSummary: reason,
      },
      transitMeta: {},
      libraryMatches: [],
      evidence: {
        matchedFrom: ['title'],
        exclusionReason: reason,
        explanation: reason,
      },
      evidenceExplanation: reason,
      detectedEntities: {},
    };
  }

  // 2. Transit Channel & Horoscope Pre-Check (strictly separated from natal My Chart placements)
  const transitPreCheck = evaluateTransitOrForecastTitle(title, tradition);
  if (transitPreCheck) {
    if (transitPreCheck.isExcludedHoroscope) {
      return {
        publicationStatus: 'excluded',
        classificationStatus: 'unmatched',
        tradition,
        isShort: false,
        isHoroscopeOrEphemeral: true,
        contentChannel: 'transit_forecast',
        applicability: {
          version: 1,
          mode: 'transit_forecast',
          chartScope: 'general',
          requiredClauses: [],
          transitMeta: transitPreCheck.transitMeta,
          predicateSummary: transitPreCheck.explanation,
        },
        transitMeta: transitPreCheck.transitMeta,
        libraryMatches: [],
        evidence: {
          matchedFrom: ['title'],
          exclusionReason: transitPreCheck.explanation,
          explanation: transitPreCheck.explanation,
          detectedEntities: {
            planets: transitPreCheck.detectedPlanets,
            signs: transitPreCheck.detectedSigns,
          },
        },
        evidenceExplanation: transitPreCheck.explanation,
        detectedEntities: {
          planets: transitPreCheck.detectedPlanets,
          signs: transitPreCheck.detectedSigns,
        },
      };
    }

    const mode: KnowledgeApplicabilityMode =
      transitPreCheck.channel === 'transit_forecast' ? 'transit_forecast' : 'transit_evergreen';
    return {
      publicationStatus: 'classified',
      classificationStatus: transitPreCheck.libraryMatches.length > 1 ? 'multi_subject' : 'clear',
      tradition,
      isShort: false,
      isHoroscopeOrEphemeral: false,
      contentChannel: transitPreCheck.channel,
      applicability: {
        version: 1,
        mode,
        chartScope: 'general',
        requiredClauses: [],
        transitMeta: transitPreCheck.transitMeta,
        predicateSummary: buildTransitMetaSummary(transitPreCheck.transitMeta),
      },
      transitMeta: transitPreCheck.transitMeta,
      libraryMatches: transitPreCheck.libraryMatches,
      evidence: {
        matchedFrom: ['title'],
        detectedEntities: {
          planets: transitPreCheck.detectedPlanets,
          signs: transitPreCheck.detectedSigns,
        },
        exclusionReason: null,
        explanation: transitPreCheck.explanation,
      },
      evidenceExplanation: transitPreCheck.explanation,
      detectedEntities: {
        planets: transitPreCheck.detectedPlanets,
        signs: transitPreCheck.detectedSigns,
      },
    };
  }

  // 3. Parse Title First (Authoritative Primary Evidence)
  const titleParsed = parseTextClauses(title, tradition, 'deterministic');

  // Promotional / Booking / Non-astrology check when Title carries zero astrological entities
  if (titleParsed.matches.length === 0 && !titleParsed.hasAmbiguousConflict && PROMO_OR_NON_ASTRO_RE.test(title)) {
    const reason = 'Excluded: Promotional, booking, or non-astrology title.';
    return {
      publicationStatus: 'excluded',
      classificationStatus: 'unmatched',
      tradition,
      isShort: false,
      isHoroscopeOrEphemeral: false,
      contentChannel: 'foundational',
      applicability: {
        version: 1,
        mode: 'general_educational',
        chartScope: 'general',
        requiredClauses: [],
        predicateSummary: reason,
      },
      transitMeta: {},
      libraryMatches: [],
      evidence: {
        matchedFrom: ['title'],
        exclusionReason: reason,
        explanation: reason,
      },
      evidenceExplanation: reason,
      detectedEntities: {},
    };
  }

  const matchedFrom: Array<'title' | 'playlist' | 'tags' | 'description' | 'channel_default'> = [];
  let finalMatches: ClassifierLibraryMatch[] = [...titleParsed.matches];
  let detectedEntities = titleParsed.detectedEntities;
  let isMulti = titleParsed.isComprehensiveMulti || finalMatches.length > 1;
  let activeParsed = titleParsed;

  if (finalMatches.length > 0) {
    matchedFrom.push('title');
  }

  // 4. Playlist-Assisted Classification + Conflict Detection
  const playlistSlug = sourceContext.defaultLibrarySlug?.trim() || '';
  let playlistConflictReason: string | null = null;

  if (playlistSlug && !titleParsed.hasAmbiguousConflict) {
    if (finalMatches.length > 0) {
      playlistConflictReason = detectPlaylistConflict(playlistSlug, finalMatches);
      if (!playlistConflictReason) {
        matchedFrom.push('playlist');
        const plFamily = parseSlugFamily(playlistSlug).family;
        const onlyBroadFoundation = finalMatches.every((m) => {
          const fam = parseSlugFamily(m.librarySlug).family;
          return fam === 'foundation_planet' || fam === 'foundation_house' || fam === 'divisional_concept';
        });
        if (
          onlyBroadFoundation &&
          plFamily !== 'foundation_planet' &&
          plFamily !== 'foundation_house' &&
          plFamily !== 'divisional_concept' &&
          !finalMatches.some((m) => m.librarySlug === playlistSlug)
        ) {
          finalMatches.push({
            librarySlug: playlistSlug,
            teachingScope: 'direct',
            assignmentSource: 'playlist',
          });
        }
      }
    } else {
      finalMatches.push({
        librarySlug: playlistSlug,
        teachingScope: 'direct',
        assignmentSource: 'playlist',
      });
      matchedFrom.push('playlist');
    }
  }

  // 5. Supporting Evidence Fallback (Tags -> Sanitized Leading Description) ONLY if Title & Playlist yielded nothing
  let matchedOnlyWeakly = false;
  if (finalMatches.length === 0 && !titleParsed.hasAmbiguousConflict && tagsJoined) {
    const tagParsed = parseTextClauses(tagsJoined, tradition, 'deterministic');
    if (tagParsed.matches.length > 0) {
      finalMatches = tagParsed.matches;
      detectedEntities = tagParsed.detectedEntities;
      isMulti = isMulti || tagParsed.isComprehensiveMulti;
      activeParsed = tagParsed;
      matchedFrom.push('tags');
      matchedOnlyWeakly = true;
    }
  }

  if (finalMatches.length === 0 && !titleParsed.hasAmbiguousConflict && sanitizedDesc) {
    const descForFallback = sanitizeDescriptionForFallback(video.description_excerpt || '');
    if (descForFallback) {
      const descParsed = parseTextClauses(descForFallback, tradition, 'deterministic');
      if (descParsed.matches.length > 0) {
        if (
          descParsed.isComprehensiveMulti ||
          descParsed.detectedEntities.houses.length >= 2 ||
          descParsed.detectedEntities.signs.length >= 2
        ) {
          // Multi-example or survey descriptions must not bind a single restrictive house/sign
          descParsed.requiredClauses = [];
          descParsed.anyOfClauses = [];
          descParsed.matches = descParsed.matches.map((m) =>
            m.condition?.customCondition
              ? {
                  ...m,
                  condition: {
                    ...m.condition,
                    customCondition: undefined,
                  },
                }
              : m
          );
        }
        finalMatches = descParsed.matches;
        detectedEntities = descParsed.detectedEntities;
        isMulti = isMulti || descParsed.isComprehensiveMulti;
        activeParsed = descParsed;
        matchedFrom.push('description');
        matchedOnlyWeakly = true;
      }
    }
  }

  // 6. Determine Final Classification, Publication Status, Content Channel & Applicability Predicate
  let classificationStatus: KnowledgeClassificationStatus = 'unmatched';
  let publicationStatus: KnowledgePublicationStatus = 'needs_review';
  let explanation = '';

  if (playlistConflictReason) {
    classificationStatus = 'playlist_conflict';
    publicationStatus = 'needs_review';
    explanation = playlistConflictReason;
  } else if (titleParsed.hasAmbiguousConflict) {
    classificationStatus = 'ambiguous';
    publicationStatus = 'needs_review';
    explanation =
      'Ambiguous multi-entity or conflicting conditions without explicit relation; queued for editorial review (fail-closed).';
    finalMatches = [];
  } else if (finalMatches.length === 0) {
    classificationStatus = 'unmatched';
    publicationStatus = 'needs_review';
    explanation =
      'No specific astrological placement, concept, dasha, or yoga matched deterministically; queued for editorial review.';
  } else if (matchedOnlyWeakly) {
    classificationStatus = 'ambiguous';
    publicationStatus = 'needs_review';
    explanation = `Weakly matched from ${matchedFrom.join(', ')} (${finalMatches.map((m) => m.librarySlug).slice(0, 3).join(', ')}); queued for editorial confirmation.`;
  } else if (isMulti || titleParsed.isComprehensiveMulti || finalMatches.length > 2) {
    classificationStatus = 'multi_subject';
    publicationStatus = 'classified';
    explanation = `Matched ${finalMatches.length} libraries (${finalMatches.slice(0, 4).map((m) => m.librarySlug).join(', ')}) from ${matchedFrom.join(' + ')}.`;
  } else {
    classificationStatus = 'clear';
    publicationStatus = 'classified';
    explanation = `Matched ${finalMatches.map((m) => m.librarySlug).join(', ')} from ${matchedFrom.join(' + ')}.`;
  }

  // Content Channel & Applicability Mode resolution
  let contentChannel: KnowledgeContentChannel = 'personal_chart';
  let applicabilityMode: KnowledgeApplicabilityMode = 'ambiguous_needs_review';
  const transitMeta: KnowledgeApplicabilityTransitMeta = {};

  if (publicationStatus === 'needs_review') {
    applicabilityMode = 'ambiguous_needs_review';
    contentChannel = activeParsed.hasTransitConceptMatch ? 'transit_evergreen' : 'personal_chart';
  } else if (activeParsed.hasTransitConceptMatch && !activeParsed.hasChartGatedMatch) {
    contentChannel = 'transit_evergreen';
    applicabilityMode = 'transit_evergreen';
    transitMeta.scope = 'evergreen';
    transitMeta.planets = detectedEntities.planets || [];
    transitMeta.signs = detectedEntities.signs || [];
  } else if (activeParsed.isComprehensiveMulti && activeParsed.anyOfClauses.length === 0) {
    contentChannel = activeParsed.hasFoundationalCue ? 'foundational' : 'cosmic_library';
    applicabilityMode = 'comprehensive_multi';
  } else if (activeParsed.anyOfClauses.length > 0) {
    contentChannel = 'personal_chart';
    applicabilityMode = 'any_of';
  } else if (activeParsed.hasFoundationalCue && !activeParsed.hasChartGatedMatch) {
    contentChannel = 'foundational';
    applicabilityMode = 'general_educational';
  } else if (activeParsed.requiredClauses.length > 0) {
    contentChannel = 'personal_chart';
    applicabilityMode = 'exact_all';
  } else {
    contentChannel = 'foundational';
    applicabilityMode = 'general_educational';
  }

  const applicability: KnowledgeVideoApplicabilityPredicate = {
    version: 1,
    mode: applicabilityMode,
    chartScope: activeParsed.chartScope,
    requiredClauses: applicabilityMode === 'exact_all' ? activeParsed.requiredClauses : [],
    ...(applicabilityMode === 'any_of' && activeParsed.anyOfClauses.length > 0
      ? { anyOfClauses: activeParsed.anyOfClauses }
      : {}),
    ...(activeParsed.multiSubjectType ? { multiSubjectType: activeParsed.multiSubjectType } : {}),
    ...(Object.keys(transitMeta).length > 0 ? { transitMeta } : {}),
    predicateSummary: buildPredicateSummary(
      applicabilityMode,
      activeParsed.requiredClauses,
      activeParsed.anyOfClauses,
      activeParsed.multiSubjectType,
      transitMeta
    ),
  };

  const evidence: KnowledgeClassificationEvidence = {
    matchedFrom,
    detectedEntities,
    playlistConflictReason,
    exclusionReason: null,
    explanation,
  };

  return {
    publicationStatus,
    classificationStatus,
    tradition,
    isShort: false,
    isHoroscopeOrEphemeral: false,
    contentChannel,
    applicability,
    transitMeta,
    libraryMatches: finalMatches,
    evidence,
    evidenceExplanation: explanation,
    detectedEntities,
  };
}
