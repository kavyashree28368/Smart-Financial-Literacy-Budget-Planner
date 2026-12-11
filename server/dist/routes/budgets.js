import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
const upsertLimitSchema = z.object({
    category: z.string().trim().min(1),
    expense_type: z.enum(['fixed', 'variable']),
    monthly_limit: z.number().min(0, 'Limit cannot be negative'),
});
router.get('/', async (req, res) => {
    const [limits, expenses, user] = await Promise.all([
        db.findAll('budget_limits', { user_id: req.userId }),
        db.findAll('expenses', { user_id: req.userId }),
        db.findOne('users', { id: req.userId }),
    ]);
    const spendingByCat = new Map();
    for (const e of expenses) {
        spendingByCat.set(e.category, (spendingByCat.get(e.category) || 0) + e.amount);
    }
    const enriched = limits.map((l) => {
        const spent = spendingByCat.get(l.category) || 0;
        const remaining = l.monthly_limit - spent;
        const pct = l.monthly_limit > 0 ? Math.round((spent / l.monthly_limit) * 100) : 0;
        return { ...l, spent, remaining, utilization_pct: pct };
    });
    const income = user?.monthly_income ?? 8000;
    const totalBudgeted = limits.reduce((s, l) => s + l.monthly_limit, 0);
    const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
    const recommendedSavings = Math.round(income * 0.2);
    const recommendations = [];
    if (totalBudgeted > income) {
        recommendations.push(`Your planned category limits (₹${totalBudgeted.toLocaleString('en-IN')}) exceed your monthly income (₹${income.toLocaleString('en-IN')}). Trim variable categories.`);
    }
    const overCategories = enriched.filter((c) => c.spent > c.monthly_limit);
    for (const oc of overCategories) {
        recommendations.push(`${oc.category} is over budget by ₹${(oc.spent - oc.monthly_limit).toLocaleString('en-IN')}. Try reducing ${oc.category.toLowerCase()} next week.`);
    }
    if (recommendations.length === 0) {
        recommendations.push(`Great balance! Aim to set aside ₹${recommendedSavings.toLocaleString('en-IN')} (20% of income) toward your savings goals.`);
    }
    res.json({
        limits: enriched,
        summary: {
            monthly_income: income,
            total_budgeted: totalBudgeted,
            total_spent: totalSpent,
            recommended_savings: recommendedSavings,
        },
        recommendations,
    });
});
router.put('/', async (req, res) => {
    const parsed = upsertLimitSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid budget limit' });
        return;
    }
    const existing = await db.findOne('budget_limits', {
        user_id: req.userId,
        category: parsed.data.category,
    });
    if (existing) {
        const updated = await db.update('budget_limits', existing.id, {
            expense_type: parsed.data.expense_type,
            monthly_limit: parsed.data.monthly_limit,
        });
        res.json({ limit: updated });
        return;
    }
    const created = await db.insert('budget_limits', {
        id: crypto.randomUUID(),
        user_id: req.userId,
        ...parsed.data,
    });
    res.status(201).json({ limit: created });
});
export default router;
