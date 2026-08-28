import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCheck, XCircle, FileText } from 'lucide-react';

const AppointmentSummary = ({ appointments = [] }) => {
  const now = new Date().setHours(0, 0, 0, 0);

  const upcomingCount = appointments.filter(
    (a) => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= now
  ).length;

  const completedCount = appointments.filter(
    (a) => a.status === 'completed' || (a.status === 'confirmed' && new Date(a.date) < now)
  ).length;

  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

  const totalCount = appointments.length;

  const kpis = [
    {
      id: 'upcoming',
      label: 'Upcoming Appointments',
      count: upcomingCount,
      icon: <Calendar size={22} color="#0284c7" />,
      bg: 'rgba(2, 132, 199, 0.1)',
    },
    {
      id: 'completed',
      label: 'Completed Consultations',
      count: completedCount,
      icon: <CheckCheck size={22} color="#059669" />,
      bg: 'rgba(16, 185, 129, 0.1)',
    },
    {
      id: 'cancelled',
      label: 'Cancelled Bookings',
      count: cancelledCount,
      icon: <XCircle size={22} color="#dc2626" />,
      bg: 'rgba(239, 68, 68, 0.1)',
    },
    {
      id: 'total',
      label: 'Total Consultations',
      count: totalCount,
      icon: <FileText size={22} color="#0d9488" />,
      bg: 'rgba(13, 148, 136, 0.1)',
    },
  ];

  return (
    <div className="booking-summary-grid">
      {kpis.map((kpi, index) => (
        <motion.div
          key={kpi.id}
          className="booking-kpi-card"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.08 }}
        >
          <div className="booking-kpi-icon" style={{ background: kpi.bg }}>
            {kpi.icon}
          </div>
          <div className="booking-kpi-info">
            <span className="booking-kpi-count">{kpi.count}</span>
            <span className="booking-kpi-label">{kpi.label}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default AppointmentSummary;
