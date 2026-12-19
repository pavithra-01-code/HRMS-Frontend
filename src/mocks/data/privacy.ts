import { format, subDays, subMonths } from 'date-fns';

import type {
  DataCategory,
  RejectReason,
  RequesterKind,
  RequestStatus,
  RequestStep,
  RequestType,
  RetentionAction,
} from '@/modules/privacy/constants/privacy.constants';
import { REQUEST_STEPS } from '@/modules/privacy/constants/privacy.constants';
import type {
  ConsentPurpose,
  DataRequest,
  RecordBucket,
} from '@/modules/privacy/types/privacy.types';
import { dueDateFor } from '@/modules/privacy/utils/privacyRules';
import { toISODate } from '@/utils/date/parseDate';

import { HR_SIGNER_NAME } from './documents';
import { employeeAt } from './employees';
import { between, createRandom } from './random';
import { rosterEmployees } from './shifts';

export const PRIVACY_DPO = { name: 'Kavya Menon', email: 'dpo@demo.com' };

interface ExternalPerson {
  fullName: string;
  email: string;
}

const FORMER_EMPLOYEES: ExternalPerson[] = [
  { fullName: 'Sameer Kulkarni', email: 'sameer.k@gmail.com' },
  { fullName: 'Lakshmi Iyer', email: 'lakshmi.iyer@outlook.com' },
  { fullName: 'Faisal Qureshi', email: 'faisal.q@gmail.com' },
];

const CANDIDATES: ExternalPerson[] = [
  { fullName: 'Ritika Bansal', email: 'ritika.bansal@gmail.com' },
  { fullName: 'Abhishek Tiwari', email: 'abhi.tiwari@yahoo.co.in' },
  { fullName: 'Shreya Ghosh', email: 'shreya.ghosh@gmail.com' },
];

interface RequestTemplate {
  kind: RequesterKind;
  /** Index into the matching people list (roster for employees). */
  person: number;
  type: RequestType;
  status: RequestStatus;
  daysAgo: number;
  steps: number;
  channel: string;
  details: string;
  closedAfterDays?: number;
  rejectReason?: RejectReason;
  resolution?: string;
}

const REQUESTS: RequestTemplate[] = [
  {
    kind: 'EX_EMPLOYEE',
    person: 0,
    type: 'ERASURE',
    status: 'IN_PROGRESS',
    daysAgo: 33,
    steps: 2,
    channel: 'Email to DPO',
    details:
      'I left in 2023. Please delete all my personal data including photos and bank details.',
  },
  {
    kind: 'EMPLOYEE',
    person: 4,
    type: 'ACCESS',
    status: 'IN_PROGRESS',
    daysAgo: 26,
    steps: 3,
    channel: 'Self-service portal',
    details: 'Please share all personal data you hold about me and who it is shared with.',
  },
  {
    kind: 'CANDIDATE',
    person: 0,
    type: 'ERASURE',
    status: 'NEW',
    daysAgo: 24,
    steps: 0,
    channel: 'Careers site form',
    details: 'I am no longer interested. Remove my CV and interview notes.',
  },
  {
    kind: 'EMPLOYEE',
    person: 11,
    type: 'CORRECTION',
    status: 'IN_PROGRESS',
    daysAgo: 12,
    steps: 1,
    channel: 'Self-service portal',
    details: 'My date of birth is wrong in HR records and on my Form 16.',
  },
  {
    kind: 'EMPLOYEE',
    person: 17,
    type: 'WITHDRAW_CONSENT',
    status: 'NEW',
    daysAgo: 3,
    steps: 0,
    channel: 'Self-service portal',
    details: 'I withdraw consent for biometric attendance. I will use the mobile app instead.',
  },
  {
    kind: 'EX_EMPLOYEE',
    person: 1,
    type: 'PORTABILITY',
    status: 'NEW',
    daysAgo: 6,
    steps: 0,
    channel: 'Email to DPO',
    details: 'Need my payslips and appraisal letters in a machine-readable format.',
  },
  {
    kind: 'EMPLOYEE',
    person: 23,
    type: 'ACCESS',
    status: 'NEW',
    daysAgo: 1,
    steps: 0,
    channel: 'Helpdesk ticket',
    details: 'What data does the AI assistant store about my conversations?',
  },
  {
    kind: 'CANDIDATE',
    person: 1,
    type: 'ACCESS',
    status: 'IN_PROGRESS',
    daysAgo: 31,
    steps: 4,
    channel: 'Careers site form',
    details: 'Please share the interview feedback recorded about me.',
  },
  {
    kind: 'EMPLOYEE',
    person: 30,
    type: 'CORRECTION',
    status: 'COMPLETED',
    daysAgo: 40,
    steps: 5,
    channel: 'Self-service portal',
    details: 'Update my surname after marriage on all records.',
    closedAfterDays: 6,
    resolution: 'Surname updated in HR, payroll and the bank mandate; new ID card issued.',
  },
  {
    kind: 'EX_EMPLOYEE',
    person: 2,
    type: 'ERASURE',
    status: 'REJECTED',
    daysAgo: 52,
    steps: 3,
    channel: 'Email to DPO',
    details: 'Delete my salary history.',
    closedAfterDays: 18,
    rejectReason: 'STATUTORY_RETENTION',
    resolution:
      'Payroll records must be kept for 8 years under the Income-tax Act. Contact details and photos were erased.',
  },
  {
    kind: 'EMPLOYEE',
    person: 8,
    type: 'WITHDRAW_CONSENT',
    status: 'COMPLETED',
    daysAgo: 21,
    steps: 5,
    channel: 'Self-service portal',
    details: 'Remove my photo from the company directory.',
    closedAfterDays: 2,
    resolution: 'Directory photo removed; initials avatar shown instead.',
  },
  {
    kind: 'CANDIDATE',
    person: 2,
    type: 'ERASURE',
    status: 'COMPLETED',
    daysAgo: 45,
    steps: 5,
    channel: 'Careers site form',
    details: 'Please delete my application.',
    closedAfterDays: 33,
    resolution: 'Application, CV and assessment results deleted from ATS and backups.',
  },
  {
    kind: 'EMPLOYEE',
    person: 41,
    type: 'ACCESS',
    status: 'COMPLETED',
    daysAgo: 60,
    steps: 5,
    channel: 'Helpdesk ticket',
    details: 'Copy of my personal file.',
    closedAfterDays: 14,
    resolution: 'Personal data summary shared through a secure link that expired after 7 days.',
  },
  {
    kind: 'EMPLOYEE',
    person: 36,
    type: 'PORTABILITY',
    status: 'REJECTED',
    daysAgo: 15,
    steps: 1,
    channel: 'Email to DPO',
    details: 'Same as my earlier request.',
    closedAfterDays: 1,
    rejectReason: 'DUPLICATE',
    resolution: 'Duplicate of DSR-2026-0131, which is being processed.',
  },
];

