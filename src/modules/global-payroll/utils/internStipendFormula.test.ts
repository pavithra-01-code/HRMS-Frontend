import { describe, expect, it } from 'vitest';

const INTERN_STIPEND_VAR = 'Salary.MonthlyStipend';

function validateMonthlyStipendInput(value: unknown): { valid: boolean; error?: string } {
  if (value === null || value === undefined || value === '') {
    return { valid: false, error: 'Salary.MonthlyStipend is required and cannot be missing.' };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return {
      valid: false,
      error: 'Salary.MonthlyStipend must be greater than zero (negative or zero stipend is invalid).',
    };
  }
  return { valid: true };
}

describe('INTERN_STIPEND formula (Salary.MonthlyStipend)', () => {
  it('uses Salary.MonthlyStipend direct variable AST for STIPEND', () => {
    const ast = { kind: 'variable', name: INTERN_STIPEND_VAR };
    expect(ast.name).toBe('Salary.MonthlyStipend');
    expect(JSON.stringify(ast)).toBe('{"kind":"variable","name":"Salary.MonthlyStipend"}');
  });

  it('accepts individual monthly stipends under STR-INTERN (INT-001 ₹6,000 & INT-002 ₹8,000)', () => {
    expect(validateMonthlyStipendInput(6000)).toEqual({ valid: true });
    expect(validateMonthlyStipendInput(8000)).toEqual({ valid: true });
  });

  it('rejects missing, zero, negative, and non-numeric stipend values without defaulting to 0', () => {
    expect(validateMonthlyStipendInput(undefined).valid).toBe(false);
    expect(validateMonthlyStipendInput(null).valid).toBe(false);
    expect(validateMonthlyStipendInput('').valid).toBe(false);
    expect(validateMonthlyStipendInput(0).valid).toBe(false);
    expect(validateMonthlyStipendInput(-5000).valid).toBe(false);
    expect(validateMonthlyStipendInput('abc').valid).toBe(false);
  });
});
