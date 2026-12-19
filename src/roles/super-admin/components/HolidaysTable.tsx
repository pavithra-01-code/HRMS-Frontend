import { createColumnHelper } from '@tanstack/react-table';
import { CalendarDays, Globe } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CountryFlag } from '@/components/common/CountryFlag';
import { resolveFlagCountry } from '@/components/common/countries';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Option } from '@/types/common/common.types';

export type HolidayType = 'Public' | 'Optional';

export interface Holiday {
  id: string;
  name: string;
  /** yyyy-MM-dd */
  date: string;
  where: string;
  type: HolidayType;
}

const TYPE_TONES: Record<HolidayType, StatusTone> = { Public: 'info', Optional: 'neutral' };

const column = createColumnHelper<Holiday>();

const optionsOf = (values: readonly string[]): Option[] =>
  [...new Set(values)].sort().map((value) => ({ value, label: value }));

const monthOf = (date: string) => date.slice(0, 7);

/** The group's holiday calendar, filterable by place, type and month. */
export function HolidaysTable({ holidays }: { holidays: Holiday[] }) {
  const format = useFormatters();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [where, setWhere] = useState<string>();
  const [type, setType] = useState<string>();
  const [month, setMonth] = useState<string>();

  const monthOptions: Option[] = [...new Set(holidays.map((holiday) => monthOf(holiday.date)))]
    .sort()
    .map((value) => ({ value, label: format.pattern(`${value}-01T00:00:00`, 'MMMM yyyy') }));

  const needle = query.trim().toLowerCase();
  const visible = holidays.filter(
    (holiday) =>
      (!where || holiday.where === where) &&
      (!type || holiday.type === type) &&
      (!month || monthOf(holiday.date) === month) &&
      `${holiday.name} ${holiday.where}`.toLowerCase().includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Holiday',
        meta: { label: 'Holiday' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.name}</span>
              <span className="block text-xs text-muted-foreground">
                {format.pattern(`${row.original.date}T00:00:00`, 'EEEE')}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('date', {
        header: 'Date',
        meta: { label: 'Date' },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap">{format.date(`${getValue()}T00:00:00`)}</span>
        ),
      }),
      column.accessor('where', {
        header: 'Where',
        meta: { label: 'Where' },
        cell: ({ getValue }) => (
          <span className="flex items-center gap-2">
            {resolveFlagCountry(getValue()) ? (
              <CountryFlag country={getValue()} />
            ) : (
              <Globe className="size-3.5 text-muted-foreground" aria-hidden />
            )}
            {getValue()}
          </span>
        ),
      }),
      column.accessor('type', {
        header: 'Type',
        meta: { label: 'Type' },
        cell: ({ getValue }) => <StatusBadge tone={TYPE_TONES[getValue()]} label={getValue()} />,
      }),
    ],
    [format],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(holiday) => holiday.id}
      empty={
        <EmptyState
          icon={CalendarDays}
          title="No holidays match"
          description="Try another place, type or month."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput key={searchKey} onSearch={setQuery} placeholder="Search holidays" />}
          filters={
            <FilterPanel
              activeCount={[where, type, month].filter(Boolean).length}
              onReset={() => {
                setWhere(undefined);
                setType(undefined);
                setMonth(undefined);
                setQuery('');
                setSearchKey((key) => key + 1);
              }}
            >
              <FilterSelect
                label="Locations"
                value={where}
                options={optionsOf(holidays.map((holiday) => holiday.where))}
                onChange={setWhere}
              />
              <FilterSelect
                label="Types"
                value={type}
                options={optionsOf(holidays.map((holiday) => holiday.type))}
                onChange={setType}
              />
              <FilterSelect
                label="Months"
                value={month}
                options={monthOptions}
                onChange={setMonth}
              />
            </FilterPanel>
          }
        />
      )}
    />
  );
}
