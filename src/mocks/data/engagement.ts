import { addDays, format, getQuarter, subDays, subQuarters } from 'date-fns';

import { SURVEY_TYPE_META } from '@/modules/engagement/constants/engagement.constants';
import type {
  DepartmentEngagement,
  EngagementDriver,
  EnpsQuarter,
  Survey,
  SurveyComment,
} from '@/modules/engagement/types/engagement.types';
import { toISODate } from '@/utils/date/parseDate';

import { MOCK_DEPARTMENTS } from './employees';
import { between, createRandom } from './random';
import { rosterEmployees } from './shifts';

const TREND_QUARTERS = 6;
/** Oldest first; the last one matches the latest eNPS breakdown. */
const QUARTER_SCORES = [18, 22, 19, 27, 31, 34];
const QUARTER_RESPONSE_RATES = [64, 70, 66, 74, 76, 78];

export const LATEST_ENPS = { promoters: 24, passives: 15, detractors: 8 };

const quarterLabel = (date: Date) => `Q${getQuarter(date)} ${format(date, 'yyyy')}`;

export function enpsTrend(today = new Date()): EnpsQuarter[] {
  const lastClosed = subQuarters(today, 1);
  return Array.from({ length: TREND_QUARTERS }, (_, index) => ({
    label: quarterLabel(subQuarters(lastClosed, TREND_QUARTERS - 1 - index)),
    score: QUARTER_SCORES[index] ?? 0,
    responseRate: QUARTER_RESPONSE_RATES[index] ?? 0,
  }));
}

export const MOCK_DRIVERS: EngagementDriver[] = [
  { key: 'manager', label: 'Manager support', favourable: 81, change: 2 },
  { key: 'team', label: 'Team collaboration', favourable: 84, change: 1 },
  { key: 'recognition', label: 'Recognition', favourable: 72, change: 4 },
  { key: 'direction', label: 'Company direction', favourable: 69, change: 6 },
  { key: 'tools', label: 'Tools and resources', favourable: 66, change: 0 },
  { key: 'wellbeing', label: 'Workload and wellbeing', favourable: 61, change: 5 },
  { key: 'growth', label: 'Growth and development', favourable: 58, change: -3 },
  { key: 'pay', label: 'Pay and benefits', favourable: 49, change: -1 },
];

export function departmentEngagement(today = new Date()): DepartmentEngagement[] {
  const random = createRandom(Number(format(today, 'yyyyMM')) + 31);
  return MOCK_DEPARTMENTS.map((department) => ({
    departmentId: department.id,
    departmentName: department.name,
    enps: between(random, -6, 58),
    responseRate: between(random, 62, 96),
  }));
}

