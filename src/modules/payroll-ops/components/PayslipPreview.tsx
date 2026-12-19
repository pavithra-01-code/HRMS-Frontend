import type { PayslipView } from '@/services/hrms/payslips';
import type {
  PayslipDetail,
  PayslipIdentityField,
  PayslipSectionFlags,
} from '@/services/hrms/payrollSetup';

export const DEFAULT_PAYSLIP_SECTIONS: PayslipSectionFlags = {
  showMasterSalaryColumn: true,
  showAttendanceBlock: true,
  showLopRow: true,
  showEmployerContributions: true,
  showRuleVersions: true,
  showAmountInWords: true,
  showBankDetails: true,
  showSignatureBlock: false,
};

function formatAmount(value: number, locale = 'en-IN') {
  try {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }
}

export function formatCurrencyAmount(value: number, currencyCode = 'INR', locale = 'en-IN') {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode || 'INR',
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currencyCode || 'INR'} ${formatAmount(value, locale)}`;
  }
}

const days = (value: number) => (Number.isInteger(value) ? String(value) : String(value));

export function monthTitle(year: number, month: number, locale = 'en-IN') {
  try {
    return new Date(year, month - 1, 1).toLocaleString(locale, {
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return new Date(year, month - 1, 1).toLocaleString('en-IN', {
      month: 'long',
      year: 'numeric',
    });
  }
}

export function periodTitle(period: string, locale = 'en-IN') {
  const [year, month] = period.split('-').map(Number);
  if (!year || !month) return period;
  return monthTitle(year, month, locale);
}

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

function indianWords(value: number): string {
  if (value === 0) return 'Zero';
  const crore = Math.floor(value / 10_000_000);
  const lakh = Math.floor(value / 100_000) % 100;
  const thousand = Math.floor(value / 1000) % 100;
  const rest = value % 1000;
  return [
    crore ? `${indianWords(crore)} Crore` : '',
    lakh ? `${belowHundred(lakh)} Lakh` : '',
    thousand ? `${belowHundred(thousand)} Thousand` : '',
    rest ? belowThousand(rest) : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function internationalWords(value: number): string {
  if (value === 0) return 'Zero';
  const billion = Math.floor(value / 1_000_000_000);
  const million = Math.floor(value / 1_000_000) % 1000;
  const thousand = Math.floor(value / 1000) % 1000;
  const rest = value % 1000;
  return [
    billion ? `${belowThousand(billion)} Billion` : '',
    million ? `${belowThousand(million)} Million` : '',
    thousand ? `${belowThousand(thousand)} Thousand` : '',
    rest ? belowThousand(rest) : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function formatNetPayInWords(amount: number, currencyCode = 'INR', countryCode = 'IN') {
  const currency = (currencyCode || 'INR').trim().toUpperCase();
  const country = (countryCode || 'IN').trim().toUpperCase();
  const whole = Math.floor(Math.abs(amount));
  const minor = Math.round((Math.abs(amount) - whole) * 100);
  const units: Record<string, [string, string]> = {
    INR: ['Indian Rupee', 'Paise'],
    AED: ['UAE Dirham', 'Fils'],
    USD: ['US Dollar', 'Cents'],
    GBP: ['British Pound', 'Pence'],
    EUR: ['Euro', 'Cents'],
    SGD: ['Singapore Dollar', 'Cents'],
  };
  const [majorLabel, minorLabel] = units[currency] ?? [currency, 'Cents'];
  const words = currency === 'INR' || country === 'IN' ? indianWords(whole) : internationalWords(whole);
  return `${majorLabel} ${words}${minor > 0 ? ` and ${belowHundred(minor)} ${minorLabel}` : ''} Only`;
}

type SlipLine = { code: string; name: string; componentType: string; amount: number; displayOrder?: number };

function ordered(lines: SlipLine[], type: string) {
  return lines
    .filter((row) => row.componentType.toLowerCase() === type.toLowerCase())
    .slice()
    .sort((left, right) => (left.displayOrder ?? 0) - (right.displayOrder ?? 0) || left.code.localeCompare(right.code))
    .map((row) => ({ ...row, name: row.name.trim() || row.code }));
}

export type CompanyPayslipProps = {
  logoSrc?: string | null;
  brand: string;
  companyName: string;
  address: string;
  phone: string;
  footer: string;
  details?: PayslipDetail[];
  monthLabel: string;
  documentTitle?: string;
  countryCode?: string;
  currencyCode?: string;
  locale?: string;
  /** Classic | ProfessionalBlackGold — live preview follows selected payslip template. */
  layoutStyle?: string | null;
  employeeCode: string;
  employeeName: string;
  designation: string;
  department?: string | null;
  location: string;
  pan: string;
  uan: string;
  esi: string;
  joinDate: string;
  payDate?: string | null;
  bankName?: string | null;
  bankAccountMasked?: string | null;
  amountInWords?: string | null;
  identityFields?: PayslipIdentityField[];
  sections?: Partial<PayslipSectionFlags>;
  workingDays: number;
  daysWorked: number;
  leaveDays: number;
  lateDays: number;
  paidLeaveDays: number;
  unpaidLeaveDays?: number;
  nightShiftDays: number;
  lopDays?: number;
  lopDeductionAmount?: number;
  payableDays?: number;
  masterSalary: number;
  lines: SlipLine[];
  employerLines?: SlipLine[];
  ruleVersions?: string | null;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
};

export function isProfessionalLayout(layoutStyle?: string | null) {
  return (layoutStyle ?? '').trim().toLowerCase() === 'professionalblackgold';
}

function fullFromLines(props: CompanyPayslipProps, code: string) {
  const line = props.lines.find((row) => row.code.toUpperCase() === code.toUpperCase());
  if (!line) return 0;
  const payable = Math.min(props.workingDays, props.daysWorked + props.paidLeaveDays);
  const factor = props.workingDays <= 0 ? 1 : payable / props.workingDays;
  if (factor <= 0) return line.amount;
  return Math.round((line.amount / factor) * 100) / 100;
}

function headingName(brand: string, companyName: string) {
  const name = brand.trim();
  if (!name || name.toUpperCase() === 'PAYSLIP') return companyName || 'Company';
  if (!name.includes(' ') && companyName.toLowerCase().startsWith(name.toLowerCase())) return companyName;
  return name;
}

export function CompanyPayslip(props: CompanyPayslipProps) {
  if (isProfessionalLayout(props.layoutStyle)) {
    return <ProfessionalCompanyPayslip {...props} />;
  }

  const locale = props.locale || 'en-IN';
  const currency = (props.currencyCode || 'INR').trim().toUpperCase();
  const country = (props.countryCode || 'IN').trim().toUpperCase();
  const sections: PayslipSectionFlags = {
    ...DEFAULT_PAYSLIP_SECTIONS,
    ...(props.sections ?? {}),
  };
  const money = (value: number) => formatAmount(value, locale);

  const earnings = ordered(props.lines, 'Earning');
  const deductions = ordered(props.lines, 'Deduction');
  const count = Math.max(earnings.length, deductions.length);
  const company = headingName(props.brand, props.companyName);

  const titleTemplate = (props.documentTitle || 'Salary Slip for the Month of {Month}').trim();
  const resolvedTitle = titleTemplate.toLowerCase().includes('{month}')
    ? titleTemplate.replace(/\{month\}/gi, props.monthLabel)
    : `${titleTemplate} - ${props.monthLabel}`;

  const salaryLabel = (index: number) =>
    !sections.showMasterSalaryColumn ? '' : index === 0 ? 'Master Salary' : earnings[index - 1]?.name ?? '';
  const salaryAmount = (index: number) => {
    if (!sections.showMasterSalaryColumn) return '';
    if (index === 0) return money(props.masterSalary);
    const row = earnings[index - 1];
    return row ? money(fullFromLines(props, row.code)) : '';
  };

  const leftPairs: [string, string][] = [
    ['Employee Code', props.employeeCode],
    ['Employee Name', props.employeeName],
    ['Designation', props.designation],
    ['Location', props.location],
  ];
  if (props.department) {
    leftPairs.push(['Department', props.department]);
  }

  const configuredIds =
    props.identityFields && props.identityFields.length > 0
      ? props.identityFields.filter((field) => field.enabled !== false)
      : [
          { key: 'PAN', label: 'PAN Number', enabled: true, value: props.pan },
          { key: 'UAN', label: 'UAN Number', enabled: true, value: props.uan },
          { key: 'ESI', label: 'ESI Number', enabled: true, value: props.esi },
        ];

  const fallbackByKey: Record<string, string> = {
    PAN: props.pan,
    TAX_ID: props.pan,
    NATIONAL_ID: props.pan,
    UAN: props.uan,
    ESI: props.esi,
    BANK: [props.bankName, props.bankAccountMasked].filter(Boolean).join(' · '),
  };

  for (const field of configuredIds) {
    const val = (field.value ?? fallbackByKey[field.key.toUpperCase()] ?? '').trim();
    leftPairs.push([field.label, val]);
  }

  if (
    sections.showBankDetails &&
    (props.bankName || props.bankAccountMasked) &&
    !configuredIds.some((field) => field.key.toUpperCase() === 'BANK')
  ) {
    leftPairs.push([
      'Bank / Account',
      [props.bankName, props.bankAccountMasked].filter(Boolean).join(' · '),
    ]);
  }

  const middlePairs: [string, string][] = [['Date of Joining', props.joinDate]];
  if (props.payDate) {
    middlePairs.push(['Pay Date', props.payDate]);
  }
  if (sections.showAttendanceBlock) {
    middlePairs.push(
      ['Total Working Days', days(props.workingDays)],
      ['No. of Days Worked', days(props.daysWorked)],
      ['No. of Days Leave', days(props.leaveDays)],
      ['No. of Days Late', days(props.lateDays)],
      ['No. of Paid Leave', days(props.paidLeaveDays)],
    );
  }
  if (sections.showLopRow) {
    middlePairs.push(
      ['LOP Days', days(props.lopDays ?? 0)],
      ['LOP Deduction', money(props.lopDeductionAmount ?? 0)],
    );
  }

  const identityRowCount = Math.max(
    leftPairs.length,
    middlePairs.length,
    sections.showMasterSalaryColumn ? Math.min(7, earnings.length + 1) : 0,
  );

  const identityRows = Array.from({ length: identityRowCount }, (_, index) => {
    const left = leftPairs[index] ?? ['', ''];
    const mid = middlePairs[index] ?? ['', ''];
    return sections.showMasterSalaryColumn
      ? [left[0], left[1], mid[0], mid[1], salaryLabel(index), salaryAmount(index)]
      : [left[0], left[1], mid[0], mid[1]];
  });

  const address = props.address
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const details = (props.details ?? []).filter((row) => row.label.trim());
  const words =
    props.amountInWords || formatNetPayInWords(props.netPay, currency, country);
  const amountHeader = `AMOUNT (${currency})`;

  return (
    <article className="overflow-x-auto bg-white text-[11px] text-black">
      <table className="w-full min-w-[720px] border-collapse border border-black">
        <tbody>
          <tr>
            <td className="w-[34%] border border-black p-3 text-center align-middle">
              {props.logoSrc ? (
                <img src={props.logoSrc} alt="" className="mx-auto h-12 w-auto object-contain" />
              ) : (
                <p className="text-sm font-bold">{company}</p>
              )}
            </td>
            <td className="border border-black px-3 py-2 align-middle leading-4">
              <p className="text-[13px] font-bold">{company}</p>
              {address.map((line) => (
                <p key={line}>{line}</p>
              ))}
              {props.phone ? <p>Ph : {props.phone}</p> : null}
              {details.map((row, index) => (
                <p key={`${row.label}-${index}`}>
                  {row.value.trim() ? `${row.label.trim()} : ${row.value.trim()}` : row.label.trim()}
                </p>
              ))}
            </td>
          </tr>
          <tr>
            <td colSpan={2} className="border border-black px-2 py-1.5 text-center text-[13px] font-bold">
              {resolvedTitle}
            </td>
          </tr>
        </tbody>
      </table>
      <table className="w-full min-w-[720px] border-collapse border border-black">
        <tbody>
          {identityRows.map((row, rowIndex) => (
            <tr key={`id-row-${rowIndex}`}>
              {row.map((cell, index) => (
                <td
                  key={`id-cell-${rowIndex}-${index}`}
                  className={`border border-black px-1.5 py-1 ${
                    index % 2 === 0
                      ? 'font-bold'
                      : index === 5
                        ? 'text-right tabular-nums'
                        : index === 3
                          ? 'text-center tabular-nums'
                          : ''
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <table className="w-full min-w-[720px] border-collapse border border-black">
        <tbody>
          <tr>
            <th colSpan={2} className="border border-black bg-emerald-50 px-2 py-1.5 text-center font-bold text-emerald-950">
              YOUR EARNINGS
            </th>
            <th colSpan={2} className="border border-black bg-rose-50 px-2 py-1.5 text-center font-bold text-rose-950">
              YOUR DEDUCTIONS
            </th>
          </tr>
          <tr>
            {['Particulars', amountHeader, 'Particulars', amountHeader].map((heading, index) => (
              <th key={`${heading}-${index}`} className="border border-black px-2 py-1 text-center font-bold">
                {heading}
              </th>
            ))}
          </tr>
          {Array.from({ length: count }, (_, index) => (
            <tr key={index}>
              <td className="border border-black px-1.5 py-1">{earnings[index]?.name ?? ''}</td>
              <td className="border border-black px-1.5 py-1 text-right tabular-nums">
                {earnings[index] ? money(earnings[index].amount) : ''}
              </td>
              <td className="border border-black px-1.5 py-1">{deductions[index]?.name ?? ''}</td>
              <td className="border border-black px-1.5 py-1 text-right tabular-nums">
                {deductions[index] ? money(deductions[index].amount) : ''}
              </td>
            </tr>
          ))}
          <tr>
            <td className="border border-black px-1.5 py-1 font-bold">Total Earnings</td>
            <td className="border border-black px-1.5 py-1 text-right font-bold tabular-nums">
              {money(props.grossEarnings)}
            </td>
            <td className="border border-black px-1.5 py-1 font-bold">Total Deductions</td>
            <td className="border border-black px-1.5 py-1 text-right font-bold tabular-nums">
              {money(props.totalDeductions)}
            </td>
          </tr>
          <tr>
            <td className="border border-black bg-amber-50 px-1.5 py-2 text-sm font-bold text-amber-950">
              Net take-home ({currency})
            </td>
            <td className="border border-black bg-amber-50 px-1.5 py-2 text-right text-sm font-bold tabular-nums text-amber-950">
              {money(props.netPay)}
            </td>
            <td className="border border-black bg-amber-50" />
            <td className="border border-black bg-amber-50" />
          </tr>
          {sections.showAmountInWords ? (
            <tr>
              <td colSpan={4} className="border border-black px-2 py-1">
                <span className="font-bold">Amount in Words: </span>
                <span>{words}</span>
              </td>
            </tr>
          ) : null}
          {sections.showEmployerContributions && (props.employerLines?.length ?? 0) > 0 ? (
            <>
              <tr>
                <td colSpan={4} className="border border-black px-1.5 py-1 font-bold">
                  Employer contributions (not deducted from net pay)
                </td>
              </tr>
              {(props.employerLines ?? []).map((row) => (
                <tr key={row.code}>
                  <td colSpan={3} className="border border-black px-1.5 py-1">
                    {row.name}
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right tabular-nums">
                    {money(row.amount)}
                  </td>
                </tr>
              ))}
            </>
          ) : null}
          {sections.showRuleVersions && props.ruleVersions ? (
            <tr>
              <td colSpan={4} className="border border-black px-1.5 py-1 italic text-muted-foreground">
                Rule versions: {props.ruleVersions}
              </td>
            </tr>
          ) : null}
          {sections.showSignatureBlock ? (
            <tr>
              <td colSpan={2} className="border border-black px-3 py-5 text-left">
                Employee Signature
              </td>
              <td colSpan={2} className="border border-black px-3 py-5 text-right">
                Authorized Signatory
              </td>
            </tr>
          ) : null}
          <tr>
            <td colSpan={4} className="border border-black px-2 py-1.5 text-center italic">
              {props.footer}
            </td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}

