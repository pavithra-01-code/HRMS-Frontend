import { createColumnHelper } from '@tanstack/react-table';
import { isThisYear } from 'date-fns';
import { ArrowRight, ArrowRightLeft, Clock, Plus, TrendingUp, UserCog } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';

import { MovementDialog } from '../components/lifecycle/MovementDialog';
import {
  LIFECYCLE_ROUTES,
  MOVEMENT_STATUS_META,
  MOVEMENT_STATUSES,
  MOVEMENT_TYPE_META,
  MOVEMENT_TYPES,
} from '../constants/lifecycle.constants';
import { useMovements } from '../hooks/useLifecycle';
import type { Movement, PositionSnapshot } from '../types/lifecycle.types';

const column = createColumnHelper<Movement>();
const TYPE_OPTIONS: Option[] = MOVEMENT_TYPES.map((type) => ({
  value: type,
  label: MOVEMENT_TYPE_META[type].label,
}));
const STATUS_OPTIONS: Option[] = MOVEMENT_STATUSES.map((status) => ({
  value: status,
  label: MOVEMENT_STATUS_META[status].label,
}));

function Position({ position, muted }: { position: PositionSnapshot; muted?: boolean }) {
  return (
    <div className="w-36 min-w-0">
      <p className={muted ? 'truncate text-muted-foreground' : 'truncate font-medium'}>
        {position.designation}
      </p>
      <p className="truncate text-xs text-muted-foreground">{position.departmentName}</p>
    </div>
  );
}

/** HR-11: promotions, transfers and role changes with their approval status. */
export default function MovementsPage() {
  const title = useNavItemLabel(LIFECYCLE_ROUTES.movements, 'Transfers & Promotions');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const movements = useMovements();
  const [search, setSearch] = useState('');
  const [type, setType] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [creating, setCreating] = useState(false);

  const all = movements.data ?? [];
  const rows = all.filter(
    (movement) =>
      (!type || movement.type === type) &&
      (!status || movement.status === status) &&
      movement.employee.fullName.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const columns = useMemo(
    () => [
      column.accessor((row) => row.employee.fullName, {
        id: 'employee',
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            name={original.employee.fullName}
            avatarUrl={original.employee.avatarUrl}
            subtitle={original.employee.code}
          />
        ),
      }),
      column.accessor('type', {
        header: 'Type',
        meta: { label: 'Type' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={MOVEMENT_TYPE_META[getValue()].tone}
            label={MOVEMENT_TYPE_META[getValue()].label}
          />
        ),
      }),
      column.display({
        id: 'change',
        header: 'Change',
        meta: { label: 'Change', gridStacked: true },
        cell: ({ row: { original } }) => (
          <div className="flex w-full items-center gap-2 text-[13px]">
            <Position position={original.from} muted />
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <Position position={original.to} />
          </div>
        ),
      }),
      column.accessor('salaryChange', {
        header: 'Revision',
        meta: { label: 'Salary revision', cellClassName: 'text-[13px]' },
        cell: ({ getValue }) => {
          const change = getValue();
          return change ? (
            <span className="font-medium text-success">+{change}%</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      }),
      column.accessor('effectiveDate', {
        header: 'Effective',
        meta: { label: 'Effective from', cellClassName: 'text-[13px] whitespace-nowrap' },
        cell: ({ getValue }) => format.date(getValue()),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={MOVEMENT_STATUS_META[getValue()].tone}
            label={MOVEMENT_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.accessor('initiatedBy', {
        header: 'Initiated by',
        meta: { label: 'Initiated by', cellClassName: 'text-[13px] text-muted-foreground' },
      }),
    ],
    [format],
  );

  const thisYear = all.filter(
    (movement) => movement.status !== 'REJECTED' && isThisYear(new Date(movement.effectiveDate)),
  );
  const promotions = thisYear.filter((movement) => movement.type === 'PROMOTION');
  const hikes = promotions.flatMap((movement) => movement.salaryChange ?? []);
  const averageHike = hikes.length ? hikes.reduce((sum, hike) => sum + hike, 0) / hikes.length : 0;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Promotions, transfers and role changes, from request to effective date."
        actions={
          can(PERMISSIONS.EMPLOYEE.TRANSFER) && (
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              New movement
            </Button>
          )
        }
      />

      <StatGrid>
        <KpiCard
          label="Promotions this year"
          value={String(promotions.length)}
          icon={TrendingUp}
          tone="success"
          footnote={`Average revision ${averageHike.toFixed(1)}%`}
        />
        <KpiCard
          label="Transfers this year"
          value={String(thisYear.filter((movement) => movement.type === 'TRANSFER').length)}
          icon={ArrowRightLeft}
          tone="info"
          footnote="Across departments"
        />
        <KpiCard
          label="Role changes this year"
          value={String(thisYear.filter((movement) => movement.type === 'ROLE_CHANGE').length)}
          icon={UserCog}
          tone="violet"
          footnote="Same department"
        />
        <KpiCard
          label="Pending approval"
          value={String(all.filter((movement) => movement.status === 'PENDING').length)}
          icon={Clock}
          tone="warning"
          footnote="Awaiting sign-off"
        />
      </StatGrid>

      {movements.isError ? (
        <ErrorState error={movements.error} onRetry={() => void movements.refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={movements.isPending}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              icon={ArrowRightLeft}
              title="No movements found"
              description="Try a different search or filter."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={<SearchInput onSearch={setSearch} placeholder="Search by name" />}
              filters={
                <>
                  <FilterSelect
                    label="Types"
                    value={type}
                    options={TYPE_OPTIONS}
                    onChange={setType}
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
      )}

      <MovementDialog open={creating} onOpenChange={setCreating} />
    </PageTransition>
  );
}
