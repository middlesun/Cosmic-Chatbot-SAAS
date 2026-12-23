import type { InstantClarityProductDTO } from './types';

/**
 * Built-in curated synonym tags & group labels for pilot products until
 * dedicated `search_tags` and `group_label` DB columns are added.
 * Any DB-supplied `product.searchTags` / `product.groupLabel` always take priority.
 */
const BUILTIN_SEARCH_TAGS_BY_SLUG: Record<string, string[]> = {
  'current-dasha-analysis': ['mahadasha', 'antardasha', 'bhukti', 'period', 'phase', 'now', 'current'],
  'upcoming-dasha-transition': ['next dasha', 'sandhi', 'shift', 'transition', 'change', 'upcoming'],
  'navamsa-d9-deep-dive': ['d9', 'navamsa', 'divisional', 'chart promise', 'birth chart', 'strength'],
  'marriage-timing': ['wedding', 'shaadi', 'when', 'age', 'year', 'window', 'settle down', 'marriage date'],
  'marriage-delay': ['late marriage', 'delayed', 'obstacles', 'postponed', 'rishta', 'blocked', 'single'],
  'love-or-arranged-marriage': ['love marriage', 'arranged', 'family', 'choice', 'how will i meet'],
  'future-spouse-profile': ['husband', 'wife', 'partner', 'appearance', 'nature', 'personality', 'spouse'],
  'relationship-compatibility-synastry': ['synastry', 'match', 'kundli milan', 'both charts', 'dual chart', 'couple', 'partner'],
  'marital-intimacy-connection': ['intimacy', 'closeness', 'emotional distance', 'affection', 'disconnect', 'bedroom'],
  'marital-crisis-crossroads': ['divorce', 'separation', 'cheating', 'affair', 'conflict', 'fights', 'save marriage', 'crisis'],
  'career-stagnation': ['stuck', 'promotion', 'breakthrough', 'no growth', 'appraisal', 'dead end', 'job change'],
  'career-path-alignment': ['best career', 'which job', 'role fit', 'business or job', 'startup', 'pivot', 'vocation'],
  'wealth-cashflow-stability': ['money', 'savings', 'income', 'salary', 'debt', 'cashflow', 'financial', 'wealth'],
  'children-timing-readiness': ['baby', 'pregnancy', 'kids', 'parenthood', 'fertility', '5th house', 'd7', 'family'],
  'saturn-return-sade-sati': ['sade sati', 'shani', 'saturn', 'saturn return', 'heavy phase', 'transition', 'transit'],
};

const BUILTIN_GROUP_LABEL_BY_SLUG: Record<string, string> = {
  'current-dasha-analysis': 'Planetary Periods',
  'upcoming-dasha-transition': 'Planetary Periods',
  'navamsa-d9-deep-dive': 'Core Chart Structure',
  'marriage-timing': 'Timing & Prospects',
  'marriage-delay': 'Delays & Obstacles',
  'love-or-arranged-marriage': 'Spouse & Compatibility',
  'future-spouse-profile': 'Spouse & Compatibility',
  'relationship-compatibility-synastry': 'Spouse & Compatibility',
  'marital-intimacy-connection': 'Closeness & Dynamics',
  'marital-crisis-crossroads': 'Challenges & Crossroads',
  'career-stagnation': 'Growth & Transitions',
  'career-path-alignment': 'Direction & Fit',
  'wealth-cashflow-stability': 'Cashflow & Stability',
  'children-timing-readiness': 'Timing & Readiness',
  'saturn-return-sade-sati': 'Major Cycles',
};

export interface GroupedPackageSection {
  groupLabel: string | null;
  items: InstantClarityProductDTO[];
}

export interface PackageSearchResult {
  isSearching: boolean;
  primaryGroups: GroupedPackageSection[];
  primaryMatches: InstantClarityProductDTO[];
  otherTopicMatches: InstantClarityProductDTO[];
  totalPrimaryCount: number;
}

export function getEffectiveSearchTags(product: InstantClarityProductDTO): string[] {
  const fromDb = Array.isArray(product.searchTags)
    ? product.searchTags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
    : [];
  const fromBuiltin = BUILTIN_SEARCH_TAGS_BY_SLUG[product.slug] || [];
  if (fromDb.length > 0) {
    return Array.from(new Set([...fromDb, ...fromBuiltin]));
  }
  return fromBuiltin;
}

export function getEffectiveGroupLabel(product: InstantClarityProductDTO): string | null {
  if (typeof product.groupLabel === 'string' && product.groupLabel.trim()) {
    return product.groupLabel.trim();
  }
  if (BUILTIN_GROUP_LABEL_BY_SLUG[product.slug]) {
    return BUILTIN_GROUP_LABEL_BY_SLUG[product.slug];
  }
  const n = `${product.name} ${product.slug}`.toLowerCase();
  const topic = (product.topicSlug || '').toLowerCase();

  if (topic.includes('marriage') && !topic.includes('married')) {
    if (/(delay|late|obstacle|postpone)/.test(n)) return 'Delays & Obstacles';
    if (/(compat|synastry|spouse|partner|husband|wife|love-or-arranged|arranged)/.test(n))
      return 'Spouse & Compatibility';
    if (/(second|remarriage|special)/.test(n)) return 'Special Circumstances';
    if (/(timing|when|prospect|window)/.test(n)) return 'Timing & Prospects';
    return 'Marriage Investigations';
  }
  if (topic.includes('married')) {
    if (/(divorce|separation|crisis|conflict|affair|trust|infidel)/.test(n))
      return 'Challenges & Crossroads';
    if (/(intimacy|closeness|distance|harmony|bond)/.test(n)) return 'Closeness & Dynamics';
    return 'Married Life Investigations';
  }
  if (topic.includes('career')) {
    if (/(stuck|stagnat|promot|change|switch|transition|breakthrough)/.test(n))
      return 'Growth & Transitions';
    return 'Direction & Fit';
  }
  if (topic.includes('wealth') || topic.includes('finance')) {
    if (/(debt|loan|loss|risk|recover)/.test(n)) return 'Risk & Recovery';
    return 'Cashflow & Stability';
  }
  if (topic.includes('birth') || topic.includes('chart')) {
    if (/(dasha|period|transit|sandhi)/.test(n)) return 'Planetary Periods';
    return 'Core Chart Structure';
  }
  if (topic.includes('phase') || topic.includes('timing')) {
    return 'Major Cycles';
  }
  return null;
}

