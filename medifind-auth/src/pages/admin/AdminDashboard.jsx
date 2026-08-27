import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Users,
  UserCheck,
  Stethoscope,
  Building2,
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
  MapPin,
  BedDouble,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getAdminStats,
  getAdminUsers,
  getAdminDoctors,
  getAdminHospitals,
  getAdminAppointments,
  approveDoctor,
  rejectDoctor,
  approveHospital,
  rejectHospital,
  updateUserStatus,
  updateDoctorStatus,
  updateHospitalStatus,
} from '../../services/adminService';
import './admin.css';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview | verifications | hospital_verifications | doctors | hospitals | users | appointments | system
  const [loading, setLoading] = useState(false);

  // Data states
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [appointments, setAppointments] = useState([]);

  // Filter & Search states
  const [userSearch, setUserSearch] = useState('');
  const [doctorSearch, setDoctorSearch] = useState('');
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [hospitalFilter, setHospitalFilter] = useState('all');
  const [appointmentFilter, setAppointmentFilter] = useState('all');

  // Document modal preview
  const [selectedDocModal, setSelectedDocModal] = useState(null);
  const [selectedHospitalModal, setSelectedHospitalModal] = useState(null);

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

  const fetchHospitals = useCallback(async () => {
    try {
      const res = await getAdminHospitals();
      if (res.success) setHospitals(res.hospitals);
    } catch (err) {
      console.error('Failed to load hospitals:', err);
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
    await Promise.all([fetchStats(), fetchDoctors(), fetchHospitals(), fetchUsers(), fetchAppointments()]);
    setLoading(false);
  }, [fetchStats, fetchDoctors, fetchHospitals, fetchUsers, fetchAppointments]);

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

  // Hospital Verification Handlers
  const handleApproveHospital = async (hospitalId, name) => {
    try {
      const res = await approveHospital(hospitalId);
      if (res.success) {
        toast.success(`Hospital "${name || ''}" has been approved!`, 'Hospital Approved');
        fetchHospitals();
        fetchStats();
      } else {
        toast.error(res.message || 'Failed to approve hospital.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating approval status.', 'Action Failed');
    }
  };

  const handleRejectHospital = async (hospitalId, name) => {
    const reason = window.prompt(`Reason for rejecting "${name}":`, 'License documents could not be verified.');
    if (reason === null) return;
    try {
      const res = await rejectHospital(hospitalId, reason);
      if (res.success) {
        toast.warning(`Hospital "${name || ''}" application was rejected.`, 'Hospital Rejected');
        fetchHospitals();
        fetchStats();
      } else {
        toast.error(res.message || 'Failed to reject hospital.', 'Error');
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

  const handleToggleHospitalStatus = async (hospitalId, currentStatus, name) => {
    const newStatus = currentStatus === false ? true : false;
    try {
      const res = await updateHospitalStatus(hospitalId, newStatus);
      if (res.success) {
        toast.success(`Hospital "${name}" is now ${newStatus ? 'active' : 'suspended'}.`);
        fetchHospitals();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update hospital status.');
    }
  };

  const pendingDoctors = doctors.filter((d) => d.verificationStatus === 'pending');
  const pendingHospitals = hospitals.filter((h) => h.verificationStatus === 'pending');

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

  const filteredHospitals = hospitals.filter((h) => {
    const matchesSearch =
      h.hospitalName?.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
      h.email?.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
      h.hospitalType?.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
      h.registrationNumber?.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
      h.address?.city?.toLowerCase().includes(hospitalSearch.toLowerCase());
    const matchesFilter =
      hospitalFilter === 'all'
        ? true
        : hospitalFilter === 'active'
        ? h.isActive !== false
        : hospitalFilter === 'inactive'
        ? h.isActive === false
        : h.verificationStatus === hospitalFilter;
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
            className={`admin-nav-item ${activeTab === 'hospital_verifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('hospital_verifications')}
          >
            <div className="admin-nav-item-left">
              <Building2 size={18} />
              <span>Hospital Verification</span>
            </div>
            {pendingHospitals.length > 0 && (
              <span className="admin-nav-badge" style={{ background: '#0284C7' }}>{pendingHospitals.length}</span>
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
            className={`admin-nav-item ${activeTab === 'hospitals' ? 'active' : ''}`}
            onClick={() => setActiveTab('hospitals')}
          >
            <div className="admin-nav-item-left">
              <Building2 size={18} />
              <span>Hospitals Directory</span>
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
              {activeTab === 'hospital_verifications' && 'Hospital Accreditation & License Verification Queue'}
              {activeTab === 'doctors' && 'Physicians & Specialists Directory'}
              {activeTab === 'hospitals' && 'Healthcare Facilities & Hospitals Directory'}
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
            <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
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
                  <p>Total Hospitals</p>
                  <h3>{stats?.hospitals?.total ?? hospitals.length}</h3>
                  <div className="admin-stat-sub">
                    {stats?.hospitals?.approved ?? hospitals.filter((h) => h.verificationStatus === 'approved').length} verified facilities
                  </div>
                </div>
                <div className="admin-stat-icon icon-blue" style={{ background: 'rgba(2, 132, 199, 0.15)', color: '#38BDF8' }}>
                  <Building2 size={22} />
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-info">
                  <p>Pending Verifications</p>
                  <h3>{(stats?.doctors?.pendingVerification ?? pendingDoctors.length) + (stats?.hospitals?.pendingVerification ?? pendingHospitals.length)}</h3>
                  <div className="admin-stat-sub">
                    {pendingDoctors.length} Doctors • {pendingHospitals.length} Hospitals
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
              {/* Pending Hospitals Alert */}
              {pendingHospitals.length > 0 && (
                <div className="admin-panel" style={{ borderLeft: '4px solid #0284C7', marginBottom: '20px' }}>
                  <div className="admin-panel-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Building2 size={18} color="#0284C7" />
                      <h2>Hospitals Awaiting Accreditation Review ({pendingHospitals.length})</h2>
                    </div>
                    <button
                      className="btn-action-sm btn-action-view"
                      onClick={() => setActiveTab('hospital_verifications')}
                    >
                      View Hospital Queue →
                    </button>
                  </div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Hospital Name</th>
                          <th>Classification</th>
                          <th>Registration / License</th>
                          <th>Location</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingHospitals.slice(0, 4).map((hosp) => (
                          <tr key={hosp._id}>
                            <td>
                              <strong>{hosp.hospitalName}</strong><br />
                              <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.75rem' }}>{hosp.email}</span>
                            </td>
                            <td>{hosp.hospitalType || 'General Hospital'}</td>
                            <td><code>{hosp.registrationNumber}</code></td>
                            <td>{hosp.address?.city || 'N/A'}, {hosp.address?.state || ''}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  className="btn-action-sm btn-action-approve"
                                  onClick={() => handleApproveHospital(hosp._id, hosp.hospitalName)}
                                >
                                  <CheckCircle size={12} /> Approve
                                </button>
                                <button
                                  className="btn-action-sm btn-action-reject"
                                  onClick={() => handleRejectHospital(hosp._id, hosp.hospitalName)}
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

              {/* Pending Doctors Alert */}
              {pendingDoctors.length > 0 && (
                <div className="admin-panel" style={{ borderLeft: '4px solid #f59e0b', marginBottom: '20px' }}>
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
            </>
          )}

          {/* ── HOSPITAL VERIFICATIONS TAB ── */}
          {activeTab === 'hospital_verifications' && (
            <div className="admin-panel">
              <div className="admin-panel-head">
                <h2>Hospital License & Accreditation Review Queue ({pendingHospitals.length})</h2>
              </div>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Hospital Name</th>
                      <th>Contact & Email</th>
                      <th>License Number</th>
                      <th>Location</th>
                      <th>Capacity & Emergency</th>
                      <th>Document</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingHospitals.map((hosp) => (
                      <tr key={hosp._id}>
                        <td>
                          <strong>{hosp.hospitalName}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>Type: {hosp.hospitalType}</small>
                        </td>
                        <td>
                          <span>{hosp.email}</span><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>📞 {hosp.phone}</small>
                        </td>
                        <td>
                          <code>{hosp.registrationNumber}</code>
                          {hosp.governmentRegistrationId && (
                            <><br /><small style={{ color: 'var(--admin-text-muted)' }}>Govt ID: {hosp.governmentRegistrationId}</small></>
                          )}
                        </td>
                        <td>
                          <span>{hosp.address?.city || '—'}, {hosp.address?.state || ''}</span><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{hosp.address?.pinCode}</small>
                        </td>
                        <td>
                          <span>🛏️ {hosp.numberOfBeds || 0} Beds</span><br />
                          <small style={{ color: hosp.emergencyService ? '#EF4444' : 'var(--admin-text-muted)' }}>
                            {hosp.emergencyService ? '🚨 24/7 Emergency' : 'No Emergency'}
                          </small>
                        </td>
                        <td>
                          {hosp.verificationDocument ? (
                            <button
                              className="btn-action-sm btn-action-view"
                              onClick={() => setSelectedHospitalModal(hosp)}
                            >
                              <FileText size={12} /> Inspect Doc
                            </button>
                          ) : (
                            <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.75rem' }}>No file</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="btn-action-sm btn-action-approve"
                              onClick={() => handleApproveHospital(hosp._id, hosp.hospitalName)}
                            >
                              <CheckCircle size={12} /> Approve
                            </button>
                            <button
                              className="btn-action-sm btn-action-reject"
                              onClick={() => handleRejectHospital(hosp._id, hosp.hospitalName)}
                            >
                              <XCircle size={12} /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pendingHospitals.length === 0 && (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '3rem' }}>
                          🎉 All hospital registration requests have been reviewed!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── HOSPITALS DIRECTORY TAB ── */}
          {activeTab === 'hospitals' && (
            <div className="admin-panel">
              <div className="admin-panel-head">
                <h2>All Registered Hospitals & Medical Facilities ({filteredHospitals.length})</h2>
                <div className="admin-search-wrap">
                  <select
                    className="admin-select"
                    value={hospitalFilter}
                    onChange={(e) => setHospitalFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending Approval</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Suspended Only</option>
                  </select>

                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search hospital, license, city..."
                    value={hospitalSearch}
                    onChange={(e) => setHospitalSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className="admin-table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Hospital</th>
                      <th>Classification</th>
                      <th>Location</th>
                      <th>Verification</th>
                      <th>Status</th>
                      <th>Details</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHospitals.map((hosp) => (
                      <tr key={hosp._id}>
                        <td>
                          <strong>{hosp.hospitalName}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{hosp.email}</small>
                        </td>
                        <td>
                          <span>{hosp.hospitalType || 'General Hospital'}</span><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>Reg: {hosp.registrationNumber}</small>
                        </td>
                        <td>
                          <span>{hosp.address?.city || '—'}, {hosp.address?.state || ''}</span><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>🛏️ {hosp.numberOfBeds || 0} Beds</small>
                        </td>
                        <td>
                          <span className={`admin-badge badge-${hosp.verificationStatus || 'pending'}`}>
                            {hosp.verificationStatus || 'pending'}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-badge ${hosp.isActive !== false ? 'badge-active' : 'badge-suspended'}`}>
                            {hosp.isActive !== false ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn-action-sm btn-action-view"
                            onClick={() => setSelectedHospitalModal(hosp)}
                          >
                            <Eye size={12} /> Inspect
                          </button>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {hosp.verificationStatus !== 'approved' && (
                              <button
                                className="btn-action-sm btn-action-approve"
                                onClick={() => handleApproveHospital(hosp._id, hosp.hospitalName)}
                                title="Approve Verification"
                              >
                                Approve
                              </button>
                            )}
                            <button
                              className="btn-action-sm btn-action-toggle"
                              onClick={() => handleToggleHospitalStatus(hosp._id, hosp.isActive, hosp.hospitalName)}
                            >
                              {hosp.isActive !== false ? 'Suspend' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredHospitals.length === 0 && (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '2.5rem' }}>
                          No hospitals found matching the search criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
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

                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search doctor, spec, hospital..."
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                  />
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
                        <td colSpan="7" style={{ textAlign: 'center', color: 'var(--admin-text-muted)', padding: '2.5rem' }}>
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
                      <th>Doctor</th>
                      <th>Date & Slot</th>
                      <th>Fee</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((appt) => (
                      <tr key={appt._id}>
                        <td>
                          <strong>{appt.user?.name || 'Patient'}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{appt.user?.email}</small>
                        </td>
                        <td>
                          <strong>Dr. {appt.doctor?.name || 'Doctor'}</strong><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>{appt.doctor?.specialization}</small>
                        </td>
                        <td>
                          <span>📅 {appt.date}</span><br />
                          <small style={{ color: 'var(--admin-text-muted)' }}>🕒 {appt.timeSlot}</small>
                        </td>
                        <td>₹{appt.consultationFee || appt.doctor?.consultationFee || 0}</td>
                        <td>
                          <span className={`admin-badge badge-${appt.status}`}>
                            {appt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── SYSTEM & AUDIT TAB ── */}
          {activeTab === 'system' && (
            <div className="admin-panel">
              <div className="admin-panel-head">
                <h2>System Architecture & Security Audit</h2>
                <span className="admin-badge badge-active"><Lock size={12} /> System Secured</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
                <div style={{ background: 'rgba(2, 6, 23, 0.5)', padding: '1.25rem', borderRadius: '10px', border: '1px solid var(--admin-card-border)' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#60a5fa', margin: '0 0 0.5rem 0' }}>
                    <Shield size={16} /> Role Separation
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)', lineHeight: '1.5', margin: 0 }}>
                    Role enforcement is strictly separated: <code>User</code>, <code>Doctor</code>, <code>Hospital</code>, and <code>Admin</code>. Each role maintains independent collection isolation and custom route guards.
                  </p>
                </div>

                <div style={{ background: 'rgba(2, 6, 23, 0.5)', padding: '1.25rem', borderRadius: '10px', border: '1px solid var(--admin-card-border)' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34d399', margin: '0 0 0.5rem 0' }}>
                    <Building2 size={16} /> Hospital Compliance Review
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)', lineHeight: '1.5', margin: 0 }}>
                    Hospital registrations require mandatory license document verification and admin sign-off before being visible on emergency maps and patient discovery listings.
                  </p>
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
                <p style={{ color: 'var(--admin-text-muted)', margin: '1rem 0' }}>No license document uploaded.</p>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button className="btn-action-sm btn-action-view" onClick={() => setSelectedDocModal(null)}>Close</button>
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

      {/* ── HOSPITAL LICENSE INSPECTION MODAL ── */}
      {selectedHospitalModal && (
        <div className="admin-modal-overlay" onClick={() => setSelectedHospitalModal(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '650px' }}>
            <div className="admin-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>{selectedHospitalModal.hospitalName}</h3>
                <small style={{ color: 'var(--admin-text-muted)' }}>Hospital License & Accreditation Details</small>
              </div>
              <button className="admin-modal-close" onClick={() => setSelectedHospitalModal(null)}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              <div><strong>Official Email:</strong> {selectedHospitalModal.email}</div>
              <div><strong>Helpline:</strong> {selectedHospitalModal.phone}</div>
              <div><strong>Classification:</strong> {selectedHospitalModal.hospitalType || 'General Hospital'}</div>
              <div><strong>License / Reg No:</strong> <code>{selectedHospitalModal.registrationNumber}</code></div>
              <div><strong>Govt / NABH ID:</strong> {selectedHospitalModal.governmentRegistrationId || 'N/A'}</div>
              <div><strong>Total Beds:</strong> {selectedHospitalModal.numberOfBeds || 0}</div>
              <div><strong>Doctors on Staff:</strong> {selectedHospitalModal.numberOfDoctors || 0}</div>
              <div>
                <strong>Emergency 24/7:</strong>{' '}
                <span style={{ color: selectedHospitalModal.emergencyService ? '#10B981' : '#94A3B8', fontWeight: 700 }}>
                  {selectedHospitalModal.emergencyService ? 'YES (Active)' : 'NO'}
                </span>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <strong>Full Address:</strong> {selectedHospitalModal.address?.fullAddress}, {selectedHospitalModal.address?.city}, {selectedHospitalModal.address?.state} - {selectedHospitalModal.address?.pinCode}
              </div>
              {selectedHospitalModal.location?.coordinates && (
                <div style={{ gridColumn: 'span 2' }}>
                  <strong>GPS Coordinates:</strong> [Lng: {selectedHospitalModal.location.coordinates[0]}, Lat: {selectedHospitalModal.location.coordinates[1]}]
                </div>
              )}
            </div>

            <h4>Uploaded License / Verification Document</h4>
            <div className="admin-doc-preview" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {selectedHospitalModal.verificationDocument ? (
                selectedHospitalModal.verificationDocument.endsWith('.pdf') ? (
                  <div style={{ padding: '20px', textAlign: 'center' }}>
                    <FileText size={40} color="#0284C7" />
                    <p style={{ marginTop: '10px' }}>PDF Document Attached</p>
                    <a
                      href={selectedHospitalModal.verificationDocument}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-action-sm btn-action-view"
                      style={{ display: 'inline-flex', marginTop: '10px' }}
                    >
                      Open PDF in New Window <ExternalLink size={12} />
                    </a>
                  </div>
                ) : (
                  <img
                    src={selectedHospitalModal.verificationDocument}
                    alt="Hospital License"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentNode.innerHTML += '<p style="color:var(--admin-text-muted)">Preview unavailable. Document link: ' + selectedHospitalModal.verificationDocument + '</p>';
                    }}
                  />
                )
              ) : (
                <p style={{ color: 'var(--admin-text-muted)', margin: '1rem 0' }}>No verification document uploaded.</p>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button className="btn-action-sm btn-action-view" onClick={() => setSelectedHospitalModal(null)}>Close</button>
              <button
                className="btn-action-sm btn-action-reject"
                onClick={() => {
                  handleRejectHospital(selectedHospitalModal._id, selectedHospitalModal.hospitalName);
                  setSelectedHospitalModal(null);
                }}
              >
                Reject Hospital
              </button>
              <button
                className="btn-action-sm btn-action-approve"
                onClick={() => {
                  handleApproveHospital(selectedHospitalModal._id, selectedHospitalModal.hospitalName);
                  setSelectedHospitalModal(null);
                }}
              >
                Approve Hospital
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
