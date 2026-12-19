import type { FormulaAstNode } from '@/services/hrms/globalPayroll';

export type UaeLeaveEncashmentGuidedState = {
  scenario: 'Termination';
  wageBasis: 'Salary.Basic';
  divisor: number;
  maxDaysEnabled: boolean;
  maxDays: number;
  maxPayoutEnabled: boolean;
  maxPayout: number;
};

export function isUaeLeaveEncashmentComponent(
  countryCode?: string | null,
  componentCode?: string | null,
  formulaCode?: string | null,
): boolean {
  if ((countryCode ?? '').trim().toUpperCase() !== 'AE') return false;
  const check = (v?: string | null) => {
    const u = (v ?? '').trim().toUpperCase();
    return (
      u === 'LEAVE_ENCASHMENT' ||
      u === 'LEAVE_ENCASH' ||
      u === 'UAE_LEAVE_ENCASHMENT' ||
      u === 'AE_LEAVE_ENCASH'
    );
  };
  return check(componentCode) || check(formulaCode);
}

export function createDefaultUaeLeaveEncashmentState(): UaeLeaveEncashmentGuidedState {
  return {
    scenario: 'Termination',
    wageBasis: 'Salary.Basic',
    divisor: 30,
    maxDaysEnabled: false,
    maxDays: 30,
    maxPayoutEnabled: false,
    maxPayout: 10000,
  };
}

export function validateUaeLeaveEncashmentState(
  state: UaeLeaveEncashmentGuidedState,
  effectiveFrom?: string,
  effectiveTo?: string,
): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(state.divisor) || state.divisor <= 0) {
    errors.push('Daily Wage Divisor must be greater than zero.');
  }
  if (state.maxDaysEnabled && (!Number.isFinite(state.maxDays) || state.maxDays <= 0)) {
    errors.push('Maximum Encashable Days must be greater than zero when enabled.');
  }
  if (state.maxPayoutEnabled && (!Number.isFinite(state.maxPayout) || state.maxPayout <= 0)) {
    errors.push('Maximum Payout Amount must be greater than zero when enabled.');
  }
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) {
    errors.push('Effective To date cannot be earlier than Effective From date.');
  }
  return errors;
}

export function buildUaeLeaveEncashmentAst(state: UaeLeaveEncashmentGuidedState): FormulaAstNode {
  const divisorNode: FormulaAstNode =
    state.divisor > 0 && state.divisor !== 30
      ? { kind: 'literal', number: state.divisor }
      : { kind: 'variable', name: 'Config.LeaveWageDivisor' };

  const daysNode: FormulaAstNode = state.maxDaysEnabled
    ? {
        kind: 'function',
        name: 'MIN',
        arguments: [
          { kind: 'variable', name: 'Input.EligibleUnusedLeaveDays' },
          { kind: 'literal', number: state.maxDays },
        ],
      }
    : { kind: 'variable', name: 'Input.EligibleUnusedLeaveDays' };

  const dailyWageNode: FormulaAstNode = {
    kind: 'binary',
    operator: '/',
    left: { kind: 'variable', name: state.wageBasis },
    right: divisorNode,
  };

  let payoutNode: FormulaAstNode = {
    kind: 'binary',
    operator: '*',
    left: dailyWageNode,
    right: daysNode,
  };

  if (state.maxPayoutEnabled) {
    payoutNode = {
      kind: 'function',
      name: 'MIN',
      arguments: [payoutNode, { kind: 'literal', number: state.maxPayout }],
    };
  }

  return {
    kind: 'conditional',
    condition: {
      kind: 'binary',
      operator: '>',
      left: { kind: 'variable', name: 'Input.EligibleUnusedLeaveDays' },
      right: { kind: 'literal', number: 0 },
    },
    then: payoutNode,
    else: { kind: 'literal', number: 0 },
  };
}

export function hydrateUaeLeaveEncashmentFromAst(ast: FormulaAstNode | null | undefined): {
  state: UaeLeaveEncashmentGuidedState;
  representable: boolean;
} {
  const state = createDefaultUaeLeaveEncashmentState();
  if (!ast) return { state, representable: true };

  // Unwrap IF (Input.EligibleUnusedLeaveDays > 0) THEN <bodyNode> ELSE 0
  let body: FormulaAstNode = ast;
  if (ast.kind === 'conditional' && ast.then) {
    body = ast.then;
  }

  // Optional outer MIN(payout, maxPayout)
  if (
    body.kind === 'function' &&
    body.name.toUpperCase() === 'MIN' &&
    body.arguments.length === 2
  ) {
    const capArg = body.arguments[1];
    if (capArg.kind === 'literal' && typeof capArg.number === 'number' && capArg.number > 0) {
      state.maxPayoutEnabled = true;
      state.maxPayout = capArg.number;
      body = body.arguments[0];
    }
  }

  if (body.kind === 'binary' && body.operator === '*') {
    const left = body.left;
    const right = body.right;
    if (left.kind === 'binary' && left.operator === '/') {
      if (left.right.kind === 'literal' && typeof left.right.number === 'number' && left.right.number > 0) {
        state.divisor = left.right.number;
      }
      if (
        right.kind === 'function' &&
        right.name.toUpperCase() === 'MIN' &&
        right.arguments.length === 2 &&
        right.arguments[1].kind === 'literal' &&
        typeof right.arguments[1].number === 'number' &&
        right.arguments[1].number > 0
      ) {
        state.maxDaysEnabled = true;
        state.maxDays = right.arguments[1].number;
      }
      return { state, representable: true };
    }
  }

  return { state, representable: false };
}

export function buildUaeLeaveEncashmentReadableFormula(
  state: UaeLeaveEncashmentGuidedState,
  currencyCode = 'AED',
): string {
  const daysExpr = state.maxDaysEnabled
    ? `Min(Eligible Leave Days, ${state.maxDays} days)`
    : 'Eligible Leave Days';
  const baseLine = `Daily Wage = Basic Salary / ${state.divisor} | Leave Encashment = Daily Wage × ${daysExpr}`;
  return state.maxPayoutEnabled
    ? `${baseLine} | Final Payout = Min(Leave Encashment, ${currencyCode} ${state.maxPayout.toLocaleString('en-US')})`
    : baseLine;
}
