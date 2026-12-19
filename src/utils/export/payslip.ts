import { escapeHtml, printDocument } from './exportPdf';

export interface PayslipLine {
  label: string;
  amount: number;
  /** Year to date, from the start of the financial year. */
  ytd?: number;
}

export interface PayslipField {
  label: string;
  value: string;
}

export interface PayslipData {
  filename: string;
  /** e.g. "September 2026". */
  period: string;
  /** As printed, e.g. "30/09/2026". */
  payDate: string;
  employee: { name: string; code: string; designation?: string; department?: string };
  paidDays: number;
  daysInMonth?: number;
  lopDays?: number;
  /** More employee details in two columns, e.g. PAN, UAN and bank account. */
  details?: readonly PayslipField[];
  earnings: readonly PayslipLine[];
  deductions: readonly PayslipLine[];
  /** Employer costs on top of gross, e.g. employer PF; not part of net pay. */
  employerContributions?: readonly PayslipLine[];
  company?: { name: string; address: string };
}

const COMPANY = {
  name: 'Aetram Trades Private Limited',
  address:
    'No. 113-134, Unit No.308, 3rd Floor, Beta wing-Raheja Towers, Anna salai, Chennai 600002.',
};

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function belowHundred(value: number): string {
  if (value < 20) return ONES[value] ?? '';
  const tens = TENS[Math.floor(value / 10)] ?? '';
  const ones = ONES[value % 10] ?? '';
  return ones ? `${tens}-${ones}` : tens;
}

function belowThousand(value: number): string {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  return [hundreds ? `${ONES[hundreds] ?? ''} Hundred` : '', rest ? belowHundred(rest) : '']
    .filter(Boolean)
    .join(' ');
}

