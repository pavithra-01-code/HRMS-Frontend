import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { PageNotice } from '@/components/feedback/PageNotice';
import { Badge } from '@/components/ui/badge';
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
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalTaxApi,
  type UsFitCalculationResult,
  type UsFitTableConfig,
  type UsFormW4Dto,
} from '@/services/hrms/globalTax';
import { notify } from '@/services/notification/toast.service';

/**
 * USA Federal FIT + Form W-4 UAT workspace (Stage 3).
 * Preview/sandbox only — does not post payroll, FICA, FUTA, or mutate live YTD.
 */
export function UsFederalFitPanel() {
  const queryClient = useQueryClient();
  const source = useQuery({
    queryKey: ['global-tax', 'us', 'source'],
    queryFn: () => globalTaxApi.usSource(),
  });
  const tables = useQuery({
    queryKey: ['global-tax', 'us', 'tables'],
    queryFn: () => globalTaxApi.usTables(2026),
  });

  const [employeeId, setEmployeeId] = useState('201');
  const [payFrequency, setPayFrequency] = useState('Biweekly');
  const [fitWages, setFitWages] = useState('2000');
  const [filingStatus, setFilingStatus] = useState('SingleOrMfs');
  const [step2, setStep2] = useState(false);
  const [step3, setStep3] = useState('0');
  const [step4a, setStep4a] = useState('0');
  const [step4b, setStep4b] = useState('0');
  const [step4c, setStep4c] = useState('0');
  const [claimExempt, setClaimExempt] = useState(false);
  const [nra, setNra] = useState(false);
  const [ssnLast4, setSsnLast4] = useState('');
  const [w4PublicId, setW4PublicId] = useState('');
  const [tableSetId, setTableSetId] = useState('');
  const [preview, setPreview] = useState<UsFitCalculationResult | null>(null);
  const [w4List, setW4List] = useState<UsFormW4Dto[]>([]);
  const [useDefaultNoForm, setUseDefaultNoForm] = useState(false);

  const seed = useMutation({
    mutationFn: () => globalTaxApi.usSeed2026(),
    onSuccess: async (row) => {
      notify.success('Seeded Pub 15-T 2026 Draft table set');
      setTableSetId(row.publicId);
      await queryClient.invalidateQueries({ queryKey: ['global-tax', 'us', 'tables'] });
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const approveUat = useMutation({
    mutationFn: (id: string) => globalTaxApi.usApproveTableUat(id),
    onSuccess: async () => {
      notify.success('Marked ApprovedForUat (still RequiresIrsReview)');
      await queryClient.invalidateQueries({ queryKey: ['global-tax', 'us', 'tables'] });
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const saveW4 = useMutation({
    mutationFn: () =>
      globalTaxApi.usUpsertW4({
        employeeId: Number(employeeId) || 0,
        taxYear: 2026,
        formVersion: '2026',
        filingStatus,
        multipleJobsStep2: step2,
        step3CreditsAnnual: Number(step3) || 0,
        step4aOtherIncomeAnnual: Number(step4a) || 0,
        step4bDeductionsAnnual: Number(step4b) || 0,
        step4cExtraWithholdingPerPeriod: Number(step4c) || 0,
        claimExemption: claimExempt,
        exemptionTaxYear: claimExempt ? 2026 : null,
        isNonresidentAlien: nra,
        ssnLast4: ssnLast4.trim() || null,
        effectiveFrom: '2026-01-01',
      }),
    onSuccess: (row) => {
      notify.success('W-4 draft saved');
      setW4PublicId(row.publicId);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const submitW4 = useMutation({
    mutationFn: () =>
      globalTaxApi.usSubmitW4(w4PublicId, {
        employeeCertified: true,
        perjuryDeclarationAccepted: true,
        signatureEvidenceRef: 'uat-electronic-attestation',
      }),
    onSuccess: (row) => {
      notify.success('W-4 submitted / accepted (immutable snapshot)');
      setW4PublicId(row.publicId);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const loadW4 = useMutation({
    mutationFn: () => globalTaxApi.usListW4(Number(employeeId) || 0, 2026),
    onSuccess: (rows) => setW4List(rows),
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const runPreview = useMutation({
    mutationFn: () =>
      globalTaxApi.usPreview({
        employeeId: Number(employeeId) || 0,
        tableSetPublicId: tableSetId || null,
        w4PublicId: useDefaultNoForm ? null : w4PublicId || null,
        useDefaultNoFormW4: useDefaultNoForm,
        periodStart: '2026-03-01',
        periodEnd: '2026-03-15',
        payFrequency,
        components: [
          {
            componentCode: 'REG',
            amount: Number(fitWages) || 0,
            treatmentCode: 'FitTaxable',
          },
        ],
        persistPreviewSnapshot: true,
        allowOfficialFixtureFallback: true,
      }),
    onSuccess: (result) => {
      setPreview(result);
      if (result.isBlocked) notify.error(null, result.validationErrors?.join(' ') || 'Blocked');
      else notify.success(`FIT withhold ${result.periodWithholding}`);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <PageNotice tone="warning">
        US Federal FIT only (Pub 15-T Worksheet 1A + Form W-4 2026). FICA, FUTA, state/local are{' '}
        <strong>not</strong> implemented. Adapter inactive; sandbox does not post payroll or mutate YTD.
        Electronic W-4 process requires US payroll/legal review before production.
      </PageNotice>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-medium">IRS source & program</h2>
          <Badge variant="secondary">US_FIT_FEDERAL</Badge>
          <Badge variant="outline">Adapter inactive</Badge>
        </div>
        {source.data ? (
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Publication</dt>
              <dd>
                {source.data.publicationCode} {source.data.publicationVersion}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Source</dt>
              <dd className="break-all text-xs">{source.data.sourceUrl}</dd>
            </div>
            <div className="sm:col-span-2 text-xs text-muted-foreground">{source.data.scopeNote}</div>
          </dl>
        ) : null}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">2026 IRS tables</h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => seed.mutate()} disabled={seed.isPending}>
            Seed Pub 15-T 2026 Draft
          </Button>
          {tableSetId ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => approveUat.mutate(tableSetId)}
              disabled={approveUat.isPending}
            >
              Mark ApprovedForUat
            </Button>
          ) : null}
        </div>
        <TableList rows={tables.data ?? []} onSelect={setTableSetId} selected={tableSetId} />
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Employee Form W-4 (2026)</h2>
        <p className="text-xs text-muted-foreground">
          Enter last-4 only — never full SSN. Credits/deductions are employee-submitted, not inferred from HR
          dependents.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Employee Id">
            <Input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} />
          </Field>
          <Field label="Filing status">
            <Select value={filingStatus} onValueChange={setFilingStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SingleOrMfs">Single or MFS</SelectItem>
                <SelectItem value="MarriedFilingJointly">MFJ / QSS</SelectItem>
                <SelectItem value="HeadOfHousehold">Head of household</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="SSN last 4 (optional)">
            <Input
              value={ssnLast4}
              maxLength={4}
              inputMode="numeric"
              autoComplete="off"
              onChange={(e) => setSsnLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          </Field>
          <Field label="Step 3 credits (annual)">
            <Input value={step3} onChange={(e) => setStep3(e.target.value)} />
          </Field>
          <Field label="Step 4(a) other income">
            <Input value={step4a} onChange={(e) => setStep4a(e.target.value)} />
          </Field>
          <Field label="Step 4(b) deductions">
            <Input value={step4b} onChange={(e) => setStep4b(e.target.value)} />
          </Field>
          <Field label="Step 4(c) extra / period">
            <Input value={step4c} onChange={(e) => setStep4c(e.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={step2} onChange={(e) => setStep2(e.target.checked)} />
            Step 2(c) multiple jobs
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={claimExempt} onChange={(e) => setClaimExempt(e.target.checked)} />
            2026 exemption (does not carry to 2027)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={nra} onChange={(e) => setNra(e.target.checked)} />
            Nonresident alien (Pub 15-T adj.)
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => saveW4.mutate()} disabled={saveW4.isPending}>
            Save W-4 draft
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => submitW4.mutate()}
            disabled={!w4PublicId || submitW4.isPending}
          >
            Certify &amp; submit
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => loadW4.mutate()}>
            Load history
          </Button>
        </div>
        {w4PublicId ? (
          <p className="text-xs text-muted-foreground">
            Active draft/form: <code>{w4PublicId}</code>
          </p>
        ) : null}
        {w4List.length > 0 ? (
          <ul className="space-y-1 text-xs">
            {w4List.map((w) => (
              <li key={w.publicId}>
                <button type="button" className="underline" onClick={() => setW4PublicId(w.publicId)}>
                  {w.status} · {w.filingStatus} · {w.effectiveFrom}
                  {w.ssnLast4Masked ? ` · ${w.ssnLast4Masked}` : ''}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Validation sandbox</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Pay frequency">
            <Select value={payFrequency} onValueChange={setPayFrequency}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Weekly', 'Biweekly', 'Semimonthly', 'Monthly', 'Quarterly', 'Semiannual', 'Annual', 'Daily'].map(
                  (f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </Field>
          <Field label="FIT taxable wages (period)">
            <Input value={fitWages} onChange={(e) => setFitWages(e.target.value)} />
          </Field>
          <Field label="Table set PublicId (optional)">
            <Input value={tableSetId} onChange={(e) => setTableSetId(e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={useDefaultNoForm}
            onChange={(e) => setUseDefaultNoForm(e.target.checked)}
          />
          Simulate no Form W-4 (IRS default Single/MFS)
        </label>
        <Button type="button" onClick={() => runPreview.mutate()} disabled={runPreview.isPending}>
          Run FIT preview
        </Button>
        {preview ? <PreviewResult result={preview} /> : null}
      </section>
    </div>
  );
}

function TableList({
  rows,
  selected,
  onSelect,
}: {
  rows: UsFitTableConfig[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No table sets yet — seed Draft first.</p>;
  return (
    <ul className="space-y-2 text-sm">
      {rows.map((r) => (
        <li key={r.publicId} className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={selected === r.publicId ? 'font-medium underline' : 'underline'}
            onClick={() => onSelect(r.publicId)}
          >
            TY {r.taxYear} · {r.publicationVersion} · {r.approvalStatus}
          </button>
          {r.requiresIrsReview ? <Badge variant="outline">RequiresIrsReview</Badge> : null}
          <span className="text-xs text-muted-foreground">{r.scheduleCount} schedules</span>
        </li>
      ))}
    </ul>
  );
}

function PreviewResult({ result }: { result: UsFitCalculationResult }) {
  return (
    <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-sm">
      <div className="flex flex-wrap gap-2">
        <Badge>{result.methodCode}</Badge>
        {result.isBlocked ? <Badge variant="destructive">Blocked</Badge> : null}
        {result.isExempt ? <Badge variant="secondary">Exempt</Badge> : null}
      </div>
      <p>
        Period FIT withhold: <strong>{result.periodWithholding}</strong> · Annualized {result.annualizedWages} ·
        Adjusted {result.adjustedAnnualWage}
      </p>
      {result.warnings?.length ? (
        <ul className="text-xs text-amber-700 dark:text-amber-400">
          {result.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}
      {result.validationErrors?.length ? (
        <ul className="text-xs text-destructive">
          {result.validationErrors.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}
      <details>
        <summary className="cursor-pointer text-xs">Calculation trace</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs">
          {result.trace?.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </details>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
