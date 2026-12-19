import {
  differenceInCalendarDays,
  endOfMonth,
  format,
  parseISO,
  subDays,
  subMonths,
} from 'date-fns';

import {
  AGE_BANDS,
  ACTUAL_MONTHS,
  GENDER_LABELS,
  GENDERS,
  TENURE_BANDS,
  type Dimension,
  type Gender,
  type Metric,
  type RiskDriver,
} from '@/modules/analytics/constants/analytics.constants';
import type {
  AttritionRisk,
  CountRow,
  DepartmentCost,
  ExploreQuery,
  ExploreResult,
  ExploreSlice,
  ForecastBaseline,
  Insight,
  InsightsResult,
  ManagerSpan,
  SavedScenario,
  SavedView,
  ScenarioInputs,
  StudioOverview,
} from '@/modules/analytics/types/analytics.types';
import { bandOf, weightedAverage } from '@/modules/analytics/utils/analyticsStats';
import type { Employee } from '@/modules/employee/types/employee.types';
import { TREND_MONTHS } from '@/modules/reports/constants/reports.constants';
import { annualisedAttrition } from '@/modules/reports/utils/reportStats';
import { toISODate } from '@/utils/date/parseDate';

import { HR_SIGNER_NAME } from './documents';
import { MOCK_DEPARTMENTS, toEmployeeRef } from './employees';
import { MOCK_GRADES, MOCK_LOCATIONS, createOrgPeople, locationOf } from './organization';
import { between, createRandom } from './random';
import { departmentAttrition, headcountTrend } from './reports';
import { rosterEmployees } from './shifts';

const DAYS_PER_YEAR = 365.25;
const MONTH_FORMAT = 'yyyy-MM';
const PROFILE_SEED = 3101;
const RISK_SEED = 3102;
const FEMALE_AVATAR = /\/f\d+\.webp$/;
const MANAGER_PATTERN = /manager|lead/i;
const SENIOR_PATTERN = /senior|analyst|strategist|researcher/i;
const ENTRY_PATTERN = /development rep|accountant/i;
/** Long-serving seniors and managers sit one level up. */
const PROMOTED_AFTER_YEARS = 3;
/** Pay rises roughly this much a month across the company; used to back-date cost figures. */
const MONTHLY_PAY_GROWTH = 0.0075;
/** Managers with more direct reports than this are flagged. */
const WIDE_SPAN = 8;
const TOP_MANAGERS = 6;
const MONTHS_PER_QUARTER = 3;
const MONTHS_PER_YEAR = 12;

/** Figures the demo has no transactions for, seeded per slice within a realistic range. */
const SYNTHETIC_RANGES: Partial<Record<Metric, readonly [number, number]>> = {
  ATTRITION: [7, 22],
  ABSENTEEISM: [1.6, 5.2],
  OFFER_ACCEPTANCE: [68, 93],
};

const RISK_WEIGHTS: Record<RiskDriver, number> = {
  NO_PROMOTION: 26,
  BELOW_BAND_PAY: 24,
  MANAGER_CHANGE: 16,
  LOW_ENGAGEMENT: 24,
  OVERTIME: 12,
};
const RISK_BASE = 8;
/** Pay below this share of the designation median counts as below band. */
const PAY_BAND_FLOOR = 0.85;

interface Profile {
  employee: Employee;
  gender: Gender;
  location: string;
  grade: string;
  ageAtJoining: number;
}

const round1 = (value: number) => Math.round(value * 10) / 10;
const mean = (values: readonly number[]) =>
  values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0;

