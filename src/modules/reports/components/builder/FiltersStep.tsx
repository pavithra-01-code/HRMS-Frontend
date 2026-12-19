import { Filter, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { FILTER_OPERATOR_META, type FilterOperator } from '../../constants/reports.constants';
import type { ReportField, ReportFilter } from '../../types/reports.types';
import { isCompleteFilter, operatorsFor } from '../../utils/reportBuilder';

let filterCount = 0;
const newFilterId = () => {
  filterCount += 1;
  return `filter-${filterCount}`;
};

function blankFilter(field: ReportField): ReportFilter {
  return {
    id: newFilterId(),
    field: field.key,
    operator: operatorsFor(field.type)[0] ?? 'IS',
    value: '',
  };
}

function ValueInput({
  field,
  filter,
  onChange,
}: {
  field: ReportField | undefined;
  filter: ReportFilter;
  onChange: (value: string) => void;
}) {
  if (field?.type === 'ENUM') {
    return (
      <Select value={filter.value} onValueChange={onChange}>
        <SelectTrigger className="w-full" aria-label="Value">
          <SelectValue placeholder="Choose…" />
        </SelectTrigger>
        <SelectContent>
          {(field.options ?? []).map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  return (
    <Input
      aria-label="Value"
      type={field?.type === 'NUMBER' ? 'number' : field?.type === 'DATE' ? 'date' : 'text'}
      value={filter.value}
      placeholder={field?.type === 'TEXT' ? 'Type a value' : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

interface FiltersStepProps {
  fields: readonly ReportField[];
  filters: readonly ReportFilter[];
  onChange: (filters: ReportFilter[]) => void;
}

export function FiltersStep({ fields, filters, onChange }: FiltersStepProps) {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const update = (id: string, patch: Partial<ReportFilter>) =>
    onChange(filters.map((filter) => (filter.id === id ? { ...filter, ...patch } : filter)));
  const changeField = (id: string, key: string) => {
    const field = byKey.get(key);
    if (field) update(id, { ...blankFilter(field), id });
  };
  const [firstField] = fields;

  return (
    <div className="space-y-3">
      {filters.length === 0 ? (
        <div className="flex items-center gap-3 rounded-lg border border-dashed p-4 text-[13px] text-muted-foreground">
          <Filter className="size-4 shrink-0" aria-hidden />
          No filters: every row is included.
        </div>
      ) : (
        <ul className="space-y-2">
          {filters.map((filter, index) => {
            const field = byKey.get(filter.field);
            const complete = isCompleteFilter(filter, fields);
            return (
              <li
                key={filter.id}
                className="grid grid-cols-1 items-center gap-2 rounded-lg border p-2 sm:grid-cols-[3rem_minmax(0,1fr)_8rem_minmax(0,1fr)_auto]"
              >
                <span className="text-xs font-medium text-muted-foreground sm:text-center">
                  {index === 0 ? 'Where' : 'and'}
                </span>
                <Select value={filter.field} onValueChange={(key) => changeField(filter.id, key)}>
                  <SelectTrigger className="w-full" aria-label="Field">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {fields.map((item) => (
                      <SelectItem key={item.key} value={item.key}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={filter.operator}
                  onValueChange={(operator) =>
                    update(filter.id, { operator: operator as FilterOperator })
                  }
                >
                  <SelectTrigger className="w-full" aria-label="Operator">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {operatorsFor(field?.type ?? 'TEXT').map((operator) => (
                      <SelectItem key={operator} value={operator}>
                        {FILTER_OPERATOR_META[operator].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ValueInput
                  field={field}
                  filter={filter}
                  onChange={(value) => update(filter.id, { value })}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="justify-self-end text-muted-foreground"
                  aria-label={`Remove filter ${index + 1}${complete ? '' : ' (incomplete)'}`}
                  onClick={() => onChange(filters.filter((item) => item.id !== filter.id))}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!firstField}
          onClick={() => firstField && onChange([...filters, blankFilter(firstField)])}
        >
          <Plus aria-hidden />
          Add filter
        </Button>
        <p className="text-xs text-muted-foreground">
          Rows must match every filter. Filters without a value are skipped.
        </p>
      </div>
    </div>
  );
}
