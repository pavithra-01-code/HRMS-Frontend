import { setHours, setMinutes, subDays, subMinutes } from 'date-fns';

import { ROLES, type BuiltInRoleId, type RoleId } from '@/constants/role.constants';
import type {
  FieldAccess,
  FieldEntity,
} from '@/modules/access-control/constants/fieldSecurity.constants';
import type {
  AccessRole,
  AccessUser,
  RoleChange,
} from '@/modules/access-control/types/accessControl.types';
import type {
  FieldSecurityChange,
  SensitiveField,
} from '@/modules/access-control/types/fieldSecurity.types';
import type { ImpersonationSession } from '@/modules/access-control/types/impersonation.types';
import {
  PERMISSION_CATALOGUE,
  setPermission,
  sortPermissions,
} from '@/modules/access-control/utils/permissionMatrix';
import type { Permission } from '@/permissions/permission.types';
import { PERMISSIONS, WILDCARD_ALL } from '@/permissions/permissions';
import { ROLE_REGISTRY } from '@/roles/roleRegistry';

import { mockEmployees } from './employees';
import { between, createRandom, pick } from './random';
import { MOCK_USERS } from './users';

const {
  ATTENDANCE,
  AUDIT,
  DASHBOARD,
  DOCUMENT,
  EMPLOYEE,
  LEAVE,
  ONBOARDING,
  PAYROLL,
  RECRUITMENT,
  REPORT,
  SYSTEM,
} = PERMISSIONS;

const SUPER_ADMIN_NAME = 'Aarav Mehta';
const HR_ADMIN_NAME = 'Priya Sharma';
const PRODUCT_DEFAULT = 'Product default';
const BUILT_IN_UPDATED_DAYS_AGO = 120;

const BUILT_IN_DESCRIPTIONS: Record<BuiltInRoleId, string> = {
  SUPER_ADMIN: 'The whole tenant: platform settings, billing, security and every module.',
  HR_ADMIN: 'Every employee record, payroll, leave, hiring and day-to-day HR operations.',
  FINANCE: 'Payroll finance approve, lock/release, and company loan disbursement queues.',
  MANAGER: 'Their department: approvals, attendance, performance and department reports.',
  TEAM_LEAD: 'Their direct team: approvals, attendance and day-to-day planning.',
  MEMBER: 'Self-service: their own profile, leave, payslips, learning and helpdesk.',
};

export const CUSTOM_ROLE_IDS = {
  PAYROLL: 'role-payroll-specialist',
  TALENT: 'role-talent-acquisition',
  AUDITOR: 'role-internal-auditor',
} as const;

interface RoleVersionTemplate {
  daysAgo: number;
  by: string;
  added: Permission[];
  removed?: Permission[];
}

interface CustomRoleTemplate {
  id: string;
  name: string;
  description: string;
  /** Oldest first; the current permissions are these versions applied in order. */
  versions: RoleVersionTemplate[];
}

const CUSTOM_ROLES: CustomRoleTemplate[] = [
  {
    id: CUSTOM_ROLE_IDS.PAYROLL,
    name: 'Payroll Specialist',
    description:
      'Runs monthly payroll and statutory filings. Sees salaries but not performance or hiring data.',
    versions: [
      {
        daysAgo: 210,
        by: HR_ADMIN_NAME,
        added: [
          DASHBOARD.VIEW,
          EMPLOYEE.VIEW_ALL,
          EMPLOYEE.VIEW_SALARY,
          PAYROLL.VIEW,
          PAYROLL.PROCESS,
          ATTENDANCE.VIEW_ALL,
          REPORT.VIEW,
        ],
      },
      { daysAgo: 95, by: SUPER_ADMIN_NAME, added: [LEAVE.MANAGE_BALANCES, EMPLOYEE.EXPORT] },
      { daysAgo: 12, by: SUPER_ADMIN_NAME, added: [REPORT.BUILD], removed: [EMPLOYEE.EXPORT] },
    ],
  },
  {
    id: CUSTOM_ROLE_IDS.TALENT,
    name: 'Talent Acquisition',
    description: 'Owns hiring end to end: requisitions, interviews, offers and pre-boarding.',
    versions: [
      {
        daysAgo: 300,
        by: HR_ADMIN_NAME,
        added: [
          DASHBOARD.VIEW,
          EMPLOYEE.VIEW_ALL,
          RECRUITMENT.MANAGE,
          RECRUITMENT.MANAGE_OFFERS,
          REPORT.VIEW,
        ],
      },
      { daysAgo: 40, by: HR_ADMIN_NAME, added: [ONBOARDING.MANAGE, DOCUMENT.MANAGE] },
    ],
  },
  {
    id: CUSTOM_ROLE_IDS.AUDITOR,
    name: 'Internal Auditor',
    description:
      'Read-only access for the quarterly internal audit: audit trail, payroll and reports.',
    versions: [
      {
        daysAgo: 60,
        by: SUPER_ADMIN_NAME,
        added: [
          DASHBOARD.VIEW,
          EMPLOYEE.VIEW_ALL,
          PAYROLL.VIEW,
          AUDIT.VIEW,
          REPORT.VIEW,
          SYSTEM.VIEW,
        ],
      },
    ],
  },
];

