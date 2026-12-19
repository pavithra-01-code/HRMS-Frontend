import { addDays, setHours, setMinutes, startOfDay, subDays } from 'date-fns';

import {
  OFFER_VALIDITY_DAYS,
  PIPELINE_STAGE_META,
  PIPELINE_STAGES,
  type CandidateSource,
  type OfferStatus,
  type PipelineStage,
} from '@/modules/recruitment/constants/recruitment.constants';
import type {
  Candidate,
  CandidateEvent,
  Job,
  Offer,
} from '@/modules/recruitment/types/recruitment.types';
import { toISODate } from '@/utils/date/parseDate';

import { MOCK_DEPARTMENTS, mockEmployees, toEmployeeRef } from './employees';
import { HR_SIGNER_NAME } from './documents';
import { between, createRandom, pick } from './random';

const AVATAR_BASE = `${import.meta.env.BASE_URL}mock/avatars`;
const AVATAR_COUNT = 10;
const LAKH = 100_000;

interface JobTemplate {
  title: string;
  departmentId: string;
  location: string;
  openings: number;
  experience: [number, number];
  grade: string;
  skills: string[];
  currentTitles: string[];
  postedDaysAgo: number;
  onHold?: boolean;
}

const JOB_TEMPLATES: JobTemplate[] = [
  {
    title: 'Senior Frontend Engineer',
    departmentId: 'dep-eng',
    location: 'Bengaluru',
    openings: 2,
    experience: [5, 8],
    grade: 'L3',
    skills: ['React', 'TypeScript', 'Design systems', 'Testing', 'Web performance', 'GraphQL'],
    currentTitles: ['Frontend Engineer', 'Senior UI Engineer', 'Software Engineer II'],
    postedDaysAgo: 24,
  },
  {
    title: 'Backend Engineer (Java)',
    departmentId: 'dep-eng',
    location: 'Hyderabad',
    openings: 3,
    experience: [3, 6],
    grade: 'L2',
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'Kafka', 'AWS', 'Microservices'],
    currentTitles: ['Software Engineer', 'Backend Developer', 'Java Developer'],
    postedDaysAgo: 36,
  },
  {
    title: 'Product Designer',
    departmentId: 'dep-prd',
    location: 'Bengaluru',
    openings: 1,
    experience: [3, 5],
    grade: 'L2',
    skills: ['Figma', 'Prototyping', 'User research', 'Interaction design', 'Design systems'],
    currentTitles: ['UI/UX Designer', 'Product Designer', 'Visual Designer'],
    postedDaysAgo: 15,
  },
  {
    title: 'Enterprise Account Executive',
    departmentId: 'dep-sal',
    location: 'Mumbai',
    openings: 2,
    experience: [6, 10],
    grade: 'L3',
    skills: ['SaaS sales', 'Negotiation', 'Salesforce', 'Pipeline management', 'Key accounts'],
    currentTitles: ['Account Manager', 'Senior Sales Executive', 'Enterprise Sales Manager'],
    postedDaysAgo: 41,
  },
  {
    title: 'Performance Marketing Manager',
    departmentId: 'dep-mkt',
    location: 'Mumbai',
    openings: 1,
    experience: [4, 7],
    grade: 'M1',
    skills: ['Google Ads', 'Meta Ads', 'GA4', 'Attribution', 'SEO', 'Budget planning'],
    currentTitles: ['Digital Marketing Lead', 'Growth Marketer', 'Paid Media Manager'],
    postedDaysAgo: 9,
  },
  {
    title: 'Financial Analyst',
    departmentId: 'dep-fin',
    location: 'Pune',
    openings: 1,
    experience: [2, 4],
    grade: 'L2',
    skills: ['FP&A', 'Excel modelling', 'Forecasting', 'SQL', 'Power BI'],
    currentTitles: ['Financial Analyst', 'Business Analyst', 'FP&A Associate'],
    postedDaysAgo: 28,
    onHold: true,
  },
  {
    title: 'HR Business Partner',
    departmentId: 'dep-ppl',
    location: 'Bengaluru',
    openings: 1,
    experience: [5, 8],
    grade: 'M1',
    skills: ['Employee relations', 'Talent reviews', 'Labour law', 'HR analytics', 'Coaching'],
    currentTitles: ['HR Manager', 'HR Business Partner', 'Senior HR Generalist'],
    postedDaysAgo: 12,
  },
];

