
import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

type Period = 'weekly' | 'monthly' | 'yearly';

type ExpenseRecord = {
  date: string;
  amount: number;
  category?: string;
};

function getPeriod(value: unknown): Period {
  if (
    value === 'weekly' ||
    value === 'yearly' ||
    value === 'monthly'
  ) {
    return value;
  }

  return 'monthly';
}

function startOfDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

// Parse YYYY-MM-DD as a local date to avoid timezone errors.
function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = parseLocalDate(value);

  return (
    date.getFullYear() === Number(value.slice(0, 4)) &&
    date.getMonth() + 1 === Number(value.slice(5, 7)) &&
    date.getDate() === Number(value.slice(8, 10))
  );
}

function getAmount(value: unknown): number {
  const amount = Number(value);

  return Number.isFinite(amount) && amount > 0
    ? amount
    : 0;
}

function getPeriodRange(period: Period, today: Date) {
  const end = startOfDay(today);

  let start: Date;

  if (period === 'weekly') {
    start = new Date(end);
    start.setDate(start.getDate() - 6);
  } else if (period === 'yearly') {
    start = new Date(end.getFullYear(), 0, 1);
  } else {
    start = new Date(end.getFullYear(), end.getMonth(), 1);
  }

  return { start, end };
}

function daysInMonth(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate();
}

function getDailyBudget(monthlyBudget: number, date: Date): number {
  return monthlyBudget / daysInMonth(date);
}

// Calculate the budget for the selected period.
function getPeriodBudget(
  period: Period,
  start: Date,
  end: Date,
  monthlyBudget: number
): number {
  if (period === 'monthly') {
    return monthlyBudget;
  }

  if (period === 'yearly') {
    let total = 0;

    for (
      let month = 0;
      month <= end.getMonth();
      month++
    ) {
      const monthStart = new Date(
        end.getFullYear(),
        month,
        1
      );

      const monthEnd = new Date(
        end.getFullYear(),
        month + 1,
        0
      );

      const actualEnd =
        monthEnd > end ? end : monthEnd;

      const days =
        Math.floor(
          (actualEnd.getTime() - monthStart.getTime()) /
            86400000
        ) + 1;

      total +=
        (monthlyBudget / daysInMonth(monthStart)) * days;
    }

    return total;
  }

  let total = 0;

  const current = new Date(start);

  while (current <= end) {
    total += getDailyBudget(monthlyBudget, current);
    current.setDate(current.getDate() + 1);
  }

  return total;
}

// Build chart data from actual expense records.
function buildTrendBuckets(
  period: Period,
  start: Date,
  end: Date,
  expenses: ExpenseRecord[],
  monthlyBudget: number
) {
  const buckets: Array<{
    label: string;
    expenses: number;
    budget: number;
  }> = [];

  const sumExpenses = (from: Date, to: Date) => {
    return expenses
      .filter((expense) => {
        const date = parseLocalDate(expense.date);

        return date >= from && date <= to;
      })
      .reduce(
        (sum, expense) => sum + expense.amount,
        0
      );
  };

  if (period === 'weekly') {
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);

      if (date > end) break;

      const dateString = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-');

      buckets.push({
        label: date.toLocaleDateString('en-IN', {
          weekday: 'short',
        }),
        expenses: expenses
          .filter((expense) => expense.date === dateString)
          .reduce(
            (sum, expense) => sum + expense.amount,
            0
          ),
        budget: getDailyBudget(monthlyBudget, date),
      });
    }
  } else if (period === 'monthly') {
    for (let i = 0; i < 5; i++) {
      const bucketStart = new Date(start);
      bucketStart.setDate(1 + i * 7);

      if (bucketStart > end) break;

      const bucketEnd = new Date(bucketStart);
      bucketEnd.setDate(bucketStart.getDate() + 6);

      if (bucketEnd > end) {
        bucketEnd.setTime(end.getTime());
      }

      let bucketBudget = 0;
      const current = new Date(bucketStart);

      while (current <= bucketEnd) {
        bucketBudget += getDailyBudget(
          monthlyBudget,
          current
        );

        current.setDate(current.getDate() + 1);
      }

      buckets.push({
        label: `Week ${i + 1}`,
        expenses: sumExpenses(bucketStart, bucketEnd),
        budget: bucketBudget,
      });
    }
  } else {
    for (let month = 0; month <= end.getMonth(); month++) {
      const bucketStart = new Date(
        start.getFullYear(),
        month,
        1
      );

      const monthEnd = new Date(
        start.getFullYear(),
        month + 1,
        0
      );

      const actualEnd =
        monthEnd > end ? end : monthEnd;

      const days =
        Math.floor(
          (actualEnd.getTime() - bucketStart.getTime()) /
            86400000
        ) + 1;

      buckets.push({
        label: bucketStart.toLocaleDateString('en-IN', {
          month: 'short',
        }),
        expenses: sumExpenses(bucketStart, actualEnd),
        budget:
          (monthlyBudget / daysInMonth(bucketStart)) * days,
      });
    }
  }

  return buckets;
}

