import { Router } from 'express';
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth';
import {
  reseedStoreCatalogConfig,
  resolveStoreCatalog,
  saveStoreCatalogConfig,
} from '../services/storeCatalogService';

const router = Router();

// Strictly protect all Admin Store endpoints
router.use(requireAuth, requireAdmin);

// GET /api/admin/store/catalog — Full auto-seeded + merged catalog including disabled items
router.get('/catalog', async (_req: AuthenticatedRequest, res) => {
  try {
    const result = await resolveStoreCatalog({
      includeDisabled: true,
      currency: 'USD',
    });
    res.json({
      items: result.items,
      updatedAt: result.updatedAt || null,
      sourceStats: result.sourceStats,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load Admin Store catalog.' });
  }
});

// PUT /api/admin/store/catalog — Persist merchandising overrides (enable/disable, order, featured, copy, cover)
router.put('/catalog', async (req: AuthenticatedRequest, res) => {
  const body = req.body as { items?: unknown };
  if (!Array.isArray(body?.items)) {
    res.status(400).json({ error: 'Request body must include an items array.' });
    return;
  }

  const saved = await saveStoreCatalogConfig(body.items, req.appUser?.id || null);
  if (!saved.ok) {
    res.status(500).json({ error: saved.error || 'Failed to save Store catalog config.' });
    return;
  }

  const fresh = await resolveStoreCatalog({
    includeDisabled: true,
    currency: 'USD',
  });
  res.json({
    ok: true,
    items: fresh.items,
    updatedAt: fresh.updatedAt || null,
    sourceStats: fresh.sourceStats,
  });
});

// POST /api/admin/store/catalog/reseed — Sync newly added Reports, Credit Packs, and Plans without erasing overrides
router.post('/catalog/reseed', async (req: AuthenticatedRequest, res) => {
  const saved = await reseedStoreCatalogConfig(req.appUser?.id || null);
  if (!saved.ok) {
    res.status(500).json({ error: saved.error || 'Failed to sync Store items.' });
    return;
  }

  const fresh = await resolveStoreCatalog({
    includeDisabled: true,
    currency: 'USD',
  });
  res.json({
    ok: true,
    items: fresh.items,
    updatedAt: fresh.updatedAt || null,
    sourceStats: fresh.sourceStats,
  });
});

export default router;
