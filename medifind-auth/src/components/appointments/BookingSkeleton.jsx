import React from 'react';

const BookingSkeleton = () => {
  return (
    <div className="appointments-container" style={{ padding: '1rem 0' }}>
      {/* Header skeleton */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div style={{ width: '260px' }}>
          <div className="appt-skeleton-pulse" style={{ height: '20px', width: '120px', marginBottom: '8px' }} />
          <div className="appt-skeleton-pulse" style={{ height: '32px', width: '220px', marginBottom: '6px' }} />
          <div className="appt-skeleton-pulse" style={{ height: '16px', width: '280px' }} />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <div className="appt-skeleton-pulse" style={{ height: '38px', width: '140px', borderRadius: '10px' }} />
          <div className="appt-skeleton-pulse" style={{ height: '38px', width: '90px', borderRadius: '10px' }} />
        </div>
      </div>

      {/* Summary grid skeleton */}
      <div className="booking-summary-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="appt-skeleton-pulse" style={{ height: '84px', borderRadius: '16px' }} />
        ))}
      </div>

      {/* Card skeleton */}
      <div className="appt-skeleton-pulse" style={{ height: '340px', borderRadius: '20px', marginBottom: '1.5rem' }} />

      {/* Bottom skeletons */}
      <div className="appt-skeleton-pulse" style={{ height: '100px', borderRadius: '18px', marginBottom: '1.5rem' }} />
    </div>
  );
};

export default BookingSkeleton;
