import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { checkRateLimit } from '../services/abuseGuard';
import { getSubjectInterpretationConfig } from '../services/platformSettings';
import {
  SubjectInterpretationHttpError,
  getInterpretationById,
  getInterpretationsStatusBatch,
  requestSubjectInterpretationGeneration,
  translateSubjectInterpretation,
} from '../services/subjectInterpretations';

const router = Router();
router.use(requireAuth);

function handleError(res: import('express').Response, err: unknown) {
  if (err instanceof SubjectInterpretationHttpError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  res.status(500).json({ error: 'Unable to process interpretation request right now.' });
}

/**
 * GET /api/interpretations/status?profileId=<uuid>&keys=<json_array>
 * Batched status lookup for visible canonical subject keys (explicit columns only — never select('*')).
 */
router.get('/status', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.appUser!.id;
    const profileId = typeof req.query.profileId === 'string' ? req.query.profileId.trim() : '';
    if (!profileId) {
      res.status(400).json({ error: 'profileId is required.', code: 'MISSING_PROFILE_ID' });
      return;
    }

    let keys: Array<{
      canonicalSubjectKey: string;
      scope?: string;
      temporalIntervalKey?: string | null;
    }> = [];

    if (typeof req.query.keys === 'string' && req.query.keys.trim()) {
      try {
        const parsed = JSON.parse(req.query.keys);
        if (Array.isArray(parsed)) {
          keys = parsed.filter(
            (k) => k && typeof k === 'object' && typeof k.canonicalSubjectKey === 'string'
          );
        }
      } catch {
        res.status(400).json({ error: 'Invalid keys JSON payload.', code: 'INVALID_KEYS' });
        return;
      }
    }

    const result = await getInterpretationsStatusBatch({
      userId,
      profileId,
      isAdmin: Boolean(req.appUser?.is_admin),
      keys,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    handleError(res, err);
  }
});

/**
 * GET /api/interpretations/:id?lang=<optional_language_slug>
 * Fetch a single interpretation + available cached translation slugs.
 */
router.get('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'Interpretation ID is required.' });
      return;
    }
    const requestedLanguage =
      typeof req.query.lang === 'string' ? req.query.lang.trim() : null;
    const result = await getInterpretationById({
      userId: req.appUser!.id,
      interpretationId: id,
      requestedLanguage,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    handleError(res, err);
  }
});

/**
 * POST /api/interpretations/generate
 * Idempotently acquires lease + debits atomically (0 credits in admin_only_testing),
 * then executes generation via backgroundTask so it survives navigation/disconnect.
 */
router.post('/generate', async (req: AuthenticatedRequest, res) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const profileId = typeof body.profileId === 'string' ? body.profileId.trim() : '';
    const canonicalSubjectKey =
      typeof body.canonicalSubjectKey === 'string' ? body.canonicalSubjectKey.trim() : '';
    const scope = typeof body.scope === 'string' ? body.scope.trim() : 'natal';

    if (!profileId || !canonicalSubjectKey) {
      res.status(400).json({
        error: 'profileId and canonicalSubjectKey are required.',
        code: 'INVALID_REQUEST',
      });
      return;
    }

    const result = await requestSubjectInterpretationGeneration({
      userId: req.appUser!.id,
      userDefaultLanguage: req.appUser!.default_language,
      isAdmin: Boolean(req.appUser?.is_admin),
      profileId,
      expectedChartVersion:
        typeof body.expectedChartVersion === 'string' ? body.expectedChartVersion : null,
      canonicalSubjectKey,
      scope,
      temporalIntervalKey:
        typeof body.temporalIntervalKey === 'string' ? body.temporalIntervalKey : null,
      temporalStart: typeof body.temporalStart === 'string' ? body.temporalStart : null,
      temporalEndExcl: typeof body.temporalEndExcl === 'string' ? body.temporalEndExcl : null,
      subjectLabel: typeof body.subjectLabel === 'string' ? body.subjectLabel : null,
      subjectSummary: typeof body.subjectSummary === 'string' ? body.subjectSummary : null,
      explicitLanguage: typeof body.language === 'string' ? body.language : null,
      targetDateIso: typeof body.targetDateIso === 'string' ? body.targetDateIso : null,
    });

    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

/**
 * POST /api/interpretations/:id/translate
 * Zero-credit cached translation reusing `chatTranslation.ts` with concurrency lock + rate limit.
 */
router.post('/:id/translate', async (req: AuthenticatedRequest, res) => {
  try {
    const config = await getSubjectInterpretationConfig();
    const limit = checkRateLimit(
      `wim_tr:${req.appUser!.id}`,
      config.translation_rate_limit_per_min,
      60 * 1000
    );
    if (!limit.allowed) {
      res.status(429).json({
        error: 'Too many translation requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
        retryAfterSec: limit.retryAfterSec,
      });
      return;
    }

    const id = String(req.params.id || '').trim();
    const body = (req.body || {}) as Record<string, unknown>;
    const targetLanguage =
      typeof body.language === 'string' ? body.language.trim() : '';

    if (!id || !targetLanguage) {
      res.status(400).json({
        error: 'Interpretation ID and target language are required.',
        code: 'INVALID_REQUEST',
      });
      return;
    }

    const result = await translateSubjectInterpretation({
      userId: req.appUser!.id,
      interpretationId: id,
      targetLanguageSlug: targetLanguage,
    });
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

export default router;
