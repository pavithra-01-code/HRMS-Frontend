import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import type { Option } from '@/types/common/common.types';

import { EMPLOYEE_STATUSES, EMPLOYEE_STATUS_META } from '../constants/employee.constants';
import { useDepartmentOptions } from '../hooks/useDepartmentOptions';

const STATUS_OPTIONS: Option[] = EMPLOYEE_STATUSES.map((status) => ({
  value: status,
  label: EMPLOYEE_STATUS_META[status].label,
}));

interface EmployeeFiltersProps {
  status?: string;
  departmentId?: string;
  activeCount: number;
  onChange: (key: 'status' | 'departmentId', value: string | undefined) => void;
  onReset: () => void;
}

export function EmployeeFilters({
  status,
  departmentId,
  activeCount,
  onChange,
  onReset,
}: EmployeeFiltersProps) {
  const departments = useDepartmentOptions();

  return (
    <FilterPanel activeCount={activeCount} onReset={onReset}>
      <FilterSelect
        label="Statuses"
        value={status}
        options={STATUS_OPTIONS}
        onChange={(value) => onChange('status', value)}
      />
      <FilterSelect
        label="Departments"
        value={departmentId}
        options={departments.data ?? []}
        onChange={(value) => onChange('departmentId', value)}
      />
    </FilterPanel>
  );
}
