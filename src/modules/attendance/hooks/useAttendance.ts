import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiMutation } from '@/hooks/api/useApiMutation';

import { ATTENDANCE_STATUS_META } from '../constants/attendance.constants';
import { attendanceKeys, attendanceQueries } from '../queries/attendance.queries';
import { attendanceService } from '../services/attendance.service';
import type { AttendanceRecord, MarkAttendancePayload } from '../types/attendance.types';

export function useAttendanceConsole(date: string) {
  return useQuery(attendanceQueries.console(date));
}

export function useMarkAttendance() {
  const queryClient = useQueryClient();
  return useApiMutation<AttendanceRecord, { record: AttendanceRecord } & MarkAttendancePayload>({
    mutationFn: ({ record, status, reason }) =>
      attendanceService.mark(record.id, { status, reason }),
    successMessage: (record) =>
      `${record.employee.fullName} marked ${ATTENDANCE_STATUS_META[record.status].label.toLowerCase()}`,
    errorTitle: 'Could not update the attendance',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: attendanceKeys.all }),
  });
}
