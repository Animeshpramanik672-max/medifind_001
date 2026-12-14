import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  getMe,
  updateDoctorProfile,
  getDoctorAppointments,
  updateAppointmentStatus,
  createSchedule,
  getMySchedules,
  deleteSchedule,
  getDoctorAnalytics,
  getDoctorActivities,
} from "../../services/authService";
import DoctorProfileForm from "../../components/dashboard/DoctorProfileForm";
import { useToast } from "../../context/ToastContext";

// New Doctor 3D UI & Healthcare SaaS Components
import FloatingMedicalBackground from "../../components/doctor/FloatingMedicalBackground";
import DoctorWelcomeHero from "../../components/doctor/DoctorWelcomeHero";
import DashboardStatCard from "../../components/doctor/DashboardStatCard";
import TodayScheduleTimeline from "../../components/doctor/TodayScheduleTimeline";
import UpcomingAppointments from "../../components/doctor/UpcomingAppointments";
import AppointmentAnalytics from "../../components/doctor/AppointmentAnalytics";
import DoctorPerformance from "../../components/doctor/DoctorPerformance";
import RecentPatientsTable from "../../components/doctor/RecentPatientsTable";
import QuickActions from "../../components/doctor/QuickActions";
import NotificationPanel from "../../components/doctor/NotificationPanel";
import RecentActivity from "../../components/doctor/RecentActivity";
import PageTransition from "../../components/doctor/PageTransition";
import DailyPatientExportBar from "../../components/doctor/DailyPatientExportBar";
import {
  getLocalDateKey,
  exportDailyPatientsCSV,
  printDailyPatientsSheet,
} from "../../utils/doctorDailyExport";

import {
  Users,
  Clock,
  CheckCircle2,
  DollarSign,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  Search,
  Eye,
  LogOut,
  CalendarDays,
  UserCheck,
  Settings,
  HelpCircle,
} from 'lucide-react';

import "./doctor.css";

const ALL_TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
  '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM',
  '07:00 PM', '07:30 PM', '08:00 PM',
];