const FEMALE_NAMES = [
  'Nisha',
  'Shruti',
  'Aishwarya',
  'Lakshmi',
  'Swati',
  'Bhavna',
  'Pallavi',
  'Simran',
  'Farah',
  'Zoya',
  'Gauri',
  'Mitali',
];
const MALE_NAMES = [
  'Rohit',
  'Akash',
  'Pranav',
  'Yash',
  'Abhishek',
  'Kunal',
  'Imran',
  'Gaurav',
  'Tushar',
  'Dev',
  'Ankit',
  'Sameer',
];
const LAST_NAMES = [
  'Agarwal',
  'Bhatt',
  'Chatterjee',
  'Desai',
  'Fernandes',
  'Ghosh',
  'Iyengar',
  'Jain',
  'Kapadia',
  'Mishra',
  'Naidu',
  'Saxena',
  'Sethi',
  'Tiwari',
  'Banerjee',
  'Hegde',
];
const COMPANIES = [
  'Infosys',
  'TCS',
  'Flipkart',
  'Swiggy',
  'Razorpay',
  'Freshworks',
  'Zoho',
  'Wipro',
  'Accenture',
  'PhonePe',
  'Myntra',
  'Deloitte',
  'Zomato',
  'CRED',
];
const SOURCES: CandidateSource[] = [
  'LINKEDIN',
  'LINKEDIN',
  'REFERRAL',
  'CAREERS',
  'CAREERS',
  'JOB_BOARD',
  'AGENCY',
];
const CANDIDATE_LOCATIONS = ['Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Chennai', 'Delhi NCR'];
const NOTICE_PERIODS = [15, 30, 30, 60, 60, 90];
const INTERVIEW_ROUNDS = [
  'Technical round 1',
  'Technical round 2',
  'Hiring manager',
  'Culture fit',
];

/** How many candidates sit in each stage, so the board has a realistic funnel shape. */
const STAGE_COUNTS: Record<PipelineStage, number> = {
  APPLIED: 14,
  SCREENING: 10,
  INTERVIEW: 9,
  OFFER: 5,
  HIRED: 4,
};

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

function hiringManagerFor(departmentId: string) {
  const team = mockEmployees().filter((employee) => employee.departmentId === departmentId);
  const lead = team.find((employee) => /Manager|Lead/.test(employee.designation)) ?? team[0];
  return lead ?? (mockEmployees()[0] as NonNullable<typeof lead>);
}

export function createJobs(today = new Date()): Job[] {
  return JOB_TEMPLATES.map((template, index) => {
    const department = MOCK_DEPARTMENTS.find((d) => d.id === template.departmentId);
    return {
      id: `job-${index + 1}`,
      code: `REQ-${String(index + 101)}`,
      title: template.title,
      departmentId: template.departmentId,
      departmentName: department?.name ?? '',
      location: template.location,
      openings: template.openings,
      experience: `${template.experience[0]}–${template.experience[1]} yrs`,
      hiringManager: toEmployeeRef(hiringManagerFor(template.departmentId)),
      postedOn: toISODate(subDays(today, template.postedDaysAgo)),
      status: template.onHold ? 'ON_HOLD' : 'OPEN',
    };
  });
}

export function jobTemplateOf(job: Job): JobTemplate {
  return (
    JOB_TEMPLATES.find((template) => template.title === job.title) ??
    (JOB_TEMPLATES[0] as JobTemplate)
  );
}

/** Interview panel drawn from the hiring team. */
export function panelFor(job: Job, seed: number): string[] {
  const team = mockEmployees().filter((employee) => employee.departmentId === job.departmentId);
  const first = team[seed % team.length];
  const second = team[(seed + 3) % team.length];
  return [job.hiringManager.fullName, first?.fullName, second?.fullName]
    .filter((name, index, all): name is string => !!name && all.indexOf(name) === index)
    .slice(0, 2);
}

export function scheduleInterview(job: Job, from: Date, seed: number, round: string) {
  const day = addDays(from, (seed % 5) + 1);
  return {
    at: setMinutes(setHours(day, 10 + (seed % 7)), seed % 2 === 0 ? 0 : 30).toISOString(),
    round,
    panel: panelFor(job, seed),
  };
}

