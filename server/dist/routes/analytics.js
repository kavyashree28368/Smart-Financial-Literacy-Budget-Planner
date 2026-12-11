import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
router.get('/', async (req, res) => {
    const period = req.query.period || 'monthly';
    const [user, expenses, limits, goals] = await Promise.all([
        db.findOne('users', { id: req.userId }),
        db.findAll('expenses', { user_id: req.userId }),
        db.findAll('budget_limits', { user_id: req.userId }),
        db.findAll('goals', { user_id: req.userId }),
    ]);
    const now = new Date();
    const filteredExpenses = expenses.filter((e) => {
        const d = new Date(`${e.date}T00:00:00`);
        const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        if (period === 'weekly')
            return diffDays <= 7;
        if (period === 'yearly')
            return diffDays <= 365;
        return diffDays <= 31;
    });
    const monthlyIncome = user?.monthly_income ?? 8000;
    const totalExpenses = filteredExpenses.reduce((s, e) => s + e.amount, 0);
    const totalSavings = user?.current_savings ?? 0;
    const remainingBalance = monthlyIncome - totalExpenses;
    const grocerySpending = filteredExpenses
        .filter((e) => e.category === 'Groceries')
        .reduce((s, e) => s + e.amount, 0);
    const onlineShoppingSpending = filteredExpenses
        .filter((e) => e.category === 'Online Shopping')
        .reduce((s, e) => s + e.amount, 0);
    const byCategoryMap = new Map();
    for (const e of filteredExpenses) {
        byCategoryMap.set(e.category, (byCategoryMap.get(e.category) || 0) + e.amount);
    }
    const categoryBreakdown = Array.from(byCategoryMap.entries()).map(([category, amount]) => ({
        category,
        amount,
    }));
    const totalBudget = limits.reduce((s, l) => s + l.monthly_limit, 0);
    const weeklyTrend = [
        { label: 'Week 1', expenses: Math.round(totalExpenses * 0.28), budget: Math.round(totalBudget * 0.25) },
        { label: 'Week 2', expenses: Math.round(totalExpenses * 0.24), budget: Math.round(totalBudget * 0.25) },
        { label: 'Week 3', expenses: Math.round(totalExpenses * 0.26), budget: Math.round(totalBudget * 0.25) },
        { label: 'Week 4', expenses: Math.round(totalExpenses * 0.22), budget: Math.round(totalBudget * 0.25) },
    ];
    const savingsProgress = goals.map((g) => ({
        name: g.title,
        saved: g.saved_amount,
        target: g.target_amount,
        remaining: Math.max(0, g.target_amount - g.saved_amount),
    }));
    res.json({
        period,
        kpis: {
            monthly_income: monthlyIncome,
            total_expenses: totalExpenses,
            total_savings: totalSavings,
            remaining_balance: remainingBalance,
            grocery_spending: grocerySpending,
            online_shopping_expenses: onlineShoppingSpending,
            total_budget: totalBudget,
        },
        category_breakdown: categoryBreakdown,
        weekly_trend: weeklyTrend,
        savings_progress: savingsProgress,
    });
});
router.get('/export-csv', async (req, res) => {
    const expenses = await db.findAll('expenses', { user_id: req.userId });
    const header = 'Date,Name,Category,Amount (INR),Payment Method,Source,Description\n';
    const rows = expenses
        .map((e) => [
        e.date,
        `"${e.name.replace(/"/g, '""')}"`,
        `"${e.category}"`,
        e.amount,
        `"${e.payment_method}"`,
        e.source,
        `"${(e.description || '').replace(/"/g, '""')}"`,
    ].join(','))
        .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="smart-budget-expenses.csv"');
    res.send(header + rows);
});
export default router;
