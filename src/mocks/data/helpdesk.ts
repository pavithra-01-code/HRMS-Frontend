import { addHours, subMinutes } from 'date-fns';

import {
  TICKET_PRIORITY_META,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from '@/modules/helpdesk/constants/helpdesk.constants';
import type { Ticket, TicketMessage } from '@/modules/helpdesk/types/helpdesk.types';

import { HR_SIGNER_NAME } from './documents';
import { employeeAt, toEmployeeRef } from './employees';

export const HELPDESK_AGENTS = [HR_SIGNER_NAME, 'Rohan Iyer', 'Neha Kapoor', 'Farhan Qureshi'];

const MINUTES_PER_HOUR = 60;
const FIRST_TICKET_NUMBER = 2041;

interface MessageTemplate {
  /** Index into HELPDESK_AGENTS; the requester when absent. */
  agent?: number;
  internal?: boolean;
  body: string;
  minutesAgo: number;
}

interface TicketTemplate {
  employee: number;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  agent?: number;
  hoursAgo: number;
  /** Hours after opening that it was resolved. */
  resolvedAfter?: number;
  messages: MessageTemplate[];
}

const TEMPLATES: TicketTemplate[] = [
  {
    employee: 4,
    subject: 'Salary credited short by ₹4,200 this month',
    category: 'PAYROLL',
    priority: 'URGENT',
    status: 'IN_PROGRESS',
    agent: 0,
    hoursAgo: 3,
    messages: [
      {
        body: 'Hi, my net pay this month is ₹4,200 lower than usual and the payslip shows one day of loss of pay. I was in office that day.',
        minutesAgo: 180,
      },
      {
        agent: 0,
        internal: true,
        body: 'Attendance shows a missed check-out on the 14th, which the system treated as absent. Checking with the floor manager.',
        minutesAgo: 150,
      },
      {
        agent: 0,
        body: 'Thanks for flagging this. It looks like a missed check-out was marked as a day of absence. I am confirming with your manager and will correct it in the next run as arrears.',
        minutesAgo: 140,
      },
    ],
  },
  {
    employee: 9,
    subject: 'Form 16 for last financial year is not downloadable',
    category: 'PAYROLL',
    priority: 'HIGH',
    status: 'OPEN',
    hoursAgo: 10,
    messages: [
      {
        body: 'The Form 16 link under Payslips & Tax gives an error. I need it to file my return before the bank deadline this week.',
        minutesAgo: 600,
      },
    ],
  },
  {
    employee: 12,
    subject: 'Attendance shows absent on a client visit day',
    category: 'LEAVE',
    priority: 'HIGH',
    status: 'OPEN',
    hoursAgo: 6,
    messages: [
      {
        body: 'I was at the client site all of Monday and could not punch in. My manager approved the visit on email. Can this be corrected to on duty?',
        minutesAgo: 360,
      },
    ],
  },
  {
    employee: 15,
    subject: 'Update bank account for salary',
    category: 'PAYROLL',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    agent: 0,
    hoursAgo: 5,
    messages: [
      {
        body: 'I have moved my salary account to a new bank. Please update it before this month’s payroll. Cancelled cheque attached.',
        minutesAgo: 300,
      },
      {
        agent: 0,
        body: 'Got it, thank you. We verify new accounts with a ₹1 penny drop. Please confirm once you see it in your statement.',
        minutesAgo: 240,
      },
    ],
  },
  {
    employee: 21,
    subject: 'Cannot log in to the mobile app after phone change',
    category: 'IT_ACCESS',
    priority: 'HIGH',
    status: 'OPEN',
    hoursAgo: 1,
    messages: [
      {
        body: 'I changed my phone and the app keeps asking for an OTP that goes to my old number.',
        minutesAgo: 55,
      },
    ],
  },
  {
    employee: 7,
    subject: 'Leave balance is two days short after the accrual',
    category: 'LEAVE',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    agent: 1,
    hoursAgo: 20,
    messages: [
      {
        body: 'My earned leave was 11.5 days before the monthly credit and now shows 11. It should be 13.',
        minutesAgo: 1200,
      },
      {
        agent: 1,
        body: 'Checking this now. Was there any leave approved for you yesterday that may have been deducted?',
        minutesAgo: 1080,
      },
      {
        body: 'No, my last leave was in August.',
        minutesAgo: 1000,
      },
    ],
  },
  {
    employee: 30,
    subject: 'Need an address proof letter for passport renewal',
    category: 'LETTERS',
    priority: 'MEDIUM',
    status: 'OPEN',
    hoursAgo: 5,
    messages: [
      {
        body: 'Could I get a letter on letterhead confirming my employment and current address? The passport office needs it.',
        minutesAgo: 300,
      },
    ],
  },
  {
    employee: 18,
    subject: 'How do I add my newborn to health insurance?',
    category: 'BENEFITS',
    priority: 'MEDIUM',
    status: 'WAITING',
    agent: 2,
    hoursAgo: 18,
    messages: [
      {
        body: 'We had a baby last week. What do I need to do to add her to the group health cover?',
        minutesAgo: 1080,
      },
      {
        agent: 2,
        body: 'Congratulations! Please share the birth certificate or the hospital discharge summary and we will add her within 30 days of birth at no extra premium.',
        minutesAgo: 960,
      },
    ],
  },
  {
    employee: 25,
    subject: 'Internet reimbursement missing from payslip',
    category: 'PAYROLL',
    priority: 'MEDIUM',
    status: 'OPEN',
    agent: 0,
    hoursAgo: 15,
    messages: [
      {
        body: 'I submitted my internet bill on the 2nd but the reimbursement is not on the draft payslip.',
        minutesAgo: 900,
      },
    ],
  },
  {
    employee: 33,
    subject: 'Which gyms are covered under the wellness benefit?',
    category: 'BENEFITS',
    priority: 'LOW',
    status: 'OPEN',
    agent: 2,
    hoursAgo: 4,
    messages: [
      {
        body: 'Is there a list of partner gyms near the Whitefield office?',
        minutesAgo: 240,
      },
    ],
  },
  {
    employee: 40,
    subject: 'Clarification on the work-from-home allowance',
    category: 'POLICY',
    priority: 'LOW',
    status: 'IN_PROGRESS',
    agent: 3,
    hoursAgo: 26,
    messages: [
      {
        body: 'Does the WFH allowance apply on days I work from home under the hybrid plan, or only to fully remote staff?',
        minutesAgo: 1560,
      },
      {
        agent: 3,
        internal: true,
        body: 'Policy says fully remote only. Confirming with Finance whether hybrid days are pro-rated from next quarter.',
        minutesAgo: 1400,
      },
    ],
  },
  {
    employee: 44,
    subject: 'Experience letter for previous internship',
    category: 'LETTERS',
    priority: 'LOW',
    status: 'WAITING',
    agent: 1,
    hoursAgo: 40,
    messages: [
      {
        body: 'I interned here in 2023 before joining full time. Can I get an experience letter for that period?',
        minutesAgo: 2400,
      },
      {
        agent: 1,
        body: 'Sure. Could you confirm the exact start and end dates and the team you interned with?',
        minutesAgo: 2100,
      },
    ],
  },
  {
    employee: 2,
    subject: 'Switching tax regime in the middle of the year',
    category: 'PAYROLL',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    agent: 0,
    hoursAgo: 72,
    resolvedAfter: 6,
    messages: [
      {
        body: 'Can I move from the old to the new tax regime now, or only at the start of the year?',
        minutesAgo: 4320,
      },
      {
        agent: 0,
        body: 'Salaried employees can choose the regime for TDS once a year in the declaration window, but you can still pick either regime when filing your return. I have attached the FAQ.',
        minutesAgo: 4000,
      },
    ],
  },
  {
    employee: 11,
    subject: 'Salary certificate for a home loan',
    category: 'LETTERS',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    agent: 1,
    hoursAgo: 50,
    resolvedAfter: 8,
    messages: [
      {
        body: 'My bank needs a salary certificate for the last three months.',
        minutesAgo: 3000,
      },
      {
        agent: 1,
        body: 'The signed certificate is now in your Documents. All the best with the new home!',
        minutesAgo: 2520,
      },
    ],
  },
  {
    employee: 27,
    subject: 'Is a medical certificate needed for one day of sick leave?',
    category: 'POLICY',
    priority: 'LOW',
    status: 'RESOLVED',
    agent: 3,
    hoursAgo: 110,
    resolvedAfter: 52,
    messages: [
      {
        body: 'Do I need a doctor’s note for a single day of sick leave?',
        minutesAgo: 6600,
      },
      {
        agent: 3,
        body: 'No, a certificate is only needed for three or more consecutive days.',
        minutesAgo: 3500,
      },
    ],
  },
  {
    employee: 36,
    subject: 'Locked out after a password reset',
    category: 'IT_ACCESS',
    priority: 'URGENT',
    status: 'RESOLVED',
    agent: 2,
    hoursAgo: 28,
    resolvedAfter: 2,
    messages: [
      {
        body: 'I reset my password and now my account is locked. I have a payroll cut-off today.',
        minutesAgo: 1680,
      },
      {
        agent: 2,
        body: 'Unlocked. Please sign in again; you will be asked to set up two-factor once more.',
        minutesAgo: 1590,
      },
    ],
  },
];

export function createTickets(now = new Date()): Ticket[] {
  return TEMPLATES.map((template, index) => {
    const requester = employeeAt(template.employee);
    const createdAt = subMinutes(now, template.hoursAgo * MINUTES_PER_HOUR);
    const messages: TicketMessage[] = template.messages.map((message, messageIndex) => {
      const agent = message.agent === undefined ? undefined : HELPDESK_AGENTS[message.agent];
      return {
        id: `msg-${index + 1}-${messageIndex + 1}`,
        author: agent ?? requester.fullName,
        avatarUrl: agent ? undefined : requester.avatarUrl,
        fromRequester: agent === undefined,
        internal: message.internal ?? false,
        body: message.body,
        at: subMinutes(now, message.minutesAgo).toISOString(),
      };
    });
    return {
      id: `ticket-${index + 1}`,
      number: `HR-${FIRST_TICKET_NUMBER + TEMPLATES.length - index}`,
      subject: template.subject,
      category: template.category,
      priority: template.priority,
      status: template.status,
      requester: toEmployeeRef(requester),
      requesterDetail: `${requester.designation} · ${requester.departmentName}`,
      assignee: template.agent === undefined ? undefined : HELPDESK_AGENTS[template.agent],
      createdAt: createdAt.toISOString(),
      updatedAt: messages.at(-1)?.at ?? createdAt.toISOString(),
      slaDueAt: addHours(createdAt, TICKET_PRIORITY_META[template.priority].slaHours).toISOString(),
      resolvedAt:
        template.resolvedAfter === undefined
          ? undefined
          : addHours(createdAt, template.resolvedAfter).toISOString(),
      messages,
    };
  });
}
