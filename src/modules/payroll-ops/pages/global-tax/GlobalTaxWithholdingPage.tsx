import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe2, Plus } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { Feature } from '@/components/common/Feature';
import { PageHeader } from '@/components/common/PageHeader';
import { PageNotice } from '@/components/feedback/PageNotice';
import { PageTransition } from '@/components/motion/PageTransition';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalTaxApi,
  globalTaxKeys,
  type RuleSetSummary,
} from '@/services/hrms/globalTax';
import { notify } from '@/services/notification/toast.service';

import { GlobalTaxRuleDrawer } from '../../components/global-tax/GlobalTaxRuleDrawer';
import { IndiaV2CalculationPanel } from '../../components/global-tax/IndiaV2CalculationPanel';
import { MauritiusPayePanel } from '../../components/global-tax/MauritiusPayePanel';
import { UaeStatutoryPanel } from '../../components/global-tax/UaeStatutoryPanel';
import { UsFederalFitPanel } from '../../components/global-tax/UsFederalFitPanel';

/**
 * Global Tax / Withholding country-pack workspace (Stages 1–5).
 * Separate from StatutoryRuleDrawer — never writes India TDS V1 payloads.
 * Feature-flagged; activation does not switch live payroll routes.
 * When `embedded`, used inside Global Tax Configuration without a second shell.
 */
export default function GlobalTaxWithholdingPage({ embedded = false }: { embedded?: boolean }) {
  const body = (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeader
          title="Global Tax / Withholding"
          description="Configure country programs, legal frameworks, RuleSets, brackets and maker-checker approval. Live India TDS V1 remains on Payroll Configuration → Statutory Rules."
        />
      ) : null}
      <RoutePanel />
      <Workspace />
    </div>
  );

  if (embedded) return body;

  return (
    <Feature flag="globalTaxWithholding" fallback={<DisabledNotice />}>
      <PageTransition>{body}</PageTransition>
    </Feature>
  );
}

function DisabledNotice() {
  return (
    <PageTransition>
      <div className="space-y-4">
        <PageHeader
          title="Global Tax / Withholding"
          description="This V2 workspace is feature-flagged off. Existing India TDS statutory rules are unchanged."
        />
        <PageNotice tone="info">
          Payroll activation flag <code>globalTaxWithholding=false</code> by default (separate from{' '}
          <code>globalTaxConfiguration</code>). Enable via client/runtime override for test companies
          only. Do not activate GlobalTaxV2 payroll routes for live India tenants without CA/Finance/HR sign-off.
        </PageNotice>
      </div>
    </PageTransition>
  );
}

function RoutePanel() {
  const route = useQuery({
    queryKey: globalTaxKeys.route,
    queryFn: globalTaxApi.route,
  });

  if (route.isError) {
    return (
      <PageNotice tone="warning">
        Could not load tax route. Additive schema may not be applied yet — companies stay on India TDS V1 by default.
      </PageNotice>
    );
  }

  const data = route.data;
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Globe2 className="size-4 text-primary" />
        <h2 className="font-medium">Company tax route</h2>
        {data?.usesLegacyIndiaTds ? (
          <Badge variant="secondary">India TDS V1 (protected)</Badge>
        ) : (
          <Badge>GlobalTax V2</Badge>
        )}
      </div>
      {data ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Engine</dt>
            <dd className="font-medium">{data.engineVersion}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Country</dt>
            <dd className="font-medium">{data.countryCode}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Legal framework</dt>
            <dd className="font-medium">{data.legalFrameworkVersion}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Tax period</dt>
            <dd className="font-medium">{data.taxPeriodCode}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Ruleset revision</dt>
            <dd className="font-medium">{data.ruleSetRevision}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Reason</dt>
            <dd>{data.reason}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-sm text-muted-foreground">Loading route…</p>
      )}
    </section>
  );
}

