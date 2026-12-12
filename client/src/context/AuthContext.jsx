import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as authService from '../services/authService';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredToken();
    setToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let active = true;

    async function hydrateUser() {
      const stored = getStoredToken();
      if (!stored) {
        if (active) {
          setUser(null);
          setIsAuthLoading(false);
        }
        return;
      }

      try {
        const me = await authService.getMe();
        if (active) {
          setUser(me);
        }
      } catch {
        if (active) {
          clearStoredToken();
          setToken('');
          setUser(null);
        }
      } finally {
        if (active) {
          setIsAuthLoading(false);
        }
      }
    }

    hydrateUser();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { user: nextUser, token: nextToken } = await authService.login(credentials);
    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload) => {
    const { user: nextUser, token: nextToken } = await authService.register(payload);
    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isAuthLoading,
        login,
        register,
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
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
