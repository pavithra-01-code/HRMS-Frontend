import { setHours, setMinutes, startOfDay, subDays } from 'date-fns';

import type {
  AnnouncementCategory,
  PolicyCategory,
} from '@/modules/communications/constants/communications.constants';
import type {
  Announcement,
  Policy,
  PolicyVersion,
} from '@/modules/communications/types/communications.types';
import { toISODate } from '@/utils/date/parseDate';

import { HR_SIGNER_NAME } from './documents';
import { MOCK_DEPARTMENTS } from './employees';
import { rosterEmployees } from './shifts';

const EVERYONE = 'Everyone';
const PUBLISH_HOUR = 9;
const PUBLISH_MINUTE = 30;

/** Head count for an audience label: a department name, or everyone. */
export function audienceSize(audience: string): number {
  const department = MOCK_DEPARTMENTS.find((item) => item.name === audience);
  return rosterEmployees().filter(
    (employee) => !department || employee.departmentId === department.id,
  ).length;
}

export const publishTime = (day: Date) =>
  setMinutes(setHours(startOfDay(day), PUBLISH_HOUR), PUBLISH_MINUTE).toISOString();

interface AnnouncementTemplate {
  title: string;
  body: string;
  category: AnnouncementCategory;
  audience?: string;
  author?: string;
  /** Negative for scheduled ones. */
  daysAgo: number;
  /** Share of the audience who opened it. */
  read: number;
  pinned?: boolean;
}

const ANNOUNCEMENTS: AnnouncementTemplate[] = [
  {
    title: 'Diwali holidays and office closure',
    body: 'Offices will be closed on 20 and 21 October for Diwali. Support rotas for Sales and Engineering are published on the shift planner. Wishing you and your families a bright and joyful festival!',
    category: 'CELEBRATION',
    daysAgo: 2,
    read: 0.81,
    pinned: true,
  },
  {
    title: 'Updated Code of Conduct: please acknowledge by 31 October',
    body: 'We have refreshed the Code of Conduct with clearer guidance on conflicts of interest, gifts and social media. Every employee must read and acknowledge it in the Policies section before 31 October.',
    category: 'POLICY_UPDATE',
    daysAgo: 6,
    read: 0.74,
    pinned: true,
  },
  {
    title: 'Open enrolment for health insurance top-ups',
    body: 'You can now add parents or increase your sum insured for the coming policy year. Enrolment closes on 25 October; premiums are deducted over twelve months.',
    category: 'WELLNESS',
    daysAgo: 4,
    read: 0.58,
  },
  {
    title: 'Mandatory password change and new single sign-on',
    body: 'From Monday all internal tools move to single sign-on. You will be asked to reset your password and enrol a second factor on first login. The IT desk is extending hours this week to help.',
    category: 'IT',
    daysAgo: 9,
    read: 0.92,
  },
  {
    title: 'Q3 town hall: results, wins and what is next',
    body: 'Join the leadership team on Friday at 4 pm in the Bengaluru cafeteria or online. We will cover Q3 results, celebrate the year’s product launches and take your questions live.',
    category: 'EVENT',
    author: 'Office of the CEO',
    daysAgo: 12,
    read: 0.88,
  },
  {
    title: 'Welcome to our new Pune office',
    body: 'Our Pune office in Baner opens its doors this month with space for 120 people. Facilities, parking and canteen details are on the intranet.',
    category: 'COMPANY',
    author: 'Office of the CEO',
    daysAgo: 18,
    read: 0.66,
  },
  {
    title: 'Sales kick-off agenda and travel',
    body: 'The half-year sales kick-off is in Goa on 14–15 November. Travel desk bookings close on 24 October; please share your preferred flights by then.',
    category: 'EVENT',
    audience: 'Sales',
    author: 'Rohan Iyer',
    daysAgo: 5,
    read: 0.95,
  },
  {
    title: 'Engineering on-call allowance revised',
    body: 'The weekend on-call allowance increases to ₹2,500 per day from this month. Claims are approved by your engineering manager and paid with the next payroll.',
    category: 'POLICY_UPDATE',
    audience: 'Engineering',
    daysAgo: 22,
    read: 0.79,
  },
  {
    title: 'Mental health week: free sessions with counsellors',
    body: 'Book a free, confidential 1:1 session with our wellness partner any day next week. Sessions are 45 minutes and can be online or in person.',
    category: 'WELLNESS',
    daysAgo: -3,
    read: 0,
  },
  {
    title: 'Annual performance review cycle opens',
    body: 'Goal setting for the annual cycle opens on Monday. Managers will receive a checklist and timelines; self reviews follow in November.',
    category: 'COMPANY',
    daysAgo: -6,
    read: 0,
  },
];

export function createAnnouncements(now = new Date()): Announcement[] {
  return ANNOUNCEMENTS.map((template, index) => {
    const audience = template.audience ?? EVERYONE;
    const size = audienceSize(audience);
    const scheduled = template.daysAgo < 0;
    return {
      id: `announcement-${index + 1}`,
      title: template.title,
      body: template.body,
      category: template.category,
      status: scheduled ? 'SCHEDULED' : 'PUBLISHED',
      audience,
      audienceSize: size,
      readCount: Math.round(size * template.read),
      author: template.author ?? HR_SIGNER_NAME,
      publishAt: publishTime(subDays(now, template.daysAgo)),
      pinned: template.pinned ?? false,
    };
  });
}

