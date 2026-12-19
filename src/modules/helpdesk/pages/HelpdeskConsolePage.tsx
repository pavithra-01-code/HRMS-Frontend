import { differenceInCalendarDays, parseISO } from 'date-fns';
import { AlarmClock, CircleCheckBig, Inbox, MessagesSquare, UserX } from 'lucide-react';
import { useRef, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { useAuth } from '@/hooks/auth/useAuth';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useIsMobile } from '@/hooks/ui/useIsMobile';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { cn } from '@/utils/cn';

import { TicketConversation } from '../components/TicketConversation';
import { TicketQueue } from '../components/TicketQueue';
import { HELPDESK_ROUTES, SLA_WARNING_HOURS } from '../constants/helpdesk.constants';
import { useHelpdeskQueue } from '../hooks/useHelpdesk';
import type { Ticket } from '../types/helpdesk.types';
import { byUrgency, isActive, slaState } from '../utils/ticketSla';

/** Resolved tickets count towards the KPI for this many days. */
const RESOLVED_WINDOW_DAYS = 7;

/** HR-21: the HR ticket queue with conversations, SLA tracking and assignment. */
export default function HelpdeskConsolePage() {
  const title = useNavItemLabel(HELPDESK_ROUTES.console, 'Helpdesk Console');
  usePageTitle(title);

  const { user } = useAuth();
  const { can } = usePermission();
  const canResolve = can(PERMISSIONS.HELPDESK.RESOLVE);
  const isMobile = useIsMobile();
  const queue = useHelpdeskQueue();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const consoleRef = useRef<HTMLDivElement>(null);

  const tickets = queue.data?.tickets ?? [];
  const agents = queue.data?.agents ?? [];
  const active = tickets.filter(isActive);
  const states = active.map((ticket) => slaState(ticket));
  const breached = states.filter((state) => state === 'BREACHED').length;
  const dueSoon = states.filter((state) => state === 'DUE_SOON').length;
  const unassigned = active.filter((ticket) => !ticket.assignee).length;
  const recentlyResolved = tickets.filter(
    (ticket) =>
      ticket.resolvedAt &&
      differenceInCalendarDays(new Date(), parseISO(ticket.resolvedAt)) < RESOLVED_WINDOW_DAYS,
  );
  const metSla = recentlyResolved.filter((ticket) => slaState(ticket) === 'MET').length;
  const waiting = active.filter((ticket) => ticket.status === 'WAITING').length;

  // On wide screens the most urgent ticket opens by default. It is stored rather than derived so
  // replying to or resolving it does not swap the conversation for the next most urgent one.
  const mostUrgent = [...active].sort(byUrgency)[0];
  if (!isMobile && selectedId === null && mostUrgent) setSelectedId(mostUrgent.id);
  const selected = tickets.find((ticket) => ticket.id === selectedId);

  const onSelect = (ticket: Ticket) => {
    setSelectedId(ticket.id);
    if (isMobile) consoleRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Employee questions to HR: triage, reply, assign and resolve within SLA."
      />

      <StatGrid>
        <KpiCard
          label="Open tickets"
          value={String(active.length)}
          icon={Inbox}
          tone="primary"
          footnote={`${waiting} waiting on employees`}
        />
        <KpiCard
          label="SLA breached"
          value={String(breached)}
          icon={AlarmClock}
          tone="danger"
          footnote={`${dueSoon} more due within ${SLA_WARNING_HOURS} hours`}
        />
        <KpiCard
          label="Unassigned"
          value={String(unassigned)}
          icon={UserX}
          tone="warning"
          footnote={`${agents.length} people on the HR desk`}
        />
        <KpiCard
          label="Resolved this week"
          value={String(recentlyResolved.length)}
          icon={CircleCheckBig}
          tone="success"
          footnote={
            recentlyResolved.length
              ? `${Math.round((metSla / recentlyResolved.length) * 100)}% within SLA`
              : 'None yet'
          }
        />
      </StatGrid>

      <QueryState query={queue} loading={<LoadingState variant="page" />}>
        {() => (
          <div
            ref={consoleRef}
            className="grid h-[max(30rem,calc(100dvh-6rem))] min-w-0 scroll-mt-20 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-xl border bg-card shadow-xs lg:h-[max(32rem,calc(100dvh-24rem))] lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[24rem_minmax(0,1fr)]"
          >
            <TicketQueue
              tickets={tickets}
              me={user?.fullName}
              selectedId={selected?.id ?? null}
              onSelect={onSelect}
              className={cn('lg:border-r', selected && 'max-lg:hidden')}
            />
            <section
              aria-label="Conversation"
              className={cn('min-h-0 min-w-0', !selected && 'max-lg:hidden')}
            >
              {selected ? (
                <TicketConversation
                  ticket={selected}
                  agents={agents}
                  canResolve={canResolve}
                  onBack={isMobile ? () => setSelectedId(null) : undefined}
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-muted/30 p-6">
                  <EmptyState
                    icon={MessagesSquare}
                    title="Pick a ticket"
                    description="The conversation and its details open here."
                  />
                </div>
              )}
            </section>
          </div>
        )}
      </QueryState>
    </PageTransition>
  );
}
