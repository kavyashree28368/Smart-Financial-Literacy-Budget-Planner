import React from 'react';

export function BrandLogo({ size = 44 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center rounded-2xl bg-[#E3F5EC] dark:bg-emerald-950/60 border border-[#2E9E7A]/25 shadow-sm shrink-0"
      aria-label="Smart Financial Literacy & Budget Planner Logo"
    >
      <svg
        viewBox="0 0 48 48"
        className="w-7 h-7"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Rupee Note */}
        <rect
          x="5"
          y="12"
          width="32"
          height="20"
          rx="4"
          fill="#2E9E7A"
          stroke="#1D7A5C"
          strokeWidth="1.5"
        />
        <rect x="8.5" y="15.5" width="25" height="13" rx="2" stroke="#E3F5EC" strokeWidth="1.2" />
        {/* Rupee Symbol */}
        <path
          d="M17 18.5H24M17 21.5H24M17 18.5C19.5 18.5 21 19.8 21 21.5C21 23.2 19.5 24.3 17 24.3L22 27.5"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Pencil */}
        <path
          d="M32 34L41.5 24.5C42.3 23.7 42.3 22.4 41.5 21.6L39.4 19.5C38.6 18.7 37.3 18.7 36.5 19.5L27 29L25.5 35.5L32 34Z"
          fill="#F59E0B"
          stroke="#0F172A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
