import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Users,
  UserCheck,
  Stethoscope,
  Calendar,
  Settings,
  LogOut,
  Moon,
  Sun,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  FileText,
  RefreshCw,
  Activity,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getAdminStats,
  getAdminUsers,
  getAdminDoctors,
  getAdminAppointments,
  approveDoctor,
  rejectDoctor,
  updateUserStatus,
  updateDoctorStatus,
} from '../../services/adminService';
import './admin.css';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview | verifications | doctors | users | appointments | system
  const [loading, setLoading] = useState(false);

  // Data states
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);

  // Filter & Search states
  const [userSearch, setUserSearch] = useState('');
  const [doctorSearch, setDoctorSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [appointmentFilter, setAppointmentFilter] = useState('all');

  // Document modal preview
  const [selectedDocModal, setSelectedDocModal] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      const res = await getAdminStats();
      if (res.success) setStats(res.stats);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await getAdminUsers();
      if (res.success) setUsers(res.users);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  }, []);

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await getAdminDoctors();
      if (res.success) setDoctors(res.doctors);
    } catch (err) {
      console.error('Failed to load doctors:', err);
    }
  }, []);

  const fetchAppointments = useCallback(async () => {
    try {
      const res = await getAdminAppointments();
      if (res.success) setAppointments(res.appointments);
    } catch (err) {
      console.error('Failed to load appointments:', err);
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchStats(), fetchDoctors(), fetchUsers(), fetchAppointments()]);
    setLoading(false);
  }, [fetchStats, fetchDoctors, fetchUsers, fetchAppointments]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Doctor Verification Handlers
  const handleApproveDoctor = async (doctorId, name) => {
    try {
      const res = await approveDoctor(doctorId);
      if (res.success) {
        toast.success(`Dr. ${name || ''} has been approved.`, 'Verification Approved');
        fetchDoctors();
        fetchStats();
      } else {
        toast.error(res.message || 'Failed to approve doctor.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating approval status.', 'Action Failed');
    }
  };

  const handleRejectDoctor = async (doctorId, name) => {
    if (!window.confirm(`Are you sure you want to reject credentials for Dr. ${name}?`)) return;
    try {
      const res = await rejectDoctor(doctorId);
      if (res.success) {
        toast.warning(`Dr. ${name || ''} credentials were rejected.`, 'Verification Rejected');
        fetchDoctors();
        fetchStats();
      } else {
        toast.error(res.message || 'Failed to reject doctor.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating rejection status.', 'Action Failed');
    }
  };

  // Status Toggles (Active / Suspended)
  const handleToggleUserStatus = async (userId, currentStatus, name) => {
    const newStatus = currentStatus === false ? true : false;
    try {
      const res = await updateUserStatus(userId, newStatus);
      if (res.success) {
        toast.success(`User ${name} is now ${newStatus ? 'active' : 'suspended'}.`);
        fetchUsers();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update user status.');
    }
  };

  const handleToggleDoctorStatus = async (doctorId, currentStatus, name) => {
    const newStatus = currentStatus === false ? true : false;
    try {
      const res = await updateDoctorStatus(doctorId, newStatus);
      if (res.success) {
        toast.success(`Doctor ${name} is now ${newStatus ? 'active' : 'suspended'}.`);
        fetchDoctors();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update doctor status.');
    }
  };

  const pendingDoctors = doctors.filter((d) => d.verificationStatus === 'pending');

  const filteredDoctors = doctors.filter((d) => {
    const matchesSearch =
      d.name?.toLowerCase().includes(doctorSearch.toLowerCase()) ||
      d.email?.toLowerCase().includes(doctorSearch.toLowerCase()) ||
      d.specialization?.toLowerCase().includes(doctorSearch.toLowerCase()) ||
      d.hospitalName?.toLowerCase().includes(doctorSearch.toLowerCase());
    const matchesFilter =
      doctorFilter === 'all'
        ? true
        : doctorFilter === 'active'
        ? d.isActive !== false
        : doctorFilter === 'inactive'
        ? d.isActive === false
        : d.verificationStatus === doctorFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.phone?.includes(userSearch)
  );

  const filteredAppointments = appointments.filter((a) =>
    appointmentFilter === 'all' ? true : a.status === appointmentFilter
  );

  return (
    <div className={`admin-app ${darkMode ? '' : 'admin-light-mode'}`}>
      {/* ── SIDEBAR ── */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <Shield size={20} />
          </div>
          <div className="admin-brand-text">
            <h2>Medi<span>Find</span></h2>
            <small>Admin Control Console</small>
          </div>
        </div>

        <nav className="admin-nav">
          <button
            className={`admin-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <div className="admin-nav-item-left">
              <Activity size={18} />
              <span>Overview</span>
            </div>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'verifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('verifications')}
          >
            <div className="admin-nav-item-left">
              <UserCheck size={18} />
              <span>Doctor Verification</span>
            </div>
            {pendingDoctors.length > 0 && (
              <span className="admin-nav-badge">{pendingDoctors.length}</span>
            )}
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'doctors' ? 'active' : ''}`}
            onClick={() => setActiveTab('doctors')}
          >
            <div className="admin-nav-item-left">
              <Stethoscope size={18} />
              <span>Doctors Directory</span>
            </div>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <div className="admin-nav-item-left">
              <Users size={18} />
              <span>Patients Directory</span>
            </div>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'appointments' ? 'active' : ''}`}
            onClick={() => setActiveTab('appointments')}
          >
            <div className="admin-nav-item-left">
              <Calendar size={18} />
              <span>Appointments</span>
            </div>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'system' ? 'active' : ''}`}
            onClick={() => setActiveTab('system')}
          >
            <div className="admin-nav-item-left">
              <Settings size={18} />
              <span>Security & Audit</span>
            </div>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <button
            onClick={logout}
            className="admin-nav-item"
            style={{ color: '#f87171' }}
          >
            <div className="admin-nav-item-left">
              <LogOut size={18} />
              <span>Sign Out</span>
            </div>
          </button>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE ── */}
      <main className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <div className="admin-header-title">
            <h1>
              {activeTab === 'overview' && 'System Overview & Telemetry'}
              {activeTab === 'verifications' && 'Doctor Credential Verification Queue'}
              {activeTab === 'doctors' && 'Physicians & Specialists Directory'}
              {activeTab === 'users' && 'Patient Accounts Management'}
              {activeTab === 'appointments' && 'System-wide Appointments Monitoring'}
              {activeTab === 'system' && 'Security Architecture & System Settings'}
            </h1>
            <p>Authenticated as Administrator: {user?.email}</p>
          </div>

          <div className="admin-header-actions">
            <button
              className="admin-theme-btn"
              onClick={loadAllData}
              title="Refresh Data"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              className="admin-theme-btn"
              onClick={() => setDarkMode(!darkMode)}
              title="Toggle Theme"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div className="admin-user-pill">
              <div className="admin-avatar">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                {user?.name || 'Admin'}
              </div>
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <div className="admin-content">
          {/* Top Stat Banner (Always visible on overview) */}
          {activeTab === 'overview' && (
            <div className="admin-stats-grid">
              <div className="admin-stat-card">
                <div className="admin-stat-info">
                  <p>Total Patients</p>
                  <h3>{stats?.users?.total ?? users.length}</h3>
                  <div className="admin-stat-sub">
                    {stats?.users?.active ?? users.filter((u) => u.isActive !== false).length} active accounts
                  </div>
                </div>
                <div className="admin-stat-icon icon-blue">
                  <Users size={22} />
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-info">
                  <p>Total Doctors</p>
                  <h3>{stats?.doctors?.total ?? doctors.length}</h3>
                  <div className="admin-stat-sub">
                    {stats?.doctors?.approved ?? doctors.filter((d) => d.verificationStatus === 'approved').length} approved specialists
                  </div>
                </div>
                <div className="admin-stat-icon icon-indigo">
                  <Stethoscope size={22} />
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-info">
                  <p>Pending Verifications</p>
                  <h3>{stats?.doctors?.pendingVerification ?? pendingDoctors.length}</h3>
                  <div className="admin-stat-sub">
                    Requires credential review
                  </div>
                </div>
                <div className="admin-stat-icon icon-amber">
                  <UserCheck size={22} />
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-info">
                  <p>Appointments</p>
                  <h3>{stats?.appointments?.total ?? appointments.length}</h3>
                  <div className="admin-stat-sub">
                    {stats?.appointments?.confirmed ?? appointments.filter((a) => a.status === 'confirmed').length} confirmed
                  </div>
                </div>
                <div className="admin-stat-icon icon-emerald">
                  <Calendar size={22} />
                </div>
              </div>
            </div>
          )}

          {/* ── OVERVIEW TAB ── */}
          {activeTab === 'overview' && (
            <>
              {pendingDoctors.length > 0 && (
                <div className="admin-panel" style={{ borderLeft: '4px solid #f59e0b' }}>
                  <div className="admin-panel-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <AlertTriangle size={18} color="#f59e0b" />
                      <h2>Doctors Awaiting Credential Approval ({pendingDoctors.length})</h2>
                    </div>
                    <button
                      className="btn-action-sm btn-action-view"
                      onClick={() => setActiveTab('verifications')}
                    >
                      View Full Queue →
                    </button>
                  </div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Doctor</th>
                          <th>Specialization</th>
                          <th>License Number</th>
                          <th>Registered</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingDoctors.slice(0, 4).map((doc) => (
                          <tr key={doc._id}>
                            <td>
                              <strong>Dr. {doc.name}</strong><br />
                              <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.75rem' }}>{doc.email}</span>
                            </td>
                            <td>{doc.specialization || 'General Physician'}</td>
                            <td><code>{doc.licenseNumber || 'Not provided'}</code></td>
                            <td>{new Date(doc.createdAt).toLocaleDateString()}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  className="btn-action-sm btn-action-approve"
                                  onClick={() => handleApproveDoctor(doc._id, doc.name)}
                                >
                                  <CheckCircle size={12} /> Approve
                                </button>
                                <button
                                  className="btn-action-sm btn-action-reject"
                                  onClick={() => handleRejectDoctor(doc._id, doc.name)}
                                >
                                  <XCircle size={12} /> Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="admin-panel">
                <div className="admin-panel-head">
                  <h2>Recent Platform Appointments</h2>
                  <button
                    className="btn-action-sm btn-action-view"
                    onClick={() => setActiveTab('appointments')}
                  >
                    View All Appointments →
                  </button>
                </div>
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Date & Time</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.slice(0, 5).map((appt) => (
                        <tr key={appt._id}>
                          <td>
                            <strong>{appt.user?.name || 'Patient'}</strong><br />
                            <small style={{ color: 'var(--admin-text-muted)' }}>{appt.user?.email || '—'}</small>
                          </td>
                          <td>
                            <strong>Dr. {appt.doctor?.name || 'Doctor'}</strong><br />
                            <small style={{ color: 'var(--admin-text-muted)' }}>{appt.doctor?.specialization}</small>
                          </td>
                          <td>
                            <span>📅 {appt.date}</span><br />
                            <small style={{ color: 'var(--admin-text-muted)' }}>🕒 {appt.timeSlot}</small>
                          </td>
                          <td>
                            <span className={`admin-badge badge-${appt.status}`}>
                              {appt.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {appointments.length === 0 && (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '2rem' }}>
                            No appointment records found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ── DOCTOR VERIFICATIONS TAB ── */}
          {activeTab === 'verifications' && (
            <div className="admin-panel">
              <div className="admin-panel-head">
                <h2>Doctor Credential Review Queue ({pendingDoctors.length})</h2>
              </div>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Doctor Details</th>
                      <th>Specialization & Exp</th>
                      <th>License & Hospital</th>
                      <th>Documents</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingDoctors.map((doc) => (
                      <tr key={doc._id}>
                        <td>
                          <strong>Dr. {doc.name}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{doc.email}</small><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>📞 {doc.phone || 'No phone'}</small>
                        </td>
                        <td>
                          <strong>{doc.specialization || 'Not specified'}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{doc.experienceYears || 0} years exp</small><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>Fee: ₹{doc.consultationFee || 0}</small>
                        </td>
                        <td>
                          <code>License: {doc.licenseNumber || 'N/A'}</code><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>🏥 {doc.hospitalName || doc.clinicAddress || 'Clinic not specified'}</small>
                        </td>
                        <td>
                          {doc.licenseDocument || (doc.documents && doc.documents.length > 0) ? (
                            <button
                              className="btn-action-sm btn-action-view"
                              onClick={() => setSelectedDocModal(doc)}
                            >
                              <FileText size={12} /> View ({1 + (doc.documents?.length || 0)})
                            </button>
                          ) : (
                            <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.75rem' }}>No file uploaded</span>
                          )}
                        </td>
                        <td>
                          <span className="admin-badge badge-pending">
                            <Clock size={12} /> Pending Review
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="btn-action-sm btn-action-approve"
                              onClick={() => handleApproveDoctor(doc._id, doc.name)}
                            >
                              <CheckCircle size={12} /> Approve
                            </button>
                            <button
                              className="btn-action-sm btn-action-reject"
                              onClick={() => handleRejectDoctor(doc._id, doc.name)}
                            >
                              <XCircle size={12} /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pendingDoctors.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '3rem' }}>
                          🎉 All doctor registration requests have been reviewed!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── DOCTORS DIRECTORY TAB ── */}
          {activeTab === 'doctors' && (
            <div className="admin-panel">
              <div className="admin-panel-head">
                <h2>All Registered Doctors ({filteredDoctors.length})</h2>
                <div className="admin-search-wrap">
                  <select
                    className="admin-select"
                    value={doctorFilter}
                    onChange={(e) => setDoctorFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending Approval</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Suspended Only</option>
                  </select>

                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      className="admin-search-input"
                      placeholder="Search doctor, spec, hospital..."
                      value={doctorSearch}
                      onChange={(e) => setDoctorSearch(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Doctor</th>
                      <th>Specialization</th>
                      <th>Verification</th>
                      <th>Account Status</th>
                      <th>Credentials</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDoctors.map((doc) => (
                      <tr key={doc._id}>
                        <td>
                          <strong>Dr. {doc.name}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{doc.email}</small>
                        </td>
                        <td>
                          <span>{doc.specialization || 'General Physician'}</span><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>🏥 {doc.hospitalName || '—'}</small>
                        </td>
                        <td>
                          <span className={`admin-badge badge-${doc.verificationStatus || 'pending'}`}>
                            {doc.verificationStatus || 'pending'}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-badge ${doc.isActive !== false ? 'badge-active' : 'badge-suspended'}`}>
                            {doc.isActive !== false ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn-action-sm btn-action-view"
                            onClick={() => setSelectedDocModal(doc)}
                          >
                            <Eye size={12} /> Inspect
                          </button>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {doc.verificationStatus !== 'approved' && (
                              <button
                                className="btn-action-sm btn-action-approve"
                                onClick={() => handleApproveDoctor(doc._id, doc.name)}
                                title="Approve Verification"
                              >
                                Approve
                              </button>
                            )}
                            <button
                              className="btn-action-sm btn-action-toggle"
                              onClick={() => handleToggleDoctorStatus(doc._id, doc.isActive, doc.name)}
                            >
                              {doc.isActive !== false ? 'Suspend' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredDoctors.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '2.5rem' }}>
                          No doctors found matching the search criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── PATIENTS / USERS TAB ── */}
          {activeTab === 'users' && (
            <div className="admin-panel">
              <div className="admin-panel-head">
                <h2>All Registered Patients ({filteredUsers.length})</h2>
                <div className="admin-search-wrap">
                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search name, email, phone..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Patient Name</th>
                      <th>Contact Info</th>
                      <th>Blood Group</th>
                      <th>Email Verification</th>
                      <th>Account Status</th>
                      <th>Joined Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((usr) => (
                      <tr key={usr._id}>
                        <td>
                          <strong>{usr.name}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>Provider: {usr.authProvider || 'local'}</small>
                        </td>
                        <td>
                          <span>{usr.email}</span><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>📞 {usr.phone || 'No phone'}</small>
                        </td>
                        <td>
                          {usr.bloodGroup ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#ffe4e6', color: '#e11d48', padding: '2px 8px', borderRadius: '9999px', fontWeight: '700', fontSize: '0.75rem', border: '1px solid #fecdd3' }}>
                              🩸 {usr.bloodGroup}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.75rem' }}>—</span>
                          )}
                        </td>
                        <td>
                          <span className={`admin-badge ${usr.isAccountVerified ? 'badge-approved' : 'badge-wait'}`}>
                            {usr.isAccountVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-badge ${usr.isActive !== false ? 'badge-active' : 'badge-suspended'}`}>
                            {usr.isActive !== false ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td>{new Date(usr.createdAt).toLocaleDateString()}</td>
                        <td>
                          <button
                            className="btn-action-sm btn-action-toggle"
                            onClick={() => handleToggleUserStatus(usr._id, usr.isActive, usr.name)}
                          >
                            {usr.isActive !== false ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '2.5rem' }}>
                          No patient records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── APPOINTMENTS TAB ── */}
          {activeTab === 'appointments' && (
            <div className="admin-panel">
              <div className="admin-panel-head">
                <h2>All Platform Appointments ({filteredAppointments.length})</h2>
                <div className="admin-search-wrap">
                  <select
                    className="admin-select"
                    value={appointmentFilter}
                    onChange={(e) => setAppointmentFilter(e.target.value)}
                  >
                    <option value="all">All Appointments</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Assigned Doctor</th>
                      <th>Date & Slot</th>
                      <th>Reason</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((appt) => (
                      <tr key={appt._id}>
                        <td>
                          <strong>{appt.user?.name || 'Patient'}</strong>
                          {appt.user?.bloodGroup && (
                            <span style={{ marginLeft: '6px', display: 'inline-flex', alignItems: 'center', background: '#ffe4e6', color: '#e11d48', padding: '1px 6px', borderRadius: '9999px', fontWeight: '700', fontSize: '0.7rem', border: '1px solid #fecdd3' }}>
                              🩸 {appt.user.bloodGroup}
                            </span>
                          )}
                          <br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{appt.user?.email}</small>
                        </td>
                        <td>
                          <strong>Dr. {appt.doctor?.name || 'Doctor'}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{appt.doctor?.specialization}</small>
                        </td>
                        <td>
                          <strong>📅 {appt.date}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>🕒 {appt.timeSlot}</small>
                        </td>
                        <td style={{ maxWidth: '200px', fontSize: '0.8125rem', color: 'var(--admin-text-secondary)' }}>
                          {appt.reason || 'Routine consultation'}
                        </td>
                        <td>
                          <span className={`admin-badge badge-${appt.status}`}>
                            {appt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredAppointments.length === 0 && (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '2.5rem' }}>
                          No appointments found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── SECURITY & SYSTEM TAB ── */}
          {activeTab === 'system' && (
            <div className="admin-panel" style={{ padding: '2rem' }}>
              <h2 style={{ marginBottom: '1.25rem' }}>🛡️ System Security & Role Architecture</h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--admin-card-border)' }}>
                  <h4 style={{ color: '#818cf8', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 0.75rem 0' }}>
                    <Lock size={16} /> Backend Authorization Barrier
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)', lineHeight: '1.5', margin: 0 }}>
                    Enforced at the route middleware layer via <code>protect</code> + <code>authorize('admin')</code>.
                    Client claims and UI roles are strictly un-trusted; identity is derived from cryptographically signed server JWT tokens and verified against live MongoDB documents on every call.
                  </p>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--admin-card-border)' }}>
                  <h4 style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 0.75rem 0' }}>
                    <Shield size={16} /> Google OAuth Privilege Shield
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)', lineHeight: '1.5', margin: 0 }}>
                    Google OAuth is hardened to prohibit role escalation. Requests containing <code>role: 'admin'</code> are rejected, and Google login is prohibited from authenticating or converting existing Admin records.
                  </p>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--admin-card-border)' }}>
                  <h4 style={{ color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 0.75rem 0' }}>
                    <UserCheck size={16} /> Isolated Admin Model
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)', lineHeight: '1.5', margin: 0 }}>
                    Admin accounts reside in an isolated <code>Admin</code> MongoDB collection. There is zero public registration endpoint. Admin accounts can only be provisioned server-side via the secure CLI tool <code>npm run create-admin</code>.
                  </p>
                </div>
              </div>

              <div style={{ background: 'rgba(2, 6, 23, 0.5)', padding: '1.25rem', borderRadius: '10px', border: '1px solid var(--admin-card-border)' }}>
                <h4 style={{ margin: '0 0 0.5rem 0' }}>Active Operator Session</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', fontSize: '0.85rem', color: 'var(--admin-text-secondary)' }}>
                  <div><strong>Operator:</strong> {user?.name}</div>
                  <div><strong>Email:</strong> {user?.email}</div>
                  <div><strong>Role:</strong> <span style={{ color: '#818cf8', fontWeight: 700 }}>admin</span></div>
                  <div><strong>MFA Status:</strong> {user?.mfaEnabled ? 'Enabled' : 'Disabled (Standard Password)'}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── DOCTOR CREDENTIALS INSPECTION MODAL ── */}
      {selectedDocModal && (
        <div className="admin-modal-overlay" onClick={() => setSelectedDocModal(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Dr. {selectedDocModal.name}</h3>
                <small style={{ color: 'var(--admin-text-muted)' }}>Medical Credentials & License Inspection</small>
              </div>
              <button className="admin-modal-close" onClick={() => setSelectedDocModal(null)}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              <div><strong>Email:</strong> {selectedDocModal.email}</div>
              <div><strong>Phone:</strong> {selectedDocModal.phone || 'Not provided'}</div>
              <div><strong>Specialization:</strong> {selectedDocModal.specialization || 'Not specified'}</div>
              <div><strong>Experience:</strong> {selectedDocModal.experienceYears || 0} years</div>
              <div><strong>Consultation Fee:</strong> ₹{selectedDocModal.consultationFee || 0}</div>
              <div><strong>Medical License #:</strong> <code>{selectedDocModal.licenseNumber || 'Not provided'}</code></div>
              <div style={{ gridColumn: 'span 2' }}>
                <strong>Hospital / Clinic:</strong> {selectedDocModal.hospitalName || selectedDocModal.clinicAddress || 'Not specified'}
              </div>
              {selectedDocModal.bio && (
                <div style={{ gridColumn: 'span 2' }}>
                  <strong>Bio:</strong>
                  <p style={{ margin: '0.25rem 0 0 0', color: 'var(--admin-text-secondary)' }}>{selectedDocModal.bio}</p>
                </div>
              )}
            </div>

            <h4>Uploaded License Document</h4>
            <div className="admin-doc-preview">
              {selectedDocModal.licenseDocument ? (
                <img
                  src={selectedDocModal.licenseDocument}
                  alt="Doctor License"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentNode.innerHTML += '<p style="color:var(--admin-text-muted)">Preview unavailable. Document link: ' + selectedDocModal.licenseDocument + '</p>';
                  }}
                />
              ) : (
                <p style={{ color: 'var(--admin-text-muted)', margin: '1rem 0' }}>No license document image uploaded.</p>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                className="btn-action-sm btn-action-view"
                onClick={() => setSelectedDocModal(null)}
              >
                Close
              </button>
              <button
                className="btn-action-sm btn-action-reject"
                onClick={() => {
                  handleRejectDoctor(selectedDocModal._id, selectedDocModal.name);
                  setSelectedDocModal(null);
                }}
              >
                Reject Credentials
              </button>
              <button
                className="btn-action-sm btn-action-approve"
                onClick={() => {
                  handleApproveDoctor(selectedDocModal._id, selectedDocModal.name);
                  setSelectedDocModal(null);
                }}
              >
                Approve Doctor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
