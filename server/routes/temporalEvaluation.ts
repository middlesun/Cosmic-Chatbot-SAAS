/**
 * CosmicCouncil T08 Temporal Evaluation, Historical Anchors & Immutable PAR Routes
 * Mounted at `/api/temporal-eval`
 *
 * Security boundaries:
 *  - Every route requires authenticated caller (`requireAuth`)
 *  - Strict UUID validation + profile ownership check (`verifyProfileOwnership`)
 *  - Rate-limited mutations via `checkRateLimit`
 *  - Explicit HTTP 403 `PROSPECTIVE_RECORD_IMMUTABLE` rejection on any PATCH/PUT/DELETE against sealed PAR records
 */

import { Router, type Response } from 'express';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { checkRateLimit } from '../services/abuseGuard';
import { sealProspectiveAssessmentPayload } from '../services/analyticalKernel';
import {
  createSupabaseTemporalEvaluationStore,
  ImmutableRecordError,
  isValidIsoDate,
  normalizeEvalDomain,
  sanitizeAnchorInput,
  type ProspectiveAssessmentRegistrationInput,
} from '../services/temporalEvaluationService';

const router = Router();
const store = createSupabaseTemporalEvaluationStore();

function isValidUuid(val: unknown): val is string {
  return (
    typeof val === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val)
  );
}

function sendRateLimitedIfExceeded(req: AuthenticatedRequest, res: Response): boolean {
  const actorId = req.appUser?.id || 'anonymous';
  const rate = checkRateLimit(`temporal_eval:${actorId}`, 40, 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({
      error: 'Too many temporal evaluation requests. Please pause briefly and try again.',
      retryAfterSeconds: Math.max(1, rate.retryAfterSec),
    });
    return true;
  }
  return false;
}

// 1. List consented historical anchors for an owned profile
router.get('/profiles/:profileId/anchors', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const profileId = String(req.params.profileId || '').trim();
  if (!isValidUuid(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  try {
    const owned = await store.verifyProfileOwnership(profileId, req.appUser.id);
    if (!owned) {
      res.status(403).json({ error: 'Forbidden: profile ownership required.' });
      return;
    }
    const anchors = await store.listAnchors(profileId, req.appUser.id);
    res.json({ anchors });
  } catch (err) {
    logger.error('[temporalEval] Failed to list historical anchors', { error: err });
    res.status(500).json({ error: 'Unable to load historical anchors.' });
  }
});

// 2. Create consented historical anchor (event or non-event)
router.post('/profiles/:profileId/anchors', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const profileId = String(req.params.profileId || '').trim();
  if (!isValidUuid(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const parsed = sanitizeAnchorInput(body, profileId);
  if ('error' in parsed) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const owned = await store.verifyProfileOwnership(profileId, req.appUser.id);
    if (!owned) {
      res.status(403).json({ error: 'Forbidden: profile ownership required.' });
      return;
    }
    const anchor = await store.createAnchor(req.appUser.id, parsed.value);
    res.status(201).json({ anchor });
  } catch (err) {
    logger.error('[temporalEval] Failed to create historical anchor', { error: err });
    res.status(500).json({ error: 'Unable to save historical anchor.' });
  }
});

// 3. Delete user-owned historical anchor
router.delete('/anchors/:anchorId', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const anchorId = String(req.params.anchorId || '').trim();
  if (!isValidUuid(anchorId)) {
    res.status(400).json({ error: 'Invalid anchor ID.' });
    return;
  }

  try {
    const deleted = await store.deleteAnchor(anchorId, req.appUser.id);
    if (!deleted) {
      res.status(404).json({ error: 'Historical anchor not found.' });
      return;
    }
    res.json({ ok: true, id: anchorId });
  } catch (err) {
    logger.error('[temporalEval] Failed to delete historical anchor', { error: err });
    res.status(500).json({ error: 'Unable to delete historical anchor.' });
  }
});

