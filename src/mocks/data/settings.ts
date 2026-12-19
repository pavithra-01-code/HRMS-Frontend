import { set, subDays, subHours } from 'date-fns';

import { ROLES } from '@/constants/role.constants';
import { HOLIDAY_CALENDARS } from '@/modules/organization/constants/entities.constants';
import type { WorkLocation } from '@/modules/organization/types/entities.types';
import { bandFor } from '@/modules/organization/utils/orgSettings';
import { GRADE_CODES, type GradeCode } from '@/modules/settings/constants/payroll.constants';
import type { WeeklyOffPattern } from '@/modules/settings/constants/time.constants';
import type {
  PaySchedule,
  PayrollConfigMeta,
  SalaryComponent,
  SalaryStructure,
  StatutorySettings,
} from '@/modules/settings/types/payroll.types';
import type {
  BackupSettings,
  GeneralSettings,
  NotificationSettings,
  RoleMfa,
  SecuritySettings,
  SettingsStamp,
} from '@/modules/settings/types/system.types';
import type {
  AttendanceRules,
  LeaveType,
  Shift,
  WeeklyOffSettings,
} from '@/modules/settings/types/time.types';

import { HR_SIGNER_NAME } from './documents';
import { createLocations } from './entities';
import { createGradeBands } from './orgSettings';
import { rosterEmployees } from './shifts';

const PLATFORM_ADMIN = 'Platform team';

const stamp = (daysAgo: number, by: string = HR_SIGNER_NAME): SettingsStamp => ({
  updatedAt: subDays(
    set(new Date(), { hours: 11, minutes: 20, seconds: 0 }),
    daysAgo,
  ).toISOString(),
  updatedBy: by,
});

export function createLeaveTypes(): LeaveType[] {
  const base = { gender: 'ALL', employmentScope: 'PERMANENT', active: true } as const;
  return [
    {
      ...base,
      id: 'lt-el',
      code: 'EL',
      name: 'Earned leave',
      tone: 'primary',
      annualQuota: 18,
      accrual: 'MONTHLY',
      carryForwardCap: 30,
      encashable: true,
      paid: true,
    },
    {
      ...base,
      id: 'lt-cl',
      code: 'CL',
      name: 'Casual leave',
      tone: 'success',
      annualQuota: 12,
      accrual: 'MONTHLY',
      carryForwardCap: 0,
      encashable: false,
      paid: true,
    },
    {
      ...base,
      id: 'lt-sl',
      code: 'SL',
      name: 'Sick leave',
      tone: 'info',
      annualQuota: 12,
      accrual: 'YEARLY',
      carryForwardCap: 6,
      encashable: false,
      paid: true,
      employmentScope: 'ALL',
    },
    {
      ...base,
      id: 'lt-oh',
      code: 'OH',
      name: 'Optional holidays',
      tone: 'violet',
      annualQuota: 2,
      accrual: 'YEARLY',
      carryForwardCap: 0,
      encashable: false,
      paid: true,
      employmentScope: 'ALL',
    },
    {
      ...base,
      id: 'lt-ml',
      code: 'ML',
      name: 'Maternity leave',
      tone: 'violet',
      annualQuota: 182,
      accrual: 'NONE',
      carryForwardCap: 0,
      encashable: false,
      paid: true,
      gender: 'FEMALE',
    },
    {
      ...base,
      id: 'lt-ptl',
      code: 'PTL',
      name: 'Paternity leave',
      tone: 'info',
      annualQuota: 5,
      accrual: 'NONE',
      carryForwardCap: 0,
      encashable: false,
      paid: true,
      gender: 'MALE',
    },
    {
      ...base,
      id: 'lt-co',
      code: 'CO',
      name: 'Compensatory off',
      tone: 'success',
      annualQuota: 0,
      accrual: 'NONE',
      carryForwardCap: 0,
      encashable: false,
      paid: true,
      employmentScope: 'FULL_TIME',
    },
    {
      ...base,
      id: 'lt-lop',
      code: 'LOP',
      name: 'Loss of pay',
      tone: 'warning',
      annualQuota: 0,
      accrual: 'NONE',
      carryForwardCap: 0,
      encashable: false,
      paid: false,
      employmentScope: 'ALL',
    },
  ];
}

export function createAttendanceRules(): AttendanceRules {
  return {
    graceMinutes: 15,
    halfDayHours: 4,
    fullDayHours: 8,
    lateMarksPerHalfDay: 3,
    overtimeEnabled: true,
    overtimeAfterHours: 9,
    geofenceRequired: true,
    selfieRequired: false,
    regularisationsPerMonth: 3,
    ...stamp(46),
  };
}

