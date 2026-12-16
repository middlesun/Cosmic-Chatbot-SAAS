import { Router } from 'express';
import type { KnowledgeApplicabilityClause } from '../../lib/knowledgeTypes';
import {
  LIFE_PORTRAIT_ILLUSTRATION_REGISTRY,
  type LifePortraitAdminConfig,
  type LifePortraitDomainKey,
  type LifePortraitSectionKind,
  type LifePortraitTopicAdminRecord,
} from '../../lib/lifePortraitTypes';
import { logger } from '../lib/logger';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import type { AuthenticatedRequest } from '../middleware/auth';
import { extractVedicChartFacts } from '../services/knowledgeProfileMatcher';
import {
  buildDiscoveryBlueprint,
  evaluateTopicApplicabilityClauses,
} from '../services/lifePortrait/discoveryBlueprint';
import { loadChris4ChartServerOnly } from '../services/lifePortrait/prototypeFixtures';
import { createSupabaseLifePortraitRepository } from '../services/lifePortrait/repository';
import { isRetiredOpenRouterModel } from '../services/enginePromptDefaults';
import {
  getConsultationModelAsync,
  isOpenRouterConfiguredAsync,
} from '../services/openrouter';
import {
  getLifePortraitConfig,
  getPromptRecipes,
  invalidateLifePortraitConfigCache,
  sanitizeLifePortraitConfig,
  savePlatformSetting,
} from '../services/platformSettings';

const router = Router();

// Defense-in-depth admin guard (also mounted behind requireAuth, requireAdmin in admin.ts)
router.use((req: AuthenticatedRequest, res, next) => {
  if (!req.appUser?.is_admin) {
    res.status(403).json({ error: 'Admin access required.', code: 'ADMIN_LAB_FORBIDDEN' });
    return;
  }
  next();
});

const VALID_DOMAINS = new Set<LifePortraitDomainKey>([
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
]);

const VALID_CATEGORIES = new Set<LifePortraitSectionKind>([
  'overview',
  'foundational',
  'pattern',
]);

const VALID_CLAUSE_KINDS = new Set<KnowledgeApplicabilityClause['kind']>([
  'planet',
  'sign',
  'house',
  'ascendant',
  'ascendant_nakshatra',
  'planet_house',
  'planet_sign',
  'sign_house',
  'ascendant_lord',
  'house_lordship',
  'nakshatra',
  'nakshatra_pada',
  'planet_nakshatra',
  'condition',
  'conjunction',
  'aspect',
  'exchange',
  'dispositor',
  'yoga_dosha',
  'divisional_concept',
  'divisional_placement',
  'divisional_ascendant',
  'divisional_lordship',
  'divisional_conjunction',
  'mahadasha',
  'mahadasha_antardasha',
  'jaimini',
  'ashtakavarga',
  'kp',
  'transit',
  'concept',
  'cross_varga_lord',
  'varga_lord_d1_nakshatra',
  'karaka_in_varga',
  'aspect_relationship',
  'special_condition',
]);

const TOPIC_COLS =
  'id, slug, domain_key, category, title, short_hook, applicability_clauses_jsonb, priority_weight, illustration_key, prompt_instruction_override, model_override, is_active, sort_order';

function isValidClauseObject(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  return typeof obj.kind === 'string' && VALID_CLAUSE_KINDS.has(obj.kind as KnowledgeApplicabilityClause['kind']);
}

export function validateTopicApplicabilityPayload(raw: unknown): {
  ok: boolean;
  value: Record<string, unknown>;
  error?: string;
} {
  if (raw == null || raw === '') {
    return { ok: true, value: {} };
  }
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: true, value: {} };
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, value: {}, error: 'Applicability clauses must be valid JSON.' };
    }
  }

  if (Array.isArray(parsed)) {
    for (let i = 0; i < parsed.length; i++) {
      if (!isValidClauseObject(parsed[i])) {
        return {
          ok: false,
          value: {},
          error: `Clause at index ${i} must have a valid KnowledgeApplicabilityClause kind.`,
        };
      }
    }
    return { ok: true, value: { clauses: parsed, matchMode: 'all' } };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, value: {}, error: 'Applicability clauses must be a JSON object or array.' };
  }

  const obj = parsed as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length === 0 || obj.alwaysInclude === true || obj.always === true) {
    return { ok: true, value: obj };
  }

  if (typeof obj.kind === 'string') {
    if (!isValidClauseObject(obj)) {
      return { ok: false, value: {}, error: `Unsupported applicability clause kind "${obj.kind}".` };
    }
    return { ok: true, value: obj };
  }

  if (Array.isArray(obj.clauses)) {
    for (let i = 0; i < obj.clauses.length; i++) {
      if (!isValidClauseObject(obj.clauses[i])) {
        return {
          ok: false,
          value: {},
          error: `Clause at index ${i} in clauses[] has an invalid kind.`,
        };
      }
    }
    return {
      ok: true,
      value: {
        clauses: obj.clauses,
        matchMode: obj.matchMode === 'any' ? 'any' : 'all',
      },
    };
  }

  const req = Array.isArray(obj.requiredClauses) ? obj.requiredClauses : null;
  const anyOf = Array.isArray(obj.anyOfClauses) ? obj.anyOfClauses : null;
  if (req || anyOf) {
    if (req) {
      for (const c of req) {
        if (!isValidClauseObject(c)) {
          return { ok: false, value: {}, error: 'Invalid clause inside requiredClauses.' };
        }
      }
    }
    if (anyOf) {
      for (const c of anyOf) {
        if (!isValidClauseObject(c)) {
          return { ok: false, value: {}, error: 'Invalid clause inside anyOfClauses.' };
        }
      }
    }
    return { ok: true, value: obj };
  }

  return {
    ok: false,
    value: {},
    error: 'Provide {}, a clause object with "kind", or { clauses: [...], matchMode: "all" | "any" }.',
  };
}

