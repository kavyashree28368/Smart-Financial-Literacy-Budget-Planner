
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Save,
  CheckCircle2,
  Bell,
  Moon,
  Target,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { formatINR } from '../utils/format';
import type { Goal } from '../types';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');

  // Financial values are not automatically displayed.
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [spendingLimit, setSpendingLimit] = useState('');
  const [savingsTarget, setSavingsTarget] = useState('');
  const [currentSavings, setCurrentSavings] = useState('');

  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.notifications_enabled ?? true
  );

  const [darkMode, setDarkMode] = useState(
    user?.dark_mode ?? false
  );

  const [goals, setGoals] = useState<Goal[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setNotificationsEnabled(user.notifications_enabled);
      setDarkMode(user.dark_mode);
    }

    api
      .get<{ goals: Goal[] }>('/goals')
      .then((d) => setGoals(d.goals))
      .catch(() => {});
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError('');
    setSavedMsg('');

    if (
      monthlyIncome.trim() === '' ||
      spendingLimit.trim() === '' ||
      savingsTarget.trim() === '' ||
      currentSavings.trim() === ''
    ) {
      setError('Please enter all four financial amounts.');
      return;
    }

    const inc = Number(monthlyIncome);
    const lim = Number(spendingLimit);
    const tgt = Number(savingsTarget);
    const cur = Number(currentSavings);

    if (
      ![inc, lim, tgt, cur].every(Number.isFinite) ||
      inc < 0 ||
      lim < 0 ||
      tgt < 0 ||
      cur < 0
    ) {
      setError('Please enter valid financial amounts. Negative values are not allowed.');
      return;
    }

    setSaving(true);

    try {
      await updateProfile({
        name: name.trim(),
        monthly_income: inc,
        spending_limit: lim,
        savings_target: tgt,
        current_savings: cur,
        notifications_enabled: notificationsEnabled,
        dark_mode: darkMode,
        onboarding_completed: true,
      });

      // Clear financial amounts from the visible form.
      setMonthlyIncome('');
      setSpendingLimit('');
      setSavingsTarget('');
      setCurrentSavings('');

      setSavedMsg(
        'Your settings have been saved successfully!'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to save profile'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold">
          Profile & Financial Settings
        </h1>

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your personal details and financial preferences.
        </p>
      </div>

      {/* Welcome Message */}
      <div className="p-5 rounded-2xl border border-[#2E9E7A]/40 bg-[#E3F5EC]/40 dark:bg-emerald-950/30">
        <h2 className="text-xl font-bold">
          Welcome, {user?.name || name || 'User'}! 👋
        </h2>

        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          Your personal financial space.
        </p>

        <p className="text-sm mt-2">
          Manage your income, expenses and savings in one place.
          Keep track of your financial progress and work towards
          achieving your financial goals.
        </p>
      </div>

      {/* Success Message */}
      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950/60 text-[#1D7A5C] dark:text-emerald-300 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="card-fintech p-6 space-y-5"
      >

        {/* Personal Details */}
        <div className="grid sm:grid-cols-2 gap-4">

          <div>
            <label className="block text-xs font-semibold mb-1">
              Full Name
            </label>

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Email
            </label>

            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-sm text-slate-500"
            />
          </div>

        </div>

        {/* Financial Details */}
        <div>
          <h2 className="font-bold text-base mb-3">
            Financial Information
          </h2>

          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Enter your financial details. After saving, the
            amounts will be cleared from these input fields.
          </p>

          <div className="grid sm:grid-cols-2 gap-4">

            <div>
              <label className="block text-xs font-semibold mb-1">
                Monthly Income (₹)
              </label>

              <input
                type="number"
                min="0"
                required
                placeholder="Enter monthly income"
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Monthly Spending Limit (₹)
              </label>

              <input
                type="number"
                min="0"
                required
                placeholder="Enter spending limit"
                value={spendingLimit}
                onChange={(e) => setSpendingLimit(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Primary Savings Target (₹)
              </label>

              <input
                type="number"
                min="0"
                required
                placeholder="Enter savings target"
                value={savingsTarget}
                onChange={(e) => setSavingsTarget(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Current Total Savings (₹)
              </label>

              <input
                type="number"
                min="0"
                required
                placeholder="Enter current savings"
                value={currentSavings}
                onChange={(e) => setCurrentSavings(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

          </div>
        </div>

        {/* Preferences */}
        <div className="flex flex-col sm:flex-row gap-4 pt-2">

          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) =>
                setNotificationsEnabled(e.target.checked)
              }
              className="w-4 h-4 accent-[#2E9E7A]"
            />

            <Bell className="w-4 h-4 text-[#2E9E7A]" />
            Enable Budget & Expiry Notifications
          </label>

          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={darkMode}
              onChange={(e) => setDarkMode(e.target.checked)}
              className="w-4 h-4 accent-[#2E9E7A]"
            />

            <Moon className="w-4 h-4 text-[#2E9E7A]" />
            Dark Mode
          </label>

        </div>

        {/* Save Button */}
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white font-bold text-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>

      </form>

      {/* Financial Goals */}
      <div className="card-fintech p-6 space-y-4">

        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-[#2E9E7A]" />
            Your Financial Goals
          </h2>

          <Link
            to="/goals"
            className="text-xs font-semibold text-[#2E9E7A] hover:underline"
          >
            Manage Goals →
          </Link>
        </div>

        {goals.length === 0 ? (
          <p className="text-sm text-slate-500">
            You haven't added any financial goals yet.
          </p>
        ) : (
          <div className="grid sm:grid-cols-3 gap-3">
            {goals.map((g) => (
              <div
                key={g.id}
                className="p-3.5 rounded-xl bg-[#F2F5F8] dark:bg-slate-800/70 space-y-1.5"
              >
                <div className="font-semibold text-sm">
                  {g.title}
                </div>

                <div className="text-xs text-slate-500">
                  {formatINR(g.saved_amount)} / {formatINR(g.target_amount)}
                </div>

                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-[#2E9E7A] rounded-full"
                    style={{
                      width: `${g.completion_percentage}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