function seedOf(text: string): number {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

const tenureAt = (profile: Profile, asOf: Date) =>
  Math.max(0, differenceInCalendarDays(asOf, parseISO(profile.employee.dateOfJoining))) /
  DAYS_PER_YEAR;

const ageAt = (profile: Profile, asOf: Date) => profile.ageAtJoining + tenureAt(profile, asOf);

function gradeOf(employee: Employee, today: Date): string {
  if (employee.employmentType === 'INTERN') return 'L1';
  const years = differenceInCalendarDays(today, parseISO(employee.dateOfJoining)) / DAYS_PER_YEAR;
  const promoted = years >= PROMOTED_AFTER_YEARS;
  if (MANAGER_PATTERN.test(employee.designation)) return promoted ? 'M2' : 'M1';
  if (SENIOR_PATTERN.test(employee.designation)) return promoted ? 'L4' : 'L3';
  if (ENTRY_PATTERN.test(employee.designation)) return 'L1';
  return 'L2';
}

let profiles: Profile[] | undefined;

/** The active roster with the demographic fields analytics slices by. */
function workforce(): Profile[] {
  if (!profiles) {
    const random = createRandom(PROFILE_SEED);
    const today = new Date();
    profiles = rosterEmployees().map((employee) => ({
      employee,
      gender: FEMALE_AVATAR.test(employee.avatarUrl ?? '') ? 'FEMALE' : 'MALE',
      location: locationOf(employee),
      grade: gradeOf(employee, today),
      ageAtJoining:
        employee.employmentType === 'INTERN' ? between(random, 21, 23) : between(random, 23, 38),
    }));
  }
  return profiles;
}

interface SliceDef {
  key: string;
  label: string;
  matches: (profile: Profile, asOf: Date) => boolean;
}

function sliceDefs(dimension: Dimension): SliceDef[] {
  switch (dimension) {
    case 'DEPARTMENT':
      return MOCK_DEPARTMENTS.map((department) => ({
        key: department.id,
        label: department.name,
        matches: (profile) => profile.employee.departmentId === department.id,
      }));
    case 'LOCATION':
      return MOCK_LOCATIONS.map((location) => ({
        key: `loc-${location.toLowerCase()}`,
        label: location,
        matches: (profile) => profile.location === location,
      }));
    case 'GRADE':
      return MOCK_GRADES.map((grade) => ({
        key: `grade-${grade.toLowerCase()}`,
        label: grade,
        matches: (profile) => profile.grade === grade,
      }));
    case 'GENDER':
      return GENDERS.map((gender) => ({
        key: gender.toLowerCase(),
        label: GENDER_LABELS[gender],
        matches: (profile) => profile.gender === gender,
      }));
    case 'TENURE_BAND':
      return TENURE_BANDS.map((band) => ({
        key: band.key,
        label: band.label,
        matches: (profile, asOf) => bandOf(TENURE_BANDS, tenureAt(profile, asOf))?.key === band.key,
      }));
    case 'AGE_BAND':
      return AGE_BANDS.map((band) => ({
        key: band.key,
        label: band.label,
        matches: (profile, asOf) => bandOf(AGE_BANDS, ageAt(profile, asOf))?.key === band.key,
      }));
  }
}

let departmentRates: Map<string, number> | undefined;

/** Department attrition as the Reports screen shows it, so the two agree. */
function reportedDepartmentAttrition(): Map<string, number> {
  if (!departmentRates) {
    const byName = new Map(
      departmentAttrition(headcountTrend(TREND_MONTHS)).map((row) => [
        row.department,
        row.attrition,
      ]),
    );
    departmentRates = new Map(
      MOCK_DEPARTMENTS.map((department) => [department.id, byName.get(department.name) ?? 0]),
    );
  }
  return departmentRates;
}

function syntheticRate(metric: Metric, key: string, monthsBack: number): number {
  const [min, max] = SYNTHETIC_RANGES[metric] ?? [0, 0];
  const random = createRandom(seedOf(`${metric}:${key}`));
  const seeded = min + random() * (max - min);
  const reported = metric === 'ATTRITION' ? reportedDepartmentAttrition().get(key) : undefined;
  const base = reported ?? seeded;
  const drift = (random() - 0.5) * 0.3;
  const wobble = (createRandom(seedOf(`${metric}:${key}:${monthsBack}`))() - 0.5) * 0.08;
  return round1(base * (1 + drift * (monthsBack / 24) + wobble));
}

function measure(
  metric: Metric,
  members: readonly Profile[],
  asOf: Date,
  monthsBack: number,
  key: string,
) {
  if (!members.length) return 0;
  switch (metric) {
    case 'HEADCOUNT':
      return members.length;
    case 'AVG_TENURE':
      return round1(mean(members.map((profile) => tenureAt(profile, asOf))));
    case 'GENDER_DIVERSITY':
      return round1(
        (members.filter((profile) => profile.gender === 'FEMALE').length / members.length) * 100,
      );
    case 'AVG_CTC':
      return (
        Math.round(
          (mean(members.map((profile) => profile.employee.salary ?? 0)) *
            (1 - MONTHLY_PAY_GROWTH * monthsBack)) /
            1000,
        ) * 1000
      );
    default:
      return syntheticRate(metric, key, monthsBack);
  }
}

const asOfMonthsBack = (today: Date, monthsBack: number) =>
  monthsBack === 0 ? today : endOfMonth(subMonths(today, monthsBack));

function membersOf(def: SliceDef | undefined, asOf: Date): Profile[] {
  const cutoff = toISODate(asOf);
  return workforce().filter(
    (profile) => profile.employee.dateOfJoining <= cutoff && (!def || def.matches(profile, asOf)),
  );
}

function sliceValue(metric: Metric, def: SliceDef, today: Date, monthsBack: number) {
  const asOf = asOfMonthsBack(today, monthsBack);
  const members = membersOf(def, asOf);
  return { headcount: members.length, value: measure(metric, members, asOf, monthsBack, def.key) };
}

function totalValue(metric: Metric, today: Date, monthsBack: number): number {
  if (SYNTHETIC_RANGES[metric]) {
    return weightedAverage(
      sliceDefs('DEPARTMENT').map((def) => sliceValue(metric, def, today, monthsBack)),
    );
  }
  const asOf = asOfMonthsBack(today, monthsBack);
  return measure(metric, membersOf(undefined, asOf), asOf, monthsBack, 'all');
}

export function explore(
  { metric, dimension, months }: ExploreQuery,
  today = new Date(),
): ExploreResult {
  const defs = sliceDefs(dimension);
  const slices: Array<ExploreSlice & { def: SliceDef }> = defs
    .map((def) => {
      const current = sliceValue(metric, def, today, 0);
      return {
        def,
        key: def.key,
        label: def.label,
        headcount: current.headcount,
        value: current.value,
        previous: sliceValue(metric, def, today, months).value,
      };
    })
    .filter((slice) => slice.headcount > 0);

  const points = Array.from({ length: months }, (_, index) => {
    const monthsBack = months - 1 - index;
    return {
      month: format(asOfMonthsBack(today, monthsBack), MONTH_FORMAT),
      total: totalValue(metric, today, monthsBack),
      slices: Object.fromEntries(
        slices.map((slice) => [slice.key, sliceValue(metric, slice.def, today, monthsBack).value]),
      ),
    };
  });

  return {
    metric,
    dimension,
    months,
    total: { value: totalValue(metric, today, 0), previous: totalValue(metric, today, months) },
    slices: slices.map(({ def: _def, ...slice }) => slice),
    points,
  };
}

function countBy(defs: readonly SliceDef[], today: Date): CountRow[] {
  const people = workforce();
  return defs.map((def) => ({
    key: def.key,
    label: def.label,
    count: people.filter((profile) => def.matches(profile, today)).length,
  }));
}

function managerSpans(): ManagerSpan[] {
  const people = createOrgPeople();
  const directs = new Map<string, number>();
  for (const { managerId } of people) {
    if (managerId) directs.set(managerId, (directs.get(managerId) ?? 0) + 1);
  }
  return people
    .filter((person) => (directs.get(person.id) ?? 0) > 0)
    .map((person) => ({
      manager: {
        id: person.id,
        code: person.code,
        fullName: person.fullName,
        avatarUrl: person.avatarUrl,
      },
      designation: person.designation,
      department: person.departmentName,
      directs: directs.get(person.id) ?? 0,
    }))
    .sort((a, b) => b.directs - a.directs);
}

export function createSavedViews(today = new Date()): SavedView[] {
  return [
    {
      id: 'view-attrition-watch',
      name: 'Attrition watch by department',
      metric: 'ATTRITION',
      dimension: 'DEPARTMENT',
      months: 12,
      chartType: 'LINE',
      createdBy: HR_SIGNER_NAME,
      createdAt: subDays(today, 41).toISOString(),
    },
    {
      id: 'view-diversity-grade',
      name: 'Women by grade',
      metric: 'GENDER_DIVERSITY',
      dimension: 'GRADE',
      months: 12,
      chartType: 'BAR',
      createdBy: HR_SIGNER_NAME,
      createdAt: subDays(today, 23).toISOString(),
    },
    {
      id: 'view-ctc-location',
      name: 'Average CTC by location',
      metric: 'AVG_CTC',
      dimension: 'LOCATION',
      months: 24,
      chartType: 'AREA',
      createdBy: HR_SIGNER_NAME,
      createdAt: subDays(today, 9).toISOString(),
    },
  ];
}

export function studioOverview(views: SavedView[], today = new Date()): StudioOverview {
  const people = workforce();
  const trend = headcountTrend(TREND_MONTHS, today);
  const managers = managerSpans();
  const female = people.filter((profile) => profile.gender === 'FEMALE').length;
  return {
    headcount: people.length,
    attrition: annualisedAttrition(trend),
    leavers: trend.reduce((total, month) => total + month.leavers, 0),
    averageTenure: round1(mean(people.map((profile) => tenureAt(profile, today)))),
    femaleShare: people.length ? round1((female / people.length) * 100) : 0,
    gender: countBy(sliceDefs('GENDER'), today),
    tenure: countBy(sliceDefs('TENURE_BAND'), today),
    locations: countBy(sliceDefs('LOCATION'), today).filter((row) => row.count > 0),
    span: {
      average: round1(mean(managers.map((item) => item.directs))),
      managers: managers.slice(0, TOP_MANAGERS),
    },
    views,
  };
}

export function generateInsights(today = new Date()): InsightsResult {
  const people = workforce();
  const trend = headcountTrend(TREND_MONTHS, today);
  const company = annualisedAttrition(trend);
  const insights: Insight[] = [];

  const [worst] = departmentAttrition(trend).sort((a, b) => b.attrition - a.attrition);
  if (worst) {
    insights.push({
      id: 'attrition-hotspot',
      kind: 'RISK',
      title: `${worst.department} is losing people fastest`,
      detail: `${worst.department} attrition is ${worst.attrition}% annualised (${worst.leavers} leavers), ${round1(worst.attrition - company)} pts ${worst.attrition >= company ? 'above' : 'below'} the company's ${company}%. Exit interviews and pay benchmarking there would pay off first.`,
    });
  }

  const femaleShare = (group: readonly Profile[]) =>
    group.length
      ? round1((group.filter((p) => p.gender === 'FEMALE').length / group.length) * 100)
      : 0;
  const overall = femaleShare(people);
  const [leastDiverse] = MOCK_DEPARTMENTS.map((department) => ({
    name: department.name,
    share: femaleShare(people.filter((p) => p.employee.departmentId === department.id)),
  })).sort((a, b) => a.share - b.share);
  if (leastDiverse) {
    insights.push({
      id: 'diversity-gap',
      kind: 'OPPORTUNITY',
      title: `Gender balance lags in ${leastDiverse.name}`,
      detail: `Women are ${leastDiverse.share}% of ${leastDiverse.name} against ${overall}% company-wide. Diverse shortlists for its open roles would close the gap without slowing hiring.`,
    });
  }

  const recent = people.filter((profile) => tenureAt(profile, today) < 1).length;
  insights.push({
    id: 'new-joiners',
    kind: 'TREND',
    title: `${Math.round((recent / Math.max(people.length, 1)) * 100)}% of the workforce joined in the last year`,
    detail: `${recent} of ${people.length} people have under a year of tenure. First-year exits are the costliest, so buddy programmes and 90-day check-ins matter more than usual.`,
  });

  const managers = managerSpans();
  const wide = managers.filter((item) => item.directs > WIDE_SPAN);
  insights.push(
    wide.length
      ? {
          id: 'span-of-control',
          kind: 'OPPORTUNITY',
          title: `${wide.length} ${wide.length === 1 ? 'manager has' : 'managers have'} more than ${WIDE_SPAN} direct reports`,
          detail: `${wide.map((item) => item.manager.fullName).join(', ')} carry the widest teams. Adding team leads there would free time for coaching and reviews.`,
        }
      : {
          id: 'span-of-control',
          kind: 'TREND',
          title: 'Spans of control are healthy',
          detail: `Managers average ${round1(mean(managers.map((item) => item.directs)))} direct reports and nobody has more than ${WIDE_SPAN}.`,
        },
  );

  return { generatedAt: new Date().toISOString(), insights };
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (!sorted.length) return 0;
  return sorted.length % 2
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

function createRisks(today: Date): AttritionRisk[] {
  const random = createRandom(RISK_SEED);
  const people = workforce();
  const medians = new Map<string, number>();
  for (const designation of new Set(people.map((profile) => profile.employee.designation))) {
    medians.set(
      designation,
      median(
        people
          .filter((profile) => profile.employee.designation === designation)
          .map((profile) => profile.employee.salary ?? 0),
      ),
    );
  }

  return people
    .map((profile) => {
      const { employee, grade } = profile;
      const tenure = tenureAt(profile, today);
      const drivers: RiskDriver[] = [];
      if (tenure >= PROMOTED_AFTER_YEARS && !grade.startsWith('M')) drivers.push('NO_PROMOTION');
      if ((employee.salary ?? 0) < (medians.get(employee.designation) ?? 0) * PAY_BAND_FLOOR) {
        drivers.push('BELOW_BAND_PAY');
      }
      if (random() < 0.16) drivers.push('MANAGER_CHANGE');
      if (random() < 0.2) drivers.push('LOW_ENGAGEMENT');
      if (random() < 0.12) drivers.push('OVERTIME');
      const raw =
        RISK_BASE +
        drivers.reduce((total, driver) => total + RISK_WEIGHTS[driver], 0) +
        between(random, 0, 14) -
        (tenure < 0.5 ? 6 : 0);
      return {
        id: `risk-${employee.id}`,
        employee: toEmployeeRef(employee),
        designation: employee.designation,
        departmentId: employee.departmentId,
        department: employee.departmentName,
        tenureYears: round1(tenure),
        score: Math.min(97, Math.max(3, raw)),
        drivers,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function createScenarios(today = new Date()): SavedScenario[] {
  return [
    {
      id: 'scenario-freeze',
      name: 'Hiring freeze in H2',
      inputs: { hiresPerQuarter: 1, incrementPct: 8, attritionPct: 14, benefitsUpliftPct: 4 },
      createdBy: HR_SIGNER_NAME,
      createdAt: subDays(today, 18).toISOString(),
    },
    {
      id: 'scenario-growth',
      name: 'Series C growth plan',
      inputs: { hiresPerQuarter: 12, incrementPct: 10.5, attritionPct: 16, benefitsUpliftPct: 5 },
      createdBy: HR_SIGNER_NAME,
      createdAt: subDays(today, 6).toISOString(),
    },
  ];
}

export function forecastBaseline(scenarios: SavedScenario[], today = new Date()): ForecastBaseline {
  const people = workforce();
  const departments: DepartmentCost[] = MOCK_DEPARTMENTS.map((department) => {
    const members = people.filter((profile) => profile.employee.departmentId === department.id);
    return {
      id: department.id,
      name: department.name,
      headcount: members.length,
      monthlyCost: Math.round(
        members.reduce((total, profile) => total + (profile.employee.salary ?? 0), 0) /
          MONTHS_PER_YEAR,
      ),
    };
  });
  const currentCost = departments.reduce((total, department) => total + department.monthlyCost, 0);
  const costPerHead = people.length ? currentCost / people.length : 0;
  const recent = headcountTrend(ACTUAL_MONTHS, today);
  const yearTrend = headcountTrend(TREND_MONTHS, today);
  const joiners = yearTrend.reduce((total, month) => total + month.joiners, 0);

  const defaults: ScenarioInputs = {
    hiresPerQuarter: Math.round(joiners / (MONTHS_PER_YEAR / MONTHS_PER_QUARTER)),
    incrementPct: 9,
    attritionPct: Math.round(annualisedAttrition(yearTrend) * 2) / 2,
    benefitsUpliftPct: 4,
  };

  return {
    actuals: recent.map((month, index) => {
      const monthsBack = recent.length - 1 - index;
      return {
        month: month.month,
        headcount: month.headcount,
        monthlyCost:
          monthsBack === 0
            ? currentCost
            : Math.round(month.headcount * costPerHead * (1 - MONTHLY_PAY_GROWTH * monthsBack)),
      };
    }),
    departments,
    defaults,
    risks: createRisks(today),
    scenarios,
  };
}
