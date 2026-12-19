import type { StatusTone } from '@/components/common/StatusBadge';

import { HEALTHY_ENPS } from '../constants/engagement.constants';
import type { EnpsBreakdown } from '../types/engagement.types';

export const responsesOf = ({ promoters, passives, detractors }: EnpsBreakdown) =>
  promoters + passives + detractors;

/** Percent promoters minus percent detractors, from -100 to 100. */
export function enpsScore(breakdown: EnpsBreakdown): number {
  const total = responsesOf(breakdown);
  if (!total) return 0;
  return Math.round(((breakdown.promoters - breakdown.detractors) / total) * 100);
}

export function enpsTone(score: number): StatusTone {
  if (score >= HEALTHY_ENPS) return 'success';
  if (score >= 0) return 'warning';
  return 'danger';
}

export const percentOf = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 100) : 0;

export const signed = (value: number) => (value > 0 ? `+${value}` : String(value));
