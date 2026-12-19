import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type RestDayCompensationMethod = 'Paid' | 'SubstituteRestDay';
export type UaeOvertimeRuleTab = 'normal' | 'night' | 'restDay';

export interface UaeOvertimeGuidedState {
  // Shared wage basis
  dailyDivisor: number;
  normalHoursPerDay: number;

  // Rule A — Normal OT
  normalOtEnabled: boolean;
  normalPremiumPct: number;
  normalMultiplier: number;
  normalMaxHoursEnabled: boolean;
  normalMaxHours: number;

  // Rule B — Night OT
  nightOtEnabled: boolean;
  nightPremiumPct: number;
  nightMultiplier: number;
  nightWindowStart: string;
  nightWindowEnd: string;
  excludeShiftWorkers: boolean;
  nightMaxHoursEnabled: boolean;
  nightMaxHours: number;

  // Rule C — Weekly Rest Day OT
  restDayOtEnabled: boolean;
  restDayCompensationMethod: RestDayCompensationMethod;
  restDayPremiumPct: number;
  restDayMultiplier: number;

  // Governance & Provenance
  approvalRequired: boolean;
  legallyVerified: boolean;
  legalProvenance: string;
}

export const UAE_OVERTIME_STATUTORY_MIN_NORMAL_PCT = 25;
export const UAE_OVERTIME_STATUTORY_MIN_NIGHT_PCT = 50;
export const UAE_OVERTIME_STATUTORY_MIN_REST_DAY_PCT = 50;

export const UAE_OVERTIME_LEGAL_PROVENANCE =
  'UAE Federal Decree-Law No. 33 of 2021, Article 19 — Normal OT min +25% (1.25×), Eligible Non-Shift Night OT 10:00 PM–4:00 AM min +50% (1.50×), Weekly Rest Day substitute rest day or min +50% (1.50×) paid alternative.';

export function isUaeOvertimeComponent(
  countryCode?: string | null,
  componentCode?: string | null,
  formulaCode?: string | null,
): boolean {
  if ((countryCode ?? '').toUpperCase() !== 'AE') return false;
  const comp = (componentCode ?? '').toUpperCase();
  const form = (formulaCode ?? '').toUpperCase();
  return comp === 'OVERTIME' || form === 'UAE_OVERTIME';
}

export function createDefaultUaeOvertimeState(): UaeOvertimeGuidedState {
  return {
    dailyDivisor: 30,
    normalHoursPerDay: 8,
    normalOtEnabled: true,
    normalPremiumPct: 25,
    normalMultiplier: 1.25,
    normalMaxHoursEnabled: false,
    normalMaxHours: 2,
    nightOtEnabled: true,
    nightPremiumPct: 50,
    nightMultiplier: 1.5,
    nightWindowStart: '22:00',
    nightWindowEnd: '04:00',
    excludeShiftWorkers: true,
    nightMaxHoursEnabled: false,
    nightMaxHours: 2,
    restDayOtEnabled: true,
    restDayCompensationMethod: 'Paid',
    restDayPremiumPct: 50,
    restDayMultiplier: 1.5,
    approvalRequired: true,
    legallyVerified: false,
    legalProvenance: UAE_OVERTIME_LEGAL_PROVENANCE,
  };
}

export function premiumToMultiplier(premiumPct: number): number {
  return Math.round((1 + premiumPct / 100) * 10000) / 10000;
}

export function multiplierToPremium(multiplier: number): number {
  return Math.round((multiplier - 1) * 10000) / 100;
}

