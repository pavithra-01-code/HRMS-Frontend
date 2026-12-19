import {
  format,
  getDaysInMonth,
  isWeekend,
  lastDayOfMonth,
  parseISO,
  setDate,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns';

import type { Employee } from '@/modules/employee/types/employee.types';
import {
  HISTORY_MONTHS,
  VARIANCE_THRESHOLD,
  type PayrollFlag,
} from '@/modules/payroll/constants/payroll.constants';
import type {
  PayComponent,
  PayrollEntry,
  PayrollHistoryMonth,
  PayrollRun,
  StatutoryDue,
} from '@/modules/payroll/types/payroll.types';
import { toISODate } from '@/utils/date/parseDate';

import { toEmployeeRef } from './employees';
import { between, createRandom, pick } from './random';
import { rosterEmployees } from './shifts';

const PERIOD_FORMAT = 'yyyy-MM';
const MONTHS_PER_YEAR = 12;

const BASIC_SHARE = 0.4;
const HRA_SHARE_OF_BASIC = 0.5;
const PF_RATE = 0.12;
const PF_WAGE_CEILING = 15_000;
const ESI_WAGE_CEILING = 21_000;
const ESI_EMPLOYEE_RATE = 0.0075;
const ESI_EMPLOYER_RATE = 0.0325;
const PROFESSIONAL_TAX = 200;
const PT_THRESHOLD = 25_000;

/** New tax regime: standard deduction, slabs, the section 87A rebate limit and cess. */
const STANDARD_DEDUCTION = 75_000;
const REBATE_LIMIT = 1_200_000;
const CESS_RATE = 0.04;
const TAX_SLABS: readonly { upTo: number; rate: number }[] = [
  { upTo: 400_000, rate: 0 },
  { upTo: 800_000, rate: 0.05 },
  { upTo: 1_200_000, rate: 0.1 },
  { upTo: 1_600_000, rate: 0.15 },
  { upTo: 2_000_000, rate: 0.2 },
  { upTo: 2_400_000, rate: 0.25 },
  { upTo: Infinity, rate: 0.3 },
];

const LOP_SHARE = 0.12;
const INCREMENT_SHARE = 0.08;
const INPUTS_CLOSE_DAY = 25;
const HOLD_REASON = 'Bank details being verified';

export function annualIncomeTax(annualGross: number): number {
  const taxable = Math.max(0, annualGross - STANDARD_DEDUCTION);
  if (taxable <= REBATE_LIMIT) return 0;
  let tax = 0;
  let lower = 0;
  for (const slab of TAX_SLABS) {
    if (taxable > lower) tax += (Math.min(taxable, slab.upTo) - lower) * slab.rate;
    lower = slab.upTo;
  }
  return Math.round(tax * (1 + CESS_RATE));
}

const sum = (rows: readonly PayComponent[]) => rows.reduce((total, row) => total + row.amount, 0);

interface Payslip {
  earnings: PayComponent[];
  deductions: PayComponent[];
  gross: number;
  totalDeductions: number;
  net: number;
  employerContributions: number;
}

/** Monthly payslip from annual CTC, prorated to the days paid. */
export function payslipFor(annualCtc: number, paidShare: number): Payslip {
  const monthlyCtc = annualCtc / MONTHS_PER_YEAR;
  const fullBasic = monthlyCtc * BASIC_SHARE;
  const employerPf = Math.round(Math.min(fullBasic, PF_WAGE_CEILING) * PF_RATE);
  const fullGross = monthlyCtc - employerPf;

  const basic = Math.round(fullBasic * paidShare);
  const hra = Math.round(fullBasic * HRA_SHARE_OF_BASIC * paidShare);
  const special = Math.round(fullGross * paidShare) - basic - hra;
  const earnings: PayComponent[] = [
    { key: 'BASIC', label: 'Basic', amount: basic },
    { key: 'HRA', label: 'House rent allowance', amount: hra },
    { key: 'SPECIAL', label: 'Special allowance', amount: special },
  ];
  const gross = sum(earnings);

  const esiApplies = gross <= ESI_WAGE_CEILING;
  const deductions: PayComponent[] = [
    {
      key: 'PF',
      label: 'Provident fund',
      amount: Math.round(Math.min(basic, PF_WAGE_CEILING) * PF_RATE),
    },
    {
      key: 'ESI',
      label: 'ESI',
      amount: esiApplies ? Math.ceil(gross * ESI_EMPLOYEE_RATE) : 0,
    },
    {
      key: 'PT',
      label: 'Professional tax',
      amount: gross > PT_THRESHOLD ? PROFESSIONAL_TAX : 0,
    },
    {
      key: 'TDS',
      label: 'Income tax (TDS)',
      amount: Math.round(annualIncomeTax(fullGross * MONTHS_PER_YEAR) / MONTHS_PER_YEAR),
    },
  ].filter((row) => row.amount > 0);
  const totalDeductions = sum(deductions);
  const employerEsi = esiApplies ? Math.ceil(gross * ESI_EMPLOYER_RATE) : 0;

  return {
    earnings,
    deductions,
    gross,
    totalDeductions,
    net: gross - totalDeductions,
    employerContributions: Math.round(employerPf * paidShare) + employerEsi,
  };
}

export function flagsOf(entry: Omit<PayrollEntry, 'flags'>, joinedThisMonth: boolean) {
  const flags: PayrollFlag[] = [];
  if (joinedThisMonth) flags.push('NEW_JOINER');
  if (entry.lopDays > 0) flags.push('LOP');
  if (
    entry.previousNet &&
    Math.abs(entry.net - entry.previousNet) / entry.previousNet > VARIANCE_THRESHOLD
  ) {
    flags.push('VARIANCE');
  }
  if (entry.held) flags.push('ON_HOLD');
  return flags;
}

/** The last weekday of the month. */
function payDateOf(monthStart: Date): Date {
  let day = lastDayOfMonth(monthStart);
  while (isWeekend(day)) day = subDays(day, 1);
  return day;
}

function entryFor(
  employee: Employee,
  monthStart: Date,
  random: () => number,
  held: boolean,
): PayrollEntry {
  const daysInMonth = getDaysInMonth(monthStart);
  const annualCtc = employee.salary ?? 0;
  const joined = parseISO(employee.dateOfJoining);
  const joinedThisMonth = joined >= monthStart;
  const notJoinedDays = joinedThisMonth ? joined.getDate() - 1 : 0;
  const lopDays = !joinedThisMonth && random() < LOP_SHARE ? between(random, 1, 3) : 0;
  const payDays = daysInMonth - notJoinedDays - lopDays;
  const slip = payslipFor(annualCtc, payDays / daysInMonth);

  let previousNet: number | undefined;
  if (!joinedThisMonth) {
    const fullNet = payslipFor(annualCtc, 1).net;
    // A few people had their increment this month, so last month was lower.
    const hadIncrement = random() < INCREMENT_SHARE;
    const drift = hadIncrement ? 1 / (1.12 + random() * 0.08) : 1 - random() * 0.02;
    previousNet = Math.round(fullNet * drift);
  }

  const base: Omit<PayrollEntry, 'flags'> = {
    employee: toEmployeeRef(employee),
    designation: employee.designation,
    departmentId: employee.departmentId,
    departmentName: employee.departmentName,
    payDays,
    lopDays,
    ...slip,
    previousNet,
    bankAccount: `${pick(random, ['HDFC', 'ICICI', 'SBI', 'Axis'])} ••${between(random, 1000, 9999)}`,
    held,
    holdReason: held ? HOLD_REASON : undefined,
  };
  return { ...base, flags: flagsOf(base, joinedThisMonth) };
}

export function createPayrollRun(today = new Date()): PayrollRun {
  const monthStart = startOfMonth(today);
  const random = createRandom(Number(format(monthStart, 'yyyyMM')));
  const employees = rosterEmployees();
  const heldId = employees.find((employee) => employee.status === 'ON_LEAVE')?.id;
  return {
    id: `run-${format(monthStart, PERIOD_FORMAT)}`,
    period: format(monthStart, PERIOD_FORMAT),
    status: 'INPUTS',
    daysInMonth: getDaysInMonth(monthStart),
    inputsCloseOn: toISODate(setDate(monthStart, INPUTS_CLOSE_DAY)),
    payDate: toISODate(payDateOf(monthStart)),
    entries: employees.map((employee) =>
      entryFor(employee, monthStart, random, employee.id === heldId),
    ),
  };
}

export function withHold(entry: PayrollEntry, held: boolean, reason?: string): PayrollEntry {
  const base = { ...entry, held, holdReason: held ? reason : undefined };
  return { ...base, flags: flagsOf(base, entry.flags.includes('NEW_JOINER')) };
}

/** Earlier months' totals, scaled back from this month for a gentle growth curve. */
export function payrollHistory(run: PayrollRun): PayrollHistoryMonth[] {
  const random = createRandom(Number(run.period.replace('-', '')) + 1);
  const gross = run.entries.reduce((total, entry) => total + entry.gross, 0);
  const net = run.entries.reduce((total, entry) => total + entry.net, 0);
  const monthStart = parseISO(`${run.period}-01`);
  return Array.from({ length: HISTORY_MONTHS - 1 }, (_, index) => {
    const monthsBack = HISTORY_MONTHS - 1 - index;
    const scale = 1 - monthsBack * 0.012 - random() * 0.01;
    return {
      period: format(subMonths(monthStart, monthsBack), PERIOD_FORMAT),
      gross: Math.round(gross * scale),
      net: Math.round(net * scale),
      headcount: run.entries.length - Math.round(monthsBack / 2),
    };
  });
}

const deductionTotal = (run: PayrollRun, key: string) =>
  run.entries.reduce(
    (total, entry) => total + (entry.deductions.find((row) => row.key === key)?.amount ?? 0),
    0,
  );

/** Deposits for last month's payroll, due in the current month. */
export function statutoryDues(run: PayrollRun, today = new Date()): StatutoryDue[] {
  const monthStart = parseISO(`${run.period}-01`);
  const period = format(subMonths(monthStart, 1), PERIOD_FORMAT);
  const employerPf = run.entries.reduce(
    (total, entry) =>
      total +
      Math.round(
        Math.min(entry.earnings.find((row) => row.key === 'BASIC')?.amount ?? 0, PF_WAGE_CEILING) *
          PF_RATE,
      ),
    0,
  );
  const employerEsi = run.entries.reduce(
    (total, entry) =>
      total + (entry.gross <= ESI_WAGE_CEILING ? Math.ceil(entry.gross * ESI_EMPLOYER_RATE) : 0),
    0,
  );
  const rows: Omit<StatutoryDue, 'status' | 'paidOn'>[] = [
    {
      key: 'TDS',
      label: 'TDS on salaries',
      authority: 'Income Tax Dept',
      period,
      amount: deductionTotal(run, 'TDS'),
      dueDate: toISODate(setDate(monthStart, 7)),
    },
    {
      key: 'PF',
      label: 'Provident fund (ECR)',
      authority: 'EPFO',
      period,
      amount: deductionTotal(run, 'PF') + employerPf,
      dueDate: toISODate(setDate(monthStart, 15)),
    },
    {
      key: 'ESI',
      label: 'ESI contribution',
      authority: 'ESIC',
      period,
      amount: deductionTotal(run, 'ESI') + employerEsi,
      dueDate: toISODate(setDate(monthStart, 15)),
    },
    {
      key: 'PT',
      label: 'Professional tax',
      authority: 'Karnataka Commercial Taxes',
      period,
      amount: deductionTotal(run, 'PT'),
      dueDate: toISODate(setDate(monthStart, 20)),
    },
  ];
  const todayIso = toISODate(today);
  return rows
    .filter((row) => row.amount > 0)
    .map((row) =>
      row.dueDate < todayIso
        ? { ...row, status: 'PAID', paidOn: toISODate(subDays(parseISO(row.dueDate), 1)) }
        : { ...row, status: 'DUE' },
    );
}
