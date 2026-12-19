import { CircleCheck, TrendingDown, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';

interface RiskPerson {
  id: string;
  name: string;
  role: string;
  score: string;
  high: boolean;
  signals: string[];
  suggestion: string;
}

const PEOPLE: RiskPerson[] = [];

const ACTIONS: { label: string; owner: string; state: string }[] = [];

/** M-12 · Attrition Risk. */
export default function AttritionRisk() {
  const [people, setPeople] = useState(PEOPLE);
  const [actions, setActions] = useState(ACTIONS);

  return (
    <ManagerScreen
      title="Attrition risk"
      documentTitle="Attrition Risk"
      description="AI signals from attendance, workload, pay and engagement. Visible only to you and HR — never to the employee's peers."
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <ManagerStat
          label="High risk"
          value={String(people.filter((p) => p.high).length)}
          footnote="Act this month"
          icon={TriangleAlert}
          tone="danger"
        />
        <ManagerStat
          label="Medium risk"
          value={String(people.filter((p) => !p.high).length)}
          footnote="Watch"
          icon={TriangleAlert}
          tone="warning"
        />
        <ManagerStat
          label="Dept attrition (12 mo)"
          value="—"
          footnote="Live attrition is not on this page yet"
          icon={TrendingDown}
          tone="success"
        />
        <ManagerStat
          label="Retention actions"
          value={String(actions.length)}
          footnote="In progress"
          icon={CircleCheck}
          tone="info"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {people.length === 0 ? (
            <SectionCard title="People">
              <p className="text-sm text-muted-foreground">
                No attrition signals from the database yet.
              </p>
            </SectionCard>
          ) : null}
          {people.map((person) => (
            <SectionCard key={person.id} title={person.name} description={person.role}>
              <div className="mb-3 flex items-center justify-between">
                <PersonAvatar name={person.name} />
                <StatusBadge tone={person.high ? 'danger' : 'warning'} label={person.score} />
              </div>
              <ul className="mb-3 flex flex-wrap gap-2">
                {person.signals.map((signal) => (
                  <li key={signal} className="rounded-full bg-muted px-2 py-1 text-xs">
                    {signal}
                  </li>
                ))}
              </ul>
              <p className="mb-3 text-[13px] text-muted-foreground">
                Suggested: {person.suggestion}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    setPeople((current) => current.filter((item) => item.id !== person.id))
                  }
                >
                  Dismiss
                </Button>
                <Button
                  onClick={() => {
                    setActions((current) => [
                      { label: person.suggestion, owner: 'You', state: 'Planned' },
                      ...current,
                    ]);
                    notify.success(`Plan started for ${person.name}`);
                  }}
                >
                  Plan action
                </Button>
              </div>
            </SectionCard>
          ))}
        </div>
        <div className="space-y-4">
          <SectionCard title="How the score works">
            <ul className="space-y-1 text-[13px] text-muted-foreground">
              <li className="flex justify-between">
                <span>Workload & overtime</span>
                <span>30%</span>
              </li>
              <li className="flex justify-between">
                <span>Engagement</span>
                <span>25%</span>
              </li>
              <li className="flex justify-between">
                <span>Pay vs market</span>
                <span>20%</span>
              </li>
              <li className="flex justify-between">
                <span>Tenure & role change</span>
                <span>15%</span>
              </li>
              <li className="flex justify-between">
                <span>Leave pattern</span>
                <span>10%</span>
              </li>
            </ul>
          </SectionCard>
          <SectionCard title="Retention actions">
            <ul className="space-y-2">
              {actions.map((action) => (
                <li
                  key={action.label}
                  className="flex items-start justify-between gap-2 text-[13px]"
                >
                  <span>
                    <span className="block font-medium">{action.label}</span>
                    <span className="text-xs text-muted-foreground">Owner: {action.owner}</span>
                  </span>
                  <StatusBadge
                    tone={
                      action.state === 'Done'
                        ? 'success'
                        : action.state === 'In progress'
                          ? 'warning'
                          : 'info'
                    }
                    label={action.state}
                  />
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </ManagerScreen>
  );
}
