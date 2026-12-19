import { createColumnHelper } from '@tanstack/react-table';
import { CheckCircle2, Package, Send } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { FileUpload } from '@/components/forms/FileUpload';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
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
import { formatDay } from '@/roles/common/hrms/statusLabel';
import type { ExitAsset } from '@/services/hrms/offboardings';
import type { ExitAttachment } from '@/services/hrms/workspace';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';
import { formatFileSize } from '@/utils/format/formatFileSize';

const CONDITIONS = ['Good', 'Fair', 'Damaged', 'Missing'];

function statusTone(status: string, isCurrent: boolean): StatusTone {
  if (!isCurrent || /returned/i.test(status)) return 'success';
  if (/returnrequested/i.test(status)) return 'warning';
  return 'danger';
}

/** Handover-facing status: open allocations stay "Not Returned" until IT receives them. */
function statusLabel(row: ExitAsset) {
  if (!row.isCurrent || /returned/i.test(row.allocationStatus)) return 'Returned';
  if (/returnrequested/i.test(row.allocationStatus)) return 'Return In Progress';
  return 'Not Returned';
}

function needsAcknowledgement(row: ExitAsset) {
  if (!row.isCurrent || /returned|returnrequested/i.test(row.allocationStatus)) return false;
  if (row.employeeAcknowledged) return false;
  return /pendingacknowledgement/i.test(row.allocationStatus);
}

const column = createColumnHelper<ExitAsset>();

export type AssetHandoverPanelProps = {
  mode: 'employee' | 'ops';
  assets: ExitAsset[];
  evidence: ExitAttachment[];
  busy?: boolean;
  canEdit?: boolean;
  /** When set, Submit is hidden and form is read-only for locked package states. */
  packageStatus?: string | null;
  handoverStatusLabel?: string | null;
  handoverDate?: string;
  handoverLocation?: string;
  remarks?: string;
  onHandoverDateChange?: (value: string) => void;
  onHandoverLocationChange?: (value: string) => void;
  onRemarksChange?: (value: string) => void;
  onSaveRow: (id: string, patch: {
    conditionAtReturn?: string;
    remarks?: string;
    markReturnRequested?: boolean;
  }) => Promise<void>;
  onAcknowledge?: (id: string, patch: { conditionAtReceipt?: string; remarks?: string; reportIssue?: boolean }) => Promise<void>;
  onReceive?: (id: string, patch: { conditionAtReturn?: string; remarks?: string }) => Promise<void>;
  onUploadEvidence: (files: File[]) => Promise<void>;
  onSubmit?: () => Promise<void>;
};

