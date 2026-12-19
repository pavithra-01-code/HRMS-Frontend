import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { notify } from '@/services/notification/toast.service';

import { ManagerScreen } from '../components/ManagerScreen';
import { SectionCard } from '../components/SectionCard';

const TYPES = [
  { key: 'leave', label: 'Leave & WFH', on: true },
  { key: 'attendance', label: 'Attendance & regularisation', on: true },
  { key: 'overtime', label: 'Overtime', on: true },
  { key: 'expenses', label: 'Expenses up to ₹ 25,000', on: true },
  { key: 'hiring', label: 'Hiring requisitions', on: false },
  { key: 'promotions', label: 'Promotions & increments', on: false },
] as const;

interface Delegation {
  id: string;
  name: string;
  range: string;
  state: 'Scheduled' | 'Ended';
  actions?: string;
}

/** M-14 · Delegate Approvals. */
export default function DelegateApprovals() {
  const [types, setTypes] = useState<Record<string, boolean>>(
    Object.fromEntries(TYPES.map((item) => [item.key, item.on])),
  );
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [clearOpen, setClearOpen] = useState(false);
  const [delegateName, setDelegateName] = useState('');
  const [list, setList] = useState<Delegation[]>([]);

  return (
    <ManagerScreen
      title="Delegate approvals"
      documentTitle="Delegate Approvals"
      description='Hand your approvals to someone while you are away. They act "on behalf of" you and every action is logged.'
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard title="New delegation">
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                const name = delegateName.trim();
                if (!name || !from || !to) {
                  notify.warning('Choose a delegate and date range first');
                  return;
                }
                setList((current) => [
                  {
                    id: `d${current.length + 1}`,
                    name,
                    range: `${from} – ${to} · scheduled`,
                    state: 'Scheduled',
                  },
                  ...current,
                ]);
                notify.success('Delegation started. They cannot approve their own requests.');
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="from">From</Label>
                  <Input
                    id="from"
                    type="date"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="to">To</Label>
                  <Input
                    id="to"
                    type="date"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                  />
                </div>
              </div>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">What they can approve</legend>
                {TYPES.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 text-[13px]"
                  >
                    {item.label}
                    <Switch
                      checked={types[item.key]}
                      onCheckedChange={(checked) =>
                        setTypes((current) => ({ ...current, [item.key]: checked }))
                      }
                      aria-label={item.label}
                    />
                  </label>
                ))}
              </fieldset>
              <div className="space-y-1.5">
                <Label htmlFor="delegate-name">Delegate to</Label>
                <Input
                  id="delegate-name"
                  value={delegateName}
                  onChange={(event) => setDelegateName(event.target.value)}
                  placeholder="Colleague name"
                />
              </div>
              <p className="rounded-lg bg-info/10 px-3 py-2 text-xs text-info">
                The delegate cannot approve their own requests — those go to HR automatically.
              </p>
              <div className="flex gap-2">
                <Button type="submit">Start delegation</Button>
                <Button type="button" variant="outline" onClick={() => setClearOpen(true)}>
                  Cancel
                </Button>
              </div>
            </form>
          </SectionCard>
        </div>
        <div className="space-y-4">
          <SectionCard title="Delegations">
            {list.length === 0 ? (
              <p className="text-sm text-muted-foreground">No delegations yet.</p>
            ) : null}
            <ul className="space-y-3">
              {list.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <PersonAvatar name={item.name} size="sm" />
                    <span>
                      <span className="block text-[13px] font-medium">{item.name}</span>
                      <span className="block text-xs text-muted-foreground">{item.range}</span>
                    </span>
                  </span>
                  <StatusBadge
                    tone={item.state === 'Scheduled' ? 'info' : 'neutral'}
                    label={item.state}
                  />
                </li>
              ))}
            </ul>
          </SectionCard>
          <SectionCard title='Recent "on behalf of" actions'>
            <p className="text-sm text-muted-foreground">No delegated actions yet.</p>
          </SectionCard>
        </div>
      </div>

      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear draft?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Unsaved dates and approval types will be reset to the defaults.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearOpen(false)}>
              Keep editing
            </Button>
            <Button
              onClick={() => {
                setFrom('');
                setTo('');
                setDelegateName('');
                setTypes(Object.fromEntries(TYPES.map((item) => [item.key, item.on])));
                setClearOpen(false);
                notify.info('Draft cleared');
              }}
            >
              Clear draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ManagerScreen>
  );
}
