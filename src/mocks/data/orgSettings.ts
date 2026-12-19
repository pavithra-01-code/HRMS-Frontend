import type { DepartmentIcon } from '@/components/common/departmentIcons';
import type { Employee } from '@/modules/employee/types/employee.types';
import type {
  CompanyProfile,
  DepartmentHead,
  GradeBand,
  OrgDepartment,
} from '@/modules/organization/types/orgSettings.types';
import { bandFor } from '@/modules/organization/utils/orgSettings';

import { HR_SIGNER_NAME } from './documents';
import { toEmployeeRef } from './employees';
import { rosterEmployees } from './shifts';

const MANAGER_PATTERN = /manager|lead/i;

export function createCompanyProfile(): CompanyProfile {
  return {
    displayName: 'Aetram',
    legalName: 'Aetram Technologies Pvt Ltd',
    industry: 'SAAS',
    companySize: 'MEDIUM',
    website: 'https://www.aetram.com',
    fiscalYearStartMonth: 4,
    currency: 'INR',
    updatedAt: '2026-04-02T10:15:00.000Z',
    updatedBy: HR_SIGNER_NAME,
  };
}

export const toDepartmentHead = (employee: Employee): DepartmentHead => ({
  ...toEmployeeRef(employee),
  designation: employee.designation,
});

interface DepartmentSeed {
  id: string;
  name: string;
  code: string;
  icon: DepartmentIcon;
  costCentre: string;
  parentId?: string;
  /** Sub-departments take the parent's people with these designations. */
  designations?: string[];
  archived?: boolean;
}

const DEPARTMENT_SEEDS: DepartmentSeed[] = [
  { id: 'dep-eng', name: 'Engineering', code: 'ENG', icon: 'code', costCentre: 'CC-1100' },
  {
    id: 'dep-eng-qe',
    name: 'Quality Engineering',
    code: 'QE',
    icon: 'quality',
    costCentre: 'CC-1110',
    parentId: 'dep-eng',
    designations: ['QA Engineer'],
  },
  { id: 'dep-prd', name: 'Product', code: 'PRD', icon: 'product', costCentre: 'CC-1200' },
  {
    id: 'dep-prd-dsn',
    name: 'Design & Research',
    code: 'DSN',
    icon: 'design',
    costCentre: 'CC-1210',
    parentId: 'dep-prd',
    designations: ['Product Designer', 'UX Researcher'],
  },
  { id: 'dep-sal', name: 'Sales', code: 'SAL', icon: 'deals', costCentre: 'CC-2100' },
  {
    id: 'dep-sal-isr',
    name: 'Inside Sales',
    code: 'ISR',
    icon: 'support',
    costCentre: 'CC-2110',
    parentId: 'dep-sal',
    designations: ['Sales Development Rep'],
  },
  { id: 'dep-mkt', name: 'Marketing', code: 'MKT', icon: 'campaigns', costCentre: 'CC-2200' },
  { id: 'dep-fin', name: 'Finance', code: 'FIN', icon: 'finance', costCentre: 'CC-3100' },
  { id: 'dep-ppl', name: 'People Operations', code: 'HR', icon: 'people', costCentre: 'CC-3200' },
  {
    id: 'dep-ppl-ta',
    name: 'Talent Acquisition',
    code: 'TA',
    icon: 'hiring',
    costCentre: 'CC-3210',
    parentId: 'dep-ppl',
    designations: ['Talent Partner'],
  },
  {
    id: 'dep-str',
    name: 'Corporate Strategy',
    code: 'STR',
    icon: 'strategy',
    costCentre: 'CC-3300',
  },
  {
    id: 'dep-adm',
    name: 'Admin & Facilities',
    code: 'ADM',
    icon: 'facilities',
    costCentre: 'CC-3400',
    archived: true,
  },
];

