import type { CelebrationItem, CelebrationKind } from './celebrationTypes';

export function celebrationLabel(kind: CelebrationKind) {
  return kind === 'WorkAnniversary' ? 'Work anniversary' : 'Birthday';
}

export function celebrationYearsLabel(item: CelebrationItem) {
  if (item.kind === 'WorkAnniversary') {
    if (item.years <= 0) return 'Joining day';
    return `${item.years} ${item.years === 1 ? 'year' : 'years'} with us`;
  }
  return item.years > 0 ? `Turns ${item.years}` : 'Birthday';
}

export function dayHeading(date: string, today = new Date()) {
  const event = new Date(`${date}T00:00:00`);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((event.getTime() - start.getTime()) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return event.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function groupCelebrations(items: CelebrationItem[]) {
  const groups = new Map<string, CelebrationItem[]>();
  for (const item of items) {
    groups.set(item.eventDate, [...(groups.get(item.eventDate) ?? []), item]);
  }
  return [...groups];
}

/** Compact dashboard preview — keep the celebrations card short beside Ticketing. */
export const CELEBRATION_PREVIEW_LIMIT = 3;

/** Today first, then the next upcoming events — enough for a compact dashboard card. */
export function previewCelebrations(items: CelebrationItem[], limit = CELEBRATION_PREVIEW_LIMIT) {
  const today = items.filter((item) => item.isToday);
  const upcoming = items.filter((item) => !item.isToday);
  return [...today, ...upcoming].slice(0, Math.max(1, limit));
}
