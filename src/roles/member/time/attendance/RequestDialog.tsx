import { CalendarClock, Home, MapPin, Timer } from 'lucide-react';
import { useId, useMemo, useState, type FormEvent } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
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
import { Textarea } from '@/components/ui/textarea';

import {
  HOURLY_LIMIT_MINUTES,
  REQUEST_META,
  minutesOfTime,
  type AttendanceRequest,
  type RequestKind,
} from './attendanceRequests';

export interface RequestDraft {
  kind: RequestKind;
  /** yyyy-MM-dd */
  date: string;
  from?: string;
  to?: string;
}

type Submitted = Pick<AttendanceRequest, 'kind' | 'date' | 'from' | 'to' | 'reason' | 'location'> & {
  endDate?: string;
};

interface RequestDialogProps {
  draft: RequestDraft | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (request: Submitted) => void;
}

const REQUEST_ICONS: Record<RequestKind, typeof CalendarClock> = {
  regularization: CalendarClock,
  onduty: MapPin,
  wfh: Home,
  hourly: Timer,
};

const DEFAULT_WINDOW: Record<RequestKind, { from: string; to: string }> = {
  regularization: { from: '10:00', to: '19:40' },
  onduty: { from: '10:00', to: '19:40' },
  wfh: { from: '09:15', to: '18:15' },
  hourly: { from: '17:40', to: '19:40' },
};

const REG_REASONS = ['Forgot to check-in', 'Forgot to check-out', 'Special Permission'];
const HOURLY_TYPES = ['Permission', 'Personal work', 'Official work'];
const ONDUTY_TYPES = ['Visiting other Aetram office', 'Client visit', 'Training / event', 'Other'];
const ONDUTY_UNITS = ['Days'];
const ONDUTY_DURATION = ['Full Day', 'First Half', 'Second Half'];

