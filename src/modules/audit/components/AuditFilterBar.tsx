import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import type { Option } from '@/types/common/common.types';

import {
  AUDIT_ACTION_OPTIONS,
  AUDIT_MODULE_OPTIONS,
  AUDIT_SEVERITY_OPTIONS,
  type AuditFilterKey,
} from '../constants/audit.constants';

interface AuditFilterBarProps {
  values: Partial<Record<AuditFilterKey, string>>;
  actors: Option[];
  activeCount: number;
  onChange: (key: AuditFilterKey, value: string | undefined) => void;
  onReset: () => void;
}

export function AuditFilterBar({
  values,
  actors,
  activeCount,
  onChange,
  onReset,
}: AuditFilterBarProps) {
  return (
    <FilterPanel activeCount={activeCount} onReset={onReset}>
      <FilterSelect
        label="Modules"
        value={values.module}
        options={AUDIT_MODULE_OPTIONS}
        onChange={(value) => onChange('module', value)}
      />
      <FilterSelect
        label="Actions"
        value={values.action}
        options={AUDIT_ACTION_OPTIONS}
        onChange={(value) => onChange('action', value)}
      />
      <FilterSelect
        label="Severities"
        value={values.severity}
        options={AUDIT_SEVERITY_OPTIONS}
        onChange={(value) => onChange('severity', value)}
      />
      <FilterSelect
        label="Actors"
        value={values.actorId}
        options={actors}
        onChange={(value) => onChange('actorId', value)}
      />
    </FilterPanel>
  );
}
