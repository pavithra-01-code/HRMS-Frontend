import { Link } from 'react-router';

import { BarChart } from '@/components/charts/BarChart';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useLanguage, useT } from '@/i18n/useTranslate';
import { essDownloadPayslip } from '@/modules/ess/hooks/useEssPayslips';
import type { LeaveTypeBalance } from '@/services/hrms/leave';
import type { MyPayslip } from '@/services/hrms/payslips';

import { SectionCard } from '../components/SectionCard';

import { QuietEmpty } from './QuietEmpty';
import { MEMBER_HOME_ROUTES, payslipLabel, type MemberEvent } from './memberDashboard.utils';

const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

export function MemberInsightCharts({
  hours,
  leaveTypes,
  onOpenHours,
  onOpenLeave,
}: {
  hours: { day: string; hours: number }[];
  leaveTypes: LeaveTypeBalance[];
  onOpenHours?: (focus?: string) => void;
  onOpenLeave?: (focus?: string) => void;
}) {
  const t = useT();
  const weekTotal = hours.reduce((sum, day) => sum + day.hours, 0);
  const leaveSlices = leaveTypes
    .filter((type) => type.availableDays > 0)
    .map((type) => ({
      key: type.id || type.code || type.name,
      label: type.name,
      value: type.availableDays,
    }));
  const leaveTotal = leaveSlices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <SectionCard
      title="Hours & leave"
      description={t('{hours}h this week · {days} days remaining', {
        hours: weekTotal.toFixed(1),
        days: leaveTotal,
      })}
      onOpen={onOpenLeave ? () => onOpenLeave() : undefined}
      action={
        <Button variant="ghost" size="sm" className="h-8 text-[13px]" asChild>
          <Link to={MEMBER_HOME_ROUTES.leave}>{t('Apply leave')}</Link>
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2 lg:items-center">
        <div className="min-w-0">
          <p className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {t('This week')}
          </p>
          <BarChart
            data={hours}
            xKey="day"
            height={148}
            series={[{ key: 'hours', label: 'Hours', color: 'var(--chart-1)' }]}
            onBarClick={(row) => onOpenHours?.(String(row.day))}
          />
        </div>
        <PieBreakdown
          data={leaveSlices}
          height={168}
          className="lg:border-l lg:pl-4"
          centerLabel={{ value: String(leaveTotal), caption: t('Days left') }}
          onSliceClick={(slice) => onOpenLeave?.(slice.key)}
        />
      </div>
    </SectionCard>
  );
}

export function MemberInsightLists({
  slip,
  events,
  onOpenPayslip,
  onOpenEvents,
}: {
  slip: MyPayslip | null;
  events: MemberEvent[];
  onOpenPayslip?: () => void;
  onOpenEvents?: (focus?: string) => void;
}) {
  const t = useT();
  const language = useLanguage();
  return (
    <div className="grid items-stretch gap-3 xl:grid-cols-2">
      <SectionCard
        className="h-full"
        contentClassName="flex flex-1 flex-col"
        title="Latest payslip"
        description={slip ? `${payslipLabel(slip)} · ${t(slip.status)}` : 'No payslip released yet'}
        onOpen={onOpenPayslip}
        action={
          <Button variant="ghost" size="sm" className="h-8 text-[13px]" asChild>
            <Link to={MEMBER_HOME_ROUTES.payslips}>{t('All')}</Link>
          </Button>
        }
      >
        {slip ? (
          <div className="flex flex-1 flex-col rounded-xl bg-primary/6 px-4 py-4">
            <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {t('Net pay')}
            </p>
            <p className="mt-1 text-[2rem] leading-none font-semibold tracking-tight tabular-nums">
              {money(slip.netPay)}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              <li className="flex justify-between gap-3">
                <span className="text-muted-foreground">{t('Gross earnings')}</span>
                <span className="font-medium tabular-nums">{money(slip.grossEarnings)}</span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-muted-foreground">{t('Deductions')}</span>
                <span className="font-medium tabular-nums">{money(slip.totalDeductions)}</span>
              </li>
            </ul>
            <Button
              type="button"
              size="sm"
              className="mt-4 w-full"
              onClick={() => essDownloadPayslip(slip.id, payslipLabel(slip))}
            >
              {t('Download PDF')}
            </Button>
          </div>
        ) : (
          <QuietEmpty
            className="flex-1"
            title={t('No payslip yet')}
            hint={t('Released payslips will show here.')}
          />
        )}
      </SectionCard>

      <SectionCard
        className="h-full"
        contentClassName="flex flex-1 flex-col"
        title="Upcoming events"
        description="Holidays, leave and dates"
        onOpen={onOpenEvents ? () => onOpenEvents() : undefined}
      >
        {events.length === 0 ? (
          <QuietEmpty className="flex-1" title={t('No upcoming events.')} />
        ) : (
          <ul className="space-y-2">
            {events.map((event) => {
              const date = new Date(`${event.date}T00:00:00`);
              return (
                <li key={event.id}>
                  <button
                    type="button"
                    onClick={() => onOpenEvents?.(event.id)}
                    className="flex w-full items-center gap-3 rounded-xl bg-muted/40 px-3 py-2.5 text-left outline-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-background shadow-sm">
                      <span className="text-[15px] leading-none font-semibold tabular-nums">
                        {date.getDate()}
                      </span>
                      <span className="mt-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                        {date.toLocaleDateString(language, { month: 'short' })}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{event.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{event.dateLabel}</p>
                    </div>
                    <StatusBadge label={event.badge} tone={event.tone} className="shrink-0" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}

export function MemberInsightsRow({
  hours,
  leaveTypes,
  slip,
  events,
}: {
  hours: { day: string; hours: number }[];
  leaveTypes: LeaveTypeBalance[];
  slip: MyPayslip | null;
  events: MemberEvent[];
}) {
  return (
    <div className="grid items-start gap-4">
      <MemberInsightCharts hours={hours} leaveTypes={leaveTypes} />
      <MemberInsightLists slip={slip} events={events} />
    </div>
  );
}