function DoctorDashboard({ initialTab }) {
  const { user, setUser, logout } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  // Resolve initial tab based on prop, pathname or search params
  const resolveActiveTab = () => {
    if (initialTab) return initialTab;
    if (location.pathname.includes('/doctor/profile')) return "Doctor Profile";
    if (location.pathname.includes('/doctor/schedule')) return "Schedule";
    if (location.pathname.includes('/doctor/appointments')) return "Appointments";
    if (location.pathname.includes('/doctor/patients')) return "Patients";
    if (location.pathname.includes('/doctor/settings')) return "Doctor Settings";

    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'profile') return "Doctor Profile";
    if (tabParam === 'schedule') return "Schedule";
    if (tabParam === 'appointments') return "Appointments";
    if (tabParam === 'patients') return "Patients";
    if (tabParam === 'settings') return "Doctor Settings";

    return "Dashboard";
  };

  // Theme & State
  const [dark, setDark] = useState(() => {
    return localStorage.getItem('medifind_doctor_theme') === 'dark';
  });

  const handleToggleTheme = () => {
    const nextTheme = !dark;
    setDark(nextTheme);
    localStorage.setItem('medifind_doctor_theme', nextTheme ? 'dark' : 'light');
  };
  const [active, setActive] = useState(resolveActiveTab);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [apptFilter, setApptFilter] = useState("all"); // 'all' | 'pending' | 'confirmed' | 'cancelled'
  const [appointments, setAppointments] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [activities, setActivities] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [scheduleDate, setScheduleDate] = useState("");
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);

  // Switch tab and sync with browser URL
  const handleTabChange = useCallback((tabName) => {
    setActive(tabName);
    setMobileOpen(false);
    if (tabName === "Doctor Profile") {
      navigate('/doctor/profile', { replace: true });
    } else if (tabName === "Schedule") {
      navigate('/doctor/schedule', { replace: true });
    } else if (tabName === "Appointments") {
      navigate('/doctor/appointments', { replace: true });
    } else if (tabName === "Patients") {
      navigate('/doctor/patients', { replace: true });
    } else if (tabName === "Doctor Settings") {
      navigate('/doctor/settings', { replace: true });
    } else {
      navigate('/doctor/dashboard', { replace: true });
    }
  }, [navigate]);

  // Sync tab ONLY when URL explicitly changes
  useEffect(() => {
    if (location.pathname.includes('/doctor/profile')) {
      setActive("Doctor Profile");
    } else if (location.pathname.includes('/doctor/schedule')) {
      setActive("Schedule");
    } else if (location.pathname.includes('/doctor/appointments')) {
      setActive("Appointments");
    } else if (location.pathname.includes('/doctor/patients')) {
      setActive("Patients");
    } else if (location.pathname.includes('/doctor/settings')) {
      setActive("Doctor Settings");
    } else if (initialTab) {
      setActive(initialTab);
    }
  }, [location.pathname, initialTab]);



  // Fetch Appointments
  const fetchAppointments = async () => {
    try {
      const res = await getDoctorAppointments();
      if (res.success) setAppointments(res.appointments || []);
    } catch (err) {
      console.error("Failed to fetch appointments:", err);
    }
  };

  // Fetch Analytics Data
  const fetchAnalytics = async () => {
    try {
      const res = await getDoctorAnalytics();
      if (res.success) setAnalyticsData(res.data);
    } catch (err) {
      console.error("Failed to fetch doctor analytics:", err);
    }
  };

  // Fetch Activities
  const fetchActivities = async () => {
    try {
      const res = await getDoctorActivities();
      if (res.success) setActivities(res.activities || []);
    } catch (err) {
      console.error("Failed to fetch doctor activities:", err);
    }
  };

  // Fetch Schedules
  const fetchSchedules = async () => {
    try {
      const res = await getMySchedules();
      if (res.success) setSchedules(res.schedules || []);
    } catch (err) {
      console.error("Failed to fetch schedules:", err);
    }
  };

  // Fetch fresh doctor profile from server if needed
  const fetchDoctorProfile = useCallback(async () => {
    try {
      const res = await getMe();
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('medifind_user', JSON.stringify(res.user));
      }
    } catch (err) {
      console.error("Failed to fetch fresh doctor profile:", err);
    }
  }, [setUser]);

  // Load all on mount & poll appointments/analytics/activities every 30s for live updates
  useEffect(() => {
    if (!user) {
      fetchDoctorProfile();
    }
    fetchAppointments();
    fetchAnalytics();
    fetchActivities();
    fetchSchedules();

    const interval = setInterval(() => {
      fetchAppointments();
      fetchAnalytics();
      fetchActivities();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Filtered Appointments
  const pendingAppointments = useMemo(() => appointments.filter(a => a.status === 'pending'), [appointments]);
  const confirmedAppointments = useMemo(() => appointments.filter(a => a.status === 'confirmed'), [appointments]);

  // Unique Patients
  const uniquePatients = useMemo(() => {
    const map = new Map();
    appointments.forEach(appt => {
      if (appt.user && appt.user._id && !map.has(appt.user._id)) {
        map.set(appt.user._id, appt.user);
      }
    });
    return Array.from(map.values());
  }, [appointments]);

  // Today's Scheduled Appointments (Local YYYY-MM-DD)
  const todayDateStr = getLocalDateKey();
  const todayAppointments = useMemo(() => {
    return appointments.filter((a) => getLocalDateKey(a.date) === todayDateStr && a.status !== 'cancelled');
  }, [appointments, todayDateStr]);

  const handleDownloadTodayCsv = useCallback(() => {
    const res = exportDailyPatientsCSV({
      appointments,
      doctor: user,
      dateKey: todayDateStr,
    });
    if (!res.ok) {
      toast.warning(res.message, 'No Patients Today');
      return;
    }
    toast.success(`Downloaded today's patient list (${res.count} patients).`, 'CSV Downloaded');
  }, [appointments, user, todayDateStr, toast]);

  const handlePrintTodayPdf = useCallback(() => {
    const res = printDailyPatientsSheet({
      appointments,
      doctor: user,
      dateKey: todayDateStr,
    });
    if (!res.ok) {
      toast.warning(res.message, 'No Patients Today');
      return;
    }
    toast.info(`Prepared today's printable patient sheet (${res.count} patients).`, 'Print / Save PDF');
  }, [appointments, user, todayDateStr, toast]);

  // Notifications Feed
  const notifications = useMemo(() => {
    const list = [];
    if (pendingAppointments.length > 0) {
      list.push({
        id: 'pending-alert',
        type: 'booking',
        title: `${pendingAppointments.length} Pending Booking Request${pendingAppointments.length > 1 ? 's' : ''}`,
        message: 'Awaiting your approval to generate patient consultation slips.',
        time: 'Action Required',
        actionRoute: 'appointments',
        read: false,
      });
    }
    if (todayAppointments.length > 0) {
      list.push({
        id: 'today-schedule',
        type: 'urgent',
        title: `${todayAppointments.length} Consultation${todayAppointments.length > 1 ? 's' : ''} Today`,
        message: 'You have patients booked for consultation today.',
        time: 'Today',
        actionRoute: 'appointments',
        read: false,
      });
    }
    if (!user?.isProfileComplete) {
      list.push({
        id: 'profile-alert',
        type: 'urgent',
        title: 'Complete Your Doctor Profile',
        message: 'Fill your specialization, fee, and clinic details to become visible to patients.',
        time: 'Setup',
        actionRoute: 'profile',
        read: false,
      });
    }
    return list;
  }, [pendingAppointments.length, todayAppointments.length, user?.isProfileComplete]);

  // Handle Approve
  const handleApprove = async (id, patientName) => {
    setActionLoadingId(id);
    try {
      const res = await updateAppointmentStatus(id, 'confirmed');
      if (res.success) {
        toast.success(`Appointment for ${patientName || 'patient'} approved! Confirmation slip generated & email dispatched.`, 'Approved');
        fetchAppointments();
        fetchAnalytics();
        fetchActivities();
      } else {
        toast.error(res.message || 'Failed to approve.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to approve appointment.', 'Error');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Decline
  const handleDecline = async (id, patientName) => {
    setActionLoadingId(id);
    try {
      const res = await updateAppointmentStatus(id, 'cancelled');
      if (res.success) {
        toast.info(`Appointment for ${patientName || 'patient'} declined. Slot freed for new bookings.`, 'Declined');
        fetchAppointments();
        fetchAnalytics();
        fetchActivities();
        fetchSchedules();
      } else {
        toast.error(res.message || 'Failed to decline.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to decline appointment.', 'Error');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle Profile Save
  const handleProfileSave = async (profileData) => {
    try {
      const res = await updateDoctorProfile(profileData);
      if (res.success) {
        const updated = { ...user, ...res.user, isProfileComplete: true };
        setUser(updated);
        localStorage.setItem('medifind_user', JSON.stringify(updated));
        toast.success('Profile saved successfully! Your medical profile is now active on MediFind.', 'Profile Active');
      } else {
        toast.error(res.message || 'Failed to save profile.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong.', 'Error');
    }
  };

  // ── Schedule Handlers ─────────────────────────────────────
  const toggleSlot = (slot) => {
    setSelectedSlots(prev =>
      prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]
    );
  };

  const handleCreateSchedule = async () => {
    if (!scheduleDate) {
      toast.error('Please select a date.', 'Error');
      return;
    }
    if (selectedSlots.length === 0) {
      toast.error('Please select at least one time slot.', 'Error');
      return;
    }
    setScheduleLoading(true);
    try {
      const res = await createSchedule({ date: scheduleDate, timeSlots: selectedSlots });
      if (res.success) {
        toast.success('Consultation schedule saved and published to patients!', 'Schedule Live');
        setScheduleDate("");
        setSelectedSlots([]);
        fetchSchedules();
      } else {
        toast.error(res.message || 'Failed to save schedule.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save schedule.', 'Error');
    } finally {
      setScheduleLoading(false);
    }
  };

  const handleDeleteSchedule = async (id) => {
    try {
      const res = await deleteSchedule(id);
      if (res.success) {
        toast.success('Schedule deleted.', 'Deleted');
        fetchSchedules();
      } else {
        toast.error(res.message || 'Failed to delete.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete schedule.', 'Error');
    }
  };

  const selectAllMorning = () => {
    const morning = ALL_TIME_SLOTS.filter(s => s.includes('AM'));
    setSelectedSlots(prev => Array.from(new Set([...prev, ...morning])));
  };

  const selectAllAfternoon = () => {
    const afternoon = ALL_TIME_SLOTS.filter(s => s.includes('PM'));
    setSelectedSlots(prev => Array.from(new Set([...prev, ...afternoon])));
  };

  const selectAll = () => setSelectedSlots([...ALL_TIME_SLOTS]);
  const clearAll = () => setSelectedSlots([]);

  const menu = [
    { name: "Dashboard", icon: "📊" },
    { name: "Schedule", icon: "🗓️" },
    { name: "Appointments", icon: "📅" },
    { name: "Patients", icon: "👥" },
    { name: "Doctor Profile", icon: "👤" },
    { name: "Doctor Settings", icon: "⚙️" },
  ];

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className={dark ? "doctor darkdoctor" : "doctor"}>
      {/* 3D Ambient Medical Particles */}
      <FloatingMedicalBackground />

      {/* ── SIDEBAR ── */}
      <aside className={`doctor-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="doctor-sidebar-top-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div className="doctorLogo">
            <div className="doctorLogo-title">
              Medi<span>Find</span>
            </div>
            {!sidebarCollapsed && <small>Doctor Portal</small>}
          </div>
          {mobileOpen && (
            <button
              className="doctor-mobile-close-btn"
              onClick={() => setMobileOpen(false)}
              aria-label="Close Mobile Menu"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <div className="sideMenu">
          {menu.map((item) => (
            <button
              key={item.name}
              className={active === item.name ? "sideLink active" : "sideLink"}
              onClick={() => handleTabChange(item.name)}
              title={sidebarCollapsed ? item.name : ''}
            >
              <span>{item.icon}</span>
              {!sidebarCollapsed && <span>{item.name}</span>}
              {item.name === "Appointments" && pendingAppointments.length > 0 && (
                <span className="profile-badge" style={{ background: '#FBBC05', color: '#ffffff', minWidth: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px', fontSize: '11px', fontWeight: 700 }}>
                  {pendingAppointments.length}
                </span>
              )}
              {item.name === "Doctor Profile" && !user?.isProfileComplete && (
                <span className="profile-badge">!</span>
              )}
            </button>
          ))}
        </div>

        {/* Collapse toggle (desktop only) */}
        <button
          className="doctor-sidebar-collapse-btn"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {sidebarCollapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> Collapse</>}
        </button>

        <button className="logout" onClick={logout}>
          <LogOut size={16} /> {!sidebarCollapsed && 'Logout'}
        </button>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="doctor-mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── MAIN CONTENT AREA ── */}
      <main className={`doctorMain ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Top Navbar */}
        <header className="doctorHead">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              className="doctor-top-icon-btn mobile-menu-btn"
              onClick={() => setMobileOpen(!mobileOpen)}
              style={{ display: window.innerWidth <= 768 ? 'flex' : 'none' }}
              aria-label="Toggle Mobile Menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1>{active}</h1>
              <p>Doctor Portal / {active}</p>
            </div>
          </div>

          <div className="headRight">
            {/* Notification Center */}
            <NotificationPanel
              notifications={notifications}
              onNavigateAppointments={() => {
                handleTabChange("Appointments");
                setApptFilter("pending");
              }}
            />

            {/* Dark / Light Mode Toggle */}
            <button
              className="themeBtn"
              onClick={handleToggleTheme}
              title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {dark ? "☀️" : "🌙"}
            </button>

            {/* Doctor Profile Header Pill */}
            <div
              className="doctorUser"
              onClick={() => handleTabChange("Doctor Profile")}
              title="Click to view / edit profile"
            >
              <img
                src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Doctor')}&background=0284c7&color=fff`}
                alt="Doctor Avatar"
              />
              <div style={{ display: sidebarCollapsed ? 'none' : 'block' }}>
                <strong>Dr. {user?.name || "Practitioner"}</strong>
                <small>{user?.specialization || "Doctor"}</small>
              </div>
            </div>
          </div>
        </header>

        {/* Profile Incomplete Warning Banner */}
        {!user?.isProfileComplete && active !== "Doctor Profile" && (
          <div
            style={{
              background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
              border: '1.5px solid #fde68a',
              borderRadius: '16px',
              padding: '16px 20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '24px' }}>⚠️</span>
              <div>
                <strong style={{ color: '#92400e', fontSize: '0.95rem' }}>Your Doctor Profile is Incomplete</strong>
                <p style={{ margin: 0, color: '#b45309', fontSize: '0.82rem' }}>
                  Please add your specialization, consultation fee, and clinic address so patients can book appointments with you.
                </p>
              </div>
            </div>
            <button
              onClick={() => handleTabChange("Doctor Profile")}
              style={{
                background: '#4285F4',
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Complete Profile Now →
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            1. MAIN DASHBOARD VIEW
            ══════════════════════════════════════════════════════════ */}
        {active === "Dashboard" && (
          <PageTransition>
            {/* Welcome Hero Greeting */}
            <DoctorWelcomeHero
              doctor={user}
              stats={{
                todayCount: todayAppointments.length,
                pendingApprovals: pendingAppointments.length,
                totalPatients: uniquePatients.length,
              }}
              onManageSchedule={() => handleTabChange("Schedule")}
              onViewAppointments={() => {
                handleTabChange("Appointments");
                setApptFilter("all");
              }}
              onViewPatients={() => handleTabChange("Patients")}
            />

            {/* 3D Statistics Cards */}
            <div className="doctor-stats-grid">
              <DashboardStatCard
                title="Total Patients"
                value={uniquePatients.length}
                subtitle="Treated & Registered"
                icon={Users}
                color="#4285F4"
                glowColor="rgba(2, 132, 199, 0.2)"
                trend={12}
                onClick={() => handleTabChange("Patients")}
              />

              <DashboardStatCard
                title="Pending Requests"
                value={pendingAppointments.length}
                subtitle="Awaiting Approval"
                icon={Clock}
                color="#FBBC05"
                glowColor="rgba(245, 158, 11, 0.25)"
                onClick={() => {
                  handleTabChange("Appointments");
                  setApptFilter("pending");
                }}
              />

              <DashboardStatCard
                title="Approved Bookings"
                value={confirmedAppointments.length}
                subtitle="Verified Consultations"
                icon={CheckCircle2}
                color="#34A853"
                glowColor="rgba(16, 185, 129, 0.2)"
                trend={8}
                onClick={() => {
                  handleTabChange("Appointments");
                  setApptFilter("confirmed");
                }}
              />

              <DashboardStatCard
                title="Consultation Fee"
                value={user?.consultationFee || 0}
                prefix="₹"
                subtitle="Per Consultation"
                icon={DollarSign}
                color="#8b5cf6"
                glowColor="rgba(139, 92, 246, 0.2)"
                onClick={() => handleTabChange("Doctor Profile")}
              />

              <DashboardStatCard
                title="Active Schedules"
                value={schedules.length}
                subtitle="Published Available Dates"
                icon={Calendar}
                color="#4285F4"
                glowColor="rgba(14, 165, 233, 0.2)"
                onClick={() => handleTabChange("Schedule")}
              />
            </div>

            {/* ROW 1: Upcoming Appointments + Today's Schedule Timeline */}
            <div className="doctor-dashboard-row">
              <UpcomingAppointments
                appointments={appointments}
                onApprove={handleApprove}
                onDecline={handleDecline}
                onViewPatient={(patient) => setSelectedPatient(patient)}
                onViewAll={() => handleTabChange("Appointments")}
              />

              <TodayScheduleTimeline
                appointments={todayAppointments}
                onApprove={handleApprove}
                onViewPatient={(patient) => setSelectedPatient(patient)}
                onViewAll={() => handleTabChange("Appointments")}
                onDownloadCsv={handleDownloadTodayCsv}
                onPrintPdf={handlePrintTodayPdf}
              />
            </div>

            {/* ROW 2: Recharts Analytics + Doctor Performance */}
            <div className="doctor-dashboard-row">
              <AppointmentAnalytics analyticsData={analyticsData} />
              <DoctorPerformance performance={analyticsData?.performance || { rating: user?.averageRating || 4.9, totalReviews: user?.totalRatings || 12 }} />
            </div>

            {/* ROW 3: Recent Patients Directory */}
            <div className="doctor-dashboard-row-full">
              <RecentPatientsTable
                patients={uniquePatients}
                onViewPatient={(patient) => setSelectedPatient(patient)}
                onViewAll={() => handleTabChange("Patients")}
              />
            </div>

            {/* ROW 4: Quick Actions Grid + Recent Activity Stream */}
            <div className="doctor-dashboard-row">
              <QuickActions
                onAddSchedule={() => handleTabChange("Schedule")}
                onViewAppointments={() => handleTabChange("Appointments")}
                onViewPatients={() => handleTabChange("Patients")}
                onUpdateProfile={() => handleTabChange("Doctor Profile")}
              />

              <RecentActivity activities={activities} />
            </div>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            2. SCHEDULE MANAGEMENT TAB
            ══════════════════════════════════════════════════════════ */}
        {active === "Schedule" && (
          <PageTransition>
            <section className="manage">
              <div className="doctor-panel-header" style={{ marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, color: 'var(--doc-text)' }}>Doctor Consultation Schedule</h2>
                  <p style={{ margin: '4px 0 0', color: 'var(--doc-text-muted)', fontSize: '0.875rem' }}>
                    Publish your available dates and consultation time slots for patient booking.
                  </p>
                </div>
              </div>

              {/* Create Schedule Card */}
              <div className="schedule-create-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--doc-text)' }}>
                    📅 Create or Update Consultation Schedule
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: '#4285F4', background: 'rgba(2, 132, 199, 0.1)', padding: '4px 12px', borderRadius: '8px', fontWeight: 700 }}>
                    ✨ Live on Patient Portal
                  </span>
                </div>

                <div className="schedule-create-body">
                  <div className="schedule-date-pick">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ fontWeight: 700, color: 'var(--doc-text)', fontSize: '0.875rem' }}>Select Consultation Date</label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button type="button" className="schedule-quick-btn" onClick={() => setScheduleDate(today)}>Today</button>
                        <button
                          type="button"
                          className="schedule-quick-btn"
                          onClick={() => {
                            const tmr = new Date();
                            tmr.setDate(tmr.getDate() + 1);
                            setScheduleDate(tmr.toISOString().split('T')[0]);
                          }}
                        >
                          Tomorrow
                        </button>
                        <button
                          type="button"
                          className="schedule-quick-btn"
                          onClick={() => {
                            const plus2 = new Date();
                            plus2.setDate(plus2.getDate() + 2);
                            setScheduleDate(plus2.toISOString().split('T')[0]);
                          }}
                        >
                          +2 Days
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      min={today}
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="schedule-date-input"
                    />
                  </div>

                  <div className="schedule-slots-section" style={{ marginTop: '16px' }}>
                    <div className="schedule-slots-header">
                      <label style={{ fontWeight: 700, color: 'var(--doc-text)', fontSize: '0.875rem' }}>Select Available Time Slots</label>
                      <div className="schedule-quick-btns" style={{ display: 'flex', gap: '6px' }}>
                        <button type="button" className="schedule-quick-btn" onClick={selectAllMorning}>🌅 Morning</button>
                        <button type="button" className="schedule-quick-btn" onClick={selectAllAfternoon}>☀️ Afternoon</button>
                        <button type="button" className="schedule-quick-btn" onClick={selectAll}>✨ All</button>
                        <button type="button" className="schedule-quick-btn clear" onClick={clearAll}>🗑️ Clear</button>
                      </div>
                    </div>

                    <div className="schedule-slots-grid">
                      {ALL_TIME_SLOTS.map((slot) => {
                        const isSelected = selectedSlots.includes(slot);
                        return (
                          <button
                            key={slot}
                            type="button"
                            className={`schedule-slot-chip ${isSelected ? 'selected' : ''}`}
                            onClick={() => toggleSlot(slot)}
                          >
                            <span>{isSelected ? '✓ ' : '+ '}</span>
                            {slot}
                          </button>
                        );
                      })}
                    </div>

                    {selectedSlots.length > 0 && (
                      <p style={{ margin: '8px 0 16px', fontSize: '0.82rem', color: '#4285F4', fontWeight: 600 }}>
                        ⚡ <strong>{selectedSlots.length} time slot{selectedSlots.length > 1 ? 's' : ''}</strong> selected for {scheduleDate ? new Date(scheduleDate + 'T00:00:00').toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short' }) : 'selected date'}.
                      </p>
                    )}
                  </div>

                  <button
                    className="schedule-save-btn"
                    onClick={handleCreateSchedule}
                    disabled={scheduleLoading}
                  >
                    {scheduleLoading ? '⏳ Saving & Activating...' : '✅ Save & Publish Schedule'}
                  </button>
                </div>
              </div>

              {/* Active Schedules List */}
              <div className="schedule-existing">
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--doc-text)', marginBottom: '1rem' }}>
                  📋 Active Doctor Schedules
                </h3>
                {schedules.length === 0 ? (
                  <div className="doctor-empty-state">
                    <div className="empty-icon">🗓️</div>
                    <h4>No Active Schedules Found</h4>
                    <p>Select a date and click on time slots above to publish your consultation availability.</p>
                  </div>
                ) : (
                  <div className="schedule-cards-grid">
                    {schedules.map(sch => {
                      const totalSlots = sch.timeSlots.length;
                      const bookedSlots = sch.timeSlots.filter(s => s.isBooked).length;
                      const availableSlots = totalSlots - bookedSlots;
                      const dateObj = new Date(sch.date + 'T00:00:00');
                      const dayName = dateObj.toLocaleDateString('en-IN', { weekday: 'short' });
                      const dateLabel = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

                      return (
                        <div key={sch._id} className="schedule-card">
                          <div className="schedule-card-header">
                            <div>
                              <span className="schedule-card-day">{dayName}</span>
                              <span className="schedule-card-date">{dateLabel}</span>
                            </div>
                            <button
                              className="schedule-delete-btn"
                              onClick={() => handleDeleteSchedule(sch._id)}
                              title="Delete schedule"
                            >
                              🗑️
                            </button>
                          </div>
                          <div className="schedule-card-stats">
                            <span className="schedule-stat available">{availableSlots} available</span>
                            <span className="schedule-stat booked">{bookedSlots} booked</span>
                            <span className="schedule-stat total">{totalSlots} total slots</span>
                          </div>
                          <div className="schedule-card-slots">
                            {sch.timeSlots.map((slot, idx) => (
                              <span
                                key={idx}
                                className={`schedule-card-chip ${slot.isBooked ? 'booked' : 'open'}`}
                              >
                                {slot.time}
                                {slot.isBooked && <span style={{ fontSize: '0.6rem', marginLeft: '3px' }}>●</span>}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            3. APPOINTMENTS MANAGEMENT TAB
            ══════════════════════════════════════════════════════════ */}
        {active === "Appointments" && (
          <PageTransition>
            <section className="manage">
              <div className="doctor-panel-header" style={{ marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, color: 'var(--doc-text)' }}>Patient Appointments & Approvals</h2>
                  <p style={{ margin: '4px 0 0', color: 'var(--doc-text-muted)', fontSize: '0.875rem' }}>
                    Review patient booking requests, approve consultations, and unlock patient consultation vouchers.
                  </p>
                </div>
                <button
                  className="doctor-hero-btn primary"
                  onClick={fetchAppointments}
                  style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                >
                  🔄 Refresh Queue
                </button>
              </div>

              {/* Daily Patient List Export Toolbar */}
              <DailyPatientExportBar appointments={appointments} doctor={user} />

              {/* Filter Tabs */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setApptFilter('all')}
                  className={`chart-pill ${apptFilter === 'all' ? 'active' : ''}`}
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  All Bookings ({appointments.length})
                </button>
                <button
                  onClick={() => setApptFilter('pending')}
                  className={`chart-pill ${apptFilter === 'pending' ? 'active' : ''}`}
                  style={{ padding: '8px 16px', fontSize: '0.85rem', color: apptFilter === 'pending' ? '#fff' : '#FBBC05', background: apptFilter === 'pending' ? '#FBBC05' : 'rgba(245, 158, 11, 0.12)' }}
                >
                  ⏳ Awaiting Your Approval ({pendingAppointments.length})
                </button>
                <button
                  onClick={() => setApptFilter('confirmed')}
                  className={`chart-pill ${apptFilter === 'confirmed' ? 'active' : ''}`}
                  style={{ padding: '8px 16px', fontSize: '0.85rem', color: apptFilter === 'confirmed' ? '#fff' : '#34A853', background: apptFilter === 'confirmed' ? '#34A853' : 'rgba(22, 163, 74, 0.12)' }}
                >
                  ✅ Approved ({confirmedAppointments.length})
                </button>
                <button
                  onClick={() => setApptFilter('cancelled')}
                  className={`chart-pill ${apptFilter === 'cancelled' ? 'active' : ''}`}
                  style={{ padding: '8px 16px', fontSize: '0.85rem', color: apptFilter === 'cancelled' ? '#fff' : '#EA4335', background: apptFilter === 'cancelled' ? '#EA4335' : 'rgba(220, 38, 38, 0.12)' }}
                >
                  ❌ Cancelled ({appointments.filter(a => a.status === 'cancelled').length})
                </button>
              </div>

              <div className="doctor-panel-card">
                <div className="doctor-table-responsive">
                  <table>
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Blood Group</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Reason / Symptoms</th>
                        <th>Status</th>
                        <th>Doctor Decision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments
                        .filter(a => apptFilter === 'all' ? true : a.status === apptFilter)
                        .map((appt) => (
                          <tr key={appt._id} style={{ background: appt.status === 'pending' ? 'rgba(245, 158, 11, 0.04)' : 'inherit' }}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <img
                                  src={appt.user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.user?.name || 'Patient')}&background=0284c7&color=fff`}
                                  alt="Patient"
                                  className="patient-table-avatar"
                                  onClick={() => appt.user && setSelectedPatient(appt.user)}
                                />
                                <div>
                                  <strong
                                    className="patient-name-link"
                                    onClick={() => appt.user && setSelectedPatient(appt.user)}
                                    title="Click to inspect patient medical profile"
                                  >
                                    {appt.user?.name || 'Patient'}
                                  </strong>
                                  <small style={{ color: 'var(--doc-text-muted)', display: 'block' }}>{appt.user?.email}</small>
                                  {appt.user?.phone && <div style={{ fontSize: '0.72rem', color: 'var(--doc-text-muted)' }}>📞 {appt.user.phone}</div>}
                                </div>
                              </div>
                            </td>
                            <td>
                              {appt.user?.bloodGroup ? (
                                <span className="blood-badge">🩸 {appt.user.bloodGroup}</span>
                              ) : (
                                <span className="blood-badge-empty">Not set</span>
                              )}
                            </td>
                            <td><strong>📅 {new Date(appt.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong></td>
                            <td><span style={{ background: 'rgba(2, 132, 199, 0.1)', color: '#4285F4', padding: '3px 8px', borderRadius: '6px', fontWeight: 700, fontSize: '0.8rem' }}>🕒 {appt.timeSlot}</span></td>
                            <td style={{ maxWidth: '180px', fontSize: '0.8125rem', color: 'var(--doc-text-secondary)' }}>{appt.reason || 'General Consultation'}</td>
                            <td>
                              <span className={`status-pill ${appt.status === 'confirmed' ? 'pill-confirmed' : appt.status === 'pending' ? 'pill-pending' : ''}`}>
                                {appt.status === 'pending' ? '⏳ Awaiting Approval' : appt.status === 'confirmed' ? '✅ Approved' : '❌ Cancelled'}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                {appt.status === 'pending' ? (
                                  <>
                                    <button
                                      className="btn-approve-sm"
                                      onClick={() => handleApprove(appt._id, appt.user?.name)}
                                      disabled={actionLoadingId === appt._id}
                                    >
                                      {actionLoadingId === appt._id ? 'Saving...' : '✓ Approve & Issue Slip'}
                                    </button>
                                    <button
                                      className="btn-decline-sm"
                                      onClick={() => handleDecline(appt._id, appt.user?.name)}
                                      disabled={actionLoadingId === appt._id}
                                    >
                                      Decline
                                    </button>
                                  </>
                                ) : (
                                  <span style={{ fontSize: '0.75rem', color: 'var(--doc-text-muted)', fontWeight: 600 }}>
                                    {appt.status === 'confirmed' ? '✓ Slip Issued' : 'Decline Action Recorded'}
                                  </span>
                                )}
                                {appt.user && (
                                  <button
                                    className="btn-view-sm"
                                    onClick={() => setSelectedPatient(appt.user)}
                                    title="View Full Profile"
                                  >
                                    👁️
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      {appointments.filter(a => apptFilter === 'all' ? true : a.status === apptFilter).length === 0 && (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', padding: '36px', color: 'var(--doc-text-muted)' }}>
                            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📋</div>
                            <p style={{ margin: 0, fontWeight: 600 }}>No appointments found in "{apptFilter}" filter.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            4. PATIENT MANAGEMENT TAB
            ══════════════════════════════════════════════════════════ */}
        {active === "Patients" && (
          <PageTransition>
            <section className="manage">
              <div className="doctor-panel-header" style={{ marginBottom: '20px' }}>
                <div>
                  <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, color: 'var(--doc-text)' }}>Patient Management</h2>
                  <p style={{ margin: '4px 0 0', color: 'var(--doc-text-muted)', fontSize: '0.875rem' }}>
                    View, search and download daily patient lists and medical records.
                  </p>
                </div>
              </div>

              <DailyPatientExportBar appointments={appointments} doctor={user} />

              <RecentPatientsTable
                patients={uniquePatients}
                onViewPatient={(patient) => setSelectedPatient(patient)}
                onViewAll={() => {}}
              />
            </section>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            5. DOCTOR PROFILE TAB
            ══════════════════════════════════════════════════════════ */}
        {active === "Doctor Profile" && (
          <PageTransition>
            <section className="manage">
              <DoctorProfileForm
                onSuccess={handleProfileSave}
                existingProfile={user || {}}
              />
            </section>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            6. DOCTOR SETTINGS TAB
            ══════════════════════════════════════════════════════════ */}
        {active === "Doctor Settings" && (
          <PageTransition>
            <section className="manage">
              <div className="doctor-panel-card">
                <div className="doctor-panel-header">
                  <div>
                    <h3>Doctor Portal Settings</h3>
                    <p>Manage application preferences, security, and notification settings.</p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '600px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'var(--doc-bg)', borderRadius: '12px', border: '1px solid var(--doc-card-border)' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.875rem' }}>Dark Healthcare Theme</strong>
                      <small style={{ color: 'var(--doc-text-muted)' }}>Toggle high-contrast futuristic dark mode</small>
                    </div>
                    <button className="themeBtn" onClick={handleToggleTheme}>
                      {dark ? "☀️ Light" : "🌙 Dark"}
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'var(--doc-bg)', borderRadius: '12px', border: '1px solid var(--doc-card-border)' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.875rem' }}>Email Notifications on New Bookings</strong>
                      <small style={{ color: 'var(--doc-text-muted)' }}>Receive consultation booking notifications at {user?.email}</small>
                    </div>
                    <span className="doctor-panel-badge emerald">Enabled</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'var(--doc-bg)', borderRadius: '12px', border: '1px solid var(--doc-card-border)' }}>
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.875rem' }}>Account Security</strong>
                      <small style={{ color: 'var(--doc-text-muted)' }}>Role: Certified Doctor ({user?.email})</small>
                    </div>
                    <button
                      className="btn-inspect-patient"
                      onClick={() => setActive("Doctor Profile")}
                    >
                      Edit Profile
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            PATIENT MEDICAL DETAILS MODAL
            ══════════════════════════════════════════════════════════ */}
        {selectedPatient && (
          <div className="doc-modal-overlay" onClick={() => setSelectedPatient(null)}>
            <div className="doc-patient-modal" onClick={(e) => e.stopPropagation()}>
              <div className="doc-modal-header">
                <h3>Patient Medical Profile</h3>
                <button className="doc-modal-close" onClick={() => setSelectedPatient(null)}>✕</button>
              </div>

              <div className="doc-modal-body">
                <div className="doc-patient-hero">
                  <img
                    src={selectedPatient.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedPatient.name || 'Patient')}&background=0284c7&color=fff`}
                    alt="Patient Avatar"
                    className="doc-patient-avatar"
                  />
                  <div>
                    <h4>{selectedPatient.name}</h4>
                    <p className="doc-patient-email">{selectedPatient.email}</p>
                    <span className={`doc-patient-status ${selectedPatient.isAccountVerified ? 'verified' : 'unverified'}`}>
                      {selectedPatient.isAccountVerified ? '✓ Verified Account' : '⚠️ Unverified'}
                    </span>
                  </div>
                </div>

                {/* Blood Group Card */}
                <div className="doc-vital-card blood-group-vital" style={{ background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', border: '1.5px solid #fecdd3', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
                  <div style={{ fontSize: '1.8rem' }}>🩸</div>
                  <div style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, color: '#be123c' }}>
                      Blood Group
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#9f1239' }}>
                      {selectedPatient.bloodGroup || 'Not Specified'}
                    </h3>
                  </div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 600, background: 'rgba(255, 255, 255, 0.75)', color: '#be123c', padding: '4px 10px', borderRadius: '8px', border: '1px solid rgba(225, 29, 72, 0.15)' }}>
                    {selectedPatient.bloodGroup ? 'Recorded on Profile' : 'Needs Verification'}
                  </div>
                </div>

                {/* Patient Details Grid */}
                <div className="doc-patient-details-grid">
                  <div className="doc-detail-item">
                    <span className="doc-detail-label">📞 Phone</span>
                    <span className="doc-detail-val">{selectedPatient.phone || 'Not provided'}</span>
                  </div>
                  <div className="doc-detail-item">
                    <span className="doc-detail-label">👤 Gender</span>
                    <span className="doc-detail-val" style={{ textTransform: 'capitalize' }}>
                      {selectedPatient.gender || 'Not specified'}
                    </span>
                  </div>
                  <div className="doc-detail-item">
                    <span className="doc-detail-label">🎂 Date of Birth</span>
                    <span className="doc-detail-val">
                      {selectedPatient.dob ? new Date(selectedPatient.dob).toLocaleDateString() : 'Not provided'}
                    </span>
                  </div>
                  <div className="doc-detail-item">
                    <span className="doc-detail-label">📍 Address</span>
                    <span className="doc-detail-val">{selectedPatient.address || 'Not provided'}</span>
                  </div>
                </div>

                {/* Consultation History */}
                <div style={{ marginTop: '16px' }}>
                  <h5 style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--doc-text-muted)' }}>
                    Consultation History with You ({appointments.filter(a => a.user?._id === selectedPatient._id).length})
                  </h5>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {appointments.filter(a => a.user?._id === selectedPatient._id).map(a => (
                      <div
                        key={a._id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: 'var(--doc-bg)',
                          border: '1px solid var(--doc-card-border)',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          fontSize: '0.82rem',
                        }}
                      >
                        <span>📅 {new Date(a.date).toLocaleDateString()} at <strong>{a.timeSlot}</strong></span>
                        <span className={`status-pill ${a.status === 'confirmed' ? 'pill-confirmed' : 'pill-pending'}`}>
                          {a.status}
                        </span>
                      </div>
                    ))}
                    {appointments.filter(a => a.user?._id === selectedPatient._id).length === 0 && (
                      <p style={{ fontSize: '0.8rem', color: 'var(--doc-text-muted)', margin: 0 }}>No prior consultations recorded.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="doc-modal-footer">
                <button className="doc-modal-btn-close" onClick={() => setSelectedPatient(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default DoctorDashboard;
