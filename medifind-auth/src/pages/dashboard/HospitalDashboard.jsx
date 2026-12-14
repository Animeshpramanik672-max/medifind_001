import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2,
  Phone,
  BedDouble,
  Stethoscope,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  LogOut,
  Moon,
  Sun,
  RefreshCw,
  Settings,
  X,
  Users,
  Radio,
  Download,
  SlidersHorizontal,
  Search,
  Plus,
  Minus,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import * as hospitalAuthService from '../../services/hospitalAuthService';
import { getHospitalActiveEmergencies } from '../../services/emergencyService';

// Hospital Components
import AnimatedCounter from '../../components/hospital/AnimatedCounter';
import PageTransition from '../../components/hospital/PageTransition';
import BedCapacityPanel from '../../components/hospital/BedCapacityPanel';
import EmergencyControl from '../../components/hospital/EmergencyControl';
import OccupancyAnalytics from '../../components/hospital/OccupancyAnalytics';
import MedicalStaffAndServicesManager from '../../components/hospital/MedicalStaffAndServicesManager';
import HospitalProfileCard from '../../components/hospital/HospitalProfileCard';
import HospitalLocationMap from '../../components/hospital/HospitalLocationMap';
import SmartAlerts from '../../components/hospital/SmartAlerts';
import NotificationPanel from '../../components/hospital/NotificationPanel';
import MapAddressPicker from '../../components/common/MapAddressPicker';
import { PerformanceBarCard, CapacityGaugeCard } from '../../components/hospital/HospitalOverviewCharts';
import { useLanguage } from '../../context/LanguageContext';

import './hospitalDashboard.css';

