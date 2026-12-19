import type { Employee } from '../types/employee.types';

/** Employee-owned file types tracked on the document library. */
export const PROFILE_FILE_CATEGORIES = ['IDENTITY', 'CONTRACT', 'LETTER'] as const;

const FILE_SECTIONS: Record<(typeof PROFILE_FILE_CATEGORIES)[number], string> = {
  IDENTITY: 'Identity document',
  CONTRACT: 'Contract',
  LETTER: 'Letter',
};

export interface ProfileCompletionRules {
  isEnabled: (field: string) => boolean;
  customFields: readonly { key: string; label?: string; section?: string }[];
}

export interface ProfileCompletion {
  percent: number;
  /** Sections that still have an empty field or a missing file. */
  incomplete: string[];
}

function filled(value: unknown) {
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return Number.isFinite(value);
  return value !== undefined && value !== null;
}

function customSection(field: { key: string; label?: string; section?: string }) {
  if (field.section === 'personal') return 'Personal information';
  if (field.section === 'job') return 'Job & department';
  const label = field.label?.trim();
  return label && label.length > 0 ? label : field.key;
}

interface Check {
  section: string;
  done: boolean;
}

function profileChecks(
  employee: Employee,
  rules: ProfileCompletionRules,
  ownedFileCategories?: ReadonlySet<string>,
) {
  const checks: Check[] = [
    { section: 'Basic information', done: filled(employee.firstName) },
    { section: 'Basic information', done: filled(employee.lastName) },
    { section: 'Job & department', done: filled(employee.workEmail) },
    { section: 'Job & department', done: filled(employee.departmentId) },
    { section: 'Job & department', done: filled(employee.designation) },
    { section: 'Employment information', done: filled(employee.employmentType) },
    { section: 'Employment information', done: filled(employee.dateOfJoining) },
    { section: 'Profile photo', done: filled(employee.avatarUrl) },
    { section: 'Employment information', done: filled(employee.workMode) },
  ];

  const optional: Array<[field: string, section: string, value: unknown]> = [
    ['phone', 'Contact information', employee.phone],
    ['personalEmail', 'Contact information', employee.personalEmail],
    ['bloodGroup', 'Personal information', employee.bloodGroup],
  ];
  for (const [field, section, value] of optional) {
    if (rules.isEnabled(field)) checks.push({ section, done: filled(value) });
  }

  if (rules.isEnabled('salary') && employee.salary !== undefined) {
    checks.push({ section: 'Compensation', done: filled(employee.salary) });
  }

  for (const field of rules.customFields) {
    checks.push({ section: customSection(field), done: filled(employee.customFields[field.key]) });
  }

  if (ownedFileCategories) {
    for (const category of PROFILE_FILE_CATEGORIES) {
      checks.push({ section: FILE_SECTIONS[category], done: ownedFileCategories.has(category) });
    }
  }

  return checks;
}

/** Percent and the incomplete sections, from the same set of profile checks. */
export function profileCompletionReport(
  employee: Employee,
  rules: ProfileCompletionRules,
  ownedFileCategories?: ReadonlySet<string>,
): ProfileCompletion {
  const checks = profileChecks(employee, rules, ownedFileCategories);
  const incomplete: string[] = [];
  for (const check of checks) {
    if (check.done || incomplete.includes(check.section)) continue;
    incomplete.push(check.section);
  }
  if (checks.length === 0) return { percent: 0, incomplete };
  const done = checks.filter((check) => check.done).length;
  return { percent: Math.round((done / checks.length) * 100), incomplete };
}

/**
 * Share of the employee's profile that is filled in.
 * File categories are included only when the document library has been loaded.
 */
export function profileCompletion(
  employee: Employee,
  rules: ProfileCompletionRules,
  ownedFileCategories?: ReadonlySet<string>,
) {
  return profileCompletionReport(employee, rules, ownedFileCategories).percent;
}
