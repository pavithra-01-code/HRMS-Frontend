import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

import { TONE_STYLES } from '@/components/common/tones';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/utils/cn';

import { CHANNELS, channelsOf, segmentsOf } from './notifications-data';

/** A select over plain options, or over labelled groups of them. */
export function PlainSelect({
  id,
  value,
  onChange,
  options,
  groups,
  labels,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options?: readonly string[];
  groups?: Record<string, readonly string[]>;
  /** Display text for a value, e.g. "Default text" for "—". */
  labels?: Record<string, string>;
}) {
  const item = (option: string) => (
    <SelectItem key={option} value={option}>
      {labels?.[option] ?? option}
    </SelectItem>
  );
  return (
    <Select
      key={options?.join('|')}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next);
      }}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options?.map(item)}
        {groups &&
          Object.entries(groups).map(([label, list]) => (
            <SelectGroup key={label}>
              <SelectLabel>{label}</SelectLabel>
              {list.map(item)}
            </SelectGroup>
          ))}
      </SelectContent>
    </Select>
  );
}

/** A titled card for charts and lists under the KPI row. */
export function InsightCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('h-full gap-4', className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-sm">{title}</CardTitle>
          {description && <CardDescription className="text-xs">{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">{children}</CardContent>
    </Card>
  );
}

const DAY = new Intl.DateTimeFormat('en-IN', { weekday: 'short' });

/** Seven bars for the last week, today last. */
export function WeekBars({ values, className }: { values: readonly number[]; className?: string }) {
  const max = Math.max(1, ...values);
  const today = new Date();
  return (
    <div className={cn('flex h-36 items-end gap-2', className)}>
      {values.map((value, index) => {
        const day = new Date(today);
        day.setDate(today.getDate() - (values.length - 1 - index));
        const last = index === values.length - 1;
        return (
          <div
            key={day.toDateString()}
            className="flex h-full flex-1 flex-col items-center gap-1.5"
          >
            <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
              {value}
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className={cn(
                  'w-full rounded-md transition-all',
                  last ? 'bg-primary' : 'bg-primary/25',
                )}
                style={{ height: `${Math.max(4, (value / max) * 100)}%` }}
                title={`${DAY.format(day)}: ${value}`}
              />
            </div>
            <span
              className={cn(
                'text-[11px] text-muted-foreground',
                last && 'font-semibold text-foreground',
              )}
            >
              {DAY.format(day)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ChannelChips({ value }: { value: string | undefined }) {
  const channels = channelsOf(value);
  if (!channels.length) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {channels.map((name) => {
        const kind = CHANNELS[name];
        if (!kind) return null;
        const Icon = kind.icon;
        return (
          <span
            key={name}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
              TONE_STYLES[kind.tone].soft,
            )}
          >
            <Icon className="size-3" aria-hidden />
            {name}
          </span>
        );
      })}
    </div>
  );
}

/** Channel toggles for an editor; at least one stays selected. */
export function ChannelPicker({
  value,
  onChange,
}: {
  value: readonly string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div
      className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
      role="group"
      aria-label="Channels"
    >
      {Object.entries(CHANNELS).map(([name, kind]) => {
        const on = value.includes(name);
        const Icon = kind.icon;
        return (
          <button
            key={name}
            type="button"
            aria-pressed={on}
            onClick={() => {
              if (on && value.length === 1) return;
              onChange(on ? value.filter((item) => item !== name) : [...value, name]);
            }}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors',
              on
                ? cn('font-semibold shadow-sm', TONE_STYLES[kind.tone].soft)
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            {on ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <Icon className="size-3.5" aria-hidden />
            )}
            {name}
          </button>
        );
      })}
    </div>
  );
}

/** Text with {{variables}} filled from sample data and highlighted. */
export function Merged({ text }: { text: string }) {
  return (
    <>
      {segmentsOf(text).map((segment, index) =>
        segment.variable ? (
          <mark
            key={index}
            title={`{{${segment.variable}}}`}
            className={cn(
              'rounded px-0.5',
              segment.known ? 'bg-primary/10 text-primary' : 'bg-warning/15 text-warning',
            )}
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

/** An email as the employee sees it, with sample data merged in. */
export function EmailPreview({
  subject,
  body,
  className,
}: {
  subject: string;
  body: string;
  className?: string;
}) {
  return (
    <div className={cn('overflow-hidden rounded-xl border bg-background', className)}>
      <div className="flex items-center gap-1.5 border-b bg-muted/50 px-3 py-2">
        <span className="size-2.5 rounded-full bg-destructive/60" aria-hidden />
        <span className="size-2.5 rounded-full bg-warning/70" aria-hidden />
        <span className="size-2.5 rounded-full bg-success/70" aria-hidden />
        <span className="ml-2 text-[11px] text-muted-foreground">Inbox preview</span>
      </div>
      <div className="space-y-1 border-b px-4 py-3 text-xs">
        <p>
          <span className="text-muted-foreground">From </span>
          <span className="font-medium">Aetram People team</span>
          <span className="text-muted-foreground"> &lt;people@aetram.com&gt;</span>
        </p>
        <p>
          <span className="text-muted-foreground">To </span>
          divya.krishnan@aetram.com
        </p>
        <p className="pt-1 text-sm font-semibold">
          {subject.trim() ? (
            <Merged text={subject} />
          ) : (
            <span className="text-muted-foreground">No subject</span>
          )}
        </p>
      </div>
      <div className="space-y-4 px-4 py-4">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand-gradient text-xs font-bold text-white">
            A
          </span>
          <span className="text-sm font-semibold">Aetram</span>
        </div>
        <p className="text-sm leading-relaxed whitespace-pre-line">
          {body.trim() ? (
            <Merged text={body} />
          ) : (
            <span className="text-muted-foreground">Write the message to see it here.</span>
          )}
        </p>
        <p className="border-t pt-3 text-[11px] text-muted-foreground">
          You are receiving this because you work at Aetram. Manage notifications in your profile.
        </p>
      </div>
    </div>
  );
}
