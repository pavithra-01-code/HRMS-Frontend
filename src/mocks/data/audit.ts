import { format, setHours, setMinutes, setSeconds, subDays, subMinutes, subMonths } from 'date-fns';

import type { Employee } from '@/modules/employee/types/employee.types';
import type {
  AuditAction,
  AuditModule,
  AuditSeverity,
} from '@/modules/audit/constants/audit.constants';
import type { AuditActor, AuditEvent } from '@/modules/audit/types/audit.types';
import { buildDiff } from '@/modules/audit/utils/auditTrail';
import { DEMO_ACCOUNTS } from '@/modules/auth/constants/auth.constants';

import { mockEmployees } from './employees';
import { createRandom, pick, between } from './random';
import { MOCK_USERS, type MockUser } from './users';

const EVENT_COUNT = 300;
const HISTORY_DAYS = 30;
const WORKDAY_START_HOUR = 8;
const WORKDAY_HOURS = 12;

type Snapshot = Record<string, string | null>;

interface Network {
  prefix: string;
  location: string;
}

const OFFICE_NETWORKS: Network[] = [
  { prefix: '103.21.58', location: 'Bengaluru, IN' },
  { prefix: '115.112.44', location: 'Pune, IN' },
  { prefix: '49.36.121', location: 'Mumbai, IN' },
  { prefix: '122.171.19', location: 'Bengaluru, IN' },
];
const UNUSUAL_NETWORK: Network = { prefix: '185.220.101', location: 'Frankfurt, DE' };
const INTERNAL_NETWORK: Network = { prefix: '10.20.4', location: 'Internal · ap-south-1' };

const DEVICES = [
  'Chrome 129 · Windows 11',
  'Edge 129 · Windows 11',
  'Chrome 129 · macOS 15',
  'Safari 18 · macOS 15',
  'HRMS app 4.2 · Android 14',
  'HRMS app 4.2 · iOS 18',
  'Firefox 131 · Ubuntu 24.04',
];
const SERVICE_DEVICE = 'Service account · API';

const CITIES = ['Bengaluru', 'Pune', 'Mumbai', 'Hyderabad', 'Chennai'];
const DOCUMENT_KINDS = [
  'Form 16 FY 2025-26',
  'Offer letter',
  'Payslip Sep 2026',
  'Relieving letter',
];
const BANKS = ['HDFC0001234', 'ICIC0000456', 'SBIN0004321', 'UTIB0000789'];

const userLabel = (user: MockUser) =>
  DEMO_ACCOUNTS.find((account) => account.email === user.email)?.label ?? 'User';

export const auditActorFor = (user: MockUser): AuditActor => ({
  id: user.id,
  name: user.fullName,
  avatarUrl: user.avatarUrl,
  role: userLabel(user),
});

const employeeActor = (employee: Employee): AuditActor => ({
  id: employee.id,
  name: employee.fullName,
  avatarUrl: employee.avatarUrl,
  role: employee.designation,
});

const SYSTEM_ACTORS = {
  payroll: { id: 'svc-payroll', name: 'Payroll scheduler', role: 'Scheduled job' },
  biometric: { id: 'svc-biometric', name: 'Biometric sync', role: 'Integration' },
} satisfies Record<string, AuditActor>;

type ActorPool = 'ADMINS' | 'HR' | 'PAYROLL' | 'MANAGERS' | 'ANYONE';

function actorPools(): Record<ActorPool, AuditActor[]> {
  const employees = mockEmployees();
  const demo = MOCK_USERS.map(auditActorFor);
  const [admin, hr, manager, lead] = demo;
  const inDepartment = (departmentId: string) =>
    employees.filter((employee) => employee.departmentId === departmentId).map(employeeActor);
  const managers = employees
    .filter((employee) => employee.designation.includes('Manager'))
    .map(employeeActor);
  const present = (actors: Array<AuditActor | undefined>) =>
    actors.filter((actor): actor is AuditActor => actor !== undefined);
  return {
    ADMINS: present([admin, hr]),
    HR: present([hr, ...inDepartment('dep-ppl').slice(0, 4)]),
    PAYROLL: inDepartment('dep-fin').slice(0, 3),
    MANAGERS: present([manager, lead, ...managers.slice(0, 5)]),
    ANYONE: [...demo, ...employees.slice(0, 40).map(employeeActor)],
  };
}

