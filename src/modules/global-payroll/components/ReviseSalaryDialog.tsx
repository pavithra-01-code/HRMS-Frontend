import { History, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  GlobalPayrollEmployeePayrollSetupDetail,
  ReviseEmployeePayrollSetup,
} from '@/services/hrms/globalPayroll';

import { useReviseEmployeePayrollSetup } from '../hooks/useGlobalPayroll';

const REVISION_REASONS = [
  'Annual Merit Increment',
  'Promotion / Grade Elevation',
  'Market Parity Adjustment',
  'Role Re-evaluation',
  'Probation Confirmation',
  'Executive Compensation Adjustment',
  'Other',
] as const;

export function ReviseSalaryDialog({
  open,
  onOpenChange,
  profile,
  onRevised,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: GlobalPayrollEmployeePayrollSetupDetail | null;
  onRevised?: (revised: GlobalPayrollEmployeePayrollSetupDetail) => void;
}) {
  const [newBaseSalary, setNewBaseSalary] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [revisionReason, setRevisionReason] = useState<string>('Annual Merit Increment');
  const [customReason, setCustomReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const revise = useReviseEmployeePayrollSetup();

  const currentSalary = profile?.baseSalary ?? 0;
  const parsedNewSalary = Number(newBaseSalary);

  // Calculate retroactive impact
  const retroInfo = useMemo(() => {
    if (!effectiveFrom || !parsedNewSalary || !profile) return null;
    const effDate = new Date(effectiveFrom);
    if (isNaN(effDate.getTime())) return null;

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    if (effDate >= currentMonthStart) return null;

    // Months difference
    const months =
      (currentMonthStart.getFullYear() - effDate.getFullYear()) * 12 +
      (currentMonthStart.getMonth() - effDate.getMonth());

    if (months <= 0) return null;

    const monthlyDiff = parsedNewSalary - currentSalary;
    const estimatedRetro = monthlyDiff * months;

    return {
      months,
      monthlyDiff,
      estimatedRetro,
      isPositive: monthlyDiff >= 0,
    };
  }, [effectiveFrom, parsedNewSalary, currentSalary, profile]);

  async function onSubmit() {
    if (!profile) return;
    setError(null);

    const finalSalary = Number(newBaseSalary);
    if (!Number.isFinite(finalSalary) || finalSalary <= 0) {
      setError('Please enter a valid base salary greater than 0.');
      return;
    }

    if (!effectiveFrom) {
      setError('Effective From date is required for salary revision.');
      return;
    }

    const reason = revisionReason === 'Other' ? customReason.trim() : revisionReason;
    if (!reason) {
      setError('Please specify a revision reason.');
      return;
    }

    const payload: ReviseEmployeePayrollSetup = {
      effectiveFrom,
      effectiveTo: effectiveTo || null,
      baseSalary: finalSalary,
      salaryRevisionReason: reason,
      salaryStructureId: profile.salaryStructureId,
      configurationProfileId: profile.configurationProfileId,
      status: 'Active',
    };

    try {
      const result = await revise.mutateAsync({
        id: profile.id,
        payload,
      });
      onRevised?.(result);
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            Revise Salary & Compensation
          </DialogTitle>
          <DialogDescription>
            {profile ? `${profile.employeeName} (${profile.employeeCode})` : 'Salary revision'}
          </DialogDescription>
        </DialogHeader>

        {profile && (
          <div className="space-y-3.5 py-2">
            <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-2.5 text-xs">
              <div>
                <span className="text-muted-foreground">Current Base Salary</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {currentSalary.toLocaleString()} {profile.currencyCode}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Structure</span>
                <p className="mt-0.5 font-medium text-foreground">
                  {profile.salaryStructureCode || 'Standard'}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">New Base Salary ({profile.currencyCode})</Label>
              <Input
                type="number"
                placeholder={String(currentSalary)}
                value={newBaseSalary}
                onChange={(e) => setNewBaseSalary(e.target.value)}
                className="h-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Effective From</Label>
                <Input
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Effective To (Optional)</Label>
                <Input
                  type="date"
                  value={effectiveTo}
                  onChange={(e) => setEffectiveTo(e.target.value)}
                  className="h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Revision Reason</Label>
              <Select value={revisionReason} onValueChange={setRevisionReason}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REVISION_REASONS.map((r) => (
                    <SelectItem key={r} value={r} className="text-xs">
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {revisionReason === 'Other' && (
              <div className="space-y-1.5">
                <Label className="text-xs">Custom Reason</Label>
                <Input
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Enter reason…"
                  className="h-9"
                />
              </div>
            )}

            {retroInfo && (
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-950">
                <div className="flex items-center gap-1.5 font-semibold text-blue-900">
                  <Sparkles className="size-3.5 text-blue-600" />
                  Retroactive Pay Adjustment Detected
                </div>
                <p className="mt-1 text-blue-800">
                  Revision is effective {effectiveFrom} ({retroInfo.months} month
                  {retroInfo.months > 1 ? 's' : ''} retroactive).
                </p>
                <div className="mt-2 flex items-center justify-between border-t border-blue-200/80 pt-2 font-medium">
                  <span>Estimated Retroactive Pay:</span>
                  <span className={retroInfo.isPositive ? 'text-emerald-700' : 'text-destructive'}>
                    {retroInfo.isPositive ? '+' : ''}
                    {retroInfo.estimatedRetro.toLocaleString()} {profile.currencyCode}
                  </span>
                </div>
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-end">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={revise.isPending || !newBaseSalary || !effectiveFrom}
            onClick={onSubmit}
          >
            {revise.isPending ? 'Revising…' : 'Confirm Revision'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
