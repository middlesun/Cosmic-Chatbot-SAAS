/**
 * Admin Instant Clarity Studio API Router (Phase 4)
 *
 * Mounted at `/api/admin/instant-clarity` (strictly protected by requireAuth + requireAdmin).
 * Provides zero-deploy control over:
 *  - Topics CRUD + single default enforcement + reorder + safe delete
 *  - Rich consultation product fields (shared validation + mandatory verification lock)
 *  - Read-only Playbook Starter Metadata picker (`canonicalPlaybooks.ts` never mutated!)
 *  - Orders diagnostics, safe Retry, idempotent manual Refund, and Recover Stale
 *  - Privacy-safe Funnel & Unit Economics analytics (`instant_clarity_events` + `report_orders`)
 *
 * Calls `invalidateInstantClarityCatalogCache()` after EVERY topic or product write.
 */

import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { PLAYBOOKS_BY_ID } from '../services/canonicalPlaybooks';
import { getPricingConfig } from '../services/platformSettings';
import { invalidateInstantClarityCatalogCache } from './instantClarity';
import { ensureInstantClaritySeeded } from '../services/instantClarityDefaults';
import {
  enqueueReportOrder,
  recoverStaleReportOrders,
} from '../workers/reportWorker';
import {
  defaultCiConfig,
  enforceMandatoryVerification,
  normalizeSlug,
  scrubLegacyScoringLabels,
  validateDeliverables,
  validateIntakeSchema,
  validateTopicInput,
  type InternalProfileTier,
} from '../../lib/instantClaritySchema';

const router = Router();
router.use(requireAuth, requireAdmin);

const ADMIN_PRODUCT_COLUMNS =
  'id, slug, name, category, topic_id, short_description, long_description, price_credits, sort_order, is_active, model_id, prompt_chain_json, customer_question, alt_questions_json, is_featured, is_custom_order_template, requires_synastry, about_markdown, deliverables_json, methodology_markdown, artwork_url, intake_schema_json, important_note_markdown, complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json, source_playbook_ids_json, delivery_copy, estimated_duration_label, created_at, updated_at';

const ADMIN_PRODUCT_COLUMNS_LEGACY =
  'id, slug, name, category, short_description, long_description, price_credits, sort_order, is_active, model_id, prompt_chain_json';

const ADMIN_ORDER_LIST_COLUMNS =
  'id, user_id, batch_id, report_catalog_id, profile_id, partner_profile_id, astrology_mode, status, pdf_status, progress_step, attempt_count, max_attempts, lease_owner, lease_expires_at, last_heartbeat_at, credits_charged, generation_cost_usd, generation_tokens_json, verification_json, refunded_at, error_message, linked_conversation_id, custom_question_text, custom_scope_accepted_at, created_at, completed_at';

const ADMIN_ORDER_DETAIL_COLUMNS = `${ADMIN_ORDER_LIST_COLUMNS}, step_outputs_json, intake_answers_json`;

