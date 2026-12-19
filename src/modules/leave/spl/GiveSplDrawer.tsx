import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift, Search, UserCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  splApi,
  splKeys,
  type SplEmployeeLookupDto,
  type SplLeaderRowDto,
} from '@/services/hrms/spl';
import { notify } from '@/services/notification/toast.service';

interface GiveSplDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leader: SplLeaderRowDto | null;
  leaveYear: number;
  allowPartialDayTransfer: boolean;
  minTransferableUnit: number;
  requireReason: boolean;
  requireRemarks: boolean;
  requireTransferApproval: boolean;
  isAdminGrantOnBehalf?: boolean;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function GiveSplDrawer({
  open,
  onOpenChange,
  leader,
  leaveYear,
  allowPartialDayTransfer,
  minTransferableUnit,
  requireReason,
  requireRemarks,
  requireTransferApproval,
  isAdminGrantOnBehalf = false,
}: GiveSplDrawerProps) {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<SplEmployeeLookupDto | null>(null);
  const [daysInput, setDaysInput] = useState('1');
  const [effectiveDate, setEffectiveDate] = useState(todayIso());
  const [expiryDate, setExpiryDate] = useState('');
  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState('');

  useEffect(() => {
    if (open) {
      setSearch('');
      setSelected(null);
      setDaysInput('1');
      setEffectiveDate(todayIso());
      setExpiryDate('');
      setReason('');
      setRemarks('');
      setIdempotencyKey(
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `spl-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      );
    }
  }, [open]);

  const recipientsQuery = useQuery({
    queryKey: splKeys.recipients(search, leaveYear),
    queryFn: () => splApi.searchRecipients(search, leaveYear),
    enabled: open,
  });

  const transferDays = useMemo(() => {
    const parsed = Number.parseFloat(daysInput);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [daysInput]);

  const leaderCurrent = leader?.availableBalance ?? 0;
  const leaderRemaining = Math.max(0, Number((leaderCurrent - transferDays).toFixed(2)));
  const recipientCurrent = selected?.currentSplBalance ?? 0;
  const recipientNew = Number((recipientCurrent + transferDays).toFixed(2));
  const insufficient = transferDays > leaderCurrent;

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error('Please select a recipient employee.');
      if (transferDays <= 0) throw new Error('Enter a valid number of days to transfer.');
      if (requireReason && !reason.trim()) throw new Error('Transfer reason is required.');
      if (requireRemarks && !remarks.trim()) throw new Error('Additional remarks are required.');
      return splApi.createTransfer({
        sourceEmployeeId: isAdminGrantOnBehalf ? leader?.employeeId : undefined,
        recipientEmployeeId: selected.id,
        days: transferDays,
        effectiveDate,
        expiryDate: expiryDate || null,
        reason: reason.trim(),
        remarks: remarks.trim() || null,
        idempotencyKey,
      });
    },
    onSuccess: (tx) => {
      notify.success(
        tx.approvalStatus === 'Pending'
          ? `SPL transfer of ${tx.days} day(s) to ${tx.recipientEmployeeName} submitted for approval.`
          : `Transferred ${tx.days} SPL day(s) to ${tx.recipientEmployeeName} successfully.`,
      );
      void qc.invalidateQueries({ queryKey: splKeys.all });
      onOpenChange(false);
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  // A leader cannot transfer SPL to themselves (backend rejects self-transfer), so hide them from the list.
  const recipients = (recipientsQuery.data ?? []).filter(
    (emp) => !leader || emp.id !== leader.employeeId,
  );

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Give Special Permission Leave"
      description={
        leader
          ? `Transfer available SPL from ${leader.employeeName} (${leader.employeeCode}) to an eligible active employee.`
          : 'Transfer available SPL entitlement to an eligible active employee.'
      }
      footer={
        <>
          <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={
              submitMutation.isPending ||
              !selected ||
              transferDays <= 0 ||
              insufficient ||
              (requireReason && !reason.trim())
            }
            onClick={() => submitMutation.mutate()}
          >
            <Gift className="mr-1.5 h-4 w-4" />
            {submitMutation.isPending ? 'Processing…' : 'Confirm SPL Transfer'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <Label>1. Select Employee (Search by Employee ID or Name)</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search active employee by ID or name…"
              className="pl-9"
            />
          </div>

          <div className="max-h-44 overflow-y-auto rounded-lg border border-border bg-muted/20 divide-y divide-border">
            {recipientsQuery.isLoading ? (
              <p className="p-3 text-xs text-muted-foreground">Searching eligible employees…</p>
            ) : recipients.length === 0 ? (
              <p className="p-3 text-xs text-muted-foreground">
                No eligible active employees matched your search.
              </p>
            ) : (
              recipients.map((emp) => {
                const isSelected = selected?.id === emp.id;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelected(emp)}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-muted/60 ${
                      isSelected ? 'bg-primary/10 font-medium' : ''
                    }`}
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {emp.name}{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({emp.employeeCode})
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[emp.departmentName, emp.designationName].filter(Boolean).join(' · ') ||
                          'Active Employee'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        SPL: {emp.currentSplBalance}d
                      </Badge>
                      {isSelected && <UserCheck className="h-4 w-4 text-primary" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {selected && (
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-3 text-xs sm:grid-cols-4">
            <div>
              <p className="text-muted-foreground">Employee ID</p>
              <p className="mt-0.5 font-semibold text-foreground">{selected.employeeCode}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Department</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {selected.departmentName ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Designation</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {selected.designationName ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Current SPL Balance</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {selected.currentSplBalance} day(s)
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-1.5">
            <Label>Number of Days to Transfer *</Label>
            <Input
              type="number"
              className="w-full min-w-0"
              min={allowPartialDayTransfer ? minTransferableUnit : 1}
              step={allowPartialDayTransfer ? minTransferableUnit : 1}
              max={leaderCurrent}
              value={daysInput}
              onChange={(e) => setDaysInput(e.target.value)}
            />
            {insufficient && (
              <p className="text-xs text-destructive">
                Exceeds available balance ({leaderCurrent} day(s)).
              </p>
            )}
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label>Effective Date *</Label>
            <Input
              type="date"
              className="w-full min-w-0"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1.5 sm:col-span-2">
            <Label>Expiry Date (Optional)</Label>
            <Input
              type="date"
              className="w-full min-w-0 sm:max-w-xs"
              min={effectiveDate}
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Reason {requireReason ? '*' : '(Optional)'}</Label>
          <Textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Emergency family leave support"
          />
        </div>

        <div className="space-y-1.5">
          <Label>Additional Remarks {requireRemarks ? '*' : '(Optional)'}</Label>
          <Textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Optional audit remarks for HR / Payroll reference"
          />
        </div>

        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Transfer Confirmation Summary
            </p>
            {requireTransferApproval && (
              <Badge variant="outline" className="border-amber-500/50 text-amber-600 text-[11px]">
                Requires Transfer Approval
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-3 space-y-1 text-xs">
              <p className="font-semibold text-foreground">
                Leader: {leader?.employeeName ?? 'Current Leader'}
              </p>
              <div className="flex justify-between text-muted-foreground">
                <span>Current Balance</span>
                <span className="font-medium text-foreground">{leaderCurrent} day(s)</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Transfer Quantity</span>
                <span className="font-medium text-amber-600">− {transferDays} day(s)</span>
              </div>
              <div className="flex justify-between border-t border-border pt-1 font-semibold text-foreground">
                <span>Remaining Balance</span>
                <span className={insufficient ? 'text-destructive' : 'text-emerald-600'}>
                  {insufficient ? 'Insufficient' : `${leaderRemaining} day(s)`}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3 space-y-1 text-xs">
              <p className="font-semibold text-foreground">
                Recipient: {selected?.name ?? 'Select an employee'}
              </p>
              <div className="flex justify-between text-muted-foreground">
                <span>Current SPL Balance</span>
                <span className="font-medium text-foreground">{recipientCurrent} day(s)</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>SPL Received</span>
                <span className="font-medium text-emerald-600">+ {transferDays} day(s)</span>
              </div>
              <div className="flex justify-between border-t border-border pt-1 font-semibold text-foreground">
                <span>New SPL Balance</span>
                <span className="text-emerald-600">{recipientNew} day(s)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CompactFormSheet>
  );
}
