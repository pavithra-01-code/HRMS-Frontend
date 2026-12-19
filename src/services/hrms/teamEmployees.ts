import { apiGet } from './client';

export type TeamEmployeeRow = {
  id: string;
  employeeCode: string;
  fullName: string;
  department: string;
  designation: string;
  employmentStatus: string;
  isActive: boolean;
};

export const teamEmployeesApi = {
  list: (search?: string) =>
    apiGet<TeamEmployeeRow[]>(
      `/api/v1/team/employees${search ? `?search=${encodeURIComponent(search)}` : ''}`,
    ),
};
