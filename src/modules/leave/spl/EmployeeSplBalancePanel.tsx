import { Award, History, Sparkles } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { MySplSummaryDto } from '@/services/hrms/spl';

interface EmployeeSplBalancePanelProps {
  spl: MySplSummaryDto;
  onApplySpl?: () => void;
  onOpenLeadershipDashboard?: () => void;
}

export function EmployeeSplBalancePanel({
  spl,
  onApplySpl,
  onOpenLeadershipDashboard,
}: EmployeeSplBalancePanelProps) {
  const [showHistory, setShowHistory] = useState(false);
  const transactions = spl.transactions ?? [];

  const hasAnySplActivity =
    spl.availableSpl > 0 ||
    spl.receivedSpl > 0 ||
    spl.entitledSpl > 0 ||
    spl.consumedSpl > 0 ||
    spl.pendingApprovalSpl > 0 ||
    transactions.length > 0;

  if (!hasAnySplActivity) return null;

  return (
    <Card className="border-amber-500/30 bg-amber-500/[0.03]">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <CardTitle className="text-base">{spl.leaveName || 'Special Permission Leave'} ({spl.leaveCode || 'SPL'})</CardTitle>
            <Badge variant="outline" className="border-amber-500/40 text-amber-600 text-[11px]">
              Separate Balance · FY {spl.leaveYear}
            </Badge>
          </div>
          <CardDescription className="mt-1">
            Independent Special Permission Leave balance granted or transferred under SPL policy.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {spl.isAuthorizedLeader && onOpenLeadershipDashboard && (
            <Button size="sm" variant="default" type="button" onClick={onOpenLeadershipDashboard}>
              <Award className="mr-1.5 h-3.5 w-3.5" />
              Leadership SPL Dashboard
            </Button>
          )}
          {spl.availableSpl > 0 && onApplySpl && (
            <Button size="sm" variant="outline" type="button" onClick={onApplySpl}>
              Apply SPL
            </Button>
          )}
          {transactions.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              type="button"
              onClick={() => setShowHistory((v) => !v)}
            >
              <History className="mr-1.5 h-3.5 w-3.5" />
              {showHistory ? 'Hide History' : `History (${transactions.length})`}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">Available SPL</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-600">
              {spl.availableSpl}
            </p>
            <p className="text-[11px] text-muted-foreground">day(s) available to apply</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">Transferred SPL Received</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{spl.receivedSpl}</p>
            <p className="text-[11px] text-muted-foreground">
              {spl.entitledSpl > 0 ? `+ ${spl.entitledSpl}d leadership entitlement` : 'from leadership'}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">SPL Consumed</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{spl.consumedSpl}</p>
            <p className="text-[11px] text-muted-foreground">approved SPL days used</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">SPL Pending Approval</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-600">
              {spl.pendingApprovalSpl}
            </p>
            <p className="text-[11px] text-muted-foreground">reserved in pending requests</p>
          </div>
        </div>

        {showHistory && transactions.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Original Owner</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-xs whitespace-nowrap">
                      {new Date(t.transactionDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {t.transactionType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{t.originalOwnerName ?? '—'}</TableCell>
                    <TableCell className="text-right text-xs font-medium text-emerald-600">
                      {t.creditDays > 0 ? `+${t.creditDays}` : '—'}
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium text-amber-600">
                      {t.debitDays > 0 ? `-${t.debitDays}` : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{t.description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
