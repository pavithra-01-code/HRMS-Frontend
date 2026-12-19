import { ChevronDown, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { toneStyle } from '@/components/common/tones';
import { LoadingState } from '@/components/feedback/LoadingState';
import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  ATTENDANCE_REQUEST_TYPES,
  attendanceTypeLabel,
  type AttendanceRequestKind,
} from '@/modules/ess/constants/attendanceRequests';
import {
  useEssAttendanceReasons,
  useEssAttendanceRequests,
  useEssSubmitAttendanceRequest,
} from '@/modules/ess/hooks/useEssAttendance';
import { isoDate } from '@/modules/ess/utils/dates';
import { statusTone } from '@/modules/ess/utils/statusTone';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { attendanceApi, attendanceKeys } from '@/services/hrms/attendance';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';
import { QuietEmpty } from '../home/QuietEmpty';
import { AttendanceInnerNav } from './AttendanceInnerNav';
import {
  formatRequestDates,
  formatWindows,
  isApprovedStatus,
  isOpenStatus,
  isRejectedStatus,
  KIND_UI,
  kindOfRequest,
} from './attendance/requestDisplay';

const KINDS = Object.keys(ATTENDANCE_REQUEST_TYPES) as AttendanceRequestKind[];

type ListFilter = 'all' | 'open' | 'approved' | 'rejected' | AttendanceRequestKind;

function policyRequestType(kind: AttendanceRequestKind): string {
  if (kind === 'wfh') return 'WorkFromHome';
  if (kind === 'onduty') return 'OnDuty';
  if (kind === 'hourly') return 'HourlyPermission';
  return 'Regularization';
}

