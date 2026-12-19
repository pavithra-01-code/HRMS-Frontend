import { createColumnHelper } from '@tanstack/react-table';
import { Download, Eye, ScrollText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { FilterPanel } from '@/components/common/FilterPanel';
import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { exportTable } from '@/roles/common/demoExport';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { systemApi, workspaceKeys, type AuditRow } from '@/services/hrms/workspace';

import { SuperAdminScreen } from '../components/SuperAdminScreen';

const column = createColumnHelper<AuditRow & { key: string }>();

function Actor({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <PersonAvatar name={name} size="sm" />
      <span className="truncate">{name}</span>
    </span>
  );
}

/** SA-7 Audit trail explorer — `/api/v1/system/audit-logs/filter`. */
export default function AuditTrailExplorer() {
  const format = useFormatters();
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [applied, setApplied] = useState({ searchTerm: '', dateFrom: '', dateTo: '', pageNumber: 1, pageSize: 100 });
  const [viewing, setViewing] = useState<(AuditRow & { key: string }) | null>(null);

  const list = useQuery({
    queryKey: workspaceKeys.audit(applied),
    queryFn: () => systemApi.audit(applied),
  });

  const rows = useMemo(
    () =>
      (list.data?.items ?? []).map((row, index) => ({
        ...row,
        key: `${row.createdDate}-${row.entityName}-${index}`,
      })),
    [list.data?.items],
  );

  const columns = useMemo(
    () => [
      column.accessor('action', {
        header: 'Event',
        meta: { label: 'Event' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ScrollText className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.action}</span>
              <span className="block text-xs text-muted-foreground">{row.original.entityName}</span>
            </span>
          </span>
        ),
      }),
      column.accessor('createdDate', {
        header: 'When',
        meta: { label: 'When' },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap tabular-nums">
            {format.pattern(getValue(), 'dd MMM, HH:mm')}
          </span>
        ),
      }),
      column.accessor((row) => row.userName ?? 'System', {
        id: 'actor',
        header: 'Actor',
        meta: { label: 'Actor' },
        cell: ({ getValue }) => <Actor name={getValue()} />,
      }),
      column.accessor('entityName', { header: 'Target', meta: { label: 'Target' } }),
      column.accessor((row) => row.details ?? '', {
        id: 'details',
        header: 'Details',
        meta: { label: 'Details' },
        cell: ({ getValue }) => <span className="block max-w-72 truncate">{getValue() || '—'}</span>,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row }) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`View ${row.original.entityName}`}
            onClick={(event) => {
              event.stopPropagation();
              setViewing(row.original);
            }}
          >
            <Eye aria-hidden />
            View
          </Button>
        ),
      }),
    ],
    [format],
  );

  return (
    <SuperAdminScreen
      title="Audit trail"
      description="Who changed a record, and when."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            exportTable(
              'audit-trail.csv',
              rows,
              [
                { header: 'When', value: (event) => event.createdDate },
                { header: 'Actor', value: (event) => event.userName ?? '' },
                { header: 'Action', value: (event) => event.action },
                { header: 'Target', value: (event) => event.entityName },
                { header: 'Details', value: (event) => event.details ?? '' },
              ],
              'Export ready',
            )
          }
        >
          <Download />
          Export
        </Button>
      }
    >
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(event) => event.key}
        onRowClick={setViewing}
        empty={
          <EmptyState
            icon={ScrollText}
            title="No events match"
            description="Try another search or date range."
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={<SearchInput onSearch={setSearchTerm} placeholder="User, entity or action" />}
            filters={
              <FilterPanel
                activeCount={[applied.searchTerm, applied.dateFrom, applied.dateTo].filter(Boolean).length}
                onReset={() => {
                  setSearchTerm('');
                  setDateFrom('');
                  setDateTo('');
                  setApplied({ searchTerm: '', dateFrom: '', dateTo: '', pageNumber: 1, pageSize: 100 });
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="audit-from">From</Label>
                  <Input id="audit-from" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="audit-to">To</Label>
                  <Input id="audit-to" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    setApplied({ searchTerm, dateFrom, dateTo, pageNumber: 1, pageSize: 100 })
                  }
                >
                  Apply
                </Button>
              </FilterPanel>
            }
          />
        )}
      />

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.action}</DialogTitle>
                <DialogDescription>
                  {viewing.entityName} · {format.pattern(viewing.createdDate, 'EEEE, d MMMM yyyy, HH:mm')}
                </DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-4 text-sm">
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Actor</dt>
                  <dd className="mt-1 font-medium">
                    <Actor name={viewing.userName || 'System'} />
                  </dd>
                </div>
                <div className="col-span-2 min-w-0">
                  <dt className="text-xs text-muted-foreground">Details</dt>
                  <dd className="mt-1 break-words">{viewing.details || '—'}</dd>
                </div>
              </dl>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setViewing(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SuperAdminScreen>
  );
}
