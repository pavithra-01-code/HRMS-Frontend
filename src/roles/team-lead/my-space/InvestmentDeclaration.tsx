import { Landmark } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';
import { SectionCard } from '../components/SectionCard';
import { Field } from './Field';

const LINES: readonly { id: string; label: string; hint?: string; cap?: number }[] = [];

/** E-9 · Investment Declaration. */
export default function InvestmentDeclaration() {
  const [regime, setRegime] = useState<'old' | 'new'>('old');
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const declared = LINES.reduce((sum, line) => sum + Number(amounts[line.id] || 0), 0);

  return (
    <TeamLeadScreen
      title="Investment Declaration"
      description="Choose a tax regime and declare investments for FY 2026–27. You can revise until 31 Dec."
      actions={
        <StatusBadge
          label={submitted ? 'Submitted' : 'Draft'}
          tone={submitted ? 'success' : 'warning'}
        />
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TeamLeadStat
          label="Declared"
          value={`₹${(declared / 100000).toFixed(1)}L`}
          footnote="Across sections"
          icon={Landmark}
        />
        <TeamLeadStat
          label="Regime"
          value={regime === 'old' ? 'Old' : 'New'}
          footnote="Change until 31 Dec"
          icon={Landmark}
          tone="info"
        />
        <TeamLeadStat
          label="Proofs due"
          value="31 Jan"
          footnote="Upload under Documents"
          icon={Landmark}
          tone="warning"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ['old', 'Old regime', 'Deductions apply. Better if rent and 80C are high.'],
            ['new', 'New regime', 'Lower slabs. Most of these deductions are ignored.'],
          ] as const
        ).map(([value, title, body]) => (
          <button
            key={value}
            type="button"
            onClick={() => setRegime(value)}
            className={cn(
              'rounded-xl border bg-card p-4 text-left',
              regime === value && 'border-primary ring-2 ring-primary/20',
            )}
          >
            <p className="font-medium">{title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </button>
        ))}
      </div>

      <SectionCard
        title="Declarations"
        description={
          regime === 'new'
            ? 'Kept on file. The new regime will not use most of them.'
            : 'Caps are the legal limits, not your salary.'
        }
      >
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            notify.success('Declaration submitted');
          }}
        >
          {LINES.map((line) => (
            <Field key={line.id} label={line.hint ? `${line.label} · ${line.hint}` : line.label}>
              <Input
                inputMode="numeric"
                value={amounts[line.id]}
                onChange={(event) =>
                  setAmounts((current) => ({
                    ...current,
                    [line.id]: event.target.value.replace(/\D/g, ''),
                  }))
                }
              />
              <p className="text-xs text-muted-foreground">
                {line.cap != null ? `Cap ₹${line.cap.toLocaleString('en-IN')}` : 'No cap on file'}
              </p>
            </Field>
          ))}
          <div className="sm:col-span-2">
            <Button type="submit">{submitted ? 'Update declaration' : 'Submit declaration'}</Button>
          </div>
        </form>
      </SectionCard>
    </TeamLeadScreen>
  );
}
