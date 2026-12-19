import {
  addMonths,
  differenceInCalendarMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfQuarter,
  format,
  isWeekend,
  parseISO,
  setDate,
  setMonth,
  startOfMonth,
  startOfQuarter,
  subDays,
  subMonths,
  subQuarters,
} from 'date-fns';

import {
  EMPLOYEE_STATUS_META,
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODE_META,
  WORK_MODES,
  type WorkMode,
} from '@/modules/employee/constants/employee.constants';
import { ROLES } from '@/constants/role.constants';
import {
  CANDIDATE_SOURCE_LABELS,
  PIPELINE_STAGE_META,
} from '@/modules/recruitment/constants/recruitment.constants';
import {
  BUILDER_SOURCES,
  FILING_TYPE_META,
  TREND_MONTHS,
  type BuilderSource,
  type FilingType,
} from '@/modules/reports/constants/reports.constants';
import type {
  BuilderConfig,
  BuilderSourceInfo,
  CustomReport,
  DepartmentAttrition,
  Filing,
  HeadcountMonth,
  ReportDefinition,
  ReportField,
  ReportResult,
  ReportRow,
} from '@/modules/reports/types/reports.types';
import { buildReport } from '@/modules/reports/utils/reportBuilder';
import { toISODate } from '@/utils/date/parseDate';

import { HR_SIGNER_NAME } from './documents';
import { MOCK_DEPARTMENTS, mockEmployees } from './employees';
import { MOCK_LEAVE_POLICIES, createLeaveState } from './leave';
import { MOCK_LOCATIONS, locationOf } from './organization';
import { createPayrollRun, statutoryDues } from './payroll';
import { between, createRandom, pick } from './random';
import { createCandidates, createJobs } from './recruitment';
import { rosterEmployees } from './shifts';

const MONTH_FORMAT = 'yyyy-MM';
const TREND_SEED = 2309;
const FILED_DAYS_EARLY = 2;
/** Form 16 is due by 15 June for the previous financial year. */
const FORM_16_DUE = { month: 5, day: 15 } as const;
/** Karnataka LWF for the calendar year is due by 15 January. */
const LWF_DUE_DAY = 15;
const LWF_PER_EMPLOYEE = 60;
const PROBATION_MONTHS = 6;

export function headcountTrend(months: number, today = new Date()): HeadcountMonth[] {
  const random = createRandom(TREND_SEED);
  const current = startOfMonth(today);
  let headcount = rosterEmployees().length;
  const trend: HeadcountMonth[] = [];
  for (let back = 0; back < months; back += 1) {
    const joiners = between(random, 1, 3);
    const leavers = between(random, 0, 2);
    trend.unshift({
      month: format(subMonths(current, back), MONTH_FORMAT),
      headcount,
      joiners,
      leavers,
    });
    headcount = headcount - joiners + leavers;
  }
  return trend;
}

/** Spreads the trend's leavers across departments in proportion to their size. */
export function departmentAttrition(trend: readonly HeadcountMonth[]): DepartmentAttrition[] {
  const random = createRandom(TREND_SEED + 1);
  const employees = rosterEmployees();
  const leaversBy = new Map<string, number>();
  const totalLeavers = trend.reduce((total, month) => total + month.leavers, 0);
  for (let index = 0; index < totalLeavers; index += 1) {
    const { departmentId } = pick(random, employees);
    leaversBy.set(departmentId, (leaversBy.get(departmentId) ?? 0) + 1);
  }
  return MOCK_DEPARTMENTS.map((department) => {
    const headcount = employees.filter((item) => item.departmentId === department.id).length;
    const leavers = leaversBy.get(department.id) ?? 0;
    return {
      department: department.name,
      headcount,
      leavers,
      attrition: headcount ? Math.round((leavers / (headcount + leavers / 2)) * 1000) / 10 : 0,
    };
  });
}

