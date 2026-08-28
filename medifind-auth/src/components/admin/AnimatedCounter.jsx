import React, { useState, useEffect, useRef } from 'react';

/**
 * AnimatedCounter - Eased numeric counter for dynamic stats
 */
const AnimatedCounter = ({
  value = 0,
  duration = 1000,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatter = (v) => v.toLocaleString(),
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const startValRef = useRef(0);
  const startTimeRef = useRef(null);
  const rafRef = useRef(null);

  const numTarget = typeof value === 'number' ? value : parseFloat(value) || 0;

  useEffect(() => {
    const startValue = displayValue;
    startValRef.current = startValue;
    startTimeRef.current = null;

    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const step = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);
      const easedProgress = easeOutExpo(progress);

      const current = startValue + (numTarget - startValue) * easedProgress;
      setDisplayValue(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplayValue(numTarget);
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [numTarget, duration]);

  const formattedNumber = decimals > 0
    ? displayValue.toFixed(decimals)
    : Math.round(displayValue);

  return (
    <span className="admin-counter-number">
      {prefix}
      {formatter ? formatter(formattedNumber) : formattedNumber}
      {suffix}
    </span>
  );
};

export default AnimatedCounter;
