import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import {
  listUserNotifications,
  markAllUserNotificationsRead,
  markUserNotificationMomentSeen,
  markUserNotificationRead,
} from '../services/notifications';

const router = Router();

/**
 * Authenticated user in-app notification inbox (also powers Phase 11 Moments).
 * Strict owner-only scoping via `req.appUser.id`.
 */
router.use(requireAuth);

router.get('/', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const unreadOnly = String(req.query.unreadOnly || '') === 'true';
  const rawLimit = Number(req.query.limit);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(100, Math.round(rawLimit))) : 30;

  const result = await listUserNotifications({
    userId: req.appUser.id,
    limit,
    unreadOnly,
  });

  res.json(result);
});

router.post('/read-all', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const out = await markAllUserNotificationsRead(req.appUser.id);
  if (!out.ok) {
    res.status(500).json({ error: out.error || 'Failed to mark notifications read' });
    return;
  }
  res.json({ ok: true });
});

router.post('/:id/read', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const id = String(req.params.id || '').trim();
  if (!id) {
    res.status(400).json({ error: 'Notification id is required' });
    return;
  }

  const out = await markUserNotificationRead(req.appUser.id, id);
  if (!out.ok) {
    res.status(500).json({ error: out.error || 'Failed to update notification' });
    return;
  }
  res.json({ ok: true });
});

router.post('/:id/moment-seen', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const id = String(req.params.id || '').trim();
  if (!id) {
    res.status(400).json({ error: 'Notification id is required' });
    return;
  }

  const out = await markUserNotificationMomentSeen(req.appUser.id, id);
  if (!out.ok) {
    res.status(500).json({ error: out.error || 'Failed to mark moment seen' });
    return;
  }
  res.json({ ok: true });
});

export default router;