interface TemplateContext {
  random: () => number;
  subject: Employee;
  actor: AuditActor;
  now: Date;
}

interface TemplateResult {
  summary: string;
  entityType: string;
  entityId: string;
  entityLabel: string;
  before?: Snapshot;
  after?: Snapshot;
  sensitive?: string[];
  network?: Network;
}

interface EventTemplate {
  module: AuditModule;
  action: AuditAction;
  severity: AuditSeverity;
  weight: number;
  actors: ActorPool | AuditActor;
  build: (context: TemplateContext) => TemplateResult;
}

const personLabel = (employee: Employee) => `${employee.fullName} (${employee.code})`;
const employeeEntity = (employee: Employee) => ({
  entityType: 'Employee',
  entityId: employee.id,
  entityLabel: personLabel(employee),
});
const previousMonth = (now: Date) => format(subMonths(now, 1), 'MMM yyyy');
const digits = (random: () => number, length: number) =>
  Array.from({ length }, () => between(random, 0, 9)).join('');

const TEMPLATES: EventTemplate[] = [
  {
    module: 'AUTH',
    action: 'LOGIN',
    severity: 'INFO',
    weight: 60,
    actors: 'ANYONE',
    build: ({ random, actor }) => ({
      summary: 'Signed in',
      entityType: 'Session',
      entityId: `sess_${digits(random, 10)}`,
      entityLabel: random() > 0.4 ? 'Google Workspace SSO' : 'Password + OTP',
      after: { User: actor.name },
    }),
  },
  {
    module: 'AUTH',
    action: 'LOGIN',
    severity: 'NOTICE',
    weight: 6,
    actors: 'ANYONE',
    build: ({ random, actor }) => ({
      summary: `Failed sign-in attempts (${between(random, 2, 4)})`,
      entityType: 'Account',
      entityId: actor.id,
      entityLabel: actor.name,
    }),
  },
  {
    module: 'AUTH',
    action: 'LOGIN',
    severity: 'CRITICAL',
    weight: 2,
    actors: 'ANYONE',
    build: ({ actor }) => ({
      summary: 'Account locked after 5 failed sign-ins',
      entityType: 'Account',
      entityId: actor.id,
      entityLabel: actor.name,
      before: { 'Account status': 'Active' },
      after: { 'Account status': 'Locked' },
      network: UNUSUAL_NETWORK,
    }),
  },
  {
    module: 'EMPLOYEE',
    action: 'UPDATE',
    severity: 'INFO',
    weight: 30,
    actors: 'HR',
    build: ({ random, subject }) => {
      const from = pick(random, CITIES);
      const to = pick(
        random,
        CITIES.filter((city) => city !== from),
      );
      return {
        summary: 'Updated employee profile',
        ...employeeEntity(subject),
        before: { Designation: subject.designation, 'Work location': from },
        after: {
          Designation: random() > 0.5 ? `Senior ${subject.designation}` : subject.designation,
          'Work location': to,
        },
      };
    },
  },
  {
    module: 'EMPLOYEE',
    action: 'UPDATE',
    severity: 'NOTICE',
    weight: 8,
    actors: 'HR',
    build: ({ random, subject }) => ({
      summary: 'Changed bank account details',
      ...employeeEntity(subject),
      before: { 'Bank account': digits(random, 14), IFSC: pick(random, BANKS) },
      after: { 'Bank account': digits(random, 14), IFSC: pick(random, BANKS) },
      sensitive: ['Bank account'],
    }),
  },
  {
    module: 'EMPLOYEE',
    action: 'UPDATE',
    severity: 'NOTICE',
    weight: 4,
    actors: 'HR',
    build: ({ random, subject }) => ({
      summary: 'Updated PAN and Aadhaar',
      ...employeeEntity(subject),
      before: { PAN: null, Aadhaar: null },
      after: {
        PAN: `ABCPK${digits(random, 4)}F`,
        Aadhaar: `${digits(random, 4)} ${digits(random, 4)} ${digits(random, 4)}`,
      },
      sensitive: ['PAN', 'Aadhaar'],
    }),
  },
  {
    module: 'EMPLOYEE',
    action: 'CREATE',
    severity: 'INFO',
    weight: 6,
    actors: 'HR',
    build: ({ subject }) => ({
      summary: 'Added a new employee',
      ...employeeEntity(subject),
      before: {},
      after: {
        Name: subject.fullName,
        'Employee code': subject.code,
        Department: subject.departmentName,
        Designation: subject.designation,
        'Date of joining': subject.dateOfJoining,
      },
    }),
  },
  {
    module: 'EMPLOYEE',
    action: 'DELETE',
    severity: 'CRITICAL',
    weight: 1,
    actors: 'ADMINS',
    build: ({ subject }) => ({
      summary: 'Deleted an employee record',
      ...employeeEntity(subject),
      before: { Name: subject.fullName, 'Employee code': subject.code, Status: 'Inactive' },
      after: {},
    }),
  },
  {
    module: 'EMPLOYEE',
    action: 'EXPORT',
    severity: 'NOTICE',
    weight: 5,
    actors: 'HR',
    build: ({ random }) => ({
      summary: 'Exported the employee directory',
      entityType: 'Report',
      entityId: `rpt_${digits(random, 6)}`,
      entityLabel: `Employee directory · ${mockEmployees().length} rows`,
    }),
  },
  {
    module: 'PAYROLL',
    action: 'APPROVE',
    severity: 'NOTICE',
    weight: 3,
    actors: 'PAYROLL',
    build: ({ now }) => ({
      summary: 'Approved the payroll run',
      entityType: 'Payroll run',
      entityId: `pr_${format(subMonths(now, 1), 'yyyyMM')}`,
      entityLabel: `Payroll · ${previousMonth(now)}`,
      before: { Status: 'Pending approval' },
      after: { Status: 'Approved' },
    }),
  },
  {
    module: 'PAYROLL',
    action: 'UPDATE',
    severity: 'NOTICE',
    weight: 6,
    actors: 'PAYROLL',
    build: ({ random, subject }) => {
      const ctc = subject.salary ?? 1_200_000;
      const revised = Math.round((ctc * (1 + between(random, 6, 18) / 100)) / 1000) * 1000;
      return {
        summary: 'Revised salary (CTC)',
        ...employeeEntity(subject),
        before: { 'Annual CTC': `₹${ctc}`, 'Effective from': null },
        after: { 'Annual CTC': `₹${revised}`, 'Effective from': '2026-10-01' },
        sensitive: ['Annual CTC'],
      };
    },
  },
  {
    module: 'PAYROLL',
    action: 'EXPORT',
    severity: 'NOTICE',
    weight: 3,
    actors: 'PAYROLL',
    build: ({ now }) => ({
      summary: 'Downloaded the bank transfer file',
      entityType: 'Payroll run',
      entityId: `pr_${format(subMonths(now, 1), 'yyyyMM')}`,
      entityLabel: `HDFC bulk transfer · ${previousMonth(now)}`,
    }),
  },
  {
    module: 'PAYROLL',
    action: 'UPDATE',
    severity: 'INFO',
    weight: 4,
    actors: 'PAYROLL',
    build: ({ subject }) => ({
      summary: 'Updated the tax regime declaration',
      ...employeeEntity(subject),
      before: { 'Tax regime': 'Old regime' },
      after: { 'Tax regime': 'New regime (115BAC)' },
    }),
  },
  {
    module: 'PAYROLL',
    action: 'CREATE',
    severity: 'INFO',
    weight: 3,
    actors: SYSTEM_ACTORS.payroll,
    build: ({ now }) => ({
      summary: 'Generated payslips',
      entityType: 'Payroll run',
      entityId: `pr_${format(subMonths(now, 1), 'yyyyMM')}`,
      entityLabel: `Payslips · ${previousMonth(now)} · ${mockEmployees().length} employees`,
      network: INTERNAL_NETWORK,
    }),
  },
  {
    module: 'LEAVE',
    action: 'APPROVE',
    severity: 'INFO',
    weight: 20,
    actors: 'MANAGERS',
    build: ({ random, subject }) => ({
      summary: 'Approved a leave request',
      entityType: 'Leave request',
      entityId: `lv_${digits(random, 6)}`,
      entityLabel: `${subject.fullName} · Earned leave · ${between(random, 1, 5)} days`,
      before: { Status: 'Pending' },
      after: { Status: 'Approved' },
    }),
  },
  {
    module: 'LEAVE',
    action: 'UPDATE',
    severity: 'INFO',
    weight: 5,
    actors: 'HR',
    build: ({ random, subject }) => {
      const balance = between(random, 4, 18);
      return {
        summary: 'Adjusted a leave balance',
        ...employeeEntity(subject),
        before: { 'Earned leave balance': String(balance), Reason: null },
        after: {
          'Earned leave balance': String(balance + 2),
          Reason: 'Comp-off for weekend release support',
        },
      };
    },
  },
  {
    module: 'LEAVE',
    action: 'UPDATE',
    severity: 'NOTICE',
    weight: 2,
    actors: 'ADMINS',
    build: () => ({
      summary: 'Changed the leave policy',
      entityType: 'Policy',
      entityId: 'lp_2026',
      entityLabel: 'Leave policy 2026',
      before: { 'Carry-forward cap': '30 days' },
      after: { 'Carry-forward cap': '45 days' },
    }),
  },
  {
    module: 'ATTENDANCE',
    action: 'UPDATE',
    severity: 'INFO',
    weight: 15,
    actors: 'MANAGERS',
    build: ({ random, subject, now }) => ({
      summary: 'Regularised attendance',
      entityType: 'Attendance',
      entityId: `att_${digits(random, 6)}`,
      entityLabel: `${subject.fullName} · ${format(subDays(now, between(random, 1, 6)), 'd MMM')}`,
      before: { 'Check-in': null, Status: 'Absent' },
      after: { 'Check-in': `09:${between(random, 10, 55)}`, Status: 'Present' },
    }),
  },
  {
    module: 'ATTENDANCE',
    action: 'CREATE',
    severity: 'INFO',
    weight: 4,
    actors: SYSTEM_ACTORS.biometric,
    build: ({ random }) => ({
      summary: `Imported ${between(random, 180, 420)} biometric punches`,
      entityType: 'Device sync',
      entityId: `dev_${digits(random, 4)}`,
      entityLabel: random() > 0.5 ? 'eSSL K90 · Bengaluru HQ' : 'eSSL K90 · Pune Baner',
      network: INTERNAL_NETWORK,
    }),
  },
  {
    module: 'ACCESS',
    action: 'PERMISSION_CHANGE',
    severity: 'CRITICAL',
    weight: 3,
    actors: 'ADMINS',
    build: ({ subject }) => ({
      summary: 'Granted the HR admin role',
      entityType: 'User',
      entityId: subject.id,
      entityLabel: personLabel(subject),
      before: { Roles: 'Employee' },
      after: { Roles: 'Employee, HR admin' },
    }),
  },
  {
    module: 'ACCESS',
    action: 'PERMISSION_CHANGE',
    severity: 'NOTICE',
    weight: 3,
    actors: 'ADMINS',
    build: ({ subject }) => ({
      summary: 'Revoked the payroll processor role',
      entityType: 'User',
      entityId: subject.id,
      entityLabel: personLabel(subject),
      before: { Roles: 'Employee, Payroll processor' },
      after: { Roles: 'Employee' },
    }),
  },
  {
    module: 'ACCESS',
    action: 'IMPERSONATE',
    severity: 'CRITICAL',
    weight: 2,
    actors: 'ADMINS',
    build: ({ random, subject }) => ({
      summary: 'Started an impersonation session',
      entityType: 'User',
      entityId: subject.id,
      entityLabel: personLabel(subject),
      after: {
        Reason: `Ticket HR-${between(random, 2100, 2400)} · payslip not visible`,
        Duration: `${between(random, 5, 25)} min`,
      },
    }),
  },
  {
    module: 'ACCESS',
    action: 'UPDATE',
    severity: 'NOTICE',
    weight: 3,
    actors: 'ADMINS',
    build: ({ subject }) => ({
      summary: 'Reset password and two-factor enrolment',
      entityType: 'User',
      entityId: subject.id,
      entityLabel: personLabel(subject),
      before: { 'Two-factor': 'Enrolled' },
      after: { 'Two-factor': 'Re-enrolment required' },
    }),
  },
  {
    module: 'DOCUMENTS',
    action: 'EXPORT',
    severity: 'NOTICE',
    weight: 8,
    actors: 'HR',
    build: ({ random, subject }) => ({
      summary: 'Downloaded a document',
      entityType: 'Document',
      entityId: `doc_${digits(random, 6)}`,
      entityLabel: `${pick(random, DOCUMENT_KINDS)} · ${subject.fullName}`,
    }),
  },
  {
    module: 'DOCUMENTS',
    action: 'CREATE',
    severity: 'INFO',
    weight: 8,
    actors: 'HR',
    build: ({ random, subject }) => ({
      summary: 'Uploaded a document',
      entityType: 'Document',
      entityId: `doc_${digits(random, 6)}`,
      entityLabel: `${pick(random, DOCUMENT_KINDS)} · ${subject.fullName}`,
      after: { Visibility: 'Employee and HR', 'E-signature': 'Requested' },
    }),
  },
  {
    module: 'DOCUMENTS',
    action: 'DELETE',
    severity: 'NOTICE',
    weight: 2,
    actors: 'HR',
    build: ({ random, subject }) => ({
      summary: 'Deleted a document',
      entityType: 'Document',
      entityId: `doc_${digits(random, 6)}`,
      entityLabel: `Old address proof · ${subject.fullName}`,
    }),
  },
  {
    module: 'SETTINGS',
    action: 'UPDATE',
    severity: 'CRITICAL',
    weight: 1,
    actors: 'ADMINS',
    build: () => ({
      summary: 'Relaxed the two-factor requirement',
      entityType: 'Security setting',
      entityId: 'sec_mfa',
      entityLabel: 'Sign-in security',
      before: { 'Two-factor required for': 'All users' },
      after: { 'Two-factor required for': 'Admins and managers' },
    }),
  },
  {
    module: 'SETTINGS',
    action: 'UPDATE',
    severity: 'NOTICE',
    weight: 3,
    actors: 'ADMINS',
    build: () => ({
      summary: 'Updated the password policy',
      entityType: 'Security setting',
      entityId: 'sec_password',
      entityLabel: 'Password policy',
      before: { 'Minimum length': '8', 'Expires after': '90 days' },
      after: { 'Minimum length': '12', 'Expires after': '180 days' },
    }),
  },
  {
    module: 'SETTINGS',
    action: 'UPDATE',
    severity: 'INFO',
    weight: 3,
    actors: 'ADMINS',
    build: () => ({
      summary: 'Updated the holiday calendar',
      entityType: 'Holiday calendar',
      entityId: 'hol_ka_2026',
      entityLabel: 'Holiday calendar 2026 · Karnataka',
      before: { 'Public holidays': '12' },
      after: { 'Public holidays': '13' },
    }),
  },
  {
    module: 'SETTINGS',
    action: 'CREATE',
    severity: 'NOTICE',
    weight: 1,
    actors: 'ADMINS',
    build: ({ random }) => ({
      summary: 'Created an API token for the Tally integration',
      entityType: 'API token',
      entityId: `tok_${digits(random, 6)}`,
      entityLabel: 'Tally Prime connector',
      after: { Token: `hrms_live_${digits(random, 16)}`, Scope: 'payroll:read' },
      sensitive: ['Token'],
    }),
  },
];

