import { PAYROLL_ENDPOINTS, RUN_ACTION_META } from '@/modules/payroll/constants/payroll.constants';
import type {
  HoldSalaryPayload,
  PayrollRun,
  RunActionPayload,
} from '@/modules/payroll/types/payroll.types';
import { PERMISSIONS } from '@/permissions/permissions';

import { createPayrollRun, payrollHistory, statutoryDues, withHold } from '../data/payroll';
import { MockHttpError, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

let run: PayrollRun = createPayrollRun();
const history = payrollHistory(run);

export const payrollHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: PAYROLL_ENDPOINTS.run,
    handler: (request) => {
      requirePermission(request, PERMISSIONS.PAYROLL.VIEW);
      return { data: { run, history, statutory: statutoryDues(run) } };
    },
  },
  {
    method: 'POST',
    path: PAYROLL_ENDPOINTS.action,
    handler: (request) => {
      const user = requirePermission(request, PERMISSIONS.PAYROLL.PROCESS);
      const { action } = request.body as RunActionPayload;
      const meta = RUN_ACTION_META[action];
      if (run.status !== meta.from) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'The payroll run has moved on; refresh to see its current stage',
        });
      }
      const now = new Date().toISOString();
      run = {
        ...run,
        status: meta.to,
        ...(action === 'PROCESS' && { processedAt: now }),
        ...(action === 'APPROVE' && { approvedAt: now, approvedBy: user.fullName }),
        ...(action === 'DISBURSE' && { paidAt: now }),
      };
      return { data: run };
    },
  },
  {
    method: 'POST',
    path: PAYROLL_ENDPOINTS.hold(':employeeId'),
    handler: (request) => {
      requirePermission(request, PERMISSIONS.PAYROLL.PROCESS);
      const { hold, reason } = request.body as HoldSalaryPayload;
      if (run.status !== 'INPUTS' && run.status !== 'REVIEW') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Salaries can only be held before the payroll is approved',
        });
      }
      const current = run.entries.find((entry) => entry.employee.id === request.params.employeeId);
      if (!current) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Employee not in this run' });
      }
      const updated = withHold(current, hold, reason);
      run = {
        ...run,
        entries: run.entries.map((entry) => (entry === current ? updated : entry)),
      };
      return { data: updated };
    },
  },
];
