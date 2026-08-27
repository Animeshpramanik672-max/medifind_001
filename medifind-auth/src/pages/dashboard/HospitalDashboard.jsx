import React, { useState, useEffect, useCallback } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import * as hospitalAuthService from '../../services/hospitalAuthService';
import Button from '../../components/common/Button';
import './hospitalDashboard.css';

const HospitalDashboard = () => {
  const { user, logout, setUser } = useAuth();
  const { toast } = useToast();

  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview | capacity | profile | doctors
  const [loading, setLoading] = useState(false);
  const [hospitalData, setHospitalData] = useState(user || null);

  // Edit Profile Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    fetchHospitalProfile();
  }, [fetchHospitalProfile]);

  const isApproved = hospitalData?.isApproved === true || hospitalData?.verificationStatus === 'approved';
  const isPending = hospitalData?.verificationStatus === 'pending';
  const isRejected = hospitalData?.verificationStatus === 'rejected';

  // Toggle Emergency Status
  const handleToggleEmergency = async () => {
    const nextStatus = !hospitalData.emergencyService;
    try {
      const res = await hospitalAuthService.updateHospitalProfile({
        emergencyService: nextStatus,
      });
      if (res.success) {
        setHospitalData(res.user || res.hospital);
        toast.success(
          `24/7 Emergency Service is now ${nextStatus ? 'ACTIVE' : 'STANDBY'}.`,
          'Status Updated'
        );
      }
    } catch (err) {
      toast.error('Failed to update emergency service status.');
    }
  };

  // Adjust Available Beds
  const handleAdjustBeds = async (delta) => {
    const currentAvail = hospitalData.availableBeds ?? hospitalData.numberOfBeds ?? 0;
    const totalBeds = hospitalData.numberOfBeds ?? 0;
    const nextAvail = Math.max(0, Math.min(totalBeds, currentAvail + delta));

    try {
      const res = await hospitalAuthService.updateHospitalProfile({
        availableBeds: nextAvail,
      });
      if (res.success) {
        setHospitalData(res.user || res.hospital);
        toast.success(`Available beds updated to ${nextAvail}.`);
      }
    } catch (err) {
      toast.error('Failed to update bed count.');
    }
  };

  // Edit Profile Handlers
  const handleOpenEdit = () => {
    setEditForm({
      hospitalName: hospitalData?.hospitalName || '',
      phone: hospitalData?.phone || '',
      hospitalType: hospitalData?.hospitalType || 'General Hospital',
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
    setShowEditModal(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await hospitalAuthService.updateHospitalProfile(editForm);
      if (res.success) {
        setHospitalData(res.user || res.hospital);
        toast.success('Hospital profile updated successfully!', 'Saved');
        setShowEditModal(false);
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

  return (
    <div className={`hosp-app ${darkMode ? '' : 'hosp-light-mode'}`}>
      {/* ── TOP HEADER ── */}
      <header className="hosp-header">
        <div className="hosp-brand">
          <div className="hosp-brand-icon">
            <Building2 size={22} />
          </div>
          <div>
            <h1 className="hosp-brand-title">{hospitalData?.hospitalName || 'Hospital Dashboard'}</h1>
            <p className="hosp-brand-subtitle">
              {hospitalData?.hospitalType || 'Medical Facility'} • Reg: {hospitalData?.registrationNumber || 'Pending'}
            </p>
          </div>
        </div>

        <div className="hosp-header-actions">
          {/* Status Badge */}
          {isApproved && (
            <span className="hosp-badge hosp-badge-approved">
              <CheckCircle2 size={13} /> Verified & Active
            </span>
          )}
          {isPending && (
            <span className="hosp-badge hosp-badge-pending">
              <Clock size={13} /> Under Admin Review
            </span>
          )}
          {isRejected && (
            <span className="hosp-badge hosp-badge-rejected">
              <AlertTriangle size={13} /> Application Rejected
            </span>
          )}

          {/* Refresh */}
          <button
            className="hosp-icon-btn"
            onClick={fetchHospitalProfile}
            title="Refresh Data"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Theme Toggle */}
          <button
            className="hosp-icon-btn"
            onClick={() => setDarkMode(!darkMode)}
            title="Toggle Theme"
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* Logout */}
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

      {/* ── NAV TABS ── */}
      <nav className="hosp-nav">
        <button
          className={`hosp-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <Activity size={16} /> Overview & Metrics
        </button>
        <button
          className={`hosp-nav-item ${activeTab === 'capacity' ? 'active' : ''}`}
          onClick={() => setActiveTab('capacity')}
        >
          <BedDouble size={16} /> Bed & Emergency Capacity
        </button>
        <button
          className={`hosp-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <Building2 size={16} /> Hospital Profile & Geolocation
        </button>
        <button
          className={`hosp-nav-item ${activeTab === 'doctors' ? 'active' : ''}`}
          onClick={() => setActiveTab('doctors')}
        >
          <Stethoscope size={16} /> Medical Staff & Services
        </button>
      </nav>

      {/* ── MAIN WORKSPACE ── */}
      <main className="hosp-container">
        {/* ── UNDER VERIFICATION NOTICE ── */}
        {!isApproved && (
          <div className="hosp-pending-banner">
            <div className="hosp-pending-head">
              <div className="hosp-pending-icon">
                <Clock size={24} />
              </div>
              <div>
                <h2 className="hosp-pending-title">
                  {isRejected
                    ? 'Hospital Application Needs Attention'
                    : 'Your hospital account is currently under admin verification.'}
                </h2>
                <div style={{ fontSize: '0.8125rem', color: '#94A3B8' }}>
                  Submitted on {new Date(hospitalData?.createdAt || Date.now()).toLocaleDateString()}
                </div>
              </div>
            </div>

            <p className="hosp-pending-desc">
              {isRejected
                ? 'Your hospital credentials were not approved during administrative compliance check. Please review your registration details or contact MediFind administrator support for re-evaluation.'
                : 'Thank you for registering with MediFind. Our medical compliance and verification team is reviewing your medical registration number, hospital license, and credentials. Once approved by the administrator, your hospital will be fully active on patient discovery maps and live bed search.'}
            </p>

            <div className="hosp-steps-grid">
              <div className="hosp-step-card">
                <div className="hosp-step-check">
                  <CheckCircle2 size={16} />
                </div>
                <div className="hosp-step-info">
                  <h4>1. Hospital Registration</h4>
                  <p>Completed successfully</p>
                </div>
              </div>

              <div className="hosp-step-card">
                <div className="hosp-step-check">
                  <CheckCircle2 size={16} />
                </div>
                <div className="hosp-step-info">
                  <h4>2. Email OTP Verified</h4>
                  <p>{hospitalData?.email}</p>
                </div>
              </div>

              <div className="hosp-step-card">
                <div className={isApproved ? 'hosp-step-check' : 'hosp-step-wait'}>
                  {isApproved ? <CheckCircle2 size={16} /> : <Clock size={16} />}
                </div>
                <div className="hosp-step-info">
                  <h4>3. License Verification</h4>
                  <p>{isApproved ? 'Approved by Admin' : 'In Review by Admin Team'}</p>
                </div>
              </div>

              <div className="hosp-step-card">
                <div className={isApproved ? 'hosp-step-check' : 'hosp-step-wait'}>
                  <Globe size={16} />
                </div>
                <div className="hosp-step-info">
                  <h4>4. Patient Discovery</h4>
                  <p>{isApproved ? 'Live on MediFind' : 'Pending Activation'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── KPI METRICS CARDS ── */}
        <div className="hosp-kpi-grid">
          <div className="hosp-kpi-card">
            <div>
              <div className="hosp-kpi-label">Total Beds</div>
              <h3 className="hosp-kpi-val">{totalBeds}</h3>
              <div className="hosp-kpi-sub">Hospital registered capacity</div>
            </div>
            <div className="hosp-kpi-icon kpi-blue">
              <BedDouble size={26} />
            </div>
          </div>

          <div className="hosp-kpi-card">
            <div>
              <div className="hosp-kpi-label">Available Beds</div>
              <h3 className="hosp-kpi-val">{availBeds}</h3>
              <div className="hosp-kpi-sub">{occupancyRate}% occupancy rate</div>
            </div>
            <div className="hosp-kpi-icon kpi-emerald">
              <Activity size={26} />
            </div>
          </div>

          <div className="hosp-kpi-card">
            <div>
              <div className="hosp-kpi-label">Medical Staff</div>
              <h3 className="hosp-kpi-val">{hospitalData?.numberOfDoctors || 0}</h3>
              <div className="hosp-kpi-sub">Specialists & doctors</div>
            </div>
            <div className="hosp-kpi-icon kpi-purple">
              <Stethoscope size={26} />
            </div>
          </div>

          <div className="hosp-kpi-card">
            <div>
              <div className="hosp-kpi-label">Emergency 24/7</div>
              <h3 className="hosp-kpi-val" style={{ color: hospitalData?.emergencyService ? '#EF4444' : '#94A3B8' }}>
                {hospitalData?.emergencyService ? 'ACTIVE' : 'STANDBY'}
              </h3>
              <div className="hosp-kpi-sub">
                {hospitalData?.emergencyService ? 'Broadcasted on emergency maps' : 'Emergency search disabled'}
              </div>
            </div>
            <div className="hosp-kpi-icon kpi-rose">
              <AlertTriangle size={26} />
            </div>
          </div>
        </div>

        {/* ── TAB CONTENT: OVERVIEW ── */}
        {activeTab === 'overview' && (
          <>
            {/* Live Bed & Emergency Quick Manager */}
            <div className="hosp-panel">
              <div className="hosp-panel-head">
                <h3 className="hosp-panel-title">Live Capacity & Emergency Controls</h3>
                <span className="hosp-badge hosp-badge-approved">Instant Sync</span>
              </div>

              <div className="hosp-bed-bar-wrap">
                <div className="hosp-bed-bar-labels">
                  <span>Occupied Beds ({occupiedBeds})</span>
                  <span>Available Beds ({availBeds} / {totalBeds})</span>
                </div>
                <div className="hosp-bed-bar">
                  <div className="hosp-bed-fill-occupied" style={{ width: `${occupancyRate}%` }} />
                  <div className="hosp-bed-fill-avail" style={{ width: `${100 - occupancyRate}%` }} />
                </div>
              </div>

              <div className="hosp-quick-actions">
                <button
                  type="button"
                  className="hosp-btn-pill"
                  onClick={() => handleAdjustBeds(1)}
                  disabled={availBeds >= totalBeds}
                >
                  <Plus size={14} /> Add 1 Available Bed
                </button>
                <button
                  type="button"
                  className="hosp-btn-pill"
                  onClick={() => handleAdjustBeds(-1)}
                  disabled={availBeds <= 0}
                >
                  <Minus size={14} /> Deduct 1 Bed (Admitted)
                </button>
                <button
                  type="button"
                  className="hosp-btn-pill"
                  onClick={() => handleAdjustBeds(5)}
                  disabled={availBeds + 5 > totalBeds}
                >
                  <Plus size={14} /> +5 Beds
                </button>
                <button
                  type="button"
                  className="hosp-btn-pill"
                  onClick={handleToggleEmergency}
                  style={{
                    background: hospitalData?.emergencyService ? 'rgba(239, 68, 68, 0.2)' : undefined,
                    borderColor: hospitalData?.emergencyService ? '#EF4444' : undefined,
                    color: hospitalData?.emergencyService ? '#EF4444' : undefined,
                  }}
                >
                  <AlertTriangle size={14} />
                  {hospitalData?.emergencyService ? 'Deactivate Emergency 24/7' : 'Activate 24/7 Emergency Service'}
                </button>
              </div>
            </div>

            {/* Hospital Summary Profile */}
            <div className="hosp-panel">
              <div className="hosp-panel-head">
                <h3 className="hosp-panel-title">Hospital Facility Information</h3>
                <button type="button" className="hosp-btn-pill" onClick={handleOpenEdit}>
                  <Edit3 size={14} /> Edit Hospital Details
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
                <div>
                  <div style={{ color: '#94A3B8', fontSize: '0.75rem', fontWeight: 600 }}>OFFICIAL EMAIL</div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginTop: '4px' }}>
                    {hospitalData?.email}
                  </div>
                </div>

                <div>
                  <div style={{ color: '#94A3B8', fontSize: '0.75rem', fontWeight: 600 }}>HELPLINE / PHONE</div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginTop: '4px' }}>
                    {hospitalData?.phone}
                  </div>
                </div>

                <div>
                  <div style={{ color: '#94A3B8', fontSize: '0.75rem', fontWeight: 600 }}>REGISTRATION NUMBER</div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginTop: '4px' }}>
                    <code>{hospitalData?.registrationNumber}</code>
                  </div>
                </div>

                <div>
                  <div style={{ color: '#94A3B8', fontSize: '0.75rem', fontWeight: 600 }}>GOVERNMENT / NABH ID</div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginTop: '4px' }}>
                    {hospitalData?.governmentRegistrationId || 'Not specified'}
                  </div>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <div style={{ color: '#94A3B8', fontSize: '0.75rem', fontWeight: 600 }}>ADDRESS & LOCATION</div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={16} color="#0284C7" />
                    {hospitalData?.address?.fullAddress || 'Address not provided'}, {hospitalData?.address?.city || ''}, {hospitalData?.address?.state || ''} - {hospitalData?.address?.pinCode || ''}
                  </div>
                  {hospitalData?.location?.coordinates && (
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '4px', marginLeft: '22px' }}>
                      Coordinates: [Lng: {hospitalData.location.coordinates[0]}, Lat: {hospitalData.location.coordinates[1]}]
                    </div>
                  )}
                </div>

                {hospitalData?.verificationDocument && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ color: '#94A3B8', fontSize: '0.75rem', fontWeight: 600 }}>VERIFICATION DOCUMENT</div>
                    <div style={{ marginTop: '6px' }}>
                      <a
                        href={hospitalData.verificationDocument}
                        target="_blank"
                        rel="noreferrer"
                        className="hosp-btn-pill"
                        style={{ display: 'inline-flex' }}
                      >
                        <FileText size={14} color="#0284C7" /> View Uploaded License Document <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* ── TAB CONTENT: CAPACITY ── */}
        {activeTab === 'capacity' && (
          <div className="hosp-panel">
            <div className="hosp-panel-head">
              <h3 className="hosp-panel-title">Bed Capacity & Emergency Allocation</h3>
              <button type="button" className="hosp-btn-pill" onClick={handleOpenEdit}>
                <Edit3 size={14} /> Update Total Bed Count
              </button>
            </div>

            <p style={{ color: '#94A3B8', fontSize: '0.875rem', marginBottom: '24px' }}>
              Real-time bed availability ensures ambulances and incoming patients are routed accurately during critical emergencies.
            </p>

            <div className="hosp-kpi-grid">
              <div className="hosp-kpi-card">
                <div>
                  <div className="hosp-kpi-label">Total Beds Registered</div>
                  <h3 className="hosp-kpi-val">{totalBeds}</h3>
                </div>
                <div className="hosp-kpi-icon kpi-blue">
                  <BedDouble size={24} />
                </div>
              </div>

              <div className="hosp-kpi-card">
                <div>
                  <div className="hosp-kpi-label">Currently Available</div>
                  <h3 className="hosp-kpi-val" style={{ color: '#10B981' }}>{availBeds}</h3>
                </div>
                <div className="hosp-kpi-icon kpi-emerald">
                  <Activity size={24} />
                </div>
              </div>

              <div className="hosp-kpi-card">
                <div>
                  <div className="hosp-kpi-label">Currently Occupied</div>
                  <h3 className="hosp-kpi-val" style={{ color: '#EF4444' }}>{occupiedBeds}</h3>
                </div>
                <div className="hosp-kpi-icon kpi-rose">
                  <AlertTriangle size={24} />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <Button variant="primary" onClick={() => handleAdjustBeds(1)}>
                <Plus size={16} /> Quick Admit (Release 1 Bed)
              </Button>
              <Button variant="outline" onClick={() => handleAdjustBeds(-1)}>
                <Minus size={16} /> Quick Discharge (Free 1 Bed)
              </Button>
            </div>
          </div>
        )}

        {/* ── TAB CONTENT: PROFILE ── */}
        {activeTab === 'profile' && (
          <div className="hosp-panel">
            <div className="hosp-panel-head">
              <h3 className="hosp-panel-title">Hospital Profile, Licensing & GPS</h3>
              <button type="button" className="hosp-btn-pill" onClick={handleOpenEdit}>
                <Edit3 size={14} /> Edit Information
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              <div>
                <strong style={{ color: '#94A3B8', fontSize: '0.75rem' }}>HOSPITAL CLASSIFICATION</strong>
                <p style={{ margin: '4px 0 0', fontWeight: 600 }}>{hospitalData?.hospitalType}</p>
              </div>

              <div>
                <strong style={{ color: '#94A3B8', fontSize: '0.75rem' }}>OFFICIAL REGISTRATION NUMBER</strong>
                <p style={{ margin: '4px 0 0', fontWeight: 600 }}>{hospitalData?.registrationNumber}</p>
              </div>

              <div>
                <strong style={{ color: '#94A3B8', fontSize: '0.75rem' }}>OFFICIAL EMAIL</strong>
                <p style={{ margin: '4px 0 0', fontWeight: 600 }}>{hospitalData?.email}</p>
              </div>

              <div>
                <strong style={{ color: '#94A3B8', fontSize: '0.75rem' }}>TELEPHONE</strong>
                <p style={{ margin: '4px 0 0', fontWeight: 600 }}>{hospitalData?.phone}</p>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <strong style={{ color: '#94A3B8', fontSize: '0.75rem' }}>STREET ADDRESS</strong>
                <p style={{ margin: '4px 0 0', fontWeight: 600 }}>
                  {hospitalData?.address?.fullAddress}, {hospitalData?.address?.city}, {hospitalData?.address?.state} {hospitalData?.address?.pinCode}, {hospitalData?.address?.country}
                </p>
              </div>

              <div>
                <strong style={{ color: '#94A3B8', fontSize: '0.75rem' }}>GPS COORDINATES</strong>
                <p style={{ margin: '4px 0 0', fontWeight: 600 }}>
                  Lat: {hospitalData?.location?.coordinates?.[1] || '0.000000'} | Lng: {hospitalData?.location?.coordinates?.[0] || '0.000000'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB CONTENT: DOCTORS ── */}
        {activeTab === 'doctors' && (
          <div className="hosp-panel">
            <div className="hosp-panel-head">
              <h3 className="hosp-panel-title">Medical Staff & Departments</h3>
              <span className="hosp-badge hosp-badge-approved">
                {hospitalData?.numberOfDoctors || 0} Registered Doctors
              </span>
            </div>

            <p style={{ color: '#94A3B8', fontSize: '0.875rem', marginBottom: '20px' }}>
              Doctors associated with {hospitalData?.hospitalName} can link their MediFind profiles directly to this hospital.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              {['Emergency Medicine', 'Cardiology', 'Neurology', 'Orthopedics', 'General Surgery', 'Pediatrics'].map((dept, i) => (
                <div
                  key={i}
                  style={{
                    background: darkMode ? '#0F172A' : '#F8FAFC',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    padding: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700 }}>
                    <Stethoscope size={18} color="#0284C7" />
                    <span>{dept}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '6px' }}>
                    Active 24/7 Coverage Available
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ── EDIT PROFILE MODAL ── */}
      {showEditModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '20px',
          }}
          onClick={() => setShowEditModal(false)}
        >
          <div
            style={{
              background: darkMode ? '#1E293B' : '#FFFFFF',
              color: darkMode ? '#F8FAFC' : '#0F172A',
              borderRadius: '16px',
              maxWidth: '650px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '28px',
              border: '1px solid #334155',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Edit Hospital Profile</h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label required">Hospital Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.hospitalName || ''}
                  onChange={(e) => setEditForm({ ...editForm, hospitalName: e.target.value })}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Classification</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.hospitalType || ''}
                    onChange={(e) => setEditForm({ ...editForm, hospitalType: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label required">Street Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.fullAddress || ''}
                  onChange={(e) => setEditForm({ ...editForm, fullAddress: e.target.value })}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.city || ''}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">State</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.state || ''}
                    onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">PIN Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.pinCode || ''}
                    onChange={(e) => setEditForm({ ...editForm, pinCode: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Total Beds</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={editForm.numberOfBeds || 0}
                    onChange={(e) => setEditForm({ ...editForm, numberOfBeds: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Total Doctors</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={editForm.numberOfDoctors || 0}
                    onChange={(e) => setEditForm({ ...editForm, numberOfDoctors: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Latitude</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.latitude || ''}
                    onChange={(e) => setEditForm({ ...editForm, latitude: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Longitude</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.longitude || ''}
                    onChange={(e) => setEditForm({ ...editForm, longitude: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={saving}>
                  <Save size={14} /> Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalDashboard;
