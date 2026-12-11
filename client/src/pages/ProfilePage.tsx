import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, CheckCircle2, GraduationCap, Users, Bell, Moon, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { formatINR } from '../utils/format';
import type { Goal } from '../types';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [profileType, setProfileType] = useState<'student' | 'common'>(user?.profile_type || 'student');
  const [monthlyIncome, setMonthlyIncome] = useState(String(user?.monthly_income ?? 8000));
  const [spendingLimit, setSpendingLimit] = useState(String(user?.spending_limit ?? 6500));
  const [savingsTarget, setSavingsTarget] = useState(String(user?.savings_target ?? 45000));
  const [currentSavings, setCurrentSavings] = useState(String(user?.current_savings ?? 12000));
  const [notificationsEnabled, setNotificationsEnabled] = useState(user?.notifications_enabled ?? true);
  const [darkMode, setDarkMode] = useState(user?.dark_mode ?? false);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setProfileType(user.profile_type);
      setMonthlyIncome(String(user.monthly_income));
      setSpendingLimit(String(user.spending_limit));
      setSavingsTarget(String(user.savings_target));
      setCurrentSavings(String(user.current_savings));
      setNotificationsEnabled(user.notifications_enabled);
      setDarkMode(user.dark_mode);
    }
    api.get<{ goals: Goal[] }>('/goals').then((d) => setGoals(d.goals)).catch(() => {});
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    const inc = Number(monthlyIncome);
    const lim = Number(spendingLimit);
    const tgt = Number(savingsTarget);
    const cur = Number(currentSavings);
    if (inc < 0 || lim < 0 || tgt < 0 || cur < 0) {
      setError('Financial amounts cannot be negative.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        profile_type: profileType,
        monthly_income: inc,
        spending_limit: lim,
        savings_target: tgt,
        current_savings: cur,
        notifications_enabled: notificationsEnabled,
        dark_mode: darkMode,
        onboarding_completed: true,
      });
      setSavedMsg('Profile and financial preferences saved successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profile & Financial Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure your personal details, monthly income, spending limit, savings target, and preferences.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950/60 text-[#1D7A5C] dark:text-emerald-300 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card-fintech p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setProfileType('student')}
            className={`p-4 rounded-2xl border-2 text-left flex items-center gap-3 cursor-pointer transition-all ${
              profileType === 'student'
                ? 'border-[#2E9E7A] bg-[#E3F5EC]/40 dark:bg-emerald-950/30'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <GraduationCap className="w-6 h-6 text-[#2E9E7A]" />
            <div>
              <div className="font-bold text-sm">Students</div>
              <div className="text-xs text-slate-500">Allowance & study goals</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setProfileType('common')}
            className={`p-4 rounded-2xl border-2 text-left flex items-center gap-3 cursor-pointer transition-all ${
              profileType === 'common'
                ? 'border-[#2E9E7A] bg-[#E3F5EC]/40 dark:bg-emerald-950/30'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <Users className="w-6 h-6 text-[#2E9E7A]" />
            <div>
              <div className="font-bold text-sm">Common People</div>
              <div className="text-xs text-slate-500">Salary & household budget</div>
            </div>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {profileType === 'student' ? 'Monthly Allowance (₹)' : 'Monthly Income (₹)'}
            </label>
            <input
              type="number"
              min="0"
              required
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Monthly Spending Limit (₹)</label>
            <input
              type="number"
              min="0"
              required
              value={spendingLimit}
              onChange={(e) => setSpendingLimit(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Primary Savings Target (₹)</label>
            <input
              type="number"
              min="0"
              required
              value={savingsTarget}
              onChange={(e) => setSavingsTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Current Total Savings (₹)</label>
            <input
              type="number"
              min="0"
              required
              value={currentSavings}
              onChange={(e) => setCurrentSavings(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-2">
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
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

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white font-bold text-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      {/* Active Financial Goals Snapshot */}
      <div className="card-fintech p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-[#2E9E7A]" />
            Your Financial Goals
          </h2>
          <Link to="/goals" className="text-xs font-semibold text-[#2E9E7A] hover:underline">
            Manage Goals →
          </Link>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {goals.map((g) => (
            <div key={g.id} className="p-3.5 rounded-xl bg-[#F2F5F8] dark:bg-slate-800/70 space-y-1.5">
              <div className="font-semibold text-sm">{g.title}</div>
              <div className="text-xs text-slate-500">
                {formatINR(g.saved_amount)} / {formatINR(g.target_amount)}
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-[#2E9E7A] rounded-full"
                  style={{ width: `${g.completion_percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
