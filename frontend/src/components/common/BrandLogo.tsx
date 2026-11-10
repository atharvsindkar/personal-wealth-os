import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-9 h-9' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Personal Wealth OS Logo"
    >
      <rect width="64" height="64" rx="16" fill="#0F172A" />
      <rect x="13" y="14" width="17" height="15" rx="4.5" fill="#10B981" />
      <rect x="34" y="14" width="17" height="15" rx="4.5" fill="#3B82F6" />
      <rect
        x="13"
        y="33"
        width="38"
        height="17"
        rx="5"
        fill="#FFFFFF"
        fillOpacity="0.1"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <path
        d="M27 37.5H37M27 41H35.5M30.5 37.5C33.8 37.5 33.8 43 30 43H27L34.5 47.5"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
