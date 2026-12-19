import type { EmployeeRef, ID, MonthTrend } from '@/types/common/common.types';

import type {
  AttendancePeriod,
  AttendanceState,
  EventTone,
  LeaveDecision,
  WorkHoursPeriod,
} from '../constants/dashboard.constants';

/**
 * Home-page summaries served by the backend's dashboard endpoints. Attendance, leave and
 * recruitment figures move to their own modules once those are built.
 */
export interface DashboardKpi {
  value: number;
  /** Denominator shown after the value, e.g. "124 / 138". */
  outOf?: number;
  /** Change against the previous period, in percent. */
  change: number;
  trend: MonthTrend;
  note: string;
}

export interface PipelineStage {
  key: string;
  label: string;
  count: number;
}

export interface WorkHoursPoint {
  label: string;
  /** Hours. */
  work: number;
  overtime: number;
  /** Non-working day; drawn muted. */
  weekend?: boolean;
  /** Today / this week; its label is emphasised. */
  current?: boolean;
}

export interface WorkHoursSummary {
  points: WorkHoursPoint[];
  totalMinutes: number;
  /** Against the previous period. */
  changeMinutes: number;
}

export type PersonRef = EmployeeRef & { designation: string };

export interface LeaveRequest {
  id: ID;
  employee: PersonRef;
  leaveType: string;
  days: number;
  /** yyyy-MM-dd */
  from: string;
  to: string;
  /** The employee's note on the request. */
  reason?: string;
  /** Who acts next, e.g. "HR · final approval". */
  stage?: string;
}

export interface JobOpening {
  id: ID;
  title: string;
  summary: string;
  tags: string[];
  /** yyyy-MM-dd */
  activeUntil: string;
  applicants: number;
  topCandidate: PersonRef & { stage: string };
}

export interface InterviewSchedule {
  id: ID;
  /** The role being hired for, shown as a tag. */
  role: string;
  title: string;
  /** ISO timestamps. */
  start: string;
  end: string;
  /** First few panelists and candidates; `participantCount` is the full number. */
  participants: EmployeeRef[];
  participantCount: number;
  meetingUrl: string;
}

export interface ActivityEntry {
  id: ID;
  actor: EmployeeRef;
  action: string;
  /** What the action was on, highlighted after the action, e.g. a project name. */
  target?: string;
  /** ISO timestamp. */
  at: string;
}

export interface Birthday {
  employee: PersonRef;
  /** This year's birthday, yyyy-MM-dd. */
  date: string;
  /** The current user already sent wishes. */
  wished: boolean;
}

/** Headcount per attendance state; for longer periods these are person-days. */
export type AttendanceBreakdown = Record<AttendanceState, number>;

export interface OrganisationOverview {
  attendance: Record<AttendancePeriod, AttendanceBreakdown>;
  presentToday: DashboardKpi;
  onLeaveAbsent: DashboardKpi;
  openPositions: DashboardKpi;
  pipeline: {
    stages: PipelineStage[];
    openRoles: number;
    newApplicants: EmployeeRef[];
    newApplicantsThisWeek: number;
  };
  workHours: Record<WorkHoursPeriod, WorkHoursSummary>;
  leaveRequests: LeaveRequest[];
  featuredJob: JobOpening;
  interviews: InterviewSchedule[];
  activities: ActivityEntry[];
  /** Upcoming birthdays, soonest first. */
  birthdays: Birthday[];
}

export interface MyAttendance {
  location: string;
  distanceMeters: number;
  /** ISO timestamp; null when clocked out. */
  clockedInAt: string | null;
  /** ISO timestamp of today's shift end. */
  shiftEndsAt: string;
  note: string;
}

export interface ScheduleEvent {
  id: ID;
  title: string;
  /** ISO timestamps. */
  start: string;
  end: string;
  location: string;
  tone: EventTone;
}

export interface UpcomingEvent {
  id: ID;
  title: string;
  /** yyyy-MM-dd */
  date: string;
  kind: string;
}

export interface MyDay {
  attendance: MyAttendance;
  schedule: ScheduleEvent[];
  upcoming: UpcomingEvent[];
}

export interface PunchPayload {
  note: string;
}

export interface LeaveDecisionPayload {
  id: ID;
  decision: LeaveDecision;
}

export interface BirthdayWishPayload {
  employeeId: ID;
  /** For the confirmation message only; not sent. */
  fullName: string;
}
