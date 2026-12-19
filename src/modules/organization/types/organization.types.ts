import type { EmployeeRef, ID } from '@/types/common/common.types';

import type { PositionStatus } from '../constants/organization.constants';

export interface OrgPerson extends EmployeeRef {
  designation: string;
  departmentId: ID;
  departmentName: string;
  /** Absent for the top of the organisation. */
  managerId?: ID;
  workEmail: string;
  phone?: string;
  location: string;
  /** yyyy-MM-dd */
  dateOfJoining: string;
}

export interface OrgChart {
  people: OrgPerson[];
}

export interface Position {
  id: ID;
  code: string;
  title: string;
  departmentId: ID;
  departmentName: string;
  grade: string;
  location: string;
  budgeted: number;
  holders: EmployeeRef[];
  status: PositionStatus;
}

export interface PositionsOverview {
  positions: Position[];
  grades: string[];
  locations: string[];
}

export interface PositionPayload {
  title: string;
  departmentId: ID;
  grade: string;
  location: string;
  budgeted: number;
}
