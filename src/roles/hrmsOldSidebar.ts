/**
 * Sidebar migration rules (HRMS_OLD `frontend/src/navigation/menu.ts` → 5175):
 *
 * 1. Keep operational zones: My Space → Team → People → Settings.
 *    Time Masters sits under Settings (below Access Control); Configuration / Setup
 *    are content tabs (Payroll-style), not sidebar rows. Workplace Settings hub stays.
 * 2. Keep group names and leaf labels from the old menu. The left sidebar lists only
 *    main modules (one row per group). Leaves become tabs in the content area.
 * 3. Role visibility matches `frontend/src/auth/access.ts`:
 *    Employee = My Space; Manager / Team Lead / Line Manager / Reporting Manager =
 *    My Space + Team; Super Admin / HR Admin / Department Head =
 *    My Space + Team + People + Settings.
 *    EMS is an extra main menu. The API hides leaves the signed-in role cannot open.
 * 4. Every leaf maps to an existing 5175 route and `/api/v1` workflow. Do not list
 *    Billing, Ask AI, or other design shells that still have no live backend.
 * 5. Home is the old "Dashboard" item. The new Command Center / role home chrome stays.
 * 6. Do not invent backends. Two old checklist catalogues share the induction template API
 *    with an event-type preset.
 */
export const SIDEBAR_MIGRATION_RULES = [
  'Keep My Space, Team, People, Settings; Time Masters under Settings after Access with Configuration|Setup tabs',
  'Keep HRMS_OLD group names and leaf labels; sidebar shows main modules, leaves open as content tabs',
  'Employee: My Space only; Manager and Team Lead: My Space + Team; HR Admin and Super Admin: My Space + Team + People + Settings',
  'Map each leaf to an existing 5175 route and /api/v1 workflow; never list design-only modules as complete',
  'Home remains Dashboard; keep the new UI chrome',
  'Do not invent backends; Onboarding and Offboarding checklists share the induction template API',
] as const;
import { NAV_ITEMS } from './navItems';
import { ADDON_SCREENS as A } from './hr-admin/addons/screens';
import { MEMBER_SCREENS as E } from './member/member.screens';
import { ACCESS_SCREENS } from './super-admin/access/screens';
import type { NavigationLayout } from '@/types/client/client.types';

type NavSections = NavigationLayout['sections'];

export const OLD_HOME = {
  item: NAV_ITEMS.HOME,
  label: 'Dashboard',
  description: 'Your HRMS workspace.',
} as const;

