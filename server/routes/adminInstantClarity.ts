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
import { getOperationalSecretValues, logger } from '../lib/logger';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { PLAYBOOKS_BY_ID } from '../services/canonicalPlaybooks';
import {
  getInstantClarityGlobalSettings,
  getPricingConfig,
  saveInstantClarityGlobalSettings,
} from '../services/platformSettings';
import { invalidateInstantClarityCatalogCache } from './instantClarity';
import { ensureInstantClaritySeeded } from '../services/instantClarityDefaults';
import {
  computeUtf8ByteSize,
  deriveOrderLifecycleState,
  enqueueReportOrderAsync,
  recoverStaleReportOrders,
} from '../workers/reportWorker';
import { resolveConsultationRef } from '../../lib/instantClarityLifecycle';
import { buildProfilePiiContextFromRecord } from '../services/consultationInspector';
import {
  auditVedicReportCatalogReadiness,
  buildOrderProfileSnapshot,
  checkVedicReportPromptReadiness,
  PROMPT_READINESS_DISCLAIMER,
  validateIntakeAnswers,
  type CheckoutProfileRow,
  type VedicPromptReadinessResult,
} from '../services/instantClarityCheckout';
import {
  buildReportOrderDiagnosticSummary,
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  enforceMandatoryVerification,
  isCompanionCompatibleWithTradition,
  isWesternReportCatalogConfig,
  normalizeSlug,
  sanitizeConsultationCiConfig,
  sanitizeReportOrderTracePrivacySafe,
  scrubLegacyScoringLabels,
  scrubReportOrderTraceSecrets,
  UUID_PATTERN,
  validateDeliverables,
  validateIntakeSchema,
  validateTopicInput,
  type InstantClarityGlobalSettings,
  type InternalProfileTier,
  type ReportLedgerMatchConfidence,
  type ReportOrderCheckpointInventory,
  type ReportOrderIntegritySummary,
  type ReportOrderLedgerTransaction,
  type ReportOrderReconciliationSummary,
  type ReportOrderTrace,
  type ReportOrderTracePiiContext,
} from '../../lib/instantClaritySchema';
import { getAllCompanionsServerCached, getCompanionById, getCompanionBySlug } from '../services/companionPresets';

const router = Router();
router.use(requireAuth, requireAdmin);

const ADMIN_PRODUCT_COLUMNS_BASE =
  'id, slug, name, category, topic_id, short_description, long_description, price_credits, sort_order, is_active, model_id, prompt_chain_json, customer_question, alt_questions_json, is_featured, is_custom_order_template, requires_synastry, about_markdown, deliverables_json, methodology_markdown, artwork_url, intake_schema_json, important_note_markdown, complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json, source_playbook_ids_json, delivery_copy, estimated_duration_label, created_at, updated_at';

const ADMIN_PRODUCT_COLUMNS = `${ADMIN_PRODUCT_COLUMNS_BASE}, author_companion_id`;

const ADMIN_PRODUCT_COLUMNS_LEGACY =
  'id, slug, name, category, short_description, long_description, price_credits, sort_order, is_active, model_id, prompt_chain_json';

const ADMIN_ORDER_LIST_COLUMNS_BASE =
  'id, user_id, batch_id, report_catalog_id, profile_id, partner_profile_id, astrology_mode, status, pdf_status, progress_step, attempt_count, max_attempts, lease_owner, lease_expires_at, last_heartbeat_at, credits_charged, generation_cost_usd, generation_tokens_json, verification_json, refunded_at, error_message, linked_conversation_id, custom_question_text, custom_scope_accepted_at, created_at, completed_at';

const ADMIN_ORDER_LIST_COLUMNS_P50 = `${ADMIN_ORDER_LIST_COLUMNS_BASE}, is_test_order`;

const ADMIN_ORDER_LIST_COLUMNS = `${ADMIN_ORDER_LIST_COLUMNS_P50}, recovery_hold, recovery_hold_reason, recovery_hold_at, charge_tx_id, charge_reference_id, refund_tx_id, queued_at, dispatched_at, last_progress_at, stage_key, stage_started_at, cost_is_partial`;
const ADMIN_ORDER_LIST_COLUMNS_P57 = `${ADMIN_ORDER_LIST_COLUMNS}, consultation_ref, dispatch_state, dispatch_attempts, dispatch_last_attempt_at, dispatch_last_error, cancelled_at, cancellation_reason, refund_request_status, refund_requested_at, refund_request_reason`;

const ADMIN_ORDER_DETAIL_COLUMNS_BASE = `${ADMIN_ORDER_LIST_COLUMNS_BASE}, step_outputs_json, intake_answers_json`;
const ADMIN_ORDER_DETAIL_COLUMNS_P50 = `${ADMIN_ORDER_LIST_COLUMNS_P50}, step_outputs_json, intake_answers_json`;
const ADMIN_ORDER_DETAIL_COLUMNS = `${ADMIN_ORDER_LIST_COLUMNS}, step_outputs_json, checkpoint_json, intake_answers_json`;
const ADMIN_ORDER_DETAIL_COLUMNS_P57 = `${ADMIN_ORDER_LIST_COLUMNS_P57}, step_outputs_json, checkpoint_json, intake_answers_json`;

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
  if (body.author_companion_id !== undefined) {
    const rawAuthorId =
      typeof body.author_companion_id === 'string' ? body.author_companion_id.trim() : '';
    if (rawAuthorId && !UUID_PATTERN.test(rawAuthorId)) {
      return { ok: false, error: 'author_companion_id must be a valid UUID.' };
    }
    fields.author_companion_id = rawAuthorId || null;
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
    fields.ci_config_json = sanitizeConsultationCiConfig(body.ci_config_json);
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
    const baseRes = await supabaseAdmin
      .from('report_catalog')
      .select(ADMIN_PRODUCT_COLUMNS_BASE)
      .order('sort_order', { ascending: true });
    if (!baseRes.error) {
      rows = baseRes.data as unknown[] | null;
    } else if (isMissingColOrTableError(baseRes.error)) {
      const legacyRes = await supabaseAdmin
        .from('report_catalog')
        .select(ADMIN_PRODUCT_COLUMNS_LEGACY)
        .order('sort_order', { ascending: true });
      rows = legacyRes.data as unknown[] | null;
    } else {
      res.status(500).json({ error: baseRes.error.message || 'Failed to load products' });
      return;
    }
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

  const productRows = (rows || []) as Array<Record<string, unknown>>;
  let readinessById = new Map<string, VedicPromptReadinessResult>();
  let auditErrorMsg: string | null = null;
  if (productRows.length > 0) {
    try {
      const globalSettings = await getInstantClarityGlobalSettings();
      readinessById = await auditVedicReportCatalogReadiness({
        items: productRows.map((row) => ({
          id: String(row.id || ''),
          ci_config_json: row.ci_config_json,
          is_custom_order_template: Boolean(row.is_custom_order_template),
        })),
        globalSettings,
      });
    } catch (err) {
      auditErrorMsg = err instanceof Error ? err.message : String(err);
      logger.warn('[adminInstantClarity] Prompt readiness audit unavailable on GET /products', {
        error: auditErrorMsg,
      });
    }
  }

  const checkedFallbackAt = new Date().toISOString();
  const enrichedProducts = productRows.map((row) => {
    if (isWesternReportCatalogConfig(row.ci_config_json)) {
      return row;
    }
    const readiness = readinessById.get(String(row.id || ''));
    if (readiness) {
      return {
        ...row,
        promptReadiness: {
          ...readiness,
          auditUnavailable: readiness.unavailableSlugs.length > 0,
        },
      };
    }
    if (auditErrorMsg) {
      return {
        ...row,
        promptReadiness: {
          ready: false,
          checkedAt: checkedFallbackAt,
          missingSlugs: [],
          emptySlugs: [],
          unavailableSlugs: [],
          components: [],
          auditUnavailable: true,
        },
      };
    }
    return row;
  });

  let authorCandidates: Array<Record<string, unknown>> = [];
  try {
    const allCompanions = await getAllCompanionsServerCached();
    authorCandidates = allCompanions
      .filter((c) => Boolean(c && c.id && UUID_PATTERN.test(c.id)))
      .map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        primary_expertise: c.primary_expertise || 'Consultant',
        card_subtitle: c.card_subtitle || null,
        avatar_url: c.avatar_url || null,
        monogram_palette: c.monogram_palette || null,
        is_active: c.is_active !== false,
        chart_access: c.chart_access || {},
      }))
      .sort((a, b) => {
        if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
        return String(a.name).localeCompare(String(b.name));
      });
  } catch (authorErr) {
    logger.warn('[adminInstantClarity] Non-fatal author candidates load error', {
      error: authorErr instanceof Error ? authorErr.message : String(authorErr),
    });
  }

  res.json({
    products: enrichedProducts,
    creditPacks,
    authorCandidates,
    promptReadinessDisclaimer: PROMPT_READINESS_DISCLAIMER,
  });
});

// ─── b2) Portable Individual & Bulk JSON Export / Import + Duplicate ─────────

const PRODUCT_EXPORT_SCHEMA = 'cosmic_council_instant_clarity_product_v1';
const PRODUCTS_BULK_EXPORT_SCHEMA = 'cosmic_council_instant_clarity_products_v1';
const MAX_IMPORT_PRODUCTS = 100;

type ProductImportMode = 'upsert_by_slug' | 'create_new_copy' | 'skip_existing';

export function serializeProductForExport(
  row: Record<string, unknown>,
  topicSlugById: Map<string, string>,
  authorSlugById?: Map<string, string>
): Record<string, unknown> {
  const topicId = typeof row.topic_id === 'string' && row.topic_id ? row.topic_id : null;
  const authorId =
    typeof row.author_companion_id === 'string' && row.author_companion_id
      ? row.author_companion_id
      : null;
  return {
    slug: row.slug ?? '',
    name: row.name ?? '',
    category: row.category ?? 'Instant Clarity',
    topic_slug: topicId ? topicSlugById.get(topicId) ?? null : null,
    author_companion_id: authorId,
    author_companion_slug: authorId && authorSlugById ? authorSlugById.get(authorId) ?? null : null,
    short_description: row.short_description ?? '',
    long_description: row.long_description ?? null,
    price_credits: Number(row.price_credits ?? 0),
    sort_order: Number(row.sort_order ?? 10),
    is_active: row.is_active !== false,
    is_featured: row.is_featured === true,
    is_custom_order_template: row.is_custom_order_template === true,
    requires_synastry: row.requires_synastry === true,
    delivery_copy: row.delivery_copy ?? null,
    estimated_duration_label: row.estimated_duration_label ?? null,
    customer_question: row.customer_question ?? null,
    alt_questions_json: Array.isArray(row.alt_questions_json) ? row.alt_questions_json : [],
    about_markdown: typeof row.about_markdown === 'string' ? row.about_markdown : '',
    deliverables_json: Array.isArray(row.deliverables_json) ? row.deliverables_json : [],
    methodology_markdown:
      typeof row.methodology_markdown === 'string' ? row.methodology_markdown : '',
    artwork_url: row.artwork_url ?? null,
    important_note_markdown: row.important_note_markdown ?? null,
    intake_schema_json: Array.isArray(row.intake_schema_json) ? row.intake_schema_json : [],
    complementary_slugs_json: Array.isArray(row.complementary_slugs_json)
      ? row.complementary_slugs_json
      : [],
    internal_profile_tier: row.internal_profile_tier ?? 'standard',
    ci_config_json:
      row.ci_config_json && typeof row.ci_config_json === 'object'
        ? sanitizeConsultationCiConfig(row.ci_config_json)
        : null,
    verification_config_json:
      row.verification_config_json && typeof row.verification_config_json === 'object'
        ? row.verification_config_json
        : null,
    source_playbook_ids_json: Array.isArray(row.source_playbook_ids_json)
      ? row.source_playbook_ids_json
      : [],
    model_id: row.model_id ?? null,
    prompt_chain_json: Array.isArray(row.prompt_chain_json) ? row.prompt_chain_json : [],
  };
}

function generateUniqueCopySlug(baseSlug: string, existingSlugs: Set<string>): {
  slug: string;
  copyNumber: number;
} {
  const cleanBase = normalizeSlug(baseSlug) || 'consultation';
  const candidate1 = `${cleanBase}-copy`.slice(0, 120);
  if (!existingSlugs.has(candidate1)) {
    return { slug: candidate1, copyNumber: 1 };
  }
  for (let n = 2; n < 500; n++) {
    const suffix = `-copy-${n}`;
    const candidate = `${cleanBase.slice(0, Math.max(1, 120 - suffix.length))}${suffix}`;
    if (!existingSlugs.has(candidate)) {
      return { slug: candidate, copyNumber: n };
    }
  }
  const fallback = `${cleanBase.slice(0, 100)}-${Date.now().toString(36)}`;
  return { slug: fallback, copyNumber: 0 };
}

export function parseImportProductItems(body: unknown): Record<string, unknown>[] | null {
  if (Array.isArray(body)) {
    return body.filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object' && !Array.isArray(item))
    );
  }
  if (!body || typeof body !== 'object') return null;
  const obj = body as Record<string, unknown>;
  if (Array.isArray(obj.products)) {
    return obj.products.filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object' && !Array.isArray(item))
    );
  }
  if (obj.product && typeof obj.product === 'object' && !Array.isArray(obj.product)) {
    return [obj.product as Record<string, unknown>];
  }
  if (typeof obj.name === 'string' || typeof obj.slug === 'string') {
    return [obj];
  }
  return null;
}

