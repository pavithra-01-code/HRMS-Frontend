import { describe, expect, it } from 'vitest';

/** Mirrors SalaryCalculationEngine Aetram defaults for the September 2026 sample. */
function calculate(master: number, worked: number, working: number, month: number) {
  const factor = working === 0 ? 1 : worked / working;
  const basic = round(master * 0.5 * factor);
  const hra = round(master * 0.25 * factor);
  const lta = round(5340 * factor);
  const special = round((master - master * 0.5 - master * 0.25 - 5340) * factor);
  const gross = round(basic + hra + lta + special);
  const pf = round(Math.min(basic, 15000) * 0.12);
  const pt = month === 3 || month === 9 ? 1250 : 0;
  const deduct = round(pf + pt);
  return { basic, hra, lta, special, gross, pf, pt, deduct, net: round(gross - deduct) };
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

describe('Aetram default salary rules', () => {
  it('prorates September 2026 at 24/30', () => {
    const result = calculate(128200, 24, 30, 9);
    expect(result.basic).toBe(51280);
    expect(result.hra).toBe(25640);
    expect(result.lta).toBe(4272);
    expect(result.special).toBe(21368);
    expect(result.gross).toBe(102560);
    expect(result.pt).toBe(1250);
    expect(result.pf).toBe(1800);
    expect(result.deduct).toBe(3050);
    expect(result.net).toBe(99510);
  });
});
