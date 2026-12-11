import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res) => {
  const notifications = await db.findAll('notifications', { user_id: req.userId! });
  notifications.sort((a, b) => b.created_at.localeCompare(a.created_at));
  res.json({
    notifications,
    unread_count: notifications.filter((n) => !n.is_read).length,
  });
});

router.patch('/:id/read', async (req: AuthRequest, res) => {
  const existing = await db.findOne('notifications', { id: String(req.params.id), user_id: req.userId! });
  if (!existing) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  const updated = await db.update('notifications', existing.id, { is_read: true });
  res.json({ notification: updated });
});

router.post('/mark-all-read', async (req: AuthRequest, res) => {
  const notifications = await db.findAll('notifications', { user_id: req.userId! });
  for (const n of notifications) {
    if (!n.is_read) {
      await db.update('notifications', n.id, { is_read: true });
    }
  }
  res.json({ success: true });
});

router.delete('/:id', async (req: AuthRequest, res) => {
  const removed = await db.remove('notifications', String(req.params.id), req.userId!);
  if (!removed) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  res.json({ success: true });
});

export default router;
