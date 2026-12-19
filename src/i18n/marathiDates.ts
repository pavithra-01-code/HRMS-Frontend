import type { Locale } from 'date-fns';
import { hi } from 'date-fns/locale';

type Width = 'narrow' | 'short' | 'abbreviated' | 'wide' | 'any' | undefined;

const MONTHS = {
  narrow: ['जा', 'फे', 'मा', 'ए', 'मे', 'जू', 'जु', 'ऑ', 'स', 'ऑ', 'नो', 'डि'],
  abbreviated: [
    'जाने',
    'फेब्रु',
    'मार्च',
    'एप्रि',
    'मे',
    'जून',
    'जुलै',
    'ऑग',
    'सप्टें',
    'ऑक्टो',
    'नोव्हें',
    'डिसें',
  ],
  wide: [
    'जानेवारी',
    'फेब्रुवारी',
    'मार्च',
    'एप्रिल',
    'मे',
    'जून',
    'जुलै',
    'ऑगस्ट',
    'सप्टेंबर',
    'ऑक्टोबर',
    'नोव्हेंबर',
    'डिसेंबर',
  ],
};

const DAYS = {
  narrow: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'],
  abbreviated: ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  wide: ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
};

function pick(names: typeof MONTHS, index: number, width: Width) {
  const set = width === 'narrow' ? names.narrow : width === 'wide' ? names.wide : names.abbreviated;
  return set[index] ?? '';
}

/** date-fns has no Marathi locale: Hindi rules with Marathi month and weekday names. */
export const mrDates: Locale = {
  ...hi,
  code: 'mr',
  localize: {
    ...hi.localize,
    month: (month, options) => pick(MONTHS, month, options?.width),
    day: (day, options) => pick(DAYS, day, options?.width),
  },
};
