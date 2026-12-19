import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Download,
  Mail,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { MetricCard } from '@/components/common/MetricCard';
import { PageShell } from '@/components/common/PageShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { atsApi, type AtsReport } from '@/services/hrms/ats';

import {
  AtsReportsDrilldownDrawer,
  type AtsReportsDrilldownState,
} from './AtsReportsDrilldownDrawer';
import { toneFor } from './AtsShell';

type TabKey = 'overview' | 'jobs' | 'sources' | 'timeline' | 'interviews' | 'offers' | 'tth';

const SOURCE_COLORS = ['#eab308', '#38bdf8', '#34d399', '#f97316', '#a78bfa'];

/** Readable tooltip; transparent cursor kills the full-column white hover band. */
const CHART_TOOLTIP_PROPS = {
  shared: false,
  // Transparent fill (not only `false`) — Recharts BarChart still paints an axis band otherwise.
  cursor: { fill: 'transparent', stroke: 'none' },
  contentStyle: {
    borderRadius: 12,
    border: '1px solid var(--border)',
    background: 'var(--card)',
    color: 'var(--foreground)',
    boxShadow: '0 8px 24px rgb(0 0 0 / 18%)',
  },
  labelStyle: {
    color: 'var(--foreground)',
    fontWeight: 600,
    marginBottom: 4,
  },
  itemStyle: {
    color: 'var(--foreground)',
  },
};

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - 1);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export default function AtsReportsPage() {
  const [params, setParams] = useSearchParams();
  const tab = ((params.get('tab') as TabKey) || 'overview') as TabKey;
  const initial = defaultRange();
  const [from, setFrom] = useState(params.get('from') || initial.from);
  const [to, setTo] = useState(params.get('to') || initial.to);
  const [drawer, setDrawer] = useState<AtsReportsDrilldownState | null>(null);

  const report = useQuery({
    queryKey: ['ats', 'reports', from, to],
    queryFn: () => atsApi.reports(from, to),
  });
  const data = report.data;
  const trends = data?.trends;

  const openSource = (name: string) => {
    if (!name) return;
    setDrawer({ kind: 'source', focus: name, from, to });
  };
  const openFunnel = (stage: string) => {
    if (!stage) return;
    setDrawer({ kind: 'funnel', focus: stage, from, to });
  };
  const openTimeline = (stage: string, days?: number) => {
    if (!stage) return;
    setDrawer({
      kind: 'timeline',
      focus: stage,
      from,
      to,
      detail: days == null ? undefined : `Avg ${days} days`,
    });
  };

  const funnelChart = useMemo(() => {
    const rows = data?.funnel ?? [];
    const top = Math.max(1, ...rows.map((row) => row.count));
    return rows.map((row) => ({
      ...row,
      pct: Math.round((row.count / top) * 100),
      width: Math.max(8, Math.round((row.count / top) * 100)),
    }));
  }, [data?.funnel]);

  const sourceChart = useMemo(() => {
    const total = Math.max(1, (data?.sources ?? []).reduce((sum, row) => sum + row.count, 0));
    return (data?.sources ?? []).map((row, index) => ({
      name: row.source,
      value: row.count,
      percent: Math.round((row.count / total) * 100),
      color: SOURCE_COLORS[index % SOURCE_COLORS.length],
    }));
  }, [data?.sources]);

  const timelineChart = useMemo(
    () => (data?.stageTimeline ?? []).map((row) => ({ stage: row.stage, days: row.averageDays })),
    [data?.stageTimeline],
  );

  const setTab = (next: TabKey) => {
    const copy = new URLSearchParams(params);
    copy.set('tab', next);
    setParams(copy, { replace: true });
  };

  const applyDates = () => {
    const copy = new URLSearchParams(params);
    copy.set('from', from);
    copy.set('to', to);
    setParams(copy, { replace: true });
    void report.refetch();
  };

  return (
    <PageShell
      title="ATS Reports & Analytics"
      description="Analyze recruitment performance, hiring progress, sources and time-to-hire."
      lead={<p className="text-xs text-muted-foreground">HRMS 2.0 / Recruitment / ATS Reports</p>}
      actions={(
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <Label className="text-xs">From</Label>
            <Input className="mt-1" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </div>
          <div>
            <Label className="text-xs">To</Label>
            <Input className="mt-1" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </div>
          <Button variant="outline" onClick={applyDates}>Apply</Button>
          <Button onClick={() => exportCsv(data)}>
            <Download className="mr-1 h-4 w-4" />
            Export Report
          </Button>
        </div>
      )}
    >
      <Tabs value={tab} onValueChange={(value) => setTab(value as TabKey)}>
        <TabsList variant="soft" className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="jobs">Job ID Reports</TabsTrigger>
          <TabsTrigger value="sources">Source Reports</TabsTrigger>
          <TabsTrigger value="timeline">Stage Timeline</TabsTrigger>
          <TabsTrigger value="interviews">Interview Reports</TabsTrigger>
          <TabsTrigger value="offers">Offer Reports</TabsTrigger>
          <TabsTrigger value="tth">Time to Hire</TabsTrigger>
        </TabsList>
      </Tabs>

      {report.isLoading || !data ? <LoadingState label="Loading ATS analytics…" /> : (
        <>
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            <MetricCard
              label="Job IDs (Open)"
              value={data.openJobs}
              icon={<Briefcase className="h-4 w-4" />}
              tone="info"
              note={trendNote(trends?.openJobsDelta, 'vs last period', false)}
            />
            <MetricCard
              label="Total Applicants"
              value={data.applicants}
              icon={<Users className="h-4 w-4" />}
              tone="info"
              note={trendNote(trends?.applicantsDeltaPercent, '% vs last period', true)}
            />
            <MetricCard
              label="Interviews Conducted"
              value={data.interviews}
              icon={<CalendarClock className="h-4 w-4" />}
              tone="warning"
              note={trendNote(trends?.interviewsDeltaPercent, '% vs last period', true)}
            />
            <MetricCard
              label="Offers Released"
              value={data.offersReleased}
              icon={<Mail className="h-4 w-4" />}
              tone="info"
              note={trendNote(trends?.offersDeltaPercent, '% vs last period', true)}
            />
            <MetricCard
              label="Hires / Joined"
              value={data.hires}
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="success"
              note={trendNote(trends?.hiresDeltaPercent, '% vs last period', true)}
            />
            <MetricCard
              label="Avg. Time to Hire"
              value={data.averageTimeToHireDays ?? '—'}
              icon={<CalendarClock className="h-4 w-4" />}
              tone="info"
              note={data.averageTimeToHireDays == null
                ? 'days'
                : trends?.timeToHireDeltaDays == null
                  ? 'days'
                  : `${trends.timeToHireDeltaDays <= 0 ? '' : '+'}${trends.timeToHireDeltaDays} days vs last period`}
            />
          </div>

          {(tab === 'overview' || tab === 'sources' || tab === 'timeline') && (
            // One column per visible card, so a tab with fewer cards uses the full width
            // instead of leaving empty columns beside them.
            <div
              className={`grid items-start gap-4 ${
                tab === 'overview' ? 'xl:grid-cols-3' : tab === 'timeline' ? 'xl:grid-cols-2' : ''
              }`}
            >
              {(tab === 'overview' || tab === 'timeline') && (
                <section className="rounded-xl border p-4 xl:col-span-1">
                  <h2 className="mb-3 font-semibold">Hiring Funnel</h2>
                  <div className="space-y-2">
                    {funnelChart.map((row) => (
                      <button
                        key={row.stage}
                        type="button"
                        className="block w-full cursor-pointer rounded-md px-1 py-1 text-left text-sm transition-colors hover:bg-muted/60 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => openFunnel(row.stage)}
                        aria-label={`Open ${row.stage} funnel applicants`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span>{row.stage}</span>
                          <span className="text-muted-foreground">{row.count} · {row.pct}%</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${row.width}%` }} />
                        </div>
                      </button>
                    ))}
                    {funnelChart.length === 0 && <p className="text-sm text-muted-foreground">No funnel data in range.</p>}
                  </div>
                </section>
              )}

              {(tab === 'overview' || tab === 'sources') && (
                <section className="rounded-xl border p-4 sm:p-5">
                  <div className="mb-4 flex items-baseline justify-between gap-3">
                    <h2 className="font-semibold">Applicants by Source</h2>
                    {sourceChart.length > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {sourceChart.length} source{sourceChart.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  {sourceChart.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No applications in range.</p>
                  ) : (
                    // Sources tab: chart beside a two-column breakdown. Overview (narrow card): stacked.
                    <div
                      className={`grid items-center gap-6 ${
                        tab === 'sources' ? 'md:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10' : ''
                      }`}
                    >
                      <div
                        className={`relative mx-auto ${tab === 'sources' ? 'size-60' : 'size-44'}`}
                      >
                        {/* Total in the middle of the ring. */}
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-2xl font-semibold tabular-nums">{data.applicants}</span>
                          <span className="text-xs text-muted-foreground">Applicants</span>
                        </div>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={sourceChart}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="66%"
                              outerRadius="96%"
                              paddingAngle={2}
                              className="cursor-pointer"
                              onClick={(_, index) => {
                                const row = sourceChart[index];
                                if (row?.name) openSource(row.name);
                              }}
                            >
                              {sourceChart.map((row) => (
                                <Cell
                                  key={row.name}
                                  fill={row.color}
                                  className="cursor-pointer outline-none"
                                  onClick={() => openSource(row.name)}
                                />
                              ))}
                            </Pie>
                            <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(value) => [`${value}`, 'Applicants']} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <ul
                        className={`grid gap-2 text-sm ${tab === 'sources' ? 'sm:grid-cols-2 sm:gap-3' : ''}`}
                      >
                        {sourceChart.map((row) => (
                          <li key={row.name}>
                            <button
                              type="button"
                              className="w-full cursor-pointer rounded-lg border px-3 py-2.5 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                              onClick={() => openSource(row.name)}
                            >
                              <span className="flex items-center gap-2">
                                <span className="size-2.5 shrink-0 rounded-full" style={{ background: row.color }} />
                                <span className="min-w-0 flex-1 truncate font-medium" title={row.name}>
                                  {row.name}
                                </span>
                                <span className="shrink-0 tabular-nums">{row.value}</span>
                                <span className="w-10 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                                  {row.percent}%
                                </span>
                              </span>
                              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                                <span
                                  className="block h-full rounded-full"
                                  style={{ width: `${row.percent}%`, background: row.color }}
                                />
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {(tab === 'overview' || tab === 'timeline') && (
                <section className="rounded-xl border p-4">
                  <h2 className="mb-3 font-semibold">Stage-wise Timeline</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={timelineChart} margin={{ top: 8, right: 8, left: 0, bottom: 24 }}>
                        <XAxis dataKey="stage" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={50} />
                        <YAxis tick={{ fontSize: 11 }} unit="d" />
                        <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(value) => [`${value} days`, 'Avg']} />
                        <Bar
                          dataKey="days"
                          fill="var(--primary)"
                          radius={[6, 6, 0, 0]}
                          style={{ cursor: 'pointer' }}
                          activeBar={{ fill: 'var(--primary)', opacity: 0.85 }}
                          onClick={(entry) => {
                            const row =
                              (entry as { payload?: { stage?: string; days?: number } })?.payload
                              ?? (entry as { stage?: string; days?: number });
                            if (row?.stage) openTimeline(row.stage, row.days);
                          }}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              )}
            </div>
          )}

          {(tab === 'overview' || tab === 'jobs') && (
            // Full-width summary; IDs, headings and numbers stay on one line so every row has the same height.
            <section className="overflow-x-auto rounded-xl border">
              <div className="border-b px-4 py-3 font-semibold">Job-wise Hiring Summary</div>
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    {(
                      [
                        ['Job ID', 'left'],
                        ['Role / Designation', 'left'],
                        ['Positions', 'right'],
                        ['Applicants', 'right'],
                        ['Hired', 'right'],
                        ['Conversion', 'right'],
                        ['Status', 'left'],
                      ] as const
                    ).map(([head, align]) => (
                      <th
                        key={head}
                        className={`whitespace-nowrap px-4 py-2.5 font-semibold ${align === 'right' ? 'text-right' : ''}`}
                      >
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.jobs.map((job) => (
                    <tr key={job.jobCode} className="border-t align-middle">
                      <td className="whitespace-nowrap px-4 py-2.5 text-primary">{job.jobCode}</td>
                      <td className="min-w-48 px-4 py-2.5">{job.title}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{job.openings}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{job.applicants}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{job.hired}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{(job.conversionPercent ?? 0).toFixed(1)}%</td>
                      <td className="whitespace-nowrap px-4 py-2.5"><StatusBadge label={job.status} tone={toneFor(job.status)} /></td>
                    </tr>
                  ))}
                  {data.jobs.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No jobs to summarize.</td></tr>
                  )}
                </tbody>
              </table>
            </section>
          )}

          {tab === 'interviews' && (
            <section className="rounded-xl border p-4">
              <h2 className="mb-3 font-semibold">Interview Reports</h2>
              <div className="grid gap-3 md:grid-cols-3">
                <MetricCard label="Interviews in range" value={data.interviews} tone="info" />
                <MetricCard label="Pending feedback (overdue)" value={data.pendingFeedback ?? 0} tone="warning" />
                <MetricCard label="Funnel at L1+" value={(data.funnel.find((row) => row.stage.includes('L1'))?.count ?? 0)} />
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Use Interview Management for schedule detail, panel load and overdue feedback actions.
              </p>
            </section>
          )}

          {tab === 'offers' && (
            <section className="rounded-xl border p-4">
              <h2 className="mb-3 font-semibold">Offer Reports</h2>
              <div className="grid gap-3 md:grid-cols-3">
                <MetricCard label="Offers released" value={data.offersReleased} tone="info" />
                <MetricCard label="Hires / joined" value={data.hires} tone="success" />
                <MetricCard
                  label="Offer → hire conversion"
                  value={data.offersReleased > 0 ? `${Math.round((data.hires / data.offersReleased) * 100)}%` : '—'}
                />
              </div>
            </section>
          )}

          {tab === 'tth' && (
            <section className="rounded-xl border p-4">
              <h2 className="mb-3 font-semibold">Time to Hire</h2>
              <div className="grid gap-3 md:grid-cols-2">
                <MetricCard
                  label="Average time to hire"
                  value={data.averageTimeToHireDays ?? '—'}
                  note="days"
                  tone="info"
                />
                <MetricCard
                  label="Change vs previous period"
                  value={trends?.timeToHireDeltaDays ?? '—'}
                  note="days (negative is improvement)"
                  tone="success"
                />
              </div>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timelineChart}>
                    <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                    <YAxis unit="d" tick={{ fontSize: 11 }} />
                    <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(value) => [`${value} days`, 'Avg']} />
                    <Bar
                      dataKey="days"
                      fill="var(--primary)"
                      radius={[6, 6, 0, 0]}
                      style={{ cursor: 'pointer' }}
                      activeBar={{ fill: 'var(--primary)', opacity: 0.85 }}
                      onClick={(entry) => {
                        const row =
                          (entry as { payload?: { stage?: string; days?: number } })?.payload
                          ?? (entry as { stage?: string; days?: number });
                        if (row?.stage) openTimeline(row.stage, row.days);
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          <AtsReportsDrilldownDrawer
            key={drawer ? `${drawer.kind}:${drawer.focus}:${drawer.from}:${drawer.to}` : 'closed'}
            drawer={drawer}
            onClose={() => setDrawer(null)}
          />
        </>
      )}
    </PageShell>
  );
}

function trendNote(value: number | null | undefined, suffix: string, isPercent: boolean) {
  if (value == null) return undefined;
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value}${isPercent ? '' : ''} ${suffix}`.trim();
}

function exportCsv(data: AtsReport | undefined) {
  if (!data) return;
  const lines = [
    'Section,Key,Value',
    `KPI,OpenJobs,${data.openJobs}`,
    `KPI,Applicants,${data.applicants}`,
    `KPI,Interviews,${data.interviews}`,
    `KPI,OffersReleased,${data.offersReleased}`,
    `KPI,Hires,${data.hires}`,
    `KPI,AvgTimeToHireDays,${data.averageTimeToHireDays ?? ''}`,
    ...data.funnel.map((row) => `Funnel,${escapeCsv(row.stage)},${row.count}`),
    ...data.sources.map((row) => `Source,${escapeCsv(row.source)},${row.count}`),
    ...data.stageTimeline.map((row) => `Timeline,${escapeCsv(row.stage)},${row.averageDays}`),
    ...data.jobs.map((job) =>
      `Job,${escapeCsv(job.jobCode)},${escapeCsv(job.title)}|openings=${job.openings}|applicants=${job.applicants}|hired=${job.hired}|conversion=${job.conversionPercent ?? 0}|status=${job.status}`),
    ...data.insights.map((insight, index) => `Insight,${index + 1},${escapeCsv(insight)}`),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ats-report.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function escapeCsv(value: string) {
  if (value.includes(',') || value.includes('"')) return `"${value.replaceAll('"', '""')}"`;
  return value;
}
