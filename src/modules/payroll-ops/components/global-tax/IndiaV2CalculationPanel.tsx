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
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { globalTaxApi, globalTaxKeys, type IndiaTaxPreviewResult } from '@/services/hrms/globalTax';
import { notify } from '@/services/notification/toast.service';

/**
 * India V2 calculation / shadow workspace.
 * Separate from StatutoryRuleDrawer — does not write V1 TDS payloads or post payroll.
 */
export function IndiaV2CalculationPanel() {
  const queryClient = useQueryClient();
  const legal = useQuery({
    queryKey: ['global-tax', 'india', 'legal-period'],
    queryFn: () => globalTaxApi.indiaLegalPeriod('2026-04-01'),
  });
  const shadow = useQuery({
    queryKey: ['global-tax', 'india', 'shadow'],
    queryFn: () => globalTaxApi.indiaShadowList(),
  });

  const [versionId, setVersionId] = useState('');
  const [employeeId, setEmployeeId] = useState('101');
  const [regime, setRegime] = useState('New');
  const [basic, setBasic] = useState('100000');
  const [exempt, setExempt] = useState('0');
  const [ytdTaxable, setYtdTaxable] = useState('0');
  const [ytdWithheld, setYtdWithheld] = useState('0');
  const [prevIncome, setPrevIncome] = useState('0');
  const [prevTax, setPrevTax] = useState('0');
  const [v1Amount, setV1Amount] = useState('0');
  const [periodStart, setPeriodStart] = useState('2026-04-01');
  const [preview, setPreview] = useState<IndiaTaxPreviewResult | null>(null);

  const [statVersionId, setStatVersionId] = useState('');
  const [stdDeduction, setStdDeduction] = useState('75000');
  const [cessPercent, setCessPercent] = useState('4');
  const [rebateMaxIncome, setRebateMaxIncome] = useState('1200000');
  const [rebateMaxAmount, setRebateMaxAmount] = useState('60000');

  const saveStatutory = useMutation({
    mutationFn: () =>
      globalTaxApi.indiaUpsertStatutory(statVersionId, [
        {
          taxRegimeCode: 'New',
          legalFrameworkCode: 'Income-tax-Act-2025',
          withholdingSection: 's.392(1)',
          standardDeductionAmount: Number(stdDeduction) || 0,
          rebateMaxIncome: Number(rebateMaxIncome) || null,
          rebateMaxAmount: Number(rebateMaxAmount) || null,
          rebateSectionRef: 's.156 — requires CA review before activation',
          cessPercent: Number(cessPercent) || 0,
          surchargeJson: JSON.stringify([
            { fromInclusive: 0, toInclusive: 5000000, ratePercent: 0 },
            { fromInclusive: 5000001, toInclusive: 10000000, ratePercent: 10 },
          ]),
          marginalReliefJson: JSON.stringify({
            enabled: true,
            thresholdIncome: 1200000,
            capIncome: 1270588,
          }),
          isDefaultRegime: true,
          sourceUrl:
            'https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf',
          legalReference: 'Configured for UAT — RequiresCaReview=true',
          requiresCaReview: true,
        },
        {
          taxRegimeCode: 'Old',
          legalFrameworkCode: 'Income-tax-Act-2025',
          withholdingSection: 's.392(1)',
          standardDeductionAmount: 50000,
          rebateMaxIncome: 500000,
          rebateMaxAmount: 12500,
          rebateSectionRef: 's.156 old-regime — CA review required',
          cessPercent: Number(cessPercent) || 0,
          surchargeJson: '[]',
          marginalReliefJson: null,
          isDefaultRegime: false,
          sourceUrl:
            'https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf',
          legalReference: 'Old regime parameters — RequiresCaReview=true',
          requiresCaReview: true,
        },
      ]),
    onSuccess: async () => {
      notify.success('India statutory parameters saved on draft RuleSet (CA review required)');
      await queryClient.invalidateQueries({ queryKey: globalTaxKeys.all });
    },
    onError: (error) => notify.error(error, getErrorMessage(error) || 'Could not save parameters'),
  });

  const saveCategories = useMutation({
    mutationFn: () =>
      globalTaxApi.indiaUpsertCategories(statVersionId, [
        {
          categoryCode: 'SEC80C',
          name: 'Eligible investments',
          statutoryReference: 'Chapter VI-A (Old regime)',
          maxAmount: 150000,
          appliesToNewRegime: false,
          appliesToOldRegime: true,
        },
        {
          categoryCode: 'SEC80D',
          name: 'Medical insurance',
          statutoryReference: 'Chapter VI-A (Old regime)',
          maxAmount: 25000,
          appliesToNewRegime: false,
          appliesToOldRegime: true,
        },
      ]),
    onSuccess: () => notify.success('Deduction categories saved'),
    onError: (error) => notify.error(error, 'Could not save categories'),
  });

  const runPreview = useMutation({
    mutationFn: () =>
      globalTaxApi.indiaPreview({
        employeeId: Number(employeeId) || 0,
        ruleSetVersionPublicId: versionId,
        periodStart,
        periodEnd: periodEndFrom(periodStart),
        taxRegimeElection: regime,
        electionIsValid: true,
        components: [
          { componentCode: 'BASIC', amount: Number(basic) || 0, treatmentCode: 'Taxable' },
          { componentCode: 'HRA', amount: Number(exempt) || 0, treatmentCode: 'Exempt' },
        ],
        committedYtdTaxable: Number(ytdTaxable) || 0,
        committedYtdWithheld: Number(ytdWithheld) || 0,
        previousEmployerTaxable: Number(prevIncome) || 0,
        previousEmployerTaxDeducted: Number(prevTax) || 0,
        declarationItems: [],
        persistPreviewSnapshot: true,
      }),
    onSuccess: (data) => {
      setPreview(data);
      if (data.isBlocked) notify.error(data.validationErrors.join(' '), 'V2 preview blocked');
      else notify.success(`V2 period withholding ${data.periodWithholding}`);
    },
    onError: (error) => notify.error(error, getErrorMessage(error) || 'Preview failed'),
  });

  const runShadow = useMutation({
    mutationFn: () =>
      globalTaxApi.indiaShadowCompare({
        employeeId: Number(employeeId) || 0,
        ruleSetVersionPublicId: versionId,
        periodStart,
        periodEnd: periodEndFrom(periodStart),
        v1PeriodWithholding: Number(v1Amount) || 0,
        v1TraceOrNote: 'V1 amount supplied from existing production path / history (ComputeTds not modified).',
        v2Preview: {
          employeeId: Number(employeeId) || 0,
          ruleSetVersionPublicId: versionId,
          periodStart,
          periodEnd: periodEndFrom(periodStart),
          taxRegimeElection: regime,
          electionIsValid: true,
          components: [
            { componentCode: 'BASIC', amount: Number(basic) || 0, treatmentCode: 'Taxable' },
            { componentCode: 'HRA', amount: Number(exempt) || 0, treatmentCode: 'Exempt' },
          ],
          committedYtdTaxable: Number(ytdTaxable) || 0,
          committedYtdWithheld: Number(ytdWithheld) || 0,
          previousEmployerTaxable: Number(prevIncome) || 0,
          previousEmployerTaxDeducted: Number(prevTax) || 0,
          declarationItems: [],
          persistPreviewSnapshot: true,
        },
      }),
    onSuccess: async (data) => {
      notify.success(`Shadow ${data.validationStatus}: diff ${data.differenceAmount}`);
      await queryClient.invalidateQueries({ queryKey: ['global-tax', 'india', 'shadow'] });
      if (data.v2Detail) setPreview(data.v2Detail);
    },
    onError: (error) => notify.error(error, getErrorMessage(error) || 'Shadow compare failed'),
  });

  return (
    <div className="space-y-4">
      <PageNotice tone="warning">
        India V2 is <strong>shadow/preview only</strong>. Live payroll continues on India TDS V1 (
        <code>ComputeTds</code>). Do not treat configured rates as CA-certified until RuleSet approval
        and legal review. Statutory parameters should keep <code>RequiresCaReview=true</code> until signed off.
      </PageNotice>

      <section className="space-y-2 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Legal period (payment date)</h2>
        {legal.data ? (
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Tax year</dt>
              <dd className="font-medium">{legal.data.taxPeriodCode}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Framework</dt>
              <dd className="font-medium">{legal.data.legalFrameworkCode}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Withholding</dt>
              <dd className="font-medium">{legal.data.withholdingSection ?? '—'}</dd>
            </div>
            <div className="sm:col-span-2 text-muted-foreground">{legal.data.note}</div>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Loading legal period…</p>
        )}
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Configure India statutory parameters (draft RuleSet only)</h2>
        <p className="text-xs text-muted-foreground">
          Paste an approved/draft version public id. Values are stored as configuration — calculation methods do not hardcode rates.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="RuleSet version public id">
            <Input value={statVersionId} onChange={(event) => setStatVersionId(event.target.value)} />
          </Field>
          <Field label="Standard deduction (New)">
            <Input value={stdDeduction} onChange={(event) => setStdDeduction(event.target.value)} />
          </Field>
          <Field label="Cess %">
            <Input value={cessPercent} onChange={(event) => setCessPercent(event.target.value)} />
          </Field>
          <Field label="Rebate max income">
            <Input value={rebateMaxIncome} onChange={(event) => setRebateMaxIncome(event.target.value)} />
          </Field>
          <Field label="Rebate max amount">
            <Input value={rebateMaxAmount} onChange={(event) => setRebateMaxAmount(event.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={!statVersionId || saveStatutory.isPending} onClick={() => saveStatutory.mutate()}>
            Save New/Old parameters
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!statVersionId || saveCategories.isPending}
            onClick={() => saveCategories.mutate()}
          >
            Save 80C/80D categories (Old)
          </Button>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">India V2 calculation sandbox / shadow</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Approved/Active RuleSet version id">
            <Input value={versionId} onChange={(event) => setVersionId(event.target.value)} />
          </Field>
          <Field label="Employee id (internal)">
            <Input value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} />
          </Field>
          <Field label="Period start">
            <Input type="date" value={periodStart} onChange={(event) => setPeriodStart(event.target.value)} />
          </Field>
          <Field label="Regime election">
            <Select value={regime} onValueChange={setRegime}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="New">New (default for TY 2026–27 withholding)</SelectItem>
                <SelectItem value="Old">Old</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Taxable component (BASIC)">
            <Input value={basic} onChange={(event) => setBasic(event.target.value)} />
          </Field>
          <Field label="Exempt component (HRA)">
            <Input value={exempt} onChange={(event) => setExempt(event.target.value)} />
          </Field>
          <Field label="Committed YTD taxable">
            <Input value={ytdTaxable} onChange={(event) => setYtdTaxable(event.target.value)} />
          </Field>
          <Field label="Committed YTD withheld">
            <Input value={ytdWithheld} onChange={(event) => setYtdWithheld(event.target.value)} />
          </Field>
          <Field label="Previous employer taxable">
            <Input value={prevIncome} onChange={(event) => setPrevIncome(event.target.value)} />
          </Field>
          <Field label="Previous employer TDS">
            <Input value={prevTax} onChange={(event) => setPrevTax(event.target.value)} />
          </Field>
          <Field label="V1 period withholding (for shadow)">
            <Input value={v1Amount} onChange={(event) => setV1Amount(event.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={!versionId || runPreview.isPending} onClick={() => runPreview.mutate()}>
            Run V2 preview
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!versionId || runShadow.isPending}
            onClick={() => runShadow.mutate()}
          >
            Shadow compare V1 vs V2
          </Button>
        </div>
      </section>

      {preview ? (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-medium">Calculation trace</h2>
            {preview.isBlocked ? <Badge variant="destructive">Blocked</Badge> : <Badge>OK</Badge>}
            <Badge variant="secondary">{preview.taxRegimeCode}</Badge>
            <Badge variant="outline">{preview.legalFrameworkCode}</Badge>
          </div>
          <dl className="grid gap-2 text-sm sm:grid-cols-3">
            <Metric label="Period taxable" value={preview.periodTaxableEarnings} />
            <Metric label="Annual taxable" value={preview.estimatedAnnualTaxableIncome} />
            <Metric label="Tax on slabs" value={preview.taxOnSlabs} />
            <Metric label="Rebate" value={preview.rebateApplied} />
            <Metric label="Marginal relief" value={preview.marginalReliefApplied} />
            <Metric label="Surcharge" value={preview.surchargeApplied} />
            <Metric label="Cess" value={preview.cessApplied} />
            <Metric label="Annual liability" value={preview.annualLiability} />
            <Metric label="Period withholding" value={preview.periodWithholding} />
          </dl>
          {preview.validationErrors.length ? (
            <PageNotice tone="danger">
              <ul className="list-disc pl-4">
                {preview.validationErrors.map((row) => (
                  <li key={row}>{row}</li>
                ))}
              </ul>
            </PageNotice>
          ) : null}
          {preview.warnings.length ? (
            <PageNotice tone="warning">
              <ul className="list-disc pl-4">
                {preview.warnings.map((row) => (
                  <li key={row}>{row}</li>
                ))}
              </ul>
            </PageNotice>
          ) : null}
          <Textarea readOnly rows={12} value={preview.trace.join('\n')} className="font-mono text-xs" />
        </section>
      ) : null}

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Shadow comparison history</h2>
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Employee</th>
                <th className="px-3 py-2">Period</th>
                <th className="px-3 py-2">V1</th>
                <th className="px-3 py-2">V2</th>
                <th className="px-3 py-2">Diff</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {(shadow.data ?? []).map((row) => (
                <tr key={row.publicId ?? `${row.employeeId}-${row.periodStart}`} className="border-t">
                  <td className="px-3 py-2">{row.employeeId}</td>
                  <td className="px-3 py-2">{row.periodStart}</td>
                  <td className="px-3 py-2">{row.v1PeriodWithholding}</td>
                  <td className="px-3 py-2">{row.v2PeriodWithholding}</td>
                  <td className="px-3 py-2">{row.differenceAmount}</td>
                  <td className="px-3 py-2">{row.validationStatus}</td>
                </tr>
              ))}
              {(shadow.data ?? []).length === 0 ? (
                <tr>
                  <td className="px-3 py-4 text-muted-foreground" colSpan={6}>
                    No shadow comparisons yet. Apply Alter_20261120 and run a compare above.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</dd>
    </div>
  );
}

function periodEndFrom(start: string): string {
  const date = new Date(`${start}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return start;
  date.setUTCMonth(date.getUTCMonth() + 1);
  date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}
