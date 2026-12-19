import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { PageNotice } from '@/components/feedback/PageNotice';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  globalTaxIntegrationApi,
  type IntegrationEmployee,
  type IntegrationRun,
} from '@/services/hrms/globalTaxIntegration';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

type Tab = 'dashboard' | 'runs' | 'uat' | 'readiness' | 'rollout' | 'monitoring';

const tabs: { key: Tab; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'runs', label: 'Integration runs' },
  { key: 'uat', label: 'Parallel UAT' },
  { key: 'readiness', label: 'Readiness' },
  { key: 'rollout', label: 'Rollout' },
  { key: 'monitoring', label: 'Monitoring' },
];

/**
 * Phase I/J/K operational UI — real APIs only.
 * Parallel/Preview never changes employee net pay. Production activation blocked until Phase H.
 */
export function GlobalTaxOperationsPanel() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [country, setCountry] = useState('IND');
  const [selectedRun, setSelectedRun] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <PageNotice tone="warning">
        Phase H country packs are <strong>not legally validated</strong> for withholding. Operations
        support <strong>Preview / Parallel</strong> only. <code>AffectsNetPay=false</code>. Production
        activation APIs refuse. India TDS V1 remains live payroll withholding.
      </PageNotice>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="gt-ops-country">Country</Label>
          <Input
            id="gt-ops-country"
            value={country}
            onChange={(e) => setCountry(e.target.value.toUpperCase())}
            className="w-28"
            maxLength={3}
          />
        </div>
      </div>

      <nav className="flex flex-wrap gap-1 border-b pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={cn(
              'rounded-md px-3 py-1.5 text-sm',
              tab === t.key ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-muted',
            )}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'dashboard' || tab === 'monitoring' ? <MonitoringTab /> : null}
      {tab === 'readiness' ? <ReadinessTab country={country} /> : null}
      {tab === 'runs' ? (
        <RunsTab country={country} selectedRun={selectedRun} onSelectRun={setSelectedRun} />
      ) : null}
      {tab === 'uat' ? <UatTab country={country} /> : null}
      {tab === 'rollout' ? <RolloutTab country={country} /> : null}
    </div>
  );
}

function MonitoringTab() {
  const q = useQuery({
    queryKey: ['gt-integration', 'monitoring'],
    queryFn: () => globalTaxIntegrationApi.monitoring(),
  });
  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading monitoring…</p>;
  if (q.isError) return <PageNotice tone="danger">{getErrorMessage(q.error)}</PageNotice>;
  const d = q.data!;
  const cards = [
    ['Integration runs', d.integrationRuns],
    ['Completed', d.completedRuns],
    ['Failed', d.failedRuns],
    ['Parallel', d.parallelRuns],
    ['UAT sessions', d.uatSessions],
    ['UAT approved', d.uatApproved],
    ['Activations', d.activations],
    ['Activated (prod)', d.activated],
    ['Suspended', d.suspended],
    ['Blocked by legal pack', d.blockedByLegalPack],
  ] as const;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map(([label, value]) => (
        <div key={label} className="rounded-lg border p-3">
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-2xl font-semibold">{value}</div>
        </div>
      ))}
    </div>
  );
}

