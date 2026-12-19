import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatDay, prettyRequestStatus } from '@/roles/common/hrms/statusLabel';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { offboardingApi, offboardingKeys } from '@/services/hrms/offboardings';
import type { ResignationApprovalRow } from '@/services/hrms/teamApprovals';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

const REMARKS_MAX = 500;

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-foreground">{value?.trim() || '—'}</p>
    </div>
  );
}

function PendingStyleBadge({ status }: { status: string }) {
  const label = prettyRequestStatus(status);
  const rejected = label === 'Rejected';
  const approved = label === 'Approved' || label === 'Verified';

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
        rejected && 'border-destructive/40 bg-destructive/10 text-destructive',
        approved && 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
        !rejected && !approved && 'border-amber-500/40 bg-amber-500/10 text-amber-400',
      )}
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          rejected && 'bg-destructive',
          approved && 'bg-emerald-400',
          !rejected && !approved && 'bg-amber-400',
        )}
        aria-hidden
      />
      {label}
    </span>
  );
}

type Props = {
  open: boolean;
  row: ResignationApprovalRow | null;
  busy?: boolean;
  onOpenChange: (open: boolean) => void;
  onDecide: (approve: boolean, remarks: string) => void;
};

/** Compact right drawer — manager/HR offboarding request review (glass mockup). */
export function ManagerApprovalDetailPane({ open, row, busy, onOpenChange, onDecide }: Props) {
  const [remarks, setRemarks] = useState('');
  const [tab, setTab] = useState('details');
  const canDecide = Boolean(row?.canManagerDecide || row?.canHrDecide);

  useEffect(() => {
    setRemarks(row?.managerRemarks ?? '');
    setTab('details');
  }, [row?.id, row?.managerRemarks]);

  const detail = useQuery({
    queryKey: row ? offboardingKeys.detail(row.id) : ['offboarding', 'detail', 'none'],
    queryFn: () => offboardingApi.get(row!.id),
    enabled: Boolean(open && row?.id),
  });

  const caseDetail = detail.data;
  const roleLine = row
    ? [row.designationName, row.departmentName].filter(Boolean).join(' | ')
    : '';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton
        className={cn(
          'flex w-full flex-col gap-0 overflow-hidden border-l border-white/10 p-0',
          'bg-card/80 backdrop-blur-xl backdrop-saturate-150 sm:max-w-xl',
          'shadow-[0_0_40px_-12px_rgba(0,0,0,0.65)]',
        )}
      >
        {row ? (
          <>
            <SheetHeader className="space-y-3 border-b border-white/10">
              <div className="flex items-start gap-3">
                <PersonAvatar
                  name={row.employeeName}
                  code={row.employeeCode}
                  designation={row.designationName ?? undefined}
                  size="md"
                  previewable={false}
                  className="size-11 ring-1 ring-primary/35 [&_[data-slot=avatar-fallback]]:bg-primary/20 [&_[data-slot=avatar-fallback]]:font-semibold [&_[data-slot=avatar-fallback]]:text-primary"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <SheetTitle className="truncate text-base font-semibold sm:text-lg">
                      {row.employeeName}
                    </SheetTitle>
                    <PendingStyleBadge status={row.status} />
                  </div>
                  <SheetDescription className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    <span className="block truncate">
                      {row.employeeCode}
                      {roleLine ? ` · ${roleLine}` : ''}
                    </span>
                    <span className="mt-0.5 block">Case {row.caseNumber}</span>
                  </SheetDescription>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Requested {formatDay(row.requestedOn?.slice(0, 10) || row.requestedOn)}
                {row.managerReviewedDate
                  ? ` · Reviewed ${formatDay(row.managerReviewedDate.slice(0, 10))}`
                  : ''}
              </p>
            </SheetHeader>

            <Tabs
              value={tab}
              onValueChange={setTab}
              className="flex min-h-0 flex-1 flex-col gap-0"
            >
              <div className="border-b border-white/10 px-6 pt-3">
                <TabsList className="h-auto w-full flex-wrap justify-start">
                  <TabsTrigger value="details" className="text-xs sm:text-sm">
                    Request details
                  </TabsTrigger>
                  <TabsTrigger value="clearance" className="text-xs sm:text-sm">
                    Clearance
                  </TabsTrigger>
                  <TabsTrigger value="handover" className="text-xs sm:text-sm">
                    Handover
                  </TabsTrigger>
                  <TabsTrigger value="documents" className="text-xs sm:text-sm">
                    Documents
                  </TabsTrigger>
                  <TabsTrigger value="history" className="text-xs sm:text-sm">
                    History
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                <TabsContent value="details" className="mt-0 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Last working date" value={formatDay(row.lastWorkingDate)} />
                    <Field
                      label="Notice period"
                      value={row.noticePeriodDays != null ? `${row.noticePeriodDays} Days` : '—'}
                    />
                    <Field label="Total experience" value={row.experienceLabel} />
                    <Field
                      label="Requested relieving date"
                      value={formatDay(row.lastWorkingDate)}
                    />
                    <Field label="Exit type" value={row.separationType} />
                    <Field label="Department" value={row.departmentName} />
                    <Field label="Position" value={row.designationName} />
                    <Field label="Next action" value={row.nextAction} />
                  </div>
                  <Field label="Reason for leaving" value={row.reason} />
                  <Field label="Additional comments" value={row.details} />
                </TabsContent>

                <TabsContent value="clearance" className="mt-0 space-y-3 text-sm">
                  <Field label="Open assets" value={String(row.openAssets)} />
                  {detail.isLoading ? <LoadingState variant="rows" rows={2} /> : null}
                  {(caseDetail?.exceptions ?? []).length > 0 ? (
                    <ul className="space-y-2">
                      {caseDetail!.exceptions.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                        >
                          <p className="font-medium">
                            {item.category} · {item.severity}
                          </p>
                          <p className="text-xs text-muted-foreground">{item.reason}</p>
                          <p className="mt-1 text-xs">Status: {item.status}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">
                      Full clearance checklist appears after exit process starts. Open assets are
                      shown above.
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="handover" className="mt-0 space-y-3 text-sm">
                  {detail.isLoading ? <LoadingState variant="rows" rows={2} /> : null}
                  {caseDetail ? (
                    <div className="grid gap-3">
                      <Field label="Handover status" value={caseDetail.handoverStatus} />
                      <Field label="Recipient" value={caseDetail.handoverRecipient} />
                      <Field label="Key contacts" value={caseDetail.handoverKeyContacts} />
                      <Field label="Critical systems" value={caseDetail.handoverCriticalSystems} />
                      <Field label="Docs location" value={caseDetail.handoverDocsLocation} />
                      <Field label="Plan notes" value={caseDetail.handoverPlanNotes} />
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      Handover plan will show after the employee submits it.
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="documents" className="mt-0 space-y-2 text-sm">
                  {detail.isLoading ? <LoadingState variant="rows" rows={2} /> : null}
                  {(caseDetail?.documents ?? []).length > 0 ? (
                    <ul className="space-y-2">
                      {caseDetail!.documents.map((doc) => (
                        <li
                          key={doc.id}
                          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                        >
                          <p className="font-medium">{doc.documentType}</p>
                          <p className="text-xs text-muted-foreground">
                            {doc.fileName || '—'} · {doc.documentStatus}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">No exit documents generated yet.</p>
                  )}
                </TabsContent>

                <TabsContent value="history" className="mt-0 space-y-2 text-sm">
                  {detail.isLoading ? <LoadingState variant="rows" rows={2} /> : null}
                  {(caseDetail?.history ?? []).length > 0 ? (
                    <ul className="space-y-2">
                      {caseDetail!.history.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                        >
                          <p className="font-medium">{item.action}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDay(item.createdDate.slice(0, 10))}
                            {item.toStatus ? ` · ${item.toStatus}` : ''}
                          </p>
                          {item.remarks ? <p className="mt-1 text-xs">{item.remarks}</p> : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">No history yet.</p>
                  )}
                </TabsContent>
              </div>
            </Tabs>

            {canDecide ? (
              <div className="space-y-3 border-t border-white/10 bg-black/20 px-6 py-4">
                <div>
                  <label className="text-sm font-medium" htmlFor="mgr-remarks">
                    {row.canHrDecide ? 'HR remarks' : 'Manager remarks'}
                  </label>
                  <Textarea
                    id="mgr-remarks"
                    className="mt-1.5 border-white/10 bg-black/25"
                    rows={3}
                    maxLength={REMARKS_MAX}
                    value={remarks}
                    disabled={busy}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Optional on approve; required on reject"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {remarks.length}/{REMARKS_MAX}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-white/20 bg-white/5 hover:bg-white/10"
                    disabled={busy}
                    onClick={() => onOpenChange(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    className="bg-rose-700/90 text-white hover:bg-rose-700"
                    disabled={busy}
                    onClick={() => {
                      const note = remarks.trim();
                      if (!note) {
                        notify.warning('Enter remarks before rejecting this request');
                        return;
                      }
                      onDecide(false, note);
                    }}
                  >
                    Reject request
                  </Button>
                  <Button
                    type="button"
                    className="bg-primary text-primary-foreground shadow-[0_10px_28px_-12px] shadow-primary hover:bg-primary/90"
                    disabled={busy}
                    onClick={() => onDecide(true, remarks.trim())}
                  >
                    Approve &amp; proceed
                  </Button>
                </div>
              </div>
            ) : (
              <div className="border-t border-white/10 px-6 py-4 text-sm text-muted-foreground">
                This request is not waiting for your decision.
                <div className="mt-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-white/20 bg-white/5"
                    onClick={() => onOpenChange(false)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
