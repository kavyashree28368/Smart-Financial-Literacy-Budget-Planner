import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';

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
  updateProfile: (patch: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const applyTheme = (dark: boolean) => {
    document.documentElement.classList.toggle('dark', dark);
  };

  // Restore the logged-in user when the page opens
  const refreshUser = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setUser(null);
      applyTheme(false);
      setLoading(false);
      return;
    }

    try {
      const data = await api.get<{ user: User }>('/auth/me');

      if (!data?.user) {
        throw new Error('User data not found');
      }

      setUser(data.user);
      applyTheme(data.user.dark_mode ?? false);
    } catch (error) {
      console.error('Session restore error:', error);

      setToken(null);
      setUser(null);
      applyTheme(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Login
  const login = async (email: string, password: string) => {
    const data = await api.post<{
      token: string;
      user: User;
    }>('/auth/login', {
      email,
      password,
    });

    if (!data?.user || !data?.token) {
      throw new Error('Invalid login response from server');
    }

    setToken(data.token);
    setUser(data.user);
    applyTheme(data.user.dark_mode ?? false);
  };

  // Common registration
  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    profile_type: 'student' | 'common';
  }) => {
    const data = await api.post<{
      token: string;
      user: User;
    }>('/auth/register', payload);

    if (!data?.user || !data?.token) {
      throw new Error('Invalid registration response from server');
    }

    setToken(data.token);
    setUser(data.user);
    applyTheme(data.user.dark_mode ?? false);
  };

  // Update profile
  const updateProfile = async (patch: Partial<User>) => {
    const data = await api.patch<{ user: User }>(
      '/auth/profile',
      patch
    );

    if (!data?.user) {
      throw new Error('Invalid profile response from server');
    }

    setUser(data.user);
    applyTheme(data.user.dark_mode ?? false);
  };

  // Logout
  const logout = () => {
    setToken(null);
    setUser(null);
    applyTheme(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        updateProfile,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return ctx;
}