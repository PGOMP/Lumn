import React from 'react';

/**
 * React Bits style StarBorder: revolving glowing beam hugging pill/card outlines.
 */
export default function StarBorder({
  as: Component = 'div',
  color = '#6366f1',
  speed = 5,
  radiusClass = 'rounded-full',
  className = '',
  innerClassName = '',
  active = true,
  children,
  ...rest
}) {
  return (
    <Component
      className={`relative inline-flex overflow-hidden p-[1px] ${radiusClass} ${className}`}
      {...rest}
    >
      {active && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[100%]"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, transparent 275deg, ${color} 325deg, #ffffff 345deg, transparent 360deg)`,
            animation: `starOrbit ${speed}s linear infinite`,
          }}
        />
      )}
      <div className={`relative z-10 w-full ${radiusClass} ${innerClassName}`}>{children}</div>
    </Component>
  );
}
