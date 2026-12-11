import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  GraduationCap,
  Users,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  ShoppingBag,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { user, login, register, demoLogin } = useAuth();
  const navigate = useNavigate();

  const [showSmartModal, setShowSmartModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<'student' | 'common' | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSmartClick = () => {
    if (user) {
      navigate('/profile');
      return;
    }
    setShowSmartModal(true);
    setSelectedProfile(null);
    setError('');
  };

  const handleDemoStudent = async () => {
    setSubmitting(true);
    setError('');
    try {
      await demoLogin();
      navigate('/dashboard');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (authMode === 'login') {
        await login(email, password);
        navigate('/dashboard');
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          profile_type: selectedProfile || 'student',
        });
        navigate('/profile');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F8] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo size={46} />
          <div>
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              Smart Financial Literacy & Budget Planner
            </h1>
            <p className="text-xs font-semibold text-[#2E9E7A]">Learn. Save. Spend Smart.</p>
          </div>
        </div>
        {user ? (
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white text-sm font-semibold shadow-sm cursor-pointer transition-colors"
          >
            Go to Dashboard
          </button>
        ) : (
          <button
            onClick={() => {
              setShowSmartModal(true);
              setSelectedProfile('student');
              setAuthMode('login');
            }}
            className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:border-[#2E9E7A] cursor-pointer transition-colors"
          >
            Sign In
          </button>
        )}
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E3F5EC] dark:bg-emerald-950/70 text-[#1D7A5C] dark:text-emerald-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Built for Indian Students & Everyday Households (₹)
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Master Your Money. <br />
            <span className="text-[#2E9E7A]">Learn. Save. Spend Smart.</span>
          </h2>

          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
            Plan monthly budgets with interactive sliders, track expenses via manual entry, bank sync
            previews, or receipt OCR, manage smart grocery bills, check product expiry dates, and
            grow your financial wellbeing score.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleSmartClick}
              className="px-7 py-3.5 rounded-2xl bg-[#2E9E7A] hover:bg-[#248264] text-white font-bold text-base shadow-lg shadow-[#2E9E7A]/25 flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
            >
              <Sparkles className="w-5 h-5" />
              Smart
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={handleDemoStudent}
              disabled={submitting}
              className="px-5 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#2E9E7A] font-semibold text-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <GraduationCap className="w-4 h-4 text-[#2E9E7A]" />
              {submitting ? 'Loading Demo...' : 'Try Student Demo (₹8,000/mo)'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 max-w-lg">
            <div className="card-fintech p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Student Allowance</div>
              <div className="text-lg font-bold text-[#2E9E7A]">₹8,000</div>
            </div>
            <div className="card-fintech p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Laptop Goal</div>
              <div className="text-lg font-bold">₹45,000</div>
            </div>
            <div className="card-fintech p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Saved So Far</div>
              <div className="text-lg font-bold text-emerald-600">₹12,000</div>
            </div>
          </div>
        </div>

        {/* Right Feature Preview Card */}
        <div className="card-fintech p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#2E9E7A]">
                All-in-One Platform
              </div>
              <h3 className="text-xl font-bold mt-0.5">Everything Connected</h3>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E3F5EC] dark:bg-emerald-950 text-[#1D7A5C] dark:text-emerald-300 text-xs font-semibold">
              INR (₹) Ready
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            {[
              {
                icon: TrendingUp,
                title: 'Smart Budget & Goals',
                desc: 'Fixed vs Variable limits, Laptop & Emergency goals.',
              },
              {
                icon: ShoppingBag,
                title: 'Grocery & Bill PDF',
                desc: 'AI-ready lists, shop comparison & GST invoices.',
              },
              {
                icon: ShieldCheck,
                title: 'Product Expiry Checker',
                desc: 'EXPIRED / EXPIRING SOON / SAFE / UNKNOWN alerts.',
              },
              {
                icon: Sparkles,
                title: 'Savings Coach & Learn',
                desc: 'Wellbeing score /100, quizzes, videos & AI chat.',
              },
            ].map((f) => (
              <div
                key={f.title}
                className="p-4 rounded-xl bg-[#F2F5F8] dark:bg-slate-800/70 space-y-1.5"
              >
                <f.icon className="w-5 h-5 text-[#2E9E7A]" />
                <div className="font-semibold text-sm">{f.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-[#E3F5EC]/70 dark:bg-emerald-950/40 border border-[#2E9E7A]/20 flex items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
            <Lock className="w-4 h-4 text-[#2E9E7A] shrink-0" />
            <span>
              Persistent database storage, JWT authentication, and transparent labels for simulated
              bank sync, OCR, and AI assistant services.
            </span>
          </div>
        </div>
      </main>

      {/* Smart Onboarding / Profile Selection Modal */}
      {showSmartModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-fintech max-w-lg w-full p-6 sm:p-7 space-y-5 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setShowSmartModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-sm font-semibold cursor-pointer"
            >
              Close
            </button>

            {!selectedProfile ? (
              <>
                <div>
                  <h3 className="text-xl font-bold">Choose Your Profile</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Select how you want Smart Budget Planner tailored for you.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <button
                    onClick={() => setSelectedProfile('common')}
                    className="p-5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 hover:border-[#2E9E7A] text-left space-y-2 transition-all cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950 text-[#2E9E7A] flex items-center justify-center">
                      <Users className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-base group-hover:text-[#2E9E7A]">
                      Common People
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Household income, family grocery planning, bills, and emergency savings.
                    </p>
                  </button>

                  <button
                    onClick={() => setSelectedProfile('student')}
                    className="p-5 rounded-2xl border-2 border-[#2E9E7A] bg-[#E3F5EC]/30 dark:bg-emerald-950/20 text-left space-y-2 transition-all cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#2E9E7A] text-white flex items-center justify-center">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-base text-[#1D7A5C] dark:text-emerald-300">
                      Students
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Monthly allowance (₹8,000), hostel rent, laptop goal (₹45,000), and study
                      expenses.
                    </p>
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Want instant preview?</span>
                  <button
                    onClick={handleDemoStudent}
                    className="text-xs font-bold text-[#2E9E7A] hover:underline cursor-pointer"
                  >
                    Launch Student Demo Account →
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#2E9E7A] uppercase">
                      {selectedProfile === 'student' ? 'Student Profile' : 'Common People Profile'}
                    </div>
                    <h3 className="text-xl font-bold">
                      {authMode === 'register' ? 'Create Your Account' : 'Welcome Back'}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedProfile(null)}
                    className="text-xs text-slate-500 hover:text-[#2E9E7A] cursor-pointer"
                  >
                    ← Change Profile
                  </button>
                </div>

                <div className="flex gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setError('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-white dark:bg-slate-900 shadow-sm text-[#2E9E7A]'
                        : 'text-slate-500'
                    }`}
                  >
                    Register
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setError('');
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-white dark:bg-slate-900 shadow-sm text-[#2E9E7A]'
                        : 'text-slate-500'
                    }`}
                  >
                    Login
                  </button>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                  {authMode === 'register' && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E9E7A]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@smartbudget.in"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E9E7A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E9E7A]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-[#2E9E7A] hover:bg-[#248264] text-white font-bold text-sm shadow-md cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {submitting
                      ? 'Please wait...'
                      : authMode === 'register'
                      ? 'Continue to Settings'
                      : 'Sign In'}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={handleDemoStudent}
                  className="w-full py-2.5 rounded-xl bg-[#E3F5EC] dark:bg-emerald-950/60 text-[#1D7A5C] dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  One-Click Student Demo Login (student@smartbudget.in)
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
