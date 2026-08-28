import React from 'react';
import { motion } from 'framer-motion';
import { Stethoscope, ShieldCheck, Building2, BedDouble, ArrowRight, Sparkles, MapPin } from 'lucide-react';
import TiltCard from './TiltCard';

const UserHomeHero = ({
  user,
  greeting = 'Good Morning',
  onExploreDoctors,
  onExploreHospitals,
  onOpenEmergency,
  totalDoctors = 0,
  totalHospitals = 0,
  totalBeds = 0
}) => {
  const firstName = user?.name ? user.name.split(' ')[0] : 'User';

  return (
    <section className="user-hero-container">
      <div className="user-hero-grid">
        {/* Left Content */}
        <motion.div
          className="user-hero-content"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <div className="user-hero-badge">
            <span className="user-hero-badge-pulse" />
            <Sparkles size={14} className="user-hero-badge-icon" />
            <span>{greeting}, {firstName} 👋</span>
          </div>

          <h1 className="user-hero-title">
            Find the Right <br />
            <span className="gradient-text">Doctor & Hospital</span> <br />
            Near You
          </h1>

          <p className="user-hero-subtitle">
            Book appointments with top-rated medical specialists, discover verified hospitals with live bed availability, and experience smarter healthcare management.
          </p>

          <div className="user-hero-actions">
            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="user-btn-primary"
              onClick={onExploreDoctors}
            >
              <Stethoscope size={18} />
              <span>Find Doctors</span>
              <ArrowRight size={16} />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="user-btn-secondary"
              onClick={onExploreHospitals}
            >
              <Building2 size={18} />
              <span>Explore Hospitals</span>
            </motion.button>
          </div>

          {/* Micro Trust Stats */}
          <div className="user-hero-stats">
            <div className="user-stat-item">
              <span className="user-stat-number">{totalDoctors > 0 ? `${totalDoctors}+` : '100%'}</span>
              <span className="user-stat-label">Verified Specialists</span>
            </div>
            <div className="user-stat-divider" />
            <div className="user-stat-item">
              <span className="user-stat-number">{totalHospitals > 0 ? `${totalHospitals}+` : '24/7'}</span>
              <span className="user-stat-label">Network Hospitals</span>
            </div>
            <div className="user-stat-divider" />
            <div className="user-stat-item">
              <span className="user-stat-number">Instant</span>
              <span className="user-stat-label">Digital Slips</span>
            </div>
          </div>
        </motion.div>

        {/* Right 3D Visual Stage */}
        <motion.div
          className="user-hero-visual-stage"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
        >
          <div className="hero-3d-scene">
            {/* Background Glow Orb */}
            <div className="hero-3d-glow" />

            {/* Central 3D Card */}
            <TiltCard
              maxTilt={6}
              scale={1.02}
              className="hero-main-card-3d"
              glowColor="rgba(13, 148, 136, 0.2)"
            >
              <div className="hero-card-inner">
                <div className="hero-card-header">
                  <div className="hero-icon-bubble">
                    <Stethoscope size={28} color="#0d9488" />
                  </div>
                  <div className="hero-verified-tag">
                    <ShieldCheck size={14} color="#059669" />
                    <span>Accredited Network</span>
                  </div>
                </div>

                <div className="hero-card-body">
                  <h3>Trusted Healthcare</h3>
                  <p>Quality medical consultation & real-time hospital discovery at your fingertips.</p>
                </div>

                <div className="hero-card-footer">
                  <div className="hero-mini-avatar-stack">
                    <span className="avatar-chip">👨‍⚕️</span>
                    <span className="avatar-chip">👩‍⚕️</span>
                    <span className="avatar-chip">🏥</span>
                  </div>
                  <span className="hero-active-status">● Live Available</span>
                </div>
              </div>
            </TiltCard>

            {/* Floating 3D Badge 1 - Verified Doctors */}
            <motion.div
              className="floating-card-3d badge-doctors"
              animate={{
                y: [-6, 6, -6],
                rotateZ: [-1, 1.5, -1],
              }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <div className="floating-badge-content">
                <div className="floating-badge-icon doc-bg">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <strong>Verified Doctors</strong>
                  <small>Licensed & Board Certified</small>
                </div>
              </div>
            </motion.div>

            {/* Floating 3D Badge 2 - Nearby Hospitals */}
            <motion.div
              className="floating-card-3d badge-hospitals"
              animate={{
                y: [6, -6, 6],
                rotateZ: [1, -1.5, 1],
              }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 0.5,
              }}
            >
              <div className="floating-badge-content">
                <div className="floating-badge-icon hosp-bg">
                  <Building2 size={18} />
                </div>
                <div>
                  <strong>Nearby Hospitals</strong>
                  <small>Emergency 24/7 Ready</small>
                </div>
              </div>
            </motion.div>

            {/* Floating 3D Badge 3 - Available Beds */}
            <motion.div
              className="floating-card-3d badge-beds"
              animate={{
                y: [-5, 7, -5],
                rotateZ: [-1.2, 1.2, -1.2],
              }}
              transition={{
                duration: 5.5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 1,
              }}
            >
              <div className="floating-badge-content">
                <div className="floating-badge-icon bed-bg">
                  <BedDouble size={18} />
                </div>
                <div>
                  <strong>Live Bed Status</strong>
                  <small>{totalBeds > 0 ? `${totalBeds} Beds Ready` : 'Real-time Tracking'}</small>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default UserHomeHero;
