import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Award,
  CheckCircle2,
  Clock,
  Gift,
  History,
  RotateCcw,
  ShieldAlert,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  splApi,
  splKeys,
  type SplLeaderRowDto,
  type SplTransferDto,
} from '@/services/hrms/spl';
import { notify } from '@/services/notification/toast.service';

import { GiveSplDrawer } from './GiveSplDrawer';

function transferTone(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'Completed':
    case 'Approved':
      return 'success';
    case 'PendingApproval':
    case 'Pending':
    case 'PartiallyReversed':
      return 'warning';
    case 'Rejected':
    case 'Cancelled':
    case 'Reversed':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function SplLeadershipDashboardPage() {
  usePageTitle('Special Permission Leave – Leadership Dashboard');
  const qc = useQueryClient();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [giveLeader, setGiveLeader] = useState<SplLeaderRowDto | null>(null);
  const [historyEmployee, setHistoryEmployee] = useState<SplLeaderRowDto | null>(null);
  const [reverseTarget, setReverseTarget] = useState<SplTransferDto | null>(null);
  const [reverseDays, setReverseDays] = useState('');
  const [reverseReason, setReverseReason] = useState('');
  const [cancelTarget, setCancelTarget] = useState<SplTransferDto | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const dashboardQuery = useQuery({
    queryKey: splKeys.dashboard(year),
    queryFn: () => splApi.getLeadershipDashboard(year),
    retry: false,
  });

  const policyQuery = useQuery({
    queryKey: splKeys.policy(year),
    queryFn: () => splApi.getPolicy(year),
    retry: false,
  });

  const transfersQuery = useQuery({
    queryKey: splKeys.transfers(year),
    queryFn: () => splApi.getTransfers(year),
    enabled: Boolean(dashboardQuery.data),
  });

  const ledgerQuery = useQuery({
    queryKey: splKeys.transactions(year, historyEmployee?.employeeId),
    queryFn: () => splApi.getTransactions(year, historyEmployee?.employeeId),
    enabled: Boolean(historyEmployee),
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      approve ? splApi.approveTransfer(id) : splApi.rejectTransfer(id, 'Rejected by approver'),
    onSuccess: (_, vars) => {
      notify.success(vars.approve ? 'SPL transfer approved.' : 'SPL transfer rejected.');
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: () => {
      if (!cancelTarget) throw new Error('No transfer selected.');
      return splApi.cancelTransfer(cancelTarget.id, cancelReason.trim());
    },
    onSuccess: () => {
      notify.success('Pending SPL transfer cancelled and balance restored.');
      setCancelTarget(null);
      setCancelReason('');
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const reverseMutation = useMutation({
    mutationFn: () => {
      if (!reverseTarget) throw new Error('No transfer selected.');
      const parsed = reverseDays.trim() ? Number.parseFloat(reverseDays) : null;
      return splApi.reverseTransfer(reverseTarget.id, parsed, reverseReason.trim());
    },
    onSuccess: () => {
      notify.success('Unused SPL days reversed back to leader balance.');
      setReverseTarget(null);
      setReverseDays('');
      setReverseReason('');
      void qc.invalidateQueries({ queryKey: splKeys.all });
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  if (dashboardQuery.isLoading) {
    return <LoadingState label="Loading Leadership SPL Dashboard…" />;
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <PageTransition>
        <EmptyState
          icon={ShieldAlert}
          title="Leadership SPL Dashboard Restricted"
          description={getErrorMessage(dashboardQuery.error)}
        />
      </PageTransition>
    );
  }

  const data = dashboardQuery.data;
  const leaders = data.leaders ?? [];
  const transfers = transfersQuery.data ?? [];
  const summary = data.summary ?? {
    totalEntitlement: 0,
    totalTransferred: 0,
    totalConsumed: 0,
    pendingTransfers: 0,
    availableBalance: 0,
  };
  const ownLeader = leaders[0] ?? null;
  const policy = policyQuery.data;

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          title="Special Permission Leave — Leadership Dashboard"
          description={
            data.canViewOrgWide
              ? 'Monitor leadership SPL entitlements, balance transfers, approvals, and ledger auditability across the organization.'
              : 'View your Special Permission Leave entitlement and transfer available days to eligible active employees.'
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      FY {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {ownLeader && data.policyEnabled && (
                <Button type="button" onClick={() => setGiveLeader(ownLeader)}>
                  <Gift className="mr-1.5 h-4 w-4" />
                  Give Special Permission Leave
                </Button>
              )}
            </div>
          }
        />

        {/* 5 Dashboard Summary Cards */}
        <StatGrid className="grid-cols-2 lg:grid-cols-5">
          <KpiCard
            label="Total Entitlement"
            value={`${summary.totalEntitlement} d`}
            icon={Award}
            tone="primary"
          />
          <KpiCard
            label="Total Transferred"
            value={`${summary.totalTransferred} d`}
            icon={ArrowLeftRight}
            tone="info"
          />
          <KpiCard
            label="Total Consumed"
            value={`${summary.totalConsumed} d`}
            icon={CheckCircle2}
            tone="neutral"
          />
          <KpiCard
            label="Pending Transfers"
            value={`${summary.pendingTransfers} d`}
            icon={Clock}
            tone="warning"
          />
          <KpiCard
            label="Available SPL Balance"
            value={`${summary.availableBalance} d`}
            icon={Wallet}
            tone="success"
          />
        </StatGrid>

        {/* Employee SPL Entitlement Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-base font-semibold">Leadership SPL Entitlements</CardTitle>
            <Badge variant="outline">
              Policy: {data.policyEnabled ? 'Active' : 'Disabled'}
            </Badge>
          </CardHeader>
          <CardContent className="p-0">
            {leaders.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Award}
                  title="No eligible leaders configured"
                  description="HR administrators can configure eligible leaders and grant SPL entitlements under Time Masters → Special Permission Leave."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee ID</TableHead>
                      <TableHead>Employee Name</TableHead>
                      <TableHead>Salary Structure</TableHead>
                      <TableHead className="text-right">Original Entitlement</TableHead>
                      <TableHead className="text-right">Transferred</TableHead>
                      <TableHead className="text-right">Consumed</TableHead>
                      <TableHead className="text-right">Available</TableHead>
                      <TableHead>Policy Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaders.map((leader) => (
                      <TableRow key={leader.employeeId}>
                        <TableCell className="font-mono text-xs">{leader.employeeCode}</TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">{leader.employeeName}</div>
                          <div className="text-xs text-muted-foreground">
                            {[leader.departmentName, leader.designationName]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {leader.salaryStructureName ?? '—'}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {leader.originalEntitlement} d
                        </TableCell>
                        <TableCell className="text-right">{leader.transferredDays} d</TableCell>
                        <TableCell className="text-right">{leader.consumedDays} d</TableCell>
                        <TableCell className="text-right font-semibold text-emerald-600">
                          {leader.availableBalance} d
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            tone={leader.canTransfer ? 'success' : 'neutral'}
                            label={leader.policyStatus}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="default"
                              disabled={!leader.canTransfer || leader.availableBalance <= 0}
                              onClick={() => setGiveLeader(leader)}
                            >
                              <Gift className="mr-1 h-3.5 w-3.5" />
                              Give SPL
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setHistoryEmployee(leader)}
                            >
                              <History className="mr-1 h-3.5 w-3.5" />
                              Ledger
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Leadership Transfer History */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Leadership Transfer History</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {transfersQuery.isLoading ? (
              <div className="p-6">
                <LoadingState label="Loading transfer history…" />
              </div>
            ) : transfers.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={ArrowLeftRight}
                  title="No SPL transfers recorded yet"
                  description="Transfers made during this financial year will appear here with full audit provenance."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Transfer Date</TableHead>
                      <TableHead>From Leader</TableHead>
                      <TableHead>To Employee</TableHead>
                      <TableHead className="text-right">Days</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Effective / Expiry</TableHead>
                      <TableHead>Created By</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transfers.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="text-xs whitespace-nowrap">
                          {new Date(tx.transferDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium">{tx.sourceEmployeeName}</div>
                          <div className="text-muted-foreground">{tx.sourceEmployeeCode}</div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium">{tx.recipientEmployeeName}</div>
                          <div className="text-muted-foreground">
                            {tx.recipientEmployeeCode}
                            {tx.recipientDepartmentName ? ` · ${tx.recipientDepartmentName}` : ''}
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          <div className="font-semibold">{tx.days} d</div>
                          {tx.consumedDays > 0 && (
                            <div className="text-muted-foreground">Used: {tx.consumedDays}d</div>
                          )}
                          {tx.reversedDays > 0 && (
                            <div className="text-amber-600">Rev: {tx.reversedDays}d</div>
                          )}
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate text-xs" title={tx.reason}>
                          {tx.reason}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            tone={transferTone(tx.transferStatus)}
                            label={tx.transferStatus}
                          />
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          <div>{tx.effectiveDate}</div>
                          {tx.expiryDate && (
                            <div className="text-muted-foreground">Exp: {tx.expiryDate}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {tx.createdByName ?? '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            {tx.transferStatus === 'PendingApproval' && data.canViewOrgWide && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={decideMutation.isPending}
                                  onClick={() => decideMutation.mutate({ id: tx.id, approve: true })}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={decideMutation.isPending}
                                  onClick={() =>
                                    decideMutation.mutate({ id: tx.id, approve: false })
                                  }
                                >
                                  <XCircle className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                              </>
                            )}
                            {tx.transferStatus === 'PendingApproval' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setCancelTarget(tx)}
                              >
                                Cancel
                              </Button>
                            )}
                            {data.canViewOrgWide && tx.reversibleDays > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setReverseTarget(tx);
                                  setReverseDays(String(tx.reversibleDays));
                                  setReverseReason('');
                                }}
                              >
                                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                                Reverse
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Give SPL Drawer */}
        <GiveSplDrawer
          open={Boolean(giveLeader)}
          onOpenChange={(open) => !open && setGiveLeader(null)}
          leader={giveLeader}
          leaveYear={year}
          allowPartialDayTransfer={policy?.allowPartialDayTransfer ?? true}
          minTransferableUnit={policy?.minTransferableUnit ?? 0.5}
          requireReason={policy?.requireTransferReason ?? true}
          requireRemarks={policy?.requireTransferRemarks ?? false}
          requireTransferApproval={policy?.requireTransferApproval ?? false}
          isAdminGrantOnBehalf={data.canViewOrgWide}
        />

        {/* Balance History Drawer */}
        <CompactFormSheet
          open={Boolean(historyEmployee)}
          onOpenChange={(open) => !open && setHistoryEmployee(null)}
          title={`SPL Balance Ledger — ${historyEmployee?.employeeName ?? ''}`}
          description={`Immutable transaction ledger for FY ${year}.`}
          footer={
            <Button variant="outline" onClick={() => setHistoryEmployee(null)}>
              Close
            </Button>
          }
        >
          {ledgerQuery.isLoading ? (
            <LoadingState label="Loading transaction ledger…" />
          ) : (ledgerQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon={History}
              title="No ledger entries yet"
              description="Grants, transfers, leave consumption, and reversals will be logged here."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(ledgerQuery.data ?? []).map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(entry.transactionDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[11px]">
                          {entry.transactionType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">{entry.originalOwnerName ?? '—'}</TableCell>
                      <TableCell className="text-right text-xs text-emerald-600 font-medium">
                        {entry.creditDays > 0 ? `+${entry.creditDays}` : '—'}
                      </TableCell>
                      <TableCell className="text-right text-xs text-amber-600 font-medium">
                        {entry.debitDays > 0 ? `-${entry.debitDays}` : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {entry.description}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CompactFormSheet>

        {/* Cancel Transfer Drawer */}
        <CompactFormSheet
          open={Boolean(cancelTarget)}
          onOpenChange={(open) => !open && setCancelTarget(null)}
          title="Cancel Pending SPL Transfer"
          description="Cancelling a pending transfer restores the reserved SPL back to the leader's balance."
          footer={
            <>
              <Button variant="outline" onClick={() => setCancelTarget(null)}>
                Close
              </Button>
              <Button
                variant="destructive"
                disabled={cancelMutation.isPending || !cancelReason.trim()}
                onClick={() => cancelMutation.mutate()}
              >
                {cancelMutation.isPending ? 'Cancelling…' : 'Confirm Cancellation'}
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <Label>Cancellation Reason *</Label>
            <Textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Explain why this pending transfer is being cancelled"
            />
          </div>
        </CompactFormSheet>

        {/* Reverse Transfer Drawer */}
        <CompactFormSheet
          open={Boolean(reverseTarget)}
          onOpenChange={(open) => !open && setReverseTarget(null)}
          title="Reverse Unused SPL Transfer"
          description={
            reverseTarget
              ? `Only unused days (${reverseTarget.reversibleDays} of ${reverseTarget.days} day(s)) can be reversed from ${reverseTarget.recipientEmployeeName} back to ${reverseTarget.sourceEmployeeName}.`
              : ''
          }
          footer={
            <>
              <Button variant="outline" onClick={() => setReverseTarget(null)}>
                Close
              </Button>
              <Button
                variant="destructive"
                disabled={reverseMutation.isPending || !reverseReason.trim()}
                onClick={() => reverseMutation.mutate()}
              >
                {reverseMutation.isPending ? 'Reversing…' : 'Confirm Reversal'}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Days to Reverse (Max: {reverseTarget?.reversibleDays ?? 0} day(s))</Label>
              <Input
                type="number"
                step="0.5"
                min="0.5"
                max={reverseTarget?.reversibleDays ?? 0}
                value={reverseDays}
                onChange={(e) => setReverseDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Reversal Reason *</Label>
              <Textarea
                rows={3}
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="Reason for reversing unused transferred SPL days"
              />
            </div>
          </div>
        </CompactFormSheet>
      </div>
    </PageTransition>
  );
}
