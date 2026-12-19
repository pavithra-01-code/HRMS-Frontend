import type { DepartmentIcon } from '@/components/common/departmentIcons';
import type { EmployeeRef, ID } from '@/types/common/common.types';

import type {
  CompanySize,
  Currency,
  DepartmentStatus,
  Industry,
} from '../constants/orgSettings.constants';

export interface CompanyProfile {
  displayName: string;
  legalName: string;
  industry: Industry;
  companySize: CompanySize;
  website: string;
  /** 1 = January. */
  fiscalYearStartMonth: number;
  currency: Currency;
  updatedAt: string;
  updatedBy: string;
}

export type CompanyProfilePayload = Omit<CompanyProfile, 'updatedAt' | 'updatedBy'>;

export interface DepartmentHead extends EmployeeRef {
  designation: string;
}

export interface OrgDepartment {
  id: ID;
  name: string;
  code: string;
  icon: DepartmentIcon;
  head?: DepartmentHead;
  parentId?: ID;
  /** People whose department this is (not counting sub-departments). */
  headcount: number;
  costCentre: string;
  status: DepartmentStatus;
}

export interface GradeBand {
  id: ID;
  code: string;
  name: string;
  /** 1 for the most junior band. */
  level: number;
  designations: string[];
  /** Annual CTC range in the company currency. */
  minCtc: number;
  maxCtc: number;
  headcount: number;
}

export interface OrgSettingsOverview {
  profile: CompanyProfile;
  departments: OrgDepartment[];
  grades: GradeBand[];
  /** People who can head a department. */
  people: DepartmentHead[];
}

export interface DepartmentPayload {
  name: string;
  code: string;
  icon: DepartmentIcon;
  headId?: ID;
  parentId?: ID;
  costCentre: string;
}

export interface DepartmentStatusPayload {
  status: DepartmentStatus;
}

export interface GradePayload {
  code: string;
  name: string;
  designations: string[];
  minCtc: number;
  maxCtc: number;
}
