import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

import { ExportMenu } from '@/components/common/ExportMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';
import type { ExportColumn } from '@/utils/export/export.types';
import { exportPdf } from '@/utils/export/exportPdf';
import { exportXlsx } from '@/utils/export/exportXlsx';

import {
  FILING_STATE_META,
  FILING_TYPE_META,
  FILING_VIEW_LABELS,
  FILING_VIEWS,
  type FilingState,
  type FilingView,
} from '../constants/reports.constants';
import type { Filing } from '../types/reports.types';
import { byFilingUrgency, daysUntil, filingState, inFilingView } from '../utils/reportStats';

const TITLE = 'Statutory compliance calendar';

const DATE_TILE: Record<FilingState, string> = {
  OVERDUE: 'bg-destructive/12 text-destructive',
  DUE_SOON: 'bg-warning/15 text-warning',
  UPCOMING: 'bg-primary/10 text-primary',
  FILED: 'bg-success/12 text-success',
};

interface ComplianceCalendarProps {
  filings: readonly Filing[];
  onFile: (filing: Filing) => void;
}

export function ComplianceCalendar({ filings, onFile }: ComplianceCalendarProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const canFile = can(PERMISSIONS.PAYROLL.PROCESS);
  const [view, setView] = useState<FilingView>('ALL');
  const today = new Date();
  const visible = filings.filter((filing) => inFilingView(filing, view)).sort(byFilingUrgency);

  const dueLabel = (filing: Filing, state: FilingState) => {
    const days = daysUntil(filing, today);
    if (state === 'OVERDUE') return `${-days}d overdue`;
    if (days === 0) return 'Due today';
    return `In ${days}d`;
  };

  const filename = `compliance-calendar-${view.toLowerCase()}-${format.pattern(today, 'yyyy-MM-dd')}`;
  const exportColumns: ExportColumn<Filing>[] = [
    {
      header: 'Due date',
      value: (filing) => format.pattern(filing.dueDate, 'yyyy-MM-dd'),
      display: (filing) => format.date(filing.dueDate),
    },
    { header: 'Filing', value: (filing) => FILING_TYPE_META[filing.type].label },
    { header: 'Period', value: (filing) => filing.period },
    { header: 'Authority', value: (filing) => FILING_TYPE_META[filing.type].authority },
    { header: 'Form', value: (filing) => FILING_TYPE_META[filing.type].form },
    {
      header: 'Amount',
      value: (filing) => filing.amount,
      display: (filing) => (filing.amount === undefined ? '' : format.currency(filing.amount)),
    },
    {
      header: 'Status',
      value: (filing) => {
        const state = filingState(filing, today);
        return state === 'FILED' ? FILING_STATE_META.FILED.label : dueLabel(filing, state);
      },
    },
    {
      header: 'Filed on',
      value: (filing) => filing.filedOn && format.pattern(filing.filedOn, 'yyyy-MM-dd'),
      display: (filing) => (filing.filedOn ? format.date(filing.filedOn) : ''),
    },
    { header: 'Reference', value: (filing) => filing.reference },
    { header: 'Filed by', value: (filing) => filing.filedBy },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base">{TITLE}</CardTitle>
          <CardDescription className="text-[13px]">
            Deposits, returns and renewals with their due dates
          </CardDescription>
        </div>
        <div className="flex max-w-full items-center gap-2">
          <Tabs
            value={view}
            onValueChange={(value) => setView(value as FilingView)}
            className="min-w-0"
          >
            <TabsList>
              {FILING_VIEWS.map((item) => (
                <TabsTrigger key={item} value={item}>
                  {FILING_VIEW_LABELS[item]}{' '}
                  {filings.filter((filing) => inFilingView(filing, item)).length}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <ExportMenu
            label={TITLE}
            disabled={!visible.length}
            onExportPdf={() =>
              exportPdf(TITLE, visible, exportColumns, {
                filename,
                subtitle: `${FILING_VIEW_LABELS[view]} · ${visible.length} filings · exported ${format.date(today)}`,
              })
            }
            onExportExcel={() =>
              exportXlsx(`${filename}.xlsx`, FILING_VIEW_LABELS[view], visible, exportColumns)
            }
          />
        </div>
      </CardHeader>
      <CardContent>
        {visible.length ? (
          <ul className="divide-y rounded-lg border">
            {visible.map((filing) => {
              const meta = FILING_TYPE_META[filing.type];
              const state = filingState(filing, today);
              return (
                <li
                  key={filing.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 px-3 py-3 sm:px-4"
                >
                  <div
                    className={cn(
                      'flex size-12 shrink-0 flex-col items-center justify-center rounded-lg leading-none',
                      DATE_TILE[state],
                    )}
                  >
                    <span className="text-[10px] font-semibold uppercase">
                      {format.pattern(filing.dueDate, 'MMM')}
                    </span>
                    <span className="mt-0.5 text-lg font-semibold tabular-nums">
                      {format.pattern(filing.dueDate, 'd')}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="text-[13px] font-semibold">
                      {meta.label}{' '}
                      <span className="font-normal text-muted-foreground">· {filing.period}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {meta.authority} · {meta.form}
                      {filing.amount !== undefined && ` · ${format.currency(filing.amount)}`}
                    </p>
                    {filing.filedOn && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Filed {format.date(filing.filedOn)}
                        {filing.reference && ` · ref ${filing.reference}`}
                        {filing.filedBy && ` · ${filing.filedBy}`}
                      </p>
                    )}
                  </div>
                  <div className="ml-auto flex items-center gap-3">
                    {state === 'FILED' ? (
                      <StatusBadge tone="success" label={FILING_STATE_META.FILED.label} />
                    ) : (
                      <>
                        <StatusBadge
                          tone={FILING_STATE_META[state].tone}
                          label={dueLabel(filing, state)}
                          dot={false}
                        />
                        {canFile && (
                          <Button size="sm" variant="outline" onClick={() => onFile(filing)}>
                            <CheckCircle2 aria-hidden />
                            Mark filed
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center">
            <ShieldCheck className="size-6 text-success" aria-hidden />
            <p className="text-[13px] text-muted-foreground">
              Nothing here. You are all caught up.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
