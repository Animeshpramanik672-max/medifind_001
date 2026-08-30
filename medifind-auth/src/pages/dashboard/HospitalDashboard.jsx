import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  BedDouble,
  Stethoscope,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  LogOut,
  Moon,
  Sun,
  ShieldCheck,
  RefreshCw,
  Edit3,
  Save,
  X,
  FileText,
  Navigation,
  Globe,
  ExternalLink,
  Plus,
  Minus,
  Camera,
  Image as ImageIcon,
  Upload,
  Star,
  Users,
  Compass,
  Radio,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import * as hospitalAuthService from '../../services/hospitalAuthService';
import { getHospitalActiveEmergencies } from '../../services/emergencyService';

// Hospital 3D UI & Operations System Components
import TiltCard from '../../components/hospital/TiltCard';
import AnimatedCounter from '../../components/hospital/AnimatedCounter';
import FloatingMedicalBackground from '../../components/hospital/FloatingMedicalBackground';
import PageTransition from '../../components/hospital/PageTransition';
import HospitalWelcomeHero from '../../components/hospital/HospitalWelcomeHero';
import BedCapacityPanel from '../../components/hospital/BedCapacityPanel';
import EmergencyControl from '../../components/hospital/EmergencyControl';
import OccupancyAnalytics from '../../components/hospital/OccupancyAnalytics';
import TodayOperations from '../../components/hospital/TodayOperations';
import UpcomingAppointments from '../../components/hospital/UpcomingAppointments';
import HospitalServices from '../../components/hospital/HospitalServices';
import MedicalStaffOverview from '../../components/hospital/MedicalStaffOverview';
import MedicalStaffAndServicesManager from '../../components/hospital/MedicalStaffAndServicesManager';
import HospitalProfileCard from '../../components/hospital/HospitalProfileCard';
import HospitalLocationMap from '../../components/hospital/HospitalLocationMap';
import SmartAlerts from '../../components/hospital/SmartAlerts';
import NotificationPanel from '../../components/hospital/NotificationPanel';
import RecentActivity from '../../components/hospital/RecentActivity';
import SystemHealth from '../../components/hospital/SystemHealth';
import MapAddressPicker from '../../components/common/MapAddressPicker';
import { useLanguage } from '../../context/LanguageContext';

import './hospitalDashboard.css';

