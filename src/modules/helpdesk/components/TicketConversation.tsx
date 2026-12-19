import { ArrowLeft, CheckCircle2, Lock, MessagesSquare, RotateCcw } from 'lucide-react';
import { Fragment, useEffect, useRef } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  SLA_STATE_META,
  TICKET_CATEGORY_LABELS,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  TICKET_STATUSES,
  UNASSIGNED,
  type TicketPriority,
  type TicketStatus,
} from '../constants/helpdesk.constants';
import { useUpdateTicket } from '../hooks/useHelpdesk';
import type { Ticket, TicketMessage } from '../types/helpdesk.types';
import { requesterActivity } from '../utils/requesterActivity';
import { isActive, slaCountdown, slaState } from '../utils/ticketSla';

import { ReplyComposer } from './ReplyComposer';

interface TicketConversationProps {
  ticket: Ticket;
  agents: readonly string[];
  canResolve: boolean;
  /** Shown on the single-pane (phone and tablet) layout to return to the list. */
  onBack?: () => void;
}

const TRIGGER = 'h-8 gap-1.5 bg-card text-[13px]';

function MessageBubble({ message }: { message: TicketMessage }) {
  const format = useFormatters();
  const outgoing = !message.fromRequester;
  return (
    <li className={cn('flex items-end gap-2', outgoing && 'flex-row-reverse')}>
      <PreviewableEmployeeAvatar
        name={message.author}
        src={message.avatarUrl}
        size="sm"
        className="mb-0.5"
      />
      <div
        className={cn(
          'max-w-[85%] min-w-0 rounded-2xl px-3 py-2 text-[13px] leading-relaxed shadow-xs sm:max-w-[70%]',
          !outgoing && 'rounded-bl-sm border bg-card',
          outgoing && !message.internal && 'rounded-br-sm bg-primary/10',
          message.internal && 'rounded-br-sm border border-dashed border-warning/60 bg-warning/10',
        )}
      >
        <p className="flex flex-wrap items-center gap-x-2 text-xs font-semibold">
          {message.author}
          {message.internal && (
            <span className="inline-flex items-center gap-1 font-medium text-warning">
              <Lock className="size-3" aria-hidden />
              Internal note
            </span>
          )}
        </p>
        <p className="break-words whitespace-pre-line">{message.body}</p>
        <p className="mt-0.5 text-right text-[11px] text-muted-foreground">
          <time dateTime={message.at} title={format.dateTime(message.at)}>
            {format.time(message.at)}
          </time>
        </p>
      </div>
    </li>
  );
}

export function TicketConversation({ ticket, agents, canResolve, onBack }: TicketConversationProps) {
  const format = useFormatters();
  const update = useUpdateTicket();
  const sla = slaState(ticket);
  const active = isActive(ticket);
  const activity = requesterActivity(ticket);
  const messagesRef = useRef<HTMLOListElement>(null);
  const slaBadge = (
    <StatusBadge
      tone={SLA_STATE_META[sla].tone}
      label={active ? `SLA ${slaCountdown(ticket)}` : SLA_STATE_META[sla].label}
    />
  );

  useEffect(() => {
    const list = messagesRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [ticket.id, ticket.messages.length]);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <header className="flex items-center gap-3 border-b px-3 py-2.5 sm:px-4">
        {onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label="Back to tickets"
            className="-ml-1 shrink-0"
          >
            <ArrowLeft />
          </Button>
        )}
        <span className="relative shrink-0">
          <PreviewableEmployeeAvatar
            name={ticket.requester.fullName}
            src={ticket.requester.avatarUrl}
            employee={ticket.requester}
          />
          <span
            className={cn(
              'absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-card',
              activity.dot,
            )}
            aria-hidden
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {ticket.requester.fullName}
            <span className="font-normal text-muted-foreground">
              {' '}
              · {activity.label} · {ticket.requesterDetail}
            </span>
          </p>
          <h2 className="truncate text-[13px] text-foreground/80" title={ticket.subject}>
            {ticket.subject}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden sm:contents">{slaBadge}</span>
          {canResolve && (
            <Button
              size="sm"
              variant={active ? 'default' : 'outline'}
              disabled={update.isPending}
              onClick={() => update.mutate({ ticket, status: active ? 'RESOLVED' : 'OPEN' })}
            >
              {active ? <CheckCircle2 aria-hidden /> : <RotateCcw aria-hidden />}
              {active ? 'Resolve' : 'Reopen'}
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-3 py-2 sm:px-4">
        <Select
          value={ticket.status}
          disabled={!canResolve || update.isPending}
          onValueChange={(status) => update.mutate({ ticket, status: status as TicketStatus })}
        >
          <SelectTrigger size="sm" className={TRIGGER} aria-label="Status">
            <span className="text-muted-foreground">Status</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TICKET_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {TICKET_STATUS_META[status].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={ticket.priority}
          disabled={!canResolve || !active || update.isPending}
          onValueChange={(priority) =>
            update.mutate({ ticket, priority: priority as TicketPriority })
          }
        >
          <SelectTrigger size="sm" className={TRIGGER} aria-label="Priority">
            <span className="text-muted-foreground">Priority</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TICKET_PRIORITIES.map((priority) => (
              <SelectItem key={priority} value={priority}>
                {TICKET_PRIORITY_META[priority].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={ticket.assignee ?? UNASSIGNED}
          disabled={!canResolve || !active || update.isPending}
          onValueChange={(value) =>
            update.mutate({ ticket, assignee: value === UNASSIGNED ? null : value })
          }
        >
          <SelectTrigger size="sm" className={TRIGGER} aria-label="Assignee">
            <span className="text-muted-foreground">Assignee</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
            {agents.map((agent) => (
              <SelectItem key={agent} value={agent}>
                {agent}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="sm:hidden">{slaBadge}</span>
        <p className="min-w-0 truncate text-xs text-muted-foreground sm:ml-auto">
          {ticket.number} · {TICKET_CATEGORY_LABELS[ticket.category]} · opened{' '}
          {format.dateTime(ticket.createdAt)}
        </p>
      </div>

      {ticket.messages.length ? (
        <ol
          ref={messagesRef}
          aria-label="Conversation"
          className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-muted/30 px-3 py-4 sm:px-5"
        >
          {ticket.messages.map((message, index) => {
            const day = format.date(message.at);
            const previous = ticket.messages[index - 1];
            return (
              <Fragment key={message.id}>
                {(!previous || format.date(previous.at) !== day) && (
                  <li className="flex justify-center">
                    <span className="rounded-full border bg-card px-2.5 py-0.5 text-[11px] text-muted-foreground shadow-xs">
                      {day}
                    </span>
                  </li>
                )}
                <MessageBubble message={message} />
              </Fragment>
            );
          })}
        </ol>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 bg-muted/30 p-6 text-center text-[13px] text-muted-foreground">
          <MessagesSquare className="size-6" aria-hidden />
          No messages on this ticket yet.
        </div>
      )}

      {canResolve && active ? (
        <div className="border-t bg-card px-3 py-3 sm:px-4">
          <ReplyComposer key={ticket.id} ticket={ticket} />
        </div>
      ) : (
        <p className="border-t bg-card px-4 py-3 text-center text-xs text-muted-foreground">
          {active
            ? 'You can read this conversation, but replies are limited to the HR desk.'
            : 'This ticket is resolved. Reopen it to reply.'}
        </p>
      )}
    </div>
  );
}