export function createShiftMasters(): Shift[] {
  return [
    {
      id: 'shift-gen',
      code: 'GEN',
      name: 'General',
      start: '09:30',
      end: '18:30',
      breakMinutes: 60,
      nightAllowance: false,
      active: true,
      tone: 'primary',
    },
    {
      id: 'shift-mor',
      code: 'MOR',
      name: 'Morning',
      start: '07:00',
      end: '16:00',
      breakMinutes: 60,
      nightAllowance: false,
      active: true,
      tone: 'info',
    },
    {
      id: 'shift-eve',
      code: 'EVE',
      name: 'Evening',
      start: '14:00',
      end: '23:00',
      breakMinutes: 45,
      nightAllowance: false,
      active: true,
      tone: 'violet',
    },
    {
      id: 'shift-ngt',
      code: 'NGT',
      name: 'Night',
      start: '22:00',
      end: '07:00',
      breakMinutes: 60,
      nightAllowance: true,
      active: true,
      tone: 'warning',
    },
  ];
}

const PATTERN_BY_WORK_WEEK: Record<WorkLocation['workWeek'], WeeklyOffPattern> = {
  FIVE_DAY: 'SAT_SUN',
  ALT_SATURDAY: 'SECOND_FOURTH_SAT',
  SIX_DAY: 'SUNDAY',
};

const OPTIONAL_HOLIDAYS = 2;

export function createWeeklyOff(): WeeklyOffSettings {
  return {
    policies: createLocations().map((location) => ({
      locationId: location.id,
      locationName: location.name,
      state: location.state,
      pattern: PATTERN_BY_WORK_WEEK[location.workWeek],
      holidayCalendar: location.holidayCalendar,
      optionalHolidays: location.timezone === 'Asia/Kolkata' ? OPTIONAL_HOLIDAYS : 0,
    })),
    calendars: [...HOLIDAY_CALENDARS],
    ...stamp(120),
  };
}

export function createSalaryComponents(): SalaryComponent[] {
  const earning = {
    type: 'EARNING',
    taxable: true,
    pfApplicable: false,
    onPayslip: true,
    statutory: false,
    active: true,
  } as const;
  const statutoryDeduction = {
    type: 'DEDUCTION',
    taxable: false,
    pfApplicable: false,
    onPayslip: true,
    statutory: true,
    active: true,
  } as const;
  return [
    {
      ...earning,
      id: 'sc-basic',
      name: 'Basic',
      code: 'BASIC',
      calculation: 'PERCENT_OF_CTC',
      value: 40,
      pfApplicable: true,
    },
    {
      ...earning,
      id: 'sc-hra',
      name: 'House rent allowance',
      code: 'HRA',
      calculation: 'PERCENT_OF_BASIC',
      value: 50,
    },
    {
      ...earning,
      id: 'sc-special',
      name: 'Special allowance',
      code: 'SPECIAL',
      calculation: 'FORMULA',
      value: 0,
      formula: 'CTC − Basic − HRA − employer PF (balancing figure)',
    },
    {
      ...earning,
      id: 'sc-lta',
      name: 'Leave travel allowance',
      code: 'LTA',
      calculation: 'FIXED',
      value: 2_500,
      taxable: false,
      active: false,
    },
    {
      ...earning,
      id: 'sc-night',
      name: 'Night shift allowance',
      code: 'NIGHT_ALW',
      calculation: 'FORMULA',
      value: 300,
      formula: '₹300 per night shift worked, from the roster',
    },
    {
      ...statutoryDeduction,
      id: 'sc-pf-ee',
      name: 'Provident fund',
      code: 'PF_EE',
      calculation: 'PERCENT_OF_BASIC',
      value: 12,
      formula: '12% of Basic, on wages up to ₹15,000',
    },
    {
      ...statutoryDeduction,
      id: 'sc-esi-ee',
      name: 'ESI',
      code: 'ESI_EE',
      calculation: 'FORMULA',
      value: 0.75,
      formula: '0.75% of gross when monthly gross ≤ ₹21,000',
    },
    {
      ...statutoryDeduction,
      id: 'sc-pt',
      name: 'Professional tax',
      code: 'PT',
      calculation: 'FORMULA',
      value: 200,
      formula: 'State slab on monthly gross',
    },
    {
      ...statutoryDeduction,
      id: 'sc-tds',
      name: 'Income tax (TDS)',
      code: 'TDS',
      calculation: 'FORMULA',
      value: 0,
      formula: 'Projected annual tax ÷ 12, under the regime the employee chose',
    },
    {
      ...statutoryDeduction,
      id: 'sc-pf-er',
      name: 'Employer PF',
      code: 'PF_ER',
      type: 'EMPLOYER_CONTRIBUTION',
      calculation: 'PERCENT_OF_BASIC',
      value: 12,
      formula: '12% of Basic, on wages up to ₹15,000',
    },
    {
      ...statutoryDeduction,
      id: 'sc-esi-er',
      name: 'Employer ESI',
      code: 'ESI_ER',
      type: 'EMPLOYER_CONTRIBUTION',
      calculation: 'FORMULA',
      value: 3.25,
      formula: '3.25% of gross when monthly gross ≤ ₹21,000',
    },
  ];
}

