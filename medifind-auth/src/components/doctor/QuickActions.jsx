import React from 'react';
import { Calendar, Users, Clock, UserCheck, Settings, PlusCircle, FileText, ArrowRight } from 'lucide-react';
import TiltCard from './TiltCard';

const QuickActions = ({
  onAddSchedule,
  onViewAppointments,
  onViewPatients,
  onUpdateProfile,
}) => {
  const actions = [
    {
      title: 'Publish Schedule',
      desc: 'Set availability & slots',
      icon: PlusCircle,
      color: '#4285F4',
      onClick: onAddSchedule,
    },
    {
      title: 'Appointment Queue',
      desc: 'Review & approve bookings',
      icon: Clock,
      color: '#34A853',
      onClick: onViewAppointments,
    },
    {
      title: 'Patient Directory',
      desc: 'View medical records & info',
      icon: Users,
      color: '#8b5cf6',
      onClick: onViewPatients,
    },
    {
      title: 'Update Profile',
      desc: 'Specialization, fee & bio',
      icon: UserCheck,
      color: '#FBBC05',
      onClick: onUpdateProfile,
    },
  ];

  return (
    <div className="doctor-panel-card">
      <div className="doctor-panel-header">
        <div>
          <h3>Quick Practice Actions</h3>
          <p>Instant shortcuts for common clinical administration workflows.</p>
        </div>
      </div>

      <div className="doctor-quick-actions-grid">
        {actions.map((act, index) => {
          const Icon = act.icon;
          return (
            <TiltCard
              key={index}
              className="quick-action-tilt-card"
              onClick={act.onClick}
            >
              <div
                className="quick-action-card"
                style={{ '--qa-color': act.color }}
              >
                <div
                  className="quick-action-icon-box"
                  style={{ background: `${act.color}15`, color: act.color }}
                >
                  <Icon size={22} strokeWidth={2} />
                </div>
                <div className="quick-action-text">
                  <h4>{act.title}</h4>
                  <p>{act.desc}</p>
                </div>
                <div className="quick-action-arrow" style={{ color: act.color }}>
                  <ArrowRight size={16} />
                </div>
              </div>
            </TiltCard>
          );
        })}
      </div>
    </div>
  );
};

export default QuickActions;
