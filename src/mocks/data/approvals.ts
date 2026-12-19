import { addDays, setHours, subHours } from 'date-fns';

import type { ApprovalType } from '@/modules/approvals/constants/approvals.constants';
import type { ApprovalItem } from '@/modules/approvals/types/approvals.types';
import type { Employee } from '@/modules/employee/types/employee.types';

import { employeeAt, toEmployeeRef } from './employees';

interface ApprovalTemplate {
  type: ApprovalType;
  title: string;
  summary: string;
  /** Days from today the item is due; negative is overdue. */
  dueIn: number;
  level: number;
  amount?: number;
}

const TEMPLATES: ApprovalTemplate[] = [
  {
    type: 'LEAVE',
    title: 'Annual leave · 3 days',
    summary: 'Family function in Kochi. Handover shared with the team.',
    dueIn: -2,
    level: 3,
  },
  {
    type: 'EXPENSE',
    title: 'Client travel claim',
    summary: 'Flights and two nights in Bengaluru for the Acme renewal.',
    dueIn: -1,
    level: 2,
    amount: 28_450,
  },
  {
    type: 'REGULARIZATION',
    title: 'Missed punch · Monday',
    summary: 'Badge reader at Gate 2 was down; was in from 09:12 to 18:40.',
    dueIn: -1,
    level: 1,
  },
  {
    type: 'PAYROLL',
    title: 'LOP adjustment for October',
    summary: 'Two unpaid leave days to apply before the payroll lock.',
    dueIn: 0,
    level: 3,
  },
  {
    type: 'WFH',
    title: 'Work from home · Thursday',
    summary: 'Waiting for an internet installation at home.',
    dueIn: 0,
    level: 1,
  },
  {
    type: 'DOCUMENT',
    title: 'Address proof verification',
    summary: 'Updated rental agreement uploaded for the new address.',
    dueIn: 0,
    level: 3,
  },
  {
    type: 'OFFER',
    title: 'Offer · Senior Product Designer',
    summary: 'CTC ₹24,00,000 is 8% above the band; needs HR sign-off.',
    dueIn: 1,
    level: 3,
    amount: 2_400_000,
  },
  {
    type: 'LEAVE',
    title: 'Sick leave · 2 days',
    summary: 'Doctor’s note attached.',
    dueIn: 1,
    level: 1,
  },
  {
    type: 'ONBOARDING',
    title: 'Laptop and access for new joiner',
    summary: 'Starts Monday in Engineering; needs MacBook and GitHub access.',
    dueIn: 2,
    level: 3,
  },
  {
    type: 'EXPENSE',
    title: 'Team lunch reimbursement',
    summary: 'Quarterly team lunch for 9 people.',
    dueIn: 2,
    level: 2,
    amount: 7_820,
  },
  { type: 'LEAVE', title: 'Casual leave · 1 day', summary: 'Personal errand.', dueIn: 3, level: 1 },
  {
    type: 'REGULARIZATION',
    title: 'On duty · client visit',
    summary: 'At the customer site all day; no office punch.',
    dueIn: 4,
    level: 1,
  },
  {
    type: 'WFH',
    title: 'Work from home · 2 days',
    summary: 'Recovering from a minor surgery.',
    dueIn: 5,
    level: 2,
  },
  {
    type: 'DOCUMENT',
    title: 'Experience letter request',
    summary: 'Needed for a home-loan application.',
    dueIn: 6,
    level: 3,
  },
  {
    type: 'LEAVE',
    title: 'Paternity leave · 10 days',
    summary: 'Expected date of delivery is next month.',
    dueIn: 9,
    level: 2,
  },
  {
    type: 'EXPENSE',
    title: 'Certification fee',
    summary: 'AWS Solutions Architect exam, pre-approved by the manager.',
    dueIn: 12,
    level: 3,
    amount: 12_500,
  },
];

/** Requesters are spread across the workforce so each approver scope has items. */
const REQUESTER_STRIDE = 5;

export function createApprovalInbox(today = new Date()): ApprovalItem[] {
  return TEMPLATES.map((template, index) => {
    const person: Employee = employeeAt(index * REQUESTER_STRIDE + 2);
    const dueAt = setHours(addDays(today, template.dueIn), 18);
    return {
      id: `apr-${index + 1}`,
      type: template.type,
      title: template.title,
      summary: template.summary,
      requester: {
        ...toEmployeeRef(person),
        designation: person.designation,
        departmentName: person.departmentName,
      },
      submittedAt: subHours(today, 6 + index * 9).toISOString(),
      dueAt: dueAt.toISOString(),
      level: template.level,
      amount: template.amount,
    };
  });
}
