import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * PublicRoute - redirects authenticated users away from auth pages
 */
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading, isDoctor } = useAuth();

  if (loading) return null;

  if (isAuthenticated) {
    return <Navigate to={isDoctor ? '/Doctor/dashboard' : '/dashboard'} replace />;
  }

  return children;
};

export default PublicRoute;
