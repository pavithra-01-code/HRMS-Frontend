import { differenceInCalendarDays } from 'date-fns';

import {
  CLEARANCE_DEPARTMENTS,
  DEFAULT_NOTICE_DAYS,
  OFFBOARDING_ENDPOINTS,
  SETTLEMENT_ACTION_META,
  type ClearanceDepartment,
} from '@/modules/offboarding/constants/offboarding.constants';
import type {
  ClearanceUpdatePayload,
  ExitCase,
  InitiateExitPayload,
  SettlementActionPayload,
} from '@/modules/offboarding/types/offboarding.types';
import { PERMISSIONS } from '@/permissions/permissions';
import { toISODate } from '@/utils/date/parseDate';

import { mockEmployees } from '../data/employees';
import {
  createExits,
  pendingClearances,
  settlementLines,
  toExitEmployee,
} from '../data/offboarding';
import { MockHttpError, type MockRequest, type MockRoute } from '../mockServer';

import { requirePermission } from './session';

const DEFAULT_LEAVE_BALANCE = 8;

let exits = createExits();

const requireManager = (request: MockRequest) =>
  requirePermission(request, PERMISSIONS.OFFBOARDING.MANAGE);

function findExit(id: string | undefined): ExitCase {
  const exit = exits.find((item) => item.id === id);
  if (!exit) throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Exit not found' });
  return exit;
}

function save(exit: ExitCase): ExitCase {
  exits = exits.map((item) => (item.id === exit.id ? exit : item));
  return exit;
}

const isDepartment = (value: string | undefined): value is ClearanceDepartment =>
  CLEARANCE_DEPARTMENTS.some((department) => department === value);

export const offboardingHandlers: MockRoute[] = [
  {
    method: 'GET',
    path: OFFBOARDING_ENDPOINTS.exits,
    handler: (request) => {
      requireManager(request);
      return { data: { exits } };
    },
  },
  {
    method: 'POST',
    path: OFFBOARDING_ENDPOINTS.exits,
    handler: (request) => {
      requireManager(request);
      const payload = request.body as InitiateExitPayload;
      const employee = mockEmployees().find((item) => item.id === payload.employeeId);
      if (!employee) {
        throw new MockHttpError(422, {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: { employeeId: 'Unknown employee' },
        });
      }
      if (exits.some((exit) => exit.employee.id === employee.id)) {
        throw new MockHttpError(422, {
          code: 'VALIDATION',
          message: 'Validation failed',
          fieldErrors: { employeeId: 'An exit is already in progress for this employee' },
        });
      }
      const details = {
        exitType: payload.exitType,
        resignedOn: payload.resignedOn,
        lastWorkingDay: payload.lastWorkingDay,
        noticeDays: DEFAULT_NOTICE_DAYS,
      };
      const exit: ExitCase = {
        id: `exit-${Date.now()}`,
        employee: toExitEmployee(employee),
        reason: payload.reason,
        ...details,
        clearances: pendingClearances(),
        settlement: {
          status: 'DRAFT',
          lines: settlementLines(employee, details, { leaveDays: DEFAULT_LEAVE_BALANCE }),
        },
        rehireEligible: payload.exitType !== 'TERMINATION',
      };
      exits = [exit, ...exits];
      return { status: 201, data: exit };
    },
  },
  {
    method: 'PATCH',
    path: OFFBOARDING_ENDPOINTS.clearance(':exitId', ':department'),
    handler: (request) => {
      const user = requireManager(request);
      const exit = findExit(request.params.exitId);
      const { department } = request.params;
      if (!isDepartment(department)) {
        throw new MockHttpError(404, { code: 'NOT_FOUND', message: 'Unknown clearance' });
      }
      if (exit.settlement.status !== 'DRAFT') {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Clearances are locked once the settlement is approved',
        });
      }
      const { cleared } = request.body as ClearanceUpdatePayload;
      return {
        data: save({
          ...exit,
          clearances: exit.clearances.map((clearance) =>
            clearance.department === department
              ? {
                  department,
                  status: cleared ? 'CLEARED' : 'PENDING',
                  clearedBy: cleared ? user.fullName : undefined,
                  clearedAt: cleared ? new Date().toISOString() : undefined,
                }
              : clearance,
          ),
        }),
      };
    },
  },
  {
    method: 'POST',
    path: OFFBOARDING_ENDPOINTS.settlement(':exitId'),
    handler: (request) => {
      const user = requireManager(request);
      const exit = findExit(request.params.exitId);
      const { action } = request.body as SettlementActionPayload;
      const meta = SETTLEMENT_ACTION_META[action];
      const pending = exit.clearances.some((clearance) => clearance.status !== 'CLEARED');
      const today = new Date();
      if (exit.settlement.status !== meta.from) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: `The settlement is already ${exit.settlement.status.toLowerCase()}`,
        });
      }
      if (pending || differenceInCalendarDays(new Date(exit.lastWorkingDay), today) > 0) {
        throw new MockHttpError(409, {
          code: 'CONFLICT',
          message: 'Settle only after the last working day, once every department has cleared',
        });
      }
      return {
        data: save({
          ...exit,
          settlement: {
            ...exit.settlement,
            status: meta.to,
            approvedBy: action === 'APPROVE' ? user.fullName : exit.settlement.approvedBy,
            paidOn: action === 'PAY' ? toISODate(today) : exit.settlement.paidOn,
          },
        }),
      };
    },
  },
];
