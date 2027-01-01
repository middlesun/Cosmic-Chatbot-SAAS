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
import {
  DEFAULT_CUSTOM_DUAL_CHART_CREDITS,
  DEFAULT_CUSTOM_SINGLE_CHART_CREDITS,
  getInstantClarityGlobalSettings,
  getPricingConfig,
} from '../services/platformSettings';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
  ensureInstantClaritySeeded,
} from '../services/instantClarityDefaults';
import {
  auditVedicReportCatalogReadiness,
  invalidatePromptReadinessCache,
  recordInstantClarityFunnelEvent,
} from '../services/instantClarityCheckout';
import {
  isWesternReportCatalogConfig,
  normalizeSlug,
  sanitizeFunnelEventPayload,
  type ConsultationAuthorSummary,
} from '../../lib/instantClaritySchema';
import { getAllCompanionsServerCached } from '../services/companionPresets';
import {
  buildCustomerLifecycleView,
  resolveConsultationRef,
} from '../../lib/instantClarityLifecycle';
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

const PUBLIC_PRODUCT_COLUMNS_BASE =
  'id, slug, name, category, topic_id, short_description, price_credits, sort_order, is_active, customer_question, alt_questions_json, is_featured, is_custom_order_template, requires_synastry, about_markdown, deliverables_json, methodology_markdown, artwork_url, intake_schema_json, important_note_markdown, complementary_slugs_json, delivery_copy, estimated_duration_label, ci_config_json';

const PUBLIC_PRODUCT_COLUMNS = `${PUBLIC_PRODUCT_COLUMNS_BASE}, author_companion_id`;

const MY_ORDERS_LIGHT_COLUMNS_P4 =
  'id, consultation_ref, batch_id, report_catalog_id, profile_id, partner_profile_id, status, pdf_status, progress_step, stage_key, recovery_hold, dispatched_at, dispatch_state, lease_expires_at, last_heartbeat_at, last_progress_at, attempt_count, max_attempts, credits_charged, charge_tx_id, charge_reference_id, refunded_at, cancelled_at, cancellation_reason, refund_request_status, queued_at, created_at, completed_at, linked_conversation_id, custom_question_text';

const MY_ORDERS_LIGHT_COLUMNS =
  'id, batch_id, report_catalog_id, profile_id, partner_profile_id, status, pdf_status, progress_step, stage_key, recovery_hold, dispatched_at, lease_expires_at, last_heartbeat_at, last_progress_at, attempt_count, max_attempts, credits_charged, refunded_at, queued_at, created_at, completed_at, linked_conversation_id, custom_question_text';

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

export interface PublicCustomPricingSummary {
  singleChartCredits: number;
  dualChartCredits: number;
}

