import React, { useRef, useState } from 'react';
import { formatTime } from '../../utils/formatTime.js';

export default function ProgressScrubber({
  positionMs = 0,
  durationMs = 0,
  accentColor = '#3f5eff',
  onSeek,
  className = '',
}) {
  const trackRef = useRef(null);
  const [hoverRatio, setHoverRatio] = useState(null);

  const safeDur = Math.max(0, durationMs);
  const progress = safeDur > 0 ? Math.min(1, Math.max(0, positionMs / safeDur)) : 0;

  const computeRatio = (clientX) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
  };

  const handleClick = (e) => {
    if (!safeDur || !onSeek) return;
    onSeek(computeRatio(e.clientX) * safeDur);
  };

  return (
    <div className={`w-full max-w-[320px] select-none ${className}`}>
      <div
        ref={trackRef}
        onClick={handleClick}
        onMouseMove={(e) => setHoverRatio(computeRatio(e.clientX))}
        onMouseLeave={() => setHoverRatio(null)}
        className="group relative flex h-5 cursor-pointer items-center"
      >
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15 transition-all group-hover:h-[5px]">
          <div
            className="h-full rounded-full transition-[width] duration-100"
            style={{
              width: `${progress * 100}%`,
              background: `linear-gradient(90deg, ${accentColor}, #ffffff)`,
              boxShadow: `0 0 12px ${accentColor}`,
            }}
          />
        </div>

        {safeDur > 0 && hoverRatio !== null && (
          <div
            className="pointer-events-none absolute -top-6 -translate-x-1/2 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-medium text-white/90 ring-1 ring-white/15"
            style={{ left: `${hoverRatio * 100}%` }}
          >
            {formatTime(hoverRatio * safeDur)}
          </div>
        )}
      </div>

      <div className="mt-0.5 flex items-center justify-between text-[11px] font-medium tabular-nums text-white/45">
        <span>{formatTime(positionMs)}</span>
        <span>{safeDur > 0 ? formatTime(safeDur) : '--:--'}</span>
      </div>
    </div>
  );
}
