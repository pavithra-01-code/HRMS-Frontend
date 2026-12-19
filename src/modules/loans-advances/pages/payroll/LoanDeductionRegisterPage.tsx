import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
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
import {
  companyLoanKeys,
  companyLoansApi,
} from '@/services/hrms/companyLoans';

export default function LoanDeductionRegisterPage() {
  const [search, setSearch] = useState('');

  const { data: rows = [], isLoading } = useQuery({
    queryKey: companyLoanKeys.deductionRegister(),
    queryFn: companyLoansApi.deductionRegister,
  });

  const filtered = rows.filter(
    (row) =>
      !search ||
      row.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      row.employeeCode.toLowerCase().includes(search.toLowerCase()) ||
      row.loanId.toLowerCase().includes(search.toLowerCase()) ||
      row.policyName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payroll Loan Deduction Register</h1>
          <p className="text-sm text-muted-foreground">
            Historical audit register of every loan EMI deduction posted across released payroll periods.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by employee, code or loan ID..."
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
              <TableHead>Period</TableHead>
              <TableHead>Employee Code</TableHead>
              <TableHead>Employee Name</TableHead>
              <TableHead>Policy</TableHead>
              <TableHead>Loan ID</TableHead>
              <TableHead className="text-right">Scheduled EMI</TableHead>
              <TableHead className="text-right">Actual Deducted</TableHead>
              <TableHead className="text-right">Deferred</TableHead>
              <TableHead className="text-right">Outstanding Balance</TableHead>
              <TableHead className="text-center">Payroll Run #</TableHead>
              <TableHead className="text-center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                  Loading deduction register...
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                  No payroll loan deductions recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item, idx) => (
                <TableRow key={idx} className="hover:bg-muted/30">
                  <TableCell className="font-semibold text-xs">{item.payrollPeriod}</TableCell>
                  <TableCell className="font-mono text-xs">{item.employeeCode}</TableCell>
                  <TableCell className="font-medium">{item.employeeName}</TableCell>
                  <TableCell>{item.policyName}</TableCell>
                  <TableCell className="font-semibold text-xs">{item.loanId}</TableCell>
                  <TableCell className="text-right font-medium">
                    ₹{item.scheduledEmi.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-bold text-emerald-600">
                    ₹{item.actualRecovery.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-purple-600">
                    ₹{item.deferredRecovery.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    ₹{item.outstandingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-center text-xs text-muted-foreground">
                    {item.payrollRunId ? `#${item.payrollRunId}` : '-'}
                  </TableCell>
                  <TableCell className="text-center">
                    <LoanStatusBadge status={item.status} />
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
