import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Building2, CalendarCheck, Navigation, Activity, Bot, Sparkles } from 'lucide-react';
import TiltCard from './TiltCard';

const VALUE_POINTS = [
  {
    icon: ShieldCheck,
    title: 'Verified Medical Specialists',
    desc: 'Every doctor profile is authenticated through medical council verification and patient reviews.',
    color: '#4285F4',
    bg: 'rgba(2, 132, 199, 0.1)',
  },
  {
    icon: Building2,
    title: 'Accredited Hospital Network',
    desc: 'Direct integration with verified multispecialty and emergency healthcare facilities.',
    color: '#34A853',
    bg: 'rgba(13, 148, 136, 0.1)',
  },
  {
    icon: CalendarCheck,
    title: 'Instant Booking & Digital Slips',
    desc: 'Reserve confirmed consultation slots with printable doctor-approved medical slips.',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.1)',
  },
  {
    icon: Navigation,
    title: 'Location-Aware Healthcare',
    desc: 'Accurate geospatial matching finds the nearest doctors and emergency clinics in seconds.',
    color: '#FBBC05',
    bg: 'rgba(245, 158, 11, 0.1)',
  },
  {
    icon: Activity,
    title: 'Live Bed & Emergency Status',
    desc: 'Real-time monitoring of available hospital beds and active 24/7 trauma triage units.',
    color: '#EA4335',
    bg: 'rgba(239, 68, 68, 0.1)',
  },
  {
    icon: Bot,
    title: 'AI Healthcare Triage',
    desc: 'Smart conversational guidance to help identify relevant specialties before booking.',
    color: '#34A853',
    bg: 'rgba(16, 185, 129, 0.1)',
  },
];

const WhyMediFind = () => {
  return (
    <section className="user-section why-medifind-section">
      <div className="user-section-header">
        <div className="header-badge">
          <Sparkles size={13} /> TRUST & EXCELLENCE
        </div>
        <h2 className="section-title">Why Choose MediFind?</h2>
        <p className="section-desc">We bridge patients with accredited healthcare providers through transparent, real-time technology.</p>
      </div>

      <div className="why-medifind-grid">
        {VALUE_POINTS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <TiltCard
              key={idx}
              className="why-card-3d"
              glowColor={item.bg}
              maxTilt={3.5}
              scale={1.015}
            >
              <div className="why-card-inner">
                <div
                  className="why-icon-box"
                  style={{ background: item.bg, color: item.color }}
                >
                  <Icon size={22} />
                </div>
                <h3 className="why-title">{item.title}</h3>
                <p className="why-desc">{item.desc}</p>
              </div>
            </TiltCard>
          );
        })}
      </div>
    </section>
  );
};

export default WhyMediFind;
