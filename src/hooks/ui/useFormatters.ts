import { useMemo } from 'react';

import { dateLocaleFor } from '@/i18n/translate';
import { useLanguage } from '@/i18n/useTranslate';
import { useClientConfig } from '@/stores/client/client.store';
import { formatDate, formatDateTime, type DateInput } from '@/utils/date/formatDate';
import { formatCurrency } from '@/utils/format/formatCurrency';
import { formatNumber } from '@/utils/format/formatNumber';

/** Formatting bound to the client's locale, timezone, date format and currency. */
export function useFormatters() {
  const { locale } = useClientConfig();
  const language = useLanguage();

  return useMemo(() => {
    const options = { timeZone: locale.timezone, locale: dateLocaleFor(language) };
    return {
      date: (value: DateInput | null | undefined) => formatDate(value, locale.dateFormat, options),
      time: (value: DateInput | null | undefined) => formatDate(value, locale.timeFormat, options),
      /** Any date-fns pattern, e.g. "EEEE, d MMMM yyyy", in the client's timezone. */
      pattern: (value: DateInput | null | undefined, pattern: string) =>
        formatDate(value, pattern, options),
      dateTime: (value: DateInput | null | undefined) =>
        formatDateTime(value, locale.dateFormat, locale.timeFormat, options),
      currency: (amount: number | null | undefined) =>
        formatCurrency(amount, locale.currency, locale.numberLocale, { maximumFractionDigits: 0 }),
      /** Short form for headline figures, e.g. "₹1.1Cr" or "$12.5M". */
      compactCurrency: (amount: number | null | undefined) =>
        formatCurrency(amount, locale.currency, locale.numberLocale, {
          notation: 'compact',
          maximumFractionDigits: 2,
        }),
      number: (value: number | null | undefined) => formatNumber(value, locale.numberLocale),
    };
  }, [locale, language]);
}
