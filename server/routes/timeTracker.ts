import { Router, type Response } from 'express';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { checkRateLimit } from '../services/abuseGuard';
import { K08_DOMAIN_IDS } from '../services/analyticalKernel';
import type {
  TimeTrackerAlmanacHorizon,
  TimeTrackerHorizonId,
} from '../../lib/timeTrackerTypes';
import {
  AlmanacInsufficientCreditsError,
  AlmanacLlmUnavailableError,
  AlmanacSafetyValidationError,
  generateTimeTrackerAlmanac,
} from '../services/timeTracker/almanacService';
import { getPricingConfig } from '../services/platformSettings';
import {
  buildTimeTrackerDashboardPayload,
  buildTimeTrackerHorizonPayload,
  inspectTimeTrackerWindow,
  isValidIanaTimezone,
  resolveProfileNatalCoreForTimeTracker,
  resolveTimeTrackerLocation,
  type TimeTrackerLocationOverrideInput,
} from '../services/timeTracker/horizonProjectionService';
import {
  INTENT_LENSES_CATALOG,
  isValidIntentLensId,
  TIME_TRACKER_TO_K08_DOMAIN,
} from '../services/timeTracker/intentLensesCatalog';

const router = Router();

const VALID_HORIZONS = new Set<TimeTrackerHorizonId>([
  'intraday',
  'week',
  'month',
  'year',
  'lifetime',
]);

const VALID_ALMANAC_HORIZONS = new Set<TimeTrackerAlmanacHorizon>([
  'daily',
  'weekly',
  'monthly',
]);

function parseOptionalDateIso(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return undefined;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return undefined;
  }
  return trimmed;
}

function parseLocationOverrides(source: Record<string, unknown>): TimeTrackerLocationOverrideInput {
  const rawLat = source.lat !== undefined ? Number(source.lat) : NaN;
  const rawLon = source.lon !== undefined ? Number(source.lon) : NaN;
  const hasCoords =
    Number.isFinite(rawLat) &&
    rawLat >= -90 &&
    rawLat <= 90 &&
    Number.isFinite(rawLon) &&
    rawLon >= -180 &&
    rawLon <= 180;

  const rawTz = typeof source.tz === 'string' ? source.tz.trim() : '';
  const tz = rawTz && isValidIanaTimezone(rawTz) ? rawTz : undefined;

  const rawCity = typeof source.city === 'string' ? source.city.trim().slice(0, 120) : '';
  const city = rawCity || undefined;

  return {
    lat: hasCoords ? rawLat : undefined,
    lon: hasCoords ? rawLon : undefined,
    tz,
    city,
  };
}

