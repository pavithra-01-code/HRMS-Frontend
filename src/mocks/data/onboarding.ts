import {
  addDays,
  differenceInCalendarDays,
  isWeekend,
  setHours,
  setMinutes,
  startOfDay,
  subDays,
} from 'date-fns';

import {
  CHECKLIST_TEMPLATE,
  type TaskOwner,
} from '@/modules/onboarding/constants/onboarding.constants';
import type {
  InductionSession,
  Joiner,
  OnboardingTask,
} from '@/modules/onboarding/types/onboarding.types';
import type { Employee } from '@/modules/employee/types/employee.types';
import type { EmployeeRef } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { HR_SIGNER_NAME } from './documents';
import { mockEmployees, toEmployeeRef } from './employees';
import { locationOf } from './organization';
import { createRandom } from './random';
import { createCandidates, createJobs, hiredJoiningDate } from './recruitment';

/** Joiners this long after their joining date have finished onboarding. */
const SETTLED_AFTER_DAYS = 35;
const RECENT_JOINER_COUNT = 6;
/** Days ago the recent joiners started, used when the directory has too few new faces. */
const RECENT_JOIN_OFFSETS = [2, 8, 15, 23, 41, 56];
export function ownerName(owner: TaskOwner, joiner: Pick<Joiner, 'fullName' | 'manager'>): string {
  const names: Record<TaskOwner, string> = {
    HR: HR_SIGNER_NAME,
    IT: 'IT Service Desk',
    MANAGER: joiner.manager?.fullName ?? 'Reporting manager',
    ADMIN: 'Facilities team',
    EMPLOYEE: joiner.fullName,
  };
  return names[owner];
}

/** The standard checklist for a joiner; `isDone` decides which tasks are already ticked. */
export function buildChecklist(
  joiner: Pick<Joiner, 'id' | 'fullName' | 'manager' | 'joiningDate'>,
  isDone: (dueOn: Date) => boolean = () => false,
): OnboardingTask[] {
  const joining = new Date(joiner.joiningDate);
  return CHECKLIST_TEMPLATE.map((item, index) => {
    const due = addDays(joining, item.offsetDays);
    const done = isDone(due);
    return {
      id: `${joiner.id}-task-${index + 1}`,
      title: item.title,
      phase: item.phase,
      owner: item.owner,
      dueOn: toISODate(due),
      done,
      completedAt: done ? due.toISOString() : undefined,
      completedBy: done ? ownerName(item.owner, joiner) : undefined,
    };
  });
}

/** A teammate other than the joiner and their manager. */
function buddyFor(
  departmentId: Employee['departmentId'],
  exclude: ReadonlyArray<string | undefined>,
  seed: number,
): EmployeeRef | undefined {
  const team = mockEmployees().filter(
    (item) => item.departmentId === departmentId && !exclude.includes(item.id),
  );
  const buddy = team[(seed * 3) % Math.max(team.length, 1)];
  return buddy && toEmployeeRef(buddy);
}

function managerFor(departmentId: string, excludeId?: string): EmployeeRef | undefined {
  const team = mockEmployees().filter(
    (item) => item.departmentId === departmentId && item.id !== excludeId,
  );
  const manager = team.find((item) => /Manager|Lead/.test(item.designation)) ?? team[0];
  return manager && toEmployeeRef(manager);
}

export function createJoiners(today = new Date()): Joiner[] {
  const random = createRandom(909);
  const start = startOfDay(today);
  const decide = (joining: Date) => (due: Date) => {
    if (differenceInCalendarDays(start, joining) > SETTLED_AFTER_DAYS) return true;
    const daysUntilDue = differenceInCalendarDays(due, start);
    if (daysUntilDue < 0) return random() > 0.12;
    if (daysUntilDue <= 2) return random() < 0.4;
    return random() < 0.08;
  };

  const jobs = createJobs(today);
  const candidates = createCandidates(jobs, today);
  const hired = candidates.filter((candidate) => candidate.stage === 'HIRED');
  const upcoming = hired.map((candidate, index): Joiner => {
    const job = jobs.find((item) => item.id === candidate.jobId) ?? jobs[0];
    const joining = hiredJoiningDate(candidates, candidate, today);
    const base = {
      id: `joiner-${candidate.id}`,
      fullName: candidate.fullName,
      avatarUrl: candidate.avatarUrl,
      email: candidate.email,
      designation: job?.title ?? 'Associate',
      departmentName: job?.departmentName ?? '',
      location: job?.location ?? 'Bengaluru',
      joiningDate: toISODate(joining),
      manager: job?.hiringManager,
      buddy: job && buddyFor(job.departmentId, [job.hiringManager.id], index),
    };
    return { ...base, tasks: buildChecklist(base, decide(joining)) };
  });

  const recent = [...mockEmployees()]
    .sort((a, b) => b.dateOfJoining.localeCompare(a.dateOfJoining))
    .slice(0, RECENT_JOINER_COUNT)
    .map((employee, index): Joiner => {
      const actual = new Date(employee.dateOfJoining);
      const fallback = subDays(start, RECENT_JOIN_OFFSETS[index] ?? 30);
      const joining =
        differenceInCalendarDays(start, actual) <= (RECENT_JOIN_OFFSETS.at(-1) ?? 60)
          ? actual
          : fallback;
      const manager = managerFor(employee.departmentId, employee.id);
      const base = {
        id: `joiner-${employee.id}`,
        fullName: employee.fullName,
        avatarUrl: employee.avatarUrl,
        email: employee.workEmail,
        designation: employee.designation,
        departmentName: employee.departmentName,
        location: locationOf(employee),
        joiningDate: toISODate(joining),
        manager,
        buddy: buddyFor(employee.departmentId, [employee.id, manager?.id], index + 5),
      };
      return { ...base, tasks: buildChecklist(base, decide(joining)) };
    });

  return [...upcoming, ...recent].sort((a, b) => b.joiningDate.localeCompare(a.joiningDate));
}

