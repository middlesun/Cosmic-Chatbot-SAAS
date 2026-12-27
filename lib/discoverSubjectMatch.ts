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
  | 'd9_ascendant'
  | 'planet'
  | 'planet_d1_d9'
  | 'house'
  | 'house_lord'
  | 'karaka'
  | 'yoga'
  | 'dosha'
  | 'formation';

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
  d9AscendantSign?: string | null;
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
  if (slug === 'vedic-jaimini-karakas') {
    return { matched: false, reason: 'General overview topic has no direct chart-specific key.' };
  }

  if (!params.activeProfile) {
    return { matched: false, reason: 'No active birth profile selected.' };
  }

  const factLabelNorm = normalizeLooseText(topic.chartFactLabel);
  const cleanKeyFragment = (raw: string) =>
    raw
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80);

  // Helper: detect if a label/token matches any entry inside an array of chart labels
  const listMentionsToken = (list: ReadonlyArray<string> | undefined, tokenRaw: string): boolean => {
    if (!Array.isArray(list) || list.length === 0) return false;
    const tok = normalizeLooseText(tokenRaw);
    if (!tok) return false;
    return list.some((entry) => {
      const n = normalizeLooseText(entry);
      return n === tok || n.includes(tok);
    });
  };

  // 0a. D9 Navamsa Ascendant: vedic-d9-ascendant-<sign> -> formation:d9_ascendant_<sign>
  const d9AscMatch = slug.match(/^vedic-d9-ascendant-([a-z]+)$/);
  if (d9AscMatch && SIGN_SET.has(d9AscMatch[1])) {
    const requestedSign = d9AscMatch[1];
    const profileD9Sign = extractSignFromProfileText(params.activeProfile.d9AscendantSign);
    const factD9Sign =
      !profileD9Sign && /d9|navamsa/.test(factLabelNorm) && /ascendant|lagna|rising/.test(factLabelNorm)
        ? extractSignFromProfileText(topic.chartFactLabel)
        : null;
    const actualSignSlug = profileD9Sign || factD9Sign;
    if (!actualSignSlug) {
      return { matched: false, reason: 'Active profile D9 Navamsa Ascendant sign is unavailable.' };
    }
    if (actualSignSlug !== requestedSign) {
      const actualLabel = toTitleCase(actualSignSlug);
      return {
        matched: false,
        reason: `D9 Ascendant mismatch: requested ${toTitleCase(requestedSign)}, chart is ${actualLabel}.`,
        truthLine: `Your D9 Navamsa Ascendant is ${actualLabel}`,
      };
    }
    const label = `D9 ${toTitleCase(actualSignSlug)} Ascendant`;
    return buildMatchedResult({
      canonicalSubjectKey: `formation:d9_ascendant_${actualSignSlug}`,
      subjectLabel: topic.title?.trim() || label,
      subjectSummary: topic.chartFactLabel || `D9 Navamsa Ascendant is ${toTitleCase(actualSignSlug)}`,
      matchKind: 'd9_ascendant',
    });
  }

  // 0b. D9 Ascendant Lord in House: vedic-d9-ascendant-lord-in-<ord>-house
  const d9AscLordMatch = slug.match(/^vedic-d9-ascendant-lord-in-(1[0-2]|[1-9])(?:st|nd|rd|th)?-house$/);
  if (d9AscLordMatch) {
    const targetHouse = Number(d9AscLordMatch[1]);
    const confirmed =
      Boolean(factLabelNorm) &&
      (/d9|navamsa/.test(factLabelNorm) && /lord/.test(factLabelNorm));
    if (!confirmed) {
      return {
        matched: false,
        reason: 'D9 Ascendant lord placement must be verified from the active chart.',
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `formation:d9_ascendant_lord_in_${targetHouse}`,
      subjectLabel: topic.title?.trim() || `D9 Ascendant Lord in ${HOUSE_ORDINALS[targetHouse - 1]} House`,
      subjectSummary: topic.chartFactLabel || null,
      matchKind: 'formation',
    });
  }

  // 0c. Planetary Conjunction (D1): vedic-conjunction-<p1>-<p2>
  const conjMatch = slug.match(/^vedic-conjunction-([a-z]+)-([a-z]+)$/);
  if (conjMatch && PLANET_SET.has(conjMatch[1]) && PLANET_SET.has(conjMatch[2])) {
    const p1 = conjMatch[1] as CanonicalPlanetSlug;
    const p2 = conjMatch[2] as CanonicalPlanetSlug;
    if (p1 !== p2) {
      const pair = [p1, p2].sort();
      const pp1 = findPlanetProfile(params.planetProfiles, p1);
      const pp2 = findPlanetProfile(params.planetProfiles, p2);
      const verifiedInProfiles =
        (pp1 && listMentionsToken(pp1.conjunctions, p2)) ||
        (pp2 && listMentionsToken(pp2.conjunctions, p1));
      const verifiedInFact =
        Boolean(factLabelNorm) &&
        factLabelNorm.includes(p1) &&
        factLabelNorm.includes(p2) &&
        /conjunct|yuti|together|same house/.test(factLabelNorm);
      if (!verifiedInProfiles && !verifiedInFact) {
        return {
          matched: false,
          reason: `${toTitleCase(p1)}–${toTitleCase(p2)} conjunction is not verified in the active chart.`,
        };
      }
      return buildMatchedResult({
        canonicalSubjectKey: `formation:conjunction_${pair[0]}_${pair[1]}`,
        subjectLabel: topic.title?.trim() || `${toTitleCase(pair[0])}–${toTitleCase(pair[1])} Conjunction`,
        subjectSummary: topic.chartFactLabel || `${toTitleCase(pair[0])} conjunct ${toTitleCase(pair[1])}`,
        matchKind: 'formation',
      });
    }
  }

  // 0d. D9 Conjunction: vedic-d9-conjunction-<p1>-<p2>
  const d9ConjMatch = slug.match(/^vedic-d9-conjunction-([a-z]+)-([a-z]+)$/);
  if (d9ConjMatch && PLANET_SET.has(d9ConjMatch[1]) && PLANET_SET.has(d9ConjMatch[2])) {
    const p1 = d9ConjMatch[1];
    const p2 = d9ConjMatch[2];
    const verifiedInFact =
      Boolean(factLabelNorm) && /d9|navamsa/.test(factLabelNorm) && factLabelNorm.includes(p1) && factLabelNorm.includes(p2);
    if (!verifiedInFact) {
      return {
        matched: false,
        reason: `D9 ${toTitleCase(p1)}–${toTitleCase(p2)} conjunction is not verified in the active chart.`,
      };
    }
    const pair = [p1, p2].sort();
    return buildMatchedResult({
      canonicalSubjectKey: `formation:d9_conjunction_${pair[0]}_${pair[1]}`,
      subjectLabel: topic.title?.trim() || `D9 ${toTitleCase(pair[0])}–${toTitleCase(pair[1])} Conjunction`,
      subjectSummary: topic.chartFactLabel || null,
      matchKind: 'formation',
    });
  }

  // 0e. Classical Yogas: vedic-yoga-<key> & vedic-parivartana-yoga
  if (slug === 'vedic-parivartana-yoga') {
    const verified =
      (params.planetProfiles || []).some((p) => listMentionsToken(p.classicalYogas, 'parivartana')) ||
      /parivartana|exchange/.test(factLabelNorm);
    if (!verified) {
      return { matched: false, reason: 'Parivartana Yoga is not verified in the active chart.' };
    }
    return buildMatchedResult({
      canonicalSubjectKey: 'yoga:parivartana',
      subjectLabel: topic.title?.trim() || 'Parivartana Yoga',
      subjectSummary: topic.chartFactLabel || null,
      matchKind: 'yoga',
    });
  }

  const yogaMatch = slug.match(/^vedic-yoga-([a-z0-9-]+)$/);
  if (yogaMatch) {
    const rawKey = yogaMatch[1];
    const keyPhrase = rawKey.replace(/-/g, ' ');
    const verifiedInProfiles = (params.planetProfiles || []).some((p) =>
      listMentionsToken(p.classicalYogas, keyPhrase)
    );
    const verifiedInFact =
      Boolean(factLabelNorm) &&
      (factLabelNorm.includes(keyPhrase) || /present|active|formed|found|cancelled|detected/.test(factLabelNorm));
    if (!verifiedInProfiles && !verifiedInFact) {
      return { matched: false, reason: `Yoga "${toTitleCase(rawKey)}" is not verified in the active chart.` };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `yoga:${cleanKeyFragment(rawKey)}`,
      subjectLabel: topic.title?.trim() || `${toTitleCase(rawKey)} Yoga`,
      subjectSummary: topic.chartFactLabel || null,
      matchKind: 'yoga',
    });
  }

  // 0f. Doshas: vedic-dosha-<key>
  const doshaMatch = slug.match(/^vedic-dosha-([a-z0-9-]+)$/);
  if (doshaMatch) {
    const rawKey = doshaMatch[1];
    const keyPhrase = rawKey.replace(/-/g, ' ');
    const verifiedInProfiles = (params.planetProfiles || []).some((p) =>
      listMentionsToken(p.doshas, keyPhrase)
    );
    const verifiedInFact =
      Boolean(factLabelNorm) &&
      (factLabelNorm.includes(keyPhrase) || /present|active|formed|found|cancelled|detected/.test(factLabelNorm));
    if (!verifiedInProfiles && !verifiedInFact) {
      return { matched: false, reason: `Dosha "${toTitleCase(rawKey)}" is not verified in the active chart.` };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `dosha:${cleanKeyFragment(rawKey)}`,
      subjectLabel: topic.title?.trim() || `${toTitleCase(rawKey)} Dosha`,
      subjectSummary: topic.chartFactLabel || null,
      matchKind: 'dosha',
    });
  }

  // 0g. Special Conditions (Combust, Retrograde, Exalted, Vargottama, etc.)
  const condMatch = slug.match(/^vedic-condition-([a-z0-9-]+)$/);
  if (condMatch) {
    const rawCond = condMatch[1];
    const parts = rawCond.split('-');
    const tailPlanet = parts[parts.length - 1];
    if (!PLANET_SET.has(tailPlanet)) {
      return {
        matched: false,
        reason: 'General planetary condition overview has no chart-specific placement key.',
      };
    }
    const pSlug = tailPlanet as CanonicalPlanetSlug;
    const condPhrase = parts.slice(0, -1).join(' ');
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    const verifiedInProfile =
      pp &&
      (listMentionsToken(pp.specialConditions, condPhrase) ||
        listMentionsToken([pp.dignity], condPhrase));
    const verifiedInFact =
      Boolean(factLabelNorm) &&
      factLabelNorm.includes(pSlug) &&
      factLabelNorm.includes(condPhrase);
    if (!verifiedInProfile && !verifiedInFact) {
      return {
        matched: false,
        reason: `Condition "${toTitleCase(rawCond)}" is not verified in the active chart.`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `formation:condition_${cleanKeyFragment(rawCond)}`,
      subjectLabel: topic.title?.trim() || `${toTitleCase(pSlug)} — ${toTitleCase(condPhrase)}`,
      subjectSummary: topic.chartFactLabel || (pp ? `${pp.sign} · ${pp.house}` : null),
      matchKind: 'formation',
    });
  }

  // 0h. Functional Roles (Yogakaraka, Maraka, Badhaka)
  const roleMatch = slug.match(/^vedic-role-([a-z0-9-]+)$/);
  if (roleMatch) {
    const rawRole = roleMatch[1];
    const parts = rawRole.split('-');
    const tailPlanet = parts[parts.length - 1];
    if (!PLANET_SET.has(tailPlanet)) {
      return {
        matched: false,
        reason: 'General functional-role overview has no chart-specific placement key.',
      };
    }
    const pSlug = tailPlanet as CanonicalPlanetSlug;
    const rolePhrase = parts.slice(0, -1).join(' ');
    const pp = findPlanetProfile(params.planetProfiles, pSlug);
    const verifiedInProfile = pp && listMentionsToken(pp.functionalLordship, rolePhrase);
    const verifiedInFact =
      Boolean(factLabelNorm) &&
      factLabelNorm.includes(pSlug) &&
      factLabelNorm.includes(rolePhrase);
    if (!verifiedInProfile && !verifiedInFact) {
      return {
        matched: false,
        reason: `Functional role "${toTitleCase(rawRole)}" is not verified in the active chart.`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `formation:role_${cleanKeyFragment(rawRole)}`,
      subjectLabel: topic.title?.trim() || `${toTitleCase(pSlug)} — ${toTitleCase(rolePhrase)}`,
      subjectSummary: topic.chartFactLabel || (pp ? `${pp.sign} · ${pp.house}` : null),
      matchKind: 'formation',
    });
  }

  // 0i. Planetary Aspects: vedic-aspect-<aspector>-on-<target>
  const aspectMatch = slug.match(/^vedic-aspect-([a-z]+)-on-([a-z0-9-]+)$/);
  if (aspectMatch && PLANET_SET.has(aspectMatch[1])) {
    const aspector = aspectMatch[1] as CanonicalPlanetSlug;
    const targetRaw = aspectMatch[2];
    const pp = findPlanetProfile(params.planetProfiles, aspector);
    const verifiedInProfile =
      pp &&
      (listMentionsToken(pp.aspects?.planetsAspected, targetRaw.replace(/-/g, ' ')) ||
        listMentionsToken(pp.aspects?.housesAspected, targetRaw.replace(/-/g, ' ')));
    const verifiedInFact =
      Boolean(factLabelNorm) &&
      factLabelNorm.includes(aspector) &&
      /aspect/.test(factLabelNorm);
    if (!verifiedInProfile && !verifiedInFact) {
      return {
        matched: false,
        reason: `Aspect "${toTitleCase(aspector)} on ${toTitleCase(targetRaw)}" is not verified in the active chart.`,
      };
    }
    return buildMatchedResult({
      canonicalSubjectKey: `formation:aspect_${cleanKeyFragment(`${aspector}_on_${targetRaw}`)}`,
      subjectLabel: topic.title?.trim() || `${toTitleCase(aspector)} aspecting ${toTitleCase(targetRaw)}`,
      subjectSummary: topic.chartFactLabel || null,
      matchKind: 'formation',
    });
  }

  // 0j. D10 / Divisional & Karakamsha (verified via chartFactLabel or planetProfiles divisionalCharts)
  if (
    slug.startsWith('vedic-d10-') ||
    slug.startsWith('vedic-divisional-') ||
    slug.startsWith('vedic-jaimini-karakamsha-')
  ) {
    const verifiedInFact = Boolean(factLabelNorm);
    const verifiedInDivisional =
      slug.startsWith('vedic-d10-') &&
      (params.planetProfiles || []).some((p) => {
        const pSlug = p.planet.toLowerCase();
        if (!slug.includes(pSlug)) return false;
        return (p.divisionalCharts || []).some((d) => /d10|dashamsa|dasamsa/i.test(d));
      });
    if (!verifiedInFact && !verifiedInDivisional) {
      return {
        matched: false,
        reason: 'Divisional/Karakamsha placement must be verified from the active chart.',
      };
    }
    const trimmed = slug.replace(/^vedic-/, '');
    return buildMatchedResult({
      canonicalSubjectKey: `formation:${cleanKeyFragment(trimmed)}`,
      subjectLabel: topic.title?.trim() || toTitleCase(trimmed),
      subjectSummary: topic.chartFactLabel || null,
      matchKind: 'formation',
    });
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
