import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';
import { PersonAvatar } from '@/roles/common/PersonAvatar';

import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';

const PEOPLE: { id: string; name: string }[] = [];

const HISTORY: { who: string; when: string; ticket: string }[] = [];

/** SA-10 View as user. The session stays on this page and does not switch the signed-in account. */
export default function ImpersonateUser() {
  const [person, setPerson] = useState('');
  const [duration, setDuration] = useState('30');
  const [ticket, setTicket] = useState('');
  const [reason, setReason] = useState('');
  const [hideSalary, setHideSalary] = useState(true);
  const [notifyUser, setNotifyUser] = useState(true);
  const [active, setActive] = useState(false);

  const name = PEOPLE.find((item) => item.id === person)?.name ?? 'Select a user';

  return (
    <SuperAdminScreen
      title="View as user"
      description="A read-only session is recorded in the audit trail. It does not change the signed-in account."
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setActive(false);
              setReason('');
              notify.info('Session cancelled');
            }}
          >
            Cancel
          </Button>
          {active ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setActive(false);
                notify.success('Session ended');
              }}
            >
              End session
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => {
                if (!reason.trim()) {
                  notify.warning('Add a reason before starting');
                  return;
                }
                setActive(true);
                notify.success(`Viewing as ${name}`, `Read-only for ${duration} minutes.`);
              }}
            >
              Start session
            </Button>
          )}
        </>
      }
    >
      {active && (
        <p className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
          Viewing as {name}. Read-only. Salary is {hideSalary ? 'hidden' : 'visible'}.
        </p>
      )}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,1fr)]">
        <SectionCard title="Start a session" description="Read-only is locked on">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>User</Label>
              <Select value={person} onValueChange={setPerson}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PEOPLE.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      <PersonAvatar name={item.name} size="sm" className="size-5 text-[10px]" />
                      {item.name}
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
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ticket">Ticket</Label>
              <Input
                id="ticket"
                value={ticket}
                onChange={(event) => setTicket(event.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="reason">Reason</Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Why this session is needed"
              />
            </div>
            <label className="flex items-center justify-between gap-3 text-sm">
              Read-only
              <Switch checked disabled aria-label="Read-only is locked" />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              Hide salary
              <Switch checked={hideSalary} onCheckedChange={setHideSalary} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm sm:col-span-2">
              Notify the user
              <Switch checked={notifyUser} onCheckedChange={setNotifyUser} />
            </label>
          </div>
        </SectionCard>
        <SectionCard title="Recent sessions">
          <ul className="space-y-2">
            {HISTORY.map((session) => (
              <li
                key={session.ticket}
                className="flex items-center gap-3 rounded-lg border px-3 py-2"
              >
                <PersonAvatar name={session.who} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{session.who}</p>
                  <p className="text-xs text-muted-foreground">
                    {session.when} · {session.ticket}
                  </p>
                </div>
                <StatusBadge label="Recorded" tone="neutral" />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => notify.info(`Replay ${session.ticket}`)}
                >
                  Replay
                </Button>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </SuperAdminScreen>
  );
}
