import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth);
router.get('/summary', async (req, res) => {
    const [user, expenses, limits, goals, groceries, learning, subscriptions, bills] = await Promise.all([
        db.findOne('users', { id: req.userId }),
        db.findAll('expenses', { user_id: req.userId }),
        db.findAll('budget_limits', { user_id: req.userId }),
        db.findAll('goals', { user_id: req.userId }),
        db.findAll('grocery_items', { user_id: req.userId }),
        db.findOne('learning_progress', { user_id: req.userId }),
        db.findAll('subscriptions', { user_id: req.userId }),
        db.findAll('bills', { user_id: req.userId }),
    ]);
    const income = user?.monthly_income ?? 8000;
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const remainingBalance = income - totalExpenses;
    const currentSavings = user?.current_savings ?? 0;
    // 1. Budget Performance (max 30 pts)
    const spendingByCat = new Map();
    for (const e of expenses) {
        spendingByCat.set(e.category, (spendingByCat.get(e.category) || 0) + e.amount);
    }
    const overBudgetCount = limits.filter((l) => (spendingByCat.get(l.category) || 0) > l.monthly_limit).length;
    const budgetScore = Math.max(10, 30 - overBudgetCount * 5);
    // 2. Savings Consistency (max 25 pts)
    const savingsRate = income > 0 ? Math.max(0, (income - totalExpenses) / income) : 0;
    const goalProgressAvg = goals.length > 0
        ? goals.reduce((s, g) => s + Math.min(1, g.saved_amount / Math.max(1, g.target_amount)), 0) /
            goals.length
        : 0;
    const savingsScore = Math.min(25, Math.round(savingsRate * 50 + goalProgressAvg * 15));
    // 3. Expense Management (max 25 pts)
    const expenseRatio = income > 0 ? totalExpenses / income : 1;
    const expenseScore = expenseRatio <= 0.7 ? 25 : expenseRatio <= 0.85 ? 20 : expenseRatio <= 1 ? 14 : 8;
    // 4. Learning Progress (max 20 pts)
    const learnedUnits = (learning?.completed_articles.length ?? 0) +
        (learning?.watched_videos.length ?? 0) +
        (learning?.completed_awareness.length ?? 0) +
        Object.keys(learning?.quiz_scores ?? {}).length;
    const learningScore = Math.min(20, 6 + learnedUnits * 3);
    const totalScore = Math.min(100, budgetScore + savingsScore + expenseScore + learningScore);
    // Savings Coach suggestions
    const onlineShoppingSpent = spendingByCat.get('Online Shopping') || 0;
    const grocerySpent = spendingByCat.get('Groceries') || 0;
    const groceryPlanned = groceries.reduce((s, g) => s + g.quantity * g.unit_price, 0);
    const coachSuggestions = [
        {
            id: 'online-shopping',
            title: 'Reduce Online Shopping by 15%',
            impact: `Save ~₹${Math.max(150, Math.round(onlineShoppingSpent * 0.15)).toLocaleString('en-IN')}/month`,
            reason: onlineShoppingSpent > 800
                ? `Online shopping is ₹${onlineShoppingSpent.toLocaleString('en-IN')}, which is above your ₹800 budget.`
                : 'Keeping impulse e-commerce purchases low accelerates your Laptop goal.',
            severity: onlineShoppingSpent > 800 ? 'warning' : 'info',
        },
        {
            id: 'weekly-save',
            title: 'Save ₹500 Weekly',
            impact: '₹2,000/month toward your Laptop Savings',
            reason: `With ₹${Math.max(0, remainingBalance).toLocaleString('en-IN')} remaining balance, automating ₹500/week builds steady momentum.`,
            severity: 'success',
        },
        {
            id: 'subscriptions',
            title: 'Review Recurring Subscriptions',
            impact: `Currently ₹${subscriptions.filter((s) => s.is_active).reduce((sum, s) => sum + s.amount, 0).toLocaleString('en-IN')}/month`,
            reason: 'Pause unused entertainment or cloud plans and redirect funds to your Emergency Fund.',
            severity: 'info',
        },
        {
            id: 'grocery-compare',
            title: 'Compare Grocery Prices Across Shops',
            impact: 'Save 7–12% on weekly staples',
            reason: `Your planned grocery basket is ₹${Math.round(groceryPlanned).toLocaleString('en-IN')} (actual grocery spend ₹${grocerySpent.toLocaleString('en-IN')}).`,
            severity: 'info',
        },
        {
            id: 'emergency-fund',
            title: 'Strengthen Your Emergency Fund',
            impact: 'Target 3 months of essential expenses',
            reason: 'An emergency cushion prevents high-interest borrowing during unexpected college or medical costs.',
            severity: 'info',
        },
    ];
    // Smart next-month spending prediction
    const fixedTotal = limits
        .filter((l) => l.expense_type === 'fixed')
        .reduce((s, l) => s + (spendingByCat.get(l.category) || l.monthly_limit * 0.8), 0);
    const variableTotal = Math.max(0, totalExpenses - fixedTotal);
    const predictedNextMonth = Math.round(fixedTotal + variableTotal * 0.96);
    res.json({
        score: totalScore,
        breakdown: [
            { label: 'Budget Performance', score: budgetScore, max: 30, detail: `${overBudgetCount} category over budget` },
            { label: 'Savings Consistency', score: savingsScore, max: 25, detail: `₹${currentSavings.toLocaleString('en-IN')} saved across goals` },
            { label: 'Expense Management', score: expenseScore, max: 25, detail: `${Math.round(expenseRatio * 100)}% of monthly income spent` },
            { label: 'Learning Progress', score: learningScore, max: 20, detail: `${learnedUnits} literacy milestones completed` },
        ],
        coach_suggestions: coachSuggestions,
        prediction: {
            next_month_estimated_spend: predictedNextMonth,
            estimated_savings: Math.max(0, income - predictedNextMonth),
            basis: 'Calculated from fixed commitments + 4% projected variable optimization.',
        },
        subscriptions,
        bills,
    });
});
router.post('/ai-chat', async (req, res) => {
    const schema = z.object({ message: z.string().trim().min(1, 'Please enter a question') });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid message' });
        return;
    }
    const [user, expenses, goals] = await Promise.all([
        db.findOne('users', { id: req.userId }),
        db.findAll('expenses', { user_id: req.userId }),
        db.findAll('goals', { user_id: req.userId }),
    ]);
    const income = user?.monthly_income ?? 8000;
    const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
    const remaining = income - totalSpent;
    const laptopGoal = goals.find((g) => g.title.toLowerCase().includes('laptop')) || goals[0];
    const openAiKey = process.env.OPENAI_API_KEY?.trim();
    if (openAiKey) {
        try {
            const apiRes = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${openAiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [
                        {
                            role: 'system',
                            content: `You are a helpful Indian personal finance & student budget coach. Currency is INR (₹). User monthly income: ₹${income}, total expenses: ₹${totalSpent}, remaining: ₹${remaining}.`,
                        },
                        { role: 'user', content: parsed.data.message },
                    ],
                    max_tokens: 280,
                }),
            });
            if (apiRes.ok) {
                const data = (await apiRes.json());
                const reply = data.choices?.[0]?.message?.content;
                if (reply) {
                    res.json({ reply, mode: 'live_ai' });
                    return;
                }
            }
        }
        catch {
            // Fall through to clearly labelled contextual simulated assistant
        }
    }
    const q = parsed.data.message.toLowerCase();
    let reply = '';
    if (q.includes('laptop') || q.includes('goal') || q.includes('save')) {
        const remGoal = laptopGoal ? Math.max(0, laptopGoal.target_amount - laptopGoal.saved_amount) : 33000;
        const monthsAt1500 = Math.ceil(remGoal / Math.max(500, remaining));
        reply = `Based on your current finances (Income ₹${income.toLocaleString('en-IN')}, Spent ₹${totalSpent.toLocaleString('en-IN')}, Balance ₹${remaining.toLocaleString('en-IN')}), you need ₹${remGoal.toLocaleString('en-IN')} more for your ${laptopGoal?.title || 'goal'}. Saving ₹${Math.max(1500, remaining).toLocaleString('en-IN')}/month puts you on track in ~${monthsAt1500} months. Trimming Online Shopping by ₹200–₹300/month speeds this up!`;
    }
    else if (q.includes('budget') || q.includes('overspend') || q.includes('cut')) {
        reply = `Your total spending is ₹${totalSpent.toLocaleString('en-IN')} out of ₹${income.toLocaleString('en-IN')}. Focus on variable categories like Online Shopping and Dining first. Using the 50-30-20 rule adapted for students: ~50% essentials (Rent, Groceries, Education), ~30% flexible wants, and ~20% (₹${Math.round(income * 0.2).toLocaleString('en-IN')}) directly to savings.`;
    }
    else if (q.includes('grocery') || q.includes('food')) {
        reply = `To optimize your grocery budget, plan weekly lists in the Smart Grocery Planner, compare prices across local kirana vs DMart, and check the Product Expiry Checker before buying so nothing goes to waste.`;
    }
    else {
        reply = `Here is your snapshot: Monthly Income ₹${income.toLocaleString('en-IN')}, Expenses ₹${totalSpent.toLocaleString('en-IN')}, Remaining ₹${remaining.toLocaleString('en-IN')}. Ask me about cutting online shopping, reaching your ₹45,000 laptop goal, emergency funds, or grocery budgeting!`;
    }
    res.json({
        reply,
        mode: 'simulated_contextual',
        label: 'Contextual Simulated Assistant (No external AI API key configured)',
    });
});
// Subscriptions & Bills CRUD
router.post('/subscriptions', async (req, res) => {
    const schema = z.object({
        name: z.string().trim().min(2),
        amount: z.number().positive(),
        billing_cycle: z.string().default('monthly'),
        next_renewal_date: z.string().min(4),
        category: z.string().default('Entertainment'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid subscription' });
        return;
    }
    const created = await db.insert('subscriptions', {
        id: crypto.randomUUID(),
        user_id: req.userId,
        ...parsed.data,
        is_active: true,
    });
    res.status(201).json({ subscription: created });
});
router.delete('/subscriptions/:id', async (req, res) => {
    const removed = await db.remove('subscriptions', String(req.params.id), req.userId);
    if (!removed) {
        res.status(404).json({ error: 'Subscription not found.' });
        return;
    }
    res.json({ success: true });
});
router.post('/bills', async (req, res) => {
    const schema = z.object({
        name: z.string().trim().min(2),
        amount: z.number().positive(),
        due_date: z.string().min(4),
        category: z.string().default('Utilities'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message || 'Invalid bill' });
        return;
    }
    const created = await db.insert('bills', {
        id: crypto.randomUUID(),
        user_id: req.userId,
        ...parsed.data,
        is_paid: false,
    });
    res.status(201).json({ bill: created });
});
router.patch('/bills/:id/toggle', async (req, res) => {
    const existing = await db.findOne('bills', { id: String(req.params.id), user_id: req.userId });
    if (!existing) {
        res.status(404).json({ error: 'Bill not found.' });
        return;
    }
    const updated = await db.update('bills', existing.id, { is_paid: !existing.is_paid });
    res.json({ bill: updated });
});
export default router;
