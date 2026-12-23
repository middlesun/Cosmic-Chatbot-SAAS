import type { InstantClarityProductDTO } from './types';

/**
 * Curated synonym tags & group labels for the 20 curated starter products.
 * Any DB-supplied `product.searchTags` / `product.groupLabel` always take priority.
 */
const BUILTIN_SEARCH_TAGS_BY_SLUG: Record<string, string[]> = {
  // Marriage (4)
  'marriage-prospects-timing': [
    'wedding', 'shaadi', 'when will i marry', 'timing', 'age', 'window', 'late marriage', 'delay', 'delayed', 'obstacles', 'postponed', 'rishta', 'settle down', 'single', 'prospects',
  ],
  'meet-your-future-spouse': [
    'husband', 'wife', 'future spouse', 'partner', 'appearance', 'nature', 'personality', 'how will i meet', 'love marriage', 'arranged marriage', 'arranged', 'family', 'spouse profile',
  ],
  'marriage-compatibility': [
    'synastry', 'match', 'kundli milan', 'both charts', 'dual chart', 'couple', 'partner', 'compatibility', 'guna', 'dosha', 'relationship match',
  ],
  'commitment-wedding-timing': [
    'engagement', 'roka', 'wedding date', 'when will we marry', 'commitment', 'synastry', 'both charts', 'dual chart', 'couple', 'timeline', 'shaadi',
  ],
  // Love & Relationships (3)
  'love-romantic-opportunities': [
    'love', 'romance', 'dating', 'crush', 'meet someone', 'new relationship', 'romantic timing', 'love life', 'boyfriend', 'girlfriend', 'single',
  ],
  'understanding-relationship-patterns': [
    'patterns', 'toxic', 'repeating', 'heartbreak', 'emotional', 'attachment', 'karma', 'why do i attract', 'red flags', 'love pattern',
  ],
  'reconciliation-unfinished-love': [
    'ex', 'get back together', 'reconcile', 'reconciliation', 'breakup', 'no contact', 'unfinished', 'second chance', 'closure', 'miss them', 'come back',
  ],
  // Married Life (3)
  'your-married-life': [
    'marital', 'marriage quality', 'harmony', 'spouse bond', 'intimacy', 'closeness', 'understanding', 'after wedding', 'married', 'happy marriage',
  ],
  'marriage-challenges-second-chances': [
    'divorce', 'separation', 'crisis', 'conflict', 'fights', 'cheating', 'affair', 'infidelity', 'trust', 'save marriage', 'remarriage', 'second marriage', 'second chance',
  ],
  'life-after-marriage': [
    'post marriage', 'luck after marriage', 'bhagyodaya', 'relocation', 'career after marriage', 'in-laws', 'transformation', 'prosperity', 'settling',
  ],
  // Children & Parenthood (2)
  'parenthood-family-expansion': [
    'baby', 'pregnancy', 'conceive', 'fertility', 'kids', 'child', 'children', 'when baby', 'family planning', '5th house', 'd7', 'saptamsa', 'progeny',
  ],
  'understanding-your-child-parenting-journey': [
    'parenting', 'child bond', 'son', 'daughter', 'raising', 'education', 'temperament', 'mother', 'father', 'family dynamics', 'kid',
  ],
  // Career, Profession & Business (8)
  'ideal-career-professional-calling': [
    'best career', 'which job', 'vocation', 'calling', 'profession', 'role fit', 'purpose', 'degree', 'industry', 'talent', 'career path',
  ],
  'career-growth-next-breakthrough': [
    'promotion', 'hike', 'raise', 'appraisal', 'breakthrough', 'recognition', 'success', 'next level', 'advancement', 'growth window', 'career timing',
  ],
  'should-i-change-my-job': [
    'job change', 'switch job', 'resign', 'quit', 'new offer', 'move company', 'layoff', 'career pivot', 'transition', 'when to switch',
  ],
  'why-is-my-career-stuck': [
    'stuck', 'stagnation', 'blocked', 'dead end', 'no growth', 'frustrated', 'unemployed', 'job loss', 'setback', 'office politics', 'burnout',
  ],
  'job-vs-business-entrepreneurial-potential': [
    'job vs business', 'startup', 'entrepreneur', 'self employed', 'freelance', 'founder', 'own business', 'side hustle', 'corporate', 'independent',
  ],
  'launching-growing-your-business': [
    'start business', 'launch', 'company', 'scaling', 'revenue', 'clients', 'partnership', 'co-founder', 'funding', 'venture', 'business timing',
  ],
  'leadership-recognition-professional-status': [
    'leadership', 'authority', 'management', 'executive', 'ceo', 'cxo', 'fame', 'reputation', 'status', 'power', 'public image', 'visibility',
  ],
  'career-life-arc': [
    'long term career', 'lifetime', 'whole career', 'peak years', 'retirement', 'legacy', 'dasha', 'decade', 'masterplan', 'trajectory', 'arc',
  ],
};

