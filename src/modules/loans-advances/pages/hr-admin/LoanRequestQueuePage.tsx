import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Eye, History } from 'lucide-react';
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
import { LoanReviewDrawer } from '../../components/drawers/LoanReviewDrawer';
import {
  companyLoanKeys,
  companyLoansApi,
  type HrQueueItem,
  type HrLoanAssessment,
  type HrDecision,
} from '@/services/hrms/companyLoans';
import { notify } from '@/services/notification/toast.service';

export default function LoanRequestQueuePage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState<HrLoanAssessment | null>(null);
  const [reviewDrawerOpen, setReviewDrawerOpen] = useState(false);

  const { data: summary } = useQuery({
    queryKey: companyLoanKeys.hrQueueSummary(),
    queryFn: companyLoansApi.hrQueueSummary,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  const { data: queue = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.hrQueue(),
    queryFn: companyLoansApi.hrQueue,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: HrDecision }) =>
      companyLoansApi.decideHrRequest(id, decision),
    onSuccess: (_, vars) => {
      const approved = vars.decision.action === 'Approve';
      notify.success(
        approved
          ? 'Approved — moved to Loan Disbursement queue. Employee status updated.'
          : `Application marked as ${vars.decision.action} by HR`,
      );
      setReviewDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to record HR decision'),
  });

  const handleReview = async (item: HrQueueItem) => {
    try {
      const assessment = await companyLoansApi.hrAssessment(item.publicId);
      setSelectedAssessment(assessment);
      setReviewDrawerOpen(true);
    } catch (err) {
      console.error('Failed to load HR assessment', err);
    }
  };

  const filtered = queue.filter(
    (item) =>
      !search ||
      item.requestNumber.toLowerCase().includes(search.toLowerCase()) ||
      item.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      item.employeeCode.toLowerCase().includes(search.toLowerCase()) ||
      item.policyName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">HR Loan Review Desk</h1>
          <p className="text-sm text-muted-foreground">
            Verify employee loan eligibility, assess debt capacity, and forward approved applications to Finance.
          </p>
        </div>
        <Link to="/loans/hr-history">
          <Button variant="outline" size="sm" className="gap-1.5">
            <History className="h-4 w-4" /> Review History
          </Button>
        </Link>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Total Received</p>
            <p className="text-2xl font-bold mt-1">{summary?.totalRequests ?? queue.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Pending HR Review</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {summary?.pendingHrReview ?? queue.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Forwarded to Finance</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {summary?.approvedByHr ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Rejected by HR</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">
              {summary?.rejectedByHr ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by request # or employee..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Queue Table */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Request #</TableHead>
              <TableHead>Employee</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Policy</TableHead>
              <TableHead className="text-right">Requested Principal</TableHead>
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
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  Loading HR queue...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  No applications pending HR review. All caught up!
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item) => (
                <TableRow
                  key={item.publicId}
                  className="hover:bg-muted/30 cursor-pointer"
                  onClick={() => handleReview(item)}
                >
                  <TableCell className="font-semibold">{item.requestNumber}</TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{item.employeeName}</p>
                      <p className="text-xs text-muted-foreground">{item.employeeCode} · {item.designationName}</p>
                    </div>
                  </TableCell>
                  <TableCell>{item.departmentName}</TableCell>
                  <TableCell className="font-medium">{item.policyName}</TableCell>
                  <TableCell className="text-right font-medium">₹{item.requestedAmount.toLocaleString()}</TableCell>
                  <TableCell className="text-right">{item.tenureMonths} mo</TableCell>
                  <TableCell className="text-right font-bold text-primary">
                    ₹{item.monthlyInstallment.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{item.appliedDate}</TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReview(item);
                      }}
                      className="gap-1 bg-primary text-primary-foreground"
                    >
                      <Eye className="h-4 w-4" /> Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 4-Tab HR Review Drawer */}
      <LoanReviewDrawer
        open={reviewDrawerOpen}
        onOpenChange={setReviewDrawerOpen}
        assessment={selectedAssessment}
        onDecide={async (decision) => {
          if (!selectedAssessment) return;
          await decideMutation.mutateAsync({ id: selectedAssessment.publicId, decision });
        }}
        loading={decideMutation.isPending}
      />
    </div>
  );
}