export interface PublicInstantClarityCatalogPayload {
  topics: PublicCatalogTopic[];
  defaultSelection: {
    topicSlug: string | null;
    productSlug: string | null;
  };
  products: PublicCatalogProduct[];
  creditPacksSummary: PublicCreditPackSummary[];
  customPricing: PublicCustomPricingSummary;
  customTemplateAvailable: boolean;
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
  invalidatePromptReadinessCache();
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

async function fetchPublicPricingSummaries(): Promise<{
  creditPacksSummary: PublicCreditPackSummary[];
  customPricing: PublicCustomPricingSummary;
}> {
  try {
    const pricing = await getPricingConfig();
    const creditPacksSummary = (pricing.credit_packs || [])
      .filter((p) => p && p.is_active !== false && Number(p.credits) > 0)
      .map((p) => ({
        slug: p.slug,
        name: p.name,
        ...(p.subtitle ? { subtitle: p.subtitle } : {}),
        credits: Math.round(Number(p.credits)),
        ...(typeof p.highlight === 'boolean' ? { highlight: p.highlight } : {}),
        prices: p.prices || {},
      }));
    return {
      creditPacksSummary,
      customPricing: {
        singleChartCredits: pricing.custom_single_chart_credits || DEFAULT_CUSTOM_SINGLE_CHART_CREDITS,
        dualChartCredits: pricing.custom_dual_chart_credits || DEFAULT_CUSTOM_DUAL_CHART_CREDITS,
      },
    };
  } catch (err) {
    logger.warn('[instantClarity] Failed reading pricing summaries', { error: err });
    return {
      creditPacksSummary: [],
      customPricing: {
        singleChartCredits: DEFAULT_CUSTOM_SINGLE_CHART_CREDITS,
        dualChartCredits: DEFAULT_CUSTOM_DUAL_CHART_CREDITS,
      },
    };
  }
}

async function fetchPublicCatalogFromDb(): Promise<PublicInstantClarityCatalogPayload> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    const { creditPacksSummary, customPricing } = await fetchPublicPricingSummaries();
    return {
      topics: [],
      defaultSelection: { topicSlug: null, productSlug: null },
      products: [],
      creditPacksSummary,
      customPricing,
      customTemplateAvailable: false,
      fetchedAt: new Date().toISOString(),
    };
  }

  let [{ creditPacksSummary, customPricing }, topicsRes, productsRes] = await Promise.all([
    fetchPublicPricingSummaries(),
    supabaseAdmin
      .from('instant_clarity_topics')
      .select(PUBLIC_TOPIC_COLUMNS)
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabaseAdmin
      .from('report_catalog')
      .select(PUBLIC_PRODUCT_COLUMNS)
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ]);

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
        customPricing,
        customTemplateAvailable: false,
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

  if (productsRes.error && isMissingRelationOrColumnError(productsRes.error)) {
    // Graceful fallback before optional author_companion_id migration is applied
    productsRes = await supabaseAdmin
      .from('report_catalog')
      .select(PUBLIC_PRODUCT_COLUMNS_BASE)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
  }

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
        customPricing,
        customTemplateAvailable: false,
        fetchedAt: new Date().toISOString(),
      };
    }
    throw new Error(productsRes.error.message || 'Failed to load Instant Clarity catalog');
  }

  // Instant Clarity is Vedic-exclusive: filter out Western-only templates server-side
  // before DTO conversion (which strips internal `ci_config_json` completely).
  let rawProducts = ((productsRes.data || []) as unknown as Record<string, unknown>[]).filter(
    (row) => !isWesternReportCatalogConfig(row.ci_config_json)
  );

  // Pre-purchase readiness filter: hide active Vedic packages whose mandatory prompts are
  // definitively missing or empty (leaving DB rows untouched and never exposing config/bodies).
  // Transient lookup errors fail safely so the catalog stays available while checkout still guards.
  if (rawProducts.length > 0) {
    try {
      const globalSettings = await getInstantClarityGlobalSettings();
      const readinessMap = await auditVedicReportCatalogReadiness({
        items: rawProducts.map((row) => ({
          id: String(row.id || ''),
          ci_config_json: row.ci_config_json,
          is_custom_order_template: Boolean(row.is_custom_order_template),
        })),
        globalSettings,
      });
      const unavailableProductIds = new Set<string>();
      for (const row of rawProducts) {
        const id = String(row.id || '');
        const readiness = readinessMap.get(id);
        if (!readiness || readiness.ready) continue;
        const hasDeterministicGap =
          readiness.missingSlugs.length > 0 || readiness.emptySlugs.length > 0;
        if (hasDeterministicGap) {
          unavailableProductIds.add(id);
          logger.warn('[instantClarity] Hiding catalog package with missing/empty required prompt(s)', {
            catalogId: id,
            catalogSlug: typeof row.slug === 'string' ? row.slug : null,
            missingSlugs: readiness.missingSlugs,
            emptySlugs: readiness.emptySlugs,
          });
        } else if (readiness.unavailableSlugs.length > 0) {
          logger.warn('[instantClarity] Prompt readiness lookup transiently unavailable for catalog package', {
            catalogId: id,
            catalogSlug: typeof row.slug === 'string' ? row.slug : null,
            unavailableSlugs: readiness.unavailableSlugs,
          });
        }
      }
      if (unavailableProductIds.size > 0) {
        rawProducts = rawProducts.filter((row) => !unavailableProductIds.has(String(row.id || '')));
      }
    } catch (readinessErr) {
      logger.warn('[instantClarity] Non-fatal prompt readiness audit error while loading public catalog', {
        error: readinessErr instanceof Error ? readinessErr.message : String(readinessErr),
      });
    }
  }

  // Resolve active Guide/Consultant authors only (inactive Guides stay hidden publicly)
  const authorLookupById = new Map<string, ConsultationAuthorSummary>();
  if (rawProducts.some((row) => typeof row.author_companion_id === 'string' && row.author_companion_id.trim())) {
    try {
      const companions = await getAllCompanionsServerCached();
      for (const c of companions) {
        if (!c || !c.id || c.is_active === false) continue;
        authorLookupById.set(c.id, {
          id: c.id,
          slug: c.slug,
          name: c.name,
          avatar_url: c.avatar_url || null,
          primary_expertise: c.primary_expertise || 'Consultant',
          card_subtitle: c.card_subtitle || null,
          monogram_palette: c.monogram_palette || null,
          is_active: true,
        });
      }
    } catch (authorErr) {
      logger.warn('[instantClarity] Non-fatal author resolution error while loading public catalog', {
        error: authorErr instanceof Error ? authorErr.message : String(authorErr),
      });
    }
  }

  const products = rawProducts.map((row) =>
    toPublicInstantClarityProductDTO(row, topicLookupById, authorLookupById)
  );
  const populatedTopicSlugs = new Set(
    products
      .filter((p) => !p.isCustomOrderTemplate && p.topicSlug)
      .map((p) => p.topicSlug as string)
  );
  // Hide empty topics from customer-facing discovery while retaining them in DB & Admin.
  const visibleTopics = topics.filter((t) => populatedTopicSlugs.has(t.slug));

  return {
    topics: visibleTopics,
    defaultSelection: deriveDefaultSelection(visibleTopics, products),
    products,
    creditPacksSummary,
    customPricing,
    customTemplateAvailable: products.some((p) => p.isCustomOrderTemplate),
    fetchedAt: new Date().toISOString(),
  };
}