export function mySpaceSections(keys: {
  /** Kept for callers; My Profile is opened from the header account menu, not the sidebar. */
  profile?: string;
  attendance: string;
  leave: string;
  payslips: string;
  policy: string;
  induction: string;
  exit: string;
  myExitStatus?: string;
  workHandover?: string;
  assetHandover?: string;
  feedbackForm?: string;
  finalSettlement?: string;
  exitDocuments?: string;
  assets?: string;
  emsAgent?: string;
  documents?: string;
  claims?: string;
  performance?: string;
  training?: string;
  tickets?: string;
  surveys?: string;
  loans?: string;
  loansAvailable?: string;
  loansApplications?: string;
  loansActive?: string;
  loansStatement?: string;
  investment?: string;
  openOpportunities?: string;
  myCareerApplications?: string;
  myCareerReferrals?: string;
}): NavSections {
  // Profile / documents / assets stay off the sidebar; profile opens from the header account menu.
  return [
    {
      key: 'time',
      label: 'Time & Leave',
      items: [
        { key: keys.attendance, label: 'My Attendance' },
        { key: keys.leave, label: 'My Leave' },
      ],
    },
    {
      key: 'pay',
      label: 'Pay',
      items: [{ key: keys.payslips, label: 'My Payslips' }],
    },
    ...(keys.emsAgent || keys.assets
      ? [
          {
            key: 'workplace-tools',
            label: 'Workplace Tools',
            items: [
              ...(keys.assets ? [{ key: keys.assets, label: 'My Assets' }] : []),
              ...(keys.emsAgent ? [{ key: keys.emsAgent, label: 'EMS Agent' }] : []),
            ],
          },
        ]
      : []),
    ...(keys.openOpportunities && keys.myCareerApplications && keys.myCareerReferrals
      ? [
          {
            key: 'internal-careers',
            label: 'Internal Careers',
            items: [
              { key: keys.openOpportunities, label: 'Open Opportunities' },
              { key: keys.myCareerApplications, label: 'My Applications' },
              { key: keys.myCareerReferrals, label: 'My Referrals' },
            ],
          },
        ]
      : []),
    ...(keys.loans
      ? [
          {
            key: 'loans',
            label: 'My Loans & Advances',
            items: [
              { key: keys.loansAvailable ?? keys.loans, label: 'Available Loans' },
              ...(keys.loansApplications
                ? [{ key: keys.loansApplications, label: 'My Applications' }]
                : []),
              ...(keys.loansActive ? [{ key: keys.loansActive, label: 'My Active Loans' }] : []),
              ...(keys.loansStatement
                ? [{ key: keys.loansStatement, label: 'Loan Statement' }]
                : []),
            ],
          },
        ]
      : []),
    {
      key: 'offboard',
      label: 'Offboard',
      items: [
        { key: keys.exit, label: 'Request Exit (Offboarding)' },
        ...(keys.myExitStatus ? [{ key: keys.myExitStatus, label: 'My Exit Status' }] : []),
        ...(keys.workHandover ? [{ key: keys.workHandover, label: 'Work Handover' }] : []),
        ...(keys.assetHandover ? [{ key: keys.assetHandover, label: 'Asset Handover' }] : []),
        ...(keys.feedbackForm ? [{ key: keys.feedbackForm, label: 'Feedback Form' }] : []),
        ...(keys.finalSettlement ? [{ key: keys.finalSettlement, label: 'Final Settlement' }] : []),
        ...(keys.exitDocuments ? [{ key: keys.exitDocuments, label: 'My Exit Documents' }] : []),
      ],
    },
  ];
}

export function teamSections(keys: {
  attendance: string;
  leaveApprovals: string;
  attendanceApprovals: string;
  resignationApprovals?: string;
  loanApprovals?: string;
  assetHandover?: string;
  teamPerformance?: string;
  teamTraining?: string;
}): NavSections {
  return [
    {
      key: 'team-attendance',
      label: 'Attendance',
      items: [{ key: keys.attendance, label: 'Team Attendance' }],
    },
    {
      key: 'team-approvals',
      label: 'Approvals',
      items: [
        { key: keys.leaveApprovals, label: 'Leave Approvals' },
        { key: keys.attendanceApprovals, label: 'Attendance Approvals' },
        ...(keys.resignationApprovals
          ? [{ key: keys.resignationApprovals, label: 'Offboarding Approvals' }]
          : []),
        ...(keys.loanApprovals
          ? [{ key: keys.loanApprovals, label: 'Loan & Advance Approvals' }]
          : []),
        ...(keys.assetHandover ? [{ key: keys.assetHandover, label: 'Asset Handover' }] : []),
      ],
    },
  ];
}

