import { describe, expect, it } from 'vitest';

import type { WorkflowStep } from '../types/workflows.types';

import {
  approverLabel,
  describeCondition,
  formatHours,
  insertStep,
  moveStep,
  sameSteps,
  totalSlaHours,
  validateWorkflow,
} from './workflows';

const step = (overrides: Partial<WorkflowStep>): WorkflowStep => ({
  id: 's',
  approverType: 'REPORTING_MANAGER',
  slaHours: 24,
  ...overrides,
});

const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

describe('validateWorkflow', () => {
  it('accepts a sensible chain', () => {
    expect(
      validateWorkflow([
        step({ id: 'a', escalateAfterHours: 48, escalateTo: 'HR_ADMIN' }),
        step({
          id: 'b',
          approverType: 'FINANCE',
          condition: { field: 'AMOUNT', operator: 'GT', value: 25000 },
        }),
      ]),
    ).toEqual([]);
  });

  it('needs at least one step', () => {
    expect(validateWorkflow([])).toEqual([{ message: 'Add at least one approval step' }]);
  });

  it('rejects a zero SLA and a missing role', () => {
    const issues = validateWorkflow([
      step({ id: 'a', approverType: 'SPECIFIC_ROLE', slaHours: 0 }),
    ]);
    expect(issues.map((issue) => issue.message)).toEqual([
      'Step 1: pick the role that approves',
      'Step 1: SLA must be more than 0 hours',
    ]);
    expect(issues.every((issue) => issue.stepId === 'a')).toBe(true);
  });

  it('requires escalation to go to someone else, after the SLA', () => {
    expect(
      validateWorkflow([step({ escalateAfterHours: 48, escalateTo: 'REPORTING_MANAGER' })]).map(
        (issue) => issue.message,
      ),
    ).toEqual(['Step 1: escalation must go to someone other than the approver']);
    expect(
      validateWorkflow([step({ escalateAfterHours: 12, escalateTo: 'HR_ADMIN' })]).map(
        (issue) => issue.message,
      ),
    ).toEqual(['Step 1: escalation fires before the SLA ends']);
    expect(validateWorkflow([step({ escalateTo: 'HR_ADMIN' })])).toHaveLength(1);
  });

  it('flags the same approver twice in a row but not apart', () => {
    expect(
      validateWorkflow([step({ id: 'a' }), step({ id: 'b' })]).map((issue) => issue.message),
    ).toEqual(['Step 2: Reporting manager already approves in step 1']);
    expect(
      validateWorkflow([
        step({ id: 'a' }),
        step({ id: 'b', approverType: 'HR_ADMIN' }),
        step({ id: 'c' }),
      ]),
    ).toEqual([]);
  });

  it('treats different specific roles as different approvers', () => {
    expect(
      validateWorkflow([
        step({ id: 'a', approverType: 'SPECIFIC_ROLE', role: 'CFO' }),
        step({ id: 'b', approverType: 'SPECIFIC_ROLE', role: 'CHRO' }),
      ]),
    ).toEqual([]);
  });
});

describe('workflow helpers', () => {
  it('labels approvers and conditions', () => {
    expect(approverLabel(step({ approverType: 'SPECIFIC_ROLE', role: 'CFO' }))).toBe(
      'Chief Financial Officer',
    );
    expect(describeCondition({ field: 'AMOUNT', operator: 'GT', value: 25000 }, rupees)).toBe(
      'Amount > ₹25,000',
    );
    expect(describeCondition({ field: 'LEAVE_DAYS', operator: 'GTE', value: 1 }, rupees)).toBe(
      'Leave days ≥ 1 day',
    );
  });

  it('adds up SLAs and formats durations', () => {
    expect(totalSlaHours([step({ slaHours: 24 }), step({ slaHours: 48 })])).toBe(72);
    expect(formatHours(18)).toBe('18h');
    expect(formatHours(36)).toBe('1.5d');
  });

  it('compares steps by content, not key order', () => {
    const a = step({ id: 'a', role: undefined });
    const b: WorkflowStep = { slaHours: 24, id: 'a', approverType: 'REPORTING_MANAGER' };
    expect(sameSteps([a], [b])).toBe(true);
    expect(sameSteps([a], [{ ...b, slaHours: 48 }])).toBe(false);
  });

  it('moves and inserts steps', () => {
    expect(moveStep(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveStep(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(insertStep(['a', 'c'], 1, 'b')).toEqual(['a', 'b', 'c']);
    expect(insertStep(['a'], 9, 'b')).toEqual(['a', 'b']);
  });
});
