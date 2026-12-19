import { VARIANCE_THRESHOLD } from '../constants/payroll.constants';
import type { PayrollEntry } from '../types/payroll.types';

export interface PayrollTotals {
  gross: number;
  deductions: number;
  net: number;
  employerCost: number;
  /** Net pay going into the bank file, i.e. without held salaries. */
  payable: number;
  paid: number;
  held: number;
}

export function payrollTotals(entries: readonly PayrollEntry[]): PayrollTotals {
  const totals: PayrollTotals = {
    gross: 0,
    deductions: 0,
    net: 0,
    employerCost: 0,
    payable: 0,
    paid: 0,
    held: 0,
  };
  for (const entry of entries) {
    totals.gross += entry.gross;
    totals.deductions += entry.totalDeductions;
    totals.net += entry.net;
    totals.employerCost += entry.gross + entry.employerContributions;
    if (entry.held) {
      totals.held += 1;
    } else {
      totals.payable += entry.net;
      totals.paid += 1;
    }
  }
  return totals;
}

/** Change against last month as a fraction, e.g. 0.12 for +12%. */
export function variance(entry: PayrollEntry): number | undefined {
  if (!entry.previousNet) return undefined;
  return (entry.net - entry.previousNet) / entry.previousNet;
}

export const isUnusualVariance = (change: number | undefined) =>
  change !== undefined && Math.abs(change) > VARIANCE_THRESHOLD;

export function percentLabel(change: number): string {
  const rounded = Math.round(change * 1000) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}
