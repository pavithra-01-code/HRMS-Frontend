import { subDays, subHours } from 'date-fns';

import { defaultClientConfig } from '@/client/default/default.config';
import type { CustomFieldEntity } from '@/modules/customization/constants/addOns.constants';
import {
  CORNER_RADII,
  DEFAULT_CORNER_RADIUS,
  THEME_PRESET_PRIMARY,
} from '@/modules/customization/constants/branding.constants';
import { CONFIG_APPROVER_STEP } from '@/modules/customization/constants/workflows.constants';
import type {
  AddOn,
  CustomFieldSummary,
  CustomModule,
} from '@/modules/customization/types/addOns.types';
import type {
  BrandingSettings,
  BrandingVersion,
} from '@/modules/customization/types/branding.types';
import type { Workflow, WorkflowStep } from '@/modules/customization/types/workflows.types';
import { brandingChanges, summarizeChanges } from '@/modules/customization/utils/branding';
import type { WorkflowConfig } from '@/types/client/client.types';

import { HR_SIGNER_NAME } from './documents';
import { employeeAt } from './employees';

/* ----------------------------------------------------------------------------------------------
 * Theme & branding
 * -------------------------------------------------------------------------------------------- */

/** Product defaults, read from the base client configuration. */
export function defaultBrandingSettings(): BrandingSettings {
  const { branding, loginScreen } = defaultClientConfig;
  const mark = branding.logo.mark ?? branding.logo.light;
  return {
    companyName: branding.companyName,
    productName: branding.productName,
    logoLight: { url: branding.logo.light },
    logoMark: { url: mark },
    favicon: { url: branding.favicon ?? mark },
    theme: branding.theme,
    primaryColor: THEME_PRESET_PRIMARY[branding.theme],
    radius: CORNER_RADII.find((radius) => radius === branding.radius) ?? DEFAULT_CORNER_RADIUS,
    login: {
      variant: loginScreen.variant,
      tagline: loginScreen.tagline,
      ssoProviders: [...loginScreen.ssoProviders],
    },
  };
}

interface BrandingEdit {
  daysAgo: number;
  publisher: number | 'HR';
  apply: (settings: BrandingSettings) => BrandingSettings;
}

const BRANDING_EDITS: BrandingEdit[] = [
  {
    daysAgo: 186,
    publisher: 'HR',
    apply: (settings) => ({
      ...settings,
      companyName: 'Demo Technologies Pvt. Ltd.',
      productName: 'PeopleHub',
      login: { ...settings.login, tagline: 'Everything about work, in one place.' },
    }),
  },
  {
    daysAgo: 97,
    publisher: 4,
    apply: (settings) => ({
      ...settings,
      primaryColor: '#2563EB',
      radius: '0.75rem',
      login: { ...settings.login, ssoProviders: ['microsoft'] },
    }),
  },
  {
    daysAgo: 23,
    publisher: 'HR',
    apply: (settings) => ({
      ...settings,
      primaryColor: '#0D9488',
      login: {
        variant: 'split',
        tagline: 'Built for the people who build Demo Technologies.',
        ssoProviders: ['microsoft', 'google'],
      },
    }),
  },
];

/** Newest first. Version 1 is the product default the tenant started from. */
export function createBrandingHistory(now = new Date()): BrandingVersion[] {
  let settings = defaultBrandingSettings();
  const versions: BrandingVersion[] = [
    {
      id: 'branding-1',
      version: 1,
      summary: 'Initial setup from product defaults',
      publishedBy: employeeAt(4).fullName,
      publishedByAvatarUrl: employeeAt(4).avatarUrl,
      publishedAt: subDays(now, 240).toISOString(),
      settings,
    },
  ];
  BRANDING_EDITS.forEach((edit, index) => {
    const next = edit.apply(settings);
    const publisher = edit.publisher === 'HR' ? undefined : employeeAt(edit.publisher);
    versions.push({
      id: `branding-${index + 2}`,
      version: index + 2,
      summary: summarizeChanges(brandingChanges(settings, next)),
      publishedBy: publisher?.fullName ?? HR_SIGNER_NAME,
      publishedByAvatarUrl: publisher?.avatarUrl,
      publishedAt: subHours(subDays(now, edit.daysAgo), 5).toISOString(),
      settings: next,
    });
    settings = next;
  });
  return versions.reverse();
}

/* ----------------------------------------------------------------------------------------------
 * Add-ons & custom modules
 * -------------------------------------------------------------------------------------------- */

