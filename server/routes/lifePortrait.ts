import { Router } from 'express';
import { requireAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../lib/logger';
import {
  createOpenRouterCompletion,
  getConsultationModelAsync,
  isOpenRouterConfiguredAsync,
  safeExtractJson,
} from '../services/openrouter';
import { buildNatalTruthDossierLayerA } from '../services/natalDossierDeterministic';
import type {
  LifePortraitArticle,
  LifePortraitDomainKey,
  LifePortraitPreviewGenerateResponse,
} from '../../lib/lifePortraitTypes';
import {
  getChris4PrototypePayload,
  loadChris4ChartServerOnly,
} from '../services/lifePortrait/prototypeFixtures';
import { getLifePortraitConfig } from '../services/platformSettings';
import {
  createSupabaseLifePortraitRepository,
  LifePortraitRepoError,
} from '../services/lifePortrait/repository';
import {
  getLifePortraitProfileView,
  LifePortraitHttpError,
  refreshProfileBlueprint,
  retryDomainGeneration,
  unlockDomainAndStartGeneration,
} from '../services/lifePortrait/entitlements';
import { createSupabaseToolkitRepository } from '../services/orchestration/supabaseToolkitRepo';
import { AnalyticalToolkitGateway } from '../services/analyticalToolkit/gateway';

const router = Router();

const VALID_DOMAINS = new Set<LifePortraitDomainKey>([
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
]);

function handleRouteError(
  res: any,
  err: unknown,
  fallbackMessage: string,
  meta?: { stage: string; profileId?: string; domainKey?: string }
) {
  if (err instanceof LifePortraitHttpError) {
    if (err.status >= 500) {
      logger.error('[life-portrait] Route error', {
        stage: meta?.stage || 'unknown',
        profileId: meta?.profileId,
        domainKey: meta?.domainKey,
        status: err.status,
        code: err.code,
        message: err.message,
      });
    }
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  if (err instanceof LifePortraitRepoError) {
    logger.error('[life-portrait] Repository error', {
      stage: err.stage || meta?.stage || 'repository',
      profileId: meta?.profileId,
      domainKey: meta?.domainKey,
      status: err.status,
      code: err.code,
      pgCode: err.pgCode,
      message: err.message,
    });
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  const pgCode =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code || '') : null;
  logger.error('[life-portrait] Unhandled route failure', {
    stage: meta?.stage || 'unknown',
    profileId: meta?.profileId,
    domainKey: meta?.domainKey,
    pgCode,
    message: err instanceof Error ? err.message : String(err),
  });
  res.status(500).json({ error: fallbackMessage, code: 'EDITION_BUILD_FAILED' });
}

/**
 * GET /api/life-portrait/prototype
 * Admin-only editorial showcase backed by the scrubbed offline reference chart.
 * Zero raw birth dates, times, or coordinates leave the server.
 */
router.get('/prototype', requireAdmin, async (_req: AuthenticatedRequest, res) => {
  try {
    const base = getChris4PrototypePayload();
    const [aiPreviewAvailable, lpConfig] = await Promise.all([
      isOpenRouterConfiguredAsync().catch(() => false),
      getLifePortraitConfig().catch(() => null),
    ]);
    res.json({
      ...base,
      aiPreviewAvailable,
      defaultReadingMode: lpConfig?.defaultViewMode ?? 'explore',
    });
  } catch (err) {
    logger.error('[life-portrait/prototype] Failed to assemble Chris 4 prototype', { error: err });
    res.status(500).json({ error: 'Unable to load Life Portrait prototype.' });
  }
});

/**
 * POST /api/life-portrait/prototype/preview-generate
 * Admin-only optional live OpenRouter synthesis check grounded strictly in
 * Chris 4 deterministic Layer A + fact_index URIs. Never mutates DB or credits.
 */
router.post(
  '/prototype/preview-generate',
  requireAdmin,
  async (req: AuthenticatedRequest, res) => {
    try {
      const configured = await isOpenRouterConfiguredAsync();
      if (!configured) {
        res.status(503).json({ error: 'OpenRouter API key is not configured.' });
        return;
      }

      const sectionId =
        typeof req.body?.sectionId === 'string' ? req.body.sectionId.trim() : '';
      const domainKeyRaw =
        typeof req.body?.domainKey === 'string' ? req.body.domainKey.trim() : '';

      if (!sectionId || !VALID_DOMAINS.has(domainKeyRaw as LifePortraitDomainKey)) {
        res.status(400).json({ error: 'Valid domainKey and sectionId are required.' });
        return;
      }

      const domainKey = domainKeyRaw as LifePortraitDomainKey;
      const prototype = getChris4PrototypePayload();
      const domain = prototype.blueprint.domains.find((d) => d.meta.key === domainKey);
      if (!domain) {
        res.status(404).json({ error: 'Domain not found in prototype blueprint.' });
        return;
      }

      const allCards = [
        ...(domain.overviewCard ? [domain.overviewCard] : []),
        ...domain.foundationalCards,
        ...domain.patternCards,
      ];
      const card = allCards.find((c) => c.id === sectionId);
      if (!card) {
        res.status(404).json({ error: 'Section card not found in domain blueprint.' });
        return;
      }

      const chart = loadChris4ChartServerOnly();
      const layerA = buildNatalTruthDossierLayerA(chart);
      const model = await getConsultationModelAsync();

      const relevantFacts = Object.entries(layerA.fact_index)
        .filter(
          ([k]) =>
            card.factRefs.includes(k) ||
            k.startsWith('fact:planet:') ||
            k === 'fact:ascendant'
        )
        .slice(0, 28)
        .reduce<Record<string, string>>((acc, [k, v]) => {
          acc[k] = v;
          return acc;
        }, {});

      const systemPrompt = `You are the Chief Editorial Astrologer for CosmicCouncil Life Portrait ("Modern Observatory Journal" voice).
Write deep, grounded, psychologically incisive Vedic editorial prose without fear-mongering, fatalism, or invented numbers.
Strict epistemic invariants:
1. NEVER invent event probability percentages or overall single scalar scores.
2. Separate supportive factors ("supportPoints") from structural friction ("constraintPoints") — never subtract them into a single verdict.
3. Cite ONLY fact URIs that exist inside the supplied factIndex keys.
4. Pair Sanskrit Jyotish terms (Navamsa, Chalit, Mahadasha, Vipareeta Raja Yoga, Kemadruma Bhanga) cleanly with plain English explanation.
Respond strictly as valid JSON matching:
{
  "openingDropCapLead": "2-3 evocative grounded sentences",
  "bodySections": [
    { "heading": "Subheading", "paragraphs": ["...","..."], "pullQuote": "Optional concise pull quote" }
  ],
  "supportPoints": ["..."],
  "constraintPoints": ["..."],
  "practicalSynthesis": "Actionable grounded counsel",
  "citedFactRefs": ["fact:..."]
}`;

      const userPrompt = `Domain: ${domain.meta.editorialTitle}
Topic Title: ${card.title}
Astrological Signature: ${card.astrologicalSignature}
Deterministic Hook: ${card.summaryHook}
Lagnesh Profile: ${JSON.stringify(layerA.lagnesh_profile)}
Domain Pre-Audits: ${JSON.stringify(layerA.domain_pre_audits)}
Verified Yogas: ${JSON.stringify(layerA.validated_yogas)}
Doshas & Mitigations: ${JSON.stringify(layerA.doshas_and_hidden_risks)}
Allowed Fact Index URIs: ${JSON.stringify(relevantFacts)}`;

      const completion = await createOpenRouterCompletion({
        model,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
        temperature: 0.45,
        maxTokens: 1600,
        jsonMode: true,
      });

      const parsed = safeExtractJson<{
        openingDropCapLead?: string;
        bodySections?: Array<{ heading?: string; paragraphs?: string[]; pullQuote?: string }>;
        supportPoints?: string[];
        constraintPoints?: string[];
        practicalSynthesis?: string;
        citedFactRefs?: string[];
      }>(completion.text, {});

      const rawCited = Array.isArray(parsed.citedFactRefs) ? parsed.citedFactRefs : card.factRefs;
      const verifiedFactRefs: string[] = [];
      const rejectedFactRefs: string[] = [];
      for (const ref of rawCited) {
        if (typeof ref !== 'string') continue;
        if (ref in layerA.fact_index) {
          verifiedFactRefs.push(ref);
        } else {
          rejectedFactRefs.push(ref);
        }
      }

      const article: LifePortraitArticle = {
        id: card.id,
        domainKey,
        sectionKind: card.sectionKind,
        chapterKicker: `${domain.meta.chapterRoman ? `Chapter ${domain.meta.chapterRoman}` : domain.meta.navLabel} · Live AI Preview`,
        title: card.title,
        subtitle: card.subtitle,
        astrologicalSignature: card.astrologicalSignature,
        planetAnchor: card.planetAnchor,
        illustrationKey: card.illustrationKey,
        readMinutesEstimate: card.readMinutesEstimate,
        openingDropCapLead:
          typeof parsed.openingDropCapLead === 'string' && parsed.openingDropCapLead.trim()
            ? parsed.openingDropCapLead.trim()
            : card.summaryHook,
        bodySections:
          Array.isArray(parsed.bodySections) && parsed.bodySections.length > 0
            ? parsed.bodySections.map((sec) => ({
                heading: typeof sec.heading === 'string' ? sec.heading : undefined,
                paragraphs: Array.isArray(sec.paragraphs)
                  ? sec.paragraphs.filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
                  : [],
                pullQuote:
                  typeof sec.pullQuote === 'string' && sec.pullQuote.trim()
                    ? sec.pullQuote.trim()
                    : undefined,
              }))
            : [{ paragraphs: [card.summaryHook] }],
        supportPoints: Array.isArray(parsed.supportPoints)
          ? parsed.supportPoints.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          : [],
        constraintPoints: Array.isArray(parsed.constraintPoints)
          ? parsed.constraintPoints.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          : [],
        practicalSynthesis:
          typeof parsed.practicalSynthesis === 'string' && parsed.practicalSynthesis.trim()
            ? parsed.practicalSynthesis.trim()
            : card.summaryHook,
        technicalNotes: {
          placements: [card.astrologicalSignature],
          divisionalContext: [],
          kpAndHouseSignals: verifiedFactRefs.map((ref) => `${ref}: ${layerA.fact_index[ref]}`),
          appliedLaws: ['Gate 1 fact_index verified', 'I01 Non-Subtraction Ledger'],
          birthTimeSensitivity: layerA.birth_time_sensitivity.caution_note,
          verificationStatus: 'ai_preview',
          empiricalStatus: 'not_validated',
        },
        factRefs: verifiedFactRefs.length > 0 ? verifiedFactRefs : card.factRefs,
      };

      const payload: LifePortraitPreviewGenerateResponse = {
        article,
        modelUsed: model,
        verifiedFactRefs,
        rejectedFactRefs,
      };
      res.json(payload);
    } catch (err) {
      logger.error('[life-portrait/prototype/preview-generate] Failed live preview', {
        error: err,
      });
      res.status(500).json({ error: 'Unable to run preview synthesis right now.' });
    }
  }
);

// =============================================================================
// Phase 2 Authenticated Live Profile Routes
// =============================================================================

/**
 * GET /api/life-portrait/profiles/:profileId
 * Returns scrubbed chartSummary, persisted or freshly assembled Discovery Blueprint,
 * per-domain entitlement & generation progress, and persisted sections.
 */
router.get('/profiles/:profileId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profileId = String(req.params.profileId || '').trim();
    if (!profileId || !req.appUser) {
      res.status(400).json({ error: 'Profile ID is required.' });
      return;
    }
    const repo = createSupabaseLifePortraitRepository();
    const payload = await getLifePortraitProfileView({
      repo,
      profileId,
      actorUserId: req.appUser.id,
      actorIsAdmin: Boolean(req.appUser.is_admin),
    });
    res.json(payload);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load Life Portrait for this profile.', {
      stage: 'getProfileView',
      profileId: String(req.params.profileId || '').trim(),
    });
  }
});

