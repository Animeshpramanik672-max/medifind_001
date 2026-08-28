import React, { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Activity, TrendingUp } from 'lucide-react';

const CustomTooltip = ({ active, payload, label, suffix = '' }) => {
  if (active && payload && payload.length) {
    return (
      <div className="hosp-chart-tooltip">
        <p className="tooltip-title">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} style={{ color: entry.color, margin: '3px 0', fontSize: '0.8rem', fontWeight: 600 }}>
            {entry.name}: {entry.value?.toLocaleString()}{suffix}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const OccupancyAnalytics = ({ analyticsData }) => {
  const [filter, setFilter] = useState('occupancy'); // 'occupancy' | 'admissions' | 'volume'

  const occupancyTrend = analyticsData?.occupancyTrend || [
    { day: 'Mon', occupancy: 68, admitted: 8, discharged: 6 },
    { day: 'Tue', occupancy: 74, admitted: 11, discharged: 7 },
    { day: 'Wed', occupancy: 70, admitted: 9, discharged: 9 },
    { day: 'Thu', occupancy: 82, admitted: 14, discharged: 8 },
    { day: 'Fri', occupancy: 86, admitted: 16, discharged: 10 },
    { day: 'Sat', occupancy: 78, admitted: 10, discharged: 12 },
    { day: 'Sun', occupancy: 65, admitted: 6, discharged: 8 },
  ];

  const weeklyAdmissions = analyticsData?.weeklyAdmissions || occupancyTrend;

  const monthlyVisits = analyticsData?.monthlyVisits || [
    { month: 'Mar', inpatient: 180, outpatient: 420, emergency: 95 },
    { month: 'Apr', inpatient: 210, outpatient: 460, emergency: 110 },
    { month: 'May', inpatient: 240, outpatient: 510, emergency: 125 },
    { month: 'Jun', inpatient: 260, outpatient: 580, emergency: 140 },
    { month: 'Jul', inpatient: 290, outpatient: 630, emergency: 155 },
    { month: 'Aug', inpatient: 320, outpatient: 690, emergency: 170 },
  ];

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <TrendingUp size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Hospital Occupancy & Flow Analytics</h3>
            <p style={{ margin: 0 }}>Real-time inpatient bed trends and admission flow telemetry.</p>
          </div>
        </div>

        <div className="hosp-filter-toggle-pills">
          <button
            className={`filter-pill ${filter === 'occupancy' ? 'active' : ''}`}
            onClick={() => setFilter('occupancy')}
          >
            Occupancy Rate (%)
          </button>
          <button
            className={`filter-pill ${filter === 'admissions' ? 'active' : ''}`}
            onClick={() => setFilter('admissions')}
          >
            Admissions vs Discharges
          </button>
          <button
            className={`filter-pill ${filter === 'volume' ? 'active' : ''}`}
            onClick={() => setFilter('volume')}
          >
            Monthly Patient Flow
          </button>
        </div>
      </div>

      <div className="hosp-chart-container" style={{ height: 320, width: '100%', marginTop: '1rem' }}>
        {filter === 'occupancy' && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={occupancyTrend} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="hospOccupancyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} unit="%" domain={[0, 100]} />
              <Tooltip content={<CustomTooltip suffix="%" />} />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Area type="monotone" dataKey="occupancy" name="Bed Occupancy Rate" stroke="#0284c7" strokeWidth={3} fillOpacity={1} fill="url(#hospOccupancyGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        )}

        {filter === 'admissions' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyAdmissions} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip suffix=" patients" />} />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Bar dataKey="admitted" name="New Admissions" fill="#10b981" radius={[6, 6, 0, 0]} barSize={24} />
              <Bar dataKey="discharged" name="Discharges" fill="#0ea5e9" radius={[6, 6, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {filter === 'volume' && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyVisits} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip suffix=" visits" />} />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Area type="monotone" dataKey="outpatient" name="Outpatient (OPD)" stroke="#0284c7" fill="#0284c7" fillOpacity={0.2} />
              <Area type="monotone" dataKey="inpatient" name="Inpatient (IPD)" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
              <Area type="monotone" dataKey="emergency" name="Emergency Cases" stroke="#ef4444" fill="#ef4444" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default OccupancyAnalytics;