/** People + Settings for Super Admin and HR Admin (employee lifecycle order). */
export const PEOPLE_SECTIONS: NavSections = [
  {
    key: 'recruitment',
    label: 'Recruitment',
    items: [
      {
        key: 'nav.ats',
        label: 'ATS',
        children: [
          { key: NAV_ITEMS.ATS_DASHBOARD, label: 'Dashboard' },
          { key: NAV_ITEMS.ATS_JOBS, label: 'Job Requisitions' },
          { key: NAV_ITEMS.ATS_APPLICANTS, label: 'Applicant Manager' },
          { key: NAV_ITEMS.ATS_PIPELINE, label: 'Hiring Pipeline' },
          { key: NAV_ITEMS.ATS_INTERVIEWS, label: 'Interview Management' },
          { key: NAV_ITEMS.ATS_DOCUMENTS, label: 'Document Collection' },
          { key: NAV_ITEMS.ATS_OFFERS, label: 'Offer Management' },
          { key: NAV_ITEMS.ATS_REPORTS, label: 'ATS Reports' },
          { key: NAV_ITEMS.ATS_CONFIGURATION, label: 'Configuration' },
        ],
      },
    ],
  },
  {
    key: 'onboard',
    label: 'Onboard',
    items: [
      {
        key: 'nav.onboard-setup',
        label: 'Setup',
        children: [
          { key: A.terms.key, label: 'Terms & Conditions' },
          { key: A.quizzes.key, label: 'Quizzes' },
          { key: A.templates.key, label: 'Templates' },
        ],
      },
      {
        key: 'nav.onboard-prehire',
        label: 'Pre-hire',
        children: [
          { key: A.invitations.key, label: 'Candidate Invitations' },
          { key: A.assignAssets.key, label: 'Assign Assets' },
        ],
      },
    ],
  },
  {
    key: 'global-onboarding',
    label: 'Global Onboarding',
    items: [
      { key: A.globalOnboardingConfig.key, label: 'Candidate Flow Config' },
      { key: A.globalOnboardingPacks.key, label: 'Onboarding Packs' },
      { key: A.globalOnboardingAssignments.key, label: 'Candidate Pack Assignment' },
      { key: A.globalOnboardingHrReview.key, label: 'HR Review' },
      { key: A.globalOnboardingTracker.key, label: 'Onboarding Tracker' },
      { key: A.globalOnboardingAssignAssets.key, label: 'Assign Assets' },
    ],
  },
  {
    key: 'workforce',
    label: 'Workforce',
    items: [
      { key: NAV_ITEMS.EMPLOYEE_DIRECTORY, label: 'Employees' },
      { key: NAV_ITEMS.ORG_CHART, label: 'Organization Chart' },
    ],
  },
  {
    key: 'time-ops',
    label: 'Time Operations',
    items: [
      { key: A.attendanceHistory.key, label: 'Attendance History' },
      { key: A.leaveImport.key, label: 'Leave Balances' },
      { key: A.biometricDevices.key, label: 'Biometric Devices' },
      { key: A.biometric.key, label: 'Vendor Biometric Punches' },
      { key: A.workforceOps.key, label: 'Blue Collar Employees' },
      { key: A.workforceAttendance.key, label: 'Attendance' },
      { key: A.workforceLeave.key, label: 'Leave' },
      { key: A.workforcePermissions.key, label: 'Permissions' },
      { key: A.workforceRegularization.key, label: 'Regularization' },
    ],
  },
  {
    key: 'payroll',
    label: 'Payroll',
    items: [
      { key: A.payrollConfiguration.key, label: 'Configuration' },
      { key: A.companyLoanWorkspace.key, label: 'Loan & Advance Policies' },
      { key: A.employeeSetup.key, label: 'Employee Setup' },
      { key: A.runPayroll.key, label: 'Run Payroll' },
      { key: A.releasePayslip.key, label: 'Release Payslip' },
      { key: A.payrollReportDesk.key, label: 'Reports' },
    ],
  },
  {
    key: 'global-payroll',
    label: 'Global Payroll',
    items: [
      { key: A.globalPayrollOverview.key, label: 'Overview' },
      { key: A.globalPayrollConfigurationWorkspace.key, label: 'Payroll Setup' },
      { key: A.globalPayrollRunDesk.key, label: 'Payroll Run Desk' },
      { key: A.globalPayrollPayslips.key, label: 'Release Payslip' },
      { key: A.globalPayrollReports.key, label: 'Reports & Audit' },
    ],
  },
  {
    key: 'offboarding',
    label: 'Offboarding',
    items: [
      { key: A.employeeOffboarding.key, label: 'Employee Offboarding' },
      { key: A.assetHandover.key, label: 'Asset Handover' },
      { key: A.feedbackForms.key, label: 'Feedback Forms' },
      { key: A.exitDocuments.key, label: 'Exit Documents' },
      { key: A.settlement.key, label: 'Final Settlement' },
      { key: A.offboardingApproverConfig.key, label: 'Approver Configuration' },
    ],
  },
];