const HospitalDashboard = () => {
  const { user, logout, setUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('medifind_hosp_theme') !== 'light';
  });
  const [activeTab, setActiveTab] = useState('overview'); // overview | capacity | profile | doctors
  const [loading, setLoading] = useState(false);
  const [capacityLoading, setCapacityLoading] = useState(false);
  const [hospitalData, setHospitalData] = useState(user || null);
  const [analyticsData, setAnalyticsData] = useState(null);

  // Edit Profile Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);

  // Toggle Theme
  const handleToggleTheme = () => {
    const nextTheme = !darkMode;
    setDarkMode(nextTheme);
    localStorage.setItem('medifind_hosp_theme', nextTheme ? 'dark' : 'light');
  };

  // Fetch Hospital Profile Data
  const fetchHospitalProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hospitalAuthService.getHospitalProfile();
      if (res.success && (res.user || res.hospital)) {
        const data = res.user || res.hospital;
        setHospitalData(data);
        setUser(data);
      }
    } catch (err) {
      console.error('Failed to load hospital profile:', err);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  // Fetch Analytics Telemetry
  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await hospitalAuthService.getHospitalAnalytics();
      if (res.success && res.data) {
        setAnalyticsData(res.data);
      }
    } catch (err) {
      console.error('Failed to load hospital analytics:', err);
    }
  }, []);

  const [activeEmergencies, setActiveEmergencies] = useState([]);

  // Fetch Active Emergency Dispatches for this hospital
  const fetchEmergencies = useCallback(async () => {
    try {
      const res = await getHospitalActiveEmergencies();
      if (res.success && res.emergencies) {
        setActiveEmergencies(res.emergencies);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchHospitalProfile();
    fetchAnalytics();
    fetchEmergencies();

    const interval = setInterval(() => {
      fetchHospitalProfile();
      fetchAnalytics();
      fetchEmergencies();
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchHospitalProfile, fetchAnalytics, fetchEmergencies]);

  const isApproved = hospitalData?.isApproved === true || hospitalData?.verificationStatus === 'approved';
  const isPending = hospitalData?.verificationStatus === 'pending';
  const isRejected = hospitalData?.verificationStatus === 'rejected';

  // Toggle Emergency Status
  const handleToggleEmergency = async () => {
    const nextStatus = !hospitalData.emergencyService;
    setCapacityLoading(true);
    try {
      const res = await hospitalAuthService.updateHospitalProfile({
        emergencyService: nextStatus,
        emergencyAvailable: nextStatus,
      });
      if (res.success) {
        const updated = res.user || res.hospital;
        setHospitalData(updated);
        setUser(updated);
        toast.success(
          `24/7 Emergency Service is now ${nextStatus ? 'ACTIVE' : 'STANDBY'}.`,
          'Status Updated'
        );
        fetchAnalytics();
      }
    } catch (err) {
      toast.error('Failed to update emergency service status.');
    } finally {
      setCapacityLoading(false);
    }
  };

  // Adjust Available Beds (Delta +1, -1, +5)
  const handleAdjustBeds = async (delta) => {
    const currentAvail = hospitalData.availableBeds ?? hospitalData.numberOfBeds ?? 0;
    const totalBeds = hospitalData.numberOfBeds ?? 0;
    const nextAvail = Math.max(0, Math.min(totalBeds, currentAvail + delta));

    setCapacityLoading(true);
    try {
      const res = await hospitalAuthService.updateHospitalProfile({
        availableBeds: nextAvail,
      });
      if (res.success) {
        const updated = res.user || res.hospital;
        setHospitalData(updated);
        setUser(updated);
        toast.success(`Available beds updated to ${nextAvail}.`, 'Capacity Updated');
        fetchAnalytics();
      }
    } catch (err) {
      toast.error('Failed to update bed count.');
    } finally {
      setCapacityLoading(false);
    }
  };

  // Set Custom Available Bed Count
  const handleSetCustomBeds = async (customValue) => {
    setCapacityLoading(true);
    try {
      const res = await hospitalAuthService.updateHospitalProfile({
        availableBeds: customValue,
      });
      if (res.success) {
        const updated = res.user || res.hospital;
        setHospitalData(updated);
        setUser(updated);
        toast.success(`Available beds updated to ${customValue}.`, 'Capacity Synced');
        fetchAnalytics();
      }
    } catch (err) {
      toast.error('Failed to update custom bed count.');
    } finally {
      setCapacityLoading(false);
    }
  };

  // Open Edit Profile Modal
  const handleOpenEdit = () => {
    setEditForm({
      hospitalName: hospitalData?.hospitalName || '',
      phone: hospitalData?.phone || '',
      hospitalType: hospitalData?.hospitalType || 'General Hospital',
      description: hospitalData?.description || '',
      services: (hospitalData?.services || [])
        .map((s) => (typeof s === 'string' ? s : s?.name || ''))
        .filter(Boolean)
        .join(', '),
      specialties: (hospitalData?.specialties || [])
        .map((s) => (typeof s === 'string' ? s : s?.name || String(s)))
        .filter(Boolean)
        .join(', '),
      fullAddress: hospitalData?.address?.fullAddress || '',
      city: hospitalData?.address?.city || '',
      state: hospitalData?.address?.state || '',
      pinCode: hospitalData?.address?.pinCode || '',
      country: hospitalData?.address?.country || 'India',
      latitude: hospitalData?.location?.coordinates?.[1] || '',
      longitude: hospitalData?.location?.coordinates?.[0] || '',
      numberOfBeds: hospitalData?.numberOfBeds || 0,
      numberOfDoctors: hospitalData?.numberOfDoctors || 0,
    });
    setImageFile(null);
    setImagePreview(hospitalData?.image || '');
    setLogoFile(null);
    setLogoPreview(hospitalData?.logo || '');
    setShowEditModal(true);
  };

  const handleHospitalMapLocationSelect = (loc) => {
    setEditForm((prev) => ({
      ...prev,
      fullAddress: loc.fullAddress || loc.address || prev.fullAddress,
      city: loc.city || prev.city,
      state: loc.state || prev.state,
      pinCode: loc.pinCode || prev.pinCode,
      latitude: loc.lat,
      longitude: loc.lng,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(editForm).forEach(([key, val]) => {
        if (key === 'services' || key === 'specialties') {
          const arr = val ? val.split(',').map((s) => s.trim()).filter(Boolean) : [];
          fd.append(key, JSON.stringify(arr));
        } else {
          fd.append(key, val);
        }
      });

      if (imageFile) fd.append('image', imageFile);
      if (logoFile) fd.append('logo', logoFile);

      const res = await hospitalAuthService.updateHospitalProfile(fd);
      if (res.success) {
        const updated = res.user || res.hospital;
        setHospitalData(updated);
        setUser(updated);
        toast.success('Hospital profile and credentials updated successfully!', 'Saved');
        setShowEditModal(false);
        fetchAnalytics();
      } else {
        toast.error(res.message || 'Failed to update profile.');
      }
    } catch (err) {
      toast.error(err.message || 'Error updating profile.');
    } finally {
      setSaving(false);
    }
  };

  const totalBeds = hospitalData?.numberOfBeds || 0;
  const availBeds = hospitalData?.availableBeds ?? totalBeds;
  const occupiedBeds = Math.max(0, totalBeds - availBeds);
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const isEmergency = hospitalData?.emergencyService || hospitalData?.emergencyAvailable;

  // Notification Items
  const notifications = useMemo(() => {
    const list = [];
    if (100 - occupancyRate < 20 && totalBeds > 0) {
      list.push({
        id: 'beds-alert',
        type: 'bed',
        title: 'Low Bed Availability Warning',
        message: `Available beds have fallen below 20% (${availBeds} available).`,
        time: 'Immediate',
        tab: 'capacity',
        read: false,
      });
    }
    if (!isEmergency) {
      list.push({
        id: 'emergency-alert',
        type: 'emergency',
        title: 'Emergency Dispatch is in Standby',
        message: 'Enable 24/7 Emergency Service to accept emergency ambulance dispatches.',
        time: 'Action Required',
        tab: 'capacity',
        read: false,
      });
    }
    list.push({
      id: 'system-sync',
      type: 'info',
      title: 'MediFind GPS & Capacity Synced',
      message: 'Your hospital data is broadcasting live to patients.',
      time: 'Live',
      tab: 'overview',
      read: true,
    });
    return list;
  }, [occupancyRate, totalBeds, availBeds, isEmergency]);

  return (
    <div className={`hosp-app ${darkMode ? '' : 'hosp-light-mode'}`}>
      {/* 3D Ambient Floating Particles */}
      <FloatingMedicalBackground />

      {/* ── TOP HOSPITAL HEADER ── */}
      <header className="hosp-header">
        <div className="hosp-brand">
          <div className="hosp-brand-icon">
            <Building2 size={24} />
          </div>
          <div>
            <h1 className="hosp-brand-title">{hospitalData?.hospitalName || 'Hospital Dashboard'}</h1>
            <p className="hosp-brand-subtitle">
              {hospitalData?.hospitalType || 'Medical Facility'} • Reg: {hospitalData?.registrationNumber || 'Pending'}
            </p>
          </div>
        </div>

        <div className="hosp-header-actions">
          {/* Status Badges */}
          {isApproved && (
            <span className="hosp-badge hosp-badge-approved">
              <CheckCircle2 size={14} /> Verified & Active
            </span>
          )}
          {isPending && (
            <span className="hosp-badge hosp-badge-pending">
              <Clock size={14} /> Under Admin Review
            </span>
          )}
          {isRejected && (
            <span className="hosp-badge hosp-badge-rejected">
              <AlertTriangle size={14} /> Application Rejected
            </span>
          )}

          {/* Notification Center */}
          <NotificationPanel
            notifications={notifications}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />

          {/* Refresh Data */}
          <button
            className="hosp-icon-btn"
            onClick={() => {
              fetchHospitalProfile();
              fetchAnalytics();
              toast.info('Telemetry data refreshed from server.', 'Refreshed');
            }}
            title="Refresh Real-Time Data"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Theme Toggle */}
          <button
            className="hosp-icon-btn"
            onClick={handleToggleTheme}
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* Sign Out */}
          <button
            className="hosp-icon-btn"
            onClick={logout}
            title="Sign Out"
            style={{ color: '#EF4444' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* ── NAVIGATION TABS ── */}
      <nav className="hosp-nav">
        <button
          className={`hosp-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <Activity size={16} /> {t('hosp.tab.overview')}
        </button>
        <button
          className={`hosp-nav-item ${activeTab === 'capacity' ? 'active' : ''}`}
          onClick={() => setActiveTab('capacity')}
        >
          <BedDouble size={16} /> {t('hosp.tab.capacity')}
        </button>
        <button
          className={`hosp-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <Building2 size={16} /> {t('hosp.tab.profile')}
        </button>
        <button
          className={`hosp-nav-item ${activeTab === 'doctors' ? 'active' : ''}`}
          onClick={() => setActiveTab('doctors')}
        >
          <Stethoscope size={16} /> {t('hosp.tab.staffServices')}
        </button>
      </nav>

      {/* ── MAIN WORKSPACE ── */}
      <main className="hosp-container">
        {/* Active Emergency Ambulance Dispatches Alert */}
        {activeEmergencies.length > 0 && (
          <div
            style={{
              background: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 100%)',
              color: '#ffffff',
              borderRadius: '16px',
              padding: '16px 22px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px',
              boxShadow: '0 10px 25px -5px rgba(220, 38, 38, 0.4)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px',
                }}
              >
                🚨
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <strong style={{ fontSize: '1.02rem', letterSpacing: '0.2px' }}>
                    INCOMING EMERGENCY AMBULANCE DISPATCH ({activeEmergencies.length})
                  </strong>
                  <span style={{ background: '#ffffff', color: '#dc2626', fontSize: '0.72rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                    LIVE
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', opacity: 0.95 }}>
                  Patient: <strong>{activeEmergencies[0].patientName}</strong> · Phone: <strong>{activeEmergencies[0].patientPhone}</strong> · Distance: <strong>{activeEmergencies[0].distanceKm} km</strong> · Unit: <strong>{activeEmergencies[0].ambulance?.vehicleNumber}</strong>
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <a
                href={`tel:${activeEmergencies[0].patientPhone}`}
                style={{
                  background: '#ffffff',
                  color: '#dc2626',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  fontWeight: 'bold',
                  fontSize: '0.84rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Phone size={14} /> Call Patient
              </a>
            </div>
          </div>
        )}

        {/* Verification Alert Notice if pending */}
        {!isApproved && (
          <div
            style={{
              background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
              border: '1.5px solid #fde68a',
              borderRadius: '16px',
              padding: '16px 22px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              color: '#0f172a',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Clock size={24} color="#d97706" />
              <div>
                <strong style={{ color: '#92400e', fontSize: '0.95rem' }}>
                  {isRejected ? 'Hospital Application Needs Attention' : 'Hospital Account Under Administrator Verification'}
                </strong>
                <p style={{ margin: 0, color: '#b45309', fontSize: '0.82rem' }}>
                  {isRejected
                    ? 'Your credentials require review. Please update your registration or contact support.'
                    : 'Our medical compliance team is reviewing your medical registration and NABH credentials.'}
                </p>
              </div>
            </div>
            <button
              onClick={handleOpenEdit}
              style={{
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Review Registration Info →
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 1: OVERVIEW & OPERATIONS CENTER
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <PageTransition>
            {/* Hospital Operations Command Center Hero */}
            <HospitalWelcomeHero
              hospitalData={hospitalData}
              analyticsData={analyticsData}
              onUpdateBeds={() => setActiveTab('capacity')}
              onManageStaff={() => setActiveTab('doctors')}
              onViewLocation={() => setActiveTab('profile')}
              onEditProfile={handleOpenEdit}
            />

            {/* Smart Intelligent Alerts */}
            <SmartAlerts
              totalBeds={totalBeds}
              availableBeds={availBeds}
              isEmergency={isEmergency}
              onUpdateBeds={() => setActiveTab('capacity')}
              onActivateEmergency={handleToggleEmergency}
            />

            {/* CSS 3D Statistics Cards */}
            <div className="hosp-stats-grid">
              <TiltCard className="hosp-stat-card-wrap" onClick={() => setActiveTab('capacity')}>
                <div className="hosp-stat-card" style={{ '--card-accent': '#0284c7' }}>
                  <div className="hosp-stat-top">
                    <div>
                      <span className="hosp-stat-title">Total Ward Beds</span>
                      <h3 className="hosp-stat-value">
                        <AnimatedCounter value={totalBeds} />
                      </h3>
                    </div>
                    <div className="hosp-stat-icon-box" style={{ background: '#0284c715', color: '#0284c7', borderColor: '#0284c740' }}>
                      <BedDouble size={24} />
                    </div>
                  </div>
                  <span className="hosp-stat-sub">Registered Inpatient Beds</span>
                </div>
              </TiltCard>

              <TiltCard className="hosp-stat-card-wrap" onClick={() => setActiveTab('capacity')}>
                <div className="hosp-stat-card" style={{ '--card-accent': '#10b981' }}>
                  <div className="hosp-stat-top">
                    <div>
                      <span className="hosp-stat-title">Available Beds</span>
                      <h3 className="hosp-stat-value" style={{ color: '#10b981' }}>
                        <AnimatedCounter value={availBeds} />
                      </h3>
                    </div>
                    <div className="hosp-stat-icon-box" style={{ background: '#10b98115', color: '#10b981', borderColor: '#10b98140' }}>
                      <CheckCircle2 size={24} />
                    </div>
                  </div>
                  <span className="hosp-stat-sub">{100 - occupancyRate}% Vacant for Admissions</span>
                </div>
              </TiltCard>

              <TiltCard className="hosp-stat-card-wrap" onClick={() => setActiveTab('capacity')}>
                <div className="hosp-stat-card" style={{ '--card-accent': '#f59e0b' }}>
                  <div className="hosp-stat-top">
                    <div>
                      <span className="hosp-stat-title">Occupied Beds</span>
                      <h3 className="hosp-stat-value" style={{ color: '#f59e0b' }}>
                        <AnimatedCounter value={occupiedBeds} />
                      </h3>
                    </div>
                    <div className="hosp-stat-icon-box" style={{ background: '#f59e0b15', color: '#f59e0b', borderColor: '#f59e0b40' }}>
                      <Activity size={24} />
                    </div>
                  </div>
                  <span className="hosp-stat-sub">{occupancyRate}% Inpatient Occupancy</span>
                </div>
              </TiltCard>

              <TiltCard className="hosp-stat-card-wrap" onClick={() => setActiveTab('doctors')}>
                <div className="hosp-stat-card" style={{ '--card-accent': '#8b5cf6' }}>
                  <div className="hosp-stat-top">
                    <div>
                      <span className="hosp-stat-title">Medical Staff</span>
                      <h3 className="hosp-stat-value" style={{ color: '#8b5cf6' }}>
                        <AnimatedCounter value={hospitalData?.numberOfDoctors || 14} />
                      </h3>
                    </div>
                    <div className="hosp-stat-icon-box" style={{ background: '#8b5cf615', color: '#8b5cf6', borderColor: '#8b5cf640' }}>
                      <Stethoscope size={24} />
                    </div>
                  </div>
                  <span className="hosp-stat-sub">Consultants & Specialists</span>
                </div>
              </TiltCard>

              <TiltCard className="hosp-stat-card-wrap">
                <div className="hosp-stat-card" style={{ '--card-accent': '#0ea5e9' }}>
                  <div className="hosp-stat-top">
                    <div>
                      <span className="hosp-stat-title">Today's Admissions</span>
                      <h3 className="hosp-stat-value" style={{ color: '#0ea5e9' }}>
                        <AnimatedCounter value={analyticsData?.todayOperations?.[1]?.count || 3} />
                      </h3>
                    </div>
                    <div className="hosp-stat-icon-box" style={{ background: '#0ea5e915', color: '#0ea5e9', borderColor: '#0ea5e940' }}>
                      <Users size={24} />
                    </div>
                  </div>
                  <span className="hosp-stat-sub">Admitted to Wards</span>
                </div>
              </TiltCard>

              <TiltCard className="hosp-stat-card-wrap">
                <div className="hosp-stat-card" style={{ '--card-accent': isEmergency ? '#ef4444' : '#94a3b8' }}>
                  <div className="hosp-stat-top">
                    <div>
                      <span className="hosp-stat-title">Emergency 24/7</span>
                      <h3 className="hosp-stat-value" style={{ fontSize: '1.25rem', color: isEmergency ? '#ef4444' : 'inherit' }}>
                        {isEmergency ? 'ACTIVE' : 'STANDBY'}
                      </h3>
                    </div>
                    <div className="hosp-stat-icon-box" style={{ background: isEmergency ? '#ef444415' : '#94a3b815', color: isEmergency ? '#ef4444' : '#94a3b8', borderColor: isEmergency ? '#ef444440' : '#94a3b840' }}>
                      <Radio size={24} />
                    </div>
                  </div>
                  <span className="hosp-stat-sub">{isEmergency ? 'Accepting Trauma' : 'Standby Mode'}</span>
                </div>
              </TiltCard>
            </div>

            {/* ROW 1: Bed Capacity Controls + Emergency Command */}
            <div className="hosp-dashboard-row">
              <BedCapacityPanel
                totalBeds={totalBeds}
                availableBeds={availBeds}
                onAdjustBeds={handleAdjustBeds}
                onSetCustomBeds={handleSetCustomBeds}
                loading={capacityLoading}
              />

              <EmergencyControl
                isActive={isEmergency}
                helpline={hospitalData?.phone}
                emergencyStats={analyticsData?.emergencyStats || {}}
                onToggleEmergency={handleToggleEmergency}
                loading={capacityLoading}
              />
            </div>

            {/* ROW 2: Recharts Occupancy Analytics */}
            <div className="hosp-dashboard-row-full">
              <OccupancyAnalytics analyticsData={analyticsData} />
            </div>

            {/* ROW 3: Today's Operations Timeline + Upcoming Appointments */}
            <div className="hosp-dashboard-row">
              <TodayOperations operations={analyticsData?.todayOperations || []} />
              <UpcomingAppointments onViewDoctors={() => setActiveTab('doctors')} />
            </div>

            {/* ROW 4: Clinical Departments & Services */}
            <div className="hosp-dashboard-row-full">
              <HospitalServices activeServices={hospitalData?.services || []} />
            </div>

            {/* ROW 5: Recent Operations Activity + System Health */}
            <div className="hosp-dashboard-row">
              <RecentActivity />
              <SystemHealth healthData={analyticsData?.systemHealth || {}} />
            </div>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 2: BED & EMERGENCY CAPACITY
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'capacity' && (
          <PageTransition>
            <div className="hosp-dashboard-row" style={{ marginBottom: '24px' }}>
              <BedCapacityPanel
                totalBeds={totalBeds}
                availableBeds={availBeds}
                onAdjustBeds={handleAdjustBeds}
                onSetCustomBeds={handleSetCustomBeds}
                loading={capacityLoading}
              />

              <EmergencyControl
                isActive={isEmergency}
                helpline={hospitalData?.phone}
                emergencyStats={analyticsData?.emergencyStats || {}}
                onToggleEmergency={handleToggleEmergency}
                loading={capacityLoading}
              />
            </div>

            <div className="hosp-dashboard-row-full">
              <OccupancyAnalytics analyticsData={analyticsData} />
            </div>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 3: HOSPITAL PROFILE & GEOLOCATION
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'profile' && (
          <PageTransition>
            <div className="hosp-dashboard-row-full" style={{ marginBottom: '24px' }}>
              <HospitalProfileCard
                hospitalData={hospitalData}
                onEditProfile={handleOpenEdit}
              />
            </div>

            <div className="hosp-dashboard-row-full">
              <HospitalLocationMap
                hospitalData={hospitalData}
                onEditLocation={handleOpenEdit}
              />
            </div>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 4: MEDICAL STAFF & SERVICES
            ══════════════════════════════════════════════════════════ */}
        {activeTab === 'doctors' && (
          <PageTransition>
            <div className="hosp-dashboard-row-full">
              <MedicalStaffAndServicesManager
                hospitalData={hospitalData}
                onUpdateSuccess={(updated) => {
                  setHospitalData(updated);
                  setUser(updated);
                }}
              />
            </div>
          </PageTransition>
        )}

        {/* ══════════════════════════════════════════════════════════
            EDIT HOSPITAL DETAILS MODAL
            ══════════════════════════════════════════════════════════ */}
        {showEditModal && (
          <div className="hosp-modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="hosp-confirm-modal" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
              <div className="hosp-confirm-header" style={{ marginBottom: '16px' }}>
                <div className="hosp-confirm-icon-wrap" style={{ background: '#e0f2fe' }}>
                  <Building2 size={22} color="#0284c7" />
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>Edit Hospital Information</h3>
                  <p style={{ margin: 0 }}>Update facilities, live bed counts, contact and location coordinates.</p>
                </div>
                <button className="hosp-modal-close-btn" onClick={() => setShowEditModal(false)}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '70vh', overflowY: 'auto', paddingRight: '4px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Hospital Name</label>
                    <input
                      type="text"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.hospitalName || ''}
                      onChange={(e) => setEditForm({ ...editForm, hospitalName: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Helpline Phone</label>
                    <input
                      type="text"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Total Beds</label>
                    <input
                      type="number"
                      min="1"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.numberOfBeds || ''}
                      onChange={(e) => setEditForm({ ...editForm, numberOfBeds: parseInt(e.target.value, 10) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Number of Doctors</label>
                    <input
                      type="number"
                      min="1"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.numberOfDoctors || ''}
                      onChange={(e) => setEditForm({ ...editForm, numberOfDoctors: parseInt(e.target.value, 10) || 0 })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>City</label>
                    <input
                      type="text"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.city || ''}
                      onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>State</label>
                    <input
                      type="text"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.state || ''}
                      onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Full Street Address</label>
                  <input
                    type="text"
                    className="schedule-date-input"
                    style={{ width: '100%' }}
                    value={editForm.fullAddress || ''}
                    onChange={(e) => setEditForm({ ...editForm, fullAddress: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>GPS Latitude</label>
                    <input
                      type="number"
                      step="any"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.latitude || ''}
                      onChange={(e) => setEditForm({ ...editForm, latitude: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>GPS Longitude</label>
                    <input
                      type="number"
                      step="any"
                      className="schedule-date-input"
                      style={{ width: '100%' }}
                      value={editForm.longitude || ''}
                      onChange={(e) => setEditForm({ ...editForm, longitude: e.target.value })}
                    />
                  </div>
                </div>

                {/* Interactive Map Location Selector */}
                <div style={{ marginTop: '8px', marginBottom: '8px' }}>
                  <MapAddressPicker
                    initialLat={editForm.latitude}
                    initialLng={editForm.longitude}
                    initialAddress={editForm.fullAddress || editForm.city}
                    onSelectLocation={handleHospitalMapLocationSelect}
                    label="Click or Drag on Map to Pinpoint Hospital Campus"
                    pinColor="#dc2626"
                    pinEmoji="🏥"
                    height="240px"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Specialties (Comma Separated)</label>
                  <input
                    type="text"
                    className="schedule-date-input"
                    style={{ width: '100%' }}
                    placeholder="Cardiology, Neurology, Pediatrics, Orthopedics"
                    value={editForm.specialties || ''}
                    onChange={(e) => setEditForm({ ...editForm, specialties: e.target.value })}
                  />
                </div>

                {/* Upload Image */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Hospital Photo / Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  {imagePreview && (
                    <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px', marginTop: '6px' }} />
                  )}
                </div>

                <div className="hosp-confirm-actions" style={{ marginTop: '14px' }}>
                  <button type="button" className="hosp-btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="hosp-hero-btn primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save & Publish Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default HospitalDashboard;
