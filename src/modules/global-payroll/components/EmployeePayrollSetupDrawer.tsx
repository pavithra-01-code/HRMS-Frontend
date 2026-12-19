import { History } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollPayrollReadiness } from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollEmployeePayrollSetup,
  useValidateEmployeePayrollSetup,
} from '../hooks/useGlobalPayroll';
import { formatShortDate, templateStatusTone } from '../utils/status';
import { ReviseSalaryDialog } from './ReviseSalaryDialog';

function readinessTone(status?: string) {
  const s = (status || '').toLowerCase();
  if (s === 'ready') return 'success' as const;
  if (s === 'blocked') return 'danger' as const;
  if (s === 'incomplete') return 'warning' as const;
  return 'neutral' as const;
}

export function EmployeePayrollSetupDrawer({
  id,
  open,
  onOpenChange,
  onEdit,
}: {
  id: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (id: string) => void;
}) {
  const detail = useGlobalPayrollEmployeePayrollSetup(open ? id : null);
  const validate = useValidateEmployeePayrollSetup();
  const [readiness, setReadiness] = useState<GlobalPayrollPayrollReadiness | null>(null);
  const [reviseOpen, setReviseOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const row = detail.data;
  const currentReadiness = readiness ?? row?.readiness;

  async function onValidate() {
    if (!id) return;
    setError(null);
    try {
      setReadiness(await validate.mutateAsync(id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{row?.employeeName ?? 'Employee payroll setup'}</SheetTitle>
          <SheetDescription>
            {row ? `${row.employeeCode} · ${row.legalEntityName}` : 'Loading…'}
          </SheetDescription>
        </SheetHeader>

        {row && (
          <div className="space-y-4 px-6 py-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={row.status} tone={templateStatusTone(row.status)} />
              <StatusBadge
                label={currentReadiness?.status ?? row.readinessStatus}
                tone={readinessTone(currentReadiness?.status ?? row.readinessStatus)}
              />
              <span className="text-xs text-muted-foreground">
                {row.countryCode} · {row.currencyCode} · {row.payFrequency}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Organization</dt>
                <dd>{row.organizationName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Legal entity</dt>
                <dd>{row.legalEntityName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Configuration profile</dt>
                <dd>
                  {row.configurationProfileVersionLabel || '—'}
                  {row.configurationProfileId ? (
                    <span className="block text-[11px] text-muted-foreground">
                      {row.configurationProfileId.slice(0, 8)}…
                    </span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Salary structure</dt>
                <dd>
                  {row.salaryStructureCode || '—'}
                  {row.salaryStructureName ? ` · ${row.salaryStructureName}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Base salary</dt>
                <dd>
                  {row.baseSalary.toLocaleString()} {row.currencyCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Payment</dt>
                <dd>
                  {row.paymentDetails?.paymentMethod || '—'}
                  {row.paymentDetails?.accountReferenceMasked
                    ? ` · ${row.paymentDetails.accountReferenceMasked}`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Effective</dt>
                <dd>
                  {formatShortDate(row.effectiveFrom)} → {formatShortDate(row.effectiveTo) || 'open'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Employment</dt>
                <dd>{row.employmentType}</dd>
                <dt className="text-muted-foreground">Employee category</dt>
                <dd>
                  {row.employeeCategory || '—'}
                  {row.categoryStructureOverrideReason ? (
                    <div className="text-[10px] text-amber-700">
                      Override: {row.categoryStructureOverrideReason}
                    </div>
                  ) : null}
                </dd>
              </div>
            </dl>

            {row.resolvedProfile ? (
              <div className="rounded-md border bg-muted/30 p-3 text-xs">
                <p className="font-medium">Resolved profile bindings</p>
                <p className="mt-1 text-muted-foreground">
                  {row.resolvedProfile.countryPackName} / {row.resolvedProfile.configurationTemplateName}{' '}
                  · Policy {row.resolvedProfile.payrollPolicyCode || '—'}
                </p>
              </div>
            ) : null}

            {currentReadiness ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Payroll readiness
                </p>
                {currentReadiness.blockers.length > 0 ? (
                  <ul className="space-y-1 text-sm text-destructive">
                    {currentReadiness.blockers.map((b) => (
                      <li key={b}>• {b}</li>
                    ))}
                  </ul>
                ) : null}
                {currentReadiness.warnings.length > 0 ? (
                  <ul className="space-y-1 text-sm text-amber-700">
                    {currentReadiness.warnings.map((w) => (
                      <li key={w}>• {w}</li>
                    ))}
                  </ul>
                ) : null}
                {currentReadiness.status === 'Ready' ? (
                  <p className="text-sm text-emerald-700">Employee is payroll ready.</p>
                ) : null}
              </div>
            ) : null}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Component overrides
              </p>
              {(row.componentOverrides ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No overrides.</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {row.componentOverrides.map((o) => (
                    <li key={o.id} className="rounded border px-2 py-1.5">
                      <span className="font-medium">{o.componentCode}</span>
                      <span className="text-muted-foreground">
                        {' '}
                        · {o.overrideType}
                        {o.overrideValue != null ? ` = ${o.overrideValue}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {row.fieldValuesJson?.includes('payment.split.enabled') ? (
              <div className="rounded-md border border-primary/40 bg-primary/10 p-3 text-xs text-foreground">
                <p className="font-semibold text-foreground">Expatriate Split-Payroll (Model 8)</p>
                <p className="mt-1 text-muted-foreground">
                  Dual-Currency Disbursal configured: primary currency {row.currencyCode} with secondary foreign account allocation.
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => void onValidate()}>
                Validate readiness
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-primary/40 text-primary hover:bg-primary/10"
                onClick={() => setReviseOpen(true)}
              >
                <History className="mr-1.5 h-3.5 w-3.5" />
                Revise salary
              </Button>
              {onEdit && id ? (
                <Button type="button" size="sm" onClick={() => onEdit(id)}>
                  Edit
                </Button>
              ) : null}
            </div>

            <ReviseSalaryDialog
              open={reviseOpen}
              onOpenChange={setReviseOpen}
              profile={row}
              onRevised={() => {
                void detail.refetch();
              }}
            />

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Activity
              </p>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {(row.activities ?? []).slice(0, 8).map((a) => (
                  <li key={a.id}>
                    {a.action}: {a.summary}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {detail.isError && (
          <p className="px-6 py-4 text-sm text-destructive">{getErrorMessage(detail.error)}</p>
        )}
      </SheetContent>
    </Sheet>
  );
}
