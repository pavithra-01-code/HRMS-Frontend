import { createColumnHelper } from '@tanstack/react-table';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import {
  CalendarClock,
  Download,
  ExternalLink,
  FileBarChart,
  Loader2,
  ShieldCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import {
  REPORT_CATEGORY_META,
  REPORT_CATEGORY_OPTIONS,
  type ReportCategory,
} from '../constants/reports.constants';
import type { ReportDefinition } from '../types/reports.types';

const CATEGORY_ICONS: Record<ReportCategory, LucideIcon> = {
  WORKFORCE: Users,
  PAYROLL: Wallet,
  TIME: CalendarClock,
  COMPLIANCE: ShieldCheck,
};

/** Reports run within this many days count as recently run. */
const RECENT_RUN_DAYS = 30;

const LAST_RUN_OPTIONS: Option[] = [
  { value: 'RECENT', label: `Last ${RECENT_RUN_DAYS} days` },
  { value: 'OLDER', label: `Over ${RECENT_RUN_DAYS} days ago` },
  { value: 'NEVER', label: 'Never run' },
];

function lastRunBucket(report: ReportDefinition, today: Date) {
  if (!report.lastRunAt) return 'NEVER';
  return differenceInCalendarDays(today, parseISO(report.lastRunAt)) <= RECENT_RUN_DAYS
    ? 'RECENT'
    : 'OLDER';
}

const column = createColumnHelper<ReportDefinition>();

interface ReportLibraryProps {
  reports: readonly ReportDefinition[];
  runningKey?: string;
  onRun: (report: ReportDefinition) => void;
}

export function ReportLibrary({ reports, runningKey, onRun }: ReportLibraryProps) {
  const format = useFormatters();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [category, setCategory] = useState<string>();
  const [lastRun, setLastRun] = useState<string>();

  const today = new Date();
  const needle = query.trim().toLowerCase();
  const visible = reports.filter(
    (report) =>
      (!category || report.category === category) &&
      (!lastRun || lastRunBucket(report, today) === lastRun) &&
      `${report.title} ${report.description}`.toLowerCase().includes(needle),
  );

  const columns = useMemo(
    () => [
      column.accessor('title', {
        header: 'Report',
        meta: { label: 'Report' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const Icon = CATEGORY_ICONS[original.category];
          return (
            <span className="flex min-w-52 items-start gap-3 sm:min-w-72">
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-lg',
                  TONE_STYLES[REPORT_CATEGORY_META[original.category].tone].soft,
                )}
              >
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold">{original.title}</span>
                <span className="mt-0.5 line-clamp-2 max-w-lg text-xs whitespace-normal text-muted-foreground">
                  {original.description}
                </span>
              </span>
            </span>
          );
        },
      }),
      column.accessor((report) => REPORT_CATEGORY_META[report.category].label, {
        id: 'category',
        header: 'Category',
        meta: { label: 'Category' },
        cell: ({ row: { original } }) => {
          const meta = REPORT_CATEGORY_META[original.category];
          return <StatusBadge tone={meta.tone} label={meta.label} dot={false} />;
        },
      }),
      column.accessor((report) => report.lastRunAt ?? '', {
        id: 'lastRunAt',
        header: 'Last run',
        meta: { label: 'Last run', cellClassName: 'whitespace-nowrap' },
        cell: ({ row: { original } }) =>
          original.lastRunAt ? (
            <span className="text-[13px]">{format.date(original.lastRunAt)}</span>
          ) : (
            <span className="text-xs text-muted-foreground">Never run</span>
          ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row: { original } }) => {
          const running = runningKey === original.key;
          return (
            <span className="inline-flex items-center justify-end gap-2">
              {original.href ? (
                <Button size="sm" variant="ghost" asChild>
                  <Link
                    to={original.href}
                    aria-label={`Open ${original.title} in module`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ExternalLink aria-hidden />
                    Open
                  </Link>
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                disabled={running}
                aria-label={`Run ${original.title} and download CSV`}
                onClick={(event) => {
                  event.stopPropagation();
                  onRun(original);
                }}
              >
                {running ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
                Run
              </Button>
            </span>
          );
        },
      }),
    ],
    [format, runningKey, onRun],
  );

  return (
    <section aria-labelledby="report-library-title" className="min-w-0 space-y-3">
      <div className="space-y-1">
        <h2 id="report-library-title" className="text-base font-semibold">
          Report library
        </h2>
        <p className="text-[13px] text-muted-foreground">
          Standard reports, generated from live data and downloaded as CSV
        </p>
      </div>
      <DataTable
        columns={columns}
        data={visible}
        getRowId={(report) => report.key}
        empty={
          <EmptyState
            icon={FileBarChart}
            title="No reports match"
            description="Clear the search or filters to see every report."
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={
              <SearchInput
                key={searchKey}
                onSearch={setQuery}
                placeholder="Search reports, charts, graphs, tools…"
              />
            }
            filters={
              <FilterPanel
                activeCount={[category, lastRun].filter(Boolean).length}
                onReset={() => {
                  setCategory(undefined);
                  setLastRun(undefined);
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                <FilterSelect
                  label="Categories"
                  value={category}
                  options={REPORT_CATEGORY_OPTIONS}
                  onChange={setCategory}
                />
                <FilterSelect
                  label="Last runs"
                  value={lastRun}
                  options={LAST_RUN_OPTIONS}
                  onChange={setLastRun}
                />
              </FilterPanel>
            }
          />
        )}
      />
    </section>
  );
}
