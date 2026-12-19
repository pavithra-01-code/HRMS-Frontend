import type { StatusTone } from '@/components/common/StatusBadge';
import {
  DEMO_PEOPLE,
  demoPayslip,
  printDemoPayslip,
  rupees,
  type DemoSlipFigures,
} from '@/roles/common/demoPayslip';

export interface Slip {
  id: string;
  month: string;
  quarter: string;
  date: string;
  paidDays: string;
  gross: string;
  deductions: string;
  tds: string;
  net: string;
  account: string;
  status: string;
  tone: StatusTone;
}

export const MEMBER_SLIPS: Slip[] = [];

/** Employee PF as shown on the dashboard's latest payslip card. */
const MEMBER_PF = 6150;

/** dd/MM/yyyy to yyyy-MM-dd, so dates sort in calendar order. */
export const isoOf = (date: string) => date.split('/').reverse().join('-');

const figures = (item: Slip): DemoSlipFigures => ({
  month: item.month,
  gross: rupees(item.gross),
  tax: rupees(item.tds),
  net: rupees(item.net),
  pf: MEMBER_PF,
  payDate: item.date,
  paidDays: Number(item.paidDays.split('/')[0]) || undefined,
});

const historyOf = (item: Slip) =>
  MEMBER_SLIPS.filter((other) => isoOf(other.date) <= isoOf(item.date)).map(figures);

/** The full payslip, with YTD from April up to this month. */
export function memberPayslip(item: Slip) {
  return demoPayslip(DEMO_PEOPLE.member, figures(item), historyOf(item));
}

export function printMemberPayslip(item: Slip) {
  printDemoPayslip(DEMO_PEOPLE.member, figures(item), historyOf(item));
}
