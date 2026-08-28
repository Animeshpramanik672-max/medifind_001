import React from 'react';
import { Star, Award, CheckCircle, Clock, DollarSign, ThumbsUp } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';

const DoctorPerformance = ({ performance = {} }) => {
  const rating = performance.rating || 4.9;
  const totalReviews = performance.totalReviews || 18;
  const completionRate = performance.completionRate || 92;
  const satisfactionScore = performance.satisfactionScore || 98;
  const responseTime = performance.responseTime || '< 15 mins';

  return (
    <div className="doctor-panel-card">
      <div className="doctor-panel-header">
        <div>
          <h3>Doctor Performance Summary</h3>
          <p>Key clinical satisfaction metrics and consultation fulfillment benchmarks.</p>
        </div>
        <span className="doctor-panel-badge emerald">
          Top Rated Practitioner
        </span>
      </div>

      <div className="doctor-performance-grid">
        {/* Rating Card */}
        <div className="performance-stat-box">
          <div className="perf-icon-wrap amber">
            <Star size={22} />
          </div>
          <div className="perf-data">
            <div className="perf-score-stars">
              <span className="perf-main-num">{rating}</span>
              <div className="star-icons">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={14}
                    fill={i < Math.floor(rating) ? '#f59e0b' : 'none'}
                    color="#f59e0b"
                  />
                ))}
              </div>
            </div>
            <span className="perf-sub">{totalReviews} Verified Patient Reviews</span>
          </div>
        </div>

        {/* Completion Rate Progress */}
        <div className="performance-stat-box">
          <div className="perf-icon-wrap blue">
            <CheckCircle size={22} />
          </div>
          <div className="perf-data" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="perf-label">Appointment Fulfillment</span>
              <strong>{completionRate}%</strong>
            </div>
            <div className="perf-progress-bar">
              <div
                className="perf-progress-fill blue"
                style={{ width: `${completionRate}%` }}
              />
            </div>
            <span className="perf-sub">On-time consultation completion</span>
          </div>
        </div>

        {/* Patient Satisfaction */}
        <div className="performance-stat-box">
          <div className="perf-icon-wrap emerald">
            <ThumbsUp size={22} />
          </div>
          <div className="perf-data" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="perf-label">Patient Satisfaction</span>
              <strong>{satisfactionScore}%</strong>
            </div>
            <div className="perf-progress-bar">
              <div
                className="perf-progress-fill emerald"
                style={{ width: `${satisfactionScore}%` }}
              />
            </div>
            <span className="perf-sub">Positive post-consultation feedback</span>
          </div>
        </div>

        {/* Response Speed */}
        <div className="performance-stat-box">
          <div className="perf-icon-wrap purple">
            <Clock size={22} />
          </div>
          <div className="perf-data">
            <span className="perf-main-num" style={{ fontSize: '1.25rem' }}>{responseTime}</span>
            <span className="perf-sub">Average request approval response time</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorPerformance;
