import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Home,
  MoreHorizontal,
  Plus,
  Timer,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ModuleSectionTabs } from '@/components/navigation/ModuleSectionTabs';
import {
  ToolbarSegmentedControl,
  ToolbarSegmentedItem,
} from '@/components/navigation/ToolbarSegmentedControl';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';
import {
  attendanceRequestPoliciesApi,
  attendanceRequestPolicyKeys,
  type AttendanceRequestType,
  type SaveAttendanceRequestPolicy,
} from '@/services/hrms/attendanceRequestPolicies';
import { timeMastersApi, timeKeys } from '@/services/hrms/timeMasters';

type ConfigTab = 'basic' | 'rules' | 'approval' | 'reminders' | 'applicability';
type DrawerStep = 'basic' | 'rules' | 'approval' | 'reminders' | 'applicability' | 'review';

const DRAWER_STEPS: { id: DrawerStep; label: string }[] = [
  { id: 'basic', label: 'Basic' },
  { id: 'rules', label: 'Rules' },
  { id: 'approval', label: 'Approval' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'applicability', label: 'Applicability' },
  { id: 'review', label: 'Review' },
];

const REQUEST_TYPES: {
  id: AttendanceRequestType;
  label: string;
  short: string;
  icon: typeof CalendarClock;
}[] = [
  { id: 'Regularization', label: 'Regularization', short: 'Regularization Policies', icon: CalendarClock },
  { id: 'WorkFromHome', label: 'Work From Home (WFH)', short: 'WFH Policies', icon: Home },
  { id: 'OnDuty', label: 'On Duty (OD)', short: 'On Duty Policies', icon: Briefcase },
  { id: 'HourlyPermission', label: 'Hourly Permission', short: 'Hourly Permission Policies', icon: Timer },
];

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function boolOf(source: Record<string, unknown>, path: string[], fallback = false): boolean {
  let cursor: unknown = source;
  for (const key of path) {
    if (!cursor || typeof cursor !== 'object') return fallback;
    cursor = (cursor as Record<string, unknown>)[key];
  }
  return typeof cursor === 'boolean' ? cursor : fallback;
}

function textOf(source: Record<string, unknown>, path: string[], fallback: string): string {
  let cursor: unknown = source;
  for (const key of path) {
    if (!cursor || typeof cursor !== 'object') return fallback;
    cursor = (cursor as Record<string, unknown>)[key];
  }
  return typeof cursor === 'string' && cursor.trim() ? cursor : fallback;
}

function numOf(source: Record<string, unknown>, path: string[], fallback = 0): number {
  let cursor: unknown = source;
  for (const key of path) {
    if (!cursor || typeof cursor !== 'object') return fallback;
    cursor = (cursor as Record<string, unknown>)[key];
  }
  return typeof cursor === 'number' ? cursor : fallback;
}

function setPath(source: Record<string, unknown>, path: string[], value: unknown): Record<string, unknown> {
  const clone = structuredClone(source);
  let cursor: Record<string, unknown> = clone;
  for (let i = 0; i < path.length - 1; i += 1) {
    const key = path[i]!;
    const next = cursor[key];
    if (!next || typeof next !== 'object' || Array.isArray(next)) cursor[key] = {};
    cursor = cursor[key] as Record<string, unknown>;
  }
  cursor[path[path.length - 1]!] = value;
  return clone;
}

