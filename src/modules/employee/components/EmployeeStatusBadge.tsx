import { StatusBadge } from '@/components/common/StatusBadge';

import { EMPLOYEE_STATUS_META, type EmployeeStatus } from '../constants/employee.constants';

interface EmployeeStatusBadgeProps {
  status: EmployeeStatus;
  className?: string;
}

export function EmployeeStatusBadge({ status, className }: EmployeeStatusBadgeProps) {
  const { label, tone } = EMPLOYEE_STATUS_META[status];
  return <StatusBadge label={label} tone={tone} className={className} />;
}
