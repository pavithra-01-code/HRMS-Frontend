import type { DepartmentIcon } from '@/components/common/departmentIcons';
import type { ListParams } from '@/types/api/api.types';
import type { EmployeeRef, ID, MonthTrend } from '@/types/common/common.types';

import type { EmployeeStatus, EmploymentType, WorkMode } from '../constants/employee.constants';

export interface Employee {
  id: ID;
  code: string;
  firstName: string;
  lastName: string;
  fullName: string;
  workEmail: string;
  personalEmail?: string;
  phone?: string;
  departmentId: ID;
  departmentName: string;
  designation: string;
  employmentType: EmploymentType;
  workMode?: WorkMode;
  status: EmployeeStatus;
  /** Minutes logged so far this week, joined in from attendance by the directory endpoint. */
  weekWorkedMinutes?: number;
  /** yyyy-MM-dd */
  dateOfJoining: string;
  bloodGroup?: string;
  /** Present only when the user holds employee.view-salary. */
  salary?: number;
  avatarUrl?: string;
  customFields: Record<string, unknown>;
}

export interface EmployeeListParams extends ListParams {
  status?: EmployeeStatus;
  departmentId?: ID;
}

export interface Department {
  id: ID;
  name: string;
  icon?: DepartmentIcon;
}

export interface EmployeeStatsParams {
  departmentId?: ID;
}

export interface EmployeeStats {
  total: number;
  active: number;
  onProbation: number;
  joinedThisMonth: number;
  /** Headcount change against a month ago, in percent. */
  totalChange: number;
  /** Daily headcount this month against last month. */
  headcountTrend: MonthTrend;
  /** Month-end headcount Jan–Dec: this year (null for months still ahead) and last year. */
  growth: Array<{ month: string; thisYear: number | null; lastYear: number }>;
  byDepartment: Array<{ departmentId: ID; department: string; count: number }>;
  byEmploymentType: Array<{ type: EmploymentType; count: number }>;
  byWorkMode: Array<{ mode: WorkMode; count: number }>;
  recentJoiners: Array<EmployeeRef & { designation: string; dateOfJoining: string }>;
}
