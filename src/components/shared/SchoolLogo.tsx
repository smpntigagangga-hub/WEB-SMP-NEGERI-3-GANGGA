import React from 'react';
import { sanitizeUrl } from '../../core/validators';

interface SchoolLogoProps {
  logoUrl?: string;
  schoolName: string;
  level: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SchoolLogo: React.FC<SchoolLogoProps> = ({
  logoUrl,
  schoolName,
  level,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const safeLogo = logoUrl ? sanitizeUrl(logoUrl) : '';

  if (safeLogo && safeLogo !== '#') {
    return (
      <img
        src={safeLogo}
        alt={`Logo ${schoolName}`}
        referrerPolicy="no-referrer"
        className={`${dim} rounded-lg object-contain bg-white border border-slate-200 p-1 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} rounded-lg flex items-center justify-center shrink-0 text-white font-bold shadow-xs`}
      style={{ backgroundColor: 'var(--school-primary)' }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
        <path
          d="M18 4L31 10.5L18 17L5 10.5L18 4Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M9 13V23C9 26.5 13 29.5 18 31C23 29.5 27 26.5 27 23V13"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="18"
          y="24.5"
          textAnchor="middle"
          fill="currentColor"
          fontSize="7.5"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {level.slice(0, 3)}
        </text>
      </svg>
    </div>
  );
};
