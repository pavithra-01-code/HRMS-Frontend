import type { Locale } from 'date-fns';
import { hi as hiDates, kn as knDates, ta as taDates } from 'date-fns/locale';

import { essHi, essKn, essMr, essTa } from './dictionaries/ess';
import { hi } from './dictionaries/hi';
import { kn } from './dictionaries/kn';
import { mr } from './dictionaries/mr';
import { ta } from './dictionaries/ta';
import { mrDates } from './marathiDates';

/** English phrase → translation. Missing phrases fall back to English. */
export type Dictionary = Readonly<Record<string, string>>;

export type TranslateVars = Readonly<Record<string, string | number>>;

const DICTIONARIES: Readonly<Record<string, Dictionary>> = {
  hi: { ...hi, ...essHi },
  kn: { ...kn, ...essKn },
  ta: { ...ta, ...essTa },
  mr: { ...mr, ...essMr },
};

const DATE_LOCALES: Readonly<Record<string, Locale>> = {
  hi: hiDates,
  kn: knDates,
  ta: taDates,
  mr: mrDates,
};

/** "ta-IN" → "ta". */
export const baseLanguage = (language: string) => language.split('-')[0]?.toLowerCase() ?? 'en';

export function dateLocaleFor(language: string): Locale | undefined {
  return DATE_LOCALES[baseLanguage(language)];
}

function interpolate(text: string, vars?: TranslateVars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/**
 * Translates an English UI phrase. "{name}" placeholders are filled from `vars`.
 * "Good morning, Priya" style titles translate the part before the comma and keep the name.
 */
export function translate(text: string, language: string, vars?: TranslateVars): string {
  const dictionary = DICTIONARIES[baseLanguage(language)];
  if (!dictionary) return interpolate(text, vars);
  const exact = dictionary[text];
  if (exact !== undefined) return interpolate(exact, vars);
  const comma = text.indexOf(', ');
  if (comma > 0) {
    const lead = dictionary[text.slice(0, comma)];
    if (lead !== undefined) return interpolate(`${lead}, ${text.slice(comma + 2)}`, vars);
  }
  return interpolate(text, vars);
}