/**
 * Light typo tolerance (distance <= 1 for tokens of length >= 4).
 */
function isWithinEditDistanceOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  if (i < a.length || j < b.length) edits += 1;
  return edits <= 1;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2);
}

/**
 * Strictly scores ONLY `product.name` (title) and curated `searchTags`.
 * NEVER searches descriptions, methodology, or deliverables.
 */
function scoreProductTitleAndTags(product: InstantClarityProductDTO, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;

  const title = (product.name || '').toLowerCase();
  const tags = getEffectiveSearchTags(product);
  const titleWords = tokenize(title);
  const tagWords = tags.flatMap((t) => tokenize(t));

  let score = 0;

  // Full query phrase checks
  if (title === q) score += 120;
  else if (title.startsWith(q)) score += 90;
  else if (title.includes(` ${q}`)) score += 72;
  else if (title.includes(q)) score += 60;

  if (tags.some((t) => t === q)) score += 68;
  else if (tags.some((t) => t.startsWith(q))) score += 52;
  else if (tags.some((t) => t.includes(q))) score += 42;

  // Per-token scoring (supports multi-word queries + light typo tolerance)
  const qTokens = tokenize(q);
  if (qTokens.length > 0) {
    let matchedTokens = 0;
    for (const qt of qTokens) {
      let bestTok = 0;
      if (titleWords.some((tw) => tw === qt)) bestTok = Math.max(bestTok, 28);
      else if (titleWords.some((tw) => tw.startsWith(qt))) bestTok = Math.max(bestTok, 20);
      else if (title.includes(qt)) bestTok = Math.max(bestTok, 14);

      if (tagWords.some((tg) => tg === qt)) bestTok = Math.max(bestTok, 22);
      else if (tagWords.some((tg) => tg.startsWith(qt))) bestTok = Math.max(bestTok, 16);

      if (bestTok === 0 && qt.length >= 4) {
        if (titleWords.some((tw) => tw.length >= 4 && isWithinEditDistanceOne(qt, tw))) {
          bestTok = 11;
        } else if (tagWords.some((tg) => tg.length >= 4 && isWithinEditDistanceOne(qt, tg))) {
          bestTok = 9;
        }
      }

      if (bestTok > 0) {
        matchedTokens += 1;
        score += bestTok;
      }
    }
    // Reward queries where ALL tokens matched across title/tags
    if (qTokens.length > 1 && matchedTokens === qTokens.length) {
      score += 24;
    } else if (qTokens.length > 1 && matchedTokens === 0) {
      return 0;
    }
  }

  return score;
}

export function groupProductsForBrowsing(
  products: InstantClarityProductDTO[]
): GroupedPackageSection[] {
  const ordered = [...products].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const groups = new Map<string, InstantClarityProductDTO[]>();
  const ungrouped: InstantClarityProductDTO[] = [];

  for (const item of ordered) {
    const label = getEffectiveGroupLabel(item);
    if (!label) {
      ungrouped.push(item);
      continue;
    }
    const existing = groups.get(label);
    if (existing) existing.push(item);
    else groups.set(label, [item]);
  }

  if (groups.size === 0) {
    return ordered.length > 0 ? [{ groupLabel: null, items: ordered }] : [];
  }

  const sections: GroupedPackageSection[] = [];
  for (const [groupLabel, items] of groups.entries()) {
    sections.push({ groupLabel, items });
  }
  if (ungrouped.length > 0) {
    sections.push({ groupLabel: 'More Investigations', items: ungrouped });
  }
  return sections;
}

export function searchAndGroupPackages(params: {
  products: InstantClarityProductDTO[];
  activeTopicSlug: string | null;
  query: string;
}): PackageSearchResult {
  const { products, activeTopicSlug, query } = params;
  const trimmed = query.trim();

  const primaryPool = activeTopicSlug
    ? products.filter((p) => p.topicSlug === activeTopicSlug)
    : products;

  if (!trimmed) {
    return {
      isSearching: false,
      primaryGroups: groupProductsForBrowsing(primaryPool),
      primaryMatches: primaryPool,
      otherTopicMatches: [],
      totalPrimaryCount: primaryPool.length,
    };
  }

  const scoredPrimary = primaryPool
    .map((product) => ({ product, score: scoreProductTitleAndTags(product, trimmed) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.product.sortOrder ?? 0) - (b.product.sortOrder ?? 0))
    .map((x) => x.product);

  const otherPool = activeTopicSlug
    ? products.filter((p) => p.topicSlug !== activeTopicSlug)
    : [];
  const scoredOther = otherPool
    .map((product) => ({ product, score: scoreProductTitleAndTags(product, trimmed) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.product.sortOrder ?? 0) - (b.product.sortOrder ?? 0))
    .map((x) => x.product);

  return {
    isSearching: true,
    primaryGroups: scoredPrimary.length > 0 ? [{ groupLabel: null, items: scoredPrimary }] : [],
    primaryMatches: scoredPrimary,
    otherTopicMatches: scoredOther,
    totalPrimaryCount: primaryPool.length,
  };
}
