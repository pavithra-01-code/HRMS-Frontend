import { Plus } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { TeamLeadScreen } from '../components/TeamLeadScreen';

interface NoteMember {
  name: string;
  when: string;
  recap: string;
}

const MEMBERS: NoteMember[] = [];

const AGENDA: string[] = [];

interface ActionItem {
  id: string;
  title: string;
  owner: string;
  due: string;
}

/** TL-8 · 1:1 notes. Private to the Team Lead. */
export default function OneOnOneNotes() {
  const [members, setMembers] = useState(MEMBERS);
  const [active, setActive] = useState(MEMBERS[0]?.name ?? '');
  const [done, setDone] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftWhen, setDraftWhen] = useState('');

  const member = members.find((item) => item.name === active) ?? members[0];

  return (
    <TeamLeadScreen
      title="1:1 notes"
      description="Private notes between you and each member. HR and your Manager cannot read them."
      actions={
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden /> New 1:1
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="text-base font-semibold">Members</h2>
          <p className="text-xs text-muted-foreground">Next 1:1</p>
          <ul className="mt-3 space-y-2">
            {members.map((item) => (
              <li key={item.name}>
                <button
                  type="button"
                  onClick={() => setActive(item.name)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left',
                    item.name === active ? 'bg-primary/10' : 'hover:bg-accent/50',
                  )}
                >
                  <PersonAvatar name={item.name} size="sm" />
                  <span>
                    <span className="block text-sm font-medium">{item.name}</span>
                    <span className="block text-xs text-muted-foreground">{item.when}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <PersonAvatar name={member?.name ?? 'Member'} size="sm" />
              <div>
                <h2 className="text-base font-semibold">1:1 with {member?.name}</h2>
                <p className="text-xs text-muted-foreground">{member?.when} · Meeting room 3B</p>
              </div>
            </div>
            <StatusBadge label="Private" tone="neutral" dot={false} />
          </div>

          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
            <p className="font-medium">AI recap of last 1:1 (Sep 29)</p>
            <p className="mt-1 text-muted-foreground">{member?.recap}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Agenda</h3>
            <ul className="mt-2 space-y-2">
              {AGENDA.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={done.includes(item)}
                    onCheckedChange={(value) =>
                      setDone((current) =>
                        value === true
                          ? [...current, item]
                          : current.filter((entry) => entry !== item),
                      )
                    }
                    aria-label={item}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold">Notes</h3>
            <Textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Type notes… use @ to mention a goal or a teammate."
              onBlur={() => {
                if (notes.trim()) notify.success('Notes saved');
              }}
            />
          </div>

          <div>
            <h3 className="text-sm font-semibold">Action items</h3>
            <ul className="mt-2 space-y-2">
              {actions.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm"
                >
                  <span>
                    <span className="block font-medium">{item.title}</span>
                    <span className="block text-xs text-muted-foreground">Owner: {item.owner}</span>
                  </span>
                  <StatusBadge label={item.due} tone="neutral" dot={false} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <CompactFormSheet
        open={creating}
        onOpenChange={setCreating}
        title="New 1:1"
        footer={
          <Button
            onClick={() => {
              const name = draftName.trim();
              if (!name) {
                notify.warning('Enter a member');
                return;
              }
              setMembers((current) => [
                { name, when: draftWhen, recap: 'New 1:1. Add an agenda before you meet.' },
                ...current.filter((item) => item.name !== name),
              ]);
              setActive(name);
              setActions((current) => [
                {
                  id: `${name}-follow`,
                  title: `Prep notes for ${name}`,
                  owner: 'You',
                  due: draftWhen,
                },
                ...current,
              ]);
              setCreating(false);
              notify.success(`1:1 booked with ${name}`);
            }}
          >
            Book 1:1
          </Button>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="one-on-one-member">Member</Label>
            <Input
              id="one-on-one-member"
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="one-on-one-when">When</Label>
            <Input
              id="one-on-one-when"
              type="date"
              value={draftWhen}
              onChange={(event) => setDraftWhen(event.target.value)}
            />
          </div>
        </div>
      </CompactFormSheet>
    </TeamLeadScreen>
  );
}
