import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { apiRequest, refreshSession, setAccessToken } from '../../shared/api/client';
import type { ApiUser, AuthSession } from '../../shared/api/client';

interface AuthContextValue {
  user: ApiUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    refreshSession().then((session) => {
      if (active) {
        setUser(session?.user ?? null);
        setReady(true);
      }
    });
    return () => { active = false; };
  }, []);

  const applySession = useCallback((session: AuthSession) => {
    setAccessToken(session.access_token);
    setUser(session.user);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await apiRequest<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false);
    applySession(session);
  }, [applySession]);

  const register = useCallback(async (email: string, password: string) => {
    const session = await apiRequest<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false);
    applySession(session);
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await apiRequest<void>('/api/auth/logout', { method: 'POST' }, false);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout }), [user, ready, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
