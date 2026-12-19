import { useState } from 'react';

export const DASHBOARD_PERIODS = [
  { value: 'month', label: 'This month' },
  { value: 'quarter', label: 'This quarter' },
  { value: 'year', label: 'This year' },
] as const;

export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number]['value'];

export function periodLabel(period: DashboardPeriod) {
  return DASHBOARD_PERIODS.find((option) => option.value === period)?.label ?? 'This month';
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Daily points for the month so far. The last point is the figure shown on the card. */
export function monthLines(end: number, previousEnd: number, spread: number) {
  const length = Math.max(new Date().getDate(), 2);
  const line = (base: number, phase: number) =>
    Array.from({ length }, (_, index) => {
      if (index === length - 1) return base;
      const wobble = Math.sin((index + phase) * 1.3) * spread;
      return Math.max(0, Math.round((base + wobble) * 100) / 100);
    });
  return { trend: line(end, 0), previousTrend: line(previousEnd, 2) };
}

/** Which home cards are hidden, toggled from Manage Cards. Session only. */
export function useHiddenCards<T extends string>() {
  const [hidden, setHidden] = useState<T[]>([]);
  return {
    hidden,
    show: (id: T) => !hidden.includes(id),
    toggle: (id: T, visible: boolean) =>
      setHidden((current) => (visible ? current.filter((item) => item !== id) : [...current, id])),
  };
}
