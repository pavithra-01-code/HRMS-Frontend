import { createColumnHelper } from '@tanstack/react-table';
import { Eye, MapPin, MapPinOff, Pencil, Power } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  LOCATION_STATUS_META,
  LOCATION_STATUS_OPTIONS,
  TIMEZONE_OPTIONS,
  WORK_WEEK_LABELS,
} from '../constants/entities.constants';
import type { WorkLocation } from '../types/entities.types';

const column = createColumnHelper<WorkLocation>();

const timezoneLabel = (timezone: string) =>
  TIMEZONE_OPTIONS.find((option) => option.value === timezone)?.label.split(' (')[0] ?? timezone;

interface LocationsTableProps {
  locations: WorkLocation[];
  /** Locations of overseas entities are maintained by their payroll partner. */
  editable: boolean;
  onEdit: (location: WorkLocation) => void;
  onToggleStatus: (location: WorkLocation) => void;
}

export function LocationsTable({
  locations,
  editable,
  onEdit,
  onToggleStatus,
}: LocationsTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return locations.filter(
      (location) =>
        (!status || location.status === status) &&
        (!needle ||
          [location.name, location.code, location.city, location.state].some((value) =>
            value.toLowerCase().includes(needle),
          )),
    );
  }, [locations, search, status]);

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Location',
        meta: { label: 'Location' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="flex min-w-52 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {original.remote ? (
                <MapPinOff className="size-4" aria-hidden />
              ) : (
                <MapPin className="size-4" aria-hidden />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold">{original.name}</p>
              <p className="text-xs text-muted-foreground">
                <span className="font-mono">{original.code}</span> · {original.city}{' '}
                {original.pincode}
              </p>
            </div>
          </div>
        ),
      }),
      column.accessor('state', {
        header: 'State',
        meta: { label: 'State', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{original.state}</p>
            <p className="text-xs text-muted-foreground">{timezoneLabel(original.timezone)}</p>
          </div>
        ),
      }),
      column.accessor('geofenceRadius', {
        header: 'Geo-fence',
        meta: { label: 'Geo-fence', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) =>
          original.remote ? (
            <span className="text-muted-foreground">Not enforced</span>
          ) : (
            <span className="tabular-nums">{format.number(original.geofenceRadius)} m</span>
          ),
      }),
      column.accessor('workWeek', {
        header: 'Work week & holidays',
        meta: { label: 'Work week & holidays', cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) => (
          <div className="min-w-40">
            <p>{WORK_WEEK_LABELS[original.workWeek]}</p>
            <p className="text-xs text-muted-foreground">{original.holidayCalendar} calendar</p>
          </div>
        ),
      }),
      column.accessor('headcount', {
        header: 'Headcount',
        meta: { label: 'Headcount', cellClassName: 'text-[13px] font-semibold tabular-nums' },
        cell: ({ getValue }) => format.number(getValue()),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={LOCATION_STATUS_META[getValue()].tone}
            label={LOCATION_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const actions: RowAction[] = [];
          if (editable) {
            actions.push(
              {
                label: 'View',
                icon: Eye,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.ORGANIZATION.MANAGE,
              },
              {
                label: 'Edit',
                icon: Pencil,
                onSelect: () => onEdit(original),
                permission: PERMISSIONS.ORGANIZATION.MANAGE,
              },
            );
          }
          actions.push({
            label: original.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate',
            icon: Power,
            onSelect: () => onToggleStatus(original),
            permission: PERMISSIONS.ORGANIZATION.MANAGE,
            destructive: original.status === 'ACTIVE',
          });
          return <DataTableRowActions label={original.name} actions={actions} />;
        },
      }),
    ],
    [format, editable, onEdit, onToggleStatus],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(location) => location.id}
      empty={
        <EmptyState
          icon={MapPin}
          title={locations.length ? 'No locations match' : 'No locations yet'}
          description={
            locations.length
              ? 'Clear the search or status filter.'
              : 'Add the first office or remote base for this entity.'
          }
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search name, code or email" />}
          filters={
            <FilterSelect
              label="Statuses"
              value={status}
              options={LOCATION_STATUS_OPTIONS}
              onChange={setStatus}
            />
          }
        />
      )}
    />
  );
}
