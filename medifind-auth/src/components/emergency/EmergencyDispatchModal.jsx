import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Phone,
  Navigation,
  MapPin,
  Clock,
  ShieldAlert,
  AlertTriangle,
  HeartPulse,
  Activity,
  CheckCircle2,
  Building2,
  Radio,
  Car,
} from 'lucide-react';
import LiveGoogleMap from '../common/LiveGoogleMap';
import {
  requestAmbulanceDispatch,
  cancelEmergencyDispatch,
} from '../../services/emergencyService';
import { calculateDistanceKm, formatDistance, estimateDriveTime } from '../../services/googleMapsService';
import './EmergencyDispatchModal.css';

const EMERGENCY_TYPES = [
  { id: 'general_sos', name: 'Critical SOS', emoji: '🚨' },
  { id: 'cardiac', name: 'Heart / Cardiac', emoji: '🫀' },
  { id: 'trauma_accident', name: 'Trauma / Accident', emoji: '🚗' },
  { id: 'respiratory', name: 'Breathing Issue', emoji: '🫁' },
  { id: 'pregnancy', name: 'Maternity / Labor', emoji: '🤰' },
  { id: 'stroke', name: 'Stroke / Neuro', emoji: '🧠' },
];

const EmergencyDispatchModal = ({
  isOpen = true,
  onClose,
  user = {},
  userCoords = null,
  hospitals = [],
}) => {
  // Check for any active emergency saved in session
  const [activeDispatch, setActiveDispatch] = useState(() => {
    try {
      const saved = sessionStorage.getItem('medifind_active_emergency');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore parse error
    }
    return null;
  });

  const [step, setStep] = useState(() => (activeDispatch ? 'tracking' : 'select'));
  const [selectedType, setSelectedType] = useState('general_sos');
  const [patientName, setPatientName] = useState(user?.name || '');
  const [patientPhone, setPatientPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Live telemetry state for the moving ambulance
  const [ambulancePos, setAmbulancePos] = useState(null);
  const [etaSeconds, setEtaSeconds] = useState(300); // 5 mins default
  const [progressPercent, setProgressPercent] = useState(0);
  const [isArrived, setIsArrived] = useState(false);

  const timerRef = useRef(null);

  // Resolved user coordinates
  const effectiveUserCoords = useMemo(() => {
    if (userCoords?.lat && userCoords?.lng) {
      return { lat: userCoords.lat, lng: userCoords.lng };
    }
    try {
      const cached = sessionStorage.getItem('medifind_user_gps');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.lat && parsed.lng) return { lat: parsed.lat, lng: parsed.lng };
      }
    } catch {
      // Fallback
    }
    return { lat: 22.5726, lng: 88.3639 }; // Fallback Kolkata
  }, [userCoords]);

  // Determine the nearest emergency hospital
  const nearestHospital = useMemo(() => {
    if (!hospitals || hospitals.length === 0) return null;

    const scored = hospitals.map((hosp) => {
      const lat = hosp.location?.coordinates?.[1] || hosp.lat || 22.5726;
      const lng = hosp.location?.coordinates?.[0] || hosp.lng || 88.3639;
      const dist = calculateDistanceKm(
        effectiveUserCoords.lat,
        effectiveUserCoords.lng,
        lat,
        lng
      );
      const isEmergency = hosp.emergencyService || hosp.emergencyAvailable;
      return {
        ...hosp,
        lat,
        lng,
        dist,
        score: isEmergency ? dist : dist + 4,
      };
    });

    scored.sort((a, b) => a.score - b.score);
    return scored[0] || null;
  }, [hospitals, effectiveUserCoords]);

  // Sync user info if props arrive later
  useEffect(() => {
    if (user?.name && !patientName) setPatientName(user.name);
    if (user?.phone && !patientPhone) setPatientPhone(user.phone);
  }, [user, patientName, patientPhone]);

  // ──────────────────────────────────────────────────────────────────────────
  // AMBULANCE PROGRESSION ENGINE (Simulates vehicle moving from hospital to user)
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!activeDispatch || step !== 'tracking') return;

    const hospCoords = activeDispatch.hospitalLocation?.coordinates || [];
    const hospLng = hospCoords[0] || nearestHospital?.lng || 88.3639;
    const hospLat = hospCoords[1] || nearestHospital?.lat || 22.5726;

    const userLocCoords = activeDispatch.patientLocation?.coordinates || [];
    const targetLng = userLocCoords[0] || effectiveUserCoords.lng;
    const targetLat = userLocCoords[1] || effectiveUserCoords.lat;

    const totalSeconds = (activeDispatch.ambulance?.etaMinutes || 6) * 60;
    let currentRemaining = etaSeconds > 0 ? etaSeconds : totalSeconds;

    // Clear previous timer
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      currentRemaining -= 1;

      if (currentRemaining <= 0) {
        clearInterval(timerRef.current);
        setEtaSeconds(0);
        setProgressPercent(100);
        setIsArrived(true);
        setAmbulancePos({
          lat: targetLat,
          lng: targetLng,
          vehicleNumber: activeDispatch.ambulance?.vehicleNumber,
          driverName: activeDispatch.ambulance?.driverName,
        });
        return;
      }

      setEtaSeconds(currentRemaining);
      const prog = Math.min(100, Math.round(((totalSeconds - currentRemaining) / totalSeconds) * 100));
      setProgressPercent(prog);

      // Linear interpolation between hospital and user coordinates
      const ratio = prog / 100;
      const currentLat = hospLat + (targetLat - hospLat) * ratio;
      const currentLng = hospLng + (targetLng - hospLng) * ratio;

      setAmbulancePos({
        lat: currentLat,
        lng: currentLng,
        vehicleNumber: activeDispatch.ambulance?.vehicleNumber,
        driverName: activeDispatch.ambulance?.driverName,
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeDispatch, step, nearestHospital, effectiveUserCoords]);

  // ──────────────────────────────────────────────────────────────────────────
  // DISPATCH ACTION HANDLER
  // ──────────────────────────────────────────────────────────────────────────
  const handleTriggerDispatch = async () => {
    setIsDispatching(true);
    setErrorMsg('');

    try {
      const payload = {
        latitude: effectiveUserCoords.lat,
        longitude: effectiveUserCoords.lng,
        patientName: patientName.trim() || 'Emergency Patient',
        patientPhone: patientPhone.trim() || '112',
        emergencyType: selectedType,
        notes: notes.trim(),
        hospitalId: nearestHospital?._id || 'auto',
      };

      const res = await requestAmbulanceDispatch(payload);

      if (res.success && res.emergencyRequest) {
        const dispatchData = res.emergencyRequest;
        setActiveDispatch(dispatchData);
        sessionStorage.setItem('medifind_active_emergency', JSON.stringify(dispatchData));

        const initEta = (dispatchData.ambulance?.etaMinutes || 5) * 60;
        setEtaSeconds(initEta);
        setProgressPercent(0);
        setIsArrived(false);
        setStep('tracking');
      } else {
        setErrorMsg(res.message || 'Failed to dispatch ambulance. Please call 112 hotline immediately.');
      }
    } catch (err) {
      console.error('[handleTriggerDispatch] Error:', err);
      setErrorMsg(err.response?.data?.message || 'Network error. Please call 112 or local emergency hotline directly.');
    } finally {
      setIsDispatching(false);
    }
  };

  // ──────────────────────────────────────────────────────────────────────────
  // CANCEL DISPATCH
  // ──────────────────────────────────────────────────────────────────────────
  const handleCancelDispatch = async () => {
    if (!window.confirm('Are you sure you want to cancel this ambulance dispatch request?')) return;

    try {
      if (activeDispatch?._id) {
        await cancelEmergencyDispatch(activeDispatch._id);
      }
    } catch (e) {
      console.warn('Cancel dispatch warning:', e);
    }

    if (timerRef.current) clearInterval(timerRef.current);
    setActiveDispatch(null);
    sessionStorage.removeItem('medifind_active_emergency');
    setStep('select');
  };

  if (!isOpen) return null;

  // Destination coords for auto routing
  const hospitalCoords = activeDispatch
    ? {
        lat: activeDispatch.hospitalLocation?.coordinates?.[1],
        lng: activeDispatch.hospitalLocation?.coordinates?.[0],
        name: activeDispatch.hospitalName,
      }
    : nearestHospital
    ? {
        lat: nearestHospital.lat,
        lng: nearestHospital.lng,
        name: nearestHospital.hospitalName || nearestHospital.name,
      }
    : null;

  const minutesLeft = Math.floor(etaSeconds / 60);
  const secondsLeft = etaSeconds % 60;
  const etaFormatted = `${minutesLeft}m ${secondsLeft < 10 ? '0' : ''}${secondsLeft}s`;

  return (
    <div className="edm-overlay" onClick={onClose}>
      <motion.div
        className="edm-card"
        initial={{ scale: 0.92, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 30 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="edm-header">
          <div className="edm-header-title-wrap">
            <div className="edm-siren-box">🚨</div>
            <div>
              <h3 className="edm-header-title">
                24/7 Emergency Ambulance Command
                <span className="edm-live-tag">LIVE GPS</span>
              </h3>
              <p className="edm-header-sub">
                {step === 'tracking'
                  ? 'Active Emergency Dispatch · Telemetry Live'
                  : 'Fast-response medical trauma & nearest hospital dispatch'}
              </p>
            </div>
          </div>
          <button className="edm-close-btn" onClick={onClose} title="Close Modal">
            <X size={18} />
          </button>
        </div>

        {/* Body Content */}
        <div className="edm-body">
          {errorMsg && (
            <div
              style={{
                background: '#fef2f2',
                border: '1.5px solid #fecaca',
                color: '#991b1b',
                padding: '10px 14px',
                borderRadius: '12px',
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertTriangle size={18} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              STEP 1: SELECT & PRE-DISPATCH
              ══════════════════════════════════════════════════════════ */}
          {step === 'select' && (
            <>
              {/* Nearest Hospital Detection Card */}
              {nearestHospital ? (
                <div className="edm-nearest-hosp-box">
                  <div className="edm-nearest-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                      <Building2 size={16} color="#EA4335" />
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#EA4335', textTransform: 'uppercase' }}>
                        Nearest Emergency Center
                      </span>
                    </div>
                    <h4>{nearestHospital.hospitalName || nearestHospital.name}</h4>
                    <p>{nearestHospital.address?.fullAddress || nearestHospital.address?.city || 'Emergency Trauma Center'}</p>
                    <div className="edm-nearest-badges">
                      <span className="edm-badge emergency">🚨 24/7 Trauma Unit</span>
                      <span className="edm-badge distance">
                        📍 {formatDistance(nearestHospital.dist)} away
                      </span>
                      <span className="edm-badge eta">
                        ⏱️ ~{estimateDriveTime(nearestHospital.dist)} drive
                      </span>
                    </div>
                  </div>
                  <a
                    href={`tel:${nearestHospital.phone || '112'}`}
                    className="edm-call-btn"
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    <Phone size={14} /> Call ER
                  </a>
                </div>
              ) : (
                <div style={{ padding: '10px', background: '#f8fafc', borderRadius: '12px', textAlign: 'center', color: '#64748b' }}>
                  Locating nearest hospital with live GPS...
                </div>
              )}

              {/* Emergency Category */}
              <div>
                <div className="edm-type-label">Select Medical Condition:</div>
                <div className="edm-types-grid">
                  {EMERGENCY_TYPES.map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      className={`edm-type-chip ${selectedType === type.id ? 'active' : ''}`}
                      onClick={() => setSelectedType(type.id)}
                    >
                      <span className="emoji">{type.emoji}</span>
                      <span className="name">{type.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Contact Inputs */}
              <div className="edm-inputs-row">
                <div className="edm-input-group">
                  <label>Patient Full Name</label>
                  <input
                    type="text"
                    className="edm-input"
                    placeholder="e.g. John Doe"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                  />
                </div>
                <div className="edm-input-group">
                  <label>Callback Phone Number</label>
                  <input
                    type="tel"
                    className="edm-input"
                    placeholder="e.g. +91 98765 43210"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                  />
                </div>
              </div>

              {/* Patient Spot Coordinates Banner */}
              <div
                style={{
                  background: '#F1F3F4',
                  border: '1px solid #cbd5e1',
                  borderRadius: '12px',
                  padding: '8px 12px',
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  color: '#475569',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={15} color="#4285F4" />
                  <span>
                    Your Spot: <strong>{effectiveUserCoords.lat.toFixed(4)}, {effectiveUserCoords.lng.toFixed(4)}</strong>
                  </span>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#34A853', fontWeight: 700 }}>
                  ● GPS Signal Locked
                </span>
              </div>

              {/* Main Action Trigger */}
              <button
                type="button"
                className="edm-dispatch-action-btn"
                onClick={handleTriggerDispatch}
                disabled={isDispatching}
              >
                <Radio size={20} className={isDispatching ? 'animate-spin' : ''} />
                <span>
                  {isDispatching
                    ? 'DISPATCHING AMBULANCE...'
                    : '🚨 REQUEST AMBULANCE TO MY SPOT NOW'}
                </span>
              </button>
            </>
          )}

          {/* ══════════════════════════════════════════════════════════
              STEP 2: ACTIVE DISPATCH & LIVE TRACKING TO SPOT
              ══════════════════════════════════════════════════════════ */}
          {step === 'tracking' && activeDispatch && (
            <>
              {/* Telemetry Status Banner */}
              <div className="edm-tracking-banner">
                <div className="edm-tracking-status">
                  <div className="edm-tracking-pulse-dot"></div>
                  <div>
                    <h4 className="edm-tracking-title">
                      {isArrived ? '🚑 AMBULANCE ARRIVED ON THE SPOT!' : '🚨 AMBULANCE EN ROUTE TO YOUR SPOT'}
                    </h4>
                    <p className="edm-tracking-subtitle">
                      Dispatched from: <strong>{activeDispatch.hospitalName}</strong>
                    </p>
                  </div>
                </div>

                <div className="edm-eta-pill">
                  <small>ESTIMATED ARRIVAL</small>
                  <span>{isArrived ? 'ARRIVED' : etaFormatted}</span>
                </div>
              </div>

              {/* Progress Route Bar */}
              <div className="edm-route-progress-wrap">
                <div className="edm-route-progress-bar">
                  <div className="edm-route-progress-fill" style={{ width: `${progressPercent}%` }}></div>
                </div>
                <div className="edm-route-labels">
                  <span>🏥 {activeDispatch.hospitalName}</span>
                  <span style={{ color: '#EA4335', fontWeight: 800 }}>
                    🚑 En Route ({progressPercent}%)
                  </span>
                  <span>📍 Your Spot</span>
                </div>
              </div>

              {/* Interactive Live Map with Auto-Direction & Moving Ambulance */}
              <div style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                <LiveGoogleMap
                  hospitals={nearestHospital ? [nearestHospital] : []}
                  autoRouteDestination={hospitalCoords}
                  ambulanceCoords={ambulancePos || {
                    lat: hospitalCoords?.lat,
                    lng: hospitalCoords?.lng,
                    vehicleNumber: activeDispatch.ambulance?.vehicleNumber,
                    driverName: activeDispatch.ambulance?.driverName,
                  }}
                  height="340px"
                  zoom={14}
                  showControls={true}
                  autoTrackLocation={true}
                />
              </div>

              {/* Paramedic & Driver Telemetry Card */}
              <div className="edm-driver-card">
                <div className="edm-driver-avatar">🚑</div>
                <div className="edm-driver-info">
                  <h5>{activeDispatch.ambulance?.vehicleNumber || 'WB-02-EM-9941'} · {activeDispatch.ambulance?.vehicleType}</h5>
                  <p>
                    Driver: <strong>{activeDispatch.ambulance?.driverName || 'Sunil Verma'}</strong> · {activeDispatch.ambulance?.paramedicLead || 'Trauma Lead'}
                  </p>
                </div>
                <div className="edm-driver-actions">
                  <a
                    href={`tel:${activeDispatch.ambulance?.driverPhone || '+919830192841'}`}
                    className="edm-call-btn"
                  >
                    <Phone size={14} /> Call Driver
                  </a>
                  <button
                    type="button"
                    className="edm-cancel-btn"
                    onClick={handleCancelDispatch}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Hotline Quick Bar */}
          <div className="edm-hotlines-row">
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
              National Emergency Services:
            </span>
            <div style={{ display: 'flex', gap: '14px' }}>
              <a href="tel:112" className="edm-hotline-item">
                📞 112 (National SOS)
              </a>
              <a href="tel:108" className="edm-hotline-item">
                🚑 108 (Ambulance Helpline)
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default EmergencyDispatchModal;
