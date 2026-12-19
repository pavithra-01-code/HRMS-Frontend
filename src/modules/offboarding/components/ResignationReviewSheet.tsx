import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatDay, prettyRequestStatus } from '@/roles/common/hrms/statusLabel';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import type { ResignationApprovalRow } from '@/services/hrms/teamApprovals';

type Props = {
  row: ResignationApprovalRow | null;
  open: boolean;
  busy?: boolean;
  onOpenChange: (open: boolean) => void;
  onDecide: (approve: boolean, remarks: string) => void;
};

/** Page 2 — Manager / HR approval review (mockup). */
export function ResignationReviewSheet({ row, open, busy, onOpenChange, onDecide }: Props) {
  const [remarks, setRemarks] = useState('');
  const canDecide = Boolean(row?.canManagerDecide || row?.canHrDecide);

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setRemarks('');
        onOpenChange(next);
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-xl">
        <SheetHeader className="space-y-3">
          <div className="flex items-start gap-3">
            <PersonAvatar name={row?.employeeName ?? '—'} size="md" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate">{row?.employeeName ?? 'Exit request'}</SheetTitle>
              <SheetDescription>
                {row?.employeeCode ? `${row.employeeCode} · ` : ''}
                {row?.caseNumber ?? ''}
                {row?.separationType ? ` · ${row.separationType}` : ''}
              </SheetDescription>
            </div>
            {row ? (
              <StatusBadge label={prettyRequestStatus(row.status)} tone="warning" />
            ) : null}
          </div>
          <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Last working day</dt>
              <dd className="font-medium">{formatDay(row?.lastWorkingDate)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Open assets</dt>
              <dd className="font-medium tabular-nums">{row?.openAssets ?? 0}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Next action</dt>
              <dd className="font-medium">{row?.nextAction ?? '—'}</dd>
            </div>
          </dl>
        </SheetHeader>

        <SheetBody>
          <Tabs defaultValue="details" className="flex-1">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="details">Employee details</TabsTrigger>
              <TabsTrigger value="handover">Handover</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-4 space-y-3 text-sm">
              <Field label="Reason for leaving" value={row?.reason || '—'} />
              <Field label="Additional comments" value={row?.details || '—'} />
              <Field label="Status" value={prettyRequestStatus(row?.status ?? '')} />
            </TabsContent>

            <TabsContent value="handover" className="mt-4 text-sm text-muted-foreground">
              Handover summary will appear here after the employee submits a handover plan (later
              page).
            </TabsContent>

            <TabsContent value="documents" className="mt-4 text-sm text-muted-foreground">
              Exit documents and relieving letter preview land with the HR letter page.
            </TabsContent>
          </Tabs>

          {canDecide ? (
            <div className="space-y-2 border-t pt-4">
              <label className="text-sm font-medium" htmlFor="manager-remarks">
                {row?.canHrDecide ? 'HR remarks' : 'Manager remarks'}
              </label>
              <Textarea
                id="manager-remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={3}
                placeholder="Optional on approve; required on reject"
                disabled={busy}
              />
            </div>
          ) : null}
        </SheetBody>

        <SheetFooter className="flex-row justify-end gap-2 sm:space-x-0">
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {canDecide ? (
            <>
              <Button
                type="button"
                variant="destructive"
                disabled={busy || !remarks.trim()}
                onClick={() => onDecide(false, remarks.trim())}
              >
                Reject
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={() => onDecide(true, remarks.trim())}
              >
                Approve
              </Button>
            </>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 whitespace-pre-wrap">{value}</p>
    </div>
  );
}
