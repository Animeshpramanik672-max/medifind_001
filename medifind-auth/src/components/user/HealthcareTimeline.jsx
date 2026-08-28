import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, CheckCircle, AlertCircle, CheckCircle2 } from 'lucide-react';

const HealthcareTimeline = ({ appointments = [], onNavigateAppointments }) => {
  // Sort appointments by date
  const sorted = [...appointments].sort((a, b) => new Date(a.date) - new Date(b.date));
  const recentTimeline = sorted.slice(0, 4);

  if (recentTimeline.length === 0) return null;

  return (
    <section className="user-section timeline-section">
      <div className="user-section-header-compact">
        <div>
          <div className="header-badge">CARE HISTORY & SCHEDULE</div>
          <h2 className="section-title">My Healthcare Timeline</h2>
        </div>
        <button className="section-view-all-link" onClick={onNavigateAppointments}>
          Full History →
        </button>
      </div>

      <div className="timeline-container">
        {recentTimeline.map((item, idx) => {
          const apptDate = new Date(item.date);
          const isPast = apptDate < new Date().setHours(0, 0, 0, 0);
          const isToday = apptDate.toDateString() === new Date().toDateString();

          return (
            <motion.div
              key={item._id || idx}
              className={`timeline-item ${isToday ? 'is-today' : isPast ? 'is-past' : 'is-upcoming'}`}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
            >
              <div className="timeline-marker">
                <div className="timeline-dot">
                  {isPast ? <CheckCircle2 size={14} /> : isToday ? <Clock size={14} /> : <Calendar size={14} />}
                </div>
                {idx < recentTimeline.length - 1 && <div className="timeline-line" />}
              </div>

              <div className="timeline-card">
                <div className="timeline-card-header">
                  <span className="timeline-date-chip">
                    {isToday ? 'Today' : apptDate.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className={`timeline-status-badge status-${item.status}`}>
                    {item.status}
                  </span>
                </div>

                <div className="timeline-card-body">
                  <h4>Dr. {item.doctor?.name || 'Doctor'}</h4>
                  <p className="timeline-spec">{item.doctor?.specialization || 'Medical Specialist'}</p>
                  <div className="timeline-meta">
                    <span><Clock size={13} /> {item.timeSlot}</span>
                    {item.doctor?.hospitalName && (
                      <span><MapPin size={13} /> {item.doctor.hospitalName}</span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

export default HealthcareTimeline;
