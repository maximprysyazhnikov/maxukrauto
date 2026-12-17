import React, { useId } from 'react';

interface BrandLogoProps {
  brandName: string;
  size?: 'sm' | 'md' | 'lg';
  surface?: 'auto' | 'dark';
  subtitle?: string;
}

const GEAR_PATH =
  'M 7.96 -1.98 L 10.89 -1.53 L 10.89 1.53 L 7.96 1.98 ' +
  'L 7.03 4.22 L 8.79 6.62 L 6.62 8.79 L 4.22 7.03 ' +
  'L 1.98 7.96 L 1.53 10.89 L -1.53 10.89 L -1.98 7.96 ' +
  'L -4.22 7.03 L -6.62 8.79 L -8.79 6.62 L -7.03 4.22 ' +
  'L -7.96 1.98 L -10.89 1.53 L -10.89 -1.53 L -7.96 -1.98 ' +
  'L -7.03 -4.22 L -8.79 -6.62 L -6.62 -8.79 L -4.22 -7.03 ' +
  'L -1.98 -7.96 L -1.53 -10.89 L 1.53 -10.89 L 1.98 -7.96 ' +
  'L 4.22 -7.03 L 6.62 -8.79 L 8.79 -6.62 L 7.03 -4.22 Z ' +
  'M 3.6 0 A 3.6 3.6 0 1 0 -3.6 0 A 3.6 3.6 0 1 0 3.6 0 Z';

export const BrandLogo: React.FC<BrandLogoProps> = ({
  brandName,
  size = 'md',
  surface = 'auto',
  subtitle,
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `logo-bg-${uid}`;
  const gearId = `logo-gear-${uid}`;
  const carId = `logo-car-${uid}`;

  const isMaxUkrAuto = brandName.trim().toUpperCase() === 'MAXUKRAUTO';
  const alwaysDark = surface === 'dark';

  const iconSizeClass =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
        ? 'h-10 w-10'
        : 'h-8 w-8 sm:h-9 sm:w-9 [@media(max-height:520px)]:h-7 [@media(max-height:520px)]:w-7';

  const wordmarkSizeClass =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-xl sm:text-2xl'
        : 'text-base sm:text-lg [@media(max-height:520px)]:text-base';

  return (
    <span className="group inline-flex items-center gap-2.5 sm:gap-3 select-none">
      {/* Precision Machined Gear + Fastback Car Vector Emblem */}
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`${iconSizeClass} shrink-0 drop-shadow-[0_2px_8px_rgba(37,99,235,0.22)]`}
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#050811" />
          </linearGradient>
          <linearGradient id={gearId} x1="-11" y1="-11" x2="11" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#475569" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={carId} x1="6" y1="20" x2="35" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>

        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="9"
          fill={`url(#${bgId})`}
          stroke="#2563EB"
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />

        {/* Rotating gear inside emblem on hover */}
        <g transform="translate(20 16.2)">
          <path
            d={GEAR_PATH}
            fill={`url(#${gearId})`}
            fillRule="evenodd"
            stroke="#94A3B8"
            strokeOpacity="0.45"
            strokeWidth="0.6"
            className="origin-center transition-transform duration-500 ease-out group-hover:rotate-45"
          />
        </g>

        {/* Fastback coupe contour & horizon */}
        <path
          d="M 6.2 26.2 C 9.8 25.1, 13.4 20.1, 20.4 20.1 C 25.2 20.1, 28.4 22.8, 33.4 24.4 C 34.7 24.8, 35 26.2, 34 27.1"
          stroke={`url(#${carId})`}
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 14.2 22.4 C 17.5 21.3, 21.5 21.3, 25.2 22.7"
          stroke="#BAE6FD"
          strokeOpacity="0.72"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <circle cx="12.2" cy="27.6" r="2.25" fill="#070B14" stroke="#38BDF8" strokeWidth="1.45" />
        <circle cx="28.4" cy="27.6" r="2.25" fill="#070B14" stroke="#38BDF8" strokeWidth="1.45" />
        <line
          x1="5.5"
          y1="31.5"
          x2="34.5"
          y2="31.5"
          stroke="#38BDF8"
          strokeOpacity="0.48"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>

      {/* Wordmark */}
      <span className="flex flex-col leading-none">
        <span
          className={`font-display ${wordmarkSizeClass} font-extrabold tracking-tight ${
            alwaysDark ? 'text-white' : 'text-zinc-950 dark:text-white'
          }`}
        >
          {isMaxUkrAuto ? (
            <>
              <span>MAX</span>
              <span className={alwaysDark ? 'text-sky-400' : 'text-blue-700 dark:text-sky-400'}>
                UKR
              </span>
              <span>AUTO</span>
            </>
          ) : (
            brandName
          )}
        </span>
        {subtitle && (
          <span className="mt-1 text-[10px] font-semibold tracking-[0.2em] text-blue-400 uppercase">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
};
