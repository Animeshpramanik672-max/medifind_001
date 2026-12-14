import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import * as authService from '../services/authService';
import * as adminService from '../services/adminService';
import * as hospitalAuthService from '../services/hospitalAuthService';

const AuthContext = createContext(null);

const isJwtClientValid = (tokenStr) => {
  if (!tokenStr || typeof tokenStr !== 'string') return false;
  try {
    const parts = tokenStr.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      return false;
    }
    return Boolean(payload.id);
  } catch {
    return false;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('medifind_token') || sessionStorage.getItem('medifind_token') || null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('medifind_user');
    localStorage.removeItem('medifind_token');
    sessionStorage.removeItem('medifind_user');
    sessionStorage.removeItem('medifind_token');
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
  }, []);

  // Load user and authenticate session on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedUserStr = sessionStorage.getItem('medifind_user') || localStorage.getItem('medifind_user');
      const storedToken = sessionStorage.getItem('medifind_token') || localStorage.getItem('medifind_token');

      if (storedUserStr && storedToken && isJwtClientValid(storedToken)) {
        try {
          const parsed = JSON.parse(storedUserStr);

          // If Admin session: revalidate against backend via /api/admin/auth/me
          if (parsed.role === 'admin') {
            try {
              const res = await adminService.getAdminMe();
              if (res.success && res.user) {
                setUser(res.user);
                setToken(storedToken);
                setIsAuthenticated(true);
                sessionStorage.setItem('medifind_user', JSON.stringify(res.user));
                localStorage.setItem('medifind_user', JSON.stringify(res.user));
              } else {
                clearAuth();
              }
            } catch (err) {
              if (!err.response && isJwtClientValid(storedToken)) {
                setUser(parsed);
                setToken(storedToken);
                setIsAuthenticated(true);
              } else {
                clearAuth();
              }
            }
          } else if (parsed.role === 'hospital') {
            // Hospital session — revalidate with hospital profile endpoint
            try {
              const res = await hospitalAuthService.getHospitalProfile();
              if (res && res.success && (res.user || res.hospital)) {
                const hUser = res.user || res.hospital;
                setUser(hUser);
                setToken(storedToken);
                setIsAuthenticated(true);
                localStorage.setItem('medifind_user', JSON.stringify(hUser));
              } else {
                clearAuth();
              }
            } catch (err) {
              const status = err.response?.status;
              if (!err.response && isJwtClientValid(storedToken)) {
                setUser(parsed);
                setToken(storedToken);
                setIsAuthenticated(true);
              } else if (status === 401 || status === 403 || status === 404 || status === 423 || err.response) {
                clearAuth();
              }
            }
          } else {
            // Patient / Doctor session — revalidate with server to keep fresh status
            try {
              const res = await authService.getMe();
              if (res && res.success && res.user) {
                setUser(res.user);
                setToken(storedToken);
                setIsAuthenticated(true);
                localStorage.setItem('medifind_user', JSON.stringify(res.user));
              } else {
                clearAuth();
              }
            } catch (err) {
              if (!err.response && isJwtClientValid(storedToken)) {
                setUser(parsed);
                setToken(storedToken);
                setIsAuthenticated(true);
              } else {
                clearAuth();
              }
            }
          }
        } catch {
          clearAuth();
        }
      } else if (storedUserStr || storedToken) {
        clearAuth();
      }
      setLoading(false);
    };

    initAuth();
  }, [clearAuth]);

  const saveAuth = useCallback((userData, authToken) => {
    const safeUser = { ...userData };
    delete safeUser.password;
    delete safeUser.verifyOTP;
    delete safeUser.resetOTP;

    if (safeUser.role === 'admin') {
      sessionStorage.setItem('medifind_user', JSON.stringify(safeUser));
      localStorage.setItem('medifind_user', JSON.stringify(safeUser));
      if (authToken) {
        sessionStorage.setItem('medifind_token', authToken);
        localStorage.setItem('medifind_token', authToken);
        setToken(authToken);
      }
      setUser(safeUser);
      setIsAuthenticated(true);
    } else {
      // Patient, Doctor, and Hospital authentication
      localStorage.setItem('medifind_user', JSON.stringify(safeUser));
      if (authToken) {
        localStorage.setItem('medifind_token', authToken);
        setToken(authToken);
      }
      setUser(safeUser);
      setIsAuthenticated(true);
    }
  }, []);

  const login = useCallback(async (credentials) => {
    let data;
    if (credentials.role === 'hospital') {
      data = await hospitalAuthService.loginHospital({
        email: credentials.email,
        password: credentials.password,
      });
    } else {
      data = await authService.login(credentials);
    }
    if (data.success && data.token) {
      saveAuth(data.user || data.hospital, data.token);
    }
    return data;
  }, [saveAuth]);

  const hospitalLogin = useCallback(async (credentials) => {
    const data = await hospitalAuthService.loginHospital(credentials);
    if (data.success && data.token) {
      saveAuth(data.user || data.hospital, data.token);
    }
    return data;
  }, [saveAuth]);

  const adminLogin = useCallback(async (credentials) => {
    const data = await adminService.adminLogin(credentials);
    if (data.success) {
      saveAuth(data.user, data.token);
    }
    return data;
  }, [saveAuth]);

  const googleLogin = useCallback(async (credentials) => {
    const data = await authService.googleLogin(credentials);
    if (data.success && data.token) {
      saveAuth(data.user, data.token);
    }
    return data;
  }, [saveAuth]);

  const register = useCallback(async (payload) => {
    const data = await authService.registerUser(payload);
    return data;
  }, []);

  const registerDoctor = useCallback(async (payload) => {
    const data = await authService.registerDoctor(payload);
    return data;
  }, []);

  const registerHospital = useCallback(async (payload) => {
    const data = await hospitalAuthService.registerHospital(payload);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (user?.role === 'admin') {
        await adminService.adminLogout();
      } else if (user?.role === 'hospital') {
        await hospitalAuthService.logoutHospital();
      } else {
        await authService.logout();
      }
    } catch {
      // Proceed even if server logout fails
    } finally {
      clearAuth();
    }
  }, [user, clearAuth]);

  const isAdmin = user?.role === 'admin';
  const isDoctor = user?.role === 'doctor';
  const isHospital = user?.role === 'hospital';
  const isUser = user?.role === 'user';
  const isVerified = user?.isAccountVerified === true || user?.isEmailVerified === true;
  const isApproved = user?.isApproved === true || user?.verificationStatus === 'approved';

  const value = useMemo(() => ({
    user,
    token,
    loading,
    isAuthenticated,
    isAdmin,
    isDoctor,
    isHospital,
    isUser,
    isVerified,
    isApproved,
    login,
    hospitalLogin,
    adminLogin,
    googleLogin,
    register,
    registerDoctor,
    registerHospital,
    logout,
    saveAuth,
    clearAuth,
    setUser,
  }), [
    user,
    token,
    loading,
    isAuthenticated,
    isAdmin,
    isDoctor,
    isHospital,
    isUser,
    isVerified,
    isApproved,
    login,
    hospitalLogin,
    adminLogin,
    googleLogin,
    register,
    registerDoctor,
    registerHospital,
    logout,
    saveAuth,
    clearAuth,
    setUser,
  ]);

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

