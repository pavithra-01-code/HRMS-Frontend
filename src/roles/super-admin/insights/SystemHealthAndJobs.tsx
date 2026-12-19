import { Activity, Cpu, ListOrdered, Play, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { BarChart } from '@/components/charts/BarChart';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  DirectorySortableHead,
  DirectoryTableSearch,
  DirectoryTableToolbar,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  useClientSort,
} from '@/components/tables/directoryTable';
import { notify } from '@/services/notification/toast.service';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

const HOURS = [
  { hour: '08', requests: 420 },
  { hour: '09', requests: 880 },
  { hour: '10', requests: 1240 },
  { hour: '11', requests: 980 },
  { hour: '12', requests: 760 },
  { hour: '13', requests: 640 },
  { hour: '14', requests: 910 },
];

const SERVICES: { name: string; detail: string; status: string; tone: StatusTone }[] = [
  { name: 'API', detail: 'p95 180 ms', status: 'Healthy', tone: 'success' },
  { name: 'Email', detail: 'Queue delay 6 min', status: 'Degraded', tone: 'warning' },
  { name: 'Workers', detail: '14 of 16 busy', status: 'Busy', tone: 'info' },
  { name: 'Database', detail: 'CPU 41%', status: 'Healthy', tone: 'success' },
];

interface Job {
  name: string;
  status: string;
  tone: StatusTone;
  when: string;
}

const JOBS: Job[] = [];

/** SA-14 System health and jobs. */
export default function SystemHealthAndJobs() {
  const [jobs, setJobs] = useState(JOBS);
  const [jobSearch, setJobSearch] = useState('');

  const filteredJobs = jobs.filter((job) =>
    job.name.toLowerCase().includes(jobSearch.trim().toLowerCase()),
  );
  const {
    sortedRows: sortedJobs,
    toggle: toggleJobSort,
    sortedDir: jobSortDir,
  } = useClientSort(filteredJobs, (row, columnId) => {
    if (columnId === 'status') return row.status;
    if (columnId === 'when') return row.when;
    return row.name;
  });

  return (
    <SuperAdminScreen
      title="System health & jobs"
      description="Latency, queues and the background work running for every company."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              notify.info('Status page', 'All public regions are up except email delay.')
            }
          >
            Status page
          </Button>
          <Button
            type="button"
            onClick={() => {
              setJobs((current) => [
                { name: 'Manual health check', status: 'Running', tone: 'info', when: 'Just now' },
                ...current,
              ]);
              notify.success('Job started');
            }}
          >
            <Play />
            Run job
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="API latency"
          value="180 ms"
          footnote="p95, last hour"
          icon={Activity}
        />
        <SuperAdminStat
          label="Error rate"
          value="0.02%"
          footnote="5xx responses"
          icon={TriangleAlert}
          tone="success"
        />
        <SuperAdminStat
          label="Queue depth"
          value="12"
          footnote="Waiting jobs"
          icon={ListOrdered}
          tone="warning"
        />
        <SuperAdminStat
          label="CPU"
          value="41%"
          footnote="Database primary"
          icon={Cpu}
          tone="info"
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(280px,1fr)_minmax(0,1.4fr)]">
        <SectionCard title="Services">
          <ul className="space-y-2">
            {SERVICES.map((service) => (
              <li
                key={service.name}
                className="flex items-center gap-3 rounded-lg border px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{service.name}</p>
                  <p className="text-xs text-muted-foreground">{service.detail}</p>
                </div>
                <StatusBadge label={service.status} tone={service.tone} />
              </li>
            ))}
          </ul>
        </SectionCard>
        <SectionCard title="Requests" description="Hourly, today">
          <BarChart
            data={HOURS}
            xKey="hour"
            series={[{ key: 'requests', label: 'Requests' }]}
            height={220}
          />
        </SectionCard>
      </div>
      <SectionCard title="Background jobs">
        <DirectoryTableToolbar>
          <DirectoryTableSearch onSearch={setJobSearch} placeholder="Search jobs" />
        </DirectoryTableToolbar>
        <Table>
          <TableHeader>
            <TableRow>
              <DirectorySortableHead
                label="Job"
                sorted={jobSortDir('name')}
                onSort={() => toggleJobSort('name')}
              />
              <DirectorySortableHead
                label="Status"
                sorted={jobSortDir('status')}
                onSort={() => toggleJobSort('status')}
              />
              <DirectorySortableHead
                label="When"
                sorted={jobSortDir('when')}
                onSort={() => toggleJobSort('when')}
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedJobs.map((job) => (
              <TableRow key={`${job.name}-${job.when}`}>
                <TableCell className="font-medium">{job.name}</TableCell>
                <TableCell>
                  <StatusBadge label={job.status} tone={job.tone} />
                </TableCell>
                <TableCell>{job.when}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SectionCard>
    </SuperAdminScreen>
  );
}
