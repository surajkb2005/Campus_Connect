import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMyProfile, loginStudent, registerStudent } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ token: '', user: null });
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem('cc_token');
    setAuth({ token: '', user: null });
  }, []);

  useEffect(() => {
    let active = true;

    const handleUnauthorized = () => {
      if (active) {
        sessionStorage.removeItem('cc_token');
        setAuth({ token: '', user: null });
      }
    };

    window.addEventListener('cc:unauthorized', handleUnauthorized);

    async function restoreSession() {
      const token = sessionStorage.getItem('cc_token');
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const user = await fetchMyProfile();
        if (active) setAuth({ token, user });
      } catch {
        sessionStorage.removeItem('cc_token');
        if (active) setAuth({ token: '', user: null });
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();

    return () => {
      active = false;
      window.removeEventListener('cc:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const result = await loginStudent(credentials);
    if (!result?.token || !result?.user) {
      throw new Error('The login response did not contain a token and user profile.');
    }

    sessionStorage.setItem('cc_token', result.token);
    setAuth({ token: result.token, user: result.user });
    return result.user;
  }, []);

  const register = useCallback((formData) => registerStudent(formData), []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(() => ({
    token: auth.token,
    user: auth.user,
    loading,
    isAuthenticated: Boolean(auth.token && auth.user),
    login,
    register,
    logout,
    setUser: (user) => setAuth((current) => ({ ...current, user })),
  }), [auth, loading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
