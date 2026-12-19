/**
 * TimeMasterScreens – live API versions of the four Time Masters pages.
 *
 * APIs used: timeMastersApi (shifts, holidays, leaveTypes, policies, leaveSummary)
 * react-query mutation pattern: invalidate query cache after create / update / delete.
 *
 * Shift weekday calendars are saved on PUT/POST /api/v1/time-masters/shifts (calendar.days).
 * There is no dedicated POST /shifts/{id}/calendar-days route.
 */
import type { ColumnDef } from '@tanstack/react-table';
import {
  CalendarCheck,
  CircleCheck,
  Clock3,
  Download,
  Hourglass,
  Plus,
  Upload,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  DeleteIconButton,
  TableRowIconActions,
} from '@/components/common/EditDeleteIconButtons';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { ModuleSectionTabs } from '@/components/navigation/ModuleSectionTabs';
import {
  ToolbarSegmentedControl,
  ToolbarSegmentedItem,
} from '@/components/navigation/ToolbarSegmentedControl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { notify } from '@/services/notification/toast.service';
import {
  timeMastersApi,
  timeKeys,
  type ShiftRow,
  type SaveShift,
  type CalendarDay,
  type HolidayRow,
  type SaveHoliday,
  type LeaveTypeRow,
  type LeaveTypeDetail,
  type PolicyRow,
  type PolicyDetail,
  type PolicyAssignment,
  type SavePolicy,
} from '@/services/hrms/timeMasters';
// ─── shared helpers ──────────────────────────────────────────────────────────

function formatDate(iso: string | undefined) {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const yesNo = (value: boolean) => (
  <StatusBadge label={value ? 'Yes' : 'No'} tone={value ? 'success' : 'neutral'} />
);

function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full rounded-md" />
      ))}
    </div>
  );
}

// ─── Shifts ──────────────────────────────────────────────────────────────────

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_TYPES = ['Working', 'WeekOff', 'HalfDay'];

function defaultDays(start = '09:00', end = '18:00'): CalendarDay[] {
  return WEEKDAYS.map((_, weekday) => ({
    weekday,
    dayType: weekday === 0 || weekday === 6 ? 'WeekOff' : 'Working',
    startTime: weekday === 0 || weekday === 6 ? null : start,
    endTime: weekday === 0 || weekday === 6 ? null : end,
  }));
}

function emptyShift(): SaveShift {
  const year = new Date().getFullYear();
  return {
    code: '',
    name: '',
    startTime: '09:00',
    endTime: '18:00',
    graceMinutes: 15,
    breakMinutes: 0,
    isNightShift: false,
    isActive: true,
    maintainCalendar: true,
    calendar: {
      name: '',
      isActive: true,
      effectiveFrom: `${year}-01-01`,
      effectiveTo: `${year}-12-31`,
      timeZoneId: 'India Standard Time',
      days: defaultDays(),
      weekRules: [],
    },
  };
}

