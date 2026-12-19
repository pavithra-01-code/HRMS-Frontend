import { createColumnHelper } from '@tanstack/react-table';
import { Briefcase } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmployeeAvatarStack } from '@/modules/employee/components/EmployeeAvatarStack';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressCell } from '@/components/common/ProgressCell';
import { SearchInput } from '@/components/common/SearchInput';
import { DepartmentTag } from '@/components/common/DepartmentTag';
import { StatusBadge } from '@/components/common/StatusBadge';
import { STATUS_TONE_FILL } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useDepartmentIcons } from '@/modules/employee';
import type { Option } from '@/types/common/common.types';

import { POSITION_STATUS_META, POSITION_STATUSES } from '../constants/organization.constants';
import type { Position } from '../types/organization.types';

const column = createColumnHelper<Position>();
const STATUS_OPTIONS: Option[] = POSITION_STATUSES.map((status) => ({
  value: status,
  label: POSITION_STATUS_META[status].label,
}));

function PositionDepartment({ position }: { position: Position }) {
  const departmentIcon = useDepartmentIcons();
  return (
    <DepartmentTag
      departmentId={position.departmentId}
      name={position.departmentName}
      icon={departmentIcon(position.departmentId)}
    />
  );
}

const columns = [
  column.accessor('title', {
    header: 'Position',
    meta: { label: 'Position' },
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <div className="min-w-44">
        <p className="truncate text-[13px] font-semibold">{original.title}</p>
        <p className="text-xs text-muted-foreground">{original.code}</p>
      </div>
    ),
  }),
  column.accessor('departmentName', {
    header: 'Department',
    meta: { label: 'Department' },
    cell: ({ row: { original } }) => <PositionDepartment position={original} />,
  }),
  column.accessor('grade', {
    header: 'Grade',
    meta: { label: 'Grade', cellClassName: 'text-[13px] font-medium' },
  }),
  column.accessor('location', {
    header: 'Location',
    meta: { label: 'Location', cellClassName: 'text-[13px] text-muted-foreground' },
  }),
  column.display({
    id: 'headcount',
    header: 'Headcount',
    meta: { label: 'Headcount', headerClassName: 'min-w-36' },
    cell: ({ row: { original } }) => (
      <ProgressCell
        value={(original.holders.length / original.budgeted) * 100}
        label={`${original.title} seats filled`}
        fillClassName={STATUS_TONE_FILL[POSITION_STATUS_META[original.status].tone]}
      >
        <span className="whitespace-nowrap tabular-nums">
          <span className="font-semibold text-foreground">{original.holders.length}</span> /{' '}
          {original.budgeted} filled
        </span>
      </ProgressCell>
    ),
  }),
  column.display({
    id: 'holders',
    header: 'Holders',
    meta: { label: 'Holders' },
    cell: ({ row: { original } }) =>
      original.holders.length > 0 ? (
        <EmployeeAvatarStack people={original.holders} designation={original.title} />
      ) : (
        <span className="text-xs text-muted-foreground">Vacant</span>
      ),
  }),
  column.accessor('status', {
    header: 'Status',
    meta: { label: 'Status' },
    cell: ({ row: { original } }) => {
      const vacancies = original.budgeted - original.holders.length;
      const meta = POSITION_STATUS_META[original.status];
      return (
        <StatusBadge
          tone={meta.tone}
          label={original.status === 'OPEN' ? `${vacancies} open` : meta.label}
        />
      );
    },
  }),
];

interface PositionsTableProps {
  positions: Position[];
  departments: Option[];
}

export function PositionsTable({ positions, departments }: PositionsTableProps) {
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<string>();
  const [status, setStatus] = useState<string>();

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return positions.filter(
      (position) =>
        (!departmentId || position.departmentId === departmentId) &&
        (!status || position.status === status) &&
        (!needle ||
          position.title.toLowerCase().includes(needle) ||
          position.code.toLowerCase().includes(needle)),
    );
  }, [positions, search, departmentId, status]);

  return (
    <DataTable
      columns={columns}
      data={rows}
      getRowId={(row) => row.id}
      empty={
        <EmptyState
          icon={Briefcase}
          title="No positions found"
          description="Try a different search or filter."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search name, code or email" />}
          filters={
            <>
              <FilterSelect
                label="Departments"
                value={departmentId}
                options={departments}
                onChange={setDepartmentId}
              />
              <FilterSelect
                label="Statuses"
                value={status}
                options={STATUS_OPTIONS}
                onChange={setStatus}
              />
            </>
          }
        />
      )}
    />
  );
}
