import { HandCoins } from 'lucide-react';
import { useState } from 'react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/services/notification/toast.service';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';
import { SectionCard } from '../components/SectionCard';
import { Field, NativeSelect } from './Field';

interface Loan {
  id: string;
  name: string;
  outstanding: string;
  emi: string;
  paid: number;
  status: string;
}

/** E-11 · Loans & Advances. */
export default function LoansAndAdvances() {
  const [loans, setLoans] = useState<Loan[]>([
    {
      id: 'ln1',
      name: 'Salary advance',
      outstanding: '₹40,000',
      emi: '₹10,000',
      paid: 60,
      status: 'Active',
    },
  ]);
  const [kind, setKind] = useState('Salary advance');
  const [amount, setAmount] = useState('50000');
  const [months, setMonths] = useState('6');

  return (
    <TeamLeadScreen
      title="Loans & Advances"
      description="Request an advance against salary. EMI is deducted from the next payslip."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TeamLeadStat
          label="Outstanding"
          value="₹40,000"
          footnote="1 active advance"
          icon={HandCoins}
          tone="warning"
        />
        <TeamLeadStat
          label="Next EMI"
          value="₹10,000"
          footnote="October payroll"
          icon={HandCoins}
        />
        <TeamLeadStat
          label="Eligible"
          value="₹72,000"
          footnote="Up to 50% of monthly gross"
          icon={HandCoins}
          tone="success"
        />
      </div>

      <SectionCard title="Active">
        <ul className="space-y-4">
          {loans.map((loan) => (
            <li key={loan.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="font-medium">{loan.name}</p>
                <StatusBadge
                  label={loan.status}
                  tone={loan.status === 'Active' ? 'success' : 'warning'}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Outstanding {loan.outstanding} · EMI {loan.emi}
              </p>
              <ProgressBar value={loan.paid} label={`${loan.name} repaid`} />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="New request">
        <form
          className="grid gap-4 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            const value = Number(amount);
            if (!value) return;
            const emi = Math.round(value / Number(months || 1));
            setLoans((current) => [
              {
                id: `ln-${Date.now()}`,
                name: kind,
                outstanding: `₹${value.toLocaleString('en-IN')}`,
                emi: `₹${emi.toLocaleString('en-IN')}`,
                paid: 0,
                status: 'Requested',
              },
              ...current,
            ]);
            notify.success('Request sent to payroll');
          }}
        >
          <Field label="Type">
            <NativeSelect value={kind} onChange={(event) => setKind(event.target.value)}>
              <option>Salary advance</option>
              <option>Emergency loan</option>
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
          <Field label="Months">
            <NativeSelect value={months} onChange={(event) => setMonths(event.target.value)}>
              <option value="3">3</option>
              <option value="6">6</option>
              <option value="12">12</option>
            </NativeSelect>
          </Field>
          <div className="sm:col-span-3">
            <Button type="submit">Request</Button>
          </div>
        </form>
      </SectionCard>
    </TeamLeadScreen>
  );
}
