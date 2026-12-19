import { leaveApi } from '@/services/hrms/leave';
import { timeOperationsApi } from '@/services/hrms/timeOperations';
import type { ID } from '@/types/common/common.types';

import type {
  AccrualRun,
  AdjustBalancePayload,
  EmployeeBalances,
  LeaveBalanceOverview,
  RunAccrualPayload,
} from '../types/leave.types';

export const leaveService = {
  balances: async (): Promise<LeaveBalanceOverview> => {
    const page = await timeOperationsApi.balances({
      pageNumber: '1',
      pageSize: '1000',
    });

    const byEmployee = new Map<string, EmployeeBalances>();
    for (const row of page.items ?? []) {
      const existing = byEmployee.get(row.employeeId);
      const balance = {
        code: row.leaveTypeCode || row.leaveTypeName,
        opening: row.carriedForwardDays,
        accrued: row.entitledDays,
        adjusted: 0,
        used: row.usedDays,
        pending: 0,
        available: row.availableDays,
      };
      if (existing) {
        existing.balances.push(balance);
      } else {
        byEmployee.set(row.employeeId, {
          employee: {
            id: row.employeeId,
            code: row.employeeCode,
            fullName: row.employeeName,
          },
          designation: '',
          departmentId: row.employeeId,
          departmentName: '',
          balances: [balance],
          adjustments: [],
        });
      }
    }

    const policies = Array.from(
      new Map(
        (page.items ?? []).map((row) => [
          row.leaveTypeCode || row.leaveTypeId,
          {
            code: row.leaveTypeCode || row.leaveTypeId,
            name: row.leaveTypeName,
            tone: 'primary' as const,
            annualQuota: row.entitledDays,
            accrual: 'MONTHLY' as const,
            carryForwardMax: row.carriedForwardDays,
            encashable: false,
          },
        ]),
      ).values(),
    );

    const now = new Date();
    return {
      policies,
      employees: Array.from(byEmployee.values()),
      runs: [],
      nextPeriod: `${now.getFullYear()}-${String(now.getMonth() + 2).padStart(2, '0')}`.replace(
        /-13$/,
        `-${now.getFullYear() + 1}-01`,
      ),
    };
  },

  adjust: async (employeeId: ID, payload: AdjustBalancePayload): Promise<EmployeeBalances> => {
    const overview = await leaveService.balances();
    const employee = overview.employees.find((row) => row.employee.id === employeeId);
    if (!employee) throw new Error('Employee leave balances not found.');

    const target = employee.balances.find((b) => b.code === payload.code);
    if (!target) throw new Error(`Leave type ${payload.code} not found.`);

    const signed = payload.kind === 'DEBIT' ? -Math.abs(payload.days) : Math.abs(payload.days);
    await timeOperationsApi.updateBalances({
      employeeId: String(employeeId),
      year: new Date().getFullYear(),
      items: employee.balances.map((b) => ({
        id: b.code,
        entitledDays: b.code === payload.code ? b.accrued + signed : b.accrued,
        usedDays: b.used,
        carriedForwardDays: b.opening,
      })),
    });

    return {
      ...employee,
      balances: employee.balances.map((b) =>
        b.code === payload.code
          ? {
              ...b,
              adjusted: b.adjusted + signed,
              available: b.available + signed,
            }
          : b,
      ),
      adjustments: [
        {
          id: crypto.randomUUID(),
          code: payload.code,
          days: signed,
          reason: payload.reason,
          by: 'HR',
          at: new Date().toISOString(),
        },
        ...employee.adjustments,
      ],
    };
  },

  runAccrual: async (payload: RunAccrualPayload): Promise<AccrualRun> => ({
    period: payload.period,
    runAt: new Date().toISOString(),
    runBy: 'System',
    employees: 0,
    daysCredited: 0,
  }),

  /** ESS leave summary / requests — production endpoints. */
  mySummary: (year = new Date().getFullYear()) => leaveApi.summary(year),
  myRequests: (year = new Date().getFullYear()) => leaveApi.requests(year),
  submitRequest: (payload: Parameters<typeof leaveApi.save>[0]) => leaveApi.save(payload),
  cancelRequest: (id: string) => leaveApi.cancel(id),
};
