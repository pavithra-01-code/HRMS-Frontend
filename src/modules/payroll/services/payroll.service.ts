import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { PAYROLL_ENDPOINTS } from '../constants/payroll.constants';
import type {
  HoldSalaryPayload,
  PayrollEntry,
  PayrollOverview,
  PayrollRun,
  RunActionPayload,
} from '../types/payroll.types';

export const payrollService = {
  overview: () => apiClient.get<PayrollOverview>(PAYROLL_ENDPOINTS.run).then((r) => r.data),

  action: (payload: RunActionPayload) =>
    apiClient.post<PayrollRun>(PAYROLL_ENDPOINTS.action, payload).then((r) => r.data),

  hold: (employeeId: ID, payload: HoldSalaryPayload) =>
    apiClient.post<PayrollEntry>(PAYROLL_ENDPOINTS.hold(employeeId), payload).then((r) => r.data),
};
