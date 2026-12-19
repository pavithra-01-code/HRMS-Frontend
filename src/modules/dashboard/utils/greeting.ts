const AFTERNOON_FROM_HOUR = 12;
const EVENING_FROM_HOUR = 17;

/** "Good morning" / "Good afternoon" / "Good evening" for the given time. */
export function greetingFor(date: Date): string {
  const hour = date.getHours();
  if (hour < AFTERNOON_FROM_HOUR) return 'Good morning';
  if (hour < EVENING_FROM_HOUR) return 'Good afternoon';
  return 'Good evening';
}
