/**
 * Instant Clarity — Public Discovery API, Commercial Matcher & Privacy-Safe Funnel Analytics (Phase 3)
 *
 * Mounted at `/api/instant-clarity` in `server/app.ts` (alongside `/api/reports`).
 *
 * Security & Epistemic Boundaries:
 *  - Public catalog/product routes use explicit safe column lists ONLY — never `select('*')`,
 *    never `prompt_chain_json`, `model_id`, `internal_profile_tier`, or system prompts.
 *  - Display currency equivalents are derived strictly from active `pricing.credit_packs`.
 *  - `POST /match-question` uses the dedicated lightweight commercial matcher (zero JEV routing,
 *    zero heavy LLM composer wait) and logs ONLY a coarse sanitized intent tag.
 *  - `POST /events` enforces the strict event allowlist + `sanitizeFunnelEventPayload()`.
 *  - `GET /my-orders` requires `requireAuth` and omits heavy `final_markdown` / `step_outputs_json`.
 */

import { Router, type Request } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { checkRateLimit, getClientIpHash } from '../services/abuseGuard';
import { getPricingConfig } from '../services/platformSettings';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
  ensureInstantClaritySeeded,
} from '../services/instantClarityDefaults';
import { recordInstantClarityFunnelEvent } from '../services/instantClarityCheckout';
import {
  normalizeSlug,
  sanitizeFunnelEventPayload,
} from '../../lib/instantClaritySchema';
import {
  DEFAULT_CUSTOM_POLICY_NOTE,
  extractSanitizedIntentTag,
  matchCommercialProducts,
  matchComplementarySuggestion,
  toPublicInstantClarityProductDTO,
  toPublicInstantClarityTopicDTO,
  type PublicCatalogProduct,
  type PublicCatalogTopic,
} from '../services/instantClarityMatcher';

const router = Router();

const CATALOG_CACHE_TTL_MS = 60_000;

const PUBLIC_TOPIC_COLUMNS =
  'id, slug, name, short_description, color_token, accent_hex, tint_bg_hex, sort_order, is_active, is_default, default_product_slug, max_visible_questions';

const PUBLIC_PRODUCT_COLUMNS =
  'id, slug, name, category, topic_id, short_description, price_credits, sort_order, is_active, customer_question, alt_questions_json, is_featured, is_custom_order_template, requires_synastry, about_markdown, deliverables_json, methodology_markdown, artwork_url, intake_schema_json, important_note_markdown, complementary_slugs_json, delivery_copy, estimated_duration_label';

const MY_ORDERS_LIGHT_COLUMNS =
  'id, batch_id, report_catalog_id, profile_id, partner_profile_id, status, pdf_status, progress_step, credits_charged, created_at, completed_at, linked_conversation_id, custom_question_text';

const MY_ORDERS_LEGACY_COLUMNS =
  'id, report_catalog_id, profile_id, status, progress_step, credits_charged, created_at, completed_at, linked_conversation_id';

export interface PublicCreditPackSummary {
  slug: string;
  name: string;
  subtitle?: string;
  credits: number;
  highlight?: boolean;
  prices: Partial<Record<'INR' | 'USD' | 'AED' | 'EUR', number>>;
}

export interface PublicInstantClarityCatalogPayload {
  topics: PublicCatalogTopic[];
  defaultSelection: {
    topicSlug: string | null;
    productSlug: string | null;
  };
  products: PublicCatalogProduct[];
  creditPacksSummary: PublicCreditPackSummary[];
  fetchedAt: string;
}

let catalogCache: {
  payload: PublicInstantClarityCatalogPayload;
  expiresAt: number;
} | null = null;

/**
 * Invalidates the short-TTL public Instant Clarity catalog cache.
 * To be called by Admin topic/product write routes (Phase 4) and tests.
 */
export function invalidateInstantClarityCatalogCache(): void {
  catalogCache = null;
}

/**
 * Read-only cache inspection helper for offline verification tests.
 */
export function isInstantClarityCatalogCached(): boolean {
  return Boolean(catalogCache && catalogCache.expiresAt > Date.now());
}

/**
 * Generic short-TTL catalog cache loader (injectable for offline cache-invalidation tests).
 */