type AddOnTemplate = Omit<AddOn, 'id' | 'installedAt' | 'installedBy'> & {
  installedDaysAgo?: number;
};

const ADD_ONS: AddOnTemplate[] = [
  {
    name: 'Expense Management',
    description:
      'Mobile receipt capture with OCR, per-diem and mileage rules, multi-level approvals and reimbursement through payroll.',
    category: 'FINANCE',
    publisher: 'AETRAM',
    publisherName: 'Aetram',
    icon: 'receipt',
    pricePerEmployee: 35,
    rating: 4.6,
    reviewCount: 412,
    highlights: [
      'Receipt OCR with GST split',
      'Policy limits by grade and city',
      'Paid with payroll',
    ],
    installed: true,
    enabled: true,
    installedDaysAgo: 310,
  },
  {
    name: 'Asset Management',
    description:
      'Track laptops, phones and access cards from purchase to handover, with assignment history and exit recovery.',
    category: 'OPERATIONS',
    publisher: 'AETRAM',
    publisherName: 'Aetram',
    icon: 'laptop',
    pricePerEmployee: 20,
    rating: 4.4,
    reviewCount: 268,
    highlights: ['QR asset tags', 'Recovery checklist on exit', 'Depreciation register'],
    installed: true,
    enabled: true,
    installedDaysAgo: 280,
  },
  {
    name: 'Visitor Management',
    description:
      'Pre-registered visitors, OTP check-in at reception, badge printing and host alerts for every office.',
    category: 'OPERATIONS',
    publisher: 'PARTNER',
    publisherName: 'GateKeeper Systems',
    icon: 'user-check',
    pricePerEmployee: 12,
    rating: 4.1,
    reviewCount: 96,
    highlights: ['OTP and QR check-in', 'NDA e-sign at the desk', 'Works with turnstiles'],
    installed: false,
    enabled: false,
  },
  {
    name: 'Timesheets & Projects',
    description:
      'Log hours against clients, projects and tasks, with approvals, billable utilisation and cost reports.',
    category: 'TIME',
    publisher: 'AETRAM',
    publisherName: 'Aetram',
    icon: 'timer',
    pricePerEmployee: 30,
    rating: 4.5,
    reviewCount: 344,
    highlights: ['Weekly timesheet reminders', 'Billable vs non-billable', 'Project P&L'],
    installed: true,
    enabled: false,
    installedDaysAgo: 140,
  },
  {
    name: 'Gratuity & Loans',
    description:
      'Gratuity accrual under the Payment of Gratuity Act, salary advances and employee loans with EMI recovery.',
    category: 'FINANCE',
    publisher: 'AETRAM',
    publisherName: 'Aetram',
    icon: 'landmark',
    pricePerEmployee: 15,
    rating: 4.3,
    reviewCount: 187,
    highlights: [
      'Gratuity provisioning report',
      'EMI deducted in payroll',
      'Perquisite tax on loans',
    ],
    installed: true,
    enabled: true,
    installedDaysAgo: 200,
  },
  {
    name: 'Employee Wellness',
    description:
      'Confidential counselling, doctor tele-consults and wellness challenges, with anonymous engagement reporting.',
    category: 'ENGAGEMENT',
    publisher: 'PARTNER',
    publisherName: 'MindNest Health',
    icon: 'heart-pulse',
    pricePerEmployee: 45,
    rating: 4.7,
    reviewCount: 158,
    highlights: ['24×7 counsellor helpline', 'Covers dependants', 'Anonymous usage reports'],
    installed: false,
    enabled: false,
  },
  {
    name: 'Rewards & Recognition',
    description:
      'Peer shout-outs, manager spot awards and a points catalogue with vouchers from 300+ Indian brands.',
    category: 'ENGAGEMENT',
    publisher: 'PARTNER',
    publisherName: 'KudosCart',
    icon: 'trophy',
    pricePerEmployee: 25,
    rating: 4.5,
    reviewCount: 221,
    highlights: ['Values-based badges', 'Budget per manager', 'Vouchers with instant delivery'],
    installed: true,
    enabled: true,
    installedDaysAgo: 75,
  },
  {
    name: 'Travel Desk',
    description:
      'Request, approve and book flights, trains and hotels at corporate fares, with advances settled against claims.',
    category: 'OPERATIONS',
    publisher: 'PARTNER',
    publisherName: 'TripNest Corporate',
    icon: 'plane',
    pricePerEmployee: 28,
    rating: 4.2,
    reviewCount: 119,
    highlights: ['Corporate fares on IndiGo and Vistara', 'Travel policy by grade', 'GST invoices'],
    installed: false,
    enabled: false,
  },
  {
    name: 'Background Verification',
    description:
      'Identity, address, education, employment and court-record checks triggered from offers, with consent capture.',
    category: 'COMPLIANCE',
    publisher: 'PARTNER',
    publisherName: 'VerifyIndia',
    icon: 'shield-check',
    pricePerEmployee: 18,
    rating: 4.4,
    reviewCount: 203,
    highlights: ['Aadhaar and PAN verification', 'DPDP-compliant consent', 'Turnaround in 5 days'],
    installed: false,
    enabled: false,
  },
  {
    name: 'AI Interview Assistant',
    description:
      'Structured question banks, live note-taking and scorecard drafts for interviewers. Runs on Aetram servers; no keys in the browser.',
    category: 'TALENT',
    publisher: 'AETRAM',
    publisherName: 'Aetram',
    icon: 'bot',
    pricePerEmployee: 40,
    rating: 4,
    reviewCount: 64,
    highlights: [
      'Role-specific question banks',
      'Bias checks on scorecards',
      'Human always decides',
    ],
    installed: false,
    enabled: false,
  },
];

