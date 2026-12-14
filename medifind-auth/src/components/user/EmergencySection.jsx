import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, PhoneCall, ShieldAlert, Building2, MapPin, Activity, ArrowRight } from 'lucide-react';
import TiltCard from './TiltCard';

const EmergencySection = ({
  hospitals = [],
  onOpenEmergencyModal,
  onNavigateHospitals
}) => {
  const emergencyHospitals = hospitals.filter(h => h.emergencyService || h.emergencyAvailable);
  const nearestEmergency = emergencyHospitals[0];

  return (
    <section className="user-section emergency-fast-section">
      <div className="emergency-banner-card">
        <div className="emergency-banner-bg-orb" />

        <div className="emergency-banner-grid">
          {/* Left Text & Actions */}
          <div className="emergency-banner-content">
            <div className="emergency-badge-pulse">
              <span className="pulse-ping" />
              <AlertTriangle size={15} />
              <span>CRITICAL HEALTHCARE RESPONSE</span>
            </div>

            <h2 className="emergency-title">Need Immediate Emergency Care?</h2>

            <p className="emergency-desc">
              Access 24/7 trauma centers, check live emergency bed availability, and connect with instant dispatch ambulance helplines.
            </p>

            <div className="emergency-actions-row">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="btn-emergency-call"
                onClick={onOpenEmergencyModal}
              >
                <AlertTriangle size={18} />
                <span>Emergency Help Center</span>
              </motion.button>

              <a href="tel:112" className="btn-emergency-hotline">
                <PhoneCall size={17} />
                <span>Call 112 Hotline</span>
              </a>
            </div>
          </div>

          {/* Right Highlight Box */}
          <div className="emergency-stats-column">
            {nearestEmergency ? (
              <TiltCard
                className="emergency-facility-card"
                glowColor="rgba(239, 68, 68, 0.25)"
                maxTilt={4}
              >
                <div className="emergency-fac-header">
                  <div className="fac-icon-wrap">
                    <Activity size={20} color="#EA4335" />
                  </div>
                  <div>
                    <span className="fac-label">Nearest 24/7 Center</span>
                    <h4 className="fac-name">{nearestEmergency.hospitalName || nearestEmergency.name}</h4>
                  </div>
                </div>

                <div className="fac-meta-list">
                  <div className="fac-meta-item">
                    <MapPin size={14} color="#EA4335" />
                    <span>{nearestEmergency.address?.city || nearestEmergency.city || 'Local Emergency Center'}</span>
                  </div>
                  <div className="fac-meta-item">
                    <Activity size={14} color="#34A853" />
                    <span>
                      <strong>{nearestEmergency.availableBeds ?? 15} Beds</strong> Ready for Triage
                    </span>
                  </div>
                </div>

                <button
                  className="fac-explore-btn"
                  onClick={onNavigateHospitals}
                >
                  <span>View All Emergency Hospitals ({emergencyHospitals.length})</span>
                  <ArrowRight size={14} />
                </button>
              </TiltCard>
            ) : (
              <div className="emergency-quick-numbers-card">
                <h4>Emergency Helplines (India)</h4>
                <div className="quick-numbers-list">
                  <div className="quick-num-item">
                    <span>National Emergency</span>
                    <strong>112</strong>
                  </div>
                  <div className="quick-num-item">
                    <span>Medical Ambulance</span>
                    <strong>108 / 102</strong>
                  </div>
                  <div className="quick-num-item">
                    <span>Women Helpline</span>
                    <strong>1091</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmergencySection;
