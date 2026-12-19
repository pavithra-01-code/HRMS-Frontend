import { addDays, format, parseISO, subDays, subMonths } from 'date-fns';

import type { Employee } from '@/modules/employee/types/employee.types';
import {
  TREND_MONTHS,
  type CourseCategory,
  type CourseFormat,
} from '@/modules/learning/constants/learning.constants';
import type {
  CompletionMonth,
  Course,
  CourseLearner,
} from '@/modules/learning/types/learning.types';
import { toISODate } from '@/utils/date/parseDate';

import { toEmployeeRef } from './employees';
import { between, createRandom } from './random';
import { rosterEmployees } from './shifts';

const MANAGER_PATTERN = /manager|lead/i;
export const LEARNING_TEAM = 'Learning & Development';

interface CourseTemplate {
  id: string;
  title: string;
  description: string;
  category: CourseCategory;
  format: CourseFormat;
  durationMinutes: number;
  mandatory: boolean;
  /** Who it was assigned to. */
  audience: (employee: Employee) => boolean;
  /** How many days ago it was assigned, and the days given to finish. */
  assignedDaysAgo: number;
  dueDays: number;
  /** Chance an assignee has finished. */
  completionRate: number;
}

const everyone = () => true;
const inDepartments =
  (...ids: string[]) =>
  (employee: Employee) =>
    ids.includes(employee.departmentId);
const isManager = (employee: Employee) => MANAGER_PATTERN.test(employee.designation);

const TEMPLATES: CourseTemplate[] = [
  {
    id: 'course-posh',
    title: 'Prevention of sexual harassment (POSH)',
    description:
      'What harassment is, how to report it and how the Internal Committee handles a complaint.',
    category: 'COMPLIANCE',
    format: 'SELF_PACED',
    durationMinutes: 45,
    mandatory: true,
    audience: everyone,
    assignedDaysAgo: 75,
    dueDays: 45,
    completionRate: 0.88,
  },
  {
    id: 'course-infosec',
    title: 'Information security essentials',
    description: 'Phishing, passwords, device hygiene and how to report an incident.',
    category: 'COMPLIANCE',
    format: 'SELF_PACED',
    durationMinutes: 40,
    mandatory: true,
    audience: everyone,
    assignedDaysAgo: 40,
    dueDays: 30,
    completionRate: 0.74,
  },
  {
    id: 'course-conduct',
    title: 'Code of conduct and ethics',
    description: 'Conflicts of interest, gifts, anti-bribery and speaking up.',
    category: 'COMPLIANCE',
    format: 'SELF_PACED',
    durationMinutes: 30,
    mandatory: true,
    audience: everyone,
    assignedDaysAgo: 120,
    dueDays: 30,
    completionRate: 0.95,
  },
  {
    id: 'course-privacy',
    title: 'Data privacy and the DPDP Act',
    description:
      'Handling personal data lawfully: consent, purpose limits, retention and breaches.',
    category: 'COMPLIANCE',
    format: 'SELF_PACED',
    durationMinutes: 35,
    mandatory: true,
    audience: everyone,
    assignedDaysAgo: 12,
    dueDays: 30,
    completionRate: 0.35,
  },
  {
    id: 'course-orientation',
    title: 'New joiner orientation',
    description: 'Our story, how teams work together, tools, benefits and the first 90 days.',
    category: 'ONBOARDING',
    format: 'BLENDED',
    durationMinutes: 180,
    mandatory: false,
    audience: (employee) => employee.status === 'PROBATION',
    assignedDaysAgo: 20,
    dueDays: 30,
    completionRate: 0.6,
  },
  {
    id: 'course-secure-coding',
    title: 'Secure coding practices',
    description: 'OWASP top ten, threat modelling and secure code review for engineers.',
    category: 'TECHNICAL',
    format: 'SELF_PACED',
    durationMinutes: 240,
    mandatory: false,
    audience: inDepartments('dep-eng'),
    assignedDaysAgo: 60,
    dueDays: 60,
    completionRate: 0.55,
  },
  {
    id: 'course-cloud',
    title: 'Cloud fundamentals',
    description: 'Compute, storage, networking and cost basics on a major cloud platform.',
    category: 'TECHNICAL',
    format: 'SELF_PACED',
    durationMinutes: 360,
    mandatory: false,
    audience: inDepartments('dep-eng', 'dep-prd'),
    assignedDaysAgo: 90,
    dueDays: 90,
    completionRate: 0.48,
  },
  {
    id: 'course-excel',
    title: 'Advanced Excel for finance',
    description: 'Lookups, pivot tables, scenario models and month-end reconciliations.',
    category: 'TECHNICAL',
    format: 'LIVE',
    durationMinutes: 300,
    mandatory: false,
    audience: inDepartments('dep-fin'),
    assignedDaysAgo: 50,
    dueDays: 45,
    completionRate: 0.7,
  },
  {
    id: 'course-first-manager',
    title: 'First-time manager programme',
    description: 'Delegation, one-on-ones, feedback and running a team through change.',
    category: 'LEADERSHIP',
    format: 'LIVE',
    durationMinutes: 480,
    mandatory: false,
    audience: isManager,
    assignedDaysAgo: 100,
    dueDays: 90,
    completionRate: 0.62,
  },
  {
    id: 'course-inclusive-hiring',
    title: 'Inclusive hiring',
    description: 'Structured interviews, reducing bias and writing inclusive job descriptions.',
    category: 'LEADERSHIP',
    format: 'BLENDED',
    durationMinutes: 120,
    mandatory: false,
    audience: (employee) => isManager(employee) || employee.departmentId === 'dep-ppl',
    assignedDaysAgo: 30,
    dueDays: 45,
    completionRate: 0.45,
  },
  {
    id: 'course-feedback',
    title: 'Giving and receiving feedback',
    description: 'Practical frameworks for timely, specific and kind feedback.',
    category: 'SOFT_SKILLS',
    format: 'LIVE',
    durationMinutes: 90,
    mandatory: false,
    audience: (employee) => Number(employee.id.replace(/\D/g, '')) % 3 === 0,
    assignedDaysAgo: 45,
    dueDays: 60,
    completionRate: 0.66,
  },
  {
    id: 'course-selling',
    title: 'Consultative selling',
    description: 'Discovery calls, objection handling and building a mutual close plan.',
    category: 'SOFT_SKILLS',
    format: 'BLENDED',
    durationMinutes: 210,
    mandatory: false,
    audience: inDepartments('dep-sal', 'dep-mkt'),
    assignedDaysAgo: 35,
    dueDays: 45,
    completionRate: 0.58,
  },
];