function validateDomainParam(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if ((K08_DOMAIN_IDS as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  if (trimmed in TIME_TRACKER_TO_K08_DOMAIN) {
    return TIME_TRACKER_TO_K08_DOMAIN[trimmed as keyof typeof TIME_TRACKER_TO_K08_DOMAIN];
  }
  return undefined;
}

function sendResolutionFailure(
  res: Response,
  status: 'pending_snapshot' | 'not_found' | 'forbidden' | 'backend_unavailable',
  message?: string | null
): void {
  if (status === 'backend_unavailable') {
    res.status(503).json({ error: 'Time Tracker backend unavailable.' });
    return;
  }
  if (status === 'forbidden') {
    res.status(403).json({
      error: 'You do not have permission to access this profile.',
      code: 'PROFILE_FORBIDDEN',
    });
    return;
  }
  if (status === 'not_found') {
    res.status(404).json({
      error: 'Profile not found.',
      code: 'PROFILE_NOT_FOUND',
    });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(202).json({
    status: 'preparing',
    code: 'SNAPSHOT_PENDING',
    snapshotPending: true,
    message:
      message ||
      'Chart intelligence snapshot is being prepared for this profile. Please retry shortly.',
    retryAfterMs: 2000,
  });
}

// Declarative Intent Lenses catalog
router.get('/intent-lenses', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json({
    intentLenses: INTENT_LENSES_CATALOG,
    practicalPrecedenceLaw:
      'Urgent real-world obligations, medical needs, safety, and legal deadlines always take absolute precedence over timing windows.',
  });
});

// Dashboard: Today + Week at a Glance + Intraday + 5-level Dasha + 9-Domain dual-channel
router.get('/profiles/:profileId/dashboard', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const profileId = String(req.params.profileId || '').trim();
  if (!profileId || profileId.length > 80) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  try {
    const resolution = await resolveProfileNatalCoreForTimeTracker(profileId, req.appUser.id);
    if (resolution.status !== 'ok') {
      sendResolutionFailure(res, resolution.status, resolution.snapshotPendingMessage);
      return;
    }

    const overrides = parseLocationOverrides(req.query as Record<string, unknown>);
    const location = await resolveTimeTrackerLocation(resolution.profileMeta, overrides);
    const focusedDateIso = parseOptionalDateIso(req.query.date);

    const payload = await buildTimeTrackerDashboardPayload({
      resolution,
      location,
      focusedDateIso,
    });

    res.json(payload);
  } catch (err) {
    logger.warn('[time-tracker] Dashboard generation error', { profileId, error: err });
    res.status(500).json({ error: 'Unable to compile Time Tracker dashboard.' });
  }
});

// Horizon Timeline: Synchronised multi-layer instrument across intraday | week | month | year | lifetime
router.get('/profiles/:profileId/horizon', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const profileId = String(req.params.profileId || '').trim();
  if (!profileId || profileId.length > 80) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  const rawHorizon = typeof req.query.horizon === 'string' ? req.query.horizon.trim() : 'intraday';
  if (!VALID_HORIZONS.has(rawHorizon as TimeTrackerHorizonId)) {
    res.status(400).json({ error: 'Invalid horizon parameter.' });
    return;
  }

  if (!req.appUser.is_admin) {
    const rate = checkRateLimit(`timetracker_horizon:${req.appUser.id}`, 90, 5 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many timeline requests. Please pause briefly.' });
      return;
    }
  }

  try {
    const resolution = await resolveProfileNatalCoreForTimeTracker(profileId, req.appUser.id);
    if (resolution.status !== 'ok') {
      sendResolutionFailure(res, resolution.status, resolution.snapshotPendingMessage);
      return;
    }

    const overrides = parseLocationOverrides(req.query as Record<string, unknown>);
    const location = await resolveTimeTrackerLocation(resolution.profileMeta, overrides);
    const focusedDateIso = parseOptionalDateIso(req.query.date);

    const payload = await buildTimeTrackerHorizonPayload({
      resolution,
      location,
      horizon: rawHorizon as TimeTrackerHorizonId,
      focusedDateIso,
    });

    res.json(payload);
  } catch (err) {
    logger.warn('[time-tracker] Horizon projection error', {
      profileId,
      horizon: rawHorizon,
      error: err,
    });
    res.status(500).json({ error: 'Unable to project Time Tracker horizon.' });
  }
});

async function handleInspectWindow(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const profileId = String(req.params.profileId || '').trim();
  if (!profileId || profileId.length > 80) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  if (!req.appUser.is_admin) {
    const rate = checkRateLimit(`timetracker_inspect:${req.appUser.id}`, 45, 5 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many deep inspection requests. Please pause briefly.' });
      return;
    }
  }

  const source =
    req.method === 'POST' && req.body && typeof req.body === 'object'
      ? (req.body as Record<string, unknown>)
      : (req.query as Record<string, unknown>);

  const targetDateIso =
    parseOptionalDateIso(source.date) || new Date().toISOString().slice(0, 10);
  const rawLens = typeof source.intentLensId === 'string' ? source.intentLensId.trim() : 'all';
  const intentLensId = isValidIntentLensId(rawLens) ? rawLens : 'all';
  const domainId = validateDomainParam(source.domainId);
  const overrides = parseLocationOverrides(source);

  try {
    const resolution = await resolveProfileNatalCoreForTimeTracker(profileId, req.appUser.id);
    if (resolution.status !== 'ok') {
      sendResolutionFailure(res, resolution.status, resolution.snapshotPendingMessage);
      return;
    }

    const location = await resolveTimeTrackerLocation(resolution.profileMeta, overrides);
    const payload = await inspectTimeTrackerWindow({
      resolution,
      location,
      targetDateIso,
      domainId,
      intentLensId,
    });

    res.json(payload);
  } catch (err) {
    logger.warn('[time-tracker] Deep window inspect error', { profileId, error: err });
    res.status(500).json({ error: 'Unable to inspect selected timing window.' });
  }
}

