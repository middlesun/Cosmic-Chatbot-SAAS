/**
 * Instant Clarity — Lightweight Commercial Question Matcher & Public DTO Sanitizers (Phase 3)
 *
 * Pure TypeScript — ZERO `node:*` imports (safe for Cloudflare Workers, Express, and Vite).
 *
 * ARCHITECTURAL BOUNDARY:
 *  - Dedicated commercial catalog matching ONLY. Never imports or reuses flagship JEV
 *    specialist/modifier routing (`intentRouter.ts` / `canonicalPlaybooks.ts`).
 *  - Deterministic weighted token, phrase, stem & concept-synonym scoring designed so an
 *    optional commercial LLM reranker can wrap the exact same interface later without
 *    changing route contracts.
 *  - Always allows custom consultation fallback (`canRequestCustom: true` — zero dead-ends).
 */

import {
  resolveTopicPalette,
  scrubLegacyScoringLabels,
  type ConsultationAuthorSummary,
  type ConsultationDeliverable,
  type IntakeFieldSpec,
} from '../../lib/instantClaritySchema';

export interface PublicCatalogTopic {
  id?: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  colorToken: string;
  accentHex: string;
  tintBgHex: string;
  borderHex: string;
  textHex: string;
  sortOrder: number;
  isDefault: boolean;
  defaultProductSlug: string | null;
  maxVisibleQuestions: number;
}

export interface PublicCatalogProduct {
  id: string;
  slug: string;
  name: string;
  topicId: string | null;
  topicSlug: string | null;
  topicName: string | null;
  customerQuestion: string;
  altQuestions: string[];
  shortDescription: string;
  isFeatured: boolean;
  isCustomOrderTemplate: boolean;
  requiresSynastry: boolean;
  aboutMarkdown: string;
  deliverables: ConsultationDeliverable[];
  methodologyMarkdown: string;
  artworkUrl: string | null;
  intakeSchema: IntakeFieldSpec[];
  importantNoteMarkdown: string | null;
  complementarySlugs: string[];
  priceCredits: number;
  deliveryCopy: string | null;
  estimatedDurationLabel: string | null;
  sortOrder: number;
  author?: ConsultationAuthorSummary | null;
}

export interface CommercialMatchSuggestion {
  slug: string;
  name: string;
  topicSlug: string | null;
  customerQuestion: string;
  priceCredits: number;
  requiresSynastry: boolean;
  relevanceReason: string;
  score: number;
}

export interface MatchCommercialProductsInput {
  query: string;
  products: PublicCatalogProduct[];
  maxResults?: number;
}

export interface MatchCommercialProductsResult {
  suggestions: CommercialMatchSuggestion[];
  canRequestCustom: true;
  customPolicyNote: string;
}

export interface ComplementarySuggestionResult {
  suggestion: CommercialMatchSuggestion | null;
  matchedTheme: string | null;
}

export const DEFAULT_CUSTOM_POLICY_NOTE =
  'No credits are charged until scope and price are confirmed.';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by', 'for',
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after',
  'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under',
  'again', 'further', 'once', 'here', 'there', 'where', 'why', 'how', 'all', 'any', 'both',
  'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
  'same', 'so', 'than', 'too', 'very', 'can', 'will', 'just', 'should', 'now', 'is', 'am',
  'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'of', 'my', 'me', 'mine', 'i', 'im', 'we', 'our', 'us', 'you', 'your', 'yours', 'he', 'him',
  'his', 'she', 'her', 'hers', 'it', 'its', 'they', 'them', 'their', 'this', 'that', 'these',
  'those', 'what', 'which', 'who', 'whom', 'really', 'actually', 'feeling', 'feel', 'feels',
  'like', 'getting', 'get', 'got', 'going', 'make', 'made', 'tell', 'know', 'want', 'need',
  'help', 'please', 'could', 'would', 'might', 'may', 'much', 'many', 'also', 'ever', 'still',
  'lately', 'right', 'time', 'things', 'life', 'lot', 'give', 'take', 'say', 'ask', 'explain',
]);

interface ConceptRule {
  id: string;
  label: string;
  /** Phrases/terms looked for in the customer's query (lowercase). */
  queryTriggers: string[];
  /** Phrases/terms indicating a catalog product addresses this concept. */
  productSignals: string[];
  weight: number;
  /** Safe coarse analytics tag emitted for `custom_search_intent`. */
  intentTag: string;
}

