import type { FC } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LoanStatusBadge } from './LoanStatusBadge';

export interface ScheduleRow {
  installmentNumber: number;
  dueDate: string;
  principalDue: number;
  interestDue: number;
  totalDue?: number;
  closingPrincipal?: number;
  principalRecovered?: number;
  interestRecovered?: number;
  deferredAmount?: number;
  status?: string;
  recoveryReason?: string | null;
}

interface LoanScheduleTableProps {
  schedule: ScheduleRow[];
  totalPrincipal?: number;
}

export const LoanScheduleTable: FC<LoanScheduleTableProps> = ({ schedule, totalPrincipal }) => {
  let runningBalance = totalPrincipal ?? schedule.reduce((sum, s) => sum + s.principalDue, 0);

  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-16">#</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead className="text-right">Opening Balance</TableHead>
            <TableHead className="text-right">Principal</TableHead>
            <TableHead className="text-right">Interest</TableHead>
            <TableHead className="text-right">Installment (EMI)</TableHead>
            <TableHead className="text-right">Closing Balance</TableHead>
            {schedule.some((s) => s.status) && <TableHead className="text-center">Status</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {schedule.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                No repayment schedule generated yet.
              </TableCell>
            </TableRow>
          ) : (
            schedule.map((row) => {
              const opening = runningBalance;
              const closing = row.closingPrincipal !== undefined ? row.closingPrincipal : Math.max(0, opening - row.principalDue);
              runningBalance = closing;
              const emi = row.totalDue ?? (row.principalDue + row.interestDue);

              return (
                <TableRow key={row.installmentNumber} className="hover:bg-muted/30">
                  <TableCell className="font-medium text-muted-foreground">
                    {row.installmentNumber}
                  </TableCell>
                  <TableCell>{row.dueDate}</TableCell>
                  <TableCell className="text-right">₹{opening.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell className="text-right font-medium text-emerald-600">
                    ₹{row.principalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    ₹{row.interestDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    ₹{emi.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ₹{closing.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  {schedule.some((s) => s.status) && (
                    <TableCell className="text-center">
                      <LoanStatusBadge status={row.status || 'Scheduled'} />
                    </TableCell>
                  )}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
};
