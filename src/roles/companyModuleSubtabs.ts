/**
 * Sub-tabs drawn inside a screen's page (not in the sidebar), shown under that screen in
 * Access Control → Modules. Keyed by screen switch id (`<moduleKey>.<slug>`, see
 * moduleScreenGroups). Shared code cannot import feature modules, so the names are kept here:
 * update this list when a page adds, renames or removes one of its tabs.
 *
 * A sub-tab with an `id` can be switched off; the page hides it and everything under it
 * (see useSubtabSwitches). `key` is the value the page itself uses for that tab.
 */
export interface ModuleSubtab {
  label: string;
  /** The page's own key for this tab (URL / state value). */
  key?: string;
  /** Saved switch id, `<moduleKey>.<slug>`; absent = listed only, cannot be switched off. */
  id?: string;
  children?: readonly ModuleSubtab[];
}

/** Loan & Advance Policies tabs (LoanPoliciesPage), switch ids under `moduleKey`. */
function loanPolicyTabs(moduleKey: string): readonly ModuleSubtab[] {
  const tab = (key: string, label: string, slug: string): ModuleSubtab => ({
    key,
    label,
    id: `${moduleKey}.loan-${slug}`,
  });
  return [
    tab('policies', 'Loan Policies', 'policies'),
    tab('simulator', 'Policy Simulator', 'simulator'),
    tab('disbursement', 'Disbursement Queue', 'disbursement'),
    tab('recovery', 'Payroll Recovery Preview', 'recovery'),
    tab('reconciliation', 'Reconciliation & Ledger', 'reconciliation'),
    tab('reports', 'Reports', 'reports'),
    tab('audit', 'Audit Log', 'audit'),
  ];
}

const gp = (key: string, label: string, children?: readonly ModuleSubtab[]): ModuleSubtab => ({
  key,
  label,
  id: `global-payroll.setup-${key}`,
  ...(children ? { children } : {}),
});

/** Global Payroll → Payroll Setup (modules/global-payroll/constants/payrollSetup.constants.ts). */
const GLOBAL_PAYROLL_SETUP: readonly ModuleSubtab[] = [
  gp('company-country', 'Company & Country Setup', [
    gp('organization', 'Organization'),
    gp('legal-entities', 'Legal Entities'),
    gp('country-packs', 'Country Packs'),
  ]),
  gp('payroll-setup', 'Payroll Setup', [
    gp('global-components', 'Global Components'),
    gp('statutory-rules', 'Statutory Rules'),
    gp('formula-builder', 'Formula Builder'),
    gp('loan-advance-policies', 'Loan & Advance Policies', loanPolicyTabs('global-payroll')),
  ]),
  // One-step sections: the section and its step share a key and a switch.
  gp('salary-structures', 'Salary Structures'),
  gp('employee-payroll-setup', 'Employee Payroll Setup'),
  gp('document-configuration', 'Document Configuration', [
    gp('payslip-templates', 'Payslip Templates'),
  ]),
];

const ems = (key: string, label: string): ModuleSubtab => ({
  key,
  label,
  id: `ems.settings-${key}`,
});

export const SCREEN_SUBTABS: Readonly<Record<string, readonly ModuleSubtab[]>> = {
  'global-payroll.payroll-setup': GLOBAL_PAYROLL_SETUP,
  'payroll.loan-and-advance-policies': loanPolicyTabs('payroll'),
  // modules/ems/pages/EmsSettingsPage.tsx
  'ems.settings': [
    ems('general', 'General'),
    ems('agent', 'Agent Configuration'),
    ems('enrollment', 'Enrollment'),
    ems('monitoring', 'Monitoring Policy'),
    ems('visibility', 'Who Can See'),
    ems('retention', 'Data Retention'),
    ems('health', 'Integration Health'),
  ],
  // roles/super-admin/access/AccessControlWorkspace.tsx — listed only: never switched off, so
  // nobody can hide the Modules page they need to undo it.
  'access.access-control': [
    { label: 'Users' },
    { label: 'Roles & Permissions' },
    { label: 'Permission Catalogue' },
    { label: 'Modules' },
  ],
};

/** Total sub-tabs (all levels) under a screen. */
export function countSubtabs(items: readonly ModuleSubtab[] | undefined): number {
  return (items ?? []).reduce((sum, item) => sum + 1 + countSubtabs(item.children), 0);
}

function walk(
  items: readonly ModuleSubtab[] | undefined,
  visit: (item: ModuleSubtab, ancestors: readonly ModuleSubtab[]) => void,
  ancestors: readonly ModuleSubtab[] = [],
) {
  for (const item of items ?? []) {
    visit(item, ancestors);
    walk(item.children, visit, [...ancestors, item]);
  }
}

/** Every switchable sub-tab id, across all screens. */
export function allSubtabIds(): string[] {
  const ids: string[] = [];
  for (const items of Object.values(SCREEN_SUBTABS)) {
    walk(items, (item) => {
      if (item.id) ids.push(item.id);
    });
  }
  return ids;
}

/** Display name of a sub-tab switch id, if it is one. */
export function subtabLabel(id: string): string | undefined {
  let found: string | undefined;
  for (const items of Object.values(SCREEN_SUBTABS)) {
    walk(items, (item) => {
      if (!found && item.id === id) found = item.label;
    });
  }
  return found;
}

/**
 * Whether a page tab is on: it and every sub-tab above it must be on.
 * @param isOn switch id → on/off (unsaved switches are on).
 */
export function subtabOn(
  screenId: string,
  pageKey: string,
  isOn: (id: string) => boolean,
): boolean {
  let result: boolean | undefined;
  walk(SCREEN_SUBTABS[screenId], (item, ancestors) => {
    if (result !== undefined || item.key !== pageKey) return;
    result = [...ancestors, item].every((node) => !node.id || isOn(node.id));
  });
  // Tabs this list does not know about stay visible.
  return result ?? true;
}