function isMissingColOrTableError(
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
 * Shared validator/extractor for Phase 1 `report_catalog` Instant Clarity columns.
 * Reused by `server/routes/admin.ts` (`POST /reports` & `PATCH /reports/:id`) so both
 * endpoints enforce identical validation and mandatory verification locking.
 */
export function extractInstantClarityProductFields(
  body: Record<string, unknown>,
  options: {
    effectiveIsActive: boolean;
    effectivePriceCredits: number;
    existingVerificationConfig?: Record<string, unknown> | null;
  }
): { ok: true; fields: Record<string, unknown> } | { ok: false; error: string } {
  const fields: Record<string, unknown> = {};

  if (body.topic_id !== undefined) {
    fields.topic_id =
      typeof body.topic_id === 'string' && body.topic_id.trim() ? body.topic_id.trim() : null;
  }
  if (body.customer_question !== undefined) {
    const raw = typeof body.customer_question === 'string' ? body.customer_question.trim() : '';
    fields.customer_question = raw ? scrubLegacyScoringLabels(raw).slice(0, 220) : null;
  }
  if (body.alt_questions_json !== undefined) {
    if (!Array.isArray(body.alt_questions_json)) {
      return { ok: false, error: 'alt_questions_json must be an array of strings.' };
    }
    fields.alt_questions_json = Array.from(
      new Set(
        body.alt_questions_json
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .map((q) => scrubLegacyScoringLabels(q.trim()).slice(0, 220))
      )
    );
  }
  if (typeof body.is_featured === 'boolean') fields.is_featured = body.is_featured;
  if (typeof body.is_custom_order_template === 'boolean') {
    fields.is_custom_order_template = body.is_custom_order_template;
  }
  if (typeof body.requires_synastry === 'boolean') fields.requires_synastry = body.requires_synastry;

  if (body.about_markdown !== undefined) {
    fields.about_markdown =
      typeof body.about_markdown === 'string' ? body.about_markdown.trim() : '';
  }
  if (body.deliverables_json !== undefined) {
    const res = validateDeliverables(body.deliverables_json);
    if (!res.ok) return { ok: false, error: res.errors[0] || 'Invalid deliverables_json' };
    fields.deliverables_json = res.value || [];
  }
  if (body.methodology_markdown !== undefined) {
    fields.methodology_markdown =
      typeof body.methodology_markdown === 'string' ? body.methodology_markdown.trim() : '';
  }
  if (body.artwork_url !== undefined) {
    const rawUrl = typeof body.artwork_url === 'string' ? body.artwork_url.trim() : '';
    if (rawUrl && !/^https?:\/\//i.test(rawUrl) && !rawUrl.startsWith('/')) {
      return { ok: false, error: 'artwork_url must be an https://, http://, or relative / path.' };
    }
    fields.artwork_url = rawUrl || null;
  }
  if (body.intake_schema_json !== undefined) {
    const res = validateIntakeSchema(body.intake_schema_json);
    if (!res.ok) return { ok: false, error: res.errors[0] || 'Invalid intake_schema_json' };
    fields.intake_schema_json = res.value || [];
  }
  if (body.important_note_markdown !== undefined) {
    fields.important_note_markdown =
      typeof body.important_note_markdown === 'string' && body.important_note_markdown.trim()
        ? body.important_note_markdown.trim()
        : null;
  }
  if (body.complementary_slugs_json !== undefined) {
    if (!Array.isArray(body.complementary_slugs_json)) {
      return { ok: false, error: 'complementary_slugs_json must be an array.' };
    }
    fields.complementary_slugs_json = Array.from(
      new Set(
        body.complementary_slugs_json
          .map((s) => normalizeSlug(String(s || '')))
          .filter(Boolean)
      )
    );
  }
  if (body.internal_profile_tier !== undefined) {
    const t = String(body.internal_profile_tier || '').trim();
    const allowed: InternalProfileTier[] = ['focused', 'standard', 'deep', 'comprehensive'];
    fields.internal_profile_tier = allowed.includes(t as InternalProfileTier) ? t : 'standard';
  }
  if (body.ci_config_json !== undefined) {
    const raw =
      body.ci_config_json && typeof body.ci_config_json === 'object'
        ? (body.ci_config_json as Record<string, unknown>)
        : {};
    fields.ci_config_json = defaultCiConfig({
      sheetMode: raw.sheetMode === 'micro' || raw.sheetMode === 'full' ? raw.sheetMode : 'domain',
      domain: typeof raw.domain === 'string' && raw.domain.trim() ? raw.domain.trim() : null,
      includeTemporal: raw.includeTemporal !== false,
      pinnedModifiers: Array.isArray(raw.pinnedModifiers)
        ? raw.pinnedModifiers.map(String).map((s) => s.trim()).filter(Boolean)
        : ['aci_general'],
      reportPromptSlugs: Array.isArray(raw.reportPromptSlugs)
        ? raw.reportPromptSlugs.map(String).map((s) => s.trim()).filter(Boolean)
        : [],
      requiredVargas: Array.isArray(raw.requiredVargas)
        ? raw.requiredVargas.map(String).map((s) => s.trim()).filter(Boolean)
        : ['D1', 'D9'],
      requiredHouses: Array.isArray(raw.requiredHouses)
        ? raw.requiredHouses.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1 && n <= 12)
        : [],
      requiredKpCusps: Array.isArray(raw.requiredKpCusps)
        ? raw.requiredKpCusps.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1 && n <= 12)
        : [],
      requiredKarakas: Array.isArray(raw.requiredKarakas)
        ? raw.requiredKarakas.map(String).map((s) => s.trim()).filter(Boolean)
        : [],
      requiresTimingStack: raw.requiresTimingStack !== false,
    });
  }
  if (body.source_playbook_ids_json !== undefined) {
    if (!Array.isArray(body.source_playbook_ids_json)) {
      return { ok: false, error: 'source_playbook_ids_json must be an array.' };
    }
    fields.source_playbook_ids_json = Array.from(
      new Set(body.source_playbook_ids_json.map((s) => String(s || '').trim()).filter(Boolean))
    );
  }
  if (body.delivery_copy !== undefined) {
    fields.delivery_copy =
      typeof body.delivery_copy === 'string' && body.delivery_copy.trim()
        ? body.delivery_copy.trim().slice(0, 240)
        : null;
  }
  if (body.estimated_duration_label !== undefined) {
    fields.estimated_duration_label =
      typeof body.estimated_duration_label === 'string' && body.estimated_duration_label.trim()
        ? body.estimated_duration_label.trim().slice(0, 80)
        : null;
  }

  // Mandatory Verification lock: NEVER allow turning off integrity checks on active paid products!
  const isPaidActive = options.effectiveIsActive && options.effectivePriceCredits > 0;
  const incomingVerif =
    body.verification_config_json && typeof body.verification_config_json === 'object'
      ? (body.verification_config_json as Record<string, unknown>)
      : null;

  if (
    isPaidActive &&
    incomingVerif &&
    (incomingVerif.enabled === false ||
      incomingVerif.autoCorrectEnabled === false ||
      incomingVerif.requireDeliverableCoverage === false)
  ) {
    return {
      ok: false,
      error:
        'Mandatory factual verification and AutoCorrect cannot be disabled on active paid consultations.',
    };
  }

  if (incomingVerif || options.existingVerificationConfig === undefined) {
    fields.verification_config_json = enforceMandatoryVerification(
      options.effectiveIsActive,
      options.effectivePriceCredits,
      (incomingVerif || options.existingVerificationConfig || undefined) as Parameters<
        typeof enforceMandatoryVerification
      >[2]
    );
  } else if (isPaidActive) {
    fields.verification_config_json = enforceMandatoryVerification(
      true,
      options.effectivePriceCredits,
      options.existingVerificationConfig as Parameters<typeof enforceMandatoryVerification>[2]
    );
  }

  return { ok: true, fields };
}