const CONCEPT_RULES: ConceptRule[] = [
  {
    id: 'marriage_delay',
    label: 'marriage delays and recurring obstacles',
    queryTriggers: [
      'delayed wedding', 'delay in marriage', 'marriage delay', 'marriage delayed', 'late marriage',
      'not getting married', 'wedding keep', 'rishta', 'proposal falling', 'proposals falling',
      'obstacles in marriage', 'marriage keep failing', 'why am i still single', 'finding a spouse late',
      'delayed marriage', 'marriage postponed', 'wedding postponed', 'cannot settle down',
    ],
    productSignals: ['delay', 'delayed', 'falling through', 'obstacle', 'postponed', 'late marriage', 'seventh house'],
    weight: 11,
    intentTag: 'marriage delay',
  },
  {
    id: 'marriage_timing',
    label: 'marriage timing and commitment windows',
    queryTriggers: [
      'when will i marry', 'when will i get married', 'when am i getting married', 'marriage timing',
      'wedding timing', 'get married', 'marriage year', 'marriage window', 'age of marriage',
      'settle down', 'spouse timing', 'shaadi', 'when marriage', 'marry soon',
    ],
    productSignals: ['marriage timing', 'get married', 'when am i likely to get married', 'wedding'],
    weight: 10,
    intentTag: 'marriage timing',
  },
  {
    id: 'marital_crisis_infidelity',
    label: 'relationship strain, trust concerns, or separation crossroads',
    queryTriggers: [
      'partner cheating', 'husband cheating', 'wife cheating', 'cheating', 'affair', 'infidelity',
      'betrayal', 'divorce', 'separation', 'separating', 'breakup', 'breaking up', 'marriage falling apart',
      'save my marriage', 'unhappy marriage', 'toxic marriage', 'conflict in marriage', 'fights with spouse',
      'divorce risk', 'leave my husband', 'leave my wife', 'marital crisis', 'crossroads',
    ],
    productSignals: ['crisis', 'strained', 'unstable', 'separation', 'divorce', 'crossroads', 'conflict', 'trust'],
    weight: 12,
    intentTag: 'relationship crisis',
  },
  {
    id: 'marital_intimacy',
    label: 'intimacy and emotional closeness in marriage',
    queryTriggers: [
      'intimacy', 'emotional distance', 'cold spouse', 'disconnected', 'dead bedroom', 'lack of closeness',
      'affection', 'distance in marriage', 'lonely in marriage', 'romantic disconnect', 'closeness',
    ],
    productSignals: ['intimacy', 'emotional closeness', 'closeness', 'connection', 'distance'],
    weight: 11,
    intentTag: 'marital intimacy',
  },
  {
    id: 'compatibility_synastry',
    label: 'dual-chart compatibility and synastry',
    queryTriggers: [
      'compatible', 'compatibility', 'synastry', 'both charts', 'partner chart', 'match making',
      'matchmaking', 'kundli milan', 'guna milan', 'right for each other', 'are we meant',
      'long term partner', 'should i marry him', 'should i marry her', 'boyfriend chart', 'girlfriend chart',
      'dual chart', 'couple reading', 'partner compatibility', 'marriage match',
    ],
    productSignals: ['synastry', 'dual-chart', 'compatibility', 'compatible', 'two charts', 'long term'],
    weight: 12,
    intentTag: 'partner compatibility',
  },
  {
    id: 'love_commitment',
    label: 'love direction and finding meaningful commitment',
    queryTriggers: [
      'meet someone', 'love life', 'new relationship', 'dating', 'romantic future', 'when will i find love',
      'true love', 'commitment issues', 'serious relationship', 'soulmate', 'ex come back', 'single',
    ],
    productSignals: ['love', 'meet someone', 'relationship potential', 'commitment', 'dating'],
    weight: 9,
    intentTag: 'love and dating',
  },
  {
    id: 'career_stagnation',
    label: 'career stagnation, promotion blocks, and timing to move forward',
    queryTriggers: [
      'not getting promoted', 'no promotion', 'promotion', 'stuck at work', 'career stuck',
      'career stagnation', 'stagnant', 'job stuck', 'dead end job', 'passed over', 'blocked career',
      'career breakthrough', 'when will career improve', 'layoff', 'laid off', 'fired', 'job loss',
      'unemployed', 'cant find job', 'struggling at work', 'office politics', 'burnout', 'appraisal',
      'switch job', 'change job', 'new job',
    ],
    productSignals: ['stagnation', 'stuck', 'breakthrough', 'momentum', 'promotion', 'career lift'],
    weight: 11,
    intentTag: 'career stagnation',
  },
  {
    id: 'career_direction',
    label: 'career path, role fit, and work model alignment',
    queryTriggers: [
      'career path', 'best career', 'which career', 'right job', 'business or job', 'job vs business',
      'entrepreneurship', 'startup', 'change industry', 'career pivot', 'calling', 'vocation',
      'freelance', 'role fit', 'natural strengths', 'leadership', 'what work suits me',
    ],
    productSignals: ['career path', 'role fit', 'direction', 'work model', 'natural strengths', 'vocation'],
    weight: 10,
    intentTag: 'career direction',
  },
  {
    id: 'money_wealth',
    label: 'financial growth, cashflow, and wealth stability',
    queryTriggers: [
      'money stuck', 'money tight', 'cashflow', 'cash flow', 'financial', 'wealth', 'savings',
      'cant save', 'cannot save', 'hard to save', 'save money', 'debt', 'loans', 'income',
      'salary', 'earning', 'money block', 'broke', 'prosperity', 'financial stability',
      'financial growth', 'abundance', 'expenses', 'invest',
    ],
    productSignals: ['financial', 'cashflow', 'wealth', 'saving', 'save', 'money', 'stability', 'income'],
    weight: 11,
    intentTag: 'wealth and cashflow',
  },
  {
    id: 'dasha_period',
    label: 'your active Mahadasha/Antardasha and planetary periods',
    queryTriggers: [
      'dasha', 'mahadasha', 'antardasha', 'bhukti', 'pratyantar', 'planetary period', 'dasha change',
      'dasha sandhi', 'sandhi', 'sade sati', 'sadesati', 'saturn return', 'shani', 'saturn transit',
      'current phase', 'current period', 'life phase', 'next period', 'upcoming period',
    ],
    productSignals: ['dasha', 'mahadasha', 'antardasha', 'sandhi', 'planetary period', 'sade sati', 'season', 'transition'],
    weight: 11,
    intentTag: 'dasha and transits',
  },
  {
    id: 'navamsa_d9',
    label: 'D9 Navamsa and divisional chart interpretation',
    queryTriggers: ['navamsa', 'd9', 'd-9', 'divisional chart', 'second half of life'],
    productSignals: ['navamsa', 'd9'],
    weight: 12,
    intentTag: 'navamsa analysis',
  },
  {
    id: 'children_fertility',
    label: 'fertility, family planning, and children',
    queryTriggers: [
      'fertility', 'baby', 'conceive', 'pregnancy', 'pregnant', 'child', 'children', 'kids',
      'family planning', 'ivf', 'progeny', 'parenting', 'have a baby', 'start a family',
    ],
    productSignals: ['children', 'child', 'progeny', 'fertility', 'family planning', 'baby', 'pregnancy'],
    weight: 12,
    intentTag: 'children and family',
  },
];

