import { StatusBadge } from '@/components/common/StatusBadge';
import type { TaxConfigRecord } from '@/services/hrms/globalTaxWorkspace';

import { countryLabel } from './taxWorkspaceTableConfig';

type Props = {
  rows: TaxConfigRecord[];
};

function payload(row: TaxConfigRecord) {
  return (row.payload as Record<string, unknown>) ?? {};
}

function statusTone(status: string): 'success' | 'warning' | 'neutral' | 'danger' {
  const s = status.toLowerCase();
  if (s === 'active' || s === 'published') return 'success';
  if (s === 'draft' || s === 'in review' || s === 'underreview' || s === 'submitted') return 'warning';
  if (s === 'inactive' || s === 'withdrawn' || s === 'expired') return 'danger';
  return 'neutral';
}

/** Reference mockup panels under the Government Updates table (cards stay above). */
export function GovernmentUpdatesExtras({ rows }: Props) {
  const now = Date.now();
  const day = 86_400_000;

  const recent = [...rows]
    .filter((r) => {
      const issued = String(payload(r).issuedDate ?? r.createdDate ?? '');
      const t = Date.parse(issued);
      return Number.isFinite(t) && now - t <= 30 * day;
    })
    .sort((a, b) => {
      const ta = Date.parse(String(payload(a).issuedDate ?? a.createdDate ?? 0));
      const tb = Date.parse(String(payload(b).issuedDate ?? b.createdDate ?? 0));
      return tb - ta;
    })
    .slice(0, 5);

  const upcoming = [...rows]
    .filter((r) => {
      if (!r.effectiveFrom) return false;
      const t = Date.parse(r.effectiveFrom);
      return Number.isFinite(t) && t >= now - day;
    })
    .sort((a, b) => Date.parse(a.effectiveFrom ?? '') - Date.parse(b.effectiveFrom ?? ''))
    .slice(0, 5);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Recent Updates (Last 30 Days)">
        {recent.length === 0 ? (
          <Empty text="No updates issued in the last 30 days." />
        ) : (
          <ul className="divide-y divide-border/60">
            {recent.map((r) => (
              <li key={r.publicId} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{r.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {countryLabel(r.countryCode)} · {String(payload(r).issuedDate ?? '—')}
                  </div>
                </div>
                <StatusBadge label={r.status} tone={statusTone(r.status)} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Upcoming Effective Updates">
        {upcoming.length === 0 ? (
          <Empty text="No upcoming effective dates." />
        ) : (
          <ul className="divide-y divide-border/60">
            {upcoming.map((r) => (
              <li key={r.publicId} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{r.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {countryLabel(r.countryCode)} · Effective {r.effectiveFrom}
                  </div>
                </div>
                <StatusBadge label={r.status} tone={statusTone(r.status)} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card/70 p-4">
      <h3 className="mb-2 text-sm font-semibold tracking-tight">{title}</h3>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{text}</p>;
}
