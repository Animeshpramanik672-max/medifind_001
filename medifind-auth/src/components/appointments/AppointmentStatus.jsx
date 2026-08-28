import React from 'react';
import { CheckCircle2, Clock, XCircle, CheckCheck, CalendarCheck2 } from 'lucide-react';

const AppointmentStatus = ({ status = 'pending', className = '', showIcon = true }) => {
  const normalized = (status || 'pending').toLowerCase();

  const getStatusConfig = () => {
    switch (normalized) {
      case 'confirmed':
        return {
          label: 'Confirmed',
          icon: <CheckCircle2 size={13} />,
          className: 'status-confirmed',
        };
      case 'scheduled':
        return {
          label: 'Scheduled',
          icon: <CalendarCheck2 size={13} />,
          className: 'status-confirmed',
        };
      case 'cancelled':
        return {
          label: 'Cancelled',
          icon: <XCircle size={13} />,
          className: 'status-cancelled',
        };
      case 'completed':
        return {
          label: 'Completed',
          icon: <CheckCheck size={13} />,
          className: 'status-completed',
        };
      case 'pending':
      default:
        return {
          label: 'Pending Approval',
          icon: <Clock size={13} />,
          className: 'status-pending',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <span
      className={`appt-status-pill ${config.className} ${className}`}
      role="status"
      aria-label={`Appointment status: ${config.label}`}
    >
      {showIcon && config.icon}
      <span>{config.label}</span>
    </span>
  );
};

export default AppointmentStatus;