function ShiftDialog({
  open,
  initial,
  onClose,
}: {
  open: boolean;
  initial?: SaveShift & { id?: string };
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = Boolean(initial?.id);
  const [draft, setDraft] = useState<SaveShift & { id?: string }>(initial ?? emptyShift());

  useEffect(() => {
    if (!open) return;
    if (!initial?.id) {
      setDraft(emptyShift());
      return;
    }
    void timeMastersApi.shift(initial.id).then((row) => {
      const year = new Date().getFullYear();
      setDraft({
        id: row.id,
        code: row.code,
        name: row.name,
        startTime: row.startTime,
        endTime: row.endTime,
        graceMinutes: row.graceMinutes,
        breakMinutes: row.breakMinutes,
        isNightShift: row.isNightShift,
        isActive: row.isActive,
        maintainCalendar: row.maintainCalendar,
        calendar: row.calendar
          ? {
              name: row.calendar.name,
              branchId: row.calendar.branchId ?? undefined,
              isActive: row.calendar.isActive,
              effectiveFrom: row.calendar.effectiveFrom?.slice(0, 10) || `${year}-01-01`,
              effectiveTo: row.calendar.effectiveTo?.slice(0, 10) || `${year}-12-31`,
              timeZoneId: row.calendar.timeZoneId,
              location: row.calendar.location ?? undefined,
              description: row.calendar.description ?? undefined,
              days: row.calendar.days?.length ? row.calendar.days : defaultDays(row.startTime, row.endTime),
              weekRules: row.calendar.weekRules ?? [],
            }
          : {
              name: row.name,
              isActive: true,
              effectiveFrom: `${year}-01-01`,
              effectiveTo: `${year}-12-31`,
              timeZoneId: 'India Standard Time',
              days: defaultDays(row.startTime, row.endTime),
              weekRules: [],
            },
      });
    });
  }, [open, initial?.id]);

  const save = useMutation({
    mutationFn: (body: SaveShift) =>
      isEdit && draft.id
        ? timeMastersApi.updateShift(draft.id, body)
        : timeMastersApi.createShift(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success(isEdit ? 'Shift updated' : 'Shift created');
      onClose();
    },
    onError: () => notify.error('Could not save shift'),
  });

  const set = <K extends keyof SaveShift>(key: K, value: SaveShift[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={(v) => !v && onClose()}
      title={isEdit ? 'Edit shift' : 'New shift'}
      description="Timings and the weekday work calendar are saved together on the shift API."
      width="2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={save.isPending || !draft.code.trim() || !draft.name.trim()}
            onClick={() => {
              const { id: _id, ...body } = draft;
              save.mutate({
                ...body,
                calendar: body.maintainCalendar
                  ? {
                      ...body.calendar,
                      name: body.calendar?.name || body.name,
                      isActive: true,
                      effectiveFrom: body.calendar?.effectiveFrom || `${new Date().getFullYear()}-01-01`,
                      effectiveTo: body.calendar?.effectiveTo || `${new Date().getFullYear()}-12-31`,
                      days: body.calendar?.days?.length
                        ? body.calendar.days
                        : defaultDays(body.startTime, body.endTime),
                      weekRules: body.calendar?.weekRules ?? [],
                    }
                  : undefined,
              });
            }}
          >
            {save.isPending ? 'Saving…' : 'Save Changes'}
          </Button>
        </>
      }
    >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="shift-code">Code</Label>
            <Input
              id="shift-code"
              value={draft.code}
              onChange={(e) => set('code', e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shift-name">Name</Label>
            <Input
              id="shift-name"
              value={draft.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shift-start">Start time</Label>
            <Input
              id="shift-start"
              type="time"
              value={draft.startTime}
              onChange={(e) => set('startTime', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shift-end">End time</Label>
            <Input
              id="shift-end"
              type="time"
              value={draft.endTime}
              onChange={(e) => set('endTime', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shift-grace">Grace (mins)</Label>
            <Input
              id="shift-grace"
              type="number"
              min={0}
              value={draft.graceMinutes}
              onChange={(e) => set('graceMinutes', Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shift-break">Break (mins)</Label>
            <Input
              id="shift-break"
              type="number"
              min={0}
              value={draft.breakMinutes}
              onChange={(e) => set('breakMinutes', Number(e.target.value))}
            />
          </div>
          <div className="flex items-center gap-2 col-span-2">
            <Switch
              id="shift-night"
              checked={draft.isNightShift}
              onCheckedChange={(v) => set('isNightShift', v)}
            />
            <Label htmlFor="shift-night">Night shift</Label>
            <Switch
              id="shift-active"
              checked={draft.isActive}
              onCheckedChange={(v) => set('isActive', v)}
              className="ml-4"
            />
            <Label htmlFor="shift-active">Active</Label>
            <Switch
              id="shift-cal"
              checked={draft.maintainCalendar}
              onCheckedChange={(v) => set('maintainCalendar', v)}
              className="ml-4"
            />
            <Label htmlFor="shift-cal">Work calendar</Label>
          </div>
        </div>
        {draft.maintainCalendar ? (
          <div className="space-y-2 rounded-lg border p-3">
            <p className="text-sm font-medium">Weekday calendar</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Effective from</Label>
                <Input
                  type="date"
                  value={draft.calendar?.effectiveFrom?.slice(0, 10) ?? ''}
                  onChange={(e) =>
                    set('calendar', { ...draft.calendar!, days: draft.calendar?.days ?? defaultDays(), weekRules: draft.calendar?.weekRules ?? [], isActive: true, effectiveFrom: e.target.value, effectiveTo: draft.calendar?.effectiveTo ?? '' })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Effective to</Label>
                <Input
                  type="date"
                  value={draft.calendar?.effectiveTo?.slice(0, 10) ?? ''}
                  onChange={(e) =>
                    set('calendar', { ...draft.calendar!, days: draft.calendar?.days ?? defaultDays(), weekRules: draft.calendar?.weekRules ?? [], isActive: true, effectiveFrom: draft.calendar?.effectiveFrom ?? '', effectiveTo: e.target.value })
                  }
                />
              </div>
            </div>
            {(draft.calendar?.days ?? defaultDays(draft.startTime, draft.endTime)).map((day) => (
              <div key={day.weekday} className="grid items-end gap-2 sm:grid-cols-4">
                <p className="text-sm font-medium">{WEEKDAYS[day.weekday]}</p>
                <Select
                  value={day.dayType}
                  onValueChange={(dayType) => {
                    const days = (draft.calendar?.days ?? defaultDays(draft.startTime, draft.endTime)).map((item) =>
                      item.weekday === day.weekday
                        ? {
                            ...item,
                            dayType,
                            startTime: dayType === 'WeekOff' ? null : item.startTime || draft.startTime,
                            endTime: dayType === 'WeekOff' ? null : item.endTime || draft.endTime,
                          }
                        : item,
                    );
                    set('calendar', {
                      name: draft.calendar?.name || draft.name,
                      isActive: true,
                      effectiveFrom: draft.calendar?.effectiveFrom ?? `${new Date().getFullYear()}-01-01`,
                      effectiveTo: draft.calendar?.effectiveTo ?? `${new Date().getFullYear()}-12-31`,
                      timeZoneId: draft.calendar?.timeZoneId ?? 'India Standard Time',
                      days,
                      weekRules: draft.calendar?.weekRules ?? [],
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DAY_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="time"
                  disabled={day.dayType === 'WeekOff'}
                  value={day.startTime ?? ''}
                  onChange={(e) => {
                    const days = (draft.calendar?.days ?? []).map((item) =>
                      item.weekday === day.weekday ? { ...item, startTime: e.target.value } : item,
                    );
                    set('calendar', { ...draft.calendar!, days, weekRules: draft.calendar?.weekRules ?? [], isActive: true, effectiveFrom: draft.calendar?.effectiveFrom ?? '', effectiveTo: draft.calendar?.effectiveTo ?? '' });
                  }}
                />
                <Input
                  type="time"
                  disabled={day.dayType === 'WeekOff'}
                  value={day.endTime ?? ''}
                  onChange={(e) => {
                    const days = (draft.calendar?.days ?? []).map((item) =>
                      item.weekday === day.weekday ? { ...item, endTime: e.target.value } : item,
                    );
                    set('calendar', { ...draft.calendar!, days, weekRules: draft.calendar?.weekRules ?? [], isActive: true, effectiveFrom: draft.calendar?.effectiveFrom ?? '', effectiveTo: draft.calendar?.effectiveTo ?? '' });
                  }}
                />
              </div>
            ))}
          </div>
        ) : null}
    </CompactFormSheet>
  );
}

export function TimeMastersShiftsPage() {
  usePageTitle('Shifts');
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<(SaveShift & { id: string }) | undefined>();
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');

  const { data, isLoading } = useQuery({
    queryKey: timeKeys.shifts({}),
    queryFn: () => timeMastersApi.shifts({}),
  });
  const shifts = data?.items ?? [];
  const activeCount = shifts.filter((row) => row.isActive).length;
  const inactiveCount = shifts.length - activeCount;
  const visible = useMemo(() => {
    if (status === 'active') return shifts.filter((row) => row.isActive);
    if (status === 'inactive') return shifts.filter((row) => !row.isActive);
    return shifts;
  }, [shifts, status]);

  const del = useMutation({
    mutationFn: (id: string) => timeMastersApi.deleteShift(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success('Shift deleted');
    },
    onError: () => notify.error('Could not delete shift'),
  });

  const columns = useMemo<ColumnDef<ShiftRow>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => <span className="font-medium">{row.original.code}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      { accessorKey: 'startTime', header: 'Start' },
      { accessorKey: 'endTime', header: 'End' },
      {
        accessorKey: 'graceMinutes',
        header: 'Grace',
        cell: ({ row }) => <span>{row.original.graceMinutes} min</span>,
      },
      {
        accessorKey: 'breakMinutes',
        header: 'Break',
        cell: ({ row }) => <span>{row.original.breakMinutes} min</span>,
      },
      {
        id: 'night',
        header: 'Night',
        cell: ({ row }) =>
          row.original.isNightShift ? (
            <StatusBadge label="Night" tone="primary" dot={false} />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge label={row.original.isActive ? 'Active' : 'Inactive'} tone={row.original.isActive ? 'success' : 'neutral'} />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const openShift = () => {
                  setEditing({
                    id: row.original.id,
                    code: row.original.code,
                    name: row.original.name,
                    startTime: row.original.startTime,
                    endTime: row.original.endTime,
                    graceMinutes: row.original.graceMinutes,
                    breakMinutes: row.original.breakMinutes,
                    isNightShift: row.original.isNightShift,
                    isActive: row.original.isActive,
                    maintainCalendar: row.original.hasCalendar,
                  });
                  setDialogOpen(true);
          };
          return (
            <TableRowIconActions
              onEdit={openShift}
              onDelete={() => del.mutate(row.original.id)}
            />
          );
        },
      },
    ],
    [del],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Shifts"
        description="Shift timings and work calendars (weekly days, week rules, assignments) are edited together and linked automatically."
        actions={
          <Button
            type="button"
            onClick={() => {
              setEditing(undefined);
              setDialogOpen(true);
            }}
          >
            <Plus aria-hidden />
            New shift
          </Button>
        }
      />
      <StatGrid>
        <KpiCard label="All Shifts" value={String(shifts.length)} tone="info" />
        <KpiCard label="Active" value={String(activeCount)} tone="success" />
        <KpiCard label="Inactive" value={String(inactiveCount)} tone="danger" />
      </StatGrid>
      <ModuleSectionTabs />
      {isLoading ? (
        <TableSkeleton />
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <ToolbarSegmentedControl aria-label="Shift status">
                  {(
                    [
                      ['all', `All Shifts (${shifts.length})`],
                      ['active', `Active (${activeCount})`],
                      ['inactive', `Inactive (${inactiveCount})`],
                    ] as const
                  ).map(([id, label]) => (
                    <ToolbarSegmentedItem
                      key={id}
                      active={status === id}
                      onClick={() => setStatus(id)}
                    >
                      {label}
                    </ToolbarSegmentedItem>
                  ))}
                </ToolbarSegmentedControl>
              }
            />
          )}
        />
      )}
      <ShiftDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => {
          setDialogOpen(false);
          setEditing(undefined);
        }}
      />
    </PageTransition>
  );
}

// ─── Holidays ────────────────────────────────────────────────────────────────

const EMPTY_HOLIDAY: SaveHoliday = {
  name: '',
  holidayDate: '',
  holidayEndDate: '',
  isOptional: false,
  isActive: true,
  appliesToAllDepartments: true,
  departmentIds: [],
};

function HolidayDialog({
  open,
  initial,
  onClose,
}: {
  open: boolean;
  initial?: (SaveHoliday & { id?: string }) | undefined;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = Boolean(initial?.id);
  const [draft, setDraft] = useState<SaveHoliday & { id?: string }>(initial ?? EMPTY_HOLIDAY);

  useMemo(() => {
    if (open) setDraft(initial ?? EMPTY_HOLIDAY);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = useMutation({
    mutationFn: (body: SaveHoliday) =>
      isEdit && draft.id
        ? timeMastersApi.updateHoliday(draft.id, body)
        : timeMastersApi.createHoliday(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success(isEdit ? 'Holiday updated' : 'Holiday added');
      onClose();
    },
    onError: () => notify.error('Could not save holiday'),
  });

  const set = <K extends keyof SaveHoliday>(key: K, value: SaveHoliday[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={(v) => !v && onClose()}
      title={isEdit ? 'Edit holiday' : 'Add holiday'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={save.isPending || !draft.name.trim() || !draft.holidayDate}
            onClick={() => {
              const { id: _id, ...body } = draft;
              save.mutate(body);
            }}
          >
            {save.isPending ? 'Saving…' : 'Save Changes'}
          </Button>
        </>
      }
    >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="hol-name">Name</Label>
            <Input
              id="hol-name"
              value={draft.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hol-from">From</Label>
            <Input
              id="hol-from"
              type="date"
              value={draft.holidayDate}
              onChange={(e) => set('holidayDate', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hol-to">To</Label>
            <Input
              id="hol-to"
              type="date"
              value={draft.holidayEndDate}
              onChange={(e) => set('holidayEndDate', e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="hol-optional"
              checked={draft.isOptional}
              onCheckedChange={(v) => set('isOptional', v)}
            />
            <Label htmlFor="hol-optional">Restricted / optional</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="hol-active"
              checked={draft.isActive}
              onCheckedChange={(v) => set('isActive', v)}
            />
            <Label htmlFor="hol-active">Active</Label>
          </div>
        </div>
    </CompactFormSheet>
  );
}

export function TimeMastersHolidaysPage() {
  usePageTitle('Holidays');
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<(SaveHoliday & { id: string }) | undefined>();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: timeKeys.holidays({}),
    queryFn: () => timeMastersApi.holidays({}),
  });
  const holidays = data?.items ?? [];
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return holidays;
    return holidays.filter((row) =>
      [row.name, row.shiftName, row.holidayDate, row.holidayEndDate]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [holidays, search]);
  const activeCount = holidays.filter((row) => row.isActive).length;
  const scopedCount = holidays.filter((row) => Boolean(row.shiftName)).length;
  const calendarGroups = useMemo(() => {
    const byYear = new Map<number, Map<number, HolidayRow[]>>();
    for (const row of filtered) {
      const date = new Date(row.holidayDate);
      if (Number.isNaN(date.getTime())) continue;
      const year = date.getFullYear();
      const month = date.getMonth();
      if (!byYear.has(year)) byYear.set(year, new Map());
      const months = byYear.get(year)!;
      if (!months.has(month)) months.set(month, []);
      months.get(month)!.push(row);
    }
    return [...byYear.entries()].sort((a, b) => b[0] - a[0]);
  }, [filtered]);

  const del = useMutation({
    mutationFn: (id: string) => timeMastersApi.deleteHoliday(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success('Holiday deleted');
    },
    onError: () => notify.error('Could not delete holiday'),
  });

  const importHolidays = useMutation({
    mutationFn: (file: File) => timeMastersApi.importHolidays(file),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success(
        `Imported ${res.successCount} holidays`,
        res.failedCount ? `${res.failedCount} rows skipped` : undefined,
      );
    },
    onError: () => notify.error('Import failed'),
  });

  const columns = useMemo<ColumnDef<HolidayRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'holidayDate',
        header: 'From',
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.holidayDate)}</span>,
      },
      {
        accessorKey: 'holidayEndDate',
        header: 'To',
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.holidayEndDate)}</span>,
      },
      {
        accessorKey: 'shiftName',
        header: 'Shifts',
        cell: ({ row }) => <span>{row.original.shiftName || 'All shifts'}</span>,
      },
      {
        id: 'restricted',
        header: 'Restricted',
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.isOptional ? 'Restricted' : 'No'}
            tone={row.original.isOptional ? 'warning' : 'neutral'}
          />
        ),
      },
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge label={row.original.isActive ? 'Active' : 'Inactive'} tone={row.original.isActive ? 'success' : 'neutral'} />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const openHoliday = () => {
                  setEditing({
                    id: row.original.id,
                    name: row.original.name,
                    holidayDate: row.original.holidayDate,
                    holidayEndDate: row.original.holidayEndDate,
                    isOptional: row.original.isOptional,
                    isActive: row.original.isActive,
                    appliesToAllDepartments: true,
                    departmentIds: [],
                  });
                  setDialogOpen(true);
          };
          return (
            <TableRowIconActions
              onEdit={openHoliday}
              onDelete={() => del.mutate(row.original.id)}
            />
          );
        },
      },
    ],
    [del],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Holidays"
        description="Create and manage company and location-specific holidays."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => timeMastersApi.exportHolidays({})}
            >
              <Download aria-hidden />
              Export
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={importHolidays.isPending}
              onClick={() => fileRef.current?.click()}
            >
              <Upload aria-hidden />
              {importHolidays.isPending ? 'Importing…' : 'Import'}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,text/csv"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) importHolidays.mutate(file);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              onClick={() => {
                setEditing(undefined);
                setDialogOpen(true);
              }}
            >
              <Plus aria-hidden />
              Add Holiday
            </Button>
          </div>
        }
      />
      <StatGrid>
        <KpiCard label="Total Holidays" value={String(holidays.length)} tone="info" />
        <KpiCard label="Active" value={String(activeCount)} tone="success" />
        <KpiCard label="Inactive" value={String(holidays.length - activeCount)} tone="danger" />
        <KpiCard label="Scoped" value={String(scopedCount)} tone="violet" />
      </StatGrid>
      <ModuleSectionTabs />
      {isLoading ? (
        <TableSkeleton />
      ) : view === 'list' ? (
        <DataTable
          columns={columns}
          data={filtered}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <ToolbarSegmentedControl aria-label="Holiday view">
                  <ToolbarSegmentedItem active={view === 'list'} onClick={() => setView('list')}>
                    {`Holiday List (${filtered.length})`}
                  </ToolbarSegmentedItem>
                  <ToolbarSegmentedItem
                    active={view === 'calendar'}
                    onClick={() => setView('calendar')}
                  >
                    Holiday Calendar
                  </ToolbarSegmentedItem>
                </ToolbarSegmentedControl>
              }
              actions={
                <Input
                  className="w-48 sm:w-56"
                  placeholder="Search holidays…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              }
            />
          )}
        />
      ) : (
        <div className="space-y-4">
          <DataTableToolbar
            search={
              <ToolbarSegmentedControl aria-label="Holiday view">
                <ToolbarSegmentedItem active={view === 'list'} onClick={() => setView('list')}>
                  {`Holiday List (${filtered.length})`}
                </ToolbarSegmentedItem>
                <ToolbarSegmentedItem
                  active={view === 'calendar'}
                  onClick={() => setView('calendar')}
                >
                  Holiday Calendar
                </ToolbarSegmentedItem>
              </ToolbarSegmentedControl>
            }
            actions={
              <Input
                className="w-48 sm:w-56"
                placeholder="Search holidays…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            }
            viewSwitch={null}
          />
          {calendarGroups.length === 0 ? (
            <p className="text-sm text-muted-foreground">No holidays match the current filters.</p>
          ) : (
            calendarGroups.map(([year, months]) => (
              <section key={year} className="space-y-3 rounded-xl border border-border bg-card p-4">
                <h2 className="text-sm font-semibold">{year}</h2>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {[...months.entries()]
                    .sort((a, b) => a[0] - b[0])
                    .map(([month, rows]) => (
                      <div key={`${year}-${month}`} className="rounded-lg border border-border p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {new Date(year, month, 1).toLocaleString(undefined, { month: 'long' })}
                        </p>
                        <ul className="space-y-1.5">
                          {rows.map((row) => (
                            <li key={row.id}>
                              <button
                                type="button"
                                className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/60"
                                onClick={() => {
                                  setEditing({
                                    id: row.id,
                                    name: row.name,
                                    holidayDate: row.holidayDate,
                                    holidayEndDate: row.holidayEndDate,
                                    isOptional: row.isOptional,
                                    isActive: row.isActive,
                                    appliesToAllDepartments: true,
                                    departmentIds: [],
                                  });
                                  setDialogOpen(true);
                                }}
                              >
                                <span className="font-medium">{row.name}</span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {formatDate(row.holidayDate)}
                                  {row.isOptional ? ' · Restricted' : ''}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                </div>
              </section>
            ))
          )}
        </div>
      )}
      <HolidayDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => {
          setDialogOpen(false);
          setEditing(undefined);
        }}
      />
    </PageTransition>
  );
}

// ─── Leave Types ─────────────────────────────────────────────────────────────

const EMPTY_LEAVE_TYPE: Omit<LeaveTypeDetail, 'id'> = {
  code: '',
  name: '',
  maxDaysPerYear: 12,
  isPaid: true,
  isCarryForward: false,
  requiresApproval: true,
  isActive: true,
  isEncashable: false,
  requiresMedicalCertificate: false,
  medicalCertAdjacentToHoliday: false,
  medicalCertSandwich: false,
  isDescriptionMandatory: false,
};

function LeaveTypeDialog({
  open,
  initial,
  onClose,
}: {
  open: boolean;
  initial?: LeaveTypeDetail | undefined;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = Boolean(initial?.id);
  const [draft, setDraft] = useState<Omit<LeaveTypeDetail, 'id'> & { id?: string }>(
    initial ?? EMPTY_LEAVE_TYPE,
  );

  useMemo(() => {
    if (open) setDraft(initial ?? EMPTY_LEAVE_TYPE);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = useMutation({
    mutationFn: (body: Omit<LeaveTypeDetail, 'id'>) =>
      isEdit && draft.id
        ? timeMastersApi.updateLeaveType(draft.id, body)
        : timeMastersApi.createLeaveType(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success(isEdit ? 'Leave type updated' : 'Leave type created');
      onClose();
    },
    onError: () => notify.error('Could not save leave type'),
  });

  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={(v) => !v && onClose()}
      title={isEdit ? 'Edit leave type' : 'New leave type'}
      width="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={save.isPending || !draft.code.trim() || !draft.name.trim()}
            onClick={() => {
              const { id: _id, ...body } = draft;
              save.mutate(body);
            }}
          >
            {save.isPending ? 'Saving…' : 'Save Changes'}
          </Button>
        </>
      }
    >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="lt-code">Code</Label>
            <Input
              id="lt-code"
              value={draft.code}
              onChange={(e) => set('code', e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lt-name">Name</Label>
            <Input
              id="lt-name"
              value={draft.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lt-max">Max days / year</Label>
            <Input
              id="lt-max"
              type="number"
              min={0}
              value={draft.maxDaysPerYear}
              onChange={(e) => set('maxDaysPerYear', Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lt-category">Category</Label>
            <Select
              value={draft.category ?? ''}
              onValueChange={(v) => set('category', v || undefined)}
            >
              <SelectTrigger id="lt-category">
                <SelectValue placeholder="Optional" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Casual">Casual</SelectItem>
                <SelectItem value="Medical">Medical</SelectItem>
                <SelectItem value="Earned">Earned</SelectItem>
                <SelectItem value="Statutory">Statutory</SelectItem>
                <SelectItem value="Unpaid">Unpaid</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {(
            [
              ['isPaid', 'Paid leave'],
              ['isCarryForward', 'Carry forward'],
              ['requiresApproval', 'Requires approval'],
              ['isActive', 'Active'],
              ['isEncashable', 'Encashable'],
              ['isDescriptionMandatory', 'Reason required'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex items-center gap-2">
              <Switch
                id={`lt-${key}`}
                checked={Boolean(draft[key])}
                onCheckedChange={(v) => set(key, v)}
              />
              <Label htmlFor={`lt-${key}`}>{label}</Label>
            </div>
          ))}
        </div>
    </CompactFormSheet>
  );
}

export function TimeMastersLeaveTypesPage({
  panel,
  toolbarSearch,
}: {
  /** When embedded in Leave Policy hub: hide page header / section tabs. */
  panel?: boolean;
  toolbarSearch?: ReactNode;
} = {}) {
  usePageTitle('Leave Types');
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<LeaveTypeDetail | undefined>();

  const { data, isLoading } = useQuery({
    queryKey: timeKeys.types({}),
    queryFn: () => timeMastersApi.leaveTypes({}),
  });
  const { data: summary } = useQuery({
    queryKey: timeKeys.summary,
    queryFn: () => timeMastersApi.leaveSummary(),
  });
  const types = data?.items ?? [];

  const del = useMutation({
    mutationFn: (id: string) => timeMastersApi.deleteLeaveType(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success('Leave type deleted');
    },
    onError: () => notify.error('Could not delete leave type'),
  });

  const columns = useMemo<ColumnDef<LeaveTypeRow>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => <span className="font-medium text-primary">{row.original.code}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      { accessorKey: 'maxDaysPerYear', header: 'Max days / year' },
      { id: 'paid', header: 'Paid', cell: ({ row }) => yesNo(row.original.isPaid) },
      { id: 'carry', header: 'Carry forward', cell: ({ row }) => yesNo(row.original.isCarryForward) },
      { id: 'approval', header: 'Requires approval', cell: ({ row }) => yesNo(row.original.requiresApproval) },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge label={row.original.isActive ? 'Active' : 'Inactive'} tone={row.original.isActive ? 'success' : 'neutral'} />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const openLeaveType = async () => {
                  const detail = await timeMastersApi.leaveType(row.original.id);
                  setEditing(detail);
                  setDialogOpen(true);
          };
          return (
            <TableRowIconActions
              onEdit={() => void openLeaveType()}
              onDelete={() => del.mutate(row.original.id)}
            />
          );
        },
      },
    ],
    [del],
  );

  const content = (
    <>
      {!panel ? (
      <PageHeader
        title="Leave types"
        description="Paid / unpaid, carry-forward and approval rules for each leave type."
        actions={
          <Button
            type="button"
            onClick={() => {
              setEditing(undefined);
              setDialogOpen(true);
            }}
          >
            <Plus aria-hidden />
            New leave type
          </Button>
        }
      />
      ) : null}
      <StatGrid>
        <KpiCard
          label="Active leave types"
          value={String(summary?.activeTypes ?? types.filter((t) => t.isActive).length)}
          icon={CalendarCheck}
          tone="primary"
        />
        <KpiCard label="Pending" value={String(summary?.pending ?? 0)} icon={Hourglass} tone="warning" />
        <KpiCard
          label="Approved (month)"
          value={String(summary?.approvedThisMonth ?? 0)}
          icon={CircleCheck}
          tone="success"
        />
        <KpiCard
          label="Rejected (month)"
          value={String(summary?.rejectedThisMonth ?? 0)}
          icon={XCircle}
          tone="danger"
        />
        <KpiCard
          label="On leave today"
          value={String(summary?.onLeaveToday ?? 0)}
          icon={Clock3}
          tone="info"
        />
      </StatGrid>
      <ModuleSectionTabs />
      {isLoading ? (
        <TableSkeleton />
      ) : (
        <DataTable
          columns={columns}
          data={types}
          toolbar={
            toolbarSearch || panel
              ? (table) => (
                  <DataTableToolbar
                    table={table}
                    search={toolbarSearch}
                    actions={
                      panel ? (
                        <Button
                          type="button"
                          onClick={() => {
                            setEditing(undefined);
                            setDialogOpen(true);
                          }}
                        >
                          <Plus aria-hidden />
                          New leave type
                        </Button>
                      ) : undefined
                    }
                  />
                )
              : undefined
          }
        />
      )}
      <LeaveTypeDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => {
          setDialogOpen(false);
          setEditing(undefined);
        }}
      />
    </>
  );

  if (panel) return <div className="space-y-5">{content}</div>;
  return <PageTransition className="space-y-5">{content}</PageTransition>;
}

// ─── Leave Policies ──────────────────────────────────────────────────────────

type PolicyDraftItem = {
  leaveTypeId: string;
  entitledDays: number;
  accrualFrequency: string;
  isCarryForward: boolean;
};

type PolicyDraft = {
  id?: string;
  code: string;
  name: string;
  description: string;
  year: number;
  isDefault: boolean;
  isActive: boolean;
  items: PolicyDraftItem[];
  assignments: PolicyAssignment[];
};

const EMPTY_POLICY = (): PolicyDraft => ({
  code: '',
  name: '',
  description: '',
  year: new Date().getFullYear(),
  isDefault: false,
  isActive: true,
  items: [],
  assignments: [],
});

function toDraft(detail: PolicyDetail): PolicyDraft {
  return {
    id: detail.id,
    code: detail.code,
    name: detail.name,
    description: detail.description ?? '',
    year: detail.year,
    isDefault: detail.isDefault,
    isActive: detail.isActive,
    items: detail.items.map((item) => ({
      leaveTypeId: item.leaveTypeId,
      entitledDays: Number(item.entitledDays),
      accrualFrequency: item.accrualFrequency || 'Yearly',
      isCarryForward: item.isCarryForward,
    })),
    assignments: detail.assignments ?? [],
  };
}

function PolicyDialog({
  open,
  policyId,
  onClose,
}: {
  open: boolean;
  policyId?: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = Boolean(policyId);
  const [draft, setDraft] = useState<PolicyDraft>(EMPTY_POLICY);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [assignType, setAssignType] = useState<'EmploymentType' | 'Department' | 'Employee'>(
    'EmploymentType',
  );
  const [assignKey, setAssignKey] = useState('');

  const { data: lookups } = useQuery({
    queryKey: timeKeys.lookups,
    queryFn: () => timeMastersApi.lookups(),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setAssignType('EmploymentType');
    setAssignKey('');
    if (!policyId) {
      setDraft(EMPTY_POLICY());
      return;
    }
    setLoadingDetail(true);
    void timeMastersApi
      .policy(policyId)
      .then((detail) => {
        if (!cancelled) setDraft(toDraft(detail));
      })
      .catch((error) => notify.error(error, 'Could not load policy'))
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, policyId]);

  const save = useMutation({
    mutationFn: async () => {
      const body: SavePolicy = {
        code: draft.code.trim(),
        name: draft.name.trim(),
        description: draft.description.trim() || null,
        year: draft.year,
        isDefault: draft.isDefault,
        isActive: draft.isActive,
        items: draft.items.map((item) => ({
          leaveTypeId: item.leaveTypeId,
          entitledDays: item.entitledDays,
          accrualFrequency: item.accrualFrequency,
          isCarryForward: item.isCarryForward,
        })),
      };
      if (draft.id) {
        return timeMastersApi.updatePolicy(draft.id, body);
      }
      return timeMastersApi.createPolicy(body);
    },
    onSuccess: async (saved) => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      const wasCreate = !draft.id;
      notify.success(wasCreate ? 'Policy created' : 'Policy updated');
      if (wasCreate) {
        setDraft(toDraft(saved));
      } else {
        onClose();
      }
    },
    onError: (error) => notify.error(error, 'Could not save policy'),
  });

  const addAssignment = useMutation({
    mutationFn: async () => {
      const id = draft.id;
      if (!id) throw new Error('Save the policy before adding assignments.');
      if (!assignKey.trim()) throw new Error('Select who this policy applies to.');
      return timeMastersApi.addPolicyAssignment(id, {
        targetType: assignType,
        targetKey: assignKey.trim(),
      });
    },
    onSuccess: (row) => {
      setDraft((current) => ({ ...current, assignments: [...current.assignments, row] }));
      setAssignKey('');
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success('Assignment added');
    },
    onError: (error) => notify.error(error, 'Could not add assignment'),
  });

  const removeAssignment = useMutation({
    mutationFn: (id: string) => timeMastersApi.deletePolicyAssignment(id),
    onSuccess: (_void, id) => {
      setDraft((current) => ({
        ...current,
        assignments: current.assignments.filter((row) => row.id !== id),
      }));
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success('Assignment removed');
    },
    onError: (error) => notify.error(error, 'Could not remove assignment'),
  });

  const set = <K extends keyof PolicyDraft>(key: K, value: PolicyDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const updateItem = (index: number, patch: Partial<PolicyDraftItem>) =>
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));

  const addItem = () => {
    const first = lookups?.leaveTypes[0];
    if (!first) {
      notify.error('Add leave types first', 'Create at least one leave type before building a policy.');
      return;
    }
    setDraft((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          leaveTypeId: first.id,
          entitledDays: 12,
          accrualFrequency: lookups?.accrualFrequencies[0] ?? 'Yearly',
          isCarryForward: false,
        },
      ],
    }));
  };

  const removeItem = (index: number) =>
    setDraft((current) => ({
      ...current,
      items: current.items.filter((_, i) => i !== index),
    }));

  const assignOptions = (() => {
    if (!lookups) return [] as { value: string; label: string }[];
    if (assignType === 'EmploymentType') {
      return lookups.employmentTypes.map((value) => ({ value, label: value }));
    }
    if (assignType === 'Department') {
      return lookups.departments.map((row) => ({ value: row.id, label: row.name }));
    }
    return lookups.employees.map((row) => ({
      value: row.id,
      label: row.extra ? `${row.name} (${row.extra})` : row.name,
    }));
  })();

  const canSave =
    draft.code.trim().length > 0 &&
    draft.name.trim().length > 0 &&
    draft.year >= 2000 &&
    draft.items.length > 0 &&
    draft.items.every((item) => item.leaveTypeId && item.entitledDays >= 0);

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={(value) => !value && onClose()}
      title={isEdit ? 'Edit leave policy' : 'New leave policy'}
      description="Bundle leave types for a year, then assign the policy to groups or people."
      width="2xl"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={save.isPending || loadingDetail || !canSave}
            onClick={() => save.mutate()}
          >
            {save.isPending ? 'Saving…' : isEdit || draft.id ? 'Save changes' : 'Create policy'}
          </Button>
        </>
      }
    >
      {loadingDetail ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pol-code">Code</Label>
              <Input
                id="pol-code"
                value={draft.code}
                onChange={(event) => set('code', event.target.value.toUpperCase())}
                placeholder="STD-2026"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pol-name">Name</Label>
              <Input
                id="pol-name"
                value={draft.name}
                onChange={(event) => set('name', event.target.value)}
                placeholder="Standard entitlement"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pol-year">Year</Label>
              <Input
                id="pol-year"
                type="number"
                min={2000}
                max={2100}
                value={draft.year}
                onChange={(event) => set('year', Number(event.target.value) || draft.year)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="pol-desc">Description</Label>
              <Input
                id="pol-desc"
                value={draft.description}
                onChange={(event) => set('description', event.target.value)}
                placeholder="Optional"
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="pol-default"
                checked={draft.isDefault}
                onCheckedChange={(value) => set('isDefault', value)}
              />
              <Label htmlFor="pol-default">Default for this year</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="pol-active"
                checked={draft.isActive}
                onCheckedChange={(value) => set('isActive', value)}
              />
              <Label htmlFor="pol-active">Active</Label>
            </div>
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Leave entitlements</h3>
                <p className="text-xs text-muted-foreground">
                  At least one leave type is required. Saving updates employee balances for assignees.
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addItem}>
                <Plus aria-hidden />
                Add leave type
              </Button>
            </div>
            {draft.items.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
                No leave types yet. Add CL / EL / SL (or other types) with yearly days.
              </p>
            ) : (
              <div className="space-y-3">
                {draft.items.map((item, index) => (
                  <div
                    key={`${item.leaveTypeId}-${index}`}
                    className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1.4fr_0.7fr_0.9fr_auto_auto]"
                  >
                    <div className="space-y-1">
                      <Label>Leave type</Label>
                      <Select
                        value={item.leaveTypeId}
                        onValueChange={(value) => updateItem(index, { leaveTypeId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {(lookups?.leaveTypes ?? []).map((type) => (
                            <SelectItem key={type.id} value={type.id}>
                              {type.extra ? `${type.extra} · ${type.name}` : type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label>Days</Label>
                      <Input
                        type="number"
                        min={0}
                        step={0.5}
                        value={item.entitledDays}
                        onChange={(event) =>
                          updateItem(index, { entitledDays: Number(event.target.value) || 0 })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Accrual</Label>
                      <Select
                        value={item.accrualFrequency}
                        onValueChange={(value) => updateItem(index, { accrualFrequency: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(lookups?.accrualFrequencies?.length
                            ? lookups.accrualFrequencies
                            : ['Yearly', 'Monthly']
                          ).map((freq) => (
                            <SelectItem key={freq} value={freq}>
                              {freq}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end gap-2 pb-1">
                      <Switch
                        id={`pol-carry-${index}`}
                        checked={item.isCarryForward}
                        onCheckedChange={(value) => updateItem(index, { isCarryForward: value })}
                      />
                      <Label htmlFor={`pol-carry-${index}`}>Carry</Label>
                    </div>
                    <div className="flex items-end justify-end">
                      <DeleteIconButton
                        variant="ghost"
                        onClick={() => removeItem(index)}
                        aria-label="Remove leave type"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">Assignments</h3>
              <p className="text-xs text-muted-foreground">
                {draft.id
                  ? 'Who this policy applies to. Saving the policy updates balances for assignees.'
                  : 'Create the policy first, then assign it to employment types, departments, or employees.'}
              </p>
            </div>

            {draft.id ? (
              <>
                <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                  <div className="space-y-1">
                    <Label>Assign by</Label>
                    <Select
                      value={assignType}
                      onValueChange={(value) => {
                        setAssignType(value as typeof assignType);
                        setAssignKey('');
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EmploymentType">Employment type</SelectItem>
                        <SelectItem value="Department">Department</SelectItem>
                        <SelectItem value="Employee">Employee</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Target</Label>
                    <Select value={assignKey} onValueChange={setAssignKey}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select…" />
                      </SelectTrigger>
                      <SelectContent>
                        {assignOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      size="sm"
                      disabled={addAssignment.isPending || !assignKey}
                      onClick={() => addAssignment.mutate()}
                    >
                      Add
                    </Button>
                  </div>
                </div>

                {draft.assignments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No assignments yet.</p>
                ) : (
                  <ul className="divide-y rounded-lg border">
                    {draft.assignments.map((row) => (
                      <li
                        key={row.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                      >
                        <span>
                          <span className="font-medium">{row.targetLabel}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{row.targetType}</span>
                        </span>
                        <DeleteIconButton
                          variant="ghost"
                          onClick={() => removeAssignment.mutate(row.id)}
                          aria-label={`Remove ${row.targetLabel}`}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground">
                Save the policy to unlock assignments.
              </p>
            )}
          </section>
        </div>
      )}
    </CompactFormSheet>
  );
}

export function TimeMastersLeavePoliciesPage({
  panel,
  toolbarSearch,
}: {
  panel?: boolean;
  toolbarSearch?: ReactNode;
} = {}) {
  usePageTitle('Leave Policies');
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();

  const { data, isLoading } = useQuery({
    queryKey: timeKeys.policies({}),
    queryFn: () => timeMastersApi.policies({}),
  });
  const policies = data?.items ?? [];

  const del = useMutation({
    mutationFn: (id: string) => timeMastersApi.deletePolicy(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: timeKeys.all });
      notify.success('Policy deleted');
    },
    onError: (error) => notify.error(error, 'Could not delete policy'),
  });

  const openCreate = () => {
    setEditingId(undefined);
    setDialogOpen(true);
  };

  const openEdit = (id: string) => {
    setEditingId(id);
    setDialogOpen(true);
  };

  const columns = useMemo<ColumnDef<PolicyRow>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => <span className="font-medium text-primary">{row.original.code}</span>,
      },
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'year', header: 'Year' },
      { accessorKey: 'itemCount', header: 'Leave types' },
      { accessorKey: 'assignmentCount', header: 'Assignments' },
      {
        id: 'default',
        header: 'Default',
        cell: ({ row }) =>
          row.original.isDefault ? (
            <StatusBadge label="Default" tone="primary" dot={false} />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.isActive ? 'Active' : 'Inactive'}
            tone={row.original.isActive ? 'success' : 'neutral'}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <TableRowIconActions
            onEdit={() => openEdit(row.original.id)}
            onDelete={() => del.mutate(row.original.id)}
          />
        ),
      },
    ],
    [del],
  );

  const content = (
    <>
      {!panel ? (
      <PageHeader
        title="Leave policies"
        description="Bundle leave types into yearly policies and assign them to employees."
        actions={
            <Button type="button" onClick={openCreate}>
              <Plus aria-hidden />
              New policy
            </Button>
          }
        />
      ) : null}
      <ModuleSectionTabs />
      {isLoading ? (
        <TableSkeleton />
      ) : (
        <DataTable
          columns={columns}
          data={policies}
          toolbar={
            toolbarSearch || panel
              ? (table) => (
                  <DataTableToolbar
                    table={table}
                    search={toolbarSearch}
                    actions={
                      panel ? (
                        <Button type="button" onClick={openCreate}>
              <Plus aria-hidden />
              New policy
            </Button>
                      ) : undefined
                    }
                  />
                )
              : undefined
          }
        />
      )}
      <PolicyDialog
        open={dialogOpen}
        policyId={editingId}
        onClose={() => {
          setDialogOpen(false);
          setEditingId(undefined);
        }}
      />
    </>
  );

  if (panel) return <div className="space-y-5">{content}</div>;
  return <PageTransition className="space-y-5">{content}</PageTransition>;
}