interface SessionTemplate {
  title: string;
  hour: number;
  minute?: number;
  minutes: number;
  host: string;
  venue: string;
}

/** Rotated through the working days, a few per day. */
const WEEKDAY_SESSIONS: SessionTemplate[] = [
  {
    title: 'New joiner orientation',
    hour: 10,
    minutes: 120,
    host: HR_SIGNER_NAME,
    venue: 'Bengaluru HQ · Training room 2',
  },
  {
    title: 'IT, security and tools setup',
    hour: 14,
    minutes: 60,
    host: 'IT Service Desk',
    venue: 'Online · Google Meet',
  },
  {
    title: 'Benefits, payroll and policies',
    hour: 11,
    minutes: 60,
    host: HR_SIGNER_NAME,
    venue: 'Online · Google Meet',
  },
  {
    title: 'Meet your buddy',
    hour: 16,
    minute: 30,
    minutes: 30,
    host: 'Assigned buddies',
    venue: 'Bengaluru HQ · Café',
  },
  {
    title: 'Meet the leadership',
    hour: 16,
    minutes: 45,
    host: 'Aarav Mehta',
    venue: 'Bengaluru HQ · Town hall',
  },
  {
    title: 'Product walkthrough',
    hour: 12,
    minutes: 60,
    host: 'Product team',
    venue: 'Online · Zoom',
  },
  {
    title: 'POSH and code of conduct',
    hour: 9,
    minute: 30,
    minutes: 60,
    host: 'People Operations',
    venue: 'Bengaluru HQ · Training room 1',
  },
  {
    title: 'Culture and values workshop',
    hour: 15,
    minutes: 90,
    host: 'People Operations',
    venue: 'Bengaluru HQ · Atrium',
  },
  {
    title: 'Information security basics',
    hour: 11,
    minute: 30,
    minutes: 45,
    host: 'IT Service Desk',
    venue: 'Online · Google Meet',
  },
];

/** Self-paced modules joiners can finish over the weekend. */
const WEEKEND_SESSIONS: SessionTemplate[] = [
  {
    title: 'Self-paced: company history and customers',
    hour: 10,
    minutes: 45,
    host: 'Learning team',
    venue: 'Online · Learning portal',
  },
  {
    title: 'Self-paced: data privacy e-learning',
    hour: 11,
    minutes: 30,
    host: 'Learning team',
    venue: 'Online · Learning portal',
  },
];

/** Days of the induction programme before and after today, so every visible day is booked. */
const PROGRAMME_DAYS_BEFORE = 14;
const PROGRAMME_DAYS_AFTER = 28;

function sessionsFor(day: Date, dayIndex: number): SessionTemplate[] {
  if (isWeekend(day)) {
    return [WEEKEND_SESSIONS[dayIndex % WEEKEND_SESSIONS.length] as SessionTemplate];
  }
  const count = dayIndex % 3 === 0 ? 3 : 2;
  return Array.from(
    { length: count },
    (_, slot) =>
      WEEKDAY_SESSIONS[(dayIndex * 2 + slot) % WEEKDAY_SESSIONS.length] as SessionTemplate,
  );
}

/** The daily induction programme around today, attended by whoever joined in the 30 days before. */
export function createInductionSessions(joiners: Joiner[], today = new Date()): InductionSession[] {
  const first = subDays(startOfDay(today), PROGRAMME_DAYS_BEFORE);
  return Array.from({ length: PROGRAMME_DAYS_BEFORE + PROGRAMME_DAYS_AFTER + 1 }, (_, dayIndex) =>
    addDays(first, dayIndex),
  ).flatMap((day, dayIndex) => {
    const attendees = joiners
      .filter((joiner) => {
        const sinceJoining = differenceInCalendarDays(day, new Date(joiner.joiningDate));
        return sinceJoining >= 0 && sinceJoining <= 30;
      })
      .map(({ id, fullName, avatarUrl }) => ({ id, fullName, avatarUrl }));
    return sessionsFor(day, dayIndex).map((template, slot) => ({
      id: `induction-${dayIndex + 1}-${slot + 1}`,
      title: template.title,
      at: setMinutes(setHours(day, template.hour), template.minute ?? 0).toISOString(),
      durationMinutes: template.minutes,
      host: template.host,
      venue: template.venue,
      attendees,
    }));
  });
}
