/**
 * Dashboard widget keys used by the role home layouts. Each must match the `key` of a
 * `dashboard.widget` contribution in a module manifest.
 */
export const DASHBOARD_WIDGETS = {
  EMPLOYEE_HEADCOUNT: 'employee.headcount',
  EMPLOYEE_RECENT_JOINERS: 'employee.recent-joiners',
  EMPLOYEE_TOTAL: 'employee.total',
  EMPLOYEE_GROWTH: 'employee.growth',
  EMPLOYEE_WORKFORCE: 'employee.workforce-distribution',
  EMPLOYEE_DIRECTORY: 'employee.directory-preview',
  PRESENT_TODAY: 'dashboard.present-today',
  ON_LEAVE_ABSENT: 'dashboard.on-leave-absent',
  OPEN_POSITIONS: 'dashboard.open-positions',
  RECRUITMENT_PIPELINE: 'dashboard.recruitment-pipeline',
  WORK_HOURS: 'dashboard.work-hours',
  ATTENDANCE_OVERVIEW: 'dashboard.attendance-overview',
  MY_ATTENDANCE: 'dashboard.my-attendance',
  MY_SCHEDULE: 'dashboard.my-schedule',
  LEAVE_REQUESTS: 'dashboard.leave-requests',
  FEATURED_JOB: 'dashboard.featured-job',
  INTERVIEW_SCHEDULES: 'dashboard.interview-schedules',
  RECENT_ACTIVITIES: 'dashboard.recent-activities',
  BIRTHDAYS: 'dashboard.birthdays',
} as const;