const DUE_TO_FILING: Record<string, FilingType> = {
  TDS: 'TDS_CHALLAN',
  PF: 'PF_ECR',
  ESI: 'ESI',
  PT: 'PT',
};

const filedBefore = (dueDate: string) => toISODate(subDays(parseISO(dueDate), FILED_DAYS_EARLY));

const quarterLabel = (quarterStart: Date) =>
  `${format(quarterStart, 'MMM')}–${format(endOfQuarter(quarterStart), 'MMM yyyy')}`;

/** Due on the last day of the month after the quarter ends. */
const returnDue = (quarterStart: Date) =>
  toISODate(endOfMonth(addMonths(endOfQuarter(quarterStart), 1)));

export function createFilings(today = new Date()): Filing[] {
  const todayIso = toISODate(today);
  const monthStart = startOfMonth(today);
  const lastMonth = format(subMonths(monthStart, 1), 'MMMM yyyy');
  const monthBefore = format(subMonths(monthStart, 2), 'MMMM yyyy');
  const dues = statutoryDues(createPayrollRun(today), today);
  const headcount = rosterEmployees().length;

  const monthly: Filing[] = dues.flatMap((due) => {
    const type = DUE_TO_FILING[due.key];
    if (!type) return [];
    const previousDue = toISODate(subMonths(parseISO(due.dueDate), 1));
    return [
      {
        id: `${type}-current`,
        type,
        period: lastMonth,
        dueDate: due.dueDate,
        amount: due.amount,
        ...(due.dueDate < todayIso && {
          filedOn: filedBefore(due.dueDate),
          reference: `${type.slice(0, 3)}${format(parseISO(due.dueDate), 'yyMMdd')}01`,
          filedBy: HR_SIGNER_NAME,
        }),
      },
      {
        id: `${type}-previous`,
        type,
        period: monthBefore,
        dueDate: previousDue,
        amount: Math.round(due.amount * 0.98),
        filedOn: filedBefore(previousDue),
        reference: `${type.slice(0, 3)}${format(parseISO(previousDue), 'yyMMdd')}01`,
        filedBy: HR_SIGNER_NAME,
      },
    ];
  });

  const lastQuarter = startOfQuarter(subQuarters(today, 1));
  const quarterBefore = startOfQuarter(subQuarters(today, 2));
  const form16Due = setDate(setMonth(today, FORM_16_DUE.month), FORM_16_DUE.day);
  const financialYearEnd = form16Due.getFullYear();

  return [
    ...monthly,
    {
      id: 'TDS_24Q-current',
      type: 'TDS_24Q',
      period: quarterLabel(lastQuarter),
      dueDate: returnDue(lastQuarter),
    },
    {
      id: 'TDS_24Q-previous',
      type: 'TDS_24Q',
      period: quarterLabel(quarterBefore),
      dueDate: returnDue(quarterBefore),
      filedOn: filedBefore(returnDue(quarterBefore)),
      reference: 'QVRT24Q7741K',
      filedBy: HR_SIGNER_NAME,
    },
    {
      id: 'FORM_16',
      type: 'FORM_16',
      period: `FY ${financialYearEnd - 1}–${String(financialYearEnd).slice(2)}`,
      dueDate: toISODate(form16Due),
      filedOn: filedBefore(toISODate(form16Due)),
      reference: 'TRACES-F16-BULK',
      filedBy: HR_SIGNER_NAME,
    },
    {
      id: 'LWF',
      type: 'LWF',
      period: `Calendar ${today.getFullYear()}`,
      dueDate: toISODate(new Date(today.getFullYear() + 1, 0, LWF_DUE_DAY)),
      amount: headcount * LWF_PER_EMPLOYEE,
    },
    {
      id: 'SHOPS_RENEWAL',
      type: 'SHOPS_RENEWAL',
      period: 'Bengaluru office',
      dueDate: toISODate(subDays(monthStart, 1)),
    },
  ];
}

