import type { GradeBand, OrgDepartment } from '../types/orgSettings.types';

const PATH_SEPARATOR = ' › ';

/** True when making `parentId` the parent of `departmentId` would loop back on itself. */
export function wouldCreateCycle(
  departments: readonly OrgDepartment[],
  departmentId: string | undefined,
  parentId: string | undefined,
): boolean {
  if (!departmentId || !parentId) return false;
  const parentOf = new Map(departments.map((department) => [department.id, department.parentId]));
  let current: string | undefined = parentId;
  const seen = new Set<string>();
  while (current && !seen.has(current)) {
    if (current === departmentId) return true;
    seen.add(current);
    current = parentOf.get(current);
  }
  return false;
}

/** "Engineering › Platform Engineering". */
export function departmentPath(departments: readonly OrgDepartment[], departmentId: string) {
  const byId = new Map(departments.map((department) => [department.id, department]));
  const names: string[] = [];
  const seen = new Set<string>();
  let current = byId.get(departmentId);
  while (current && !seen.has(current.id)) {
    names.unshift(current.name);
    seen.add(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return names.join(PATH_SEPARATOR);
}

/** Parents first, each followed by its children, alphabetical within a level. */
export function sortAsTree(departments: readonly OrgDepartment[]): OrgDepartment[] {
  const ids = new Set(departments.map((department) => department.id));
  const children = new Map<string | undefined, OrgDepartment[]>();
  for (const department of departments) {
    const parent =
      department.parentId && ids.has(department.parentId) ? department.parentId : undefined;
    children.set(parent, [...(children.get(parent) ?? []), department]);
  }
  const ordered: OrgDepartment[] = [];
  const visit = (parent: string | undefined) => {
    const level = [...(children.get(parent) ?? [])].sort((a, b) => a.name.localeCompare(b.name));
    for (const department of level) {
      ordered.push(department);
      visit(department.id);
    }
  };
  visit(undefined);
  return ordered;
}

/** How wide a band is, as the max's premium over the min (%). */
export function bandSpread(band: Pick<GradeBand, 'minCtc' | 'maxCtc'>): number {
  if (band.minCtc <= 0) return 0;
  return Math.round(((band.maxCtc - band.minCtc) / band.minCtc) * 100);
}

/** The most junior band whose range contains `ctc`. */
export function bandFor(grades: readonly GradeBand[], ctc: number): GradeBand | undefined {
  return [...grades]
    .sort((a, b) => a.level - b.level)
    .find((band) => ctc >= band.minCtc && ctc <= band.maxCtc);
}

/** The fiscal year containing `today` for a year starting in `startMonth` (1 = January). */
export function fiscalYearRange(startMonth: number, today: Date) {
  const month = Math.min(12, Math.max(1, Math.round(startMonth)));
  const year = today.getMonth() + 1 >= month ? today.getFullYear() : today.getFullYear() - 1;
  const start = new Date(year, month - 1, 1);
  const end = new Date(year + 1, month - 1, 0);
  const label =
    month === 1 ? `FY ${year}` : `FY ${year}–${String((year + 1) % 100).padStart(2, '0')}`;
  return { start, end, label };
}

/** Splits "Engineer, Senior Engineer" into trimmed, de-duplicated names. */
export function parseList(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter((item) => {
      const key = item.toLowerCase();
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
