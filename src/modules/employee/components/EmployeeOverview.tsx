import type { Employee } from '../types/employee.types';
import { EmployeeProfileBody } from './EmployeeProfileBody';

/** Full employee record — shared E-12 profile layout. */
export function EmployeeOverview({ employee }: { employee: Employee }) {
  return (
    <EmployeeProfileBody
      employee={employee}
      fallbackName={employee.fullName}
      fallbackEmail={employee.workEmail}
      fallbackAvatar={employee.avatarUrl}
      demoFill={false}
    />
  );
}
