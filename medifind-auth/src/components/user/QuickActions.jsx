import React from 'react';
import { motion } from 'framer-motion';
import { Stethoscope, Building2, AlertTriangle, Calendar, Bot, ArrowUpRight } from 'lucide-react';
import TiltCard from './TiltCard';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

const QuickActions = ({
  onNavigateDoctors,
  onNavigateHospitals,
  onNavigateAppointments,
  onOpenEmergency,
  onOpenAI
}) => {
  const actions = [
    {
      id: 'doctor',
      title: 'Find Doctor',
      desc: 'Browse top specialists & book instant consultations',
      icon: Stethoscope,
      iconColor: '#4285F4',
      bgGlow: 'rgba(2, 132, 199, 0.12)',
      tag: 'Specialists',
      onClick: onNavigateDoctors,
    },
    {
      id: 'hospital',
      title: 'Find Hospital',
      desc: 'Explore accredited hospitals with live bed tracking',
      icon: Building2,
      iconColor: '#34A853',
      bgGlow: 'rgba(13, 148, 136, 0.12)',
      tag: 'Live Beds',
      onClick: onNavigateHospitals,
    },
    {
      id: 'emergency',
      title: 'Emergency Help',
      desc: '24/7 emergency care, ambulance & direct helpline',
      icon: AlertTriangle,
      iconColor: '#EA4335',
      bgGlow: 'rgba(239, 68, 68, 0.14)',
      tag: '24/7 SOS',
      isEmergency: true,
      onClick: onOpenEmergency,
    },
    {
      id: 'appointments',
      title: 'My Bookings',
      desc: 'Manage upcoming consultations & download verified slips',
      icon: Calendar,
      iconColor: '#8b5cf6',
      bgGlow: 'rgba(139, 92, 246, 0.12)',
      tag: 'Schedules',
      onClick: onNavigateAppointments,
    },
    {
      id: 'ai',
      title: 'Ask AI Assistant',
      desc: 'Get instant health information & specialty triage',
      icon: Bot,
      iconColor: '#FBBC05',
      bgGlow: 'rgba(245, 158, 11, 0.14)',
      tag: 'Smart Triage',
      onClick: onOpenAI,
    },
  ];

  return (
    <section className="user-section quick-actions-section">
      <div className="user-section-header">
        <div className="header-badge">QUICK HEALTHCARE SERVICES</div>
        <h2 className="section-title">What do you need today?</h2>
        <p className="section-desc">Access primary healthcare tools, emergency assistance, and consultation management in one click.</p>
      </div>

      <motion.div
        className="quick-actions-grid"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-50px' }}
      >
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <motion.div key={act.id} variants={itemVariants}>
              <TiltCard
                className={`quick-action-card ${act.isEmergency ? 'is-emergency' : ''}`}
                glowColor={act.bgGlow}
                maxTilt={5}
                scale={1.03}
                onClick={act.onClick}
              >
                <div className="action-card-top">
                  <div
                    className="action-icon-wrap"
                    style={{ background: act.bgGlow, color: act.iconColor }}
                  >
                    <Icon size={24} />
                  </div>
                  <span className="action-tag">{act.tag}</span>
                </div>

                <div className="action-card-body">
                  <h3 className="action-title">{act.title}</h3>
                  <p className="action-desc">{act.desc}</p>
                </div>

                <div className="action-card-footer">
                  <span className="action-cta">
                    Open <ArrowUpRight size={15} />
                  </span>
                </div>
              </TiltCard>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
};

export default QuickActions;