export const REPORT_DEFINITIONS: ReportDefinition[] = [
  {
    key: 'employee-master',
    title: 'Employee master',
    description: 'Every active employee with department, role, type and joining date.',
    category: 'WORKFORCE',
  },
  {
    key: 'headcount-by-department',
    title: 'Headcount by department',
    description: 'Current headcount, employment types and attrition per department.',
    category: 'WORKFORCE',
  },
  {
    key: 'joiners-and-leavers',
    title: 'Joiners & leavers',
    description: 'Monthly hires, exits and closing headcount for the last year.',
    category: 'WORKFORCE',
  },
  {
    key: 'probation-due',
    title: 'Probation ending',
    description: `People within ${PROBATION_MONTHS} months of joining and their confirmation dates.`,
    category: 'WORKFORCE',
  },
  {
    key: 'payroll-register',
    title: 'Payroll register',
    description: 'Gross, deductions and net pay for the current run.',
    category: 'PAYROLL',
  },
  {
    key: 'statutory-deductions',
    title: 'Statutory deductions',
    description: 'PF, ESI, professional tax and TDS by employee.',
    category: 'PAYROLL',
  },
  {
    key: 'work-mode-mix',
    title: 'Work mode mix',
    description: 'Office, hybrid and remote employees by department.',
    category: 'TIME',
  },
  {
    key: 'filing-register',
    title: 'Statutory filing register',
    description: 'Every deposit and return with due date, filing date and reference.',
    category: 'COMPLIANCE',
  },
  {
    key: 'payroll-monthly',
    title: 'Payroll monthly summary',
    description: 'Period totals and status for the current year.',
    category: 'PAYROLL',
    href: '/ops/payroll/reports',
  },
  {
    key: 'helpdesk-status',
    title: 'Help desk status',
    description: 'Ticket counts by status.',
    category: 'TIME',
    href: '/ops/workplace/helpdesk-reports',
  },
  {
    key: 'induction-progress',
    title: 'Induction progress',
    description: 'In-progress and delayed inductions.',
    category: 'WORKFORCE',
    href: '/ops/induction/reports',
  },
  {
    key: 'offboarding-cases',
    title: 'Offboarding cases',
    description: 'Open and recent separation cases.',
    category: 'WORKFORCE',
    href: '/ops/offboarding/reports',
  },
];

export function initialLastRuns(today = new Date()): Record<string, string> {
  return {
    'employee-master': subDays(today, 1).toISOString(),
    'payroll-register': subDays(today, 3).toISOString(),
    'filing-register': subDays(today, 8).toISOString(),
    'joiners-and-leavers': subDays(today, 14).toISOString(),
  };
}

const deduction = (amounts: readonly { key: string; amount: number }[], key: string) =>
  amounts.find((row) => row.key === key)?.amount ?? 0;

