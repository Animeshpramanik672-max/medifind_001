import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Calendar, TrendingUp, Users, Stethoscope, Building2, CalendarCheck, RefreshCw } from 'lucide-react';
import * as adminService from '../../services/adminService';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="admin-chart-tooltip">
        <p className="tooltip-label">{label}</p>
        {payload.map((entry, index) => (
          <div key={`item-${index}`} className="tooltip-row" style={{ color: entry.color }}>
            <span>{entry.name}:</span>
            <strong>{entry.value.toLocaleString()}</strong>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const AnalyticsSection = ({ darkMode = false }) => {
  const [range, setRange] = useState('monthly'); // today | weekly | monthly | yearly
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeMetric, setActiveMetric] = useState('all'); // all | patients | doctors | hospitals | appointments

  const fetchAnalytics = async (selectedRange) => {
    setLoading(true);
    try {
      const res = await adminService.getAdminAnalytics({ range: selectedRange });
      if (res.success) {
        setAnalyticsData(res);
      }
    } catch (err) {
      console.error('Failed to load admin analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(range);
  }, [range]);

  const timelineData = analyticsData?.timeline || [
    { period: 'Wk 1', patients: 120, doctors: 18, hospitals: 4, appointments: 85 },
    { period: 'Wk 2', patients: 240, doctors: 26, hospitals: 7, appointments: 140 },
    { period: 'Wk 3', patients: 380, doctors: 34, hospitals: 9, appointments: 210 },
    { period: 'Wk 4', patients: 520, doctors: 45, hospitals: 12, appointments: 310 },
    { period: 'Wk 5', patients: 680, doctors: 58, hospitals: 15, appointments: 420 },
  ];

  const gridStroke = darkMode ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)';
  const tickColor = darkMode ? '#94a3b8' : '#64748b';

  return (
    <div className="admin-analytics-container">
      {/* Header & Controls */}
      <div className="admin-analytics-header">
        <div>
          <h3 className="admin-section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={20} color="#4285F4" /> Platform Growth & Activity Telemetry
          </h3>
          <p className="admin-section-sub">
            Real-time multi-dimensional analytics for registrations, clinical capacity, and patient bookings.
          </p>
        </div>

        {/* Time Filter Pills */}
        <div className="admin-filter-pills">
          {[
            { id: 'today', label: 'Today' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'monthly', label: 'Monthly' },
            { id: 'yearly', label: 'Yearly' },
          ].map((item) => (
            <button
              key={item.id}
              className={`filter-pill-btn ${range === item.id ? 'active' : ''}`}
              onClick={() => setRange(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button
            className="filter-pill-refresh"
            onClick={() => fetchAnalytics(range)}
            title="Refresh Analytics"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="admin-charts-grid">
        {/* 1. Patient Growth Area Chart */}
        <div className="admin-chart-card">
          <div className="chart-card-header">
            <div className="chart-title-wrap">
              <span className="chart-badge badge-blue">
                <Users size={14} />
              </span>
              <div>
                <h4>Patient Registration & Growth</h4>
                <small>New accounts created across network</small>
              </div>
            </div>
            <span className="chart-growth-tag tag-emerald">+18.4%</span>
          </div>

          <div className="chart-canvas-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="patientGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4285F4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#4285F4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="period" stroke={tickColor} fontSize={12} tickLine={false} />
                <YAxis stroke={tickColor} fontSize={12} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="patients"
                  name="Patients"
                  stroke="#4285F4"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#patientGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Doctor Registrations Bar Chart */}
        <div className="admin-chart-card">
          <div className="chart-card-header">
            <div className="chart-title-wrap">
              <span className="chart-badge badge-purple">
                <Stethoscope size={14} />
              </span>
              <div>
                <h4>Doctor Registrations</h4>
                <small>Licensed specialists joining network</small>
              </div>
            </div>
            <span className="chart-growth-tag tag-emerald">+12.2%</span>
          </div>

          <div className="chart-canvas-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="doctorGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.4} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="period" stroke={tickColor} fontSize={12} tickLine={false} />
                <YAxis stroke={tickColor} fontSize={12} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="doctors"
                  name="Doctors"
                  fill="url(#doctorGrad)"
                  radius={[6, 6, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Hospital Accreditation Curve */}
        <div className="admin-chart-card">
          <div className="chart-card-header">
            <div className="chart-title-wrap">
              <span className="chart-badge badge-emerald">
                <Building2 size={14} />
              </span>
              <div>
                <h4>Hospital Registrations & Beds</h4>
                <small>Medical centers and trauma units</small>
              </div>
            </div>
            <span className="chart-growth-tag tag-blue">+8.5%</span>
          </div>

          <div className="chart-canvas-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="period" stroke={tickColor} fontSize={12} tickLine={false} />
                <YAxis stroke={tickColor} fontSize={12} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="hospitals"
                  name="Hospitals"
                  stroke="#34A853"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#34A853', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 7, fill: '#34A853' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Appointment Activity Breakdown */}
        <div className="admin-chart-card">
          <div className="chart-card-header">
            <div className="chart-title-wrap">
              <span className="chart-badge badge-amber">
                <CalendarCheck size={14} />
              </span>
              <div>
                <h4>Appointment Scheduling Activity</h4>
                <small>Consultation volume & fulfillment</small>
              </div>
            </div>
            <span className="chart-growth-tag tag-emerald">94.2% Fulfilled</span>
          </div>

          <div className="chart-canvas-wrap">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="apptGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FBBC05" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#FBBC05" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="period" stroke={tickColor} fontSize={12} tickLine={false} />
                <YAxis stroke={tickColor} fontSize={12} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="appointments"
                  name="Appointments"
                  stroke="#FBBC05"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#apptGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsSection;
