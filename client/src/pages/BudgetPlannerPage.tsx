import React, { useEffect, useState } from 'react';
import { Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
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

  const load = async () => {
    const res = await api.get<BudgetResponse>('/budgets');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSliderChange = (category: string, value: number) => {
    if (!data) return;
    setData({
      ...data,
      limits: data.limits.map((l) =>
        l.category === category
          ? {
              ...l,
              monthly_limit: value,
              remaining: value - l.spent,
              utilization_pct: value > 0 ? Math.round((l.spent / value) * 100) : 0,
            }
          : l
      ),
    });
  };

  const handleSliderCommit = async (limit: BudgetLimit) => {
    setSavingCat(limit.category);
    await api.put('/budgets', {
      category: limit.category,
      expense_type: limit.expense_type,
      monthly_limit: limit.monthly_limit,
    });
    setSavingCat(null);
    await load();
  };

  if (!data) return <div className="h-48 card-fintech animate-pulse" />;

  const fixed = data.limits.filter((l) => l.expense_type === 'fixed');
  const variable = data.limits.filter((l) => l.expense_type === 'variable');

  const renderGroup = (title: string, subtitle: string, items: BudgetLimit[]) => (
    <div className="card-fintech p-5 space-y-4">
      <div>
        <h2 className="font-bold text-lg">{title}</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="space-y-4">
        {items.map((item) => {
          const over = item.spent > item.monthly_limit;
          return (
            <div key={item.category} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <div className="font-semibold flex items-center gap-2">
                  {item.category}
                  {savingCat === item.category && (
                    <span className="text-[10px] text-[#2E9E7A]">Saving...</span>
                  )}
                </div>
                <div className="text-xs font-semibold">
                  Spent {formatINR(item.spent)} / Limit {formatINR(item.monthly_limit)}
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(5000, Math.round(data.summary.monthly_income * 0.6))}
                step={100}
                value={item.monthly_limit}
                onChange={(e) => handleSliderChange(item.category, Number(e.target.value))}
                onMouseUp={() => handleSliderCommit(item)}
                onTouchEnd={() => handleSliderCommit(item)}
                className="w-full accent-[#2E9E7A] cursor-pointer"
              />

              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    over ? 'bg-rose-500' : 'bg-[#2E9E7A]'
                  }`}
                  style={{ width: `${Math.min(100, item.utilization_pct)}%` }}
                />
              </div>

              <div className="flex justify-between text-[11px]">
                <span className={over ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
                  {over
                    ? `Over budget by ${formatINR(item.spent - item.monthly_limit)}`
                    : `Remaining: ${formatINR(item.remaining)}`}
                </span>
                <span className="text-slate-500">{item.utilization_pct}% used</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Smart Budget Planner</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Separate Fixed & Variable expenses and adjust monthly limits with interactive sliders.
          </p>
        </div>
        <div className="card-fintech px-4 py-2.5 text-xs">
          <div>
            Income: <strong>{formatINR(data.summary.monthly_income)}</strong> • Planned:{' '}
            <strong>{formatINR(data.summary.total_budgeted)}</strong>
          </div>
          <div className="text-[#2E9E7A] font-semibold">
            Recommended Savings (20%): {formatINR(data.summary.recommended_savings)}
          </div>
        </div>
      </div>

      {/* Automatic Recommendations */}
      <div className="card-fintech p-4 space-y-2 bg-[#E3F5EC]/50 dark:bg-emerald-950/30">
        <div className="font-bold text-sm flex items-center gap-2 text-[#1D7A5C] dark:text-emerald-300">
          <Sparkles className="w-4 h-4" />
          Automatic Spending Recommendations
        </div>
        {data.recommendations.map((rec, i) => (
          <div key={i} className="text-xs flex items-center gap-2 text-slate-700 dark:text-slate-200">
            {rec.toLowerCase().includes('over') || rec.toLowerCase().includes('exceed') ? (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#2E9E7A] shrink-0" />
            )}
            <span>{rec}</span>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {renderGroup('Fixed Expenses', 'Rent, Utilities, Education, Internet/Mobile', fixed)}
        {renderGroup(
          'Variable Expenses',
          'Groceries, Dining, Transportation, Entertainment, Online Shopping',
          variable
        )}
      </div>
    </div>
  );
}
