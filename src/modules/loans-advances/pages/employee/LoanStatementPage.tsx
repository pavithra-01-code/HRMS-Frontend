import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router';
import { Printer, Download, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoanScheduleTable } from '../../components/LoanScheduleTable';
import { LoanStatusBadge } from '../../components/LoanStatusBadge';
import {
  companyLoanKeys,
  companyLoansApi,
} from '@/services/hrms/companyLoans';

export default function LoanStatementPage() {
  const [searchParams] = useSearchParams();
  const loanIdParam = searchParams.get('id');

  const { data: myLoans = [] } = useQuery({
    queryKey: companyLoanKeys.myActiveLoans(),
    queryFn: companyLoansApi.myActiveLoans,
  });

  const [userSelectedLoanId, setUserSelectedLoanId] = useState<string>('');
  const [selectedFy, setSelectedFy] = useState<string>('all');
  const [selectedTxType, setSelectedTxType] = useState<string>('all');

  const activeLoanId =
    userSelectedLoanId || loanIdParam || (myLoans.length > 0 ? (myLoans[0]?.publicId ?? '') : '');

  const { data: statement, isLoading } = useQuery({
    queryKey: companyLoanKeys.statement(activeLoanId),
    queryFn: () => companyLoansApi.statement(activeLoanId),
    enabled: !!activeLoanId,
  });

  const transactions = statement?.transactions ?? [];
  const filteredTransactions = transactions.filter((tx) => {
    if (selectedTxType !== 'all' && tx.transactionType !== selectedTxType) {
      return false;
    }
    if (selectedFy !== 'all') {
      const dateStr = tx.transactionDate || '';
      if (selectedFy === '2026' && !dateStr.includes('2026')) return false;
      if (selectedFy === '2025' && !dateStr.includes('2025')) return false;
    }
    return true;
  });

  const scheduleList = statement?.schedule ?? [];
  const deferredCount = scheduleList.filter((s) => s.deferredAmount && s.deferredAmount > 0).length;

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (!statement) return;
    const headers = ['Date', 'Transaction Type', 'Principal (₹)', 'Interest (₹)', 'Payroll Run / Remarks', 'Reference'];
    const rows = (statement.transactions || []).map((t) => [
      `"${t.transactionDate ?? ''}"`,
      `"${t.transactionType}"`,
      t.principalAmount,
      t.interestAmount,
      `"${t.remarks ?? (t.payrollRunId ? `Run #${t.payrollRunId}` : '-')}"`,
      `"${t.idempotencyKey}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Loan_Statement_${statement.loanPublicId.slice(0, 8)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      <div className="print:hidden">
        <Link to="/me/loans/active">
          <Button variant="ghost" size="sm" className="-ml-2">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
        </Link>
      </div>

      {/* Filters + loan selector / export / print */}
      <div className="flex flex-wrap items-center gap-3 bg-card border rounded-lg p-3 print:hidden text-xs">
        <span className="font-semibold text-muted-foreground">Filters:</span>
        <div className="w-36">
          <Select value={selectedFy} onValueChange={setSelectedFy}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Financial Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Financial Years</SelectItem>
              <SelectItem value="2026">FY 2026-27</SelectItem>
              <SelectItem value="2025">FY 2025-26</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-44">
          <Select value={selectedTxType} onValueChange={setSelectedTxType}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Transaction Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Transactions</SelectItem>
              <SelectItem value="PayrollDeduction">Payroll Deduction</SelectItem>
              <SelectItem value="DirectSettlement">Direct Settlement</SelectItem>
              <SelectItem value="Foreclosure">Foreclosure</SelectItem>
              <SelectItem value="Disbursement">Disbursement</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(selectedFy !== 'all' || selectedTxType !== 'all') && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              setSelectedFy('all');
              setSelectedTxType('all');
            }}
          >
            Clear Filters
          </Button>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {myLoans.length > 0 && (
            <select
              className="h-8 min-w-[14rem] max-w-xs rounded-md border border-input bg-background px-2.5 text-xs shadow-sm"
              value={activeLoanId}
              onChange={(e) => setUserSelectedLoanId(e.target.value)}
            >
              {myLoans.map((l) => (
                <option key={l.publicId} value={l.publicId}>
                  {l.loanId} — {l.policyName}
                </option>
              ))}
            </select>
          )}

          <Button variant="outline" size="sm" onClick={handleExportCsv} className="h-8 gap-1.5 text-xs">
            <Download className="h-3.5 w-3.5" /> Export Excel/CSV
          </Button>

          <Button variant="outline" size="sm" onClick={handlePrint} className="h-8 gap-1.5 text-xs">
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">Loading statement...</p>
        </Card>
      ) : !statement ? (
        <Card className="p-12 text-center border-dashed">
          <p className="text-muted-foreground">No loan selected or statement not found.</p>
        </Card>
      ) : (
        <div className="space-y-6 bg-card rounded-xl border p-6 shadow-sm print:border-none print:shadow-none print:p-0">
          {/* Account Summary (5 KPIs matching Section 10) */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-lg border p-3.5 bg-muted/10">
              <p className="text-xs text-muted-foreground">Total Disbursed</p>
              <p className="text-lg font-bold mt-1">₹{statement.disbursedAmount.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border p-3.5 bg-muted/10">
              <p className="text-xs text-muted-foreground">Total Principal Paid</p>
              <p className="text-lg font-bold text-emerald-600 mt-1">₹{statement.principalRepaid.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border p-3.5 bg-muted/10">
              <p className="text-xs text-muted-foreground">Total Interest Paid</p>
              <p className="text-lg font-bold text-amber-600 mt-1">₹{statement.interestRepaid.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border p-3.5 bg-muted/10">
              <p className="text-xs text-muted-foreground">Outstanding Balance</p>
              <p className="text-lg font-bold text-rose-600 mt-1">₹{statement.outstandingBalance.toLocaleString()}</p>
            </div>
            <div className="rounded-lg border p-3.5 bg-muted/10">
              <p className="text-xs text-muted-foreground">Deferred Installments</p>
              <p className="text-lg font-bold text-blue-600 mt-1">{deferredCount} Months</p>
            </div>
          </div>

          {/* Amortization Schedule */}
          <div className="space-y-3 pt-4">
            <h3 className="text-base font-semibold">Repayment Schedule & Status</h3>
            <LoanScheduleTable schedule={statement.schedule} totalPrincipal={statement.disbursedAmount} />
          </div>

          {/* Deduction Transactions */}
          <div className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Posted Recovery Transactions</h3>
              <span className="text-xs text-muted-foreground">
                Showing {filteredTransactions.length} of {statement.transactions.length} records
              </span>
            </div>
            <div className="rounded-md border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b">
                  <tr>
                    <th className="py-2.5 px-3 text-left">Date</th>
                    <th className="py-2.5 px-3 text-left">Transaction Type</th>
                    <th className="py-2.5 px-3 text-right">Principal</th>
                    <th className="py-2.5 px-3 text-right">Interest</th>
                    <th className="py-2.5 px-3 text-left">Payroll Run / Remarks</th>
                    <th className="py-2.5 px-3 text-right">Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-muted-foreground">
                        No transactions match the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((t) => (
                      <tr key={t.publicId} className="border-b hover:bg-muted/30">
                        <td className="py-2 px-3">{t.transactionDate ?? 'Recent'}</td>
                        <td className="py-2 px-3 font-medium"><LoanStatusBadge status={t.transactionType} /></td>
                        <td className="py-2 px-3 text-right font-medium text-emerald-600">₹{t.principalAmount.toLocaleString()}</td>
                        <td className="py-2 px-3 text-right text-muted-foreground">₹{t.interestAmount.toLocaleString()}</td>
                        <td className="py-2 px-3 text-xs text-muted-foreground">{t.remarks ?? (t.payrollRunId ? `Run #${t.payrollRunId}` : '-')}</td>
                        <td className="py-2 px-3 text-right text-xs font-mono text-muted-foreground">{t.idempotencyKey.slice(0, 16)}...</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
