import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/AppLayout';
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { GoalsPage } from './pages/GoalsPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { BudgetPlannerPage } from './pages/BudgetPlannerPage';
import { GroceryPlannerPage } from './pages/GroceryPlannerPage';
import { ExpiryCheckerPage } from './pages/ExpiryCheckerPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { WellbeingHubPage } from './pages/WellbeingHubPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { LearnPage } from './pages/LearnPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F5F8] dark:bg-[#0B1220] text-sm font-semibold text-[#2E9E7A]">
        Loading Smart Budget Planner...
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/budget" element={<BudgetPlannerPage />} />
            <Route path="/grocery" element={<GroceryPlannerPage />} />
            <Route path="/expiry" element={<ExpiryCheckerPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/wellbeing" element={<WellbeingHubPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/learn" element={<LearnPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
