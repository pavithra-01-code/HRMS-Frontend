import { differenceInCalendarDays, min } from 'date-fns';

import type { ExitStage } from '../constants/offboarding.constants';
import type { ExitCase, SettlementLine } from '../types/offboarding.types';

export function clearedCount(exit: ExitCase): number {
  return exit.clearances.filter((clearance) => clearance.status === 'CLEARED').length;
}

/** Where the exit stands: notice runs to the last day, then clearance, then the payout. */
export function exitStage(exit: ExitCase, today = new Date()): ExitStage {
  if (exit.settlement.status === 'PAID') return 'RELIEVED';
  if (differenceInCalendarDays(new Date(exit.lastWorkingDay), today) > 0) return 'NOTICE';
  if (clearedCount(exit) < exit.clearances.length) return 'CLEARANCE';
  return 'SETTLEMENT';
}

export interface NoticeProgress {
  /** Days between the resignation and the last working day. */
  planned: number;
  served: number;
  /** Required notice not covered by the planned days. */
  shortfall: number;
  daysLeft: number;
}

export function noticeProgress(exit: ExitCase, today = new Date()): NoticeProgress {
  const resigned = new Date(exit.resignedOn);
  const lastDay = new Date(exit.lastWorkingDay);
  const planned = Math.max(0, differenceInCalendarDays(lastDay, resigned));
  return {
    planned,
    served: Math.max(0, differenceInCalendarDays(min([today, lastDay]), resigned)),
    shortfall: Math.max(0, exit.noticeDays - planned),
    daysLeft: differenceInCalendarDays(lastDay, today),
  };
}

export interface SettlementTotals {
  earnings: number;
  deductions: number;
  net: number;
}

export function settlementTotals(lines: readonly SettlementLine[]): SettlementTotals {
  const sum = (kind: SettlementLine['kind']) =>
    lines.filter((line) => line.kind === kind).reduce((total, line) => total + line.amount, 0);
  const earnings = sum('EARNING');
  const deductions = sum('DEDUCTION');
  return { earnings, deductions, net: earnings - deductions };
}