export function createCandidates(jobs: Job[], today = new Date()): Candidate[] {
  const random = createRandom(2026);
  const openJobs = jobs.filter((job) => job.status === 'OPEN');
  const stages = PIPELINE_STAGES.flatMap((stage) =>
    Array.from({ length: STAGE_COUNTS[stage] }, () => stage),
  );

  return stages.map((stage, index) => {
    const female = index % 2 === 0;
    const firstName = pick(random, female ? FEMALE_NAMES : MALE_NAMES);
    const lastName = pick(random, LAST_NAMES);
    const job = index % 9 === 4 ? (jobs[5] as Job) : (openJobs[index % openJobs.length] as Job);
    const template = jobTemplateOf(job);
    const experienceYears = between(random, template.experience[0], template.experience[1] + 1);
    const stageIndex = PIPELINE_STAGES.indexOf(stage);

    const appliedOn = subDays(today, between(random, stageIndex * 5 + 1, stageIndex * 7 + 9));
    const events: CandidateEvent[] = [
      { at: appliedOn.toISOString(), label: 'Applied for the role' },
    ];
    let changedAt = appliedOn;
    for (let step = 1; step <= stageIndex; step += 1) {
      changedAt = addDays(changedAt, between(random, 2, 5));
      if (changedAt > today) changedAt = subDays(today, stageIndex - step);
      const target = PIPELINE_STAGES[step] as PipelineStage;
      events.push({
        at: changedAt.toISOString(),
        label: `Moved to ${PIPELINE_STAGE_META[target].label} by ${HR_SIGNER_NAME}`,
      });
    }

    const skills = [...template.skills].sort(() => random() - 0.5).slice(0, between(random, 3, 5));

    return {
      id: `cand-${index + 1}`,
      fullName: `${firstName} ${lastName}`,
      avatarUrl: `${AVATAR_BASE}/${female ? 'f' : 'm'}${String((index % AVATAR_COUNT) + 1).padStart(2, '0')}.webp`,
      email: `${firstName}.${lastName}${index}@gmail.com`.toLowerCase(),
      phone: `+91 9${String(Math.floor(random() * 1e9)).padStart(9, '0')}`,
      jobId: job.id,
      stage,
      source: pick(random, SOURCES),
      rating:
        stage === 'APPLIED' ? (random() > 0.6 ? between(random, 3, 5) : 0) : between(random, 3, 5),
      experienceYears,
      currentCompany: pick(random, COMPANIES),
      currentTitle: pick(random, template.currentTitles),
      location: random() > 0.4 ? job.location : pick(random, CANDIDATE_LOCATIONS),
      expectedCtc: roundTo((4 + experienceYears * 2.4) * LAKH * (0.9 + random() * 0.35), 50_000),
      noticeDays: pick(random, NOTICE_PERIODS),
      skills,
      appliedOn: appliedOn.toISOString(),
      stageChangedAt: changedAt.toISOString(),
      nextInterview:
        stage === 'INTERVIEW' || (stage === 'SCREENING' && index % 3 === 0)
          ? scheduleInterview(
              job,
              subDays(today, 1),
              index,
              stage === 'SCREENING' ? 'HR screening call' : pick(random, INTERVIEW_ROUNDS),
            )
          : undefined,
      events,
    };
  });
}

const OFFER_STATUS_BY_SLOT: OfferStatus[] = [
  'PENDING_APPROVAL',
  'SENT',
  'SENT',
  'PENDING_APPROVAL',
  'SENT',
];

const OPEN_OFFER_AGE_DAYS = 4;
/** Days from today each hired candidate starts; onboarding shows them on the same dates. */
const HIRED_JOIN_OFFSETS = [0, 4, 9, 16];

export function hiredJoiningDate(
  candidates: readonly Candidate[],
  candidate: Candidate,
  today = new Date(),
): Date {
  const hired = candidates.filter((item) => item.stage === 'HIRED');
  const slot = hired.findIndex((item) => item.id === candidate.id);
  return startOfDay(addDays(today, HIRED_JOIN_OFFSETS[slot] ?? candidate.noticeDays));
}

