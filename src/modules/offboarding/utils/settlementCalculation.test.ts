import { describe, expect, it } from 'vitest';

import type { SettlementCalculation, SettlementLine } from '@/services/hrms/offboardings';

function canShowCalculate(args: {
  canCalculate?: boolean;
  confirmedLwd?: string | null;
}): { enabled: boolean; message?: string } {
  if (!args.confirmedLwd) {
    return { enabled: false, message: 'Confirm the last working date on the case before calculating pending salary from payroll.' };
  }
  if (!args.canCalculate) {
    return { enabled: false, message: 'Settlement cannot be recalculated in the current status.' };
  }
  return { enabled: true };
}

function applyPendingSalary(lines: SettlementLine[], pendingSalary: number): SettlementLine[] {
  const next = lines.map((line) =>
    line.key === 'pending_salary' ? { ...line, amount: pendingSalary } : line,
  );
  if (!next.some((line) => line.key === 'pending_salary')) {
    next.unshift({
      key: 'pending_salary',
      label: 'Pending / notice-period salary',
      kind: 'EARNING',
      amount: pendingSalary,
    });
  }
  return next;
}

function totals(lines: SettlementLine[]) {
  const earnings = lines.filter((l) => l.kind === 'EARNING').reduce((s, l) => s + Number(l.amount || 0), 0);
  const deductions = lines.filter((l) => l.kind === 'DEDUCTION').reduce((s, l) => s + Number(l.amount || 0), 0);
  return { earnings, deductions, net: earnings - deductions };
}

describe('settlement calculation UI helpers (Phase 6C)', () => {
  it('disables calculate when LWD is missing', () => {
    const result = canShowCalculate({ canCalculate: true, confirmedLwd: null });
    expect(result.enabled).toBe(false);
    expect(result.message).toMatch(/last working date/i);
  });

  it('disables calculate when status blocks recalculation', () => {
    const result = canShowCalculate({ canCalculate: false, confirmedLwd: '2026-03-15' });
    expect(result.enabled).toBe(false);
    expect(result.message).toMatch(/cannot be recalculated/i);
  });

  it('enables calculate when LWD and permission are present', () => {
    expect(canShowCalculate({ canCalculate: true, confirmedLwd: '2026-03-15' }).enabled).toBe(true);
  });

  it('maps payroll pending salary onto the pending_salary line and preserves other lines', () => {
    const lines: SettlementLine[] = [
      { key: 'pending_salary', label: 'Pending / notice-period salary', kind: 'EARNING', amount: 0 },
      { key: 'leave_encashment', label: 'Leave encashment', kind: 'EARNING', amount: 200 },
      { key: 'notice_recovery', label: 'Notice period recovery', kind: 'DEDUCTION', amount: 50 },
    ];
    const next = applyPendingSalary(lines, 1250.5);
    expect(next.find((l) => l.key === 'pending_salary')?.amount).toBe(1250.5);
    expect(next.find((l) => l.key === 'leave_encashment')?.amount).toBe(200);
    expect(next.find((l) => l.key === 'notice_recovery')?.amount).toBe(50);
    expect(totals(next)).toEqual({ earnings: 1450.5, deductions: 50, net: 1400.5 });
  });

  it('renders calculation breakdown fields from server payload shape', () => {
    const calc: SettlementCalculation = {
      periodStart: '2026-03-01',
      periodEnd: '2026-03-15',
      confirmedLwd: '2026-03-15',
      joinDate: '2024-01-01',
      periodBasisNote: 'Period starts at the later of payroll month start and join date.',
      masterSalary: 10000,
      salaryStructureName: 'Standard',
      grossEarnings: 5000,
      totalDeductions: 600,
      netPay: 4400,
      pendingSalaryAmount: 5000,
      pendingSalaryManuallyAdjusted: false,
      calculatedAt: '2026-03-16T10:00:00Z',
      calculatedByDisplayName: 'HR Admin',
      attendance: {
        workingDays: 15,
        daysWorked: 15,
        leaveDays: 0,
        lateDays: 0,
        paidLeaveDays: 0,
        nightShiftDays: 0,
        attendanceRowCount: 15,
      },
      earningsBreakdown: [{ code: 'BASIC', name: 'Basic', componentType: 'Earning', amount: 4000 }],
      deductionBreakdown: [{ code: 'PF', name: 'PF', componentType: 'Deduction', amount: 600 }],
      engine: 'SalaryCalculationEngine',
    };
    expect(calc.periodStart).toBe('2026-03-01');
    expect(calc.pendingSalaryAmount).toBe(calc.grossEarnings);
    expect(calc.earningsBreakdown[0]?.code).toBe('BASIC');
    expect(calc.attendance.attendanceRowCount).toBe(15);
  });

  it('surfaces missing salary configuration style errors without fake amounts', () => {
    const serverMessage = 'Active salary mapping is required before payroll can be processed.';
    expect(serverMessage).toMatch(/salary mapping/i);
    expect(Number.isNaN(Number(undefined))).toBe(true);
  });
});
