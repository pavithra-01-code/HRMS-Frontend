import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { countryName, resolveFlagCountry, type FlagCountry } from './countries';

export type { FlagCountry } from './countries';

const US_STRIPE = 20 / 13;

const FLAGS: Record<FlagCountry, ReactNode> = {
  India: (
    <>
      <rect width="30" height="6.67" fill="#FF9933" />
      <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
      <rect y="13.33" width="30" height="6.67" fill="#138808" />
      <circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" strokeWidth="0.6" />
      <circle cx="15" cy="10" r="0.5" fill="#000080" />
    </>
  ),
  UAE: (
    <>
      <rect width="30" height="6.67" fill="#00732F" />
      <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
      <rect y="13.33" width="30" height="6.67" fill="#000000" />
      <rect width="7.5" height="20" fill="#EF3340" />
    </>
  ),
  Singapore: (
    <>
      <rect width="30" height="10" fill="#EF3340" />
      <rect y="10" width="30" height="10" fill="#FFFFFF" />
      <circle cx="7" cy="5" r="3.4" fill="#FFFFFF" />
      <circle cx="8.3" cy="5" r="3.2" fill="#EF3340" />
      {[
        [11, 2.6],
        [12.9, 4],
        [12.2, 6.3],
        [9.8, 6.3],
        [9.1, 4],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.6" fill="#FFFFFF" />
      ))}
    </>
  ),
  UK: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" strokeWidth="1.3" />
      <path d="M15 0V20M0 10H30" stroke="#FFFFFF" strokeWidth="6" />
      <path d="M15 0V20M0 10H30" stroke="#C8102E" strokeWidth="3.4" />
    </>
  ),
  USA: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      {Array.from({ length: 7 }, (_, index) => (
        <rect
          key={index}
          y={index * 2 * US_STRIPE}
          width="30"
          height={US_STRIPE}
          fill="#B22234"
        />
      ))}
      <rect width="12" height={US_STRIPE * 7} fill="#3C3B6E" />
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 5 }, (_, col) => (
          <circle
            key={`${row}-${col}`}
            cx={1.6 + col * 2.2}
            cy={1.6 + row * 2.5}
            r="0.5"
            fill="#FFFFFF"
          />
        )),
      )}
    </>
  ),
  Germany: (
    <>
      <rect width="30" height="6.67" fill="#000000" />
      <rect y="6.67" width="30" height="6.67" fill="#DD0000" />
      <rect y="13.33" width="30" height="6.67" fill="#FFCE00" />
    </>
  ),
  France: (
    <>
      <rect width="10" height="20" fill="#002395" />
      <rect x="10" width="10" height="20" fill="#FFFFFF" />
      <rect x="20" width="10" height="20" fill="#ED2939" />
    </>
  ),
  Japan: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <circle cx="15" cy="10" r="6" fill="#BC002D" />
    </>
  ),
};

function initials(country: string): string {
  const words = country.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1 ? words.map((word) => word.charAt(0)).join('') : (words[0] ?? '?');
  return letters.slice(0, 2).toUpperCase();
}

interface CountryFlagProps {
  /** A country name or ISO code; unknown countries get a neutral chip with their initials. */
  country: string;
  className?: string;
}

/** A small national flag; drawn inline because Windows does not render flag emoji. */
export function CountryFlag({ country, className }: CountryFlagProps) {
  const flag = resolveFlagCountry(country);
  return (
    <svg
      viewBox="0 0 30 20"
      className={cn('h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-border', className)}
      role="img"
      aria-label={`${countryName(country)} flag`}
    >
      {flag ? (
        FLAGS[flag]
      ) : (
        <>
          <rect width="30" height="20" className="fill-muted" />
          <text
            x="15"
            y="10"
            dominantBaseline="central"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            className="fill-muted-foreground"
          >
            {initials(country)}
          </text>
        </>
      )}
    </svg>
  );
}