/**
 * POST /api/life-portrait/profiles/:profileId/domains/:domainKey/unlock
 * Atomically enforces 1 complimentary Life profile or deducts configured credits,
 * inserts section skeletons, and schedules progressive background generation.
 */
router.post(
  '/profiles/:profileId/domains/:domainKey/unlock',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const profileId = String(req.params.profileId || '').trim();
      const domainKey = String(req.params.domainKey || '').trim() as LifePortraitDomainKey;
      if (!profileId || !VALID_DOMAINS.has(domainKey) || !req.appUser) {
        res.status(400).json({ error: 'Valid profileId and domainKey are required.' });
        return;
      }
      const repo = createSupabaseLifePortraitRepository();
      const toolkitGateway = new AnalyticalToolkitGateway(createSupabaseToolkitRepository());
      const result = await unlockDomainAndStartGeneration({
        repo,
        profileId,
        domainKey,
        actorUserId: req.appUser.id,
        actorIsAdmin: Boolean(req.appUser.is_admin),
        deps: { toolkitGateway },
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err, 'Unable to unlock this Life Portrait chapter.', {
        stage: 'unlockDomain',
        profileId: String(req.params.profileId || '').trim(),
        domainKey: String(req.params.domainKey || '').trim(),
      });
    }
  }
);

