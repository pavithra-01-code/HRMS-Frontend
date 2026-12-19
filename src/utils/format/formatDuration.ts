const MINUTES_PER_HOUR = 60;

/** Whole minutes as hours and minutes, e.g. 2300 → { hours: 38, minutes: 20 }. */
export function splitMinutes(totalMinutes: number) {
  const sign = totalMinutes < 0 ? -1 : 1;
  const absolute = Math.round(Math.abs(totalMinutes));
  return {
    sign,
    hours: Math.floor(absolute / MINUTES_PER_HOUR),
    minutes: absolute % MINUTES_PER_HOUR,
  };
}

/** e.g. 2300 → "38h 20m", 45 → "0h 45m", -135 → "-2h 15m". */
export function formatDuration(totalMinutes: number): string {
  const { sign, hours, minutes } = splitMinutes(totalMinutes);
  return `${sign < 0 ? '-' : ''}${hours}h ${String(minutes).padStart(2, '0')}m`;
}