function normalizePromptChain(raw: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(raw)) return [];
  return raw.map((stepRaw, idx) => {
    const step = (stepRaw && typeof stepRaw === 'object' ? stepRaw : {}) as Record<string, unknown>;
    const promptSlugs = Array.isArray(step.promptSlugs)
      ? step.promptSlugs.map(String).map((s) => s.trim()).filter(Boolean)
      : [];
    const recipeSlug = typeof step.recipeSlug === 'string' && step.recipeSlug.trim() ? step.recipeSlug.trim() : null;
    const modelId = typeof step.modelId === 'string' && step.modelId.trim() ? step.modelId.trim() : null;
    return {
      stepNumber: idx + 1,
      title: String(step.title || `Pass ${idx + 1}`).trim(),
      instruction: String(step.instruction || '').trim(),
      ...(promptSlugs.length > 0 ? { promptSlugs } : {}),
      ...(recipeSlug ? { recipeSlug } : {}),
      ...(modelId ? { modelId } : {}),
    };
  });
}

// ─── a) Topics CRUD + Reorder ─────────────────────────────────────────────────

router.get('/topics', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  await ensureInstantClaritySeeded();

  const [topicsRes, catalogRes] = await Promise.all([
    supabaseAdmin
      .from('instant_clarity_topics')
      .select('id, slug, name, short_description, color_token, accent_hex, tint_bg_hex, sort_order, is_active, is_default, default_product_slug, max_visible_questions, created_at, updated_at')
      .order('sort_order', { ascending: true }),
    supabaseAdmin
      .from('report_catalog')
      .select('id, topic_id, is_active'),
  ]);

  if (topicsRes.error) {
    res.status(isMissingColOrTableError(topicsRes.error) ? 503 : 500).json({
      error: topicsRes.error.message || 'Failed to load topics',
    });
    return;
  }

  const countsByTopic = new Map<string, { total: number; active: number }>();
  if (!catalogRes.error && Array.isArray(catalogRes.data)) {
    for (const row of catalogRes.data as Array<{ topic_id?: string | null; is_active?: boolean }>) {
      if (!row.topic_id) continue;
      const cur = countsByTopic.get(row.topic_id) || { total: 0, active: 0 };
      cur.total += 1;
      if (row.is_active) cur.active += 1;
      countsByTopic.set(row.topic_id, cur);
    }
  }

  const topics = (topicsRes.data || []).map((t) => ({
    ...t,
    product_count: countsByTopic.get(String(t.id))?.total || 0,
    active_product_count: countsByTopic.get(String(t.id))?.active || 0,
  }));

  res.json({ topics });
});

