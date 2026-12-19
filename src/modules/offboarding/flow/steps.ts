/**
 * Employee Offboarding — six statuses shown on the exit desk wizard.
 * Backend may emit finer next-action keys; the UI collapses them into this pipeline.
 */
export const OFFBOARDING_STEPS = [
  {
    id: 1,
    key: 'relieving-letter-request',
    title: 'Relieving letter request',
    role: 'Member',
    route: '/me/resignation',
    summary: 'Employee submits last working day, reason, and comments (relieving / exit request).',
  },
  {
    id: 2,
    key: 'approval',
    title: 'Approval',
    role: 'Manager / HR',
    route: '/ops/team/resignation-approvals',
    summary: 'Manager and HR review and approve the relieving letter request, including confirmed LWD.',
  },
  {
    id: 3,
    key: 'asset-handover',
    title: 'Asset handover',
    role: 'IT / Ops',
    route: '/ops/offboarding/asset-handover',
    summary: 'Verify assigned assets returned / pending, then clear handover.',
  },
  {
    id: 4,
    key: 'feedback',
    title: 'Feedback',
    role: 'HR',
    route: '/ops/offboarding/feedback-forms',
    summary: 'Assign and complete the exit feedback form.',
  },
  {
    id: 5,
    key: 'exit-document',
    title: 'Exit document',
    role: 'HR',
    route: '/ops/offboarding/documents',
    summary: 'Generate, approve, publish, and email relieving / experience letters.',
  },
  {
    id: 6,
    key: 'final-settlement',
    title: 'Final settlement',
    role: 'Payroll / HR',
    route: '/ops/offboarding/settlement',
    summary: 'Salary, deductions, net payable — submit, approve, pay, then close the case.',
  },
] as const;

export type OffboardingStepKey = (typeof OFFBOARDING_STEPS)[number]['key'];
