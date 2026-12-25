import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

import {
  api,
  DATA_CHANGED_EVENT,
} from '../services/api';

import { formatINR } from '../utils/format';
import type { BudgetLimit } from '../types';

interface BudgetResponse {
  limits: BudgetLimit[];
  summary: {
    monthly_income: number;
    total_budgeted: number;
    total_spent: number;
    recommended_savings: number;
  };
  recommendations: string[];
}

export function BudgetPlannerPage() {
  const [data, setData] = useState<BudgetResponse | null>(null);
  const [savingCat, setSavingCat] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get<BudgetResponse>('/budgets');
      setData(res);
      setError('');
    } catch (err) {
      console.error('Unable to load budget:', err);
      setError('Unable to load budget data.');
    }
  };

  useEffect(() => {
    load();

    const refresh = () => {
      load();
    };

    window.addEventListener(DATA_CHANGED_EVENT, refresh);

    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, refresh);
    };
  }, []);

  if (!data) {
    return (
      <div className="card-fintech p-6 text-center space-y-3">
        {error ? (
          <>
            <p className="text-rose-600">{error}</p>

            <button
              onClick={load}
              className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white"
            >
              Try Again
            </button>
          </>
        ) : (
          <div className="h-48 animate-pulse" />
        )}
      </div>
    );
  }

  const income = data.summary.monthly_income ?? 0;
  const planned = data.summary.total_budgeted ?? 0;
  const spent = data.summary.total_spent ?? 0;
  const savings = data.summary.recommended_savings ?? income * 0.2;

  const hasEntries = income > 0 || spent > 0 || planned > 0;

  const fixed = data.limits.filter(
    (item) => item.expense_type === 'fixed'
  );

  const variable = data.limits.filter(
    (item) => item.expense_type === 'variable'
  );

  const handleSliderChange = (
    category: string,
    value: number
  ) => {
    setData((previous) => {
      if (!previous) return previous;

      const updatedLimits = previous.limits.map((item) =>
        item.category === category
          ? {
              ...item,
              monthly_limit: value,
              remaining: value - (item.spent ?? 0),
              utilization_pct:
                value > 0
                  ? Math.round(
                      ((item.spent ?? 0) / value) * 100
                    )
                  : 0,
            }
          : item
      );

      const totalBudgeted = updatedLimits.reduce(
        (sum, item) => sum + (item.monthly_limit ?? 0),
        0
      );

      return {
        ...previous,
        limits: updatedLimits,
        summary: {
          ...previous.summary,
          total_budgeted: totalBudgeted,
        },
      };
    });
  };

  const handleSliderCommit = async (category: string) => {
    if (!data) return;

    const limit = data.limits.find(
      (item) => item.category === category
    );

    if (!limit) return;

    try {
      setSavingCat(category);
      setError('');

      await api.put('/budgets', {
        category: limit.category,
        expense_type: limit.expense_type,
        monthly_limit: limit.monthly_limit,
      });

      const updated = await api.get<BudgetResponse>('/budgets');

      setData(updated);

      window.dispatchEvent(
        new Event(DATA_CHANGED_EVENT)
      );
    } catch (err) {
      console.error('Unable to save budget limit:', err);
      setError('Unable to save budget. Please try again.');

      await load();
    } finally {
      setSavingCat(null);
    }
  };

  const renderGroup = (
    title: string,
    subtitle: string,
    items: BudgetLimit[]
  ) => (
    <div className="card-fintech p-5 space-y-4">
      <div>
        <h2 className="font-bold text-lg">{title}</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">
          No expenses added yet. Amount: {formatINR(0)}
        </p>
      ) : (
        <div className="space-y-5">
          {items.map((item) => {
            const limit = item.monthly_limit ?? 0;
            const itemSpent = item.spent ?? 0;
            const remaining = limit - itemSpent;
            const over = itemSpent > limit;

            const sliderMax = Math.max(
              100,
              Math.round(income * 0.6),
              limit
            );

            return (
              <div
                key={item.category}
                className="space-y-2"
              >
                <div className="flex items-center justify-between text-sm">
                  <div className="font-semibold flex items-center gap-2">
                    {item.category}

                    {savingCat === item.category && (
                      <span className="text-[10px] text-[#2E9E7A]">
                        Saving...
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-semibold">
                    Spent {formatINR(itemSpent)} / Limit{' '}
                    {formatINR(limit)}
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={sliderMax}
                  step={100}
                  value={Math.min(
                    Math.max(limit, 0),
                    sliderMax
                  )}
                  onChange={(e) =>
                    handleSliderChange(
                      item.category,
                      Number(e.target.value)
                    )
                  }
                  onPointerUp={() =>
                    handleSliderCommit(item.category)
                  }
                  onTouchEnd={() =>
                    handleSliderCommit(item.category)
                  }
                  onKeyUp={(e) => {
                    if (
                      [
                        'ArrowLeft',
                        'ArrowRight',
                        'ArrowUp',
                        'ArrowDown',
                        'Home',
                        'End',
                      ].includes(e.key)
                    ) {
                      handleSliderCommit(item.category);
                    }
                  }}
                  className="w-full accent-[#2E9E7A] cursor-pointer"
                />

                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      over ? 'bg-rose-500' : 'bg-[#2E9E7A]'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        limit > 0
                          ? (itemSpent / limit) * 100
                          : 0
                      )}%`,
                    }}
                  />
                </div>

                <div className="flex justify-between text-[11px]">
                  <span
                    className={
                      over
                        ? 'text-rose-600 font-semibold'
                        : 'text-slate-500'
                    }
                  >
                    {over
                      ? `Over budget by ${formatINR(
                          itemSpent - limit
                        )}`
                      : `Remaining: ${formatINR(remaining)}`}
                  </span>

                  <span className="text-slate-500">
                    {limit > 0
                      ? Math.round(
                          (itemSpent / limit) * 100
                        )
                      : 0}
                    % used
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Smart Budget Planner
          </h1>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            Separate Fixed & Variable expenses and adjust monthly
            limits with interactive sliders.
          </p>
        </div>

        <div className="card-fintech px-4 py-2.5 text-xs">
          <div>
            Income: <strong>{formatINR(income)}</strong> • Planned:{' '}
            <strong>{formatINR(planned)}</strong>
          </div>

          <div className="text-[#2E9E7A] font-semibold">
            Recommended Savings (20%): {formatINR(savings)}
          </div>
        </div>
      </div>

      {error && (
        <p className="text-sm text-rose-600">{error}</p>
      )}

      {/* Spending summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card-fintech p-4">
          <p className="text-xs text-slate-500">Total Spent</p>
          <p className="text-xl font-bold mt-1">
            {formatINR(spent)}
          </p>
        </div>

        <div className="card-fintech p-4">
          <p className="text-xs text-slate-500">Total Planned</p>
          <p className="text-xl font-bold mt-1">
            {formatINR(planned)}
          </p>
        </div>
      </div>

      {/* Automatic Recommendations */}
      <div className="card-fintech p-4 space-y-3 bg-[#E3F5EC]/50 dark:bg-emerald-950/30">
        <div className="font-bold text-sm flex items-center gap-2 text-[#1D7A5C] dark:text-emerald-300">
          <Sparkles className="w-4 h-4" />
          Automatic Spending Recommendations
        </div>

        {!hasEntries ? (
          <p className="text-xs text-slate-500">
            Add your income and expenses to receive spending
            recommendations.
          </p>
        ) : data.recommendations.length > 0 ? (
          data.recommendations.map((rec, index) => (
            <div
              key={index}
              className="text-xs flex items-center gap-2 text-slate-700 dark:text-slate-200"
            >
              {rec.toLowerCase().includes('over') ||
              rec.toLowerCase().includes('exceed') ? (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#2E9E7A] shrink-0" />
              )}

              <span>{rec}</span>
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-500">
            No recommendations available yet.
          </p>
        )}
      </div>

      {/* Expense groups */}
      <div className="grid lg:grid-cols-2 gap-5">
        {renderGroup(
          'Fixed Expenses',
          'Your entered fixed expenses',
          fixed
        )}

        {renderGroup(
          'Variable Expenses',
          'Your entered variable expenses',
          variable
        )}
      </div>
    </div>
  );
}