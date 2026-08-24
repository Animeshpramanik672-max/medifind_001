import React from 'react';

const Loader = ({ size = 24, color = 'var(--color-primary)', label = 'Loading...' }) => {
  const style = {
    width: size,
    height: size,
    border: `3px solid rgba(37,99,235,0.15)`,
    borderTopColor: color,
    borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
    display: 'inline-block',
    flexShrink: 0,
  };

  return (
    <span
      role="status"
      aria-label={label}
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <span style={style} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
};

export default Loader;
