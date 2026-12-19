/** Local calendar date as yyyy-MM-dd (avoids UTC-day shift from toISOString). */
export function localTodayIso(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parse an ISO date (yyyy-MM-dd) as a local calendar day. */
export function parseLocalIso(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function addDaysIso(iso: string, days: number): string {
  const date = parseLocalIso(iso);
  date.setDate(date.getDate() + days);
  return localTodayIso(date);
}

/** e.g. "Tue, 27 Oct 2026" */
export function formatTeamDayLabel(iso: string): string {
  return parseLocalIso(iso).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