function RegularizeWfhOnDutyScreen() {
  const requests = useEssAttendanceRequests();
  const submit = useEssSubmitAttendanceRequest();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<AttendanceRequestKind>('regularization');
  const [type, setType] = useState<string>(
    ATTENDANCE_REQUEST_TYPES.regularization.types[0].value,
  );
  const [attendanceDate, setAttendanceDate] = useState(isoDate(new Date()));
  const [endDate, setEndDate] = useState(isoDate(new Date()));
  const [checkIn, setCheckIn] = useState('09:15');
  const [checkOut, setCheckOut] = useState('18:15');
  const [reasonId, setReasonId] = useState('');
  const [reason, setReason] = useState('');
  const [filter, setFilter] = useState<ListFilter>('all');

  const reasons = useEssAttendanceReasons(kind === 'regularization' && open);
  const effectivePolicy = useQuery({
    queryKey: attendanceKeys.effectivePolicy(policyRequestType(kind), attendanceDate),
    queryFn: () => attendanceApi.effectivePolicy(policyRequestType(kind), attendanceDate),
    enabled: open,
  });
  const rows = useMemo(() => {
    const list = [...(requests.data ?? [])];
    list.sort((left, right) => {
      const rank = (status: string) =>
        isOpenStatus(status) ? 0 : isRejectedStatus(status) ? 1 : 2;
      return rank(left.status) - rank(right.status) || right.attendanceDate.localeCompare(left.attendanceDate);
    });
    return list;
  }, [requests.data]);

  const pending = rows.filter((row) => isOpenStatus(row.status)).length;
  const approved = rows.filter((row) => isApprovedStatus(row.status)).length;
  const rejected = rows.filter((row) => isRejectedStatus(row.status)).length;
  const typeOptions = ATTENDANCE_REQUEST_TYPES[kind].types;
  const isWfh = kind === 'wfh';
  const kindUi = KIND_UI[kind];

  const visible = rows.filter((row) => {
    if (filter === 'open') return isOpenStatus(row.status);
    if (filter === 'approved') return isApprovedStatus(row.status);
    if (filter === 'rejected') return isRejectedStatus(row.status);
    if (filter === 'all') return true;
    return kindOfRequest(row.regularizationType) === filter;
  });

  const filters: { id: ListFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: rows.length },
    { id: 'open', label: 'Open', count: pending },
    { id: 'approved', label: 'Approved', count: approved },
    ...(rejected ? [{ id: 'rejected' as const, label: 'Rejected', count: rejected }] : []),
  ];

  function openDialog(next: AttendanceRequestKind) {
    setKind(next);
    setType(ATTENDANCE_REQUEST_TYPES[next].types[0].value);
    setAttendanceDate(isoDate(new Date()));
    setEndDate(isoDate(new Date()));
    setReason('');
    setReasonId('');
    setOpen(true);
  }

  async function onSubmit() {
    if (!attendanceDate) {
      notify.warning('Attendance date is required');
      return;
    }
    if (isWfh && endDate < attendanceDate) {
      notify.warning('End date cannot be earlier than start date');
      return;
    }
    if (!isWfh && checkOut <= checkIn) {
      notify.warning('Check-out must be after check-in');
      return;
    }
    let finalReason = reason.trim();
    let attendanceReasonId: string | null = null;
    if (kind === 'regularization' && reasonId) {
      const selected = reasons.data?.find((item) => item.id === reasonId);
      if (selected && (!finalReason || finalReason === selected.name)) {
        finalReason = selected.name;
        attendanceReasonId = reasonId;
      }
    }
    if (!finalReason) {
      notify.warning('Reason is required');
      return;
    }
    if (finalReason.length < 5) {
      notify.warning('Reason must be at least 5 characters');
      return;
    }
    await submit.mutateAsync({
      attendanceDate,
      endDate: isWfh ? endDate : null,
      regularizationType: type,
      reason: finalReason,
      attendanceReasonId,
      windows: isWfh ? [] : [{ checkIn, checkOut }],
    });
    setOpen(false);
    setReason('');
    setReasonId('');
  }

  return (
    <MemberScreen
      title="Attendance requests"
      documentTitle="Regularize · WFH · On duty"
      description="Correct a missed punch, or apply for on duty, work from home, or hourly permission."
      actions={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" size="sm">
              <Plus className="size-4" />
              New request
              <ChevronDown className="size-3.5 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {KINDS.map((key) => {
              const ItemIcon = KIND_UI[key].icon;
              return (
                <DropdownMenuItem key={key} onSelect={() => openDialog(key)}>
                  <ItemIcon className="size-4" />
                  {ATTENDANCE_REQUEST_TYPES[key].title}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      }
    >
      <AttendanceInnerNav />

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {KINDS.map((key) => {
          const meta = KIND_UI[key];
          const Icon = meta.icon;
          return (
            <button
              key={key}
              type="button"
              className="flex items-start gap-3 rounded-xl border bg-card px-3.5 py-3 text-left transition-colors hover:border-primary/30 hover:bg-accent/40"
              onClick={() => openDialog(key)}
            >
              <span className={cn('mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg', toneStyle(meta.tone).soft)}>
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{ATTENDANCE_REQUEST_TYPES[key].title}</span>
                <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{meta.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      {requests.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(requests.error)}
        </p>
      ) : null}

      <SectionCard
        title="My requests"
        description={
          rows.length
            ? `${pending} open · ${approved} approved · ${rows.length} total`
            : 'Requests you send go to your reporting manager'
        }
        contentClassName="space-y-3"
      >
        {requests.isLoading ? <LoadingState variant="rows" /> : null}

        {rows.length > 0 ? (
          <div
            className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
            role="tablist"
            aria-label="Filter requests"
          >
            {filters.map((option) => {
              const active = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )}
                  onClick={() => setFilter(option.id)}
                >
                  {option.label}
                  <span className="ml-1 tabular-nums opacity-80">{option.count}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {!requests.isLoading && visible.length === 0 ? (
          <QuietEmpty
            title={rows.length ? 'Nothing in this filter' : 'No attendance requests yet'}
            hint={rows.length ? 'Try another status.' : 'Use New request or a card above to get started.'}
          />
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border">
            {visible.map((row) => {
              const requestKind = kindOfRequest(row.regularizationType);
              const meta = KIND_UI[requestKind];
              const Icon = meta.icon;
              const windowLabel = formatWindows(row.windows);
              return (
                <li key={row.id} className="flex items-start gap-3 px-3.5 py-3">
                  <span
                    className={cn(
                      'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg',
                      toneStyle(meta.tone).soft,
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-semibold">
                        {attendanceTypeLabel(row.regularizationType)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatRequestDates(row.attendanceDate, row.endDate)}
                      </p>
                    </div>
                    {row.reason ? (
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">{row.reason}</p>
                    ) : null}
                    {windowLabel ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">{windowLabel}</p>
                    ) : null}
                  </div>
                  <StatusBadge label={row.status} tone={statusTone(row.status)} />
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title={ATTENDANCE_REQUEST_TYPES[kind].title}
        description={`${kindUi.hint}. Your reporting manager reviews this before it is applied.`}
        width="lg"
        summary={
          <CompactSummaryCard
            icon={<kindUi.icon className="size-5" aria-hidden />}
            title={ATTENDANCE_REQUEST_TYPES[kind].title}
            subtitle="Pending manager approval"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={submit.isPending} onClick={onSubmit}>
              Send for approval
            </Button>
          </>
        }
      >
          <div className="grid gap-3">
            {effectivePolicy.data?.guidanceMessage ? (
              <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/40 dark:text-sky-100">
                {effectivePolicy.data.guidanceMessage}
                {effectivePolicy.data.applicationDeadline
                  ? ` Deadline: ${effectivePolicy.data.applicationDeadline}.`
                  : ''}
              </p>
            ) : null}
            {typeOptions.length > 1 ? (
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {typeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className={cn('grid gap-3', isWfh ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
              <div className="space-y-1.5">
                <Label>{isWfh ? 'From date' : 'Date'}</Label>
                <Input type="date" value={attendanceDate} onChange={(e) => setAttendanceDate(e.target.value)} />
              </div>
              {isWfh ? (
                <div className="space-y-1.5">
                  <Label>To date</Label>
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label>{kind === 'hourly' ? 'From' : 'Check-in'}</Label>
                    <Input type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{kind === 'hourly' ? 'To' : 'Check-out'}</Label>
                    <Input type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
                  </div>
                </>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="attendance-reason">Reason</Label>
              {kind === 'regularization' && (reasons.data?.length ?? 0) > 0 ? (
                <Select
                  value={reasonId || undefined}
                  onValueChange={(next) => {
                    setReasonId(next);
                    const selected = reasons.data?.find((item) => item.id === next);
                    if (selected) setReason(selected.name);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pick a common reason (optional)" />
                  </SelectTrigger>
                  <SelectContent className="z-[80]">
                    {reasons.data?.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <Textarea
                id="attendance-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={100}
                placeholder={
                  kind === 'regularization'
                    ? 'Why does this need correcting?'
                    : 'A short note for your manager'
                }
              />
            </div>
          </div>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(RegularizeWfhOnDutyScreen, 'E-5', 'Regularize · WFH · On duty');
