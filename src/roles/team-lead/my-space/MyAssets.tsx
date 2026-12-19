import { Laptop } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';
import { SectionCard } from '../components/SectionCard';

interface Asset {
  id: string;
  name: string;
  detail: string;
  status: string;
  tone: StatusTone;
}

const INITIAL: Asset[] = [];

/** E-16 · My Assets. */
export default function MyAssets() {
  const [assets, setAssets] = useState(INITIAL);

  return (
    <TeamLeadScreen
      title="My Assets"
      description="Equipment issued to you. Report a fault and IT opens a ticket."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TeamLeadStat
          label="Assigned"
          value={String(assets.length)}
          footnote="In your name"
          icon={Laptop}
        />
        <TeamLeadStat
          label="In repair"
          value={String(assets.filter((asset) => asset.status === 'Reported').length)}
          footnote="Waiting on IT"
          icon={Laptop}
          tone="warning"
        />
        <TeamLeadStat label="Desk" value="3.08" footnote="HQ Bengaluru" icon={Laptop} tone="info" />
      </div>

      <SectionCard title="Issued to you">
        <ul className="divide-y">
          {assets.map((asset) => (
            <li
              key={asset.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium">{asset.name}</p>
                <p className="text-muted-foreground">{asset.detail}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={asset.status} tone={asset.tone} />
                {asset.status !== 'Reported' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setAssets((current) =>
                        current.map((item) =>
                          item.id === asset.id
                            ? { ...item, status: 'Reported', tone: 'warning' }
                            : item,
                        ),
                      );
                      notify.success('IT has the report', asset.name);
                    }}
                  >
                    Report issue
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
