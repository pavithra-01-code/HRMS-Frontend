import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { Feature } from '@/components/common/Feature';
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
import { globalTaxApi, type UaeStatutoryResult } from '@/services/hrms/globalTax';
import { notify } from '@/services/notification/toast.service';

/**
 * UAE statutory compliance UAT workspace (Stage 5).
 * Gated by uaeStatutoryCompliance (default false). Does not post payroll.
 */
export function UaeStatutoryPanel() {
  return (
    <Feature
      flag="uaeStatutoryCompliance"
      fallback={
        <PageNotice tone="info">
          UAE statutory compliance UI is gated by <code>uaeStatutoryCompliance=false</code>. Enable only for
          authorized UAT companies. Adapters remain inactive; no live payroll posting.
        </PageNotice>
      }
    >
      <UaeStatutoryWorkspace />
    </Feature>
  );
}

function UaeStatutoryWorkspace() {
  const queryClient = useQueryClient();
  const source = useQuery({
    queryKey: ['global-tax', 'uae', 'source'],
    queryFn: () => globalTaxApi.uaeSource(),
  });
  const rules = useQuery({
    queryKey: ['global-tax', 'uae', 'rules'],
    queryFn: () => globalTaxApi.uaeRules(),
  });

  const [employeeId, setEmployeeId] = useState('401');
  const [program, setProgram] = useState('AE_GPSSA_PENSION');
  const [contribSalary, setContribSalary] = useState('15000');
  const [basic, setBasic] = useState('5000');
  const [profileId, setProfileId] = useState('');
  const [cohort, setCohort] = useState('Law57');
  const [nationality, setNationality] = useState('AE');
  const [preview, setPreview] = useState<UaeStatutoryResult | null>(null);

  const seed = useMutation({
    mutationFn: () => globalTaxApi.uaeSeedRules(),
    onSuccess: async () => {
      notify.success('Seeded UAE Draft RuleConfigs');
      await queryClient.invalidateQueries({ queryKey: ['global-tax', 'uae', 'rules'] });
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const saveProfile = useMutation({
    mutationFn: () =>
      globalTaxApi.uaeUpsertProfile({
        employeeId: Number(employeeId) || 0,
        emirateCode: 'AE-DXB',
        jurisdictionCode: 'AE-DXB',
        nationalityCode: nationality,
        employerSector: 'Private',
        authorityCode: nationality === 'AE' ? 'GPSSA' : 'HOME_GCC',
        pensionCohort: cohort,
        firstInsuredDate: cohort === 'Legacy1999' ? '2020-01-01' : '2024-01-01',
        pensionRegistrationRef: 'UAT-REG',
        registrationLast4: '5678',
        gccHomeCountryCode: ['SA', 'BH', 'KW', 'OM', 'QA'].includes(nationality) ? nationality : null,
        gccRegistrationRef: ['SA', 'BH', 'KW', 'OM', 'QA'].includes(nationality) ? 'GCC-UAT' : null,
        endOfServiceRegime:
          cohort === 'SavingsScheme'
            ? 'AlternativeSavings'
            : cohort === 'ExpatEosg'
              ? 'TraditionalGratuity'
              : 'PensionCovered',
        isEmployerEnrolledInSavings: cohort === 'SavingsScheme',
        isEmployeeInSavingsScheme: cohort === 'SavingsScheme',
        employmentPattern: 'FullTime',
        workingHoursFraction: 1,
        effectiveFrom: '2024-01-01',
      }),
    onSuccess: (row) => {
      notify.success('Profile draft saved');
      setProfileId(row.publicId);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const approveProfile = useMutation({
    mutationFn: () => globalTaxApi.uaeApproveProfile(profileId),
    onSuccess: () => notify.success('Profile approved'),
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  const runPreview = useMutation({
    mutationFn: () =>
      globalTaxApi.uaePreview({
        employeeId: Number(employeeId) || 0,
        programCode: program,
        profilePublicId: profileId || null,
        periodStart: '2026-01-01',
        periodEnd: '2026-01-31',
        contributionSalary: Number(contribSalary) || 0,
        lastBasicMonthlyWage: Number(basic) || 0,
        totalSalaryForVoluntaryCap: Number(basic) || 0,
        serviceStart: '2020-01-01',
        serviceEnd: '2026-01-31',
        unpaidAbsenceDays: 0,
        previousGratuitySettlement: 0,
        voluntaryEmployeePercent: 0,
        persistPreviewSnapshot: true,
      }),
    onSuccess: (result) => {
      setPreview(result);
      if (result.isBlocked) notify.error(null, result.validationErrors?.join(' ') || 'Blocked');
      else notify.success(`${result.programCode}: EE ${result.employeeAmount} / ER ${result.employerGrossAmount}`);
    },
    onError: (e) => notify.error(e, getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <PageNotice tone="warning">
        UAE statutory programs only. No personal income tax slabs. GPSSA / legacy / GCC / EOSG / savings are
        separate. DIFC, ADGM, Abu Dhabi PF and Sharjah SSF remain inactive. Adapters inactive — sandbox does not
        post payroll.
      </PageNotice>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-medium">Official sources</h2>
          <Badge variant="outline">Adapters inactive</Badge>
        </div>
        {source.data ? (
          <p className="text-xs text-muted-foreground">{source.data.retrievedNote}</p>
        ) : null}
        <Button type="button" size="sm" onClick={() => seed.mutate()} disabled={seed.isPending}>
          Seed Draft RuleConfigs
        </Button>
        <ul className="space-y-1 text-xs">
          {(rules.data ?? []).map((r) => (
            <li key={r.publicId}>
              {r.configCode} · {r.approvalStatus}
              {r.requiresLegalReview ? ' · RequiresLegalReview' : ''}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Employee statutory profile</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Employee Id">
            <Input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} />
          </Field>
          <Field label="Nationality">
            <Select value={nationality} onValueChange={setNationality}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['AE', 'SA', 'BH', 'KW', 'OM', 'QA', 'IN'].map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Pension cohort">
            <Select value={cohort} onValueChange={setCohort}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Law57', 'Legacy1999', 'GccExtension', 'ExpatEosg', 'SavingsScheme', 'Unknown'].map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => saveProfile.mutate()}>
            Save draft profile
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!profileId}
            onClick={() => approveProfile.mutate()}
          >
            Approve profile
          </Button>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-medium">Calculation sandbox</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Program">
            <Select value={program} onValueChange={setProgram}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[
                  'AE_NO_PIT',
                  'AE_GPSSA_PENSION',
                  'AE_LEGACY_PENSION',
                  'AE_GCC_SOCIAL_INSURANCE',
                  'AE_END_OF_SERVICE_GRATUITY',
                  'AE_END_OF_SERVICE_SAVINGS',
                ].map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Contribution salary">
            <Input value={contribSalary} onChange={(e) => setContribSalary(e.target.value)} />
          </Field>
          <Field label="Basic wage">
            <Input value={basic} onChange={(e) => setBasic(e.target.value)} />
          </Field>
        </div>
        <Button type="button" onClick={() => runPreview.mutate()} disabled={runPreview.isPending}>
          Run preview
        </Button>
        {preview ? (
          <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge>{preview.methodCode}</Badge>
              {preview.isBlocked ? <Badge variant="destructive">Blocked</Badge> : null}
            </div>
            <p>
              EE <strong>{preview.employeeAmount}</strong> · ER gross{' '}
              <strong>{preview.employerGrossAmount}</strong> · Gov support{' '}
              <strong>{preview.governmentSupportAmount}</strong> · ER net{' '}
              <strong>{preview.employerNetCost}</strong>
              {preview.gratuityOrOtherAmount != null ? (
                <>
                  {' '}
                  · Gratuity <strong>{preview.gratuityOrOtherAmount}</strong>
                </>
              ) : null}
            </p>
            <details>
              <summary className="cursor-pointer text-xs">Trace</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs">
                {preview.trace?.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            </details>
          </div>
        ) : null}
      </section>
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