/**
 * Time Masters — Configuration vs Setup as nested content tabs (Payroll-style),
 * placed under Settings below Access Control (commit b9bba748 product shape).
 */
export const TIME_MASTERS_SECTIONS: NavSections = [
  {
    key: 'time-masters',
    label: 'Time Masters',
    items: [
      {
        key: 'configuration',
        label: 'Configuration',
        children: [
          { key: A.timeShifts.key, label: 'Shifts' },
          { key: A.timeHolidays.key, label: 'Holidays' },
          { key: A.breakManagement.key, label: 'Break Management' },
          { key: A.leavePolicies.key, label: 'Leave Policy' },
          { key: A.splConfig.key, label: 'Special Permission Leave' },
          { key: A.splLeadershipDashboard.key, label: 'SPL Leadership Dashboard' },
          { key: A.attendanceRequestPolicies.key, label: 'Attendance Policy' },
        ],
      },
      {
        key: 'setup',
        label: 'Setup',
        children: [
          { key: A.timeLocations.key, label: 'Location' },
          { key: A.departments.key, label: 'Department' },
          { key: A.leavePolicyMapping.key, label: 'Leave Policy Mapping' },
          { key: A.attendancePolicyMapping.key, label: 'Attendance Policy Mapping' },
        ],
      },
    ],
  },
];

export const SETTINGS_SECTIONS: NavSections = [
  {
    key: 'organization',
    label: 'Organization',
    items: [
      { key: A.company.key, label: 'Company Profile' },
      { key: A.departments.key, label: 'Departments' },
      { key: A.designations.key, label: 'Designations' },
    ],
  },
  {
    key: 'access',
    label: 'Access Control',
    items: [{ key: ACCESS_SCREENS.roles.key, label: 'Access Control' }],
  },
  ...TIME_MASTERS_SECTIONS,
  {
    key: 'system',
    label: 'System',
    items: [
      { key: A.emailTemplates.key, label: 'Email Templates' },
      { key: A.smsTemplates.key, label: 'SMS Templates' },
      { key: A.notificationRules.key, label: 'Notification Rules' },
      { key: A.lookupCategories.key, label: 'Lookup Categories' },
      { key: A.lookupValues.key, label: 'Lookup Values' },
      { key: A.announcements.key, label: 'Announcements' },
      { key: A.integrations.key, label: 'Integrations' },
      { key: A.auditLogs.key, label: 'Audit Logs' },
    ],
  },
];

/** ESS screens that belong on the migrated My Space menu (not Ask AI / loans / investment). */
export const MEMBER_SIDEBAR_SCREENS = [
  E.myProfile,
  E.punchInOut,
  E.attendanceCalendar,
  E.regularizeWfhOnDuty,
  E.applyLeave,
  E.payslipsAndTax,
  E.expenseClaims,
  E.loansAndAdvances,
  E.loansAvailable,
  E.loansApplications,
  E.loansActive,
  E.loansStatement,
  E.investmentDeclaration,
  E.myAssets,
  E.emsAgent,
  E.policiesAndAnnouncements,
  E.myInduction,
  E.resignation,
  E.myExitStatus,
  E.workHandover,
  E.assetHandover,
  E.feedbackForm,
  E.finalSettlement,
  E.myDocuments,
  E.goalsAndReviews,
  E.learning,
  E.helpdesk,
  E.mySurveys,
  E.openOpportunities,
  E.myCareerApplications,
  E.myCareerReferrals,
  E.careerJobDetails,
  E.applyInternally,
  E.referCandidate,
] as const;

type NavRef = NonNullable<NavSections[number]['items']>[number];

/** Heading-only rows (Setup, Pre-hire) collapse so every leaf can sit on a content tab. */
function flattenLeaves(items: readonly NavRef[]): NavRef[] {
  return items.flatMap((item) => {
    if (typeof item === 'string') return [item];
    if ('children' in item && item.children?.length) return flattenLeaves(item.children);
    return [item];
  });
}

function hasNestedChildren(items: readonly NavRef[]): boolean {
  return items.some(
    (item) => typeof item !== 'string' && 'children' in item && Boolean(item.children?.length),
  );
}

