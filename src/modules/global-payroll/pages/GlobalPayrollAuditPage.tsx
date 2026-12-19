import { useMemo, useState } from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import {
  useCalculationTraces,
  useGlobalPayrollRuns,
  usePayrollAuditTrail,
} from '../hooks/useGlobalPayroll';
import { formatShortDate } from '../utils/status';

export default function GlobalPayrollAuditPage() {
  const [runFilter, setRunFilter] = useState('all');
  const runs = useGlobalPayrollRuns();
  const runId = runFilter === 'all' ? null : runFilter;
  const audit = usePayrollAuditTrail(runId);
  const traces = useCalculationTraces(
    useMemo(() => (runId ? { runId } : undefined), [runId]),
  );

  return (
    <GlobalPayrollShell
      title="Audit & Reconciliation"
      description="Timeline of run, profile and formula activities plus calculation traces for Global Payroll."
    >
      <div className="flex flex-wrap gap-2">
        <Select value={runFilter} onValueChange={setRunFilter}>
          <SelectTrigger className="h-9 w-72">
            <SelectValue placeholder="Filter by run" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All company activity</SelectItem>
            {(runs.data ?? []).map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.legalEntityName} · {r.periodStart} ({r.status})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-md border bg-card">
        <div className="border-b px-3 py-2 text-sm font-semibold">Audit timeline</div>
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 font-medium">When</th>
              <th className="px-3 py-2.5 font-medium">Source</th>
              <th className="px-3 py-2.5 font-medium">Action</th>
              <th className="px-3 py-2.5 font-medium">Summary</th>
            </tr>
          </thead>
          <tbody>
            {(audit.data ?? []).map((row) => (
              <tr key={row.id} className="border-t align-top">
                <td className="px-3 py-2 whitespace-nowrap">
                  {formatShortDate(row.createdDate)}
                </td>
                <td className="px-3 py-2">{row.source}</td>
                <td className="px-3 py-2">{row.action}</td>
                <td className="px-3 py-2">{row.summary}</td>
              </tr>
            ))}
            {(audit.data ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">
                  No audit activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="overflow-hidden rounded-md border bg-card">
        <div className="border-b px-3 py-2 text-sm font-semibold">Calculation traces</div>
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 font-medium">Employee</th>
              <th className="px-3 py-2.5 font-medium">Period</th>
              <th className="px-3 py-2.5 font-medium">Engine</th>
              <th className="px-3 py-2.5 font-medium">Gross / Net</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {(traces.data ?? []).map((row) => (
              <tr key={row.resultId} className="border-t">
                <td className="px-3 py-2">{row.employeePublicId.slice(0, 8)}…</td>
                <td className="px-3 py-2">
                  {formatShortDate(row.periodStart)} – {formatShortDate(row.periodEnd)}
                </td>
                <td className="px-3 py-2">{row.engineVersion}</td>
                <td className="px-3 py-2">
                  {row.gross.toLocaleString()} / {row.netPay.toLocaleString()}
                </td>
                <td className="px-3 py-2">{row.status}</td>
              </tr>
            ))}
            {(traces.data ?? []).length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                  No calculation traces for this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </GlobalPayrollShell>
  );
}
