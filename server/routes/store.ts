import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import {
  getUserLibrarySummary,
  resolveStoreCatalog,
  type CurrencyCode,
} from '../services/storeCatalogService';

const router = Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/store/catalog — Enabled Store items enriched with lightweight ownership state
router.get('/catalog', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const rawProfileId =
    typeof req.query.profileId === 'string' ? req.query.profileId.trim() : '';
  const activeProfileId = UUID_REGEX.test(rawProfileId) ? rawProfileId : null;
  const currency: CurrencyCode = req.appUser.currency_pref || 'USD';

  try {
    const result = await resolveStoreCatalog({
      includeDisabled: false,
      userId: req.appUser.id,
      userTier: req.appUser.tier,
      currency,
      activeProfileId,
    });
    res.json({
      items: result.items,
      updatedAt: result.updatedAt || null,
      creditsBalance: Number(req.appUser.credits_balance || 0),
      currentTier: req.appUser.tier,
      currency,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load Store catalog right now.' });
  }
});

// GET /api/store/library — Lightweight "My Library" summary for SettingsPage (no heavy JSON/text columns)
router.get('/library', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const summary = await getUserLibrarySummary({
      userId: req.appUser.id,
      userTier: req.appUser.tier,
      creditsBalance: Number(req.appUser.credits_balance || 0),
      currencyPref: req.appUser.currency_pref || 'USD',
    });
    res.json(summary);
  } catch {
    res.status(500).json({ error: 'Unable to load your library right now.' });
  }
});

export default router;
