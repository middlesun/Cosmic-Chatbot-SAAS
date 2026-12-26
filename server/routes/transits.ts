import { Router } from 'express';
import { checkRateLimit, getClientIpHash } from '../services/abuseGuard';
import { logger } from '../lib/logger';
import {
  buildTransitSnapshot,
  isValidTransitTimezone,
} from '../services/transits/transitSnapshotService';

const router = Router();

/**
 * GET /api/transits/snapshot?at=<ISO-8601|YYYY-MM-DD>&tz=<IANA-tz>&compare=<0|1>
 *
 * Stateless, zero-AI, zero-credit, rate-limited authoritative transit snapshot endpoint.
 * Safe for both authenticated Personal mode and Preview / Universal exploration.
 */
router.get('/snapshot', async (req, res) => {
  const ipHash = getClientIpHash(req) || 'unknown';
  const rate = checkRateLimit(`transit_snapshot:${ipHash}`, 120, 60 * 1000);
  if (!rate.allowed) {
    res.status(429).json({
      error: 'Too many transit requests. Please pause a moment before stepping further.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const atParam = typeof req.query.at === 'string' ? req.query.at : undefined;
  const tzParam = typeof req.query.tz === 'string' ? req.query.tz.trim() : 'UTC';
  const compareProvider = req.query.compare !== '0';

  if (tzParam && !isValidTransitTimezone(tzParam)) {
    res.status(400).json({
      error: `Invalid IANA timezone "${tzParam}".`,
      code: 'INVALID_TIMEZONE',
    });
    return;
  }

  try {
    const snapshot = await buildTransitSnapshot({
      atUtc: atParam,
      timezone: tzParam || 'UTC',
      compareProvider,
    });
    // Cache briefly for live today instants; longer for historical/future deterministic instants
    res.setHeader(
      'Cache-Control',
      snapshot.isTodayUtc ? 'public, max-age=30' : 'public, max-age=3600'
    );
    res.json(snapshot);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to compute transit snapshot.';
    if (msg.includes('Invalid reference timestamp') || msg.includes('Reference date must be')) {
      res.status(400).json({ error: msg, code: 'INVALID_TIMESTAMP' });
      return;
    }
    logger.error('[api/transits/snapshot] Failed to build transit snapshot', { error: err });
    res.status(500).json({ error: 'Unable to compute transit snapshot right now.' });
  }
});

export default router;
