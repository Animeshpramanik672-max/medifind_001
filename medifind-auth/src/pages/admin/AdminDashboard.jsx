import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  TrendingUp,
  Search,
  Map,
  ShieldCheck,
  CheckCircle2,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import * as adminService from '../../services/adminService';

// Reusable Components
import DashboardStatCard from '../../components/admin/DashboardStatCard';
import FloatingMedicalBg from '../../components/admin/FloatingMedicalBg';
import AnalyticsSection from '../../components/admin/AnalyticsSection';
import VerificationQueue from '../../components/admin/VerificationQueue';
import SystemHealth from '../../components/admin/SystemHealth';
import NotificationPanel from '../../components/admin/NotificationPanel';
import AdminActivityFeed from '../../components/admin/AdminActivityFeed';
import LiveNetworkMap from '../../components/admin/LiveNetworkMap';
import PageTransition from '../../components/admin/PageTransition';
import ConfirmModal from '../../components/admin/ConfirmModal';
import AdminAccountsManager from '../../components/admin/AdminAccountsManager';
import Button from '../../components/common/Button';
import './admin.css';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('medifind_admin_theme_v2') === 'dark';
  });

  const handleToggleTheme = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('medifind_admin_theme_v2', next ? 'dark' : 'light');
      return next;
    });
  }, []);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // overview | doctor-verifications | hospital-verifications | doctors | hospitals | users | appointments | analytics | map | security
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Data states
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [adminAccounts, setAdminAccounts] = useState([]);

  // Search & Filter states
  const [userSearch, setUserSearch] = useState('');
  const [doctorSearch, setDoctorSearch] = useState('');
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [hospitalFilter, setHospitalFilter] = useState('all');
  const [appointmentFilter, setAppointmentFilter] = useState('all');

  // Modals
  const [selectedDocModal, setSelectedDocModal] = useState(null);
  const [selectedHospitalModal, setSelectedHospitalModal] = useState(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await adminService.getAdminStats();
      if (res.success) setStats(res.stats);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await adminService.getAdminUsers();
      if (res.success) setUsers(res.users);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  }, []);

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await adminService.getAdminDoctors();
      if (res.success) setDoctors(res.doctors);
    } catch (err) {
      console.error('Failed to load doctors:', err);
    }
  }, []);

  const fetchHospitals = useCallback(async () => {
    try {
      const res = await adminService.getAdminHospitals();
      if (res.success) setHospitals(res.hospitals);
    } catch (err) {
      console.error('Failed to load hospitals:', err);
    }
  }, []);

  const fetchAppointments = useCallback(async () => {
    try {
      const res = await adminService.getAdminAppointments();
      if (res.success) setAppointments(res.appointments);
    } catch (err) {
      console.error('Failed to load appointments:', err);
    }
  }, []);

  const fetchAdminAccounts = useCallback(async () => {
    try {
      const res = await adminService.getAdminAccounts();
      if (res.success) setAdminAccounts(res.admins || []);
    } catch (err) {
      console.error('Failed to load admin accounts:', err);
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    await Promise.all([
      fetchStats(),
      fetchDoctors(),
      fetchHospitals(),
      fetchUsers(),
      fetchAppointments(),
      fetchAdminAccounts(),
    ]);
    setLoading(false);
  }, [fetchStats, fetchDoctors, fetchHospitals, fetchUsers, fetchAppointments, fetchAdminAccounts]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Doctor Verification Handlers
  const handleApproveDoctor = async (doctorId, name) => {
    setActionLoadingId(doctorId);
    try {
      const res = await adminService.approveDoctor(doctorId);
      if (res.success) {
        toast.success(`Dr. ${name || ''} has been approved.`, 'Verification Approved');
        await Promise.all([fetchDoctors(), fetchStats()]);
      } else {
        toast.error(res.message || 'Failed to approve doctor.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating approval status.', 'Action Failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectDoctor = async (doctorId, reason = '') => {
    setActionLoadingId(doctorId);
    try {
      const res = await adminService.rejectDoctor(doctorId, reason);
      if (res.success) {
        toast.warning('Doctor credentials were rejected.', 'Verification Rejected');
        await Promise.all([fetchDoctors(), fetchStats()]);
      } else {
        toast.error(res.message || 'Failed to reject doctor.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating rejection status.', 'Action Failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Hospital Verification Handlers
  const handleApproveHospital = async (hospitalId, name) => {
    setActionLoadingId(hospitalId);
    try {
      const res = await adminService.approveHospital(hospitalId);
      if (res.success) {
        toast.success(`Hospital "${name || ''}" has been approved!`, 'Hospital Approved');
        await Promise.all([fetchHospitals(), fetchStats()]);
      } else {
        toast.error(res.message || 'Failed to approve hospital.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating approval status.', 'Action Failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectHospital = async (hospitalId, reason = 'License documents could not be verified.') => {
    setActionLoadingId(hospitalId);
    try {
      const res = await adminService.rejectHospital(hospitalId, reason);
      if (res.success) {
        toast.warning('Hospital accreditation was rejected.', 'Hospital Rejected');
        await Promise.all([fetchHospitals(), fetchStats()]);
      } else {
        toast.error(res.message || 'Failed to reject hospital.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating rejection status.', 'Action Failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Status Toggles (Active / Suspended)
  const handleToggleUserStatus = async (userId, currentStatus, name) => {
    const newStatus = currentStatus === false;
    try {
      const res = await adminService.updateUserStatus(userId, newStatus);
      if (res.success) {
        toast.success(`User ${name || ''} is now ${newStatus ? 'active' : 'suspended'}.`);
        fetchUsers();
        fetchStats();
      }
    } catch (err) {
      toast.error('Failed to change user status.');
    }
  };

  const handleToggleDoctorStatus = async (doctorId, currentStatus, name) => {
    const newStatus = currentStatus === false;
    try {
      const res = await adminService.updateDoctorStatus(doctorId, newStatus);
      if (res.success) {
        toast.success(`Doctor ${name || ''} is now ${newStatus ? 'active' : 'suspended'}.`);
        fetchDoctors();
        fetchStats();
      }
    } catch (err) {
      toast.error('Failed to change doctor status.');
    }
  };

  const handleToggleHospitalStatus = async (hospitalId, currentStatus, name) => {
    const newStatus = currentStatus === false;
    try {
      const res = await adminService.updateHospitalStatus(hospitalId, newStatus);
      if (res.success) {
        toast.success(`Hospital ${name || ''} is now ${newStatus ? 'active' : 'suspended'}.`);
        fetchHospitals();
        fetchStats();
      }
    } catch (err) {
      toast.error('Failed to change hospital status.');
    }
  };

  // Total pending count
  const pendingDoctorsCount = stats?.doctors?.pendingVerification || doctors.filter(d => d.verificationStatus === 'pending').length || 0;
  const pendingHospitalsCount = stats?.hospitals?.pendingVerification || hospitals.filter(h => h.verificationStatus === 'pending').length || 0;
  const totalPendingVerifications = pendingDoctorsCount + pendingHospitalsCount;

  // Filtered lists for directories
  const filteredDoctors = doctors.filter((d) => {
    const matchesSearch =
      d.name?.toLowerCase().includes(doctorSearch.toLowerCase()) ||
      d.specialization?.toLowerCase().includes(doctorSearch.toLowerCase()) ||
      d.email?.toLowerCase().includes(doctorSearch.toLowerCase()) ||
      d.hospitalName?.toLowerCase().includes(doctorSearch.toLowerCase());
    const matchesFilter = doctorFilter === 'all' ? true : d.verificationStatus === doctorFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredHospitals = hospitals.filter((h) => {
    const matchesSearch =
      (h.hospitalName || h.name)?.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
      h.email?.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
      h.address?.city?.toLowerCase().includes(hospitalSearch.toLowerCase());
    const matchesFilter = hospitalFilter === 'all' ? true : h.verificationStatus === hospitalFilter;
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

  const navMenuItems = [
    { id: 'overview', label: 'Overview & Telemetry', icon: Activity, badge: null },
    { id: 'emergency-management', label: 'Emergency SOS', icon: AlertTriangle, badge: null, href: '/admin/emergency-management' },
    { id: 'doctor-verifications', label: 'Doctor Verification', icon: Stethoscope, badge: pendingDoctorsCount },
    { id: 'hospital-verifications', label: 'Hospital Verification', icon: Building2, badge: pendingHospitalsCount },
    { id: 'analytics', label: 'Analytics & Growth', icon: TrendingUp, badge: null },
    { id: 'map', label: 'Live Network Map', icon: Map, badge: null },
    { id: 'doctors', label: 'Doctors Directory', icon: Stethoscope, badge: stats?.doctors?.total },
    { id: 'hospitals', label: 'Hospitals Directory', icon: Building2, badge: stats?.hospitals?.total },
    { id: 'users', label: 'Patients Directory', icon: Users, badge: stats?.users?.total },
    { id: 'appointments', label: 'Appointments Oversight', icon: Calendar, badge: stats?.appointments?.total },
    { id: 'admins', label: 'Create / Manage Admins', icon: UserPlus, badge: adminAccounts.length || null },
    { id: 'security', label: 'Security & Audit Logs', icon: Lock, badge: null },
  ];

  return (
    <div className={`admin-app ${darkMode ? 'admin-dark-mode' : 'admin-light-mode'} ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* 3D Ambient Healthcare Background */}
      <FloatingMedicalBg />

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="admin-mobile-overlay" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* ── SIDEBAR ── */}
      <aside className={`admin-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <Shield size={20} />
          </div>
          {!sidebarCollapsed && (
            <div className="admin-brand-text">
              <h2>Medi<span>Find</span></h2>
              <small style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#4285F4', fontWeight: 700 }}>
                <ShieldCheck size={12} /> Super Admin Console
              </small>
            </div>
          )}
        </div>

        <nav className="admin-nav">
          {navMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`admin-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  if (item.href) {
                    navigate(item.href);
                    setMobileMenuOpen(false);
                    return;
                  }
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <div className="nav-item-icon-wrap">
                  <Icon size={18} />
                </div>
                {!sidebarCollapsed && <span className="nav-item-label">{item.label}</span>}
                {!sidebarCollapsed && item.badge > 0 && (
                  <span className={`admin-badge-count ${item.id.includes('verifications') ? 'badge-alert' : ''}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="admin-sidebar-footer">
          <button
            className="admin-collapse-toggle"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            {!sidebarCollapsed && <span>Collapse Sidebar</span>}
          </button>

          <button
            className="admin-logout-btn"
            onClick={() => setLogoutConfirmOpen(true)}
            title="Sign out of console"
          >
            <LogOut size={16} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE ── */}
      <main className="admin-main">
        {/* Top Navbar */}
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="admin-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Navigation Menu"
            >
              <Menu size={20} />
            </button>

            <div className="admin-topbar-breadcrumb">
              <span>Admin Console</span>
              <span className="breadcrumb-sep">/</span>
              <strong style={{ textTransform: 'capitalize', color: 'var(--admin-text-primary)' }}>
                {activeTab.replace('-', ' ')}
              </strong>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="admin-topbar-actions">
            {/* Global Refresh */}
            <button
              className="admin-action-icon-btn"
              onClick={loadAllData}
              title="Refresh Dashboard Data"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>

            {/* Notification Center */}
            <NotificationPanel onNavigateTab={(tab) => setActiveTab(tab)} />

            {/* Theme Toggle */}
            <button
              className="admin-action-icon-btn"
              onClick={handleToggleTheme}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Super Admin User Pill */}
            <div className="admin-user-pill">
              <div className="admin-avatar">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="admin-user-meta">
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--admin-text-primary)' }}>
                  {user?.name || 'MediFind Administrator'}
                </div>
                <div style={{ fontSize: '0.6875rem', color: '#4285F4', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                  <ShieldCheck size={10} /> Super Admin
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content Body with Page Transitions */}
        <div className="admin-content">
          {/* ════════════════════════════════════════════════════════════
              TAB: OVERVIEW
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'overview' && (
            <PageTransition>
              {/* 3D Tilt Metric KPI Cards */}
              <div className="admin-stats-3d-grid">
                <DashboardStatCard
                  title="Total Registered Patients"
                  value={stats?.users?.total || users.length || 0}
                  subtitle={`${stats?.users?.active || users.length || 0} active accounts`}
                  icon={Users}
                  trend="+14.2%"
                  color="blue"
                  onClick={() => setActiveTab('users')}
                />

                <DashboardStatCard
                  title="Licensed Doctors"
                  value={stats?.doctors?.total || doctors.length || 0}
                  subtitle={`${stats?.doctors?.approved || doctors.filter(d => d.verificationStatus === 'approved').length} verified practitioners`}
                  icon={Stethoscope}
                  trend="+8.5%"
                  color="purple"
                  onClick={() => setActiveTab('doctors')}
                />

                <DashboardStatCard
                  title="Accredited Hospitals"
                  value={stats?.hospitals?.total || hospitals.length || 0}
                  subtitle={`${stats?.hospitals?.approved || hospitals.filter(h => h.verificationStatus === 'approved').length} verified facilities`}
                  icon={Building2}
                  trend="+5.1%"
                  color="emerald"
                  onClick={() => setActiveTab('hospitals')}
                />

                <DashboardStatCard
                  title="Pending Verifications"
                  value={totalPendingVerifications}
                  subtitle={`${pendingDoctorsCount} doctors • ${pendingHospitalsCount} hospitals`}
                  icon={Clock}
                  trend={totalPendingVerifications > 0 ? 'Requires Action' : 'All Cleared'}
                  color={totalPendingVerifications > 0 ? 'amber' : 'emerald'}
                  onClick={() => setActiveTab(pendingDoctorsCount > 0 ? 'doctor-verifications' : 'hospital-verifications')}
                />

                <DashboardStatCard
                  title="Total Appointments"
                  value={stats?.appointments?.total || appointments.length || 0}
                  subtitle={`${stats?.appointments?.confirmed || 0} confirmed bookings`}
                  icon={Calendar}
                  trend="+19.8%"
                  color="rose"
                  onClick={() => setActiveTab('appointments')}
                />
              </div>

              {/* System Health Telemetry Bar */}
              <div style={{ marginTop: '24px' }}>
                <SystemHealth />
              </div>

              {/* Multi-Dimensional Analytics Section */}
              <div style={{ marginTop: '24px' }}>
                <AnalyticsSection darkMode={darkMode} />
              </div>

              {/* Bottom Split: Recent Activity Feed & Live Network Map */}
              <div className="admin-overview-split-grid" style={{ marginTop: '24px' }}>
                <AdminActivityFeed />
                <LiveNetworkMap
                  hospitals={hospitals.filter(h => h.verificationStatus === 'approved')}
                  doctors={doctors.filter(d => d.verificationStatus === 'approved')}
                  onSelectHospital={(h) => setSelectedHospitalModal(h)}
                  onSelectDoctor={(d) => setSelectedDocModal(d)}
                />
              </div>
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: DOCTOR VERIFICATIONS
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'doctor-verifications' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Doctor License & Credential Verification</h2>
                  <p className="admin-page-sub">
                    Inspect medical degrees, license certificates, and hospital affiliations before granting public listing approval.
                  </p>
                </div>
              </div>

              <VerificationQueue
                type="doctor"
                items={doctors}
                onApprove={(id) => handleApproveDoctor(id, doctors.find(d => d._id === id)?.name)}
                onReject={(id, reason) => handleRejectDoctor(id, reason)}
                onViewDetails={(doc) => setSelectedDocModal(doc)}
                loadingId={actionLoadingId}
              />
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: HOSPITAL VERIFICATIONS
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'hospital-verifications' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Hospital Accreditation & License Verification</h2>
                  <p className="admin-page-sub">
                    Verify official government registration licenses, bed capacity declarations, and emergency care facilities.
                  </p>
                </div>
              </div>

              <VerificationQueue
                type="hospital"
                items={hospitals}
                onApprove={(id) => handleApproveHospital(id, hospitals.find(h => h._id === id)?.hospitalName)}
                onReject={(id, reason) => handleRejectHospital(id, reason)}
                onViewDetails={(hosp) => setSelectedHospitalModal(hosp)}
                loadingId={actionLoadingId}
              />
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: ANALYTICS & GROWTH
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'analytics' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Platform Intelligence & Growth Analytics</h2>
                  <p className="admin-page-sub">
                    Comprehensive performance trends for patient demand, medical staffing, and clinical capacity.
                  </p>
                </div>
              </div>

              <AnalyticsSection darkMode={darkMode} />
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: LIVE NETWORK MAP
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'map' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Live Healthcare Network Map</h2>
                  <p className="admin-page-sub">
                    Geospatial visualization of verified hospitals, trauma centers, and active specialists.
                  </p>
                </div>
              </div>

              <LiveNetworkMap
                hospitals={hospitals.filter(h => h.verificationStatus === 'approved')}
                doctors={doctors.filter(d => d.verificationStatus === 'approved')}
                onSelectHospital={(h) => setSelectedHospitalModal(h)}
                onSelectDoctor={(d) => setSelectedDocModal(d)}
              />
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: DOCTORS DIRECTORY
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'doctors' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Doctors & Medical Practitioners Directory</h2>
                  <p className="admin-page-sub">
                    Manage active medical practitioners, review experience, fees, and adjust account access.
                  </p>
                </div>
              </div>

              <div className="admin-queue-card">
                <div className="queue-toolbar">
                  <div className="queue-search-box">
                    <Search size={16} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Search doctor by name, specialty, or email..."
                      value={doctorSearch}
                      onChange={(e) => setDoctorSearch(e.target.value)}
                    />
                  </div>

                  <div className="admin-filter-pills">
                    {[
                      { id: 'all', label: 'All Doctors' },
                      { id: 'approved', label: 'Active' },
                      { id: 'pending', label: 'Pending' },
                      { id: 'rejected', label: 'Suspended' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        className={`filter-pill-btn ${doctorFilter === p.id ? 'active' : ''}`}
                        onClick={() => setDoctorFilter(p.id)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="queue-table-wrap">
                  <table className="admin-queue-table">
                    <thead>
                      <tr>
                        <th>Doctor</th>
                        <th>Specialization</th>
                        <th>Hospital / Clinic</th>
                        <th>Fee</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doc) => (
                          <tr key={doc._id}>
                            <td>
                              <div className="queue-profile-cell">
                                {doc.profilePhoto ? (
                                  <img src={doc.profilePhoto} alt={doc.name} className="queue-thumb-img doc" />
                                ) : (
                                  <div className="queue-thumb-fallback doc"><Stethoscope size={16} /></div>
                                )}
                                <div>
                                  <strong className="queue-name">Dr. {doc.name}</strong>
                                  <span className="queue-email">{doc.email}</span>
                                </div>
                              </div>
                            </td>
                            <td><span className="queue-type-badge">{doc.specialization || 'General'}</span></td>
                            <td>{doc.hospitalName || doc.clinicAddress || 'Independent'}</td>
                            <td>₹{doc.consultationFee || 0}</td>
                            <td>
                              <span className={`queue-badge badge-${doc.verificationStatus === 'approved' ? 'approved' : doc.verificationStatus === 'rejected' ? 'rejected' : 'pending'}`}>
                                {doc.verificationStatus === 'approved' ? '✓ Verified' : doc.verificationStatus === 'rejected' ? '✕ Suspended' : '⏱ Pending'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="queue-actions-cell">
                                <button className="queue-action-btn btn-view" onClick={() => setSelectedDocModal(doc)} title="View Profile">
                                  <Eye size={14} />
                                </button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleToggleDoctorStatus(doc._id, doc.isActive !== false, doc.name)}
                                  style={{
                                    fontSize: '0.75rem',
                                    padding: '4px 8px',
                                    color: doc.isActive !== false ? '#EA4335' : '#34A853',
                                    borderColor: doc.isActive !== false ? '#ef444444' : '#10b98144',
                                  }}
                                >
                                  {doc.isActive !== false ? 'Suspend' : 'Activate'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>No doctors found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: HOSPITALS DIRECTORY
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'hospitals' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Hospitals & Medical Facilities Directory</h2>
                  <p className="admin-page-sub">
                    Manage healthcare organizations, bed capacities, emergency trauma units, and compliance.
                  </p>
                </div>
              </div>

              <div className="admin-queue-card">
                <div className="queue-toolbar">
                  <div className="queue-search-box">
                    <Search size={16} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Search hospital by name, city, or phone..."
                      value={hospitalSearch}
                      onChange={(e) => setHospitalSearch(e.target.value)}
                    />
                  </div>

                  <div className="admin-filter-pills">
                    {[
                      { id: 'all', label: 'All Hospitals' },
                      { id: 'approved', label: 'Accredited' },
                      { id: 'pending', label: 'Pending' },
                      { id: 'rejected', label: 'Suspended' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        className={`filter-pill-btn ${hospitalFilter === p.id ? 'active' : ''}`}
                        onClick={() => setHospitalFilter(p.id)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="queue-table-wrap">
                  <table className="admin-queue-table">
                    <thead>
                      <tr>
                        <th>Hospital Facility</th>
                        <th>Classification</th>
                        <th>Location</th>
                        <th>Bed Capacity</th>
                        <th>Emergency 24/7</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHospitals.length > 0 ? (
                        filteredHospitals.map((hosp) => (
                          <tr key={hosp._id}>
                            <td>
                              <div className="queue-profile-cell">
                                {hosp.logo || hosp.image ? (
                                  <img src={hosp.logo || hosp.image} alt={hosp.hospitalName} className="queue-thumb-img" />
                                ) : (
                                  <div className="queue-thumb-fallback hosp"><Building2 size={16} /></div>
                                )}
                                <div>
                                  <strong className="queue-name">{hosp.hospitalName || hosp.name}</strong>
                                  <span className="queue-email">{hosp.email}</span>
                                </div>
                              </div>
                            </td>
                            <td><span className="queue-type-badge">{hosp.hospitalType || 'General'}</span></td>
                            <td><MapPin size={12} /> {hosp.address?.city || hosp.city || 'India'}</td>
                            <td>
                              <strong>{hosp.availableBeds ?? hosp.numberOfBeds ?? 0}</strong> / {hosp.numberOfBeds || 0} Beds
                            </td>
                            <td>
                              <span style={{ color: hosp.emergencyService ? '#34A853' : '#94a3b8', fontWeight: 600, fontSize: '0.8125rem' }}>
                                {hosp.emergencyService ? '✓ Active 24/7' : 'Standard'}
                              </span>
                            </td>
                            <td>
                              <span className={`queue-badge badge-${hosp.verificationStatus === 'approved' ? 'approved' : hosp.verificationStatus === 'rejected' ? 'rejected' : 'pending'}`}>
                                {hosp.verificationStatus === 'approved' ? '✓ Accredited' : hosp.verificationStatus === 'rejected' ? '✕ Suspended' : '⏱ Pending'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div className="queue-actions-cell">
                                <button className="queue-action-btn btn-view" onClick={() => setSelectedHospitalModal(hosp)} title="View Details">
                                  <Eye size={14} />
                                </button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleToggleHospitalStatus(hosp._id, hosp.isActive !== false, hosp.hospitalName)}
                                  style={{
                                    fontSize: '0.75rem',
                                    padding: '4px 8px',
                                    color: hosp.isActive !== false ? '#EA4335' : '#34A853',
                                    borderColor: hosp.isActive !== false ? '#ef444444' : '#10b98144',
                                  }}
                                >
                                  {hosp.isActive !== false ? 'Suspend' : 'Activate'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>No hospitals found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: PATIENTS DIRECTORY
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'users' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Patients & User Accounts Directory</h2>
                  <p className="admin-page-sub">
                    Manage patient registrations, verify email confirmations, and monitor platform access.
                  </p>
                </div>
              </div>

              <div className="admin-queue-card">
                <div className="queue-toolbar">
                  <div className="queue-search-box">
                    <Search size={16} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Search patient by name, email, or phone..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="queue-table-wrap">
                  <table className="admin-queue-table">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Phone</th>
                        <th>Joined Date</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length > 0 ? (
                        filteredUsers.map((u) => (
                          <tr key={u._id}>
                            <td>
                              <div className="queue-profile-cell">
                                <div className="queue-thumb-fallback user">
                                  <Users size={16} />
                                </div>
                                <div>
                                  <strong className="queue-name">{u.name}</strong>
                                  <span className="queue-email">{u.email}</span>
                                </div>
                              </div>
                            </td>
                            <td>{u.phone || 'Not provided'}</td>
                            <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}</td>
                            <td>
                              <span className={`queue-badge badge-${u.isActive !== false ? 'approved' : 'rejected'}`}>
                                {u.isActive !== false ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleToggleUserStatus(u._id, u.isActive !== false, u.name)}
                                style={{
                                  fontSize: '0.75rem',
                                  padding: '4px 8px',
                                  color: u.isActive !== false ? '#EA4335' : '#34A853',
                                  borderColor: u.isActive !== false ? '#ef444444' : '#10b98144',
                                }}
                              >
                                {u.isActive !== false ? 'Suspend' : 'Activate'}
                              </Button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>No patients found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: APPOINTMENTS OVERSIGHT
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'appointments' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Appointments Scheduling Oversight</h2>
                  <p className="admin-page-sub">
                    Monitor consultation bookings, doctor confirmations, and cancellation telemetry.
                  </p>
                </div>
              </div>

              <div className="admin-queue-card">
                <div className="queue-toolbar">
                  <div className="admin-filter-pills">
                    {[
                      { id: 'all', label: 'All Appointments' },
                      { id: 'confirmed', label: 'Confirmed' },
                      { id: 'pending', label: 'Pending' },
                      { id: 'cancelled', label: 'Cancelled' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        className={`filter-pill-btn ${appointmentFilter === p.id ? 'active' : ''}`}
                        onClick={() => setAppointmentFilter(p.id)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="queue-table-wrap">
                  <table className="admin-queue-table">
                    <thead>
                      <tr>
                        <th>Doctor</th>
                        <th>Patient</th>
                        <th>Date & Time</th>
                        <th>Type</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAppointments.length > 0 ? (
                        filteredAppointments.map((appt) => (
                          <tr key={appt._id}>
                            <td>
                              <strong>Dr. {appt.doctor?.name || 'Doctor'}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>{appt.doctor?.specialization}</div>
                            </td>
                            <td>
                              <strong>{appt.user?.name || appt.patient?.name || 'Patient'}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                                {appt.user?.email || appt.patient?.email || ''}
                              </div>
                            </td>
                            <td>
                              {(appt.date || appt.appointmentDate) ? new Date(appt.date || appt.appointmentDate).toLocaleDateString() : 'N/A'} • {appt.timeSlot || appt.appointmentTime || 'Standard Slot'}
                            </td>
                            <td>
                              <span className="queue-type-badge">{appt.consultationType || appt.reason || 'In-Person'}</span>
                            </td>
                            <td>
                              <span className={`queue-badge badge-${appt.status === 'confirmed' ? 'approved' : appt.status === 'cancelled' ? 'rejected' : 'pending'}`}>
                                {appt.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--admin-text-muted)' }}>No appointments recorded.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: CREATE / MANAGE ADMINS
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'admins' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Create & Manage Administrators</h2>
                  <p className="admin-page-sub">
                    Create new MediFind administrator accounts and manage administrative portal access.
                  </p>
                </div>
              </div>

              <AdminAccountsManager
                admins={adminAccounts}
                currentAdminId={user?._id}
                onRefresh={fetchAdminAccounts}
                loading={loading}
              />
            </PageTransition>
          )}

          {/* ════════════════════════════════════════════════════════════
              TAB: SECURITY & AUDIT
          ════════════════════════════════════════════════════════════ */}
          {activeTab === 'security' && (
            <PageTransition>
              <div className="admin-page-header">
                <div>
                  <h2 className="admin-page-title">Security Gateway & Administrative Audit Trails</h2>
                  <p className="admin-page-sub">
                    Review administrative access sessions, credential audits, and platform infrastructure diagnostics.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <SystemHealth />
                <AdminActivityFeed />
              </div>
            </PageTransition>
          )}
        </div>
      </main>

      {/* ── MODALS ── */}

      {/* 1. Doctor Inspection Modal */}
      {selectedDocModal && (
        <div className="admin-modal-overlay" onClick={() => setSelectedDocModal(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="admin-modal-icon-badge" style={{ background: '#0284c71a' }}>
                  <Stethoscope size={22} color="#4285F4" />
                </div>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--admin-text-primary)' }}>Dr. {selectedDocModal.name}</h3>
                  <small style={{ color: 'var(--admin-text-muted)' }}>Medical Credentials & License Inspection</small>
                </div>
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
              {(() => {
                const docSrc = selectedDocModal.licenseDocument || (selectedDocModal.documents && selectedDocModal.documents[0]);
                if (!docSrc) {
                  return <p style={{ color: 'var(--admin-text-muted)', margin: '1rem 0' }}>No license document uploaded.</p>;
                }
                if (docSrc.toLowerCase().endsWith('.pdf')) {
                  return (
                    <div style={{ padding: '20px', textAlign: 'center' }}>
                      <FileText size={40} color="#4285F4" />
                      <p style={{ marginTop: '10px' }}>PDF License Document Attached</p>
                      <a
                        href={docSrc}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-action-sm btn-action-view"
                        style={{ display: 'inline-flex', marginTop: '10px' }}
                      >
                        Open PDF in New Window <ExternalLink size={12} />
                      </a>
                    </div>
                  );
                }
                return (
                  <img
                    src={docSrc}
                    alt="Doctor License"
                    style={{ maxWidth: '100%', maxHeight: '300px', objectFit: 'contain', borderRadius: '8px' }}
                  />
                );
              })()}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <Button variant="outline" onClick={() => setSelectedDocModal(null)}>Close</Button>
              {selectedDocModal.verificationStatus !== 'approved' && (
                <Button
                  variant="primary"
                  onClick={() => {
                    handleApproveDoctor(selectedDocModal._id, selectedDocModal.name);
                    setSelectedDocModal(null);
                  }}
                  style={{ background: 'linear-gradient(135deg, #34A853, #34A853)' }}
                >
                  <CheckCircle2 size={14} /> Approve Doctor
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Hospital Inspection Modal */}
      {selectedHospitalModal && (
        <div className="admin-modal-overlay" onClick={() => setSelectedHospitalModal(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '650px' }}>
            <div className="admin-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="admin-modal-icon-badge" style={{ background: '#0284c71a' }}>
                  <Building2 size={22} color="#4285F4" />
                </div>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--admin-text-primary)' }}>{selectedHospitalModal.hospitalName || selectedHospitalModal.name}</h3>
                  <small style={{ color: 'var(--admin-text-muted)' }}>Hospital License & Facility Details</small>
                </div>
              </div>
              <button className="admin-modal-close" onClick={() => setSelectedHospitalModal(null)}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              <div><strong>Official Email:</strong> {selectedHospitalModal.email}</div>
              <div><strong>Helpline:</strong> {selectedHospitalModal.phone}</div>
              <div><strong>Classification:</strong> {selectedHospitalModal.hospitalType || 'General Hospital'}</div>
              <div><strong>License / Reg No:</strong> <code>{selectedHospitalModal.registrationNumber}</code></div>
              <div><strong>Total Beds:</strong> {selectedHospitalModal.numberOfBeds || 0}</div>
              <div><strong>Available Beds:</strong> {selectedHospitalModal.availableBeds || 0}</div>
              <div><strong>Doctors on Staff:</strong> {selectedHospitalModal.numberOfDoctors || 0}</div>
              <div>
                <strong>Emergency 24/7:</strong>{' '}
                <span style={{ color: selectedHospitalModal.emergencyService ? '#34A853' : '#94A3B8', fontWeight: 700 }}>
                  {selectedHospitalModal.emergencyService ? 'YES (Active)' : 'NO'}
                </span>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <strong>Full Address:</strong> {selectedHospitalModal.address?.fullAddress || ''}, {selectedHospitalModal.address?.city || ''} {selectedHospitalModal.address?.state ? `, ${selectedHospitalModal.address.state}` : ''}
              </div>
            </div>

            <h4>Uploaded License / Verification Document</h4>
            <div className="admin-doc-preview" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {selectedHospitalModal.verificationDocument ? (
                selectedHospitalModal.verificationDocument.endsWith('.pdf') ? (
                  <div style={{ padding: '20px', textAlign: 'center' }}>
                    <FileText size={40} color="#4285F4" />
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
                    style={{ maxWidth: '100%', maxHeight: '280px', objectFit: 'contain', borderRadius: '8px' }}
                  />
                )
              ) : (
                <p style={{ color: '#94a3b8', margin: '1rem 0' }}>No verification document uploaded.</p>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <Button variant="outline" onClick={() => setSelectedHospitalModal(null)}>Close</Button>
              {selectedHospitalModal.verificationStatus !== 'approved' && (
                <Button
                  variant="primary"
                  onClick={() => {
                    handleApproveHospital(selectedHospitalModal._id, selectedHospitalModal.hospitalName);
                    setSelectedHospitalModal(null);
                  }}
                  style={{ background: 'linear-gradient(135deg, #34A853, #34A853)' }}
                >
                  <CheckCircle2 size={14} /> Approve Hospital
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Sign Out Confirmation Modal */}
      <ConfirmModal
        isOpen={logoutConfirmOpen}
        title="Sign Out of Super Admin Console"
        description="Are you sure you want to end your administrative session? You will be redirected to the secure admin login portal."
        confirmText="Sign Out Now"
        type="warning"
        onConfirm={logout}
        onClose={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
};

export default AdminDashboard;
