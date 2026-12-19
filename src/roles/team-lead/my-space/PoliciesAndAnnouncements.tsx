import { Megaphone } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';
import { SectionCard } from '../components/SectionCard';

interface Item {
  id: string;
  title: string;
  detail: string;
  kind: 'Policy' | 'Announcement';
  acknowledged: boolean;
}

const INITIAL: Item[] = [];

/** E-18 · Policies & Announcements. */
export default function PoliciesAndAnnouncements() {
  const [items, setItems] = useState(INITIAL);
  const pending = items.filter((item) => !item.acknowledged).length;

  return (
    <TeamLeadScreen
      title="Policies & Announcements"
      description="Read and acknowledge what applies to you. Team broadcasts are not included."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TeamLeadStat
          label="Waiting"
          value={String(pending)}
          footnote="Need your acknowledgement"
          icon={Megaphone}
          tone="warning"
        />
        <TeamLeadStat label="Policies" value="2" footnote="Current versions" icon={Megaphone} />
        <TeamLeadStat
          label="Announcements"
          value="1"
          footnote="This month"
          icon={Megaphone}
          tone="info"
        />
      </div>

      <SectionCard title="Inbox">
        <ul className="divide-y">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-muted-foreground">{item.detail}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={item.kind} tone={item.kind === 'Policy' ? 'primary' : 'info'} />
                {item.acknowledged ? (
                  <StatusBadge label="Acknowledged" tone="success" />
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      setItems((current) =>
                        current.map((entry) =>
                          entry.id === item.id ? { ...entry, acknowledged: true } : entry,
                        ),
                      );
                      notify.success('Acknowledged', item.title);
                    }}
                  >
                    Acknowledge
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </SectionCard>
    </TeamLeadScreen>
  );
}