const isCataloguePermission = (
  permission: Permission | typeof WILDCARD_ALL,
): permission is Permission => permission !== WILDCARD_ALL;

/** Built-in roles from the role registry ("*" expanded), then the tenant's custom roles. */
export function createAccessRoles(now = new Date()): AccessRole[] {
  const builtIn: AccessRole[] = Object.values(ROLE_REGISTRY).map((role) => ({
    id: role.id,
    name: role.name,
    description: BUILT_IN_DESCRIPTIONS[role.id],
    level: role.level,
    builtIn: true,
    permissions: role.permissions.includes(WILDCARD_ALL)
      ? [...PERMISSION_CATALOGUE]
      : sortPermissions(role.permissions.filter(isCataloguePermission)),
    userCount: 0,
    version: 1,
    updatedAt: subDays(now, BUILT_IN_UPDATED_DAYS_AGO).toISOString(),
    updatedBy: PRODUCT_DEFAULT,
    history: [],
  }));

  const custom = CUSTOM_ROLES.map((template): AccessRole => {
    let permissions: Permission[] = [];
    const history: RoleChange[] = template.versions.map((version, index) => {
      const removed = version.removed ?? [];
      permissions = removed.reduce(
        (list, permission) => setPermission(list, permission, false),
        sortPermissions([...permissions, ...version.added]),
      );
      return {
        version: index + 1,
        savedAt: subDays(now, version.daysAgo).toISOString(),
        savedBy: version.by,
        added: sortPermissions(version.added),
        removed: sortPermissions(removed),
      };
    });
    const latest = history[history.length - 1] as RoleChange;
    return {
      id: template.id,
      name: template.name,
      description: template.description,
      level: null,
      builtIn: false,
      permissions,
      userCount: 0,
      version: latest.version,
      updatedAt: latest.savedAt,
      updatedBy: latest.savedBy,
      history: history.reverse(),
    };
  });

  return [...builtIn, ...custom];
}

interface DemoProfile {
  department: string;
  designation: string;
  mfaEnabled: boolean;
  lastLoginMinutesAgo: number;
}

const DEMO_PROFILES: Record<BuiltInRoleId, DemoProfile> = {
  SUPER_ADMIN: {
    department: 'People Operations',
    designation: 'HRMS Platform Owner',
    mfaEnabled: true,
    lastLoginMinutesAgo: 3,
  },
  HR_ADMIN: {
    department: 'People Operations',
    designation: 'HR Business Partner',
    mfaEnabled: true,
    lastLoginMinutesAgo: 45,
  },
  FINANCE: {
    department: 'Finance',
    designation: 'Finance Approver',
    mfaEnabled: true,
    lastLoginMinutesAgo: 90,
  },
  MANAGER: {
    department: 'Engineering',
    designation: 'Engineering Manager',
    mfaEnabled: true,
    lastLoginMinutesAgo: 180,
  },
  TEAM_LEAD: {
    department: 'Engineering',
    designation: 'Tech Lead',
    mfaEnabled: true,
    lastLoginMinutesAgo: 600,
  },
  MEMBER: {
    department: 'Engineering',
    designation: 'Software Engineer',
    mfaEnabled: false,
    lastLoginMinutesAgo: 1500,
  },
};