function Workspace() {
  const queryClient = useQueryClient();
  const [drawerVersionId, setDrawerVersionId] = useState<string | null>(null);
  const [compareLeft, setCompareLeft] = useState('');
  const [compareRight, setCompareRight] = useState('');

  const countries = useQuery({ queryKey: globalTaxKeys.countries, queryFn: globalTaxApi.countries });
  const programs = useQuery({ queryKey: globalTaxKeys.programs, queryFn: () => globalTaxApi.programs() });
  const jurisdictions = useQuery({
    queryKey: globalTaxKeys.jurisdictions(),
    queryFn: () => globalTaxApi.jurisdictions(),
  });
  const periods = useQuery({ queryKey: globalTaxKeys.periods(), queryFn: () => globalTaxApi.periods() });
  const frameworks = useQuery({
    queryKey: globalTaxKeys.frameworks(),
    queryFn: () => globalTaxApi.frameworks(),
  });
  const rulesets = useQuery({ queryKey: globalTaxKeys.rulesets, queryFn: globalTaxApi.rulesets });
  const registrations = useQuery({
    queryKey: globalTaxKeys.registrations,
    queryFn: globalTaxApi.registrations,
  });
  const configs = useQuery({ queryKey: globalTaxKeys.configs, queryFn: globalTaxApi.companyConfigs });
  const audit = useQuery({ queryKey: globalTaxKeys.audit(), queryFn: () => globalTaxApi.audit() });
  const sources = useQuery({ queryKey: globalTaxKeys.sources(), queryFn: () => globalTaxApi.sources() });

  const [createForm, setCreateForm] = useState({
    countryCode: 'US',
    programCode: '',
    ruleSetCode: '',
    name: '',
    periodPublicId: '',
    frameworkPublicId: '',
    jurisdictionPublicId: '',
    effectiveFrom: '2026-01-01',
    currencyCode: 'USD',
    sourceUrl: '',
    legalReference: '',
  });

  const [periodForm, setPeriodForm] = useState({
    countryCode: 'US',
    periodCode: '',
    name: '',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    isActive: false,
  });

  const [frameworkForm, setFrameworkForm] = useState({
    countryCode: 'US',
    frameworkCode: '',
    versionCode: '',
    legalReference: '',
    effectiveFrom: '2026-01-01',
  });

  const [jurisdictionForm, setJurisdictionForm] = useState({
    countryCode: 'US',
    jurisdictionCode: '',
    name: '',
    levelCode: 'National',
    isSupported: false,
    supportNotes: 'Incomplete until official rates approved',
  });

  const [registrationForm, setRegistrationForm] = useState({
    countryCode: 'US',
    programCode: '',
    registrationNumber: '',
    authorityName: '',
    effectiveFrom: '2026-01-01',
  });

  const [treatmentForm, setTreatmentForm] = useState({
    countryCode: 'US',
    programCode: '',
    componentCode: 'BASIC',
    treatmentCode: 'Taxable',
    taxablePercent: '',
    effectiveFrom: '2026-01-01',
  });

  const [adoptForm, setAdoptForm] = useState({
    countryCode: 'US',
    programCode: '',
    adoptedRuleSetVersionPublicId: '',
    notes: '',
  });

  const [sourceForm, setSourceForm] = useState({
    countryCode: 'US',
    programCode: '',
    title: '',
    sourceUrl: '',
    authorityName: '',
    legalReference: '',
  });

  const programOptions = useMemo(() => {
    const rows = programs.data ?? [];
    return rows.filter((row) => row.countryCode === createForm.countryCode);
  }, [programs.data, createForm.countryCode]);

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: globalTaxKeys.all });
  };

  const createRuleSet = useMutation({
    mutationFn: () =>
      globalTaxApi.createRuleSet({
        ...createForm,
        periodPublicId: createForm.periodPublicId || null,
        frameworkPublicId: createForm.frameworkPublicId || null,
        jurisdictionPublicId: createForm.jurisdictionPublicId || null,
      }),
    onSuccess: async (version) => {
      notify.success('RuleSet draft created');
      setDrawerVersionId(version.publicId);
      await refreshAll();
    },
    onError: (error) => notify.error(error, getErrorMessage(error) || 'Could not create RuleSet'),
  });

  const savePeriod = useMutation({
    mutationFn: () => globalTaxApi.upsertPeriod(periodForm),
    onSuccess: async () => {
      notify.success('Tax period saved');
      await refreshAll();
    },
    onError: (error) => notify.error(error, 'Could not save period'),
  });

  const saveFramework = useMutation({
    mutationFn: () => globalTaxApi.upsertFramework(frameworkForm),
    onSuccess: async () => {
      notify.success('Legal framework saved');
      await refreshAll();
    },
    onError: (error) => notify.error(error, 'Could not save framework'),
  });

  const saveJurisdiction = useMutation({
    mutationFn: () => globalTaxApi.upsertJurisdiction(jurisdictionForm),
    onSuccess: async () => {
      notify.success('Jurisdiction saved');
      await refreshAll();
    },
    onError: (error) => notify.error(error, 'Could not save jurisdiction'),
  });

  const saveRegistration = useMutation({
    mutationFn: () => globalTaxApi.upsertRegistration(registrationForm),
    onSuccess: async () => {
      notify.success('Company tax registration saved');
      await refreshAll();
    },
    onError: (error) => notify.error(error, 'Could not save registration'),
  });

  const saveTreatment = useMutation({
    mutationFn: () =>
      globalTaxApi.replaceEarningTreatments({
        countryCode: treatmentForm.countryCode,
        programCode: treatmentForm.programCode,
        treatments: [
          {
            componentCode: treatmentForm.componentCode,
            treatmentCode: treatmentForm.treatmentCode,
            taxablePercent:
              treatmentForm.taxablePercent === '' ? null : Number(treatmentForm.taxablePercent),
            effectiveFrom: treatmentForm.effectiveFrom,
          },
        ],
      }),
    onSuccess: async () => {
      notify.success('Earning treatment mapping saved');
      await refreshAll();
    },
    onError: (error) => notify.error(error, 'Could not save earning treatments'),
  });

  const adopt = useMutation({
    mutationFn: () =>
      globalTaxApi.adoptConfig({
        ...adoptForm,
        adoptedRuleSetVersionPublicId: adoptForm.adoptedRuleSetVersionPublicId || null,
      }),
    onSuccess: async () => {
      notify.success('Configuration adopted (FeatureEnabled remains false — no payroll impact)');
      await refreshAll();
    },
    onError: (error) => notify.error(error, 'Could not adopt configuration'),
  });

  const saveSource = useMutation({
    mutationFn: () => globalTaxApi.upsertSource(sourceForm),
    onSuccess: async () => {
      notify.success('Source reference recorded');
      await refreshAll();
    },
    onError: (error) => notify.error(error, 'Could not save source'),
  });

  const compare = useQuery({
    queryKey: ['global-tax', 'compare', compareLeft, compareRight],
    queryFn: () => globalTaxApi.compare(compareLeft, compareRight),
    enabled: Boolean(compareLeft && compareRight),
  });

  const openLatest = async (set: RuleSetSummary) => {
    try {
      const versions = await globalTaxApi.versions(set.publicId);
      const latest = versions[0];
      if (!latest) {
        notify.error('No versions found');
        return;
      }
      setDrawerVersionId(latest.publicId);
    } catch (error) {
      notify.error(error, 'Could not open RuleSet');
    }
  };

  return (
    <>
      <Tabs defaultValue="rulesets" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap gap-1">
          <TabsTrigger value="rulesets">RuleSets</TabsTrigger>
          <TabsTrigger value="catalog">Country & jurisdiction</TabsTrigger>
          <TabsTrigger value="periods">Periods & frameworks</TabsTrigger>
          <TabsTrigger value="earnings">Earning treatments</TabsTrigger>
          <TabsTrigger value="company">Company adoption</TabsTrigger>
          <TabsTrigger value="audit">Audit & compare</TabsTrigger>
          <TabsTrigger value="india-v2">India V2 calc / shadow</TabsTrigger>
          <TabsTrigger value="us-fit">USA Federal FIT / W-4</TabsTrigger>
          <TabsTrigger value="mauritius-paye">Mauritius PAYE / EDF</TabsTrigger>
          <TabsTrigger value="uae-statutory">UAE Statutory</TabsTrigger>
          <TabsTrigger value="programs">Program catalog</TabsTrigger>
        </TabsList>

        <TabsContent value="rulesets" className="space-y-4">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Create RuleSet draft</h2>
            <p className="text-xs text-muted-foreground">
              Do not invent government rates. Paste official source URL before submit/approval.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Select
                  value={createForm.countryCode}
                  onValueChange={(value) => setCreateForm((row) => ({ ...row, countryCode: value }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(countries.data ?? []).map((row) => (
                      <SelectItem key={row.countryCode} value={row.countryCode}>
                        {row.countryCode} — {row.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Program">
                <Select
                  value={createForm.programCode}
                  onValueChange={(value) => setCreateForm((row) => ({ ...row, programCode: value }))}
                >
                  <SelectTrigger><SelectValue placeholder="Select program" /></SelectTrigger>
                  <SelectContent>
                    {programOptions.map((row) => (
                      <SelectItem key={row.programCode} value={row.programCode}>
                        {row.programCode} {!row.isActive ? '(inactive)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="RuleSet code">
                <Input
                  value={createForm.ruleSetCode}
                  onChange={(event) => setCreateForm((row) => ({ ...row, ruleSetCode: event.target.value }))}
                />
              </Field>
              <Field label="Name">
                <Input
                  value={createForm.name}
                  onChange={(event) => setCreateForm((row) => ({ ...row, name: event.target.value }))}
                />
              </Field>
              <Field label="Period">
                <Select
                  value={createForm.periodPublicId}
                  onValueChange={(value) => setCreateForm((row) => ({ ...row, periodPublicId: value }))}
                >
                  <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                  <SelectContent>
                    {(periods.data ?? [])
                      .filter((row) => row.countryCode === createForm.countryCode)
                      .map((row) => (
                        <SelectItem key={row.publicId} value={row.publicId}>
                          {row.periodCode}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Jurisdiction">
                <Select
                  value={createForm.jurisdictionPublicId}
                  onValueChange={(value) =>
                    setCreateForm((row) => ({ ...row, jurisdictionPublicId: value }))
                  }
                >
                  <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                  <SelectContent>
                    {(jurisdictions.data ?? [])
                      .filter((row) => row.countryCode === createForm.countryCode)
                      .map((row) => (
                        <SelectItem key={row.publicId} value={row.publicId}>
                          {row.jurisdictionCode} {row.isSupported ? '' : '(unsupported)'}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Framework">
                <Select
                  value={createForm.frameworkPublicId}
                  onValueChange={(value) =>
                    setCreateForm((row) => ({ ...row, frameworkPublicId: value }))
                  }
                >
                  <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                  <SelectContent>
                    {(frameworks.data ?? [])
                      .filter((row) => row.countryCode === createForm.countryCode)
                      .map((row) => (
                        <SelectItem key={row.publicId} value={row.publicId}>
                          {row.frameworkCode}/{row.versionCode}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Currency">
                <Input
                  value={createForm.currencyCode}
                  onChange={(event) =>
                    setCreateForm((row) => ({ ...row, currencyCode: event.target.value.toUpperCase() }))
                  }
                />
              </Field>
              <Field label="Effective from">
                <Input
                  type="date"
                  value={createForm.effectiveFrom}
                  onChange={(event) =>
                    setCreateForm((row) => ({ ...row, effectiveFrom: event.target.value }))
                  }
                />
              </Field>
              <Field label="Official source URL">
                <Input
                  value={createForm.sourceUrl}
                  onChange={(event) => setCreateForm((row) => ({ ...row, sourceUrl: event.target.value }))}
                />
              </Field>
              <Field label="Legal reference">
                <Input
                  value={createForm.legalReference}
                  onChange={(event) =>
                    setCreateForm((row) => ({ ...row, legalReference: event.target.value }))
                  }
                />
              </Field>
            </div>
            <Button
              type="button"
              disabled={createRuleSet.isPending}
              onClick={() => createRuleSet.mutate()}
            >
              <Plus className="mr-1 size-4" /> Create draft
            </Button>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Company RuleSets</h2>
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">RuleSet</th>
                    <th className="px-3 py-2">Program</th>
                    <th className="px-3 py-2">Versions</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {(rulesets.data ?? []).map((row) => (
                    <tr key={row.publicId} className="border-t">
                      <td className="px-3 py-2">
                        <div className="font-medium">{row.name}</div>
                        <div className="text-xs text-muted-foreground">{row.ruleSetCode}</div>
                      </td>
                      <td className="px-3 py-2">
                        {row.countryCode}/{row.programCode}
                      </td>
                      <td className="px-3 py-2">{row.versionCount}</td>
                      <td className="px-3 py-2">{row.latestStatus ?? '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <Button type="button" size="sm" variant="outline" onClick={() => openLatest(row)}>
                          Open
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {(rulesets.data ?? []).length === 0 ? (
                    <tr>
                      <td className="px-3 py-4 text-muted-foreground" colSpan={5}>
                        No RuleSets yet. Create a draft above after applying Alter_20261119.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="catalog" className="space-y-4">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Countries</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {(countries.data ?? []).map((row) => (
                <li key={row.publicId} className="rounded-lg border px-3 py-2 text-sm">
                  <div className="font-medium">
                    {row.countryCode} — {row.name}
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Jurisdictions</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Input
                  value={jurisdictionForm.countryCode}
                  onChange={(event) =>
                    setJurisdictionForm((row) => ({
                      ...row,
                      countryCode: event.target.value.toUpperCase(),
                    }))
                  }
                />
              </Field>
              <Field label="Code">
                <Input
                  value={jurisdictionForm.jurisdictionCode}
                  onChange={(event) =>
                    setJurisdictionForm((row) => ({ ...row, jurisdictionCode: event.target.value }))
                  }
                />
              </Field>
              <Field label="Name">
                <Input
                  value={jurisdictionForm.name}
                  onChange={(event) => setJurisdictionForm((row) => ({ ...row, name: event.target.value }))}
                />
              </Field>
              <Field label="Support notes">
                <Input
                  value={jurisdictionForm.supportNotes}
                  onChange={(event) =>
                    setJurisdictionForm((row) => ({ ...row, supportNotes: event.target.value }))
                  }
                />
              </Field>
            </div>
            <Button type="button" onClick={() => saveJurisdiction.mutate()} disabled={saveJurisdiction.isPending}>
              Save jurisdiction
            </Button>
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Supported</th>
                    <th className="px-3 py-2">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {(jurisdictions.data ?? []).map((row) => (
                    <tr key={row.publicId} className="border-t">
                      <td className="px-3 py-2">
                        {row.countryCode}/{row.jurisdictionCode}
                      </td>
                      <td className="px-3 py-2">{row.name}</td>
                      <td className="px-3 py-2">{row.isSupported ? 'Yes' : 'No'}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.supportNotes ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Official source references</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Input
                  value={sourceForm.countryCode}
                  onChange={(event) =>
                    setSourceForm((row) => ({ ...row, countryCode: event.target.value.toUpperCase() }))
                  }
                />
              </Field>
              <Field label="Program">
                <Input
                  value={sourceForm.programCode}
                  onChange={(event) => setSourceForm((row) => ({ ...row, programCode: event.target.value }))}
                />
              </Field>
              <Field label="Title">
                <Input
                  value={sourceForm.title}
                  onChange={(event) => setSourceForm((row) => ({ ...row, title: event.target.value }))}
                />
              </Field>
              <Field label="URL">
                <Input
                  value={sourceForm.sourceUrl}
                  onChange={(event) => setSourceForm((row) => ({ ...row, sourceUrl: event.target.value }))}
                />
              </Field>
            </div>
            <Button type="button" onClick={() => saveSource.mutate()} disabled={saveSource.isPending}>
              Add source
            </Button>
            <ul className="space-y-2 text-sm">
              {(sources.data ?? []).map((row) => (
                <li key={row.publicId} className="rounded border px-3 py-2">
                  <div className="font-medium">{row.title}</div>
                  <a className="break-all text-xs text-primary underline" href={row.sourceUrl} target="_blank" rel="noreferrer">
                    {row.sourceUrl}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </TabsContent>

        <TabsContent value="periods" className="space-y-4">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Tax period</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Input
                  value={periodForm.countryCode}
                  onChange={(event) =>
                    setPeriodForm((row) => ({ ...row, countryCode: event.target.value.toUpperCase() }))
                  }
                />
              </Field>
              <Field label="Period code">
                <Input
                  value={periodForm.periodCode}
                  onChange={(event) => setPeriodForm((row) => ({ ...row, periodCode: event.target.value }))}
                />
              </Field>
              <Field label="Name">
                <Input
                  value={periodForm.name}
                  onChange={(event) => setPeriodForm((row) => ({ ...row, name: event.target.value }))}
                />
              </Field>
              <Field label="Start">
                <Input
                  type="date"
                  value={periodForm.startDate}
                  onChange={(event) => setPeriodForm((row) => ({ ...row, startDate: event.target.value }))}
                />
              </Field>
              <Field label="End">
                <Input
                  type="date"
                  value={periodForm.endDate}
                  onChange={(event) => setPeriodForm((row) => ({ ...row, endDate: event.target.value }))}
                />
              </Field>
            </div>
            <Button type="button" onClick={() => savePeriod.mutate()} disabled={savePeriod.isPending}>
              Save period
            </Button>
            <PeriodTable rows={periods.data ?? []} />
          </section>
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Legal framework version</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Input
                  value={frameworkForm.countryCode}
                  onChange={(event) =>
                    setFrameworkForm((row) => ({ ...row, countryCode: event.target.value.toUpperCase() }))
                  }
                />
              </Field>
              <Field label="Framework code">
                <Input
                  value={frameworkForm.frameworkCode}
                  onChange={(event) =>
                    setFrameworkForm((row) => ({ ...row, frameworkCode: event.target.value }))
                  }
                />
              </Field>
              <Field label="Version code">
                <Input
                  value={frameworkForm.versionCode}
                  onChange={(event) =>
                    setFrameworkForm((row) => ({ ...row, versionCode: event.target.value }))
                  }
                />
              </Field>
              <Field label="Legal reference">
                <Input
                  value={frameworkForm.legalReference}
                  onChange={(event) =>
                    setFrameworkForm((row) => ({ ...row, legalReference: event.target.value }))
                  }
                />
              </Field>
              <Field label="Effective from">
                <Input
                  type="date"
                  value={frameworkForm.effectiveFrom}
                  onChange={(event) =>
                    setFrameworkForm((row) => ({ ...row, effectiveFrom: event.target.value }))
                  }
                />
              </Field>
            </div>
            <Button type="button" onClick={() => saveFramework.mutate()} disabled={saveFramework.isPending}>
              Save framework
            </Button>
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Framework</th>
                    <th className="px-3 py-2">Effective</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(frameworks.data ?? []).map((row) => (
                    <tr key={row.publicId} className="border-t">
                      <td className="px-3 py-2">
                        {row.countryCode} {row.frameworkCode}/{row.versionCode}
                      </td>
                      <td className="px-3 py-2">{row.effectiveFrom}</td>
                      <td className="px-3 py-2">{row.approvalStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="earnings" className="space-y-4">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Earning component tax treatment</h2>
            <PageNotice tone="info">
              Map components as Taxable, Exempt, Conditional/PartiallyTaxable or Perquisite. This mapping is for
              V2 configuration/sandbox only and does not change live India TDS Gross/Taxable behavior.
            </PageNotice>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Input
                  value={treatmentForm.countryCode}
                  onChange={(event) =>
                    setTreatmentForm((row) => ({ ...row, countryCode: event.target.value.toUpperCase() }))
                  }
                />
              </Field>
              <Field label="Program">
                <Input
                  value={treatmentForm.programCode}
                  onChange={(event) =>
                    setTreatmentForm((row) => ({ ...row, programCode: event.target.value }))
                  }
                />
              </Field>
              <Field label="Component code">
                <Input
                  value={treatmentForm.componentCode}
                  onChange={(event) =>
                    setTreatmentForm((row) => ({ ...row, componentCode: event.target.value }))
                  }
                />
              </Field>
              <Field label="Treatment">
                <Select
                  value={treatmentForm.treatmentCode}
                  onValueChange={(value) => setTreatmentForm((row) => ({ ...row, treatmentCode: value }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Taxable">Taxable</SelectItem>
                    <SelectItem value="Exempt">Exempt</SelectItem>
                    <SelectItem value="Conditional">Conditional</SelectItem>
                    <SelectItem value="PartiallyTaxable">Partially taxable</SelectItem>
                    <SelectItem value="Perquisite">Perquisite</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Taxable % (conditional)">
                <Input
                  value={treatmentForm.taxablePercent}
                  onChange={(event) =>
                    setTreatmentForm((row) => ({ ...row, taxablePercent: event.target.value }))
                  }
                />
              </Field>
              <Field label="Effective from">
                <Input
                  type="date"
                  value={treatmentForm.effectiveFrom}
                  onChange={(event) =>
                    setTreatmentForm((row) => ({ ...row, effectiveFrom: event.target.value }))
                  }
                />
              </Field>
            </div>
            <Button type="button" onClick={() => saveTreatment.mutate()} disabled={saveTreatment.isPending}>
              Replace mappings for program
            </Button>
          </section>
        </TabsContent>

        <TabsContent value="company" className="space-y-4">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Company tax registration</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Input
                  value={registrationForm.countryCode}
                  onChange={(event) =>
                    setRegistrationForm((row) => ({
                      ...row,
                      countryCode: event.target.value.toUpperCase(),
                    }))
                  }
                />
              </Field>
              <Field label="Program">
                <Input
                  value={registrationForm.programCode}
                  onChange={(event) =>
                    setRegistrationForm((row) => ({ ...row, programCode: event.target.value }))
                  }
                />
              </Field>
              <Field label="Registration number">
                <Input
                  value={registrationForm.registrationNumber}
                  onChange={(event) =>
                    setRegistrationForm((row) => ({ ...row, registrationNumber: event.target.value }))
                  }
                />
              </Field>
              <Field label="Authority">
                <Input
                  value={registrationForm.authorityName}
                  onChange={(event) =>
                    setRegistrationForm((row) => ({ ...row, authorityName: event.target.value }))
                  }
                />
              </Field>
            </div>
            <Button type="button" onClick={() => saveRegistration.mutate()} disabled={saveRegistration.isPending}>
              Save registration
            </Button>
            <ul className="space-y-1 text-sm">
              {(registrations.data ?? []).map((row) => (
                <li key={row.publicId}>
                  {row.countryCode}/{row.programCode}: {row.registrationNumber}
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Adopt approved RuleSet (no payroll enablement)</h2>
            <PageNotice tone="warning">
              Adoption stores a company config pointer with <code>FeatureEnabled=false</code>. It never switches
              IndiaTdsV1 routes or enables adapters.
            </PageNotice>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Input
                  value={adoptForm.countryCode}
                  onChange={(event) =>
                    setAdoptForm((row) => ({ ...row, countryCode: event.target.value.toUpperCase() }))
                  }
                />
              </Field>
              <Field label="Program">
                <Input
                  value={adoptForm.programCode}
                  onChange={(event) => setAdoptForm((row) => ({ ...row, programCode: event.target.value }))}
                />
              </Field>
              <Field label="Approved/Active version public id">
                <Input
                  value={adoptForm.adoptedRuleSetVersionPublicId}
                  onChange={(event) =>
                    setAdoptForm((row) => ({
                      ...row,
                      adoptedRuleSetVersionPublicId: event.target.value,
                    }))
                  }
                />
              </Field>
              <Field label="Notes">
                <Textarea
                  value={adoptForm.notes}
                  onChange={(event) => setAdoptForm((row) => ({ ...row, notes: event.target.value }))}
                />
              </Field>
            </div>
            <Button type="button" onClick={() => adopt.mutate()} disabled={adopt.isPending}>
              Adopt configuration
            </Button>
            <ul className="space-y-1 text-sm">
              {(configs.data ?? []).map((row) => (
                <li key={row.publicId}>
                  {row.countryCode}/{row.programCode} — FeatureEnabled={String(row.featureEnabled)}
                </li>
              ))}
            </ul>
          </section>
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Version comparison</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Left version public id">
                <Input value={compareLeft} onChange={(event) => setCompareLeft(event.target.value)} />
              </Field>
              <Field label="Right version public id">
                <Input value={compareRight} onChange={(event) => setCompareRight(event.target.value)} />
              </Field>
            </div>
            {compare.data ? (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {compare.data.differences.map((row) => (
                  <li key={row}>{row}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Enter two version ids to compare.</p>
            )}
          </section>
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-medium">Configuration audit history</h2>
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">When</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Subject</th>
                    <th className="px-3 py-2">Actor</th>
                    <th className="px-3 py-2">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {(audit.data ?? []).map((row) => (
                    <tr key={row.publicId} className="border-t">
                      <td className="px-3 py-2 whitespace-nowrap">{new Date(row.createdDate).toLocaleString()}</td>
                      <td className="px-3 py-2">{row.action}</td>
                      <td className="px-3 py-2 font-mono text-xs">{row.subjectType}</td>
                      <td className="px-3 py-2">{row.actorUserId ?? '—'}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.notes ?? '—'}</td>
                    </tr>
                  ))}
                  {(audit.data ?? []).length === 0 ? (
                    <tr>
                      <td className="px-3 py-4 text-muted-foreground" colSpan={5}>
                        No audit rows yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="india-v2">
          <IndiaV2CalculationPanel />
        </TabsContent>

        <TabsContent value="us-fit">
          <UsFederalFitPanel />
        </TabsContent>

        <TabsContent value="mauritius-paye">
          <MauritiusPayePanel />
        </TabsContent>

        <TabsContent value="uae-statutory">
          <UaeStatutoryPanel />
        </TabsContent>

        <TabsContent value="programs">
          <ProgramCatalog />
        </TabsContent>
      </Tabs>

      <GlobalTaxRuleDrawer
        open={Boolean(drawerVersionId)}
        versionId={drawerVersionId}
        onClose={() => setDrawerVersionId(null)}
        onChanged={() => {
          void refreshAll();
        }}
      />
    </>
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

function PeriodTable({
  rows,
}: {
  rows: Array<{ publicId: string; countryCode: string; periodCode: string; name: string; startDate: string; endDate: string; isActive: boolean }>;
}) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Period</th>
            <th className="px-3 py-2">Dates</th>
            <th className="px-3 py-2">Active label</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.publicId} className="border-t">
              <td className="px-3 py-2">
                {row.countryCode} {row.periodCode}
                <div className="text-xs text-muted-foreground">{row.name}</div>
              </td>
              <td className="px-3 py-2">
                {row.startDate} → {row.endDate}
              </td>
              <td className="px-3 py-2">{row.isActive ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProgramCatalog() {
  const programs = useQuery({
    queryKey: globalTaxKeys.programs,
    queryFn: () => globalTaxApi.programs(),
  });
  const rows = programs.data ?? [];
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-medium">Tax programs</h2>
      <p className="text-xs text-muted-foreground">
        Inactive / unimplemented programs never withhold. Incomplete countries are labeled clearly.
      </p>
      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Country</th>
              <th className="px-3 py-2">Program</th>
              <th className="px-3 py-2">Strategy</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.countryCode}-${row.programCode}`} className="border-t">
                <td className="px-3 py-2">{row.countryCode}</td>
                <td className="px-3 py-2">
                  <div className="font-medium">{row.name}</div>
                  <div className="text-xs text-muted-foreground">{row.programCode}</div>
                </td>
                <td className="px-3 py-2">{row.strategyCode}</td>
                <td className="px-3 py-2">
                  {!row.isImplemented ? 'Scaffold / incomplete' : row.isActive ? 'Active' : 'Inactive'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
