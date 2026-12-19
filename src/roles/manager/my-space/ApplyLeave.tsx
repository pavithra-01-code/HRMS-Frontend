import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';
import { Field, NativeSelect } from './Field';

interface LeaveRequest {
  id: string;
  type: string;
  range: string;
  days: number;
  status: string;
  tone: StatusTone;
}

const INITIAL: LeaveRequest[] = [];

function dayCount(from: string, to: string) {
  if (!from || !to) return 1;
  const span = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000) + 1;
  return span > 0 ? span : 1;
}

/** E-6 · Apply Leave. */
export default function ApplyLeave() {
  const [requests, setRequests] = useState(INITIAL);
  const [type, setType] = useState('Earned');
  const [from, setFrom] = useState('2026-11-02');
  const [to, setTo] = useState('2026-11-03');
  const [reason, setReason] = useState('');
  const [balances, setBalances] = useState({ Earned: 12, Casual: 6, Sick: 8 });

  return (
    <ManagerScreen
      title="Apply Leave"
      description="Your balances for FY 2026–27. Approvals route to HR because you are the department head."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <ManagerStat
          label="Earned"
          value={String(balances.Earned)}
          footnote="of 18"
          icon={CalendarPlus}
          tone="primary"
        />
        <ManagerStat
          label="Casual"
          value={String(balances.Casual)}
          footnote="of 8"
          icon={CalendarPlus}
          tone="info"
        />
        <ManagerStat
          label="Sick"
          value={String(balances.Sick)}
          footnote="of 8"
          icon={CalendarPlus}
          tone="success"
        />
      </div>

      <SectionCard title="New application">
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const days = dayCount(from, to);
            const key = type as keyof typeof balances;
            if (balances[key] < days) {
              notify.warning(`Only ${balances[key]} ${type.toLowerCase()} days left`);
              return;
            }
            setBalances((current) => ({ ...current, [key]: current[key] - days }));
            setRequests((current) => [
              {
                id: `l-${Date.now()}`,
                type,
                range: from === to ? from : `${from} – ${to}`,
                days,
                status: 'Pending',
                tone: 'warning',
              },
              ...current,
            ]);
            setReason('');
            notify.success('Leave submitted');
          }}
        >
          <Field label="Type">
            <NativeSelect value={type} onChange={(event) => setType(event.target.value)}>
              <option>Earned</option>
              <option>Casual</option>
              <option>Sick</option>
            </NativeSelect>
          </Field>
          <Field label="Days">
            <Input value={String(dayCount(from, to))} readOnly />
          </Field>
          <Field label="From">
            <Input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              required
            />
          </Field>
          <Field label="To">
            <Input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              required
            />
          </Field>
          <Field label="Reason" className="sm:col-span-2">
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Optional"
            />
          </Field>
          <div>
            <Button type="submit">Submit application</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title="Applications">
        <ul className="divide-y">
          {requests.map((request) => (
            <li
              key={request.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {request.type} · {request.days} {request.days === 1 ? 'day' : 'days'}
                </p>
                <p className="text-muted-foreground">{request.range}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={request.status} tone={request.tone} />
                {request.status === 'Pending' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setBalances((current) => {
                        const key = request.type as keyof typeof balances;
                        return { ...current, [key]: current[key] + request.days };
                      });
                      setRequests((current) => current.filter((item) => item.id !== request.id));
                      notify.success('Application withdrawn');
                    }}
                  >
                    Withdraw
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>
    </ManagerScreen>
  );
}
