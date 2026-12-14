import React from 'react';
import { Plus, Activity, Building2, Heart, Shield, Stethoscope, Sparkles } from 'lucide-react';

const FloatingMedicalBackground = () => {
  const particles = [
    { icon: Building2, top: '8%', left: '4%', size: 34, duration: 18, delay: 0, opacity: 0.08, color: '#4285F4' },
    { icon: Plus, top: '22%', right: '6%', size: 28, duration: 22, delay: 1, opacity: 0.09, color: '#34A853' },
    { icon: Activity, top: '48%', left: '5%', size: 32, duration: 20, delay: 3, opacity: 0.08, color: '#4285F4' },
    { icon: Heart, top: '65%', right: '7%', size: 28, duration: 24, delay: 2, opacity: 0.07, color: '#f43f5e' },
    { icon: Shield, top: '82%', left: '10%', size: 30, duration: 19, delay: 4, opacity: 0.07, color: '#8b5cf6' },
    { icon: Stethoscope, top: '16%', left: '68%', size: 28, duration: 21, delay: 5, opacity: 0.07, color: '#4285F4' },
    { icon: Sparkles, top: '78%', right: '14%', size: 24, duration: 17, delay: 2, opacity: 0.09, color: '#4285F4' },
  ];

  return (
    <div
      className="hosp-floating-medical-bg"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
      }}
      aria-hidden="true"
    >
      {/* Subtle Glowing Background Light Blobs */}
      <div className="hosp-ambient-orb orb-1" />
      <div className="hosp-ambient-orb orb-2" />
      <div className="hosp-ambient-orb orb-3" />

      {/* Floating Medical Icons */}
      {particles.map((p, index) => {
        const IconComponent = p.icon;
        return (
          <div
            key={index}
            className="floating-hosp-particle"
            style={{
              position: 'absolute',
              top: p.top,
              left: p.left,
              right: p.right,
              color: p.color,
              opacity: p.opacity,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              transform: 'translateZ(0)',
            }}
          >
            <IconComponent size={p.size} strokeWidth={1.75} />
          </div>
        );
      })}
    </div>
  );
};

export default FloatingMedicalBackground;
