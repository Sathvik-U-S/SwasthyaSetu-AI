import React, { useId } from 'react';

export default function DayNightThemeToggle({ isDark, onToggle, className = 'w-20 h-8' }) {
  const uid = useId().replace(/:/g, '');
  const stars = [
    { left: '48%', top: '18%', size: 4, delay: '0.1s' },
    { left: '62%', top: '14%', size: 2.5, delay: '0.7s' },
    { left: '74%', top: '26%', size: 4.5, delay: '1.2s' },
    { left: '40%', top: '34%', size: 2.5, delay: '0.4s' },
    { left: '56%', top: '40%', size: 3, delay: '1.6s' },
    { left: '68%', top: '44%', size: 2.5, delay: '0.9s' },
    { left: '84%', top: '16%', size: 2.5, delay: '1.9s' },
  ];

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
      onClick={onToggle}
      className={`relative rounded-full overflow-hidden cursor-pointer select-none border border-black/10 dark:border-white/15 shadow-inner focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] transition-shadow duration-500 shrink-0 ${className}`}
    >
      {/* Day Sky Gradient */}
      <div
        className="absolute inset-0 transition-opacity duration-1000 ease-out"
        style={{
          background: 'linear-gradient(135deg, #D05218 0%, #FF8C24 100%)',
          opacity: isDark ? 0 : 1,
        }}
      />

      {/* Night Sky Gradient */}
      <div
        className="absolute inset-0 transition-opacity duration-1000 ease-out"
        style={{
          background: 'linear-gradient(135deg, #19138D 0%, #324CEF 100%)',
          opacity: isDark ? 1 : 0,
        }}
      />

      {/* Twinkling Night Stars */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000 ease-out"
        style={{ opacity: isDark ? 1 : 0 }}
      >
        {stars.map((s, idx) => (
          <span
            key={idx}
            className="night-star-twinkle absolute rounded-full bg-[#FFCC00]"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
              boxShadow: '0 0 6px #FFCC00',
            }}
          />
        ))}
      </div>

      {/* Rising/Setting Golden Sun (Left) */}
      <div
        className="absolute left-2.5 w-5 h-5 rounded-full pointer-events-none transition-all duration-700 ease-out"
        style={{
          background: 'radial-gradient(circle, #FBB03B 25%, #DD6017 100%)',
          boxShadow: '0 0 12px rgba(251, 176, 59, 0.85)',
          top: isDark ? '80%' : '50%',
          opacity: isDark ? 0 : 1,
          transform: isDark ? 'translateY(-50%) scale(0.65)' : 'translateY(-50%) scale(1)',
        }}
      />

      {/* Rising/Setting Crescent Moon (Right) */}
      <div
        className="absolute right-2.5 w-5 h-5 pointer-events-none transition-all duration-700 ease-out"
        style={{
          top: isDark ? '50%' : '80%',
          opacity: isDark ? 1 : 0,
          transform: isDark
            ? 'translateY(-50%) scale(1) rotate(0deg)'
            : 'translateY(-50%) scale(0.65) rotate(-35deg)',
          filter: 'drop-shadow(0 0 6px rgba(255, 204, 0, 0.75))',
        }}
      >
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <path
            d="M22.5 18.8A9.5 9.5 0 0 1 13.2 6.2a9.5 9.5 0 1 0 12.6 12.6c-1.05.32-2.16.48-3.3 0z"
            fill="#FFCC00"
          />
        </svg>
      </div>

      {/* Day Layered SVG Mountain Silhouettes */}
      <svg
        viewBox="0 0 180 64"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-1000 ease-out"
        style={{ opacity: isDark ? 0 : 1 }}
      >
        <defs>
          <linearGradient id={`dayMtnBack-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBA208" />
            <stop offset="100%" stopColor="#E1441D" />
          </linearGradient>
          <linearGradient id={`dayMtnMid-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DD9418" />
            <stop offset="100%" stopColor="#D05218" />
          </linearGradient>
          <linearGradient id={`dayMtnFront-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E1441D" />
            <stop offset="100%" stopColor="#9E2A0E" />
          </linearGradient>
        </defs>
        <path
          d="M0 44 Q 32 22, 68 38 T 135 28 T 180 40 L 180 64 L 0 64 Z"
          fill={`url(#dayMtnBack-${uid})`}
          opacity="0.78"
        />
        <path
          d="M0 50 Q 45 30, 88 45 T 155 34 L 180 44 L 180 64 L 0 64 Z"
          fill={`url(#dayMtnMid-${uid})`}
          opacity="0.9"
        />
        <path
          d="M0 55 Q 35 42, 75 52 T 145 43 T 180 52 L 180 64 L 0 64 Z"
          fill={`url(#dayMtnFront-${uid})`}
        />
      </svg>

      {/* Night Layered SVG Mountain Silhouettes */}
      <svg
        viewBox="0 0 180 64"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-1000 ease-out"
        style={{ opacity: isDark ? 1 : 0 }}
      >
        <defs>
          <linearGradient id={`nightMtnBack-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#936FF6" />
            <stop offset="100%" stopColor="#000786" />
          </linearGradient>
          <linearGradient id={`nightMtnMid-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B4CE6" />
            <stop offset="100%" stopColor="#19138D" />
          </linearGradient>
          <linearGradient id={`nightMtnFront-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A23A8" />
            <stop offset="100%" stopColor="#09064A" />
          </linearGradient>
        </defs>
        <path
          d="M0 44 Q 32 22, 68 38 T 135 28 T 180 40 L 180 64 L 0 64 Z"
          fill={`url(#nightMtnBack-${uid})`}
          opacity="0.78"
        />
        <path
          d="M0 50 Q 45 30, 88 45 T 155 34 L 180 44 L 180 64 L 0 64 Z"
          fill={`url(#nightMtnMid-${uid})`}
          opacity="0.9"
        />
        <path
          d="M0 55 Q 35 42, 75 52 T 145 43 T 180 52 L 180 64 L 0 64 Z"
          fill={`url(#nightMtnFront-${uid})`}
        />
      </svg>

      {/* Sliding Solid White Thumb */}
      <span
        className="absolute top-1 bottom-1 aspect-square rounded-full bg-white shadow-md transition-all duration-700 ease-out z-10"
        style={{
          left: isDark ? '4px' : 'calc(100% - 4px)',
          transform: isDark ? 'translateX(0%)' : 'translateX(-100%)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.28)',
        }}
      />
    </button>
  );
}