router.post('/profiles/:profileId/inspect-window', requireAuth, handleInspectWindow);
router.get('/profiles/:profileId/inspect-window', requireAuth, handleInspectWindow);

async function handleAlmanacRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required to generate Personal Almanac.' });
    return;
  }

  const profileId = String(req.params.profileId || '').trim();
  if (!profileId || profileId.length > 80) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  const source =
    req.method === 'POST' && req.body && typeof req.body === 'object'
      ? (req.body as Record<string, unknown>)
      : (req.query as Record<string, unknown>);

  const rawHorizon =
    typeof source.horizonKind === 'string'
      ? source.horizonKind.trim()
      : typeof source.horizon === 'string'
      ? source.horizon.trim()
      : 'daily';
  if (!VALID_ALMANAC_HORIZONS.has(rawHorizon as TimeTrackerAlmanacHorizon)) {
    res.status(400).json({ error: 'Invalid Almanac horizonKind. Expected daily, weekly, or monthly.' });
    return;
  }

  if (!req.appUser.is_admin) {
    const rate = checkRateLimit(`timetracker_almanac:${req.appUser.id}`, 25, 5 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many Almanac requests. Please pause briefly.' });
      return;
    }
  }

  const focusedDateIso =
    parseOptionalDateIso(source.date) || new Date().toISOString().slice(0, 10);
  const rawLens = typeof source.intentLensId === 'string' ? source.intentLensId.trim() : 'all';
  const intentLensId = isValidIntentLensId(rawLens) ? rawLens : 'all';
  const forceRefresh = req.method === 'POST' && Boolean(source.forceRefresh);
  const overrides = parseLocationOverrides(source);

  try {
    const resolution = await resolveProfileNatalCoreForTimeTracker(profileId, req.appUser.id);
    if (resolution.status !== 'ok') {
      sendResolutionFailure(res, resolution.status, resolution.snapshotPendingMessage);
      return;
    }

    const [location, pricingConfig] = await Promise.all([
      resolveTimeTrackerLocation(resolution.profileMeta, overrides),
      getPricingConfig(),
    ]);
    const payload = await generateTimeTrackerAlmanac({
      resolution,
      userId: req.appUser.id,
      isAdmin: req.appUser.is_admin,
      location,
      horizonKind: rawHorizon as TimeTrackerAlmanacHorizon,
      focusedDateIso,
      intentLensId,
      forceRefresh,
      creditCost: pricingConfig.almanac_credit_cost,
    });

    res.json(payload);
  } catch (err) {
    if (err instanceof AlmanacInsufficientCreditsError) {
      res.status(402).json({
        error: err.message,
        code: 'INSUFFICIENT_CREDITS',
        requiredCredits: err.requiredCredits,
      });
      return;
    }
    if (err instanceof AlmanacLlmUnavailableError) {
      res.status(503).json({
        error: 'Almanac synthesis service is not currently configured.',
        code: 'ALMANAC_LLM_UNAVAILABLE',
      });
      return;
    }
    if (err instanceof AlmanacSafetyValidationError) {
      res.status(502).json({
        error: 'Generated Almanac output failed epistemic safety validation and credits were refunded. Please try again.',
        code: 'ALMANAC_VALIDATION_FAILED',
      });
      return;
    }
    logger.warn('[time-tracker] Almanac generation error', { profileId, error: err });
    res.status(500).json({ error: 'Unable to compile Personal Almanac.' });
  }
}

router.post('/profiles/:profileId/almanac', requireAuth, handleAlmanacRequest);
router.get('/profiles/:profileId/almanac', requireAuth, handleAlmanacRequest);

export default router;