/** Whole rupees in the Indian system: crore, lakh, thousand. */
function rupeeWords(value: number): string {
  if (value === 0) return 'Zero';
  const crore = Math.floor(value / 10_000_000);
  const lakh = Math.floor(value / 100_000) % 100;
  const thousand = Math.floor(value / 1000) % 100;
  const rest = value % 1000;
  return [
    crore ? `${rupeeWords(crore)} Crore` : '',
    lakh ? `${belowHundred(lakh)} Lakh` : '',
    thousand ? `${belowHundred(thousand)} Thousand` : '',
    rest ? belowThousand(rest) : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** 84250 → "Indian Rupee Eighty-Four Thousand Two Hundred Fifty Only". */
export function amountInWords(amount: number): string {
  const rupees = Math.floor(Math.abs(amount));
  const paise = Math.round((Math.abs(amount) - rupees) * 100);
  const words = rupeeWords(rupees);
  return `Indian Rupee ${words}${paise ? ` and ${belowHundred(paise)} Paise` : ''} Only`;
}

const money = (amount: number) =>
  `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const sum = (lines: readonly PayslipLine[], key: 'amount' | 'ytd') =>
  lines.reduce((total, line) => total + (line[key] ?? 0), 0);

const CSS = `
.ps, .ps * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.ps { font-size: 11px; color: #1e293b; }
.ps-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-bottom: 10px; margin-bottom: 14px; border-bottom: 2px solid #c8a24a; }
.ps-company { font-size: 15px; font-weight: 700; color: #0f172a; }
.ps-address { margin-top: 2px; max-width: 105mm; font-size: 10px; color: #64748b; }
.ps-period { text-align: right; white-space: nowrap; }
.ps-period small { display: block; font-size: 9.5px; letter-spacing: .06em; text-transform: uppercase; color: #64748b; }
.ps-period strong { font-size: 15px; color: #0f172a; }
.ps-heading { margin: 0 0 6px; font-size: 9.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #64748b; }
.ps-summary { display: flex; gap: 14px; margin-bottom: 12px; }
.ps-emp { flex: 1; }
.ps table.ps-kv { width: 100%; border-collapse: collapse; }
.ps .ps-kv td { padding: 2.5px 0; border: 0; font-size: 11px; vertical-align: top; }
.ps .ps-kv td.k { width: 34mm; color: #64748b; }
.ps .ps-kv td.s { width: 4mm; color: #94a3b8; }
.ps .ps-kv td.v { font-weight: 600; color: #0f172a; }
.ps-net { width: 64mm; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
.ps-net-top { padding: 10px 12px; background: #f0fdf4; border-left: 4px solid #16a34a; }
.ps-net-amount { font-size: 20px; font-weight: 700; color: #0f172a; }
.ps-net-label { font-size: 10px; color: #64748b; }
.ps-net-days { padding: 7px 12px; border-top: 1px dashed #e2e8f0; }
.ps-net-days div { display: flex; justify-content: space-between; padding: 1.5px 0; }
.ps-net-days span { color: #64748b; }
.ps-details { display: grid; grid-template-columns: 1fr 1fr; gap: 0 18px; padding: 8px 12px; margin-bottom: 14px; border: 1px solid #e2e8f0; border-radius: 8px; }
.ps table.ps-pay { width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
.ps .ps-pay th { padding: 7px 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; font-size: 9.5px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #475569; }
.ps .ps-pay td { padding: 6px 10px; border-bottom: 1px solid #f1f5f9; font-size: 11px; }
.ps .ps-pay .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ps .ps-pay .ytd { color: #64748b; }
.ps .ps-pay .split { border-left: 1px solid #e2e8f0; }
.ps .ps-pay tfoot td { background: #f8fafc; border-top: 1px solid #e2e8f0; border-bottom: 0; font-weight: 700; color: #0f172a; }
.ps-total { display: flex; justify-content: space-between; align-items: stretch; margin-top: 14px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
.ps-total-label { padding: 9px 12px; }
.ps-total-label strong { display: block; font-size: 11.5px; letter-spacing: .04em; text-transform: uppercase; color: #0f172a; }
.ps-total-label span { font-size: 10px; color: #64748b; }
.ps-total-amount { display: flex; align-items: center; padding: 0 16px; background: #f0fdf4; font-size: 16px; font-weight: 700; color: #15803d; white-space: nowrap; }
.ps-words { margin: 8px 0 0; text-align: right; font-size: 10.5px; color: #475569; }
.ps-words strong { color: #0f172a; }
.ps-employer { margin-top: 14px; }
.ps-note { margin: 18px 0 0; text-align: center; font-size: 9.5px; color: #94a3b8; }
`;

const kvRows = (fields: readonly PayslipField[]) =>
  fields
    .map(
      (field) =>
        `<tr><td class="k">${escapeHtml(field.label)}</td><td class="s">:</td><td class="v">${escapeHtml(field.value)}</td></tr>`,
    )
    .join('');

function payTable(data: PayslipData, withYtd: boolean): string {
  const rows = Math.max(data.earnings.length, data.deductions.length);
  const cells = (line: PayslipLine | undefined, split: boolean) => {
    const first = split ? ' split' : '';
    if (!line) return `<td class="${first.trim()}"></td><td></td>${withYtd ? '<td></td>' : ''}`;
    return `<td class="${first.trim()}">${escapeHtml(line.label)}</td><td class="num">${money(line.amount)}</td>${
      withYtd ? `<td class="num ytd">${money(line.ytd ?? 0)}</td>` : ''
    }`;
  };
  const body = Array.from(
    { length: rows },
    (_, index) =>
      `<tr>${cells(data.earnings[index], false)}${cells(data.deductions[index], true)}</tr>`,
  ).join('');
  const ytdHead = withYtd ? '<th class="num">YTD</th>' : '';
  const total = (lines: readonly PayslipLine[]) =>
    `<td class="num">${money(sum(lines, 'amount'))}</td>${
      withYtd ? `<td class="num">${money(sum(lines, 'ytd'))}</td>` : ''
    }`;
  return `<table class="ps-pay">
<thead><tr><th>Earnings</th><th class="num">Amount</th>${ytdHead}<th class="split">Deductions</th><th class="num">Amount</th>${ytdHead}</tr></thead>
<tbody>${body}</tbody>
<tfoot><tr><td>Gross Earnings</td>${total(data.earnings)}<td class="split">Total Deductions</td>${total(data.deductions)}</tr></tfoot>
</table>`;
}

/** The payslip body: employee summary, earnings and deductions, and net pay in words. */
export function payslipHtml(data: PayslipData): string {
  const company = data.company ?? COMPANY;
  const gross = sum(data.earnings, 'amount');
  const deductions = sum(data.deductions, 'amount');
  const net = gross - deductions;
  const withYtd = [...data.earnings, ...data.deductions].some((line) => line.ytd !== undefined);
  const summary: PayslipField[] = [
    { label: 'Employee name', value: data.employee.name },
    { label: 'Employee ID', value: data.employee.code },
    ...(data.employee.designation
      ? [{ label: 'Designation', value: data.employee.designation }]
      : []),
    ...(data.employee.department ? [{ label: 'Department', value: data.employee.department }] : []),
    { label: 'Pay period', value: data.period },
    { label: 'Pay date', value: data.payDate },
  ];
  const details = data.details ?? [];
  const half = Math.ceil(details.length / 2);
  const employer = data.employerContributions ?? [];

  return `<style>${CSS}</style>
<div class="ps">
  <div class="ps-top">
    <div>
      <div class="ps-company">${escapeHtml(company.name)}</div>
      <div class="ps-address">${escapeHtml(company.address)}</div>
    </div>
    <div class="ps-period"><small>Payslip for the month</small><strong>${escapeHtml(data.period)}</strong></div>
  </div>

  <div class="ps-summary">
    <div class="ps-emp">
      <p class="ps-heading">Employee summary</p>
      <table class="ps-kv">${kvRows(summary)}</table>
    </div>
    <div class="ps-net">
      <div class="ps-net-top">
        <div class="ps-net-amount">${money(net)}</div>
        <div class="ps-net-label">Employee net pay</div>
      </div>
      <div class="ps-net-days">
        <div><span>Paid days</span><strong>${data.paidDays}${
          data.daysInMonth ? ` / ${data.daysInMonth}` : ''
        }</strong></div>
        <div><span>LOP days</span><strong>${data.lopDays ?? 0}</strong></div>
      </div>
    </div>
  </div>

  ${
    details.length
      ? `<div class="ps-details">
    <table class="ps-kv">${kvRows(details.slice(0, half))}</table>
    <table class="ps-kv">${kvRows(details.slice(half))}</table>
  </div>`
      : ''
  }

  ${payTable(data, withYtd)}

  <div class="ps-total">
    <div class="ps-total-label"><strong>Total net payable</strong><span>Gross Earnings − Total Deductions</span></div>
    <div class="ps-total-amount">${money(net)}</div>
  </div>
  <p class="ps-words">Amount in words : <strong>${escapeHtml(amountInWords(net))}</strong></p>

  ${
    employer.length
      ? `<div class="ps-employer">
    <p class="ps-heading">Employer contributions (not part of net pay)</p>
    <table class="ps-kv">${kvRows(employer.map((line) => ({ label: line.label, value: money(line.amount) })))}</table>
  </div>`
      : ''
  }

  <p class="ps-note">— This is a system-generated payslip and does not require a signature. —</p>
</div>`;
}

/** Opens the print dialog on the payslip; "Save as PDF" writes the file. */
export function printPayslip(data: PayslipData): void {
  printDocument(data.filename, payslipHtml(data), 'portrait');
}