function ToggleRow({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  hint?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-border/70 bg-background px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function NumberRow({
  label,
  value,
  onChange,
  suffix,
  disabled,
  hint,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <div className="flex items-center gap-2">
        <Input
          type="number"
          className="h-9"
          disabled={disabled}
          value={Number.isFinite(value) ? value : 0}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {suffix ? <span className="text-xs text-muted-foreground whitespace-nowrap">{suffix}</span> : null}
      </div>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border/80 bg-card p-4 shadow-sm space-y-3">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function RulesEditor({
  requestType,
  rules,
  onChange,
}: {
  requestType: AttendanceRequestType;
  rules: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const set = (path: string[], value: unknown) => onChange(setPath(rules, path, value));

  if (requestType === 'Regularization') {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Application Window">
          <ToggleRow label="Allow past-date regularization" checked={boolOf(rules, ['application', 'allowBackdated'], true)} onChange={(v) => set(['application', 'allowBackdated'], v)} />
          <NumberRow label="Maximum backdated days" value={numOf(rules, ['application', 'maxBackdatedDays'], 7)} onChange={(v) => set(['application', 'maxBackdatedDays'], v)} suffix="days" />
          <ToggleRow label="Allow same-day regularization" checked={boolOf(rules, ['application', 'allowSameDay'], true)} onChange={(v) => set(['application', 'allowSameDay'], v)} />
          <ToggleRow label="Allow future-date regularization" checked={boolOf(rules, ['application', 'allowFuture'], false)} onChange={(v) => set(['application', 'allowFuture'], v)} />
        </SectionCard>
        <SectionCard title="Request Limits">
          <NumberRow label="Maximum requests per week" value={numOf(rules, ['limits', 'maxRequestsPerWeek'], 1)} onChange={(v) => set(['limits', 'maxRequestsPerWeek'], v)} />
          <NumberRow label="Maximum requests per month" value={numOf(rules, ['limits', 'maxRequestsPerMonth'], 4)} onChange={(v) => set(['limits', 'maxRequestsPerMonth'], v)} />
          <NumberRow label="Maximum regularized days per month" value={numOf(rules, ['limits', 'maxRegularizedDaysPerMonth'], 4)} onChange={(v) => set(['limits', 'maxRegularizedDaysPerMonth'], v)} />
        </SectionCard>
        <SectionCard title="Punch Configuration">
          {([
            ['addNewPunch', 'Add new punch'],
            ['replaceFirstCheckIn', 'Replace first check-in'],
            ['replaceLastCheckOut', 'Replace last check-out'],
            ['allowCheckInCorrection', 'Allow check-in correction'],
            ['allowCheckOutCorrection', 'Allow check-out correction'],
          ] as const).map(([key, label]) => (
            <ToggleRow key={key} label={label} checked={boolOf(rules, ['punch', key], true)} onChange={(v) => set(['punch', key], v)} />
          ))}
        </SectionCard>
        <SectionCard title="Request Validation">
          <ToggleRow label="Reason / description mandatory" checked={boolOf(rules, ['validation', 'reasonMandatory'], true)} onChange={(v) => set(['validation', 'reasonMandatory'], v)} />
          <NumberRow label="Minimum reason length" value={numOf(rules, ['validation', 'minReasonLength'], 10)} onChange={(v) => set(['validation', 'minReasonLength'], v)} suffix="characters" />
          <ToggleRow label="Supporting document required" checked={boolOf(rules, ['validation', 'documentRequired'], true)} onChange={(v) => set(['validation', 'documentRequired'], v)} />
          <NumberRow label="Document required after" value={numOf(rules, ['validation', 'documentRequiredAfterDays'], 3)} onChange={(v) => set(['validation', 'documentRequiredAfterDays'], v)} suffix="days" />
          <ToggleRow label="Prevent duplicate requests" checked={boolOf(rules, ['validation', 'preventDuplicates'], true)} onChange={(v) => set(['validation', 'preventDuplicates'], v)} />
          <ToggleRow label="Prevent overlapping requests" checked={boolOf(rules, ['validation', 'preventOverlaps'], true)} onChange={(v) => set(['validation', 'preventOverlaps'], v)} />
        </SectionCard>
        <SectionCard title="Additional Rules">
          <ToggleRow label="Allow only on approved remote days" checked={boolOf(rules, ['additional', 'allowOnlyOnApprovedRemoteDays'], false)} onChange={(v) => set(['additional', 'allowOnlyOnApprovedRemoteDays'], v)} />
          <ToggleRow label="Restrict to working days only" checked={boolOf(rules, ['additional', 'restrictToWorkingDays'], false)} onChange={(v) => set(['additional', 'restrictToWorkingDays'], v)} />
          <ToggleRow label="Allow regularization on holidays" checked={boolOf(rules, ['additional', 'allowOnHolidays'], true)} onChange={(v) => set(['additional', 'allowOnHolidays'], v)} />
          <ToggleRow label="Allow late application exception" checked={boolOf(rules, ['lateException', 'enabled'], false)} onChange={(v) => set(['lateException', 'enabled'], v)} />
        </SectionCard>
      </div>
    );
  }

  if (requestType === 'WorkFromHome') {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Application Rules">
          <NumberRow label="Minimum advance notice" value={numOf(rules, ['application', 'minAdvanceNoticeDays'], 1)} onChange={(v) => set(['application', 'minAdvanceNoticeDays'], v)} suffix="day(s)" />
          <NumberRow
            label="Deadline extension"
            value={numOf(rules, ['application', 'deadlineExtensionDays'], 30)}
            onChange={(v) => set(['application', 'deadlineExtensionDays'], Math.max(0, Math.trunc(v)))}
            suffix="days"
            hint="Extra days after the planned WFH date. With 1 day advance notice and 18:00, 30 lets a 6 Nov request be filed until 5 Dec 18:00."
          />
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Cutoff time</Label>
            <Input
              type="time"
              className="h-9"
              value={textOf(rules, ['application', 'deadlineTime'], '18:00')}
              onChange={(event) => set(['application', 'deadlineTime'], event.target.value || '18:00')}
            />
          </div>
          <ToggleRow label="Allow same-day request" checked={boolOf(rules, ['application', 'allowSameDay'], true)} onChange={(v) => set(['application', 'allowSameDay'], v)} />
          <ToggleRow label="Allow backdated request" checked={boolOf(rules, ['application', 'allowBackdated'], false)} onChange={(v) => set(['application', 'allowBackdated'], v)} />
          <NumberRow label="Maximum backdated days" value={numOf(rules, ['application', 'maxBackdatedDays'], 0)} onChange={(v) => set(['application', 'maxBackdatedDays'], v)} suffix="days" disabled={!boolOf(rules, ['application', 'allowBackdated'], false)} />
        </SectionCard>
        <SectionCard title="WFH Limits">
          <NumberRow label="Maximum days per week" value={numOf(rules, ['limits', 'maxDaysPerWeek'], 2)} onChange={(v) => set(['limits', 'maxDaysPerWeek'], v)} />
          <NumberRow label="Maximum days per month" value={numOf(rules, ['limits', 'maxDaysPerMonth'], 8)} onChange={(v) => set(['limits', 'maxDaysPerMonth'], v)} />
          <NumberRow label="Maximum consecutive WFH days" value={numOf(rules, ['limits', 'maxConsecutiveDays'], 3)} onChange={(v) => set(['limits', 'maxConsecutiveDays'], v)} />
        </SectionCard>
        <SectionCard title="Restrictions">
          <ToggleRow label="Restrict on weekends" checked={boolOf(rules, ['allowedDays', 'restrictWeekends'], true)} onChange={(v) => set(['allowedDays', 'restrictWeekends'], v)} />
          <ToggleRow label="Restrict on company holidays" checked={boolOf(rules, ['allowedDays', 'restrictHolidays'], true)} onChange={(v) => set(['allowedDays', 'restrictHolidays'], v)} />
          <ToggleRow label="Allow only on approved remote days" checked={boolOf(rules, ['allowedDays', 'allowOnlyApprovedRemoteDays'], false)} onChange={(v) => set(['allowedDays', 'allowOnlyApprovedRemoteDays'], v)} />
        </SectionCard>
        <SectionCard title="Request Form Settings">
          <ToggleRow label="Reason / description mandatory" checked={boolOf(rules, ['validation', 'reasonMandatory'], true)} onChange={(v) => set(['validation', 'reasonMandatory'], v)} />
          <NumberRow label="Minimum reason length" value={numOf(rules, ['validation', 'minReasonLength'], 10)} onChange={(v) => set(['validation', 'minReasonLength'], v)} suffix="characters" />
          <ToggleRow label="Supporting document required" checked={boolOf(rules, ['validation', 'documentRequired'], false)} onChange={(v) => set(['validation', 'documentRequired'], v)} />
        </SectionCard>
        <SectionCard title="Remote Attendance">
          <ToggleRow label="Auto-create WFH request on remote check-in" checked={boolOf(rules, ['remoteAttendance', 'autoCreateOnRemoteCheckIn'], false)} onChange={(v) => set(['remoteAttendance', 'autoCreateOnRemoteCheckIn'], v)} />
          <ToggleRow label="Allow punch before approval" checked={boolOf(rules, ['remoteAttendance', 'allowPunchBeforeApproval'], true)} onChange={(v) => set(['remoteAttendance', 'allowPunchBeforeApproval'], v)} />
          <ToggleRow label="Allow WFH if On Duty exists" checked={boolOf(rules, ['remoteAttendance', 'allowWithOnDuty'], false)} onChange={(v) => set(['remoteAttendance', 'allowWithOnDuty'], v)} />
          <ToggleRow label="Allow WFH after office hours" checked={boolOf(rules, ['remoteAttendance', 'allowAfterOfficeHours'], false)} onChange={(v) => set(['remoteAttendance', 'allowAfterOfficeHours'], v)} />
        </SectionCard>
      </div>
    );
  }

  if (requestType === 'OnDuty') {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Application Rules">
          <NumberRow label="Minimum advance notice" value={numOf(rules, ['application', 'minAdvanceNoticeDays'], 1)} onChange={(v) => set(['application', 'minAdvanceNoticeDays'], v)} suffix="day(s)" />
          <ToggleRow label="Allow same-day request" checked={boolOf(rules, ['application', 'allowSameDay'], true)} onChange={(v) => set(['application', 'allowSameDay'], v)} />
          <ToggleRow label="Allow backdated request" checked={boolOf(rules, ['application', 'allowBackdated'], true)} onChange={(v) => set(['application', 'allowBackdated'], v)} />
          <NumberRow label="Maximum backdated days" value={numOf(rules, ['application', 'maxBackdatedDays'], 3)} onChange={(v) => set(['application', 'maxBackdatedDays'], v)} suffix="days" />
          <ToggleRow label="Allow future-date request" checked={boolOf(rules, ['application', 'allowFuture'], true)} onChange={(v) => set(['application', 'allowFuture'], v)} />
        </SectionCard>
        <SectionCard title="Duration Settings">
          <ToggleRow label="Allow full-day OD" checked={boolOf(rules, ['duration', 'allowFullDay'], true)} onChange={(v) => set(['duration', 'allowFullDay'], v)} />
          <ToggleRow label="Allow half-day OD" checked={boolOf(rules, ['duration', 'allowHalfDay'], true)} onChange={(v) => set(['duration', 'allowHalfDay'], v)} />
          <ToggleRow label="Allow hourly OD" checked={boolOf(rules, ['duration', 'allowHourly'], true)} onChange={(v) => set(['duration', 'allowHourly'], v)} />
          <NumberRow label="Minimum duration" value={numOf(rules, ['duration', 'minDurationHours'], 1)} onChange={(v) => set(['duration', 'minDurationHours'], v)} suffix="hour(s)" />
          <NumberRow label="Maximum duration per request" value={numOf(rules, ['duration', 'maxDurationHours'], 8)} onChange={(v) => set(['duration', 'maxDurationHours'], v)} suffix="hour(s)" />
          <NumberRow label="Maximum days per request" value={numOf(rules, ['duration', 'maxDaysPerRequest'], 5)} onChange={(v) => set(['duration', 'maxDaysPerRequest'], v)} />
          <NumberRow label="Maximum OD days per month" value={numOf(rules, ['duration', 'maxDaysPerMonth'], 10)} onChange={(v) => set(['duration', 'maxDaysPerMonth'], v)} />
        </SectionCard>
        <SectionCard title="Request Details & Validation">
          <ToggleRow label="OD type mandatory" checked={boolOf(rules, ['validation', 'odTypeMandatory'], true)} onChange={(v) => set(['validation', 'odTypeMandatory'], v)} />
          <ToggleRow label="Work location mandatory" checked={boolOf(rules, ['validation', 'locationMandatory'], true)} onChange={(v) => set(['validation', 'locationMandatory'], v)} />
          <ToggleRow label="Customer / client name mandatory" checked={boolOf(rules, ['validation', 'clientNameMandatory'], true)} onChange={(v) => set(['validation', 'clientNameMandatory'], v)} />
          <ToggleRow label="Purpose / reason mandatory" checked={boolOf(rules, ['validation', 'purposeMandatory'], true)} onChange={(v) => set(['validation', 'purposeMandatory'], v)} />
          <ToggleRow label="Supporting document required" checked={boolOf(rules, ['validation', 'documentRequired'], false)} onChange={(v) => set(['validation', 'documentRequired'], v)} />
        </SectionCard>
        <SectionCard title="Other Rules">
          <ToggleRow label="Prevent overlapping OD requests" checked={boolOf(rules, ['validation', 'preventOverlaps'], true)} onChange={(v) => set(['validation', 'preventOverlaps'], v)} />
          <ToggleRow label="Restrict on weekends" checked={boolOf(rules, ['other', 'restrictWeekends'], false)} onChange={(v) => set(['other', 'restrictWeekends'], v)} />
          <ToggleRow label="Restrict on company holidays" checked={boolOf(rules, ['other', 'restrictHolidays'], false)} onChange={(v) => set(['other', 'restrictHolidays'], v)} />
          <ToggleRow label="Allow OD with existing leave" checked={boolOf(rules, ['other', 'allowWithLeave'], false)} onChange={(v) => set(['other', 'allowWithLeave'], v)} />
          <ToggleRow label="Allow OD with WFH on same day" checked={boolOf(rules, ['other', 'allowWithWfh'], false)} onChange={(v) => set(['other', 'allowWithWfh'], v)} />
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <SectionCard title="Application Rules">
        <ToggleRow label="Allow same-day request" checked={boolOf(rules, ['application', 'allowSameDay'], true)} onChange={(v) => set(['application', 'allowSameDay'], v)} />
        <ToggleRow label="Allow backdated request" checked={boolOf(rules, ['application', 'allowBackdated'], true)} onChange={(v) => set(['application', 'allowBackdated'], v)} />
        <NumberRow label="Maximum backdated days" value={numOf(rules, ['application', 'maxBackdatedDays'], 1)} onChange={(v) => set(['application', 'maxBackdatedDays'], v)} suffix="day(s)" />
        <NumberRow label="Minimum advance notice" value={numOf(rules, ['application', 'minAdvanceNoticeHours'], 0)} onChange={(v) => set(['application', 'minAdvanceNoticeHours'], v)} suffix="hour(s)" />
      </SectionCard>
      <SectionCard title="Duration Limits">
        <NumberRow label="Min duration per request" value={numOf(rules, ['limits', 'minDurationMinutes'], 30)} onChange={(v) => set(['limits', 'minDurationMinutes'], v)} suffix="minutes" />
        <NumberRow label="Max duration per request" value={numOf(rules, ['limits', 'maxDurationMinutes'], 240)} onChange={(v) => set(['limits', 'maxDurationMinutes'], v)} suffix="minutes" />
        <NumberRow label="Max requests per day" value={numOf(rules, ['limits', 'maxRequestsPerDay'], 2)} onChange={(v) => set(['limits', 'maxRequestsPerDay'], v)} />
        <NumberRow label="Max hours per day" value={numOf(rules, ['limits', 'maxHoursPerDay'], 4)} onChange={(v) => set(['limits', 'maxHoursPerDay'], v)} suffix="hour(s)" />
        <NumberRow label="Max hours per week" value={numOf(rules, ['limits', 'maxHoursPerWeek'], 8)} onChange={(v) => set(['limits', 'maxHoursPerWeek'], v)} suffix="hour(s)" />
        <NumberRow label="Max hours per month" value={numOf(rules, ['limits', 'maxHoursPerMonth'], 16)} onChange={(v) => set(['limits', 'maxHoursPerMonth'], v)} suffix="hour(s)" />
      </SectionCard>
      <SectionCard title="Request Validation">
        <ToggleRow label="Reason / description mandatory" checked={boolOf(rules, ['validation', 'reasonMandatory'], true)} onChange={(v) => set(['validation', 'reasonMandatory'], v)} />
        <NumberRow label="Minimum reason length" value={numOf(rules, ['validation', 'minReasonLength'], 10)} onChange={(v) => set(['validation', 'minReasonLength'], v)} suffix="characters" />
        <ToggleRow label="Supporting document required" checked={boolOf(rules, ['validation', 'documentRequired'], false)} onChange={(v) => set(['validation', 'documentRequired'], v)} />
      </SectionCard>
      <SectionCard title="Time & Attendance Rules">
        <ToggleRow label="Validate within employee shift hours" checked={boolOf(rules, ['validation', 'validateWithinShift'], true)} onChange={(v) => set(['validation', 'validateWithinShift'], v)} />
        <ToggleRow label="Prevent overlapping permission requests" checked={boolOf(rules, ['validation', 'preventOverlaps'], true)} onChange={(v) => set(['validation', 'preventOverlaps'], v)} />
        <ToggleRow label="Allow multiple time slots in a day" checked={boolOf(rules, ['validation', 'allowMultipleSlotsPerDay'], true)} onChange={(v) => set(['validation', 'allowMultipleSlotsPerDay'], v)} />
        <ToggleRow label="Count as payable work hours" checked={boolOf(rules, ['attendance', 'countAsPayableWorkHours'], true)} onChange={(v) => set(['attendance', 'countAsPayableWorkHours'], v)} />
        <ToggleRow label="Restrict on weekends" checked={boolOf(rules, ['validation', 'restrictWeekends'], false)} onChange={(v) => set(['validation', 'restrictWeekends'], v)} />
        <ToggleRow label="Restrict on company holidays" checked={boolOf(rules, ['validation', 'restrictHolidays'], false)} onChange={(v) => set(['validation', 'restrictHolidays'], v)} />
      </SectionCard>
    </div>
  );
}

function summaryRows(
  requestType: AttendanceRequestType,
  draft: SaveAttendanceRequestPolicy,
  appliesToLabel: string,
): [string, string][] {
  const rules = asRecord(draft.rules);
  const approval = asRecord(draft.approval);
  const reminder = asRecord(draft.reminder);
  const limits: [string, string][] =
    requestType === 'WorkFromHome'
      ? [
          ['Max per week', `${numOf(rules, ['limits', 'maxDaysPerWeek'], 2)} days`],
          ['Max per month', `${numOf(rules, ['limits', 'maxDaysPerMonth'], 8)} days`],
          ['Consecutive days', `${numOf(rules, ['limits', 'maxConsecutiveDays'], 3)} days`],
          ['Advance notice', `${numOf(rules, ['application', 'minAdvanceNoticeDays'], 1)} day`],
          ['Deadline extension', `${numOf(rules, ['application', 'deadlineExtensionDays'], 30)} days`],
        ]
      : requestType === 'HourlyPermission'
        ? [
            [
              'Min / Max duration',
              `${numOf(rules, ['limits', 'minDurationMinutes'], 30)}m / ${numOf(rules, ['limits', 'maxDurationMinutes'], 240)}m`,
            ],
            ['Max requests / day', `${numOf(rules, ['limits', 'maxRequestsPerDay'], 2)}`],
            [
              'Max hours day/week/month',
              `${numOf(rules, ['limits', 'maxHoursPerDay'], 4)} / ${numOf(rules, ['limits', 'maxHoursPerWeek'], 8)} / ${numOf(rules, ['limits', 'maxHoursPerMonth'], 16)}`,
            ],
          ]
        : requestType === 'OnDuty'
          ? [
              ['Max days / request', `${numOf(rules, ['duration', 'maxDaysPerRequest'], 5)}`],
              ['Max days / month', `${numOf(rules, ['duration', 'maxDaysPerMonth'], 10)}`],
              ['Advance notice', `${numOf(rules, ['application', 'minAdvanceNoticeDays'], 1)} day`],
            ]
          : [
              ['Backdated days', `${numOf(rules, ['application', 'maxBackdatedDays'], 7)}`],
              ['Max / week', `${numOf(rules, ['limits', 'maxRequestsPerWeek'], 1)}`],
              ['Max / month', `${numOf(rules, ['limits', 'maxRequestsPerMonth'], 4)}`],
            ];

  return [
    ['Policy name', draft.name || '—'],
    ['Policy code', draft.code || '—'],
    [
      'Effective',
      `${draft.effectiveFrom || '—'}${draft.effectiveTo ? ` – ${draft.effectiveTo}` : ''}`,
    ],
    ['Status', draft.isActive ? 'Active' : 'Inactive'],
    ['Default', draft.isDefault ? 'Yes' : 'No'],
    ...limits,
    ['Approval', boolOf(approval, ['required'], true) ? 'Required' : 'Not required'],
    ['Manager approval', boolOf(approval, ['managerApproval'], true) ? 'Yes' : 'No'],
    ['HR approval', boolOf(approval, ['hrApproval'], false) ? 'Yes' : 'No'],
    ['Reminders', boolOf(reminder, ['enabled'], false) ? 'Enabled' : 'Disabled'],
    ['Applies to', appliesToLabel],
  ];
}

function PolicyReviewList({
  requestType,
  draft,
  appliesToLabel,
}: {
  requestType: AttendanceRequestType;
  draft: SaveAttendanceRequestPolicy;
  appliesToLabel: string;
}) {
  const items = summaryRows(requestType, draft, appliesToLabel);
  return (
    <dl className="space-y-2.5 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-3 border-b border-border/60 pb-2 last:border-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="max-w-[55%] text-right font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function appliesToPreview(
  assignType: string,
  assignKey: string,
  lookups?: {
    departments: { id: string; name: string }[];
    employees: { id: string; name: string }[];
    employmentTypes: string[];
  },
): string {
  if (assignType === 'Company') return 'All Employees';
  if (assignType === 'Department') {
    return lookups?.departments.find((row) => row.id === assignKey)?.name
      ? `Department: ${lookups.departments.find((row) => row.id === assignKey)!.name}`
      : 'Department (select)';
  }
  if (assignType === 'EmploymentType') {
    return assignKey ? `Employment Type: ${assignKey}` : 'Employment type (select)';
  }
  if (assignType === 'Employee') {
    return lookups?.employees.find((row) => row.id === assignKey)?.name
      ? lookups.employees.find((row) => row.id === assignKey)!.name
      : 'Employee (select)';
  }
  return 'Unassigned';
}

function AddPolicyDrawer({
  open,
  onOpenChange,
  requestType,
  typeLabel,
  TypeIcon,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestType: AttendanceRequestType;
  typeLabel: string;
  TypeIcon: typeof CalendarClock;
  onCreated: (id: string) => void;
}) {
  const [step, setStep] = useState<DrawerStep>('basic');
  const [draft, setDraft] = useState<SaveAttendanceRequestPolicy>(() => emptyDraft(requestType));
  const [assignType, setAssignType] = useState('Company');
  const [assignKey, setAssignKey] = useState('');

  const lookupsQuery = useQuery({
    queryKey: timeKeys.lookups,
    queryFn: () => timeMastersApi.lookups(),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    setStep('basic');
    setDraft(emptyDraft(requestType));
    setAssignType('Company');
    setAssignKey('');
  }, [open, requestType]);

  const patch = <K extends keyof SaveAttendanceRequestPolicy>(key: K, value: SaveAttendanceRequestPolicy[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const stepIndex = DRAWER_STEPS.findIndex((item) => item.id === step);
  const appliesLabel = appliesToPreview(assignType, assignKey, lookupsQuery.data);
  const canAdvance =
    step !== 'basic' ||
    (draft.name.trim().length > 0 && draft.code.trim().length > 0 && Boolean(draft.effectiveFrom));
  const assignmentReady = assignType === 'Company' || assignKey.trim().length > 0;

  const create = useMutation({
    mutationFn: async () => {
      if (!draft.name.trim()) throw new Error('Policy name is required.');
      if (!draft.code.trim()) throw new Error('Policy code is required.');
      if (!assignmentReady) throw new Error('Select who this policy applies to.');
      const saved = await attendanceRequestPoliciesApi.create({
        ...draft,
        name: draft.name.trim(),
        code: draft.code.trim().toUpperCase(),
        description: draft.description?.trim() || null,
      });
      if (assignType !== 'Company') {
        await attendanceRequestPoliciesApi.addAssignment(saved.id, {
          targetType: assignType,
          targetKey: assignKey,
        });
      } else {
        await attendanceRequestPoliciesApi.addAssignment(saved.id, { targetType: 'Company' });
      }
      return saved;
    },
    onSuccess: (row) => {
      notify.success('Policy created');
      onOpenChange(false);
      onCreated(row.id);
    },
    onError: (error) => notify.error(error, 'Could not create policy'),
  });

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      width="xl"
      title={`Add ${typeLabel} policy`}
      description="Configure the policy in the drawer, review the summary, then create."
      summary={
        <CompactSummaryCard
          icon={<TypeIcon className="size-5" aria-hidden />}
          title={draft.name || 'New policy'}
          subtitle={`${draft.code || 'CODE'} · ${appliesLabel}`}
        />
      }
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={stepIndex === 0 || create.isPending}
            onClick={() => setStep(DRAWER_STEPS[stepIndex - 1]!.id)}
          >
            <ChevronLeft aria-hidden />
            Back
          </Button>
          {step === 'review' ? (
            <Button type="button" disabled={create.isPending || !assignmentReady} onClick={() => create.mutate()}>
              Create policy
            </Button>
          ) : (
            <Button
              type="button"
              disabled={!canAdvance}
              onClick={() => setStep(DRAWER_STEPS[stepIndex + 1]!.id)}
            >
              Next
              <ChevronRight aria-hidden />
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {DRAWER_STEPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (index <= stepIndex || canAdvance) setStep(item.id);
            }}
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-medium transition',
              step === item.id
                ? 'bg-primary text-primary-foreground'
                : index < stepIndex
                  ? 'bg-muted text-foreground'
                  : 'bg-muted/50 text-muted-foreground',
            )}
          >
            {index + 1}. {item.label}
          </button>
        ))}
      </div>

      {step === 'basic' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Policy name</Label>
            <Input value={draft.name} onChange={(event) => patch('name', event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Policy code</Label>
            <Input value={draft.code} onChange={(event) => patch('code', event.target.value.toUpperCase())} />
          </div>
          <div className="space-y-1.5 flex items-end">
            <ToggleRow label="Active" checked={draft.isActive} onChange={(value) => patch('isActive', value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Effective from</Label>
            <Input type="date" value={draft.effectiveFrom} onChange={(event) => patch('effectiveFrom', event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Effective to</Label>
            <Input
              type="date"
              value={draft.effectiveTo ?? ''}
              onChange={(event) => patch('effectiveTo', event.target.value || null)}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Description</Label>
            <Textarea value={draft.description ?? ''} onChange={(event) => patch('description', event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <ToggleRow
              label="Default policy for this request type"
              checked={draft.isDefault}
              onChange={(value) => patch('isDefault', value)}
            />
          </div>
        </div>
      ) : null}

      {step === 'rules' ? (
        <RulesEditor
          requestType={requestType}
          rules={asRecord(draft.rules)}
          onChange={(next) => patch('rules', next)}
        />
      ) : null}

      {step === 'approval' ? (
        <div className="grid gap-3">
          <ToggleRow
            label="Approval required"
            checked={boolOf(asRecord(draft.approval), ['required'], true)}
            onChange={(value) => patch('approval', setPath(asRecord(draft.approval), ['required'], value))}
          />
          <ToggleRow
            label="Manager approval"
            checked={boolOf(asRecord(draft.approval), ['managerApproval'], true)}
            onChange={(value) => patch('approval', setPath(asRecord(draft.approval), ['managerApproval'], value))}
          />
          <ToggleRow
            label="HR approval"
            checked={boolOf(asRecord(draft.approval), ['hrApproval'], false)}
            onChange={(value) => patch('approval', setPath(asRecord(draft.approval), ['hrApproval'], value))}
          />
          <ToggleRow
            label="Automatic approval"
            checked={boolOf(asRecord(draft.approval), ['autoApprove'], false)}
            onChange={(value) => patch('approval', setPath(asRecord(draft.approval), ['autoApprove'], value))}
            hint="Only when explicitly enabled by HR Admin."
          />
        </div>
      ) : null}

      {step === 'reminders' ? (
        <div className="grid gap-3">
          <ToggleRow
            label="Enable reminders"
            checked={boolOf(asRecord(draft.reminder), ['enabled'], false)}
            onChange={(value) => patch('reminder', setPath(asRecord(draft.reminder), ['enabled'], value))}
          />
          <NumberRow
            label="Maximum reminder attempts"
            value={numOf(asRecord(draft.reminder), ['maxAttempts'], 3)}
            onChange={(value) => patch('reminder', setPath(asRecord(draft.reminder), ['maxAttempts'], value))}
          />
        </div>
      ) : null}

      {step === 'applicability' ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Choose who this new policy applies to. The assignment is saved right after the policy is created.
          </p>
          <div className="space-y-1.5">
            <Label>Target type</Label>
            <Select
              value={assignType}
              onValueChange={(value) => {
                setAssignType(value);
                setAssignKey('');
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Company">Company (all employees)</SelectItem>
                <SelectItem value="Department">Department</SelectItem>
                <SelectItem value="EmploymentType">Employment type</SelectItem>
                <SelectItem value="Employee">Employee</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {assignType === 'Department' ? (
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={assignKey} onValueChange={setAssignKey}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {(lookupsQuery.data?.departments ?? []).map((row) => (
                    <SelectItem key={row.id} value={row.id}>
                      {row.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {assignType === 'EmploymentType' ? (
            <div className="space-y-1.5">
              <Label>Employment type</Label>
              <Select value={assignKey} onValueChange={setAssignKey}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {(lookupsQuery.data?.employmentTypes ?? []).map((row) => (
                    <SelectItem key={row} value={row}>
                      {row}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {assignType === 'Employee' ? (
            <div className="space-y-1.5">
              <Label>Employee</Label>
              <Select value={assignKey} onValueChange={setAssignKey}>
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {(lookupsQuery.data?.employees ?? []).map((row) => (
                    <SelectItem key={row.id} value={row.id}>
                      {row.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
      ) : null}

      {step === 'review' ? (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Overall review</h3>
          <PolicyReviewList requestType={requestType} draft={draft} appliesToLabel={appliesLabel} />
        </div>
      ) : null}
    </CompactFormSheet>
  );
}

function emptyDraft(requestType: AttendanceRequestType): SaveAttendanceRequestPolicy {
  const year = new Date().getFullYear();
  const prefix =
    requestType === 'WorkFromHome'
      ? 'WFH'
      : requestType === 'OnDuty'
        ? 'OD'
        : requestType === 'HourlyPermission'
          ? 'HP'
          : 'REG';
  return {
    requestType,
    code: `${prefix}-NEW-${year}`,
    name: 'New policy',
    description: '',
    effectiveFrom: `${year}-01-01`,
    effectiveTo: `${year}-12-31`,
    isDefault: false,
    isActive: true,
    rules: {},
    reminder: { enabled: false, channels: ['InApp', 'Email'], intervals: [] },
    approval: { required: true, managerApproval: true, hrApproval: false, autoApprove: false },
  };
}

export function AttendanceRequestPoliciesPage() {
  usePageTitle('Attendance Policy');
  const qc = useQueryClient();
  const [requestType, setRequestType] = useState<AttendanceRequestType>('Regularization');
  const [selectedId, setSelectedId] = useState<string>();
  const [configTab, setConfigTab] = useState<ConfigTab>('rules');
  const [draft, setDraft] = useState<SaveAttendanceRequestPolicy | null>(null);
  const [dirty, setDirty] = useState(false);
  const [assignType, setAssignType] = useState('Company');
  const [assignKey, setAssignKey] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const listQuery = useQuery({
    queryKey: attendanceRequestPolicyKeys.list({ requestType }),
    queryFn: () => attendanceRequestPoliciesApi.list({ requestType, pageSize: '100' }),
  });
  const lookupsQuery = useQuery({
    queryKey: timeKeys.lookups,
    queryFn: () => timeMastersApi.lookups(),
  });
  const detailQuery = useQuery({
    queryKey: attendanceRequestPolicyKeys.detail(selectedId ?? ''),
    queryFn: () => attendanceRequestPoliciesApi.get(selectedId!),
    enabled: Boolean(selectedId),
  });

  const policies = listQuery.data?.items ?? [];
  const activeType = REQUEST_TYPES.find((item) => item.id === requestType)!;
  const ReviewIcon = activeType.icon;

  useEffect(() => {
    if (!selectedId && policies[0]) setSelectedId(policies[0].id);
    if (selectedId && policies.length > 0 && !policies.some((row) => row.id === selectedId)) {
      setSelectedId(policies[0]?.id);
    }
  }, [policies, selectedId]);

  useEffect(() => {
    if (!detailQuery.data) return;
    const row = detailQuery.data;
    setDraft({
      requestType: row.requestType,
      code: row.code,
      name: row.name,
      description: row.description ?? '',
      effectiveFrom: row.effectiveFrom.slice(0, 10),
      effectiveTo: row.effectiveTo ? row.effectiveTo.slice(0, 10) : null,
      isDefault: row.isDefault,
      isActive: row.isActive,
      rules: asRecord(row.rules),
      reminder: asRecord(row.reminder),
      approval: asRecord(row.approval),
    });
    setDirty(false);
  }, [detailQuery.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!draft) throw new Error('Nothing to save');
      if (selectedId) return attendanceRequestPoliciesApi.update(selectedId, draft);
      return attendanceRequestPoliciesApi.create(draft);
    },
    onSuccess: async (row) => {
      notify.success('Policy saved');
      setDirty(false);
      setSelectedId(row.id);
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save policy'),
  });

  const duplicate = useMutation({
    mutationFn: (id: string) => attendanceRequestPoliciesApi.duplicate(id),
    onSuccess: async (row) => {
      notify.success('Policy duplicated');
      setSelectedId(row.id);
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not duplicate policy'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => attendanceRequestPoliciesApi.remove(id),
    onSuccess: async () => {
      notify.success('Policy deleted');
      setSelectedId(undefined);
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not delete policy'),
  });

  const addAssignment = useMutation({
    mutationFn: () =>
      attendanceRequestPoliciesApi.addAssignment(selectedId!, {
        targetType: assignType,
        targetKey: assignType === 'Company' ? undefined : assignKey,
      }),
    onSuccess: async () => {
      notify.success('Assignment added');
      setAssignKey('');
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.detail(selectedId!) });
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not add assignment'),
  });

  const deleteAssignment = useMutation({
    mutationFn: (id: string) => attendanceRequestPoliciesApi.deleteAssignment(id),
    onSuccess: async () => {
      notify.success('Assignment removed');
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.detail(selectedId!) });
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not remove assignment'),
  });

  const patchDraft = <K extends keyof SaveAttendanceRequestPolicy>(key: K, value: SaveAttendanceRequestPolicy[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setDirty(true);
  };

  const guidance = useMemo(() => {
    if (!draft) return '';
    const rules = asRecord(draft.rules);
    if (requestType === 'Regularization') {
      return `This policy allows employees to regularize attendance within ${numOf(rules, ['application', 'maxBackdatedDays'], 7)} days, with a maximum of ${numOf(rules, ['limits', 'maxRequestsPerWeek'], 1)} request per week and ${numOf(rules, ['limits', 'maxRequestsPerMonth'], 4)} per month.`;
    }
    if (requestType === 'WorkFromHome') {
      return `WFH is limited to ${numOf(rules, ['limits', 'maxDaysPerWeek'], 2)} day(s) per week and ${numOf(rules, ['limits', 'maxDaysPerMonth'], 8)} day(s) per month.`;
    }
    if (requestType === 'OnDuty') {
      return `On Duty requests allow up to ${numOf(rules, ['duration', 'maxDaysPerRequest'], 5)} day(s) per request and ${numOf(rules, ['duration', 'maxDaysPerMonth'], 10)} day(s) per month.`;
    }
    return `Hourly permission duration is ${numOf(rules, ['limits', 'minDurationMinutes'], 30)}–${numOf(rules, ['limits', 'maxDurationMinutes'], 240)} minutes with up to ${numOf(rules, ['limits', 'maxHoursPerMonth'], 16)} hour(s) per month.`;
  }, [draft, requestType]);

  const configTabs: { id: ConfigTab; label: string }[] = [
    { id: 'basic', label: 'Basic Details' },
    { id: 'rules', label: 'Rules & Limits' },
    { id: 'approval', label: 'Approval Flow' },
    { id: 'reminders', label: 'Reminders & Notifications' },
    { id: 'applicability', label: 'Applicability' },
  ];

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Attendance Policy"
        description="Configure rules, limits, approvals, and reminders for regularization, WFH, on duty, and hourly permission."
      />
      <ModuleSectionTabs />

      <DataTableToolbar
        search={
          <ToolbarSegmentedControl aria-label="Attendance request type">
            {REQUEST_TYPES.map((item) => (
              <ToolbarSegmentedItem
                key={item.id}
                active={item.id === requestType}
                onClick={() => {
                  setRequestType(item.id);
                  setSelectedId(undefined);
                  setConfigTab('rules');
                  setAddOpen(false);
                  setReviewOpen(false);
                }}
              >
                {item.id === 'WorkFromHome'
                  ? 'Work from home'
                  : item.id === 'OnDuty'
                    ? 'On Duty'
                    : item.id === 'HourlyPermission'
                      ? 'Hourly Permission'
                      : 'Regularization'}
              </ToolbarSegmentedItem>
            ))}
          </ToolbarSegmentedControl>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {policies.length > 1 ? (
              <Select
                value={selectedId}
                onValueChange={(value) => {
                  setSelectedId(value);
                  setConfigTab('rules');
                }}
              >
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Select policy" />
                </SelectTrigger>
                <SelectContent>
                  {policies.map((policy) => (
                    <SelectItem key={policy.id} value={policy.id}>
                      {policy.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <Button type="button" onClick={() => setAddOpen(true)}>
              <Plus aria-hidden />
              Add Policy
            </Button>
          </div>
        }
        viewSwitch={null}
      />

      <section className="rounded-xl border border-border bg-card p-4 space-y-4 min-w-0">
          {listQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading policies…</p>
          ) : !draft || !detailQuery.data ? (
            <p className="text-sm text-muted-foreground">
              {policies.length === 0
                ? 'No policies yet. Use Add Policy to create the first one.'
                : 'Select a policy to configure rules and limits.'}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <h2 className="text-lg font-semibold text-foreground">{draft.name}</h2>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Policy Code: {draft.code}</span>
                    <span>
                      Effective: {draft.effectiveFrom}
                      {draft.effectiveTo ? ` – ${draft.effectiveTo}` : ''}
                    </span>
                    <span>Applies To: {detailQuery.data.assignments[0]?.targetLabel ?? 'Unassigned'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => setReviewOpen(true)}>
                    <Eye aria-hidden />
                    Review
                  </Button>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Active</span>
                    <Switch
                      checked={draft.isActive}
                      onCheckedChange={(value) => patchDraft('isActive', value)}
                      aria-label="Active"
                    />
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" variant="outline" size="icon" aria-label="Policy actions">
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => duplicate.mutate(detailQuery.data.id)}>
                        <Copy /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        disabled={detailQuery.data.isDefault}
                        onSelect={() => remove.mutate(detailQuery.data.id)}
                      >
                        <Trash2 /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-b border-border pb-2">
                {configTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setConfigTab(tab.id)}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium transition',
                      configTab === tab.id
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {configTab === 'basic' ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Policy name</Label>
                    <Input value={draft.name} onChange={(event) => patchDraft('name', event.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Policy code</Label>
                    <Input value={draft.code} onChange={(event) => patchDraft('code', event.target.value.toUpperCase())} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Effective from</Label>
                    <Input type="date" value={draft.effectiveFrom} onChange={(event) => patchDraft('effectiveFrom', event.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Effective to</Label>
                    <Input
                      type="date"
                      value={draft.effectiveTo ?? ''}
                      onChange={(event) => patchDraft('effectiveTo', event.target.value || null)}
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1.5">
                    <Label>Description</Label>
                    <Textarea
                      value={draft.description ?? ''}
                      onChange={(event) => patchDraft('description', event.target.value)}
                    />
                  </div>
                  <ToggleRow
                    label="Default policy for this request type"
                    checked={draft.isDefault}
                    onChange={(value) => patchDraft('isDefault', value)}
                  />
                </div>
              ) : null}

              {configTab === 'rules' ? (
                <RulesEditor
                  requestType={requestType}
                  rules={asRecord(draft.rules)}
                  onChange={(next) => patchDraft('rules', next)}
                />
              ) : null}

              {configTab === 'approval' ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <ToggleRow
                    label="Approval required"
                    checked={boolOf(asRecord(draft.approval), ['required'], true)}
                    onChange={(value) => patchDraft('approval', setPath(asRecord(draft.approval), ['required'], value))}
                  />
                  <ToggleRow
                    label="Manager approval"
                    checked={boolOf(asRecord(draft.approval), ['managerApproval'], true)}
                    onChange={(value) => patchDraft('approval', setPath(asRecord(draft.approval), ['managerApproval'], value))}
                  />
                  <ToggleRow
                    label="HR approval"
                    checked={boolOf(asRecord(draft.approval), ['hrApproval'], false)}
                    onChange={(value) => patchDraft('approval', setPath(asRecord(draft.approval), ['hrApproval'], value))}
                  />
                  <ToggleRow
                    label="Automatic approval"
                    checked={boolOf(asRecord(draft.approval), ['autoApprove'], false)}
                    onChange={(value) => patchDraft('approval', setPath(asRecord(draft.approval), ['autoApprove'], value))}
                    hint="Only when explicitly enabled by HR Admin."
                  />
                </div>
              ) : null}

              {configTab === 'reminders' ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <ToggleRow
                    label="Enable reminders"
                    checked={boolOf(asRecord(draft.reminder), ['enabled'], false)}
                    onChange={(value) => patchDraft('reminder', setPath(asRecord(draft.reminder), ['enabled'], value))}
                  />
                  <NumberRow
                    label="Maximum reminder attempts"
                    value={numOf(asRecord(draft.reminder), ['maxAttempts'], 3)}
                    onChange={(value) => patchDraft('reminder', setPath(asRecord(draft.reminder), ['maxAttempts'], value))}
                  />
                  <p className="md:col-span-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/40 dark:text-sky-100">
                    Reminder intervals are stored on the policy. Background delivery and HR monitoring land in the next phases; enabling reminders prepares the configuration now.
                  </p>
                </div>
              ) : null}

              {configTab === 'applicability' ? (
                <div className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-[160px_minmax(0,1fr)_auto]">
                    <div className="space-y-1.5">
                      <Label>Target type</Label>
                      <Select value={assignType} onValueChange={setAssignType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Company">Company</SelectItem>
                          <SelectItem value="Department">Department</SelectItem>
                          <SelectItem value="EmploymentType">Employment type</SelectItem>
                          <SelectItem value="Employee">Employee</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {assignType === 'Department' ? (
                      <div className="space-y-1.5">
                        <Label>Department</Label>
                        <Select value={assignKey} onValueChange={setAssignKey}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            {(lookupsQuery.data?.departments ?? []).map((row) => (
                              <SelectItem key={row.id} value={row.id}>
                                {row.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    {assignType === 'EmploymentType' ? (
                      <div className="space-y-1.5">
                        <Label>Employment type</Label>
                        <Select value={assignKey} onValueChange={setAssignKey}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            {(lookupsQuery.data?.employmentTypes ?? []).map((row) => (
                              <SelectItem key={row} value={row}>
                                {row}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    {assignType === 'Employee' ? (
                      <div className="space-y-1.5">
                        <Label>Employee</Label>
                        <Select value={assignKey} onValueChange={setAssignKey}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select employee" />
                          </SelectTrigger>
                          <SelectContent>
                            {(lookupsQuery.data?.employees ?? []).map((row) => (
                              <SelectItem key={row.id} value={row.id}>
                                {row.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    {assignType === 'Company' ? <div /> : null}
                    <div className="flex items-end">
                      <Button type="button" onClick={() => addAssignment.mutate()} disabled={addAssignment.isPending}>
                        Add assignment
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {detailQuery.data.assignments.map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium">{row.targetLabel}</p>
                          <p className="text-xs text-muted-foreground">
                            {row.targetType} · priority {row.priority}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteAssignment.mutate(row.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/40 dark:text-sky-100">
                {guidance}
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!dirty || detailQuery.isFetching}
                  onClick={() => {
                    if (!detailQuery.data) return;
                    const row = detailQuery.data;
                    setDraft({
                      requestType: row.requestType,
                      code: row.code,
                      name: row.name,
                      description: row.description ?? '',
                      effectiveFrom: row.effectiveFrom.slice(0, 10),
                      effectiveTo: row.effectiveTo ? row.effectiveTo.slice(0, 10) : null,
                      isDefault: row.isDefault,
                      isActive: row.isActive,
                      rules: asRecord(row.rules),
                      reminder: asRecord(row.reminder),
                      approval: asRecord(row.approval),
                    });
                    setDirty(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="button" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
                  Save Changes
                </Button>
              </div>
            </>
          )}
      </section>

      <AddPolicyDrawer
        open={addOpen}
        onOpenChange={setAddOpen}
        requestType={requestType}
        typeLabel={activeType.label}
        TypeIcon={activeType.icon}
        onCreated={async (id) => {
          setSelectedId(id);
          setConfigTab('basic');
          await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
        }}
      />

      <CompactFormSheet
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        width="md"
        title="Overall review"
        description="Read-only summary of the selected policy configuration."
        summary={
          draft ? (
            <CompactSummaryCard
              icon={<ReviewIcon className="size-5" aria-hidden />}
              title={draft.name}
              subtitle={`${draft.code} · ${detailQuery.data?.assignments[0]?.targetLabel ?? 'Unassigned'}`}
            />
          ) : null
        }
        footer={
          <Button type="button" onClick={() => setReviewOpen(false)}>
            Close
          </Button>
        }
      >
        {draft ? (
          <PolicyReviewList
            requestType={requestType}
            draft={draft}
            appliesToLabel={detailQuery.data?.assignments[0]?.targetLabel ?? 'Unassigned'}
          />
        ) : null}
      </CompactFormSheet>
    </PageTransition>
  );
}

export default AttendanceRequestPoliciesPage;