export function createAddOns(now = new Date()): AddOn[] {
  return ADD_ONS.map(({ installedDaysAgo, ...template }, index) => ({
    ...template,
    id: `addon-${index + 1}`,
    installedAt:
      installedDaysAgo === undefined ? undefined : subDays(now, installedDaysAgo).toISOString(),
    installedBy: installedDaysAgo === undefined ? undefined : employeeAt(4).fullName,
  }));
}

const CUSTOM_MODULES: Array<
  Pick<CustomModule, 'name' | 'key' | 'icon' | 'description' | 'version' | 'status' | 'records'> & {
    owner: number;
    daysAgo: number;
  }
> = [
  {
    name: 'Canteen Coupons',
    key: 'canteen-coupons',
    icon: 'utensils',
    description: 'Monthly meal coupons per location, with vendor settlement reports.',
    version: '1.3',
    status: 'PUBLISHED',
    records: 1840,
    owner: 11,
    daysAgo: 12,
  },
  {
    name: 'Site Safety Audits',
    key: 'site-safety-audits',
    icon: 'hard-hat',
    description: 'Weekly safety walk-throughs at the Pune and Chennai sites, with photo evidence.',
    version: '2.0',
    status: 'PUBLISHED',
    records: 312,
    owner: 23,
    daysAgo: 34,
  },
  {
    name: 'Training Room Booking',
    key: 'training-rooms',
    icon: 'building',
    description: 'Book the Bengaluru training rooms and AV kit for sessions and workshops.',
    version: '1.0',
    status: 'PUBLISHED',
    records: 96,
    owner: 7,
    daysAgo: 58,
  },
  {
    name: 'Vehicle Pool',
    key: 'vehicle-pool',
    icon: 'car',
    description: 'Shared cab and pool-car requests for late shifts, with route planning.',
    version: '0.4',
    status: 'DRAFT',
    records: 0,
    owner: 23,
    daysAgo: 3,
  },
  {
    name: 'Laptop Handover Checklist',
    key: 'laptop-handover',
    icon: 'clipboard-list',
    description: 'IT checklist for new joiners and exits: imaging, accessories and sign-off.',
    version: '0.2',
    status: 'DRAFT',
    records: 0,
    owner: 4,
    daysAgo: 1,
  },
];

export function createCustomModules(now = new Date()): CustomModule[] {
  return CUSTOM_MODULES.map(({ owner, daysAgo, ...template }, index) => ({
    ...template,
    id: `custom-module-${index + 1}`,
    owner: employeeAt(owner).fullName,
    ownerAvatarUrl: employeeAt(owner).avatarUrl,
    updatedAt: subHours(subDays(now, daysAgo), 3).toISOString(),
  }));
}

const CUSTOM_FIELDS: Array<[CustomFieldEntity, number, number, number]> = [
  ['EMPLOYEE', 14, 5, 9],
  ['CANDIDATE', 6, 2, 40],
  ['LEAVE_REQUEST', 2, 1, 120],
  ['EXPENSE_CLAIM', 5, 3, 18],
  ['ASSET', 8, 4, 64],
  ['EXIT_REQUEST', 3, 1, 150],
];