export async function getPublicInstantClarityCatalog(): Promise<PublicInstantClarityCatalogPayload> {
  const { payload } = await loadInstantClarityCatalogCached(fetchPublicCatalogFromDb, CATALOG_CACHE_TTL_MS);
  return payload;
}

async function buildPreviewCatalog(): Promise<PublicInstantClarityCatalogPayload> {
  const { creditPacksSummary, customPricing } = await fetchPublicPricingSummaries();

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
      default_product_slug: t.default_product_slug,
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

  const products = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.filter(
    (p) => !isWesternReportCatalogConfig((p as { ci_config_json?: unknown }).ci_config_json)
  ).map((p, idx) => {
    const topicSlug = p.topic_slug || '';
    return toPublicInstantClarityProductDTO(
      {
        id: `preview-prod-${p.slug}`,
        slug: p.slug,
        name: p.name,
        category: p.category || topicSlug || 'Instant Clarity',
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

  const populatedTopicSlugs = new Set(
    products
      .filter((p) => !p.isCustomOrderTemplate && p.topicSlug)
      .map((p) => p.topicSlug as string)
  );
  const visibleTopics = topics.filter((t) => populatedTopicSlugs.has(t.slug));

  return {
    topics: visibleTopics,
    defaultSelection: deriveDefaultSelection(visibleTopics, products),
    products,
    creditPacksSummary,
    customPricing,
    customTemplateAvailable: products.some((p) => p.isCustomOrderTemplate),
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
      .select(MY_ORDERS_LIGHT_COLUMNS_P4)
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (ordersRes.error && isMissingRelationOrColumnError(ordersRes.error)) {
      ordersRes = (await supabaseAdmin
        .from('report_orders')
        .select(MY_ORDERS_LIGHT_COLUMNS)
        .eq('user_id', req.appUser.id)
        .order('created_at', { ascending: false })
        .limit(limit)) as unknown as typeof ordersRes;
    }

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

    const nowEvalMs = Date.now();
    const enriched = rawRows.map((r) => {
      const cat = catMap.get(String(r.report_catalog_id || ''));
      const partnerId = typeof r.partner_profile_id === 'string' ? r.partner_profile_id : null;
      const consultationRef = resolveConsultationRef({
        id: String(r.id || ''),
        consultation_ref: typeof r.consultation_ref === 'string' ? r.consultation_ref : null,
      });
      const leaseExpMs =
        typeof r.lease_expires_at === 'string' && r.lease_expires_at
          ? Date.parse(r.lease_expires_at)
          : NaN;
      const hasActiveLease = Number.isFinite(leaseExpMs) && leaseExpMs > nowEvalMs;
      const customerLifecycle = buildCustomerLifecycleView(
        {
          id: String(r.id || ''),
          consultation_ref: consultationRef,
          status: typeof r.status === 'string' ? r.status : 'queued',
          stage_key: typeof r.stage_key === 'string' ? r.stage_key : null,
          progress_step: typeof r.progress_step === 'string' ? r.progress_step : null,
          recovery_hold: r.recovery_hold === true,
          dispatched_at: typeof r.dispatched_at === 'string' ? r.dispatched_at : null,
          dispatch_state: typeof r.dispatch_state === 'string' ? r.dispatch_state : null,
          lease_expires_at: typeof r.lease_expires_at === 'string' ? r.lease_expires_at : null,
          has_active_lease: hasActiveLease,
          last_heartbeat_at: typeof r.last_heartbeat_at === 'string' ? r.last_heartbeat_at : null,
          last_progress_at: typeof r.last_progress_at === 'string' ? r.last_progress_at : null,
          attempt_count: typeof r.attempt_count === 'number' ? r.attempt_count : null,
          max_attempts: typeof r.max_attempts === 'number' ? r.max_attempts : null,
          credits_charged: Number(r.credits_charged || 0),
          charge_tx_id: typeof r.charge_tx_id === 'string' ? r.charge_tx_id : null,
          charge_reference_id:
            typeof r.charge_reference_id === 'string' ? r.charge_reference_id : null,
          refunded_at: typeof r.refunded_at === 'string' ? r.refunded_at : null,
          cancelled_at: typeof r.cancelled_at === 'string' ? r.cancelled_at : null,
          cancellation_reason:
            typeof r.cancellation_reason === 'string' ? r.cancellation_reason : null,
          queued_at: typeof r.queued_at === 'string' ? r.queued_at : null,
          created_at: typeof r.created_at === 'string' ? r.created_at : null,
          completed_at: typeof r.completed_at === 'string' ? r.completed_at : null,
          refund_request_status:
            typeof r.refund_request_status === 'string' ? r.refund_request_status : null,
        },
        nowEvalMs
      );
      return {
        ...r,
        consultation_ref: consultationRef,
        has_active_lease: hasActiveLease,
        is_stale:
          customerLifecycle.phase === 'interrupted_or_stalled' ||
          customerLifecycle.phase === 'awaiting_processing',
        customerLifecycle,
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
