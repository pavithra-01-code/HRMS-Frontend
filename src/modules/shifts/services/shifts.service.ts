import { apiClient } from '@/services/api/apiClient';
import type { ID } from '@/types/common/common.types';

import { SHIFT_ENDPOINTS } from '../constants/shifts.constants';
import type { AssignShiftPayload, Roster, RosterRow, WeekPayload } from '../types/shifts.types';

export const shiftsService = {
  roster: (weekStart: string) =>
    apiClient
      .get<Roster>(SHIFT_ENDPOINTS.roster, { params: { week: weekStart } })
      .then((r) => r.data),

  assign: (employeeId: ID, date: string, payload: AssignShiftPayload) =>
    apiClient
      .put<RosterRow>(SHIFT_ENDPOINTS.assignment(employeeId, date), payload)
      .then((r) => r.data),

  publish: (payload: WeekPayload) =>
    apiClient.post<Roster>(SHIFT_ENDPOINTS.publish, payload).then((r) => r.data),

  copyPrevious: (payload: WeekPayload) =>
    apiClient.post<Roster>(SHIFT_ENDPOINTS.copyPrevious, payload).then((r) => r.data),
};
