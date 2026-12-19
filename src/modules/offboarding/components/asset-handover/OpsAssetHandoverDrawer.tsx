import { CheckCircle2, Package } from 'lucide-react';

import {
  CompactFormSheet,
  CompactSummaryCard,
} from '@/components/common/CompactFormSheet';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { HandoverStatusPill } from '@/modules/offboarding/components/asset-handover/HandoverStatusPill';
import { HANDOVER_STATUS } from '@/modules/offboarding/utils/assetHandoverStatus';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import type { AssetHandoverPackage, ExitAsset } from '@/services/hrms/offboardings';
import { cn } from '@/utils/cn';

function assetStatusLabel(row: ExitAsset) {
  if (!row.isCurrent || /returned/i.test(row.allocationStatus) || /returned/i.test(row.conditionAtReturn ?? ''))
    return 'Returned';
  if (/returnrequested/i.test(row.allocationStatus)) return 'Return requested';
  return 'Pending';
}

function assetTone(label: string): StatusTone {
  if (label === 'Returned') return 'success';
  if (label === 'Return requested') return 'warning';
  return 'danger';
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packageData?: AssetHandoverPackage | null;
  loading?: boolean;
  errorMessage?: string | null;
  busy?: boolean;
  decisionStatus: 'keep' | 'approved' | 'rejected';
  remarks: string;
  onDecisionStatusChange: (value: 'keep' | 'approved' | 'rejected') => void;
  onRemarksChange: (value: string) => void;
  onApprove: () => Promise<void>;
  onReject?: () => Promise<void>;
  onOpenFullChecklist?: () => void;
};

/** Compact right drawer — handed-over assets + HR approve → Returned. */
export function OpsAssetHandoverDrawer({
  open,
  onOpenChange,
  packageData,
  loading,
  errorMessage,
  busy,
  decisionStatus,
  remarks,
  onDecisionStatusChange,
  onRemarksChange,
  onApprove,
  onReject,
  onOpenFullChecklist,
}: Props) {
  const statusLabel = packageData?.handoverStatusLabel || packageData?.status || HANDOVER_STATUS.notStarted;
  const canApprove = Boolean(packageData?.canApprove);
  const canReject = Boolean(packageData?.canReject && onReject);
  const assets = packageData?.assets ?? [];

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Handover details"
      description="Review submitted assets and approve to mark them Returned."
      width="xl"
      summary={
        packageData ? (
          <CompactSummaryCard
            icon={<Package className="size-5" />}
            title={
              <>
                {packageData.employeeName}{' '}
                <span className="font-normal text-muted-foreground">
                  ({packageData.employeeCode})
                </span>
              </>
            }
            subtitle={[
              packageData.designationName,
              packageData.departmentName,
              packageData.caseNumber ? `Case ${packageData.caseNumber}` : null,
              packageData.lastWorkingDate
                ? `LWD ${formatDay(packageData.lastWorkingDate)}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          />
        ) : undefined
      }
      footer={
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {onOpenFullChecklist ? (
            <Button type="button" variant="outline" disabled={busy} onClick={onOpenFullChecklist}>
              Open full checklist
            </Button>
          ) : null}
          {canReject && decisionStatus === 'rejected' ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy || !remarks.trim()}
              onClick={() => void onReject?.()}
            >
              Confirm reject
            </Button>
          ) : null}
          {canApprove && decisionStatus === 'approved' ? (
            <Button
              type="button"
              disabled={busy}
              onClick={() => void onApprove()}
            >
              <CheckCircle2 className="size-4" aria-hidden />
              Approve &amp; mark Returned
            </Button>
          ) : null}
        </>
      }
    >
      {loading ? <LoadingState variant="rows" /> : null}
      {errorMessage ? <PageNotice tone="danger">{errorMessage}</PageNotice> : null}

      {packageData && !loading ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Handover status</p>
            <HandoverStatusPill status={statusLabel} />
          </div>

          {canApprove || canReject ? (
            <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="ah-decision-status">Mark status</Label>
                <Select
                  value={decisionStatus}
                  onValueChange={(value) => {
                    if (value === 'approved') onDecisionStatusChange('approved');
                    else if (value === 'rejected') onDecisionStatusChange('rejected');
                    else onDecisionStatusChange('keep');
                  }}
                  disabled={busy}
                >
                  <SelectTrigger id="ah-decision-status" aria-label="Handover decision status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="keep">Pending Verification</SelectItem>
                    {canApprove ? (
                      <SelectItem value="approved">Approved (Returned)</SelectItem>
                    ) : null}
                    {canReject ? <SelectItem value="rejected">Rejected</SelectItem> : null}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ah-decision-remarks">
                  {decisionStatus === 'rejected' ? 'Rejection reason (required)' : 'Remarks (optional)'}
                </Label>
                <Textarea
                  id="ah-decision-remarks"
                  rows={3}
                  maxLength={500}
                  value={remarks}
                  disabled={busy}
                  placeholder={
                    decisionStatus === 'rejected'
                      ? 'Reason for rejection…'
                      : 'Any notes for this approval…'
                  }
                  onChange={(e) => onRemarksChange(e.target.value.slice(0, 500))}
                />
              </div>
            </div>
          ) : statusLabel === HANDOVER_STATUS.cleared ? (
            <PageNotice tone="success">This handover is approved. Assets are marked Returned.</PageNotice>
          ) : null}

          <div>
            <p className="mb-2 text-sm font-semibold">Handed-over assets</p>
            <div className="overflow-hidden rounded-xl border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Asset</th>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Condition</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                        No checklist assets yet.
                      </td>
                    </tr>
                  ) : (
                    assets.map((row) => {
                      const label = assetStatusLabel(row);
                      return (
                        <tr key={row.id} className="border-t">
                          <td className="px-3 py-2">
                            <p className="font-medium">{row.assetName}</p>
                            <p className="text-xs text-muted-foreground">
                              {row.assetCategory || '—'}
                            </p>
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {row.assetCode}
                            {row.serialNumber ? (
                              <span className="block text-xs">S/N {row.serialNumber}</span>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {row.conditionAtReturn || '—'}
                          </td>
                          <td className="px-3 py-2">
                            <StatusBadge label={label} tone={assetTone(label)} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className={cn('mt-2 text-xs text-muted-foreground')}>
              {packageData.returnedCount} returned · {packageData.pendingAssetCount ?? 0} pending
              {packageData.openExceptionCount
                ? ` · ${packageData.openExceptionCount} exceptions`
                : ''}
            </p>
          </div>
        </div>
      ) : null}
    </CompactFormSheet>
  );
}
