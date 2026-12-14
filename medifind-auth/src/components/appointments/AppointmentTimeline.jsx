import React from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, Calendar, CheckCheck, X } from 'lucide-react';

const AppointmentTimeline = ({ status = 'pending' }) => {
  const normalized = (status || 'pending').toLowerCase();

  const isCancelled = normalized === 'cancelled';
  const isConfirmed = normalized === 'confirmed' || normalized === 'scheduled';
  const isCompleted = normalized === 'completed';

  const steps = [
    {
      id: 1,
      label: 'Requested',
      completed: true,
      current: false,
      icon: <Check size={13} />,
    },
    {
      id: 2,
      label: 'Doctor Review',
      completed: isConfirmed || isCompleted,
      current: normalized === 'pending',
      icon: isConfirmed || isCompleted ? <Check size={13} /> : <Clock size={13} />,
    },
    {
      id: 3,
      label: 'Confirmed & Scheduled',
      completed: isCompleted,
      current: isConfirmed,
      icon: isCompleted ? <Check size={13} /> : <Calendar size={13} />,
    },
    {
      id: 4,
      label: 'Consultation Done',
      completed: isCompleted,
      current: false,
      icon: isCompleted ? <CheckCheck size={13} /> : <CheckCheck size={13} />,
    },
  ];

  if (isCancelled) {
    return (
      <div className="appt-timeline-wrap">
        <div className="appt-timeline-title">Appointment Progress</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#EA4335', fontSize: '0.84rem', fontWeight: 600 }}>
          <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(239,68,68,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} />
          </div>
          <span>This appointment was cancelled. You can reschedule or book a new consultation anytime.</span>
        </div>
      </div>
    );
  }

  // Calculate connector progress width
  let progressWidth = '15%';
  if (normalized === 'pending') progressWidth = '35%';
  else if (isConfirmed) progressWidth = '75%';
  else if (isCompleted) progressWidth = '100%';

  return (
    <div className="appt-timeline-wrap">
      <div className="appt-timeline-title">Consultation Progress</div>
      <div className="appt-timeline-steps">
        <div className="timeline-connector">
          <motion.div
            className="timeline-connector-progress"
            initial={{ width: 0 }}
            animate={{ width: progressWidth }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>

        {steps.map((step) => {
          let stepClass = '';
          if (step.completed) stepClass = 'completed';
          else if (step.current) stepClass = 'current';

          return (
            <motion.div
              key={step.id}
              className={`appt-timeline-step ${stepClass}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: step.id * 0.1 }}
            >
              <div className="timeline-node">
                {step.icon}
              </div>
              <span className="timeline-step-label">{step.label}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default AppointmentTimeline;
