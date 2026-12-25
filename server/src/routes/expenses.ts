
import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const upsertLimitSchema = z.object({
  category: z.string().trim().min(1),
  expense_type: z.enum(['fixed', 'variable']),
  monthly_limit: z.number().min(0, 'Limit cannot be negative'),
});

// GET all budgets and automatically create missing categories.
router.get('/', async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const [existingLimits, expenses, user] = await Promise.all([
    db.findAll('budget_limits', { user_id: userId }),
    db.findAll('expenses', { user_id: userId }),
    db.findOne('users', { id: userId }),
  ]);

  const existingCategories = new Set(
    existingLimits.map((limit) => limit.category.toLowerCase())
  );

  // Find categories from existing expenses that have no budget.
  const expenseCategories = [
    ...new Set(
      expenses
        .map((expense) => expense.category?.trim())
        .filter((category): category is string => Boolean(category))
    ),
  ];

  // Create missing budget categories with an initial limit of ₹0.
  const newLimits = [];

  for (const category of expenseCategories) {
    if (!existingCategories.has(category.toLowerCase())) {
      const created = await db.insert('budget_limits', {
        id: crypto.randomUUID(),
        user_id: userId,
        category,
        expense_type: 'variable',
        monthly_limit: 0,
      });

      newLimits.push(created);
      existingCategories.add(category.toLowerCase());
    }
  }

  const limits = [...existingLimits, ...newLimits];

  // Calculate spending for each category.
  const spendingByCat = new Map<string, number>();

  for (const expense of expenses) {
    const category = expense.category?.toLowerCase() || '';
    spendingByCat.set(
      category,
      (spendingByCat.get(category) || 0) + Number(expense.amount || 0)
    );
  }

  const enriched = limits.map((limit) => {
    const spent =
      spendingByCat.get(limit.category.toLowerCase()) || 0;

    const monthlyLimit = Number(limit.monthly_limit || 0);
    const remaining = monthlyLimit - spent;

    const pct =
      monthlyLimit > 0
        ? Math.round((spent / monthlyLimit) * 100)
        : 0;

    return {
      ...limit,
      monthly_limit: monthlyLimit,
      spent,
      remaining,
      utilization_pct: pct,
    };
  });

  const income = Number(user?.monthly_income ?? 8000);

  const totalBudgeted = limits.reduce(
    (sum, limit) => sum + Number(limit.monthly_limit || 0),
    0
  );

  const totalSpent = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const recommendedSavings = Math.round(income * 0.2);

  const recommendations: string[] = [];

  if (totalBudgeted > income) {
    recommendations.push(
      `Your planned category limits (₹${totalBudgeted.toLocaleString('en-IN')}) exceed your monthly income (₹${income.toLocaleString('en-IN')}). Trim variable categories.`
    );
  }

  const overCategories = enriched.filter(
    (category) => category.spent > category.monthly_limit
  );

  for (const category of overCategories) {
    recommendations.push(
      `${category.category} is over budget by ₹${(
        category.spent - category.monthly_limit
      ).toLocaleString('en-IN')}. Try reducing ${category.category.toLowerCase()} next week.`
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      `Great balance! Aim to set aside ₹${recommendedSavings.toLocaleString('en-IN')} (20% of income) toward your savings goals.`
    );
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

// CREATE or UPDATE a budget limit.
router.put('/', async (req: AuthRequest, res) => {
  const parsed = upsertLimitSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error:
        parsed.error.errors[0]?.message || 'Invalid budget limit',
    });
    return;
  }

  const existing = await db.findOne('budget_limits', {
    user_id: req.userId!,
    category: parsed.data.category,
  });

  if (existing) {
    const updated = await db.update(
      'budget_limits',
      existing.id,
      {
        expense_type: parsed.data.expense_type,
        monthly_limit: parsed.data.monthly_limit,
      }
    );

    res.json({ limit: updated });
    return;
  }

  const created = await db.insert('budget_limits', {
    id: crypto.randomUUID(),
    user_id: req.userId!,
    ...parsed.data,
  });

  res.status(201).json({ limit: created });
});

export default router;
