import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * PublicRoute - redirects authenticated users away from public auth pages
 */
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading, isAdmin, isDoctor } = useAuth();

  if (loading) return null;

  if (isAuthenticated) {
    if (isAdmin) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (isDoctor) {
      return <Navigate to="/doctor/dashboard" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default PublicRoute;