const ASSIGNEES = [HR_SIGNER_NAME, PRIVACY_DPO.name];

function requester(template: RequestTemplate, index: number): DataRequest['requester'] {
  if (template.kind === 'EMPLOYEE') {
    const roster = rosterEmployees();
    const employee = roster[template.person % roster.length] ?? employeeAt(template.person);
    return {
      id: employee.id,
      code: employee.code,
      fullName: employee.fullName,
      avatarUrl: employee.avatarUrl,
      email: employee.workEmail,
      kind: template.kind,
    };
  }
  const people = template.kind === 'CANDIDATE' ? CANDIDATES : FORMER_EMPLOYEES;
  const person = people[template.person % people.length] as ExternalPerson;
  return {
    id: `ext-${index + 1}`,
    code: template.kind === 'CANDIDATE' ? `CAND-${4200 + index}` : `EX-${880 + index}`,
    fullName: person.fullName,
    email: person.email,
    kind: template.kind,
  };
}

export function createDataRequests(now = new Date()): DataRequest[] {
  const year = format(now, 'yyyy');
  return REQUESTS.map((template, index) => {
    const receivedOn = toISODate(subDays(now, template.daysAgo));
    const completedSteps: RequestStep[] = REQUEST_STEPS.slice(0, template.steps);
    return {
      id: `dsr-${index + 1}`,
      reference: `DSR-${year}-${String(142 - index).padStart(4, '0')}`,
      requester: requester(template, index),
      type: template.type,
      status: template.status,
      channel: template.channel,
      details: template.details,
      receivedOn,
      dueOn: dueDateFor(receivedOn),
      completedSteps,
      assignee: template.status === 'NEW' ? undefined : ASSIGNEES[index % ASSIGNEES.length],
      closedOn:
        template.closedAfterDays === undefined
          ? undefined
          : toISODate(subDays(now, template.daysAgo - template.closedAfterDays)),
      resolution: template.resolution,
      rejectReason: template.rejectReason,
    };
  });
}

export interface StoredRetentionPolicy {
  id: string;
  category: DataCategory;
  description: string;
  retentionMonths: number;
  action: RetentionAction;
  legalBasis: string;
  legalHold: boolean;
  holdReason?: string;
  buckets: RecordBucket[];
  updatedBy: string;
  updatedAt: string;
}

interface PolicyTemplate {
  category: DataCategory;
  description: string;
  retentionMonths: number;
  action: RetentionAction;
  legalBasis: string;
  /** Records added per month, as a range. */
  perMonth: [number, number];
  holdReason?: string;
}

