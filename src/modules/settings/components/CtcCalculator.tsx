import { Calculator } from 'lucide-react';
import { useId, useState } from 'react';

import { TONE_STYLES, type AccentTone } from '@/components/common/tones';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { MONTHS_PER_YEAR, PAYROLL_LIMITS, PT_SLAB_STATES } from '../constants/payroll.constants';
import type { SalaryStructure, StatutorySettings } from '../types/payroll.types';
import { ctcBreakup, type BreakupRow } from '../utils/ctcBreakup';

const NO_PT = 'NONE';
const DEFAULT_CTC = 1_200_000;
const CTC_PRESETS = [600_000, 1_200_000, 2_400_000, 4_800_000];
const SEGMENT_TONES: readonly AccentTone[] = ['primary', 'info', 'violet', 'warning', 'success'];

interface CtcCalculatorProps {
  structures: SalaryStructure[];
  statutory: StatutorySettings;
  structureId: string | undefined;
  onStructureChange: (structureId: string) => void;
}

/** Live monthly breakup for an annual CTC under a structure and the statutory settings. */
export function CtcCalculator({
  structures,
  statutory,
  structureId,
  onStructureChange,
}: CtcCalculatorProps) {
  const format = useFormatters();
  const id = useId();
  const [ctcInput, setCtcInput] = useState(String(DEFAULT_CTC));
  const [ptState, setPtState] = useState<string>(PT_SLAB_STATES[0]);

  const structure = structures.find((item) => item.id === structureId) ?? structures[0];
  const annualCtc = Math.min(Math.max(0, Number(ctcInput) || 0), PAYROLL_LIMITS.ctcMax);
  const ptSlabs = statutory.pt.enabled
    ? (statutory.pt.slabs.find((item) => item.state === ptState)?.slabs ?? [])
    : [];

  const breakup =
    structure &&
    ctcBreakup(annualCtc, {
      basicPercentOfCtc: structure.basicPercentOfCtc,
      hraPercentOfBasic: structure.hraPercentOfBasic,
      pfMode: structure.pfMode,
      pf: statutory.pf,
      esi: statutory.esi,
      ptSlabs,
      standardDeduction: statutory.tds.standardDeduction,
    });

  const segments = breakup ? [...breakup.earnings, ...breakup.employer] : [];

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Calculator className="size-4 text-primary" aria-hidden />
          CTC breakup preview
        </CardTitle>
        <CardDescription className="text-[13px]">
          New tax regime, current statutory settings. For illustration only.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
          <div className="grid min-w-0 gap-2">
            <Label htmlFor={`${id}-ctc`}>Annual CTC</Label>
            <Input
              id={`${id}-ctc`}
              type="number"
              inputMode="numeric"
              min={0}
              step={10_000}
              value={ctcInput}
              onChange={(event) => setCtcInput(event.target.value)}
            />
          </div>
          <div className="grid min-w-0 gap-2">
            <Label htmlFor={`${id}-structure`}>Structure</Label>
            <Select value={structure?.id} onValueChange={onStructureChange}>
              <SelectTrigger id={`${id}-structure`} className="w-full min-w-0">
                <SelectValue placeholder="Pick a structure" />
              </SelectTrigger>
              <SelectContent>
                {structures.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid min-w-0 gap-2">
            <Label htmlFor={`${id}-pt`}>Work state</Label>
            <Select value={ptState} onValueChange={setPtState} disabled={!statutory.pt.enabled}>
              <SelectTrigger id={`${id}-pt`} className="w-full min-w-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PT_SLAB_STATES.map((state) => (
                  <SelectItem key={state} value={state}>
                    {state}
                  </SelectItem>
                ))}
                <SelectItem value={NO_PT}>No professional tax</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CTC_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCtcInput(String(preset))}
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs transition-colors hover:bg-accent',
                annualCtc === preset && 'border-primary bg-primary/10 text-primary',
              )}
            >
              {format.compactCurrency(preset)}
            </button>
          ))}
        </div>

        {breakup && annualCtc > 0 ? (
          <>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs text-muted-foreground">Monthly CTC</span>
                <span className="text-lg font-semibold tabular-nums">
                  {format.currency(breakup.monthlyCtc)}
                </span>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                {segments.map((segment, index) => (
                  <span
                    key={segment.code}
                    className={cn(
                      TONE_STYLES[SEGMENT_TONES[index % SEGMENT_TONES.length] ?? 'primary'].solid,
                    )}
                    style={{ width: `${(segment.monthly / breakup.monthlyCtc) * 100}%` }}
                  />
                ))}
              </div>
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                {segments.map((segment, index) => (
                  <li key={segment.code} className="inline-flex items-center gap-1">
                    <span
                      className={cn(
                        'size-2 rounded-full',
                        TONE_STYLES[SEGMENT_TONES[index % SEGMENT_TONES.length] ?? 'primary'].solid,
                      )}
                    />
                    {segment.label}
                  </li>
                ))}
              </ul>
            </div>

            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="pb-1 text-left font-medium">Component</th>
                  <th className="pb-1 text-right font-medium">Monthly</th>
                  <th className="hidden pb-1 text-right font-medium min-[420px]:table-cell">
                    Annual
                  </th>
                </tr>
              </thead>
              <BreakupSection title="Earnings" rows={breakup.earnings} />
              <TotalRow label="Gross pay" monthly={breakup.gross} />
              <BreakupSection title="Deductions" rows={breakup.deductions} negative />
              <TotalRow label="Net take-home" monthly={breakup.net} highlight />
              {breakup.employer.length > 0 && (
                <BreakupSection title="Employer contributions" rows={breakup.employer} />
              )}
            </table>
          </>
        ) : (
          <p className="rounded-lg bg-muted/60 px-4 py-6 text-center text-[13px] text-muted-foreground">
            {structure ? 'Enter an annual CTC to see the breakup.' : 'Create a structure first.'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function BreakupSection({
  title,
  rows,
  negative,
}: {
  title: string;
  rows: BreakupRow[];
  negative?: boolean;
}) {
  const format = useFormatters();
  return (
    <tbody>
      <tr>
        <th
          colSpan={3}
          scope="rowgroup"
          className="pt-3 pb-1 text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
        >
          {title}
        </th>
      </tr>
      {rows.map((row) => (
        <tr key={row.code}>
          <td className="py-1">{row.label}</td>
          <td className={cn('py-1 text-right tabular-nums', negative && 'text-destructive')}>
            {negative ? '−' : ''}
            {format.currency(row.monthly)}
          </td>
          <td className="hidden py-1 text-right text-muted-foreground tabular-nums min-[420px]:table-cell">
            {format.currency(row.annual)}
          </td>
        </tr>
      ))}
      {!rows.length && (
        <tr>
          <td colSpan={3} className="py-1 text-muted-foreground">
            None at this salary
          </td>
        </tr>
      )}
    </tbody>
  );
}

function TotalRow({
  label,
  monthly,
  highlight,
}: {
  label: string;
  monthly: number;
  highlight?: boolean;
}) {
  const format = useFormatters();
  return (
    <tbody>
      <tr className={cn('border-t font-semibold', highlight && 'text-primary')}>
        <td className="py-2">{label}</td>
        <td className="py-2 text-right tabular-nums">{format.currency(monthly)}</td>
        <td className="hidden py-2 text-right tabular-nums min-[420px]:table-cell">
          {format.currency(monthly * MONTHS_PER_YEAR)}
        </td>
      </tr>
    </tbody>
  );
}
