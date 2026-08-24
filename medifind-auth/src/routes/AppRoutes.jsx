import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicRoute from './PublicRoute';
import ProtectedRoute from './ProtectedRoute';
import DoctorRoute from './DoctorRoute';
import AdminRoute from './AdminRoute';

// Public & User/Doctor Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import DoctorRegister from '../pages/auth/DoctorRegister';
import VerifyEmail from '../pages/auth/VerifyEmail';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
import PasswordChanged from '../pages/auth/PasswordChanged';
import ChangePassword from '../pages/auth/ChangePassword';

// Dedicated Admin Auth & Dashboard
import AdminLogin from '../pages/admin/AdminLogin';
import AdminDashboard from '../pages/admin/AdminDashboard';

// Dashboards
import UserDashboard from '../pages/dashboard/UserDashboard';
import DoctorDashboard from '../pages/dashboard/DoctorDashboard';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Redirect root */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public auth routes — redirect if already logged in */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/doctor/register" element={<PublicRoute><DoctorRegister /></PublicRoute>} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/password-changed" element={<PasswordChanged />} />

      {/* Dedicated Admin authentication */}
      <Route path="/admin/login" element={<PublicRoute><AdminLogin /></PublicRoute>} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

      {/* User Protected routes */}
      <Route
        path="/dashboard"
        element={<ProtectedRoute><UserDashboard /></ProtectedRoute>}
      />
      <Route
        path="/change-password"
        element={<ProtectedRoute><ChangePassword /></ProtectedRoute>}
      />

      {/* Doctor routes */}
      <Route
        path="/doctor/dashboard"
        element={<DoctorRoute><DoctorDashboard /></DoctorRoute>}
      />

      {/* Admin routes */}
      <Route
        path="/admin/dashboard"
        element={<AdminRoute><AdminDashboard /></AdminRoute>}
      />

      {/* 404 */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
