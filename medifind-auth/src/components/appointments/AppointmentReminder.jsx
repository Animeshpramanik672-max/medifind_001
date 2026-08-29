import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Sparkles } from 'lucide-react';

const AppointmentReminder = ({ appointment }) => {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    isPassed: false,
  });

  useEffect(() => {
    if (!appointment || !appointment.date || appointment.status === 'cancelled') {
      return;
    }
    const calculateTimeLeft = () => {
      try {
        // Parse appointment date and timeSlot (e.g. "10:30 AM" or "2026-08-29")
        const dateStr = appointment.date;
        const timeSlotStr = appointment.timeSlot || '09:00 AM';

        // Extract hour and minute from timeSlot if available
        let apptDateTime = new Date(dateStr);
        const match = timeSlotStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (match) {
          let hours = parseInt(match[1], 10);
          const minutes = parseInt(match[2], 10);
          const meridian = match[3].toUpperCase();
          if (meridian === 'PM' && hours < 12) hours += 12;
          if (meridian === 'AM' && hours === 12) hours = 0;
          apptDateTime.setHours(hours, minutes, 0, 0);
        } else {
          apptDateTime.setHours(9, 0, 0, 0);
        }

        const now = new Date();
        const diffMs = apptDateTime.getTime() - now.getTime();

        if (diffMs <= 0) {
          setTimeLeft({ days: 0, hours: 0, minutes: 0, isPassed: true });
          return;
        }

        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

        setTimeLeft({ days, hours, minutes, isPassed: false });
      } catch (err) {
        console.error('Error calculating appointment countdown:', err);
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 60000); // update every minute
    return () => clearInterval(interval);
  }, [appointment]);

  if (!appointment || !appointment.date || appointment.status === 'cancelled') {
    return null;
  }

  const apptDate = new Date(appointment.date);
  const today = new Date();
  const isToday = apptDate.toDateString() === today.toDateString();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const isTomorrow = apptDate.toDateString() === tomorrow.toDateString();

  // If already passed or more than 14 days away, don't show the high-urgency countdown
  if (timeLeft.isPassed || timeLeft.days > 14) {
    return null;
  }

  let urgencyTitle = 'Upcoming Consultation';
  if (isToday) urgencyTitle = "Today's Appointment Reminder";
  else if (isTomorrow) urgencyTitle = "Appointment Scheduled for Tomorrow";

  return (
    <div className="appt-reminder-banner">
      <div className="appt-reminder-left">
        <div className="appt-reminder-pulse" />
        <div className="appt-reminder-text">
          <strong>{urgencyTitle}</strong>
          <span>
            {new Date(appointment.date).toLocaleDateString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}{' '}
            at {appointment.timeSlot} with Dr. {appointment.doctor?.name}
          </span>
        </div>
      </div>

      <div className="appt-countdown-tag">
        <Clock size={14} />
        <span>
          Starts in:{' '}
          {timeLeft.days > 0 ? `${timeLeft.days}d ` : ''}
          {timeLeft.hours}h {timeLeft.minutes}m
        </span>
      </div>
    </div>
  );
};

export default AppointmentReminder;
