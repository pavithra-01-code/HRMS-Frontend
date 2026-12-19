import { startOfMonth, subDays } from 'date-fns';

import type {
  EmployeeStatus,
  EmploymentType,
  WorkMode,
} from '@/modules/employee/constants/employee.constants';
import type { Department, Employee } from '@/modules/employee/types/employee.types';
import type { EmployeeRef } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { createRandom, pick } from './random';

export const MOCK_DEPARTMENTS: Department[] = [
  { id: 'dep-eng', name: 'Engineering', icon: 'code' },
  { id: 'dep-prd', name: 'Product', icon: 'product' },
  { id: 'dep-sal', name: 'Sales', icon: 'deals' },
  { id: 'dep-mkt', name: 'Marketing', icon: 'campaigns' },
  { id: 'dep-fin', name: 'Finance', icon: 'finance' },
  { id: 'dep-ppl', name: 'People Operations', icon: 'people' },
];

const DESIGNATIONS: Record<string, string[]> = {
  'dep-eng': [
    'Software Engineer',
    'Senior Software Engineer',
    'Engineering Manager',
    'QA Engineer',
  ],
  'dep-prd': ['Product Manager', 'Product Designer', 'UX Researcher'],
  'dep-sal': ['Account Executive', 'Sales Manager', 'Sales Development Rep'],
  'dep-mkt': ['Marketing Specialist', 'Content Strategist', 'Growth Manager'],
  'dep-fin': ['Accountant', 'Financial Analyst', 'Finance Manager'],
  'dep-ppl': ['HR Generalist', 'Talent Partner', 'People Operations Lead'],
};

const FEMALE_FIRST_NAMES = [
  'Aditi',
  'Kavya',
  'Ananya',
  'Ishita',
  'Meera',
  'Pooja',
  'Sneha',
  'Riya',
  'Tanvi',
  'Divya',
];
const MALE_FIRST_NAMES = [
  'Arjun',
  'Vikram',
  'Rahul',
  'Karan',
  'Siddharth',
  'Nikhil',
  'Aditya',
  'Manish',
  'Varun',
  'Harsh',
];
// Interleaved so the seeded picks below keep producing the same people.
const FIRST_NAMES = FEMALE_FIRST_NAMES.flatMap((name, index) => [
  name,
  MALE_FIRST_NAMES[index] as string,
]);
const LAST_NAMES = [
  'Patel',
  'Reddy',
  'Nair',
  'Gupta',
  'Singh',
  'Rao',
  'Joshi',
  'Menon',
  'Das',
  'Bose',
  'Kulkarni',
  'Verma',
  'Chopra',
  'Pillai',
  'Shah',
];
const EMPLOYMENT_TYPES: EmploymentType[] = [
  'FULL_TIME',
  'FULL_TIME',
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERN',
];
const BLOOD_GROUPS = ['A+', 'B+', 'O+', 'AB+', 'O-'];

const EMPLOYEE_COUNT = 64;
const AVATAR_BASE = `${import.meta.env.BASE_URL}mock/avatars`;
/** Headshots in `public/mock/avatars`, ordered so consecutive picks look clearly different. */
const AVATAR_ORDER = {
  f: [1, 3, 5, 7, 2, 8, 4, 6, 10, 9],
  m: [1, 3, 5, 2, 7, 8, 4, 9, 6, 10],
} as const;

const femaleNames = new Set(FEMALE_FIRST_NAMES);

/** Cycles through each gender's photos so neighbouring rows rarely share a face. */
function createAvatarPicker() {
  const used = { f: 0, m: 0 };
  return (firstName: string) => {
    const gender = femaleNames.has(firstName) ? 'f' : 'm';
    const order = AVATAR_ORDER[gender];
    const number = order[used[gender] % order.length] ?? 1;
    used[gender] += 1;
    return `${AVATAR_BASE}/${gender}${String(number).padStart(2, '0')}.webp`;
  };
}

function statusFor(daysSinceJoining: number, random: () => number): EmployeeStatus {
  if (daysSinceJoining < 90) return 'PROBATION';
  const roll = random();
  if (roll < 0.06) return 'INACTIVE';
  if (roll < 0.12) return 'ON_LEAVE';
  return 'ACTIVE';
}

function workModeFor(roll: number): WorkMode {
  if (roll < 0.62) return 'ONSITE';
  if (roll < 0.88) return 'REMOTE';
  return 'HYBRID';
}

/** Minutes logged this week: a normal week, or a short one for people on leave. */
function weekMinutesFor(status: EmployeeStatus, roll: number): number {
  const base = status === 'ON_LEAVE' ? 600 : 2000;
  return base + Math.round((roll * 600) / 5) * 5;
}

