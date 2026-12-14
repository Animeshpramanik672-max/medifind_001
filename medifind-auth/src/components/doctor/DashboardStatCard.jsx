import React from 'react';
import TiltCard from './TiltCard';
import AnimatedCounter from './AnimatedCounter';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const DashboardStatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  prefix = '',
  suffix = '',
  trend,
  trendLabel = 'vs last week',
  color = '#4285F4',
  glowColor = 'rgba(2, 132, 199, 0.15)',
  loading = false,
  onClick,
}) => {
  return (
    <TiltCard
      className="doctor-stat-card-wrap"
      onClick={onClick}
      style={{
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <div
        className="doctor-stat-card"
        style={{
          '--card-glow': glowColor,
          '--card-accent': color,
        }}
      >
        <div className="doctor-stat-top">
          <div className="doctor-stat-info">
            <span className="doctor-stat-title">{title}</span>
            <div className="doctor-stat-value-wrap">
              {loading ? (
                <div className="doctor-stat-skeleton" />
              ) : (
                <h3 className="doctor-stat-value">
                  <AnimatedCounter
                    value={value}
                    prefix={prefix}
                    suffix={suffix}
                  />
                </h3>
              )}
            </div>
          </div>

          <div
            className="doctor-stat-icon-box"
            style={{
              background: `linear-gradient(135deg, ${color}15 0%, ${color}30 100%)`,
              color: color,
              borderColor: `${color}40`,
            }}
          >
            {Icon && <Icon size={24} strokeWidth={2} />}
          </div>
        </div>

        <div className="doctor-stat-footer">
          {trend !== undefined && trend !== null ? (
            <div className={`doctor-stat-trend ${trend >= 0 ? 'positive' : 'negative'}`}>
              {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              <span>{Math.abs(trend)}%</span>
            </div>
          ) : null}
          <span className="doctor-stat-sub">{subtitle || trendLabel}</span>
        </div>
      </div>
    </TiltCard>
  );
};

export default DashboardStatCard;
