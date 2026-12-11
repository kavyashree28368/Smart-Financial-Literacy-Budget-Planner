import React, { useEffect, useState } from 'react';
import { BookOpen, PlayCircle, ShieldCheck, HelpCircle, Award, CheckCircle2, Flame } from 'lucide-react';
import { api } from '../services/api';
import type { LearningProgress } from '../types';

const ARTICLES = [
  {
    id: 'emergency-fund-101',
    title: 'Building Your First ₹15,000 Emergency Fund as a Student',
    readTime: '4 min read',
    summary: 'Why keeping 3 months of essential hostel/commute expenses liquid prevents debt.',
    content:
      'Start by saving ₹500 per week into a separate zero-balance savings account. Never invest your emergency fund in volatile assets—keep it accessible for medical or urgent academic needs.',
  },
  {
    id: '50-30-20-india',
    title: 'The 50-30-20 Budgeting Rule Adapted for ₹8,000 Allowance',
    readTime: '5 min read',
    summary: 'How to split rent, groceries, wants, and laptop savings without feeling restricted.',
    content:
      'Allocate ~50% (₹4,000) to essentials like rent, groceries, and books; ~30% (₹2,400) to dining and flexible wants; and ~20% (₹1,600) straight to your Laptop Savings goal on day 1 of the month.',
  },
];

const VIDEOS = [
  {
    id: 'mutual-funds-basics',
    title: 'Mutual Funds & SIPs Explained for Beginners',
    duration: '06:45',
    description: 'Understand index funds, compounding, risk vs return, and starting a ₹500 SIP.',
    keyTakeaways: [
      'SIPs average out market volatility through Rupee Cost Averaging.',
      'Equity mutual funds suit 5+ year goals; liquid funds suit short-term goals.',
      'Always check expense ratio and exit load before investing.',
    ],
  },
  {
    id: 'stock-market-risk',
    title: 'Stock Markets: Risk, Diversification & Avoiding Hype',
    duration: '08:15',
    description: 'Learn why diversification beats stock tips and how to evaluate risk.',
    keyTakeaways: [
      'Never invest money you need within the next 12 months into stocks.',
      'Diversify across sectors rather than betting on a single trending stock.',
    ],
  },
];

const AWARENESS = [
  {
    id: 'debt-trap',
    title: 'Avoiding BNPL & Credit Card Debt Traps',
    summary: 'Late fees and 36–42% APR interest can derail student budgets.',
    detail: 'Always pay full statement balances on time and avoid Buy-Now-Pay-Later for impulse online shopping.',
  },
  {
    id: 'smart-shopping',
    title: 'Smart Grocery & Unit-Price Shopping',
    summary: 'Compare ₹ per kg/litre across kirana stores and wholesale marts.',
    detail: 'Always check expiry dates before buying discounted bulk items so savings do not turn into food waste.',
  },
];

const QUIZZES = [
  {
    id: 'budget-quiz',
    title: 'Budgeting & Savings Fundamentals',
    questions: [
      {
        q: 'If your monthly allowance is ₹8,000 and you follow a 20% savings target, how much should you save monthly?',
        options: ['₹800', '₹1,600', '₹3,200'],
        answer: 1,
        explanation: '20% of ₹8,000 is ₹1,600. Paying yourself first on day 1 keeps goals on track.',
      },
      {
        q: 'Which expense is considered a Fixed Expense?',
        options: ['Hostel Rent', 'Weekend Dining', 'Online Shopping'],
        answer: 0,
        explanation: 'Hostel/PG rent stays consistent every month, unlike variable discretionary spending.',
      },
    ],
  },
];

const CHALLENGES = [
  { id: 'no-impulse-day', title: 'No-Impulse-Buy 48h Challenge', reward: 'Save ~₹300' },
  { id: 'weekly-500', title: 'Save ₹500 Weekly Streak', reward: '₹2,000/month' },
];

