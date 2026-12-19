import { describe, expect, it } from 'vitest';

import type { AiFeaturePolicy } from '../types/aiPolicies.types';

import { forecastMonthEnd, formatTokens, isAvailable, roleAvailability } from './aiBudget';

describe('forecastMonthEnd', () => {
  it('projects month-end use from the average daily rate', () => {
    const forecast = forecastMonthEnd(1_000_000, 5_000_000, new Date('2026-10-10T12:00:00'));
    expect(forecast).toEqual({
      usedPercent: 20,
      projected: 3_100_000,
      projectedPercent: 62,
      exhaustsOn: null,
    });
  });

  it('says when the budget runs out at the current rate', () => {
    const forecast = forecastMonthEnd(2_000_000, 5_000_000, new Date('2026-10-08T12:00:00'));
    expect(forecast.projected).toBe(7_750_000);
    expect(forecast.exhaustsOn).toBe('2026-10-20');
  });

  it('reports today when the budget is already spent', () => {
    expect(forecastMonthEnd(5_200_000, 5_000_000, new Date('2026-10-25T12:00:00')).exhaustsOn).toBe(
      '2026-10-25',
    );
  });
});

describe('role availability', () => {
  const features: AiFeaturePolicy[] = [
    { key: 'ASK_AI', enabled: true, roles: ['MEMBER', 'MANAGER', 'HR_ADMIN'] },
    { key: 'JD_WRITER', enabled: true, roles: ['HR_ADMIN', 'MANAGER'] },
    { key: 'ATTRITION_INSIGHTS', enabled: false, roles: ['HR_ADMIN'] },
  ];

  it('needs the feature on and the role ticked', () => {
    expect(isAvailable({ key: 'ASK_AI', enabled: true, roles: ['MEMBER'] }, 'MEMBER')).toBe(true);
    expect(isAvailable({ key: 'ASK_AI', enabled: false, roles: ['MEMBER'] }, 'MEMBER')).toBe(false);
    expect(isAvailable({ key: 'ASK_AI', enabled: true, roles: [] }, 'MEMBER')).toBe(false);
  });

  it('builds the matrix per role in catalogue order', () => {
    expect(roleAvailability(features, ['HR_ADMIN', 'MEMBER', 'TEAM_LEAD'])).toEqual({
      HR_ADMIN: ['ASK_AI', 'JD_WRITER'],
      MEMBER: ['ASK_AI'],
      TEAM_LEAD: [],
    });
  });
});

describe('formatTokens', () => {
  it('abbreviates large numbers', () => {
    expect(formatTokens(1_440_000)).toBe('1.4M');
    expect(formatTokens(5_000_000)).toBe('5M');
    expect(formatTokens(850_400)).toBe('850K');
    expect(formatTokens(900)).toBe('900');
  });
});
