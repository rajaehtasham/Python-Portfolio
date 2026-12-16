import React, { createContext, useCallback, useEffect, useState } from "react";
import {
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from "../services/api";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../services/authService";

export const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  if (role === "employer") return "/employer/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/seeker/dashboard";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const { access } = getStoredTokens();
    if (!access) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const me = await fetchCurrentUser();
      setUser(me);
      return me;
    } catch {
      clearStoredTokens();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const handleExpired = () => {
      clearStoredTokens();
      setUser(null);
    };
    window.addEventListener("wejob:auth-expired", handleExpired);
    return () => window.removeEventListener("wejob:auth-expired", handleExpired);
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setStoredTokens({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    setStoredTokens({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    const { refresh } = getStoredTokens();
    try {
      if (refresh) {
        await logoutUser(refresh);
      }
    } catch {
      // Ignore network/blacklist errors on client sign-out and clear local tokens regardless.
    } finally {
      clearStoredTokens();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