router.post('/topics', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const validated = validateTopicInput(req.body || {});
  if (!validated.ok || !validated.value) {
    res.status(400).json({ error: validated.errors[0] || 'Invalid topic fields' });
    return;
  }
  const v = validated.value;

  if (v.is_default) {
    await supabaseAdmin
      .from('instant_clarity_topics')
      .update({ is_default: false, updated_at: new Date().toISOString() })
      .eq('is_default', true);
  }

  const { data, error } = await supabaseAdmin
    .from('instant_clarity_topics')
    .insert({
      slug: v.slug,
      name: v.name,
      short_description: v.short_description ?? null,
      color_token: v.color_token,
      accent_hex: v.accent_hex ?? null,
      tint_bg_hex: v.tint_bg_hex ?? null,
      sort_order: v.sort_order,
      is_active: v.is_active,
      is_default: v.is_default,
      default_product_slug: v.default_product_slug ?? null,
      max_visible_questions: v.max_visible_questions,
    })
    .select('*')
    .single();

  if (error || !data) {
    res.status(400).json({ error: error?.message || 'Failed to create topic' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.status(201).json({ topic: data });
});

router.patch('/topics/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data: existing, error: fetchErr } = await supabaseAdmin
    .from('instant_clarity_topics')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (fetchErr || !existing) {
    res.status(404).json({ error: 'Topic not found.' });
    return;
  }

  const mergedInput = {
    ...existing,
    ...(req.body && typeof req.body === 'object' ? req.body : {}),
    slug: typeof req.body?.slug === 'string' && req.body.slug.trim() ? req.body.slug : existing.slug,
  };
  const validated = validateTopicInput(mergedInput);
  if (!validated.ok || !validated.value) {
    res.status(400).json({ error: validated.errors[0] || 'Invalid topic update' });
    return;
  }
  const v = validated.value;

  // Enforce single is_default=true topic cleanly
  if (v.is_default && !existing.is_default) {
    await supabaseAdmin
      .from('instant_clarity_topics')
      .update({ is_default: false, updated_at: new Date().toISOString() })
      .eq('is_default', true)
      .neq('id', req.params.id);
  }

  const { data, error } = await supabaseAdmin
    .from('instant_clarity_topics')
    .update({
      slug: v.slug,
      name: v.name,
      short_description: v.short_description ?? null,
      color_token: v.color_token,
      accent_hex: v.accent_hex ?? null,
      tint_bg_hex: v.tint_bg_hex ?? null,
      sort_order: v.sort_order,
      is_active: v.is_active,
      is_default: v.is_default,
      default_product_slug: v.default_product_slug ?? null,
      max_visible_questions: v.max_visible_questions,
      updated_at: new Date().toISOString(),
    })
    .eq('id', req.params.id)
    .select('*')
    .single();

  if (error || !data) {
    res.status(400).json({ error: error?.message || 'Failed to update topic' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.json({ topic: data });
});

router.post('/topics/reorder', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const items: Array<{ id: string; sort_order: number }> = Array.isArray(req.body?.items)
    ? req.body.items
        .filter((x: unknown) => Boolean(x && typeof x === 'object'))
        .map((x: Record<string, unknown>) => ({
          id: String(x.id || '').trim(),
          sort_order: Number.isFinite(Number(x.sort_order)) ? Math.round(Number(x.sort_order)) : 0,
        }))
        .filter((x) => x.id)
    : Array.isArray(req.body?.orderedIds)
    ? req.body.orderedIds
        .map((id: unknown, idx: number) => ({
          id: String(id || '').trim(),
          sort_order: idx + 1,
        }))
        .filter((x) => x.id)
    : [];

  if (items.length === 0) {
    res.status(400).json({ error: 'No topic order items provided.' });
    return;
  }

  const nowIso = new Date().toISOString();
  await Promise.all(
    items.map((item) =>
      supabaseAdmin
        .from('instant_clarity_topics')
        .update({ sort_order: item.sort_order, updated_at: nowIso })
        .eq('id', item.id)
    )
  );

  invalidateInstantClarityCatalogCache();
  res.json({ ok: true, updated: items.length });
});

router.delete('/topics/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const forceUnassign = req.query.forceUnassign === 'true' || req.body?.forceUnassign === true;

  const { count: activeCount } = await supabaseAdmin
    .from('report_catalog')
    .select('id', { count: 'exact', head: true })
    .eq('topic_id', req.params.id)
    .eq('is_active', true);

  if ((activeCount ?? 0) > 0 && !forceUnassign) {
    res.status(409).json({
      code: 'TOPIC_HAS_ACTIVE_PRODUCTS',
      activeProductCount: activeCount,
      error: `This topic still has ${activeCount} active consultation(s). Reassign them or confirm safe unassignment before deleting.`,
    });
    return;
  }

  if ((activeCount ?? 0) > 0 && forceUnassign) {
    await supabaseAdmin
      .from('report_catalog')
      .update({ topic_id: null, updated_at: new Date().toISOString() })
      .eq('topic_id', req.params.id);
  }

  const { error } = await supabaseAdmin
    .from('instant_clarity_topics')
    .delete()
    .eq('id', req.params.id);

  if (error) {
    res.status(500).json({ error: error.message || 'Failed to delete topic' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.json({ deleted: true, unassignedProducts: forceUnassign ? activeCount ?? 0 : 0 });
});

// ─── b) Rich Consultation Product Endpoints ──────────────────────────────────

router.get('/products', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [prodRes, pricing] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select(ADMIN_PRODUCT_COLUMNS)
      .order('sort_order', { ascending: true }),
    getPricingConfig(),
  ]);

  let rows = prodRes.data as unknown[] | null;
  if (prodRes.error && isMissingColOrTableError(prodRes.error)) {
    const legacyRes = await supabaseAdmin
      .from('report_catalog')
      .select(ADMIN_PRODUCT_COLUMNS_LEGACY)
      .order('sort_order', { ascending: true });
    rows = legacyRes.data as unknown[] | null;
  } else if (prodRes.error) {
    res.status(500).json({ error: prodRes.error.message || 'Failed to load products' });
    return;
  }

  const creditPacks = (pricing.credit_packs || [])
    .filter((p) => p && p.is_active !== false && Number(p.credits) > 0)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      credits: p.credits,
      is_active: p.is_active !== false,
      prices: p.prices || {},
    }));

  res.json({ products: rows || [], creditPacks });
});

