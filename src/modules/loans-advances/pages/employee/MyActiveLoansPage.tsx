import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, FileText } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LoanStatusBadge } from '../../components/LoanStatusBadge';
import { LoanDetailsDrawer } from '../../components/drawers/LoanDetailsDrawer';
import {
  companyLoanKeys,
  companyLoansApi,
  type MyActiveLoanRow,
} from '@/services/hrms/companyLoans';
import { notify } from '@/services/notification/toast.service';

export default function MyActiveLoansPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedLoan, setSelectedLoan] = useState<MyActiveLoanRow | null>(null);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);

  const { data: loans = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.myActiveLoans(),
    queryFn: companyLoansApi.myActiveLoans,
  });

  const earlySettlementMutation = useMutation({
    mutationFn: ({ loanId, notes }: { loanId: string; notes: string }) =>
      companyLoansApi.requestEarlySettlement(loanId, notes),
    onSuccess: () => {
      notify.success('Early settlement request submitted for review');
      setDetailsDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.myActiveLoans() });
    },
    onError: (err: any) => notify.error(err, 'Failed to request early settlement'),
  });

  const handleOpenDetails = (loan: MyActiveLoanRow) => {
    setSelectedLoan(loan);
    setDetailsDrawerOpen(true);
  };

  const filtered = loans.filter(
    (l) =>
      !search ||
      l.loanId.toLowerCase().includes(search.toLowerCase()) ||
      l.policyName.toLowerCase().includes(search.toLowerCase()) ||
      l.loanType.toLowerCase().includes(search.toLowerCase()),
  );

  const totalOutstanding = loans.reduce((acc, l) => acc + l.outstandingBalance, 0);
  const totalRepaid = loans.reduce((acc, l) => acc + l.repaidAmount, 0);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Active Loans & Advances</h1>
          <p className="text-sm text-muted-foreground">
            Manage your active loans, track payroll EMI recovery progress, and request early foreclosure.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/loans/available-policies">
            <Button size="sm">Apply for New Loan</Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Active Loans</p>
            <p className="text-2xl font-bold mt-1">{loans.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Total Principal Repaid</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              ₹{totalRepaid.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Remaining Outstanding Balance</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">
              ₹{totalOutstanding.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by loan ID or policy..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Active Loans Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Loan ID</TableHead>
              <TableHead>Policy Name</TableHead>
              <TableHead>Loan Type</TableHead>
              <TableHead className="text-right">Disbursed Amount</TableHead>
              <TableHead className="text-right">Monthly EMI</TableHead>
              <TableHead className="text-right">Repaid</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
              <TableHead>Next Due Date</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  Loading active loans...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  No active company loans.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((loan) => (
                <TableRow key={loan.publicId} className="hover:bg-muted/30">
                  <TableCell className="font-semibold">{loan.loanId}</TableCell>
                  <TableCell className="font-medium">{loan.policyName}</TableCell>
                  <TableCell>{loan.loanType}</TableCell>
                  <TableCell className="text-right font-medium">₹{loan.disbursedAmount.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-bold text-primary">
                    ₹{loan.monthlyInstallment.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-emerald-600 font-medium">
                    ₹{loan.repaidAmount.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right text-rose-600 font-bold">
                    ₹{loan.outstandingBalance.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {loan.nextDueDate ?? 'Upcoming run'}
                  </TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={loan.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDetails(loan)}
                      >
                        Details
                      </Button>
                      <Link to={`/loans/statement?id=${loan.publicId}`}>
                        <Button variant="outline" size="sm" className="gap-1">
                          <FileText className="h-3.5 w-3.5" /> Statement
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 4-Tab Loan Details Drawer */}
      <LoanDetailsDrawer
        open={detailsDrawerOpen}
        onOpenChange={setDetailsDrawerOpen}
        loan={selectedLoan}
        onEarlySettlement={async (id, notes) => {
          await earlySettlementMutation.mutateAsync({ loanId: id, notes });
        }}
        loading={earlySettlementMutation.isPending}
      />
    </div>
  );
}