interface PastOffer {
  name: string;
  avatar: string;
  jobIndex: number;
  status: OfferStatus;
  daysAgo: number;
}

const PAST_OFFERS: PastOffer[] = [
  { name: 'Ritika Bansal', avatar: 'f04', jobIndex: 0, status: 'DECLINED', daysAgo: 18 },
  { name: 'Mohit Arora', avatar: 'm06', jobIndex: 1, status: 'WITHDRAWN', daysAgo: 25 },
  { name: 'Sana Qureshi', avatar: 'f07', jobIndex: 3, status: 'EXPIRED', daysAgo: 31 },
  { name: 'Vivek Rathore', avatar: 'm02', jobIndex: 1, status: 'ACCEPTED', daysAgo: 44 },
];

export function createOffer(
  candidate: Pick<Candidate, 'id' | 'fullName' | 'avatarUrl' | 'email'>,
  job: Job,
  values: { grade: string; ctc: number; variablePct: number; joiningDate: string },
  status: OfferStatus,
  createdAt: Date,
  sequence: number,
): Offer {
  const sent = status !== 'PENDING_APPROVAL';
  const sentAt = addDays(createdAt, 1);
  return {
    id: `offer-${sequence}`,
    code: `OFR-${createdAt.getFullYear()}-${String(sequence).padStart(3, '0')}`,
    candidate: {
      id: candidate.id,
      fullName: candidate.fullName,
      avatarUrl: candidate.avatarUrl,
      email: candidate.email,
    },
    jobTitle: job.title,
    departmentName: job.departmentName,
    location: job.location,
    reportingTo: job.hiringManager.fullName,
    ...values,
    status,
    createdBy: HR_SIGNER_NAME,
    createdAt: createdAt.toISOString(),
    sentAt: sent ? sentAt.toISOString() : undefined,
    expiresOn: sent ? toISODate(addDays(sentAt, OFFER_VALIDITY_DAYS)) : undefined,
    respondedAt: ['ACCEPTED', 'DECLINED'].includes(status)
      ? addDays(sentAt, 2).toISOString()
      : undefined,
  };
}

export function createOffers(jobs: Job[], candidates: Candidate[], today = new Date()): Offer[] {
  const jobById = new Map(jobs.map((job) => [job.id, job]));
  let sequence = 40;
  const live = candidates
    .filter((candidate) => candidate.stage === 'OFFER' || candidate.stage === 'HIRED')
    .map((candidate, index) => {
      const job = jobById.get(candidate.jobId) ?? (jobs[0] as Job);
      const hired = candidate.stage === 'HIRED';
      const status = hired ? 'ACCEPTED' : (OFFER_STATUS_BY_SLOT[index] ?? 'SENT');
      const joiningDate = hired
        ? hiredJoiningDate(candidates, candidate, today)
        : addDays(today, candidate.noticeDays + 5);
      // Open offers were raised in the last few days, so none has run past its validity.
      const createdAt = hired
        ? subDays(new Date(candidate.stageChangedAt), OFFER_VALIDITY_DAYS)
        : subDays(today, 1 + (index % OPEN_OFFER_AGE_DAYS));
      sequence += 1;
      return createOffer(
        candidate,
        job,
        {
          grade: jobTemplateOf(job).grade,
          ctc: candidate.expectedCtc ?? 12 * LAKH,
          variablePct: index % 3 === 0 ? 0 : 10,
          joiningDate: toISODate(joiningDate),
        },
        status,
        createdAt,
        sequence,
      );
    });

  const past = PAST_OFFERS.map((item, index) => {
    const job = jobs[item.jobIndex] as Job;
    const createdAt = subDays(today, item.daysAgo);
    return createOffer(
      {
        id: `cand-past-${index + 1}`,
        fullName: item.name,
        avatarUrl: `${AVATAR_BASE}/${item.avatar}.webp`,
        email: `${item.name.replace(' ', '.').toLowerCase()}@gmail.com`,
      },
      job,
      {
        grade: jobTemplateOf(job).grade,
        ctc: roundTo((14 + index * 3.5) * LAKH, 50_000),
        variablePct: 10,
        joiningDate: toISODate(addDays(createdAt, 30)),
      },
      item.status,
      createdAt,
      30 + index,
    );
  });

  return [...live, ...past].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
