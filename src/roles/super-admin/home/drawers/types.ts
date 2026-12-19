export type DashboardDrawerType =
  | 'employees'
  | 'present'
  | 'pending-leave'
  | 'payroll'
  | 'workforce-trend'
  | 'status-mix'
  | 'attendance'
  | 'attendance-insights'
  | 'leave-mix'
  | 'companies'
  | 'celebrations'
  | 'activity'
  | 'queues'
  | 'holidays';

export type DashboardDrawerState = {
  type: DashboardDrawerType;
  /** Optional slice / status / month / day label for filtered panels. */
  focus?: string;
  /** Optional ISO date range for attendance insights drawer. */
  startDate?: string;
  endDate?: string;
};

export type DashboardActivityItem = {
  who: string;
  what: string;
  when?: string | null;
};

export type DashboardQueueItem = {
  label: string;
  count: string;
  tone?: string;
  to: string;
};
