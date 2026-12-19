import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Search } from 'lucide-react';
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

export default function HrApprovalHistoryPage() {
  const [search, setSearch] = useState('');

  const { data: history = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.hrHistory(),
    queryFn: companyLoansApi.hrHistory,
  });

  const filtered = history.filter(
    (item) =>
      !search ||
      item.requestNumber.toLowerCase().includes(search.toLowerCase()) ||
      item.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      item.policyName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Link to="/loans/hr-queue">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to HR Queue
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">HR Decision History & Audit Trail</h1>
          <p className="text-sm text-muted-foreground">
            Complete record of all loan applications assessed, approved, or rejected by the Human Resources department.
          </p>
        </div>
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

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Request #</TableHead>
              <TableHead>Employee</TableHead>
              <TableHead>Policy</TableHead>
              <TableHead className="text-right">Approved Amount</TableHead>
              <TableHead className="text-right">Tenure</TableHead>
              <TableHead className="text-center">HR Decision</TableHead>
              <TableHead>Decision Date</TableHead>
              <TableHead>HR Remarks</TableHead>
              <TableHead className="text-center">Current Stage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  Loading decision history...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  No historical HR decisions found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item) => (
                <TableRow key={item.publicId} className="hover:bg-muted/30">
                  <TableCell className="font-semibold">{item.requestNumber}</TableCell>
                  <TableCell className="font-medium">{item.employeeName}</TableCell>
                  <TableCell>{item.policyName}</TableCell>
                  <TableCell className="text-right font-medium">₹{item.requestedAmount.toLocaleString()}</TableCell>
                  <TableCell className="text-right">{item.tenureMonths} mo</TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={item.hrDecision} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(item.decisionDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-xs truncate" title={item.hrComments || ''}>
                    {item.hrComments || '-'}
                  </TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={item.nextStage} />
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
