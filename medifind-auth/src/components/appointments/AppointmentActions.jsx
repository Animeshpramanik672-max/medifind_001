import React from 'react';
import { FileText, CalendarClock, XCircle, Phone, Navigation, Eye, Check } from 'lucide-react';

const AppointmentActions = ({
  appointment,
  onViewDetails,
  onReschedule,
  onCancel,
  onDirections,
}) => {
  if (!appointment) return null;

  const isCancelled = appointment.status === 'cancelled';
  const isConfirmed = appointment.status === 'confirmed';
  const isPending = appointment.status === 'pending';
  const isPast = new Date(appointment.date) < new Date().setHours(0, 0, 0, 0);

  const canModify = (isConfirmed || isPending) && !isPast;
  const doctorPhone = appointment.doctor?.phone;

  return (
    <div className="appt-card-actions-bar">
      <div className="appt-actions-left">
        {/* View Details / Slip */}
        <button
          className="appt-btn-primary"
          onClick={() => onViewDetails(appointment)}
          title="View Official Consultation Details & Voucher Slip"
        >
          <FileText size={15} />
          <span>{isConfirmed ? 'View Approved Slip' : 'View Appointment Details'}</span>
        </button>

        {/* Reschedule Button */}
        {canModify && (
          <button
            className="appt-btn-secondary"
            onClick={() => onReschedule(appointment)}
            title="Choose a new date or time slot"
          >
            <CalendarClock size={15} />
            <span>Reschedule</span>
          </button>
        )}

        {/* Directions / Clinic Location */}
        <button
          className="appt-btn-secondary"
          onClick={() => onDirections(appointment)}
          title="Get travel directions to hospital / clinic"
        >
          <Navigation size={15} />
          <span>Directions</span>
        </button>
      </div>

      <div className="appt-actions-right">
        {/* Direct Call to Clinic */}
        {doctorPhone && (
          <a
            href={`tel:${doctorPhone}`}
            className="appt-btn-secondary"
            title={`Call ${appointment.doctor?.name || 'Clinic'}`}
          >
            <Phone size={15} color="#0284c7" />
            <span>Call Clinic</span>
          </a>
        )}

        {/* Cancel Appointment Button */}
        {canModify && (
          <button
            className="appt-btn-danger"
            onClick={() => onCancel(appointment)}
            title="Cancel this appointment"
          >
            <XCircle size={15} />
            <span>Cancel</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default AppointmentActions;
