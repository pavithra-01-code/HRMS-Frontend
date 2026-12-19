import { addMonths, format, isSameDay, startOfWeek } from 'date-fns';
import {
  AlarmClock,
  Briefcase,
  House,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  ClipboardPen,
  Download,
  Ellipsis,
  FileText,
  Info,
  LayoutGrid,
  ListFilter,
  LogIn,
  LogOut,
  PencilLine,
  Rows3,
  Timer,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useEssAttendanceRequests,
  useEssDailyBoard,
  useEssPunch,
  useEssSubmitAttendanceRequest,
} from '@/modules/ess/hooks/useEssAttendance';
import { useLiveAttendanceTimer } from '@/modules/ess/hooks/useLiveAttendanceTimer';
import { capturePunchLocation } from '@/modules/ess/utils/capturePunchLocation';
import { format12 } from '@/modules/ess/utils/dates';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';
import { exportCsv } from '@/utils/export/exportCsv';
import { exportPdf } from '@/utils/export/exportPdf';
import type { ExportColumn } from '@/utils/export/export.types';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

import { AttendanceGrid } from './attendance/AttendanceGrid';
import { AttendanceMonth } from './attendance/AttendanceMonth';
import { AttendanceSummary, type SummaryMode } from './attendance/AttendanceSummary';
import { AttendanceTimeline } from './attendance/AttendanceTimeline';
import {
  AXIS,
  KIND_LABEL,
  SHIFT,
  SHIFT_LABEL,
  SHIFT_MINUTES,
  clockOf,
  dayKey,
  durationOf,
  earlyBy,
  firstIn,
  isRunning,
  lastOut,
  lateBy,
  shiftOf,
  minutesOf,
  monthDaysOf,
  monthGridOf,
  nextWeek,
  summarise,
  weekOf,
  workedMinutes,
  type DayKind,
  type DayRecord,
} from './attendance/attendanceData';
import { REQUEST_META, type RequestKind } from './attendance/attendanceRequests';
import { DaySheet } from './attendance/DaySheet';
import { RequestDialog, type RequestDraft } from './attendance/RequestDialog';
import { RequestsTab } from './attendance/RequestsTab';
import { apiTypeOf, mapApiRequest, recordFromDay } from './attendance/mapLiveAttendance';

type View = 'timeline' | 'grid' | 'calendar';

const VIEWS = [
  { value: 'timeline', label: 'Timeline', icon: Rows3 },
  { value: 'grid', label: 'Grid', icon: LayoutGrid },
  { value: 'calendar', label: 'Calendar', icon: CalendarDays },
] as const;

const FILTER_KINDS: DayKind[] = [
  'present',
  'absent',
  'unmarked',
  'leave',
  'onduty',
  'holiday',
  'weekend',
  'upcoming',
];

const REQUEST_TABS: RequestKind[] = ['regularization', 'onduty', 'wfh', 'hourly'];

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

const statusOf = (record: DayRecord) =>
  record.kind === 'today'
    ? isRunning(record)
      ? 'Checked in'
      : record.punches.length > 0
        ? 'Present'
        : 'Not checked in'
    : (record.title ?? KIND_LABEL[record.kind]);

const EXPORT_COLUMNS: ExportColumn<DayRecord & { worked: number }>[] = [
  { header: 'Date', value: (row) => format(row.date, 'yyyy-MM-dd') },
  { header: 'Day', value: (row) => format(row.date, 'EEEE') },
  { header: 'Status', value: statusOf },
  { header: 'Shift', value: (row) => `${shiftOf(row).name} (${shiftOf(row).label})` },
  {
    header: 'First in',
    value: (row) => {
      const start = firstIn(row);
      return start === undefined ? '' : clockOf(start);
    },
  },
  {
    header: 'Last out',
    value: (row) => {
      const end = lastOut(row);
      return end === undefined ? '' : clockOf(end);
    },
  },
  { header: 'Late by', value: (row) => durationOf(lateBy(row)) },
  { header: 'Early by', value: (row) => durationOf(earlyBy(row)) },
  { header: 'Hours worked', value: (row) => durationOf(row.worked) },
];

