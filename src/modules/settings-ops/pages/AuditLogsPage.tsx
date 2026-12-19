import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Download, Eye, ScrollText } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PageNotice } from '@/components/feedback/PageNotice';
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
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { exportTable } from '@/roles/common/demoExport';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { systemApi, workspaceKeys, type AuditRow } from '@/services/hrms/workspace';
import type { Option } from '@/types/common/common.types';

type AuditView = AuditRow & { key: string };

const column = createColumnHelper<AuditView>();

const ACTION_OPTIONS: Option[] = [
  { value: 'Insert', label: 'Insert' },
  { value: 'Update', label: 'Update' },
  { value: 'Delete', label: 'Delete' },
];

export default function AuditLogsPage() {
  const format = useFormatters();
  const [searchTerm, setSearchTerm] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [module, setModule] = useState<string>();
  const [action, setAction] = useState<string>();
  const [applied, setApplied] = useState({
    searchTerm: '',
    dateFrom: '',
    dateTo: '',
    module: '',
    action: '',
    pageNumber: 1,
    pageSize: 100,
  });
  const [viewing, setViewing] = useState<AuditView | null>(null);

  const list = useQuery({
    queryKey: workspaceKeys.audit(applied),
    queryFn: () =>
      systemApi.audit({
        searchTerm: applied.searchTerm || undefined,
        dateFrom: applied.dateFrom || undefined,
        dateTo: applied.dateTo || undefined,
        module: applied.module || undefined,
        action: applied.action || undefined,
        pageNumber: applied.pageNumber,
        pageSize: applied.pageSize,
      }),
  });

  const rows = useMemo(
    () =>
      (list.data?.items ?? []).map((row, index) => ({
        ...row,
        key: `${row.createdDate}-${row.entityName}-${row.action}-${index}`,
      })),
    [list.data?.items],
  );

  const moduleOptions = useMemo<Option[]>(() => {
    const names = new Set(rows.map((row) => row.entityName).filter(Boolean));
    return [...names].sort().map((value) => ({ value, label: value }));
  }, [rows]);

  const columns = useMemo(
    () => [
      column.display({
        id: 'index',
        header: '#',
        meta: { label: '#' },
        enableHiding: false,
        cell: ({ row }) => row.index + 1,
      }),
      column.accessor('createdDate', {
        header: 'Date & Time',
        meta: { label: 'Date & Time' },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap tabular-nums">
            {format.pattern(getValue(), 'dd MMM yyyy, HH:mm')}
          </span>
        ),
      }),
      column.accessor((row) => row.userName ?? 'System', {
        id: 'user',
        header: 'User',
        meta: { label: 'User' },
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('entityName', {
        header: 'Module',
        meta: { label: 'Module' },
      }),
      column.accessor('action', {
        header: 'Action',
        meta: { label: 'Action' },
        cell: ({ row }) => (
          <span className="block max-w-80 truncate" title={row.original.details ?? row.original.action}>
            {row.original.details?.trim() || row.original.action}
          </span>
        ),
      }),
      column.accessor((row) => row.ipAddress ?? '—', {
        id: 'ip',
        header: 'IP Address',
        meta: { label: 'IP Address' },
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-muted-foreground">{getValue()}</span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="View audit entry"
            onClick={(event) => {
              event.stopPropagation();
              setViewing(row.original);
            }}
          >
            <Eye className="size-4" />
          </Button>
        ),
      }),
    ],
    [format],
  );

  const applyFilters = () =>
    setApplied({
      searchTerm,
      dateFrom,
      dateTo,
      module: module ?? '',
      action: action ?? '',
      pageNumber: 1,
      pageSize: 100,
    });

  return (
    <LifecycleOpsShell
      title="Audit Logs"
      description="Track system activities and changes across the application."
      actions={
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            exportTable(
              'audit-logs.csv',
              rows,
              [
                { header: 'Date & Time', value: (event) => event.createdDate },
                { header: 'User', value: (event) => event.userName ?? 'System' },
                { header: 'Module', value: (event) => event.entityName },
                { header: 'Action', value: (event) => event.action },
                { header: 'Details', value: (event) => event.details ?? '' },
                { header: 'IP Address', value: (event) => event.ipAddress ?? '' },
              ],
              'Export ready',
            )
          }
        >
          <Download className="size-4" />
          Export CSV
        </Button>
      }
    >
      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <DataTable
          columns={columns}
          data={rows}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.key}
          onRowClick={setViewing}
          empty={
            <EmptyState
              icon={ScrollText}
              title="No audit entries"
              description="Try another search, module, action, or date range."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={(value) => {
                    setSearchTerm(value);
                    setApplied((prev) => ({ ...prev, searchTerm: value, pageNumber: 1 }));
                  }}
                  placeholder="Search by user, module or details..."
                />
              }
              filters={
                <FilterPanel
                  activeCount={
                    Number(Boolean(applied.dateFrom)) +
                    Number(Boolean(applied.dateTo)) +
                    Number(Boolean(applied.module)) +
                    Number(Boolean(applied.action))
                  }
                  onReset={() => {
                    setSearchTerm('');
                    setDateFrom('');
                    setDateTo('');
                    setModule(undefined);
                    setAction(undefined);
                    setSearchKey((key) => key + 1);
                    setApplied({
                      searchTerm: '',
                      dateFrom: '',
                      dateTo: '',
                      module: '',
                      action: '',
                      pageNumber: 1,
                      pageSize: 100,
                    });
                  }}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="audit-from">From</Label>
                    <Input
                      id="audit-from"
                      type="date"
                      value={dateFrom}
                      onChange={(event) => setDateFrom(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="audit-to">To</Label>
                    <Input
                      id="audit-to"
                      type="date"
                      value={dateTo}
                      onChange={(event) => setDateTo(event.target.value)}
                    />
                  </div>
                  <FilterSelect
                    label="Module"
                    value={module}
                    options={moduleOptions}
                    onChange={setModule}
                  />
                  <FilterSelect
                    label="Action"
                    value={action}
                    options={ACTION_OPTIONS}
                    onChange={setAction}
                  />
                  <Button type="button" size="sm" onClick={applyFilters}>
                    Apply
                  </Button>
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-lg">
          {viewing ? (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.action}</DialogTitle>
                <DialogDescription>
                  {viewing.entityName} ·{' '}
                  {format.pattern(viewing.createdDate, 'EEEE, d MMMM yyyy, HH:mm')}
                </DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-4 text-sm">
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">User</dt>
                  <dd className="mt-1 font-medium">{viewing.userName || 'System'}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">IP Address</dt>
                  <dd className="mt-1 font-mono text-xs">{viewing.ipAddress || '—'}</dd>
                </div>
                <div className="col-span-2 min-w-0">
                  <dt className="text-xs text-muted-foreground">Details</dt>
                  <dd className="mt-1 break-words whitespace-pre-wrap">
                    {viewing.details || '—'}
                  </dd>
                </div>
              </dl>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setViewing(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </LifecycleOpsShell>
  );
}
