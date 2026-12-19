import type { EmployeePreviewData } from '../components/EmployeePreviewDialog';
import type { Employee } from '../types/employee.types';

function yearsFromJoining(dateOfJoining: string): string {
  const joined = new Date(`${dateOfJoining}T00:00:00`);
  const years = Math.max(
    1,
    Math.floor((Date.now() - joined.getTime()) / (365.25 * 86_400_000)),
  );
  return `${years}+ Yrs`;
}

function previewStatus(employee: Employee): EmployeePreviewData['status'] {
  return employee.status === 'ON_LEAVE' ? 'On leave' : 'Active';
}

export function employeeToPreviewData(employee: Employee): EmployeePreviewData {
  return {
    fullName: employee.fullName,
    avatarUrl: employee.avatarUrl ?? '',
    employeeId: employee.id,
    code: employee.code,
    designation: employee.designation,
    city: 'Chennai, Tamil Nadu',
    office: `${employee.departmentName} · Head Office`,
    experience: yearsFromJoining(employee.dateOfJoining),
    status: previewStatus(employee),
    email: employee.workEmail,
    phone: employee.phone,
  };
}

export type EmployeePreviewSeed = {
  fullName: string;
  avatarUrl?: string;
  employeeId?: string;
  code?: string;
  designation?: string;
  email?: string;
  phone?: string;
  status?: EmployeePreviewData['status'];
};

export function seedToPreviewData(seed: EmployeePreviewSeed): EmployeePreviewData | null {
  if (!seed.employeeId || !seed.code) return null;

  const first = seed.fullName.split(' ')[0]?.toLowerCase() ?? 'user';
  const years = 3 + (seed.code.charCodeAt(seed.code.length - 1) % 10);

  return {
    fullName: seed.fullName,
    avatarUrl: seed.avatarUrl ?? '',
    employeeId: seed.employeeId,
    code: seed.code,
    designation: seed.designation ?? 'Employee',
    city: 'Chennai, Tamil Nadu',
    office: 'Head Office · Guindy',
    experience: `${years}+ Yrs`,
    status: seed.status ?? 'Active',
    email: seed.email ?? `${first}@demo.com`,
    phone: seed.phone ?? '+91 98400 12345',
  };
}