export function AttendanceCalendarScreen() {
  const now = useNow();
  const [tab, setTab] = useState('summary');
  const [view, setView] = useState<View>('timeline');
  const [anchor, setAnchor] = useState(() => new Date());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [mode, setMode] = useState<SummaryMode>('days');
  const [hiddenKinds, setHiddenKinds] = useState<DayKind[]>([]);
  const [showDeviations, setShowDeviations] = useState(true);
  const [noteDraft, setNoteDraft] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [draft, setDraft] = useState<RequestDraft | null>(null);

  const board = useEssDailyBoard(anchor);
  const punch = useEssPunch();
  const requestQuery = useEssAttendanceRequests();
  const submitRequest = useEssSubmitAttendanceRequest();
  const liveTimer = useLiveAttendanceTimer(board.data);

  const apiDays = board.data?.days ?? [];
  const monthView = view === 'calendar';
  const days = monthView ? monthGridOf(anchor) : weekOf(anchor);
  const records = days.map((day) => recordFromDay(day, apiDays, now));
  const rangeRecords = monthView
    ? monthDaysOf(anchor).map((day) => recordFromDay(day, apiDays, now))
    : records;
  const visible = records.filter((record) => !hiddenKinds.includes(record.kind));
  const summary = summarise(rangeRecords, now);
  const today = recordFromDay(now, apiDays, now);
  const running = Boolean(board.data?.isCheckedIn || board.data?.canCheckOut || isRunning(today));
  const todayMinutes = workedMinutes(today, now);
  const nowMinutes = minutesOf(now);
  const showNow =
    !monthView &&
    days.some((day) => isSameDay(day, now)) &&
    nowMinutes >= AXIS.start &&
    nowMinutes <= AXIS.end;
  const selected = selectedDate ? recordFromDay(selectedDate, apiDays, now) : null;
  const requests = useMemo(
    () => (requestQuery.data ?? []).map(mapApiRequest),
    [requestQuery.data],
  );

  const shiftName = board.data?.shiftName || SHIFT.name;
  const shiftLabel = board.data
    ? `${format12(board.data.shiftStart)} – ${format12(board.data.shiftEnd)}`
    : SHIFT_LABEL;
  const timerLabel = `${liveTimer} Hrs`;
  const punchAllowed = Boolean(
    board.data &&
      board.data.canWebPunch &&
      (running ? board.data.canCheckOut !== false : board.data.canCheckIn !== false),
  );

  const rangeLabel = monthView
    ? format(anchor, 'MMMM yyyy')
    : `${format(days[0] ?? anchor, 'dd MMM yyyy')} – ${format(days.at(-1) ?? anchor, 'dd MMM yyyy')}`;
  const onCurrentRange = monthView
    ? format(anchor, 'yyyy-MM') === format(now, 'yyyy-MM')
    : isSameDay(startOfWeek(anchor, { weekStartsOn: 1 }), startOfWeek(now, { weekStartsOn: 1 }));

  const step = (direction: 1 | -1) =>
    setAnchor((current) =>
      monthView ? addMonths(current, direction) : nextWeek(current, direction),
    );

  async function toggleClock() {
    if (!board.data) return;
    if (!punchAllowed) {
      notify.warning(
        board.data.webPunchMessage || 'Web punch is not available for this shift yet.',
      );
      return;
    }
    const location = await capturePunchLocation();
    const action = running ? 'out' : 'in';
    await punch.mutateAsync({
      action,
      payload: {
        note: noteDraft.trim() || null,
        latitude: location.latitude,
        longitude: location.longitude,
        locationLabel: location.locationLabel,
      },
    });
    setNoteDraft('');
  }

  const openRequest = useCallback((kind: RequestKind, date: Date = new Date()) => {
    setDraft({ kind, date: dayKey(date) });
    setTab(kind);
  }, []);

  async function onSubmitRequest(request: {
    kind: RequestKind;
    date: string;
    endDate?: string;
    from: string;
    to: string;
    reason: string;
    location?: string;
  }) {
    const isWfh = request.kind === 'wfh';
    await submitRequest.mutateAsync({
      attendanceDate: request.date,
      endDate: isWfh ? request.endDate || request.date : null,
      regularizationType: apiTypeOf(request.kind),
      reason: request.location ? `${request.reason} (${request.location})` : request.reason,
      windows: isWfh ? [] : [{ checkIn: request.from, checkOut: request.to }],
    });
    setDraft(null);
    setSelectedDate(null);
  }

  const exportRows = () =>
    rangeRecords.map((record) => ({ ...record, worked: workedMinutes(record, now) }));
  const exportName = `attendance-${dayKey(rangeRecords[0]?.date ?? now)}`;

  return (
    <MemberScreen
      title="My Attendance"
      documentTitle="My Attendance"
      description="Your shift, punches and attendance requests in one place."
    >
      {board.isLoading && !board.data ? (
        <LoadingState variant="page" label="Loading attendance…" />
      ) : null}
      {board.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(board.error)}
        </p>
      ) : null}

      {board.data ? (
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          {[
            { value: 'summary', label: 'Attendance Summary' },
            ...REQUEST_TABS.map((kind) => ({ value: kind, label: REQUEST_META[kind].tab })),
          ].map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="flex-none">
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="summary" className="mt-4 space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
            <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center">
              <span className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <AlarmClock className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{shiftName}</span>
                  <span className="block text-xs whitespace-nowrap text-muted-foreground">
                    {shiftLabel}
                  </span>
                </span>
              </span>
              {/* Notes only make sense when this user can punch from the web; otherwise the same
                  slot explains why, so the row keeps its shape instead of showing a dead input. */}
              {punchAllowed ? (
                <label className="relative flex min-w-0 flex-1 items-center sm:border-l sm:pl-3">
                  <span className="sr-only">Notes for {running ? 'check-out' : 'check-in'}</span>
                  <input
                    value={noteDraft}
                    onChange={(event) => setNoteDraft(event.target.value)}
                    placeholder={`Add notes for ${running ? 'check-out' : 'check-in'}...`}
                    className="h-9 w-full min-w-0 rounded-lg border bg-background pr-9 pl-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  />
                  <PencilLine
                    className="pointer-events-none absolute right-3 size-4 text-muted-foreground"
                    aria-hidden
                  />
                </label>
              ) : (
                <p className="flex min-w-0 flex-1 items-start gap-2 text-sm text-muted-foreground sm:border-l sm:pl-3">
                  <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
                  <span>{board.data.webPunchMessage || 'Web check-in is not available for your shift yet.'}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 rounded-xl border bg-card p-3 md:min-w-64">
              <span
                className={cn(
                  'flex size-10 items-center justify-center rounded-lg',
                  running ? 'bg-warning/15 text-warning' : 'bg-success/12 text-success',
                )}
              >
                <Timer className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted-foreground">
                  {running ? 'Check-out' : today.punches.length > 0 ? 'Checked out' : 'Check-in'}
                </span>
                <span
                  className={cn(
                    'block text-base font-semibold tabular-nums',
                    running ? 'text-destructive' : 'text-foreground',
                  )}
                  aria-live="off"
                >
                  {timerLabel}
                </span>
              </span>
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label={running ? 'Check out' : 'Check in'}
                title={
                  punchAllowed
                    ? running
                      ? 'Check out'
                      : 'Check in'
                    : board.data?.webPunchMessage || 'Web punch is not available yet'
                }
                disabled={punch.isPending || !punchAllowed}
                className={cn(
                  'rounded-full',
                  running
                    ? 'border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive'
                    : 'border-success/40 text-success hover:bg-success/10 hover:text-success',
                  !punchAllowed && 'opacity-60',
                )}
                onClick={() => void toggleClock()}
              >
                {running ? <LogOut /> : <LogIn />}
              </Button>
            </div>
          </div>

          {punchAllowed && board.data?.webPunchMessage ? (
            <p className="rounded-lg border border-info/40 bg-info/10 px-4 py-2 text-sm">
              {board.data.webPunchMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex w-full items-center justify-between gap-1 rounded-xl border bg-card p-1 sm:w-auto sm:justify-start">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={monthView ? 'Previous month' : 'Previous week'}
                onClick={() => step(-1)}
              >
                <ChevronLeft />
              </Button>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="ghost" size="sm" className="font-semibold">
                    <CalendarRange />
                    {rangeLabel}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="center">
                  <Calendar
                    mode="single"
                    selected={anchor}
                    defaultMonth={anchor}
                    onSelect={(date) => {
                      if (date) setAnchor(date);
                      setPickerOpen(false);
                    }}
                  />
                </PopoverContent>
              </Popover>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={monthView ? 'Next month' : 'Next week'}
                onClick={() => step(1)}
              >
                <ChevronRight />
              </Button>
              {!onCurrentRange && (
                <Button type="button" variant="outline" size="sm" onClick={() => setAnchor(new Date())}>
                  Today
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" size="sm">
                    Request
                    <ChevronRight className="size-3.5 rotate-90" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onSelect={() => openRequest('regularization')}>
                    <ClipboardPen /> Regularization
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => openRequest('onduty')}>
                    <Briefcase /> On Duty
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => openRequest('hourly')}>
                    <Timer /> Hourly Permission
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => openRequest('wfh')}>
                    <House /> Work From Home
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <div
                role="radiogroup"
                aria-label="View"
                className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
              >
                {VIEWS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    role="radio"
                    aria-checked={view === item.value}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                      view === item.value
                        ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                    )}
                    onClick={() => setView(item.value)}
                  >
                    <item.icon className="size-4" aria-hidden />
                    {item.label}
                  </button>
                ))}
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="Filter days"
                    className="relative"
                  >
                    <ListFilter />
                    {hiddenKinds.length > 0 && (
                      <span className="absolute -top-1 -right-1 size-2 rounded-full bg-primary" />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-64 space-y-3">
                  <p className="text-sm font-semibold">Show days</p>
                  <div className="space-y-2">
                    {FILTER_KINDS.map((kind) => (
                      <Label key={kind} className="flex items-center gap-2 font-normal">
                        <Checkbox
                          checked={!hiddenKinds.includes(kind)}
                          onCheckedChange={(checked) =>
                            setHiddenKinds((current) =>
                              checked
                                ? current.filter((item) => item !== kind)
                                : [...current, kind],
                            )
                          }
                        />
                        {KIND_LABEL[kind]}
                      </Label>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t pt-3">
                    <Label htmlFor="attendance-deviations" className="font-normal">
                      Highlight late & early
                    </Label>
                    <Switch
                      id="attendance-deviations"
                      checked={showDeviations}
                      onCheckedChange={setShowDeviations}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      setHiddenKinds([]);
                      setShowDeviations(true);
                    }}
                  >
                    Reset
                  </Button>
                </PopoverContent>
              </Popover>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" size="icon-sm" aria-label="More actions">
                    <Ellipsis />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Requests</DropdownMenuLabel>
                  <DropdownMenuItem onSelect={() => openRequest('regularization')}>
                    <ClipboardPen /> Regularize attendance
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => openRequest('onduty')}>
                    <Briefcase /> Apply on duty
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => openRequest('wfh')}>
                    <House /> Apply work from home
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => openRequest('hourly')}>
                    <Timer /> Request hourly permission
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Export {monthView ? 'month' : 'week'}</DropdownMenuLabel>
                  <DropdownMenuItem
                    onSelect={() => {
                      exportCsv(`${exportName}.csv`, exportRows(), EXPORT_COLUMNS);
                      notify.success('Attendance exported as CSV');
                    }}
                  >
                    <Download /> Download CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() =>
                      exportPdf('Attendance summary', exportRows(), EXPORT_COLUMNS, {
                        filename: `${exportName}.pdf`,
                        subtitle: rangeLabel,
                      })
                    }
                  >
                    <FileText /> Print or save PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {view === 'timeline' && (
            <AttendanceTimeline
              records={visible}
              now={now}
              showNow={showNow}
              showDeviations={showDeviations}
              onSelect={(record) => setSelectedDate(record.date)}
            />
          )}
          {view === 'grid' && (
            <AttendanceGrid
              records={visible}
              now={now}
              showDeviations={showDeviations}
              onSelect={(record) => setSelectedDate(record.date)}
            />
          )}
          {view === 'calendar' && (
            <AttendanceMonth
              month={anchor}
              records={records}
              now={now}
              hiddenKinds={hiddenKinds}
              showDeviations={showDeviations}
              onSelect={(record) => setSelectedDate(record.date)}
            />
          )}

          <AttendanceSummary
            summary={summary}
            mode={mode}
            onModeChange={setMode}
            todayMinutes={todayMinutes}
            shiftName={shiftName}
            shiftLabel={shiftLabel}
            shiftMinutes={shiftOf(today).minutes || SHIFT_MINUTES}
          />
        </TabsContent>

        {REQUEST_TABS.map((kind) => (
          <TabsContent key={kind} value={kind} className="mt-4">
            <RequestsTab
              kind={kind}
              rows={requests.filter((row) => row.kind === kind)}
              onNew={() => openRequest(kind)}
              hoursByDate={Object.fromEntries(
                rangeRecords.map((record) => [dayKey(record.date), workedMinutes(record, now)]),
              )}
            />
          </TabsContent>
        ))}
      </Tabs>
      ) : null}

      <DaySheet
        record={selected}
        now={now}
        requests={requests}
        onOpenChange={(open) => !open && setSelectedDate(null)}
        onRequest={(kind, record) => openRequest(kind, record.date)}
      />
      <RequestDialog
        draft={draft}
        onOpenChange={(open) => !open && setDraft(null)}
        onSubmit={(request) => void onSubmitRequest(request)}
      />
    </MemberScreen>
  );
}

export default memberOnly(AttendanceCalendarScreen, 'E-4', 'My Attendance');
