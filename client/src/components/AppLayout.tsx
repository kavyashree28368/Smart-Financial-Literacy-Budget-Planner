import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  PieChart,
  PlusCircle,
  BookOpen,
  UserCircle,
  Bell,
  Sun,
  Moon,
  LayoutDashboard,
  Target,
  ShoppingCart,
  ShieldAlert,
  Receipt,
  Sparkles,
  LogOut,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export function AppLayout() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    api
      .get<{ unread_count: number }>('/notifications')
      .then((d) => setUnreadCount(d.unread_count))
      .catch(() => {});
  }, [user]);

  const toggleDark = async () => {
    if (!user) return;
    await updateProfile({ dark_mode: !user.dark_mode });
  };

  const quickLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/goals', label: 'Goals', icon: Target },
    { to: '/expenses', label: 'Expenses', icon: PlusCircle },
    { to: '/budget', label: 'Budget', icon: PieChart },
    { to: '/grocery', label: 'Grocery', icon: ShoppingCart },
    { to: '/expiry', label: 'Expiry', icon: ShieldAlert },
    { to: '/invoices', label: 'Bills/PDF', icon: Receipt },
    { to: '/wellbeing', label: 'Wellbeing', icon: Sparkles },
    { to: '/learn', label: 'Learn', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-[#F2F5F8] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 pb-24 transition-colors">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200/70 dark:border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-3 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div className="min-w-0"></div>
            <div>
              <div className="font-bold text-sm sm:text-base leading-tight text-slate-900 dark:text-white group-hover:text-[#2E9E7A] transition-colors">
                Smart Budget Planner
              </div>
              <div className="text-[11px] font-medium text-[#2E9E7A]">Learn. Save. Spend Smart.</div>
            </div>
          </button>

          {/* Desktop Quick Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {quickLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors ${
                    isActive
                      ? 'bg-[#E3F5EC] text-[#1D7A5C] dark:bg-emerald-950 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <item.icon className="w-3.5 h-3.5" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {user && (
              <>
                <button
                  onClick={() => navigate('/notifications')}
                  className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#E3F5EC] dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                  title="Notification Center"
                >
                  <Bell className="w-4 h-4 text-slate-700 dark:text-slate-200" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={toggleDark}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#E3F5EC] dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                  title="Toggle Light / Dark Mode"
                >
                  {user.dark_mode ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-700" />
                  )}
                </button>
                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
        <Outlet />
      </main>

      {/* Five-Item Bottom Navigation Bar (Accessible throughout the app) */}
      <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] no-print"
      >
        <div className="max-w-lg mx-auto px-2 h-16 grid grid-cols-5 items-center">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#2E9E7A]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </NavLink>

          <NavLink
            to="/budget"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#2E9E7A]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <PieChart className="w-5 h-5" />
            <span>Budget</span>
          </NavLink>

          <NavLink
            to="/expenses"
            className="flex flex-col items-center justify-center -mt-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#2E9E7A] hover:bg-[#248264] text-white shadow-lg shadow-[#2E9E7A]/30 flex items-center justify-center transition-transform active:scale-95">
              <PlusCircle className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-semibold text-[#2E9E7A] mt-0.5">Add (+)</span>
          </NavLink>

          <NavLink
            to="/learn"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#2E9E7A]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <BookOpen className="w-5 h-5" />
            <span>Learn</span>
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#2E9E7A]' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <UserCircle className="w-5 h-5" />
            <span>Profile</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
