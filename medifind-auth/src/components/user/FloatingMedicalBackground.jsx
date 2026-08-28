import React from 'react';

/**
 * FloatingMedicalBackground
 * CSS-only floating background elements with subtle opacity & gentle float animation.
 * Respects prefers-reduced-motion and does not capture pointer events.
 */
const FloatingMedicalBackground = () => {
  return (
    <div className="user-floating-bg" aria-hidden="true">
      <div className="user-bg-orb orb-1" />
      <div className="user-bg-orb orb-2" />
      <div className="user-bg-orb orb-3" />
      
      {/* Floating Medical Icons */}
      <span className="user-bg-icon icon-plus-1">+</span>
      <span className="user-bg-icon icon-plus-2">+</span>
      <span className="user-bg-icon icon-heart">♥</span>
      <span className="user-bg-icon icon-dna">🧬</span>
      <span className="user-bg-icon icon-cross">✚</span>
      <span className="user-bg-icon icon-hospital">🏥</span>
      <span className="user-bg-icon icon-pulse">⚡</span>
    </div>
  );
};

export default FloatingMedicalBackground;
