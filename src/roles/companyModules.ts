import {
  Activity,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarCog,
  CalendarDays,
  Globe2,
  HandCoins,
  Laptop,
  LogOut,
  Receipt,
  Settings2,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import { screensOfNavGroup } from './hrmsOldSidebar';
// Loads every role definition, so the menus of all roles have been built (and recorded) first.
import { ROLE_REGISTRY } from './roleRegistry';

export type ModuleArea = 'My Space' | 'Team' | 'People' | 'Settings' | 'EMS';

/**
 * Modules a company can switch off from Access Control → Modules. Each key is a sidebar group key
 * (see hrmsOldSidebar.ts) and must match CompanyModuleCatalog on the API.
 * Switching a module off hides it for every role; nothing is deleted.
 */
export interface CompanyModuleMeta {
  key: string;
  label: string;
  area: ModuleArea;
  description: string;
  icon: LucideIcon;
  /** Locked modules cannot be switched off (kept in step with the API). */
  locked?: boolean;
  /** Extra URL prefixes owned by the module (screens reached from its tabs, not the sidebar). */
  pathPrefixes?: readonly string[];
  /** Shown before switching the module off: what else still relies on it. */
  offWarning?: string;
}

export const MODULE_AREAS: readonly ModuleArea[] = [
  'My Space',
  'Team',
  'People',
  'Settings',
  'EMS',
];

export const COMPANY_MODULES: readonly CompanyModuleMeta[] = [
  // My Space (every employee)
  {
    key: 'time',
    label: 'Time & Leave',
    area: 'My Space',
    description: 'My Attendance and My Leave for every employee.',
    icon: CalendarDays,
  },
  {
    key: 'pay',
    label: 'My Payslips',
    area: 'My Space',
    description: 'Employees view and download their payslips.',
    icon: Receipt,
  },
  {
    key: 'workplace-tools',
    label: 'Workplace Tools',
    area: 'My Space',
    description: 'My Assets and the EMS Agent download.',
    icon: Laptop,
  },
  {
    key: 'internal-careers',
    label: 'Internal Careers',
    area: 'My Space',
    description: 'Open opportunities, internal applications and referrals.',
    icon: Briefcase,
  },
  {
    key: 'loans',
    label: 'My Loans & Advances',
    area: 'My Space',
    description: 'Employees apply for loans and track active loans and statements.',
    icon: HandCoins,
    offWarning: 'Loans already approved keep their payroll deductions.',
  },
  {
    key: 'offboard',
    label: 'Offboard',
    area: 'My Space',
    description: 'Employees request exit and complete handover, feedback and exit documents.',
    icon: LogOut,
  },
  // Team (managers, team leads, HR)
  {
    key: 'team-attendance',
    label: 'Team Attendance',
    area: 'Team',
    description: "Managers see their team's attendance.",
    icon: UserCheck,
  },
  {
    key: 'team-approvals',
    label: 'Approvals',
    area: 'Team',
    description: 'Leave, attendance, offboarding and loan approvals.',
    icon: BadgeCheck,
    offWarning:
      'Pending requests cannot be approved or rejected while Approvals is off, because these screens are where that happens.',
  },
  // People (HR)
  {
    key: 'recruitment',
    label: 'Recruitment',
    area: 'People',
    description: 'Job requisitions, applicants, interviews and offers (ATS).',
    icon: Briefcase,
  },
  {
    key: 'onboard',
    label: 'Onboard',
    area: 'People',
    description: 'Pre-hire setup, candidate invitations and asset assignment.',
    icon: UserPlus,
  },
  {
    key: 'global-onboarding',
    label: 'Global Onboarding',
    area: 'People',
    description: 'Configurable multi-country onboarding packs and tracker.',
    icon: Globe2,
  },
  {
    key: 'workforce',
    label: 'Workforce',
    area: 'People',
    description: 'Employee directory and organisation chart.',
    icon: Users,
    locked: true,
  },
  {
    key: 'time-ops',
    label: 'Time Operations',
    area: 'People',
    description: 'Attendance history, leave balances, biometrics and blue-collar workforce.',
    icon: CalendarClock,
  },
  {
    key: 'payroll',
    label: 'Payroll',
    area: 'People',
    description: 'India payroll: configuration, employee setup, payroll runs and payslips.',
    icon: Wallet,
    pathPrefixes: ['/ops/payroll'],
    offWarning:
      'Global Payroll copies India components from Payroll → Configuration. Turn Payroll back on if you need to change those settings and sync again. Loan & Advance Policies stays available in Global Payroll → Payroll Setup.',
  },
  {
    key: 'global-payroll',
    label: 'Global Payroll',
    area: 'People',
    description: 'Multi-country payroll setup, run desk, payslips and loan policies.',
    icon: Globe2,
    locked: true,
  },
  {
    key: 'offboarding',
    label: 'Offboarding',
    area: 'People',
    description: 'Exits, asset handover, feedback forms and final settlement.',
    icon: LogOut,
  },
  // Settings
  {
    key: 'organization',
    label: 'Organization',
    area: 'Settings',
    description: 'Company profile, departments and designations.',
    icon: Building2,
  },
  {
    key: 'access',
    label: 'Access Control',
    area: 'Settings',
    description: 'Users, roles, permissions and these module switches.',
    icon: Shield,
    locked: true,
  },
  {
    key: 'time-masters',
    label: 'Time Masters',
    area: 'Settings',
    description: 'Shifts, holidays, breaks, leave and attendance policies and their mapping.',
    icon: CalendarCog,
  },
  {
    key: 'system',
    label: 'System',
    area: 'Settings',
    description:
      'Email and SMS templates, notification rules, lookups, announcements and audit logs.',
    icon: Settings2,
  },
  // EMS
  {
    key: 'ems',
    label: 'EMS',
    area: 'EMS',
    description: 'Employee monitoring: activity, devices, screenshots, usage and reports.',
    icon: Activity,
  },
];

export interface ModuleScreen {
  key: string;
  label: string;
  /** Heading the screen sits under in the menu (e.g. Time Masters → Configuration). */
  section?: string;
}

let screensCache: Readonly<Record<string, readonly ModuleScreen[]>> | undefined;

/** Screens listed under each module's sidebar group, across every role's menu. */
export function moduleScreens(): Readonly<Record<string, readonly ModuleScreen[]>> {
  if (!screensCache) {
    void ROLE_REGISTRY; // keep the import: role menus must be built before reading them
    screensCache = Object.fromEntries(
      COMPANY_MODULES.map((module) => [module.key, screensOfNavGroup(module.key)]),
    );
  }
  return screensCache;
}

/** Modules whose screens cannot be switched off one by one (kept in step with the API). */
const SCREENS_LOCKED = new Set(['access']);

/** One switchable screen inside a module: the same menu name across roles shares one switch. */
export interface ModuleScreenGroup {
  /** Saved switch key, `<moduleKey>.<slug of the menu name>`, e.g. `time.my-leave`. */
  id: string;
  label: string;
  /** Every role's screen key listed under this name (HR, manager and team lead differ). */
  keys: readonly string[];
  /** Menu heading the screen sits under, when the module groups its screens. */
  section?: string;
}

const slug = (label: string) =>
  label
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');

let groupsCache: Readonly<Record<string, readonly ModuleScreenGroup[]>> | undefined;

/** Screens of each module grouped by menu name, with the key their switch is saved under. */
export function moduleScreenGroups(): Readonly<Record<string, readonly ModuleScreenGroup[]>> {
  if (!groupsCache) {
    groupsCache = Object.fromEntries(
      COMPANY_MODULES.map((module) => {
        const byLabel = new Map<string, { keys: string[]; section?: string }>();
        for (const screen of moduleScreens()[module.key] ?? []) {
          const entry = byLabel.get(screen.label) ?? { keys: [], section: screen.section };
          entry.keys.push(screen.key);
          byLabel.set(screen.label, entry);
        }
        return [
          module.key,
          [...byLabel].map(([label, entry]) => ({
            id: `${module.key}.${slug(label)}`,
            label,
            keys: entry.keys,
            section: entry.section,
          })),
        ];
      }),
    );
  }
  return groupsCache;
}

/** Whether a module's screens can be switched one by one. */
export const canSwitchScreens = (moduleKey: string) => !SCREENS_LOCKED.has(moduleKey);

const matches = (pathname: string, path: string) =>
  pathname === path || pathname.startsWith(`${path}/`);

/** What is switched off at a URL: a whole module, or one screen inside a module that is on. */
export interface SwitchedOff {
  kind: 'module' | 'screen';
  /** Module key, or the screen switch id. */
  key: string;
  label: string;
  module: CompanyModuleMeta;
}

export interface ModuleAccess {
  /** Module keys switched off for this company. */
  disabled: ReadonlySet<string>;
  /** Screen switch ids (`<moduleKey>.<slug>`) switched off for this company. */
  disabledScreens: ReadonlySet<string>;
  /** Sidebar keys to hide: the module groups (`nav.<key>`) and their screens. */
  hiddenNavKeys: ReadonlySet<string>;
  /** The switched-off module or screen that owns this URL, if any. */
  moduleForPath: (pathname: string) => SwitchedOff | undefined;
}

/**
 * Works out what to hide for the switched-off modules and screens. A screen that is also listed
 * under a module or screen switch that is still on (or anywhere outside these modules) stays
 * reachable.
 * @param disabledKeys switched-off module keys and screen switch ids.
 * @param pathOf screen key → route path, for the screens the user can open.
 */
export function moduleAccess(
  disabledKeys: Iterable<string>,
  pathOf: (screenKey: string) => string | undefined,
): ModuleAccess {
  const keys = [...disabledKeys];
  const disabled = new Set(
    keys.filter((key) => COMPANY_MODULES.some((module) => module.key === key && !module.locked)),
  );
  const disabledScreens = new Set(
    keys.filter((key) =>
      COMPANY_MODULES.some(
        (module) =>
          canSwitchScreens(module.key) &&
          (moduleScreenGroups()[module.key] ?? []).some((group) => group.id === key),
      ),
    ),
  );
  const groupOn = (module: CompanyModuleMeta, group: ModuleScreenGroup) =>
    !disabled.has(module.key) && !disabledScreens.has(group.id);

  const enabledScreens = new Set(
    COMPANY_MODULES.flatMap((module) =>
      (moduleScreenGroups()[module.key] ?? [])
        .filter((group) => groupOn(module, group))
        .flatMap((group) => group.keys),
    ),
  );
  const hiddenNavKeys = new Set<string>();
  const blocked: { off: SwitchedOff; path: string }[] = [];
  const allowed: string[] = [];

  for (const module of COMPANY_MODULES) {
    const moduleOff = disabled.has(module.key);
    const groups = moduleScreenGroups()[module.key] ?? [];
    if (moduleOff) hiddenNavKeys.add(`nav.${module.key}`);
    for (const group of groups) {
      if (groupOn(module, group)) {
        for (const key of group.keys) {
          const path = pathOf(key);
          if (path) allowed.push(path);
        }
        continue;
      }
      const off: SwitchedOff = moduleOff
        ? { kind: 'module', key: module.key, label: module.label, module }
        : { kind: 'screen', key: group.id, label: group.label, module };
      for (const key of group.keys) {
        if (enabledScreens.has(key)) continue;
        hiddenNavKeys.add(key);
        const path = pathOf(key);
        if (path) blocked.push({ off, path });
      }
    }
    if (moduleOff) {
      const off: SwitchedOff = { kind: 'module', key: module.key, label: module.label, module };
      for (const prefix of module.pathPrefixes ?? []) blocked.push({ off, path: prefix });
    }
  }

  return {
    disabled,
    disabledScreens,
    hiddenNavKeys,
    moduleForPath: (pathname) => {
      if (blocked.length === 0) return undefined;
      // The most specific path wins; on a tie, a screen that is still on wins.
      const allowedLength = Math.max(
        -1,
        ...allowed.filter((path) => matches(pathname, path)).map((path) => path.length),
      );
      const hit = blocked
        .filter((entry) => matches(pathname, entry.path) && entry.path.length > allowedLength)
        .sort((a, b) => b.path.length - a.path.length)[0];
      return hit?.off;
    },
  };
}
