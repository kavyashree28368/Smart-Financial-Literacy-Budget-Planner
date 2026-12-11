import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Send,
  PieChart,
  BookOpen,
  Bell,
  TrendingUp,
  CreditCard,
  CalendarClock,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { formatDate, formatINR } from '../utils/format';
import type { Bill, Subscription } from '../types';

interface WellbeingData {
  score: number;
  breakdown: Array<{ label: string; score: number; max: number; detail: string }>;
  coach_suggestions: Array<{
    id: string;
    title: string;
    impact: string;
    reason: string;
    severity: string;
  }>;
  prediction: {
    next_month_estimated_spend: number;
    estimated_savings: number;
    basis: string;
  };
  subscriptions: Subscription[];
  bills: Bill[];
}

export function WellbeingHubPage() {
  const [data, setData] = useState<WellbeingData | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string; tag?: string }>>([
    {
      role: 'assistant',
      text: 'Hi! Ask me anything about your monthly budget, saving ₹500 weekly, reaching your ₹45,000 Laptop goal, or cutting online shopping.',
      tag: 'Savings Coach Assistant',
    },
  ]);
  const [sending, setSending] = useState(false);

  const load = async () => {
    const res = await api.get<WellbeingData>('/wellbeing/summary');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAskAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || sending) return;
    const q = chatInput.trim();
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setChatInput('');
    setSending(true);
    try {
      const res = await api.post<{ reply: string; mode: string; label?: string }>(
        '/wellbeing/ai-chat',
        { message: q }
      );
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, tag: res.label || 'Live AI' },
      ]);
    } finally {
      setSending(false);
    }
  };

  const toggleBill = async (id: string) => {
    await api.patch(`/wellbeing/bills/${id}/toggle`);
    await load();
  };

  const deleteSub = async (id: string) => {
    await api.delete(`/wellbeing/subscriptions/${id}`);
    await load();
  };

  if (!data) return <div className="h-48 card-fintech animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Financial Wellbeing Hub</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Central hub connecting Budget Planner, Savings Coach, AI Assistant & Educational
            Resources.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/budget"
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <PieChart className="w-3.5 h-3.5 text-[#2E9E7A]" /> Budget Planner
          </Link>
          <Link
            to="/notifications"
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5 text-[#2E9E7A]" /> Notifications
          </Link>
          <Link
            to="/learn"
            className="px-3 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" /> Financial Literacy
          </Link>
        </div>
      </div>

      {/* Wellbeing Score & Breakdown */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card-fintech p-6 flex flex-col items-center justify-center text-center space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#2E9E7A]">
            Financial Wellbeing Score
          </div>
          <div className="w-28 h-28 rounded-full border-8 border-[#2E9E7A] bg-[#E3F5EC]/50 dark:bg-emerald-950/40 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold">{data.score}</span>
            <span className="text-[11px] text-slate-500">out of 100</span>
          </div>
          <p className="text-xs text-slate-500">
            Calculated from budget adherence, savings consistency, expense ratio, and learning
            progress.
          </p>
        </div>

        <div className="lg:col-span-2 card-fintech p-5 space-y-3">
          <h2 className="font-bold text-base">Score Calculation Breakdown</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {data.breakdown.map((b) => (
              <div key={b.label} className="p-3.5 rounded-xl bg-[#F2F5F8] dark:bg-slate-800 space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span>{b.label}</span>
                  <span className="text-[#2E9E7A]">
                    {b.score} / {b.max}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-[#2E9E7A] rounded-full"
                    style={{ width: `${(b.score / b.max) * 100}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">{b.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Savings Coach + AI Financial Assistant */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card-fintech p-5 space-y-3">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#2E9E7A]" />
            Savings Coach Suggestions
          </h2>
          <div className="space-y-2.5">
            {data.coach_suggestions.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-[#F2F5F8] dark:bg-slate-800/70 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">{s.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E3F5EC] dark:bg-emerald-950 text-[#1D7A5C] dark:text-emerald-300 text-[11px] font-bold">
                    {s.impact}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{s.reason}</p>
              </div>
            ))}
          </div>
        </div>

        {/* AI Assistant Chat */}
        <div className="card-fintech p-5 flex flex-col justify-between space-y-3">
          <div>
            <h2 className="font-bold text-base">AI Financial Assistant</h2>
            <p className="text-[11px] text-slate-500">
              Uses configured AI API when available; otherwise runs a clearly labelled contextual
              simulated assistant.
            </p>
          </div>

          <div className="flex-1 max-h-72 overflow-y-auto space-y-2.5 pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#2E9E7A] text-white ml-8'
                    : 'bg-[#F2F5F8] dark:bg-slate-800 mr-8'
                }`}
              >
                {m.tag && (
                  <div className="text-[10px] font-bold uppercase opacity-75 mb-1">{m.tag}</div>
                )}
                {m.text}
              </div>
            ))}
          </div>

          <form onSubmit={handleAskAI} className="flex gap-2">
            <input
              type="text"
              placeholder="Ask e.g. How fast can I reach my ₹45,000 laptop goal?"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2.5 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Ask
            </button>
          </form>
        </div>
      </div>

      {/* Next-Month Prediction, Subscriptions & Bill Reminders */}
      <div className="grid md:grid-cols-3 gap-5">
        <div className="card-fintech p-5 space-y-2">
          <div className="font-bold text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#2E9E7A]" />
            Next-Month Prediction
          </div>
          <div className="text-2xl font-extrabold text-[#2E9E7A]">
            {formatINR(data.prediction.next_month_estimated_spend)}
          </div>
          <div className="text-xs text-slate-500">
            Estimated Savings: <strong>{formatINR(data.prediction.estimated_savings)}</strong>
          </div>
          <p className="text-[11px] text-slate-500">{data.prediction.basis}</p>
        </div>

        <div className="card-fintech p-5 space-y-2.5">
          <div className="font-bold text-sm flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#2E9E7A]" />
            Subscription Tracker
          </div>
          {data.subscriptions.map((s) => (
            <div key={s.id} className="flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold">{s.name}</div>
                <div className="text-slate-500">Renews {formatDate(s.next_renewal_date)}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold">{formatINR(s.amount)}</span>
                <button
                  onClick={() => deleteSub(s.id)}
                  className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="card-fintech p-5 space-y-2.5">
          <div className="font-bold text-sm flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#2E9E7A]" />
            Bill Payment Reminders
          </div>
          {data.bills.map((b) => (
            <div key={b.id} className="flex items-center justify-between text-xs">
              <button
                onClick={() => toggleBill(b.id)}
                className="flex items-center gap-2 text-left cursor-pointer"
              >
                <CheckCircle2
                  className={`w-4 h-4 ${b.is_paid ? 'text-[#2E9E7A]' : 'text-slate-300'}`}
                />
                <div>
                  <div className={`font-semibold ${b.is_paid ? 'line-through text-slate-400' : ''}`}>
                    {b.name}
                  </div>
                  <div className="text-slate-500">Due {formatDate(b.due_date)}</div>
                </div>
              </button>
              <span className="font-bold">{formatINR(b.amount)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