router.get('/products/export', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const idsParam = typeof req.query.ids === 'string' ? req.query.ids.trim() : '';
  const filterIds = idsParam
    ? idsParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  let query = supabaseAdmin
    .from('report_catalog')
    .select(ADMIN_PRODUCT_COLUMNS)
    .order('sort_order', { ascending: true });

  if (filterIds.length > 0) {
    query = query.in('id', filterIds);
  }

  const [prodRes, topicsRes] = await Promise.all([
    query,
    supabaseAdmin.from('instant_clarity_topics').select('id, slug'),
  ]);

  if (prodRes.error) {
    res.status(isMissingColOrTableError(prodRes.error) ? 503 : 500).json({
      error: prodRes.error.message || 'Failed to export products',
    });
    return;
  }

  const topicSlugById = new Map<string, string>();
  if (!topicsRes.error && Array.isArray(topicsRes.data)) {
    for (const t of topicsRes.data as Array<{ id: string; slug: string }>) {
      if (t.id && t.slug) topicSlugById.set(String(t.id), String(t.slug));
    }
  }

  const authorSlugById = new Map<string, string>();
  try {
    const allCompanions = await getAllCompanionsServerCached();
    for (const c of allCompanions) {
      if (c && c.id && c.slug) authorSlugById.set(c.id, c.slug);
    }
  } catch {
    // Non-fatal — export retains author_companion_id
  }

  const products = ((prodRes.data || []) as unknown as Record<string, unknown>[]).map((row) =>
    serializeProductForExport(row, topicSlugById, authorSlugById)
  );

  res.json({
    schema: PRODUCTS_BULK_EXPORT_SCHEMA,
    exportedAt: new Date().toISOString(),
    count: products.length,
    products,
  });
});

router.get('/products/:id/export', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [prodRes, topicsRes] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select(ADMIN_PRODUCT_COLUMNS)
      .eq('id', req.params.id)
      .maybeSingle(),
    supabaseAdmin.from('instant_clarity_topics').select('id, slug'),
  ]);

  if (prodRes.error) {
    res.status(isMissingColOrTableError(prodRes.error) ? 503 : 500).json({
      error: prodRes.error.message || 'Failed to export product',
    });
    return;
  }
  if (!prodRes.data) {
    res.status(404).json({ error: 'Consultation product not found.' });
    return;
  }

  const topicSlugById = new Map<string, string>();
  if (!topicsRes.error && Array.isArray(topicsRes.data)) {
    for (const t of topicsRes.data as Array<{ id: string; slug: string }>) {
      if (t.id && t.slug) topicSlugById.set(String(t.id), String(t.slug));
    }
  }

  const authorSlugById = new Map<string, string>();
  try {
    const allCompanions = await getAllCompanionsServerCached();
    for (const c of allCompanions) {
      if (c && c.id && c.slug) authorSlugById.set(c.id, c.slug);
    }
  } catch {
    // Non-fatal — export retains author_companion_id
  }

  const product = serializeProductForExport(
    prodRes.data as unknown as Record<string, unknown>,
    topicSlugById,
    authorSlugById
  );

  res.json({
    schema: PRODUCT_EXPORT_SCHEMA,
    exportedAt: new Date().toISOString(),
    product,
  });
});

router.post('/products/import', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const modeRaw = typeof body.mode === 'string' ? body.mode.trim() : 'upsert_by_slug';
  const mode: ProductImportMode =
    modeRaw === 'create_new_copy' || modeRaw === 'skip_existing' || modeRaw === 'upsert_by_slug'
      ? modeRaw
      : 'upsert_by_slug';

  const items = parseImportProductItems(body);
  if (!items || items.length === 0) {
    res.status(400).json({
      error:
        'No valid consultation products found in JSON. Provide a single product object, { product: {...} }, or { products: [...] }.',
    });
    return;
  }
  if (items.length > MAX_IMPORT_PRODUCTS) {
    res.status(400).json({
      error: `Import limited to ${MAX_IMPORT_PRODUCTS} products per batch (received ${items.length}).`,
    });
    return;
  }

  const [existingRes, topicsRes] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('id, slug, is_active, price_credits, verification_config_json'),
    supabaseAdmin.from('instant_clarity_topics').select('id, slug'),
  ]);

  if (existingRes.error) {
    res.status(isMissingColOrTableError(existingRes.error) ? 503 : 500).json({
      error: existingRes.error.message || 'Failed to read existing catalog',
    });
    return;
  }

  const existingBySlug = new Map<
    string,
    {
      id: string;
      slug: string;
      is_active: boolean;
      price_credits: number;
      verification_config_json: Record<string, unknown> | null;
    }
  >();
  const usedSlugs = new Set<string>();
  for (const row of (existingRes.data || []) as Array<{
    id: string;
    slug: string;
    is_active?: boolean;
    price_credits?: number;
    verification_config_json?: Record<string, unknown> | null;
  }>) {
    const s = normalizeSlug(String(row.slug || ''));
    if (s) {
      usedSlugs.add(s);
      existingBySlug.set(s, {
        id: String(row.id),
        slug: s,
        is_active: row.is_active !== false,
        price_credits: Number(row.price_credits || 0),
        verification_config_json:
          row.verification_config_json && typeof row.verification_config_json === 'object'
            ? row.verification_config_json
            : null,
      });
    }
  }

  const topicIdBySlug = new Map<string, string>();
  const validTopicIds = new Set<string>();
  if (!topicsRes.error && Array.isArray(topicsRes.data)) {
    for (const t of topicsRes.data as Array<{ id: string; slug: string }>) {
      if (t.id) validTopicIds.add(String(t.id));
      if (t.id && t.slug) topicIdBySlug.set(normalizeSlug(String(t.slug)), String(t.id));
    }
  }

  const results: Array<{
    index: number;
    slug: string;
    name: string;
    status: 'created' | 'updated' | 'skipped' | 'failed';
    id?: string;
    error?: string;
    warnings?: string[];
  }> = [];

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;
  let warningCount = 0;
  let lastCreatedOrUpdatedId: string | null = null;

  for (let i = 0; i < items.length; i++) {
    const raw = items[i];
    const warnings: string[] = [];
    const nameRaw = typeof raw.name === 'string' ? raw.name.trim() : '';
    const slugBase = normalizeSlug(String(raw.slug || nameRaw));
    const shortDesc = String(raw.short_description || raw.customer_question || '').trim();

    if (!nameRaw || !slugBase) {
      failed += 1;
      results.push({
        index: i,
        slug: slugBase || '(missing)',
        name: nameRaw || `Item ${i + 1}`,
        status: 'failed',
        error: 'Both product name and a valid slug are required.',
      });
      continue;
    }

    if (!shortDesc) {
      failed += 1;
      results.push({
        index: i,
        slug: slugBase,
        name: nameRaw,
        status: 'failed',
        error: 'A short_description or customer_question is required.',
      });
      continue;
    }

    // Resolve topic_slug -> topic_id safely across environments
    let resolvedTopicId: string | null | undefined = undefined;
    if (typeof raw.topic_slug === 'string' && raw.topic_slug.trim()) {
      const normalizedTopicSlug = normalizeSlug(raw.topic_slug);
      const foundId = topicIdBySlug.get(normalizedTopicSlug);
      if (foundId) {
        resolvedTopicId = foundId;
      } else {
        resolvedTopicId = null;
        warnings.push(`Topic slug "${raw.topic_slug.trim()}" not found; left unassigned.`);
      }
    } else if (raw.topic_slug === null) {
      resolvedTopicId = null;
    } else if (typeof raw.topic_id === 'string' && raw.topic_id.trim()) {
      if (validTopicIds.has(raw.topic_id.trim())) {
        resolvedTopicId = raw.topic_id.trim();
      } else {
        resolvedTopicId = null;
        warnings.push(`Original topic_id not found in this database; left unassigned.`);
      }
    }

    const existing = existingBySlug.get(slugBase);
    let targetAction: 'create' | 'update' = 'create';
    let finalSlug = slugBase;
    let finalName = nameRaw;

    if (existing) {
      if (mode === 'skip_existing') {
        skipped += 1;
        results.push({
          index: i,
          slug: slugBase,
          name: nameRaw,
          status: 'skipped',
          id: existing.id,
          ...(warnings.length > 0 ? { warnings } : {}),
        });
        warningCount += warnings.length;
        continue;
      }
      if (mode === 'create_new_copy') {
        const copy = generateUniqueCopySlug(slugBase, usedSlugs);
        finalSlug = copy.slug;
        finalName = copy.copyNumber > 1 ? `${nameRaw} (Copy ${copy.copyNumber})` : `${nameRaw} (Copy)`;
        warnings.push(`Slug "${slugBase}" already existed; imported as "${finalSlug}".`);
        targetAction = 'create';
      } else {
        targetAction = 'update';
      }
    }

    const priceCredits = Number.isFinite(Number(raw.price_credits))
      ? Math.max(0, Math.round(Number(raw.price_credits)))
      : targetAction === 'update' && existing
      ? existing.price_credits
      : 2500;
    const isActive =
      typeof raw.is_active === 'boolean'
        ? raw.is_active
        : targetAction === 'update' && existing
        ? existing.is_active
        : false;

    let resolvedAuthorCompanionId: string | null | undefined = undefined;
    if (raw.author_companion_id !== undefined || raw.author_companion_slug !== undefined) {
      const rawAuthorId =
        typeof raw.author_companion_id === 'string' ? raw.author_companion_id.trim() : '';
      const rawAuthorSlug =
        typeof raw.author_companion_slug === 'string' ? raw.author_companion_slug.trim() : '';
      if (!rawAuthorId && !rawAuthorSlug) {
        resolvedAuthorCompanionId = null;
      } else {
        const matched = rawAuthorId && UUID_PATTERN.test(rawAuthorId)
          ? await getCompanionById(rawAuthorId, { includeInactive: true })
          : rawAuthorSlug
          ? await getCompanionBySlug(rawAuthorSlug, { includeInactive: true })
          : null;
        if (matched && matched.id && UUID_PATTERN.test(matched.id)) {
          resolvedAuthorCompanionId = matched.id;
        } else {
          warnings.push('Referenced author consultant not found; imported as unassigned.');
          resolvedAuthorCompanionId = null;
        }
      }
    }

    const normalizedInput: Record<string, unknown> = {
      ...raw,
      ...(resolvedTopicId !== undefined ? { topic_id: resolvedTopicId } : {}),
      ...(resolvedAuthorCompanionId !== undefined
        ? { author_companion_id: resolvedAuthorCompanionId }
        : {}),
    };

    const icRes = extractInstantClarityProductFields(normalizedInput, {
      effectiveIsActive: isActive,
      effectivePriceCredits: priceCredits,
      existingVerificationConfig:
        targetAction === 'update' && existing ? existing.verification_config_json : undefined,
    });

    if (icRes.ok === false) {
      failed += 1;
      results.push({
        index: i,
        slug: finalSlug,
        name: finalName,
        status: 'failed',
        error: icRes.error,
        ...(warnings.length > 0 ? { warnings } : {}),
      });
      warningCount += warnings.length;
      continue;
    }

    const category =
      typeof raw.category === 'string' && raw.category.trim()
        ? raw.category.trim()
        : 'Instant Clarity';
    const sortOrder = Number.isFinite(Number(raw.sort_order))
      ? Math.round(Number(raw.sort_order))
      : 99;
    const longDesc =
      typeof raw.long_description === 'string' && raw.long_description.trim()
        ? raw.long_description.trim()
        : null;
    const modelId =
      typeof raw.model_id === 'string' && raw.model_id.trim() ? raw.model_id.trim() : null;
    const promptChain = normalizePromptChain(raw.prompt_chain_json);

    if (targetAction === 'update' && existing) {
      const updatePayload: Record<string, unknown> = {
        name: finalName,
        category,
        short_description: shortDesc,
        long_description: longDesc,
        price_credits: priceCredits,
        sort_order: sortOrder,
        is_active: isActive,
        model_id: modelId,
        prompt_chain_json: promptChain,
        updated_at: new Date().toISOString(),
        ...icRes.fields,
      };
      const { data: updatedRow, error: updErr } = await supabaseAdmin
        .from('report_catalog')
        .update(updatePayload)
        .eq('id', existing.id)
        .select('id, slug, name, is_active, price_credits, verification_config_json')
        .single();

      if (updErr || !updatedRow) {
        failed += 1;
        results.push({
          index: i,
          slug: finalSlug,
          name: finalName,
          status: 'failed',
          error: updErr?.message || 'Database update failed.',
          ...(warnings.length > 0 ? { warnings } : {}),
        });
        warningCount += warnings.length;
        continue;
      }

      existingBySlug.set(finalSlug, {
        id: String(updatedRow.id),
        slug: finalSlug,
        is_active: updatedRow.is_active !== false,
        price_credits: Number(updatedRow.price_credits || 0),
        verification_config_json:
          (updatedRow.verification_config_json as Record<string, unknown> | null) ?? null,
      });
      updated += 1;
      lastCreatedOrUpdatedId = String(updatedRow.id);
      warningCount += warnings.length;
      results.push({
        index: i,
        slug: finalSlug,
        name: finalName,
        status: 'updated',
        id: String(updatedRow.id),
        ...(warnings.length > 0 ? { warnings } : {}),
      });
    } else {
      const insertPayload: Record<string, unknown> = {
        slug: finalSlug,
        name: finalName,
        category,
        short_description: shortDesc,
        long_description: longDesc,
        price_credits: priceCredits,
        sort_order: sortOrder,
        is_active: isActive,
        model_id: modelId,
        prompt_chain_json: promptChain,
        ...icRes.fields,
      };
      const { data: insertedRow, error: insErr } = await supabaseAdmin
        .from('report_catalog')
        .insert(insertPayload)
        .select('id, slug, name, is_active, price_credits, verification_config_json')
        .single();

      if (insErr || !insertedRow) {
        failed += 1;
        results.push({
          index: i,
          slug: finalSlug,
          name: finalName,
          status: 'failed',
          error: insErr?.message || 'Database insert failed.',
          ...(warnings.length > 0 ? { warnings } : {}),
        });
        warningCount += warnings.length;
        continue;
      }

      usedSlugs.add(finalSlug);
      existingBySlug.set(finalSlug, {
        id: String(insertedRow.id),
        slug: finalSlug,
        is_active: insertedRow.is_active !== false,
        price_credits: Number(insertedRow.price_credits || 0),
        verification_config_json:
          (insertedRow.verification_config_json as Record<string, unknown> | null) ?? null,
      });
      created += 1;
      lastCreatedOrUpdatedId = String(insertedRow.id);
      warningCount += warnings.length;
      results.push({
        index: i,
        slug: finalSlug,
        name: finalName,
        status: 'created',
        id: String(insertedRow.id),
        ...(warnings.length > 0 ? { warnings } : {}),
      });
    }
  }

  if (created > 0 || updated > 0) {
    invalidateInstantClarityCatalogCache();
  }

  res.json({
    ok: failed < items.length,
    mode,
    summary: {
      total: items.length,
      created,
      updated,
      skipped,
      failed,
      warnings: warningCount,
    },
    lastProductId: lastCreatedOrUpdatedId,
    results,
  });
});