/** Assigned assets DataTable + evidence + handover side panel (no stepper / next-steps). */
export function AssetHandoverPanel({
  mode,
  assets,
  evidence,
  busy,
  canEdit = true,
  packageStatus,
  handoverStatusLabel,
  handoverDate,
  handoverLocation,
  remarks,
  onHandoverDateChange,
  onHandoverLocationChange,
  onRemarksChange,
  onSaveRow,
  onAcknowledge,
  onReceive,
  onUploadEvidence,
  onSubmit,
}: AssetHandoverPanelProps) {
  const [drafts, setDrafts] = useState<Record<string, { condition?: string; remarks?: string }>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>();
  const [typeFilter, setTypeFilter] = useState<string>();
  const [ackConfirm, setAckConfirm] = useState<{
    id: string;
    assetName: string;
    conditionAtReceipt?: string;
    remarks?: string;
  } | null>(null);

  const packageLocked =
    packageStatus?.toUpperCase() === 'PENDING_APPROVAL' || packageStatus?.toUpperCase() === 'APPROVED';
  const editable = canEdit && !packageLocked;

  // Employee: keep HR-verified returns in the main table with Status = Returned (not only under Previous).
  const current = useMemo(() => {
    if (mode === 'employee') {
      return assets.filter((row) => row.isCurrent || /returned/i.test(row.allocationStatus));
    }
    return assets.filter((row) => row.isCurrent);
  }, [assets, mode]);
  const previous = useMemo(() => {
    if (mode === 'employee') {
      return assets.filter((row) => !row.isCurrent && !/returned/i.test(row.allocationStatus));
    }
    return assets.filter((row) => !row.isCurrent);
  }, [assets, mode]);
  const openCount = current.filter((row) => !/returned/i.test(row.allocationStatus)).length;
  const cleared = current.length - openCount;
  const pendingAckCount = current.filter((row) => needsAcknowledgement(row)).length;
  const acknowledgedCount = current.filter((row) => row.employeeAcknowledged).length;

  const typeOptions = useMemo<Option[]>(() => {
    const set = new Set(
      current.map((row) => row.assetCategory?.trim()).filter((value): value is string => Boolean(value)),
    );
    return [...set].sort().map((value) => ({ value, label: value }));
  }, [current]);

  const statusOptions = useMemo<Option[]>(
    () => [
      { value: 'Not Returned', label: 'Not Returned' },
      { value: 'Return In Progress', label: 'Return In Progress' },
      { value: 'Returned', label: 'Returned' },
    ],
    [],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return current.filter((row) => {
      const label = statusLabel(row);
      if (statusFilter && label !== statusFilter) return false;
      if (typeFilter && (row.assetCategory?.trim() || '') !== typeFilter) return false;
      if (!needle) return true;
      const haystack = [
        row.assetCategory,
        row.assetName,
        row.assetCode,
        row.serialNumber,
        row.remarks,
        label,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [current, search, statusFilter, typeFilter]);

  const draftFor = (row: ExitAsset) => drafts[row.id] ?? {};

  const columns = useMemo(
    () => [
      column.accessor('assetCategory', {
        header: 'Asset type',
        meta: { label: 'Asset type' },
        cell: ({ getValue }) => getValue()?.trim() || '—',
      }),
      column.accessor('assetName', {
        header: 'Name / model',
        meta: { label: 'Name / model' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('assetCode', {
        header: 'ID / serial',
        meta: { label: 'ID / serial', cellClassName: 'text-muted-foreground' },
        cell: ({ row }) => (
          <span>
            {row.original.assetCode}
            {row.original.serialNumber ? ` · ${row.original.serialNumber}` : ''}
          </span>
        ),
      }),
      column.accessor('allocatedDate', {
        header: 'Assigned on',
        meta: { label: 'Assigned on' },
        cell: ({ getValue }) => formatDay(String(getValue()).slice(0, 10)),
      }),
      column.accessor((row) => statusLabel(row), {
        id: 'status',
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row }) => (
          <StatusBadge
            label={statusLabel(row.original)}
            tone={statusTone(row.original.allocationStatus, row.original.isCurrent)}
          />
        ),
      }),
      column.display({
        id: 'condition',
        header: 'Condition',
        meta: { label: 'Condition' },
        enableSorting: false,
        cell: ({ row }) => {
          const asset = row.original;
          const draft = draftFor(asset);
          const condition = draft.condition ?? asset.conditionAtReturn ?? 'Good';
          const returned = !asset.isCurrent || /returned/i.test(asset.allocationStatus);
          return (
            <Select
              value={condition}
              disabled={!editable || returned || busy}
              onValueChange={(value) =>
                setDrafts((prev) => ({ ...prev, [asset.id]: { ...prev[asset.id], condition: value } }))
              }
            >
              <SelectTrigger className="h-8 w-[118px] border-primary/35 bg-background/60">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONDITIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        },
      }),
      column.display({
        id: 'remarks',
        header: 'Remarks',
        meta: { label: 'Remarks' },
        enableSorting: false,
        cell: ({ row }) => {
          const asset = row.original;
          const draft = draftFor(asset);
          const note = draft.remarks ?? asset.remarks ?? '';
          const returned = !asset.isCurrent || /returned/i.test(asset.allocationStatus);
          return (
            <Input
              className="h-8 min-w-[140px] bg-background/60"
              value={note}
              disabled={!editable || returned || busy}
              onChange={(e) =>
                setDrafts((prev) => ({
                  ...prev,
                  [asset.id]: { ...prev[asset.id], remarks: e.target.value },
                }))
              }
            />
          );
        },
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Action',
        meta: { label: 'Action', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row }) => {
          const asset = row.original;
          const draft = draftFor(asset);
          const condition = draft.condition ?? asset.conditionAtReturn ?? 'Good';
          const note = draft.remarks ?? asset.remarks ?? '';
          const returned = !asset.isCurrent || /returned/i.test(asset.allocationStatus);
          if (!editable || returned) return null;
          const pendingAck = mode === 'employee' && needsAcknowledgement(asset) && onAcknowledge;
          return (
            <div className="flex flex-wrap justify-end gap-1">
              {pendingAck ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    setAckConfirm({
                      id: asset.id,
                      assetName: asset.assetName,
                      conditionAtReceipt: condition,
                      remarks: note || undefined,
                    })
                  }
                >
                  Acknowledge Receipt
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  onSaveRow(asset.id, {
                    conditionAtReturn: condition,
                    remarks: note,
                    markReturnRequested: mode === 'employee' && !pendingAck,
                  })
                }
              >
                Save
              </Button>
              {mode === 'ops' && onReceive ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => onReceive(asset.id, { conditionAtReturn: condition, remarks: note })}
                >
                  Receive
                </Button>
              ) : null}
            </div>
          );
        },
      }),
    ],
    [busy, drafts, editable, mode, onAcknowledge, onReceive, onSaveRow],
  );

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <ConfirmDialog
        open={Boolean(ackConfirm)}
        onOpenChange={(open) => {
          if (!open) setAckConfirm(null);
        }}
        title="Acknowledge asset receipt"
        description={
          <>
            {ackConfirm?.assetName ? (
              <span className="mb-2 block font-medium text-foreground">{ackConfirm.assetName}</span>
            ) : null}
            I confirm that I have received this company asset and that the asset details and condition
            shown above are correct.
          </>
        }
        confirmLabel="Confirm receipt"
        cancelLabel="Cancel"
        onConfirm={async () => {
          if (!ackConfirm || !onAcknowledge) return;
          await onAcknowledge(ackConfirm.id, {
            conditionAtReceipt: ackConfirm.conditionAtReceipt,
            remarks: ackConfirm.remarks,
          });
          setAckConfirm(null);
        }}
      />
      <div className="space-y-4">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-card/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <Package className="size-4 text-primary" aria-hidden />
            <p className="text-sm font-semibold">Assigned assets ({current.length})</p>
          </div>
          <div className="p-3 sm:p-4">
            <DataTable
              columns={columns}
              data={visible}
              getRowId={(row) => row.id}
              empty={
                <EmptyState
                  icon={Package}
                  title="No assets match"
                  description="Try another search or clear filters."
                />
              }
              toolbar={(table) => (
                <DataTableToolbar
                  table={table}
                  search={
                    <SearchInput onSearch={setSearch} placeholder="Search assets, serial, status" />
                  }
                  filters={
                    <>
                      <FilterSelect
                        label="Statuses"
                        value={statusFilter}
                        options={statusOptions}
                        onChange={setStatusFilter}
                      />
                      <FilterSelect
                        label="Types"
                        value={typeFilter}
                        options={typeOptions}
                        onChange={setTypeFilter}
                      />
                    </>
                  }
                />
              )}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-dashed border-primary/35 bg-card/40 p-4 backdrop-blur-xl sm:p-5">
          <p className="text-sm font-semibold">Upload evidence</p>
          <p className="mt-1 text-xs text-muted-foreground">PDF, JPG, PNG up to 10 MB.</p>
          {editable ? (
            <div className="mt-3">
              <FileUpload
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                multiple
                maxSizeBytes={10 * 1024 * 1024}
                disabled={busy}
                onFilesSelected={(files) => onUploadEvidence(files)}
              />
            </div>
          ) : null}
          {evidence.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {evidence.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
                >
                  <span className="truncate font-medium">{item.fileName}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-success">
                    <CheckCircle2 className="size-3.5" aria-hidden />
                    {formatFileSize(item.fileSizeBytes)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">No evidence uploaded yet.</p>
          )}
        </section>

        {previous.length > 0 ? (
          <section className="rounded-2xl border border-white/10 bg-card/55 p-4 backdrop-blur-xl">
            <p className="text-sm font-semibold">Previous asset assignments</p>
            <ul className="mt-3 space-y-2 text-sm">
              {previous.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap justify-between gap-2 border-b border-white/10 py-2 last:border-0"
                >
                  <span>
                    {row.assetCategory || 'Asset'} · {row.assetName}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDay(row.allocatedDate.slice(0, 10))}
                    {row.actualReturnDate ? ` → ${formatDay(row.actualReturnDate.slice(0, 10))}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
        <div className="rounded-2xl border border-white/10 bg-card/55 p-4 backdrop-blur-xl">
          <p className="text-sm font-semibold">Handover status</p>
          {handoverStatusLabel ? (
            <div className="mt-2">
              <StatusBadge
                label={handoverStatusLabel}
                tone={
                  /returned|cleared/i.test(handoverStatusLabel)
                    ? 'success'
                    : /pending/i.test(handoverStatusLabel)
                      ? 'warning'
                      : 'info'
                }
              />
            </div>
          ) : null}
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {cleared} of {current.length || 0}
          </p>
          <p className="text-xs text-muted-foreground">assets returned</p>
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            <li>Assigned: {current.length}</li>
            <li>Acknowledged: {acknowledgedCount}</li>
            <li>Pending acknowledgement: {pendingAckCount}</li>
            <li>Open for return: {openCount}</li>
            <li>Returned: {cleared}</li>
          </ul>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn('h-full bg-primary transition-all')}
              style={{
                width: `${current.length === 0 ? 100 : Math.round((cleared / current.length) * 100)}%`,
              }}
            />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-card/55 p-4 backdrop-blur-xl">
          <p className="text-sm font-semibold">Handover details</p>
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Handover date</p>
            <Input
              type="date"
              value={handoverDate ?? ''}
              disabled={!editable || busy}
              className="border-white/10 bg-black/25"
              onChange={(e) => onHandoverDateChange?.(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Handover location</p>
            <Input
              value={handoverLocation ?? ''}
              disabled={!editable || busy}
              placeholder="Office / IT desk"
              className="border-white/10 bg-black/25"
              onChange={(e) => onHandoverLocationChange?.(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Remarks</p>
            <Textarea
              rows={3}
              value={remarks ?? ''}
              disabled={!editable || busy}
              className="border-white/10 bg-black/25"
              onChange={(e) => onRemarksChange?.(e.target.value)}
            />
          </div>
        </div>

        {editable && onSubmit ? (
          <Button
            type="button"
            className="w-full gap-2 bg-primary text-primary-foreground shadow-[0_10px_28px_-12px] shadow-primary hover:bg-primary/90"
            disabled={busy}
            onClick={() => onSubmit()}
          >
            <Send className="size-4" aria-hidden />
            Submit for approval
          </Button>
        ) : packageLocked ? (
          <p className="rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-center text-sm text-success">
            {packageStatus?.toUpperCase() === 'APPROVED'
              ? 'HR approved — assets marked Returned.'
              : 'Submitted — awaiting HR verification.'}
          </p>
        ) : null}
      </aside>
    </div>
  );
}
