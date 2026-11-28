import React from 'react';

interface FaultNovaLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
}

export const FaultNovaLogo: React.FC<FaultNovaLogoProps> = ({
  size = 'sm',
  showText = true,
  showTagline = false,
  className = '',
}) => {
  const sizeMap = {
    xs: { icon: 'w-4 h-4', box: 'w-4 h-4', text: 'text-xs', mark: 16 },
    sm: { icon: 'w-5 h-5', box: 'w-5 h-5', text: 'text-xs', mark: 20 },
    md: { icon: 'w-7 h-7', box: 'w-7 h-7', text: 'text-sm', mark: 28 },
    lg: { icon: 'w-10 h-10', box: 'w-10 h-10', text: 'text-lg', mark: 40 },
  };

  const dim = sizeMap[size];

  return (
    <div className={`flex items-center gap-2 select-none shrink-0 ${className}`}>
      {/* Abstract Emblem: Connected Node Signal + Central Nova Spark */}
      <div
        className={`${dim.box} rounded-md bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-500/40 flex items-center justify-center shadow-sm shadow-emerald-950/50 shrink-0 relative overflow-hidden group`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={dim.icon}
        >
          {/* Diagnostic Pulse Path */}
          <path
            d="M6 16h5l3-5 5 10 3-5h4"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Signal Node */}
          <circle cx="6" cy="16" r="1.5" fill="#34D399" />
          <circle cx="26" cy="16" r="1.5" fill="#34D399" />
          {/* Nova Burst Star */}
          <path
            d="M16 6c0 3.5 1.5 5 5 5-3.5 0-5 1.5-5 5 0-3.5-1.5-5-5-5 3.5 0 5-1.5 5-5z"
            fill="#34D399"
          />
          <circle cx="16" cy="11" r="1" fill="#FFFFFF" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span
            className={`font-bold tracking-tight text-slate-100 ${dim.text} hover:text-emerald-400 transition-colors whitespace-nowrap leading-none`}
          >
            Fault<span className="text-emerald-400">Nova</span>
          </span>
          {showTagline && (
            <span className="text-[10px] text-slate-400 font-mono tracking-tight mt-0.5">
              Discover Failures. Build Resilience.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