function ProfessionalCompanyPayslip(props: CompanyPayslipProps) {
  const locale = props.locale || 'en-IN';
  const currency = (props.currencyCode || 'INR').trim().toUpperCase();
  const country = (props.countryCode || 'IN').trim().toUpperCase();
  const sections: PayslipSectionFlags = {
    ...DEFAULT_PAYSLIP_SECTIONS,
    ...(props.sections ?? {}),
  };
  const money = (value: number) => formatAmount(value, locale);
  const earnings = ordered(props.lines, 'Earning');
  const deductions = ordered(props.lines, 'Deduction');
  const count = Math.max(earnings.length, deductions.length, 1);
  const company = headingName(props.brand, props.companyName);
  const brand = (props.brand || company).trim().split(/\s+/)[0]?.toUpperCase() || 'AETRAM';
  const address = props.address
    .split(/\r?\n|,/)
    .map((line) => line.trim())
    .filter(Boolean);
  const bank = [props.bankName, props.bankAccountMasked].filter(Boolean).join(' – ') || '—';
  const unpaid =
    props.unpaidLeaveDays ?? Math.max(0, props.leaveDays - props.paidLeaveDays);
  const payable =
    props.payableDays ??
    Math.min(props.workingDays, props.daysWorked + props.paidLeaveDays);
  const lop = props.lopDays ?? 0;
  const employerTotal = (props.employerLines ?? []).reduce((sum, row) => sum + row.amount, 0);
  const words =
    props.amountInWords || formatNetPayInWords(props.netPay, currency, country);
  const monthUpper = props.monthLabel.toUpperCase();

  const employeePairs: [string, string][] = [
    ['EMPLOYEE NAME', props.employeeName || '—'],
    ['EMPLOYEE CODE', props.employeeCode || '—'],
    ['DESIGNATION', props.designation || '—'],
    ['DEPARTMENT', props.department || '—'],
    ['DATE OF JOINING', props.joinDate || '—'],
    ['LOCATION', props.location || '—'],
    ['PAN NUMBER', props.pan || '—'],
    ['UAN NUMBER', props.uan || '—'],
    ['ESI NUMBER', props.esi || '—'],
    ['BANK / ACCOUNT', bank],
  ];

  const attendancePairs: [string, string][] = [
    ['Working Days', days(props.workingDays)],
    ['Days Worked', days(props.daysWorked)],
    ['Days Leave', days(props.leaveDays)],
    ['Paid Leave', days(props.paidLeaveDays)],
    ['Unpaid Leave', days(unpaid)],
    ['LOP Days', days(lop)],
    ['Payable Days', days(payable)],
    ['Night Shift', days(props.nightShiftDays)],
  ];

  const panel = 'rounded-sm border border-[#cdcdcd] bg-[#fafafa] px-2.5 py-2';
  const labelCls = 'text-[10px] uppercase tracking-wide text-[#5f5f5f]';
  const valueCls = 'text-[12px] font-semibold text-[#141414]';

  return (
    <article
      className="overflow-x-auto bg-white p-4 text-[11px] text-[#141414]"
      style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}
    >
      <div className="mb-1 flex items-start justify-between gap-3 text-[10px] text-[#5f5f5f]">
        <span>
          {brand} &nbsp;|&nbsp; Confidential payroll document
        </span>
        <span>{props.monthLabel}</span>
      </div>
      <div className="mb-3 h-0.5 bg-[#c49a3a]" />

      <div className="mb-4 grid grid-cols-[1.6fr_1fr] gap-4">
        <div className="flex items-start gap-3">
          {props.logoSrc ? (
            <img src={props.logoSrc} alt="" className="h-10 w-10 object-contain" />
          ) : null}
          <div className="leading-4">
            <p className="text-[13px] font-bold">{company}</p>
            {address.map((line) => (
              <p key={line} className="text-[10px] text-[#5f5f5f]">
                {line}
              </p>
            ))}
            {props.phone ? <p className="text-[10px] text-[#5f5f5f]">{props.phone}</p> : null}
          </div>
        </div>
        <div className="text-right">
          <div className="mb-1 rounded-sm border border-[#c49a3a] bg-[#f6edd6] px-3 py-2 text-center text-[18px] font-bold tracking-wide">
            PAYSLIP
          </div>
          <p className="text-[12px] font-bold text-[#c49a3a]">{monthUpper}</p>
          {props.payDate ? (
            <p className="text-[10px] text-[#5f5f5f]">Pay Date {props.payDate}</p>
          ) : null}
        </div>
      </div>

      <p className="mb-1 text-[12px] font-bold">EMPLOYEE DETAILS</p>
      <div className="mb-3 grid grid-cols-3 gap-1.5">
        {employeePairs.map(([label, value]) => (
          <div key={label} className={panel}>
            <p className={labelCls}>{label}</p>
            <p className={valueCls}>{value}</p>
          </div>
        ))}
      </div>

      {sections.showAttendanceBlock ? (
        <>
          <p className="mb-1 text-[12px] font-bold">ATTENDANCE SUMMARY</p>
          <div className="mb-3 grid grid-cols-4 gap-1.5">
            {attendancePairs.map(([label, value]) => (
              <div key={label} className={panel}>
                <p className={labelCls}>{label}</p>
                <p className={valueCls}>{value}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}

      <p className="mb-1 text-[12px] font-bold">PAY COMPONENTS</p>
      <table className="mb-3 w-full min-w-[640px] border-collapse text-[11px]">
        <thead>
          <tr className="bg-[#141414] text-white">
            <th className="px-2 py-1.5 text-left font-bold">EARNINGS</th>
            <th className="px-2 py-1.5 text-right font-bold">AMOUNT ({currency})</th>
            <th className="px-2 py-1.5 text-left font-bold">DEDUCTIONS</th>
            <th className="px-2 py-1.5 text-right font-bold">AMOUNT ({currency})</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: count }, (_, index) => (
            <tr key={index} className="border border-[#cdcdcd]">
              <td className="border border-[#cdcdcd] px-2 py-1">{earnings[index]?.name ?? ''}</td>
              <td className="border border-[#cdcdcd] px-2 py-1 text-right tabular-nums">
                {earnings[index] ? money(earnings[index].amount) : ''}
              </td>
              <td className="border border-[#cdcdcd] px-2 py-1">{deductions[index]?.name ?? ''}</td>
              <td className="border border-[#cdcdcd] px-2 py-1 text-right tabular-nums">
                {deductions[index] ? money(deductions[index].amount) : ''}
              </td>
            </tr>
          ))}
          <tr className="border border-[#c49a3a] bg-[#f6edd6] font-bold">
            <td className="px-2 py-1.5">TOTAL EARNINGS</td>
            <td className="px-2 py-1.5 text-right tabular-nums">{money(props.grossEarnings)}</td>
            <td className="px-2 py-1.5">TOTAL DEDUCTIONS</td>
            <td className="px-2 py-1.5 text-right tabular-nums">{money(props.totalDeductions)}</td>
          </tr>
        </tbody>
      </table>

      <div className="mb-3 grid grid-cols-3 gap-2">
        <div className={panel}>
          <p className={labelCls}>GROSS EARNINGS</p>
          <p className={valueCls}>
            {currency} {money(props.grossEarnings)}
          </p>
        </div>
        <div className={panel}>
          <p className={labelCls}>EMPLOYEE DEDUCTIONS</p>
          <p className={valueCls}>
            {currency} {money(props.totalDeductions)}
          </p>
        </div>
        <div className={panel}>
          <p className={labelCls}>EMPLOYER CONTRIBUTIONS</p>
          <p className={valueCls}>
            {currency} {money(employerTotal)}
          </p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between rounded-sm border border-[#c49a3a] bg-[#f6edd6] px-3 py-2.5">
        <span className="text-[12px] font-bold text-[#c49a3a]">NET PAYABLE</span>
        <span className="text-[16px] font-bold">
          {currency} {money(props.netPay)}
        </span>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <div className={panel}>
          <p className={labelCls}>SALARY STRUCTURE</p>
          <p className={valueCls}>{props.department || props.designation || '—'}</p>
        </div>
        <div className={panel}>
          <p className={labelCls}>MASTER SALARY (CTC)</p>
          <p className={valueCls}>
            {currency} {money(props.masterSalary)}
          </p>
        </div>
      </div>

      {sections.showAmountInWords ? (
        <div className={`${panel} mb-3`}>
          <p className={labelCls}>NET PAY IN WORDS</p>
          <p className={valueCls}>{words}</p>
        </div>
      ) : null}

      <p className="text-center text-[10px] italic text-[#5f5f5f]">{props.footer}</p>
    </article>
  );
}

export function PayslipPreview({ slip, logoSrc }: { slip: PayslipView; logoSrc?: string | null }) {
  const uploaded = slip.logoBase64 ? `data:image/png;base64,${slip.logoBase64}` : undefined;
  const locale = slip.locale || 'en-IN';
  const currency = slip.currencyCode || 'INR';
  const roleHint = [slip.designation, slip.department].filter(Boolean).join(' · ');
  return (
    <div className="space-y-3">
      <div className="grid gap-2 rounded-xl border border-border/70 bg-card/80 p-3 sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Employee</p>
          <p className="text-sm font-semibold text-foreground">{slip.employeeName}</p>
          <p className="text-xs text-muted-foreground">{roleHint || slip.employeeCode}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Period</p>
          <p className="text-sm font-semibold text-foreground">
            {monthTitle(slip.year, slip.month, locale)}
          </p>
          <p className="text-xs text-muted-foreground">
            Earnings &amp; deductions come from the employee&apos;s mapped salary structure in the database.
          </p>
        </div>
        <div className="rounded-lg bg-primary/10 px-3 py-2 sm:text-right">
          <p className="text-[11px] font-medium uppercase tracking-wide text-primary">Net take-home</p>
          <p className="text-lg font-semibold tabular-nums text-foreground">
            {formatCurrencyAmount(slip.netPay, currency, locale)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Gross {formatCurrencyAmount(slip.grossEarnings, currency, locale)} − Deductions{' '}
            {formatCurrencyAmount(slip.totalDeductions, currency, locale)}
          </p>
        </div>
      </div>

      <CompanyPayslip
        logoSrc={logoSrc ?? uploaded}
        brand={slip.brand}
        companyName={slip.companyName}
        address={slip.companyAddress}
        phone={slip.companyPhone}
        footer={slip.footer}
        details={slip.details ?? []}
        monthLabel={monthTitle(slip.year, slip.month, locale)}
        documentTitle={slip.documentTitle}
        countryCode={slip.countryCode}
        currencyCode={slip.currencyCode}
        locale={locale}
        employeeCode={slip.employeeCode}
        employeeName={slip.employeeName}
        designation={slip.designation}
        department={slip.department}
        location={slip.location}
        pan={slip.pan}
        uan={slip.uan}
        esi={slip.esi}
        joinDate={slip.joinDate}
        payDate={slip.payDate}
        bankName={slip.bankName}
        bankAccountMasked={slip.bankAccountMasked}
        amountInWords={slip.amountInWords}
        identityFields={slip.identityFields}
        sections={slip.sections}
        workingDays={slip.workingDays}
        daysWorked={slip.daysWorked}
        leaveDays={slip.leaveDays}
        lateDays={slip.lateDays}
        paidLeaveDays={slip.paidLeaveDays}
        nightShiftDays={slip.nightShiftDays}
        lopDays={slip.lopDays}
        lopDeductionAmount={slip.lopDeductionAmount}
        masterSalary={slip.masterSalary}
        lines={slip.lines}
        employerLines={slip.employerLines}
        ruleVersions={slip.ruleVersions}
        grossEarnings={slip.grossEarnings}
        totalDeductions={slip.totalDeductions}
        netPay={slip.netPay}
      />
    </div>
  );
}