/** People whose CTC falls in a band between `from` and `to`, by the organisation's grade bands. */
export function employeesInGrades(from: GradeCode, to: GradeCode): number {
  const grades = createGradeBands();
  const low = GRADE_CODES.indexOf(from);
  const high = GRADE_CODES.indexOf(to);
  return rosterEmployees().filter((employee) => {
    const band = bandFor(grades, employee.salary ?? 0);
    const index = GRADE_CODES.findIndex((code) => code === band?.code);
    return index >= low && index <= high;
  }).length;
}

export function createSalaryStructures(): SalaryStructure[] {
  const seeds: Omit<SalaryStructure, 'employees'>[] = [
    {
      id: 'ss-standard',
      name: 'Standard — Associates & Professionals',
      gradeFrom: 'G1',
      gradeTo: 'G3',
      basicPercentOfCtc: 40,
      hraPercentOfBasic: 50,
      pfMode: 'CAPPED',
    },
    {
      id: 'ss-managers',
      name: 'Standard — Leads & Managers',
      gradeFrom: 'G4',
      gradeTo: 'G6',
      basicPercentOfCtc: 40,
      hraPercentOfBasic: 50,
      pfMode: 'CAPPED',
    },
    {
      id: 'ss-leadership',
      name: 'Leadership',
      gradeFrom: 'G7',
      gradeTo: 'G8',
      basicPercentOfCtc: 50,
      hraPercentOfBasic: 40,
      pfMode: 'ACTUAL',
    },
  ];
  return seeds.map((seed) => ({
    ...seed,
    employees: employeesInGrades(seed.gradeFrom, seed.gradeTo),
  }));
}

export function createStatutorySettings(): StatutorySettings & PayrollConfigMeta {
  return {
    pf: {
      enabled: true,
      employeeRate: 12,
      employerRate: 12,
      wageCeiling: 15_000,
      vpfAllowed: true,
      adminChargesRate: 0.5,
    },
    esi: { enabled: true, employeeRate: 0.75, employerRate: 3.25, wageCeiling: 21_000 },
    pt: {
      enabled: true,
      slabs: [
        {
          state: 'Karnataka',
          slabs: [
            { from: 0, to: 25_000, amount: 0 },
            { from: 25_001, amount: 200 },
          ],
          note: 'Remitted to the Karnataka Commercial Taxes Dept by the 20th.',
        },
        {
          state: 'Maharashtra',
          slabs: [
            { from: 0, to: 7_500, amount: 0 },
            { from: 7_501, to: 10_000, amount: 175 },
            { from: 10_001, amount: 200 },
          ],
          note: '₹300 in February. Women earning up to ₹25,000 a month are exempt.',
        },
      ],
    },
    lwf: {
      enabled: true,
      employeeContribution: 50,
      employerContribution: 100,
      frequency: 'YEARLY',
    },
    tds: { defaultRegime: 'NEW', allowRegimeChange: true, standardDeduction: 75_000 },
    gratuity: { enabled: true, eligibilityYears: 5, ceiling: 2_000_000, includeInCtc: false },
    ...stamp(190),
  };
}

export function createPaySchedule(): PaySchedule & PayrollConfigMeta {
  return {
    payDayRule: 'LAST_WORKING_DAY',
    payDay: 28,
    attendanceCutoffDay: 25,
    lockAfterApproval: true,
    lockInputsAtCutoff: true,
    payslipPassword: 'PAN',
    bankFileFormat: 'HDFC_ENET',
    ...stamp(190),
  };
}

export function createGeneralSettings(): GeneralSettings & SettingsStamp {
  return {
    language: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd MMM yyyy',
    timeFormat: 'HH:mm',
    numberFormat: 'en-IN',
    weekStart: 'MONDAY',
    ...stamp(300, PLATFORM_ADMIN),
  };
}

const SUPER_ADMINS = 2;

function roleUsers(): RoleMfa[] {
  const roster = rosterEmployees();
  const hrAdmins = roster.filter((employee) => employee.departmentId === 'dep-ppl').length;
  const managers = roster.filter((employee) => /manager/i.test(employee.designation)).length;
  const leads = roster.filter((employee) => /lead|senior/i.test(employee.designation)).length;
  return [
    { role: ROLES.SUPER_ADMIN, mode: 'REQUIRED', users: SUPER_ADMINS },
    { role: ROLES.HR_ADMIN, mode: 'REQUIRED', users: hrAdmins },
    { role: ROLES.MANAGER, mode: 'REQUIRED', users: managers },
    { role: ROLES.TEAM_LEAD, mode: 'OPTIONAL', users: leads },
    {
      role: ROLES.MEMBER,
      mode: 'OPTIONAL',
      users: Math.max(0, roster.length - hrAdmins - managers - leads),
    },
  ];
}

