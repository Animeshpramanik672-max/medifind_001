import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/common/Loader';

/**
 * DoctorRoute - requires authenticated Doctor user
 */
const DoctorRoute = ({ children }) => {
  const { isAuthenticated, isDoctor, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Loader size={36} label="Verifying Doctor access..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isDoctor) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default DoctorRoute;
