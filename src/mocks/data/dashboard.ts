import { addDays, format, isSameDay, setHours, setMinutes, startOfWeek } from 'date-fns';

import type { EventTone } from '@/modules/dashboard/constants/dashboard.constants';
import type {
  ActivityEntry,
  AttendanceBreakdown,
  Birthday,
  InterviewSchedule,
  LeaveRequest,
  MyAttendance,
  OrganisationOverview,
  PersonRef,
  ScheduleEvent,
  UpcomingEvent,
  WorkHoursPoint,
} from '@/modules/dashboard/types/dashboard.types';
import type { Employee } from '@/modules/employee/types/employee.types';
import type { EmployeeRef, MonthTrend } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

const WEEK_LENGTH = 7;
const WORKING_DAYS = 5;
const WORKING_DAYS_PER_MONTH = 22;
const OVERTIME_PATTERN = [3, 0, 5, 0, 4];

const toPerson = ({ id, code, fullName, avatarUrl, designation }: Employee): PersonRef => ({
  id,
  code,
  fullName,
  avatarUrl,
  designation,
});

/** A gentle wave around `base`, for sparklines; `phase` shifts it so two waves differ. */
const wave = (base: number, spread: number, length = 12, phase = 0) =>
  Array.from({ length }, (_, index) =>
    Math.max(
      0,
      Math.round(base + Math.sin((index + phase) * 1.3) * spread + ((index + phase) % 3) - 1),
    ),
  );

/** Daily values this month so far and the same days of last month, which sat `change`% lower. */
const monthTrend = (base: number, spread: number, change: number, today: Date): MonthTrend => ({
  thisMonth: wave(base, spread, today.getDate()),
  lastMonth: wave(base / (1 + change / 100), spread, today.getDate(), 2),
});

const at = (day: Date, hour: number, minute = 0) =>
  setMinutes(setHours(day, hour), minute).toISOString();

const toRef = ({ id, code, fullName, avatarUrl }: Employee): EmployeeRef => ({
  id,
  code,
  fullName,
  avatarUrl,
});

const INTERVIEW_ROLES = [
  { role: 'UI/UX Designer', start: [13, 0], minutes: 80 },
  { role: 'iOS Developer', start: [14, 0], minutes: 140 },
] as const;
const INTERVIEW_PANEL_SIZE = 7;
const INTERVIEW_AVATARS = 4;

export function createInterviews(employees: Employee[], today = new Date()): InterviewSchedule[] {
  return INTERVIEW_ROLES.map(({ role, start: [hour, minute], minutes }, index) => {
    const day = addDays(today, index);
    const start = at(day, hour, minute);
    return {
      id: `interview-${index + 1}`,
      role,
      title: `Interview Candidates - ${role}`,
      start,
      end: new Date(new Date(start).getTime() + minutes * 60_000).toISOString(),
      participants: employees
        .slice(20 + index * INTERVIEW_AVATARS, 20 + (index + 1) * INTERVIEW_AVATARS)
        .map(toRef),
      participantCount: INTERVIEW_PANEL_SIZE,
      meetingUrl: `https://meet.example.com/interview-${index + 1}`,
    };
  });
}

const ACTIVITY_TEMPLATES: Array<{
  action: string;
  target?: string;
  minutesAgo: number;
}> = [
  { action: 'Added new project', target: 'HRMS Dashboard', minutesAgo: 12 },
  { action: 'Commented on uploaded document', minutesAgo: 40 },
  { action: 'Approved task projects', minutesAgo: 75 },
  { action: 'Requested access to module', target: 'Tickets', minutesAgo: 110 },
  { action: 'Downloaded app reports', minutesAgo: 150 },
  { action: 'Completed new project', target: 'HMS', minutesAgo: 205 },
];

/** Latest first. */
export function createActivities(employees: Employee[], now = new Date()): ActivityEntry[] {
  return ACTIVITY_TEMPLATES.flatMap(({ action, target, minutesAgo }, index) => {
    const actor = employees[30 + index * 3];
    if (!actor) return [];
    return [
      {
        id: `activity-${index + 1}`,
        actor: toRef(actor),
        action,
        target,
        at: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
      },
    ];
  });
}