/** Builds a report's rows from the same mock data the screens use. */
export function runReport(
  key: string,
  filings: readonly Filing[],
  today = new Date(),
): ReportResult | undefined {
  const employees = rosterEmployees();
  const definition = REPORT_DEFINITIONS.find((item) => item.key === key);
  if (!definition) return undefined;
  const { title } = definition;

  switch (key) {
    case 'employee-master':
      return {
        title,
        columns: ['Code', 'Name', 'Department', 'Designation', 'Type', 'Status', 'Joined'],
        rows: employees.map((item) => [
          item.code,
          item.fullName,
          item.departmentName,
          item.designation,
          EMPLOYMENT_TYPE_LABELS[item.employmentType],
          EMPLOYEE_STATUS_META[item.status].label,
          item.dateOfJoining,
        ]),
      };
    case 'headcount-by-department': {
      const attrition = departmentAttrition(headcountTrend(TREND_MONTHS, today));
      return {
        title,
        columns: ['Department', 'Headcount', 'Leavers (12 months)', 'Attrition %'],
        rows: attrition.map((row) => [row.department, row.headcount, row.leavers, row.attrition]),
      };
    }
    case 'joiners-and-leavers':
      return {
        title,
        columns: ['Month', 'Joiners', 'Leavers', 'Closing headcount'],
        rows: headcountTrend(TREND_MONTHS, today).map((row) => [
          row.month,
          row.joiners,
          row.leavers,
          row.headcount,
        ]),
      };
    case 'probation-due':
      return {
        title,
        columns: ['Code', 'Name', 'Department', 'Joined', 'Confirmation due'],
        rows: employees
          .filter(
            (item) =>
              differenceInCalendarMonths(today, parseISO(item.dateOfJoining)) < PROBATION_MONTHS,
          )
          .map((item) => [
            item.code,
            item.fullName,
            item.departmentName,
            item.dateOfJoining,
            toISODate(addMonths(parseISO(item.dateOfJoining), PROBATION_MONTHS)),
          ]),
      };
    case 'payroll-register':
      return {
        title,
        columns: ['Code', 'Name', 'Department', 'Pay days', 'Gross', 'Deductions', 'Net pay'],
        rows: createPayrollRun(today).entries.map((entry) => [
          entry.employee.code,
          entry.employee.fullName,
          entry.departmentName,
          entry.payDays,
          entry.gross,
          entry.totalDeductions,
          entry.net,
        ]),
      };
    case 'statutory-deductions':
      return {
        title,
        columns: ['Code', 'Name', 'PF', 'ESI', 'Professional tax', 'TDS'],
        rows: createPayrollRun(today).entries.map((entry) => [
          entry.employee.code,
          entry.employee.fullName,
          deduction(entry.deductions, 'PF'),
          deduction(entry.deductions, 'ESI'),
          deduction(entry.deductions, 'PT'),
          deduction(entry.deductions, 'TDS'),
        ]),
      };
    case 'work-mode-mix':
      return {
        title,
        columns: ['Department', ...WORK_MODES.map((mode) => WORK_MODE_META[mode].label), 'Not set'],
        rows: MOCK_DEPARTMENTS.map((department) => {
          const people = employees.filter((item) => item.departmentId === department.id);
          const count = (mode: WorkMode | undefined) =>
            people.filter((item) => item.workMode === mode).length;
          return [department.name, ...WORK_MODES.map(count), count(undefined)];
        }),
      };
    case 'filing-register':
      return {
        title,
        columns: ['Filing', 'Period', 'Due date', 'Amount', 'Filed on', 'Reference', 'Filed by'],
        rows: [...filings]
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .map((item) => [
            FILING_TYPE_META[item.type].label,
            item.period,
            item.dueDate,
            item.amount ?? '',
            item.filedOn ?? '',
            item.reference ?? '',
            item.filedBy ?? '',
          ]),
      };
    case 'payroll-monthly':
      return {
        title,
        columns: ['Period', 'Employees', 'Gross', 'Net', 'Status'],
        rows: [[format(today, 'MMM yyyy'), employees.length, 0, 0, 'Draft']],
      };
    case 'helpdesk-status':
      return {
        title,
        columns: ['Status', 'Tickets'],
        rows: [
          ['Open', 0],
          ['InProgress', 0],
          ['Resolved', 0],
          ['Closed', 0],
        ],
      };
    case 'induction-progress':
      return {
        title,
        columns: ['Code', 'Name', 'Checklist', 'Status', 'Progress %', 'Started', 'Due'],
        rows: [],
      };
    case 'offboarding-cases':
      return {
        title,
        columns: ['Code', 'Name', 'Separation', 'Status', 'Last working day'],
        rows: [],
      };
    default:
      return undefined;
  }
}

const BUILDER_SEED = 4417;
const DEPARTMENT_NAMES = MOCK_DEPARTMENTS.map((department) => department.name);

const enumOf = (labels: Record<string, string>) => [...new Set(Object.values(labels))];