export function validateUaeOvertimeState(
  state: UaeOvertimeGuidedState,
  effectiveFrom?: string,
  effectiveTo?: string,
): string[] {
  const errors: string[] = [];

  if (!Number.isFinite(state.dailyDivisor) || state.dailyDivisor <= 0 || state.dailyDivisor > 366) {
    errors.push('Daily Wage Divisor must be greater than 0 and at most 366.');
  }
  if (!Number.isFinite(state.normalHoursPerDay) || state.normalHoursPerDay <= 0 || state.normalHoursPerDay > 24) {
    errors.push('Normal Working Hours per Day must be between 1 and 24.');
  }
  if (state.normalOtEnabled) {
    if (state.normalPremiumPct < UAE_OVERTIME_STATUTORY_MIN_NORMAL_PCT || state.normalMultiplier < 1.25) {
      errors.push('Normal OT premium cannot be below the UAE Article 19 statutory minimum of 25% (multiplier 1.25).');
    }
    if (state.normalMaxHoursEnabled && (!Number.isFinite(state.normalMaxHours) || state.normalMaxHours <= 0)) {
      errors.push('Maximum Normal OT hours must be greater than 0 when enabled.');
    }
  }
  if (state.nightOtEnabled) {
    if (state.nightPremiumPct < UAE_OVERTIME_STATUTORY_MIN_NIGHT_PCT || state.nightMultiplier < 1.5) {
      errors.push('Night OT premium cannot be below the UAE Article 19 statutory minimum of 50% (multiplier 1.50).');
    }
    if (state.nightMaxHoursEnabled && (!Number.isFinite(state.nightMaxHours) || state.nightMaxHours <= 0)) {
      errors.push('Maximum Night OT hours must be greater than 0 when enabled.');
    }
  }
  if (state.restDayOtEnabled && state.restDayCompensationMethod === 'Paid') {
    if (state.restDayPremiumPct < UAE_OVERTIME_STATUTORY_MIN_REST_DAY_PCT || state.restDayMultiplier < 1.5) {
      errors.push('Weekly Rest Day paid compensation cannot be below the UAE Article 19 statutory minimum of 50% (multiplier 1.50).');
    }
  }
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) {
    errors.push('Effective To date cannot be earlier than Effective From date.');
  }

  return errors;
}

/**
 * Builds a pure FormulaAstNode tree evaluated by GlobalPayrollFormulaEvaluator.
 * Uses Config.* variables so Test & Preview overrides and payroll snapshots stay 100% consistent.
 */
export function buildUaeOvertimeAst(state: UaeOvertimeGuidedState): FormulaAstNode {
  const num = (n: number): FormulaAstNode => ({ kind: 'literal', number: n });
  const variable = (name: string): FormulaAstNode => ({ kind: 'variable', name });
  const bin = (operator: string, left: FormulaAstNode, right: FormulaAstNode): FormulaAstNode => ({
    kind: 'binary',
    operator,
    left,
    right,
  });
  const call = (name: string, args: FormulaAstNode[]): FormulaAstNode => ({
    kind: 'function',
    name,
    arguments: args,
  });
  const cond = (
    condition: FormulaAstNode,
    thenBranch: FormulaAstNode,
    elseBranch: FormulaAstNode,
  ): FormulaAstNode => ({
    kind: 'conditional',
    condition,
    then: thenBranch,
    else: elseBranch,
  });

  const dailyBasicWage = bin('/', variable('Salary.Basic'), variable('Config.OvertimeDailyDivisor'));
  const hourlyBasicWage = bin('/', dailyBasicWage, variable('Config.NormalHoursPerDay'));

  // Rule A: Normal OT
  const normalHoursExpr = state.normalMaxHoursEnabled && state.normalMaxHours > 0
    ? call('Min', [variable('Input.NormalOvertimeHours'), num(state.normalMaxHours)])
    : variable('Input.NormalOvertimeHours');

  const normalOtExpr: FormulaAstNode = state.normalOtEnabled
    ? cond(
        bin('>', variable('Input.NormalOvertimeHours'), num(0)),
        bin('*', bin('*', hourlyBasicWage, normalHoursExpr), variable('Config.NormalOtMultiplier')),
        num(0),
      )
    : num(0);

  // Rule B: Night OT (with Shift Worker exclusion)
  const nightHoursExpr = state.nightMaxHoursEnabled && state.nightMaxHours > 0
    ? call('Min', [variable('Input.NightOvertimeHours'), num(state.nightMaxHours)])
    : variable('Input.NightOvertimeHours');

  const rawNightExpr: FormulaAstNode = state.nightOtEnabled
    ? cond(
        bin('>', variable('Input.NightOvertimeHours'), num(0)),
        bin('*', bin('*', hourlyBasicWage, nightHoursExpr), variable('Config.NightOtMultiplier')),
        num(0),
      )
    : num(0);

  const nightOtExpr: FormulaAstNode = state.nightOtEnabled
    ? cond(
        bin(
          '&&',
          bin('>=', variable('Config.NightOtExcludeShiftWorkers'), num(1)),
          bin('>=', variable('Input.IsShiftWorker'), num(1)),
        ),
        num(0),
        rawNightExpr,
      )
    : num(0);

  // Rule C: Weekly Rest Day OT (Paid vs Substitute Rest Day)
  const restDayOtExpr: FormulaAstNode = state.restDayOtEnabled
    ? cond(
        bin(
          '&&',
          bin('>=', variable('Config.RestDayCompensationPaid'), num(1)),
          bin(
            '&&',
            bin('>', variable('Input.RestDaysWorked'), num(0)),
            bin('<=', variable('Input.SubstituteRestDays'), num(0)),
          ),
        ),
        bin('*', bin('*', dailyBasicWage, variable('Input.RestDaysWorked')), variable('Config.RestDayOtMultiplier')),
        num(0),
      )
    : num(0);

  const totalOt = bin('+', bin('+', normalOtExpr, nightOtExpr), restDayOtExpr);

  // Guard: require approval and prevent duplicate compensation; floor at 0
  return cond(
    bin(
      '&&',
      bin('>', variable('Input.OvertimeApprovedFlag'), num(0)),
      bin('<', variable('Input.OvertimeDuplicateFlag'), num(1)),
    ),
    call('Max', [num(0), totalOt]),
    num(0),
  );
}