function mapNestedChild(item: NavRef): NavRef {
  if (typeof item === 'string') return item;
  if ('children' in item && item.children?.length) {
    return {
      key: item.key.startsWith('nav.') ? item.key : `nav.${item.key}`,
      label: item.label,
      children: flattenLeaves(item.children),
    };
  }
  return { key: item.key, label: item.label };
}

/**
 * Every screen listed under each sidebar group, across all roles (filled as role menus are built).
 * Access Control → Modules uses it to hide a whole group, including single-screen groups that
 * asZone collapses to their one leaf.
 */
interface GroupScreen {
  label: string;
  /** Heading the screen sits under inside the group (e.g. Time Masters → Configuration). */
  section?: string;
}

const GROUP_SCREENS = new Map<string, Map<string, GroupScreen>>();

function recordLeaves(
  screens: Map<string, GroupScreen>,
  items: readonly NavRef[],
  section?: string,
) {
  for (const item of items) {
    if (typeof item === 'string') {
      if (!screens.has(item)) screens.set(item, { label: item, section });
    } else if ('children' in item && item.children?.length) {
      recordLeaves(screens, item.children, section ?? item.label);
    } else if (!screens.has(item.key)) {
      screens.set(item.key, { label: item.label, section });
    }
  }
}

function recordGroup(groupKey: string, items: readonly NavRef[]) {
  const screens = GROUP_SCREENS.get(groupKey) ?? new Map<string, GroupScreen>();
  recordLeaves(screens, items);
  GROUP_SCREENS.set(groupKey, screens);
}

/** Screens (key, label and heading) under a sidebar group key, from every role's menu. */
export function screensOfNavGroup(
  groupKey: string,
): { key: string; label: string; section?: string }[] {
  return [...(GROUP_SCREENS.get(groupKey) ?? new Map<string, GroupScreen>())].map(
    ([key, screen]) => ({ key, ...screen }),
  );
}

export function asZone(key: string, label: string, groups: NavSections): NavSections[number] {
  for (const group of groups) recordGroup(group.key, group.items);
  return {
    key,
    label,
    items: groups.map((group) => {
      // Time Masters only: keep Configuration | Setup nesting for ModuleWorkspaceNav.
      // Onboard (and other groups) still flatten Setup / Pre-hire headings so leaves remain tabs.
      if (group.key === 'time-masters' && hasNestedChildren(group.items)) {
        return {
          key: group.key.startsWith('nav.') ? group.key : `nav.${group.key}`,
          label: group.label,
          children: group.items.map(mapNestedChild),
        };
      }
      // Internal Careers: flat module leaves → top content tabs (same pattern as My Loans).
      // Do not expand careers children in the sidebar.
      const leaves = flattenLeaves(group.items);
      if (leaves.length === 1) {
        const only = leaves[0];
        if (!only) return { key: group.key, label: group.label };
        return typeof only === 'string' ? only : { key: only.key, label: only.label };
      }
      return {
        key: group.key.startsWith('nav.') ? group.key : `nav.${group.key}`,
        label: group.label,
        children: leaves,
      };
    }),
  };
}

export const MEMBER_MY_SPACE = mySpaceSections({
  profile: E.myProfile.key,
  attendance: E.attendanceCalendar.key,
  leave: E.applyLeave.key,
  payslips: E.payslipsAndTax.key,
  policy: E.policiesAndAnnouncements.key,
  induction: E.myInduction.key,
  exit: E.resignation.key,
  myExitStatus: E.myExitStatus.key,
  workHandover: E.workHandover.key,
  assetHandover: E.assetHandover.key,
  feedbackForm: E.feedbackForm.key,
  openOpportunities: E.openOpportunities.key,
  myCareerApplications: E.myCareerApplications.key,
  myCareerReferrals: E.myCareerReferrals.key,
  assets: E.myAssets.key,
  emsAgent: E.emsAgent.key,
  documents: E.myDocuments.key,
  claims: E.expenseClaims.key,
  performance: E.goalsAndReviews.key,
  training: E.learning.key,
  tickets: E.helpdesk.key,
  surveys: E.mySurveys.key,
  loans: E.loansAndAdvances.key,
  loansAvailable: E.loansAvailable.key,
  loansApplications: E.loansApplications.key,
  loansActive: E.loansActive.key,
  loansStatement: E.loansStatement.key,
  investment: E.investmentDeclaration.key,
});

