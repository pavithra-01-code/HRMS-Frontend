import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Eye } from 'lucide-react';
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
import { FinanceApprovalDrawer } from '../../components/drawers/FinanceApprovalDrawer';
import {
  companyLoanKeys,
  companyLoansApi,
  type FinanceQueueItem,
  type FinanceDecision,
} from '@/services/hrms/companyLoans';
import { notify } from '@/services/notification/toast.service';

export default function FinanceApprovalQueuePage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<FinanceQueueItem | null>(null);
  const [approvalDrawerOpen, setApprovalDrawerOpen] = useState(false);

  const { data: summary } = useQuery({
    queryKey: companyLoanKeys.financeQueueSummary(),
    queryFn: companyLoansApi.financeQueueSummary,
  });

  const { data: queue = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.financeQueue(),
    queryFn: companyLoansApi.financeQueue,
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: FinanceDecision }) =>
      companyLoansApi.decideFinanceRequest(id, decision),
    onSuccess: (_, vars) => {
      notify.success(`Application marked as ${vars.decision.action} by Finance`);
      setApprovalDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.financeQueue() });
      qc.invalidateQueries({ queryKey: companyLoanKeys.financeQueueSummary() });
      qc.invalidateQueries({ queryKey: companyLoanKeys.disbursementQueue() });
    },
    onError: (err: any) => notify.error(err, 'Failed to record Finance decision'),
  });

  const handleReview = (item: FinanceQueueItem) => {
    setSelectedItem(item);
    setApprovalDrawerOpen(true);
  };

  const filtered = queue.filter(
    (item) =>
      !search ||
      item.requestNumber.toLowerCase().includes(search.toLowerCase()) ||
      item.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      item.policyName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Finance Loan Sanction Queue</h1>
          <p className="text-sm text-muted-foreground">
            Review HR-endorsed employee loan requests, evaluate treasury liquidity, and sanction for disbursement.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/loans/disbursement-queue">
            <Button size="sm" variant="outline">
              Disbursement Queue
            </Button>
          </Link>
          <Link to="/loans/ledger">
            <Button size="sm" variant="outline">
              Loan Ledger
            </Button>
          </Link>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Pending Finance Approval</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {summary?.pendingFinanceApproval ?? queue.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Sanctioned & Approved</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {summary?.financeApproved ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Rejected</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{summary?.rejected ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Awaiting Disbursement</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {summary?.awaitingDisbursement ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground font-medium">Total Sanctioned</p>
            <p className="text-2xl font-bold text-primary mt-1">
              ₹{(summary?.totalApprovedAmount ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
          </CardContent>
        </Card>
      </div>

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
              <TableHead className="text-right">HR Approved Principal</TableHead>
              <TableHead className="text-right">Tenure</TableHead>
              <TableHead className="text-right">Monthly EMI</TableHead>
              <TableHead>HR Approved On</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  Loading Finance queue...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                  No requests pending Finance sanction.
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
                  <TableCell className="font-medium">{item.employeeName}</TableCell>
                  <TableCell>{item.departmentName}</TableCell>
                  <TableCell>{item.policyName}</TableCell>
                  <TableCell className="text-right font-medium text-emerald-600">
                    ₹{item.hrApprovedAmount.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">{item.tenureMonths} mo</TableCell>
                  <TableCell className="text-right font-bold text-primary">
                    ₹{item.estimatedEmi.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {item.hrApprovalDate ? new Date(item.hrApprovalDate).toLocaleDateString() : 'Recent'}
                  </TableCell>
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
                      <Eye className="h-4 w-4" /> Sanction
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 3-Tab Finance Sanction Drawer */}
      <FinanceApprovalDrawer
        open={approvalDrawerOpen}
        onOpenChange={setApprovalDrawerOpen}
        item={selectedItem}
        onDecide={async (decision) => {
          if (!selectedItem) return;
          await decideMutation.mutateAsync({ id: selectedItem.publicId, decision });
        }}
        loading={decideMutation.isPending}
      />
    </div>
  );
}
