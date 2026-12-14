import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicRoute from './PublicRoute';
import ProtectedRoute from './ProtectedRoute';
import DoctorRoute from './DoctorRoute';
import HospitalRoute from './HospitalRoute';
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

// Hospital Auth Pages
import HospitalRegister from '../pages/auth/HospitalRegister';
import HospitalVerifyEmail from '../pages/auth/HospitalVerifyEmail';
import HospitalForgotPassword from '../pages/auth/HospitalForgotPassword';
import HospitalResetPassword from '../pages/auth/HospitalResetPassword';

// Dedicated Admin Auth & Dashboard
import AdminLogin from '../pages/admin/AdminLogin';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminEmergencyDashboard from '../pages/admin/AdminEmergencyDashboard';

// Emergency SOS Pages
import EmergencyPage from '../pages/emergency/EmergencyPage';
import EmergencyTrackingPage from '../pages/emergency/EmergencyTrackingPage';

// Dashboards
import UserDashboard from '../pages/dashboard/UserDashboard';
import DoctorDashboard from '../pages/dashboard/DoctorDashboard';
import HospitalDashboard from '../pages/dashboard/HospitalDashboard';

// Hospital Public & Discovery Pages
import HospitalList from '../pages/hospital/HospitalList';
import HospitalDetails from '../pages/hospital/HospitalDetails';
import NotFound from '../pages/common/NotFound';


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

      {/* Hospital Auth Routes */}
      <Route path="/hospital/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/hospital/register" element={<PublicRoute><HospitalRegister /></PublicRoute>} />
      <Route path="/hospital/verify-email" element={<HospitalVerifyEmail />} />
      <Route path="/hospital/forgot-password" element={<PublicRoute><HospitalForgotPassword /></PublicRoute>} />
      <Route path="/hospital/reset-password" element={<HospitalResetPassword />} />

      {/* Hospital Public & Discovery Routes */}
      <Route path="/hospitals" element={<HospitalList />} />
      <Route path="/hospitals/:id" element={<HospitalDetails />} />

      {/* Dedicated Admin authentication */}
      <Route path="/admin/login" element={<PublicRoute><AdminLogin /></PublicRoute>} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />


      {/* User Protected routes */}
      <Route
        path="/user"
        element={<Navigate to="/dashboard" replace />}
      />
      <Route
        path="/dashboard"
        element={<ProtectedRoute><UserDashboard /></ProtectedRoute>}
      />
      <Route
        path="/user/dashboard"
        element={<Navigate to="/dashboard" replace />}
      />
      <Route
        path="/appointments"
        element={<ProtectedRoute><UserDashboard initialSection="appointments" /></ProtectedRoute>}
      />
      <Route
        path="/profile"
        element={<ProtectedRoute><UserDashboard initialSection="profile" /></ProtectedRoute>}
      />
      <Route
        path="/user/profile"
        element={<ProtectedRoute><UserDashboard initialSection="profile" /></ProtectedRoute>}
      />
      <Route
        path="/patient/profile"
        element={<ProtectedRoute><UserDashboard initialSection="profile" /></ProtectedRoute>}
      />
      <Route
        path="/change-password"
        element={<ProtectedRoute><ChangePassword /></ProtectedRoute>}
      />

      {/* Doctor routes */}
      <Route
        path="/doctor"
        element={<Navigate to="/doctor/dashboard" replace />}
      />
      <Route
        path="/doctor/dashboard"
        element={<DoctorRoute><DoctorDashboard /></DoctorRoute>}
      />
      <Route
        path="/doctor/profile"
        element={<DoctorRoute><DoctorDashboard initialTab="Doctor Profile" /></DoctorRoute>}
      />
      <Route
        path="/doctor/schedule"
        element={<DoctorRoute><DoctorDashboard initialTab="Schedule" /></DoctorRoute>}
      />
      <Route
        path="/doctor/appointments"
        element={<DoctorRoute><DoctorDashboard initialTab="Appointments" /></DoctorRoute>}
      />
      <Route
        path="/doctor/patients"
        element={<DoctorRoute><DoctorDashboard initialTab="Patients" /></DoctorRoute>}
      />
      <Route
        path="/doctor/settings"
        element={<DoctorRoute><DoctorDashboard initialTab="Doctor Settings" /></DoctorRoute>}
      />
      <Route
        path="/doctors"
        element={<Navigate to="/dashboard" replace />}
      />

      {/* Hospital routes */}
      <Route
        path="/hospital"
        element={<Navigate to="/hospital/dashboard" replace />}
      />
      <Route
        path="/hospital/dashboard"
        element={<HospitalRoute><HospitalDashboard /></HospitalRoute>}
      />

      {/* Admin routes */}
      <Route
        path="/admin/dashboard"
        element={<AdminRoute><AdminDashboard /></AdminRoute>}
      />
      <Route
        path="/admin/emergency-management"
        element={<AdminRoute><AdminEmergencyDashboard /></AdminRoute>}
      />

      {/* Patient Emergency SOS routes */}
      <Route
        path="/emergency"
        element={<ProtectedRoute><EmergencyPage /></ProtectedRoute>}
      />
      <Route
        path="/emergency/track/:id"
        element={<ProtectedRoute><EmergencyTrackingPage /></ProtectedRoute>}
      />

      {/* 404 Not Found */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;

