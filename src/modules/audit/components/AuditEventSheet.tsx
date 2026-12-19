import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { PersonCell } from '@/components/common/PersonCell';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  AUDIT_ACTION_META,
  AUDIT_MODULE_LABELS,
  AUDIT_SEVERITY_META,
} from '../constants/audit.constants';
import type { AuditChange, AuditEvent } from '../types/audit.types';
import { needsReview } from '../utils/auditTrail';

interface AuditEventSheetProps {
  event: AuditEvent | null;
  canReview: boolean;
  onOpenChange: (open: boolean) => void;
  onReview: (event: AuditEvent) => void;
}

function ChangeValue({ change, value }: { change: AuditChange; value: string | null }) {
  if (value === null) return <span className="text-muted-foreground italic">empty</span>;
  if (change.sensitive) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
        <Lock className="size-3" aria-hidden />
        {value}
        <span className="sr-only">(masked)</span>
      </span>
    );
  }
  return <span className="break-words">{value}</span>;
}

export function AuditEventSheet({
  event,
  canReview,
  onOpenChange,
  onReview,
}: AuditEventSheetProps) {
  const format = useFormatters();

  return (
    <SideSheet
      open={event !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={event?.summary}
      description={event && `${AUDIT_MODULE_LABELS[event.module]} · ${event.entityLabel}`}
      header={
        event && (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              tone={AUDIT_SEVERITY_META[event.severity].tone}
              label={AUDIT_SEVERITY_META[event.severity].label}
            />
            <StatusBadge
              tone={AUDIT_ACTION_META[event.action].tone}
              label={AUDIT_ACTION_META[event.action].label}
              dot={false}
            />
          </div>
        )
      }
      footer={
        event &&
        canReview &&
        needsReview(event) && (
          <Button onClick={() => onReview(event)}>
            <ShieldCheck aria-hidden />
            Mark reviewed
          </Button>
        )
      }
    >
      {event && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <PersonCell
              name={event.actor.name}
              avatarUrl={event.actor.avatarUrl}
              subtitle={event.actor.role}
            />
            <p className="text-[13px] text-muted-foreground tabular-nums">
              {format.dateTime(event.timestamp)}
            </p>
          </div>

          <DetailList
            items={[
              { label: 'Entity type', value: event.entityType },
              { label: 'Entity ID', value: <span className="font-mono">{event.entityId}</span> },
              { label: 'IP address', value: <span className="font-mono">{event.ipAddress}</span> },
              { label: 'Location', value: event.location },
              { label: 'Device', value: event.device },
              { label: 'Request ID', value: <span className="font-mono">{event.requestId}</span> },
            ]}
          />

          <SheetSection title={`Field changes (${event.changes.length})`}>
            {event.changes.length === 0 ? (
              <p className="rounded-lg bg-muted px-3 py-2 text-[13px] text-muted-foreground">
                No field-level changes for this event.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/60 hover:bg-muted/60">
                      <TableHead className="text-[11px] tracking-wide uppercase">Field</TableHead>
                      <TableHead className="text-[11px] tracking-wide uppercase">Before</TableHead>
                      <TableHead className="w-6" aria-hidden />
                      <TableHead className="text-[11px] tracking-wide uppercase">After</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {event.changes.map((change) => (
                      <TableRow key={change.field} className="align-top text-[13px]">
                        <TableCell className="font-medium whitespace-normal">
                          {change.field}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <ChangeValue change={change} value={change.before} />
                        </TableCell>
                        <TableCell className="px-0">
                          <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <ChangeValue change={change} value={change.after} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {event.changes.some((change) => change.sensitive) && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3" aria-hidden />
                Sensitive values are masked by field-level security and never leave the server.
              </p>
            )}
          </SheetSection>

          {event.severity === 'CRITICAL' && (
            <SheetSection title="Review">
              <div
                className={cn(
                  'rounded-xl border p-4 text-[13px]',
                  event.review
                    ? 'border-success/30 bg-success/5'
                    : 'border-destructive/30 bg-destructive/5',
                )}
              >
                {event.review ? (
                  <>
                    <p className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="size-4 text-success" aria-hidden />
                      Reviewed by {event.review.by} · {format.dateTime(event.review.at)}
                    </p>
                    <p className="mt-1 text-muted-foreground">{event.review.note}</p>
                  </>
                ) : (
                  <p className="text-muted-foreground">
                    Critical events are reviewed by a second administrator. Record what you checked
                    and whether the change was expected.
                  </p>
                )}
              </div>
            </SheetSection>
          )}
        </>
      )}
    </SideSheet>
  );
}