/** Employee index and days from today; the +4 one matches the upcoming-events birthday. */
const BIRTHDAY_PLAN = [
  { index: 10, inDays: 0 },
  { index: 12, inDays: 1 },
  { index: 15, inDays: 1 },
  { index: 7, inDays: 4 },
];

export function createBirthdays(employees: Employee[], today = new Date()): Birthday[] {
  return BIRTHDAY_PLAN.flatMap(({ index, inDays }) => {
    const employee = employees[index];
    return employee
      ? [{ employee: toPerson(employee), date: toISODate(addDays(today, inDays)), wished: false }]
      : [];
  });
}

export function createOrganisationOverview(
  employees: Employee[],
  today = new Date(),
): Omit<OrganisationOverview, 'leaveRequests' | 'birthdays'> {
  const current = employees.filter((e) => e.status !== 'INACTIVE');
  const onLeave = current.filter((e) => e.status === 'ON_LEAVE').length;
  const absent = Math.max(2, Math.round(current.length * 0.04));
  const present = current.length - onLeave - absent;
  const remote = current.filter((e) => e.status === 'ACTIVE' && e.workMode === 'REMOTE').length;
  const todayAttendance: AttendanceBreakdown = {
    present: present - remote,
    remote,
    onLeave,
    absent,
  };
  /** Person-days over `days` working days, with a little day-to-day variation. */
  const overDays = (days: number, absentRate: number): AttendanceBreakdown => {
    const absentDays = Math.round(current.length * days * absentRate);
    const leaveDays = Math.round(onLeave * days * 0.8);
    const remoteDays = Math.round(remote * days * 1.1);
    return {
      present: current.length * days - absentDays - leaveDays - remoteDays,
      remote: remoteDays,
      onLeave: leaveDays,
      absent: absentDays,
    };
  };

  const monday = startOfWeek(today, { weekStartsOn: 1 });
  const week: WorkHoursPoint[] = Array.from({ length: WEEK_LENGTH }, (_, index) => {
    const day = addDays(monday, index);
    const weekend = index >= WORKING_DAYS;
    return {
      label: format(day, 'EEE d'),
      work: weekend ? 0.5 : 22 + ((index * 7) % 6),
      overtime: weekend ? 0 : (OVERTIME_PATTERN[index] ?? 0),
      weekend,
      current: isSameDay(day, today),
    };
  });
  const currentWeek = Math.min(Math.floor((today.getDate() - 1) / WEEK_LENGTH), 3);
  const month: WorkHoursPoint[] = ['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((label, index) => ({
    label,
    work: 112 + ((index * 13) % 20),
    overtime: 8 + ((index * 5) % 9),
    current: index === currentWeek,
  }));
  const minutes = (points: WorkHoursPoint[]) =>
    Math.round(points.reduce((sum, p) => sum + p.work + p.overtime, 0) * 60 + 54);

  const applicants = current.slice(-4).map(toRef);
  const [firstEmployee] = current;
  if (!firstEmployee) throw new Error('Mock dashboard needs at least one employee');
  const candidate = current.find((e) => e.designation === 'Software Engineer') ?? firstEmployee;

  return {
    attendance: {
      today: todayAttendance,
      week: overDays(WORKING_DAYS, 0.05),
      month: overDays(WORKING_DAYS_PER_MONTH, 0.06),
    },
    presentToday: {
      value: present,
      outOf: current.length,
      change: 2.5,
      trend: monthTrend(present - 2, 3, 2.5, today),
      note: `${Math.round((present / current.length) * 100)}% attendance rate`,
    },
    onLeaveAbsent: {
      value: onLeave + absent,
      change: 5.6,
      trend: monthTrend(onLeave + absent, 2, 5.6, today),
      note: `${onLeave} on approved leave · ${absent} absent`,
    },
    openPositions: {
      value: 12,
      change: 4.0,
      trend: monthTrend(11, 2, 4.0, today),
      note: '4 in final interview stage',
    },
    pipeline: {
      stages: [
        { key: 'applied', label: 'Applied', count: 248 },
        { key: 'screening', label: 'Screening', count: 96 },
        { key: 'interview', label: 'Interview', count: 42 },
        { key: 'offer', label: 'Offer sent', count: 12 },
        { key: 'hired', label: 'Hired', count: 6 },
      ],
      openRoles: 12,
      newApplicants: applicants,
      newApplicantsThisWeek: 18,
    },
    workHours: {
      week: { points: week, totalMinutes: minutes(week), changeMinutes: 490 },
      month: { points: month, totalMinutes: minutes(month), changeMinutes: -135 },
    },
    featuredJob: {
      id: 'job-1',
      title: 'Junior Frontend Developer',
      summary:
        'Build and ship accessible interfaces for our internal HR products with React and TypeScript.',
      tags: ['Engineering', 'Full-time', 'Hybrid'],
      activeUntil: toISODate(addDays(today, 23)),
      applicants: 34,
      topCandidate: { ...toPerson(candidate), stage: 'Final stage' },
    },
    interviews: createInterviews(employees, today),
    activities: createActivities(employees, today),
  };
}

