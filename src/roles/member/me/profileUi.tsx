import { Camera, type LucideIcon } from 'lucide-react';
import { useRef, type ReactNode } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import { QuietEmpty } from '../home/QuietEmpty';
import { show } from './profileFormat';

export function ProfileField({
  label,
  value,
  href,
  wide = false,
}: {
  label: string;
  value?: string | null;
  href?: string;
  wide?: boolean;
}) {
  const text = show(value);
  return (
    <div className={cn('min-w-0 font-sans tracking-normal', wide && 'sm:col-span-2 lg:col-span-3')}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium break-words text-foreground">
        {href && value?.trim() ? (
          <a href={href} className="text-primary hover:underline">
            {text}
          </a>
        ) : (
          text
        )}
      </dd>
    </div>
  );
}

export function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 font-sans tracking-normal">
      <h4 className="text-sm font-semibold text-foreground">{title}</h4>
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
    </section>
  );
}

export function ProfilePanel({
  title,
  description,
  action,
  children,
  empty,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  empty?: { title: string; hint?: string } | null;
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0 font-sans tracking-normal">
      {title || action ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            {title ? <h3 className="text-base font-semibold">{title}</h3> : null}
            {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className="space-y-6 px-5 py-5">
        {empty ? <QuietEmpty title={empty.title} hint={empty.hint} className="py-14" /> : children}
      </div>
    </Card>
  );
}

export function ProfileChip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
      {children}
    </span>
  );
}

export function ProfileHero({
  name,
  photo,
  status,
  statusTone,
  subtitle,
  chips,
  completion,
  sections,
  canEditPhoto,
  uploading,
  onChangePhoto,
  facts,
  onOpenSection,
}: {
  name: string;
  photo?: string;
  status?: string | null;
  statusTone: StatusTone;
  subtitle?: string;
  chips: string[];
  completion: number;
  sections: Array<{ key: string; label: string; percent: number; pending: string[] }>;
  canEditPhoto: boolean;
  uploading: boolean;
  onChangePhoto: (file: File) => void;
  facts: Array<{ label: string; value?: string | null; icon: LucideIcon }>;
  onOpenSection?: (key: string) => void;
}) {
  const photoInput = useRef<HTMLInputElement>(null);
  const visibleFacts = facts.filter((fact) => fact.value?.trim());
  const incomplete = sections.filter((section) => section.percent < 100);
  const preview = incomplete.slice(0, 4);
  const extra = incomplete.length - preview.length;

  return (
    <Card className="gap-0 overflow-hidden py-0 font-sans tracking-normal">
      <div className="h-1.5 bg-brand-gradient" />
      <div className="bg-gradient-to-br from-primary/[0.06] via-background to-background px-5 py-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="relative shrink-0">
              <UserAvatar
                name={name}
                src={photo}
                className={cn('size-20 text-xl shadow-sm', uploading && 'opacity-60')}
              />
              {canEditPhoto ? (
                <>
                  <input
                    ref={photoInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) onChangePhoto(file);
                      event.target.value = '';
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="absolute -right-1 -bottom-1 size-8 rounded-full shadow-sm"
                    aria-label="Change photo"
                    disabled={uploading}
                    onClick={() => photoInput.current?.click()}
                  >
                    <Camera className="size-3.5" />
                  </Button>
                </>
              ) : null}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-sans text-2xl font-semibold tracking-normal">{name}</h2>
                {status ? <StatusBadge label={status} tone={statusTone} /> : null}
              </div>
              {subtitle ? <p className="mt-1 truncate text-sm text-muted-foreground">{subtitle}</p> : null}
              {chips.length ? (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {chips.map((chip) => (
                    <ProfileChip key={chip}>{chip}</ProfileChip>
                  ))}
                </div>
              ) : null}
              {visibleFacts.length ? (
                <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2 xl:grid-cols-4">
                  {visibleFacts.map((fact) => (
                    <div key={fact.label} className="min-w-0">
                      <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                      <dd className="mt-0.5 truncate text-sm font-medium">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          </div>
          <div className="min-w-0 w-full rounded-2xl border bg-muted/30 px-4 py-3 lg:max-w-sm">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">Profile completion</p>
              <span className="text-sm font-semibold tabular-nums">{Math.round(completion)}%</span>
            </div>
            <Meter value={completion} className="h-2" />
            {incomplete.length ? (
              <div className="mt-3">
                <p className="text-xs text-muted-foreground">
                  {incomplete.length === 1
                    ? '1 section still needs details'
                    : `${incomplete.length} sections still need details`}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {preview.map((section) => (
                    <button
                      key={section.key}
                      type="button"
                      title={section.pending.join(', ') || section.label}
                      className="rounded-full bg-warning/15 px-2.5 py-1 text-[11px] font-medium text-warning transition-colors hover:bg-warning/25"
                      onClick={() => onOpenSection?.(section.key)}
                    >
                      {section.label}
                    </button>
                  ))}
                  {extra > 0 ? (
                    <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
                      +{extra} more
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-success">All required details are on file.</p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

function Meter({ value, className }: { value: number; className?: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn('overflow-hidden rounded-full bg-muted', className)}>
      <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function FormField({
  label,
  children,
  wide = false,
  required = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
  required?: boolean;
}) {
  return (
    <div className={cn('min-w-0 space-y-1.5', wide && 'col-span-full')}>
      <label className="text-sm font-medium">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      {children}
    </div>
  );
}
