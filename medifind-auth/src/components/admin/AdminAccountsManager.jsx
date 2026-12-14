import React, { useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import * as adminService from '../../services/adminService';

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { label: 'Uppercase & lowercase letters', test: (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) },
  { label: 'At least one number', test: (v) => /[0-9]/.test(v) },
  { label: 'At least one special character', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

const AdminAccountsManager = ({
  admins = [],
  currentAdminId = '',
  onRefresh,
  loading = false,
}) => {
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [formError, setFormError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError('');
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setFormError('');

    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setFormError('Administrator name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid administrator email address.');
      return;
    }

    const failedRule = PASSWORD_RULES.find((r) => !r.test(form.password));
    if (failedRule) {
      setFormError(`Password requirement not met: ${failedRule.label}.`);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setFormError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminService.createNewAdmin({
        name: cleanName,
        email: cleanEmail,
        password: form.password,
      });

      if (res.success) {
        toast.success(`Administrator "${res.admin?.name || cleanName}" created successfully!`, 'New Admin Added');
        setForm({ name: '', email: '', password: '', confirmPassword: '' });
        if (onRefresh) await onRefresh();
      } else {
        setFormError(res.message || 'Failed to create new admin.');
      }
    } catch (err) {
      const msg = err.message || 'Failed to create administrator account.';
      setFormError(msg);
      toast.error(msg, 'Creation Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (admin) => {
    setTogglingId(admin._id);
    try {
      const nextState = admin.isActive === false;
      const res = await adminService.updateAdminAccountStatus(admin._id, nextState);
      if (res.success) {
        toast.success(res.message || 'Admin status updated.', 'Status Updated');
        if (onRefresh) await onRefresh();
      } else {
        toast.error(res.message || 'Failed to update admin status.');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update admin status.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Create New Admin Form Card */}
      <div className="admin-table-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #4285F4 0%, #174EA6 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <UserPlus size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--admin-text-primary)' }}>
              Create New Administrator
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--admin-text-muted)' }}>
              Grant full Admin Console access with strong password enforcement and isolated credential checks.
            </p>
          </div>
        </div>

        {formError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(234, 67, 53, 0.12)',
              border: '1px solid rgba(234, 67, 53, 0.35)',
              color: '#EA4335',
              fontSize: '0.82rem',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            <AlertCircle size={16} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateAdmin} noValidate>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '14px',
              marginBottom: '14px',
            }}
          >
            <div className="admin-input-group" style={{ marginBottom: 0 }}>
              <label htmlFor="new-admin-name">Full Name</label>
              <div className="admin-input-wrapper">
                <span className="input-icon"><User size={15} /></span>
                <input
                  id="new-admin-name"
                  name="name"
                  type="text"
                  className="admin-input"
                  placeholder="e.g. Operations Lead"
                  value={form.name}
                  onChange={handleChange}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="admin-input-group" style={{ marginBottom: 0 }}>
              <label htmlFor="new-admin-email">Administrator Email</label>
              <div className="admin-input-wrapper">
                <span className="input-icon"><Mail size={15} /></span>
                <input
                  id="new-admin-email"
                  name="email"
                  type="email"
                  className="admin-input"
                  placeholder="admin-team@medifind.org"
                  value={form.email}
                  onChange={handleChange}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="admin-input-group" style={{ marginBottom: 0 }}>
              <label htmlFor="new-admin-password">Strong Password</label>
              <div className="admin-input-wrapper">
                <span className="input-icon"><Lock size={15} /></span>
                <input
                  id="new-admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="admin-input"
                  placeholder="Min 8 chars, mixed case + symbol"
                  value={form.password}
                  onChange={handleChange}
                  disabled={submitting}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  tabIndex="-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="admin-input-group" style={{ marginBottom: 0 }}>
              <label htmlFor="new-admin-confirm">Confirm Password</label>
              <div className="admin-input-wrapper">
                <span className="input-icon"><Lock size={15} /></span>
                <input
                  id="new-admin-confirm"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="admin-input"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  disabled={submitting}
                  required
                />
              </div>
            </div>
          </div>

          {/* Password Complexity Checklist + Submit */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              paddingTop: '6px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {PASSWORD_RULES.map((rule) => {
                const passed = rule.test(form.password);
                return (
                  <span
                    key={rule.label}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      color: passed ? '#34A853' : 'var(--admin-text-muted)',
                    }}
                  >
                    <CheckCircle2 size={13} color={passed ? '#34A853' : '#94a3b8'} />
                    {rule.label}
                  </span>
                );
              })}
            </div>

            <button
              type="submit"
              className="admin-btn"
              disabled={submitting}
              style={{ width: 'auto', minWidth: '210px', padding: '0.7rem 1.4rem' }}
            >
              {submitting ? 'Creating Admin...' : (
                <>
                  <UserPlus size={16} /> Create Admin Account
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Existing Administrators Directory Table */}
      <div className="admin-table-card">
        <div className="admin-table-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={18} color="#4285F4" />
            <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--admin-text-primary)' }}>
              Registered Administrators ({admins.length})
            </h3>
          </div>

          <button
            type="button"
            className="btn-action-sm btn-action-view"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Administrator</th>
                <th>Email</th>
                <th>Role</th>
                <th>Last Login</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--admin-text-muted)' }}>
                    No administrator records loaded.
                  </td>
                </tr>
              ) : (
                admins.map((adm) => {
                  const isSelf = String(adm._id) === String(currentAdminId);
                  const isActive = adm.isActive !== false;
                  return (
                    <tr key={adm._id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--admin-text-primary)' }}>
                          {adm.name}
                          {isSelf && (
                            <span
                              style={{
                                marginLeft: '8px',
                                fontSize: '0.68rem',
                                padding: '2px 7px',
                                borderRadius: '9999px',
                                background: 'rgba(66, 133, 244, 0.14)',
                                color: '#4285F4',
                                fontWeight: 700,
                              }}
                            >
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{adm.email}</td>
                      <td>
                        <span className="status-badge status-approved">Super Admin</span>
                      </td>
                      <td style={{ color: 'var(--admin-text-muted)', fontSize: '0.8rem' }}>
                        {adm.lastLoginAt ? new Date(adm.lastLoginAt).toLocaleString() : 'Never'}
                      </td>
                      <td>
                        <span className={`status-badge ${isActive ? 'status-approved' : 'status-rejected'}`}>
                          {isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        {isSelf ? (
                          <span style={{ fontSize: '0.76rem', color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                            Current Session
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={`btn-action-sm ${isActive ? 'btn-action-reject' : 'btn-action-approve'}`}
                            onClick={() => handleToggleStatus(adm)}
                            disabled={togglingId === adm._id}
                          >
                            {togglingId === adm._id ? '...' : isActive ? (
                              <>
                                <XCircle size={12} /> Suspend
                              </>
                            ) : (
                              <>
                                <CheckCircle2 size={12} /> Activate
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminAccountsManager;
