import {
  APPRAISAL_MONTH,
  FORECAST_MONTHS,
  RISK_LEVELS,
  RISK_THRESHOLDS,
  type RiskLevel,
} from '../constants/analytics.constants';
import type { AttritionRisk, DepartmentCost, ScenarioInputs } from '../types/analytics.types';

const MONTHS_PER_YEAR = 12;
const MONTHS_PER_QUARTER = 3;

export interface ForecastStart {
  /** yyyy-MM of the last actual month. */
  month: string;
  headcount: number;
  monthlyCost: number;
}

export interface ForecastMonth {
  /** yyyy-MM */
  month: string;
  headcount: number;
  monthlyCost: number;
  hires: number;
  leavers: number;
}

export interface ForecastSummary {
  endHeadcount: number;
  hires: number;
  leavers: number;
  annualCost: number;
  /** Current monthly cost × 12. */
  runRate: number;
  costChangePct: number;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

/** `yyyy-MM` shifted by whole months. */
export function addMonths(month: string, count: number): string {
  const [year = 0, monthNumber = 1] = month.split('-').map(Number);
  const index = year * MONTHS_PER_YEAR + (monthNumber - 1) + count;
  const nextYear = Math.floor(index / MONTHS_PER_YEAR);
  const nextMonth = (index % MONTHS_PER_YEAR) + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

const monthIndexOf = (month: string) => (Number(month.split('-')[1]) || 1) - 1;

/**
 * Projects headcount and monthly people cost forward. Hiring is spread evenly over each quarter,
 * exits follow the annual attrition rate, the increment lands once in the appraisal month and the
 * benefits uplift compounds monthly. New joiners cost the same as today's average.
 */
export function projectForecast(
  start: ForecastStart,
  inputs: ScenarioInputs,
  months: number = FORECAST_MONTHS,
  appraisalMonth: number = APPRAISAL_MONTH,
): ForecastMonth[] {
  const costPerHead = start.headcount > 0 ? start.monthlyCost / start.headcount : 0;
  const monthlyAttrition = inputs.attritionPct / 100 / MONTHS_PER_YEAR;
  const monthlyHires = inputs.hiresPerQuarter / MONTHS_PER_QUARTER;
  let headcount = start.headcount;
  let incrementFactor = 1;
  const projection: ForecastMonth[] = [];

  for (let offset = 1; offset <= months; offset += 1) {
    const month = addMonths(start.month, offset);
    if (monthIndexOf(month) === appraisalMonth) incrementFactor *= 1 + inputs.incrementPct / 100;
    const leavers = headcount * monthlyAttrition;
    headcount = Math.max(0, headcount + monthlyHires - leavers);
    const upliftFactor = (1 + inputs.benefitsUpliftPct / 100) ** (offset / MONTHS_PER_YEAR);
    projection.push({
      month,
      headcount,
      monthlyCost: headcount * costPerHead * incrementFactor * upliftFactor,
      hires: monthlyHires,
      leavers,
    });
  }
  return projection;
}

export function summariseForecast(
  start: ForecastStart,
  projection: readonly ForecastMonth[],
): ForecastSummary {
  const annualCost = projection.reduce((total, month) => total + month.monthlyCost, 0);
  const runRate = start.monthlyCost * MONTHS_PER_YEAR;
  return {
    endHeadcount: Math.round(projection.at(-1)?.headcount ?? start.headcount),
    hires: Math.round(projection.reduce((total, month) => total + month.hires, 0)),
    leavers: Math.round(projection.reduce((total, month) => total + month.leavers, 0)),
    annualCost: Math.round(annualCost),
    runRate: Math.round(runRate),
    costChangePct: runRate > 0 ? round1(((annualCost - runRate) / runRate) * 100) : 0,
  };
}

export interface DepartmentProjection {
  id: string;
  name: string;
  headcount: number;
  endHeadcount: number;
  runRate: number;
  annualCost: number;
  costChangePct: number;
}

/** Runs the forecast per department, sharing planned hiring by current headcount. */
export function projectDepartments(
  departments: readonly DepartmentCost[],
  month: string,
  inputs: ScenarioInputs,
): DepartmentProjection[] {
  const total = departments.reduce((sum, department) => sum + department.headcount, 0);
  return departments.map((department) => {
    const share = total > 0 ? department.headcount / total : 0;
    const start = {
      month,
      headcount: department.headcount,
      monthlyCost: department.monthlyCost,
    };
    const summary = summariseForecast(
      start,
      projectForecast(start, { ...inputs, hiresPerQuarter: inputs.hiresPerQuarter * share }),
    );
    return {
      id: department.id,
      name: department.name,
      headcount: department.headcount,
      endHeadcount: summary.endHeadcount,
      runRate: summary.runRate,
      annualCost: summary.annualCost,
      costChangePct: summary.costChangePct,
    };
  });
}

export function riskLevel(score: number): RiskLevel {
  if (score >= RISK_THRESHOLDS.HIGH) return 'HIGH';
  return score >= RISK_THRESHOLDS.MEDIUM ? 'MEDIUM' : 'LOW';
}

export type FlightRiskRow = { department: string } & Record<RiskLevel, number>;

/** Risk counts per department, the most exposed first. */
export function flightRiskByDepartment(risks: readonly AttritionRisk[]): FlightRiskRow[] {
  const rows = new Map<string, FlightRiskRow>();
  for (const risk of risks) {
    const row = rows.get(risk.department) ?? {
      department: risk.department,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
    };
    row[riskLevel(risk.score)] += 1;
    rows.set(risk.department, row);
  }
  return [...rows.values()].sort(
    (a, b) => b.HIGH - a.HIGH || b.MEDIUM - a.MEDIUM || a.department.localeCompare(b.department),
  );
}

export const countByRisk = (risks: readonly AttritionRisk[]): Record<RiskLevel, number> =>
  Object.fromEntries(
    RISK_LEVELS.map((level) => [
      level,
      risks.filter((risk) => riskLevel(risk.score) === level).length,
    ]),
  ) as Record<RiskLevel, number>;

export const sameInputs = (a: ScenarioInputs, b: ScenarioInputs) =>
  a.hiresPerQuarter === b.hiresPerQuarter &&
  a.incrementPct === b.incrementPct &&
  a.attritionPct === b.attritionPct &&
  a.benefitsUpliftPct === b.benefitsUpliftPct;