const isBuiltInRole = (role: RoleId | undefined): role is BuiltInRoleId =>
  role !== undefined && Object.hasOwn(DEMO_PROFILES, role);

const PRIVILEGED_ROLES: readonly RoleId[] = [ROLES.SUPER_ADMIN, ROLES.HR_ADMIN];
const MANAGER_DESIGNATIONS = ['Engineering Manager', 'Sales Manager', 'Finance Manager'];
const LEAD_DESIGNATIONS = ['Product Manager', 'Growth Manager'];
/** Roster positions with a suspended account (long leave, pending investigation). */
const SUSPENDED_INDEXES = [17, 44];
const MINUTES_PER_DAY = 1440;
const RECENT_LOGIN_DAYS = 21;

function rolesFor(
  designation: string,
  random: () => number,
  platformOwners: { count: number },
): RoleId[] {
  if (MANAGER_DESIGNATIONS.includes(designation)) return [ROLES.MANAGER];
  if (LEAD_DESIGNATIONS.includes(designation)) return [ROLES.TEAM_LEAD];
  if (designation === 'Senior Software Engineer') {
    return [random() < 0.5 ? ROLES.TEAM_LEAD : ROLES.MEMBER];
  }
  if (designation === 'People Operations Lead') {
    platformOwners.count += 1;
    return [platformOwners.count === 1 ? ROLES.SUPER_ADMIN : ROLES.HR_ADMIN];
  }
  if (designation === 'HR Generalist') return [ROLES.HR_ADMIN];
  if (designation === 'Talent Partner') return [ROLES.MEMBER, CUSTOM_ROLE_IDS.TALENT];
  if (designation === 'Accountant') return [ROLES.MEMBER, CUSTOM_ROLE_IDS.PAYROLL];
  if (designation === 'Financial Analyst') return [ROLES.MEMBER, CUSTOM_ROLE_IDS.AUDITOR];
  return [ROLES.MEMBER];
}

/** The demo sign-in accounts first, then everyone on the shared employee roster. */
export function createAccessUsers(now = new Date()): AccessUser[] {
  const demo: AccessUser[] = MOCK_USERS.map((user) => {
    const role = user.roles[0];
    const profile = isBuiltInRole(role) ? DEMO_PROFILES[role] : DEMO_PROFILES.MEMBER;
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      department: profile.department,
      designation: profile.designation,
      roleIds: [...user.roles],
      status: 'ACTIVE',
      mfaEnabled: profile.mfaEnabled,
      lastLoginAt: subMinutes(now, profile.lastLoginMinutesAgo).toISOString(),
      invitedAt: null,
    };
  });

  const random = createRandom(1507);
  const platformOwners = { count: 0 };
  const staff = mockEmployees().map((employee, index): AccessUser => {
    const roleIds = rolesFor(employee.designation, random, platformOwners);
    const privileged = roleIds.some((role) => PRIVILEGED_ROLES.includes(role));
    const suspended =
      employee.status === 'INACTIVE' || (!privileged && SUSPENDED_INDEXES.includes(index));
    const status = suspended ? 'SUSPENDED' : index < 3 ? 'INVITED' : 'ACTIVE';
    const mfaRoll = random();
    const loginRoll = random();
    return {
      id: employee.id,
      fullName: employee.fullName,
      email: employee.workEmail,
      avatarUrl: employee.avatarUrl,
      department: employee.departmentName,
      designation: employee.designation,
      roleIds,
      status,
      mfaEnabled: status !== 'INVITED' && (privileged || mfaRoll > 0.18),
      lastLoginAt:
        status === 'INVITED'
          ? null
          : status === 'SUSPENDED'
            ? subDays(now, 30 + Math.round(loginRoll * 130)).toISOString()
            : subMinutes(
                now,
                5 + Math.round(loginRoll * RECENT_LOGIN_DAYS * MINUTES_PER_DAY),
              ).toISOString(),
      invitedAt: status === 'INVITED' ? subDays(now, 1 + index * 2).toISOString() : null,
    };
  });

  return [...demo, ...staff];
}

