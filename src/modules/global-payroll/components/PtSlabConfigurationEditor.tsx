import { Plus, RotateCcw, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  cloneDefaultPtSlabs,
  emptyPtSlabRow,
  formatSlabRange,
  monthlyPtAccrual,
  monthlyPtFloorInstallment,
  resolvePtLiability,
  type PtSlabRow,
} from '../utils/ptSlabs';

type Props = {
  rows: PtSlabRow[];
  onChange: (rows: PtSlabRow[]) => void;
  readOnly?: boolean;
  previewWage?: string;
  onPreviewWageChange?: (value: string) => void;
};

export function PtSlabConfigurationEditor({
  rows,
  onChange,
  readOnly = false,
  previewWage = '80000',
  onPreviewWageChange,
}: Props) {
  const wage = Number(previewWage);
  const liability = Number.isFinite(wage) ? resolvePtLiability(rows, wage) : 0;
  const accrual = monthlyPtAccrual(liability);
  const floorInstallment = monthlyPtFloorInstallment(liability);
  const sixthMonth = Math.max(0, liability - floorInstallment * 5);

  function patchRow(id: string, key: keyof PtSlabRow, value: string) {
    onChange(rows.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
  }

  function removeRow(id: string) {
    onChange(rows.filter((row) => row.id !== id));
  }

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Half-yearly PT slabs</p>
          <p className="text-[11px] text-muted-foreground">
            Greater Chennai Corporation bands — used for Apr–Sep / Oct–Mar liability. Amounts are
            half-yearly totals, not monthly rates.
          </p>
        </div>
        {!readOnly ? (
          <div className="flex gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onChange(cloneDefaultPtSlabs())}
            >
              <RotateCcw className="mr-1 size-3.5" />
              Reset Chennai slabs
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onChange([...rows, emptyPtSlabRow()])}
            >
              <Plus className="mr-1 size-3.5" />
              Add band
            </Button>
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-md border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[34%]">Half-yearly PT wage</TableHead>
              <TableHead>Min</TableHead>
              <TableHead>Max</TableHead>
              <TableHead>PT amount</TableHead>
              {!readOnly ? <TableHead className="w-10" /> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={readOnly ? 4 : 5} className="text-sm text-muted-foreground">
                  No slabs configured. Use “Reset Chennai slabs” to load the standard table.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatSlabRange(row)}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      className="h-8"
                      value={row.min}
                      disabled={readOnly}
                      onChange={(e) => patchRow(row.id, 'min', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      className="h-8"
                      placeholder="Open"
                      value={row.max}
                      disabled={readOnly}
                      onChange={(e) => patchRow(row.id, 'max', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      className="h-8"
                      value={row.amount}
                      disabled={readOnly}
                      onChange={(e) => patchRow(row.id, 'amount', e.target.value)}
                    />
                  </TableCell>
                  {!readOnly ? (
                    <TableCell>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => removeRow(row.id)}
                        aria-label="Remove slab"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="grid gap-2 rounded-md border bg-background p-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs">Preview half-yearly PT wage</Label>
          <Input
            type="number"
            className="h-8"
            value={previewWage}
            onChange={(e) => onPreviewWageChange?.(e.target.value)}
            disabled={!onPreviewWageChange}
          />
        </div>
        <div className="space-y-1 text-[11px] text-muted-foreground">
          <p>
            Selected liability:{' '}
            <span className="font-medium text-foreground">
              ₹{liability.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </span>
          </p>
          <p>
            Monthly accrual (liability ÷ 6):{' '}
            <span className="font-medium text-foreground">
              ₹{accrual.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </span>
          </p>
          <p>
            Payroll installment FLOOR(liability ÷ 6):{' '}
            <span className="font-medium text-foreground">
              ₹{floorInstallment.toLocaleString('en-IN')}
            </span>
            {liability > 0 ? (
              <>
                {' '}
                × 5 + ₹{sixthMonth.toLocaleString('en-IN')} in month 6
              </>
            ) : null}
          </p>
        </div>
      </div>
    </div>
  );
}
