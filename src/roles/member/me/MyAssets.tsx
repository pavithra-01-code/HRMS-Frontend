import { createColumnHelper } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, CheckCircle2, Clock3, Eye, Laptop, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { DetailList } from '@/components/common/DetailList';
import { SideSheet } from '@/components/common/SideSheet';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { StackField } from '@/components/forms/StackField';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { assetKeys, assetsApi, type AllocationRow } from '@/services/hrms/assets';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { MemberStat } from '../components/MemberStat';

const column = createColumnHelper<AllocationRow>();

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value.slice(0, 10) : date.toLocaleDateString('en-GB');
}

function toneOf(status: string): StatusTone {
  return lifecycleTone(status);
}

function MyAssetsScreen() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [viewing, setViewing] = useState<AllocationRow | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [requiredDate, setRequiredDate] = useState('');

  const access = useQuery({ queryKey: assetKeys.access, queryFn: assetsApi.access });
  const lookups = useQuery({ queryKey: assetKeys.lookups, queryFn: assetsApi.lookups });
  const allocations = useQuery({
    queryKey: assetKeys.allocations({ mine: true }),
    queryFn: () => assetsApi.allocations({}),
  });
  const requests = useQuery({
    queryKey: assetKeys.requests({ mine: true }),
    queryFn: () => assetsApi.requests({}),
  });

  const rows = allocations.data?.items ?? [];
  // Keep HR-verified returns in the table (Status = Returned). Do not drop closed allocations.
  const assigned = rows.filter(
    (row) => row.isCurrent || /returned/i.test(row.allocationStatus),
  );
  const held = rows.filter((row) => row.isCurrent);
  const needle = query.trim().toLowerCase();
  const visible = assigned.filter((row) =>
    `${row.assetName} ${row.assetCode} ${row.allocationStatus}`.toLowerCase().includes(needle),
  );
  const openRequests = (requests.data?.items ?? []).filter(
    (row) => !/complet|reject|cancel|allocat/i.test(row.requestStatus),
  );
  const returnsDue = held.filter((row) => /return/i.test(row.allocationStatus)).length;

  const submit = useMutation({
    mutationFn: () => {
      if (!categoryId) throw new Error('Select a category.');
      return assetsApi.saveRequest(
        null,
        {
          employeeId: access.data?.employeeId ?? 0,
          requestSource: 'Self',
          requiredDate: requiredDate || null,
          remarks: purpose,
          items: [
            {
              assetCategoryId: Number(categoryId),
              requestedQuantity: 1,
              purpose: purpose || 'Self-service request',
            },
          ],
        },
        true,
      );
    },
    onSuccess: async () => {
      notify.success('Asset request submitted');
      setRequestOpen(false);
      setCategoryId('');
      setPurpose('');
      setRequiredDate('');
      await queryClient.invalidateQueries({ queryKey: assetKeys.all });
    },
    onError: (error) => notify.error(error, 'Request failed'),
  });

  const columns = useMemo(
    () => [
      column.accessor('assetName', {
        header: 'Asset',
        meta: { label: 'Asset' },
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Laptop className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.original.assetName}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.original.assetCode}
              </span>
            </span>
          </span>
        ),
      }),
      column.accessor('allocatedDate', {
        header: 'Issued',
        meta: { label: 'Issued' },
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap text-[13px]">{formatDate(getValue())}</span>
        ),
      }),
      column.accessor('allocationStatus', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => <StatusBadge label={getValue()} tone={toneOf(getValue())} />,
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { headerClassName: 'text-right', cellClassName: 'text-right', label: 'Actions' },
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.assetName}
            actions={[{ label: 'View', icon: Eye, onSelect: () => setViewing(row.original) }]}
          />
        ),
      }),
    ],
    [],
  );

  const loading = allocations.isLoading || requests.isLoading;

  return (
    <MemberScreen
      title="My assets"
      description="Company assets assigned to you. Request something new when you need it."
      actions={
        access.data?.canRequest ? (
          <Button type="button" onClick={() => setRequestOpen(true)}>
            <Plus />
            Request asset
          </Button>
        ) : null
      }
    >
      {loading ? <LoadingState variant="rows" /> : null}
      {allocations.isError ? (
        <PageNotice tone="danger">{getErrorMessage(allocations.error)}</PageNotice>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MemberStat label="Assigned" value={String(held.length)} footnote="Currently with you" icon={Briefcase} />
        <MemberStat
          label="Acknowledged"
          value={String(held.filter((row) => row.employeeAcknowledged).length)}
          footnote="Accepted after handover"
          icon={CheckCircle2}
          tone="success"
        />
        <MemberStat
          label="Open requests"
          value={String(openRequests.length)}
          footnote="Waiting on approval or stock"
          icon={Clock3}
          tone="warning"
        />
        <MemberStat
          label="Returns due"
          value={String(returnsDue)}
          footnote="Return requested or approved"
          icon={Laptop}
        />
      </div>
      <section className="min-w-0 space-y-3" aria-labelledby="assigned-assets-heading">
        <div className="space-y-0.5">
          <h2 id="assigned-assets-heading" className="text-base font-semibold">
            Assigned to me
          </h2>
          <p className="text-[13px] text-muted-foreground">
            Allocations from the asset register, including returned assets
          </p>
        </div>
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(row) => String(row.assetAllocationId)}
          onRowClick={setViewing}
          empty={
            <EmptyState
              icon={Briefcase}
              title="No assets assigned"
              description="When IT allocates hardware, it will appear here."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={<SearchInput onSearch={setQuery} placeholder="Search assets" />}
            />
          )}
        />
      </section>
      <section className="space-y-3" aria-labelledby="asset-requests-heading">
        <div className="space-y-0.5">
          <h2 id="asset-requests-heading" className="text-base font-semibold">
            My requests
          </h2>
          <p className="text-[13px] text-muted-foreground">Requests you raised from self-service</p>
        </div>
        {(requests.data?.items.length ?? 0) === 0 ? (
          <EmptyState title="No asset requests" description="Use Request asset when you need equipment." />
        ) : (
          <ul className="divide-y rounded-xl border">
            {(requests.data?.items ?? []).map((row) => (
              <li key={row.assetRequestId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-medium">{row.requestNumber}</p>
                  <p className="text-sm text-muted-foreground">
                    {row.requestedQuantity} requested · {formatDate(row.requestedDate)}
                  </p>
                </div>
                <StatusBadge label={row.requestStatus} tone={toneOf(row.requestStatus)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <SideSheet
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
        title={viewing?.assetName}
        description={viewing?.assetCode}
      >
        {viewing ? (
          <DetailList
            items={[
              { label: 'Code', value: viewing.assetCode },
              { label: 'Issued', value: formatDate(viewing.allocatedDate) },
              { label: 'Status', value: viewing.allocationStatus },
              { label: 'Acknowledged', value: viewing.employeeAcknowledged ? 'Yes' : 'No' },
              { label: 'Return requested', value: formatDate(viewing.returnRequestDate) },
              { label: 'Return reason', value: viewing.returnRequestReason || '—' },
            ]}
          />
        ) : null}
      </SideSheet>

      <CompactFormSheet
        open={requestOpen}
        onOpenChange={setRequestOpen}
        title="Request asset"
        description="IT will review the category, date and reason before allocating stock."
        width="md"
        summary={
          <CompactSummaryCard
            icon={<Laptop className="size-5" />}
            title="Asset request"
            subtitle="Reviewed by IT before allocation"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setRequestOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={submit.isPending || !categoryId} onClick={() => submit.mutate()}>
              Submit request
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <StackField label="Category">
            <Select
              value={categoryId || '__none'}
              onValueChange={(value) => setCategoryId(value === '__none' ? '' : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="What do you need?" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">Select…</SelectItem>
                {(lookups.data?.categories ?? []).map((category) => (
                  <SelectItem key={category.id} value={String(category.id)}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </StackField>
          <StackField label="Needed by">
            <Input type="date" value={requiredDate} onChange={(e) => setRequiredDate(e.target.value)} />
          </StackField>
          <StackField label="Purpose">
            <Textarea
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Why do you need this?"
              rows={4}
            />
          </StackField>
        </div>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(MyAssetsScreen, 'E-16', 'My Assets');
