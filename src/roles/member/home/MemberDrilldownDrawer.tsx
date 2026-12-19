import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useLanguage, useT } from '@/i18n/useTranslate';
import { useEssDailyBoard } from '@/modules/ess/hooks/useEssAttendance';
import { essDownloadPayslip } from '@/modules/ess/hooks/useEssPayslips';
import { format12, minutesLabel } from '@/modules/ess/utils/dates';
import {
  DashboardDrilldownDrawer,
  type DashboardDrawerState,
} from '@/roles/super-admin/home/drawers';
import {
  DrawerEmpty,
  DrawerLoading,
  DrawerScroll,
  DrawerSearch,
  DrawerStatList,
} from '@/roles/super-admin/home/drawers/DrawerList';
import { DrawerShell } from '@/roles/super-admin/home/drawers/DrawerShell';
import type { LeaveTypeBalance } from '@/services/hrms/leave';
import type { MyPayslip } from '@/services/hrms/payslips';

import {
  attendanceKindOf,
  attendanceStatusLabel,
  MEMBER_HOME_ROUTES,
  payslipLabel,
  taskTone,
  type MemberEvent,
  type MemberTask,
} from './memberDashboard.utils';

export type MemberDrawerState =
  | DashboardDrawerState
  | { type: 'leave-balance'; focus?: string }
  | { type: 'hours'; focus?: string }
  | { type: 'tasks'; focus?: string }
  | { type: 'attendance-calendar'; focus?: string }
  | { type: 'payslip' }
  | { type: 'events'; focus?: string };

type HoursPoint = { day: string; hours: number };

const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

/** ESS fullscreen drawers for every Member home section. */
export function MemberDrilldownDrawer({
  drawer,
  leaveTypes,
  hours,
  tasks,
  slip,
  events,
  onClose,
}: {
  drawer: MemberDrawerState | null;
  leaveTypes: LeaveTypeBalance[];
  hours: HoursPoint[];
  tasks: MemberTask[];
  slip: MyPayslip | null;
  events: MemberEvent[];
  onClose: () => void;
}) {
  if (!drawer) return null;

  if (drawer.type === 'celebrations') {
    return (
      <DashboardDrilldownDrawer
        drawer={drawer}
        headcountPoints={[]}
        attendancePoints={[]}
        companies={[]}
        payrollPoint={0}
        onClose={onClose}
      />
    );
  }

  if (drawer.type === 'leave-balance') {
    return (
      <LeaveBalancePanel leaveTypes={leaveTypes} focus={drawer.focus} onClose={onClose} />
    );
  }

  if (drawer.type === 'hours') {
    return <HoursPanel hours={hours} focus={drawer.focus} onClose={onClose} />;
  }

  if (drawer.type === 'tasks') {
    return <TasksPanel tasks={tasks} focus={drawer.focus} onClose={onClose} />;
  }

  if (drawer.type === 'attendance-calendar') {
    return <AttendanceCalendarPanel focus={drawer.focus} onClose={onClose} />;
  }

  if (drawer.type === 'payslip') {
    return <PayslipPanel slip={slip} onClose={onClose} />;
  }

  if (drawer.type === 'events') {
    return <EventsPanel events={events} focus={drawer.focus} onClose={onClose} />;
  }

  return null;
}

