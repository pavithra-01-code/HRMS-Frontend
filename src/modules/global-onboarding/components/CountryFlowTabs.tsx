import { Layers } from 'lucide-react';

import { cn } from '@/utils/cn';

import type { GobConfigurationSummary, GobCountryOption } from '../types/globalOnboarding.types';

interface CountryFlowTabsProps {
  countries: GobCountryOption[];
  selectedCountryCode: string;
  onSelectCountry: (countryCode: string) => void;
  countryPacks: GobConfigurationSummary[];
  selectedPackId: string | null;
  onSelectPack: (packId: string) => void;
  isLoading?: boolean;
}

const FALLBACK_COUNTRIES: Array<{ countryCode: string; countryName: string }> = [
  { countryCode: 'IN', countryName: 'India' },
  { countryCode: 'AE', countryName: 'UAE' },
];

export function CountryFlowTabs({
  countries,
  selectedCountryCode,
  onSelectCountry,
  countryPacks,
  selectedPackId,
  onSelectPack,
  isLoading,
}: CountryFlowTabsProps) {
  if (isLoading && countries.length === 0) {
    return (
      <div className="flex items-center gap-2">
        <div className="h-9 w-24 animate-pulse rounded-lg bg-[var(--gob-bg-panel)]" />
        <div className="h-9 w-24 animate-pulse rounded-lg bg-[var(--gob-bg-panel)]" />
      </div>
    );
  }

  const tabs = countries.length > 0 ? countries : FALLBACK_COUNTRIES;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="tablist"
        aria-label="Country onboarding workflows"
        className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--gob-border-strong)] bg-[var(--gob-bg-panel)]"
      >
        {tabs.map((country, idx) => {
          const isSelected =
            country.countryCode.toUpperCase() === selectedCountryCode.toUpperCase();
          return (
            <button
              key={country.countryCode}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectCountry(country.countryCode)}
              className={cn(
                'inline-flex h-9 min-w-[96px] items-center justify-center px-4 text-xs font-semibold transition-all',
                idx > 0 && 'border-l border-[var(--gob-border)]',
                isSelected
                  ? 'bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)] shadow-[inset_0_0_0_1px_var(--gob-gold)]'
                  : 'text-[var(--gob-text-secondary)] hover:bg-[var(--gob-bg-card)] hover:text-[var(--gob-text-primary)]',
              )}
            >
              {country.countryName}
            </button>
          );
        })}
      </div>

      {countryPacks.length > 1 && (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--gob-text-secondary)]">
            <Layers className="size-3.5 text-[var(--gob-gold)]" />
            Pack:
          </span>
          <select
            aria-label="Select onboarding pack"
            value={selectedPackId ?? countryPacks[0]?.id ?? ''}
            onChange={(e) => onSelectPack(e.target.value)}
            className="gob-input h-9 rounded-lg px-2.5 text-xs"
          >
            {countryPacks.map((pack) => (
              <option key={pack.id} value={pack.id}>
                {pack.name} ({pack.status}
                {pack.publishedVersionNumber ? ` v${pack.publishedVersionNumber}` : ''})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
