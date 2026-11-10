import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-10 h-10' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Personal Wealth OS Logo"
    >
      {/* Neo-Brutalist Sky Shadow */}
      <rect x="10" y="12" width="48" height="44" rx="10" fill="#38BDF8" />
      {/* Acid-Lime Vault Body */}
      <rect
        x="6"
        y="8"
        width="48"
        height="44"
        rx="10"
        fill="#A3E635"
        stroke="#0F172A"
        strokeWidth="3.5"
      />
      {/* Top Vault Bar */}
      <rect x="7" y="18" width="46" height="5" fill="#0F172A" />
      {/* Rupee Symbol (₹) */}
      <path
        d="M22 29H38M22 35H36M28 29C33.5 29 33.5 38 27 38H22L33 47"
        stroke="#0F172A"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Live Sync Dot */}
      <circle
        cx="46"
        cy="13"
        r="3.5"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2"
      />
    </svg>
  );
};