router.post('/products', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const name = String(body.name || '').trim();
  const category = String(body.category || 'Instant Clarity').trim();
  const shortDesc = String(body.short_description || body.customer_question || '').trim();
  if (!name || !shortDesc) {
    res.status(400).json({ error: 'Product name and summary/customer question are required.' });
    return;
  }

  const slug = normalizeSlug(String(body.slug || name));
  if (!slug) {
    res.status(400).json({ error: 'A valid URL slug is required.' });
    return;
  }

  const priceCredits = Number.isFinite(Number(body.price_credits))
    ? Math.max(0, Math.round(Number(body.price_credits)))
    : 2500;
  const isActive = body.is_active !== false;

  const icRes = extractInstantClarityProductFields(body, {
    effectiveIsActive: isActive,
    effectivePriceCredits: priceCredits,
  });
  if (icRes.ok === false) {
    res.status(400).json({ error: icRes.error });
    return;
  }

  const payload: Record<string, unknown> = {
    slug,
    name,
    category,
    short_description: shortDesc,
    long_description:
      typeof body.long_description === 'string' && body.long_description.trim()
        ? body.long_description.trim()
        : null,
    price_credits: priceCredits,
    sort_order: Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 99,
    is_active: isActive,
    model_id: typeof body.model_id === 'string' && body.model_id.trim() ? body.model_id.trim() : null,
    prompt_chain_json: normalizePromptChain(body.prompt_chain_json),
    ...icRes.fields,
  };

  const { data, error } = await supabaseAdmin
    .from('report_catalog')
    .insert(payload)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();

  if (error || !data) {
    res.status(400).json({ error: error?.message || 'Failed to create consultation product' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.status(201).json({ product: data, report: data });
});

router.patch('/products/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data: existing } = await supabaseAdmin
    .from('report_catalog')
    .select('id, is_active, price_credits, verification_config_json')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!existing) {
    res.status(404).json({ error: 'Consultation product not found.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const effectiveIsActive =
    typeof body.is_active === 'boolean' ? body.is_active : Boolean(existing.is_active);
  const effectivePriceCredits =
    body.price_credits !== undefined && Number.isFinite(Number(body.price_credits))
      ? Math.max(0, Math.round(Number(body.price_credits)))
      : Number(existing.price_credits || 0);

  const icRes = extractInstantClarityProductFields(body, {
    effectiveIsActive,
    effectivePriceCredits,
    existingVerificationConfig:
      (existing.verification_config_json as Record<string, unknown> | null) ?? null,
  });
  if (icRes.ok === false) {
    res.status(400).json({ error: icRes.error });
    return;
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    ...icRes.fields,
  };
  if (typeof body.name === 'string' && body.name.trim()) updates.name = body.name.trim();
  if (typeof body.category === 'string' && body.category.trim()) updates.category = body.category.trim();
  if (typeof body.short_description === 'string') updates.short_description = body.short_description.trim();
  if (body.long_description !== undefined) {
    updates.long_description =
      typeof body.long_description === 'string' && body.long_description.trim()
        ? body.long_description.trim()
        : null;
  }
  if (body.price_credits !== undefined && Number.isFinite(Number(body.price_credits))) {
    updates.price_credits = effectivePriceCredits;
  }
  if (body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))) {
    updates.sort_order = Math.round(Number(body.sort_order));
  }
  if (typeof body.is_active === 'boolean') updates.is_active = body.is_active;
  if (body.model_id !== undefined) {
    updates.model_id =
      typeof body.model_id === 'string' && body.model_id.trim() ? body.model_id.trim() : null;
  }
  if (Array.isArray(body.prompt_chain_json)) {
    updates.prompt_chain_json = normalizePromptChain(body.prompt_chain_json);
  }

  const { data, error } = await supabaseAdmin
    .from('report_catalog')
    .update(updates)
    .eq('id', req.params.id)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();

  if (error || !data) {
    res.status(400).json({ error: error?.message || 'Failed to update consultation product' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.json({ product: data, report: data });
});

router.delete('/products/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { error } = await supabaseAdmin.from('report_catalog').delete().eq('id', req.params.id);
  if (error) {
    res.status(500).json({ error: error.message || 'Failed to delete product' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.json({ deleted: true });
});

// ─── c) Read-only Playbook Starter Metadata Picker ───────────────────────────

router.get('/playbooks', async (_req: AuthenticatedRequest, res) => {
  const playbooks = Object.values(PLAYBOOKS_BY_ID).map((pb) => ({
    id: pb.id,
    domain: pb.domain,
    title: scrubLegacyScoringLabels(pb.title),
    shortLabel: scrubLegacyScoringLabels(pb.shortLabel),
    clarifyIfMissing: [...(pb.clarifyIfMissing || [])],
    nextHops: [...(pb.nextHops || [])],
    requiredVargas: [...(pb.requiredVargas || [])],
    requiredHouses: [...(pb.requiredHouses || [])],
    requiredKpCusps: [...(pb.requiredKpCusps || [])],
    requiredKarakas: [...(pb.requiredKarakas || [])],
    requiresTimingStack: Boolean(pb.requiresTimingStack),
    requiresSynastry: Boolean(pb.requiresSynastry),
  }));

  res.json({ playbooks, readOnly: true });
});

// ─── d) Orders, Verification, Cost & Recovery Console ────────────────────────

router.get('/orders', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const pdfStatusFilter = typeof req.query.pdf_status === 'string' ? req.query.pdf_status.trim() : '';
  const batchIdFilter = typeof req.query.batch_id === 'string' ? req.query.batch_id.trim() : '';
  const limitRaw = Number(req.query.limit ?? 80);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(200, Math.round(limitRaw))) : 80;

  let query = supabaseAdmin
    .from('report_orders')
    .select(ADMIN_ORDER_LIST_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (statusFilter && ['queued', 'processing', 'completed', 'failed'].includes(statusFilter)) {
    query = query.eq('status', statusFilter);
  }
  if (pdfStatusFilter && ['pending', 'generating', 'ready', 'failed'].includes(pdfStatusFilter)) {
    query = query.eq('pdf_status', pdfStatusFilter);
  }
  if (batchIdFilter) {
    query = query.eq('batch_id', batchIdFilter);
  }

  const { data: orderRows, error } = await query;
  if (error) {
    res.status(isMissingColOrTableError(error) ? 503 : 500).json({
      error: error.message || 'Failed to load orders',
    });
    return;
  }

  const rows = (orderRows || []) as Array<Record<string, unknown>>;
  const catalogIds = Array.from(new Set(rows.map((r) => String(r.report_catalog_id || '')).filter(Boolean)));
  const profileIds = Array.from(
    new Set(
      rows
        .flatMap((r) => [r.profile_id, r.partner_profile_id])
        .map((x) => (typeof x === 'string' ? x : ''))
        .filter(Boolean)
    )
  );

  const [catalogRes, profilesRes] = await Promise.all([
    catalogIds.length > 0
      ? supabaseAdmin.from('report_catalog').select('id, name, slug').in('id', catalogIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string; slug: string }> }),
    profileIds.length > 0
      ? supabaseAdmin.from('profiles').select('id, name').in('id', profileIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
  ]);

  const catalogMap = new Map<string, { name: string; slug: string }>();
  for (const c of (catalogRes.data || []) as Array<{ id: string; name: string; slug: string }>) {
    catalogMap.set(c.id, { name: c.name, slug: c.slug });
  }
  const profileMap = new Map<string, string>();
  for (const p of (profilesRes.data || []) as Array<{ id: string; name: string }>) {
    profileMap.set(p.id, p.name);
  }

  const orders = rows.map((r) => {
    const verif =
      r.verification_json && typeof r.verification_json === 'object'
        ? (r.verification_json as Record<string, unknown>)
        : null;
    const cat = catalogMap.get(String(r.report_catalog_id || ''));
    return {
      id: r.id,
      user_id: r.user_id,
      batch_id: r.batch_id ?? null,
      report_catalog_id: r.report_catalog_id,
      product_name: cat?.name || 'Consultation',
      product_slug: cat?.slug || null,
      profile_id: r.profile_id,
      profile_name: profileMap.get(String(r.profile_id || '')) || 'Profile',
      partner_profile_id: r.partner_profile_id ?? null,
      partner_profile_name: r.partner_profile_id
        ? profileMap.get(String(r.partner_profile_id)) || 'Partner'
        : null,
      astrology_mode: r.astrology_mode ?? 'vedic',
      status: r.status,
      pdf_status: r.pdf_status ?? 'pending',
      progress_step: r.progress_step ?? null,
      attempt_count: Number(r.attempt_count || 0),
      max_attempts: Number(r.max_attempts || 3),
      lease_expires_at: r.lease_expires_at ?? null,
      credits_charged: Number(r.credits_charged || 0),
      generation_cost_usd: r.generation_cost_usd !== null && r.generation_cost_usd !== undefined
        ? Number(r.generation_cost_usd)
        : null,
      generation_tokens_json: r.generation_tokens_json ?? null,
      verification_summary: verif
        ? {
            passed: verif.passed === true,
            autoCorrected: verif.autoCorrected === true,
            defectsCount: Array.isArray(verif.defectsFound) ? verif.defectsFound.length : 0,
            remainingDefectsCount: Array.isArray(verif.remainingDefects)
              ? verif.remainingDefects.length
              : 0,
          }
        : null,
      refunded_at: r.refunded_at ?? null,
      error_message: r.error_message ?? null,
      linked_conversation_id: r.linked_conversation_id ?? null,
      created_at: r.created_at,
      completed_at: r.completed_at ?? null,
    };
  });

  res.json({ orders });
});

router.get('/orders/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('report_orders')
    .select(ADMIN_ORDER_DETAIL_COLUMNS)
    .eq('id', req.params.id)
    .maybeSingle();

  if (error || !data) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const row = data as unknown as Record<string, unknown>;
  const rawSteps = Array.isArray(row.step_outputs_json) ? row.step_outputs_json : [];
  const stepMetadata = rawSteps.map((s, idx) => {
    const step = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
    const content = typeof step.content === 'string' ? step.content : '';
    return {
      stepNumber: Number(step.stepNumber || idx + 1),
      title: String(step.title || `Pass ${idx + 1}`),
      charLength: content.length,
      completedAt: typeof step.completedAt === 'string' ? step.completedAt : null,
    };
  });

  res.json({
    order: {
      id: row.id,
      user_id: row.user_id,
      batch_id: row.batch_id ?? null,
      report_catalog_id: row.report_catalog_id,
      profile_id: row.profile_id,
      partner_profile_id: row.partner_profile_id ?? null,
      astrology_mode: row.astrology_mode ?? 'vedic',
      status: row.status,
      pdf_status: row.pdf_status ?? 'pending',
      progress_step: row.progress_step ?? null,
      attempt_count: Number(row.attempt_count || 0),
      max_attempts: Number(row.max_attempts || 3),
      lease_owner: row.lease_owner ?? null,
      lease_expires_at: row.lease_expires_at ?? null,
      last_heartbeat_at: row.last_heartbeat_at ?? null,
      credits_charged: Number(row.credits_charged || 0),
      generation_cost_usd:
        row.generation_cost_usd !== null && row.generation_cost_usd !== undefined
          ? Number(row.generation_cost_usd)
          : null,
      generation_tokens_json: row.generation_tokens_json ?? null,
      verification_json: row.verification_json ?? null,
      refunded_at: row.refunded_at ?? null,
      error_message: row.error_message ?? null,
      linked_conversation_id: row.linked_conversation_id ?? null,
      custom_question_text: row.custom_question_text ?? null,
      custom_scope_accepted_at: row.custom_scope_accepted_at ?? null,
      step_metadata: stepMetadata,
      created_at: row.created_at,
      completed_at: row.completed_at ?? null,
    },
  });
});

router.post('/orders/:id/retry', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const override = req.body?.override === true;
  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, status, refunded_at, astrology_mode, max_attempts')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  if ((order.status === 'completed' || order.refunded_at) && !override) {
    res.status(409).json({
      code: 'RETRY_BLOCKED',
      error: order.refunded_at
        ? 'Order was already refunded. Pass explicit override to re-run.'
        : 'Order is already completed. Pass explicit override to re-run.',
    });
    return;
  }

  const { error: updErr } = await supabaseAdmin
    .from('report_orders')
    .update({
      status: 'queued',
      lease_owner: null,
      lease_expires_at: null,
      attempt_count: 0,
      error_message: null,
      progress_step: 'Queued for manual admin retry',
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id);

  if (updErr) {
    res.status(500).json({ error: updErr.message || 'Failed to queue retry' });
    return;
  }

  const appOrigin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const mode = order.astrology_mode === 'western' ? 'western' : 'vedic';
  enqueueReportOrder(String(order.id), appOrigin, mode);

  res.json({ ok: true, orderId: order.id, status: 'queued' });
});

router.post('/orders/:id/refund', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const reason =
    typeof req.body?.reason === 'string' && req.body.reason.trim()
      ? req.body.reason.trim().slice(0, 240)
      : 'Manual administrator refund';

  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, user_id, credits_charged, status, progress_step, error_message, refunded_at')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  if (order.refunded_at) {
    res.status(409).json({
      code: 'ALREADY_REFUNDED',
      error: 'Credits have already been refunded for this order.',
      refundedAt: order.refunded_at,
    });
    return;
  }

  // Atomic idempotent guard: ONLY refund if refunded_at IS NULL
  const nowIso = new Date().toISOString();
  const { data: claimed } = await supabaseAdmin
    .from('report_orders')
    .update({
      status: 'failed',
      progress_step: 'Refunded by administrator',
      error_message: reason,
      refunded_at: nowIso,
      lease_owner: null,
      lease_expires_at: null,
    })
    .eq('id', order.id)
    .is('refunded_at', null)
    .select('id')
    .maybeSingle();

  if (!claimed?.id) {
    res.status(409).json({
      code: 'ALREADY_REFUNDED',
      error: 'Credits were already refunded concurrently for this order.',
    });
    return;
  }

  const amount = Math.max(0, Math.round(Number(order.credits_charged || 0)));
  if (amount > 0) {
    const { error: rpcErr } = await supabaseAdmin.rpc('grant_user_credits', {
      p_user_id: order.user_id,
      p_amount: amount,
      p_tx_type: 'refund',
      p_reference_id: order.id,
      p_description: `Admin refund: ${reason}`,
    });
    if (rpcErr) {
      // Roll back the refund claim so the administrator can safely retry
      await supabaseAdmin
        .from('report_orders')
        .update({
          status: order.status,
          progress_step: order.progress_step,
          error_message: order.error_message,
          refunded_at: null,
        })
        .eq('id', order.id)
        .eq('refunded_at', nowIso);

      logger.error('[adminInstantClarity] Refund RPC failed; rolled back refunded_at', {
        orderId: order.id,
        error: rpcErr.message,
      });
      res.status(500).json({ error: 'Refund credit grant failed — no refund was recorded. Please retry.' });
      return;
    }
  }

  res.json({ ok: true, orderId: order.id, creditsRefunded: amount, refundedAt: nowIso });
});

