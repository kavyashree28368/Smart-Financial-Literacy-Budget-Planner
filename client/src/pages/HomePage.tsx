import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  Lock,
  Eye,
  EyeOff,
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  ShoppingBag,
} from 'lucide-react';

import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const navigate = useNavigate();
  const { user, login, register } = useAuth();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const passwordValid =
    password.length >= 10 &&
    /[A-Z]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (authMode === 'register') {
      if (!name.trim()) {
        setError('Please enter your name.');
        return;
      }

      if (!passwordValid) {
        setError(
          'Password must contain at least 10 characters, one uppercase letter and one special character.'
        );
        return;
      }
    }

    try {
      setLoading(true);

      if (authMode === 'register') {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          profile_type: 'common',
        });

        navigate('/profile');
      } else {
        await login(email.trim(), password);
        navigate('/dashboard');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] dark:bg-[#0B1220]">
      <header className="flex items-center justify-between px-6 py-5 md:px-12">
  <div className="flex items-center gap-3">
    <BrandLogo />
    <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
      Smart Financial Literacy & Budget Planner
    </span>
  </div>

        
      </header>

      <main className="mx-auto grid min-h-[85vh] max-w-7xl items-center gap-12 px-6 py-10 lg:grid-cols-2 lg:px-12">
        <section className="space-y-8">
          

          <div>
            <h1 className="max-w-1xl mx-auto text-center text-1xl font-extrabold leading-tight text-slate-900 dark:text-white md:text-2xl">
              Take control of your money.
              <span className="text-[#2E9E7A]"> Build your future.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-center text-base leading-7 text-slate-600 dark:text-slate-300">
              Plan monthly budgets, track expenses, manage grocery bills,
              monitor product expiry dates and build better financial habits
              in one place.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#E1F3EC] text-[#2E9E7A]">
                <TrendingUp size={22} />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                Smart Budgeting
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Plan income, expenses and savings goals.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <ShoppingBag size={22} />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                Smart Grocery Planner
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Manage shopping lists and expiry dates.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl dark:border-slate-700 dark:bg-slate-800 md:p-9">
            <div className="mb-7 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E1F3EC] text-[#2E9E7A]">
                <Wallet size={28} />
              </div>

              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {authMode === 'register'
                  ? 'Create your account'
                  : 'Welcome back'}
              </h2>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {authMode === 'register'
                  ? 'Start your financial planning journey.'
                  : 'Login to continue your financial journey.'}
              </p>
            </div>

            <div className="mb-6 flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setError('');
                }}
                className={`flex-1 rounded-lg py-3 text-sm font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-white text-[#2E9E7A] shadow-sm dark:bg-slate-800'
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
                className={`flex-1 rounded-lg py-3 text-sm font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-white text-[#2E9E7A] shadow-sm dark:bg-slate-800'
                    : 'text-slate-500'
                }`}
              >
                Login
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {authMode === 'register' && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Full name
                  </label>

                  <div className="relative">
                    <User
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm outline-none focus:border-[#2E9E7A] focus:ring-2 focus:ring-[#2E9E7A]/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Email address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm outline-none focus:border-[#2E9E7A] focus:ring-2 focus:ring-[#2E9E7A]/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete={
                      authMode === 'register'
                        ? 'new-password'
                        : 'current-password'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-12 text-sm outline-none focus:border-[#2E9E7A] focus:ring-2 focus:ring-[#2E9E7A]/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {authMode === 'register' && (
                  <div className="mt-3 space-y-2 text-xs">
                    <p className={password.length >= 10 ? 'text-green-600' : 'text-slate-500'}>
                      {password.length >= 10 ? '✓' : '○'} At least 10 characters
                    </p>

                    <p className={/[A-Z]/.test(password) ? 'text-green-600' : 'text-slate-500'}>
                      {/[A-Z]/.test(password) ? '✓' : '○'} At least one uppercase letter
                    </p>

                    <p className={/[^A-Za-z0-9]/.test(password) ? 'text-green-600' : 'text-slate-500'}>
                      {/[^A-Za-z0-9]/.test(password) ? '✓' : '○'} At least one special character
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || (authMode === 'register' && !passwordValid)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E9E7A] py-3.5 font-bold text-white shadow-lg transition hover:bg-[#258663] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? 'Please wait...'
                  : authMode === 'register'
                    ? 'Create Account'
                    : 'Login'}

                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-5 text-slate-400">
              Your financial information is protected. Never share your login
              details with anyone.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}