export function createSecuritySettings(): SecuritySettings & SettingsStamp {
  return {
    passwordMinLength: 10,
    requireUppercase: true,
    requireNumber: true,
    requireSymbol: true,
    passwordExpiryDays: 90,
    passwordHistory: 5,
    mfa: roleUsers(),
    sessionIdleMinutes: 15,
    ipRestriction: false,
    ipAllowList: ['49.207.48.0/24', '103.21.164.10'],
    ssoProvider: 'GOOGLE',
    ssoEnforced: false,
    ...stamp(32, PLATFORM_ADMIN),
  };
}

export function createNotificationSettings(): NotificationSettings & SettingsStamp {
  const on = { email: true, sms: false, inApp: true, whatsapp: false } as const;
  return {
    channels: { email: true, sms: true, inApp: true, whatsapp: false },
    events: [
      {
        ...on,
        key: 'leave.applied',
        label: 'Leave applied (to approver)',
        category: 'TIME',
        locked: [],
      },
      {
        ...on,
        key: 'leave.decided',
        label: 'Leave approved or rejected',
        category: 'TIME',
        locked: [],
        sms: true,
      },
      {
        ...on,
        key: 'attendance.regularise',
        label: 'Regularisation reminder',
        category: 'TIME',
        locked: [],
        email: false,
      },
      {
        ...on,
        key: 'payroll.payslip',
        label: 'Payslip published',
        category: 'PAY',
        locked: ['email'],
      },
      {
        ...on,
        key: 'payroll.declaration',
        label: 'Tax declaration window',
        category: 'PAY',
        locked: [],
        whatsapp: true,
      },
      {
        ...on,
        key: 'lifecycle.offer',
        label: 'Offer letter sent',
        category: 'LIFECYCLE',
        locked: ['email'],
        inApp: false,
      },
      {
        ...on,
        key: 'lifecycle.onboarding',
        label: 'Onboarding task assigned',
        category: 'LIFECYCLE',
        locked: [],
      },
      {
        ...on,
        key: 'lifecycle.exit',
        label: 'Exit clearance pending',
        category: 'LIFECYCLE',
        locked: [],
      },
      {
        ...on,
        key: 'security.password',
        label: 'Password reset',
        category: 'SECURITY',
        locked: ['email'],
        sms: true,
        inApp: false,
      },
      {
        ...on,
        key: 'security.login',
        label: 'New device sign-in',
        category: 'SECURITY',
        locked: [],
        sms: true,
      },
      {
        ...on,
        key: 'engagement.policy',
        label: 'Policy acknowledgement due',
        category: 'ENGAGEMENT',
        locked: [],
      },
      {
        ...on,
        key: 'engagement.celebration',
        label: 'Birthdays & work anniversaries',
        category: 'ENGAGEMENT',
        locked: [],
        email: false,
      },
    ],
    senderName: 'Aetram People Team',
    senderEmail: 'people@aetram.com',
    domain: 'aetram.com',
    domainStatus: 'VERIFIED',
    dnsRecords: [
      { type: 'SPF', status: 'VERIFIED' },
      { type: 'DKIM', status: 'VERIFIED' },
      { type: 'DMARC', status: 'PENDING' },
    ],
    ...stamp(64),
  };
}

const BACKUP_HOUR = 2;

export function createBackupSettings(now = new Date()): BackupSettings & SettingsStamp {
  const todaysRun = set(now, { hours: BACKUP_HOUR, minutes: 0, seconds: 0, milliseconds: 0 });
  const lastBackupAt = todaysRun <= now ? todaysRun : subDays(todaysRun, 1);
  return {
    frequency: 'DAILY',
    time: '02:00',
    retentionDays: 35,
    region: 'AWS ap-south-1 (Mumbai)',
    lastBackupAt: lastBackupAt.toISOString(),
    lastBackupSizeMb: 1_842,
    exports: [
      {
        id: 'export-2',
        requestedBy: HR_SIGNER_NAME,
        requestedAt: subHours(subDays(now, 3), 4).toISOString(),
        status: 'READY',
        sizeMb: 412,
      },
      {
        id: 'export-1',
        requestedBy: PLATFORM_ADMIN,
        requestedAt: subDays(now, 41).toISOString(),
        status: 'EXPIRED',
        sizeMb: 398,
      },
    ],
    ...stamp(300, PLATFORM_ADMIN),
  };
}