const POLICIES: PolicyTemplate[] = [
  {
    category: 'EX_EMPLOYEE_RECORDS',
    description: 'Profile, contact details, job history and appraisals of people who have left.',
    retentionMonths: 84,
    action: 'ANONYMISE',
    legalBasis: 'Labour codes record-keeping and the limitation period for employment claims',
    perMonth: [2, 7],
    holdReason: 'Labour court matter 214/2026 filed by two former employees (Pune bench)',
  },
  {
    category: 'PAYROLL_RECORDS',
    description: 'Payslips, salary registers, TDS workings, PF and ESI contributions.',
    retentionMonths: 96,
    action: 'DELETE',
    legalBasis: 'Income-tax Act 1961 s.44AA; EPF Scheme and ESI record-keeping',
    perMonth: [58, 66],
  },
  {
    category: 'ATTENDANCE_LOGS',
    description: 'Biometric and mobile punches, regularisations and shift rosters.',
    retentionMonths: 36,
    action: 'DELETE',
    legalBasis: 'Shops & Establishments Acts and Code on Wages registers',
    perMonth: [1300, 1500],
  },
  {
    category: 'REJECTED_CANDIDATES',
    description: 'CVs, assessments and interview notes of candidates who were not hired.',
    retentionMonths: 6,
    action: 'DELETE',
    legalBasis: 'Consent at application; erase once the purpose is served (DPDP Act s.8(7))',
    perMonth: [60, 140],
  },
  {
    category: 'DOCUMENTS',
    description: 'ID and address proofs, offer letters and signed policies after exit.',
    retentionMonths: 60,
    action: 'DELETE',
    legalBasis: 'Contract performance; kept for statutory inspections, then erased',
    perMonth: [8, 24],
  },
  {
    category: 'AUDIT_LOGS',
    description: 'Sign-ins, changes, exports and admin actions across the HRMS.',
    retentionMonths: 96,
    action: 'ARCHIVE',
    legalBasis: 'CERT-In directions 2022 and ISO 27001 logging controls',
    perMonth: [8000, 11000],
  },
  {
    category: 'EXIT_INTERVIEWS',
    description: 'Free-text answers and ratings from exit interviews.',
    retentionMonths: 24,
    action: 'ANONYMISE',
    legalBasis: 'Legitimate use for attrition analysis; anonymised for trend reporting',
    perMonth: [2, 7],
  },
];

/** One bucket per month still inside the retention period, oldest first. */
function bucketsFor(template: PolicyTemplate, now: Date, random: () => number): RecordBucket[] {
  return Array.from({ length: template.retentionMonths + 1 }, (_, index) => ({
    month: format(subMonths(now, template.retentionMonths - index), 'yyyy-MM'),
    count: between(random, template.perMonth[0], template.perMonth[1]),
  }));
}

export function createRetentionPolicies(now = new Date()): StoredRetentionPolicy[] {
  const random = createRandom(808);
  return POLICIES.map((template, index) => ({
    id: `ret-${index + 1}`,
    category: template.category,
    description: template.description,
    retentionMonths: template.retentionMonths,
    action: template.action,
    legalBasis: template.legalBasis,
    legalHold: template.holdReason !== undefined,
    holdReason: template.holdReason,
    buckets: bucketsFor(template, now, random),
    updatedBy: PRIVACY_DPO.name,
    updatedAt: subDays(now, 40 + index * 9).toISOString(),
  }));
}

export function createConsents(): ConsentPurpose[] {
  const total = rosterEmployees().length;
  const share = (rate: number) => Math.round(total * rate);
  return [
    {
      id: 'consent-bgv',
      purpose: 'Background verification',
      description: 'Education, employment and address checks by our verification partner.',
      granted: share(1),
      total,
      optional: false,
    },
    {
      id: 'consent-biometric',
      purpose: 'Biometric attendance',
      description: 'Fingerprint templates on office devices; the mobile app is the alternative.',
      granted: share(0.84),
      total,
      optional: true,
    },
    {
      id: 'consent-health',
      purpose: 'Health data for insurance',
      description: 'Pre-existing conditions shared with the insurer for family floater cover.',
      granted: share(0.71),
      total,
      optional: true,
    },
    {
      id: 'consent-directory',
      purpose: 'Photo and birthday in the directory',
      description: 'Shown to colleagues on profiles and celebration feeds.',
      granted: share(0.9),
      total,
      optional: true,
    },
    {
      id: 'consent-ai',
      purpose: 'AI assistant personalisation',
      description: 'Use profile and leave data to personalise answers from Ask AI.',
      granted: share(0.62),
      total,
      optional: true,
    },
    {
      id: 'consent-alumni',
      purpose: 'Alumni network updates',
      description: 'Newsletters and rehire opportunities after leaving.',
      granted: share(0.48),
      total,
      optional: true,
    },
  ];
}