export async function loadInstantClarityCatalogCached(
  loader: () => Promise<PublicInstantClarityCatalogPayload>,
  ttlMs = CATALOG_CACHE_TTL_MS
): Promise<{ payload: PublicInstantClarityCatalogPayload; cacheHit: boolean }> {
  const now = Date.now();
  if (catalogCache && catalogCache.expiresAt > now) {
    return { payload: catalogCache.payload, cacheHit: true };
  }
  const payload = await loader();
  catalogCache = {
    payload,
    expiresAt: now + Math.max(1000, ttlMs),
  };
  return { payload, cacheHit: false };
}

function isMissingRelationOrColumnError(
  err: { code?: string; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === '42P01' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    (/relation|table|column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

/**
 * Derives `defaultSelection` purely from Admin DB flags (`is_default`, `default_product_slug`)
 * with ZERO hardcoded topic or product slug fallbacks.
 */
export function deriveDefaultSelection(
  topics: PublicCatalogTopic[],
  products: PublicCatalogProduct[]
): { topicSlug: string | null; productSlug: string | null } {
  const selectableProducts = products.filter((p) => !p.isCustomOrderTemplate);
  const activeProductSlugs = new Set(selectableProducts.map((p) => p.slug));

  const defaultTopic = topics.find((t) => t.isDefault) || topics[0] || null;
  if (!defaultTopic) {
    return {
      topicSlug: null,
      productSlug: selectableProducts[0]?.slug || null,
    };
  }

  let productSlug: string | null = null;
  if (defaultTopic.defaultProductSlug && activeProductSlugs.has(defaultTopic.defaultProductSlug)) {
    productSlug = defaultTopic.defaultProductSlug;
  } else {
    const firstInTopic = selectableProducts.find((p) => p.topicSlug === defaultTopic.slug);
    productSlug = firstInTopic?.slug || selectableProducts[0]?.slug || null;
  }

  return {
    topicSlug: defaultTopic.slug,
    productSlug,
  };
}

async function fetchPublicCreditPacksSummary(): Promise<PublicCreditPackSummary[]> {
  try {
    const pricing = await getPricingConfig();
    return (pricing.credit_packs || [])
      .filter((p) => p && p.is_active !== false && Number(p.credits) > 0)
      .map((p) => ({
        slug: p.slug,
        name: p.name,
        ...(p.subtitle ? { subtitle: p.subtitle } : {}),
        credits: Math.round(Number(p.credits)),
        ...(typeof p.highlight === 'boolean' ? { highlight: p.highlight } : {}),
        prices: p.prices || {},
      }));
  } catch (err) {
    logger.warn('[instantClarity] Failed reading credit packs summary', { error: err });
    return [];
  }
}

async function fetchPublicCatalogFromDb(): Promise<PublicInstantClarityCatalogPayload> {
  const supabaseAdmin = getSupabaseAdmin();
  const creditPacksSummary = await fetchPublicCreditPacksSummary();

  if (!supabaseAdmin) {
    return {
      topics: [],
      defaultSelection: { topicSlug: null, productSlug: null },
      products: [],
      creditPacksSummary,
      fetchedAt: new Date().toISOString(),
    };
  }

  let topicsRes = await supabaseAdmin
    .from('instant_clarity_topics')
    .select(PUBLIC_TOPIC_COLUMNS)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (topicsRes.error) {
    if (isMissingRelationOrColumnError(topicsRes.error)) {
      logger.warn('[instantClarity] instant_clarity_topics unavailable (migration 047 pending?)', {
        error: topicsRes.error.message,
      });
      return {
        topics: [],
        defaultSelection: { topicSlug: null, productSlug: null },
        products: [],
        creditPacksSummary,
        fetchedAt: new Date().toISOString(),
      };
    }
    throw new Error(topicsRes.error.message || 'Failed to load Instant Clarity topics');
  }

  // If topics table is completely empty, idempotently seed defaults once (never overwrites Admin edits)
  if (!topicsRes.data || topicsRes.data.length === 0) {
    const seedRes = await ensureInstantClaritySeeded();
    if (seedRes.seeded) {
      topicsRes = await supabaseAdmin
        .from('instant_clarity_topics')
        .select(PUBLIC_TOPIC_COLUMNS)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
    }
  }

  const rawTopics = (topicsRes.data || []) as unknown as Record<string, unknown>[];
  const topics = rawTopics.map(toPublicInstantClarityTopicDTO);
  const topicLookupById = new Map<string, PublicCatalogTopic>();
  for (const t of topics) {
    if (t.id) topicLookupById.set(t.id, t);
  }

  const productsRes = await supabaseAdmin
    .from('report_catalog')
    .select(PUBLIC_PRODUCT_COLUMNS)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (productsRes.error) {
    if (isMissingRelationOrColumnError(productsRes.error)) {
      logger.warn('[instantClarity] report_catalog Instant Clarity columns unavailable (migration 047 pending?)', {
        error: productsRes.error.message,
      });
      return {
        topics,
        defaultSelection: deriveDefaultSelection(topics, []),
        products: [],
        creditPacksSummary,
        fetchedAt: new Date().toISOString(),
      };
    }
    throw new Error(productsRes.error.message || 'Failed to load Instant Clarity catalog');
  }

  const rawProducts = (productsRes.data || []) as unknown as Record<string, unknown>[];
  const products = rawProducts.map((row) => toPublicInstantClarityProductDTO(row, topicLookupById));

  return {
    topics,
    defaultSelection: deriveDefaultSelection(topics, products),
    products,
    creditPacksSummary,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getPublicInstantClarityCatalog(): Promise<PublicInstantClarityCatalogPayload> {
  const { payload } = await loadInstantClarityCatalogCached(fetchPublicCatalogFromDb, CATALOG_CACHE_TTL_MS);
  return payload;
}

const PREVIEW_EXTRA_PRODUCTS: Array<Record<string, unknown>> = [
  {
    id: 'preview-children-timing',
    slug: 'children-timing-readiness',
    name: 'Family & Children Timing',
    category: 'Children',
    topic_id: 'preview-topic-children',
    topic_slug: 'children',
    short_description: 'Sample preview consultation covering 5th-house promise, Jupiter support, and timing windows for starting or expanding a family.',
    price_credits: 5000,
    sort_order: 1,
    is_active: true,
    customer_question: 'When do supportive windows open for having children or expanding our family?',
    alt_questions_json: [
      'When will I have a baby?',
      'What does my chart show about fertility timing and parenthood?',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'A calm, medically respectful reading of the natal promise and upcoming timing windows around parenthood.\n\nWe examine how your **5th house**, **Jupiter**, and divisional **Saptamsa (D7)** frame supportive periods versus seasons that reward patience and practical planning.',
    deliverables_json: [
      {
        id: 'natal_promise',
        title: 'Parenthood & 5th-house foundations',
        description: 'Plain-English reading of supportive strengths and pressures across D1 and D7 without fatalism.',
      },
      {
        id: 'timing_windows',
        title: 'Multi-year timing windows',
        description: 'Upcoming Dasha and Jupiter/Saturn transit periods where expansion themes are most active.',
      },
      {
        id: 'practical_guidance',
        title: 'Grounded readiness & emotional pacing',
        description: 'Clear guidance on communication, energy reserves, and why medical guidance always comes first.',
      },
    ],
    methodology_markdown:
      'Rather than offering predictions or guarantees, we cross-check your **5th house and lord**, **Jupiter**, and **D7 Saptamsa** with active **Vimshottari Dasha** and **Jupiter-Saturn transits** so you can distinguish open seasons from quieter preparation phases.',
    artwork_url: null,
    intake_schema_json: [
      {
        id: 'planning_stage',
        label: 'Where are you in your planning right now?',
        type: 'select',
        required: false,
        options: ['Considering in the future', 'Actively trying', 'Already parenting / planning another child'],
        help_text: 'Helps keep timing context grounded in your real-life plans.',
      },
    ],
    important_note_markdown:
      'Astrology cannot diagnose fertility or medical conditions. Always prioritize qualified healthcare advice for medical planning.',
    complementary_slugs_json: ['marital-intimacy-connection', 'relationship-compatibility-synastry'],
    delivery_copy: 'Sample preview consultation — no live chart is processed or charged in design preview mode.',
    estimated_duration_label: 'Sample preview',
  },
  {
    id: 'preview-life-phases-saturn',
    slug: 'saturn-return-sade-sati',
    name: 'Sade Sati & Major Life Transitions',
    category: 'Life Phases',
    topic_id: 'preview-topic-life-phases',
    topic_slug: 'life-phases',
    short_description: 'Sample preview consultation mapping your current Saturn transit, Sade Sati, or major turning-point phase into calm practical steps.',
    price_credits: 4500,
    sort_order: 1,
    is_active: true,
    customer_question: 'Am I in Sade Sati or a major life transition — and what is it actually asking of me?',
    alt_questions_json: [
      'When will my Sade Sati end?',
      'Why does everything feel heavy right now?',
      'Saturn return guidance',
    ],
    is_featured: true,
    is_custom_order_template: false,
    requires_synastry: false,
    about_markdown:
      'Heavy chapters rarely happen randomly. This consultation maps whether you are moving through **Sade Sati**, a **Saturn Return**, or a **major Dasha pivot** — translating intimidating labels into clear, steady priorities.\n\nYou will leave knowing **which area of life is being restructured**, what eases first, and where patience pays off most.',
    deliverables_json: [
      {
        id: 'phase_map',
        title: 'Clear map of your current phase',
        description: 'Plain-English timeline of active Saturn transits, Moon/Ascendant pressure points, and end dates.',
      },
      {
        id: 'life_areas',
        title: 'Where the restructuring lands',
        description: 'Specific houses and commitments under review across work, home, relationships, and health routines.',
      },
      {
        id: 'next_steps',
        title: 'Calm strategy for the next 18 months',
        description: 'What to simplify, what to protect, and how to move with the season instead of fighting it.',
      },
    ],
    methodology_markdown:
      'We separate temporary transit weight from permanent natal structure by cross-referencing **Saturn transits over the natal Moon and Ascendant**, your **Ashtakavarga support**, and active **Dasha lords** — keeping fear-based phrasing completely out.',
    artwork_url: null,
    intake_schema_json: [
      {
        id: 'main_pressure',
        label: 'Which area feels heaviest right now?',
        type: 'select',
        required: false,
        options: ['Career / direction', 'Relationships / family', 'Finances / stability', 'Energy / emotional fatigue', 'Multiple areas at once'],
      },
    ],
    important_note_markdown:
      'Challenging transit cycles are periods of structural adjustment, never guaranteed misfortune or punishment.',
    complementary_slugs_json: ['current-dasha-analysis', 'career-stagnation'],
    delivery_copy: 'Sample preview consultation — no live chart is processed or charged in design preview mode.',
    estimated_duration_label: 'Sample preview',
  },
];

async function buildPreviewCatalog(): Promise<PublicInstantClarityCatalogPayload> {
  const creditPacksSummary = await fetchPublicCreditPacksSummary();

  const topics = DEFAULT_INSTANT_CLARITY_TOPICS.map((t, idx) =>
    toPublicInstantClarityTopicDTO({
      id: `preview-topic-${t.slug}`,
      slug: t.slug,
      name: t.name,
      short_description: t.short_description,
      color_token: t.color_token,
      accent_hex: t.accent_hex,
      tint_bg_hex: t.tint_bg_hex,
      sort_order: t.sort_order ?? idx,
      is_active: true,
      is_default: t.is_default,
      default_product_slug:
        t.slug === 'children'
          ? 'children-timing-readiness'
          : t.slug === 'life-phases'
          ? 'saturn-return-sade-sati'
          : t.default_product_slug,
      max_visible_questions: t.max_visible_questions,
    })
  );

  const topicLookupById = new Map<string, PublicCatalogTopic>();
  const topicIdBySlug = new Map<string, string>();
  for (const t of topics) {
    if (t.id) {
      topicLookupById.set(t.id, t);
      topicIdBySlug.set(t.slug, t.id);
    }
  }

  const pilotProducts = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.map((p, idx) => {
    const topicSlug = p.topic_slug || '';
    return toPublicInstantClarityProductDTO(
      {
        id: `preview-prod-${p.slug}`,
        slug: p.slug,
        name: p.name,
        category: topicSlug || 'Instant Clarity',
        topic_id: topicIdBySlug.get(topicSlug) || null,
        short_description: p.short_description,
        price_credits: p.price_credits,
        sort_order: p.sort_order ?? idx,
        is_active: true,
        customer_question: p.customer_question,
        alt_questions_json: p.alt_questions_json,
        is_featured: p.is_featured,
        is_custom_order_template: p.is_custom_order_template,
        requires_synastry: p.requires_synastry,
        about_markdown: p.about_markdown,
        deliverables_json: p.deliverables_json,
        methodology_markdown: p.methodology_markdown,
        artwork_url: p.artwork_url,
        intake_schema_json: p.intake_schema_json,
        important_note_markdown: p.important_note_markdown,
        complementary_slugs_json: p.complementary_slugs_json,
        delivery_copy: p.delivery_copy,
        estimated_duration_label: p.estimated_duration_label,
      },
      topicLookupById
    );
  });

  const extraProducts = PREVIEW_EXTRA_PRODUCTS.map((row) =>
    toPublicInstantClarityProductDTO(row, topicLookupById)
  );

  const products = [...pilotProducts, ...extraProducts];

  return {
    topics,
    defaultSelection: deriveDefaultSelection(topics, products),
    products,
    creditPacksSummary,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Optional auth helper: returns verified Supabase auth user ID if a valid Bearer token
 * is present; never rejects or fails guest requests.
 */
async function resolveOptionalUserId(req: Request): Promise<string | null> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return data.user.id;
  } catch {
    return null;
  }
}

// ─── a) GET /api/instant-clarity/catalog (PUBLIC) ─────────────────────────────
router.get('/catalog', async (_req, res) => {
  try {
    const catalog = await getPublicInstantClarityCatalog();
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
    res.json(catalog);
  } catch (err) {
    logger.error('[instantClarity] Failed to serve public catalog', { error: err });
    res.status(500).json({ error: 'Unable to load consultations right now.' });
  }
});

// ─── a2) GET /api/instant-clarity/preview-samples (PUBLIC design preview) ────
router.get('/preview-samples', async (_req, res) => {
  try {
    const catalog = await buildPreviewCatalog();
    res.setHeader('Cache-Control', 'no-store');
    res.json(catalog);
  } catch (err) {
    logger.error('[instantClarity] Failed to build preview catalog', { error: err });
    res.status(500).json({ error: 'Unable to load sample consultations.' });
  }
});

// ─── b) GET /api/instant-clarity/products/:slug (PUBLIC deep-link) ───────────
router.get('/products/:slug', async (req, res) => {
  const rawSlug = typeof req.params.slug === 'string' ? req.params.slug : '';
  const slug = normalizeSlug(rawSlug);
  if (!slug) {
    res.status(404).json({ error: 'Consultation not found.' });
    return;
  }

  try {
    const catalog = await getPublicInstantClarityCatalog();
    const product = catalog.products.find((p) => p.slug === slug);
    if (!product) {
      res.status(404).json({ error: 'Consultation not found.' });
      return;
    }

    const topic =
      (product.topicSlug && catalog.topics.find((t) => t.slug === product.topicSlug)) ||
      (product.topicId && catalog.topics.find((t) => t.id === product.topicId)) ||
      null;

    const complementaryProducts = product.complementarySlugs
      .filter((cs) => cs !== product.slug)
      .map((cs) => catalog.products.find((p) => p.slug === cs && !p.isCustomOrderTemplate))
      .filter((p): p is PublicCatalogProduct => Boolean(p))
      .slice(0, 4)
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        topicSlug: p.topicSlug,
        topicName: p.topicName,
        customerQuestion: p.customerQuestion,
        shortDescription: p.shortDescription,
        priceCredits: p.priceCredits,
        requiresSynastry: p.requiresSynastry,
        artworkUrl: p.artworkUrl,
        estimatedDurationLabel: p.estimatedDurationLabel,
      }));

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120, stale-while-revalidate=300');
    res.json({
      product,
      topic,
      complementaryProducts,
      creditPacksSummary: catalog.creditPacksSummary,
    });
  } catch (err) {
    logger.error('[instantClarity] Failed to load product detail', { slug, error: err });
    res.status(500).json({ error: 'Unable to load consultation details right now.' });
  }
});

// ─── c) POST /api/instant-clarity/match-question (PUBLIC, rate-limited) ──────
router.post('/match-question', async (req, res) => {
  const ipHash = getClientIpHash(req) || 'unknown';
  const rate = checkRateLimit(`ic_match:${ipHash}`, 30, 60_000);
  if (!rate.allowed) {
    res.status(429).json({
      error: 'Please pause a moment before searching again.',
      retryAfterSec: rate.retryAfterSec,
      suggestions: [],
      canRequestCustom: true,
      customPolicyNote: DEFAULT_CUSTOM_POLICY_NOTE,
    });
    return;
  }

  const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (!rawQuery) {
    res.status(400).json({
      error: 'Please enter a short question to match.',
      suggestions: [],
      canRequestCustom: true,
      customPolicyNote: DEFAULT_CUSTOM_POLICY_NOTE,
    });
    return;
  }
  if (rawQuery.length > 600) {
    res.status(400).json({
      error: 'Question must be 600 characters or fewer.',
      suggestions: [],
      canRequestCustom: true,
      customPolicyNote: DEFAULT_CUSTOM_POLICY_NOTE,
    });
    return;
  }

  try {
    const isPreview = req.body?.preview === true;
    const catalog = isPreview
      ? await buildPreviewCatalog()
      : await getPublicInstantClarityCatalog();
    const matchResult = matchCommercialProducts({
      query: rawQuery,
      products: catalog.products,
      maxResults: 3,
    });

    if (!isPreview) {
      // Privacy-safe analytics: coarse curated intent tag ONLY — never raw user text!
      const intentTag = extractSanitizedIntentTag(rawQuery);
      const sessionId = typeof req.body?.session_id === 'string'
        ? req.body.session_id
        : typeof req.body?.sessionId === 'string'
        ? req.body.sessionId
        : null;

      void resolveOptionalUserId(req).then((userId) =>
        recordInstantClarityFunnelEvent({
          userId,
          eventName: 'custom_search_intent',
          sessionId,
          topicSlug: matchResult.suggestions[0]?.topicSlug || null,
          productSlug: matchResult.suggestions[0]?.slug || null,
          stepName: 'match_question',
          intentTag,
          metadata: {
            suggestion_count: matchResult.suggestions.length,
            has_match: matchResult.suggestions.length > 0,
          },
        })
      );
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      suggestions: matchResult.suggestions.map((s) => ({
        slug: s.slug,
        name: s.name,
        topicSlug: s.topicSlug,
        customerQuestion: s.customerQuestion,
        priceCredits: s.priceCredits,
        requiresSynastry: s.requiresSynastry,
        relevanceReason: s.relevanceReason,
      })),
      canRequestCustom: true,
      customPolicyNote: DEFAULT_CUSTOM_POLICY_NOTE,
    });
  } catch (err) {
    logger.error('[instantClarity] Failed to match question', { error: err });
    res.status(500).json({
      error: 'Unable to match questions right now.',
      suggestions: [],
      canRequestCustom: true,
      customPolicyNote: DEFAULT_CUSTOM_POLICY_NOTE,
    });
  }
});

// ─── d) POST /api/instant-clarity/events (PUBLIC + optional auth, 202) ────────
router.post('/events', async (req, res) => {
  const ipHash = getClientIpHash(req) || 'unknown';
  const rate = checkRateLimit(`ic_events:${ipHash}`, 120, 60_000);
  if (!rate.allowed) {
    res.status(429).json({ error: 'Too many events submitted. Please slow down.' });
    return;
  }

  const scrubbed = sanitizeFunnelEventPayload(
    req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null
  );
  if (!scrubbed) {
    res.status(400).json({ error: 'Invalid or disallowed funnel event payload.' });
    return;
  }

  // Respond 202 immediately; persist asynchronously non-blocking
  const userIdPromise = resolveOptionalUserId(req);
  void userIdPromise
    .then(async (userId) => {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) return;
      await supabaseAdmin.from('instant_clarity_events').insert({
        ...scrubbed,
        user_id: userId,
      });
    })
    .catch((err) => {
      logger.warn('[instantClarity] Non-fatal funnel event insert error', { error: err });
    });

  res.status(202).json({ accepted: true });
});

// ─── d2) POST /api/instant-clarity/suggest-complementary (PUBLIC, rate-limited) ──
router.post('/suggest-complementary', async (req, res) => {
  const ipHash = getClientIpHash(req) || 'unknown';
  const rate = checkRateLimit(`ic_comp:${ipHash}`, 40, 60_000);
  if (!rate.allowed) {
    res.status(429).json({ suggestion: null, matchedTheme: null });
    return;
  }

  const contextText = typeof req.body?.contextText === 'string' ? req.body.contextText.trim().slice(0, 1200) : '';
  const currentProductSlug =
    typeof req.body?.currentProductSlug === 'string' ? req.body.currentProductSlug.trim() : '';
  const excludeSlugs = Array.isArray(req.body?.excludeSlugs)
    ? req.body.excludeSlugs.filter((s: unknown): s is string => typeof s === 'string').slice(0, 20)
    : [];

  if (!contextText || contextText.length < 10 || !currentProductSlug) {
    res.json({ suggestion: null, matchedTheme: null });
    return;
  }

  try {
    const isPreview = req.body?.preview === true;
    const catalog = isPreview
      ? await buildPreviewCatalog()
      : await getPublicInstantClarityCatalog();
    const { suggestion, matchedTheme } = matchComplementarySuggestion({
      contextText,
      currentProductSlug,
      products: catalog.products,
      excludeSlugs,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      suggestion: suggestion
        ? {
            slug: suggestion.slug,
            name: suggestion.name,
            topicSlug: suggestion.topicSlug,
            customerQuestion: suggestion.customerQuestion,
            priceCredits: suggestion.priceCredits,
            requiresSynastry: suggestion.requiresSynastry,
            relevanceReason: suggestion.relevanceReason,
          }
        : null,
      matchedTheme,
    });
  } catch (err) {
    logger.warn('[instantClarity] Complementary matcher error', { error: err });
    res.json({ suggestion: null, matchedTheme: null });
  }
});

// ─── e) GET /api/instant-clarity/my-orders (AUTH REQUIRED, lightweight list) ──
router.get('/my-orders', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const limitRaw = Number(req.query.limit ?? 50);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(100, Math.round(limitRaw))) : 50;

  try {
    let ordersRes = await supabaseAdmin
      .from('report_orders')
      .select(MY_ORDERS_LIGHT_COLUMNS)
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (ordersRes.error && isMissingRelationOrColumnError(ordersRes.error)) {
      const legacyRes = await supabaseAdmin
        .from('report_orders')
        .select(MY_ORDERS_LEGACY_COLUMNS)
        .eq('user_id', req.appUser.id)
        .order('created_at', { ascending: false })
        .limit(limit);
      ordersRes = legacyRes as unknown as typeof ordersRes;
    }

    if (ordersRes.error) {
      logger.error('[instantClarity] Failed to list user orders', {
        userId: req.appUser.id,
        error: ordersRes.error.message,
      });
      res.status(500).json({ error: 'Failed to load your consultations.' });
      return;
    }

    const rawRows = (ordersRes.data || []) as unknown as Array<Record<string, unknown>>;
    const catalogIds = Array.from(
      new Set(rawRows.map((r) => String(r.report_catalog_id || '')).filter(Boolean))
    );
    const profileIds = Array.from(
      new Set(
        rawRows
          .flatMap((r) => [r.profile_id, r.partner_profile_id])
          .map((x) => (typeof x === 'string' ? x : ''))
          .filter(Boolean)
      )
    );

    const [catRes, profRes] = await Promise.all([
      catalogIds.length > 0
        ? supabaseAdmin.from('report_catalog').select('id, slug, name').in('id', catalogIds)
        : Promise.resolve({ data: [] as Array<{ id: string; slug: string; name: string }> }),
      profileIds.length > 0
        ? supabaseAdmin
            .from('profiles')
            .select('id, name, short_name')
            .eq('user_id', req.appUser.id)
            .in('id', profileIds)
        : Promise.resolve({ data: [] as Array<{ id: string; name: string; short_name?: string | null }> }),
    ]);

    const catMap = new Map<string, { slug: string; name: string }>();
    for (const c of (catRes.data || []) as Array<{ id: string; slug: string; name: string }>) {
      catMap.set(c.id, { slug: c.slug, name: c.name });
    }
    const profMap = new Map<string, string>();
    for (const p of (profRes.data || []) as Array<{ id: string; name: string; short_name?: string | null }>) {
      profMap.set(p.id, p.short_name?.trim() || p.name);
    }

    const enriched = rawRows.map((r) => {
      const cat = catMap.get(String(r.report_catalog_id || ''));
      const partnerId = typeof r.partner_profile_id === 'string' ? r.partner_profile_id : null;
      return {
        ...r,
        product_slug: cat?.slug || null,
        product_name: cat?.name || 'Consultation',
        profile_name: profMap.get(String(r.profile_id || '')) || 'Profile',
        partner_profile_name: partnerId ? profMap.get(partnerId) || null : null,
      };
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({ orders: enriched });
  } catch (err) {
    logger.error('[instantClarity] Unexpected error in /my-orders', { error: err });
    res.status(500).json({ error: 'Failed to load your consultations.' });
  }
});

export default router;
