import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../services/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    profile_type: 'student' | 'common';
  }) => Promise<void>;
  demoLogin: () => Promise<void>;
  updateProfile: (patch: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const applyTheme = (dark: boolean) => {
    document.documentElement.classList.toggle('dark', dark);
  };

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get<{ user: User }>('/auth/me');
      setUser(data.user);
      applyTheme(data.user.dark_mode);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
    setToken(data.token);
    setUser(data.user);
    applyTheme(data.user.dark_mode);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    profile_type: 'student' | 'common';
  }) => {
    const data = await api.post<{ token: string; user: User }>('/auth/register', payload);
    setToken(data.token);
    setUser(data.user);
    applyTheme(data.user.dark_mode);
  };

  const demoLogin = async () => {
    const data = await api.post<{ token: string; user: User }>('/auth/demo-login');
    setToken(data.token);
    setUser(data.user);
    applyTheme(data.user.dark_mode);
  };

  const updateProfile = async (patch: Partial<User>) => {
    const data = await api.patch<{ user: User }>('/auth/profile', patch);
    setUser(data.user);
    applyTheme(data.user.dark_mode);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    applyTheme(false);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, demoLogin, updateProfile, refreshUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
