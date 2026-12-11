import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const goalSchema = z.object({
  title: z.string().trim().min(2, 'Goal title is required'),
  category: z.string().trim().min(1).default('Laptop Savings'),
  target_amount: z.number().positive('Target amount must be greater than ₹0'),
  saved_amount: z.number().min(0, 'Saved amount cannot be negative').default(0),
  deadline: z.string().min(4, 'Deadline date is required'),
  icon: z.string().optional().default('target'),
});

const patchGoalSchema = goalSchema.partial();

function enrichGoal(goal: {
  id: string;
  user_id: string;
  title: string;
  category: string;
  target_amount: number;
  saved_amount: number;
  deadline: string;
  icon: string;
  created_at: string;
}) {
  const remaining_amount = Math.max(0, goal.target_amount - goal.saved_amount);
  const completion_percentage =
    goal.target_amount > 0
      ? Math.min(100, Number(((goal.saved_amount / goal.target_amount) * 100).toFixed(1)))
      : 0;
  return { ...goal, remaining_amount, completion_percentage };
}

router.get('/', async (req: AuthRequest, res) => {
  const goals = await db.findAll('goals', { user_id: req.userId! });
  res.json({ goals: goals.map(enrichGoal) });
});

router.post('/', async (req: AuthRequest, res) => {
  const parsed = goalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid goal input' });
    return;
  }

  const created = await db.insert('goals', {
    id: crypto.randomUUID(),
    user_id: req.userId!,
    ...parsed.data,
    created_at: new Date().toISOString(),
  });
  res.status(201).json({ goal: enrichGoal(created) });
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const parsed = patchGoalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid goal update' });
    return;
  }

  const existing = await db.findOne('goals', { id: String(req.params.id), user_id: req.userId! });
  if (!existing) {
    res.status(404).json({ error: 'Goal not found.' });
    return;
  }

  const updated = await db.update('goals', existing.id, parsed.data);
  res.json({ goal: enrichGoal(updated!) });
});

router.post('/:id/add-savings', async (req: AuthRequest, res) => {
  const schema = z.object({ amount: z.number().positive('Savings amount must be greater than ₹0') });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid amount' });
    return;
  }

  const existing = await db.findOne('goals', { id: String(req.params.id), user_id: req.userId! });
  if (!existing) {
    res.status(404).json({ error: 'Goal not found.' });
    return;
  }

  const newSaved = existing.saved_amount + parsed.data.amount;
  const updated = await db.update('goals', existing.id, { saved_amount: newSaved });

  // Also update user's aggregate current_savings
  const user = await db.findOne('users', { id: req.userId! });
  if (user) {
    await db.update('users', user.id, {
      current_savings: user.current_savings + parsed.data.amount,
      updated_at: new Date().toISOString(),
    });
  }

  if (newSaved >= existing.target_amount) {
    await db.insert('notifications', {
      id: crypto.randomUUID(),
      user_id: req.userId!,
      type: 'savings_milestone',
      title: `Goal Achieved: ${existing.title}!`,
      message: `Congratulations! You reached your ₹${existing.target_amount.toLocaleString('en-IN')} target for ${existing.title}.`,
      severity: 'success',
      is_read: false,
      created_at: new Date().toISOString(),
    });
  }

  res.json({ goal: enrichGoal(updated!) });
});

router.delete('/:id', async (req: AuthRequest, res) => {
  const removed = await db.remove('goals', String(req.params.id), req.userId!);
  if (!removed) {
    res.status(404).json({ error: 'Goal not found.' });
    return;
  }
  res.json({ success: true });
});

export default router;
