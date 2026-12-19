export const ATTENDANCE_REQUEST_TYPES = {
  regularization: {
    title: 'Regularization',
    types: [
      { value: 'MissingPunch', label: 'Missing Punch' },
      { value: 'AttendanceCorrection', label: 'Attendance Correction' },
    ],
  },
  onduty: {
    title: 'On Duty',
    types: [{ value: 'OnDuty', label: 'On Duty' }],
  },
  wfh: {
    title: 'Work From Home',
    types: [{ value: 'WorkFromHome', label: 'Work From Home' }],
  },
  hourly: {
    title: 'Hourly Permission',
    types: [{ value: 'HourlyPermission', label: 'Hourly Permission' }],
  },
} as const;

export type AttendanceRequestKind = keyof typeof ATTENDANCE_REQUEST_TYPES;

export function attendanceTypeLabel(value: string): string {
  for (const module of Object.values(ATTENDANCE_REQUEST_TYPES)) {
    const found = module.types.find((type) => type.value === value);
    if (found) return found.label;
  }
  return value;
}