function checkSubmittedModelsNotRetired(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const models =
    obj.stageModels && typeof obj.stageModels === 'object'
      ? (obj.stageModels as Record<string, unknown>)
      : {};
  for (const field of ['overviewModelId', 'discoveryEssayModelId', 'verificationModelId']) {
    const val = models[field];
    if (typeof val === 'string' && val.trim() && isRetiredOpenRouterModel(val.trim())) {
      return `Model "${val.trim()}" is retired on OpenRouter and cannot be assigned to ${field}.`;
    }
  }
  return null;
}

/**
 * GET /api/admin/life-portrait/config
 */
router.get('/config', async (_req: AuthenticatedRequest, res) => {
  try {
    const db = getSupabaseAdmin();
    const [config, promptRecipes, consultationModel, openrouterReady, topicsRes] = await Promise.all([
      getLifePortraitConfig(),
      getPromptRecipes().catch(() => []),
      getConsultationModelAsync().catch(() => ''),
      isOpenRouterConfiguredAsync().catch(() => false),
      db
        ? db.from('life_portrait_topics').select(TOPIC_COLS).order('sort_order', { ascending: true })
        : Promise.resolve({ data: [], error: null }),
    ]);

    const topics =
      !topicsRes.error && Array.isArray(topicsRes.data)
        ? (topicsRes.data as unknown as LifePortraitTopicAdminRecord[])
        : [];

    res.json({
      config,
      topics,
      illustrations: LIFE_PORTRAIT_ILLUSTRATION_REGISTRY,
      promptRecipes: promptRecipes.map((r) => ({
        slug: r.slug,
        name: r.name,
        target_type: r.target_type,
        is_active: r.is_active,
      })),
      aiRuntime: {
        consultationModel,
        openrouterReady,
      },
    });
  } catch (err) {
    logger.error('[admin/life-portrait] Failed GET /config', { error: err });
    res.status(500).json({ error: 'Failed to load Life Portrait admin configuration.' });
  }
});

/**
 * PUT /api/admin/life-portrait/config
 */
router.put('/config', async (req: AuthenticatedRequest, res) => {
  try {
    const candidate = req.body?.config ?? req.body;
    const retiredErr = checkSubmittedModelsNotRetired(candidate);
    if (retiredErr) {
      res.status(400).json({ error: retiredErr });
      return;
    }

    const sanitized = sanitizeLifePortraitConfig(candidate);
    const saveRes = await savePlatformSetting(
      'life_portrait_config',
      sanitized,
      req.appUser?.id ?? null
    );
    if (!saveRes.ok) {
      res.status(500).json({ error: saveRes.error || 'Failed to save Life Portrait configuration.' });
      return;
    }
    invalidateLifePortraitConfigCache();
    res.json({ ok: true, config: sanitized });
  } catch (err) {
    logger.error('[admin/life-portrait] Failed PUT /config', { error: err });
    res.status(500).json({ error: 'Failed to update Life Portrait configuration.' });
  }
});

/**
 * POST /api/admin/life-portrait/topics
 */
