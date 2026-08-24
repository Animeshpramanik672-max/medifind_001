import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('medifind_token') || null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('medifind_user');
    const storedToken = localStorage.getItem('medifind_token');
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
        setIsAuthenticated(true);
      } catch {
        clearAuth();
      }
    }
    setLoading(false);
  }, []);

  const saveAuth = (userData, authToken) => {
    // Never store passwords
    const { password, ...safeUser } = userData;
    localStorage.setItem('medifind_user', JSON.stringify(safeUser));
    localStorage.setItem('medifind_token', authToken);
    setUser(safeUser);
    setToken(authToken);
    setIsAuthenticated(true);
  };

  const clearAuth = () => {
    localStorage.removeItem('medifind_user');
    localStorage.removeItem('medifind_token');
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
  };

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    if (data.success && data.token) {
      saveAuth(data.user, data.token);
    }
    return data;
  }, []);

  const googleLogin = useCallback(async (credentials) => {
    const data = await authService.googleLogin(credentials);
    if (data.success && data.token) {
      saveAuth(data.user, data.token);
    }
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.registerUser(payload);
    return data;
  }, []);

  const registerDoctor = useCallback(async (payload) => {
    const data = await authService.registerDoctor(payload);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Continue even if server logout fails
    } finally {
      clearAuth();
    }
  }, []);

  const isDoctor = user?.role === 'doctor';
  const isUser = user?.role === 'user';
  const isVerified = user?.isAccountVerified === true;

  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    isDoctor,
    isUser,
    isVerified,
    login,
    googleLogin,
    register,
    registerDoctor,
    logout,
    saveAuth,
    clearAuth,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

export default AuthContext;
