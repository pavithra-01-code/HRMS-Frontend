import { useId } from 'react';

import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  SORT_DIRECTION_LABELS,
  SORT_DIRECTIONS,
  type SortDirection,
} from '../../constants/reports.constants';
import type { BuilderConfig, ReportField } from '../../types/reports.types';
import { sortableColumns } from '../../utils/reportBuilder';

const NONE = 'none';

interface GroupSortStepProps {
  config: BuilderConfig;
  fields: readonly ReportField[];
  onChange: (patch: Pick<BuilderConfig, 'groupBy' | 'sort'>) => void;
}

export function GroupSortStep({ config, fields, onChange }: GroupSortStepProps) {
  const id = useId();
  const groupable = fields.filter((field) => field.type === 'ENUM' || field.type === 'TEXT');
  const sortable = sortableColumns(config, fields);
  const sortField = sortable.some((column) => column.key === config.sort?.field)
    ? (config.sort?.field ?? NONE)
    : NONE;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor={`${id}-group`}>Group by</Label>
          <Select
            value={config.groupBy ?? NONE}
            onValueChange={(value) =>
              onChange({ groupBy: value === NONE ? undefined : value, sort: undefined })
            }
          >
            <SelectTrigger id={`${id}-group`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>No grouping (one row per record)</SelectItem>
              {groupable.map((field) => (
                <SelectItem key={field.key} value={field.key}>
                  {field.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor={`${id}-sort`}>Sort by</Label>
          <Select
            value={sortField}
            onValueChange={(value) =>
              onChange({
                groupBy: config.groupBy,
                sort:
                  value === NONE
                    ? undefined
                    : { field: value, direction: config.sort?.direction ?? 'ASC' },
              })
            }
          >
            <SelectTrigger id={`${id}-sort`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Source order</SelectItem>
              {sortable.map((column) => (
                <SelectItem key={column.key} value={column.key}>
                  {column.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor={`${id}-direction`}>Direction</Label>
          <Select
            value={config.sort?.direction ?? 'ASC'}
            disabled={sortField === NONE}
            onValueChange={(direction) =>
              config.sort &&
              onChange({
                groupBy: config.groupBy,
                sort: { ...config.sort, direction: direction as SortDirection },
              })
            }
          >
            <SelectTrigger id={`${id}-direction`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_DIRECTIONS.map((direction) => (
                <SelectItem key={direction} value={direction}>
                  {SORT_DIRECTION_LABELS[direction]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Grouping gives one row per value with a record count; numeric columns are totalled, or
        averaged for figures such as hours and days.
      </p>
    </div>
  );
}
