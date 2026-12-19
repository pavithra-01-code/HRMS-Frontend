import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
  useEssCancelLeave,
  useEssLeaveLookups,
  useEssLeaveRequests,
  useEssLeaveSummary,
  useEssSaveLeave,
} from '@/modules/ess/hooks/useEssLeave';
import { formatDayLabel, isoDate } from '@/modules/ess/utils/dates';
import { statusTone } from '@/modules/ess/utils/statusTone';
import { EmployeeSplBalancePanel } from '@/modules/leave/spl/EmployeeSplBalancePanel';
import { SplLeadershipDashboardPage } from '@/modules/leave/spl/SplLeadershipDashboardPage';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { splApi, splKeys } from '@/services/hrms/spl';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

function ApplyLeaveScreen() {
  const qc = useQueryClient();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [pane, setPane] = useState<'summary' | 'requests' | 'spl-leadership'>('summary');
  const [open, setOpen] = useState(false);
  const summary = useEssLeaveSummary(year);
  const requests = useEssLeaveRequests(year);
  const lookups = useEssLeaveLookups();
  const mySpl = useQuery({
    queryKey: splKeys.mySummary(year),
    queryFn: () => splApi.getMySummary(year),
    retry: false,
  });
  const save = useEssSaveLeave();
  const cancel = useEssCancelLeave();

  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState(isoDate(new Date()));
  const [endDate, setEndDate] = useState(isoDate(new Date()));
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDaySession, setHalfDaySession] = useState('FirstHalf');
  const [reason, setReason] = useState('');

  const leaveTypes = lookups.data?.leaveTypes ?? [];

  const selectedType = useMemo(
    () => leaveTypes.find((type) => type.id === leaveTypeId),
    [leaveTypeId, leaveTypes],
  );

  function openApply(preferredTypeId?: string) {
    setLeaveTypeId(preferredTypeId || (leaveTypes[0]?.id ?? ''));
    setStartDate(isoDate(new Date()));
    setEndDate(isoDate(new Date()));
    setIsHalfDay(false);
    setReason('');
    setOpen(true);
  }

  function openApplySpl() {
    const splType = leaveTypes.find(
      (t) =>
        t.code.toUpperCase() === 'SPL' ||
        t.name.toLowerCase().includes('special permission leave'),
    );
    openApply(splType?.id);
  }

  async function onSubmit() {
    if (!leaveTypeId) {
      notify.warning('Select a leave type');
      return;
    }
    if (!startDate || !endDate) {
      notify.warning('Start and end dates are required');
      return;
    }
    if (endDate < startDate) {
      notify.warning('End date cannot be before start date');
      return;
    }
    if (selectedType?.isDescriptionMandatory && !reason.trim()) {
      notify.warning('Reason is required for this leave type');
      return;
    }
    await save.mutateAsync({
      leaveTypeId,
      startDate,
      endDate,
      isHalfDay,
      halfDaySession: isHalfDay ? halfDaySession : null,
      reason: reason.trim(),
      handoverToEmployeeId: null,
    });
    void qc.invalidateQueries({ queryKey: splKeys.all });
    setOpen(false);
    setPane('requests');
  }

  return (
    <MemberScreen
      title="My Leave"
      description="Balances and requests from your leave policy."
      actions={
        <Button type="button" onClick={() => openApply()}>
          <CalendarPlus />
          Apply Leave
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {summary.isLoading
            ? 'Loading balances…'
            : `Booked ${summary.data?.bookedDays ?? 0} day(s)${
                summary.data?.pendingDays
                  ? ` · Pending ${summary.data.pendingDays} day(s)`
                  : ''
              }`}
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setYear((y) => y - 1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm font-medium">
            01-Jan-{year} – 31-Dec-{year}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={() => setYear((y) => y + 1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={pane === 'summary' ? 'default' : 'outline'}
          onClick={() => setPane('summary')}
        >
          Leave Summary
        </Button>
        <Button
          type="button"
          size="sm"
          variant={pane === 'requests' ? 'default' : 'outline'}
          onClick={() => setPane('requests')}
        >
          Leave Requests
        </Button>
        {mySpl.data?.isAuthorizedLeader ? (
          <Button
            type="button"
            size="sm"
            variant={pane === 'spl-leadership' ? 'default' : 'outline'}
            onClick={() => setPane('spl-leadership')}
          >
            <Award className="mr-1.5 size-4" />
            Leadership SPL Dashboard
          </Button>
        ) : null}
      </div>

      {summary.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(summary.error)}
        </p>
      ) : null}

      {pane === 'spl-leadership' ? (
        <SplLeadershipDashboardPage />
      ) : pane === 'summary' ? (
        <>
          {summary.data && !summary.data.hasEmployeeProfile ? (
            <p className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
              This login is not linked to an employee profile, so leave balances are empty.
            </p>
          ) : null}
          {summary.isLoading ? <LoadingState variant="rows" rows={3} /> : null}
          {mySpl.data ? (
            <EmployeeSplBalancePanel
              spl={mySpl.data}
              onApplySpl={mySpl.data.availableSpl > 0 ? openApplySpl : undefined}
              onOpenLeadershipDashboard={
                mySpl.data.isAuthorizedLeader ? () => setPane('spl-leadership') : undefined
              }
            />
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(summary.data?.leaveTypes ?? [])
              .filter((type) => type.code.toUpperCase() !== 'SPL')
              .map((type) => (
                <SectionCard key={type.id} title={type.name}>
                  <p className="text-2xl font-semibold tabular-nums">{type.availableDays}</p>
                  <p className="text-xs text-muted-foreground">
                    Available · Booked {type.usedDays} of{' '}
                    {type.entitledDays + type.carriedForwardDays}
                  </p>
                </SectionCard>
              ))}
          </div>
          {!summary.isLoading && (summary.data?.leaveTypes.length ?? 0) === 0 ? (
            <EmptyState
              title="No leave types"
              description="Ask HR to assign a leave policy and sync balances."
            />
          ) : null}
          <SectionCard title="Upcoming leaves & holidays">
            {(summary.data?.upcoming.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing upcoming in this year.</p>
            ) : (
              <ul className="divide-y">
                {summary.data?.upcoming.map((item) => (
                  <li
                    key={`${item.kind}-${item.startDate}-${item.title}`}
                    className="flex flex-wrap justify-between gap-2 py-2 text-sm"
                  >
                    <span>
                      {item.title}
                      {item.isOptional ? ' (optional)' : ''}
                      {item.status ? ` · ${item.status}` : ''}
                    </span>
                    <span className="text-muted-foreground">
                      {formatDayLabel(item.startDate)}
                      {item.endDate ? ` – ${formatDayLabel(item.endDate)}` : ''} · {item.kind}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </>
      ) : (
        <SectionCard title="Leave requests">
          {requests.isLoading ? <LoadingState variant="rows" /> : null}
          {(requests.data?.length ?? 0) === 0 && !requests.isLoading ? (
            <EmptyState title="No leave requests" description="Apply leave to see requests here." />
          ) : (
            <ul className="divide-y rounded-lg border">
              {(requests.data ?? []).map((row) => (
                <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-medium">
                      {row.leaveTypeName} · {row.totalDays} day(s)
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDayLabel(row.startDate)} – {formatDayLabel(row.endDate)}
                    </p>
                    <p className="text-sm text-muted-foreground">{row.reason || '—'}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge label={row.status} tone={statusTone(row.status)} />
                    {/pend|draft|submit/i.test(row.status) ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={cancel.isPending}
                        onClick={() =>
                          cancel.mutate(row.id, {
                            onSuccess: () => void qc.invalidateQueries({ queryKey: splKeys.all }),
                          })
                        }
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title="Apply leave"
        description={
          lookups.data?.employeeName
            ? `Requesting as ${lookups.data.employeeName}`
            : 'Submit for manager approval'
        }
        width="lg"
        summary={
          <CompactSummaryCard
            icon={<CalendarPlus className="size-5" aria-hidden />}
            title="Leave request"
            subtitle="Pending manager approval"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={save.isPending} onClick={onSubmit}>
              Submit
            </Button>
          </>
        }
      >
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Leave type</Label>
              <Select value={leaveTypeId} onValueChange={setLeaveTypeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {leaveTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>From</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>To</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isHalfDay} onCheckedChange={(v) => setIsHalfDay(v === true)} />
              Half day
            </label>
            {isHalfDay ? (
              <div className="space-y-1.5">
                <Label>Session</Label>
                <Select value={halfDaySession} onValueChange={setHalfDaySession}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FirstHalf">First half</SelectItem>
                    <SelectItem value="SecondHalf">Second half</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
            </div>
          </div>
      </CompactFormSheet>
    </MemberScreen>
  );
}

export default memberOnly(ApplyLeaveScreen, 'E-6', 'Apply Leave');