interface PolicyTemplate {
  title: string;
  category: PolicyCategory;
  owner: string;
  summary: string;
  requiresAck: boolean;
  /** Share acknowledged on the current version. */
  acknowledged: number;
  /** Current first: version, days since it took effect, what changed. */
  history: Array<[string, number, string]>;
}

const POLICIES: PolicyTemplate[] = [
  {
    title: 'Code of Conduct',
    category: 'CONDUCT',
    owner: 'People Operations',
    summary: 'How we work with each other, customers and partners.',
    requiresAck: true,
    acknowledged: 0.71,
    history: [
      ['4.0', 6, 'Clearer guidance on conflicts of interest, gifts and social media.'],
      ['3.2', 380, 'Added the speak-up channel and anti-retaliation commitment.'],
      ['3.1', 760, 'Annual review; no material changes.'],
    ],
  },
  {
    title: 'Prevention of Sexual Harassment (POSH)',
    category: 'COMPLIANCE',
    owner: 'Internal Committee',
    summary: 'Our zero-tolerance policy and how complaints are handled under the POSH Act.',
    requiresAck: true,
    acknowledged: 0.97,
    history: [
      ['2.1', 210, 'Updated Internal Committee members and external member details.'],
      ['2.0', 600, 'Rewritten to cover remote and hybrid work.'],
    ],
  },
  {
    title: 'Information Security Policy',
    category: 'SECURITY',
    owner: 'IT & Security',
    summary: 'Acceptable use, passwords, device security and reporting incidents.',
    requiresAck: true,
    acknowledged: 0.86,
    history: [
      ['5.2', 9, 'Single sign-on and mandatory two-factor authentication.'],
      ['5.1', 300, 'Added rules for generative AI tools and customer data.'],
      ['5.0', 700, 'Aligned to ISO 27001 controls.'],
    ],
  },
  {
    title: 'Data Privacy & Protection',
    category: 'COMPLIANCE',
    owner: 'Legal',
    summary: 'Handling personal data in line with the Digital Personal Data Protection Act.',
    requiresAck: true,
    acknowledged: 0.93,
    history: [
      ['1.1', 120, 'Consent and breach notification steps under the DPDP rules.'],
      ['1.0', 420, 'First version.'],
    ],
  },
  {
    title: 'Leave Policy',
    category: 'LEAVE',
    owner: 'People Operations',
    summary: 'Earned, sick, casual, parental and bereavement leave, and how to apply.',
    requiresAck: false,
    acknowledged: 0,
    history: [
      ['3.3', 280, 'Bereavement leave increased to five days.'],
      ['3.2', 640, 'Carry-forward cap on earned leave raised to 45 days.'],
    ],
  },
  {
    title: 'Remote & Hybrid Work',
    category: 'WORKPLACE',
    owner: 'People Operations',
    summary: 'Office days, working from home, equipment and the WFH allowance.',
    requiresAck: true,
    acknowledged: 1,
    history: [
      ['2.0', 150, 'Three office days a week for hybrid teams.'],
      ['1.2', 500, 'Home office equipment allowance.'],
    ],
  },
  {
    title: 'Travel & Expense',
    category: 'BENEFITS',
    owner: 'Finance',
    summary: 'Booking travel, per diems, and claiming business expenses.',
    requiresAck: false,
    acknowledged: 0,
    history: [
      ['2.4', 60, 'Per diem rates revised for metro cities.'],
      ['2.3', 400, 'Claims now submitted in the HRMS within 30 days.'],
    ],
  },
  {
    title: 'Anti-Bribery & Anti-Corruption',
    category: 'CONDUCT',
    owner: 'Legal',
    summary: 'No bribes, facilitation payments or improper gifts, ever.',
    requiresAck: true,
    acknowledged: 0.96,
    history: [['1.3', 330, 'Gift threshold set at ₹5,000 with mandatory register.']],
  },
  {
    title: 'Whistleblower Policy',
    category: 'COMPLIANCE',
    owner: 'Audit Committee',
    summary: 'How to raise concerns confidentially and how you are protected.',
    requiresAck: true,
    acknowledged: 0.89,
    history: [
      ['1.2', 45, 'Added an anonymous hotline run by an independent provider.'],
      ['1.1', 450, 'Annual review; no material changes.'],
    ],
  },
  {
    title: 'Employee Benefits Handbook',
    category: 'BENEFITS',
    owner: 'People Operations',
    summary: 'Insurance, wellness, learning budget and other perks.',
    requiresAck: false,
    acknowledged: 0,
    history: [['2.0', 100, 'Wellness benefit and learning budget added.']],
  },
];

export function createPolicies(now = new Date()): Policy[] {
  const assigned = rosterEmployees().length;
  return POLICIES.map((template, index) => {
    const history: PolicyVersion[] = template.history.map(([version, daysAgo, summary]) => ({
      version,
      effectiveFrom: toISODate(subDays(now, daysAgo)),
      summary,
    }));
    const current = history[0] as PolicyVersion;
    return {
      id: `policy-${index + 1}`,
      title: template.title,
      category: template.category,
      owner: template.owner,
      summary: template.summary,
      version: current.version,
      effectiveFrom: current.effectiveFrom,
      requiresAck: template.requiresAck,
      assigned: template.requiresAck ? assigned : 0,
      acknowledged: template.requiresAck ? Math.round(assigned * template.acknowledged) : 0,
      history,
    };
  });
}