function ReadinessTab({ country }: { country: string }) {
  const q = useQuery({
    queryKey: ['gt-integration', 'readiness', country],
    queryFn: () => globalTaxIntegrationApi.readiness(country),
    enabled: country.length === 3,
  });
  if (q.isLoading) return <p className="text-sm text-muted-foreground">Evaluating readiness…</p>;
  if (q.isError) return <PageNotice tone="danger">{getErrorMessage(q.error)}</PageNotice>;
  const data = q.data!;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          tone={data.passed ? 'success' : 'warning'}
          label={data.passed ? 'Ready' : 'Not ready'}
        />
        <span className="text-sm text-muted-foreground">Legal pack: {data.taxPackLegalStatus}</span>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2">Check</th>
            <th>Required</th>
            <th>Status</th>
            <th>Result</th>
            <th>Remediation</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item) => (
            <tr key={item.key} className="border-b align-top">
              <td className="py-2 font-medium">{item.name}</td>
              <td>{item.required ? 'Yes' : 'No'}</td>
              <td>{item.passed ? 'Pass' : 'Fail'}</td>
              <td className="text-muted-foreground">{item.result}</td>
              <td className="text-muted-foreground">{item.remediation ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RunsTab({
  country,
  selectedRun,
  onSelectRun,
}: {
  country: string;
  selectedRun: string | null;
  onSelectRun: (id: string | null) => void;
}) {
  const qc = useQueryClient();
  const runs = useQuery({
    queryKey: ['gt-integration', 'runs'],
    queryFn: () => globalTaxIntegrationApi.listRuns(50),
  });
  const employees = useQuery({
    queryKey: ['gt-integration', 'run-emps', selectedRun],
    queryFn: () => globalTaxIntegrationApi.runEmployees(selectedRun!),
    enabled: !!selectedRun,
  });
  const [payrollRunId, setPayrollRunId] = useState('');
  const start = useMutation({
    mutationFn: () =>
      globalTaxIntegrationApi.startRun({
        payrollRunPublicId: payrollRunId || null,
        countryCode: country,
        integrationMode: 'Parallel',
        idempotencyKeyPrefix: `ui-${Date.now()}`,
      }),
    onSuccess: async (run) => {
      notify.success('Parallel integration started (net pay unchanged)');
      onSelectRun(run.publicId);
      await qc.invalidateQueries({ queryKey: ['gt-integration'] });
    },
    onError: (e) => notify.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label>Payroll run public ID (optional)</Label>
          <Input
            value={payrollRunId}
            onChange={(e) => setPayrollRunId(e.target.value)}
            placeholder="GUID from payroll run"
            className="w-80"
          />
        </div>
        <Button type="button" disabled={start.isPending} onClick={() => start.mutate()}>
          Start parallel integration
        </Button>
      </div>
      {runs.isError ? <PageNotice tone="danger">{getErrorMessage(runs.error)}</PageNotice> : null}
      <RunTable runs={runs.data ?? []} selected={selectedRun} onSelect={onSelectRun} />
      {selectedRun ? (
        <EmployeeTable rows={employees.data ?? []} loading={employees.isLoading} />
      ) : null}
    </div>
  );
}

function RunTable({
  runs,
  selected,
  onSelect,
}: {
  runs: IntegrationRun[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  if (!runs.length) return <p className="text-sm text-muted-foreground">No integration runs yet.</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-left text-muted-foreground">
          <th className="py-2">Mode</th>
          <th>Status</th>
          <th>Legal</th>
          <th>Employees</th>
          <th>Net pay affected</th>
          <th>Period</th>
        </tr>
      </thead>
      <tbody>
        {runs.map((r) => (
          <tr
            key={r.publicId}
            className={cn('cursor-pointer border-b hover:bg-muted/40', selected === r.publicId && 'bg-primary/5')}
            onClick={() => onSelect(r.publicId)}
          >
            <td className="py-2">{r.integrationMode}</td>
            <td>{r.status}</td>
            <td>{r.taxPackLegalStatus}</td>
            <td>
              {r.successCount}/{r.employeeCount} (fail {r.failureCount})
            </td>
            <td>{r.affectsNetPay ? 'YES' : 'No'}</td>
            <td>
              {r.periodStart} → {r.periodEnd}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EmployeeTable({ rows, loading }: { rows: IntegrationEmployee[]; loading: boolean }) {
  const [trace, setTrace] = useState<string | null>(null);
  if (loading) return <p className="text-sm text-muted-foreground">Loading employees…</p>;
  if (!rows.length) return <p className="text-sm text-muted-foreground">No employee results.</p>;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">Employee reconciliation</h3>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2">Employee</th>
            <th>Existing TDS</th>
            <th>GT withheld</th>
            <th>Diff</th>
            <th>Class</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.publicId} className="border-b">
              <td className="py-2">
                {e.employeeCode} {e.employeeName}
              </td>
              <td>{e.existingTdsWithheld ?? '—'}</td>
              <td>{e.globalTaxWithheld ?? '—'}</td>
              <td>{e.differenceAmount ?? '—'}</td>
              <td>{e.differenceClass ?? '—'}</td>
              <td>{e.reconciliationStatus ?? e.status}</td>
              <td>
                <Button type="button" variant="outline" size="sm" onClick={() => setTrace(e.traceSummary)}>
                  Trace
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {trace ? (
        <pre className="max-h-64 overflow-auto rounded-md border bg-muted/30 p-3 text-xs whitespace-pre-wrap">
          {trace}
        </pre>
      ) : null}
    </div>
  );
}

function UatTab({ country }: { country: string }) {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['gt-integration', 'uat'],
    queryFn: () => globalTaxIntegrationApi.listUat(50),
  });
  const [notes, setNotes] = useState('');
  const create = useMutation({
    mutationFn: () =>
      globalTaxIntegrationApi.createUat({ countryCode: country, notes: notes || null }),
    onSuccess: async () => {
      notify.success('UAT session created');
      await qc.invalidateQueries({ queryKey: ['gt-integration', 'uat'] });
    },
    onError: (e) => notify.error(getErrorMessage(e)),
  });
  const start = useMutation({
    mutationFn: (id: string) => globalTaxIntegrationApi.startUat(id),
    onSuccess: async () => {
      notify.success('Parallel UAT started');
      await qc.invalidateQueries({ queryKey: ['gt-integration'] });
    },
    onError: (e) => notify.error(getErrorMessage(e)),
  });
  const transition = useMutation({
    mutationFn: ({ id, action, reason }: { id: string; action: string; reason?: string }) =>
      globalTaxIntegrationApi.transitionUat(id, action, reason),
    onSuccess: async () => {
      notify.success('UAT updated');
      await qc.invalidateQueries({ queryKey: ['gt-integration', 'uat'] });
    },
    onError: (e) => notify.error(getErrorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label>Notes</Label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-72" />
        </div>
        <Button type="button" onClick={() => create.mutate()} disabled={create.isPending}>
          Create UAT session
        </Button>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2">Country</th>
            <th>Status</th>
            <th>Integration</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {(list.data ?? []).map((s) => (
            <tr key={s.publicId} className="border-b">
              <td className="py-2">{s.countryCode}</td>
              <td>{s.status}</td>
              <td className="font-mono text-xs">{s.integrationRunPublicId ?? '—'}</td>
              <td className="space-x-1 py-2">
                <Button type="button" size="sm" variant="outline" onClick={() => start.mutate(s.publicId)}>
                  Start
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => transition.mutate({ id: s.publicId, action: 'review' })}
                >
                  Review
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => transition.mutate({ id: s.publicId, action: 'approve' })}
                >
                  Approve (technical)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    transition.mutate({
                      id: s.publicId,
                      action: 'reject',
                      reason: 'Rejected from UI',
                    })
                  }
                >
                  Reject
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <PageNotice tone="info">
        UAT approval here is technical parallel review only. Legal accuracy approval requires Phase H
        validated country packs.
      </PageNotice>
    </div>
  );
}

function RolloutTab({ country }: { country: string }) {
  const qc = useQueryClient();
  const act = useQuery({
    queryKey: ['gt-integration', 'activation', country],
    queryFn: () => globalTaxIntegrationApi.getActivation(country),
    enabled: country.length === 3,
  });
  const [reason, setReason] = useState('Pilot request — parallel only');
  const request = useMutation({
    mutationFn: () =>
      globalTaxIntegrationApi.requestActivation({
        countryCode: country,
        mode: 'Parallel',
        reason,
      }),
    onSuccess: async () => {
      notify.success('Pilot request recorded (withholding remains OFF)');
      await qc.invalidateQueries({ queryKey: ['gt-integration'] });
    },
    onError: (e) => notify.error(getErrorMessage(e)),
  });
  const transition = useMutation({
    mutationFn: ({ action, reason: r }: { action: string; reason?: string }) =>
      globalTaxIntegrationApi.transitionActivation(act.data!.publicId, action, r),
    onSuccess: async () => {
      notify.success('Activation updated');
      await qc.invalidateQueries({ queryKey: ['gt-integration'] });
    },
    onError: (e) => notify.error(getErrorMessage(e)),
  });

  const a = act.data;
  return (
    <div className="space-y-4">
      {act.isError ? <PageNotice tone="danger">{getErrorMessage(act.error)}</PageNotice> : null}
      {a ? (
        <div className="space-y-2 rounded-lg border p-4 text-sm">
          <div>
            Lifecycle: <strong>{a.lifecycleStatus}</strong>
          </div>
          <div>Legal pack: {a.taxPackLegalStatus}</div>
          <div>Mode: {a.activationMode}</div>
          <div>Withholding enabled: {a.featureWithholdingEnabled ? 'YES' : 'No'}</div>
          <div>Readiness passed: {a.readinessPassed ? 'Yes' : 'No'}</div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label>Reason</Label>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} className="w-96" />
        </div>
        <Button type="button" onClick={() => request.mutate()} disabled={request.isPending}>
          Request pilot (parallel)
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!a}
          onClick={() => transition.mutate({ action: 'approve' })}
        >
          Approve pilot
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!a}
          onClick={() => transition.mutate({ action: 'suspend', reason: 'Suspended from UI' })}
        >
          Suspend
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!a}
          onClick={() => transition.mutate({ action: 'rollback', reason: 'Rollback from UI' })}
        >
          Rollback
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={!a}
          onClick={() => {
            transition.mutate({ action: 'activate-production' });
          }}
        >
          Activate production (blocked)
        </Button>
      </div>
    </div>
  );
}
