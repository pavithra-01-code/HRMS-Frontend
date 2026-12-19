import { useEffect, useMemo, useState, type FC } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calculator, Download, RotateCcw, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  companyLoanKeys,
  companyLoansApi,
  type PolicySimulatorResult,
} from '@/services/hrms/companyLoans';

const formatINR = (val?: number | null) => {
  if (val === undefined || val === null) return '-';
  return `₹${val.toLocaleString('en-IN')}`;
};

const formatDateINR = (dateStr?: string | null) => {
  if (!dateStr) return '-';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      const year = parts[0];
      const monthNum = parseInt(parts[1], 10) - 1;
      const day = parts[2];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthName = months[monthNum] ?? parts[1];
      return `${day.padStart(2, '0')} ${monthName} ${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
};

const FALLBACK_POLICIES = [
  { code: 'PL-001', label: 'PL-001 - Employee Personal Loan' },
  { code: 'SA-001', label: 'SA-001 - Salary Advance' },
];

export interface PolicySimulatorDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PolicySimulatorDrawer: FC<PolicySimulatorDrawerProps> = ({ open, onOpenChange }) => {
  const [selectedPolicyCode, setSelectedPolicyCode] = useState('PL-001');
  const [loanAmount, setLoanAmount] = useState(500000);
  const [tenureMonths, setTenureMonths] = useState(24);
  const [interestMethod, setInterestMethod] = useState('Reducing Balance');
  const [interestRate, setInterestRate] = useState(10.0);
  const [repaymentMethod, setRepaymentMethod] = useState('Equal Installment (EMI)');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [simulation, setSimulation] = useState<PolicySimulatorResult | null>(null);
  const [loading, setLoading] = useState(false);

  const { data: policies = [] } = useQuery({
    queryKey: companyLoanKeys.policies(),
    queryFn: companyLoansApi.policies,
    enabled: open,
  });

  const policyOptions = useMemo(() => {
    if (policies.length === 0) return FALLBACK_POLICIES;
    return policies.map((policy) => ({
      code: policy.policyCode,
      label: `${policy.policyCode} - ${policy.name}`,
    }));
  }, [policies]);

  const runCalculation = async (
    amt = loanAmount,
    tenure = tenureMonths,
    rate = interestRate,
    method = interestMethod,
    start = startDate,
  ) => {
    setLoading(true);
    try {
      const res = await companyLoansApi.simulatePolicy({
        amount: amt,
        principal: amt,
        tenureMonths: tenure,
        annualRatePercent: rate,
        interestMethod: method,
        startDate: start,
      });
      setSimulation(res);
    } catch (err) {
      console.error('Failed to run simulation', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void runCalculation(500000, 24, 10.0, 'Reducing Balance', '2026-01-01');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when drawer opens
  }, [open]);

  const handlePolicyChange = (code: string) => {
    setSelectedPolicyCode(code);
    const pol = policies.find((p) => p.policyCode === code);
    if (pol?.currentVersion) {
      const v = pol.currentVersion;
      if (v.maxAmount) setLoanAmount(v.maxAmount <= 500000 ? v.maxAmount : 500000);
      if (v.maxTenureMonths) setTenureMonths(v.maxTenureMonths <= 24 ? v.maxTenureMonths : 24);
      setInterestRate(v.interestRateAnnual);
      const m = v.interestMethod.toLowerCase();
      if (m.includes('free')) setInterestMethod('Interest Free');
      else if (m.includes('flat')) setInterestMethod('Flat Rate');
      else setInterestMethod('Reducing Balance');
    }
  };

  const handleReset = () => {
    setSelectedPolicyCode(policyOptions[0]?.code ?? 'PL-001');
    setLoanAmount(500000);
    setTenureMonths(24);
    setInterestMethod('Reducing Balance');
    setInterestRate(10.0);
    setRepaymentMethod('Equal Installment (EMI)');
    setStartDate('2026-01-01');
    void runCalculation(500000, 24, 10.0, 'Reducing Balance', '2026-01-01');
  };

  const totalPrincipal = loanAmount || 500000;
  const scheduleRows = simulation?.schedule || [];

  const handleDownloadSchedule = () => {
    if (scheduleRows.length === 0) return;
    const headers =
      'Inst. No.,Due Date,Opening Balance,Principal,Interest,EMI (Installment),Closing Balance\n';
    let prev = totalPrincipal;
    const rows = scheduleRows
      .map((r) => {
        const opening = prev;
        prev = r.closingPrincipal;
        return `${r.installmentNumber},${r.dueDate},${opening},${r.principalDue},${r.interestDue},${r.totalDue},${r.closingPrincipal}`;
      })
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Repayment_Schedule_${selectedPolicyCode}_${tenureMonths}M.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const tableDisplayRows = useMemo(() => {
    if (scheduleRows.length <= 6) return scheduleRows;
    return {
      topRows: scheduleRows.slice(0, 5),
      lastRow: scheduleRows[scheduleRows.length - 1],
      hasMore: true as const,
    };
  }, [scheduleRows]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="flex h-full max-h-screen w-full flex-col gap-0 overflow-hidden border-l p-0 sm:max-w-xl md:max-w-2xl lg:max-w-[920px]"
      >
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0 space-y-1">
            <SheetTitle className="flex items-center gap-2 text-lg">
              <Calculator className="size-4 text-primary" />
              Policy Simulator
            </SheetTitle>
            <SheetDescription>
              Simulate loan terms, EMI, interest and repayment schedule based on a loan policy.
            </SheetDescription>
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 shrink-0"
            onClick={() => onOpenChange(false)}
          >
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </Button>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-5 px-5 py-4">
            <div className="rounded-xl border bg-card p-4 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-foreground">Simulation Configuration</h2>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Loan Policy <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    value={selectedPolicyCode}
                    onChange={(e) => handlePolicyChange(e.target.value)}
                    className="flex h-9 w-full truncate rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {policyOptions.map((option) => (
                      <option key={option.code} value={option.code}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Loan Amount <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    value={`₹${loanAmount.toLocaleString('en-IN')}`}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '');
                      setLoanAmount(Number(raw) || 0);
                    }}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Tenure <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(Number(e.target.value))}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value={6}>6 Months</option>
                    <option value={12}>12 Months</option>
                    <option value={24}>24 Months</option>
                    <option value={36}>36 Months</option>
                    <option value={48}>48 Months</option>
                    <option value={60}>60 Months</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Interest Method <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    value={interestMethod}
                    onChange={(e) => setInterestMethod(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Reducing Balance">Reducing Balance</option>
                    <option value="Flat Rate">Flat / Fixed Rate</option>
                    <option value="Interest Free">Interest Free</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Interest Rate (p.a.) <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    value={`${interestRate.toFixed(2)} %`}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9.]/g, '');
                      setInterestRate(Number(raw) || 0);
                    }}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Repayment Method <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    value={repaymentMethod}
                    onChange={(e) => setRepaymentMethod(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Equal Installment (EMI)">Equal Installment (EMI)</option>
                    <option value="Equal Principal">Equal Principal</option>
                    <option value="Bullet Repayment">Bullet Repayment</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">
                    Start Date <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  className="h-9 gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void runCalculation()}
                  disabled={loading || loanAmount <= 0}
                  className="h-9 gap-1.5 px-4 text-xs font-medium"
                >
                  <Calculator className="h-4 w-4" /> {loading ? 'Calculating…' : 'Calculate'}
                </Button>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-foreground">Repayment Schedule</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSchedule}
                  disabled={scheduleRows.length === 0}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Download Schedule
                </Button>
              </div>

              <div className="overflow-hidden rounded-lg border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="py-2.5 pl-3 text-xs font-semibold">Inst. No.</TableHead>
                      <TableHead className="py-2.5 text-xs font-semibold">Due Date</TableHead>
                      <TableHead className="py-2.5 text-right text-xs font-semibold">
                        Opening Balance
                      </TableHead>
                      <TableHead className="py-2.5 text-right text-xs font-semibold">Principal</TableHead>
                      <TableHead className="py-2.5 text-right text-xs font-semibold">Interest</TableHead>
                      <TableHead className="py-2.5 text-right text-xs font-semibold">EMI</TableHead>
                      <TableHead className="py-2.5 pr-3 text-right text-xs font-semibold">
                        Closing Balance
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scheduleRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-8 text-center text-xs text-muted-foreground"
                        >
                          No schedule calculated yet. Click Calculate to generate.
                        </TableCell>
                      </TableRow>
                    ) : typeof tableDisplayRows === 'object' &&
                      tableDisplayRows !== null &&
                      'hasMore' in tableDisplayRows ? (
                      <>
                        {tableDisplayRows.topRows.map((row, idx) => {
                          const opening =
                            idx === 0
                              ? totalPrincipal
                              : (tableDisplayRows.topRows[idx - 1]?.closingPrincipal ?? 0);
                          return (
                            <TableRow key={row.installmentNumber} className="text-xs hover:bg-muted/30">
                              <TableCell className="pl-3 font-medium">{row.installmentNumber}</TableCell>
                              <TableCell className="whitespace-nowrap text-muted-foreground">
                                {formatDateINR(row.dueDate)}
                              </TableCell>
                              <TableCell className="text-right font-medium">{formatINR(opening)}</TableCell>
                              <TableCell className="text-right">{formatINR(row.principalDue)}</TableCell>
                              <TableCell className="text-right">{formatINR(row.interestDue)}</TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatINR(row.totalDue)}
                              </TableCell>
                              <TableCell className="pr-3 text-right font-medium">
                                {formatINR(row.closingPrincipal)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        <TableRow className="text-xs text-muted-foreground hover:bg-transparent">
                          <TableCell className="pl-3 font-bold">...</TableCell>
                          <TableCell>...</TableCell>
                          <TableCell className="text-right">...</TableCell>
                          <TableCell className="text-right">...</TableCell>
                          <TableCell className="text-right">...</TableCell>
                          <TableCell className="text-right">...</TableCell>
                          <TableCell className="pr-3 text-right">...</TableCell>
                        </TableRow>
                        {tableDisplayRows.lastRow ? (
                          <TableRow className="text-xs hover:bg-muted/30">
                            <TableCell className="pl-3 font-medium">
                              {tableDisplayRows.lastRow.installmentNumber}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {formatDateINR(tableDisplayRows.lastRow.dueDate)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatINR(
                                scheduleRows[scheduleRows.length - 2]?.closingPrincipal ??
                                  tableDisplayRows.lastRow.principalDue,
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatINR(tableDisplayRows.lastRow.principalDue)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatINR(tableDisplayRows.lastRow.interestDue)}
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              {formatINR(tableDisplayRows.lastRow.totalDue)}
                            </TableCell>
                            <TableCell className="pr-3 text-right font-medium">
                              {formatINR(tableDisplayRows.lastRow.closingPrincipal)}
                            </TableCell>
                          </TableRow>
                        ) : null}
                      </>
                    ) : (
                      (tableDisplayRows as typeof scheduleRows).map((row, idx) => {
                        const opening =
                          idx === 0 ? totalPrincipal : (scheduleRows[idx - 1]?.closingPrincipal ?? 0);
                        return (
                          <TableRow key={row.installmentNumber} className="text-xs hover:bg-muted/30">
                            <TableCell className="pl-3 font-medium">{row.installmentNumber}</TableCell>
                            <TableCell className="whitespace-nowrap text-muted-foreground">
                              {formatDateINR(row.dueDate)}
                            </TableCell>
                            <TableCell className="text-right font-medium">{formatINR(opening)}</TableCell>
                            <TableCell className="text-right">{formatINR(row.principalDue)}</TableCell>
                            <TableCell className="text-right">{formatINR(row.interestDue)}</TableCell>
                            <TableCell className="text-right font-semibold">
                              {formatINR(row.totalDue)}
                            </TableCell>
                            <TableCell className="pr-3 text-right font-medium">
                              {formatINR(row.closingPrincipal)}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};

export default PolicySimulatorDrawer;