// 4. List sealed prospective investigation records + outcome appendices
router.get('/profiles/:profileId/prospective', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const profileId = String(req.params.profileId || '').trim();
  if (!isValidUuid(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  try {
    const owned = await store.verifyProfileOwnership(profileId, req.appUser.id);
    if (!owned) {
      res.status(403).json({ error: 'Forbidden: profile ownership required.' });
      return;
    }
    const data = await store.listProspectiveRecords(profileId, req.appUser.id);
    res.json(data);
  } catch (err) {
    logger.error('[temporalEval] Failed to list prospective records', { error: err });
    res.status(500).json({ error: 'Unable to load prospective investigation records.' });
  }
});

// 5. Seal an immutable prospective investigation record
router.post('/profiles/:profileId/prospective', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const profileId = String(req.params.profileId || '').trim();
  if (!isValidUuid(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const payloadRaw = (
    body.registrationPayload && typeof body.registrationPayload === 'object'
      ? body.registrationPayload
      : body
  ) as Partial<ProspectiveAssessmentRegistrationInput>;

  if (
    !payloadRaw.chartVersion ||
    !payloadRaw.propositionRef ||
    !payloadRaw.propositionStatement ||
    !isValidIsoDate(payloadRaw.predictionDateIso) ||
    !isValidIsoDate(payloadRaw.validFromIso) ||
    !isValidIsoDate(payloadRaw.validToIso) ||
    !payloadRaw.adjudicatedVerdict ||
    !payloadRaw.precisionTier ||
    !payloadRaw.t08Hash ||
    !payloadRaw.k10Hash ||
    !payloadRaw.uncertaintyProfile
  ) {
    res.status(400).json({ error: 'Missing required prospective registration fields.' });
    return;
  }

  try {
    const owned = await store.verifyProfileOwnership(profileId, req.appUser.id);
    if (!owned) {
      res.status(403).json({ error: 'Forbidden: profile ownership required.' });
      return;
    }
    const sealedRecord = sealProspectiveAssessmentPayload({
      ...payloadRaw,
      profileId,
      domain: normalizeEvalDomain(payloadRaw.domain),
    } as ProspectiveAssessmentRegistrationInput);

    const record = await store.createProspectiveRecord({
      userId: req.appUser.id,
      astrologerRef: typeof body.astrologerRef === 'string' ? body.astrologerRef.slice(0, 80) : null,
      sealedRecord,
    });
    res.status(201).json({ record });
  } catch (err) {
    logger.error('[temporalEval] Failed to seal prospective record', { error: err });
    res.status(500).json({ error: 'Unable to seal prospective record.' });
  }
});

// 6. Append separate outcome resolution appendix (never edits sealed record)
router.post('/prospective/:recordId/resolve', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const recordId = String(req.params.recordId || '').trim();
  if (!isValidUuid(recordId)) {
    res.status(400).json({ error: 'Invalid prospective record ID.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const outcomeStatus = String(body.outcomeStatus || '');
  if (
    outcomeStatus !== 'occurred_in_window' &&
    outcomeStatus !== 'occurred_outside_window' &&
    outcomeStatus !== 'confirmed_non_event' &&
    outcomeStatus !== 'unresolved_or_withdrawn'
  ) {
    res.status(400).json({ error: 'Valid outcomeStatus is required.' });
    return;
  }

  const summary = typeof body.summary === 'string' ? body.summary.trim().slice(0, 2000) : '';
  if (!summary) {
    res.status(400).json({ error: 'Resolution summary is required (1-2000 characters).' });
    return;
  }
  const actualDateIso = isValidIsoDate(body.actualDateIso) ? body.actualDateIso.trim() : null;

  try {
    const appendix = await store.appendOutcomeResolution({
      recordId,
      userId: req.appUser.id,
      outcomeStatus,
      actualDateIso,
      summary,
    });
    if (!appendix) {
      res.status(404).json({ error: 'Sealed prospective record not found.' });
      return;
    }
    res.status(201).json({ appendix });
  } catch (err) {
    logger.error('[temporalEval] Failed to append outcome appendix', { error: err });
    res.status(500).json({ error: 'Unable to append prospective outcome.' });
  }
});

// 7. Strict Immutability Guard: explicitly reject PATCH/PUT/DELETE on sealed PAR records
router.all('/prospective/:recordId', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.method === 'PATCH' || req.method === 'PUT' || req.method === 'DELETE') {
    try {
      await store.attemptIllegalMutateProspectiveRecord(
        String(req.params.recordId || ''),
        req.appUser?.id || ''
      );
    } catch (err) {
      if (err instanceof ImmutableRecordError) {
        res.status(403).json({
          error: err.message,
          code: err.code,
        });
        return;
      }
    }
  }
  res.status(405).json({ error: 'Method not allowed on append-only prospective record.' });
});

// 8. List Temporal Analytical Memory entries (T08.22 / O11 scoped)
router.get('/profiles/:profileId/memory', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const profileId = String(req.params.profileId || '').trim();
  if (!isValidUuid(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }
  const astrologerRef =
    typeof req.query.astrologerRef === 'string' ? req.query.astrologerRef.trim().slice(0, 80) : null;

  try {
    const owned = await store.verifyProfileOwnership(profileId, req.appUser.id);
    if (!owned) {
      res.status(403).json({ error: 'Forbidden: profile ownership required.' });
      return;
    }
    const entries = await store.listTemporalMemory(profileId, req.appUser.id, astrologerRef);
    res.json({ entries });
  } catch (err) {
    logger.error('[temporalEval] Failed to load temporal analytical memory', { error: err });
    res.status(500).json({ error: 'Unable to load temporal analytical memory.' });
  }
});

export default router;