export function createCustomFieldSummary(now = new Date()): CustomFieldSummary[] {
  return CUSTOM_FIELDS.map(([entity, fieldCount, requiredCount, daysAgo]) => ({
    entity,
    fieldCount,
    requiredCount,
    updatedAt: subDays(now, daysAgo).toISOString(),
  }));
}

/* ----------------------------------------------------------------------------------------------
 * Workflows
 * -------------------------------------------------------------------------------------------- */

type StepTemplate = Omit<WorkflowStep, 'id'>;

/** Builder steps for the approval levels of the client configuration, plus per-level extras. */
function fromConfigLevels(
  levels: WorkflowConfig['leaveApproval']['levels'],
  extras: Array<Partial<StepTemplate>>,
): StepTemplate[] {
  return levels.map((level, index) => ({
    approverType: CONFIG_APPROVER_STEP[level],
    slaHours: 24,
    ...extras[index],
  }));
}

interface WorkflowTemplate extends Pick<
  Workflow,
  | 'name'
  | 'description'
  | 'trigger'
  | 'status'
  | 'version'
  | 'runsLast30Days'
  | 'avgCompletionHours'
  | 'configKey'
> {
  steps: StepTemplate[];
  draftSteps?: StepTemplate[];
  updatedBy: number | 'HR';
  daysAgo: number;
}

