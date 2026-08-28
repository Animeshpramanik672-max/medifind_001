import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Heart, Building2, Bell, ArrowRight, CheckCircle2 } from 'lucide-react';
import TiltCard from './TiltCard';

const HealthOverview = ({
  upcomingCount = 0,
  savedCount = 0,
  hospitalCount = 0,
  notificationCount = 0,
  onNavigateAppointments,
  onNavigateSaved,
  onNavigateHospitals,
  onOpenNotifications
}) => {
  const statCards = [
    {
      id: 'upcoming',
      label: 'Upcoming Consultations',
      value: upcomingCount,
      subtext: upcomingCount > 0 ? 'Next appointment scheduled' : 'No upcoming bookings',
      icon: Calendar,
      color: '#0284c7',
      bgGlow: 'rgba(2, 132, 199, 0.12)',
      badge: upcomingCount > 0 ? 'Active' : 'Clear',
      badgeColor: upcomingCount > 0 ? '#0284c7' : '#64748b',
      onClick: onNavigateAppointments,
    },
    {
      id: 'saved',
      label: 'Saved Doctors',
      value: savedCount,
      subtext: savedCount > 0 ? 'Bookmarked specialists' : 'Save doctors for quick access',
      icon: Heart,
      color: '#ef4444',
      bgGlow: 'rgba(239, 68, 68, 0.12)',
      badge: `${savedCount} Saved`,
      badgeColor: '#ef4444',
      onClick: onNavigateSaved,
    },
    {
      id: 'hospitals',
      label: 'Verified Hospitals',
      value: hospitalCount,
      subtext: 'Network emergency centers & clinics',
      icon: Building2,
      color: '#0d9488',
      bgGlow: 'rgba(13, 148, 136, 0.12)',
      badge: 'Accredited',
      badgeColor: '#0d9488',
      onClick: onNavigateHospitals,
    },
    {
      id: 'notifications',
      label: 'Recent Updates',
      value: notificationCount,
      subtext: notificationCount > 0 ? `${notificationCount} unread notices` : 'All alerts up to date',
      icon: Bell,
      color: '#8b5cf6',
      bgGlow: 'rgba(139, 92, 246, 0.12)',
      badge: notificationCount > 0 ? 'New' : 'All Read',
      badgeColor: notificationCount > 0 ? '#8b5cf6' : '#64748b',
      onClick: onOpenNotifications,
    },
  ];

  return (
    <section className="user-section health-overview-section">
      <div className="user-section-header-compact">
        <div>
          <div className="header-badge">PERSONALIZED DASHBOARD</div>
          <h2 className="section-title">Your Healthcare Overview</h2>
        </div>
        <span className="overview-security-pill">
          <CheckCircle2 size={15} color="#059669" /> Encrypted & Private
        </span>
      </div>

      <div className="health-overview-grid">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <TiltCard
              key={card.id}
              className="overview-stat-card"
              glowColor={card.bgGlow}
              maxTilt={4}
              scale={1.02}
              onClick={card.onClick}
            >
              <div className="stat-card-inner">
                <div className="stat-card-header">
                  <div
                    className="stat-icon-box"
                    style={{ background: card.bgGlow, color: card.color }}
                  >
                    <Icon size={22} />
                  </div>
                  <span
                    className="stat-badge"
                    style={{
                      background: `${card.color}15`,
                      color: card.badgeColor,
                      borderColor: `${card.color}30`,
                    }}
                  >
                    {card.badge}
                  </span>
                </div>

                <div className="stat-card-body">
                  <div className="stat-value">{card.value}</div>
                  <div className="stat-label">{card.label}</div>
                  <div className="stat-subtext">{card.subtext}</div>
                </div>

                <div className="stat-card-footer">
                  <span>View Details</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </TiltCard>
          );
        })}
      </div>
    </section>
  );
};

export default HealthOverview;
