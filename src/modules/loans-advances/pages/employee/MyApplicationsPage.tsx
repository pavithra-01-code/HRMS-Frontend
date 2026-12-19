import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Plus, Eye } from 'lucide-react';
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
import { LoanApplicationDetailDrawer } from '../../components/drawers/LoanApplicationDetailDrawer';
import {
  companyLoanKeys,
  companyLoansApi,
  type LoanApplicationRow,
  type LoanApplicationDetail,
} from '@/services/hrms/companyLoans';
import { LOAN_STATUSES } from '../../constants/loansAdvances.constants';

export default function MyApplicationsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedApp, setSelectedApp] = useState<LoanApplicationDetail | null>(null);
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);

  const { data: applications = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.myApplications(),
    queryFn: companyLoansApi.myApplications,
  });

  const handleView = async (app: LoanApplicationRow) => {
    try {
      const detail = await companyLoansApi.applicationDetail(app.publicId);
      setSelectedApp(detail);
      setDetailDrawerOpen(true);
    } catch (err) {
      console.error('Failed to load application details', err);
    }
  };

  const filtered = applications.filter((app) => {
    const matchSearch =
      !search ||
      app.requestNumber.toLowerCase().includes(search.toLowerCase()) ||
      app.policyName.toLowerCase().includes(search.toLowerCase()) ||
      app.loanType.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || app.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Loan Applications</h1>
          <p className="text-sm text-muted-foreground">
            Track your submitted loan and advance applications through HR verification and Finance disbursement.
          </p>
        </div>
        <Link to="/loans/available-policies">
          <Button size="sm" className="gap-1.5 bg-primary text-primary-foreground">
            <Plus className="h-4 w-4" /> New Application
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by request # or policy..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          {LOAN_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Applications Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Request #</TableHead>
              <TableHead>Policy Name</TableHead>
              <TableHead>Loan Type</TableHead>
              <TableHead className="text-right">Requested Amount</TableHead>
              <TableHead className="text-right">Tenure</TableHead>
              <TableHead className="text-right">Monthly EMI</TableHead>
              <TableHead>Applied Date</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  Loading applications...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  No loan applications found. Click "New Application" to apply.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((app) => (
                <TableRow
                  key={app.publicId}
                  className="hover:bg-muted/30 cursor-pointer"
                  onClick={() => handleView(app)}
                >
                  <TableCell className="font-semibold">{app.requestNumber}</TableCell>
                  <TableCell className="font-medium">{app.policyName}</TableCell>
                  <TableCell>{app.loanType}</TableCell>
                  <TableCell className="text-right font-medium">₹{app.requestedAmount.toLocaleString()}</TableCell>
                  <TableCell className="text-right">{app.tenureMonths} mo</TableCell>
                  <TableCell className="text-right font-bold text-primary">
                    ₹{app.monthlyInstallment.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{app.appliedDate}</TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={app.status} employeeView />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleView(app);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-1" /> View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 3-Tab Application Detail Drawer */}
      <LoanApplicationDetailDrawer
        open={detailDrawerOpen}
        onOpenChange={setDetailDrawerOpen}
        application={selectedApp}
      />
    </div>
  );
}
