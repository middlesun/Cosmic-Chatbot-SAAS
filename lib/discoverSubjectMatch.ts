/**
 * Pure, deterministic Discover/Videos → "What it means" canonical subject key resolver.
 * Strictly zero `node:*` imports. Safe for browsers, Cloudflare Workers, and Node.
 *
 * Guarantees 1:1 canonical key parity with Chart Breakdown (`InsightsOverviewPanel` &
 * `InsightsDetailTabs`) and strict chart-match rejection:
 * - Shows `What it means` ONLY on an exact deterministic match with the active profile.
 * - Never forces or reframes an unmatched topic (e.g. Taurus Ascendant for Scorpio rising).
 * - Keeps scopes isolated (`fact:planet:mars` vs `fact:house_lord:1` vs `fact:planet_d1_d9:mars`).
 * - Excludes general astrology concepts, Western topics, Dasha/Transit timing, D10, and
 *   specialized conditions/roles that do not share an exact Chart Breakdown key.
 */

import {
  NATAL_TEMPORAL_INTERVAL_SENTINEL,
  validateCanonicalSubjectIdentity,
} from './subjectInterpretationKey';
import type { KnowledgeDiscoverPlanetProfile } from './knowledgeTypes';

export type DiscoverSubjectMatchKind =
  | 'ascendant'
  | 'planet'
  | 'planet_d1_d9'
  | 'house'
  | 'house_lord'
  | 'karaka';

export type DiscoverSubjectMatchResult =
  | {
      matched: true;
      canonicalSubjectKey: string;
      scope: 'natal';
      temporalIntervalKey: 'natal';
      subjectLabel: string;
      subjectSummary: string | null;
      matchKind: DiscoverSubjectMatchKind;
    }
  | {
      matched: false;
      reason: string;
      truthLine?: string | null;
    };

export interface DiscoverTopicMatchInput {
  slug: string;
  title?: string | null;
  subtitle?: string | null;
  category?: string | null;
  collectionScope?: string | null;
  chartFactLabel?: string | null;
}

export interface DiscoverActiveProfileMatchInput {
  id?: string | null;
  ascendantSign?: string | null;
  moonSign?: string | null;
}

const CANONICAL_PLANETS = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
  'rahu',
  'ketu',
] as const;

type CanonicalPlanetSlug = (typeof CANONICAL_PLANETS)[number];

const CANONICAL_SIGNS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
] as const;

