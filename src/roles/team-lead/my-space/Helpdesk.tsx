import { LifeBuoy } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';
import { SectionCard } from '../components/SectionCard';
import { Field, NativeSelect } from './Field';

interface Ticket {
  id: string;
  subject: string;
  queue: string;
  status: string;
  tone: StatusTone;
}

const INITIAL: Ticket[] = [];

/** E-17 · Helpdesk. */
export default function Helpdesk() {
  const [tickets, setTickets] = useState(INITIAL);
  const [queue, setQueue] = useState('IT');
  const [subject, setSubject] = useState('');
  const [detail, setDetail] = useState('');
  const open = tickets.filter((ticket) => ticket.status === 'Open').length;

  return (
    <TeamLeadScreen
      title="Helpdesk"
      description="IT, payroll and facilities. Replies land in this list."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TeamLeadStat
          label="Open"
          value={String(open)}
          footnote="Waiting on a team"
          icon={LifeBuoy}
          tone="warning"
        />
        <TeamLeadStat
          label="Resolved"
          value={String(tickets.length - open)}
          footnote="This quarter"
          icon={LifeBuoy}
          tone="success"
        />
        <TeamLeadStat
          label="Typical reply"
          value="4 h"
          footnote="On business days"
          icon={LifeBuoy}
        />
      </div>

      <SectionCard title="Raise a ticket">
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!subject.trim()) return;
            setTickets((current) => [
              {
                id: `t-${Date.now()}`,
                subject: subject.trim(),
                queue,
                status: 'Open',
                tone: 'warning',
              },
              ...current,
            ]);
            setSubject('');
            setDetail('');
            notify.success('Ticket raised', queue);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Queue">
              <NativeSelect value={queue} onChange={(event) => setQueue(event.target.value)}>
                <option>IT</option>
                <option>Payroll</option>
                <option>Facilities</option>
              </NativeSelect>
            </Field>
            <Field label="Subject">
              <Input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                required
              />
            </Field>
          </div>
          <Field label="Details">
            <Textarea
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              placeholder="What happened, and what you already tried"
            />
          </Field>
          <div>
            <Button type="submit">Raise ticket</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title="Your tickets">
        <ul className="divide-y">
          {tickets.map((ticket) => (
            <li key={ticket.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium">{ticket.subject}</p>
                <p className="text-muted-foreground">{ticket.queue}</p>
              </div>
              <StatusBadge label={ticket.status} tone={ticket.tone} />
            </li>
          ))}
        </ul>
      </SectionCard>
    </TeamLeadScreen>
  );
}