// Secondary-domain themes for unobtrusive complementary suggestions
interface SecondaryThemeDef {
  id: string;
  label: string;
  triggers: string[];
  preferredTopicSlugs: string[];
  preferredKeywords: string[];
}

const SECONDARY_THEMES: SecondaryThemeDef[] = [
  {
    id: 'career',
    label: 'career momentum and work direction',
    triggers: ['job', 'work', 'career', 'boss', 'promotion', 'office', 'business', 'startup', 'layoff', 'resign', 'role'],
    preferredTopicSlugs: ['career'],
    preferredKeywords: ['career', 'stagnation', 'path'],
  },
  {
    id: 'wealth',
    label: 'finances and cashflow stability',
    triggers: ['money', 'cashflow', 'salary', 'debt', 'loan', 'finance', 'financial', 'savings', 'income', 'afford', 'bills'],
    preferredTopicSlugs: ['wealth'],
    preferredKeywords: ['financial', 'cashflow', 'wealth'],
  },
  {
    id: 'marriage',
    label: 'marriage timing and commitment',
    triggers: ['marry', 'married', 'marriage', 'wedding', 'spouse', 'fiance', 'engagement', 'rishta'],
    preferredTopicSlugs: ['marriage', 'married-life'],
    preferredKeywords: ['marriage', 'timing', 'delay'],
  },
  {
    id: 'love',
    label: 'love and compatibility',
    triggers: ['partner', 'boyfriend', 'girlfriend', 'relationship', 'dating', 'love', 'compatible', 'compatibility', 'ex'],
    preferredTopicSlugs: ['love'],
    preferredKeywords: ['compatibility', 'synastry', 'relationship', 'love'],
  },
  {
    id: 'dasha',
    label: 'your active planetary period and turning points',
    triggers: ['dasha', 'mahadasha', 'antardasha', 'sade sati', 'saturn return', 'transit', 'period changing', 'sandhi'],
    preferredTopicSlugs: ['birth-chart', 'life-phases'],
    preferredKeywords: ['dasha', 'sandhi', 'transition'],
  },
  {
    id: 'children',
    label: 'family planning and children',
    triggers: ['baby', 'pregnancy', 'pregnant', 'fertility', 'conceive', 'children', 'kids', 'ivf'],
    preferredTopicSlugs: ['children'],
    preferredKeywords: ['children', 'fertility', 'family'],
  },
];

