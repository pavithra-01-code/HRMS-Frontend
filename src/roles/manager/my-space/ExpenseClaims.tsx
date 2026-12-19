import { Receipt } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/services/notification/toast.service';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';
import { Field, NativeSelect } from './Field';

interface Claim {
  id: string;
  title: string;
  amount: string;
  status: string;
  tone: StatusTone;
}

const INITIAL: Claim[] = [];

/** E-10 · Expense Claims. */
export default function ExpenseClaims() {
  const [claims, setClaims] = useState(INITIAL);
  const [category, setCategory] = useState('Travel');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  return (
    <ManagerScreen
      title="Expense Claims"
      description="Your own claims. Team claims are reviewed under Overtime & Expense Review."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <ManagerStat
          label="Pending"
          value="—"
          footnote="0 claims"
          icon={Receipt}
          tone="warning"
        />
        <ManagerStat
          label="Approved"
          value="—"
          footnote="This quarter"
          icon={Receipt}
          tone="success"
        />
        <ManagerStat
          label="Policy cap"
          value="—"
          footnote="Travel per month"
          icon={Receipt}
        />
      </div>

      <SectionCard title="New claim">
        <form
          className="grid gap-4 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            const value = Number(amount);
            if (!note.trim() || !value) return;
            setClaims((current) => [
              {
                id: `c-${Date.now()}`,
                title: `${category} · ${note.trim()}`,
                amount: `₹${value.toLocaleString('en-IN')}`,
                status: 'Pending',
                tone: 'warning',
              },
              ...current,
            ]);
            setAmount('');
            setNote('');
            notify.success('Claim submitted');
          }}
        >
          <Field label="Category">
            <NativeSelect value={category} onChange={(event) => setCategory(event.target.value)}>
              <option>Travel</option>
              <option>Meals</option>
              <option>Supplies</option>
            </NativeSelect>
          </Field>
          <Field label="Amount (₹)">
            <Input
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(event.target.value.replace(/\D/g, ''))}
              required
            />
          </Field>
          <Field label="Note">
            <Input value={note} onChange={(event) => setNote(event.target.value)} required />
          </Field>
          <div className="sm:col-span-3">
            <Button type="submit">Submit claim</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title="Claims">
        <ul className="divide-y">
          {claims.map((claim) => (
            <li key={claim.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium">{claim.title}</p>
                <p className="text-muted-foreground tabular-nums">{claim.amount}</p>
              </div>
              <StatusBadge label={claim.status} tone={claim.tone} />
            </li>
          ))}
        </ul>
      </SectionCard>
    </ManagerScreen>
  );
}
