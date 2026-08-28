import React, { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, Users, Calendar, DollarSign, Activity } from 'lucide-react';

const CustomTooltip = ({ active, payload, label, prefix = '', suffix = '' }) => {
  if (active && payload && payload.length) {
    return (
      <div className="doctor-chart-tooltip">
        <p className="tooltip-label">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} style={{ color: entry.color, margin: '3px 0', fontSize: '0.8rem', fontWeight: 600 }}>
            {entry.name}: {prefix}{entry.value?.toLocaleString()}{suffix}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const AppointmentAnalytics = ({ analyticsData }) => {
  const [timeFilter, setTimeFilter] = useState('weekly'); // 'weekly' | 'monthly' | 'status'

  const weeklyTrends = analyticsData?.weeklyTrends || [
    { day: 'Mon', booked: 3, confirmed: 3, revenue: 1500 },
    { day: 'Tue', booked: 5, confirmed: 4, revenue: 2000 },
    { day: 'Wed', booked: 4, confirmed: 4, revenue: 2000 },
    { day: 'Thu', booked: 6, confirmed: 5, revenue: 2500 },
    { day: 'Fri', booked: 8, confirmed: 7, revenue: 3500 },
    { day: 'Sat', booked: 6, confirmed: 6, revenue: 3000 },
    { day: 'Sun', booked: 2, confirmed: 2, revenue: 1000 },
  ];

  const monthlyGrowth = analyticsData?.monthlyGrowth || [
    { month: 'Mar', patients: 12, earnings: 6000 },
    { month: 'Apr', patients: 18, earnings: 9000 },
    { month: 'May', patients: 25, earnings: 12500 },
    { month: 'Jun', patients: 32, earnings: 16000 },
    { month: 'Jul', patients: 40, earnings: 20000 },
    { month: 'Aug', patients: 48, earnings: 24000 },
  ];

  const statusBreakdown = analyticsData?.statusBreakdown || [
    { name: 'Confirmed', value: 45, color: '#10b981' },
    { name: 'Pending', value: 8, color: '#f59e0b' },
    { name: 'Cancelled', value: 3, color: '#ef4444' },
  ];

  return (
    <div className="doctor-panel-card">
      <div className="doctor-panel-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="#0284c7" />
            <h3 style={{ margin: 0 }}>Practice Analytics & Insights</h3>
          </div>
          <p style={{ margin: '2px 0 0' }}>Real-time consultation volume, patient growth, and revenue trends.</p>
        </div>

        {/* Filter Toggle */}
        <div className="doctor-chart-toggle-pills">
          <button
            className={`chart-pill ${timeFilter === 'weekly' ? 'active' : ''}`}
            onClick={() => setTimeFilter('weekly')}
          >
            Weekly Trend
          </button>
          <button
            className={`chart-pill ${timeFilter === 'monthly' ? 'active' : ''}`}
            onClick={() => setTimeFilter('monthly')}
          >
            Monthly Growth
          </button>
          <button
            className={`chart-pill ${timeFilter === 'status' ? 'active' : ''}`}
            onClick={() => setTimeFilter('status')}
          >
            Status Breakdown
          </button>
        </div>
      </div>

      <div className="doctor-chart-container" style={{ height: 320, width: '100%', marginTop: '1rem' }}>
        {timeFilter === 'weekly' && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyTrends} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="colorConfirmed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorBooked" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip suffix=" consultations" />} />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Area type="monotone" dataKey="confirmed" name="Confirmed Bookings" stroke="#0284c7" strokeWidth={2.5} fillOpacity={1} fill="url(#colorConfirmed)" />
              <Area type="monotone" dataKey="booked" name="Total Requested" stroke="#38bdf8" strokeWidth={2} strokeDasharray="4 4" fillOpacity={1} fill="url(#colorBooked)" />
            </AreaChart>
          </ResponsiveContainer>
        )}

        {timeFilter === 'monthly' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyGrowth} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip suffix=" patients" />} />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Bar dataKey="patients" name="Patients Treated" fill="#0284c7" radius={[6, 6, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {timeFilter === 'status' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexWrap: 'wrap', gap: '20px' }}>
            <ResponsiveContainer width="60%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={105}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip suffix=" bookings" />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="doctor-pie-legend">
              {statusBreakdown.map((item, idx) => (
                <div key={idx} className="pie-legend-row">
                  <span className="pie-legend-dot" style={{ backgroundColor: item.color }} />
                  <span className="pie-legend-name">{item.name}:</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentAnalytics;
