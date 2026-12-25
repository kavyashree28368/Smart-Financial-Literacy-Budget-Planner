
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

// GET budgets and automatically create missing categories.
router.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    const [expenses, user] = await Promise.all([
      db.findAll('expenses', { user_id: userId }),
      db.findOne('users', { id: userId }),
    ]);

    // Read existing budget limits.
    let limits = await db.findAll('budget_limits', {
      user_id: userId,
    });

    // Collect categories from saved expenses.
    const categories = [
      ...new Set(
        expenses
          .map((expense) => String(expense.category ?? '').trim())
          .filter((category) => category.length > 0)
      ),
    ];

    // Create a budget record for every missing category.
    for (const category of categories) {
      const alreadyExists = limits.some(
        (limit) =>
          limit.category.toLowerCase() === category.toLowerCase()
      );

      if (!alreadyExists) {
        await db.insert('budget_limits', {
          id: crypto.randomUUID(),
          user_id: userId,
          category,
          expense_type: 'variable',
          monthly_limit: 0,
        });
      }
    }

    // Fetch all limits again after creating missing records.
    limits = await db.findAll('budget_limits', {
      user_id: userId,
    });

    // Calculate category-wise spending.
    const spendingByCat = new Map<string, number>();

    for (const expense of expenses) {
      const category = String(expense.category ?? '')
        .trim()
        .toLowerCase();

      if (!category) continue;

      spendingByCat.set(
        category,
        (spendingByCat.get(category) || 0) +
          Number(expense.amount || 0)
      );
    }

    // Add spending and remaining amounts to each budget.
    const enriched = limits.map((limit) => {
      const spent =
        spendingByCat.get(limit.category.toLowerCase()) || 0;

      const monthlyLimit = Number(limit.monthly_limit || 0);

      return {
        ...limit,
        monthly_limit: monthlyLimit,
        spent,
        remaining: monthlyLimit - spent,
        utilization_pct:
          monthlyLimit > 0
            ? Math.round((spent / monthlyLimit) * 100)
            : 0,
      };
    });

    const income = Number(user?.monthly_income ?? 8000);

    const totalBudgeted = enriched.reduce(
      (sum, limit) => sum + limit.monthly_limit,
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
  } catch (error) {
    console.error('Budget GET error:', error);
    res.status(500).json({
      error: 'Unable to load budget information.',
    });
  }
});

// CREATE or UPDATE a budget limit.
router.put('/', async (req: AuthRequest, res) => {
  try {
    const parsed = upsertLimitSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.errors[0]?.message ||
          'Invalid budget limit',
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
  } catch (error) {
    console.error('Budget PUT error:', error);
    res.status(500).json({
      error: 'Unable to save budget limit.',
    });
  }
});

export default router;
