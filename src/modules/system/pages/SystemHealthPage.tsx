import { Activity, Gauge, Layers, ListX, RefreshCw } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import { IncidentTimelineCard } from '../components/IncidentTimelineCard';
import { JobRunSheet } from '../components/JobRunSheet';
import { JobsTable } from '../components/JobsTable';
import { ResponseTimeCard } from '../components/ResponseTimeCard';
import { ServiceStatusGrid } from '../components/ServiceStatusGrid';
import {
  FAILED_WINDOW_HOURS,
  LATENCY_SERVICE_KEY,
  LATENCY_WARN_MS,
  QUEUE_WARN_DEPTH,
  SERVICE_STATUS_META,
  SYSTEM_ROUTES,
  UPTIME_SLA,
  UPTIME_WINDOW_DAYS,
} from '../constants/system.constants';
import { useRetryJob, useRunJob, useSystemHealth, useToggleJobPause } from '../hooks/useSystem';
import type { BackgroundJob } from '../types/system.types';
import { averageUptime, overallStatus, recentFailures, uptimeTone } from '../utils/systemHealth';

/** SA-14: platform service health, API latency, background jobs and incidents. */
export default function SystemHealthPage() {
  const title = useNavItemLabel(SYSTEM_ROUTES.health, 'System Health & Jobs');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.SYSTEM.MANAGE);
  const health = useSystemHealth();
  const { mutate: runJob, isPending: starting } = useRunJob();
  const { mutate: retryJob, isPending: retrying } = useRetryJob();
  const { mutate: togglePause } = useToggleJobPause();
  const [openJobId, setOpenJobId] = useState<string | null>(null);

  const data = health.data;
  const services = data?.services ?? [];
  const status = overallStatus(services);
  const uptime = averageUptime(services);
  const api = services.find((service) => service.key === LATENCY_SERVICE_KEY);
  const failures = recentFailures(
    data?.jobs ?? [],
    FAILED_WINDOW_HOURS,
    data ? new Date(data.checkedAt) : new Date(),
  );
  const queues = data?.queues ?? [];
  const queueDepth = queues.reduce((total, queue) => total + queue.depth, 0);
  const openJob = data?.jobs.find((job) => job.id === openJobId) ?? null;

  const onOpen = useCallback((job: BackgroundJob) => setOpenJobId(job.id), []);
  const onRun = useCallback((job: BackgroundJob) => runJob(job), [runJob]);
  const onRetry = useCallback((job: BackgroundJob) => retryJob(job), [retryJob]);
  const onTogglePause = useCallback((job: BackgroundJob) => togglePause(job), [togglePause]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Live status of platform services, API latency and scheduled background jobs."
        actions={
          <>
            {data && (
              <div className="flex flex-col items-end gap-0.5">
                <StatusBadge
                  tone={SERVICE_STATUS_META[status].tone}
                  label={SERVICE_STATUS_META[status].summary}
                />
                <span className="text-xs text-muted-foreground">
                  Checked {format.time(data.checkedAt)}
                </span>
              </div>
            )}
            <Button
              variant="outline"
              disabled={health.isFetching}
              onClick={() => void health.refetch()}
            >
              <RefreshCw className={cn(health.isFetching && 'animate-spin')} aria-hidden />
              Refresh
            </Button>
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label={`Uptime (${UPTIME_WINDOW_DAYS}d)`}
          value={`${uptime}%`}
          icon={Activity}
          tone={uptimeTone(uptime)}
          footnote={`Average of ${services.length} services · SLA ${UPTIME_SLA}%`}
        />
        <KpiCard
          label="API p95 latency"
          value={api ? `${api.latencyP95Ms} ms` : '—'}
          icon={Gauge}
          tone={api && api.latencyP95Ms > LATENCY_WARN_MS ? 'warning' : 'primary'}
          footnote={`Flagged above ${LATENCY_WARN_MS} ms`}
        />
        <KpiCard
          label={`Failed jobs (${FAILED_WINDOW_HOURS}h)`}
          value={String(failures.failures)}
          icon={ListX}
          tone={failures.failures ? 'danger' : 'success'}
          footnote={
            failures.failures
              ? `Across ${failures.affected} ${failures.affected === 1 ? 'job' : 'jobs'}`
              : 'Every run succeeded'
          }
        />
        <KpiCard
          label="Queue depth"
          value={format.number(queueDepth)}
          icon={Layers}
          tone={queueDepth > QUEUE_WARN_DEPTH ? 'warning' : 'info'}
          footnote={
            queues.map((queue) => `${queue.name} ${format.number(queue.depth)}`).join(' · ') ||
            'No queues reported'
          }
        />
      </StatGrid>

      <QueryState query={health} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <>
            <section aria-labelledby="services-heading" className="space-y-3">
              <h2 id="services-heading" className="text-base font-semibold">
                Services
              </h2>
              <ServiceStatusGrid services={loaded.services} />
            </section>

            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
              <ResponseTimeCard points={loaded.responseTimes} />
              <IncidentTimelineCard events={loaded.timeline} />
            </div>

            <section aria-labelledby="jobs-heading" className="min-w-0 space-y-3">
              <div>
                <h2 id="jobs-heading" className="text-base font-semibold">
                  Background jobs
                </h2>
                <p className="text-[13px] text-muted-foreground">
                  Times are shown in your time zone. Pausing skips scheduled runs; you can still run
                  a paused job by hand.
                </p>
              </div>
              <JobsTable
                jobs={loaded.jobs}
                onOpen={onOpen}
                onRun={onRun}
                onRetry={onRetry}
                onTogglePause={onTogglePause}
              />
            </section>
          </>
        )}
      </QueryState>

      <JobRunSheet
        job={openJob}
        canManage={canManage}
        pending={starting || retrying}
        onOpenChange={(open) => !open && setOpenJobId(null)}
        onRun={onRun}
        onRetry={onRetry}
      />
    </PageTransition>
  );
}
