import { LEAVE_ENDPOINTS } from '@/modules/leave/constants/leave.constants';
import type {
  AccrualRun,
  AdjustBalancePayload,
  EmployeeBalances,
  RunAccrualPayload,
} from '@/modules/leave/types/leave.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { mockEmployees } from '../data/employees';
import {
  MOCK_LEAVE_POLICIES,
  createLeaveState,
  nextAccrualPeriod,
  withAdjustment,
} from '../data/leave';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const state = createLeaveState();

const requireBalances = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.LEAVE.MANAGE_BALANCES);

function validation(field: string, message: string): never {
  throw new MockHttpError(422, {
    code: 'VALIDATION',
    message: 'Validation failed',
    fieldErrors: { [field]: message },
  });
}

export const leaveHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: LEAVE_ENDPOINTS.balances,
    handler: (request) => {
      requireBalances(request);
      return {
        data: {
          policies: MOCK_LEAVE_POLICIES,
          employees: state.employees,
          runs: state.runs,
          nextPeriod: nextAccrualPeriod(state.runs),
        },
      };
    },
  },
  {
    method: 'POST',
    path: LEAVE_ENDPOINTS.adjust(':employeeId'),
    handler: (request) => {
      const user = requireBalances(request);
      const payload = request.body as AdjustBalancePayload;
      const current = state.employees.find(
        (item) => item.employee.id === request.params.employeeId,
      );
      if (!current)
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Employee not found' });
      const balance = current.balances.find((item) => item.code === payload.code);
      if (!balance) validation('code', 'This leave type does not apply to the employee');
      const days = payload.kind === 'CREDIT' ? payload.days : -payload.days;
      if (balance.available + days < 0) {
        validation('days', `Only ${balance.available} days are available to debit`);
      }
      const updated: EmployeeBalances = {
        ...current,
        balances: current.balances.map((item) =>
          item.code === payload.code ? withAdjustment(item, days) : item,
        ),
        adjustments: [
          {
            id: `adj-${Date.now()}`,
            code: payload.code,
            days,
            reason: payload.reason,
            by: user.fullName,
            at: new Date().toISOString(),
          },
          ...current.adjustments,
        ],
      };
      state.employees = state.employees.map((item) => (item === current ? updated : item));
      return { data: updated };
    },
  },
  {
    method: 'POST',
    path: LEAVE_ENDPOINTS.runAccrual,
    handler: (request) => {
      const user = requireBalances(request);
      const { period } = request.body as RunAccrualPayload;
      const expected = nextAccrualPeriod(state.runs);
      if (period !== expected) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: `The next accrual to run is ${expected}`,
        });
      }
      const periodStart = `${period}-01`;
      if (periodStart > toISODate(new Date())) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'An accrual can only run from the first day of its month',
        });
      }
      const joinedBefore = new Set(
        mockEmployees()
          .filter((employee) => employee.dateOfJoining < periodStart)
          .map((employee) => employee.id),
      );
      const monthly = MOCK_LEAVE_POLICIES.filter((policy) => policy.accrual === 'MONTHLY');
      let credited = 0;
      let eligible = 0;
      state.employees = state.employees.map((item) => {
        if (!joinedBefore.has(item.employee.id)) return item;
        eligible += 1;
        return {
          ...item,
          balances: item.balances.map((balance) => {
            const policy = monthly.find((candidate) => candidate.code === balance.code);
            if (!policy) return balance;
            const credit = policy.annualQuota / 12;
            credited += credit;
            return {
              ...balance,
              accrued: balance.accrued + credit,
              available: balance.available + credit,
            };
          }),
        };
      });
      const run: AccrualRun = {
        period,
        runAt: new Date().toISOString(),
        runBy: user.fullName,
        employees: eligible,
        daysCredited: credited,
      };
      state.runs = [run, ...state.runs];
      return { status: 201, data: run };
    },
  },
];