export function createMockEmployees(today = new Date()): Employee[] {
  const random = createRandom(42);
  // Separate stream so fields added later do not reshuffle the existing demo people.
  const extra = createRandom(7);
  const monthStart = startOfMonth(today);
  const avatarFor = createAvatarPicker();

  return Array.from({ length: EMPLOYEE_COUNT }, (_, index) => {
    const firstName = pick(random, FIRST_NAMES);
    const lastName = pick(random, LAST_NAMES);
    const department = pick(random, MOCK_DEPARTMENTS);
    // A few people join this month so the dashboard has recent joiners.
    const joined =
      index < 3
        ? subDays(today, Math.min(index * 3, today.getDate() - 1))
        : subDays(monthStart, Math.floor(random() * 1400) + 1);
    const daysSinceJoining = Math.round((today.getTime() - joined.getTime()) / 86_400_000);
    const handle = `${firstName}.${lastName}${index}`.toLowerCase();

    const employee: Employee = {
      id: `emp-${index + 1}`,
      code: `EMP-${1001 + index}`,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      avatarUrl: avatarFor(firstName),
      workEmail: `${handle}@demo.com`,
      personalEmail: random() > 0.3 ? `${handle}@mail.com` : undefined,
      phone: `+91 9${String(Math.floor(random() * 1e9)).padStart(9, '0')}`,
      departmentId: department.id,
      departmentName: department.name,
      designation: pick(random, DESIGNATIONS[department.id] ?? ['Associate']),
      employmentType: pick(random, EMPLOYMENT_TYPES),
      workMode: workModeFor(extra()),
      status: statusFor(daysSinceJoining, random),
      dateOfJoining: toISODate(joined),
      bloodGroup: pick(random, BLOOD_GROUPS),
      salary: Math.round((400_000 + random() * 3_600_000) / 1000) * 1000,
      customFields: {},
    };
    return { ...employee, weekWorkedMinutes: weekMinutesFor(employee.status, extra()) };
  });
}

let sharedEmployees: Employee[] | undefined;

/** One demo workforce shared by every module's mock data, so names match across screens. */
export function mockEmployees(): Employee[] {
  sharedEmployees ??= createMockEmployees();
  return sharedEmployees;
}

/** Keeps handler mutations aligned with `employeeForDemoName` / preview resolution. */
export function setMockEmployees(next: Employee[]) {
  sharedEmployees = next;
}

export function toEmployeeRef({ id, code, fullName, avatarUrl }: Employee): EmployeeRef {
  return { id, code, fullName, avatarUrl };
}

/** The employee at `index`, wrapping around the workforce. */
export function employeeAt(index: number): Employee {
  const all = mockEmployees();
  return all[((index % all.length) + all.length) % all.length] as Employee;
}

function hashName(name: string) {
  let value = 0;
  for (const char of name) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}

/** Display names used outside the generated roster (roles, approvals, etc.). */
const DEMO_NAME_TO_EMPLOYEE_ID: Record<string, string> = {
  'Kavya M S': 'emp-7',
};

/** Resolve addon / designation demo names to a directory row for profile deep links. */
export function employeeForDemoName(name: string): Employee {
  const all = mockEmployees();
  const clean = name.trim();
  const pinned = DEMO_NAME_TO_EMPLOYEE_ID[clean];
  if (pinned) {
    const employee = all.find((row) => row.id === pinned);
    if (employee) return employee;
  }
  const exact = all.find((employee) => employee.fullName === clean);
  if (exact) return exact;

  const parts = clean.split(/\s+/).filter(Boolean);
  const first = parts[0];
  const lastToken = parts.at(-1);
  const lastName = lastToken && lastToken.length > 1 ? lastToken : undefined;
  const lastInitial =
    lastToken && lastToken.length === 1 ? lastToken.toUpperCase() : lastName?.[0]?.toUpperCase();

  if (first && lastName) {
    const both = all.find(
      (employee) => employee.firstName === first && employee.lastName === lastName,
    );
    if (both) return both;
  }

  if (first && lastInitial) {
    const byInitial = all.filter(
      (employee) =>
        employee.firstName === first && employee.lastName.toUpperCase().startsWith(lastInitial),
    );
    if (byInitial.length === 1) return byInitial[0] as Employee;
  }

  if (first) {
    const byFirst = all.filter((employee) => employee.firstName === first);
    if (byFirst.length === 1) return byFirst[0] as Employee;
  }

  return employeeAt(hashName(clean));
}