function membersOf(seed: DepartmentSeed, roster: readonly Employee[]): Employee[] {
  if (seed.parentId) {
    return roster.filter(
      (employee) =>
        employee.departmentId === seed.parentId &&
        (seed.designations ?? []).includes(employee.designation),
    );
  }
  const carvedOut = DEPARTMENT_SEEDS.filter((child) => child.parentId === seed.id).flatMap(
    (child) => child.designations ?? [],
  );
  return roster.filter(
    (employee) => employee.departmentId === seed.id && !carvedOut.includes(employee.designation),
  );
}

export function createOrgDepartments(): OrgDepartment[] {
  const roster = rosterEmployees();
  return DEPARTMENT_SEEDS.map((seed) => {
    const members = [...membersOf(seed, roster)].sort((a, b) =>
      a.dateOfJoining.localeCompare(b.dateOfJoining),
    );
    const head =
      members.find((employee) => MANAGER_PATTERN.test(employee.designation)) ?? members[0];
    return {
      id: seed.id,
      name: seed.name,
      code: seed.code,
      icon: seed.icon,
      head: head ? toDepartmentHead(head) : undefined,
      parentId: seed.parentId,
      headcount: members.length,
      costCentre: seed.costCentre,
      status: seed.archived ? 'ARCHIVED' : 'ACTIVE',
    };
  });
}

export function departmentHeadCandidates(): DepartmentHead[] {
  return rosterEmployees()
    .map(toDepartmentHead)
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
}

const GRADE_SEEDS: Omit<GradeBand, 'id' | 'headcount'>[] = [
  {
    code: 'G1',
    name: 'Associate',
    level: 1,
    designations: ['Sales Development Rep', 'HR Generalist', 'Accountant'],
    minCtc: 300_000,
    maxCtc: 600_000,
  },
  {
    code: 'G2',
    name: 'Professional',
    level: 2,
    designations: [
      'Software Engineer',
      'QA Engineer',
      'Marketing Specialist',
      'Content Strategist',
      'Account Executive',
    ],
    minCtc: 600_000,
    maxCtc: 1_000_000,
  },
  {
    code: 'G3',
    name: 'Senior Professional',
    level: 3,
    designations: [
      'Senior Software Engineer',
      'Product Designer',
      'UX Researcher',
      'Financial Analyst',
      'Talent Partner',
    ],
    minCtc: 1_000_000,
    maxCtc: 1_600_000,
  },
  {
    code: 'G4',
    name: 'Lead',
    level: 4,
    designations: ['Product Manager', 'Growth Manager', 'People Operations Lead'],
    minCtc: 1_600_000,
    maxCtc: 2_400_000,
  },
  {
    code: 'G5',
    name: 'Manager',
    level: 5,
    designations: ['Engineering Manager', 'Sales Manager', 'Finance Manager'],
    minCtc: 2_400_000,
    maxCtc: 3_600_000,
  },
  {
    code: 'G6',
    name: 'Senior Manager',
    level: 6,
    designations: ['Senior Engineering Manager', 'Head of Sales'],
    minCtc: 3_600_000,
    maxCtc: 5_000_000,
  },
  {
    code: 'G7',
    name: 'Director',
    level: 7,
    designations: ['Director of Engineering', 'Finance Controller'],
    minCtc: 5_000_000,
    maxCtc: 8_000_000,
  },
  {
    code: 'G8',
    name: 'Vice President & CXO',
    level: 8,
    designations: ['VP Engineering', 'Chief Executive Officer'],
    minCtc: 8_000_000,
    maxCtc: 15_000_000,
  },
];

/** Headcount per band from each person's annual CTC. */
export function gradeHeadcounts(grades: readonly GradeBand[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const employee of rosterEmployees()) {
    const band = bandFor(grades, employee.salary ?? 0);
    if (band) counts.set(band.id, (counts.get(band.id) ?? 0) + 1);
  }
  return counts;
}

export function createGradeBands(): GradeBand[] {
  const grades = GRADE_SEEDS.map((seed) => ({
    ...seed,
    id: `grade-${seed.code.toLowerCase()}`,
    headcount: 0,
  }));
  const counts = gradeHeadcounts(grades);
  return grades.map((grade) => ({ ...grade, headcount: counts.get(grade.id) ?? 0 }));
}
