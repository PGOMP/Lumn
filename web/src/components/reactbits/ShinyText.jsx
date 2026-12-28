import React from 'react';

/**
 * React Bits style ShinyText: sleek metallic sheen sweeping across text.
 */
export default function ShinyText({
  text = '',
  disabled = false,
  speed = 4.2,
  className = '',
}) {
  if (disabled) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span
      className={`inline-block bg-clip-text text-transparent ${className}`}
      style={{
        backgroundImage:
          'linear-gradient(110deg, rgba(255,255,255,0.68) 32%, rgba(255,255,255,1) 50%, rgba(255,255,255,0.68) 68%)',
        backgroundSize: '240% 100%',
        animation: `shinySweep ${speed}s linear infinite`,
      }}
    >
      {text}
    </span>
  );
}