router.post('/topics', async (req: AuthenticatedRequest, res) => {
  const db = getSupabaseAdmin();
  if (!db) {
    res.status(503).json({ error: 'Supabase admin client unavailable.' });
    return;
  }

  try {
    const slug = typeof req.body?.slug === 'string'
      ? req.body.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
      : '';
    const domainKey = String(req.body?.domain_key || '').trim() as LifePortraitDomainKey;
    const category = String(req.body?.category || 'pattern').trim() as LifePortraitSectionKind;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const shortHook = typeof req.body?.short_hook === 'string' ? req.body.short_hook.trim() : '';

    if (!slug || !VALID_DOMAINS.has(domainKey) || !VALID_CATEGORIES.has(category) || !title) {
      res.status(400).json({
        error: 'Valid slug, domain_key, category, and title are required.',
      });
      return;
    }

    const modelOverrideRaw =
      typeof req.body?.model_override === 'string' && req.body.model_override.trim()
        ? req.body.model_override.trim()
        : null;
    if (modelOverrideRaw && isRetiredOpenRouterModel(modelOverrideRaw)) {
      res.status(400).json({ error: `Model "${modelOverrideRaw}" is retired on OpenRouter.` });
      return;
    }

    const clauseValidation = validateTopicApplicabilityPayload(req.body?.applicability_clauses_jsonb);
    if (!clauseValidation.ok) {
      res.status(400).json({ error: clauseValidation.error || 'Invalid applicability clauses.' });
      return;
    }

    const priorityWeight = Number.isFinite(Number(req.body?.priority_weight))
      ? Math.max(1, Math.min(100, Math.round(Number(req.body.priority_weight))))
      : 50;
    const sortOrder = Number.isFinite(Number(req.body?.sort_order))
      ? Math.max(0, Math.min(9999, Math.round(Number(req.body.sort_order))))
      : 100;

    const { data, error } = await db
      .from('life_portrait_topics')
      .insert({
        slug,
        domain_key: domainKey,
        category,
        title: title.slice(0, 160),
        short_hook: shortHook.slice(0, 400),
        applicability_clauses_jsonb: clauseValidation.value,
        priority_weight: priorityWeight,
        illustration_key:
          typeof req.body?.illustration_key === 'string' && req.body.illustration_key.trim()
            ? req.body.illustration_key.trim().slice(0, 64)
            : `domain-${domainKey}`,
        prompt_instruction_override:
          typeof req.body?.prompt_instruction_override === 'string' &&
          req.body.prompt_instruction_override.trim()
            ? req.body.prompt_instruction_override.trim().slice(0, 4000)
            : null,
        model_override: modelOverrideRaw,
        is_active: req.body?.is_active !== false,
        sort_order: sortOrder,
      })
      .select(TOPIC_COLS)
      .single();

    if (error || !data) {
      res.status(400).json({ error: error?.message || 'Failed to create topic.' });
      return;
    }

    res.status(201).json({ topic: data });
  } catch (err) {
    logger.error('[admin/life-portrait] Failed POST /topics', { error: err });
    res.status(500).json({ error: 'Unable to create topic.' });
  }
});

/**
 * PUT /api/admin/life-portrait/topics/:id
 */
router.put('/topics/:id', async (req: AuthenticatedRequest, res) => {
  const db = getSupabaseAdmin();
  if (!db) {
    res.status(503).json({ error: 'Supabase admin client unavailable.' });
    return;
  }

  const topicId = String(req.params.id || '').trim();
  if (!topicId) {
    res.status(400).json({ error: 'Topic ID is required.' });
    return;
  }

  try {
    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof req.body?.domain_key === 'string') {
      const dk = req.body.domain_key.trim() as LifePortraitDomainKey;
      if (!VALID_DOMAINS.has(dk)) {
        res.status(400).json({ error: 'Invalid domain_key.' });
        return;
      }
      patch.domain_key = dk;
    }

    if (typeof req.body?.category === 'string') {
      const cat = req.body.category.trim() as LifePortraitSectionKind;
      if (!VALID_CATEGORIES.has(cat)) {
        res.status(400).json({ error: 'Invalid category.' });
        return;
      }
      patch.category = cat;
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      patch.title = req.body.title.trim().slice(0, 160);
    }
    if (typeof req.body?.short_hook === 'string') {
      patch.short_hook = req.body.short_hook.trim().slice(0, 400);
    }
    if ('applicability_clauses_jsonb' in (req.body || {})) {
      const clauseValidation = validateTopicApplicabilityPayload(req.body.applicability_clauses_jsonb);
      if (!clauseValidation.ok) {
        res.status(400).json({ error: clauseValidation.error || 'Invalid applicability clauses.' });
        return;
      }
      patch.applicability_clauses_jsonb = clauseValidation.value;
    }
    if (req.body?.priority_weight !== undefined) {
      patch.priority_weight = Math.max(
        1,
        Math.min(100, Math.round(Number(req.body.priority_weight) || 50))
      );
    }
    if (req.body?.sort_order !== undefined) {
      patch.sort_order = Math.max(0, Math.min(9999, Math.round(Number(req.body.sort_order) || 100)));
    }
    if (typeof req.body?.illustration_key === 'string' && req.body.illustration_key.trim()) {
      patch.illustration_key = req.body.illustration_key.trim().slice(0, 64);
    }
    if ('prompt_instruction_override' in (req.body || {})) {
      patch.prompt_instruction_override =
        typeof req.body.prompt_instruction_override === 'string' &&
        req.body.prompt_instruction_override.trim()
          ? req.body.prompt_instruction_override.trim().slice(0, 4000)
          : null;
    }
    if ('model_override' in (req.body || {})) {
      const m =
        typeof req.body.model_override === 'string' && req.body.model_override.trim()
          ? req.body.model_override.trim()
          : null;
      if (m && isRetiredOpenRouterModel(m)) {
        res.status(400).json({ error: `Model "${m}" is retired on OpenRouter.` });
        return;
      }
      patch.model_override = m;
    }
    if (typeof req.body?.is_active === 'boolean') {
      patch.is_active = req.body.is_active;
    }

    const { data, error } = await db
      .from('life_portrait_topics')
      .update(patch)
      .eq('id', topicId)
      .select(TOPIC_COLS)
      .single();

    if (error || !data) {
      res.status(400).json({ error: error?.message || 'Failed to update topic.' });
      return;
    }
    res.json({ topic: data });
  } catch (err) {
    logger.error('[admin/life-portrait] Failed PUT /topics/:id', { error: err });
    res.status(500).json({ error: 'Unable to update topic.' });
  }
});

