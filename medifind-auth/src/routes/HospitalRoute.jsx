import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/common/Loader';

/**
 * HospitalRoute - requires authenticated Hospital user
 */
const HospitalRoute = ({ children }) => {
  const { isAuthenticated, isHospital, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Loader size={36} label="Verifying Hospital portal access..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isHospital) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default HospitalRoute;