const ACCESS_CODES: Record<string, FieldAccess> = {
  H: 'HIDDEN',
  M: 'MASKED',
  R: 'READ',
  E: 'EDIT',
};

/** Column order of the access codes in FIELD_TEMPLATES. */
const FIELD_ROLE_ORDER: RoleId[] = [
  ROLES.HR_ADMIN,
  ROLES.MANAGER,
  ROLES.TEAM_LEAD,
  ROLES.MEMBER,
  CUSTOM_ROLE_IDS.PAYROLL,
  CUSTOM_ROLE_IDS.TALENT,
  CUSTOM_ROLE_IDS.AUDITOR,
];

type FieldTemplate = Omit<SensitiveField, 'entity' | 'access'> & {
  /** One code per FIELD_ROLE_ORDER role: H(idden), M(asked), R(ead), E(dit). */
  access: string;
};

const FIELD_TEMPLATES: Record<FieldEntity, FieldTemplate[]> = {
  EMPLOYEE: [
    {
      key: 'employee.dob',
      label: 'Date of birth',
      description: 'Used for age-based benefits and birthday wishes.',
      sensitivity: 'PII',
      maskFormat: 'LAST4',
      sample: '14 Mar 1992',
      access: 'E M M H R H M',
    },
    {
      key: 'employee.personal-phone',
      label: 'Personal phone',
      description: 'Emergency and out-of-hours contact.',
      sensitivity: 'PII',
      maskFormat: 'PHONE',
      sample: '+91 98450 31276',
      access: 'E R R H H H M',
    },
    {
      key: 'employee.personal-email',
      label: 'Personal email',
      description: 'Used after exit for Form 16 and relieving letters.',
      sensitivity: 'PII',
      maskFormat: 'EMAIL',
      sample: 'neha.kapoor@gmail.com',
      access: 'E M H H H H M',
    },
    {
      key: 'employee.home-address',
      label: 'Home address',
      description: 'Permanent and current address.',
      sensitivity: 'PII',
      maskFormat: 'REDACT',
      sample: '42, 5th Cross, Indiranagar, Bengaluru 560038',
      access: 'E H H H H H H',
    },
    {
      key: 'employee.blood-group',
      label: 'Blood group',
      description: 'Shown to first responders during workplace emergencies.',
      sensitivity: 'SPII',
      maskFormat: 'REDACT',
      sample: 'B+',
      access: 'E R R H H H H',
    },
    {
      key: 'employee.medical',
      label: 'Medical information',
      description: 'Declared conditions and allergies, shared voluntarily.',
      sensitivity: 'SPII',
      maskFormat: 'REDACT',
      sample: 'Asthma, carries an inhaler',
      access: 'R H H H H H H',
    },
  ],
  PAYROLL: [
    {
      key: 'payroll.ctc',
      label: 'Salary / CTC',
      description: 'Annual cost to company and its components.',
      sensitivity: 'FINANCIAL',
      maskFormat: 'AMOUNT',
      sample: '₹18,40,000',
      access: 'E M H H E H R',
    },
    {
      key: 'payroll.basic',
      label: 'Monthly basic',
      description: 'Basis for PF, gratuity and HRA.',
      sensitivity: 'FINANCIAL',
      maskFormat: 'AMOUNT',
      sample: '₹61,333',
      access: 'E H H H E H R',
    },
    {
      key: 'payroll.pan',
      label: 'PAN',
      description: 'Permanent Account Number for TDS and Form 16.',
      sensitivity: 'PII',
      maskFormat: 'PAN',
      sample: 'ABCPK1234F',
      access: 'R H H H R H M',
    },
    {
      key: 'payroll.uan',
      label: 'UAN (PF)',
      description: 'Universal Account Number for provident fund.',
      sensitivity: 'PII',
      maskFormat: 'LAST4',
      sample: '100912345678',
      access: 'R H H H E H M',
    },
  ],
  BANK: [
    {
      key: 'bank.account',
      label: 'Bank account number',
      description: 'Salary credit account.',
      sensitivity: 'FINANCIAL',
      maskFormat: 'LAST4',
      sample: '50100234567891',
      access: 'M H H H E H M',
    },
    {
      key: 'bank.ifsc',
      label: 'IFSC code',
      description: 'Branch code of the salary account.',
      sensitivity: 'FINANCIAL',
      maskFormat: 'LAST4',
      sample: 'HDFC0001234',
      access: 'R H H H E H R',
    },
    {
      key: 'bank.upi',
      label: 'UPI ID',
      description: 'Used for reimbursements outside payroll.',
      sensitivity: 'FINANCIAL',
      maskFormat: 'EMAIL',
      sample: 'neha.kapoor@okhdfcbank',
      access: 'M H H H R H H',
    },
  ],
  DOCUMENTS: [
    {
      key: 'documents.aadhaar',
      label: 'Aadhaar number',
      description: 'Collected for KYC and EPF linking; never shown in full by default.',
      sensitivity: 'SPII',
      maskFormat: 'AADHAAR',
      sample: '4821 7730 1234',
      access: 'M H H H M H H',
    },
    {
      key: 'documents.passport',
      label: 'Passport number',
      description: 'For business travel and visa processing.',
      sensitivity: 'PII',
      maskFormat: 'LAST4',
      sample: 'Z4829173',
      access: 'R H H H H H H',
    },
    {
      key: 'documents.bgv',
      label: 'Background verification report',
      description: 'Employment, education and address checks.',
      sensitivity: 'SPII',
      maskFormat: 'REDACT',
      sample: 'Clear: employment and education verified',
      access: 'R H H H H R H',
    },
  ],
  PERFORMANCE: [
    {
      key: 'performance.rating',
      label: 'Performance rating',
      description: 'Final calibrated rating of the last cycle.',
      sensitivity: 'PII',
      maskFormat: 'REDACT',
      sample: '4.2 / 5 · Exceeds expectations',
      access: 'E E R H H H H',
    },
    {
      key: 'performance.disciplinary',
      label: 'Disciplinary notes',
      description: 'Warnings, investigations and outcomes.',
      sensitivity: 'SPII',
      maskFormat: 'REDACT',
      sample: 'Written warning issued for repeated unplanned absence',
      access: 'E M H H H H R',
    },
    {
      key: 'performance.promotion',
      label: 'Promotion recommendation',
      description: 'Manager recommendation ahead of calibration.',
      sensitivity: 'PII',
      maskFormat: 'REDACT',
      sample: 'Recommended for Senior Software Engineer',
      access: 'E E H H H H H',
    },
  ],
};