function builderFields(): Record<BuilderSource, ReportField[]> {
  const person: ReportField[] = [
    { key: 'code', label: 'Employee code', type: 'TEXT' },
    { key: 'name', label: 'Name', type: 'TEXT' },
    { key: 'department', label: 'Department', type: 'ENUM', options: DEPARTMENT_NAMES },
  ];
  return {
    EMPLOYEES: [
      ...person,
      { key: 'designation', label: 'Designation', type: 'TEXT' },
      {
        key: 'employmentType',
        label: 'Employment type',
        type: 'ENUM',
        options: enumOf(EMPLOYMENT_TYPE_LABELS),
      },
      {
        key: 'status',
        label: 'Status',
        type: 'ENUM',
        options: [...new Set(Object.values(EMPLOYEE_STATUS_META).map((meta) => meta.label))],
      },
      { key: 'location', label: 'Location', type: 'ENUM', options: MOCK_LOCATIONS },
      {
        key: 'workMode',
        label: 'Work mode',
        type: 'ENUM',
        options: WORK_MODES.map((mode) => WORK_MODE_META[mode].label),
      },
      { key: 'dateOfJoining', label: 'Date of joining', type: 'DATE' },
      { key: 'ctc', label: 'Annual CTC', type: 'NUMBER' },
      { key: 'workEmail', label: 'Work email', type: 'TEXT' },
    ],
    ATTENDANCE: [
      ...person,
      { key: 'location', label: 'Location', type: 'ENUM', options: MOCK_LOCATIONS },
      { key: 'workingDays', label: 'Working days', type: 'NUMBER', aggregate: 'AVG' },
      { key: 'presentDays', label: 'Present days', type: 'NUMBER' },
      { key: 'leaveDays', label: 'Leave days', type: 'NUMBER' },
      { key: 'absentDays', label: 'Absent days', type: 'NUMBER' },
      { key: 'lateMarks', label: 'Late marks', type: 'NUMBER' },
      { key: 'avgHours', label: 'Average hours', type: 'NUMBER', aggregate: 'AVG' },
    ],
    LEAVE: [
      ...person,
      {
        key: 'leaveType',
        label: 'Leave type',
        type: 'ENUM',
        options: MOCK_LEAVE_POLICIES.map((policy) => policy.name),
      },
      { key: 'opening', label: 'Opening balance', type: 'NUMBER' },
      { key: 'accrued', label: 'Accrued', type: 'NUMBER' },
      { key: 'used', label: 'Used', type: 'NUMBER' },
      { key: 'pending', label: 'Pending approval', type: 'NUMBER' },
      { key: 'available', label: 'Available', type: 'NUMBER' },
    ],
    PAYROLL: [
      ...person,
      { key: 'designation', label: 'Designation', type: 'TEXT' },
      { key: 'payDays', label: 'Pay days', type: 'NUMBER', aggregate: 'AVG' },
      { key: 'lopDays', label: 'Loss-of-pay days', type: 'NUMBER' },
      { key: 'gross', label: 'Gross pay', type: 'NUMBER' },
      { key: 'deductions', label: 'Deductions', type: 'NUMBER' },
      { key: 'net', label: 'Net pay', type: 'NUMBER' },
      { key: 'employerCost', label: 'Employer contributions', type: 'NUMBER' },
    ],
    RECRUITMENT: [
      { key: 'candidate', label: 'Candidate', type: 'TEXT' },
      { key: 'job', label: 'Job', type: 'TEXT' },
      { key: 'department', label: 'Department', type: 'ENUM', options: DEPARTMENT_NAMES },
      { key: 'location', label: 'Location', type: 'TEXT' },
      {
        key: 'stage',
        label: 'Stage',
        type: 'ENUM',
        options: Object.values(PIPELINE_STAGE_META).map((meta) => meta.label),
      },
      { key: 'source', label: 'Source', type: 'ENUM', options: enumOf(CANDIDATE_SOURCE_LABELS) },
      { key: 'experienceYears', label: 'Experience (yrs)', type: 'NUMBER', aggregate: 'AVG' },
      { key: 'expectedCtc', label: 'Expected CTC', type: 'NUMBER', aggregate: 'AVG' },
      { key: 'noticeDays', label: 'Notice (days)', type: 'NUMBER', aggregate: 'AVG' },
      { key: 'appliedOn', label: 'Applied on', type: 'DATE' },
    ],
  };
}

