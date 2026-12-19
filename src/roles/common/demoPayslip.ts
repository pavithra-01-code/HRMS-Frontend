import { printPayslip, type PayslipData, type PayslipLine } from '@/utils/export/payslip';

export interface DemoPerson {
  name: string;
  code: string;
  designation: string;
  department: string;
  joined: string;
  location: string;
  pan: string;
  uan: string;
  pfNumber: string;
  bank: string;
  account: string;
}

export interface DemoSlipFigures {
  /** e.g. "September 2026". */
  month: string;
  gross: number;
  tax: number;
  net: number;
  /** Employee PF; defaults to the statutory 12% of the ₹15,000 wage ceiling. */
  pf?: number;
  /** dd/MM/yyyy; defaults to the last day of the month. */
  payDate?: string;
  paidDays?: number;
}

export const DEMO_PEOPLE = {
  member: {
    name: 'Neha Kapoor',
    code: 'AET-1042',
    designation: 'Software Engineer',
    department: 'Engineering',
    joined: '12/06/2023',
    location: 'Chennai',
    pan: 'BQKPK4821L',
    uan: '101234567890',
    pfNumber: 'TN/MAS/0045821/000/1042',
    bank: 'HDFC Bank',
    account: 'XXXXXX4821',
  },
  manager: {
    name: 'Rohan Iyer',
    code: 'AET-0318',
    designation: 'Engineering Manager',
    department: 'Engineering',
    joined: '04/03/2019',
    location: 'Chennai',
    pan: 'AHVPI3156K',
    uan: '100987654321',
    pfNumber: 'TN/MAS/0045821/000/0318',
    bank: 'ICICI Bank',
    account: 'XXXXXX7310',
  },
  teamLead: {
    name: 'Kabir Malhotra',
    code: 'AET-0577',
    designation: 'Team Lead',
    department: 'Engineering',
    joined: '18/08/2021',
    location: 'Chennai',
    pan: 'CKMPM7742Q',
    uan: '101456789012',
    pfNumber: 'TN/MAS/0045821/000/0577',
    bank: 'Axis Bank',
    account: 'XXXXXX2659',
  },
} satisfies Record<string, DemoPerson>;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "₹ 1,02,000" → 102000. */
export const rupees = (text: string) => Number(text.replace(/[^\d.]/g, '')) || 0;

function monthEnd(month: string) {
  const [name = '', year = ''] = month.split(' ');
  const index = MONTHS.indexOf(name);
  const date = new Date(Number(year), index + 1, 0);
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    days: date.getDate(),
    label: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
  };
}

const STANDARD_PF = 1800;
const PROFESSIONAL_TAX = 200;
const HEALTH_INSURANCE = 750;

/** Splits gross into the usual components and deductions into PF, tax and recoveries. */
function breakdown(slip: DemoSlipFigures) {
  const basic = Math.round(slip.gross * 0.4);
  const hra = Math.round(basic * 0.5);
  const conveyance = 1600;
  const medical = 1250;
  const earnings: PayslipLine[] = [
    { label: 'Basic', amount: basic },
    { label: 'House Rent Allowance', amount: hra },
    { label: 'Conveyance Allowance', amount: conveyance },
    { label: 'Medical Allowance', amount: medical },
    { label: 'Special Allowance', amount: slip.gross - basic - hra - conveyance - medical },
  ];

  const pf = slip.pf ?? STANDARD_PF;
  let rest = slip.gross - slip.net - pf - slip.tax;
  const deductions: PayslipLine[] = [
    { label: 'EPF Contribution', amount: pf },
    { label: 'Income Tax (TDS)', amount: slip.tax },
  ];
  if (rest >= PROFESSIONAL_TAX) {
    deductions.push({ label: 'Professional Tax', amount: PROFESSIONAL_TAX });
    rest -= PROFESSIONAL_TAX;
  }
  if (rest > 0) {
    const insurance = Math.min(HEALTH_INSURANCE, rest);
    deductions.push({ label: 'Group Health Insurance', amount: insurance });
    rest -= insurance;
  }
  if (rest > 0) deductions.push({ label: 'Salary Advance Recovery', amount: rest });

  const employer: PayslipLine[] = [
    { label: 'Employer EPF', amount: pf },
    { label: 'Gratuity', amount: Math.round(basic * 0.0481) },
  ];
  return { earnings, deductions, employer };
}

function withYtd(lines: PayslipLine[], history: PayslipLine[][]): PayslipLine[] {
  return lines.map((line) => ({
    ...line,
    ytd: history.reduce(
      (total, month) => total + (month.find((item) => item.label === line.label)?.amount ?? 0),
      0,
    ),
  }));
}

/**
 * A full payslip for a demo persona from its monthly totals.
 * `history` is every month of the financial year up to and including this one; it fills YTD.
 */
export function demoPayslip(
  person: DemoPerson,
  slip: DemoSlipFigures,
  history?: readonly DemoSlipFigures[],
): PayslipData {
  const end = monthEnd(slip.month);
  const { earnings, deductions, employer } = breakdown(slip);
  const past = history?.map(breakdown);
  return {
    filename: `payslip-${person.code}-${slip.month.replace(' ', '-').toLowerCase()}.pdf`,
    period: slip.month,
    payDate: slip.payDate ?? end.label,
    employee: {
      name: person.name,
      code: person.code,
      designation: person.designation,
      department: person.department,
    },
    paidDays: slip.paidDays ?? end.days,
    daysInMonth: end.days,
    lopDays: end.days - (slip.paidDays ?? end.days),
    details: [
      { label: 'Date of joining', value: person.joined },
      { label: 'Work location', value: person.location },
      { label: 'PAN', value: person.pan },
      { label: 'UAN', value: person.uan },
      { label: 'PF number', value: person.pfNumber },
      { label: 'Bank name', value: person.bank },
      { label: 'Bank account', value: person.account },
      { label: 'Payment mode', value: 'Bank transfer' },
    ],
    earnings: past
      ? withYtd(
          earnings,
          past.map((month) => month.earnings),
        )
      : earnings,
    deductions: past
      ? withYtd(
          deductions,
          past.map((month) => month.deductions),
        )
      : deductions,
    employerContributions: employer,
  };
}

export function printDemoPayslip(
  person: DemoPerson,
  slip: DemoSlipFigures,
  history?: readonly DemoSlipFigures[],
) {
  printPayslip(demoPayslip(person, slip, history));
}
