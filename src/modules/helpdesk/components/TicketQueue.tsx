import { formatDistanceToNowStrict, parseISO } from 'date-fns';
import { Inbox } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/utils/cn';

import {
  QUEUE_VIEW_LABELS,
  QUEUE_VIEWS,
  SLA_STATE_META,
  TICKET_CATEGORY_OPTIONS,
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
  type QueueView,
} from '../constants/helpdesk.constants';
import type { Ticket } from '../types/helpdesk.types';
import { requesterActivity } from '../utils/requesterActivity';
import { byUrgency, inView, isActive, slaCountdown, slaState } from '../utils/ticketSla';

const CHIP = 'h-5 px-1.5 text-[11px]';

function lastMessagePreview(ticket: Ticket) {
  const last = ticket.messages.at(-1);
  if (!last) return 'No messages yet';
  if (last.fromRequester) return last.body;
  const author = last.author.split(' ')[0] ?? last.author;
  return `${last.internal ? `Note · ${author}` : author}: ${last.body}`;
}

interface TicketQueueProps {
  tickets: readonly Ticket[];
  me: string | undefined;
  selectedId: string | null;
  onSelect: (ticket: Ticket) => void;
  className?: string;
}

/** The conversation list: search, queue views and a category filter over the ticket queue. */
export function TicketQueue({ tickets, me, selectedId, onSelect, className }: TicketQueueProps) {
  const [view, setView] = useState<QueueView>('ACTIVE');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>();

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return tickets
      .filter(
        (ticket) =>
          inView(view, ticket, me) &&
          (!category || ticket.category === category) &&
          (!needle ||
            ticket.subject.toLowerCase().includes(needle) ||
            ticket.number.toLowerCase().includes(needle) ||
            ticket.requester.fullName.toLowerCase().includes(needle)),
      )
      .sort(byUrgency);
  }, [tickets, view, me, category, search]);

  return (
    <div className={cn('flex min-h-0 min-w-0 flex-col', className)}>
      <div className="space-y-2.5 border-b p-3">
        <div className="flex flex-wrap gap-2">
          <SearchInput
            onSearch={setSearch}
            placeholder="Search tickets or people"
            className="min-w-0 flex-1 basis-44 sm:max-w-none"
          />
          <FilterSelect
            label="Categories"
            value={category}
            options={TICKET_CATEGORY_OPTIONS}
            onChange={setCategory}
            className="flex-1 basis-36 sm:max-w-none"
          />
        </div>
        <Tabs value={view} onValueChange={(value) => setView(value as QueueView)}>
          <TabsList
            className="h-auto w-full flex-wrap gap-0.5"
            aria-label="Queue views"
          >
            {QUEUE_VIEWS.map((item) => (
              <TabsTrigger key={item} value={item} className="h-8 flex-auto gap-1 px-2 text-[13px]">
                {QUEUE_VIEW_LABELS[item]}
                <span className="text-xs text-muted-foreground tabular-nums">
                  {tickets.filter((ticket) => inView(item, ticket, me)).length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      {visible.length ? (
        <ul className="relative min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain">
          {visible.map((ticket) => {
            const sla = slaState(ticket);
            const selected = ticket.id === selectedId;
            const activity = requesterActivity(ticket);
            return (
              <li key={ticket.id}>
                <button
                  type="button"
                  onClick={() => onSelect(ticket)}
                  aria-current={selected || undefined}
                  className={cn(
                    'flex w-full gap-3 border-l-2 border-transparent px-3 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none',
                    selected && 'border-l-primary bg-primary/5 hover:bg-primary/5',
                  )}
                >
                  <span className="relative h-fit shrink-0">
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
                      title={activity.label}
                      aria-hidden
                    />
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold">
                        {ticket.requester.fullName}
                        <span className="sr-only">, {activity.label}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatDistanceToNowStrict(parseISO(ticket.updatedAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </span>
                    <span className="block truncate text-[13px] font-medium">
                      {ticket.subject}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {lastMessagePreview(ticket)}
                    </span>
                    <span className="flex flex-wrap items-center gap-1 pt-1">
                      <StatusBadge
                        tone={TICKET_STATUS_META[ticket.status].tone}
                        label={TICKET_STATUS_META[ticket.status].label}
                        className={cn(CHIP, 'max-w-36')}
                      />
                      <StatusBadge
                        tone={TICKET_PRIORITY_META[ticket.priority].tone}
                        label={TICKET_PRIORITY_META[ticket.priority].label}
                        dot={false}
                        className={CHIP}
                      />
                      <StatusBadge
                        tone={SLA_STATE_META[sla].tone}
                        label={isActive(ticket) ? slaCountdown(ticket) : SLA_STATE_META[sla].label}
                        dot={false}
                        className={CHIP}
                      />
                      {isActive(ticket) && !ticket.assignee && (
                        <StatusBadge tone="violet" label="Unassigned" dot={false} className={CHIP} />
                      )}
                      <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">
                        {ticket.number}
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <EmptyState
            icon={Inbox}
            title="Nothing here"
            description="No tickets match this view and filter."
          />
        </div>
      )}
    </div>
  );
}