const LEAVE_TYPES = ['Sick leave', 'Annual leave', 'Casual leave'];
const LEAVE_REASONS = ['Fever and doctor visit', 'Family trip to Pondicherry', "Sister's wedding"];

export function createLeaveRequests(employees: Employee[], today = new Date()): LeaveRequest[] {
  return employees
    .filter((e) => e.status === 'ACTIVE')
    .slice(3, 6)
    .map((employee, index) => {
      const days = [4, 2, 3][index] ?? 1;
      const from = addDays(today, 3 + index * 4);
      return {
        id: `leave-${index + 1}`,
        employee: toPerson(employee),
        leaveType: LEAVE_TYPES[index % LEAVE_TYPES.length] ?? 'Leave',
        days,
        from: toISODate(from),
        to: toISODate(addDays(from, days - 1)),
        reason: LEAVE_REASONS[index % LEAVE_REASONS.length],
        stage: 'HR · final approval',
      };
    });
}

const EVENT_TEMPLATES: Array<{
  title: string;
  location: string;
  tone: EventTone;
  start: [number, number];
  minutes: number;
}> = [
  {
    title: 'Remote member consultation',
    location: 'Google Meet',
    tone: 'info',
    start: [9, 30],
    minutes: 30,
  },
  {
    title: 'Collect member data',
    location: 'HR room',
    tone: 'success',
    start: [11, 0],
    minutes: 45,
  },
  {
    title: 'Interview · UI candidate',
    location: 'Zoom',
    tone: 'warning',
    start: [14, 0],
    minutes: 60,
  },
  {
    title: 'Weekly performance sync',
    location: 'Board room',
    tone: 'primary',
    start: [16, 30],
    minutes: 30,
  },
];

/** Two to four meetings on each weekday of the current week. */
export function createSchedule(today = new Date()): ScheduleEvent[] {
  const monday = startOfWeek(today, { weekStartsOn: 1 });
  return Array.from({ length: 5 }, (_, dayIndex) => addDays(monday, dayIndex)).flatMap(
    (day, dayIndex) =>
      EVENT_TEMPLATES.filter((_, index) => (index + dayIndex) % 4 !== 3 || dayIndex % 2 === 0).map(
        (template, index) => {
          const [hour, minute] = template.start;
          const start = at(day, hour, minute);
          return {
            id: `event-${dayIndex}-${index}`,
            title: template.title,
            location: template.location,
            tone: template.tone,
            start,
            end: new Date(new Date(start).getTime() + template.minutes * 60_000).toISOString(),
          };
        },
      ),
  );
}

export function createUpcomingEvents(employees: Employee[], today = new Date()): UpcomingEvent[] {
  const birthday = employees[7];
  return [
    { id: 'up-1', title: 'Quarterly town hall', date: toISODate(addDays(today, 2)), kind: 'Event' },
    ...(birthday
      ? [
          {
            id: 'up-2',
            title: `${birthday.fullName}'s birthday`,
            date: toISODate(addDays(today, 4)),
            kind: 'Birthday',
          },
        ]
      : []),
    { id: 'up-3', title: 'Wellness Friday', date: toISODate(addDays(today, 6)), kind: 'Event' },
    { id: 'up-4', title: 'Public holiday', date: toISODate(addDays(today, 12)), kind: 'Holiday' },
  ];
}

export function createAttendance(today = new Date()): MyAttendance {
  return {
    location: 'Head office',
    distanceMeters: 130,
    clockedInAt: at(today, 9, 32),
    shiftEndsAt: at(today, 18, 30),
    note: '',
  };
}
