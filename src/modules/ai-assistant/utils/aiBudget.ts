import { getDate, getDaysInMonth, setDate } from 'date-fns';

import { toISODate } from '@/utils/date/parseDate';

import { AI_FEATURES, type AiFeature, type AiRole } from '../constants/aiPolicies.constants';
import type { AiFeaturePolicy } from '../types/aiPolicies.types';

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export interface BudgetForecast {
  usedPercent: number;
  /** Tokens by month end at this month's average daily rate. */
  projected: number;
  projectedPercent: number;
  /** Day the budget runs out at the current rate, if it does this month. */
  exhaustsOn: string | null;
}

export function forecastMonthEnd(
  tokensUsed: number,
  budget: number,
  now = new Date(),
): BudgetForecast {
  const daysElapsed = getDate(now);
  const daysInMonth = getDaysInMonth(now);
  const dailyRate = tokensUsed / daysElapsed;
  const projected = Math.round(dailyRate * daysInMonth);
  let exhaustsOn: string | null = null;
  if (tokensUsed >= budget) exhaustsOn = toISODate(now);
  else if (projected > budget && dailyRate > 0) {
    exhaustsOn = toISODate(setDate(now, Math.ceil(budget / dailyRate)));
  }
  return {
    usedPercent: percent(tokensUsed, budget),
    projected,
    projectedPercent: percent(projected, budget),
    exhaustsOn,
  };
}

export const isAvailable = (feature: AiFeaturePolicy, role: AiRole) =>
  feature.enabled && feature.roles.includes(role);

/** Features each role can use, in catalogue order. */
export function roleAvailability(
  features: readonly AiFeaturePolicy[],
  roles: readonly AiRole[],
): Record<AiRole, AiFeature[]> {
  return Object.fromEntries(
    roles.map((role) => [
      role,
      AI_FEATURES.filter((key) => {
        const feature = features.find((item) => item.key === key);
        return feature !== undefined && isAvailable(feature, role);
      }),
    ]),
  ) as Record<AiRole, AiFeature[]>;
}

/** "1.4M", "850K", "900". */
export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}K`;
  return String(tokens);
}