export function createSensitiveFields(): SensitiveField[] {
  return (Object.entries(FIELD_TEMPLATES) as Array<[FieldEntity, FieldTemplate[]]>).flatMap(
    ([entity, templates]) =>
      templates.map(({ access, ...template }) => ({
        ...template,
        entity,
        access: {
          [ROLES.SUPER_ADMIN]: 'EDIT',
          ...Object.fromEntries(
            access
              .split(' ')
              .map((code, index) => [FIELD_ROLE_ORDER[index], ACCESS_CODES[code] ?? 'HIDDEN']),
          ),
        },
      })),
  );
}

export const createFieldSecurityChange = (now = new Date()): FieldSecurityChange => ({
  at: subDays(now, 6).toISOString(),
  by: SUPER_ADMIN_NAME,
  summary: 'Aadhaar number masked for HR Admin and Payroll Specialist',
});

interface SessionTemplate {
  reason: string;
  ticketRef?: string;
  daysAgo: number;
  hour: number;
  duration: 15 | 30 | 60;
  /** Minutes until the admin ended it; omitted when it ran out and expired. */
  endedAfter?: number;
  actions: number;
}

const SESSION_TEMPLATES: SessionTemplate[] = [
  {
    reason: 'Payslip for September shows HRA as zero; reproducing exactly what the employee sees.',
    ticketRef: 'HD-1187',
    daysAgo: 1,
    hour: 11,
    duration: 30,
    endedAfter: 12,
    actions: 23,
  },
  {
    reason: 'Leave balance not updated after comp-off approval; checking the employee view.',
    ticketRef: 'HD-1182',
    daysAgo: 2,
    hour: 15,
    duration: 15,
    endedAfter: 9,
    actions: 14,
  },
  {
    reason: 'Manager cannot see pending approvals for a new joiner; verifying team scope.',
    ticketRef: 'HD-1176',
    daysAgo: 3,
    hour: 10,
    duration: 30,
    actions: 41,
  },
  {
    reason: 'Form 16 download link missing on the documents page for this employee.',
    ticketRef: 'HD-1169',
    daysAgo: 5,
    hour: 16,
    duration: 15,
    endedAfter: 6,
    actions: 8,
  },
  {
    reason: 'Verifying the onboarding checklist renders correctly before the joining date.',
    daysAgo: 6,
    hour: 12,
    duration: 30,
    endedAfter: 18,
    actions: 27,
  },
  {
    reason: 'Shift roster shows the wrong weekly off after the Pune transfer; confirming the view.',
    ticketRef: 'INC-20931',
    daysAgo: 7,
    hour: 9,
    duration: 60,
    endedAfter: 34,
    actions: 52,
  },
  {
    reason: 'Expense claim stuck in draft; employee reports the submit button is disabled.',
    ticketRef: 'HD-1151',
    daysAgo: 11,
    hour: 14,
    duration: 15,
    actions: 19,
  },
  {
    reason: 'Checking which announcements the employee can see after the audience change.',
    daysAgo: 15,
    hour: 17,
    duration: 15,
    endedAfter: 5,
    actions: 6,
  },
  {
    reason: 'Performance self-review form not saving ratings; reproducing before raising a bug.',
    ticketRef: 'INC-20877',
    daysAgo: 19,
    hour: 11,
    duration: 60,
    endedAfter: 47,
    actions: 63,
  },
  {
    reason: 'Attendance regularisation request not visible to the reporting manager.',
    ticketRef: 'HD-1120',
    daysAgo: 24,
    hour: 10,
    duration: 30,
    endedAfter: 21,
    actions: 30,
  },
  {
    reason: 'Validating the Internal Auditor role before the quarterly audit starts.',
    daysAgo: 33,
    hour: 15,
    duration: 30,
    endedAfter: 26,
    actions: 38,
  },
  {
    reason: 'Learning path shows courses from another department; checking enrolment rules.',
    ticketRef: 'HD-1088',
    daysAgo: 41,
    hour: 13,
    duration: 15,
    actions: 11,
  },
];