export function createSurveys(today = new Date()): Survey[] {
  const everyone = rosterEmployees().length;
  const joiners = rosterEmployees().filter((employee) => employee.status === 'PROBATION').length;
  const lastQuarter = quarterLabel(subQuarters(today, 1));
  const twoQuartersAgo = quarterLabel(subQuarters(today, 2));
  const survey = (
    item: Omit<Survey, 'questions' | 'anonymous'> & { anonymous?: boolean },
  ): Survey => ({
    anonymous: true,
    questions: SURVEY_TYPE_META[item.type].questions,
    ...item,
  });
  return [
    survey({
      id: 'survey-wellbeing',
      title: 'Workload and wellbeing pulse',
      type: 'PULSE',
      status: 'LIVE',
      audience: 'Everyone',
      invited: everyone,
      responded: Math.round(everyone * 0.52),
      opensOn: toISODate(subDays(today, 5)),
      closesOn: toISODate(addDays(today, 9)),
    }),
    survey({
      id: 'survey-joiner',
      title: 'New joiner 30-day check-in',
      type: 'PULSE',
      status: 'LIVE',
      audience: 'On probation',
      anonymous: false,
      invited: joiners,
      responded: Math.floor(joiners / 2),
      opensOn: toISODate(subDays(today, 3)),
      closesOn: toISODate(addDays(today, 11)),
    }),
    survey({
      id: 'survey-annual',
      title: `Annual engagement survey ${format(today, 'yyyy')}`,
      type: 'ENGAGEMENT',
      status: 'SCHEDULED',
      audience: 'Everyone',
      invited: everyone,
      responded: 0,
      opensOn: toISODate(addDays(today, 20)),
      closesOn: toISODate(addDays(today, 41)),
    }),
    survey({
      id: 'survey-enps-latest',
      title: `${lastQuarter} eNPS`,
      type: 'ENPS',
      status: 'CLOSED',
      audience: 'Everyone',
      invited: 60,
      responded: LATEST_ENPS.promoters + LATEST_ENPS.passives + LATEST_ENPS.detractors,
      opensOn: toISODate(subDays(today, 24)),
      closesOn: toISODate(subDays(today, 10)),
    }),
    survey({
      id: 'survey-hybrid',
      title: 'Hybrid work pulse',
      type: 'PULSE',
      status: 'CLOSED',
      audience: 'Engineering',
      invited: 22,
      responded: 19,
      opensOn: toISODate(subDays(today, 70)),
      closesOn: toISODate(subDays(today, 56)),
    }),
    survey({
      id: 'survey-enps-previous',
      title: `${twoQuartersAgo} eNPS`,
      type: 'ENPS',
      status: 'CLOSED',
      audience: 'Everyone',
      invited: 58,
      responded: 44,
      opensOn: toISODate(subDays(today, 115)),
      closesOn: toISODate(subDays(today, 101)),
    }),
  ];
}

const COMMENTS: Omit<SurveyComment, 'id' | 'submittedOn' | 'survey'>[] = [
  {
    topic: 'Manager support',
    sentiment: 'POSITIVE',
    text: 'My manager makes time for proper one-on-ones every week and actually follows up on what we discuss.',
    departmentName: 'Engineering',
  },
  {
    topic: 'Growth and development',
    sentiment: 'NEGATIVE',
    text: 'It is not clear what it takes to get to the next level. A written career framework would help a lot.',
    departmentName: 'Product',
  },
  {
    topic: 'Workload and wellbeing',
    sentiment: 'NEGATIVE',
    text: 'Quarter end is intense every time. More notice on targets would let us plan leave around it.',
    departmentName: 'Sales',
  },
  {
    topic: 'Recognition',
    sentiment: 'POSITIVE',
    text: 'The kudos channel and the monthly shout-outs make wins feel visible across teams.',
    departmentName: 'Marketing',
  },
  {
    topic: 'Pay and benefits',
    sentiment: 'NEGATIVE',
    text: 'The health cover is good, but parents are not included. Optional top-up cover would be valued.',
    departmentName: 'Finance',
  },
  {
    topic: 'Tools and resources',
    sentiment: 'NEUTRAL',
    text: 'Laptops are fine; the VPN is slow from home in the evenings.',
    departmentName: 'Engineering',
  },
  {
    topic: 'Company direction',
    sentiment: 'POSITIVE',
    text: 'The all-hands now explain the why behind decisions. I understand our priorities much better.',
    departmentName: 'People Operations',
  },
  {
    topic: 'Team collaboration',
    sentiment: 'NEUTRAL',
    text: 'Cross-team work is good once it starts, but getting time on other teams’ roadmaps takes a while.',
    departmentName: 'Product',
  },
];

export function createComments(today = new Date()): SurveyComment[] {
  const survey = `${quarterLabel(subQuarters(today, 1))} eNPS`;
  return COMMENTS.map((comment, index) => ({
    ...comment,
    id: `comment-${index + 1}`,
    survey: index < 3 ? 'Workload and wellbeing pulse' : survey,
    submittedOn: toISODate(subDays(today, index < 3 ? index + 1 : 10 + index)),
  }));
}
