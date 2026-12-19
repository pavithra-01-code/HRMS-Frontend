import { Target } from 'lucide-react';
import { useState } from 'react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';

interface Goal {
  id: string;
  title: string;
  progress: number;
}

const INITIAL: Goal[] = [];

/** E-14 · Goals & Reviews. Personal goals, separate from the department OKR roll-up. */
export default function GoalsAndReviews() {
  const [goals, setGoals] = useState(INITIAL);
  const [note, setNote] = useState('Squad health is steady. Hiring is the risk I want HR to see.');
  const [saved, setSaved] = useState(false);
  const average = Math.round(goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length);

  return (
    <ManagerScreen
      title="Goals & Reviews"
      description="Your H2 2026 goals and the self review. Department OKRs stay on the roll-up."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <ManagerStat label="Cycle" value="H2" footnote="Jul – Dec 2026" icon={Target} />
        <ManagerStat
          label="Average"
          value={`${average}%`}
          footnote="Across 3 goals"
          icon={Target}
          tone="primary"
        />
        <ManagerStat
          label="Self review"
          value={saved ? 'Saved' : 'Draft'}
          footnote="Due 15 Nov"
          icon={Target}
          tone={saved ? 'success' : 'warning'}
        />
      </div>

      <SectionCard title="Goals">
        <ul className="space-y-4">
          {goals.map((goal) => (
            <li key={goal.id} className="space-y-2">
              <div className="flex items-center justify-between gap-3 text-sm">
                <p className="font-medium">{goal.title}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setGoals((current) =>
                      current.map((item) =>
                        item.id === goal.id
                          ? { ...item, progress: Math.min(100, item.progress + 10) }
                          : item,
                      ),
                    )
                  }
                >
                  Check in
                </Button>
              </div>
              <ProgressBar value={goal.progress} label={goal.title} />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Self review" description="Visible to HR once you save it.">
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(true);
            notify.success('Self review saved');
          }}
        >
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="min-h-24"
          />
          <Button type="submit">Save review</Button>
        </form>
      </SectionCard>
    </ManagerScreen>
  );
}