function hoursLabel(from: string, to: string) {
  const minutes = Math.max(0, minutesOfTime(to) - minutesOfTime(from));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

function RequestForm({
  formId,
  draft,
  onSubmit,
}: {
  formId: string;
  draft: RequestDraft;
  onSubmit: (request: Submitted) => void;
}) {
  const id = useId();
  const [date, setDate] = useState(draft.date);
  const [endDate, setEndDate] = useState(draft.date);
  const [from, setFrom] = useState(draft.from ?? DEFAULT_WINDOW[draft.kind].from);
  const [to, setTo] = useState(draft.to ?? DEFAULT_WINDOW[draft.kind].to);
  const [location, setLocation] = useState(
    draft.kind === 'onduty' ? (ONDUTY_TYPES[0] ?? '') : '',
  );
  const [catalog, setCatalog] = useState(
    draft.kind === 'regularization'
      ? REG_REASONS[0]
      : draft.kind === 'hourly'
        ? HOURLY_TYPES[0]
        : '',
  );
  const [duration, setDuration] = useState(ONDUTY_DURATION[0]);
  const [reason, setReason] = useState('');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState<string>();
  const isWfh = draft.kind === 'wfh';
  const totalHours = useMemo(() => hoursLabel(from, to), [from, to]);

  function problem() {
    if (!date) return 'Pick a date.';
    if ((isWfh || draft.kind === 'onduty') && endDate < date)
      return 'End date cannot be earlier than the start date.';
    if (!isWfh && draft.kind !== 'onduty') {
      const span = minutesOfTime(to) - minutesOfTime(from);
      if (span <= 0) return 'The end time must be after the start time.';
      if (draft.kind === 'hourly' && span > HOURLY_LIMIT_MINUTES)
        return 'Hourly permission is limited to 2 hours.';
    }
    if (draft.kind === 'regularization' && !catalog) return 'Select a reason.';
    if (draft.kind === 'hourly' && !catalog) return 'Select a permission type.';
    if (draft.kind === 'onduty' && !location.trim()) return 'Select the type of on duty.';
    if (draft.kind !== 'regularization' && !reason.trim()) return 'Add a description for your manager.';
    if (draft.kind !== 'regularization' && reason.trim().length < 5)
      return 'Description must be at least 5 characters.';
    if (draft.kind === 'regularization' && reason.trim() && reason.trim().length < 5)
      return 'Description must be at least 5 characters.';
    return undefined;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const message = problem();
    setError(message);
    if (message) return;
    const bits = [
      catalog,
      draft.kind === 'onduty' ? duration : '',
      reason.trim(),
      fileName ? `Attachment: ${fileName}` : '',
    ].filter(Boolean);
    onSubmit({
      kind: draft.kind,
      date,
      endDate: isWfh || draft.kind === 'onduty' ? endDate : undefined,
      from,
      to,
      reason: bits.join(' · '),
      location: draft.kind === 'onduty' ? location.trim() : undefined,
    });
  }

  return (
    <form id={formId} onSubmit={submit} className="space-y-4" noValidate>
      {draft.kind === 'hourly' && (
        <div className="space-y-1.5">
          <Label>Permission</Label>
          <Select value={catalog} onValueChange={setCatalog}>
            <SelectTrigger>
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {HOURLY_TYPES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div
        className={
          isWfh || draft.kind === 'onduty' ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3 sm:grid-cols-3'
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-date`}>
            {isWfh || draft.kind === 'onduty' ? 'Period from' : 'Date'}
          </Label>
          <Input
            id={`${id}-date`}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        {isWfh || draft.kind === 'onduty' ? (
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-end`}>Period to</Label>
            <Input
              id={`${id}-end`}
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-from`}>
                {draft.kind === 'regularization' ? 'Check-in' : 'From time'}
              </Label>
              <Input
                id={`${id}-from`}
                type="time"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-to`}>
                {draft.kind === 'regularization' ? 'Check-out' : 'To time'}
              </Label>
              <Input
                id={`${id}-to`}
                type="time"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </div>
          </>
        )}
      </div>

      {draft.kind === 'regularization' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Select value={catalog} onValueChange={setCatalog}>
              <SelectTrigger>
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {REG_REASONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Total hours</Label>
            <Input value={totalHours} readOnly className="tabular-nums" />
          </div>
        </div>
      )}

      {draft.kind === 'onduty' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Units</Label>
            <Select value={ONDUTY_UNITS[0]} onValueChange={() => undefined}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ONDUTY_UNITS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger>
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {ONDUTY_TYPES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Duration</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ONDUTY_DURATION.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-reason`}>
          {draft.kind === 'regularization' ? 'Description' : 'Reason'}
        </Label>
        <Textarea
          id={`${id}-reason`}
          value={reason}
          rows={3}
          placeholder={
            draft.kind === 'regularization'
              ? 'Optional note for your manager'
              : 'A line for your manager'
          }
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-file`}>Attachment</Label>
        <Input
          id={`${id}-file`}
          type="file"
          accept=".pdf,.xls,.xlsx,.doc,.docx,.png,.jpg,.jpeg"
          onChange={(event) => setFileName(event.target.files?.[0]?.name ?? '')}
        />
        <p className="text-[11px] text-muted-foreground">PDF, XLS, DOC or image. Maximum 5 MB.</p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

/** Raise a regularization, WFH, on-duty or hourly-permission request from anywhere on the page. */
export function RequestDialog({ draft, onOpenChange, onSubmit }: RequestDialogProps) {
  const formId = useId();
  const kind = draft?.kind;
  const Icon = kind ? REQUEST_ICONS[kind] : CalendarClock;

  return (
    <CompactFormSheet
      open={draft !== null}
      onOpenChange={onOpenChange}
      title={kind ? REQUEST_META[kind].title : ''}
      description="Your reporting manager reviews this request. HR may verify attendance corrections."
      width="xl"
      summary={
        kind ? (
          <CompactSummaryCard
            icon={<Icon className="size-5" />}
            title={REQUEST_META[kind].title}
            subtitle={REQUEST_META[kind].tab}
          />
        ) : undefined
      }
      footer={
        kind ? (
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" form={formId}>
              {REQUEST_META[kind].action}
            </Button>
          </>
        ) : undefined
      }
    >
      {draft ? (
        <RequestForm
          key={`${draft.kind}-${draft.date}`}
          formId={formId}
          draft={draft}
          onSubmit={onSubmit}
        />
      ) : null}
    </CompactFormSheet>
  );
}
