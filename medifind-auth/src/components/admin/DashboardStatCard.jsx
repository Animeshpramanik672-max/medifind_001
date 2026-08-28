import React from 'react';
import TiltCard from './TiltCard';
import AnimatedCounter from './AnimatedCounter';
import { TrendingUp, TrendingDown } from 'lucide-react';

const colorThemes = {
  blue: {
    gradient: 'linear-gradient(135deg, rgba(2, 132, 199, 0.15), rgba(56, 189, 248, 0.05))',
    glow: 'rgba(56, 189, 248, 0.22)',
    iconBg: 'linear-gradient(135deg, #0284c7, #38bdf8)',
    iconShadow: 'rgba(2, 132, 199, 0.4)',
    border: 'rgba(56, 189, 248, 0.25)',
    textColor: '#38bdf8',
  },
  emerald: {
    gradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(52, 211, 153, 0.05))',
    glow: 'rgba(52, 211, 153, 0.22)',
    iconBg: 'linear-gradient(135deg, #059669, #10b981)',
    iconShadow: 'rgba(16, 185, 129, 0.4)',
    border: 'rgba(52, 211, 153, 0.25)',
    textColor: '#34d399',
  },
  amber: {
    gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(251, 191, 36, 0.05))',
    glow: 'rgba(251, 191, 36, 0.22)',
    iconBg: 'linear-gradient(135deg, #d97706, #f59e0b)',
    iconShadow: 'rgba(245, 158, 11, 0.4)',
    border: 'rgba(251, 191, 36, 0.25)',
    textColor: '#fbbf24',
  },
  purple: {
    gradient: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(168, 85, 247, 0.05))',
    glow: 'rgba(168, 85, 247, 0.22)',
    iconBg: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    iconShadow: 'rgba(139, 92, 246, 0.4)',
    border: 'rgba(168, 85, 247, 0.25)',
    textColor: '#c084fc',
  },
  rose: {
    gradient: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(244, 63, 94, 0.05))',
    glow: 'rgba(244, 63, 94, 0.22)',
    iconBg: 'linear-gradient(135deg, #dc2626, #ef4444)',
    iconShadow: 'rgba(239, 68, 68, 0.4)',
    border: 'rgba(244, 63, 94, 0.25)',
    textColor: '#f87171',
  },
};

const DashboardStatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendLabel = 'vs last month',
  color = 'blue',
  onClick,
  prefix = '',
  suffix = '',
}) => {
  const theme = colorThemes[color] || colorThemes.blue;
  const isPositive = trend && !trend.startsWith('-');

  return (
    <TiltCard
      glowColor={theme.glow}
      onClick={onClick}
      className={`admin-stat-tilt-card ${onClick ? 'cursor-pointer' : ''}`}
      style={{
        background: theme.gradient,
        borderColor: theme.border,
      }}
    >
      <div className="stat-card-inner">
        <div className="stat-card-top">
          <div>
            <span className="stat-card-title">{title}</span>
            <h3 className="stat-card-value">
              <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
            </h3>
          </div>

          <div
            className="stat-card-icon-wrap"
            style={{
              background: theme.iconBg,
              boxShadow: `0 8px 18px -4px ${theme.iconShadow}`,
            }}
          >
            {Icon && <Icon size={22} color="#ffffff" className="floating-stat-icon" />}
          </div>
        </div>

        <div className="stat-card-bottom">
          {trend ? (
            <div className={`stat-trend-badge ${isPositive ? 'trend-up' : 'trend-down'}`}>
              {isPositive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              <span>{trend}</span>
            </div>
          ) : null}

          {subtitle && (
            <span className="stat-card-subtitle" title={subtitle}>
              {subtitle}
            </span>
          )}
        </div>
      </div>
    </TiltCard>
  );
};

export default DashboardStatCard;