router.post('/orders/recover-stale', async (req: AuthenticatedRequest, res) => {
  try {
    const limit = Number.isFinite(Number(req.body?.limit))
      ? Math.max(1, Math.min(100, Math.round(Number(req.body.limit))))
      : 25;
    const autoEnqueue = req.body?.autoEnqueue !== false;
    const result = await recoverStaleReportOrders({ limit, autoEnqueue });
    res.json({ ok: true, ...result });
  } catch (err) {
    logger.error('[adminInstantClarity] Recover stale failed', { error: err });
    res.status(500).json({ error: 'Failed to recover stale report orders' });
  }
});

// ─── e) Privacy-Safe Funnel & Cost Analytics Summary ─────────────────────────

router.get('/analytics', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const daysRaw = Number(req.query.days ?? 30);
  const days = Number.isFinite(daysRaw) ? Math.max(1, Math.min(365, Math.round(daysRaw))) : 30;
  const sinceIso = new Date(Date.now() - days * 86_400_000).toISOString();

  const [eventsRes, ordersRes, catalogRes] = await Promise.all([
    supabaseAdmin
      .from('instant_clarity_events')
      .select('event_name, topic_slug, product_slug, step_name, intent_tag, created_at')
      .gte('created_at', sinceIso)
      .limit(10000),
    supabaseAdmin
      .from('report_orders')
      .select('id, report_catalog_id, status, credits_charged, generation_cost_usd, refunded_at, linked_conversation_id, created_at')
      .gte('created_at', sinceIso)
      .limit(5000),
    supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name'),
  ]);

  const events = (!eventsRes.error && Array.isArray(eventsRes.data) ? eventsRes.data : []) as Array<{
    event_name: string;
    topic_slug?: string | null;
    product_slug?: string | null;
    step_name?: string | null;
    intent_tag?: string | null;
  }>;
  const orders = (!ordersRes.error && Array.isArray(ordersRes.data) ? ordersRes.data : []) as Array<{
    id: string;
    report_catalog_id: string;
    status: string;
    credits_charged?: number | null;
    generation_cost_usd?: number | null;
    refunded_at?: string | null;
    linked_conversation_id?: string | null;
  }>;

  const catalogById = new Map<string, { slug: string; name: string }>();
  for (const c of (catalogRes.data || []) as Array<{ id: string; slug: string; name: string }>) {
    catalogById.set(c.id, { slug: c.slug, name: c.name });
  }

  const funnelCounts: Record<string, number> = {
    topic_clicked: 0,
    question_previewed: 0,
    sales_expanded: 0,
    custom_search_intent: 0,
    personalise_started: 0,
    abandoned_step: 0,
    purchased: 0,
    followup_chat_started: 0,
  };

  const abandonmentByStep = new Map<string, number>();
  const intentTagCounts = new Map<string, number>();
  const topicClicks = new Map<string, number>();
  const productStatsMap = new Map<
    string,
    {
      slug: string;
      name: string;
      previews: number;
      salesExpanded: number;
      personaliseStarts: number;
      purchases: number;
      creditsEarned: number;
      generationCostUsd: number;
      followupChats: number;
      refundedCount: number;
    }
  >();

  const ensureProdStat = (slug: string, name?: string) => {
    const key = slug || 'unknown';
    let entry = productStatsMap.get(key);
    if (!entry) {
      entry = {
        slug: key,
        name: name || key,
        previews: 0,
        salesExpanded: 0,
        personaliseStarts: 0,
        purchases: 0,
        creditsEarned: 0,
        generationCostUsd: 0,
        followupChats: 0,
        refundedCount: 0,
      };
      productStatsMap.set(key, entry);
    }
    return entry;
  };

  for (const c of catalogById.values()) {
    ensureProdStat(c.slug, c.name);
  }

  for (const ev of events) {
    if (ev.event_name in funnelCounts) {
      funnelCounts[ev.event_name] += 1;
    }
    if (ev.event_name === 'topic_clicked' && ev.topic_slug) {
      topicClicks.set(ev.topic_slug, (topicClicks.get(ev.topic_slug) || 0) + 1);
    }
    if (ev.event_name === 'abandoned_step') {
      const step = ev.step_name || 'unspecified';
      abandonmentByStep.set(step, (abandonmentByStep.get(step) || 0) + 1);
    }
    if (ev.event_name === 'custom_search_intent' && ev.intent_tag) {
      intentTagCounts.set(ev.intent_tag, (intentTagCounts.get(ev.intent_tag) || 0) + 1);
    }
    if (ev.product_slug) {
      const st = ensureProdStat(ev.product_slug);
      if (ev.event_name === 'question_previewed') st.previews += 1;
      else if (ev.event_name === 'sales_expanded') st.salesExpanded += 1;
      else if (ev.event_name === 'personalise_started') st.personaliseStarts += 1;
      else if (ev.event_name === 'followup_chat_started') st.followupChats += 1;
    }
  }

  let totalCreditsEarned = 0;
  let totalGenerationCostUsd = 0;
  let completedOrders = 0;
  let ordersWithFollowupChat = 0;

  for (const o of orders) {
    const cat = catalogById.get(o.report_catalog_id);
    const st = ensureProdStat(cat?.slug || o.report_catalog_id, cat?.name || 'Consultation');
    const credits = Number(o.credits_charged || 0);
    const cost = Number(o.generation_cost_usd || 0);

    if (o.refunded_at) {
      st.refundedCount += 1;
    } else if (o.status === 'completed' || o.status === 'processing' || o.status === 'queued') {
      st.purchases += 1;
      st.creditsEarned += credits;
      totalCreditsEarned += credits;
    }

    if (Number.isFinite(cost) && cost > 0) {
      st.generationCostUsd = Number((st.generationCostUsd + cost).toFixed(6));
      totalGenerationCostUsd = Number((totalGenerationCostUsd + cost).toFixed(6));
    }

    if (o.status === 'completed') {
      completedOrders += 1;
      if (o.linked_conversation_id) ordersWithFollowupChat += 1;
    }
  }

  const productMetrics = Array.from(productStatsMap.values())
    .filter((p) => p.previews > 0 || p.salesExpanded > 0 || p.purchases > 0 || p.generationCostUsd > 0)
    .map((p) => ({
      ...p,
      previewToPurchaseRate:
        p.previews > 0 ? Number(((p.purchases / p.previews) * 100).toFixed(1)) : null,
    }))
    .sort((a, b) => b.purchases - a.purchases || b.previews - a.previews);

  const topIntentTags = Array.from(intentTagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 25);

  const topTopics = Array.from(topicClicks.entries())
    .map(([slug, clicks]) => ({ slug, clicks }))
    .sort((a, b) => b.clicks - a.clicks);

  const abandonmentBreakdown = Array.from(abandonmentByStep.entries())
    .map(([step, count]) => ({ step, count }))
    .sort((a, b) => b.count - a.count);

  const followupChatConversionRate =
    completedOrders > 0
      ? Number(((Math.max(funnelCounts.followup_chat_started, ordersWithFollowupChat) / completedOrders) * 100).toFixed(1))
      : null;

  res.json({
    windowDays: days,
    sinceIso,
    funnelCounts,
    totals: {
      ordersCount: orders.length,
      completedOrders,
      totalCreditsEarned,
      totalGenerationCostUsd,
      followupChatConversionRate,
    },
    abandonmentBreakdown,
    topIntentTags,
    topTopics,
    productMetrics,
  });
});

export default router;
