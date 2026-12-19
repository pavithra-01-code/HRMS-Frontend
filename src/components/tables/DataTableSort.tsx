import type { Column, Table } from '@tanstack/react-table';
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import { useRegisterSort } from './filterRegistry';
import { ACTIONS_COLUMN_ID } from './table.constants';
import { TOOLBAR_SELECT_CLASS, toolbarSelectMinWidth } from './toolbarSelect';

const DEFAULT = 'default';
const DEFAULT_LABEL = 'Sort by: default';

interface SortSelectProps {
  /** Fields to order by; each reads "Sort by <label>". */
  options: readonly Option[];
  value?: string;
  descending: boolean;
  /** `undefined` restores the default order. */
  onChange: (value: string | undefined, descending: boolean) => void;
}

/** A "Sort by" field picker and direction toggle for a toolbar's filter row. */
export function SortSelect({ options, value, descending, onChange }: SortSelectProps) {
  useRegisterSort(value !== undefined, () => onChange(undefined, false));
  const labels = options.map((option) => `Sort by ${option.label}`);

  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <Select
        value={value ?? DEFAULT}
        onValueChange={(next) => onChange(next === DEFAULT ? undefined : next, descending)}
      >
        <SelectTrigger
          className={cn(TOOLBAR_SELECT_CLASS, 'min-w-0 flex-1 sm:flex-none')}
          style={{ minWidth: toolbarSelectMinWidth([DEFAULT_LABEL, ...labels]) }}
          aria-label="Sort by"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={DEFAULT}>{DEFAULT_LABEL}</SelectItem>
          {options.map((option, index) => (
            <SelectItem key={option.value} value={option.value}>
              {labels[index]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="icon"
        disabled={value === undefined}
        aria-label={descending ? 'Sorted descending' : 'Sorted ascending'}
        title={descending ? 'Descending, switch to ascending' : 'Ascending, switch to descending'}
        onClick={() => value !== undefined && onChange(value, !descending)}
      >
        {descending ? <ArrowDownWideNarrow aria-hidden /> : <ArrowUpNarrowWide aria-hidden />}
      </Button>
    </div>
  );
}

const columnLabel = <TData,>(column: Column<TData>) => {
  const { header } = column.columnDef;
  return column.columnDef.meta?.label ?? (typeof header === 'string' ? header : column.id);
};

/** Picks the column a table is ordered by and its direction; sits in the toolbar's filter row. */
export function DataTableSort<TData>({ table }: { table: Table<TData> }) {
  const options = table
    .getAllLeafColumns()
    .filter((column) => column.id !== ACTIONS_COLUMN_ID && column.getCanSort())
    .map((column) => ({ value: column.id, label: columnLabel(column) }));
  if (options.length === 0) return null;

  const current = table.getState().sorting[0];
  return (
    <SortSelect
      options={options}
      value={current?.id}
      descending={current?.desc ?? false}
      onChange={(id, desc) =>
        id === undefined ? table.resetSorting(true) : table.setSorting([{ id, desc }])
      }
    />
  );
}
