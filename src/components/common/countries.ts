/** Countries `CountryFlag` can draw. */
export const FLAG_COUNTRIES = [
  'India',
  'UAE',
  'Singapore',
  'UK',
  'USA',
  'Germany',
  'France',
  'Japan',
] as const;
export type FlagCountry = (typeof FLAG_COUNTRIES)[number];

const COUNTRY_NAMES: Record<FlagCountry, string> = {
  India: 'India',
  UAE: 'United Arab Emirates',
  Singapore: 'Singapore',
  UK: 'United Kingdom',
  USA: 'United States',
  Germany: 'Germany',
  France: 'France',
  Japan: 'Japan',
};

/** ISO codes and common spellings, lower-cased. */
const ALIASES: Record<string, FlagCountry> = {
  in: 'India',
  ind: 'India',
  ae: 'UAE',
  are: 'UAE',
  'united arab emirates': 'UAE',
  sg: 'Singapore',
  sgp: 'Singapore',
  gb: 'UK',
  gbr: 'UK',
  'united kingdom': 'UK',
  'great britain': 'UK',
  us: 'USA',
  'united states': 'USA',
  'united states of america': 'USA',
  de: 'Germany',
  deu: 'Germany',
  fr: 'France',
  fra: 'France',
  jp: 'Japan',
  jpn: 'Japan',
};

export function resolveFlagCountry(country: string): FlagCountry | undefined {
  const key = country.trim().toLowerCase();
  return FLAG_COUNTRIES.find((flag) => flag.toLowerCase() === key) ?? ALIASES[key];
}

/** Display name for a country code or name; unknown values are returned as given. */
export function countryName(country: string): string {
  const flag = resolveFlagCountry(country);
  return flag ? COUNTRY_NAMES[flag] : country;
}