const HOUSE_ORDINALS = [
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

const PLANET_SET = new Set<string>(CANONICAL_PLANETS);
const SIGN_SET = new Set<string>(CANONICAL_SIGNS);

const KARAKA_SLUG_MAP: Record<string, { code: string; stem: string; label: string }> = {
  'vedic-jaimini-atmakaraka': { code: 'ak', stem: 'atmakaraka', label: 'Atmakaraka (AK)' },
  'vedic-jaimini-amatyakaraka': { code: 'amk', stem: 'amatyakaraka', label: 'Amatyakaraka (AmK)' },
  'vedic-jaimini-bhratrukaraka': { code: 'bk', stem: 'bhratrukaraka', label: 'Bhratrukaraka (BK)' },
  'vedic-jaimini-matrukaraka': { code: 'mk', stem: 'matrukaraka', label: 'Matrukaraka (MK)' },
  'vedic-jaimini-putrakaraka': { code: 'pk', stem: 'putrakaraka', label: 'Putrakaraka (PK)' },
  'vedic-jaimini-gnatikaraka': { code: 'gk', stem: 'gnatikaraka', label: 'Gnatikaraka (GK)' },
  'vedic-jaimini-darakaraka': { code: 'dk', stem: 'darakaraka', label: 'Darakaraka (DK)' },
};

function toTitleCase(val: string): string {
  return val
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function normalizeSlugToken(raw: string | null | undefined): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeLooseText(raw: string | null | undefined): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseHouseNumberFromToken(raw: string | null | undefined): number | null {
  const s = String(raw || '').trim().toLowerCase();
  const m = s.match(/^(1[0-2]|[1-9])(?:st|nd|rd|th)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

function extractHouseNumberFromProfileText(raw: string | null | undefined): number | null {
  const norm = normalizeLooseText(raw);
  const mOrd = norm.match(/\b(1[0-2]|[1-9])(?:st|nd|rd|th)\s+house\b/);
  if (mOrd) return Number(mOrd[1]);
  const mHouse = norm.match(/\bhouse\s+(1[0-2]|[1-9])\b/);
  if (mHouse) return Number(mHouse[1]);
  const mH = norm.match(/\bh(1[0-2]|[1-9])\b/);
  if (mH) return Number(mH[1]);
  return null;
}

function extractSignFromProfileText(raw: string | null | undefined): string | null {
  const norm = normalizeLooseText(raw);
  for (const token of norm.split(' ')) {
    if (SIGN_SET.has(token)) return token;
  }
  return null;
}

function extractD9Placement(planetProfile: KnowledgeDiscoverPlanetProfile): {
  sign: string | null;
  house: number | null;
  rawLabel: string | null;
} {
  for (const entry of planetProfile.divisionalCharts || []) {
    const norm = normalizeLooseText(entry);
    if (!/\bd9\b|\bnavamsa\b/.test(norm)) continue;
    const sign = extractSignFromProfileText(entry);
    const house = extractHouseNumberFromProfileText(entry);
    return { sign, house, rawLabel: entry };
  }
  return { sign: null, house: null, rawLabel: null };
}

function planetOwnsHouse(
  planetProfile: KnowledgeDiscoverPlanetProfile,
  houseNum: number
): boolean {
  const ord = HOUSE_ORDINALS[houseNum - 1];
  for (const role of planetProfile.functionalLordship || []) {
    const norm = normalizeLooseText(role);
    if (
      houseNum === 1 &&
      /\blagnesh\b|\blagna\s+lord\b|\bascendant\s+lord\b|\b1st\s+lord\b/.test(norm)
    ) {
      return true;
    }
    if (
      new RegExp(`\\b${ord}\\s+lord\\b`).test(norm) ||
      new RegExp(`\\blord\\s+of\\s+(?:the\\s+)?${ord}\\b`).test(norm) ||
      new RegExp(`\\blord\\s+of\\s+h?${houseNum}\\b`).test(norm) ||
      new RegExp(`\\bh${houseNum}\\s+lord\\b`).test(norm)
    ) {
      return true;
    }
    const compoundMatch = norm.match(
      /\b((?:(?:1[0-2]|[1-9])(?:st|nd|rd|th)(?:\s*(?:and|&|\/)\s*)?)+)\s+lord\b/
    );
    if (compoundMatch) {
      const nums = compoundMatch[1].match(/\d+/g) || [];
      if (nums.some((n) => Number(n) === houseNum)) return true;
    }
  }
  return false;
}

function buildMatchedResult(params: {
  canonicalSubjectKey: string;
  subjectLabel: string;
  subjectSummary?: string | null;
  matchKind: DiscoverSubjectMatchKind;
}): DiscoverSubjectMatchResult {
  const validation = validateCanonicalSubjectIdentity({
    canonicalSubjectKey: params.canonicalSubjectKey,
    scope: 'natal',
    temporalIntervalKey: NATAL_TEMPORAL_INTERVAL_SENTINEL,
  });
  if (!validation.ok) {
    return {
      matched: false,
      reason: 'Canonical subject key did not satisfy natal identity rules.',
    };
  }
  return {
    matched: true,
    canonicalSubjectKey: validation.identity.canonicalSubjectKey,
    scope: 'natal',
    temporalIntervalKey: 'natal',
    subjectLabel: params.subjectLabel,
    subjectSummary: params.subjectSummary || null,
    matchKind: params.matchKind,
  };
}

function findPlanetProfile(
  planetProfiles: ReadonlyArray<KnowledgeDiscoverPlanetProfile> | null | undefined,
  planetSlug: CanonicalPlanetSlug
): KnowledgeDiscoverPlanetProfile | null {
  if (!Array.isArray(planetProfiles) || planetProfiles.length === 0) return null;
  return (
    planetProfiles.find((p) => String(p.planet || '').trim().toLowerCase() === planetSlug) || null
  );
}

/**
 * Resolves a Videos / Discover topic (library section or topic slug) to its EXACT
 * Chart Breakdown canonical subject key ONLY on a strict deterministic chart match.
 */
export function resolveDiscoverSubjectMatch(params: {
  topic: DiscoverTopicMatchInput | null | undefined;
  activeProfile: DiscoverActiveProfileMatchInput | null | undefined;
  planetProfiles?: ReadonlyArray<KnowledgeDiscoverPlanetProfile> | null;
}): DiscoverSubjectMatchResult {
  const topic = params.topic;
  if (!topic || !topic.slug) {
    return { matched: false, reason: 'No topic metadata provided.' };
  }

  // Strictly exclude general educational Cosmic Library collections
  if (topic.collectionScope === 'astrology') {
    return { matched: false, reason: 'General educational collection.' };
  }

  const slug = normalizeSlugToken(topic.slug);
  if (!slug) {
    return { matched: false, reason: 'Invalid topic slug.' };
  }

  // Strict tradition isolation & non-matching scope guards
  if (slug.startsWith('western-')) {
    return { matched: false, reason: 'Western astrology topic is isolated from Vedic readings.' };
  }
  if (
    slug.startsWith('vedic-concept-') ||
    slug === 'vedic-ascendant-foundations' ||
    slug.startsWith('vedic-sign-') ||
    slug.startsWith('vedic-nakshatra-')
  ) {
    return { matched: false, reason: 'General concept topic has no direct chart-specific key.' };
  }
  if (slug.startsWith('vedic-mahadasha-') || slug.startsWith('vedic-dasha-')) {
    return {
      matched: false,
      reason: 'Dasha timing interpretations require a dated temporal interval.',
    };
  }
  if (slug.startsWith('vedic-condition-') || slug.startsWith('vedic-role-')) {
    return {
      matched: false,
      reason:
        'Specialized condition or functional-role topic is kept separate from base natal planet readings.',
    };
  }
  if (
    slug.startsWith('vedic-divisional-') ||
    slug.startsWith('vedic-d10-') ||
    slug.startsWith('vedic-d9-ascendant-') ||
    slug.startsWith('vedic-d9-conjunction-')
  ) {
    return {
      matched: false,
      reason: 'Divisional topic does not have a matching Chart Breakdown canonical key.',
    };
  }
  if (
    slug.startsWith('vedic-conjunction-') ||
    slug.startsWith('vedic-aspect-') ||
    slug.startsWith('vedic-yoga-') ||
    slug.startsWith('vedic-dosha-') ||
    slug === 'vedic-parivartana-yoga' ||
    slug === 'vedic-jaimini-karakas' ||
    slug.startsWith('vedic-jaimini-karakamsha-')
  ) {
    return {
      matched: false,
      reason: 'Formation topic does not share a 1:1 deterministic canonical key with Chart Breakdown.',
    };
  }

  if (!params.activeProfile) {
    return { matched: false, reason: 'No active birth profile selected.' };
  }

  // 1. Ascendant: vedic-ascendant-<sign> -> fact:ascendant
  const ascMatch = slug.match(/^vedic-ascendant-([a-z]+)$/);
  if (ascMatch && SIGN_SET.has(ascMatch[1])) {
    const requestedSign = ascMatch[1];
    const actualSignSlug = extractSignFromProfileText(params.activeProfile.ascendantSign);
    if (!actualSignSlug) {
      return { matched: false, reason: 'Active profile Ascendant sign is unavailable.' };
    }
    if (actualSignSlug !== requestedSign) {
      const actualLabel = toTitleCase(actualSignSlug);
      return {
        matched: false,
        reason: `Ascendant mismatch: requested ${toTitleCase(requestedSign)}, chart is ${actualLabel}.`,
        truthLine: `Your Ascendant is ${actualLabel}`,
      };
    }
    const label = `${toTitleCase(actualSignSlug)} Ascendant`;
    return buildMatchedResult({
      canonicalSubjectKey: 'fact:ascendant',
      subjectLabel: label,
      subjectSummary: topic.chartFactLabel || `${label} (Lagna)`,
      matchKind: 'ascendant',
    });
  }

  // 2. Natal House: vedic-house-<ord|num> -> fact:house:<1-12>
  const houseMatch = slug.match(/^vedic-house-(1[0-2]|[1-9])(?:st|nd|rd|th)?$/);
  if (houseMatch) {
    const h = parseHouseNumberFromToken(houseMatch[1]);
    if (!h) return { matched: false, reason: 'Invalid house number.' };
    const ord = HOUSE_ORDINALS[h - 1];
    return buildMatchedResult({
      canonicalSubjectKey: `fact:house:${h}`,
      subjectLabel: `House ${h}`,
      subjectSummary: topic.chartFactLabel || `${ord} House`,
      matchKind: 'house',
    });
  }

  // 3. House Lord in House: vedic-ascendant-lord-in-<ord>-house | vedic-<m>th-lord-in-<n>th-house -> fact:house_lord:<m>
  const ascLordMatch = slug.match(/^vedic-ascendant-lord-in-(1[0-2]|[1-9])(?:st|nd|rd|th)?-house$/);
  const genericLordMatch = slug.match(
    /^vedic-(1[0-2]|[1-9])(?:st|nd|rd|th)?-lord-in-(1[0-2]|[1-9])(?:st|nd|rd|th)?-house$/
  );
  if (ascLordMatch || genericLordMatch) {
    const lordOfHouse = ascLordMatch ? 1 : Number(genericLordMatch![1]);
    const targetHouse = ascLordMatch ? Number(ascLordMatch[1]) : Number(genericLordMatch![2]);
    if (!params.planetProfiles || params.planetProfiles.length === 0) {
      return {
        matched: false,
        reason: 'Planet placement details required to verify house lordship.',
      };
    }
    const ownerProfile = params.planetProfiles.find((p) => planetOwnsHouse(p, lordOfHouse));
    if (!ownerProfile) {
      return { matched: false, reason: `House ${lordOfHouse} lord could not be verified.` };
    }
    const actualHouse = extractHouseNumberFromProfileText(ownerProfile.house);
    if (!actualHouse) {
      return {
        matched: false,
        reason: `House placement for ${ownerProfile.planet} is unavailable.`,
      };
    }
    if (actualHouse !== targetHouse) {
      const lordLabel =
        lordOfHouse === 1 ? 'Ascendant lord' : `${HOUSE_ORDINALS[lordOfHouse - 1]} lord`;
      return {
        matched: false,
        reason: `House lord mismatch: ${ownerProfile.planet} is in H${actualHouse}, not H${targetHouse}.`,
        truthLine: `Your ${lordLabel} (${ownerProfile.planet}) is in the ${HOUSE_ORDINALS[actualHouse - 1]} house`,
      };
    }
    const lordLabel =
      lordOfHouse === 1 ? '1st House Lord' : `${HOUSE_ORDINALS[lordOfHouse - 1]} House Lord`;
    return buildMatchedResult({
      canonicalSubjectKey: `fact:house_lord:${lordOfHouse}`,
      subjectLabel: `${lordLabel} in ${HOUSE_ORDINALS[targetHouse - 1]} House`,
      subjectSummary: `${ownerProfile.planet} (${lordLabel}) in ${HOUSE_ORDINALS[targetHouse - 1]} House`,
      matchKind: 'house_lord',
    });
  }

  // 4. Jaimini Chara Karakas: vedic-jaimini-atmakaraka -> fact:karaka:ak (etc.)
  const karakaSpec = KARAKA_SLUG_MAP[slug];
  if (karakaSpec) {
    if (!params.planetProfiles || params.planetProfiles.length === 0) {
      return {
        matched: false,
        reason: 'Planet karaka details required to verify exact Jaimini role.',
      };
    }
    const holder = params.planetProfiles.find((p) =>
      (p.jaiminiKarakas || []).some((k) => {
        const norm = normalizeLooseText(k);
        return norm.includes(karakaSpec.stem) || new RegExp(`\\b${karakaSpec.code}\\b`).test(norm);
      })
    );
    if (!holder) {
      return {
        matched: false,
        reason: `${karakaSpec.label} is not assigned in this chart snapshot.`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:karaka:${karakaSpec.code}`,
      subjectLabel: `${karakaSpec.label}: ${holder.planet}`,
      subjectSummary: `${holder.planet} serves as ${karakaSpec.label} (${holder.sign} · ${holder.house})`,
      matchKind: 'karaka',
    });
  }

  // 5. D9 Navamsa planet placement (STRICTLY isolated from D1 fact:planet:<p>)
  const d9HouseMatch = slug.match(/^vedic-d9-([a-z]+)-in-(1[0-2]|[1-9])(?:st|nd|rd|th)?-house$/);
  if (d9HouseMatch && PLANET_SET.has(d9HouseMatch[1])) {
    const pSlug = d9HouseMatch[1] as CanonicalPlanetSlug;
    const requestedHouse = Number(d9HouseMatch[2]);
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    if (!pp) {
      return {
        matched: false,
        reason: `Planet placement details unavailable for ${toTitleCase(pSlug)}.`,
      };
    }
    const d9 = extractD9Placement(pp);
    if (!d9.house) {
      return { matched: false, reason: `D9 Navamsa house unavailable for ${pp.planet}.` };
    }
    if (d9.house !== requestedHouse) {
      return {
        matched: false,
        reason: `D9 house mismatch for ${pp.planet}: actual H${d9.house}, requested H${requestedHouse}.`,
        truthLine: `In your D9 Navamsa, ${pp.planet} is in the ${HOUSE_ORDINALS[d9.house - 1]} house`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:planet_d1_d9:${pSlug}`,
      subjectLabel: `${pp.planet} D1 → D9`,
      subjectSummary: d9.rawLabel || `${pp.planet} in D9 ${HOUSE_ORDINALS[d9.house - 1]} House`,
      matchKind: 'planet_d1_d9',
    });
  }

  const d9SignMatch = slug.match(/^vedic-d9-([a-z]+)-in-([a-z]+)$/);
  if (d9SignMatch && PLANET_SET.has(d9SignMatch[1]) && SIGN_SET.has(d9SignMatch[2])) {
    const pSlug = d9SignMatch[1] as CanonicalPlanetSlug;
    const requestedSign = d9SignMatch[2];
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    if (!pp) {
      return {
        matched: false,
        reason: `Planet placement details unavailable for ${toTitleCase(pSlug)}.`,
      };
    }
    const d9 = extractD9Placement(pp);
    if (!d9.sign) {
      return { matched: false, reason: `D9 Navamsa sign unavailable for ${pp.planet}.` };
    }
    if (d9.sign !== requestedSign) {
      return {
        matched: false,
        reason: `D9 sign mismatch for ${pp.planet}: actual ${toTitleCase(d9.sign)}, requested ${toTitleCase(requestedSign)}.`,
        truthLine: `In your D9 Navamsa, ${pp.planet} is in ${toTitleCase(d9.sign)}`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:planet_d1_d9:${pSlug}`,
      subjectLabel: `${pp.planet} D1 → D9`,
      subjectSummary: d9.rawLabel || `${pp.planet} in D9 ${toTitleCase(d9.sign)}`,
      matchKind: 'planet_d1_d9',
    });
  }

  // 6. Natal D1 Planet overview: vedic-planet-<planet> -> fact:planet:<planet>
  const planetOverviewMatch = slug.match(/^vedic-planet-([a-z]+)$/);
  if (planetOverviewMatch && PLANET_SET.has(planetOverviewMatch[1])) {
    const pSlug = planetOverviewMatch[1] as CanonicalPlanetSlug;
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    if (params.planetProfiles && params.planetProfiles.length > 0 && !pp) {
      return { matched: false, reason: `${toTitleCase(pSlug)} not found in active profile.` };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:planet:${pSlug}`,
      subjectLabel: pp ? pp.planet : toTitleCase(pSlug),
      subjectSummary: pp
        ? `${pp.sign} · ${pp.house} · ${pp.nakshatra} (${pp.pada})`
        : topic.chartFactLabel || null,
      matchKind: 'planet',
    });
  }

  // 7. Planet in House (D1): vedic-<planet>-in-<ord>-house -> fact:planet:<planet>
  const pHouseMatch = slug.match(/^vedic-([a-z]+)-in-(1[0-2]|[1-9])(?:st|nd|rd|th)?-house$/);
  if (pHouseMatch && PLANET_SET.has(pHouseMatch[1])) {
    const pSlug = pHouseMatch[1] as CanonicalPlanetSlug;
    const requestedHouse = Number(pHouseMatch[2]);
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    if (!pp) {
      return {
        matched: false,
        reason: `Planet placement details required to verify ${toTitleCase(pSlug)} in H${requestedHouse}.`,
      };
    }
    const actualHouse = extractHouseNumberFromProfileText(pp.house);
    if (!actualHouse) {
      return { matched: false, reason: `House placement for ${pp.planet} is unavailable.` };
    }
    if (actualHouse !== requestedHouse) {
      return {
        matched: false,
        reason: `House mismatch for ${pp.planet}: chart is H${actualHouse}, topic is H${requestedHouse}.`,
        truthLine: `In your chart, ${pp.planet} is in the ${HOUSE_ORDINALS[actualHouse - 1]} house`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:planet:${pSlug}`,
      subjectLabel: pp.planet,
      subjectSummary: `${pp.sign} · ${pp.house} · ${pp.nakshatra} (${pp.pada})`,
      matchKind: 'planet',
    });
  }

  // 8. Planet in Sign (D1): vedic-<planet>-in-<sign> -> fact:planet:<planet>
  const pSignMatch = slug.match(/^vedic-([a-z]+)-in-([a-z]+)$/);
  if (pSignMatch && PLANET_SET.has(pSignMatch[1]) && SIGN_SET.has(pSignMatch[2])) {
    const pSlug = pSignMatch[1] as CanonicalPlanetSlug;
    const requestedSign = pSignMatch[2];
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    if (!pp) {
      return {
        matched: false,
        reason: `Planet placement details required to verify ${toTitleCase(pSlug)} in ${toTitleCase(requestedSign)}.`,
      };
    }
    const actualSign = extractSignFromProfileText(pp.sign);
    if (!actualSign) {
      return { matched: false, reason: `Sign placement for ${pp.planet} is unavailable.` };
    }
    if (actualSign !== requestedSign) {
      return {
        matched: false,
        reason: `Sign mismatch for ${pp.planet}: chart is ${toTitleCase(actualSign)}, topic is ${toTitleCase(requestedSign)}.`,
        truthLine: `In your chart, ${pp.planet} is in ${toTitleCase(actualSign)}`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:planet:${pSlug}`,
      subjectLabel: pp.planet,
      subjectSummary: `${pp.sign} · ${pp.house} · ${pp.nakshatra} (${pp.pada})`,
      matchKind: 'planet',
    });
  }

  // 9. Planet in Nakshatra (D1): vedic-<planet>-in-nakshatra-<nak> -> fact:planet:<planet>
  const pNakMatch = slug.match(/^vedic-([a-z]+)-in-nakshatra-([a-z0-9-]+)$/);
  if (pNakMatch && PLANET_SET.has(pNakMatch[1])) {
    const pSlug = pNakMatch[1] as CanonicalPlanetSlug;
    const requestedNak = normalizeSlugToken(pNakMatch[2]);
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    if (!pp) {
      return {
        matched: false,
        reason: `Planet nakshatra details required to verify ${toTitleCase(pSlug)}.`,
      };
    }
    const actualNak = normalizeSlugToken(pp.nakshatra);
    if (!actualNak || actualNak === 'not-available') {
      return { matched: false, reason: `Nakshatra placement for ${pp.planet} is unavailable.` };
    }
    if (actualNak !== requestedNak) {
      return {
        matched: false,
        reason: `Nakshatra mismatch for ${pp.planet}: chart is ${pp.nakshatra}, topic is ${toTitleCase(requestedNak)}.`,
        truthLine: `In your chart, ${pp.planet} is in ${pp.nakshatra}`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:planet:${pSlug}`,
      subjectLabel: pp.planet,
      subjectSummary: `${pp.sign} · ${pp.house} · ${pp.nakshatra} (${pp.pada})`,
      matchKind: 'planet',
    });
  }

  return {
    matched: false,
    reason: 'Topic does not map 1:1 to a supported Chart Breakdown canonical subject key.',
  };
}

/**
 * Resolves the active planet in `PlanetSnapshotCard` directly to its exact
 * Chart Breakdown canonical subject key (`fact:planet:<planet>` or `fact:planet_d1_d9:<planet>`).
 */
export function resolvePlanetSnapshotSubjectMatch(
  planetProfile: KnowledgeDiscoverPlanetProfile | null | undefined,
  options?: { variant?: 'd1' | 'd1_d9' }
): DiscoverSubjectMatchResult {
  if (!planetProfile || !planetProfile.planet) {
    return { matched: false, reason: 'No active planet profile selected.' };
  }
  const pSlug = String(planetProfile.planet).trim().toLowerCase();
  if (!PLANET_SET.has(pSlug)) {
    return { matched: false, reason: `Unsupported planet: ${planetProfile.planet}` };
  }

  if (options?.variant === 'd1_d9') {
    const d9 = extractD9Placement(planetProfile);
    if (!d9.sign && !d9.house) {
      return { matched: false, reason: `D9 placement unavailable for ${planetProfile.planet}.` };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `fact:planet_d1_d9:${pSlug}`,
      subjectLabel: `${planetProfile.planet} D1 → D9`,
      subjectSummary: `${planetProfile.sign} → ${d9.rawLabel || 'D9 Navamsa'}`,
      matchKind: 'planet_d1_d9',
    });
  }

  return buildMatchedResult({
    canonicalSubjectKey: `fact:planet:${pSlug}`,
    subjectLabel: planetProfile.planet,
    subjectSummary: `${planetProfile.sign} · ${planetProfile.house} · ${planetProfile.nakshatra} (${planetProfile.pada})`,
    matchKind: 'planet',
  });
}