export function learnerFor(
  employee: Employee,
  assignedOn: string,
  dueDate: string | undefined,
): CourseLearner {
  return {
    employee: toEmployeeRef(employee),
    departmentId: employee.departmentId,
    departmentName: employee.departmentName,
    status: 'NOT_STARTED',
    progress: 0,
    assignedOn,
    dueDate,
  };
}

const STARTED_SHARE = 0.6;

function learnersOf(template: CourseTemplate, today: Date, random: () => number): CourseLearner[] {
  const assigned = toISODate(subDays(today, template.assignedDaysAgo));
  const todayIso = toISODate(today);
  return rosterEmployees()
    .filter(template.audience)
    .map((employee): CourseLearner => {
      // Joiners get the course on their first day.
      const assignedOn = employee.dateOfJoining > assigned ? employee.dateOfJoining : assigned;
      const dueDate = toISODate(addDays(parseISO(assignedOn), template.dueDays));
      const base = learnerFor(employee, assignedOn, dueDate);
      if (random() < template.completionRate) {
        const finished = addDays(parseISO(assignedOn), between(random, 0, template.dueDays));
        const completedOn = toISODate(finished) > todayIso ? todayIso : toISODate(finished);
        return { ...base, status: 'COMPLETED', progress: 100, completedOn };
      }
      const started = random() < STARTED_SHARE;
      const progress = started ? between(random, 10, 90) : 0;
      if (dueDate < todayIso) return { ...base, status: 'OVERDUE', progress };
      return { ...base, status: started ? 'IN_PROGRESS' : 'NOT_STARTED', progress };
    });
}

export function createCourses(today = new Date()): Course[] {
  const random = createRandom(Number(format(today, 'yyyyMM')) + 19);
  return TEMPLATES.map((template) => ({
    id: template.id,
    title: template.title,
    description: template.description,
    category: template.category,
    format: template.format,
    durationMinutes: template.durationMinutes,
    mandatory: template.mandatory,
    owner: LEARNING_TEAM,
    createdAt: toISODate(subDays(today, template.assignedDaysAgo + 14)),
    learners: learnersOf(template, today, random),
  }));
}

/** Completions per month, plus earlier months from courses no longer in the catalogue. */
export function completionTrend(courses: readonly Course[], today = new Date()): CompletionMonth[] {
  const random = createRandom(Number(format(today, 'yyyyMM')) + 23);
  return Array.from({ length: TREND_MONTHS }, (_, index) => {
    const period = format(subMonths(today, TREND_MONTHS - 1 - index), 'yyyy-MM');
    const recorded = courses
      .flatMap((course) => course.learners)
      .filter((learner) => learner.completedOn?.startsWith(period)).length;
    return { period, completions: recorded + between(random, 18, 34) };
  });
}