// GET FINANCIAL ANALYTICS
router.get('/', async (req: AuthRequest, res) => {
  try {
    const period = getPeriod(req.query.period);
    const userId = req.userId!;

    const [user, expenses, limits, goals] = await Promise.all([
      db.findOne('users', { id: userId }),
      db.findAll('expenses', { user_id: userId }),
      db.findAll('budget_limits', { user_id: userId }),
      db.findAll('goals', { user_id: userId }),
    ]);

    if (!user) {
      res.status(404).json({
        message: 'User not found.',
      });
      return;
    }

    const today = startOfDay(new Date());
    const { start, end } = getPeriodRange(period, today);

    // Keep valid expenses belonging to the selected user.
    const validExpenses: ExpenseRecord[] = expenses
      .filter((expense) => {
        if (!isValidDate(expense.date)) {
          return false;
        }

        return parseLocalDate(expense.date) <= today;
      })
      .map((expense) => ({
        date: expense.date,
        amount: getAmount(expense.amount),
        category: expense.category,
      }))
      .filter((expense) => expense.amount > 0);

    // Expenses for the selected period.
    const filteredExpenses = validExpenses.filter((expense) => {
      const date = parseLocalDate(expense.date);

      return date >= start && date <= end;
    });

    // Current month expenses for remaining balance.
    const monthStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      1
    );

    const currentMonthExpenses = validExpenses.filter(
      (expense) => {
        const date = parseLocalDate(expense.date);

        return date >= monthStart && date <= today;
      }
    );

    const monthlyIncome = getAmount(user.monthly_income);

    const totalExpenses = filteredExpenses.reduce(
      (sum, expense) => sum + expense.amount,
      0
    );

    const monthlyExpenseTotal = currentMonthExpenses.reduce(
      (sum, expense) => sum + expense.amount,
      0
    );

    const totalSavings = getAmount(user.current_savings);

    const remainingBalance =
      monthlyIncome - monthlyExpenseTotal;

    // Grocery spending.
    const grocerySpending = filteredExpenses
      .filter(
        (expense) =>
          expense.category?.trim().toLowerCase() === 'groceries'
      )
      .reduce(
        (sum, expense) => sum + expense.amount,
        0
      );

    // Online shopping spending.
    const onlineShoppingSpending = filteredExpenses
      .filter(
        (expense) =>
          expense.category?.trim().toLowerCase() === 'online shopping'
      )
      .reduce(
        (sum, expense) => sum + expense.amount,
        0
      );

    // GRAPH 2: Category-wise expense breakdown.
    const byCategoryMap = new Map<string, number>();

    for (const expense of filteredExpenses) {
      const category =
        expense.category?.trim() || 'Other';

      byCategoryMap.set(
        category,
        (byCategoryMap.get(category) || 0) + expense.amount
      );
    }

    const categoryBreakdown = Array.from(
      byCategoryMap.entries()
    )
      .map(([category, amount]) => ({
        category,
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);

    // GRAPH 1: Spending vs Budget.
    const monthlyBudget = limits.reduce(
      (sum, limit) =>
        sum + getAmount(limit.monthly_limit),
      0
    );

    const totalBudget = getPeriodBudget(
      period,
      start,
      end,
      monthlyBudget
    );

    // GRAPH 3: Weekly and monthly expense trend.
    const weeklyTrend = buildTrendBuckets(
      period,
      start,
      end,
      filteredExpenses,
      monthlyBudget
    );

    // GRAPH 4: Savings goals progress.
    const savingsProgress = goals.map((goal) => {
      const saved = getAmount(goal.saved_amount);
      const target = getAmount(goal.target_amount);

      return {
        name: goal.title,
        saved,
        target,
        remaining: Math.max(0, target - saved),
      };
    });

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
  } catch (error) {
    console.error('Analytics error:', error);

    res.status(500).json({
      message: 'Unable to load financial analytics.',
    });
  }
});

// EXPORT USER EXPENSES AS CSV
router.get('/export-csv', async (req: AuthRequest, res) => {
  try {
    const expenses = await db.findAll('expenses', {
      user_id: req.userId!,
    });

    const escapeCSV = (value: unknown) => {
      const text = String(value ?? '');
      return `"${text.replace(/"/g, '""')}"`;
    };

    const header = [
      'Date',
      'Name',
      'Category',
      'Amount (INR)',
      'Payment Method',
      'Source',
      'Description',
    ].join(',') + '\n';

    const rows = expenses
      .map((expense) =>
        [
          escapeCSV(expense.date),
          escapeCSV(expense.name),
          escapeCSV(expense.category),
          getAmount(expense.amount),
          escapeCSV(expense.payment_method),
          escapeCSV(expense.source),
          escapeCSV(expense.description),
        ].join(',')
      )
      .join('\n');

    res.setHeader(
      'Content-Type',
      'text/csv; charset=utf-8'
    );

    res.setHeader(
      'Content-Disposition',
      'attachment; filename="smart-budget-expenses.csv"'
    );

    res.send('\uFEFF' + header + rows);
  } catch (error) {
    console.error('CSV export error:', error);

    res.status(500).json({
      message: 'Unable to export expense records.',
    });
  }
});

export default router;
