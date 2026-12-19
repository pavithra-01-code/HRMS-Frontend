import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { MetricCard } from '@/components/common/MetricCard';
import { PageShell } from '@/components/common/PageShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { atsApi } from '@/services/hrms/ats';

import { ATS_BASE, toneFor } from './AtsShell';

export default function AtsDashboardPage() {
  const query = useQuery({ queryKey: ['ats', 'dashboard'], queryFn: atsApi.dashboard });
  if (query.isLoading) return <LoadingState label="Loading ATS dashboard" />;
  const data = query.data;
  if (!data) return <p className="text-sm text-destructive">{query.error instanceof Error ? query.error.message : 'ATS data is unavailable.'}</p>;
  const max = Math.max(1, ...data.pipeline.map((row) => row.count));
  return (
    <PageShell title="Dashboard" description="HRMS 2.0 / Recruitment / ATS / Dashboard">
      <div className="grid gap-3 md:grid-cols-4">
        <MetricCard label="Open Job IDs" value={data.openJobs} tone="info" />
        <MetricCard label="Active Candidates" value={data.activeCandidates} tone="success" />
        <MetricCard label="Interviews Pending" value={data.interviewsPending} tone="warning" />
        <MetricCard label="Offers Pending" value={data.offersPending} tone="violet" />
        <MetricCard label="Offers Released" value={data.offersReleased} tone="info" />
        <MetricCard label="Hires / Joined" value={data.hires} tone="success" />
        <MetricCard label="Avg. Time to Hire" value={data.averageTimeToHireDays ?? '—'} note="days" tone="neutral" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border p-4">
          <h2 className="mb-3 font-semibold">Hiring Pipeline</h2>
          <div className="space-y-2">
            {data.pipeline.map((row) => (
              <div key={row.stage} className="grid grid-cols-[140px_1fr_80px] items-center gap-2 text-sm">
                <span>{row.stage}</span>
                <div className="h-2 rounded bg-muted">
                  <div className="h-2 rounded bg-primary" style={{ width: `${(row.count / max) * 100}%` }} />
                </div>
                <span className="text-right text-muted-foreground">{row.count}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-xl border p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Recent Job Requisitions</h2>
            <Link className="text-sm text-primary" to={`${ATS_BASE}/jobs`}>View all</Link>
          </div>
          <ul className="divide-y">
            {data.recentJobs.map((job) => (
              <li key={job.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <div className="font-medium">{job.title}</div>
                  <div className="text-muted-foreground">{job.jobCode}</div>
                </div>
                <StatusBadge label={job.status} tone={toneFor(job.status)} />
              </li>
            ))}
            {data.recentJobs.length === 0 && <li className="py-4 text-sm text-muted-foreground">No requisitions yet.</li>}
          </ul>
        </section>
      </div>
      <section className="rounded-xl border p-4">
        <h2 className="mb-2 font-semibold">Recruitment Tasks</h2>
        <ul className="space-y-2 text-sm">
          {data.tasks.length === 0 && <li className="text-muted-foreground">No pending recruitment tasks.</li>}
          {data.tasks.map((task) => <li key={task}>{task}</li>)}
        </ul>
      </section>
    </PageShell>
  );
}