/** Past sessions run by the tenant's Super Admins, newest first. */
export function createImpersonationSessions(
  users: readonly AccessUser[],
  roleNameOf: (user: AccessUser) => string,
  now = new Date(),
): ImpersonationSession[] {
  const random = createRandom(1010);
  const admins = users.filter(
    (user) => user.status === 'ACTIVE' && user.roleIds.includes(ROLES.SUPER_ADMIN),
  );
  const targets = users.filter(
    (user) => user.status === 'ACTIVE' && !user.roleIds.includes(ROLES.SUPER_ADMIN),
  );
  const [owner] = admins;
  if (!owner || !targets.length) return [];

  return SESSION_TEMPLATES.map((template, index) => {
    const admin = index % 3 === 2 ? (admins[1] ?? owner) : owner;
    const target = pick(random, targets);
    const started = setMinutes(
      setHours(subDays(now, template.daysAgo), template.hour),
      between(random, 0, 59),
    );
    return {
      id: `imp-session-${SESSION_TEMPLATES.length - index}`,
      adminId: admin.id,
      adminName: admin.fullName,
      adminAvatarUrl: admin.avatarUrl,
      target: {
        id: target.id,
        fullName: target.fullName,
        avatarUrl: target.avatarUrl,
        roleName: roleNameOf(target),
      },
      reason: template.reason,
      ticketRef: template.ticketRef ?? null,
      startedAt: started.toISOString(),
      durationMinutes: template.duration,
      endedAt:
        template.endedAfter === undefined
          ? null
          : new Date(started.getTime() + template.endedAfter * 60_000).toISOString(),
      actionsCount: template.actions,
    };
  });
}
