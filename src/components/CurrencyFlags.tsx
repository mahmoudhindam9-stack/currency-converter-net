import { CurrencyCode } from '../utils/numberFormat';

interface CurrencyFlagProps {
  currency: CurrencyCode;
  className?: string;
}

export function CurrencyFlag({ currency, className = 'w-9 h-9' }: CurrencyFlagProps) {
  if (currency === 'USD') {
    return (
      <svg
        viewBox="0 0 36 36"
        className={`${className} rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/15`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id="flag-usd-clip">
            <circle cx="18" cy="18" r="18" />
          </clipPath>
        </defs>
        <g clipPath="url(#flag-usd-clip)">
          <rect width="36" height="36" fill="#FFFFFF" />
          <rect y="0" width="36" height="2.77" fill="#B22234" />
          <rect y="5.54" width="36" height="2.77" fill="#B22234" />
          <rect y="11.08" width="36" height="2.77" fill="#B22234" />
          <rect y="16.62" width="36" height="2.77" fill="#B22234" />
          <rect y="22.15" width="36" height="2.77" fill="#B22234" />
          <rect y="27.69" width="36" height="2.77" fill="#B22234" />
          <rect y="33.23" width="36" height="2.77" fill="#B22234" />
          <rect width="17.5" height="19.4" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="3.8" cy="4.2" r="0.95" />
            <circle cx="7.4" cy="4.2" r="0.95" />
            <circle cx="11.0" cy="4.2" r="0.95" />
            <circle cx="14.6" cy="4.2" r="0.95" />
            <circle cx="5.6" cy="7.1" r="0.95" />
            <circle cx="9.2" cy="7.1" r="0.95" />
            <circle cx="12.8" cy="7.1" r="0.95" />
            <circle cx="3.8" cy="10.0" r="0.95" />
            <circle cx="7.4" cy="10.0" r="0.95" />
            <circle cx="11.0" cy="10.0" r="0.95" />
            <circle cx="14.6" cy="10.0" r="0.95" />
            <circle cx="5.6" cy="12.9" r="0.95" />
            <circle cx="9.2" cy="12.9" r="0.95" />
            <circle cx="12.8" cy="12.9" r="0.95" />
            <circle cx="3.8" cy="15.8" r="0.95" />
            <circle cx="7.4" cy="15.8" r="0.95" />
            <circle cx="11.0" cy="15.8" r="0.95" />
            <circle cx="14.6" cy="15.8" r="0.95" />
          </g>
        </g>
      </svg>
    );
  }

  if (currency === 'SSP') {
    return (
      <svg
        viewBox="0 0 36 36"
        className={`${className} rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/15`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id="flag-ssp-clip">
            <circle cx="18" cy="18" r="18" />
          </clipPath>
        </defs>
        <g clipPath="url(#flag-ssp-clip)">
          <rect width="36" height="10.5" y="0" fill="#111111" />
          <rect width="36" height="2.25" y="10.5" fill="#FFFFFF" />
          <rect width="36" height="10.5" y="12.75" fill="#DA121A" />
          <rect width="36" height="2.25" y="23.25" fill="#FFFFFF" />
          <rect width="36" height="10.5" y="25.5" fill="#078930" />
          <polygon points="0,0 18.5,18 0,36" fill="#0F47AF" />
          <polygon
            fill="#FCDD09"
            transform="translate(7.4, 18) rotate(-18) scale(1.05)"
            points="0,-5.4 1.32,-1.62 5.14,-1.67 2.02,0.64 3.17,4.37 0,2.1 -3.17,4.37 -2.02,0.64 -5.14,-1.67 -1.32,-1.62"
          />
        </g>
      </svg>
    );
  }

  // EGP (Egypt)
  return (
    <svg
      viewBox="0 0 36 36"
      className={`${className} rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/15`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id="flag-egp-clip">
          <circle cx="18" cy="18" r="18" />
        </clipPath>
      </defs>
      <g clipPath="url(#flag-egp-clip)">
        <rect width="36" height="12" y="0" fill="#CE1126" />
        <rect width="36" height="12" y="12" fill="#FFFFFF" />
        <rect width="36" height="12" y="24" fill="#111111" />
        {/* Stylized Eagle of Saladin */}
        <g fill="#C09300" transform="translate(18, 18)">
          <path d="M0,-4.4 C0.6,-4.4 0.9,-3.9 0.9,-3.3 L0.7,-2.4 L3.5,-1.6 L3.1,2.2 L1.4,1.3 L1.5,3.2 L2.1,4.2 L-2.1,4.2 L-1.5,3.2 L-1.4,1.3 L-3.1,2.2 L-3.5,-1.6 L-0.7,-2.4 L-0.9,-3.3 C-0.9,-3.9 -0.6,-4.4 0,-4.4 Z" />
          <path d="M-0.75,-1.1 L0.75,-1.1 L0.75,1.5 L0,2.3 L-0.75,1.5 Z" fill="#FFFFFF" fillOpacity="0.65" />
        </g>
      </g>
    </svg>
  );
}
