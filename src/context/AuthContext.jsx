import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const result = await api('auth/me');
      setUser(result.user);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh().catch(() => setLoading(false));
  }, [refresh]);

  const login = async (email, password) => {
    const result = await api('auth/login', { method: 'POST', body: { email, password } });
    setUser(result.user);
    return result.user;
  };
  const register = async (name, email, password) => {
    const result = await api('auth/register', { method: 'POST', body: { name, email, password } });
    setUser(result.user);
    return result.user;
  };
  const logout = async () => {
    await api('auth/logout', { method: 'POST' });
    setUser(null);
  };

  const value = useMemo(() => ({ user, loading, login, register, logout, refresh }), [user, loading, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
