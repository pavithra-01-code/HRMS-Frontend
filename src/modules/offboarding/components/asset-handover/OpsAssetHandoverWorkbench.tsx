import { CheckCircle2, FileText, ImageIcon, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { FileUpload } from '@/components/forms/FileUpload';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { historyActionLabel } from '@/modules/offboarding/utils/assetHandoverStatus';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import type {
  AssetHandoverPackage,
  AssignableExitAsset,
  ExitAsset,
} from '@/services/hrms/offboardings';
import { formatFileSize } from '@/utils/format/formatFileSize';
import { cn } from '@/utils/cn';

const CONDITIONS = ['Good', 'Fair', 'Damaged', 'Missing', 'Not Assigned'];
const CATEGORIES = ['Laptop', 'Mouse', 'Keyboard', 'Charger', 'Monitor', 'ID Card', 'Access Card', 'Other'];

export type ChecklistAddPayload = {
  mode: 'assigned' | 'manual';
  allocationId?: string;
  assetName?: string;
  assetCategory?: string;
  assetCode?: string;
  serialNumber?: string;
  expectedCondition?: string;
  isMandatory?: boolean;
  remarks?: string;
};

function isReturned(row: ExitAsset) {
  return !row.isCurrent || /returned/i.test(row.allocationStatus);
}

function statusTone(row: ExitAsset): StatusTone {
  return isReturned(row) ? 'success' : 'danger';
}

function statusLabel(row: ExitAsset) {
  return isReturned(row) ? 'Returned' : 'Not Returned';
}

export type OpsAssetHandoverWorkbenchProps = {
  packageData: AssetHandoverPackage;
  assignableAssets: AssignableExitAsset[];
  employeeLabel?: string;
  caseNumber?: string;
  busy?: boolean;
  drafts: Record<string, { condition?: string; remarks?: string }>;
  onDraftChange: (id: string, patch: { condition?: string; remarks?: string }) => void;
  handoverDate: string;
  handoverLocation: string;
  receivedByUserId: string;
  remarks: string;
  onHandoverDateChange: (value: string) => void;
  onHandoverLocationChange: (value: string) => void;
  onReceivedByChange: (value: string) => void;
  onRemarksChange: (value: string) => void;
  onAddAsset: (payload: ChecklistAddPayload) => Promise<void>;
  onMarkReturned: (allocationIds: string[]) => Promise<void>;
  onUploadEvidence: (files: File[]) => Promise<void>;
  onSaveDraft: () => Promise<void>;
  onSubmit: () => Promise<void>;
  onApprove: () => Promise<void>;
  onReject?: (reason: string) => Promise<void>;
  onResolveException?: (exceptionId: string, resolution: string) => Promise<void>;
  onCancel: () => void;
};

/** Ops-only Asset Handover desk UI aligned to the offboarding mockup. */
export function OpsAssetHandoverWorkbench({
  packageData,
  assignableAssets,
  employeeLabel,
  caseNumber,
  busy,
  drafts,
  onDraftChange,
  handoverDate,
  handoverLocation,
  receivedByUserId,
  remarks,
  onHandoverDateChange,
  onHandoverLocationChange,
  onReceivedByChange,
  onRemarksChange,
  onAddAsset,
  onMarkReturned,
  onUploadEvidence,
  onSaveDraft,
  onSubmit,
  onApprove,
  onReject,
  onResolveException,
  onCancel,
}: OpsAssetHandoverWorkbenchProps) {
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<'assigned' | 'manual'>('assigned');
  const [pickAllocationId, setPickAllocationId] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualCategory, setManualCategory] = useState('Laptop');
  const [manualCode, setManualCode] = useState('');
  const [manualSerial, setManualSerial] = useState('');
  const [expectedCondition, setExpectedCondition] = useState('Good');
  const [isMandatory, setIsMandatory] = useState(true);
  const [addRemarks, setAddRemarks] = useState('');
  const [resolveNotes, setResolveNotes] = useState<Record<string, string>>({});
  const [confirmReturn, setConfirmReturn] = useState(false);

  const selectedAssignable = useMemo(
    () => assignableAssets.find((item) => item.allocationId === pickAllocationId),
    [assignableAssets, pickAllocationId],
  );

  const resetAddForm = () => {
    setAddMode('assigned');
    setPickAllocationId('');
    setManualName('');
    setManualCategory('Laptop');
    setManualCode('');
    setManualSerial('');
    setExpectedCondition('Good');
    setIsMandatory(true);
    setAddRemarks('');
  };

  const canSubmitAdd =
    addMode === 'assigned'
      ? Boolean(pickAllocationId)
      : Boolean(manualName.trim());

  // Keep returned rows in the checklist (mockup) instead of moving them to history only.
  const current = useMemo(() => packageData.assets, [packageData.assets]);
  const previous = useMemo(
    () => packageData.assets.filter((row) => !row.isCurrent && !/returned/i.test(row.allocationStatus)),
    [packageData.assets],
  );
  const openRows = current.filter((row) => !isReturned(row));
  const selectedIds = openRows.filter((row) => selected[row.id]).map((row) => row.id);
  const returnedCount = current.filter((row) => isReturned(row)).length;
  const pct =
    packageData.activitiesTotal === 0
      ? 100
      : Math.round((packageData.activitiesCompleted / packageData.activitiesTotal) * 100);
  const canEdit = packageData.canEdit;

  const toggleAll = (checked: boolean) => {
    const next: Record<string, boolean> = {};
    for (const row of openRows) next[row.id] = checked;
    setSelected(next);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
              <div>
                <p className="text-sm font-semibold">Assigned Assets</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  List of assets assigned to the employee. Tick the items returned and update the condition.
                </p>
              </div>
              {canEdit ? (
                <Button type="button" size="sm" disabled={busy} onClick={() => setAddOpen(true)}>
                  <Plus className="size-4" aria-hidden />
                  Add Asset
                </Button>
              ) : null}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">
                      <Checkbox
                        checked={openRows.length > 0 && selectedIds.length === openRows.length}
                        disabled={!canEdit || openRows.length === 0 || busy}
                        onCheckedChange={(value) => toggleAll(value === true)}
                        aria-label="Select all open assets"
                      />
                    </th>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Asset Type</th>
                    <th className="px-3 py-2">Asset Name / Model</th>
                    <th className="px-3 py-2">Asset ID / Serial No.</th>
                    <th className="px-3 py-2">Assigned On</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Return date</th>
                    <th className="px-3 py-2">Verified by</th>
                    <th className="px-3 py-2">Condition</th>
                    <th className="px-3 py-2">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {current.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">
                        No assets on this checklist yet. Use Add Asset to select from assigned company
                        property or add an item manually.
                      </td>
                    </tr>
                  ) : (
                    current.map((row, index) => {
                      const draft = drafts[row.id] ?? {};
                      const condition = draft.condition ?? row.conditionAtReturn ?? 'Good';
                      const note = draft.remarks ?? row.remarks ?? '';
                      const returned = isReturned(row);
                      return (
                        <tr key={row.id} className="border-t">
                          <td className="px-3 py-2">
                            <Checkbox
                              checked={Boolean(selected[row.id])}
                              disabled={!canEdit || returned || busy}
                              onCheckedChange={(value) =>
                                setSelected((prev) => ({ ...prev, [row.id]: value === true }))
                              }
                              aria-label={`Select ${row.assetName}`}
                            />
                          </td>
                          <td className="px-3 py-2 tabular-nums">{index + 1}</td>
                          <td className="px-3 py-2">{row.assetCategory || '—'}</td>
                          <td className="px-3 py-2 font-medium">{row.assetName}</td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {row.assetCode}
                            {row.serialNumber ? ` · ${row.serialNumber}` : ''}
                          </td>
                          <td className="px-3 py-2">{formatDay(row.allocatedDate.slice(0, 10))}</td>
                          <td className="px-3 py-2">
                            <StatusBadge label={statusLabel(row)} tone={statusTone(row)} />
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {row.actualReturnDate ? formatDay(row.actualReturnDate.slice(0, 10)) : '—'}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">{row.verifiedByName || '—'}</td>
                          <td className="px-3 py-2">
                            <Select
                              value={condition}
                              disabled={!canEdit || returned || busy}
                              onValueChange={(value) => onDraftChange(row.id, { condition: value })}
                            >
                              <SelectTrigger className="h-8 w-[110px]">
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
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              className="h-8 min-w-[120px]"
                              value={note}
                              disabled={!canEdit || returned || busy}
                              onChange={(e) => onDraftChange(row.id, { remarks: e.target.value })}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {returnedCount} of {current.length} assets returned
              </p>
              {canEdit ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={busy || selectedIds.length === 0 || !packageData.canMarkReturned}
                  onClick={() => setConfirmReturn(true)}
                >
                  Verify return
                </Button>
              ) : null}
            </div>
          </div>

          {(packageData.exceptions?.length ?? 0) > 0 ? (
            <div className="rounded-xl border bg-card p-4">
              <p className="text-sm font-semibold">Asset exceptions</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Missing or damaged items stay visible until resolved or waived. Recovery is not automatic.
              </p>
              <ul className="mt-3 space-y-3">
                {packageData.exceptions!.map((item) => (
                  <li key={item.id} className="rounded-lg border px-3 py-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge
                        label={item.status}
                        tone={/open/i.test(item.status) ? 'danger' : 'success'}
                      />
                      <span className="text-xs text-muted-foreground">
                        {item.category} · {item.severity}
                      </span>
                    </div>
                    <p className="mt-1">{item.reason}</p>
                    {item.resolution ? (
                      <p className="mt-1 text-xs text-muted-foreground">Resolution: {item.resolution}</p>
                    ) : null}
                    {/open/i.test(item.status) && onResolveException ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Input
                          className="h-8 max-w-sm"
                          placeholder="Resolution / waiver notes"
                          value={resolveNotes[item.id] ?? ''}
                          onChange={(e) =>
                            setResolveNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy || !(resolveNotes[item.id] ?? '').trim()}
                          onClick={() => {
                            const note = (resolveNotes[item.id] ?? '').trim();
                            if (!note) return;
                            onResolveException(item.id, note);
                          }}
                        >
                          Resolve / waive
                        </Button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {(packageData.history?.length ?? 0) > 0 ? (
            <div className="rounded-xl border bg-card p-4">
              <p className="text-sm font-semibold">Handover history</p>
              <ol className="mt-3 space-y-3 border-l border-border/80 pl-4">
                {packageData.history!.map((item) => (
                  <li key={item.id} className="relative text-sm">
                    <span className="absolute -left-[1.3rem] top-1 size-2 rounded-full bg-primary" />
                    <p className="font-medium">{historyActionLabel(item.action)}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.actorName || 'System'} · {new Date(item.createdDate).toLocaleString()}
                    </p>
                    {item.remarks ? <p className="mt-0.5 text-muted-foreground">{item.remarks}</p> : null}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold">Uploaded Evidence</p>
            <p className="mt-1 text-xs text-muted-foreground">Drag and drop JPG, PNG or PDF (max 10 MB).</p>
            {canEdit ? (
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
            {packageData.evidence.length > 0 ? (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {packageData.evidence.map((item) => {
                  const image = /image|jpg|jpeg|png/i.test(item.contentType || item.fileName);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm"
                    >
                      <span className="flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        {image ? <ImageIcon className="size-4" aria-hidden /> : <FileText className="size-4" aria-hidden />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{item.fileName}</span>
                        <span className="text-xs text-muted-foreground">{formatFileSize(item.fileSizeBytes)}</span>
                      </span>
                      <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">No evidence uploaded yet.</p>
            )}
          </div>

          {previous.length > 0 ? (
            <div className="rounded-xl border bg-card p-4">
              <p className="text-sm font-semibold">Previous Asset Assignments</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Asset</th>
                      <th className="py-2 pr-3">Assigned</th>
                      <th className="py-2">Returned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previous.map((row) => (
                      <tr key={row.id} className="border-t">
                        <td className="py-2 pr-3">
                          {row.assetCategory || 'Asset'} · {row.assetName}
                        </td>
                        <td className="py-2 pr-3 text-muted-foreground">
                          {formatDay(row.allocatedDate.slice(0, 10))}
                        </td>
                        <td className="py-2 text-muted-foreground">
                          {row.actualReturnDate ? formatDay(row.actualReturnDate.slice(0, 10)) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold">Offboarding Status</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{pct}%</p>
            <p className="text-xs text-muted-foreground">
              {packageData.activitiesCompleted} of {packageData.activitiesTotal} activities completed
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div className={cn('h-full bg-primary transition-all')} style={{ width: `${pct}%` }} />
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
              {packageData.activities.map((item) => (
                <li key={item.key} className="flex items-center gap-2">
                  <CheckCircle2
                    className={cn('size-3.5', item.completed ? 'text-success' : 'text-muted-foreground/40')}
                    aria-hidden
                  />
                  {item.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold">Handover Details</p>
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Handover Date</p>
              <Input
                type="date"
                value={handoverDate}
                disabled={!canEdit || busy}
                onChange={(e) => onHandoverDateChange(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Handover Location</p>
              <Select
                value={handoverLocation || '__none'}
                disabled={!canEdit || busy}
                onValueChange={(value) => onHandoverLocationChange(value === '__none' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select location</SelectItem>
                  {packageData.locations.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                  {handoverLocation && !packageData.locations.includes(handoverLocation) ? (
                    <SelectItem value={handoverLocation}>{handoverLocation}</SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Received By</p>
              <Select
                value={receivedByUserId || '__none'}
                disabled={!canEdit || busy}
                onValueChange={(value) => onReceivedByChange(value === '__none' ? '' : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select receiver" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select receiver</SelectItem>
                  {packageData.receivers.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                      {item.title ? `, ${item.title}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Remarks (Optional)</p>
              <Textarea
                rows={4}
                maxLength={500}
                value={remarks}
                disabled={!canEdit || busy}
                onChange={(e) => onRemarksChange(e.target.value.slice(0, 500))}
              />
              <p className="text-right text-[11px] text-muted-foreground">{remarks.length}/500</p>
            </div>
          </div>

          <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-sm">
            <p className="font-semibold">Next Steps</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-muted-foreground">
              <li>Verify mandatory assets are returned or marked.</li>
              <li>Upload return evidence photos if available.</li>
              <li>Submit the handover for clearance approval.</li>
              <li>Complete final offboarding after approval.</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card/95 px-4 py-3 backdrop-blur">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <Button type="button" variant="outline" disabled={busy} onClick={() => onSaveDraft()}>
              Save as Draft
            </Button>
          ) : null}
          {packageData.canReject && onReject ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setRejectReason('');
                setRejectOpen(true);
              }}
            >
              Reject
            </Button>
          ) : null}
          {packageData.canApprove ? (
            <Button type="button" disabled={busy} onClick={() => onApprove()}>
              Approve Handover
            </Button>
          ) : null}
          {canEdit ? (
            <Button type="button" disabled={busy || !packageData.canSubmit} onClick={() => onSubmit()}>
              Submit for Approval
            </Button>
          ) : null}
        </div>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject asset handover</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            The package returns to an editable state (In Progress). A rejection reason is required.
          </p>
          <Textarea
            rows={4}
            maxLength={500}
            value={rejectReason}
            disabled={busy}
            placeholder="Reason for rejection…"
            onChange={(e) => setRejectReason(e.target.value.slice(0, 500))}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busy || !rejectReason.trim() || !onReject}
              onClick={async () => {
                await onReject?.(rejectReason.trim());
                setRejectOpen(false);
                setRejectReason('');
              }}
            >
              Confirm reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmReturn} onOpenChange={setConfirmReturn}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify physical return</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Confirm you have physically received {selectedIds.length} selected asset
            {selectedIds.length === 1 ? '' : 's'}. Employee self-reports do not verify clearance.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmReturn(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onMarkReturned(selectedIds);
                setSelected({});
                setConfirmReturn(false);
              }}
            >
              Confirm verification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) resetAddForm();
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto overscroll-contain">
          <DialogHeader>
            <DialogTitle>Add Asset</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Add a company asset to the checklist for this offboarding case.
          </p>
          {(employeeLabel || caseNumber) && (
            <div className="rounded-lg border bg-muted/30 px-3 py-2 text-sm">
              <p className="font-medium">{employeeLabel}</p>
              {caseNumber ? <p className="text-xs text-muted-foreground">Case {caseNumber}</p> : null}
            </div>
          )}

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Asset information</p>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2">
              <input
                type="radio"
                className="mt-1"
                checked={addMode === 'assigned'}
                onChange={() => setAddMode('assigned')}
              />
              <span>
                <span className="block text-sm font-medium">Select from Assigned Assets</span>
                <span className="text-xs text-muted-foreground">Choose from assets assigned to this employee.</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2">
              <input
                type="radio"
                className="mt-1"
                checked={addMode === 'manual'}
                onChange={() => setAddMode('manual')}
              />
              <span>
                <span className="block text-sm font-medium">Add Asset Manually</span>
                <span className="text-xs text-muted-foreground">Add an asset not assigned in the system.</span>
              </span>
            </label>

            {addMode === 'assigned' ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">Asset *</p>
                <Select
                  value={pickAllocationId || '__none'}
                  onValueChange={(value) => setPickAllocationId(value === '__none' ? '' : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an assigned asset" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Select an assigned asset</SelectItem>
                    {assignableAssets.map((item) => (
                      <SelectItem key={item.allocationId} value={item.allocationId}>
                        {[item.assetCategory, item.assetName, item.assetCode].filter(Boolean).join(' · ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {assignableAssets.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No remaining assigned assets to add. Use manual entry for ID cards or other property.
                  </p>
                ) : null}
                {selectedAssignable ? (
                  <div className="rounded-lg border px-3 py-2 text-sm">
                    <p className="font-medium">
                      {selectedAssignable.assetName}{' '}
                      <span className="text-xs text-muted-foreground">{selectedAssignable.assetCategory}</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Code {selectedAssignable.assetCode}
                      {selectedAssignable.serialNumber ? ` · SN ${selectedAssignable.serialNumber}` : ''}
                      {' · Assigned '}
                      {formatDay(selectedAssignable.allocatedDate.slice(0, 10))}
                      {selectedAssignable.currentCondition
                        ? ` · Condition ${selectedAssignable.currentCondition}`
                        : ''}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Asset name *</p>
                  <Input value={manualName} onChange={(e) => setManualName(e.target.value)} maxLength={200} />
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Category</p>
                  <Select value={manualCategory} onValueChange={setManualCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Reference / asset code</p>
                  <Input value={manualCode} onChange={(e) => setManualCode(e.target.value)} maxLength={80} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Serial number</p>
                  <Input value={manualSerial} onChange={(e) => setManualSerial(e.target.value)} maxLength={100} />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Handover details</p>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Expected return condition *</p>
              <Select value={expectedCondition} onValueChange={setExpectedCondition}>
                <SelectTrigger>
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
            </div>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Is mandatory</span>
              <input
                type="checkbox"
                checked={isMandatory}
                onChange={(e) => setIsMandatory(e.target.checked)}
              />
            </label>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Remarks</p>
              <Textarea
                rows={3}
                maxLength={250}
                value={addRemarks}
                onChange={(e) => setAddRemarks(e.target.value.slice(0, 250))}
                placeholder="Any additional remarks (optional)..."
              />
              <p className="text-right text-[11px] text-muted-foreground">{addRemarks.length}/250</p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!canSubmitAdd || busy}
              onClick={async () => {
                await onAddAsset(
                  addMode === 'assigned'
                    ? {
                        mode: 'assigned',
                        allocationId: pickAllocationId,
                        expectedCondition,
                        isMandatory,
                        remarks: addRemarks || undefined,
                      }
                    : {
                        mode: 'manual',
                        assetName: manualName.trim(),
                        assetCategory: manualCategory,
                        assetCode: manualCode || undefined,
                        serialNumber: manualSerial || undefined,
                        expectedCondition,
                        isMandatory,
                        remarks: addRemarks || undefined,
                      },
                );
                resetAddForm();
                setAddOpen(false);
              }}
            >
              Add Asset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