export function hydrateUaeOvertimeFromAst(ast: FormulaAstNode | null): {
  state: UaeOvertimeGuidedState;
  representable: boolean;
} {
  const defaults = createDefaultUaeOvertimeState();
  if (!ast) return { state: defaults, representable: true };

  const json = JSON.stringify(ast);
  const looksLikeUaeOvertime =
    json.includes('Input.NormalOvertimeHours') ||
    json.includes('Input.ApprovedOvertimeHours') ||
    json.includes('Config.OvertimeDailyDivisor') ||
    json.includes('Config.NormalOtMultiplier');

  return {
    state: defaults,
    representable: looksLikeUaeOvertime,
  };
}

export function buildUaeOvertimeReadableFormula(
  state: UaeOvertimeGuidedState,
  activeRule?: UaeOvertimeRuleTab,
): string {
  const hourly = `Hourly Basic Wage = Salary.Basic / ${state.dailyDivisor} / ${state.normalHoursPerDay}`;
  const daily = `Daily Basic Wage = Salary.Basic / ${state.dailyDivisor}`;

  const normalHours = state.normalMaxHoursEnabled
    ? `Min(Approved Normal OT Hours, ${state.normalMaxHours})`
    : 'Approved Normal OT Hours';
  const normalLine = state.normalOtEnabled
    ? `Normal OT = Hourly Basic Wage × ${normalHours} × ${state.normalMultiplier} (+${state.normalPremiumPct}%)`
    : 'Normal OT = Disabled (0)';

  const nightHours = state.nightMaxHoursEnabled
    ? `Min(Eligible Night OT Hours, ${state.nightMaxHours})`
    : 'Eligible Night OT Hours';
  const shiftNote = state.excludeShiftWorkers
    ? ' [Non-Shift Workers Only]'
    : ' [Policy Override: Shift Workers Included]';
  const nightLine = state.nightOtEnabled
    ? `Night OT (${state.nightWindowStart}–${state.nightWindowEnd}) = Hourly Basic Wage × ${nightHours} × ${state.nightMultiplier} (+${state.nightPremiumPct}%)${shiftNote}`
    : 'Night OT = Disabled (0)';

  const restLine = !state.restDayOtEnabled
    ? 'Weekly Rest Day OT = Disabled (0)'
    : state.restDayCompensationMethod === 'Paid'
      ? `Weekly Rest Day OT = Daily Basic Wage × Rest Days Worked × ${state.restDayMultiplier} (+${state.restDayPremiumPct}%) [Suppressed if Substitute Rest Day granted]`
      : 'Weekly Rest Day OT = Substitute Rest Day Granted (Cash Payout = 0)';

  if (activeRule === 'normal') return `${hourly}\n${normalLine}`;
  if (activeRule === 'night') return `${hourly}\n${nightLine}`;
  if (activeRule === 'restDay') return `${daily}\n${restLine}`;

  return `${hourly}\n${daily}\n• ${normalLine}\n• ${nightLine}\n• ${restLine}`;
}
