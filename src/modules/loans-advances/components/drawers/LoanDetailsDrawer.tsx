import { useState, useEffect, type FC } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { LoanStatusBadge } from '../LoanStatusBadge';
import { LoanScheduleTable } from '../LoanScheduleTable';
import { companyLoansApi, type MyActiveLoanRow, type LoanStatement } from '@/services/hrms/companyLoans';

interface LoanDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loan: MyActiveLoanRow | null;
  onEarlySettlement: (loanPublicId: string, notes: string) => Promise<void>;
  loading?: boolean;
}

export const LoanDetailsDrawer: FC<LoanDetailsDrawerProps> = ({
  open,
  onOpenChange,
  loan,
  onEarlySettlement,
  loading = false,
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [statement, setStatement] = useState<LoanStatement | null>(null);
  const [statementLoading, setStatementLoading] = useState<boolean>(false);
  const [settlementNotes, setSettlementNotes] = useState<string>('');

  useEffect(() => {
    if (loan && open) {
      setStatementLoading(true);
      companyLoansApi
        .statement(loan.publicId)
        .then((res) => {
          setStatement(res);
        })
        .catch((err) => console.error('Failed to load statement', err))
        .finally(() => setStatementLoading(false));
      setSettlementNotes('');
      setActiveTab('overview');
    }
  }, [loan, open]);

  const handleSettlementSubmit = async () => {
    if (!loan) return;
    await onEarlySettlement(loan.publicId, settlementNotes);
  };

  if (!loan) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-4xl p-0 flex flex-col h-full max-h-screen overflow-hidden bg-background border-l shadow-2xl">
        <SheetHeader className="px-6 py-4 border-b shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl font-bold">Loan Account: {loan.loanId}</SheetTitle>
            <LoanStatusBadge status={loan.status} />
          </div>
          <SheetDescription>
            {loan.policyName} ({loan.loanType}) · Disbursed on {loan.disbursementDate ?? 'Recent'}
          </SheetDescription>
        </SheetHeader>

        {/* 4 Horizontal Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="px-6 pt-2 pb-0 border-b bg-muted/20 shrink-0">
            <TabsList className="h-10 w-fit bg-transparent p-0 gap-1">
              <TabsTrigger value="overview" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                1. Overview
              </TabsTrigger>
              <TabsTrigger value="schedule" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                2. Repayment Schedule
              </TabsTrigger>
              <TabsTrigger value="deductions" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                3. Deduction History
              </TabsTrigger>
              <TabsTrigger value="settlement" className="text-xs px-3.5 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md">
                4. Early Settlement Request
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-6 [scrollbar-width:thin]">
            {/* TAB 1: Overview */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              <div className="grid grid-cols-4 gap-3">
                <div className="rounded-lg border p-3 bg-muted/20 text-center">
                  <p className="text-xs text-muted-foreground">Disbursed Principal</p>
                  <p className="text-lg font-bold">₹{loan.disbursedAmount.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border p-3 bg-muted/20 text-center">
                  <p className="text-xs text-muted-foreground">Repaid Amount</p>
                  <p className="text-lg font-bold text-emerald-600">₹{loan.repaidAmount.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border p-3 bg-muted/20 text-center">
                  <p className="text-xs text-muted-foreground">Outstanding Balance</p>
                  <p className="text-lg font-bold text-rose-600">₹{loan.outstandingBalance.toLocaleString()}</p>
                </div>
                <div className="rounded-lg border p-3 bg-muted/20 text-center">
                  <p className="text-xs text-muted-foreground">Monthly EMI</p>
                  <p className="text-lg font-bold text-primary">₹{loan.monthlyInstallment.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
              </div>

              <div className="rounded-xl border p-4 space-y-3 bg-muted/10 text-sm">
                <div><span className="text-muted-foreground">Tenure:</span> <span className="font-semibold">{loan.tenureMonths} Months</span></div>
                <div><span className="text-muted-foreground">Next Scheduled Due Date:</span> <span className="font-semibold text-primary">{loan.nextDueDate ?? 'Upcoming payroll run'}</span></div>
                <div><span className="text-muted-foreground">Repayment Mode:</span> <span className="font-semibold">Automatic Post-Tax Payroll Deduction</span></div>
              </div>

              {statement && (
                <Card className="bg-muted/20">
                  <CardContent className="p-4 space-y-2">
                    <h4 className="text-sm font-semibold">Ledger Reconciliation</h4>
                    <p className="text-xs text-muted-foreground">
                      Principal Repaid: ₹{statement.principalRepaid.toLocaleString()} · Interest Repaid: ₹{statement.interestRepaid.toLocaleString()} · Reconciliation: {statement.reconciliation.isBalanced ? 'Balanced' : statement.reconciliation.mismatchFlag}
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* TAB 2: Schedule */}
            <TabsContent value="schedule" className="mt-0 space-y-4">
              <h4 className="text-sm font-semibold">Authoritative Amortization Schedule</h4>
              {statementLoading ? (
                <p className="text-sm text-muted-foreground">Loading schedule...</p>
              ) : (
                <LoanScheduleTable schedule={statement?.schedule || []} totalPrincipal={loan.disbursedAmount} />
              )}
            </TabsContent>

            {/* TAB 3: Deduction History */}
            <TabsContent value="deductions" className="mt-0 space-y-4">
              <h4 className="text-sm font-semibold">Payroll & Manual Recovery Transactions</h4>
              <div className="rounded-md border overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="py-2 px-3 text-left">Date</th>
                      <th className="py-2 px-3 text-left">Type</th>
                      <th className="py-2 px-3 text-right">Principal</th>
                      <th className="py-2 px-3 text-right">Interest</th>
                      <th className="py-2 px-3 text-left">Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(statement?.transactions || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-muted-foreground">No deduction transactions posted yet.</td>
                      </tr>
                    ) : (
                      (statement?.transactions || []).map((t) => (
                        <tr key={t.publicId} className="border-b hover:bg-muted/30">
                          <td className="py-2 px-3">{t.transactionDate ?? 'Recent'}</td>
                          <td className="py-2 px-3"><LoanStatusBadge status={t.transactionType} /></td>
                          <td className="py-2 px-3 text-right font-medium text-emerald-600">₹{t.principalAmount.toLocaleString()}</td>
                          <td className="py-2 px-3 text-right text-muted-foreground">₹{t.interestAmount.toLocaleString()}</td>
                          <td className="py-2 px-3 text-xs text-muted-foreground">{t.remarks || t.idempotencyKey}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            {/* TAB 4: Early Settlement */}
            <TabsContent value="settlement" className="mt-0 space-y-4">
              <Card className="bg-muted/20">
                <CardContent className="p-4 space-y-3">
                  <h4 className="text-sm font-semibold">Early Loan Closure / Foreclosure Request</h4>
                  <p className="text-xs text-muted-foreground">
                    Current outstanding balance to settle: <strong>₹{loan.outstandingBalance.toLocaleString()}</strong>.
                    You can request foreclosure by paying via bank transfer and submitting confirmation below.
                  </p>
                </CardContent>
              </Card>

              <div className="space-y-1.5">
                <Label htmlFor="settleNotes">Settlement Reason & Transfer Reference *</Label>
                <Textarea
                  id="settleNotes"
                  value={settlementNotes}
                  onChange={(e) => setSettlementNotes(e.target.value)}
                  placeholder="Provide payment UTR number, date of transfer and reason for early closure..."
                  rows={4}
                />
              </div>

              <Button
                type="button"
                onClick={handleSettlementSubmit}
                disabled={loading || !settlementNotes || loan.outstandingBalance <= 0}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                Submit Early Settlement Request
              </Button>
            </TabsContent>
          </div>

          <SheetFooter className="px-6 py-4 border-t flex flex-row items-center justify-end bg-card shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </SheetFooter>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};