function workflowTemplates(): WorkflowTemplate[] {
  const { workflows } = defaultClientConfig;
  const expenseSteps: StepTemplate[] = [
    ...fromConfigLevels(workflows.expenseApproval.levels, [
      { escalateAfterHours: 48, escalateTo: 'DEPARTMENT_HEAD' },
      { slaHours: 48, condition: { field: 'AMOUNT', operator: 'GT', value: 25000 } },
    ]),
    { approverType: 'FINANCE', slaHours: 48, escalateAfterHours: 72, escalateTo: 'HR_ADMIN' },
  ];
  return [
    {
      name: 'Leave approval',
      description: 'Every leave request, from a single casual day to long parental leave.',
      trigger: 'LEAVE_REQUEST',
      configKey: 'leaveApproval',
      status: 'ACTIVE',
      version: 6,
      steps: fromConfigLevels(workflows.leaveApproval.levels, [
        { escalateAfterHours: 48, escalateTo: 'DEPARTMENT_HEAD' },
        { condition: { field: 'LEAVE_DAYS', operator: 'GT', value: 3 } },
        { slaHours: 48, condition: { field: 'LEAVE_DAYS', operator: 'GT', value: 10 } },
      ]),
      runsLast30Days: 482,
      avgCompletionHours: 14,
      updatedBy: 'HR',
      daysAgo: 41,
    },
    {
      name: 'Expense claim',
      description: 'Travel, food and other business expenses reimbursed through payroll.',
      trigger: 'EXPENSE_CLAIM',
      configKey: 'expenseApproval',
      status: 'ACTIVE',
      version: 4,
      steps: expenseSteps,
      draftSteps: [
        ...expenseSteps,
        {
          approverType: 'SPECIFIC_ROLE',
          role: 'CFO',
          slaHours: 48,
          condition: { field: 'AMOUNT', operator: 'GT', value: 100000 },
        },
      ],
      runsLast30Days: 236,
      avgCompletionHours: 52,
      updatedBy: 4,
      daysAgo: 2,
    },
    {
      name: 'Attendance regularisation',
      description: 'Missed punches and on-duty corrections, capped per month by policy.',
      trigger: 'ATTENDANCE_REGULARIZATION',
      configKey: 'attendanceRegularization',
      status: 'ACTIVE',
      version: 2,
      steps: [
        ...fromConfigLevels(workflows.attendanceRegularization.levels, []),
        {
          approverType: 'HR_ADMIN',
          slaHours: 24,
          condition: {
            field: 'REQUESTS_THIS_MONTH',
            operator: 'GT',
            value: workflows.attendanceRegularization.maxPerMonth ?? 3,
          },
        },
      ],
      runsLast30Days: 611,
      avgCompletionHours: 9,
      updatedBy: 'HR',
      daysAgo: 88,
    },
    {
      name: 'Overtime',
      description: 'Overtime hours for shift and plant staff, paid at twice the ordinary rate.',
      trigger: 'OVERTIME_REQUEST',
      status: 'ACTIVE',
      version: 3,
      steps: [
        { approverType: 'REPORTING_MANAGER', slaHours: 24 },
        {
          approverType: 'DEPARTMENT_HEAD',
          slaHours: 24,
          condition: { field: 'OVERTIME_HOURS', operator: 'GT', value: 10 },
        },
        {
          approverType: 'FINANCE',
          slaHours: 48,
          condition: { field: 'AMOUNT', operator: 'GT', value: 15000 },
        },
      ],
      runsLast30Days: 148,
      avgCompletionHours: 30,
      updatedBy: 23,
      daysAgo: 64,
    },
    {
      name: 'Resignation',
      description: 'Resignation acceptance, notice period and last working day.',
      trigger: 'RESIGNATION',
      status: 'ACTIVE',
      version: 2,
      steps: [
        {
          approverType: 'REPORTING_MANAGER',
          slaHours: 48,
          escalateAfterHours: 72,
          escalateTo: 'DEPARTMENT_HEAD',
        },
        { approverType: 'DEPARTMENT_HEAD', slaHours: 48 },
        {
          approverType: 'HR_ADMIN',
          slaHours: 72,
          condition: { field: 'NOTICE_SHORTFALL_DAYS', operator: 'GTE', value: 1 },
        },
      ],
      runsLast30Days: 9,
      avgCompletionHours: 96,
      updatedBy: 'HR',
      daysAgo: 150,
    },
    {
      name: 'Offer approval',
      description: 'Offers are approved before they are released to candidates.',
      trigger: 'OFFER',
      status: 'ACTIVE',
      version: 5,
      steps: [
        { approverType: 'SPECIFIC_ROLE', role: 'TA_LEAD', slaHours: 24 },
        {
          approverType: 'DEPARTMENT_HEAD',
          slaHours: 24,
          escalateAfterHours: 48,
          escalateTo: 'HR_ADMIN',
        },
        {
          approverType: 'SPECIFIC_ROLE',
          role: 'CFO',
          slaHours: 48,
          condition: { field: 'ANNUAL_CTC', operator: 'GT', value: 3000000 },
        },
      ],
      runsLast30Days: 37,
      avgCompletionHours: 40,
      updatedBy: 7,
      daysAgo: 19,
    },
    {
      name: 'Asset request',
      description: 'New or replacement laptops, phones and accessories.',
      trigger: 'ASSET_REQUEST',
      status: 'DRAFT',
      version: 0,
      steps: [
        { approverType: 'REPORTING_MANAGER', slaHours: 24 },
        { approverType: 'SPECIFIC_ROLE', role: 'IT_ASSET_MANAGER', slaHours: 48 },
        {
          approverType: 'FINANCE',
          slaHours: 48,
          condition: { field: 'AMOUNT', operator: 'GT', value: 50000 },
        },
      ],
      runsLast30Days: 0,
      avgCompletionHours: 0,
      updatedBy: 11,
      daysAgo: 5,
    },
    {
      name: 'Payroll approval',
      description: 'Monthly payroll sign-off before bank transfer and statutory payments.',
      trigger: 'PAYROLL_RUN',
      status: 'ACTIVE',
      version: 8,
      steps: [
        { approverType: 'SPECIFIC_ROLE', role: 'PAYROLL_MANAGER', slaHours: 24 },
        { approverType: 'HR_ADMIN', slaHours: 24 },
        {
          approverType: 'SPECIFIC_ROLE',
          role: 'CFO',
          slaHours: 24,
          condition: { field: 'PAYROLL_VARIANCE', operator: 'GT', value: 5 },
        },
        { approverType: 'FINANCE', slaHours: 24, escalateAfterHours: 24, escalateTo: 'HR_ADMIN' },
      ],
      runsLast30Days: 1,
      avgCompletionHours: 26,
      updatedBy: 'HR',
      daysAgo: 27,
    },
  ];
}

const withIds = (workflowIndex: number, steps: StepTemplate[], prefix = 'step') =>
  steps.map((step, index) => ({ ...step, id: `wf-${workflowIndex + 1}-${prefix}-${index + 1}` }));

export function createWorkflows(now = new Date()): Workflow[] {
  return workflowTemplates().map(
    ({ updatedBy, daysAgo, steps, draftSteps, ...template }, index) => ({
      ...template,
      id: `workflow-${index + 1}`,
      steps: withIds(index, steps),
      draftSteps: draftSteps && withIds(index, draftSteps),
      updatedAt: subHours(subDays(now, daysAgo), 2).toISOString(),
      updatedBy: updatedBy === 'HR' ? HR_SIGNER_NAME : employeeAt(updatedBy).fullName,
    }),
  );
}