const BUILTIN_GROUP_LABEL_BY_SLUG: Record<string, string> = {
  'marriage-prospects-timing': 'Timing & Prospects',
  'meet-your-future-spouse': 'Spouse & Compatibility',
  'marriage-compatibility': 'Spouse & Compatibility',
  'commitment-wedding-timing': 'Timing & Prospects',
  'love-romantic-opportunities': 'Love & Timing',
  'understanding-relationship-patterns': 'Patterns & Healing',
  'reconciliation-unfinished-love': 'Patterns & Healing',
  'your-married-life': 'Quality & Harmony',
  'marriage-challenges-second-chances': 'Challenges & Crossroads',
  'life-after-marriage': 'Life Transitions',
  'parenthood-family-expansion': 'Timing & Readiness',
  'understanding-your-child-parenting-journey': 'Parent-Child Dynamics',
  'ideal-career-professional-calling': 'Direction & Calling',
  'career-growth-next-breakthrough': 'Growth & Transitions',
  'should-i-change-my-job': 'Growth & Transitions',
  'why-is-my-career-stuck': 'Growth & Transitions',
  'job-vs-business-entrepreneurial-potential': 'Entrepreneurship & Business',
  'launching-growing-your-business': 'Entrepreneurship & Business',
  'leadership-recognition-professional-status': 'Leadership & Arc',
  'career-life-arc': 'Leadership & Arc',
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
    if (/(compat|synastry|spouse|partner|husband|wife|arranged)/.test(n))
      return 'Spouse & Compatibility';
    if (/(timing|when|prospect|window|commit|wedding)/.test(n)) return 'Timing & Prospects';
    return 'Marriage Investigations';
  }
  if (topic.includes('married')) {
    if (/(divorce|separation|crisis|conflict|affair|trust|challenge|second)/.test(n))
      return 'Challenges & Crossroads';
    if (/(after|transition)/.test(n)) return 'Life Transitions';
    return 'Quality & Harmony';
  }
  if (topic.includes('love')) {
    if (/(pattern|reconcil|ex|unfinished|heal)/.test(n)) return 'Patterns & Healing';
    return 'Love & Timing';
  }
  if (topic.includes('child')) {
    if (/(parenting|understanding|dynamic|bond)/.test(n)) return 'Parent-Child Dynamics';
    return 'Timing & Readiness';
  }
  if (topic.includes('career')) {
    if (/(business|entrepreneur|launch|startup)/.test(n)) return 'Entrepreneurship & Business';
    if (/(leader|authority|status|arc|legacy)/.test(n)) return 'Leadership & Arc';
    if (/(stuck|stagnat|promot|change|switch|transition|breakthrough|growth)/.test(n))
      return 'Growth & Transitions';
    return 'Direction & Calling';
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
 * Light typo tolerance (edit distance <= 1 for tokens of length >= 4).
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
 * Ranked search across:
 *   1. Exact / strong title matches (highest weight)
 *   2. Curated search tags / topic name (strong weight)
 *   3. Opening hook & customer question (moderate weight)
 *   4. Customer-facing deliverable titles & descriptions (gentle secondary weight)
 */
function scoreProduct(product: InstantClarityProductDTO, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;

  const title = (product.name || '').toLowerCase();
  const topicName = (product.topicName || '').toLowerCase();
  const tags = getEffectiveSearchTags(product);
  const hook = `${product.shortDescription || ''} ${product.customerQuestion || ''}`.toLowerCase();
  const deliverablesText = Array.isArray(product.deliverables)
    ? product.deliverables
        .map((d) => `${d.title || ''} ${d.description || ''}`)
        .join(' ')
        .toLowerCase()
    : '';

  const titleWords = tokenize(title);
  const tagWords = tags.flatMap((t) => tokenize(t));
  const hookWords = tokenize(hook);
  const deliverableWords = tokenize(deliverablesText);

  let score = 0;

  // Tier 1: Exact / phrase title matches
  if (title === q) score += 200;
  else if (title.startsWith(q)) score += 140;
  else if (title.includes(` ${q}`)) score += 110;
  else if (title.includes(q)) score += 92;

  // Tier 2: Curated search tag & topic matches
  if (tags.some((t) => t === q)) score += 88;
  else if (tags.some((t) => t.startsWith(q))) score += 64;
  else if (tags.some((t) => t.includes(q))) score += 48;
  if (topicName && topicName.includes(q)) score += 28;

  // Tier 3: Opening hook & customer question phrase matches
  if (hook.includes(q)) score += 30;

  // Tier 4: Deliverables phrase match
  if (deliverablesText.includes(q)) score += 16;

  // Per-token scoring (multi-word queries + typo tolerance on titles/tags)
  const qTokens = tokenize(q);
  if (qTokens.length > 0) {
    let strongMatchedTokens = 0;
    let anyMatchedTokens = 0;
    for (const qt of qTokens) {
      let bestTok = 0;
      let matchedStrong = false;

      if (titleWords.some((tw) => tw === qt)) {
        bestTok = Math.max(bestTok, 42);
        matchedStrong = true;
      } else if (titleWords.some((tw) => tw.startsWith(qt))) {
        bestTok = Math.max(bestTok, 30);
        matchedStrong = true;
      } else if (title.includes(qt)) {
        bestTok = Math.max(bestTok, 22);
        matchedStrong = true;
      }

      if (tagWords.some((tg) => tg === qt)) {
        bestTok = Math.max(bestTok, 28);
        matchedStrong = true;
      } else if (tagWords.some((tg) => tg.startsWith(qt))) {
        bestTok = Math.max(bestTok, 18);
        matchedStrong = true;
      }

      if (bestTok === 0 && qt.length >= 4) {
        if (titleWords.some((tw) => tw.length >= 4 && isWithinEditDistanceOne(qt, tw))) {
          bestTok = 16;
          matchedStrong = true;
        } else if (tagWords.some((tg) => tg.length >= 4 && isWithinEditDistanceOne(qt, tg))) {
          bestTok = 11;
          matchedStrong = true;
        }
      }

      if (hookWords.some((hw) => hw === qt)) {
        bestTok = Math.max(bestTok, 9);
      } else if (hookWords.some((hw) => hw.startsWith(qt) && qt.length >= 3)) {
        bestTok = Math.max(bestTok, 6);
      }

      if (deliverableWords.some((dw) => dw === qt)) {
        bestTok = Math.max(bestTok, 5);
      } else if (deliverableWords.some((dw) => dw.startsWith(qt) && qt.length >= 4)) {
        bestTok = Math.max(bestTok, 3);
      }

      if (bestTok > 0) {
        anyMatchedTokens += 1;
        if (matchedStrong) strongMatchedTokens += 1;
        score += bestTok;
      }
    }

    if (qTokens.length > 1) {
      if (anyMatchedTokens === 0) return 0;
      if (strongMatchedTokens === qTokens.length) score += 36;
      else if (anyMatchedTokens === qTokens.length) score += 14;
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
  const filterByTopic = Boolean(activeTopicSlug && activeTopicSlug !== 'all');

  const primaryPool = filterByTopic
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
    .map((product) => ({ product, score: scoreProduct(product, trimmed) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.product.sortOrder ?? 0) - (b.product.sortOrder ?? 0))
    .map((x) => x.product);

  const otherPool = filterByTopic
    ? products.filter((p) => p.topicSlug !== activeTopicSlug)
    : [];
  const scoredOther = otherPool
    .map((product) => ({ product, score: scoreProduct(product, trimmed) }))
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
