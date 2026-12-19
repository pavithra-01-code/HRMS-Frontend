/** Formats HH:mm or HH:mm:ss to locale short clock (en-IN). */
export function formatAttendanceClock(value?: string | null): string {
  if (!value) return '—';
  const clock = value.includes('T') ? value.slice(11, 16) : value.slice(0, 5);
  const [h, m] = clock.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function formatDurationMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} Hrs`;
}

/** Minutes between two HH:mm (or HH:mm:ss) clocks on the same day. */
export function minutesBetweenClocks(start?: string | null, end?: string | null): number | null {
  if (!start || !end) return null;
  const parse = (value: string) => {
    const clock = value.includes('T') ? value.slice(11, 16) : value.slice(0, 5);
    const [h, m] = clock.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
  };
  const from = parse(start);
  const to = parse(end);
  if (from == null || to == null || to < from) return null;
  return to - from;
}
