import React from 'react';
import { Activity, Plus, Shield, Stethoscope, Heart, Building2 } from 'lucide-react';

/**
 * FloatingMedicalBg - Subtle, lightweight 3D ambient floating background
 * Zero performance overhead using hardware-accelerated CSS keyframe transforms.
 */
const FloatingMedicalBg = () => {
  const elements = [
    { Icon: Plus, size: 28, top: '10%', left: '8%', delay: '0s', duration: '18s', rotate: '360deg' },
    { Icon: Activity, size: 36, top: '22%', left: '86%', delay: '2s', duration: '22s', rotate: '-180deg' },
    { Icon: Heart, size: 26, top: '65%', left: '5%', delay: '4s', duration: '20s', rotate: '90deg' },
    { Icon: Stethoscope, size: 32, top: '78%', left: '88%', delay: '1s', duration: '24s', rotate: '-360deg' },
    { Icon: Shield, size: 30, top: '45%', left: '92%', delay: '3s', duration: '26s', rotate: '180deg' },
    { Icon: Building2, size: 34, top: '88%', left: '42%', delay: '5s', duration: '28s', rotate: '-90deg' },
    { Icon: Plus, size: 22, top: '35%', left: '48%', delay: '2.5s', duration: '25s', rotate: '270deg' },
  ];

  return (
    <div
      className="admin-floating-bg-container"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 0,
      }}
    >
      {elements.map((item, idx) => {
        const IconComponent = item.Icon;
        return (
          <div
            key={idx}
            className="floating-medical-particle"
            style={{
              position: 'absolute',
              top: item.top,
              left: item.left,
              animationDelay: item.delay,
              animationDuration: item.duration,
              color: 'rgba(56, 189, 248, 0.07)',
            }}
          >
            <IconComponent size={item.size} />
          </div>
        );
      })}
    </div>
  );
};

export default FloatingMedicalBg;
