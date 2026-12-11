import React, { useEffect, useState } from 'react';
import { Target, Plus, Trash2, Edit3, Award, Laptop, Shield, GraduationCap } from 'lucide-react';
import { api } from '../services/api';
import { formatDate, formatINR } from '../utils/format';
import type { Goal } from '../types';

export function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Laptop Savings');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('0');
  const [deadline, setDeadline] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addAmounts, setAddAmounts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const loadGoals = async () => {
    setLoading(true);
    try {
      const data = await api.get<{ goals: Goal[] }>('/goals');
      setGoals(data.goals);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const target = Number(targetAmount);
    const saved = Number(savedAmount || 0);
    if (!title.trim() || target <= 0 || !deadline) {
      setError('Please enter a valid title, target amount (> ₹0), and deadline.');
      return;
    }

    try {
      if (editingId) {
        await api.patch(`/goals/${editingId}`, {
          title: title.trim(),
          category,
          target_amount: target,
          saved_amount: saved,
          deadline,
        });
      } else {
        await api.post('/goals', {
          title: title.trim(),
          category,
          target_amount: target,
          saved_amount: saved,
          deadline,
        });
      }
      setTitle('');
      setTargetAmount('');
      setSavedAmount('0');
      setDeadline('');
      setEditingId(null);
      await loadGoals();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save goal');
    }
  };

  const handleAddSavings = async (goalId: string) => {
    const amt = Number(addAmounts[goalId]);
    if (!amt || amt <= 0) return;
    await api.post(`/goals/${goalId}/add-savings`, { amount: amt });
    setAddAmounts((prev) => ({ ...prev, [goalId]: '' }));
    await loadGoals();
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/goals/${id}`);
    await loadGoals();
  };

  const startEdit = (g: Goal) => {
    setEditingId(g.id);
    setTitle(g.title);
    setCategory(g.category);
    setTargetAmount(String(g.target_amount));
    setSavedAmount(String(g.saved_amount));
    setDeadline(g.deadline);
  };

  const getIcon = (cat: string) => {
    if (cat.toLowerCase().includes('laptop')) return Laptop;
    if (cat.toLowerCase().includes('emergency')) return Shield;
    if (cat.toLowerCase().includes('education')) return GraduationCap;
    return Target;
  };

  const totalSaved = goals.reduce((s, g) => s + g.saved_amount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.target_amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Smart Goal Setting</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track Emergency Fund, Laptop Savings, Higher Education, and custom milestones.
          </p>
        </div>
        <div className="card-fintech px-4 py-2.5 flex items-center gap-3">
          <Award className="w-5 h-5 text-[#2E9E7A]" />
          <div className="text-xs">
            <div className="text-slate-500">Total Saved Across Goals</div>
            <div className="font-bold text-sm">
              {formatINR(totalSaved)} / {formatINR(totalTarget)}
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Goal Form */}
      <form onSubmit={handleSubmit} className="card-fintech p-5 space-y-4">
        <h2 className="font-bold text-base flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#2E9E7A]" />
          {editingId ? 'Edit Financial Goal' : 'Create New Goal'}
        </h2>
        {error && <div className="text-xs text-rose-600 font-medium">{error}</div>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Goal title (e.g. Laptop Savings)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            <option value="Laptop Savings">Laptop Savings</option>
            <option value="Emergency Fund">Emergency Fund</option>
            <option value="Higher Education">Higher Education</option>
            <option value="Custom Goal">Custom Goal</option>
          </select>
          <input
            type="number"
            min="1"
            placeholder="Target Amount (₹)"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="Initial Saved (₹)"
            value={savedAmount}
            onChange={(e) => setSavedAmount(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            required
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white text-sm font-bold cursor-pointer"
          >
            {editingId ? 'Update Goal' : 'Add Goal'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setTitle('');
                setTargetAmount('');
                setSavedAmount('0');
                setDeadline('');
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Goals Grid */}
      {loading ? (
        <div className="h-40 card-fintech animate-pulse" />
      ) : goals.length === 0 ? (
        <div className="card-fintech p-8 text-center text-sm text-slate-500">
          No goals yet. Create your first savings goal above!
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((g) => {
            const Icon = getIcon(g.category);
            const badge =
              g.completion_percentage >= 100
                ? 'Goal Achieved!'
                : g.completion_percentage >= 50
                ? 'Halfway Hero'
                : g.completion_percentage >= 25
                ? 'Momentum Builder'
                : 'Just Started';

            return (
              <div key={g.id} className="card-fintech p-5 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950 text-[#2E9E7A] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-base">{g.title}</h3>
                        <span className="text-[11px] text-slate-500">
                          Deadline: {formatDate(g.deadline)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(g)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                        title="Edit Goal"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(g.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 cursor-pointer"
                        title="Delete Goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#2E9E7A]">{g.completion_percentage}% complete</span>
                      <span>
                        {formatINR(g.saved_amount)} / {formatINR(g.target_amount)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#2E9E7A] rounded-full transition-all duration-300"
                        style={{ width: `${g.completion_percentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Remaining: {formatINR(g.remaining_amount)}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#E3F5EC] dark:bg-emerald-950 text-[#1D7A5C] dark:text-emerald-300 font-semibold">
                        {badge}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="number"
                    min="1"
                    placeholder="Add ₹..."
                    value={addAmounts[g.id] || ''}
                    onChange={(e) =>
                      setAddAmounts((prev) => ({ ...prev, [g.id]: e.target.value }))
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSavings(g.id)}
                    className="px-3.5 py-2 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white text-xs font-bold cursor-pointer"
                  >
                    + Save
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