const HospitalDashboard = () => {
  const { user, logout, setUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  // Default to the crisp light SaaS structure; preserve explicit dark mode choice
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('medifind_hosp_theme') === 'dark';
  });
  const [activeTab, setActiveTab] = useState('overview'); // overview | capacity | profile | doctors
  const [overviewPeriod, setOverviewPeriod] = useState('month'); // month | week
  const [showQuickFilters, setShowQuickFilters] = useState(false);
  const [opsSearch, setOpsSearch] = useState('');
  const [opsSort, setOpsSort] = useState('recent'); // recent | count | type

  const [loading, setLoading] = useState(false);
  const [capacityLoading, setCapacityLoading] = useState(false);
  const [hospitalData, setHospitalData] = useState(user || null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [activeEmergencies, setActiveEmergencies] = useState([]);

  // Edit Profile Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const handleToggleTheme = () => {
    const nextTheme = !darkMode;
    setDarkMode(nextTheme);
    localStorage.setItem('medifind_hosp_theme', nextTheme ? 'dark' : 'light');
  };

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

  const handleToggleEmergency = async () => {
    if (!hospitalData) return;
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
    } catch {
      toast.error('Failed to update emergency service status.');
    } finally {
      setCapacityLoading(false);
    }
  };

  const handleAdjustBeds = async (delta) => {
    if (!hospitalData) return;
    const currentAvail = hospitalData.availableBeds ?? hospitalData.numberOfBeds ?? 0;
    const total = hospitalData.numberOfBeds ?? 0;
    const nextAvail = Math.max(0, Math.min(total, currentAvail + delta));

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
    } catch {
      toast.error('Failed to update bed count.');
    } finally {
      setCapacityLoading(false);
    }
  };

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
    } catch {
      toast.error('Failed to update custom bed count.');
    } finally {
      setCapacityLoading(false);
    }
  };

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
  const vacancyRate = totalBeds > 0 ? Math.max(0, 100 - occupancyRate) : 100;
  const icuBeds = analyticsData?.bedStats?.icuBeds ?? Math.max(0, Math.round(totalBeds * 0.15));
  const icuAvailable = analyticsData?.bedStats?.icuAvailable ?? Math.max(0, Math.round(availBeds * 0.15));
  const isEmergency = Boolean(hospitalData?.emergencyService || hospitalData?.emergencyAvailable);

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

  // Unified Operations & Dispatches Table Rows (Real telemetry + live emergencies)
  const operationRows = useMemo(() => {
    const rows = [];

    activeEmergencies.forEach((emg, idx) => {
      rows.push({
        id: emg._id || `EMG-${idx + 1}`,
        code: emg.emergencyId || `#EMG-${String(idx + 1).padStart(3, '0')}`,
        title: `Emergency Dispatch · ${emg.patientName || 'Patient'}`,
        time: emg.createdAt ? new Date(emg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live',
        department: emg.ambulance?.vehicleNumber ? `Unit ${emg.ambulance.vehicleNumber}` : 'Emergency Trauma',
        category: 'Emergency SOS',
        status: 'Urgent Live',
        statusTone: 'red',
        metric: `${emg.distanceKm ?? '--'} km`,
        countNum: 1000,
        phone: emg.patientPhone || '',
        actionType: 'call',
      });
    });

    (analyticsData?.todayOperations || []).forEach((op, idx) => {
      const catMap = {
        opd: 'OPD Check-in',
        admission: 'Inpatient Ward',
        emergency: 'Trauma Unit',
        discharge: 'Bed Turnover',
      };
      const toneMap = {
        opd: 'blue',
        admission: 'green',
        emergency: 'red',
        discharge: 'amber',
      };
      rows.push({
        id: `op-${idx}`,
        code: `#OPS-${String(101 + idx)}`,
        title: op.title,
        time: op.time || 'Today',
        department: hospitalData?.hospitalType || 'Hospital Ward',
        category: catMap[op.type] || 'Operations',
        status: op.type === 'emergency' ? 'Active' : 'Completed',
        statusTone: toneMap[op.type] || 'blue',
        metric: `${op.count ?? 0} cases`,
        countNum: Number(op.count || 0),
        actionType: 'capacity',
      });
    });

    // Live facility readiness snapshot row
    rows.push({
      id: 'ward-capacity-snapshot',
      code: '#CAP-LIVE',
      title: 'Live Inpatient Bed Allocation Sync',
      time: 'Real-Time',
      department: `${hospitalData?.address?.city || 'Main'} Campus`,
      category: 'Bed Capacity',
      status: availBeds > 0 ? 'Beds Open' : 'Full',
      statusTone: availBeds > 0 ? 'green' : 'red',
      metric: `${availBeds} / ${totalBeds} free`,
      countNum: availBeds,
      actionType: 'capacity',
    });

    const q = opsSearch.trim().toLowerCase();
    const filtered = q
      ? rows.filter((r) =>
          [r.title, r.code, r.department, r.category, r.status]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q))
        )
      : rows;

    if (opsSort === 'count') {
      return [...filtered].sort((a, b) => b.countNum - a.countNum);
    }
    if (opsSort === 'type') {
      return [...filtered].sort((a, b) => a.category.localeCompare(b.category));
    }
    return filtered;
  }, [activeEmergencies, analyticsData, hospitalData, availBeds, totalBeds, opsSearch, opsSort]);

  // Export CSV Telemetry
  const handleExportReport = () => {
    const csvRows = [
      ['Metric / Operation', 'Code', 'Time', 'Category', 'Status', 'Value'],
      ['Total Ward Beds', 'KPI-1', 'Live', 'Capacity', 'Registered', totalBeds],
      ['Available Beds', 'KPI-2', 'Live', 'Capacity', `${vacancyRate}% Vacant`, availBeds],
      ['Occupied Beds', 'KPI-3', 'Live', 'Capacity', `${occupancyRate}% Load`, occupiedBeds],
      ['Medical Staff', 'KPI-4', 'Live', 'Staffing', 'Consultants', hospitalData?.numberOfDoctors || 0],
      ['24/7 Emergency', 'KPI-5', 'Live', 'Trauma', isEmergency ? 'ACTIVE' : 'STANDBY', hospitalData?.phone || 'N/A'],
      ...operationRows.map((r) => [r.title, r.code, r.time, r.category, r.status, r.metric]),
    ];

    const csv = csvRows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(hospitalData?.hospitalName || 'medifind-hospital').toLowerCase().replace(/\s+/g, '-')}-overview.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Hospital telemetry CSV exported.', 'Export Complete');
  };

  const hospitalInitials = (hospitalData?.hospitalName || 'MF')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className={`hosp-app hosp-saas-app ${darkMode ? 'hosp-saas-dark' : 'hosp-light-mode hosp-saas-light'}`}>
      <div className="hosp-saas-shell">
        {/* ── BOLTSHIFT-STYLE TOP NAVIGATION BAR ── */}
        <header className="hosp-saas-topbar">
          {/* Brand Left */}
          <div className="hosp-saas-brand" onClick={() => setActiveTab('overview')} style={{ cursor: 'pointer' }}>
            <div className="hosp-saas-logo-badge">
              <Building2 size={20} />
            </div>
            <div className="hosp-saas-brand-text">
              <span className="hosp-saas-brand-name">MediFind</span>
              <span className="hosp-saas-brand-sub">Hospital Console</span>
            </div>
          </div>

          {/* Center Pill Tab Bar */}
          <nav className="hosp-saas-pillnav" aria-label="Hospital Sections">
            <button
              type="button"
              className={`hosp-saas-pill ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className={`hosp-saas-pill ${activeTab === 'capacity' ? 'active' : ''}`}
              onClick={() => setActiveTab('capacity')}
            >
              {t('hosp.tab.capacity') || 'Beds & SOS'}
            </button>
            <button
              type="button"
              className={`hosp-saas-pill ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              {t('hosp.tab.profile') || 'Facility Profile'}
            </button>
            <button
              type="button"
              className={`hosp-saas-pill ${activeTab === 'doctors' ? 'active' : ''}`}
              onClick={() => setActiveTab('doctors')}
            >
              {t('hosp.tab.staffServices') || 'Staff & Services'}
            </button>
          </nav>

          {/* Right Utilities + Profile */}
          <div className="hosp-saas-right">
            {isApproved && (
              <span className="hosp-saas-status-pill approved" title="Verified by MediFind Admin">
                <CheckCircle2 size={13} /> Verified
              </span>
            )}
            {isPending && (
              <span className="hosp-saas-status-pill pending" title="Under Admin Review">
                <Clock size={13} /> Review
              </span>
            )}
            {isRejected && (
              <span className="hosp-saas-status-pill rejected" title="Needs Attention">
                <AlertTriangle size={13} /> Rejected
              </span>
            )}

            <NotificationPanel
              notifications={notifications}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />

            <button
              type="button"
              className="hosp-top-icon-btn"
              onClick={handleOpenEdit}
              title="Edit Hospital Settings"
              aria-label="Edit Hospital Settings"
            >
              <Settings size={17} />
            </button>

            <button
              type="button"
              className="hosp-top-icon-btn"
              onClick={() => {
                fetchHospitalProfile();
                fetchAnalytics();
                fetchEmergencies();
                toast.info('Telemetry data refreshed from server.', 'Refreshed');
              }}
              title="Refresh Real-Time Data"
              aria-label="Refresh Real-Time Data"
            >
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              type="button"
              className="hosp-top-icon-btn"
              onClick={handleToggleTheme}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Color Theme"
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="hosp-saas-userchip">
              {hospitalData?.logo || hospitalData?.image ? (
                <img
                  src={hospitalData.logo || hospitalData.image}
                  alt={hospitalData.hospitalName}
                  className="hosp-saas-avatar"
                />
              ) : (
                <div className="hosp-saas-avatar-fallback">{hospitalInitials}</div>
              )}
              <div className="hosp-saas-usermeta">
                <span className="hosp-saas-username">{hospitalData?.hospitalName || 'Hospital Facility'}</span>
                <span className="hosp-saas-useremail">{hospitalData?.email || hospitalData?.registrationNumber || 'hospital@medifind'}</span>
              </div>
              <button
                type="button"
                className="hosp-saas-logout-btn"
                onClick={logout}
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </header>

        {/* ── MAIN WORKSPACE ── */}
        <main className="hosp-saas-main">
          {/* Active Emergency Ambulance Dispatches Alert */}
          {activeEmergencies.length > 0 && (
            <div className="hosp-saas-emergency-banner">
              <div className="hosp-saas-emergency-left">
                <div className="hosp-saas-emergency-icon">
                  <Radio size={20} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong>INCOMING EMERGENCY DISPATCH ({activeEmergencies.length})</strong>
                    <span className="live-tag">LIVE</span>
                  </div>
                  <p style={{ margin: '3px 0 0', fontSize: '0.82rem', opacity: 0.95 }}>
                    Patient: <strong>{activeEmergencies[0].patientName}</strong> · Phone: <strong>{activeEmergencies[0].patientPhone}</strong> · Distance: <strong>{activeEmergencies[0].distanceKm} km</strong> · Unit: <strong>{activeEmergencies[0].ambulance?.vehicleNumber || 'Dispatching'}</strong>
                  </p>
                </div>
              </div>

              <a href={`tel:${activeEmergencies[0].patientPhone}`} className="hosp-saas-call-btn">
                <Phone size={14} /> Call Patient
              </a>
            </div>
          )}

          {/* Verification Alert Notice if pending or rejected */}
          {!isApproved && (
            <div className="hosp-saas-verify-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Clock size={20} color="#D97706" />
                <div>
                  <strong style={{ color: '#92400E', fontSize: '0.92rem' }}>
                    {isRejected ? 'Hospital Application Needs Attention' : 'Hospital Account Under Administrator Verification'}
                  </strong>
                  <p style={{ margin: 0, color: '#B45309', fontSize: '0.8rem' }}>
                    {isRejected
                      ? 'Your credentials require review. Please update your registration or contact support.'
                      : 'Our medical compliance team is reviewing your registration and accreditation documents.'}
                  </p>
                </div>
              </div>
              <button type="button" onClick={handleOpenEdit} className="hosp-saas-review-btn">
                Review Info →
              </button>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 1: OVERVIEW (BOLTSHIFT SAAS STRUCTURE)
              ══════════════════════════════════════════════════════════ */}
          {activeTab === 'overview' && (
            <PageTransition>
              {/* Page Title & Action Toolbar */}
              <div className="hosp-saas-pagehead">
                <div>
                  <h1 className="hosp-saas-title">Hospital Overview</h1>
                  <p className="hosp-saas-subtitle">
                    Your current ward capacity, emergency readiness, and clinical activity
                  </p>
                </div>

                <div className="hosp-saas-toolbar">
                  <select
                    className="hosp-saas-pill-select"
                    value={overviewPeriod}
                    onChange={(e) => setOverviewPeriod(e.target.value)}
                    aria-label="Overview Timeframe"
                  >
                    <option value="month">This Month</option>
                    <option value="week">This Week</option>
                  </select>

                  <button type="button" className="hosp-saas-outline-pill" onClick={handleExportReport}>
                    <Download size={15} /> Export
                  </button>

                  <button
                    type="button"
                    className={`hosp-saas-primary-pill ${showQuickFilters ? 'is-open' : ''}`}
                    onClick={() => setShowQuickFilters((v) => !v)}
                  >
                    <SlidersHorizontal size={15} /> {showQuickFilters ? 'Hide Controls' : 'Quick Adjust'}
                  </button>
                </div>
              </div>

              {/* Quick Inline Bed & Emergency Controls Drawer (Toggled by Quick Adjust) */}
              {showQuickFilters && (
                <div className="hosp-saas-quickbar">
                  <div className="hosp-saas-quick-group">
                    <span className="quick-lbl">Live Bed Adjustment:</span>
                    <button type="button" className="quick-chip" disabled={capacityLoading} onClick={() => handleAdjustBeds(-1)}>
                      <Minus size={13} /> Occupy 1 Bed
                    </button>
                    <button type="button" className="quick-chip" disabled={capacityLoading} onClick={() => handleAdjustBeds(1)}>
                      <Plus size={13} /> Free 1 Bed
                    </button>
                    <button type="button" className="quick-chip" disabled={capacityLoading} onClick={() => handleAdjustBeds(5)}>
                      <Plus size={13} /> Free 5 Beds
                    </button>
                  </div>
                  <div className="hosp-saas-quick-group">
                    <button
                      type="button"
                      className={`quick-chip ${isEmergency ? 'danger' : 'success'}`}
                      disabled={capacityLoading}
                      onClick={handleToggleEmergency}
                    >
                      <Radio size={13} /> {isEmergency ? 'Set Emergency Standby' : 'Activate 24/7 Emergency'}
                    </button>
                    <button type="button" className="quick-chip" onClick={() => setActiveTab('capacity')}>
                      Full Capacity Console →
                    </button>
                  </div>
                </div>
              )}

              {/* 4-Card KPI Summary Row */}
              <div className="hosp-saas-kpi-grid">
                {/* Card 1: Highlighted Blue Gradient Hero KPI */}
                <div className="hosp-saas-kpi-card is-primary" onClick={() => setActiveTab('capacity')}>
                  <div className="kpi-top">
                    <span className="kpi-label">Total Ward Beds</span>
                    <div className="kpi-circle-icon white">
                      <BedDouble size={18} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">
                      <AnimatedCounter value={totalBeds} />
                    </span>
                    <span className="kpi-delta light">
                      <ArrowUpRight size={12} /> Registered
                    </span>
                  </div>
                  <div className="kpi-foot">{hospitalData?.hospitalType || 'General Hospital'} · Live Capacity</div>
                </div>

                {/* Card 2: Available Beds */}
                <div className="hosp-saas-kpi-card" onClick={() => setActiveTab('capacity')}>
                  <div className="kpi-top">
                    <span className="kpi-label">Available Beds</span>
                    <div className="kpi-circle-icon dark">
                      <CheckCircle2 size={18} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">
                      <AnimatedCounter value={availBeds} />
                    </span>
                    <span className="kpi-delta blue">
                      <ArrowUpRight size={12} /> {vacancyRate}% free
                    </span>
                  </div>
                  <div className="kpi-foot">Occupied right now: {occupiedBeds} beds</div>
                </div>

                {/* Card 3: Occupied Beds */}
                <div className="hosp-saas-kpi-card" onClick={() => setActiveTab('capacity')}>
                  <div className="kpi-top">
                    <span className="kpi-label">Occupied Beds</span>
                    <div className="kpi-circle-icon blue">
                      <Activity size={18} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">
                      <AnimatedCounter value={occupiedBeds} />
                    </span>
                    <span className={`kpi-delta ${occupancyRate >= 85 ? 'rose' : 'amber'}`}>
                      {occupancyRate >= 85 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />} {occupancyRate}% load
                    </span>
                  </div>
                  <div className="kpi-foot">ICU Beds Ready: {icuAvailable} of {icuBeds}</div>
                </div>

                {/* Card 4: Medical Staff & Emergency */}
                <div className="hosp-saas-kpi-card" onClick={() => setActiveTab('doctors')}>
                  <div className="kpi-top">
                    <span className="kpi-label">Medical Staff</span>
                    <div className="kpi-circle-icon blue">
                      <Stethoscope size={18} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">
                      <AnimatedCounter value={hospitalData?.numberOfDoctors || 0} />
                    </span>
                    <span className={`kpi-delta ${isEmergency ? 'green' : 'slate'}`}>
                      {isEmergency ? '24/7 Active' : 'Standby'}
                    </span>
                  </div>
                  <div className="kpi-foot">Specialists & Consultants on roster</div>
                </div>
              </div>

              {/* 2-Column Middle Charts Row: Performance Overview + Capacity Gauge */}
              <div className="hosp-saas-analytics-grid">
                <PerformanceBarCard
                  analyticsData={analyticsData}
                  period={overviewPeriod}
                  onChangePeriod={setOverviewPeriod}
                />

                <CapacityGaugeCard
                  occupancyRate={occupancyRate}
                  icuAvailable={icuAvailable}
                  icuBeds={icuBeds}
                  isEmergency={isEmergency}
                  onToggleEmergency={handleToggleEmergency}
                  onManageCapacity={() => setActiveTab('capacity')}
                  loading={capacityLoading}
                />
              </div>

              {/* Smart Alerts (Shown only when actionable warnings exist) */}
              <div style={{ marginTop: '18px' }}>
                <SmartAlerts
                  totalBeds={totalBeds}
                  availableBeds={availBeds}
                  isEmergency={isEmergency}
                  onUpdateBeds={() => setActiveTab('capacity')}
                  onActivateEmergency={handleToggleEmergency}
                />
              </div>

              {/* Bottom Table Card: Recent Hospital Operations & Dispatches */}
              <div className="hosp-saas-card hosp-saas-table-card" style={{ marginTop: '18px' }}>
                <div className="hosp-saas-table-head">
                  <div>
                    <h3 className="hosp-saas-card-title">Recent Operations & Dispatches</h3>
                  </div>

                  <div className="hosp-saas-table-controls">
                    <div className="hosp-saas-searchbox">
                      <Search size={14} />
                      <input
                        type="text"
                        placeholder="Search operations..."
                        value={opsSearch}
                        onChange={(e) => setOpsSearch(e.target.value)}
                      />
                    </div>

                    <select
                      className="hosp-saas-pill-select"
                      value={opsSort}
                      onChange={(e) => setOpsSort(e.target.value)}
                      aria-label="Sort operations"
                    >
                      <option value="recent">Sort by: Recent</option>
                      <option value="count">Sort by: Highest Count</option>
                      <option value="type">Sort by: Category</option>
                    </select>
                  </div>
                </div>

                <div className="hosp-saas-table-wrap">
                  <table className="hosp-saas-table">
                    <thead>
                      <tr>
                        <th>Operation Info</th>
                        <th>Record ID</th>
                        <th>Time</th>
                        <th>Department / Unit</th>
                        <th>Category</th>
                        <th>Status</th>
                        <th>Volume / Metric</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {operationRows.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                            No matching hospital operations found.
                          </td>
                        </tr>
                      ) : (
                        operationRows.map((row) => (
                          <tr key={row.id}>
                            <td className="td-strong">{row.title}</td>
                            <td className="td-muted">{row.code}</td>
                            <td className="td-muted">{row.time}</td>
                            <td>{row.department}</td>
                            <td>{row.category}</td>
                            <td>
                              <span className={`hosp-saas-table-badge ${row.statusTone}`}>
                                {row.status}
                              </span>
                            </td>
                            <td className="td-strong">{row.metric}</td>
                            <td>
                              {row.actionType === 'call' && row.phone ? (
                                <a href={`tel:${row.phone}`} className="hosp-saas-table-action urgent">
                                  Call
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  className="hosp-saas-table-action"
                                  onClick={() => setActiveTab('capacity')}
                                >
                                  Manage
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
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
                  <div className="hosp-confirm-icon-wrap" style={{ background: '#D2E3FC' }}>
                    <Building2 size={22} color="#2563EB" />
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

                  <div style={{ marginTop: '8px', marginBottom: '8px' }}>
                    <MapAddressPicker
                      initialLat={editForm.latitude}
                      initialLng={editForm.longitude}
                      initialAddress={editForm.fullAddress || editForm.city}
                      onSelectLocation={handleHospitalMapLocationSelect}
                      label="Click or Drag on Map to Pinpoint Hospital Campus"
                      pinColor="#EA4335"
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

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px' }}>Hospital Photo / Image</label>
                    <input type="file" accept="image/*" onChange={handleImageChange} />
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
    </div>
  );
};

export default HospitalDashboard;