const REVIEW_NOTES = [
  'Confirmed with the requester; change was approved in the access review.',
  'Expected. Linked to helpdesk ticket and closed after verification.',
  'Verified the sign-in source; user reset their password with IT.',
];

function pickTemplate(random: () => number): EventTemplate {
  const total = TEMPLATES.reduce((sum, template) => sum + template.weight, 0);
  let roll = random() * total;
  for (const template of TEMPLATES) {
    roll -= template.weight;
    if (roll < 0) return template;
  }
  return TEMPLATES[0] as EventTemplate;
}

function timestampFor(random: () => number, now: Date): Date {
  const day = subDays(now, between(random, 0, HISTORY_DAYS - 1));
  const time = setSeconds(
    setMinutes(
      setHours(day, WORKDAY_START_HOUR + Math.floor(random() * WORKDAY_HOURS)),
      between(random, 0, 59),
    ),
    between(random, 0, 59),
  );
  return time > now ? subMinutes(now, between(random, 1, 90)) : time;
}

export const ipFor = (random: () => number, network: Network) =>
  `${network.prefix}.${between(random, 2, 250)}`;

export const OFFICE_NETWORK = OFFICE_NETWORKS[0] as Network;

export function createAuditEvents(now = new Date()): AuditEvent[] {
  const random = createRandom(707);
  const pools = actorPools();
  const employees = mockEmployees();
  const [admin, hr] = MOCK_USERS;

  const events = Array.from({ length: EVENT_COUNT }, () => {
    const template = pickTemplate(random);
    const actor =
      typeof template.actors === 'string' ? pick(random, pools[template.actors]) : template.actors;
    const subject = pick(random, employees);
    const result = template.build({ random, subject, actor, now });
    const timestamp = timestampFor(random, now);
    const network = result.network ?? pick(random, OFFICE_NETWORKS);
    const service = network === INTERNAL_NETWORK;
    const event: Omit<AuditEvent, 'id'> = {
      timestamp: timestamp.toISOString(),
      module: template.module,
      action: template.action,
      severity: template.severity,
      actor,
      summary: result.summary,
      entityType: result.entityType,
      entityId: result.entityId,
      entityLabel: result.entityLabel,
      ipAddress: ipFor(random, network),
      location: network.location,
      device: service ? SERVICE_DEVICE : pick(random, DEVICES),
      requestId: `req_${digits(random, 12)}`,
      changes:
        result.before || result.after
          ? buildDiff(result.before ?? {}, result.after ?? {}, result.sensitive)
          : [],
    };
    const olderThanADay = now.getTime() - timestamp.getTime() > 86_400_000;
    const reviewer = actor.id === admin?.id ? hr : admin;
    if (event.severity === 'CRITICAL' && olderThanADay && reviewer && random() < 0.6) {
      event.review = {
        by: reviewer.fullName,
        at: subMinutes(now, between(random, 60, 600)).toISOString(),
        note: pick(random, REVIEW_NOTES),
      };
    }
    return event;
  });

  return events
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .map((event, index) => ({ id: `aud-${EVENT_COUNT - index}`, ...event }));
}
