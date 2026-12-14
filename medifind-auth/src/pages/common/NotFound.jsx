import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, AlertCircle, HeartPulse } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NotFound = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isDoctor, isHospital } = useAuth();

  const homeTarget = !isAuthenticated
    ? '/login'
    : isAdmin
      ? '/admin/dashboard'
      : isDoctor
        ? '/doctor/dashboard'
        : isHospital
          ? '/hospital/dashboard'
          : '/dashboard';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          background: '#ffffff',
          borderRadius: '24px',
          padding: '40px 32px',
          textAlign: 'center',
          boxShadow: '0 20px 50px -12px rgba(15, 23, 42, 0.1)',
          border: '1px solid #e2e8f0',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            margin: '0 auto 18px',
            borderRadius: '18px',
            background: '#fef2f2',
            color: '#dc2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AlertCircle size={32} />
        </div>

        <span
          style={{
            display: 'inline-block',
            fontSize: '0.75rem',
            fontWeight: 800,
            letterSpacing: '0.08em',
            color: '#2563eb',
            background: '#eff6ff',
            padding: '4px 12px',
            borderRadius: '9999px',
            marginBottom: '12px',
          }}
        >
          ERROR 404 · PAGE NOT FOUND
        </span>

        <h1 style={{ margin: '0 0 10px', fontSize: '1.65rem', fontWeight: 800, color: '#0f172a' }}>
          This page doesn&apos;t exist
        </h1>

        <p style={{ margin: '0 0 26px', fontSize: '0.92rem', lineHeight: 1.6, color: '#64748b' }}>
          The MediFind link you visited may have been moved, removed, or typed incorrectly.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 18px',
              borderRadius: '12px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={16} /> Go Back
          </button>

          <Link
            to={homeTarget}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 20px',
              borderRadius: '12px',
              background: '#2563eb',
              color: '#ffffff',
              fontSize: '0.88rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <Home size={16} /> {isAuthenticated ? 'Go to Dashboard' : 'Go to Login'}
          </Link>

          <Link
            to="/emergency"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 18px',
              borderRadius: '12px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              fontSize: '0.88rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <HeartPulse size={16} /> Emergency SOS
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