const DEFAULT_COLUMNS: Record<BuilderSource, string[]> = {
  EMPLOYEES: ['code', 'name', 'department', 'designation', 'dateOfJoining'],
  ATTENDANCE: ['code', 'name', 'department', 'presentDays', 'absentDays', 'lateMarks'],
  LEAVE: ['code', 'name', 'leaveType', 'used', 'available'],
  PAYROLL: ['code', 'name', 'department', 'gross', 'deductions', 'net'],
  RECRUITMENT: ['candidate', 'job', 'stage', 'source', 'appliedOn'],
};

function attendanceRows(today: Date): ReportRow[] {
  const random = createRandom(BUILDER_SEED);
  const monthStart = startOfMonth(today);
  const lastDay = subDays(today, 1);
  const workingDays =
    lastDay < monthStart
      ? 0
      : eachDayOfInterval({ start: monthStart, end: lastDay }).filter((day) => !isWeekend(day))
          .length;
  return rosterEmployees().map((employee) => {
    const absent = Math.min(workingDays, random() < 0.25 ? between(random, 1, 2) : 0);
    const leave = Math.min(workingDays - absent, random() < 0.3 ? between(random, 1, 3) : 0);
    return {
      code: employee.code,
      name: employee.fullName,
      department: employee.departmentName,
      location: locationOf(employee),
      workingDays,
      presentDays: workingDays - absent - leave,
      leaveDays: leave,
      absentDays: absent,
      lateMarks: random() < 0.4 ? between(random, 1, 5) : 0,
      avgHours: Math.round((7.6 + random() * 1.8) * 10) / 10,
    };
  });
}

function sourceRows(source: BuilderSource, today: Date): ReportRow[] {
  switch (source) {
    case 'EMPLOYEES':
      return mockEmployees().map((employee) => ({
        code: employee.code,
        name: employee.fullName,
        department: employee.departmentName,
        designation: employee.designation,
        employmentType: EMPLOYMENT_TYPE_LABELS[employee.employmentType],
        status: EMPLOYEE_STATUS_META[employee.status].label,
        location: locationOf(employee),
        workMode: employee.workMode ? WORK_MODE_META[employee.workMode].label : '',
        dateOfJoining: employee.dateOfJoining,
        ctc: employee.salary ?? 0,
        workEmail: employee.workEmail,
      }));
    case 'ATTENDANCE':
      return attendanceRows(today);
    case 'LEAVE': {
      const names = new Map(MOCK_LEAVE_POLICIES.map((policy) => [policy.code, policy.name]));
      return createLeaveState(today).employees.flatMap((person) =>
        person.balances.map((balance) => ({
          code: person.employee.code,
          name: person.employee.fullName,
          department: person.departmentName,
          leaveType: names.get(balance.code) ?? balance.code,
          opening: balance.opening,
          accrued: Math.round(balance.accrued * 10) / 10,
          used: balance.used,
          pending: balance.pending,
          available: Math.round(balance.available * 10) / 10,
        })),
      );
    }
    case 'PAYROLL':
      return createPayrollRun(today).entries.map((entry) => ({
        code: entry.employee.code,
        name: entry.employee.fullName,
        department: entry.departmentName,
        designation: entry.designation,
        payDays: entry.payDays,
        lopDays: entry.lopDays,
        gross: entry.gross,
        deductions: entry.totalDeductions,
        net: entry.net,
        employerCost: entry.employerContributions,
      }));
    case 'RECRUITMENT': {
      const jobs = createJobs(today);
      const byId = new Map(jobs.map((job) => [job.id, job]));
      return createCandidates(jobs, today).map((candidate) => {
        const job = byId.get(candidate.jobId);
        return {
          candidate: candidate.fullName,
          job: job?.title ?? '',
          department: job?.departmentName ?? '',
          location: candidate.location,
          stage: PIPELINE_STAGE_META[candidate.stage].label,
          source: CANDIDATE_SOURCE_LABELS[candidate.source],
          experienceYears: candidate.experienceYears,
          expectedCtc: candidate.expectedCtc ?? '',
          noticeDays: candidate.noticeDays,
          appliedOn: candidate.appliedOn,
        };
      });
    }
  }
}