export function LearnPage() {
  const [tab, setTab] = useState<'articles' | 'videos' | 'awareness' | 'quizzes'>('articles');
  const [progress, setProgress] = useState<LearningProgress | null>(null);
  const [activeVideo, setActiveVideo] = useState<(typeof VIDEOS)[0] | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const load = async () => {
    const res = await api.get<{ progress: LearningProgress }>('/literacy');
    setProgress(res.progress);
  };

  useEffect(() => {
    load();
  }, []);

  const markComplete = async (section: 'article' | 'video' | 'awareness' | 'challenge', item_id: string) => {
    const res = await api.post<{ progress: LearningProgress }>('/literacy/complete', {
      section,
      item_id,
    });
    setProgress(res.progress);
  };

  const submitQuiz = async () => {
    const qz = QUIZZES[0];
    let correct = 0;
    qz.questions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.answer) correct++;
    });
    const score = Math.round((correct / qz.questions.length) * 100);
    setQuizSubmitted(true);
    const res = await api.post<{ progress: LearningProgress }>('/literacy/quiz-score', {
      quiz_id: qz.id,
      score,
    });
    setProgress(res.progress);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Financial Literacy Hub</h1>
          <p className="text-sm text-slate-500">
            Articles, investing lessons, financial awareness, interactive quizzes & savings challenges.
          </p>
        </div>
        {progress && (
          <div className="flex flex-wrap gap-1.5">
            {progress.badges.map((b) => (
              <span
                key={b}
                className="px-3 py-1 rounded-full bg-[#E3F5EC] dark:bg-emerald-950 text-[#1D7A5C] dark:text-emerald-300 text-xs font-bold flex items-center gap-1"
              >
                <Award className="w-3.5 h-3.5" /> {b}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'articles', label: 'Articles', icon: BookOpen },
          { id: 'videos', label: 'Investing Videos', icon: PlayCircle },
          { id: 'awareness', label: 'Financial Awareness', icon: ShieldCheck },
          { id: 'quizzes', label: 'Quizzes', icon: HelpCircle },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              tab === t.id
                ? 'bg-[#2E9E7A] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'articles' && (
        <div className="grid md:grid-cols-2 gap-4">
          {ARTICLES.map((a) => {
            const done = progress?.completed_articles.includes(a.id);
            return (
              <div key={a.id} className="card-fintech p-5 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-bold text-base">{a.title}</h3>
                  <span className="text-[11px] text-slate-500 shrink-0">{a.readTime}</span>
                </div>
                <p className="text-xs text-slate-500">{a.summary}</p>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">{a.content}</p>
                <button
                  onClick={() => markComplete('article', a.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    done
                      ? 'bg-[#E3F5EC] text-[#1D7A5C]'
                      : 'bg-[#2E9E7A] text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {done ? 'Completed' : 'Mark as Read'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'videos' && (
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            {VIDEOS.map((v) => {
              const watched = progress?.watched_videos.includes(v.id);
              return (
                <div key={v.id} className="card-fintech p-5 space-y-3">
                  <div className="h-36 rounded-xl bg-gradient-to-br from-[#2E9E7A] to-emerald-800 text-white p-4 flex flex-col justify-between">
                    <span className="text-[11px] font-bold bg-black/25 px-2.5 py-0.5 rounded-full w-fit">
                      {v.duration}
                    </span>
                    <div className="font-bold text-base flex items-center gap-2">
                      <PlayCircle className="w-6 h-6 shrink-0" />
                      {v.title}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{v.description}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setActiveVideo(v);
                        markComplete('video', v.id);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#2E9E7A] text-white text-xs font-bold cursor-pointer"
                    >
                      {watched ? 'Replay Lesson' : 'Play Interactive Lesson'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {activeVideo && (
            <div className="card-fintech p-5 border-2 border-[#2E9E7A] space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-base">Now Playing: {activeVideo.title}</h3>
                <button
                  onClick={() => setActiveVideo(null)}
                  className="text-xs text-slate-500 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <ul className="list-disc pl-5 text-xs space-y-1">
                {activeVideo.keyTakeaways.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === 'awareness' && (
        <div className="grid md:grid-cols-2 gap-4">
          {AWARENESS.map((aw) => {
            const done = progress?.completed_awareness.includes(aw.id);
            return (
              <div key={aw.id} className="card-fintech p-5 space-y-2.5">
                <h3 className="font-bold text-base">{aw.title}</h3>
                <p className="text-xs text-[#2E9E7A] font-semibold">{aw.summary}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{aw.detail}</p>
                <button
                  onClick={() => markComplete('awareness', aw.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#E3F5EC] text-[#1D7A5C] text-xs font-bold cursor-pointer"
                >
                  {done ? 'Acknowledged ✓' : 'Mark Understood'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'quizzes' && (
        <div className="card-fintech p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-base">{QUIZZES[0].title}</h3>
            {progress?.quiz_scores[QUIZZES[0].id] !== undefined && (
              <span className="px-3 py-1 rounded-full bg-[#E3F5EC] text-[#1D7A5C] text-xs font-bold">
                Best Score: {progress.quiz_scores[QUIZZES[0].id]}%
              </span>
            )}
          </div>
          {QUIZZES[0].questions.map((q, qIdx) => (
            <div key={qIdx} className="p-4 rounded-xl bg-[#F2F5F8] dark:bg-slate-800 space-y-2">
              <div className="font-semibold text-sm">
                {qIdx + 1}. {q.q}
              </div>
              <div className="space-y-1.5">
                {q.options.map((opt, oIdx) => (
                  <label key={oIdx} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name={`q-${qIdx}`}
                      checked={quizAnswers[qIdx] === oIdx}
                      onChange={() => setQuizAnswers((p) => ({ ...p, [qIdx]: oIdx }))}
                      className="accent-[#2E9E7A]"
                    />
                    {opt}
                  </label>
                ))}
              </div>
              {quizSubmitted && (
                <div className="text-xs text-[#1D7A5C] dark:text-emerald-300 font-medium pt-1">
                  Explanation: {q.explanation}
                </div>
              )}
            </div>
          ))}
          <button
            onClick={submitQuiz}
            className="px-5 py-2.5 rounded-xl bg-[#2E9E7A] text-white text-sm font-bold cursor-pointer"
          >
            Submit Quiz
          </button>
        </div>
      )}

      {/* Daily & Weekly Savings Challenges */}
      <div className="card-fintech p-5 space-y-3">
        <h2 className="font-bold text-base flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-500" />
          Daily & Weekly Savings Challenges
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {CHALLENGES.map((c) => {
            const done = progress?.challenges_completed.includes(c.id);
            return (
              <div
                key={c.id}
                className="p-4 rounded-xl bg-[#F2F5F8] dark:bg-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm">{c.title}</div>
                  <div className="text-xs text-[#2E9E7A]">{c.reward}</div>
                </div>
                <button
                  onClick={() => markComplete('challenge', c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    done ? 'bg-[#E3F5EC] text-[#1D7A5C]' : 'bg-[#2E9E7A] text-white'
                  }`}
                >
                  {done ? 'Completed ✓' : 'Complete'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
