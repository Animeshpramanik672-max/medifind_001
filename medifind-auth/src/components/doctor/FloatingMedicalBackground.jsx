import React from 'react';
import { Heart, Activity, Stethoscope, Plus, Dna, Shield, Calendar } from 'lucide-react';

const FloatingMedicalBackground = () => {
  const particles = [
    { icon: Plus, top: '8%', left: '4%', size: 36, duration: 18, delay: 0, opacity: 0.08, color: '#4285F4' },
    { icon: Heart, top: '22%', right: '6%', size: 32, duration: 22, delay: 2, opacity: 0.07, color: '#ec4899' },
    { icon: Activity, top: '48%', left: '8%', size: 40, duration: 20, delay: 4, opacity: 0.08, color: '#34A853' },
    { icon: Stethoscope, top: '65%', right: '10%', size: 38, duration: 25, delay: 1, opacity: 0.07, color: '#4285F4' },
    { icon: Dna, top: '82%', left: '15%', size: 34, duration: 24, delay: 3, opacity: 0.07, color: '#8b5cf6' },
    { icon: Shield, top: '15%', left: '60%', size: 30, duration: 19, delay: 5, opacity: 0.06, color: '#4285F4' },
    { icon: Calendar, top: '78%', right: '35%', size: 28, duration: 21, delay: 2, opacity: 0.06, color: '#4285F4' },
  ];

  return (
    <div
      className="doctor-floating-medical-bg"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
      }}
      aria-hidden="true"
    >
      {particles.map((p, index) => {
        const IconComponent = p.icon;
        return (
          <div
            key={index}
            className="floating-doctor-particle"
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
            <IconComponent size={p.size} strokeWidth={1.5} />
          </div>
        );
      })}
    </div>
  );
};

export default FloatingMedicalBackground;