/** Field catalogue and rows per data source, built once from the shared demo data. */
export function createBuilderData(today = new Date()) {
  const fields = builderFields();
  const rows = Object.fromEntries(
    BUILDER_SOURCES.map((source) => [source, sourceRows(source, today)]),
  ) as Record<BuilderSource, ReportRow[]>;
  const sources: BuilderSourceInfo[] = BUILDER_SOURCES.map((source) => ({
    source,
    fields: fields[source],
    defaultColumns: DEFAULT_COLUMNS[source],
    rowCount: rows[source].length,
  }));
  return { fields, rows, sources };
}

export function createCustomReports(
  data: ReturnType<typeof createBuilderData>,
  today = new Date(),
): CustomReport[] {
  const seeds: Array<Omit<CustomReport, 'lastRunRows'> & { config: BuilderConfig }> = [
    {
      id: 'custom-eng-locations',
      name: 'Engineering headcount by location',
      config: {
        source: 'EMPLOYEES',
        columns: ['location', 'code', 'name', 'ctc'],
        filters: [{ id: 'f1', field: 'department', operator: 'IS', value: 'Engineering' }],
        groupBy: 'location',
        sort: { field: 'records', direction: 'DESC' },
      },
      sharedWith: [ROLES.HR_ADMIN, ROLES.MANAGER],
      schedule: 'MONTHLY',
      recipients: ['cto@demo.com', 'hr.ops@demo.com'],
      owner: HR_SIGNER_NAME,
      createdAt: subDays(today, 64).toISOString(),
      lastRunAt: subDays(today, 7).toISOString(),
    },
    {
      id: 'custom-late-marks',
      name: 'Frequent late marks this month',
      config: {
        source: 'ATTENDANCE',
        columns: ['code', 'name', 'department', 'lateMarks', 'absentDays'],
        filters: [{ id: 'f1', field: 'lateMarks', operator: 'GT', value: '2' }],
        sort: { field: 'lateMarks', direction: 'DESC' },
      },
      sharedWith: [ROLES.HR_ADMIN, ROLES.MANAGER, ROLES.TEAM_LEAD],
      schedule: 'WEEKLY',
      recipients: ['hr.ops@demo.com'],
      owner: HR_SIGNER_NAME,
      createdAt: subDays(today, 30).toISOString(),
      lastRunAt: subDays(today, 3).toISOString(),
    },
    {
      id: 'custom-offer-stage',
      name: 'Candidates at offer stage',
      config: {
        source: 'RECRUITMENT',
        columns: ['candidate', 'job', 'department', 'expectedCtc', 'noticeDays'],
        filters: [{ id: 'f1', field: 'stage', operator: 'IS', value: 'Offer' }],
        sort: { field: 'expectedCtc', direction: 'DESC' },
      },
      sharedWith: [ROLES.HR_ADMIN],
      schedule: 'NONE',
      recipients: [],
      owner: HR_SIGNER_NAME,
      createdAt: subDays(today, 12).toISOString(),
    },
  ];
  return seeds.map((report) => ({
    ...report,
    lastRunRows: report.lastRunAt
      ? buildReport(
          data.rows[report.config.source],
          report.config,
          data.fields[report.config.source],
        ).rows.length
      : undefined,
  }));
}
