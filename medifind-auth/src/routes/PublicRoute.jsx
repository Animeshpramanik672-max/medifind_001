import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/common/Loader';

/**
 * PublicRoute - redirects authenticated users away from public auth pages
 */
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading, isAdmin, isDoctor, isHospital } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--color-background, #f8fafc)' }}>
        <Loader size={36} label="Loading MediFind..." />
      </div>
    );
  }

  if (isAuthenticated) {
    if (isAdmin) {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (isDoctor) {
      return <Navigate to="/doctor/dashboard" replace />;
    }
    if (isHospital) {
      return <Navigate to="/hospital/dashboard" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};


export default PublicRoute;
