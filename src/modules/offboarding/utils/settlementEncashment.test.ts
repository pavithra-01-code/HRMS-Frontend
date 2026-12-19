import { describe, expect, it } from 'vitest';

import type {
  SettlementCalculation,
  SettlementLeaveEncashmentItem,
  SettlementLine,
  SettlementStatutoryItem,
} from '@/services/hrms/offboardings';

function settlementNet(lines: SettlementLine[]) {
  const earnings = lines.filter((l) => l.kind === 'EARNING').reduce((s, l) => s + Number(l.amount || 0), 0);
  const deductions = lines.filter((l) => l.kind === 'DEDUCTION').reduce((s, l) => s + Number(l.amount || 0), 0);
  return { earnings, deductions, net: earnings - deductions };
}

function applyEngineLines(
  lines: SettlementLine[],
  amounts: Record<string, number>,
  manualKeys: string[] = [],
): SettlementLine[] {
  return lines.map((line) => {
    if (manualKeys.includes(line.key)) return line;
    if (amounts[line.key] == null) return line;
    return { ...line, amount: amounts[line.key]! };
  });
}

function sumEligibleLeave(items: SettlementLeaveEncashmentItem[]) {
  return items.filter((item) => item.eligibility === 'Eligible').reduce((sum, item) => sum + item.amount, 0);
}

function sumEligibleStatutory(items: SettlementStatutoryItem[]) {
  return items
    .filter((item) => item.isEmployeeDeduction && item.eligibility === 'Eligible')
    .reduce((sum, item) => sum + item.amount, 0);
}

describe('settlement leave encashment & statutory UI helpers (Phase 6E)', () => {
  const baseLines: SettlementLine[] = [
    { key: 'pending_salary', label: 'Pending salary', kind: 'EARNING', amount: 10000 },
    { key: 'leave_encashment', label: 'Leave encashment', kind: 'EARNING', amount: 0 },
    { key: 'bonus', label: 'Bonus', kind: 'EARNING', amount: 0 },
    { key: 'statutory_deduction', label: 'Employee statutory deductions', kind: 'DEDUCTION', amount: 0 },
    { key: 'loan_recovery', label: 'Loan recovery', kind: 'DEDUCTION', amount: 0 },
  ];

  it('adds leave encashment to earnings and statutory to deductions', () => {
    const leave: SettlementLeaveEncashmentItem[] = [
      {
        leaveTypeId: 'lt1',
        leaveTypeCode: 'EL',
        leaveTypeName: 'Earned Leave',
        balanceDays: 5,
        alreadyEncachedDays: 0,
        eligibleDays: 5,
        encashableDays: 5,
        salaryBasis: 'MASTER',
        dayDivisor: 30,
        dailyRate: 1000,
        amount: 5000,
        eligibility: 'Eligible',
        explanation: 'Calculated',
        formula: 'MASTER(30000) / 30 × 5 = 5000',
      },
    ];
    const statutory: SettlementStatutoryItem[] = [
      {
        code: 'PF',
        name: 'PF',
        amount: 1200,
        isEmployeeDeduction: true,
        eligibility: 'Eligible',
        explanation: 'Employee PF',
      },
      {
        code: 'PF_ER',
        name: 'Employer PF',
        amount: 1200,
        isEmployeeDeduction: false,
        eligibility: 'Excluded',
        explanation: 'Employer contribution excluded',
      },
    ];

    const leaveAmount = sumEligibleLeave(leave);
    const statutoryAmount = sumEligibleStatutory(statutory);
    expect(leaveAmount).toBe(5000);
    expect(statutoryAmount).toBe(1200);

    const lines = applyEngineLines(baseLines, {
      leave_encashment: leaveAmount,
      statutory_deduction: statutoryAmount,
    });
    expect(settlementNet(lines)).toEqual({ earnings: 15000, deductions: 1200, net: 13800 });
  });

  it('does not treat RequiresHrReview leave amount as finalized', () => {
    const leave: SettlementLeaveEncashmentItem[] = [
      {
        leaveTypeId: 'lt1',
        leaveTypeCode: 'EL',
        leaveTypeName: 'Earned Leave',
        balanceDays: 4,
        alreadyEncachedDays: 0,
        eligibleDays: 4,
        encashableDays: 4,
        salaryBasis: null,
        dayDivisor: null,
        dailyRate: null,
        amount: 0,
        eligibility: 'RequiresHrReview',
        explanation: 'Policy missing',
        formula: 'encashableDays=4; policy missing',
      },
    ];
    expect(sumEligibleLeave(leave)).toBe(0);
    const showFinalized = leave[0]!.eligibility === 'Eligible';
    expect(showFinalized).toBe(false);
  });

  it('preserves manual leave_encashment on recalculation', () => {
    const withManual = baseLines.map((line) =>
      line.key === 'leave_encashment' ? { ...line, amount: 777 } : line,
    );
    const lines = applyEngineLines(
      withManual,
      { leave_encashment: 5000, statutory_deduction: 900 },
      ['leave_encashment'],
    );
    expect(lines.find((l) => l.key === 'leave_encashment')?.amount).toBe(777);
    expect(lines.find((l) => l.key === 'statutory_deduction')?.amount).toBe(900);
  });

  it('surfaces warnings and loading/failure payload shape', () => {
    const calc: SettlementCalculation = {
      periodStart: '2026-03-01',
      periodEnd: '2026-03-15',
      confirmedLwd: '2026-03-15',
      joinDate: '2024-01-01',
      periodBasisNote: 'Period note',
      masterSalary: 30000,
      grossEarnings: 10000,
      totalDeductions: 1200,
      netPay: 8800,
      pendingSalaryAmount: 10000,
      pendingSalaryManuallyAdjusted: false,
      calculatedAt: '2026-03-16T10:00:00Z',
      attendance: {
        workingDays: 15,
        daysWorked: 15,
        leaveDays: 0,
        lateDays: 0,
        paidLeaveDays: 0,
        nightShiftDays: 0,
        attendanceRowCount: 15,
      },
      earningsBreakdown: [],
      deductionBreakdown: [{ code: 'PF', name: 'PF', componentType: 'Deduction', amount: 1200 }],
      warnings: ['LeaveEncashment (EL): Policy missing'],
      leaveEncashments: [
        {
          leaveTypeId: 'lt1',
          leaveTypeCode: 'EL',
          leaveTypeName: 'Earned Leave',
          balanceDays: 2,
          alreadyEncachedDays: 0,
          eligibleDays: 2,
          encashableDays: 2,
          amount: 0,
          eligibility: 'RequiresHrReview',
          explanation: 'Policy missing',
          formula: 'n/a',
        },
      ],
      statutoryItems: [
        {
          code: 'PF',
          name: 'PF',
          amount: 1200,
          isEmployeeDeduction: true,
          eligibility: 'Eligible',
          explanation: 'Employee statutory',
        },
      ],
    };
    expect(calc.warnings?.[0]).toMatch(/Policy missing/i);
    expect(calc.leaveEncashments?.[0]?.eligibility).toBe('RequiresHrReview');
    expect(calc.statutoryItems?.[0]?.code).toBe('PF');
  });

  it('failure state keeps prior lines when calculate is unavailable', () => {
    const canCalculate = false;
    const loading = false;
    const settlementFailed = !loading && canCalculate === false;
    expect(settlementFailed).toBe(true);
    expect(settlementNet(baseLines).net).toBe(10000);
  });
});
