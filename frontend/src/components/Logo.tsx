import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  variant?: 'light' | 'dark';
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  variant = 'dark',
  className = '',
}) => {
  const sizeMap = {
    sm: { icon: 30, text: 'text-base', sub: 'text-[9px]' },
    md: { icon: 40, text: 'text-lg', sub: 'text-[10px]' },
    lg: { icon: 52, text: 'text-2xl', sub: 'text-xs' },
    xl: { icon: 68, text: 'text-3xl', sub: 'text-sm' },
  };

  const currentSize = sizeMap[size];
  const isLight = variant === 'light';

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Precision Medical Symbol: Shield + Red Crescent Cross + ECG Life Pulse + Bridge Node */}
      <svg
        width={currentSize.icon}
        height={currentSize.icon}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm transition-transform duration-200 hover:scale-105"
      >
        <defs>
          <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0A2540" />
            <stop offset="100%" stopColor="#034B75" />
          </linearGradient>
          <linearGradient id="crossGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id="cyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#DC2626" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* Outer Shield Hexagon - Emergency Protection */}
        <path
          d="M50 4L88 18V48C88 72 71 91 50 96C29 91 12 72 12 48V18L50 4Z"
          fill="url(#shieldGrad)"
          stroke="#0284C7"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Subtle Shield Inset Border */}
        <path
          d="M50 10L82 22V48C82 68 67 85 50 89C33 85 18 68 18 48V22L50 10Z"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1"
          strokeOpacity="0.35"
        />

        {/* Bold Medical Emergency Cross */}
        <g filter="url(#glow)">
          <path
            d="M42 24H58V40H74V56H58V72H42V56H26V40H42V24Z"
            fill="url(#crossGrad)"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>

        {/* ECG Vital Heartbeat Lifeline ("Jeevan") crossing through center */}
        <path
          d="M20 48H36L40 40L46 58L52 38L56 52L60 48H80"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Glowing GPS Geolocation Beacon / Bridge Node ("Setu") */}
        <circle cx="50" cy="48" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="50" cy="48" r="8" fill="none" stroke="#38BDF8" strokeWidth="1" strokeDasharray="2 2" opacity="0.8" />
      </svg>

      {/* Brand Typography */}
      {showText && (
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 leading-none">
            <span
              className={`font-black tracking-tight ${currentSize.text} ${
                isLight ? 'text-white' : 'text-slate-900'
              }`}
            >
              JEEVANSETU
            </span>
            <span className="font-extrabold text-[10px] px-1.5 py-0.5 rounded bg-brand-600 text-white shadow-xs tracking-wider">
              AI
            </span>
          </div>
          <span
            className={`font-bold tracking-wider uppercase mt-1 ${currentSize.sub} ${
              isLight ? 'text-brand-300' : 'text-brand-700'
            }`}
          >
            Emergency Health Grid
          </span>
        </div>
      )}
    </div>
  );
};