export const HR_TEAM_SECTIONS = teamSections({
  attendance: A.teamAttendance.key,
  leaveApprovals: A.leaveApprovals.key,
  attendanceApprovals: A.attendanceApprovals.key,
  resignationApprovals: A.resignationApprovals.key,
  loanApprovals: A.loanApprovals.key,
  teamPerformance: A.teamPerformance.key,
  teamTraining: A.teamTraining.key,
});

/** EMS leaves — nested under one module so ModuleWorkspaceNav shows Payroll-style top tabs. */
export const EMS_MODULE_SECTIONS: NavSections = [
  {
    key: 'ems',
    label: 'EMS',
    items: [
      { key: 'ems.dashboard', label: 'EMS Dashboard' },
      { key: 'ems.activity', label: 'Employee Activity' },
      { key: 'ems.employee-access', label: 'Employee Access' },
      { key: 'ems.devices', label: 'Device Management' },
      { key: 'ems.screenshots', label: 'Screenshots' },
      { key: 'ems.usage', label: 'Application & Website Usage' },
      { key: 'ems.reports', label: 'Reports & Analytics' },
      { key: 'ems.settings', label: 'Settings' },
    ],
  },
];

/**
 * EMS zone: one sidebar entry ("EMS"); child leaves render as content-area top tabs
 * (same ModuleWorkspaceNav pattern as Global Payroll).
 * useNavigation still filters leaves via the EMS menu API.
 */
export const EMS_SECTION = asZone('ems', 'EMS', EMS_MODULE_SECTIONS);

export const MEMBER_ZONES: NavSections = [
  asZone('my-space', 'My Space', MEMBER_MY_SPACE),
  EMS_SECTION,
];

export const HR_ZONES: NavSections = [
  asZone('my-space', 'My Space', MEMBER_MY_SPACE),
  asZone('team', 'Team', HR_TEAM_SECTIONS),
  asZone('people', 'People', PEOPLE_SECTIONS),
  // Dual entry: Settings (incl. Time Masters Configuration|Setup) + Workplace Settings hub.
  asZone('settings', 'Settings', SETTINGS_SECTIONS),
  EMS_SECTION,
];

/** Old `menu.ts` leaf labels that Super Admin / HR Admin must still show. */
export const OLD_SA_LEAF_LABELS = [
  'Time & Leave',
  'My Attendance',
  'My Leave',
  'My Payslips',
  'Team Attendance',
  'Leave Approvals',
  'Attendance Approvals',
  'Employees',
  'Organization Chart',
  'Feedback Forms',
  'Employee Offboarding',
  'Asset Handover',
  'Final Settlement',
  'Approver Configuration',
  'Exit Documents',
  'Terms & Conditions',
  'Quizzes',
  'Templates',
  'Candidate Invitations',
  'Assign Assets',
  'Attendance History',
  'Leave Balances',
  'Biometric Devices',
  'Vendor Biometric Punches',
  'Blue Collar Employees',
  'Regularization',
  'Reports',
  'Company Profile',
  'Departments',
  'Designations',
  'Shifts',
  'Holidays',
  'Leave Policy',
  'Attendance Policy',
  'Location',
  'Department',
  'Leave Policy Mapping',
  'Attendance Policy Mapping',
  'Users',
  'Roles',
  'Permissions',
  'Email Templates',
  'SMS Templates',
  'Notification Rules',
  'Lookup Categories',
  'Lookup Values',
  'Announcements',
  'Integrations',
  'Audit Logs',
] as const;

export const FORBIDDEN_SIDEBAR_LABELS = [
  'Ask AI',
  'Billing',
  'Forecasts',
  'Impersonat',
  'Field security',
  'incomplete',
  'Holiday List',
  'Apply Leave',
  'Attendance Calendar',
  'Payslips & Tax',
  'Policies & Announcements',
];
