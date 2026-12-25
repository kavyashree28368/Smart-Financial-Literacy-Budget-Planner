
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingDown,
  PiggyBank,
  Scale,
  ShoppingCart,
  ShoppingBag,
  Download,
  FileText,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Target,
  Receipt,
  RefreshCw,
} from 'lucide-react';

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';

import { jsPDF } from 'jspdf';
import { api, DATA_CHANGED_EVENT } from '../services/api';
import { formatINR } from '../utils/format';
import { useAuth } from '../context/AuthContext';

interface AnalyticsData {
  period: string;
  kpis: {
    monthly_income: number;
    total_expenses: number;
    total_savings: number;
    remaining_balance: number;
    grocery_spending: number;
    online_shopping_expenses: number;
    total_budget: number;
  };
  category_breakdown: Array<{
    category: string;
    amount: number;
  }>;
  savings_progress: Array<{
    name: string;
    saved: number;
    target: number;
    remaining: number;
  }>;
}

const CHART_COLORS = [
  '#2E9E7A',
  '#0EA5E9',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
];

export function DashboardPage() {
  const { user } = useAuth();

  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setRefreshing(true);

    try {
      const result = await api.get<AnalyticsData>(
        `/analytics?period=${period}`
      );

      setData(result);
      setError('');
    } catch (err) {
      console.error('Dashboard analytics error:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load dashboard data.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);

      try {
        const result = await api.get<AnalyticsData>(
          `/analytics?period=${period}`
        );

        if (active) {
          setData(result);
          setError('');
        }
      } catch (err) {
        if (active) {
          console.error('Dashboard analytics error:', err);
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load dashboard data.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [period, user]);

  useEffect(() => {
    const handleDataChanged = () => fetchAnalytics();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchAnalytics();
      }
    };

    window.addEventListener(DATA_CHANGED_EVENT, handleDataChanged);
    window.addEventListener('focus', handleDataChanged);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleDataChanged);
      window.removeEventListener('focus', handleDataChanged);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchAnalytics]);

  const handleExportCSV = async () => {
    try {
      const csv = await api.get<string>('/analytics/export-csv');
      const blob = new Blob([csv], {
        type: 'text/csv;charset=utf-8;',
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');

      a.href = url;
      a.download = `smart-budget-report-${period}.csv`;
      a.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      alert(
        err instanceof Error ? err.message : 'Unable to export CSV.'
      );
    }
  };

  const handleExportPDF = () => {
    if (!data) return;

    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.setTextColor(46, 158, 122);
    doc.text('Smart Financial Literacy & Budget Planner', 14, 20);

    doc.setFontSize(11);
    doc.setTextColor(60);
    doc.text(
      `Financial Summary Report (${period.toUpperCase()}) - ${user?.name || 'User'}`,
      14,
      28
    );
    doc.text(
      `Generated on: ${new Date().toLocaleDateString('en-IN')}`,
      14,
      34
    );

    doc.setFontSize(12);
    doc.setTextColor(15);

    const lines = [
      `Monthly Income: INR ${data.kpis.monthly_income.toLocaleString('en-IN')}`,
      `Total Expenses: INR ${data.kpis.total_expenses.toLocaleString('en-IN')}`,
      `Total Savings: INR ${data.kpis.total_savings.toLocaleString('en-IN')}`,
      `Remaining Balance: INR ${data.kpis.remaining_balance.toLocaleString('en-IN')}`,
      `Grocery Spending: INR ${data.kpis.grocery_spending.toLocaleString('en-IN')}`,
      `Online Shopping: INR ${data.kpis.online_shopping_expenses.toLocaleString('en-IN')}`,
    ];

    lines.forEach((line, index) => {
      doc.text(line, 14, 46 + index * 8);
    });

    let yPosition = 102;
    doc.text('Category Breakdown:', 14, yPosition);

    data.category_breakdown.forEach((category) => {
      yPosition += 7;

      if (yPosition > 275) {
        doc.addPage();
        yPosition = 20;
      }

      doc.text(
        `- ${category.category}: INR ${category.amount.toLocaleString('en-IN')}`,
        18,
        yPosition
      );
    });

    doc.save(`smart-budget-report-${period}.pdf`);
  };

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-24 card-fintech animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 card-fintech animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card-fintech p-8 text-center space-y-4">
        <p className="text-rose-600 font-semibold">
          {error || 'Unable to load dashboard data.'}
        </p>
        <button
          onClick={fetchAnalytics}
          className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-sm font-semibold"
        >
          Try Again
        </button>
      </div>
    );
  }

  const hasExpenses = data.kpis.total_expenses > 0;
  const hasBudget = data.kpis.total_budget > 0;
  const hasCategories = data.category_breakdown.some(
    (item) => item.amount > 0
  );
  const hasGoals = data.savings_progress.length > 0;

  const donutData = hasBudget
    ? [
        { name: 'Spent', value: data.kpis.total_expenses },
        {
          name: 'Remaining Budget',
          value: Math.max(0, data.kpis.total_budget - data.kpis.total_expenses),
        },
      ]
    : [{ name: 'No budget set', value: 1 }];

  const categoryChartData = hasCategories
    ? data.category_breakdown
    : [{ category: 'No expenses', amount: 0 }];

  const savingsChartData = hasGoals
    ? data.savings_progress.map((goal) => ({
        ...goal,
        remaining: Math.max(0, goal.remaining),
      }))
    : [{ name: 'No goals yet', saved: 0, remaining: 0 }];

  const kpiCards = [
    {
      label: 'Monthly Income',
      value: formatINR(data.kpis.monthly_income),
      icon: Wallet,
      color: 'text-[#2E9E7A]',
      bg: 'bg-[#E3F5EC] dark:bg-emerald-950/60',
    },
    {
      label: 'Total Expenses',
      value: formatINR(data.kpis.total_expenses),
      icon: TrendingDown,
      color: 'text-rose-600',
      bg: 'bg-rose-50 dark:bg-rose-950/40',
    },
    {
      label: 'Total Savings',
      value: formatINR(data.kpis.total_savings),
      icon: PiggyBank,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      label: 'Remaining Balance',
      value: formatINR(data.kpis.remaining_balance),
      icon: Scale,
      color: 'text-sky-600',
      bg: 'bg-sky-50 dark:bg-sky-950/40',
    },
    {
      label: 'Grocery Spending',
      value: formatINR(data.kpis.grocery_spending),
      icon: ShoppingCart,
      color: 'text-amber-600',
      bg: 'bg-amber-50 dark:bg-amber-950/40',
    },
    {
      label: 'Online Shopping',
      value: formatINR(data.kpis.online_shopping_expenses),
      icon: ShoppingBag,
      color: 'text-violet-600',
      bg: 'bg-violet-50 dark:bg-violet-950/40',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Financial overview & live analytics in ₹
          </p>
          {error && (
            <p className="text-xs text-rose-600 mt-1">
              Refresh failed: {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
            {(['weekly', 'monthly', 'yearly'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  period === p
                    ? 'bg-[#2E9E7A] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={fetchAnalytics}
            disabled={refreshing}
            title="Refresh dashboard"
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold flex items-center gap-1.5 hover:border-[#2E9E7A] disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#2E9E7A] ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold flex items-center gap-1.5 hover:border-[#2E9E7A]"
          >
            <Download className="w-3.5 h-3.5 text-[#2E9E7A]" />
            CSV
          </button>

          <button
            onClick={handleExportPDF}
            className="px-3 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#248264]"
          >
            <FileText className="w-3.5 h-3.5" />
            PDF Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((k) => (
          <div
            key={k.label}
            className="card-fintech p-4 sm:p-5 flex items-center gap-3.5"
          >
            <div
              className={`w-11 h-11 rounded-2xl ${k.bg} flex items-center justify-center shrink-0`}
            >
              <k.icon className={`w-5 h-5 ${k.color}`} />
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {k.label}
              </div>
              <div className="text-lg sm:text-xl font-bold mt-0.5">
                {k.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { to: '/goals', label: 'Smart Goals', sub: 'Laptop & Emergency', icon: Target },
          { to: '/grocery', label: 'Grocery Planner', sub: 'Lists & Price Compare', icon: ShoppingCart },
          { to: '/expiry', label: 'Expiry Checker', sub: 'Scan & Track Freshness', icon: ShieldAlert },
          { to: '/wellbeing', label: 'Wellbeing Hub', sub: 'Score & AI Coach', icon: Sparkles },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="card-fintech p-4 hover:border-[#2E9E7A] flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950 text-[#2E9E7A] flex items-center justify-center">
                <item.icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold group-hover:text-[#2E9E7A]">
                  {item.label}
                </div>
                <div className="text-[11px] text-slate-500">{item.sub}</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2E9E7A]" />
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Spending vs Budget */}
        <div className="card-fintech p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base">Spending vs Budget</h3>
              <p className="text-xs text-slate-500">
                Total Spent {formatINR(data.kpis.total_expenses)} of{' '}
                {formatINR(data.kpis.total_budget)}
              </p>
            </div>
            <Link to="/budget" className="text-xs font-semibold text-[#2E9E7A] hover:underline">
              Adjust Limits →
            </Link>
          </div>

          <div className="h-64 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={hasBudget ? 4 : 0}
                  dataKey="value"
                >
                  {hasBudget ? (
                    <>
                      <Cell fill="#2E9E7A" />
                      <Cell fill="#E3F5EC" />
                    </>
                  ) : (
                    <Cell fill="#CBD5E1" />
                  )}
                </Pie>
                {hasBudget && (
                  <Tooltip formatter={(v: number) => formatINR(v)} />
                )}
                {hasBudget && <Legend />}
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs text-slate-500">Total spent</span>
              <strong className="text-xl">{formatINR(data.kpis.total_expenses)}</strong>
              {!hasBudget && (
                <span className="text-[10px] text-slate-400 mt-1">
                  Set a budget to begin
                </span>
              )}
            </div>
          </div>

          {!hasExpenses && (
            <p className="text-center text-xs text-slate-500">
              No expenses yet. Add your first transaction to see your spending.
            </p>
          )}
        </div>

        {/* Expenses by Category */}
        <div className="card-fintech p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base">Expenses by Category</h3>
              <p className="text-xs text-slate-500">
                Auto-updated from your transactions
              </p>
            </div>
            <Link to="/expenses" className="text-xs font-semibold text-[#2E9E7A] hover:underline">
              View All →
            </Link>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  domain={[0, (max: number) => max === 0 ? 100 : max]}
                />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                  {categoryChartData.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {!hasCategories && (
            <p className="text-center text-xs text-slate-500">
              Your category-wise spending will appear here after adding expenses.
            </p>
          )}
        </div>

        {/* Savings Goals Progress */}
        <div className="card-fintech p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base">Savings Goals Progress</h3>
              <p className="text-xs text-slate-500">
                Saved vs Remaining target (₹)
              </p>
            </div>
            <Link
              to="/invoices"
              className="text-xs font-semibold text-[#2E9E7A] hover:underline flex items-center gap-1"
            >
              <Receipt className="w-3.5 h-3.5" />
              Invoices
            </Link>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={savingsChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11 }}
                  domain={[0, (max: number) => max === 0 ? 100 : max]}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={110}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                {hasGoals && <Legend />}
                <Bar
                  dataKey="saved"
                  name="Saved (₹)"
                  stackId="a"
                  fill="#2E9E7A"
                />
                <Bar
                  dataKey="remaining"
                  name="Remaining (₹)"
                  stackId="a"
                  fill="#CBD5E1"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {!hasGoals && (
            <p className="text-center text-xs text-slate-500">
              No savings goals yet. Create a goal to track your progress here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