function normalizeText(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('tion') && token.length > 6) return token.slice(0, -4);
  if (token.endsWith('ment') && token.length > 6) return token.slice(0, -4);
  if (token.endsWith('ness') && token.length > 6) return token.slice(0, -4);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('er') && token.length > 5) return token.slice(0, -2);
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 4) return token.slice(0, -1);
  return token;
}

function tokenizeAndStem(raw: string): { tokens: string[]; stems: Set<string> } {
  const norm = normalizeText(raw);
  const tokens = norm
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
  const stems = new Set(tokens.map(stemToken));
  return { tokens, stems };
}

function containsPhrase(haystack: string, phrase: string): boolean {
  if (!haystack || !phrase) return false;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`).test(haystack);
}

function queryMatchesTrigger(normQuery: string, queryStems: Set<string>, rawTrigger: string): boolean {
  const normTrig = normalizeText(rawTrigger);
  if (!normTrig) return false;
  if (containsPhrase(normQuery, normTrig)) return true;
  // Allow multi-word triggers to match even with intervening words (e.g. "money feels stuck")
  const trigWords = normTrig.split(' ').filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  if (trigWords.length >= 2) {
    return trigWords.every((w) => queryStems.has(stemToken(w)));
  }
  return false;
}

/**
 * Produces a coarse, privacy-safe intent tag for `custom_search_intent` funnel analytics.
 * NEVER returns raw user narratives, emails, phone numbers, dates, or arbitrary names.
 */
export function extractSanitizedIntentTag(query: string): string | null {
  const raw = String(query || '').trim();
  if (!raw) return null;

  // Check known commercial concept rules first — returns only curated vocabulary
  const norm = normalizeText(raw);
  const { stems } = tokenizeAndStem(raw);
  const matchedTags: string[] = [];
  for (const rule of CONCEPT_RULES) {
    if (rule.queryTriggers.some((trig) => queryMatchesTrigger(norm, stems, trig))) {
      if (!matchedTags.includes(rule.intentTag)) {
        matchedTags.push(rule.intentTag);
      }
      if (matchedTags.length >= 2) break;
    }
  }
  if (matchedTags.length > 0) {
    return matchedTags.join(' | ').slice(0, 60);
  }

  // Fallback: coarse domain classification without storing arbitrary free-text tokens/PII
  if (stems.has('marry') || stems.has('marriage') || stems.has('wed') || stems.has('spouse')) {
    return 'marriage general';
  }
  if (stems.has('love') || stems.has('partner') || stems.has('relation') || stems.has('date')) {
    return 'relationship general';
  }
  if (stems.has('career') || stems.has('job') || stems.has('work') || stems.has('busines')) {
    return 'career general';
  }
  if (stems.has('money') || stems.has('wealth') || stems.has('financ') || stems.has('salary')) {
    return 'wealth general';
  }
  if (stems.has('chart') || stems.has('dasha') || stems.has('planet') || stems.has('transit')) {
    return 'chart general';
  }
  return 'novel_custom_query';
}

interface ProductSearchIndex {
  product: PublicCatalogProduct;
  normName: string;
  normQuestion: string;
  normAlts: string[];
  normTopic: string;
  normDeliverables: string;
  normAll: string;
  questionStems: Set<string>;
  altStems: Set<string>;
  nameStems: Set<string>;
  deliverableStems: Set<string>;
  topicStems: Set<string>;
}

function buildProductIndex(product: PublicCatalogProduct): ProductSearchIndex {
  const normName = normalizeText(product.name);
  const normQuestion = normalizeText(product.customerQuestion);
  const normAlts = (product.altQuestions || []).map(normalizeText).filter(Boolean);
  const normTopic = normalizeText(`${product.topicName || ''} ${product.topicSlug || ''}`);
  const normDeliverables = normalizeText(
    (product.deliverables || []).map((d) => `${d.title} ${d.description || ''}`).join(' ')
  );
  const normAll = [normName, normQuestion, ...normAlts, normTopic, normDeliverables, normalizeText(product.shortDescription)]
    .filter(Boolean)
    .join(' ');

  return {
    product,
    normName,
    normQuestion,
    normAlts,
    normTopic,
    normDeliverables,
    normAll,
    questionStems: tokenizeAndStem(product.customerQuestion).stems,
    altStems: tokenizeAndStem((product.altQuestions || []).join(' ')).stems,
    nameStems: tokenizeAndStem(product.name).stems,
    deliverableStems: tokenizeAndStem(normDeliverables).stems,
    topicStems: tokenizeAndStem(normTopic).stems,
  };
}

function countStemOverlap(a: Set<string>, b: Set<string>): number {
  let count = 0;
  for (const tok of a) {
    if (b.has(tok)) count += 1;
  }
  return count;
}

const MIN_MATCH_SCORE = 5.5;

/**
 * Matches a customer's free-text question against active Instant Clarity products.
 * Always sets `canRequestCustom: true` so novel questions never hit a dead-end.
 */
export function matchCommercialProducts(
  input: MatchCommercialProductsInput
): MatchCommercialProductsResult {
  const rawQuery = String(input.query || '').trim().slice(0, 600);
  const maxResults = Math.max(1, Math.min(5, Math.round(input.maxResults ?? 3)));
  const candidates = (input.products || []).filter((p) => p && !p.isCustomOrderTemplate);

  if (!rawQuery || candidates.length === 0) {
    return {
      suggestions: [],
      canRequestCustom: true,
      customPolicyNote: DEFAULT_CUSTOM_POLICY_NOTE,
    };
  }

  const normQuery = normalizeText(rawQuery);
  const { tokens: queryTokens, stems: queryStems } = tokenizeAndStem(rawQuery);

  // Detect active concept rules for this query
  const activeConcepts = CONCEPT_RULES.filter((rule) =>
    rule.queryTriggers.some((trig) => queryMatchesTrigger(normQuery, queryStems, trig))
  );

  // Detect dual-chart hint
  const wantsSynastry = /\b(partner|husband|wife|boyfriend|girlfriend|couple|both of us|we |our |synastry|compatible|compatibility|kundli|two charts)\b/.test(
    normQuery
  );

  const scored: CommercialMatchSuggestion[] = [];

  for (const product of candidates) {
    const idx = buildProductIndex(product);
    let score = 0;
    const reasons: string[] = [];

    // 1. Direct phrase match against alt questions / customer question / product name
    if (normQuery.length >= 6 && idx.normQuestion.includes(normQuery)) {
      score += 18;
      reasons.push(`Directly matches "${product.customerQuestion}"`);
    } else if (normQuery.length >= 6 && idx.normAlts.some((a) => a.includes(normQuery) || normQuery.includes(a))) {
      score += 15;
      reasons.push('Directly matches a frequently asked question on this consultation');
    } else if (normQuery.length >= 5 && idx.normName.includes(normQuery)) {
      score += 14;
      reasons.push(`Matches "${product.name}"`);
    }

    // 2. Concept / synonym expansion scoring
    const matchedConceptLabels: string[] = [];
    for (const rule of activeConcepts) {
      const signalHits = rule.productSignals.filter((sig) =>
        containsPhrase(idx.normAll, normalizeText(sig))
      ).length;
      if (signalHits > 0) {
        score += rule.weight + Math.min(6, (signalHits - 1) * 2.5);
        matchedConceptLabels.push(rule.label);
      } else if (
        rule.id === 'compatibility_synastry' &&
        product.requiresSynastry
      ) {
        score += rule.weight;
        matchedConceptLabels.push(rule.label);
      }
    }

    // Gentle boost for dual-chart synastry when the user asks about "us" / partner compatibility
    if (wantsSynastry && product.requiresSynastry && activeConcepts.some((c) => c.id === 'compatibility_synastry')) {
      score += 4;
    }

    // 3. Weighted stem overlap across customer_question, alt_questions, name, deliverables, topic
    const nameHits = countStemOverlap(queryStems, idx.nameStems);
    const qHits = countStemOverlap(queryStems, idx.questionStems);
    const altHits = countStemOverlap(queryStems, idx.altStems);
    const delivHits = countStemOverlap(queryStems, idx.deliverableStems);
    const topicHits = countStemOverlap(queryStems, idx.topicStems);

    if (nameHits > 0) score += nameHits * 3.8;
    if (qHits > 0) score += qHits * 3.0;
    if (altHits > 0) score += altHits * 2.6;
    if (delivHits > 0) score += delivHits * 1.8;
    if (topicHits > 0) score += topicHits * 2.2;

    // 4. Bigram phrase overlap bonus for everyday 2-word expressions
    if (queryTokens.length >= 2) {
      for (let i = 0; i < queryTokens.length - 1; i++) {
        const bigram = `${queryTokens[i]} ${queryTokens[i + 1]}`;
        if (idx.normAll.includes(bigram)) {
          score += 2.2;
        }
      }
    }

    if (score < MIN_MATCH_SCORE) continue;

    // Construct a crisp, plain-English relevance explanation
    if (reasons.length === 0) {
      if (matchedConceptLabels.length > 0) {
        reasons.push(`Matches your question about ${matchedConceptLabels[0]}`);
      } else if (delivHits > 0 && nameHits === 0) {
        reasons.push(`Its deliverables specifically cover themes from your question`);
      } else if (product.topicName) {
        reasons.push(`Covers ${product.topicName} themes closely aligned with your question`);
      } else {
        reasons.push(`Closely aligns with "${product.name}"`);
      }
    }

    scored.push({
      slug: product.slug,
      name: product.name,
      topicSlug: product.topicSlug,
      customerQuestion: product.customerQuestion,
      priceCredits: product.priceCredits,
      requiresSynastry: product.requiresSynastry,
      relevanceReason: reasons[0],
      score: Math.round(score * 100) / 100,
    });
  }

  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  return {
    suggestions: scored.slice(0, maxResults),
    canRequestCustom: true,
    customPolicyNote: DEFAULT_CUSTOM_POLICY_NOTE,
  };
}

/**
 * Detects an obvious secondary life-area mention inside a user's intake/context text
 * to offer a single unobtrusive complementary consultation while strictly excluding
 * the currently selected product.
 */
export function matchComplementarySuggestion(params: {
  contextText: string;
  currentProductSlug: string;
  products: PublicCatalogProduct[];
  excludeSlugs?: string[];
}): ComplementarySuggestionResult {
  const norm = normalizeText(params.contextText);
  if (!norm || norm.length < 8) {
    return { suggestion: null, matchedTheme: null };
  }

  const excluded = new Set(
    [params.currentProductSlug, ...(params.excludeSlugs || [])]
      .filter(Boolean)
      .map((s) => s.trim().toLowerCase())
  );

  const currentProduct = params.products.find((p) => p.slug.toLowerCase() === params.currentProductSlug.toLowerCase());
  const currentTopicSlug = currentProduct?.topicSlug?.toLowerCase() || null;

  const eligible = params.products.filter(
    (p) => !p.isCustomOrderTemplate && !excluded.has(p.slug.toLowerCase())
  );
  if (eligible.length === 0) {
    return { suggestion: null, matchedTheme: null };
  }

  // Score secondary themes that are NOT the exact topic of the current product
  let bestTheme: SecondaryThemeDef | null = null;
  let bestHits = 0;
  for (const theme of SECONDARY_THEMES) {
    if (currentTopicSlug && theme.preferredTopicSlugs.includes(currentTopicSlug)) continue;
    const hits = theme.triggers.filter((trig) => containsPhrase(norm, normalizeText(trig))).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestTheme = theme;
    }
  }

  if (!bestTheme || bestHits === 0) {
    return { suggestion: null, matchedTheme: null };
  }

  // Pick the strongest eligible product matching that secondary theme
  let bestProduct: PublicCatalogProduct | null = null;
  let bestProdScore = -1;

  for (const p of eligible) {
    let pScore = 0;
    const topicLower = (p.topicSlug || '').toLowerCase();
    if (bestTheme.preferredTopicSlugs.includes(topicLower)) pScore += 10;
    const textHay = normalizeText(`${p.name} ${p.customerQuestion} ${p.shortDescription}`);
    for (const kw of bestTheme.preferredKeywords) {
      if (textHay.includes(normalizeText(kw))) pScore += 3;
    }
    if (p.isFeatured) pScore += 1.5;
    if (currentProduct?.complementarySlugs?.includes(p.slug)) pScore += 2;
    if (pScore > bestProdScore && pScore >= 6) {
      bestProdScore = pScore;
      bestProduct = p;
    }
  }

  if (!bestProduct) {
    return { suggestion: null, matchedTheme: null };
  }

  return {
    matchedTheme: bestTheme.id,
    suggestion: {
      slug: bestProduct.slug,
      name: bestProduct.name,
      topicSlug: bestProduct.topicSlug,
      customerQuestion: bestProduct.customerQuestion,
      priceCredits: bestProduct.priceCredits,
      requiresSynastry: bestProduct.requiresSynastry,
      relevanceReason: `You also mentioned ${bestTheme.label} — this reading explores that separately.`,
      score: bestProdScore,
    },
  };
}

// ─── Pure Public DTO Sanitizers (Strip all internal prompt/model/tier fields) ─

export function toPublicInstantClarityTopicDTO(row: Record<string, unknown>): PublicCatalogTopic {
  const palette = resolveTopicPalette({
    color_token: typeof row.color_token === 'string' ? row.color_token : null,
    accent_hex: typeof row.accent_hex === 'string' ? row.accent_hex : null,
    tint_bg_hex: typeof row.tint_bg_hex === 'string' ? row.tint_bg_hex : null,
  });

  return {
    ...(typeof row.id === 'string' ? { id: row.id } : {}),
    slug: String(row.slug || '').trim(),
    name: String(row.name || '').trim(),
    shortDescription:
      typeof row.short_description === 'string' && row.short_description.trim()
        ? row.short_description.trim()
        : null,
    colorToken: palette.token,
    accentHex: palette.accentHex,
    tintBgHex: palette.tintBgHex,
    borderHex: palette.borderHex,
    textHex: palette.textHex,
    sortOrder: Number.isFinite(Number(row.sort_order)) ? Math.round(Number(row.sort_order)) : 0,
    isDefault: row.is_default === true,
    defaultProductSlug:
      typeof row.default_product_slug === 'string' && row.default_product_slug.trim()
        ? row.default_product_slug.trim()
        : null,
    maxVisibleQuestions: Number.isFinite(Number(row.max_visible_questions))
      ? Math.max(1, Math.min(50, Math.round(Number(row.max_visible_questions))))
      : 8,
  };
}

/**
 * Explicitly constructs the public-safe editorial DTO for a `report_catalog` row.
 * NEVER copies unknown keys, so `prompt_chain_json`, `model_id`, `internal_profile_tier`,
 * `ci_config_json`, `verification_config_json`, `source_playbook_ids_json`, or system prompts
 * can NEVER leak to guest or authenticated storefront responses.
 */
export function toPublicInstantClarityProductDTO(
  row: Record<string, unknown>,
  topicLookupById?: Map<string, PublicCatalogTopic>,
  authorLookupById?: Map<string, ConsultationAuthorSummary>
): PublicCatalogProduct {
  const topicId = typeof row.topic_id === 'string' && row.topic_id.trim() ? row.topic_id.trim() : null;
  const linkedTopic = topicId && topicLookupById ? topicLookupById.get(topicId) : undefined;
  const topicSlug =
    linkedTopic?.slug ??
    (typeof row.topic_slug === 'string' && row.topic_slug.trim() ? row.topic_slug.trim() : null);
  const topicName = linkedTopic?.name ?? null;

  const altQuestions = Array.isArray(row.alt_questions_json)
    ? row.alt_questions_json
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .map((q) => scrubLegacyScoringLabels(q.trim()))
    : [];

  const deliverables: ConsultationDeliverable[] = Array.isArray(row.deliverables_json)
    ? row.deliverables_json
        .filter((d): d is Record<string, unknown> => Boolean(d && typeof d === 'object'))
        .map((d, idx) => ({
          id: typeof d.id === 'string' && d.id.trim() ? d.id.trim() : `d_${idx + 1}`,
          title: scrubLegacyScoringLabels(typeof d.title === 'string' ? d.title.trim() : ''),
          description:
            typeof d.description === 'string' && d.description.trim()
              ? scrubLegacyScoringLabels(d.description.trim())
              : null,
          required_for_verifier: d.required_for_verifier !== false,
        }))
        .filter((d) => d.title.length > 0)
    : [];

  const intakeSchema: IntakeFieldSpec[] = Array.isArray(row.intake_schema_json)
    ? row.intake_schema_json
        .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
        .map((f) => ({
          id: typeof f.id === 'string' ? f.id.trim() : '',
          label: typeof f.label === 'string' ? f.label.trim() : '',
          type: (
            ['text', 'textarea', 'select', 'boolean', 'number'].includes(String(f.type))
              ? String(f.type)
              : 'text'
          ) as IntakeFieldSpec['type'],
          placeholder:
            typeof f.placeholder === 'string' && f.placeholder.trim() ? f.placeholder.trim() : null,
          required: f.required === true,
          help_text: typeof f.help_text === 'string' && f.help_text.trim() ? f.help_text.trim() : null,
          ...(Array.isArray(f.options)
            ? {
                options: f.options
                  .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
                  .map((o) => o.trim()),
              }
            : {}),
        }))
        .filter((f) => f.id && f.label)
    : [];

  const complementarySlugs = Array.isArray(row.complementary_slugs_json)
    ? row.complementary_slugs_json
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim())
    : [];

  const customerQuestionRaw =
    typeof row.customer_question === 'string' && row.customer_question.trim()
      ? row.customer_question.trim()
      : typeof row.name === 'string'
      ? row.name.trim()
      : '';

  return {
    id: String(row.id || ''),
    slug: String(row.slug || '').trim(),
    name: scrubLegacyScoringLabels(String(row.name || '').trim()),
    topicId,
    topicSlug,
    topicName,
    customerQuestion: scrubLegacyScoringLabels(customerQuestionRaw),
    altQuestions,
    shortDescription: scrubLegacyScoringLabels(
      typeof row.short_description === 'string' ? row.short_description.trim() : ''
    ),
    isFeatured: row.is_featured === true,
    isCustomOrderTemplate: row.is_custom_order_template === true,
    requiresSynastry: row.requires_synastry === true,
    aboutMarkdown: typeof row.about_markdown === 'string' ? row.about_markdown.trim() : '',
    deliverables,
    methodologyMarkdown:
      typeof row.methodology_markdown === 'string' ? row.methodology_markdown.trim() : '',
    artworkUrl:
      typeof row.artwork_url === 'string' && row.artwork_url.trim() ? row.artwork_url.trim() : null,
    intakeSchema,
    importantNoteMarkdown:
      typeof row.important_note_markdown === 'string' && row.important_note_markdown.trim()
        ? row.important_note_markdown.trim()
        : null,
    complementarySlugs,
    priceCredits: Number.isFinite(Number(row.price_credits))
      ? Math.max(0, Math.round(Number(row.price_credits)))
      : 0,
    deliveryCopy:
      typeof row.delivery_copy === 'string' && row.delivery_copy.trim()
        ? row.delivery_copy.trim()
        : null,
    estimatedDurationLabel:
      typeof row.estimated_duration_label === 'string' && row.estimated_duration_label.trim()
        ? row.estimated_duration_label.trim()
        : null,
    sortOrder: Number.isFinite(Number(row.sort_order)) ? Math.round(Number(row.sort_order)) : 0,
    author:
      typeof row.author_companion_id === 'string' &&
      row.author_companion_id.trim() &&
      authorLookupById
        ? authorLookupById.get(row.author_companion_id.trim()) ?? null
        : null,
  };
}
