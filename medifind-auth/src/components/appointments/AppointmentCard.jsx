import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  MapPin,
  Building2,
  Star,
  IndianRupee,
  ShieldCheck,
  CheckCircle,
  Stethoscope,
} from 'lucide-react';
import AppointmentStatus from './AppointmentStatus';
import AppointmentTimeline from './AppointmentTimeline';
import AppointmentActions from './AppointmentActions';

const AppointmentCard = ({
  appointment,
  onViewDetails,
  onReschedule,
  onCancel,
  onDirections,
}) => {
  // 3D Tilt interaction logic (desktop only)
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  if (!appointment) return null;

  const doctor = appointment.doctor || {};
  const isConfirmed = appointment.status === 'confirmed';
  const isCancelled = appointment.status === 'cancelled';

  const handleMouseMove = (e) => {
    if (isTouchDevice || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    // Max 3 degrees tilt
    const rotateX = (-y / (rect.height / 2)) * 2.5;
    const rotateY = (x / (rect.width / 2)) * 2.5;
    setTilt({ rotateX, rotateY });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const doctorRating = doctor.averageRating || 4.8;
  const reviewCount = doctor.totalRatings || 24;

  const doctorPhoto =
    doctor.profilePhoto ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name || 'Doctor')}&background=0284c7&color=fff&size=128`;

  const refCode = `MF-${appointment._id.slice(-6).toUpperCase()}`;

  return (
    <div
      className="premium-appt-card"
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        className={`appt-card-inner ${isConfirmed ? 'is-confirmed' : ''}`}
        style={{
          transform: !isTouchDevice
            ? `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`
            : 'none',
        }}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Top Reference & Status Bar */}
        <div className="appt-card-top-bar">
          <div className="appt-ref-badge">
            <span>Ref No:</span>
            <code>{refCode}</code>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AppointmentStatus status={appointment.status} />
          </div>
        </div>

        {/* Body (Two Columns on Desktop, Stacked on Mobile) */}
        <div className="appt-card-body">
          {/* Left Column: Doctor Profile */}
          <div className="appt-doc-section">
            <div className="appt-doc-photo-wrap">
              <img
                src={doctorPhoto}
                alt={doctor.name || 'Doctor'}
                className="appt-doc-photo"
              />
              {isConfirmed && (
                <div className="appt-verified-indicator" title="Doctor Confirmed">
                  ✓
                </div>
              )}
            </div>

            <div className="appt-doc-info">
              <div className="appt-doc-name-row">
                <h3 className="appt-doc-name">Dr. {doctor.name || 'Medical Specialist'}</h3>
                <span className="appt-specialty-badge">
                  {doctor.specialization || 'General Physician'}
                </span>
              </div>

              {/* Star Rating */}
              <div className="appt-doc-rating">
                <Star size={13} fill="#f59e0b" color="#f59e0b" />
                <span>{doctorRating.toFixed(1)}</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--user-text-muted, #64748b)' }}>
                  ({reviewCount} reviews)
                </span>
              </div>

              {/* Clinic / Hospital details */}
              <div className="appt-clinic-meta">
                {doctor.hospitalName && (
                  <div className="appt-meta-item">
                    <Building2 size={14} color="#0284c7" />
                    <span>{doctor.hospitalName}</span>
                  </div>
                )}
                {doctor.clinicAddress && (
                  <div className="appt-meta-item">
                    <MapPin size={14} color="#0d9488" />
                    <span>{doctor.clinicAddress}</span>
                  </div>
                )}
              </div>

              {appointment.reason && (
                <div className="appt-reason-bubble">
                  <strong>Reason:</strong> {appointment.reason}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Schedule & Fee Details */}
          <div className="appt-schedule-section">
            <div className="appt-schedule-chips-grid">
              {/* Date */}
              <div className="appt-info-chip">
                <div className="appt-chip-icon blue">
                  <Calendar size={18} />
                </div>
                <div className="appt-chip-text">
                  <small>Appointment Date</small>
                  <strong>
                    {new Date(appointment.date).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
              </div>

              {/* Time Slot */}
              <div className="appt-info-chip">
                <div className="appt-chip-icon teal">
                  <Clock size={18} />
                </div>
                <div className="appt-chip-text">
                  <small>Reserved Time</small>
                  <strong>{appointment.timeSlot}</strong>
                </div>
              </div>

              {/* Consultation Fee */}
              <div className="appt-info-chip">
                <div className="appt-chip-icon emerald">
                  <IndianRupee size={18} />
                </div>
                <div className="appt-chip-text">
                  <small>Consultation Fee</small>
                  <strong>₹{doctor.consultationFee || 0}</strong>
                </div>
              </div>

              {/* Hospital Location Summary */}
              <div className="appt-info-chip">
                <div className="appt-chip-icon amber">
                  <MapPin size={18} />
                </div>
                <div className="appt-chip-text">
                  <small>Facility</small>
                  <strong style={{ fontSize: '0.82rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '130px' }}>
                    {doctor.hospitalName || 'Clinic'}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Progress Timeline */}
        <AppointmentTimeline status={appointment.status} />

        {/* Action Bar */}
        <AppointmentActions
          appointment={appointment}
          onViewDetails={onViewDetails}
          onReschedule={onReschedule}
          onCancel={onCancel}
          onDirections={onDirections}
        />
      </motion.div>
    </div>
  );
};

export default AppointmentCard;
