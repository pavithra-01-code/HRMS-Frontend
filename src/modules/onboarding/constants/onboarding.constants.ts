import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { ID } from '@/types/common/common.types';

export const ONBOARDING_ENDPOINTS = {
  overview: '/onboarding',
  joiners: '/onboarding/joiners',
  task: (joinerId: ID, taskId: ID) => `/onboarding/joiners/${joinerId}/tasks/${taskId}`,
  remind: (joinerId: ID) => `/onboarding/joiners/${joinerId}/remind`,
} as const;

export const ONBOARDING_ROUTES = { list: '/onboarding' } as const;

export const ONBOARDING_PHASES = ['PRE_JOINING', 'DAY_ONE', 'FIRST_MONTH'] as const;
export type OnboardingPhase = (typeof ONBOARDING_PHASES)[number];

export const ONBOARDING_PHASE_META: Record<
  OnboardingPhase,
  { label: string; description: string }
> = {
  PRE_JOINING: { label: 'Before joining', description: 'Paperwork, accounts and equipment' },
  DAY_ONE: { label: 'Day 1', description: 'Welcome, induction and setup' },
  FIRST_MONTH: { label: 'First 30 days', description: 'Goals, training and check-ins' },
};

export const TASK_OWNERS = ['HR', 'IT', 'MANAGER', 'ADMIN', 'EMPLOYEE'] as const;
export type TaskOwner = (typeof TASK_OWNERS)[number];

export const TASK_OWNER_META: Record<TaskOwner, { label: string; tone: AccentTone }> = {
  HR: { label: 'HR', tone: 'primary' },
  IT: { label: 'IT', tone: 'info' },
  MANAGER: { label: 'Manager', tone: 'violet' },
  ADMIN: { label: 'Admin', tone: 'warning' },
  EMPLOYEE: { label: 'New joiner', tone: 'success' },
};

export const ONBOARDING_STAGES = ['UPCOMING', 'IN_PROGRESS', 'COMPLETED'] as const;
export type OnboardingStage = (typeof ONBOARDING_STAGES)[number];

export const ONBOARDING_STAGE_META: Record<OnboardingStage, { label: string; tone: StatusTone }> = {
  UPCOMING: { label: 'Pre-boarding', tone: 'info' },
  IN_PROGRESS: { label: 'Onboarding', tone: 'warning' },
  COMPLETED: { label: 'Completed', tone: 'success' },
};

/** The standard checklist every joiner gets; due dates count from the joining date. */
export const CHECKLIST_TEMPLATE: ReadonlyArray<{
  title: string;
  phase: OnboardingPhase;
  owner: TaskOwner;
  offsetDays: number;
}> = [
  {
    title: 'Collect signed offer and joining documents',
    phase: 'PRE_JOINING',
    owner: 'HR',
    offsetDays: -7,
  },
  { title: 'Complete background verification', phase: 'PRE_JOINING', owner: 'HR', offsetDays: -5 },
  { title: 'Assign an onboarding buddy', phase: 'PRE_JOINING', owner: 'MANAGER', offsetDays: -3 },
  {
    title: 'Create email, SSO and Slack accounts',
    phase: 'PRE_JOINING',
    owner: 'IT',
    offsetDays: -2,
  },
  { title: 'Ship laptop and accessories', phase: 'PRE_JOINING', owner: 'IT', offsetDays: -2 },
  {
    title: 'Prepare workstation and access card',
    phase: 'PRE_JOINING',
    owner: 'ADMIN',
    offsetDays: -1,
  },
  { title: 'Welcome session and HR induction', phase: 'DAY_ONE', owner: 'HR', offsetDays: 0 },
  { title: 'Hand over ID card and welcome kit', phase: 'DAY_ONE', owner: 'ADMIN', offsetDays: 0 },
  { title: 'Team introduction and lunch', phase: 'DAY_ONE', owner: 'MANAGER', offsetDays: 0 },
  {
    title: 'Fill in profile, bank and nominee details',
    phase: 'DAY_ONE',
    owner: 'EMPLOYEE',
    offsetDays: 1,
  },
  {
    title: 'Acknowledge POSH and Code of Conduct',
    phase: 'FIRST_MONTH',
    owner: 'EMPLOYEE',
    offsetDays: 3,
  },
  { title: 'Enrol in payroll, PF and insurance', phase: 'FIRST_MONTH', owner: 'HR', offsetDays: 7 },
  {
    title: 'Product and domain walkthrough',
    phase: 'FIRST_MONTH',
    owner: 'MANAGER',
    offsetDays: 7,
  },
  { title: 'Agree 30-60-90 day goals', phase: 'FIRST_MONTH', owner: 'MANAGER', offsetDays: 10 },
  { title: '30-day check-in with HR', phase: 'FIRST_MONTH', owner: 'HR', offsetDays: 30 },
];

/** Accent per induction session card, cycled in schedule order. */
export const INDUCTION_SESSION_TONES = [
  'border-l-info bg-info/12',
  'border-l-success bg-success/12',
  'border-l-warning bg-warning/12',
  'border-l-primary bg-primary/12',
] as const;
