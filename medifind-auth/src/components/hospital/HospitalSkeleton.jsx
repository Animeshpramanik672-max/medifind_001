import React from 'react';
import './HospitalCard.css';

const HospitalSkeleton = ({ count = 6 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="hosp-card hosp-skeleton-card" aria-hidden="true">
          {/* Skeleton Hero Image */}
          <div className="hosp-skeleton-hero hosp-shimmer" />

          {/* Skeleton Body */}
          <div className="hosp-card-body">
            {/* Title & Badge */}
            <div className="hosp-skeleton-line title hosp-shimmer" />
            
            {/* Location */}
            <div className="hosp-skeleton-line loc hosp-shimmer" />

            {/* Meta Row */}
            <div className="hosp-skeleton-meta-row">
              <div className="hosp-skeleton-pill hosp-shimmer" />
              <div className="hosp-skeleton-pill hosp-shimmer" />
            </div>

            {/* Tags */}
            <div className="hosp-skeleton-tags">
              <div className="hosp-skeleton-tag hosp-shimmer" />
              <div className="hosp-skeleton-tag hosp-shimmer" />
              <div className="hosp-skeleton-tag hosp-shimmer" />
            </div>

            {/* Buttons Footer */}
            <div className="hosp-skeleton-footer">
              <div className="hosp-skeleton-btn hosp-shimmer" />
              <div className="hosp-skeleton-icon-btn hosp-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </>
  );
};

export default HospitalSkeleton;
