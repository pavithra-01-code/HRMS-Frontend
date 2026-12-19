import { describe, expect, it } from 'vitest';

import { CLEARANCE_DEPARTMENTS } from '../constants/offboarding.constants';
import type { ExitCase } from '../types/offboarding.types';
import { exitStage, noticeProgress, settlementTotals } from './exitProgress';

const today = new Date(2026, 9, 8);

function exitCase(overrides: Partial<ExitCase> = {}, cleared = 0): ExitCase {
  return {
    id: 'exit-1',
    employee: {
      id: 'emp-1',
      code: 'EMP-1001',
      fullName: 'Test Person',
      designation: 'Engineer',
      departmentName: 'Engineering',
      dateOfJoining: '2023-01-01',
    },
    exitType: 'RESIGNATION',
    reason: 'Relocation',
    resignedOn: '2026-09-01',
    lastWorkingDay: '2026-10-31',
    noticeDays: 60,
    clearances: CLEARANCE_DEPARTMENTS.map((department, index) => ({
      department,
      status: index < cleared ? 'CLEARED' : 'PENDING',
    })),
    settlement: { status: 'DRAFT', lines: [] },
    rehireEligible: true,
    ...overrides,
  };
}

describe('exitStage', () => {
  it('is serving notice until the last working day', () => {
    expect(exitStage(exitCase(), today)).toBe('NOTICE');
  });

  it('moves to clearance on the last working day while departments are pending', () => {
    expect(exitStage(exitCase({ lastWorkingDay: '2026-10-08' }, 3), today)).toBe('CLEARANCE');
  });

  it('moves to settlement once every department has cleared', () => {
    const exit = exitCase({ lastWorkingDay: '2026-10-01' }, CLEARANCE_DEPARTMENTS.length);
    expect(exitStage(exit, today)).toBe('SETTLEMENT');
  });

  it('is relieved once the F&F is paid', () => {
    const exit = exitCase({ settlement: { status: 'PAID', lines: [] } });
    expect(exitStage(exit, today)).toBe('RELIEVED');
  });
});

describe('noticeProgress', () => {
  it('counts served days up to today and flags a shortfall against policy', () => {
    const progress = noticeProgress(
      exitCase({ resignedOn: '2026-09-28', lastWorkingDay: '2026-10-28' }),
      today,
    );
    expect(progress).toEqual({ planned: 30, served: 10, shortfall: 30, daysLeft: 20 });
  });

  it('stops counting at the last working day', () => {
    const progress = noticeProgress(
      exitCase({ resignedOn: '2026-08-01', lastWorkingDay: '2026-09-30' }),
      today,
    );
    expect(progress.served).toBe(60);
    expect(progress.shortfall).toBe(0);
  });
});

describe('settlementTotals', () => {
  it('nets deductions off earnings', () => {
    expect(
      settlementTotals([
        { key: 'salary', label: 'Salary', kind: 'EARNING', amount: 50_000 },
        { key: 'leave', label: 'Leave', kind: 'EARNING', amount: 12_000 },
        { key: 'tds', label: 'TDS', kind: 'DEDUCTION', amount: 6_200 },
      ]),
    ).toEqual({ earnings: 62_000, deductions: 6_200, net: 55_800 });
  });
});
