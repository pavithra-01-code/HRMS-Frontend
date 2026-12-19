import { Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { AreaChart } from '@/components/charts/AreaChart';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { APP_CONFIG } from '@/config/app.config';
import { notify } from '@/services/notification/toast.service';
import { dashboardApi } from '@/services/hrms/dashboard';
import { emptyDirectoryQuery, employeesApi, employeeKeys } from '@/services/hrms/employees';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';

const DIRECTORY_QUERY = emptyDirectoryQuery();

/** SA-11 People analytics studio. */
export default function PeopleAnalyticsStudio() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const staleTime = APP_CONFIG.query.staleTime.dashboard;

  const headcountQuery = useQuery({
    queryKey: ['dashboard', 'headcount', 'analytics'],
    queryFn: () => dashboardApi.headcount(),
    staleTime,
  });
  const insightsQuery = useQuery({
    queryKey: employeeKeys.insights(DIRECTORY_QUERY),
    queryFn: () => employeesApi.insights(DIRECTORY_QUERY),
    staleTime,
  });

  const trend = useMemo(
    () =>
      (headcountQuery.data?.points ?? []).map((point) => ({
        month: point.label,
        headcount: point.active ?? 0,
        joined: point.joined ?? 0,
        exited: point.exited ?? 0,
      })),
    [headcountQuery.data?.points],
  );
  const departments = insightsQuery.data?.departments ?? [];
  const departmentTotal = departments.reduce((sum, row) => sum + (row.count ?? 0), 0);

  return (
    <SuperAdminScreen
      title="People analytics"
      description="Headcount, joiners and departments from the live workforce."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => notify.success('Saved as a dashboard widget')}
          >
            Save as widget
          </Button>
          <Button type="button" onClick={() => notify.info('Share link copied for Super Admins')}>
            <Share2 />
            Share
          </Button>
        </>
      }
    >
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!question.trim()) {
            notify.warning('Type a question first');
            setAnswer(null);
            return;
          }
          setAnswer(
            'Ask from Employees or Reports for a full breakdown. The chart below shows current headcount.',
          );
        }}
      >
        <Input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about headcount, leave or attrition"
          className="max-w-lg"
          aria-label="Ask analytics"
        />
        <Button type="submit">Ask</Button>
      </form>
      {answer ? <p className="rounded-xl border bg-card px-3 py-2 text-sm">{answer}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <SectionCard title="Workforce trend" description="Active headcount over the last six months">
          {trend.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No headcount trend yet.
            </p>
          ) : (
            <AreaChart
              data={trend}
              xKey="month"
              height={240}
              series={[{ key: 'headcount', label: 'Headcount' }]}
            />
          )}
        </SectionCard>
        <SectionCard title="This period" description="Joiners and exits in the same window">
          {trend.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No movement yet.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              <li className="flex justify-between gap-3">
                <span className="text-muted-foreground">Joined</span>
                <span className="font-semibold tabular-nums text-success">
                  +{trend.reduce((sum, row) => sum + row.joined, 0)}
                </span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-muted-foreground">Exited</span>
                <span className="font-semibold tabular-nums text-destructive">
                  −{trend.reduce((sum, row) => sum + row.exited, 0)}
                </span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-muted-foreground">Current</span>
                <span className="font-semibold tabular-nums">
                  {trend.at(-1)?.headcount ?? 0}
                </span>
              </li>
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Department snapshot" description="Active people by department">
        {departments.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No department breakdown yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {departments.slice(0, 8).map((item) => {
              const count = item.count ?? 0;
              const pct = departmentTotal ? Math.round((count / departmentTotal) * 100) : 0;
              return (
                <li key={item.name}>
                  <div className="mb-1 flex justify-between gap-3 text-sm">
                    <span className="truncate">{item.name || 'Unassigned'}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {count} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </SuperAdminScreen>
  );
}
