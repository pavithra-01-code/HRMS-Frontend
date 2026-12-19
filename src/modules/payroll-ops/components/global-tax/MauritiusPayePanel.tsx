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
  type MauritiusEdfDto,
  type MauritiusPayeResult,
  type MauritiusRuleConfig,
} from '@/services/hrms/globalTax';
import { notify } from '@/services/notification/toast.service';

/**
 * Mauritius PAYE + EDF UAT workspace (Stage 4).
 * Preview/sandbox only — does not post payroll, CSG, NSF, or mutate live YTD.
 */
export function MauritiusPayePanel() {
  const queryClient = useQueryClient();
  const source = useQuery({
    queryKey: ['global-tax', 'mu', 'source'],
    queryFn: () => globalTaxApi.muSource(),
  });
  const rules = useQuery({
    queryKey: ['global-tax', 'mu', 'rules'],
    queryFn: () => globalTaxApi.muRules('IY2026-27'),
  });

  const [employeeId, setEmployeeId] = useState('301');
  const [salary, setSalary] = useState('50000');
  const [deps, setDeps] = useState('1');
  const [edfId, setEdfId] = useState('');
  const [ruleId, setRuleId] = useState('');
  const [resident, setResident] = useState(true);
  const [preview, setPreview] = useState<MauritiusPayeResult | null>(null);
  const [edfList, setEdfList] = useState<MauritiusEdfDto[]>([]);
  const [returnCsv, setReturnCsv] = useState('');

  const seed = useMutation({
    mutationFn: () => globalTaxApi.muSeed202627(),
    onSuccess: async (row) => {
      notify.success('Seeded MRA IY2026-27 Draft RuleConfig');
      setRuleId(row.publicId);
      await queryClient.invalidateQueries({ queryKey: ['global-tax', 'mu', 'rules'] });
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const saveEdf = useMutation({
    mutationFn: () =>
      globalTaxApi.muUpsertEdf({
        employeeId: Number(employeeId) || 0,
        incomeYearCode: 'IY2026-27',
        isResident: true,
        isDesignatedEdfEmployer: true,
        dependentCount: Number(deps) || 0,
        effectiveFrom: '2026-07-01',
        nidLast4: '1234',
      }),
    onSuccess: (row) => {
      notify.success('EDF draft saved');
      setEdfId(row.publicId);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const submitEdf = useMutation({
    mutationFn: () => globalTaxApi.muSubmitEdf(edfId, true),
    onSuccess: (row) => {
      notify.success('EDF accepted (immutable snapshot)');
      setEdfId(row.publicId);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const loadEdf = useMutation({
    mutationFn: () => globalTaxApi.muListEdf(Number(employeeId) || 0, 'IY2026-27'),
    onSuccess: (rows) => setEdfList(rows),
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const runPreview = useMutation({
    mutationFn: () =>
      globalTaxApi.muPreview({
        employeeId: Number(employeeId) || 0,
        ruleConfigPublicId: ruleId || null,
        edfPublicId: edfId || null,
        periodStart: '2026-07-01',
        periodEnd: '2026-07-31',
        isResident: resident,
        components: [{ componentCode: 'REG', amount: Number(salary) || 0, treatmentCode: 'TaxableEmolument' }],
        priorCumulativeEmoluments: 0,
        priorCommittedPaye: 0,
        persistPreviewSnapshot: true,
        allowOfficialFixtureFallback: true,
      }),
    onSuccess: (result) => {
      setPreview(result);
      if (result.isBlocked) notify.error(null, result.validationErrors?.join(' ') || 'Blocked');
      else notify.success(`PAYE ${result.periodPaye} · Fair Share ${result.periodFairShareWithholding}`);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const returnPreview = useMutation({
    mutationFn: () =>
      globalTaxApi.muReturnPreview({
        returnYear: 2026,
        returnMonth: 7,
        employees: [
          {
            fullName: 'Sample Employee',
            nidOrNcidLast4: '1234',
            isCitizen: true,
            emolumentsExcludingTravellingAndBonus: Number(salary) || 0,
            payeWithheld: preview?.periodPaye ?? 0,
          },
        ],
      }),
    onSuccess: (row) => {
      setReturnCsv(row.csvPreview);
      notify.success('Return preview generated (not submitted)');
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <PageNotice tone="warning">
        Mauritius PAYE only (MRA cumulative July–June, EDF 1/13, Fair Share separate). CSG/NSF/HRDC are{' '}
        <strong>not</strong> implemented. Adapter inactive; sandbox does not post payroll.
      </PageNotice>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-medium">MRA source &amp; income year</h2>
          <Badge variant="secondary">MU_PAYE</Badge>
          <Badge variant="outline">Adapter inactive</Badge>
        </div>
        {source.data ? (
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Income year</dt>
              <dd>{source.data.incomeYearCode}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">PAYE source</dt>
              <dd className="break-all text-xs">{source.data.payeSourceUrl}</dd>
            </div>
            <div className="sm:col-span-2 text-xs text-muted-foreground">{source.data.retrievedNote}</div>
          </dl>
        ) : null}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">IY 2026/27 RuleConfig</h2>
        <Button type="button" size="sm" onClick={() => seed.mutate()} disabled={seed.isPending}>
          Seed official Draft
        </Button>
        <RuleList rows={rules.data ?? []} selected={ruleId} onSelect={setRuleId} />
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Employee Declaration Form (EDF)</h2>
        <p className="text-xs text-muted-foreground">
          NID/NCID last-4 only. Blank EDF claims are invalid per MRA. One employer designation only.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Employee Id">
            <Input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} />
          </Field>
          <Field label="Dependents">
            <Select value={deps} onValueChange={setDeps}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['0', '1', '2', '3', '4'].map((d) => (
                  <SelectItem key={d} value={d}>
                    {d === '4' ? '4+' : d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Period salary (sandbox)">
            <Input value={salary} onChange={(e) => setSalary(e.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => saveEdf.mutate()} disabled={saveEdf.isPending}>
            Save EDF draft
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!edfId || submitEdf.isPending}
            onClick={() => submitEdf.mutate()}
          >
            Certify &amp; submit
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => loadEdf.mutate()}>
            Load history
          </Button>
        </div>
        {edfList.length > 0 ? (
          <ul className="space-y-1 text-xs">
            {edfList.map((e) => (
              <li key={e.publicId}>
                <button type="button" className="underline" onClick={() => setEdfId(e.publicId)}>
                  {e.status} · deps {e.dependentCount} · reliefs {e.totalReliefsClaimed}
                  {e.nidMasked ? ` · ${e.nidMasked}` : ''}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">PAYE calculation sandbox</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={resident} onChange={(e) => setResident(e.target.checked)} />
          Tax resident in Mauritius
        </label>
        <Button type="button" onClick={() => runPreview.mutate()} disabled={runPreview.isPending}>
          Run PAYE preview
        </Button>
        {preview ? <PreviewResult result={preview} /> : null}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">MRA monthly return preview</h2>
        <Button type="button" size="sm" variant="outline" onClick={() => returnPreview.mutate()}>
          Generate CSV preview
        </Button>
        {returnCsv ? (
          <pre className="overflow-auto rounded-lg border bg-muted/30 p-3 text-xs">{returnCsv}</pre>
        ) : null}
      </section>
    </div>
  );
}

function RuleList({
  rows,
  selected,
  onSelect,
}: {
  rows: MauritiusRuleConfig[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No RuleConfig yet — seed Draft first.</p>;
  return (
    <ul className="space-y-2 text-sm">
      {rows.map((r) => (
        <li key={r.publicId} className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={selected === r.publicId ? 'font-medium underline' : 'underline'}
            onClick={() => onSelect(r.publicId)}
          >
            {r.incomeYearCode} · {r.approvalStatus}
          </button>
          {r.requiresMraReview ? <Badge variant="outline">RequiresMraReview</Badge> : null}
        </li>
      ))}
    </ul>
  );
}

function PreviewResult({ result }: { result: MauritiusPayeResult }) {
  return (
    <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-sm">
      <div className="flex flex-wrap gap-2">
        <Badge>{result.methodCode}</Badge>
        {result.isBlocked ? <Badge variant="destructive">Blocked</Badge> : null}
        {result.isExemptPeriod ? <Badge variant="secondary">Exempt period</Badge> : null}
      </div>
      <p>
        Period PAYE: <strong>{result.periodPaye}</strong> · Fair Share withhold{' '}
        <strong>{result.periodFairShareWithholding}</strong>
      </p>
      <p className="text-xs text-muted-foreground">
        Cum emoluments {result.cumulativeEmoluments} · reliefs {result.cumulativeReliefs} · chargeable{' '}
        {result.cumulativeChargeableIncome} · cum tax {result.cumulativeTaxLiability}
      </p>
      {result.warnings?.length ? (
        <ul className="text-xs text-amber-700 dark:text-amber-400">
          {result.warnings.map((w) => (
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
