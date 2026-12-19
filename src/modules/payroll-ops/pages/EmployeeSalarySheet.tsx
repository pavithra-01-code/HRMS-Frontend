import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Info, Loader2 } from 'lucide-react';

import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollSetupApi,
  type EmployeeSalaryLine,
  type EmployeeSalarySheet as SalarySheet,
  type EmployeeSetupPerson,
  type EmployeeSetupStructure,
  type SaveEmployeeSalary,
} from '@/services/hrms/payrollSetup';
import { notify } from '@/services/notification/toast.service';

import { money, monthStartIso } from '../utils/format';

const GROSS_PREVIEW_DEBOUNCE_MS = 450;

export type SalarySheetRequest = { mode: 'create' | 'edit' | 'view'; employeeId: string };

type Draft = {
  employeeId: string;
  structureId: string;
  gross: string;
  effective: string;
  overrides: Record<string, number>;
};

export function EmployeeSalarySheet({
  request,
  people,
  structures,
  showAmounts,
  canWrite,
  pending,
  onClose,
  onSave,
  onViewStructure,
}: {
  request: SalarySheetRequest | null;
  people: EmployeeSetupPerson[];
  structures: EmployeeSetupStructure[];
  showAmounts: boolean;
  canWrite: boolean;
  pending: boolean;
  onClose: () => void;
  onSave: (body: SaveEmployeeSalary) => void;
  onViewStructure: (structureId: string) => void;
}) {
  const readOnly = request?.mode === 'view' || !canWrite;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sheet, setSheet] = useState<SalarySheet | null>(null);
  const [loading, setLoading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const grossPreviewTimer = useRef<number | null>(null);
  const lastAnnouncedGross = useRef<number | null>(null);

  function clearGrossPreviewTimer() {
    if (grossPreviewTimer.current == null) return;
    window.clearTimeout(grossPreviewTimer.current);
    grossPreviewTimer.current = null;
  }

  useEffect(() => () => clearGrossPreviewTimer(), []);

  useEffect(() => {
    clearGrossPreviewTimer();
    setResetConfirmOpen(false);
    lastAnnouncedGross.current = null;
    if (!request) {
      setDraft(null);
      setSheet(null);
      setError('');
      return;
    }
    const next: Draft = {
      employeeId: request.employeeId,
      structureId: '',
      gross: '',
      effective: monthStartIso(),
      overrides: {},
    };
    setDraft(next);
    setSheet(null);
    setError('');
    if (request.employeeId) void loadEmployee(request.employeeId, next);
  }, [request]);

  async function loadEmployee(employeeId: string, base: Draft) {
    const token = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const data = await payrollSetupApi.employeeSalary(employeeId);
      if (token !== requestId.current) return;
      const loaded: Draft = {
        ...base,
        employeeId,
        structureId: data.salaryStructureId ?? '',
        gross: data.grossSalary != null && data.grossSalary > 0 ? String(data.grossSalary) : '',
        effective: data.effectiveFrom?.slice(0, 10) || monthStartIso(),
        overrides: overridesFrom(data.lines),
      };
      setDraft(loaded);
      setSheet(data.salaryStructureId ? data : { ...data, lines: [] });
      setLoading(false);
      if (loaded.structureId && !loaded.gross) void preview(loaded);
      return;
    } catch (loadError) {
      if (token !== requestId.current) return;
      setError(getErrorMessage(loadError));
    } finally {
      if (token === requestId.current) setLoading(false);
    }
  }

  async function preview(next: Draft, options?: { announceGross?: boolean }) {
    if (!next.employeeId || !next.structureId) {
      setSheet((current) => current ? { ...current, lines: [], earningsMatchGross: false, totalEarnings: 0, totalDeductions: 0, netPay: 0 } : current);
      return;
    }
    const token = ++requestId.current;
    setPreviewing(true);
    setError('');
    try {
      const data = await payrollSetupApi.previewEmployeeSalary(toPayload(next));
      if (token !== requestId.current) return;
      setSheet(data);
      setDraft((current) => current ? { ...current, overrides: overridesFrom(data.lines) } : current);
      const gross = Number(next.gross);
      if (
        options?.announceGross
        && Number.isFinite(gross)
        && gross > 0
        && data.lines.length > 0
        && lastAnnouncedGross.current !== gross
      ) {
        lastAnnouncedGross.current = gross;
        notify.success(`Salary components updated for gross ${money(gross, true)}. Review amounts, then Save.`);
      }
    } catch (previewError) {
      if (token !== requestId.current) return;
      setError(getErrorMessage(previewError));
    } finally {
      if (token === requestId.current) setPreviewing(false);
    }
  }

  function scheduleGrossPreview(next: Draft) {
    clearGrossPreviewTimer();
    grossPreviewTimer.current = window.setTimeout(() => {
      grossPreviewTimer.current = null;
      void preview(next, { announceGross: true });
    }, GROSS_PREVIEW_DEBOUNCE_MS);
  }

  function runPreviewNow(next: Draft) {
    clearGrossPreviewTimer();
    void preview(next);
  }

  const grossValue = Number(draft?.gross);
  const hasGross = Number.isFinite(grossValue) && grossValue > 0;
  const lines = sheet?.lines ?? [];
  const selectedPerson = people.find((row) => row.employeeId === draft?.employeeId);
  const activeStructures = structures.filter((row) => {
    if (!(row.isActive || row.id === draft?.structureId)) return false;
    if (!selectedPerson?.companyId || !row.companyId) return true;
    return row.companyId === selectedPerson.companyId;
  });
  const identity = sheet?.employeeId === draft?.employeeId ? sheet : selectedPerson;
  const title = request?.mode === 'edit' ? 'Edit Employee Salary' : request?.mode === 'view' ? 'Employee Salary' : 'Add Employee Salary';
  const busy = loading || previewing || pending;
  const canSave = Boolean(
    draft && !readOnly && !pending && !previewing && !loading && hasGross && draft.structureId && sheet?.earningsMatchGross && lines.length > 0,
  );

  function openResetConfirm() {
    if (!draft?.structureId || readOnly) return;
    // Stop a pending gross preview so Processing does not start before the user confirms Reset.
    clearGrossPreviewTimer();
    setResetConfirmOpen(true);
  }

  function confirmReset() {
    if (!draft) {
      setResetConfirmOpen(false);
      return;
    }
    setResetConfirmOpen(false);
    const next = { ...draft, overrides: {} };
    setDraft(next);
    runPreviewNow(next);
  }

  return (
    <>
    <Sheet open={request != null} onOpenChange={(open) => !open && onClose()}>
      {/* Keep SheetContent `fixed` (do not add `relative` here — it overrides fixed and hides the drawer). */}
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-xl"
        overlayClassName="backdrop-blur-none"
      >
        <div className="relative flex min-h-0 flex-1 flex-col">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <p className="text-sm text-muted-foreground">Update salary details for the selected employee.</p>
        </SheetHeader>

        {busy ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-6 mt-2 flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground"
          >
            <Loader2 className="size-5 shrink-0 animate-spin text-primary" aria-hidden />
            <div>
              <p className="font-semibold">
                {pending ? 'Saving salary…' : loading ? 'Loading employee salary…' : 'Processing salary components…'}
              </p>
              <p className="text-xs text-muted-foreground">Please wait — fetching latest amounts from the database.</p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 px-6 py-4">
          {request?.mode === 'create' && !request.employeeId ? (
            <Field label="Employee">
              <Select
                value={draft?.employeeId || undefined}
                onValueChange={(employeeId) => {
                  const next = { employeeId, structureId: '', gross: '', effective: monthStartIso(), overrides: {} };
                  setDraft(next);
                  setSheet(null);
                  void loadEmployee(employeeId, next);
                }}
              >
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>
                  {people.map((item) => (
                    <SelectItem key={item.employeeId} value={item.employeeId}>{item.employeeCode} · {item.employeeName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}

          {draft?.employeeId ? (
            <Identity
              code={'employeeCode' in (identity ?? {}) ? (identity as SalarySheet | EmployeeSetupPerson).employeeCode : ''}
              name={'employeeName' in (identity ?? {}) ? (identity as SalarySheet | EmployeeSetupPerson).employeeName : ''}
              department={sheet?.departmentName || people.find((row) => row.employeeId === draft.employeeId)?.departmentName}
              designation={sheet?.designationName}
            />
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Department">
              <Input value={sheet?.departmentName || people.find((row) => row.employeeId === draft?.employeeId)?.departmentName || ''} disabled placeholder="—" />
            </Field>
            <Field label="Employee ID">
              <Input value={sheet?.employeeCode || people.find((row) => row.employeeId === draft?.employeeId)?.employeeCode || ''} disabled />
            </Field>
            <Field label="Employee Name">
              <Input value={sheet?.employeeName || people.find((row) => row.employeeId === draft?.employeeId)?.employeeName || ''} disabled />
            </Field>
          </div>

          <Field label="Salary structure">
            <div className="flex items-center gap-2">
              <Select
                value={draft?.structureId || undefined}
                disabled={readOnly || !draft?.employeeId || busy}
                onValueChange={(structureId) => {
                  if (!draft) return;
                  const next = { ...draft, structureId, overrides: {} };
                  setDraft(next);
                  void preview(next);
                }}
              >
                <SelectTrigger className="flex-1"><SelectValue placeholder="Select structure" /></SelectTrigger>
                <SelectContent>
                  {activeStructures.map((item) => (
                    <SelectItem key={item.id} value={item.id}>{item.code} · {item.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="link" className="px-0" disabled={!draft?.structureId} onClick={() => draft?.structureId && onViewStructure(draft.structureId)}>
                View Structure Details
              </Button>
            </div>
          </Field>

          <Field label="Effective from">
            <Input
              type="date"
              value={draft?.effective ?? ''}
              disabled={readOnly || !draft?.employeeId}
              onChange={(event) => {
                if (!draft) return;
                const next = { ...draft, effective: event.target.value };
                setDraft(next);
                if (next.structureId) void preview(next);
              }}
            />
          </Field>

          <div className="flex gap-2 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-sm text-sky-900">
            <Info className="mt-0.5 size-4 shrink-0" />
            <p>Components shown below are based on the selected structure. Enter the actual amount for this employee. Gross salary is not auto-filled and can be different for each employee.</p>
          </div>

          <div className="flex items-end justify-between gap-3">
            <Field label="Gross salary">
              <Input
                type="number"
                min={0}
                step="0.01"
                value={showAmounts ? draft?.gross ?? '' : ''}
                disabled={readOnly || !showAmounts || !draft?.structureId || loading}
                placeholder="Enter gross salary"
                onChange={(event) => {
                  if (!draft) return;
                  const next = { ...draft, gross: event.target.value };
                  setDraft(next);
                  scheduleGrossPreview(next);
                }}
              />
            </Field>
            <Button
              type="button"
              variant="outline"
              disabled={readOnly || !draft?.structureId || previewing || resetConfirmOpen}
              // Avoid gross onBlur preview racing ahead of the Reset confirm dialog.
              onMouseDown={(event) => event.preventDefault()}
              onClick={openResetConfirm}
            >
              Reset
            </Button>
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {!error && sheet?.warning ? (
            <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              <Info className="mt-0.5 size-4 shrink-0" />
              <p>{sheet.warning}</p>
            </div>
          ) : null}

          <div className="overflow-hidden rounded-xl border">
            <div className="border-b px-3 py-2 text-sm font-medium">Salary Components</div>
            {busy ? (
              <div
                role="status"
                aria-live="polite"
                className="flex min-h-[220px] flex-col items-center justify-center gap-3 bg-muted/30 px-6 py-10 text-center"
              >
                <div className="flex size-14 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10">
                  <Loader2 className="size-7 animate-spin text-primary" aria-hidden />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-foreground">Processing…</p>
                  <p className="max-w-xs text-sm text-muted-foreground">
                    {pending
                      ? 'Saving this employee salary to the database.'
                      : loading
                        ? 'Loading salary mapping and components from the database.'
                        : 'Recalculating earnings and deductions for the selected structure.'}
                  </p>
                </div>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Component</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2 font-medium">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-3 py-6 text-center text-muted-foreground">
                        Select a structure and enter a gross salary.
                      </td>
                    </tr>
                  ) : (
                    lines.map((line) => (
                      <tr key={line.code} className="border-t">
                        <td className="px-3 py-2">
                          <div>{line.name}</div>
                          {line.isManualOverride ? <div className="text-xs text-amber-700">Adjusted</div> : null}
                        </td>
                        <td className="px-3 py-2">
                          <TypePill type={line.componentType} />
                        </td>
                        <td className="px-3 py-2">
                          <AmountField
                            line={line}
                            show={showAmounts && hasGross}
                            disabled={readOnly || !showAmounts || !hasGross || busy}
                            onCommit={(amount) => {
                              if (!draft) return;
                              const overrides = { ...draft.overrides };
                              if (amount == null) delete overrides[line.componentId];
                              else overrides[line.componentId] = amount;
                              const next = { ...draft, overrides };
                              setDraft(next);
                              void preview(next);
                            }}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>

          <div className="grid gap-2 rounded-xl bg-muted/40 p-3 text-sm">
            {busy ? (
              <p className="py-2 text-center text-sm text-muted-foreground">Totals will appear when processing finishes.</p>
            ) : (
              <>
                <Total label="Gross salary" hint="Total of earning components" value={money(hasGross ? sheet?.totalEarnings : null, showAmounts)} />
                <Total label="Total deductions" value={money(hasGross ? sheet?.totalDeductions : null, showAmounts)} />
                <Total label="Net payable salary" value={money(hasGross ? sheet?.netPay : null, showAmounts)} strong />
              </>
            )}
          </div>
          {hasGross && draft?.structureId && lines.length > 0 && sheet && !sheet.earningsMatchGross ? (
            <p className="text-sm text-destructive">
              Earnings are {money(sheet.totalEarnings, showAmounts)} and must equal the gross salary of {money(grossValue, showAmounts)}. Reset the adjusted amounts, or change them until the totals match.
            </p>
          ) : null}
        </div>

        <SheetFooter className="flex-row justify-end">
          <Button type="button" variant="outline" onClick={onClose}>{readOnly ? 'Close' : 'Cancel'}</Button>
          {!readOnly ? (
            <Button
              type="button"
              disabled={!canSave}
              onClick={() => {
                if (!draft) return;
                // Flush pending gross preview so Save uses the latest component split.
                clearGrossPreviewTimer();
                onSave(toPayload(draft));
              }}
            >
              {pending ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Saving…
                </span>
              ) : (
                'Save'
              )}
            </Button>
          ) : null}
        </SheetFooter>
        </div>
      </SheetContent>
    </Sheet>

    <ConfirmDialog
      open={resetConfirmOpen}
      onOpenChange={setResetConfirmOpen}
      title="Reset salary components?"
      description="Are you sure you want to reset the salary component amounts for this employee? Gross salary will stay the same; only the adjusted component amounts will be recalculated from the selected structure."
      confirmLabel="Reset"
      cancelLabel="Cancel"
      onConfirm={() => {
        confirmReset();
      }}
    />
    </>
  );
}

function toPayload(draft: Draft): SaveEmployeeSalary {
  const gross = Number(draft.gross);
  return {
    employeeId: draft.employeeId,
    salaryStructureId: draft.structureId,
    grossSalary: Number.isFinite(gross) ? gross : 0,
    effectiveDate: draft.effective,
    overrides: Object.entries(draft.overrides)
      .filter(([componentId]) => componentId)
      .map(([componentId, amount]) => ({ componentId, amount })),
  };
}

function overridesFrom(lines: EmployeeSalaryLine[]) {
  return Object.fromEntries(lines.filter((line) => line.isManualOverride && line.componentId).map((line) => [line.componentId, line.amount]));
}

function Identity({ code, name, department, designation }: { code: string; name: string; department?: string | null; designation?: string | null }) {
  const letters = name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '—';
  const meta = [department, designation].filter(Boolean).join(' · ');
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-11 place-items-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800">{letters}</div>
      <div>
        <p className="font-medium">{code}{name ? ` · ${name}` : ''}</p>
        {meta ? <p className="text-sm text-muted-foreground">{meta}</p> : null}
      </div>
    </div>
  );
}

function AmountField({
  line,
  show,
  disabled,
  onCommit,
}: {
  line: EmployeeSalaryLine;
  show: boolean;
  disabled: boolean;
  onCommit: (amount: number | null) => void;
}) {
  const [text, setText] = useState(show ? String(line.amount) : '');
  const focused = useRef(false);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;
  useEffect(() => {
    if (!focused.current) setText(show ? String(line.amount) : '');
  }, [line.amount, show]);
  useEffect(() => {
    if (!show || disabled) return;
    const amount = Number(text);
    if (!Number.isFinite(amount) || amount < 0 || amount === line.amount) return;
    const handle = window.setTimeout(() => commitRef.current(amount === line.calculatedAmount ? null : amount), 400);
    return () => window.clearTimeout(handle);
  }, [text, line.amount, line.calculatedAmount, show, disabled]);
  return (
    <Input
      type="number"
      min={0}
      step="0.01"
      value={text}
      disabled={disabled}
      onFocus={() => { focused.current = true; }}
      onBlur={() => {
        focused.current = false;
        if (!show) return;
        const trimmed = text.trim();
        if (!trimmed) {
          onCommit(null);
          return;
        }
        const amount = Number(trimmed);
        if (!Number.isFinite(amount) || amount < 0) {
          setText(String(line.amount));
          return;
        }
        if (amount === line.calculatedAmount) onCommit(null);
        else if (amount !== line.amount) onCommit(amount);
      }}
      onChange={(event) => setText(event.target.value)}
    />
  );
}

function TypePill({ type }: { type: string }) {
  const earning = type.toLowerCase() === 'earning' || type.toLowerCase() === 'reimbursement';
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${earning ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
      {earning ? 'Earning' : 'Deduction'}
    </span>
  );
}

function Total({ label, hint, value, strong }: { label: string; hint?: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className={strong ? 'font-semibold' : ''}>{label}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <p className={strong ? 'text-base font-semibold' : 'font-medium'}>{value}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <Label>{label}</Label>
      {children}
    </label>
  );
}
