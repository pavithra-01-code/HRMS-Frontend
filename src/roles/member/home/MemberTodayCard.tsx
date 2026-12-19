import { CalendarDays, Clock3, Coffee, LogIn, LogOut, Megaphone } from 'lucide-react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useLanguage, useT } from '@/i18n/useTranslate';
import { useEssPunch } from '@/modules/ess/hooks/useEssAttendance';
import { useLiveAttendanceTimer } from '@/modules/ess/hooks/useLiveAttendanceTimer';
import { capturePunchLocation } from '@/modules/ess/utils/capturePunchLocation';
import { format12 } from '@/modules/ess/utils/dates';
import type { DailyBoard, DailyDay } from '@/services/hrms/attendance';
import type { UpcomingItem } from '@/services/hrms/leave';
import type { PolicySection } from '@/services/hrms/workspace';
import { cn } from '@/utils/cn';

import { dashTile } from './memberDashboard.styles';
import {
  attendanceKindOf,
  attendanceStatusLabel,
  attendanceTone,
  formatDayRange,
  MEMBER_HOME_ROUTES,
  punchDetail,
} from './memberDashboard.utils';

export function MemberTodayCard({
  board,
  today,
  holiday,
  announcement,
  onOpen,
}: {
  board?: DailyBoard;
  today?: DailyDay;
  holiday: UpcomingItem | null;
  announcement: PolicySection | null;
  onOpen?: () => void;
}) {
  const t = useT();
  const language = useLanguage();
  const punch = useEssPunch();
  const timer = useLiveAttendanceTimer(board);
  const now = new Date();
  const kind = attendanceKindOf(today);
  const checkedIn = Boolean(board?.isCheckedIn || board?.canCheckOut);
  const canIn = Boolean(board?.canWebPunch && board?.canCheckIn);
  const canOut = Boolean(board?.canWebPunch && board?.canCheckOut);
  const tone = attendanceTone(checkedIn && kind === 'unmarked' ? 'present' : kind);
  const location =
    today?.punches?.[0]?.checkInLocationLabel || today?.shiftName || board?.shiftName || 'Office';
  const shiftName = board?.shiftName || today?.shiftName || 'Shift';
  const shiftRange = board?.shiftStart
    ? `${format12(board.shiftStart)} – ${format12(board.shiftEnd)}`
    : '';

  async function onPunch(action: 'in' | 'out') {
    const location = await capturePunchLocation();
    punch.mutate({ action, payload: location });
  }

  return (
    <Card className={cn(dashTile, 'gap-0 overflow-hidden py-0 sm:gap-0 sm:py-0')}>
      <div className="grid lg:grid-cols-[minmax(0,1.35fr)_minmax(17.5rem,0.85fr)]">
        <div className="relative isolate min-w-0 overflow-hidden bg-primary/8 px-5 py-5 sm:px-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 -left-10 size-56 rounded-full bg-primary/15 blur-3xl"
          />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div>
              {onOpen ? (
                <button
                  type="button"
                  onClick={onOpen}
                  className="group rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase group-hover:text-primary transition-colors">
                    {t('Today')}
                  </p>
                </button>
              ) : (
                <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  {t('Today')}
                </p>
              )}
              <p className="mt-1 text-sm font-medium">
                {now.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' })}
                <span className="text-muted-foreground"> · {location}</span>
              </p>
            </div>
            <StatusBadge label={t(attendanceStatusLabel(today, checkedIn))} tone={tone} />
          </div>

          <div className="relative mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">{t('Hours worked')}</p>
              <p className="mt-1 font-mono text-[2.35rem] leading-none font-semibold tracking-tight tabular-nums">
                {timer}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {today?.checkIn
                  ? t('Checked in at {time}', { time: format12(today.checkIn) })
                  : t(punchDetail(today))}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock3 className="size-3.5" aria-hidden />
                {shiftName}
                {shiftRange ? ` · ${shiftRange}` : ''}
              </p>
            </div>
            <div className="flex flex-col items-stretch gap-2 sm:min-w-40">
              {canIn ? (
                <Button
                  type="button"
                  size="lg"
                  className="h-11"
                  disabled={punch.isPending}
                  onClick={() => void onPunch('in')}
                >
                  <LogIn aria-hidden />
                  {t('Check in')}
                </Button>
              ) : null}
              {canOut ? (
                <Button
                  type="button"
                  size="lg"
                  variant="destructive"
                  className="h-11"
                  disabled={punch.isPending}
                  onClick={() => void onPunch('out')}
                >
                  <LogOut aria-hidden />
                  {t('Check out')}
                </Button>
              ) : null}
              {!canIn && !canOut ? (
                <div className="space-y-2">
                  {board?.webPunchMessage ? (
                    <p className="max-w-56 text-xs leading-5 text-muted-foreground">
                      {board.webPunchMessage}
                    </p>
                  ) : null}
                  <Button type="button" size="lg" className="h-11" asChild>
                    <Link to={MEMBER_HOME_ROUTES.punch}>
                      <LogIn aria-hidden />
                      {t('Open punch')}
                    </Link>
                  </Button>
                </div>
              ) : null}
              <Button type="button" variant="ghost" size="sm" className="text-[13px]" asChild>
                <Link to={MEMBER_HOME_ROUTES.attendance}>{t('View attendance')}</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="grid divide-y border-t lg:border-t-0 lg:border-l">
          <Link
            to={MEMBER_HOME_ROUTES.leave}
            className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-accent/50"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-info/12 text-info">
              <CalendarDays className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                {t('Next holiday')}
              </span>
              <span className="mt-0.5 block truncate text-sm font-semibold">
                {holiday?.title || t('No upcoming holiday')}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {holiday ? formatDayRange(holiday.startDate, holiday.endDate) : t('Open holiday list')}
              </span>
            </span>
          </Link>
          <Link
            to={MEMBER_HOME_ROUTES.policies}
            className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-accent/50"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
              <Megaphone className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                {t('Announcement')}
              </span>
              <span className="mt-0.5 block truncate text-sm font-semibold">
                {announcement?.title || t('No new announcements')}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {announcement?.category || t('Policies & notices')}
              </span>
            </span>
          </Link>
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="flex items-center gap-2 text-sm">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Coffee className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {t('Break')}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {board?.breakTaken || '00:00'}
                </span>
              </span>
            </span>
            <nav className="flex flex-wrap justify-end gap-x-3 text-[13px] font-medium">
              <Link to={MEMBER_HOME_ROUTES.regularize} className="text-primary hover:underline">
                {t('Regularize')}
              </Link>
              <Link to={MEMBER_HOME_ROUTES.payslips} className="text-primary hover:underline">
                {t('Payslips')}
              </Link>
              <Link to={MEMBER_HOME_ROUTES.profile} className="text-primary hover:underline">
                {t('Profile')}
              </Link>
            </nav>
          </div>
        </div>
      </div>
    </Card>
  );
}