/**
 * DELETE /api/admin/life-portrait/topics/:id
 */
router.delete('/topics/:id', async (req: AuthenticatedRequest, res) => {
  const db = getSupabaseAdmin();
  if (!db) {
    res.status(503).json({ error: 'Supabase admin client unavailable.' });
    return;
  }

  const topicId = String(req.params.id || '').trim();
  if (!topicId) {
    res.status(400).json({ error: 'Topic ID is required.' });
    return;
  }

  try {
    const { error } = await db.from('life_portrait_topics').delete().eq('id', topicId);
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.json({ ok: true, id: topicId });
  } catch (err) {
    logger.error('[admin/life-portrait] Failed DELETE /topics/:id', { error: err });
    res.status(500).json({ error: 'Unable to delete topic.' });
  }
});

/**
 * POST /api/admin/life-portrait/blueprint-preview
 * Zero-cost deterministic dry-run against Chris 4 fixture or an existing profileId.
 * Returns strictly scrubbed metadata (no birth dates, times, or lat/lon coordinates).
 */
router.post('/blueprint-preview', async (req: AuthenticatedRequest, res) => {
  try {
    const profileIdRaw =
      typeof req.body?.profileId === 'string' ? req.body.profileId.trim() : 'reference';
    const isReferenceFixture =
      !profileIdRaw ||
      profileIdRaw === 'reference' ||
      profileIdRaw === 'prototype:reference' ||
      profileIdRaw === 'chris4' ||
      profileIdRaw === 'prototype:chris4';

    let chart;
    let label = 'Reference Chart (Verified Fixture)';
    if (isReferenceFixture) {
      chart = loadChris4ChartServerOnly();
    } else {
      const repo = createSupabaseLifePortraitRepository();
      const loaded = await repo.loadProfileChartPayload(profileIdRaw);
      if (!loaded) {
        res.status(404).json({ error: 'Profile not found for preview.' });
        return;
      }
      if (!loaded.chart_json) {
        res.status(400).json({ error: 'Profile does not have a compiled Vedic chart yet.' });
        return;
      }
      chart = loaded.chart_json;
      label = loaded.short_name || loaded.name || 'Chart Profile';
    }

    const db = getSupabaseAdmin();
    let topics: LifePortraitTopicAdminRecord[] = [];
    if (db) {
      const { data } = await db
        .from('life_portrait_topics')
        .select(TOPIC_COLS)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (Array.isArray(data)) {
        topics = data as unknown as LifePortraitTopicAdminRecord[];
      }
    }

    const cfg: LifePortraitAdminConfig = req.body?.configOverride
      ? sanitizeLifePortraitConfig(req.body.configOverride)
      : await getLifePortraitConfig();

    const facts = extractVedicChartFacts(chart);
    const matchedTopicSlugs = topics
      .filter((t) => evaluateTopicApplicabilityClauses(t.applicability_clauses_jsonb, facts))
      .map((t) => t.slug);

    const blueprint = buildDiscoveryBlueprint(chart, {
      label,
      unlockedDomains: ['life'],
      complimentaryDomains: ['life'],
      topics,
      adminConfig: cfg,
    });

    res.json({
      profileId: isReferenceFixture ? 'reference' : profileIdRaw,
      totalTopicsEvaluated: topics.length,
      matchedTopicSlugs,
      blueprint,
    });
  } catch (err) {
    logger.error('[admin/life-portrait] Failed POST /blueprint-preview', { error: err });
    res.status(500).json({ error: 'Unable to build deterministic blueprint preview.' });
  }
});

export default router;
