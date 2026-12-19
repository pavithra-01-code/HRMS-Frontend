import { emptyDirectoryQuery, employeesApi, type DirectoryQuery } from '@/services/hrms/employees';
import type { CsvColumn } from '@/utils/export/exportCsv';
import { exportCsv } from '@/utils/export/exportCsv';

import { EMPLOYEE_STATUS_META, EMPLOYMENT_TYPE_LABELS } from '../constants/employee.constants';
import type { Employee } from '../types/employee.types';

const EXPORT_COLUMNS: CsvColumn<Employee>[] = [
  { header: 'Code', value: (e) => e.code },
  { header: 'Name', value: (e) => e.fullName },
  { header: 'Work email', value: (e) => e.workEmail },
  { header: 'Department', value: (e) => e.departmentName },
  { header: 'Designation', value: (e) => e.designation },
  { header: 'Employment type', value: (e) => EMPLOYMENT_TYPE_LABELS[e.employmentType] },
  { header: 'Status', value: (e) => EMPLOYEE_STATUS_META[e.status].label },
  { header: 'Date of joining', value: (e) => e.dateOfJoining },
];

export function exportEmployees(employees: readonly Employee[]): void {
  exportCsv('employees.csv', employees, EXPORT_COLUMNS);
}

/** Same Excel workbook HRMS_OLD downloads from GET /api/v1/employees/export. */
export async function downloadEmployeeWorkbook(query: DirectoryQuery = emptyDirectoryQuery()) {
  const response = await employeesApi.export(query);
  const blob = response.data instanceof Blob ? response.data : new Blob([response.data as BlobPart]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'employees.xlsx';
  link.click();
  URL.revokeObjectURL(url);
}
