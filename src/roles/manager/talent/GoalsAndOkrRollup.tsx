import { CircleCheck, Plus, Target, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { notify } from '@/services/notification/toast.service';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';

interface KeyResult {
  name: string;
  value: number;
  squad: string;
  risk: boolean;
}

interface Objective {
  title: string;
  progress: number;
  results: KeyResult[];
}

const INITIAL: Objective[] = [];

/** M-10 · Goals & OKR Roll-up. */
export default function GoalsAndOkrRollup() {
  const [objectives, setObjectives] = useState(INITIAL);
  const [draft, setDraft] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const atRisk = objectives.flatMap((item) => item.results).filter((result) => result.risk).length;

  return (
    <ManagerScreen
      title="Goals & OKR roll-up"
      documentTitle="Goals & OKR Roll-up"
      description="Department objectives and how each squad contributes. Updated nightly from check-ins."
      actions={
        <Button onClick={() => setAddOpen(true)}>
          <Plus aria-hidden /> Add objective
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <ManagerStat label="Dept progress" value="66%" footnote="Q3 FY 2026-27" icon={Target} />
        <ManagerStat
          label="Objectives"
          value={String(objectives.length)}
          footnote="12 key results"
          icon={Target}
          tone="violet"
        />
        <ManagerStat
          label="At risk"
          value={`${atRisk} KRs`}
          footnote="Need a plan"
          icon={TriangleAlert}
          tone="warning"
        />
        <ManagerStat
          label="Check-in rate"
          value="88%"
          footnote="Last 2 weeks"
          icon={CircleCheck}
          tone="success"
        />
      </div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="New objective"
          aria-label="New objective"
        />
      </div>
      {objectives.map((objective) => (
        <SectionCard
          key={objective.title}
          title={objective.title}
          description={`${objective.progress}% · ${objective.results.length} key results`}
        >
          <ul className="space-y-3">
            {objective.results.map((result) => (
              <li
                key={result.name}
                className="grid items-center gap-3 sm:grid-cols-[1fr_auto_auto]"
              >
                <div>
                  <div className="mb-1 flex justify-between text-[13px]">
                    <span>{result.name}</span>
                    <span className="tabular-nums">{result.value}%</span>
                  </div>
                  <ProgressBar value={result.value} label={result.name} />
                </div>
                <StatusBadge tone="neutral" label={result.squad} />
                <StatusBadge
                  tone={result.risk ? 'warning' : 'success'}
                  label={result.risk ? 'At risk' : 'On track'}
                />
              </li>
            ))}
          </ul>
        </SectionCard>
      ))}

      <CompactFormSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add objective"
        description="Department-level objective for Q3. Add key results after save."
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!draft.trim()) return;
                setObjectives((current) => [
                  ...current,
                  { title: draft.trim(), progress: 0, results: [] },
                ]);
                setDraft('');
                setAddOpen(false);
                notify.success('Objective added');
              }}
            >
              Add
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="okr-title">Title</Label>
          <Input
            id="okr-title"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="New objective"
          />
        </div>
      </CompactFormSheet>
    </ManagerScreen>
  );
}