router.post('/products/:id/duplicate', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [sourceRes, slugsRes] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select(ADMIN_PRODUCT_COLUMNS)
      .eq('id', req.params.id)
      .maybeSingle(),
    supabaseAdmin.from('report_catalog').select('slug'),
  ]);

  if (sourceRes.error) {
    res.status(isMissingColOrTableError(sourceRes.error) ? 503 : 500).json({
      error: sourceRes.error.message || 'Failed to load source consultation',
    });
    return;
  }
  if (!sourceRes.data) {
    res.status(404).json({ error: 'Source consultation product not found.' });
    return;
  }

  const source = sourceRes.data as unknown as Record<string, unknown>;
  const existingSlugs = new Set<string>(
    ((slugsRes.data || []) as Array<{ slug?: string | null }>)
      .map((r) => normalizeSlug(String(r.slug || '')))
      .filter(Boolean)
  );

  const { slug: copySlug, copyNumber } = generateUniqueCopySlug(
    String(source.slug || source.name || 'consultation'),
    existingSlugs
  );
  const baseName = String(source.name || 'Consultation').trim();
  const copyName = copyNumber > 1 ? `${baseName} (Copy ${copyNumber})` : `${baseName} (Copy)`;
  const priceCredits = Math.max(0, Math.round(Number(source.price_credits ?? 0)));

  const icRes = extractInstantClarityProductFields(
    {
      topic_id: source.topic_id ?? null,
      author_companion_id: source.author_companion_id ?? null,
      customer_question: source.customer_question ?? undefined,
      alt_questions_json: Array.isArray(source.alt_questions_json)
        ? source.alt_questions_json
        : undefined,
      is_featured: false,
      is_custom_order_template: source.is_custom_order_template === true,
      requires_synastry: source.requires_synastry === true,
      about_markdown: typeof source.about_markdown === 'string' ? source.about_markdown : undefined,
      deliverables_json: Array.isArray(source.deliverables_json)
        ? source.deliverables_json
        : undefined,
      methodology_markdown:
        typeof source.methodology_markdown === 'string' ? source.methodology_markdown : undefined,
      artwork_url: source.artwork_url ?? undefined,
      intake_schema_json: Array.isArray(source.intake_schema_json)
        ? source.intake_schema_json
        : undefined,
      important_note_markdown: source.important_note_markdown ?? undefined,
      complementary_slugs_json: Array.isArray(source.complementary_slugs_json)
        ? source.complementary_slugs_json
        : undefined,
      internal_profile_tier: source.internal_profile_tier ?? undefined,
      ci_config_json:
        source.ci_config_json && typeof source.ci_config_json === 'object'
          ? source.ci_config_json
          : undefined,
      source_playbook_ids_json: Array.isArray(source.source_playbook_ids_json)
        ? source.source_playbook_ids_json
        : undefined,
      delivery_copy: source.delivery_copy ?? undefined,
      estimated_duration_label: source.estimated_duration_label ?? undefined,
      verification_config_json:
        source.verification_config_json && typeof source.verification_config_json === 'object'
          ? source.verification_config_json
          : undefined,
    },
    {
      effectiveIsActive: false,
      effectivePriceCredits: priceCredits,
    }
  );

  if (icRes.ok === false) {
    res.status(400).json({ error: icRes.error });
    return;
  }

  const shortDesc = String(source.short_description || source.customer_question || copyName).trim();
  const payload: Record<string, unknown> = {
    slug: copySlug,
    name: copyName,
    category: String(source.category || 'Instant Clarity').trim(),
    short_description: shortDesc,
    long_description:
      typeof source.long_description === 'string' && source.long_description.trim()
        ? source.long_description.trim()
        : null,
    price_credits: priceCredits,
    sort_order: Number.isFinite(Number(source.sort_order))
      ? Math.round(Number(source.sort_order)) + 1
      : 99,
    is_active: false, // Safe draft copy so cloning never publishes an unedited SKU live
    model_id:
      typeof source.model_id === 'string' && source.model_id.trim() ? source.model_id.trim() : null,
    prompt_chain_json: normalizePromptChain(source.prompt_chain_json),
    ...icRes.fields,
  };

  const { data: createdCopy, error: insertErr } = await supabaseAdmin
    .from('report_catalog')
    .insert(payload)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();

  if (insertErr || !createdCopy) {
    res.status(400).json({ error: insertErr?.message || 'Failed to duplicate consultation' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.status(201).json({ product: createdCopy, report: createdCopy });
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

  const effectiveAuthorId =
    typeof icRes.fields.author_companion_id === 'string' ? icRes.fields.author_companion_id : null;
  if (effectiveAuthorId) {
    const author = await getCompanionById(effectiveAuthorId, { includeInactive: true });
    if (!author) {
      res.status(400).json({ error: 'Selected author consultant was not found.' });
      return;
    }
    const ciCfg = sanitizeConsultationCiConfig(icRes.fields.ci_config_json || body.ci_config_json);
    if (!isCompanionCompatibleWithTradition(author.chart_access, ciCfg.traditionMode)) {
      res.status(400).json({
        error: `${author.name}'s chart access is not compatible with this package's ${ciCfg.traditionMode || 'vedic'} tradition.`,
      });
      return;
    }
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

  let createRes = await supabaseAdmin
    .from('report_catalog')
    .insert(payload)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();
  if (createRes.error && isMissingColOrTableError(createRes.error) && 'author_companion_id' in payload) {
    const retryPayload = { ...payload };
    delete retryPayload.author_companion_id;
    createRes = await supabaseAdmin
      .from('report_catalog')
      .insert(retryPayload)
      .select(ADMIN_PRODUCT_COLUMNS_BASE)
      .single();
  }
  const { data, error } = createRes;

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

  const existingRes = await supabaseAdmin
    .from('report_catalog')
    .select('id, is_active, price_credits, verification_config_json, ci_config_json, author_companion_id')
    .eq('id', req.params.id)
    .maybeSingle();
  const existing = existingRes.error && isMissingColOrTableError(existingRes.error)
    ? (
        await supabaseAdmin
          .from('report_catalog')
          .select('id, is_active, price_credits, verification_config_json, ci_config_json')
          .eq('id', req.params.id)
          .maybeSingle()
      ).data
    : existingRes.data;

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

  const nextAuthorId =
    icRes.fields.author_companion_id !== undefined
      ? (icRes.fields.author_companion_id as string | null)
      : typeof (existing as { author_companion_id?: string | null }).author_companion_id === 'string'
      ? (existing as { author_companion_id?: string | null }).author_companion_id || null
      : null;

  if (nextAuthorId && (icRes.fields.author_companion_id !== undefined || icRes.fields.ci_config_json !== undefined)) {
    const author = await getCompanionById(nextAuthorId, { includeInactive: true });
    if (!author) {
      res.status(400).json({ error: 'Selected author consultant was not found.' });
      return;
    }
    const effectiveCiCfg = sanitizeConsultationCiConfig(
      icRes.fields.ci_config_json !== undefined
        ? icRes.fields.ci_config_json
        : (existing as { ci_config_json?: unknown }).ci_config_json
    );
    if (!isCompanionCompatibleWithTradition(author.chart_access, effectiveCiCfg.traditionMode)) {
      res.status(400).json({
        error: `${author.name}'s chart access is not compatible with this package's ${effectiveCiCfg.traditionMode || 'vedic'} tradition.`,
      });
      return;
    }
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

  let updateRes = await supabaseAdmin
    .from('report_catalog')
    .update(updates)
    .eq('id', req.params.id)
    .select(ADMIN_PRODUCT_COLUMNS)
    .single();
  if (updateRes.error && isMissingColOrTableError(updateRes.error) && 'author_companion_id' in updates) {
    const retryUpdates = { ...updates };
    delete retryUpdates.author_companion_id;
    updateRes = await supabaseAdmin
      .from('report_catalog')
      .update(retryUpdates)
      .eq('id', req.params.id)
      .select(ADMIN_PRODUCT_COLUMNS_BASE)
      .single();
  }
  const { data, error } = updateRes;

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

// ─── c2) Admin Credit-Free Test Consultation (exact production pipeline) ─────

router.post('/products/:id/test-order', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const productId = String(req.params.id || '').trim();
  const body = (req.body || {}) as Record<string, unknown>;
  const profileId =
    typeof body.profileId === 'string'
      ? body.profileId.trim()
      : typeof body.profile_id === 'string'
      ? body.profile_id.trim()
      : '';
  const partnerProfileId =
    typeof body.partnerProfileId === 'string'
      ? body.partnerProfileId.trim()
      : typeof body.partner_profile_id === 'string'
      ? body.partner_profile_id.trim()
      : '';
  const userQuestions =
    typeof body.userQuestions === 'string' && body.userQuestions.trim()
      ? body.userQuestions.trim().slice(0, 3000)
      : typeof body.user_questions === 'string' && body.user_questions.trim()
      ? body.user_questions.trim().slice(0, 3000)
      : null;
  const astrologyMode: 'vedic' | 'western' =
    body.astrologyMode === 'western' || body.astrology_mode === 'western' ? 'western' : 'vedic';

  if (astrologyMode === 'western') {
    res.status(400).json({
      code: 'VEDIC_ONLY_REPORT',
      error:
        'Instant Clarity consultations and reports are currently offered exclusively in Vedic Astrology (Jyotisha / Sidereal). Western astrology remains available in Chat, AI Companions, and chart insights.',
    });
    return;
  }

  if (!profileId) {
    res.status(400).json({ error: 'Please select a primary birth profile for the test run.' });
    return;
  }

  const { isOpenRouterConfiguredAsync } = await import('../services/openrouter');
  if (!(await isOpenRouterConfiguredAsync())) {
    res.status(503).json({ error: 'OPENROUTER_API_KEY is not configured on the server.' });
    return;
  }

  const { data: catalogItem, error: catErr } = await supabaseAdmin
    .from('report_catalog')
    .select('id, slug, name, requires_synastry, is_custom_order_template, intake_schema_json, is_active, ci_config_json')
    .eq('id', productId)
    .maybeSingle();

  if (catErr || !catalogItem) {
    res.status(404).json({ error: 'Consultation product not found.' });
    return;
  }

  if (isWesternReportCatalogConfig((catalogItem as { ci_config_json?: unknown }).ci_config_json)) {
    res.status(400).json({
      code: 'VEDIC_ONLY_REPORT',
      error:
        'Instant Clarity consultations and reports are currently offered exclusively in Vedic Astrology (Jyotisha / Sidereal).',
    });
    return;
  }

  // Pre-queue Vedic prompt readiness gate (exact parity with customer checkout)
  try {
    const globalSettings = await getInstantClarityGlobalSettings();
    const readiness = await checkVedicReportPromptReadiness({
      globalSettings,
      ciConfig: (catalogItem as { ci_config_json?: Record<string, unknown> | null }).ci_config_json,
      isCustomOrderTemplate: Boolean(
        (catalogItem as { is_custom_order_template?: boolean | null }).is_custom_order_template
      ),
    });
    if (!readiness.ready) {
      const missingList = [
        ...readiness.missingSlugs.map((s) => `${s} (missing)`),
        ...readiness.emptySlugs.map((s) => `${s} (empty)`),
        ...readiness.unavailableSlugs.map((s) => `${s} (unavailable)`),
      ];
      res.status(400).json({
        code: 'REQUIRED_PROMPT_MISSING',
        error: `Cannot queue test order: required prompt component(s) unavailable — ${missingList.join(', ')}.`,
        promptReadiness: {
          ...readiness,
          auditUnavailable: readiness.unavailableSlugs.length > 0,
        },
        disclaimer: PROMPT_READINESS_DISCLAIMER,
      });
      return;
    }
  } catch (readinessErr) {
    logger.warn('[adminInstantClarity] Prompt readiness check failed on POST /test-order', {
      productId,
      error: readinessErr instanceof Error ? readinessErr.message : String(readinessErr),
    });
    res.status(400).json({
      code: 'REQUIRED_PROMPT_MISSING',
      error: 'Cannot queue test order: unable to verify required prompt components right now.',
      disclaimer: PROMPT_READINESS_DISCLAIMER,
    });
    return;
  }

  const intakeValidation = validateIntakeAnswers(
    (catalogItem as { intake_schema_json?: unknown }).intake_schema_json,
    body.intakeAnswers ?? body.intake_answers_json
  );
  if (!intakeValidation.ok) {
    res.status(400).json({
      code: 'INVALID_INTAKE_ANSWERS',
      error: intakeValidation.errors[0] || 'Required intake details are missing.',
      errors: intakeValidation.errors,
    });
    return;
  }

  const loadProfile = async (id: string) => {
    const { data } = await supabaseAdmin
      .from('profiles')
      .select(
        'id, user_id, name, is_activated, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset'
      )
      .eq('id', id)
      .maybeSingle();
    return (data as unknown as CheckoutProfileRow | null) ?? null;
  };

  const primaryProfile = await loadProfile(profileId);
  if (!primaryProfile) {
    res.status(404).json({ error: 'Selected primary birth profile was not found.' });
    return;
  }
  if (primaryProfile.user_id && primaryProfile.user_id !== req.appUser.id) {
    res.status(403).json({ error: 'Test orders may only use profiles owned by the signed-in admin.' });
    return;
  }

  let partnerProfile: CheckoutProfileRow | null = null;
  if ((catalogItem as { requires_synastry?: boolean }).requires_synastry) {
    if (!partnerProfileId) {
      res.status(400).json({ error: 'This dual-chart product requires a partner profile.' });
      return;
    }
    if (partnerProfileId === primaryProfile.id) {
      res.status(400).json({ error: 'Primary and partner profiles must be distinct.' });
      return;
    }
    partnerProfile = await loadProfile(partnerProfileId);
    if (!partnerProfile) {
      res.status(404).json({ error: 'Selected partner birth profile was not found.' });
      return;
    }
    if (partnerProfile.user_id && partnerProfile.user_id !== req.appUser.id) {
      res.status(403).json({ error: 'Test orders may only use profiles owned by the signed-in admin.' });
      return;
    }
  }

  // Activate profile(s) if not yet activated (exact parity with customer checkout)
  const profilesToCheck = [primaryProfile, ...(partnerProfile ? [partnerProfile] : [])];
  for (const prof of profilesToCheck) {
    if (prof.is_activated) continue;
    const [{ getBirthChartConversionConfig }, { getAstrologyProviderCatalogEntry, isAstrologyProviderEnvConfigured }] =
      await Promise.all([
        import('../services/platformSettings'),
        import('../services/astrologyProviders/registry'),
      ]);
    const activeCfg = await getBirthChartConversionConfig();
    const activeMeta = getAstrologyProviderCatalogEntry(activeCfg.astrology_provider);
    if (!isAstrologyProviderEnvConfigured(activeCfg.astrology_provider)) {
      res.status(503).json({
        error: `Birth chart engine is not configured for ${activeMeta.label} (${activeMeta.envKeyName} missing).`,
      });
      return;
    }
    const { compileBirthChart } = await import('../services/chartCompiler');
    const toOptNum = (v: number | string | null | undefined): number | undefined => {
      if (v === null || v === undefined || v === '') return undefined;
      const n = typeof v === 'number' ? v : Number(v);
      return Number.isFinite(n) ? n : undefined;
    };
    const compiled = await compileBirthChart({
      name: prof.name,
      birthDate: prof.birth_date,
      birthTime: prof.birth_time,
      birthCity: prof.birth_city,
      birthState: prof.birth_state ?? undefined,
      birthCountry: prof.birth_country,
      latitude: toOptNum(prof.latitude),
      longitude: toOptNum(prof.longitude),
      timezoneOffset: toOptNum(prof.timezone_offset),
    });
    await supabaseAdmin
      .from('profiles')
      .update({
        latitude: compiled.location.latitude,
        longitude: compiled.location.longitude,
        timezone_offset: compiled.location.timezoneOffset,
        chart_json: compiled.chartJson,
        chart_text_context: compiled.chartTextContext,
        is_activated: true,
        activated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', prof.id);
    prof.is_activated = true;
  }

  const capturedAt = new Date().toISOString();
  const modeLabel = astrologyMode === 'western' ? 'Western' : 'Vedic';
  const insertPayload: Record<string, unknown> = {
    user_id: req.appUser.id,
    profile_id: primaryProfile.id,
    partner_profile_id: partnerProfile?.id || null,
    profile_snapshot_json: buildOrderProfileSnapshot(primaryProfile, astrologyMode, capturedAt),
    partner_profile_snapshot_json: partnerProfile
      ? buildOrderProfileSnapshot(partnerProfile, astrologyMode, capturedAt)
      : null,
    report_catalog_id: catalogItem.id,
    astrology_mode: astrologyMode,
    user_questions: userQuestions,
    intake_answers_json: intakeValidation.sanitized,
    credits_charged: 0,
    is_test_order: true,
    status: 'queued',
    pdf_status: 'pending',
    progress_step: `[ADMIN TEST] Queued for ${modeLabel} sequential synthesis`,
  };

  let { data: inserted, error: insertErr } = await supabaseAdmin
    .from('report_orders')
    .insert(insertPayload)
    .select('id, status, credits_charged, is_test_order, astrology_mode, report_catalog_id, profile_id, partner_profile_id, created_at')
    .single();

  if (insertErr && isMissingColOrTableError(insertErr)) {
    const msg = String(insertErr.message || '');
    if (/is_test_order/i.test(msg)) {
      res.status(409).json({
        code: 'MIGRATION_REQUIRED',
        error:
          'Apply supabase/migrations/050_report_orders_is_test_order.sql before running credit-free Admin test orders.',
      });
      return;
    }
    const withoutSnapshots = { ...insertPayload };
    delete withoutSnapshots.profile_snapshot_json;
    delete withoutSnapshots.partner_profile_snapshot_json;
    ({ data: inserted, error: insertErr } = await supabaseAdmin
      .from('report_orders')
      .insert(withoutSnapshots)
      .select('id, status, credits_charged, is_test_order, astrology_mode, report_catalog_id, profile_id, partner_profile_id, created_at')
      .single());
  }

  if (insertErr || !inserted) {
    logger.error('[adminInstantClarity] Failed to create admin test order', {
      productId,
      error: insertErr?.message,
    });
    res.status(500).json({ error: insertErr?.message || 'Failed to create test order.' });
    return;
  }

  const appOrigin = `${req.protocol}://${req.get('host')}`;
  const insertedId = String((inserted as { id: string }).id);
  // Exact production pipeline — records generation_cost_usd, tokens, verification & Inspector trace;
  // skips deduct_user_credits and commercial funnel events.
  const dispatchOutcome = await enqueueReportOrderAsync(insertedId, appOrigin, astrologyMode, 'admin_retry');

  res.status(201).json({
    ok: true,
    order: {
      ...(inserted as Record<string, unknown>),
      consultation_ref: resolveConsultationRef({ id: insertedId }),
    },
    creditsCharged: 0,
    isTestOrder: true,
    dispatchOutcome,
  });
});

// ─── d) Orders, Verification, Cost, Reconciliation & Recovery Console ────────

export interface CreditTransactionCandidateRow {
  id: string;
  user_id?: string | null;
  tx_type?: string | null;
  amount: number;
  balance_after?: number | null;
  reference_id?: string | null;
  description?: string | null;
  created_at?: string | null;
}

export interface BatchSiblingOrderRow {
  id: string;
  credits_charged?: number | null;
  refunded_at?: string | null;
  status?: string | null;
}

/**
 * Pure priority-based financial reconciliation between a `report_orders` row and
 * `credit_transactions`:
 *   1. `exact_fk` — explicit `charge_tx_id` / `refund_tx_id` FK (Migration 053)
 *   2. `exact_order_ref` — `reference_id = order.id`
 *   3. `batch_ref` — `reference_id = order.batch_id` (includes sibling count & totals)
 *   4. `legacy_catalog_ref_inferred` — pre-053 single order (`charge_tx_id IS NULL && batch_id IS NULL`)
 *      matching user, `tx_type='report_order'`, `reference_id=report_catalog_id`, amount, and ±10m window.
 *      Multiple matches are flagged `ambiguous` (never silently guessed).
 */
export function reconcileOrderTransactions(
  order: Record<string, unknown>,
  ledgerRows: CreditTransactionCandidateRow[],
  batchSiblings: BatchSiblingOrderRow[] = [],
  opts?: { legacyWindowMs?: number }
): ReportOrderReconciliationSummary {
  const legacyWindowMs = opts?.legacyWindowMs ?? 10 * 60 * 1000;
  const orderId = String(order.id || '');
  const userId = String(order.user_id || '');
  const batchId = typeof order.batch_id === 'string' && order.batch_id.trim() ? order.batch_id.trim() : null;
  const catalogId = typeof order.report_catalog_id === 'string' ? order.report_catalog_id : null;
  const chargeTxId = typeof order.charge_tx_id === 'string' && order.charge_tx_id.trim() ? order.charge_tx_id.trim() : null;
  const chargeReferenceId =
    typeof order.charge_reference_id === 'string' && order.charge_reference_id.trim()
      ? order.charge_reference_id.trim()
      : null;
  const refundTxId = typeof order.refund_tx_id === 'string' && order.refund_tx_id.trim() ? order.refund_tx_id.trim() : null;
  const creditsCharged = Math.max(0, Number(order.credits_charged || 0));
  const isTestOrder = order.is_test_order === true;
  const refundedAt = typeof order.refunded_at === 'string' ? order.refunded_at : null;
  const orderCreatedMs = typeof order.created_at === 'string' ? Date.parse(order.created_at) : NaN;

  const toTx = (
    row: CreditTransactionCandidateRow,
    matchConfidence: ReportLedgerMatchConfidence,
    matchReason: string,
    role: ReportOrderLedgerTransaction['role']
  ): ReportOrderLedgerTransaction => ({
    id: String(row.id),
    txType: String(row.tx_type || ''),
    amount: Number(row.amount || 0),
    balanceAfter:
      row.balance_after !== null && row.balance_after !== undefined ? Number(row.balance_after) : null,
    referenceId: row.reference_id ? String(row.reference_id) : null,
    description: row.description ? String(row.description) : null,
    createdAt: row.created_at ? String(row.created_at) : '',
    matchConfidence,
    matchReason,
    role,
  });

  if (isTestOrder) {
    return {
      status: 'test_order',
      chargeMatchConfidence: 'unmatched',
      refundMatchConfidence: null,
      chargeTxId: null,
      chargeReferenceId: null,
      refundTxId: null,
      creditsCharged: 0,
      expectedNetCredits: 0,
      matchedChargeAmount: null,
      matchedRefundAmount: null,
      batchId,
      batchSiblingCount: batchSiblings.length > 0 ? batchSiblings.length : null,
      batchTotalCredits: null,
      batchRefundedCredits: null,
      ambiguousCandidateCount: 0,
      transactions: [],
      notes: ['Credit-free Admin test order; no customer wallet transaction expected.'],
    };
  }

  const transactions: ReportOrderLedgerTransaction[] = [];
  const notes: string[] = [];
  let chargeMatchConfidence: ReportLedgerMatchConfidence = 'unmatched';
  let matchedChargeAmount: number | null = null;
  let ambiguousCandidateCount = 0;

  // Priority 1: exact FK (`charge_tx_id`)
  const fkCharge = chargeTxId ? ledgerRows.find((r) => String(r.id) === chargeTxId) : undefined;
  if (fkCharge) {
    chargeMatchConfidence = 'exact_fk';
    matchedChargeAmount = Math.abs(Number(fkCharge.amount || 0));
    transactions.push(
      toTx(fkCharge, 'exact_fk', 'Matched directly via report_orders.charge_tx_id FK.', 'charge')
    );
  }

  // Priority 2: exact order reference (`reference_id = order.id`)
  if (chargeMatchConfidence === 'unmatched' && orderId) {
    const exactOrderRef = ledgerRows.find(
      (r) => String(r.tx_type || '') === 'report_order' && String(r.reference_id || '') === orderId
    );
    if (exactOrderRef) {
      chargeMatchConfidence = 'exact_order_ref';
      matchedChargeAmount = Math.abs(Number(exactOrderRef.amount || 0));
      transactions.push(
        toTx(
          exactOrderRef,
          'exact_order_ref',
          'Matched via credit_transactions.reference_id = report_orders.id.',
          'charge'
        )
      );
    }
  }

  // Priority 3: batch reference (`reference_id = order.batch_id`)
  const effectiveBatchSiblings = batchSiblings.length > 0 ? batchSiblings : [];
  const batchSiblingCount = batchId
    ? effectiveBatchSiblings.length > 0
      ? effectiveBatchSiblings.length
      : 1
    : null;
  const batchTotalCredits = batchId
    ? effectiveBatchSiblings.length > 0
      ? effectiveBatchSiblings.reduce((s, o) => s + Math.max(0, Number(o.credits_charged || 0)), 0)
      : creditsCharged
    : null;
  const batchRefundedCredits = batchId
    ? effectiveBatchSiblings
        .filter((o) => Boolean(o.refunded_at))
        .reduce((s, o) => s + Math.max(0, Number(o.credits_charged || 0)), 0)
    : null;

  if (chargeMatchConfidence === 'unmatched' && batchId) {
    const batchCharge = ledgerRows.find(
      (r) => String(r.tx_type || '') === 'report_order' && String(r.reference_id || '') === batchId
    );
    if (batchCharge) {
      chargeMatchConfidence = 'batch_ref';
      matchedChargeAmount = Math.abs(Number(batchCharge.amount || 0));
      transactions.push(
        toTx(
          batchCharge,
          'batch_ref',
          `Matched shared batch debit via reference_id = batch_id (${batchSiblingCount} order(s) totaling ${batchTotalCredits} credits).`,
          'charge'
        )
      );
      notes.push(
        `Shared batch charge covers ${batchSiblingCount} order(s) (${batchTotalCredits} credits total; ${batchRefundedCredits ?? 0} refunded).`
      );
    }
  }

  // Priority 4: legacy catalog ref inferred (ONLY when charge_tx_id IS NULL and batch_id IS NULL)
  if (chargeMatchConfidence === 'unmatched' && !chargeTxId && !batchId && catalogId) {
    const candidates = ledgerRows.filter((r) => {
      if (String(r.tx_type || '') !== 'report_order') return false;
      if (userId && r.user_id && String(r.user_id) !== userId) return false;
      if (String(r.reference_id || '') !== catalogId) return false;
      if (Math.abs(Number(r.amount || 0)) !== creditsCharged) return false;
      if (Number.isFinite(orderCreatedMs) && r.created_at) {
        const txMs = Date.parse(r.created_at);
        if (Number.isFinite(txMs) && Math.abs(txMs - orderCreatedMs) > legacyWindowMs) {
          return false;
        }
      }
      return true;
    });
    if (candidates.length === 1) {
      chargeMatchConfidence = 'legacy_catalog_ref_inferred';
      matchedChargeAmount = Math.abs(Number(candidates[0].amount || 0));
      transactions.push(
        toTx(
          candidates[0],
          'legacy_catalog_ref_inferred',
          'Pre-053 single order inferred via user_id, report_catalog_id, amount, and creation timestamp window (±10m).',
          'charge'
        )
      );
      notes.push(
        'Legacy single-order charge matched heuristically (inferred from catalog ID + timestamp window); verify manually for formal audits.'
      );
    } else if (candidates.length > 1) {
      chargeMatchConfidence = 'ambiguous';
      ambiguousCandidateCount = candidates.length;
      for (const c of candidates) {
        transactions.push(
          toTx(
            c,
            'ambiguous',
            `One of ${candidates.length} candidate legacy debits matching user_id, report_catalog_id, amount, and ±10m window.`,
            'candidate_charge'
          )
        );
      }
      notes.push(
        `Multiple (${candidates.length}) candidate legacy debits matched within ±10m window — flagged ambiguous.`
      );
    }
  }

  // Individual refund reconciliation (priority: exact_fk -> exact_order_ref)
  let refundMatchConfidence: ReportLedgerMatchConfidence | null = null;
  let matchedRefundAmount: number | null = null;

  const fkRefund = refundTxId ? ledgerRows.find((r) => String(r.id) === refundTxId) : undefined;
  if (fkRefund) {
    refundMatchConfidence = 'exact_fk';
    matchedRefundAmount = Math.abs(Number(fkRefund.amount || 0));
    transactions.push(
      toTx(fkRefund, 'exact_fk', 'Matched directly via report_orders.refund_tx_id FK.', 'refund')
    );
  } else if (orderId) {
    const orderRefRefunds = ledgerRows.filter(
      (r) => String(r.tx_type || '') === 'refund' && String(r.reference_id || '') === orderId
    );
    if (orderRefRefunds.length >= 1) {
      refundMatchConfidence = 'exact_order_ref';
      matchedRefundAmount = orderRefRefunds.reduce((s, r) => s + Math.abs(Number(r.amount || 0)), 0);
      for (const rf of orderRefRefunds) {
        transactions.push(
          toTx(
            rf,
            'exact_order_ref',
            'Matched individual refund via credit_transactions.reference_id = report_orders.id.',
            'refund'
          )
        );
      }
    }
  }

  if (refundedAt && !refundMatchConfidence) {
    notes.push('Order has refunded_at timestamp set, but no matching refund ledger row was found.');
  }

  const expectedNetCredits = refundedAt ? 0 : creditsCharged;
  const status: ReportOrderReconciliationSummary['status'] =
    chargeMatchConfidence === 'ambiguous'
      ? 'ambiguous'
      : refundedAt && refundMatchConfidence
        ? 'refunded'
        : chargeMatchConfidence === 'exact_fk' || chargeMatchConfidence === 'exact_order_ref'
          ? 'reconciled'
          : chargeMatchConfidence === 'batch_ref'
            ? 'reconciled_batch'
            : chargeMatchConfidence === 'legacy_catalog_ref_inferred'
              ? 'reconciled_inferred'
              : 'unmatched';

  if (status === 'unmatched' && creditsCharged > 0) {
    notes.push('No matching wallet debit row located for this paid order.');
  }

  return {
    status,
    chargeMatchConfidence,
    refundMatchConfidence,
    chargeTxId,
    chargeReferenceId,
    refundTxId,
    creditsCharged,
    expectedNetCredits,
    matchedChargeAmount,
    matchedRefundAmount,
    batchId,
    batchSiblingCount,
    batchTotalCredits,
    batchRefundedCredits,
    ambiguousCandidateCount,
    transactions,
    notes,
  };
}

export function buildCheckpointInventoryFromRow(
  row: Record<string, unknown>
): ReportOrderCheckpointInventory {
  const rawSteps = Array.isArray(row.step_outputs_json) ? row.step_outputs_json : [];
  const cp =
    row.checkpoint_json && typeof row.checkpoint_json === 'object'
      ? (row.checkpoint_json as Record<string, unknown>)
      : null;

  const savedStages = rawSteps.map((s, idx) => {
    const step = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
    const content = typeof step.content === 'string' ? step.content : '';
    return {
      stepNumber: Number(step.stepNumber || idx + 1),
      title: String(step.title || `Pass ${idx + 1}`),
      charLength: content.length,
      completedAt: typeof step.completedAt === 'string' ? step.completedAt : null,
    };
  });

  const checkpointType: ReportOrderCheckpointInventory['checkpointType'] = cp
    ? 'phase02_structured'
    : rawSteps.length > 0
      ? 'legacy_step_outputs'
      : 'none';

  return {
    hasStepOutputs: rawSteps.length > 0,
    stepOutputsCount: rawSteps.length,
    stepOutputsByteSize: rawSteps.length > 0 ? computeUtf8ByteSize(rawSteps) : 0,
    checkpointType,
    primaryStepsValid: cp && typeof cp.primaryStepsValid === 'boolean' ? cp.primaryStepsValid : null,
    primaryCompletedCount:
      cp && typeof cp.primaryCompletedCount === 'number' ? cp.primaryCompletedCount : null,
    expectedPrimarySteps:
      cp && typeof cp.expectedPrimarySteps === 'number' ? cp.expectedPrimarySteps : null,
    hasAutoCorrectedDraft: Boolean(cp && typeof cp.lastAutoCorrectedMarkdown === 'string' && cp.lastAutoCorrectedMarkdown.length > 0),
    autoCorrectPasses: cp && typeof cp.autoCorrectPasses === 'number' ? cp.autoCorrectPasses : 0,
    savedStages,
  };
}

export function buildOrderMetaFromRow(row: Record<string, unknown>) {
  return {
    batchId: row.batch_id ? String(row.batch_id) : null,
    chargeTxId: row.charge_tx_id ? String(row.charge_tx_id) : null,
    chargeReferenceId: row.charge_reference_id ? String(row.charge_reference_id) : null,
    refundTxId: row.refund_tx_id ? String(row.refund_tx_id) : null,
    recoveryHold: row.recovery_hold === true,
    recoveryHoldReason: row.recovery_hold_reason ? String(row.recovery_hold_reason) : null,
    recoveryHoldAt: row.recovery_hold_at ? String(row.recovery_hold_at) : null,
    isTestOrder: row.is_test_order === true,
    creditsCharged: Number(row.credits_charged || 0),
    refundedAt: row.refunded_at ? String(row.refunded_at) : null,
    attemptCount: Number(row.attempt_count || 0),
    maxAttempts: Number(row.max_attempts || 3),
    leaseOwner: row.lease_owner ? String(row.lease_owner) : null,
    leaseExpiresAt: row.lease_expires_at ? String(row.lease_expires_at) : null,
    lastHeartbeatAt: row.last_heartbeat_at ? String(row.last_heartbeat_at) : null,
    lastProgressAt: row.last_progress_at
      ? String(row.last_progress_at)
      : row.last_heartbeat_at
        ? String(row.last_heartbeat_at)
        : null,
    queuedAt: row.queued_at ? String(row.queued_at) : null,
    dispatchedAt: row.dispatched_at ? String(row.dispatched_at) : null,
    stageKey: row.stage_key ? String(row.stage_key) : null,
    stageStartedAt: row.stage_started_at ? String(row.stage_started_at) : null,
    progressStep: row.progress_step ? String(row.progress_step) : null,
    linkedConversationId: row.linked_conversation_id ? String(row.linked_conversation_id) : null,
    consultationRef: resolveConsultationRef({
      id: String(row.id || ''),
      consultation_ref: typeof row.consultation_ref === 'string' ? row.consultation_ref : null,
    }),
    dispatchState: row.dispatch_state ? String(row.dispatch_state) : null,
    dispatchAttempts:
      typeof row.dispatch_attempts === 'number' ? row.dispatch_attempts : null,
    dispatchLastAttemptAt: row.dispatch_last_attempt_at
      ? String(row.dispatch_last_attempt_at)
      : null,
    dispatchLastError: row.dispatch_last_error ? String(row.dispatch_last_error) : null,
    cancelledAt: row.cancelled_at ? String(row.cancelled_at) : null,
    cancellationReason: row.cancellation_reason ? String(row.cancellation_reason) : null,
    createdAt: row.created_at ? String(row.created_at) : null,
    completedAt: row.completed_at ? String(row.completed_at) : null,
  };
}

function buildIntegritySummaryFromOrder(
  row: Record<string, unknown>,
  finalMarkdown: string | null,
  isLegacyFallback: boolean,
  fallbackNotice: string | null
): ReportOrderIntegritySummary {
  const status = String(row.status || '').toLowerCase();
  const text = finalMarkdown || '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const linkedConvo = row.linked_conversation_id ? String(row.linked_conversation_id) : null;
  return {
    publicationState:
      status === 'completed'
        ? 'published'
        : status === 'failed'
          ? 'failed'
          : row.refunded_at
            ? 'unpublished'
            : 'pending',
    pdfStatus: String(row.pdf_status || 'pending'),
    notificationState: linkedConvo
      ? 'linked_conversation'
      : status === 'completed'
        ? 'pending'
        : 'not_applicable',
    linkedConversationId: linkedConvo,
    outputCharLength: text.length,
    outputWordCount: words,
    outputSha256: null,
    isLegacyFallback,
    fallbackNotice,
  };
}

/**
 * Constructs an honest non-404 live or legacy fallback `ReportOrderTrace` payload
 * from `report_orders` + reconciliation when no `report_order_traces` row exists yet.
 */
export function buildLiveOrFallbackOrderTrace(
  row: Record<string, unknown>,
  opts: {
    productName?: string;
    productSlug?: string | null;
    profile?: Record<string, unknown> | null;
    partnerProfile?: Record<string, unknown> | null;
    reconciliation?: ReportOrderReconciliationSummary | null;
    traceStorageMissing?: boolean;
    nowMs?: number;
  } = {}
): ReportOrderTrace {
  const nowMs = opts.nowMs ?? Date.now();
  const lifecycle = deriveOrderLifecycleState(row as Parameters<typeof deriveOrderLifecycleState>[0], nowMs);
  const checkpointInventory = buildCheckpointInventoryFromRow(row);
  const orderMeta = buildOrderMetaFromRow(row);
  const statusRaw = String(row.status || 'queued').toLowerCase();
  const finalStatus: ReportOrderTrace['finalStatus'] =
    statusRaw === 'completed' ||
    statusRaw === 'failed' ||
    statusRaw === 'processing' ||
    statusRaw === 'cancelled'
      ? statusRaw
      : 'queued';
  const tokensObj =
    row.generation_tokens_json && typeof row.generation_tokens_json === 'object'
      ? (row.generation_tokens_json as Record<string, unknown>)
      : {};
  const costVal =
    row.generation_cost_usd !== null &&
    row.generation_cost_usd !== undefined &&
    Number.isFinite(Number(row.generation_cost_usd))
      ? Number(row.generation_cost_usd)
      : null;
  const lastPersistedProgressAt =
    orderMeta.lastProgressAt || orderMeta.lastHeartbeatAt || orderMeta.stageStartedAt || orderMeta.createdAt;
  const isLegacyFallback = finalStatus === 'completed' || finalStatus === 'failed' || checkpointInventory.checkpointType === 'legacy_step_outputs';
  const fallbackNotice = opts.traceStorageMissing
    ? 'Execution trace table (report_order_traces) is not yet migrated; showing live order metadata, checkpoints, and financial reconciliation.'
    : lifecycle.lifecycleState === 'held'
      ? 'Order is on operator recovery hold with no stored report_order_traces row yet. Showing saved checkpoint inventory and financial reconciliation without modifying the order.'
      : lifecycle.lifecycleState === 'stalled'
        ? 'Order stalled before a trace row was finalized. Showing last persisted progress, lease expiry, checkpoint inventory, and financial reconciliation.'
        : finalStatus === 'queued' || finalStatus === 'processing'
          ? 'Live execution trace has not written its first stage snapshot yet. Showing real-time order state and ledger reconciliation.'
          : 'Legacy order processed before forensic trace capture was enabled (or trace retention elapsed). Showing available order metadata, checkpoints, and ledger reconciliation.';

  const toSnap = (p: Record<string, unknown> | null | undefined, fallbackId: string) => ({
    id: p?.id ? String(p.id) : fallbackId,
    name: p?.name ? String(p.name) : 'Profile',
    shortName: p?.short_name ? String(p.short_name) : null,
    birthDate: p?.birth_date ? String(p.birth_date) : '',
    birthTime: p?.birth_time ? String(p.birth_time) : '',
    birthCity: p?.birth_city ? String(p.birth_city) : '',
    birthState: p?.birth_state ? String(p.birth_state) : null,
    birthCountry: p?.birth_country ? String(p.birth_country) : '',
    latitude: (p?.latitude as number | string | null | undefined) ?? null,
    longitude: (p?.longitude as number | string | null | undefined) ?? null,
    timezoneOffset: (p?.timezone_offset as number | string | null | undefined) ?? null,
    updatedAt: p?.updated_at ? String(p.updated_at) : null,
    analyticalUpdatedAt: p?.analytical_updated_at ? String(p.analytical_updated_at) : null,
  });

  const verif =
    row.verification_json && typeof row.verification_json === 'object'
      ? (row.verification_json as Record<string, unknown>)
      : null;
  const verificationModeFromJson =
    verif?.verificationMode === 'deterministic_only' ||
    verif?.verificationMode === 'full_llm_verify_autocorrect'
      ? verif.verificationMode
      : undefined;
  const verificationState: ReportOrderTrace['verificationState'] = verif
    ? verificationModeFromJson === 'deterministic_only'
      ? verif.passed === false
        ? 'failed'
        : 'deterministic_only'
      : verif.verifierRan === false &&
          Number(tokensObj.verificationCalls || tokensObj.verifierCalls || 0) === 0
        ? 'skipped'
        : verif.passed === false
          ? 'failed'
          : 'executed'
    : finalStatus === 'queued' || finalStatus === 'processing'
      ? 'pending'
      : Number(tokensObj.verificationCalls || tokensObj.verifierCalls || tokensObj.adjudicationCalls || 0) > 0
        ? 'failed'
        : 'skipped';

  const hasRecordedTokens =
    Object.keys(tokensObj).length > 0 &&
    (Number(tokensObj.totalTokens || 0) > 0 ||
      Number(tokensObj.synthesisPasses || 0) > 0 ||
      Number(tokensObj.verificationCalls || 0) > 0);
  const telemetryRecorded = hasRecordedTokens || costVal !== null;

  return {
    schemaVersion: 'ic_order_trace.1.0',
    orderId: String(row.id || ''),
    consultationRef: orderMeta.consultationRef,
    dispatchState: orderMeta.dispatchState,
    dispatchAttempts: orderMeta.dispatchAttempts,
    dispatchLastError: orderMeta.dispatchLastError,
    telemetryRecorded,
    userId: String(row.user_id || ''),
    productId: String(row.report_catalog_id || ''),
    productSlug: opts.productSlug ?? null,
    productName: opts.productName || 'Instant Clarity Consultation',
    astrologyMode: String(row.astrology_mode || 'vedic').toLowerCase() === 'western' ? 'western' : 'vedic',
    capturedAt: lastPersistedProgressAt || new Date(nowMs).toISOString(),
    retentionExpiresAt: '',
    finalStatus,
    isFinal: false,
    attemptNumber: Math.max(1, orderMeta.attemptCount || 1),
    lifecycleState: lifecycle.lifecycleState,
    lastPersistedProgressAt,
    stale: lifecycle.isStale,
    staleReason: lifecycle.staleReason,
    costIsPartial: lifecycle.costDisplayState === 'partial',
    costDisplayState: lifecycle.costDisplayState,
    verificationState,
    ...(verificationModeFromJson ? { verificationMode: verificationModeFromJson } : {}),
    ...(typeof verif?.independentLlmVerificationPerformed === 'boolean'
      ? { independentLlmVerificationPerformed: verif.independentLlmVerificationPerformed }
      : verificationState === 'deterministic_only'
        ? { independentLlmVerificationPerformed: false }
        : {}),
    ...(Array.isArray(verif?.warnings)
      ? { deterministicWarnings: verif!.warnings as ReportOrderTrace['deterministicWarnings'] }
      : {}),
    checkpointInventory,
    reconciliation: opts.reconciliation ?? null,
    integritySummary: buildIntegritySummaryFromOrder(row, null, isLegacyFallback, fallbackNotice),
    isLegacyFallback,
    fallbackNotice,
    orderMeta,
    errorCode: null,
    errorMessage: row.error_message ? String(row.error_message) : null,
    investigativeMandate: { structured: {}, text: '' },
    profileSnapshots: {
      chartA: toSnap(opts.profile, String(row.profile_id || '')),
      chartB: row.partner_profile_id
        ? toSnap(opts.partnerProfile, String(row.partner_profile_id))
        : null,
    },
    resolvedConfig: {
      globalDefaults: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      productOverrides: null,
      effective: {} as ReportOrderTrace['resolvedConfig']['effective'],
      sources: {} as ReportOrderTrace['resolvedConfig']['sources'],
      runtimeModels: { baseModel: '', verifyModel: '', autoCorrectModel: '' },
    },
    promptAssembly: {
      totalChars: 0,
      totalApproxTokens: 0,
      assembledSystemPrompt: '',
      assembledUserPrompt: '',
      components: [],
      reportOnlyModifiers: [],
      legacyPinnedDirectiveText: null,
    },
    evidencePayload: {
      sourcePipeline: isLegacyFallback ? 'legacy_or_unavailable' : 'pending_execution',
      mode: String(row.astrology_mode || 'vedic').toLowerCase() === 'western' ? 'western' : 'vedic',
      domain: null,
      sheetMode: null,
      sheetSource: null,
      includeTemporal: true,
      chartVersion: '',
      partnerChartVersion: null,
      k10Hash: null,
      t08Hash: null,
      partnerK10Hash: null,
      partnerT08Hash: null,
      natalChars: 0,
      temporalChars: 0,
      combinedChars: 0,
      combinedMarkdown: '',
      natalMarkdown: null,
      temporalMarkdown: null,
      partnerMarkdown: null,
      transitsText: null,
      overflowLog: [],
    },
    stages: [],
    deterministicFindings: { initial: null, final: null },
    defectsFound: [],
    remainingDefects: [],
    autoCorrected: Boolean(verif?.autoCorrected),
    autoCorrectPasses: Number(verif?.autoCorrectPasses || 0),
    verifierRan: Boolean(verif?.verifierRan),
    finalMarkdown: null,
    reportSummaryCapsule: null,
    metrics: {
      promptTokens: Number(tokensObj.promptTokens || 0),
      completionTokens: Number(tokensObj.completionTokens || 0),
      totalTokens: Number(tokensObj.totalTokens || 0),
      synthesisPasses: Number(tokensObj.synthesisPasses || 0),
      verificationCalls: Number(tokensObj.verificationCalls || 0),
      costUsd: costVal,
      totalDurationMs: 0,
    },
    privacyMetadata: {
      exportMode: 'full_admin',
      redactedCategories: ['operational_secrets', 'api_keys', 'bearer_tokens', 'jwts'],
      secretRedactionApplied: true,
      containsSensitiveConsultationData: true,
    },
  };
}

async function fetchReconciliationForOrder(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  orderRow: Record<string, unknown>
): Promise<ReportOrderReconciliationSummary> {
  try {
    const userId = String(orderRow.user_id || '');
    const orderId = String(orderRow.id || '');
    const batchId = typeof orderRow.batch_id === 'string' && orderRow.batch_id.trim() ? orderRow.batch_id.trim() : null;
    const chargeTxId = typeof orderRow.charge_tx_id === 'string' ? orderRow.charge_tx_id.trim() : null;
    const refundTxId = typeof orderRow.refund_tx_id === 'string' ? orderRow.refund_tx_id.trim() : null;
    const catalogId = typeof orderRow.report_catalog_id === 'string' ? orderRow.report_catalog_id : null;

    if (orderRow.is_test_order === true) {
      return reconcileOrderTransactions(orderRow, [], []);
    }

    const txRowsMap = new Map<string, CreditTransactionCandidateRow>();
    const addRows = (rows: unknown[] | null | undefined) => {
      for (const raw of rows || []) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as CreditTransactionCandidateRow;
        if (r.id) txRowsMap.set(String(r.id), r);
      }
    };

    const txCols = 'id, user_id, tx_type, amount, balance_after, reference_id, description, created_at';
    const fkIds = [chargeTxId, refundTxId].filter((x): x is string => Boolean(x));
    const refIds = Array.from(new Set([orderId, batchId, catalogId].filter((x): x is string => Boolean(x))));

    const [fkRes, refRes, batchSibRes] = await Promise.all([
      fkIds.length > 0
        ? supabaseAdmin.from('credit_transactions').select(txCols).in('id', fkIds)
        : Promise.resolve({ data: [] as unknown[], error: null }),
      userId && refIds.length > 0
        ? supabaseAdmin
            .from('credit_transactions')
            .select(txCols)
            .eq('user_id', userId)
            .in('reference_id', refIds)
            .order('created_at', { ascending: false })
            .limit(40)
        : Promise.resolve({ data: [] as unknown[], error: null }),
      batchId
        ? supabaseAdmin
            .from('report_orders')
            .select('id, credits_charged, refunded_at, status')
            .eq('batch_id', batchId)
        : Promise.resolve({ data: [] as unknown[], error: null }),
    ]);

    addRows(fkRes.data);
    addRows(refRes.data);

    return reconcileOrderTransactions(
      orderRow,
      Array.from(txRowsMap.values()),
      (batchSibRes.data || []) as BatchSiblingOrderRow[]
    );
  } catch (err) {
    logger.warn('[adminInstantClarity] Reconciliation query failed (non-fatal)', {
      orderId: orderRow.id,
      error: err instanceof Error ? err.message : String(err),
    });
    return {
      status: 'unavailable',
      chargeMatchConfidence: 'unmatched',
      refundMatchConfidence: null,
      chargeTxId: orderRow.charge_tx_id ? String(orderRow.charge_tx_id) : null,
      chargeReferenceId: orderRow.charge_reference_id ? String(orderRow.charge_reference_id) : null,
      refundTxId: orderRow.refund_tx_id ? String(orderRow.refund_tx_id) : null,
      creditsCharged: Number(orderRow.credits_charged || 0),
      expectedNetCredits: orderRow.refunded_at ? 0 : Number(orderRow.credits_charged || 0),
      matchedChargeAmount: null,
      matchedRefundAmount: null,
      batchId: orderRow.batch_id ? String(orderRow.batch_id) : null,
      batchSiblingCount: null,
      batchTotalCredits: null,
      batchRefundedCredits: null,
      ambiguousCandidateCount: 0,
      transactions: [],
      notes: ['Ledger reconciliation query unavailable.'],
    };
  }
}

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

  const includeTestsParam =
    typeof req.query.include_tests === 'string' ? req.query.include_tests.trim().toLowerCase() : '';
  const onlyTests = includeTestsParam === 'only';
  const excludeTests = includeTestsParam === 'false';

  const runOrdersQuery = async (cols: string, applyTestFilter: boolean) => {
    let q = supabaseAdmin
      .from('report_orders')
      .select(cols)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (statusFilter && ['queued', 'processing', 'completed', 'failed', 'cancelled'].includes(statusFilter)) {
      q = q.eq('status', statusFilter);
    }
    if (pdfStatusFilter && ['pending', 'generating', 'ready', 'failed'].includes(pdfStatusFilter)) {
      q = q.eq('pdf_status', pdfStatusFilter);
    }
    if (batchIdFilter) {
      q = q.eq('batch_id', batchIdFilter);
    }
    if (applyTestFilter && onlyTests) {
      q = q.eq('is_test_order', true);
    } else if (applyTestFilter && excludeTests) {
      q = q.eq('is_test_order', false);
    }
    return q;
  };

  let { data: orderRows, error } = await runOrdersQuery(ADMIN_ORDER_LIST_COLUMNS_P57, true);
  if (error && isMissingColOrTableError(error)) {
    ({ data: orderRows, error } = await runOrdersQuery(ADMIN_ORDER_LIST_COLUMNS, true));
  }
  if (error && isMissingColOrTableError(error)) {
    ({ data: orderRows, error } = await runOrdersQuery(ADMIN_ORDER_LIST_COLUMNS_P50, true));
  }
  if (error && isMissingColOrTableError(error)) {
    // Graceful fallback before migration 050_report_orders_is_test_order.sql is applied
    if (onlyTests) {
      res.json({ orders: [], testFlagMigrationMissing: true });
      return;
    }
    ({ data: orderRows, error } = await runOrdersQuery(ADMIN_ORDER_LIST_COLUMNS_BASE, false));
  }
  if (error) {
    res.status(isMissingColOrTableError(error) ? 503 : 500).json({
      error: error.message || 'Failed to load orders',
    });
    return;
  }

  const rawOrderRows: unknown[] = Array.isArray(orderRows) ? orderRows : [];
  const rows: Array<Record<string, unknown>> = rawOrderRows.filter(
    (r: unknown): r is Record<string, unknown> =>
      r !== null && typeof r === 'object' && !Array.isArray(r) && !('error' in r)
  );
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

  const nowMs = Date.now();
  let orders = rows.map((r) => {
    const verif =
      r.verification_json && typeof r.verification_json === 'object'
        ? (r.verification_json as Record<string, unknown>)
        : null;
    const cat = catalogMap.get(String(r.report_catalog_id || ''));
    const lifecycle = deriveOrderLifecycleState(
      r as Parameters<typeof deriveOrderLifecycleState>[0],
      nowMs
    );
    return {
      id: r.id,
      consultation_ref: resolveConsultationRef({
        id: String(r.id || ''),
        consultation_ref: typeof r.consultation_ref === 'string' ? r.consultation_ref : null,
      }),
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
      lifecycle_state: lifecycle.lifecycleState,
      is_stale: lifecycle.isStale,
      stale_reason: lifecycle.staleReason,
      cost_display_state: lifecycle.costDisplayState,
      cost_is_partial: lifecycle.costDisplayState === 'partial',
      recovery_hold: r.recovery_hold === true,
      recovery_hold_reason: r.recovery_hold_reason ?? null,
      dispatch_state: r.dispatch_state ?? null,
      dispatch_attempts: typeof r.dispatch_attempts === 'number' ? r.dispatch_attempts : null,
      dispatch_last_error: r.dispatch_last_error ?? null,
      cancelled_at: r.cancelled_at ?? null,
      refund_request_status: r.refund_request_status ?? null,
      charge_tx_id: r.charge_tx_id ?? null,
      refund_tx_id: r.refund_tx_id ?? null,
      stage_key: r.stage_key ?? null,
      last_progress_at: r.last_progress_at ?? r.last_heartbeat_at ?? null,
      pdf_status: r.pdf_status ?? 'pending',
      progress_step: r.progress_step ?? null,
      attempt_count: Number(r.attempt_count || 0),
      max_attempts: Number(r.max_attempts || 3),
      lease_expires_at: r.lease_expires_at ?? null,
      credits_charged: Number(r.credits_charged || 0),
      is_test_order: r.is_test_order === true,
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

  if (['stalled', 'recovering', 'held', 'refunded', 'active'].includes(statusFilter)) {
    orders = orders.filter((o) => o.lifecycle_state === statusFilter);
  }

  res.json({ orders });
});

async function loadOrderDetailRow(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  orderId: string
): Promise<{ data: Record<string, unknown> | null; error: { code?: string; message?: string } | null }> {
  let res = await supabaseAdmin
    .from('report_orders')
    .select(ADMIN_ORDER_DETAIL_COLUMNS_P57)
    .eq('id', orderId)
    .maybeSingle();

  if (res.error && isMissingColOrTableError(res.error)) {
    res = (await supabaseAdmin
      .from('report_orders')
      .select(ADMIN_ORDER_DETAIL_COLUMNS)
      .eq('id', orderId)
      .maybeSingle()) as typeof res;
  }

  if (res.error && isMissingColOrTableError(res.error)) {
    res = (await supabaseAdmin
      .from('report_orders')
      .select(ADMIN_ORDER_DETAIL_COLUMNS_P50)
      .eq('id', orderId)
      .maybeSingle()) as typeof res;
  }
  if (res.error && isMissingColOrTableError(res.error)) {
    res = (await supabaseAdmin
      .from('report_orders')
      .select(ADMIN_ORDER_DETAIL_COLUMNS_BASE)
      .eq('id', orderId)
      .maybeSingle()) as typeof res;
  }
  return {
    data: (res.data as unknown as Record<string, unknown> | null) ?? null,
    error: res.error,
  };
}

router.get('/orders/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data: row, error } = await loadOrderDetailRow(supabaseAdmin, String(req.params.id || ''));
  if (error || !row) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const lifecycle = deriveOrderLifecycleState(
    row as Parameters<typeof deriveOrderLifecycleState>[0]
  );
  const checkpointInventory = buildCheckpointInventoryFromRow(row);
  const reconciliation = await fetchReconciliationForOrder(supabaseAdmin, row);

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
      lifecycle_state: lifecycle.lifecycleState,
      is_stale: lifecycle.isStale,
      stale_reason: lifecycle.staleReason,
      cost_display_state: lifecycle.costDisplayState,
      cost_is_partial: lifecycle.costDisplayState === 'partial',
      recovery_hold: row.recovery_hold === true,
      recovery_hold_reason: row.recovery_hold_reason ?? null,
      recovery_hold_at: row.recovery_hold_at ?? null,
      charge_tx_id: row.charge_tx_id ?? null,
      charge_reference_id: row.charge_reference_id ?? null,
      refund_tx_id: row.refund_tx_id ?? null,
      stage_key: row.stage_key ?? null,
      stage_started_at: row.stage_started_at ?? null,
      last_progress_at: row.last_progress_at ?? null,
      queued_at: row.queued_at ?? null,
      dispatched_at: row.dispatched_at ?? null,
      pdf_status: row.pdf_status ?? 'pending',
      progress_step: row.progress_step ?? null,
      attempt_count: Number(row.attempt_count || 0),
      max_attempts: Number(row.max_attempts || 3),
      lease_owner: row.lease_owner ?? null,
      lease_expires_at: row.lease_expires_at ?? null,
      last_heartbeat_at: row.last_heartbeat_at ?? null,
      credits_charged: Number(row.credits_charged || 0),
      is_test_order: row.is_test_order === true,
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
      step_metadata: checkpointInventory.savedStages,
      checkpoint_inventory: checkpointInventory,
      reconciliation,
      created_at: row.created_at,
      completed_at: row.completed_at ?? null,
    },
  });
});

export interface OrderTraceFetchSuccess {
  ok: true;
  trace: ReportOrderTrace;
  metadata: {
    id: string;
    report_order_id: string;
    schema_version: string;
    final_status: string;
    is_final: boolean;
    attempt_number: number;
    error_code: string | null;
    retention_expires_at: string | null;
    captured_at: string;
    updated_at: string | null;
    is_fallback: boolean;
  };
  piiContext: ReportOrderTracePiiContext;
}

async function fetchScrubbedOrderTraceRow(
  orderId: string
): Promise<OrderTraceFetchSuccess | { ok: false; status: number; error: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return { ok: false, status: 503, error: 'Backend unavailable' };
  }

  const trimmedId = String(orderId || '').trim();
  if (!trimmedId || trimmedId.length > 128) {
    return { ok: false, status: 400, error: 'Invalid order id.' };
  }

  // Always load the authoritative order row first (only 404 when the order itself does not exist!)
  const { data: orderRow, error: orderErr } = await loadOrderDetailRow(supabaseAdmin, trimmedId);
  if (orderErr && !isMissingColOrTableError(orderErr)) {
    return { ok: false, status: 500, error: 'Failed to load order.' };
  }
  if (!orderRow) {
    return { ok: false, status: 404, error: 'Order not found.' };
  }

  const profileIds = [orderRow.profile_id, orderRow.partner_profile_id]
    .filter((x): x is string => typeof x === 'string' && x.length > 0);
  const catalogId = typeof orderRow.report_catalog_id === 'string' ? orderRow.report_catalog_id : null;
  const userId = typeof orderRow.user_id === 'string' ? orderRow.user_id : null;

  const [traceResInit, reconciliation, catalogRes, profilesRes, userRes] = await Promise.all([
    supabaseAdmin
      .from('report_order_traces')
      .select(
        'id, report_order_id, schema_version, final_status, error_code, trace_json, retention_expires_at, captured_at, is_final, attempt_number, updated_at'
      )
      .eq('report_order_id', trimmedId)
      .order('captured_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    fetchReconciliationForOrder(supabaseAdmin, orderRow),
    catalogId
      ? supabaseAdmin.from('report_catalog').select('id, name, slug').eq('id', catalogId).maybeSingle()
      : Promise.resolve({ data: null }),
    profileIds.length > 0
      ? supabaseAdmin
          .from('profiles')
          .select(
            'id, name, short_name, birth_date, birth_time, birth_city, birth_state, birth_country, current_city, current_state, current_country, latitude, longitude, timezone_offset, updated_at'
          )
          .in('id', profileIds)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    userId
      ? supabaseAdmin.from('users').select('id, email').eq('id', userId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  let traceRes = traceResInit as {
    data: Record<string, unknown> | null;
    error: { code?: string; message?: string } | null;
  };
  let traceStorageMissing = false;
  if (traceRes.error && isMissingColOrTableError(traceRes.error)) {
    const legacyTraceRes = await supabaseAdmin
      .from('report_order_traces')
      .select(
        'id, report_order_id, schema_version, final_status, error_code, trace_json, retention_expires_at, captured_at'
      )
      .eq('report_order_id', trimmedId)
      .order('captured_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (legacyTraceRes.error && isMissingColOrTableError(legacyTraceRes.error)) {
      traceStorageMissing = true;
      traceRes = { data: null, error: null };
    } else {
      traceRes = legacyTraceRes as typeof traceRes;
    }
  }

  const profileList = (profilesRes.data || []) as Array<Record<string, unknown>>;
  const primaryProfile =
    profileList.find((p) => String(p.id) === String(orderRow.profile_id || '')) || null;
  const partnerProfile = orderRow.partner_profile_id
    ? profileList.find((p) => String(p.id) === String(orderRow.partner_profile_id)) || null
    : null;
  const catalogRec = (catalogRes.data || null) as { id?: string; name?: string; slug?: string } | null;
  const userRec = (userRes.data || null) as { id?: string; email?: string | null } | null;

  // Reuse consultationInspector's PII context extractor for both charts
  const primaryPii = buildProfilePiiContextFromRecord({
    profile: primaryProfile as Parameters<typeof buildProfilePiiContextFromRecord>[0]['profile'],
    userId,
    email: userRec?.email ?? null,
    conversationId: orderRow.linked_conversation_id ? String(orderRow.linked_conversation_id) : null,
  });
  const partnerPii = partnerProfile
    ? buildProfilePiiContextFromRecord({
        profile: partnerProfile as Parameters<typeof buildProfilePiiContextFromRecord>[0]['profile'],
      })
    : undefined;

  const piiContext: ReportOrderTracePiiContext = {
    userId: userId,
    email: userRec?.email ?? null,
    linkedConversationId: orderRow.linked_conversation_id ? String(orderRow.linked_conversation_id) : null,
    primary: primaryPii
      ? {
          profileId: primaryPii.profileId ?? null,
          name: primaryPii.name ?? null,
          shortName: primaryPii.shortName ?? null,
          birthDate: primaryPii.birthDate ?? null,
          birthTime: primaryPii.birthTime ?? null,
          birthCity: primaryPii.birthCity ?? null,
          birthState: primaryPii.birthState ?? null,
          birthCountry: primaryPii.birthCountry ?? null,
          currentCity: primaryPii.currentCity ?? null,
          currentState: primaryPii.currentState ?? null,
          currentCountry: primaryPii.currentCountry ?? null,
          latitude: primaryPii.latitude ?? null,
          longitude: primaryPii.longitude ?? null,
        }
      : null,
    partner: partnerPii
      ? {
          profileId: partnerPii.profileId ?? null,
          name: partnerPii.name ?? null,
          shortName: partnerPii.shortName ?? null,
          birthDate: partnerPii.birthDate ?? null,
          birthTime: partnerPii.birthTime ?? null,
          birthCity: partnerPii.birthCity ?? null,
          birthState: partnerPii.birthState ?? null,
          birthCountry: partnerPii.birthCountry ?? null,
          currentCity: partnerPii.currentCity ?? null,
          currentState: partnerPii.currentState ?? null,
          currentCountry: partnerPii.currentCountry ?? null,
          latitude: partnerPii.latitude ?? null,
          longitude: partnerPii.longitude ?? null,
        }
      : null,
  };

  const lifecycle = deriveOrderLifecycleState(
    orderRow as Parameters<typeof deriveOrderLifecycleState>[0]
  );
  const checkpointInventory = buildCheckpointInventoryFromRow(orderRow);
  const orderMeta = buildOrderMetaFromRow(orderRow);

  // Never 404 when the order exists! Synthesize honest live/legacy fallback trace.
  if (!traceRes.data || !traceRes.data.trace_json || typeof traceRes.data.trace_json !== 'object') {
    const fallbackTrace = buildLiveOrFallbackOrderTrace(orderRow, {
      productName: catalogRec?.name,
      productSlug: catalogRec?.slug ?? null,
      profile: primaryProfile,
      partnerProfile,
      reconciliation,
      traceStorageMissing,
    });
    const scrubbedFallback = scrubReportOrderTraceSecrets(fallbackTrace, getOperationalSecretValues());
    return {
      ok: true,
      trace: scrubbedFallback,
      metadata: {
        id: `live-fallback-${trimmedId}`,
        report_order_id: trimmedId,
        schema_version: 'ic_order_trace.1.0',
        final_status: scrubbedFallback.finalStatus,
        is_final: false,
        attempt_number: Math.max(1, orderMeta.attemptCount || 1),
        error_code: null,
        retention_expires_at: null,
        captured_at: scrubbedFallback.capturedAt,
        updated_at: scrubbedFallback.lastPersistedProgressAt ?? null,
        is_fallback: true,
      },
      piiContext,
    };
  }

  const rowData = traceRes.data;
  const rawStored = rowData.trace_json as ReportOrderTrace;
  const storedIsFinal =
    typeof rowData.is_final === 'boolean'
      ? rowData.is_final
      : rawStored.isFinal === true ||
        String(rowData.final_status || '') === 'completed' ||
        String(rowData.final_status || '') === 'failed';

  const enrichedTrace: ReportOrderTrace = {
    ...rawStored,
    consultationRef: rawStored.consultationRef || resolveConsultationRef(orderRow),
    isFinal: storedIsFinal,
    attemptNumber:
      typeof rowData.attempt_number === 'number'
        ? rowData.attempt_number
        : rawStored.attemptNumber ?? Math.max(1, orderMeta.attemptCount || 1),
    lifecycleState: lifecycle.lifecycleState,
    stale: lifecycle.isStale,
    staleReason: lifecycle.staleReason,
    lastPersistedProgressAt:
      orderMeta.lastProgressAt ||
      (rowData.updated_at ? String(rowData.updated_at) : null) ||
      rawStored.lastPersistedProgressAt ||
      (rowData.captured_at ? String(rowData.captured_at) : null),
    costIsPartial: lifecycle.costDisplayState === 'partial',
    costDisplayState: lifecycle.costDisplayState,
    checkpointInventory,
    reconciliation,
    orderMeta,
    integritySummary: buildIntegritySummaryFromOrder(
      orderRow,
      rawStored.finalMarkdown,
      false,
      null
    ),
    isLegacyFallback: false,
    fallbackNotice: null,
  };

  const scrubbed = scrubReportOrderTraceSecrets(enrichedTrace, getOperationalSecretValues());

  return {
    ok: true,
    trace: scrubbed,
    metadata: {
      id: String(rowData.id),
      report_order_id: String(rowData.report_order_id),
      schema_version: String(rowData.schema_version || 'ic_order_trace.1.0'),
      final_status: String(rowData.final_status || 'unknown'),
      is_final: storedIsFinal,
      attempt_number: enrichedTrace.attemptNumber ?? 1,
      error_code: rowData.error_code ? String(rowData.error_code) : null,
      retention_expires_at: rowData.retention_expires_at ? String(rowData.retention_expires_at) : null,
      captured_at: String(rowData.captured_at || ''),
      updated_at: rowData.updated_at ? String(rowData.updated_at) : null,
      is_fallback: false,
    },
    piiContext,
  };
}

router.get('/orders/:id/trace', async (req: AuthenticatedRequest, res) => {
  const result = await fetchScrubbedOrderTraceRow(String(req.params.id || ''));
  if (result.ok === false) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    trace: result.trace,
    metadata: result.metadata,
  });
});

router.get('/orders/:id/trace/download', async (req: AuthenticatedRequest, res) => {
  const orderId = String(req.params.id || '');
  const modeParam = String(req.query.mode || 'full').trim().toLowerCase();
  const isDiagnosticSummary =
    modeParam === 'diagnostic-summary' ||
    modeParam === 'diagnostic_summary' ||
    modeParam === 'summary';
  const isPrivacySafe =
    !isDiagnosticSummary &&
    (modeParam === 'privacy-safe' || modeParam === 'privacy_safe');

  const result = await fetchScrubbedOrderTraceRow(orderId);
  if (result.ok === false) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  const safeFileId = orderId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'order';
  const payload = isDiagnosticSummary
    ? buildReportOrderDiagnosticSummary(result.trace, {
        metadata: {
          is_final: result.metadata.is_final,
          error_code: result.metadata.error_code,
        },
        extraSecrets: getOperationalSecretValues(),
      })
    : isPrivacySafe
      ? sanitizeReportOrderTracePrivacySafe(
          result.trace,
          result.piiContext,
          getOperationalSecretValues()
        )
      : result.trace;
  const filename = isDiagnosticSummary
    ? `order-trace-${safeFileId}-diagnostic-summary.json`
    : isPrivacySafe
      ? `order-trace-${safeFileId}-privacy-safe.json`
      : `order-trace-${safeFileId}.json`;

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(JSON.stringify(payload, null, 2));
});

router.post('/orders/:id/retry', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const override = req.body?.override === true;
  let hasRecoveryHoldColumn = true;
  let orderRes = await supabaseAdmin
    .from('report_orders')
    .select('id, status, refunded_at, astrology_mode, max_attempts, recovery_hold')
    .eq('id', req.params.id)
    .maybeSingle();

  if (orderRes.error && isMissingColOrTableError(orderRes.error)) {
    hasRecoveryHoldColumn = false;
    orderRes = (await supabaseAdmin
      .from('report_orders')
      .select('id, status, refunded_at, astrology_mode, max_attempts')
      .eq('id', req.params.id)
      .maybeSingle()) as typeof orderRes;
  }

  const order = orderRes.data as
    | {
        id: string;
        status: string;
        refunded_at: string | null;
        astrology_mode?: string | null;
        max_attempts?: number | null;
        recovery_hold?: boolean | null;
      }
    | null;

  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  if (String(order.astrology_mode || '').toLowerCase() === 'western') {
    res.status(400).json({
      code: 'VEDIC_ONLY_REPORT',
      error:
        'Historical Western orders are preserved for inspection and follow-up chat, but new execution or retry is disabled under Instant Clarity Vedic-exclusive policy.',
    });
    return;
  }

  if (order.recovery_hold === true && !override) {
    res.status(409).json({
      code: 'RECOVERY_HOLD_ACTIVE',
      error: 'Order is on operator recovery hold. Pass explicit override to retry.',
    });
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

  const updatePayload: Record<string, unknown> = {
    status: 'queued',
    lease_owner: null,
    lease_expires_at: null,
    attempt_count: 0,
    error_message: null,
    progress_step: 'Queued for manual admin retry',
    updated_at: new Date().toISOString(),
  };
  if (hasRecoveryHoldColumn) {
    updatePayload.lease_token = null;
    if (override && order.recovery_hold === true) {
      updatePayload.recovery_hold = false;
      updatePayload.recovery_hold_reason = null;
      updatePayload.recovery_hold_at = null;
    }
  }

  const { error: updErr } = await supabaseAdmin
    .from('report_orders')
    .update(updatePayload)
    .eq('id', order.id);

  if (updErr) {
    res.status(500).json({ error: updErr.message || 'Failed to queue retry' });
    return;
  }

  const appOrigin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const mode = order.astrology_mode === 'western' ? 'western' : 'vedic';
  const dispatchOutcome = await enqueueReportOrderAsync(String(order.id), appOrigin, mode, 'admin_retry');

  res.json({
    ok: true,
    orderId: order.id,
    consultationRef: resolveConsultationRef({ id: String(order.id) }),
    status: 'queued',
    dispatchOutcome,
  });
});

router.post('/orders/:id/refund', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const actorId = typeof req.appUser?.id === 'string' && req.appUser.id.trim() ? req.appUser.id.trim() : null;
  if (!actorId) {
    res.status(401).json({
      code: 'ADMIN_ACTOR_REQUIRED',
      error: 'Authenticated administrator identity is required to issue a refund.',
    });
    return;
  }

  const reason =
    typeof req.body?.reason === 'string' && req.body.reason.trim()
      ? req.body.reason.trim().slice(0, 240)
      : 'Manual administrator refund';

  const nowIso = new Date().toISOString();
  const { data: rpcData, error: rpcErr } = await supabaseAdmin.rpc('refund_report_order_atomic', {
    p_order_id: req.params.id,
    p_reason: reason,
    p_progress_step: 'Refunded by administrator',
    p_refunded_at: nowIso,
    p_allow_completed: true,
    p_expected_lease_token: null,
    p_expected_attempt_count: null,
    p_is_admin_override: true,
    p_actor_id: actorId,
  });

  if (rpcErr || !rpcData || typeof rpcData !== 'object') {
    logger.error('[adminInstantClarity] Atomic refund RPC failed (no fallback)', {
      orderId: req.params.id,
      actorId,
      code: rpcErr?.code,
      error: rpcErr?.message,
    });
    res.status(500).json({
      error:
        rpcErr?.code === '42883'
          ? 'Atomic refund database function is unavailable. Apply Migration 057 before issuing refunds.'
          : 'Atomic refund failed — no credits were granted and no refund was recorded. Please retry.',
    });
    return;
  }

  const result = rpcData as Record<string, unknown>;
  const outcome = String(result.outcome || '');

  if (result.ok !== true) {
    if (outcome === 'not_found') {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (outcome === 'admin_actor_required') {
      res.status(401).json({
        code: 'ADMIN_ACTOR_REQUIRED',
        error: String(result.error || 'Authenticated administrator identity is required.'),
      });
      return;
    }
    if (outcome === 'test_order_blocked') {
      res.status(400).json({
        code: 'TEST_ORDER_NO_REFUND',
        error: 'Admin test orders are credit-free and cannot be refunded.',
      });
      return;
    }
    if (outcome === 'already_refunded') {
      res.status(409).json({
        code: 'ALREADY_REFUNDED',
        error: 'Credits have already been refunded for this order.',
        refundedAt: result.refunded_at ?? null,
        refundTxId: result.refund_tx_id ?? null,
      });
      return;
    }
    if (
      outcome === 'recovery_hold_active' ||
      outcome === 'currently_processing' ||
      outcome === 'already_cancelled' ||
      outcome === 'already_completed' ||
      outcome === 'debit_unverified' ||
      outcome === 'debit_cap_exceeded' ||
      outcome === 'stale_lease_token' ||
      outcome === 'stale_attempt_count'
    ) {
      res.status(409).json({
        code: outcome.toUpperCase(),
        error: String(result.error || 'Order cannot be refunded in its current state.'),
      });
      return;
    }
    res.status(500).json({
      code: outcome ? outcome.toUpperCase() : 'REFUND_FAILED',
      error: String(result.error || 'Refund failed — no credits were granted.'),
    });
    return;
  }

  res.json({
    ok: true,
    orderId: result.order_id ?? req.params.id,
    outcome,
    refundTxId: result.refund_tx_id ?? null,
    creditsRefunded: Number(result.credits_refunded ?? 0),
    balanceAfter: typeof result.balance_after === 'number' ? result.balance_after : null,
    refundedAt: result.refunded_at ?? nowIso,
    actorId,
  });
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

  const [eventsRes, ordersResRaw, catalogRes] = await Promise.all([
    supabaseAdmin
      .from('instant_clarity_events')
      .select('event_name, topic_slug, product_slug, step_name, intent_tag, created_at')
      .gte('created_at', sinceIso)
      .limit(10000),
    supabaseAdmin
      .from('report_orders')
      .select('id, report_catalog_id, status, credits_charged, is_test_order, generation_cost_usd, refunded_at, linked_conversation_id, created_at')
      .gte('created_at', sinceIso)
      .limit(5000),
    supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name'),
  ]);

  let ordersRes = ordersResRaw;
  if (ordersRes.error && isMissingColOrTableError(ordersRes.error)) {
    ordersRes = (await supabaseAdmin
      .from('report_orders')
      .select('id, report_catalog_id, status, credits_charged, generation_cost_usd, refunded_at, linked_conversation_id, created_at')
      .gte('created_at', sinceIso)
      .limit(5000)) as typeof ordersResRaw;
  }

  const events = (!eventsRes.error && Array.isArray(eventsRes.data) ? eventsRes.data : []) as Array<{
    event_name: string;
    topic_slug?: string | null;
    product_slug?: string | null;
    step_name?: string | null;
    intent_tag?: string | null;
  }>;
  const allOrders = (!ordersRes.error && Array.isArray(ordersRes.data) ? ordersRes.data : []) as Array<{
    id: string;
    report_catalog_id: string;
    status: string;
    credits_charged?: number | null;
    is_test_order?: boolean | null;
    generation_cost_usd?: number | null;
    refunded_at?: string | null;
    linked_conversation_id?: string | null;
  }>;
  // Strictly exclude Admin credit-free test orders from commercial revenue & funnel metrics
  const orders = allOrders.filter((o) => o.is_test_order !== true);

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

// ─── g) Global Instant Clarity Settings (Admin-only, Prompt Library slugs only) ─

interface ResolvedPromptRef {
  slug: string;
  exists: boolean;
  display_name: string | null;
  category: string | null;
  version: number | null;
  is_active: boolean | null;
  updated_at: string | null;
}

const GLOBAL_SETTINGS_PROMPT_KEYS: Array<keyof InstantClarityGlobalSettings> = [
  'master_prompt_slug',
  'general_modifier_slug',
  'temporal_modifier_slug',
  'comprehensive_modifier_slug',
  'default_output_format_slug',
  'verification_prompt_slug',
  'autocorrect_prompt_slug',
];

async function resolveGlobalSettingsPromptRefs(
  settings: InstantClarityGlobalSettings
): Promise<Record<string, ResolvedPromptRef>> {
  const slugs = Array.from(
    new Set(
      GLOBAL_SETTINGS_PROMPT_KEYS.map((key) => settings[key])
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .map((v) => v.trim())
    )
  );

  const resolved: Record<string, ResolvedPromptRef> = {};
  for (const slug of slugs) {
    resolved[slug] = {
      slug,
      exists: false,
      display_name: null,
      category: null,
      version: null,
      is_active: null,
      updated_at: null,
    };
  }

  if (slugs.length === 0) return resolved;

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return resolved;

  try {
    const { data, error } = await supabaseAdmin
      .from('system_prompts')
      .select('slug, display_name, category, version, is_active, updated_at')
      .in('slug', slugs);

    if (error || !Array.isArray(data)) {
      if (error) {
        logger.warn('Failed to resolve Instant Clarity prompt metadata', {
          code: error.code,
          message: error.message,
        });
      }
      return resolved;
    }

    for (const row of data as Array<{
      slug: string;
      display_name?: string | null;
      category?: string | null;
      version?: number | null;
      is_active?: boolean | null;
      updated_at?: string | null;
    }>) {
      if (!row.slug) continue;
      resolved[row.slug] = {
        slug: row.slug,
        exists: true,
        display_name: row.display_name ?? null,
        category: row.category ?? null,
        version: typeof row.version === 'number' ? row.version : null,
        is_active: typeof row.is_active === 'boolean' ? row.is_active : null,
        updated_at: row.updated_at ?? null,
      };
    }
  } catch (err) {
    logger.warn('Unexpected error resolving Instant Clarity prompt metadata', {
      message: err instanceof Error ? err.message : String(err),
    });
  }

  return resolved;
}

router.get('/settings', async (_req: AuthenticatedRequest, res) => {
  const settings = await getInstantClarityGlobalSettings();
  const resolvedPrompts = await resolveGlobalSettingsPromptRefs(settings);
  res.json({
    settings,
    resolvedPrompts,
    defaults: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  });
});

router.put('/settings', async (req: AuthenticatedRequest, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const candidate =
    body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
      ? body.settings
      : body;
  const adminUserId = req.appUser?.id || req.authUser?.id || null;

  const result = await saveInstantClarityGlobalSettings(candidate, adminUserId);
  if (result.ok === false) {
    res.status(503).json({ error: result.error });
    return;
  }

  invalidateInstantClarityCatalogCache();
  const resolvedPrompts = await resolveGlobalSettingsPromptRefs(result.settings);
  res.json({
    ok: true,
    settings: result.settings,
    resolvedPrompts,
  });
});

export default router;

