import {
  DICTIONARY_VEDIC_PLANETS,
  DICTIONARY_WESTERN_OUTER_PLANETS,
  PRECOMPILED_PATTERNS,
  houseNumberToOrdinal,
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
  KnowledgeAssignmentSource,
  KnowledgeClassificationEvidence,
  KnowledgeClassificationStatus,
  KnowledgePublicationStatus,
  KnowledgeSourceType,
  KnowledgeTeachingCondition,
  KnowledgeTeachingScope,
  KnowledgeTradition,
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
const SPECIAL_ASPECT_SLUG_MAP = new Map<string, string>([
  ['Mars', 'vedic-mars-special-aspects'],
  ['Jupiter', 'vedic-jupiter-special-aspects'],
  ['Saturn', 'vedic-saturn-special-aspects'],
  ['Rahu', 'vedic-rahu-ketu-aspects'],
  ['Ketu', 'vedic-rahu-ketu-aspects'],
]);

// Pre-compiled exclusion & noise patterns
const SHORT_MARKER_RE = /#shorts?\b|\byoutube\s+shorts?\b|\/shorts\//i;
const EVERGREEN_PRINCIPLE_GUARD_RE =
  /\b(principles?|how\s+.+\s+works?|understanding|basics?\s+of|fundamentals?|explained|meaning\s+of|guide\s+to|overview|vedic\s+principles)\b/i;
const EXPLICIT_HOROSCOPE_RE =
  /\b(daily|weekly|monthly|yearly|annual|weekend|today'?s?|tomorrow'?s?|tonight'?s?|this\s+week'?s?|this\s+month'?s?|next\s+week'?s?|next\s+month'?s?)\s+(?:[a-z]+\s+){0,2}(?:horoscope|forecast|prediction|predictions|rashifal|panchang|tarot|reading)\b/i;
const SIGN_HOROSCOPE_RE = new RegExp(
  `\\b(${PRECOMPILED_PATTERNS.signPattern})\\b.*\\b(horoscope|rashifal|weekly\\s+forecast|monthly\\s+forecast|daily\\s+forecast)\\b`,
  'i'
);
const MONTH_YEAR_RE =
  /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\s+20[2-3]\d\b/i;
const YEAR_FORECAST_RE =
  /\b20[2-3]\d\b.*\b(?:horoscope|prediction|predictions|forecast|rashifal|for\s+all\s+signs|for\s+(?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces))\b|\b(?:horoscope|prediction|predictions|forecast|rashifal)\b.*\b20[2-3]\d\b/i;
const EPHEMERAL_TRANSIT_YEAR_RE =
  /\b(?:jupiter|saturn|mars|venus|mercury|rahu|ketu|sun|moon)\s+transit\s+20[2-3]\d\b/i;
const EPHEMERAL_TIME_WORD_RE =
  /\b(?:tomorrow|tonight|this\s+week|this\s+month|next\s+week|next\s+month)\b/i;
const PROMO_OR_NON_ASTRO_RE =
  /\b(?:book\s+(?:a|your)?\s*(?:private\s+)?(?:consultation|reading|session|appointment)|website\s+launch|channel\s+update|patreon|giveaway|discount\s+code|merchandise|subscribe\s+now|meditation\s+music|sleep\s+sounds|yoga\s+flow|unboxing)\b/i;

// Pre-compiled description sanitizer & concept patterns
const URL_RE = /https?:\/\/\S+|www\.\S+/gi;
const NOISE_LINE_RE =
  /^(?:book\b|follow\b|subscribe\b|watch\s+next|related\s+videos?|courses?:|disclaimer|instagram|twitter|facebook|whatsapp|contact|copyright|links?:)/i;
const JAIMINI_PATTERNS: Array<{ re: RegExp; slug: string }> = [
  { re: /\batmakaraka\b|\bkarakamsha\b|\b(?:ak)\s+(?:in|planet|jaimini)\b/i, slug: 'vedic-jaimini-atmakaraka' },
  { re: /\bamatyakaraka\b|\b(?:amk)\s+(?:in|planet|jaimini)\b/i, slug: 'vedic-jaimini-amatyakaraka' },
  { re: /\bdarakaraka\b|\b(?:dk)\s+(?:in|planet|jaimini)\b/i, slug: 'vedic-jaimini-darakaraka' },
  { re: /\barudha\s+lagna\b/i, slug: 'vedic-jaimini-arudha-lagna' },
  { re: /\bupapada\s+lagna\b|\bupapada\b/i, slug: 'vedic-jaimini-upapada-lagna' },
  { re: /\bchara\s+dasha\b/i, slug: 'vedic-jaimini-chara-dasha' },
  { re: /\bchara\s+karaka\b|\bjaimini\s+karaka\b/i, slug: 'vedic-jaimini-karakas' },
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
const GOCHAR_GENERAL_RE = /\b(?:gochar|vedic\s+transits?|how\s+transits?\s+work|principles?\s+of\s+.*transits?)\b/i;
const SATURN_RETURN_RE = /\bsaturn\s+return\b/i;
const WESTERN_TRANSIT_RE = /\b(?:annual\s+profections?|profections?|western\s+transits?|solar\s+return)\b/i;
const CORE_CONCEPT_PATTERNS: Array<{ re: RegExp; slug: string }> = [
  { re: /\bkendra\s+houses?\b/i, slug: 'vedic-concept-kendra-houses' },
  { re: /\btrikona\s+houses?\b/i, slug: 'vedic-concept-trikona-houses' },
  { re: /\bdusthana\s+houses?\b/i, slug: 'vedic-concept-dusthana-houses' },
  { re: /\bupachaya\s+houses?\b/i, slug: 'vedic-concept-upachaya-houses' },
  { re: /\bfunctional\s+(?:benefics?|malefics?)\b|\byogakaraka\b/i, slug: 'vedic-concept-functional-nature' },
  { re: /\bmaraka\b/i, slug: 'vedic-concept-maraka-planets' },
  { re: /\bbhava\s+chalit\b/i, slug: 'vedic-concept-bhava-chalit' },
  { re: /\bpanchang\b/i, slug: 'vedic-concept-panchang-elements' },
  { re: /\b(?:read|reading)\s+(?:a\s+)?(?:vedic\s+)?birth\s+chart\b|\bbirth\s+chart\s+basics\b/i, slug: 'vedic-concept-birth-chart-basics' },
];
const WESTERN_TEMPERAMENT_PATTERNS: Array<{ re: RegExp; slug: string }> = [
  { re: /\bfire\s+(?:element|signs?)\b/i, slug: 'western-temperament-fire' },
  { re: /\bearth\s+(?:element|signs?)\b/i, slug: 'western-temperament-earth' },
  { re: /\bair\s+(?:element|signs?)\b/i, slug: 'western-temperament-air' },
  { re: /\bwater\s+(?:element|signs?)\b/i, slug: 'western-temperament-water' },
  { re: /\bcardinal\s+(?:modality|signs?)\b/i, slug: 'western-temperament-cardinal' },
  { re: /\bfixed\s+(?:modality|signs?)\b/i, slug: 'western-temperament-fixed' },
  { re: /\bmutable\s+(?:modality|signs?)\b/i, slug: 'western-temperament-mutable' },
];
const INDIVIDUAL_HOUSE_TOKEN_RE = new RegExp(
  `\\b(${PRECOMPILED_PATTERNS.houseAnyPattern})\\b`,
  'gi'
);
const CONJUNCTION_EXPLICIT_WORD_RE = /\b(?:conjunct|conjunction|yuti|together|with)\b|[+&]/i;

function matchAllFresh(text: string, re: RegExp): RegExpMatchArray[] {
  re.lastIndex = 0;
  return Array.from(text.matchAll(re));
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

function sanitizeLeadingDescription(rawDescription: string): string {
  if (!rawDescription) return '';
  const lines = rawDescription
    .replace(URL_RE, ' ')
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !NOISE_LINE_RE.test(line));
  return normalizeAstroText(lines.join(' ').slice(0, 500));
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

    // Any outer planet in title/tags strongly signals Western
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

    // Broad parent playlist (e.g., vedic-planet-mars or vedic-divisional-d9) refined by child title is NOT a conflict
    if (pl.family === 'foundation_planet' && pl.planet && t.planet === pl.planet) {
      continue;
    }
    if (pl.family === 'foundation_house' && pl.house && t.house === pl.house) {
      continue;
    }
    if (pl.family === 'divisional_concept' && pl.divisionalChart && t.divisionalChart === pl.divisionalChart) {
      continue;
    }

    // Direct D1 vs Divisional chart conflict for the same planet/house
    if (
      (pl.family === 'planet_house' && t.family === 'divisional_placement') ||
      (pl.family === 'divisional_placement' && t.family === 'planet_house')
    ) {
      return `Playlist default '${playlistSlug}' conflicts with title divisional/natal placement '${tm.librarySlug}'.`;
    }

    // Same specific structural family but conflicting planet, house, sign, or lordship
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

interface ClauseParseOutput {
  matches: ClassifierLibraryMatch[];
  isComprehensiveMulti: boolean;
  detectedEntities: NonNullable<KnowledgeClassificationEvidence['detectedEntities']>;
}

function parseTextClauses(
  rawText: string,
  tradition: KnowledgeTradition,
  assignmentSource: KnowledgeAssignmentSource
): ClauseParseOutput {
  const matches: ClassifierLibraryMatch[] = [];
  const seenSlugs = new Set<string>();
  let isComprehensiveMulti = false;

  const detectedPlanets = new Set<string>();
  const detectedHouses = new Set<number>();
  const detectedSigns = new Set<string>();
  const detectedNakshatras = new Set<string>();
  const detectedLordships: Array<{ lordOfHouse: number; inHouse?: number }> = [];
  const detectedDivisionals = new Set<string>();
  const detectedYogas = new Set<string>();
  const detectedDashas: Array<{ level: 'md' | 'ad' | 'pd'; planet: string }> = [];
  let ascendantCondition: string | null = null;

  const addMatch = (m: ClassifierLibraryMatch) => {
    const condKey = JSON.stringify(m.condition || {});
    const dedupeKey = `${m.librarySlug}|${m.teachingScope}|${condKey}`;
    if (!seenSlugs.has(dedupeKey)) {
      seenSlugs.add(dedupeKey);
      matches.push(m);
    }
  };

  const normalizedFull = normalizeAstroText(rawText);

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
    const rawSign = am[1] || am[2];
    const resolved = rawSign ? resolveSignAlias(rawSign) : null;
    if (resolved) {
      ascendantCondition = resolved;
      detectedSigns.add(resolved);
    }
  }

  const clauses = splitAstroClauses(normalizedFull);

  for (const originalClause of clauses) {
    let clause = originalClause;
    const baseCondition: KnowledgeTeachingCondition = {};
    if (ascendantCondition) {
      baseCondition.ascendantSign = ascendantCondition;
    }

    // Strip ascendant condition suffix/prefix inside clause so it doesn't confuse placement regexes
    clause = clause.replace(PRECOMPILED_PATTERNS.ascendantConditionRe, (full) => ' '.repeat(full.length));

    // Check clause-local divisional context (or inherit global title divisional context)
    let clauseDivisional = globalDivisional;
    for (const dm of matchAllFresh(clause, PRECOMPILED_PATTERNS.divisionalGlobalRe)) {
      const resolved = resolveDivisionalAlias(dm[1]);
      if (resolved) {
        clauseDivisional = resolved;
        detectedDivisionals.add(resolved);
      }
    }
    if (clauseDivisional) {
      baseCondition.divisionalChart = clauseDivisional;
    }

    const defaultScope: KnowledgeTeachingScope = ascendantCondition
      ? 'specialized_conditional'
      : 'direct';

    // -------------------------------------------------------------------------
    // 1. Explicit Divisional Placement ("Mars in 9th House in D9 Navamsa")
    // -------------------------------------------------------------------------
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
      }
    }

    // -------------------------------------------------------------------------
    // 2. Multi-Subject Comprehensive ("Mars in All 12 Houses", "Mars in 6, 8 & 12")
    // -------------------------------------------------------------------------
    const all12 = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetAll12HousesRe);
    clause = all12.maskedClause;
    for (const m of all12.matches) {
      const planet = resolvePlanetAlias(m[1] || m[2] || m[3] || '');
      if (planet) {
        detectedPlanets.add(planet);
        isComprehensiveMulti = true;
        const pSlug = slugifyAstroEntity(planet);
        const useWestern = tradition === 'western' || WESTERN_OUTER_SET.has(planet);
        if (!useWestern) {
          addMatch({
            librarySlug: `vedic-planet-${pSlug}`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
        for (let h = 1; h <= 12; h++) {
          detectedHouses.add(h);
          const ord = houseNumberToOrdinal(h);
          addMatch({
            librarySlug: `${useWestern ? 'western' : 'vedic'}-${pSlug}-in-${ord}-house`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

    const allPlanets = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.allPlanetsInHouseRe);
    clause = allPlanets.maskedClause;
    for (const m of allPlanets.matches) {
      const house = resolveHouseToken(m[1] || '');
      if (house) {
        detectedHouses.add(house);
        isComprehensiveMulti = true;
        const ord = houseNumberToOrdinal(house);
        if (tradition !== 'western') {
          addMatch({
            librarySlug: `vedic-house-${ord}`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
        for (const p of DICTIONARY_VEDIC_PLANETS) {
          detectedPlanets.add(p);
          addMatch({
            librarySlug: `${tradition === 'western' ? 'western' : 'vedic'}-${slugifyAstroEntity(p)}-in-${ord}-house`,
            teachingScope: 'comprehensive_multi',
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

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
          }
        }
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
        addMatch({
          librarySlug: `western-aspect-${slugifyAstroEntity(aspectType)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: `${p1} ${aspectType} ${p2}`,
        });
        if (leftHouse) {
          detectedHouses.add(leftHouse);
          addMatch({
            librarySlug: `western-${slugifyAstroEntity(p1)}-in-${houseNumberToOrdinal(leftHouse)}-house`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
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
        addMatch({
          librarySlug: SPECIAL_ASPECT_SLUG_MAP.get(planet) || 'vedic-aspects-drishti-basics',
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: `${planet} aspecting ${houseNumberToOrdinal(targetHouse)} House`,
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
        addMatch({
          librarySlug: SPECIAL_ASPECT_SLUG_MAP.get(planet) || 'vedic-aspects-drishti-basics',
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: targetHouse
            ? `${planet} aspect on ${houseNumberToOrdinal(targetHouse)} House`
            : `${planet} planetary aspect`,
        });
      }
    }

    const aspectToPlanet = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.vedicAspectToPlanetRe);
    clause = aspectToPlanet.maskedClause;
    for (const m of aspectToPlanet.matches) {
      const p1 = resolvePlanetAlias(m[1] || '');
      const p2 = resolvePlanetAlias(m[2] || '');
      if (p1 && p2) {
        detectedPlanets.add(p1);
        detectedPlanets.add(p2);
        addMatch({
          librarySlug: SPECIAL_ASPECT_SLUG_MAP.get(p1) || 'vedic-aspects-drishti-basics',
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: `${p1} aspecting ${p2}`,
        });
      }
    }

    // -------------------------------------------------------------------------
    // 4. House Lordship & Ascendant Lord Placements (before planet_house / sign_house)
    // -------------------------------------------------------------------------
    const ascLord = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.ascendantLordInHouseRe);
    clause = ascLord.maskedClause;
    for (const m of ascLord.matches) {
      const inH = resolveHouseToken(m[1] || '');
      if (inH) {
        detectedHouses.add(1);
        detectedHouses.add(inH);
        detectedLordships.push({ lordOfHouse: 1, inHouse: inH });
        addMatch({
          librarySlug: `vedic-ascendant-lord-in-${houseNumberToOrdinal(inH)}-house`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
      }
    }

    const houseLord = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.houseLordInHouseRe);
    clause = houseLord.maskedClause;
    for (const m of houseLord.matches) {
      const lordOfH = resolveHouseToken(m[1] || m[2] || '');
      const inH = resolveHouseToken(m[3] || '');
      if (lordOfH && inH) {
        detectedHouses.add(lordOfH);
        detectedHouses.add(inH);
        detectedLordships.push({ lordOfHouse: lordOfH, inHouse: inH });
        addMatch({
          librarySlug: `vedic-${houseNumberToOrdinal(lordOfH)}-lord-in-${houseNumberToOrdinal(inH)}-house`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
        if (lordOfH === 1) {
          addMatch({
            librarySlug: `vedic-ascendant-lord-in-${houseNumberToOrdinal(inH)}-house`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 5. Dasha & Transit Timing (MD+AD before standalone MD/AD)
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
        addMatch({
          librarySlug: `vedic-dasha-${slugifyAstroEntity(mdP)}-md-${slugifyAstroEntity(adP)}-ad`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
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
        addMatch({
          librarySlug: `vedic-dasha-${slugifyAstroEntity(mdP)}-md-${slugifyAstroEntity(adP)}-ad`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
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
        addMatch({
          librarySlug: `vedic-mahadasha-${slugifyAstroEntity(p)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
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
        addMatch({
          librarySlug: 'vedic-pratyantardasha-principles',
          teachingScope: ascendantCondition ? 'specialized_conditional' : 'specialized_conditional',
          condition: { ...baseCondition, customCondition: `Antardasha: ${p}` },
          assignmentSource,
          editorialNote: `${p} Antardasha (sub-period)`,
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
        addMatch({
          librarySlug: `vedic-mahadasha-${slugifyAstroEntity(p)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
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
      addMatch({ librarySlug: 'vedic-sade-sati-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }
    if (DOUBLE_TRANSIT_RE.test(clause)) {
      detectedPlanets.add('Jupiter');
      detectedPlanets.add('Saturn');
      addMatch({ librarySlug: 'vedic-double-transit-principle', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (JUPITER_TRANSIT_RE.test(clause)) {
      detectedPlanets.add('Jupiter');
      addMatch({ librarySlug: 'vedic-jupiter-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (SATURN_TRANSIT_RE.test(clause)) {
      detectedPlanets.add('Saturn');
      addMatch({ librarySlug: 'vedic-saturn-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (RAHU_KETU_TRANSIT_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-rahu-ketu-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (GOCHAR_GENERAL_RE.test(clause)) {
      addMatch({ librarySlug: 'vedic-gochar-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }

    if (SATURN_RETURN_RE.test(clause)) {
      detectedPlanets.add('Saturn');
      addMatch({ librarySlug: 'western-transit-saturn-return', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    } else if (WESTERN_TRANSIT_RE.test(clause)) {
      addMatch({ librarySlug: 'western-transit-principles', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
    }

    // -------------------------------------------------------------------------
    // 6. Nakshatras, Padas & Planet-in-Nakshatra
    // -------------------------------------------------------------------------
    const planetNak = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetInNakshatraRe);
    clause = planetNak.maskedClause;
    for (const m of planetNak.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const nak = resolveNakshatraAlias(m[2] || '');
      if (planet && nak && VEDIC_PLANET_INDEX.has(planet)) {
        detectedPlanets.add(planet);
        detectedNakshatras.add(nak);
        addMatch({
          librarySlug: `vedic-${slugifyAstroEntity(planet)}-in-nakshatra-${slugifyAstroEntity(nak)}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
      }
    }

    const nakPada = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.nakshatraPadaRe);
    clause = nakPada.maskedClause;
    for (const m of nakPada.matches) {
      const nak = resolveNakshatraAlias(m[1] || '');
      const pada = Number(m[2] || m[3] || m[4] || 0);
      if (nak && pada >= 1 && pada <= 4) {
        detectedNakshatras.add(nak);
        addMatch({
          librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}-pada-${pada}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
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

    for (const ym of matchAllFresh(clause, PRECOMPILED_PATTERNS.yogaGlobalRe)) {
      const yogaKey = resolveYogaAlias(ym[1] || '');
      if (yogaKey) {
        detectedYogas.add(yogaKey);
        addMatch({
          librarySlug: `vedic-yoga-${yogaKey}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
      }
    }

    for (const jp of JAIMINI_PATTERNS) {
      if (jp.re.test(clause)) {
        addMatch({ librarySlug: jp.slug, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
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
    // 8. Conjunctions (only when explicit conjunction cue present)
    // -------------------------------------------------------------------------
    const conj = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetConjunctionRe);
    for (const m of conj.matches) {
      const fullSpan = m[0] || '';
      if (!CONJUNCTION_EXPLICIT_WORD_RE.test(fullSpan) && !/\b(?:conjunction|yuti|conjunct)\b/i.test(clause)) {
        continue;
      }
      const p1 = resolvePlanetAlias(m[1] || '');
      const p2 = resolvePlanetAlias(m[2] || '');
      if (!p1 || !p2 || p1 === p2) continue;
      if ((p1 === 'Rahu' && p2 === 'Ketu') || (p1 === 'Ketu' && p2 === 'Rahu')) continue;

      detectedPlanets.add(p1);
      detectedPlanets.add(p2);

      const i1 = VEDIC_PLANET_INDEX.get(p1);
      const i2 = VEDIC_PLANET_INDEX.get(p2);
      if (i1 !== undefined && i2 !== undefined && tradition !== 'western') {
        const ordered = i1 < i2 ? [p1, p2] : [p2, p1];
        addMatch({
          librarySlug: `vedic-conjunction-${slugifyAstroEntity(ordered[0])}-${slugifyAstroEntity(ordered[1])}`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
      } else {
        addMatch({
          librarySlug: 'western-aspect-conjunction',
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
          editorialNote: `${p1} + ${p2} conjunction`,
        });
      }
    }

    // -------------------------------------------------------------------------
    // 9. Planetary Conditions
    // -------------------------------------------------------------------------
    const condPlanet = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.conditionWithPlanetRe);
    clause = condPlanet.maskedClause;
    for (const m of condPlanet.matches) {
      const rawCond = m[1] || m[4] || '';
      const rawPlanet = m[2] || m[3] || '';
      const condKey = resolveConditionAlias(rawCond);
      const planet = resolvePlanetAlias(rawPlanet);
      if (!condKey || !planet) continue;
      detectedPlanets.add(planet);

      if (tradition === 'western' || WESTERN_OUTER_SET.has(planet)) {
        if (condKey === 'retrogression') {
          addMatch({ librarySlug: 'western-condition-retrograde', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
        } else if (condKey === 'combustion') {
          addMatch({ librarySlug: 'western-condition-cazimi-combust', teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
        }
        continue;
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
      } else {
        addMatch({ librarySlug: `vedic-condition-${condKey}`, teachingScope: defaultScope, condition: { ...baseCondition }, assignmentSource });
      }
    }

    // -------------------------------------------------------------------------
    // 10. Placements: Planet-in-House, Sign-in-House, Planet-in-Sign, Western Sun/Moon/Rising
    // -------------------------------------------------------------------------
    if (tradition === 'western') {
      const wRoles = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.westernSignRoleRe);
      clause = wRoles.maskedClause;
      for (const m of wRoles.matches) {
        const sign = resolveSignAlias(m[1] || m[4] || '');
        const role = (m[2] || m[3] || '').toLowerCase();
        if (sign && role) {
          detectedSigns.add(sign);
          const sSlug = slugifyAstroEntity(sign);
          const roleSlug = role.includes('sun') ? 'sun' : role.includes('moon') ? 'moon' : 'rising';
          addMatch({
            librarySlug: `western-${roleSlug}-${sSlug}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

    const pHouse = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetInHouseRe);
    clause = pHouse.maskedClause;
    for (const m of pHouse.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const house = resolveHouseToken(m[2] || m[3] || m[4] || '');
      if (planet && house) {
        detectedPlanets.add(planet);
        detectedHouses.add(house);

        // CRITICAL: Never assign divisional placement as D1 planet_house!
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
        } else {
          const useWestern = tradition === 'western' || WESTERN_OUTER_SET.has(planet);
          addMatch({
            librarySlug: `${useWestern ? 'western' : 'vedic'}-${slugifyAstroEntity(planet)}-in-${houseNumberToOrdinal(house)}-house`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

    const sHouse = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.signInHouseRe);
    clause = sHouse.maskedClause;
    for (const m of sHouse.matches) {
      const sign = resolveSignAlias(m[1] || '');
      const house = resolveHouseToken(m[2] || m[3] || m[4] || '');
      if (sign && house) {
        detectedSigns.add(sign);
        detectedHouses.add(house);
        addMatch({
          librarySlug: `vedic-${slugifyAstroEntity(sign)}-in-${houseNumberToOrdinal(house)}-house`,
          teachingScope: defaultScope,
          condition: { ...baseCondition },
          assignmentSource,
        });
      }
    }

    const pSign = maskMatchedSpans(clause, PRECOMPILED_PATTERNS.planetInSignRe);
    clause = pSign.maskedClause;
    for (const m of pSign.matches) {
      const planet = resolvePlanetAlias(m[1] || '');
      const sign = resolveSignAlias(m[2] || '');
      if (planet && sign) {
        detectedPlanets.add(planet);
        detectedSigns.add(sign);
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
        } else {
          const useWestern = tradition === 'western' || WESTERN_OUTER_SET.has(planet);
          addMatch({
            librarySlug: `${useWestern ? 'western' : 'vedic'}-${slugifyAstroEntity(planet)}-in-${slugifyAstroEntity(sign)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
        }
      }
    }

    // -------------------------------------------------------------------------
    // 11. Standalone Concepts & Foundations (when no specific relation consumed clause)
    // -------------------------------------------------------------------------
    if (matches.length === 0) {
      for (const nakM of matchAllFresh(clause, PRECOMPILED_PATTERNS.nakshatraGlobalRe)) {
        const nak = resolveNakshatraAlias(nakM[1] || '');
        if (nak) {
          detectedNakshatras.add(nak);
          addMatch({
            librarySlug: `vedic-nakshatra-${slugifyAstroEntity(nak)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
          });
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
          addMatch({
            librarySlug:
              tradition === 'western'
                ? `western-rising-${slugifyAstroEntity(sign)}`
                : `vedic-ascendant-${slugifyAstroEntity(sign)}`,
            teachingScope: defaultScope,
            condition: { ...baseCondition },
            assignmentSource,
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
  }

  return {
    matches,
    isComprehensiveMulti,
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

  // 2. Horoscope & Ephemeral Forecast Exclusion (preserving evergreen Dasha & Transit Principles)
  const isEvergreenPrinciple = EVERGREEN_PRINCIPLE_GUARD_RE.test(title);
  const titleHasHoroscope =
    EXPLICIT_HOROSCOPE_RE.test(title) ||
    SIGN_HOROSCOPE_RE.test(title) ||
    YEAR_FORECAST_RE.test(title) ||
    EPHEMERAL_TRANSIT_YEAR_RE.test(title) ||
    (MONTH_YEAR_RE.test(title) && !isEvergreenPrinciple) ||
    (EPHEMERAL_TIME_WORD_RE.test(title) && !isEvergreenPrinciple);

  if (titleHasHoroscope) {
    const reason = 'Excluded: Horoscope or date-specific forecast (non-evergreen).';
    return {
      publicationStatus: 'excluded',
      classificationStatus: 'unmatched',
      tradition,
      isShort: false,
      isHoroscopeOrEphemeral: true,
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

  // 3. Parse Title First (Authoritative Primary Evidence)
  const titleParsed = parseTextClauses(title, tradition, 'deterministic');

  // Promotional / Booking / Non-astrology check when Title carries zero astrological entities
  if (titleParsed.matches.length === 0 && PROMO_OR_NON_ASTRO_RE.test(title)) {
    const reason = 'Excluded: Promotional, booking, or non-astrology title.';
    return {
      publicationStatus: 'excluded',
      classificationStatus: 'unmatched',
      tradition,
      isShort: false,
      isHoroscopeOrEphemeral: false,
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

  if (finalMatches.length > 0) {
    matchedFrom.push('title');
  }

  // 4. Playlist-Assisted Classification + Conflict Detection
  const playlistSlug = sourceContext.defaultLibrarySlug?.trim() || '';
  let playlistConflictReason: string | null = null;

  if (playlistSlug) {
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
      // Title was poetic/broad and had no direct match — adopt playlist default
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
  if (finalMatches.length === 0 && tagsJoined) {
    const tagParsed = parseTextClauses(tagsJoined, tradition, 'deterministic');
    if (tagParsed.matches.length > 0) {
      finalMatches = tagParsed.matches;
      detectedEntities = tagParsed.detectedEntities;
      isMulti = isMulti || tagParsed.isComprehensiveMulti;
      matchedFrom.push('tags');
      matchedOnlyWeakly = finalMatches.length > 2;
    }
  }

  if (finalMatches.length === 0 && sanitizedDesc) {
    const descParsed = parseTextClauses(sanitizedDesc, tradition, 'deterministic');
    if (descParsed.matches.length > 0) {
      finalMatches = descParsed.matches;
      detectedEntities = descParsed.detectedEntities;
      isMulti = isMulti || descParsed.isComprehensiveMulti;
      matchedFrom.push('description');
      matchedOnlyWeakly = true;
    }
  }

  // 6. Determine Final Classification & Publication Status (No uncalibrated confidence percentages)
  let classificationStatus: KnowledgeClassificationStatus = 'unmatched';
  let publicationStatus: KnowledgePublicationStatus = 'needs_review';
  let explanation = '';

  if (playlistConflictReason) {
    classificationStatus = 'playlist_conflict';
    publicationStatus = 'needs_review';
    explanation = playlistConflictReason;
  } else if (finalMatches.length === 0) {
    classificationStatus = 'unmatched';
    publicationStatus = 'needs_review';
    explanation = 'No specific astrological placement, concept, dasha, or yoga matched deterministically; queued for editorial review.';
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
    libraryMatches: finalMatches,
    evidence,
    evidenceExplanation: explanation,
    detectedEntities,
  };
}