function LeaveBalancePanel({
  leaveTypes,
  focus,
  onClose,
}: {
  leaveTypes: LeaveTypeBalance[];
  focus?: string;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const focused = focus?.trim().toLowerCase();
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return leaveTypes
      .filter((type) => {
        const key = (type.id || type.code || type.name).toLowerCase();
        if (focused && key !== focused && type.name.toLowerCase() !== focused) return false;
        return `${type.name} ${type.code ?? ''}`.toLowerCase().includes(needle);
      })
      .map((type) => ({
        id: type.id || type.code || type.name,
        label: type.name,
        value: `${type.availableDays} days`,
        hint: type.code ? String(type.code) : undefined,
      }));
  }, [focused, leaveTypes, search]);

  const title =
    focused && rows.length === 1
      ? (rows[0]?.label ?? 'Leave balances')
      : focused
        ? 'Leave balance'
        : 'Leave balances';

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
      description={focused ? 'Selected leave type' : 'Days remaining by leave type'}
      count={rows.length}
      footerHref={MEMBER_HOME_ROUTES.leave}
      footerLabel="Open leave"
    >
      <DrawerSearch onSearch={setSearch} placeholder="Search leave types…" />
      <DrawerScroll>
        {rows.length === 0 ? (
          <DrawerEmpty title="No leave balance" hint="Balances will appear when HR assigns leave types." />
        ) : (
          <DrawerStatList rows={rows} />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

function HoursPanel({
  hours,
  focus,
  onClose,
}: {
  hours: HoursPoint[];
  focus?: string;
  onClose: () => void;
}) {
  const focused = focus?.trim().toLowerCase();
  const rows = useMemo(() => {
    const filtered = focused
      ? hours.filter((point) => point.day.toLowerCase() === focused)
      : hours;
    return filtered.map((point) => ({
      id: point.day,
      label: point.day,
      value: `${point.hours.toFixed(1)}h`,
    }));
  }, [focused, hours]);

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={focused && rows[0] ? `Hours · ${rows[0].label}` : "This week's hours"}
      description={focused ? 'Selected day' : 'Hours logged this week'}
      count={rows.length}
      footerHref={MEMBER_HOME_ROUTES.attendance}
      footerLabel="Open attendance"
    >
      <DrawerScroll>
        {rows.length === 0 ? (
          <DrawerEmpty title="No hours yet" hint="Punches this week will show here." />
        ) : (
          <DrawerStatList rows={rows} />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

function TasksPanel({
  tasks,
  focus,
  onClose,
}: {
  tasks: MemberTask[];
  focus?: string;
  onClose: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const focused = focus?.trim().toLowerCase();

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (focused === 'waiting' && !/pend|review|submit/i.test(task.status)) return false;
      if (focused === 'done' && !/approv|complete|reject/i.test(task.status)) return false;
      return `${task.type} ${task.subject} ${task.status}`.toLowerCase().includes(needle);
    });
  }, [focused, search, tasks]);

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={
        focused === 'waiting'
          ? t('Waiting requests')
          : focused === 'done'
            ? t('Completed requests')
            : t('My tasks & requests')
      }
      description={t('Leave and attendance requests')}
      count={filtered.length}
      footerHref={MEMBER_HOME_ROUTES.leave}
      footerLabel={t('View all')}
    >
      <DrawerSearch onSearch={setSearch} placeholder={t('Search requests…')} />
      <DrawerScroll>
        {filtered.length === 0 ? (
          <DrawerEmpty
            title={t('Nothing waiting on you')}
            hint={t('New leave or regularization requests will show here.')}
          />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(task.href);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-border/70 bg-card px-3 py-3 text-left hover:border-primary/30 hover:bg-muted/40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium leading-tight">{task.type}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {task.subject} · {task.date}
                    </p>
                  </div>
                  <StatusBadge label={task.status} tone={taskTone(task.status)} className="shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

function AttendanceCalendarPanel({
  focus,
  onClose,
}: {
  focus?: string;
  onClose: () => void;
}) {
  const t = useT();
  const [cursor] = useState(() => {
    if (focus && /^\d{4}-\d{2}-\d{2}$/.test(focus)) {
      const d = new Date(`${focus}T00:00:00`);
      return new Date(d.getFullYear(), d.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [search, setSearch] = useState('');
  const board = useEssDailyBoard(cursor);
  const days = board.data?.days ?? [];
  const focused = focus?.trim();

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = focused
      ? days.filter((day) => day.date.slice(0, 10) === focused)
      : days;
    return list
      .filter((day) =>
        `${day.date} ${attendanceStatusLabel(day)} ${day.leaveTypeName ?? ''}`.toLowerCase().includes(needle),
      )
      .map((day) => {
        const iso = day.date.slice(0, 10);
        const kind = attendanceKindOf(day);
        return {
          id: iso,
          label: new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          }),
          value: attendanceStatusLabel(day),
          hint: [
            day.checkIn ? `In ${format12(day.checkIn)}` : null,
            day.checkOut ? `Out ${format12(day.checkOut)}` : null,
            day.workedMinutes ? minutesLabel(day.workedMinutes) : null,
            kind === 'leave' ? day.leaveTypeName : null,
          ]
            .filter(Boolean)
            .join(' · '),
        };
      });
  }, [days, focused, search]);

  const monthLabel = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={focused && rows[0] ? rows[0].label : t('Attendance calendar')}
      description={focused ? t('Selected day') : monthLabel}
      count={rows.length}
      footerHref={MEMBER_HOME_ROUTES.attendance}
      footerLabel={t('Open attendance')}
    >
      {!focused ? <DrawerSearch onSearch={setSearch} placeholder={t('Search days…')} /> : null}
      <DrawerScroll>
        {board.isLoading ? (
          <DrawerLoading />
        ) : rows.length === 0 ? (
          <DrawerEmpty
            title={t('No attendance recorded')}
            hint={focused ? t('No attendance recorded for this day.') : t('Days will appear as punches land.')}
          />
        ) : (
          <DrawerStatList rows={rows} />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

function PayslipPanel({ slip, onClose }: { slip: MyPayslip | null; onClose: () => void }) {
  const t = useT();

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={slip ? payslipLabel(slip) : t('Latest payslip')}
      description={slip ? t(slip.status) : t('No payslip released yet')}
      count={slip ? 1 : 0}
      footerHref={MEMBER_HOME_ROUTES.payslips}
      footerLabel={t('All payslips')}
    >
      <DrawerScroll>
        {!slip ? (
          <DrawerEmpty
            title={t('No payslip yet')}
            hint={t('Released payslips will show here.')}
          />
        ) : (
          <div className="mx-auto w-full max-w-lg space-y-4">
            <div className="rounded-xl border border-border/70 bg-card px-5 py-5">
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
                <li className="flex justify-between gap-3">
                  <span className="text-muted-foreground">{t('Period')}</span>
                  <span className="font-medium">{slip.period || payslipLabel(slip)}</span>
                </li>
                <li className="flex justify-between gap-3">
                  <span className="text-muted-foreground">{t('Status')}</span>
                  <StatusBadge label={slip.status} />
                </li>
              </ul>
              <Button
                type="button"
                size="sm"
                className="mt-5 w-full"
                onClick={() => essDownloadPayslip(slip.id, payslipLabel(slip))}
              >
                {t('Download PDF')}
              </Button>
            </div>
          </div>
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

function EventsPanel({
  events,
  focus,
  onClose,
}: {
  events: MemberEvent[];
  focus?: string;
  onClose: () => void;
}) {
  const t = useT();
  const language = useLanguage();
  const [search, setSearch] = useState('');
  const focused = focus?.trim().toLowerCase();

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return events.filter((event) => {
      if (focused && event.id.toLowerCase() !== focused && event.badge.toLowerCase() !== focused) {
        return false;
      }
      return `${event.name} ${event.dateLabel} ${event.badge}`.toLowerCase().includes(needle);
    });
  }, [events, focused, search]);

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('Upcoming events')}
      description={t('Holidays, leave and dates')}
      count={filtered.length}
      footerHref={MEMBER_HOME_ROUTES.leave}
      footerLabel={t('Open leave')}
    >
      <DrawerSearch onSearch={setSearch} placeholder={t('Search events…')} />
      <DrawerScroll>
        {filtered.length === 0 ? (
          <DrawerEmpty title={t('No upcoming events.')} />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((event) => {
              const date = new Date(`${event.date}T00:00:00`);
              return (
                <li
                  key={event.id}
                  className="flex items-center gap-3 rounded-xl border border-border/70 bg-card px-3 py-3"
                >
                  <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-muted">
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
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-4 flex justify-end sm:hidden">
          <Button type="button" variant="outline" size="sm" asChild>
            <Link to={MEMBER_HOME_ROUTES.leave} onClick={onClose}>
              {t('Open leave')}
            </Link>
          </Button>
        </div>
      </DrawerScroll>
    </DrawerShell>
  );
}
