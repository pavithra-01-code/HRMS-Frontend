import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LoanStatusBadge } from '../../components/LoanStatusBadge';
import { companyLoanKeys, companyLoansApi } from '@/services/hrms/companyLoans';

export default function LoanLedgerPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const { data: ledger = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.ledger(),
    queryFn: companyLoansApi.financeLedger,
  });

  const filtered = ledger.filter((row) => {
    const matchSearch =
      !search ||
      row.transactionId.toLowerCase().includes(search.toLowerCase()) ||
      row.requestNumber.toLowerCase().includes(search.toLowerCase()) ||
      row.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      (row.reference && row.reference.toLowerCase().includes(search.toLowerCase()));
    const matchType = !typeFilter || row.transactionType === typeFilter;
    return matchSearch && matchType;
  });

  const totalDisbursed = ledger
    .filter((r) => r.transactionType === 'Disbursement')
    .reduce((sum, r) => sum + r.amount, 0);

  const totalRecovered = ledger
    .filter((r) => r.transactionType === 'Recovery' || r.transactionType === 'ManualRepayment')
    .reduce((sum, r) => sum + r.principal, 0);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Authoritative Loan Ledger</h1>
          <p className="text-sm text-muted-foreground">
            Immutable double-entry transaction journal recording all disbursements, payroll recoveries, manual repayments and balance adjustments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/loans/reconciliation">
            <Button size="sm" variant="outline">
              Reconciliation
            </Button>
          </Link>
          <Link to="/loans/reports">
            <Button size="sm" variant="outline">
              Loan Reports
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border p-4 bg-muted/10">
          <p className="text-xs text-muted-foreground font-medium">Total Ledger Entries</p>
          <p className="text-2xl font-bold mt-1">{ledger.length}</p>
        </div>
        <div className="rounded-xl border p-4 bg-muted/10">
          <p className="text-xs text-muted-foreground font-medium">Cumulative Disbursed</p>
          <p className="text-2xl font-bold text-primary mt-1">₹{totalDisbursed.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-4 bg-muted/10">
          <p className="text-xs text-muted-foreground font-medium">Cumulative Principal Recovered</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">₹{totalRecovered.toLocaleString()}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by txn #, loan # or employee..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">All Transaction Types</option>
          <option value="Disbursement">Disbursement</option>
          <option value="Recovery">Payroll Recovery</option>
          <option value="ManualRepayment">Manual Repayment</option>
          <option value="EarlySettlement">Early Settlement</option>
          <option value="Adjustment">Adjustment</option>
        </select>
      </div>

      {/* Ledger Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Txn ID</TableHead>
              <TableHead>Loan Ref</TableHead>
              <TableHead>Employee</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Total Amount</TableHead>
              <TableHead className="text-right">Principal</TableHead>
              <TableHead className="text-right">Interest</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                  Loading ledger entries...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                  No ledger transactions recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((row) => (
                <TableRow key={row.publicId} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">{row.transactionId}</TableCell>
                  <TableCell className="font-semibold text-xs">{row.requestNumber}</TableCell>
                  <TableCell className="font-medium">{row.employeeName}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(row.transactionDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <LoanStatusBadge status={row.transactionType} />
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    ₹{row.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-medium text-emerald-600">
                    ₹{row.principal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    ₹{row.interest.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{row.source}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-xs truncate" title={row.reference || ''}>
                    {row.reference || '-'}
                  </TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={row.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