/**
 * POST /api/life-portrait/profiles/:profileId/domains/:domainKey/retry
 * Resumes failed/incomplete sections inside an already unlocked chapter with ZERO extra charge.
 */
router.post(
  '/profiles/:profileId/domains/:domainKey/retry',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const profileId = String(req.params.profileId || '').trim();
      const domainKey = String(req.params.domainKey || '').trim() as LifePortraitDomainKey;
      if (!profileId || !VALID_DOMAINS.has(domainKey) || !req.appUser) {
        res.status(400).json({ error: 'Valid profileId and domainKey are required.' });
        return;
      }
      const repo = createSupabaseLifePortraitRepository();
      const toolkitGateway = new AnalyticalToolkitGateway(createSupabaseToolkitRepository());
      const result = await retryDomainGeneration({
        repo,
        profileId,
        domainKey,
        actorUserId: req.appUser.id,
        actorIsAdmin: Boolean(req.appUser.is_admin),
        deps: { toolkitGateway },
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err, 'Unable to retry chapter generation.', {
        stage: 'retryDomain',
        profileId: String(req.params.profileId || '').trim(),
        domainKey: String(req.params.domainKey || '').trim(),
      });
    }
  }
);

/**
 * POST /api/life-portrait/profiles/:profileId/refresh-blueprint
 * Recomputes a stale edition's Discovery Blueprint after birth-input changes
 * and refreshes unlocked chapters without additional credit charges.
 */
router.post(
  '/profiles/:profileId/refresh-blueprint',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const profileId = String(req.params.profileId || '').trim();
      if (!profileId || !req.appUser) {
        res.status(400).json({ error: 'Profile ID is required.' });
        return;
      }
      const repo = createSupabaseLifePortraitRepository();
      const toolkitGateway = new AnalyticalToolkitGateway(createSupabaseToolkitRepository());
      const result = await refreshProfileBlueprint({
        repo,
        profileId,
        actorUserId: req.appUser.id,
        actorIsAdmin: Boolean(req.appUser.is_admin),
        deps: { toolkitGateway },
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err, 'Unable to refresh Life Portrait edition.', {
        stage: 'refreshBlueprint',
        profileId: String(req.params.profileId || '').trim(),
      });
    }
  }
);

export default router;

