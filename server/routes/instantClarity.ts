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
import { ensureInstantClaritySeeded } from '../services/instantClarityDefaults';
import { recordInstantClarityFunnelEvent } from '../services/instantClarityCheckout';
import {
  normalizeSlug,
  sanitizeFunnelEventPayload,
} from '../../lib/instantClaritySchema';
import {
  DEFAULT_CUSTOM_POLICY_NOTE,
  extractSanitizedIntentTag,
  matchCommercialProducts,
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
    const catalog = await getPublicInstantClarityCatalog();
    const matchResult = matchCommercialProducts({
      query: rawQuery,
      products: catalog.products,
      maxResults: 3,
    });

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

    res.setHeader('Cache-Control', 'no-store');
    res.json({ orders: ordersRes.data || [] });
  } catch (err) {
    logger.error('[instantClarity] Unexpected error in /my-orders', { error: err });
    res.status(500).json({ error: 'Failed to load your consultations.' });
  }
});

export default router;
