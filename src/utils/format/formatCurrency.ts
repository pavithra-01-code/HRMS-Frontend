export function formatCurrency(
  amount: number | null | undefined,
  currency: string,
  locale: string,
  options: Intl.NumberFormatOptions = {},
): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '';
  return new Intl.NumberFormat(locale, { style: 'currency', currency, ...options }).format(amount);
}
