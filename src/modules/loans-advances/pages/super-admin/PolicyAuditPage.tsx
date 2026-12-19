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

export default function PolicyAuditPage() {
  const [search, setSearch] = useState('');

  const { data: auditItems = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.policyAudit(),
    queryFn: companyLoansApi.policyAudit,
  });

  const filtered = auditItems.filter(
    (item) =>
      !search ||
      item.policyCode.toLowerCase().includes(search.toLowerCase()) ||
      item.policyName.toLowerCase().includes(search.toLowerCase()) ||
      item.changedBy.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/loans/policies">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back to Policies
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Policy Audit Trail & Version History</h1>
            <p className="text-sm text-muted-foreground">
              Immutable audit log of company loan policy configurations, version changes and approval status transitions.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by policy or admin..."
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
              <TableHead>Policy Code</TableHead>
              <TableHead>Policy Name</TableHead>
              <TableHead className="text-center">Version</TableHead>
              <TableHead>Change Type</TableHead>
              <TableHead>Summary</TableHead>
              <TableHead>Changed By</TableHead>
              <TableHead>Changed Date</TableHead>
              <TableHead className="text-center">Approval Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  Loading audit logs...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No policy audit records found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item) => (
                <TableRow key={item.publicId} className="hover:bg-muted/30">
                  <TableCell className="font-semibold">{item.policyCode}</TableCell>
                  <TableCell className="font-medium">{item.policyName}</TableCell>
                  <TableCell className="text-center">v{item.versionNo}</TableCell>
                  <TableCell>
                    <span className="font-medium px-2 py-0.5 rounded bg-muted text-xs">
                      {item.changeType}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{item.changeSummary}</TableCell>
                  <TableCell className="text-sm">{item.changedBy}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(item.changedDate).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={item.approvalStatus} />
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
