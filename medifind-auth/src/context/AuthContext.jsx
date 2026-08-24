import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authService from '../services/authService';
import * as adminService from '../services/adminService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('medifind_token') || null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Load user and authenticate on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('medifind_user');
    const storedToken = localStorage.getItem('medifind_token');
    if (storedUser && storedToken) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        setToken(storedToken);
        setIsAuthenticated(true);
      } catch {
        clearAuth();
      }
    }
    setLoading(false);
  }, []);

  const saveAuth = (userData, authToken) => {
    // Never store sensitive fields
    const { password, verifyOTP, resetOTP, ...safeUser } = userData;
    localStorage.setItem('medifind_user', JSON.stringify(safeUser));
    if (authToken) {
      localStorage.setItem('medifind_token', authToken);
      setToken(authToken);
    }
    setUser(safeUser);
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

  const adminLogin = useCallback(async (credentials) => {
    const data = await adminService.adminLogin(credentials);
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
      if (user?.role === 'admin') {
        await adminService.adminLogout();
      } else {
        await authService.logout();
      }
    } catch {
      // Proceed even if server logout fails
    } finally {
      clearAuth();
    }
  }, [user]);

  const isAdmin = user?.role === 'admin';
  const isDoctor = user?.role === 'doctor';
  const isUser = user?.role === 'user';
  const isVerified = user?.isAccountVerified === true;

  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    isAdmin,
    isDoctor,
    isUser,
    isVerified,
    login,
    adminLogin,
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
