import { Fingerprint, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';

import { TeamLeadScreen } from '../components/TeamLeadScreen';
import { TeamLeadStat } from '../components/TeamLeadStat';
import { SectionCard } from '../components/SectionCard';

interface Punch {
  id: string;
  at: string;
  kind: 'In' | 'Out';
  site: string;
}

const HISTORY: Punch[] = [];

function formatClock(seconds: number) {
  return [seconds / 3600, (seconds % 3600) / 60, seconds % 60]
    .map((part) => String(Math.floor(part)).padStart(2, '0'))
    .join(':');
}

/** E-3 · Punch In / Out. */
export default function PunchInOut() {
  const [punches, setPunches] = useState(HISTORY);
  const [inOffice, setInOffice] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!inOffice) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [inOffice]);

  const punch = () => {
    const kind = inOffice ? 'Out' : 'In';
    setPunches((current) => [
      { id: `p-${Date.now()}`, at: 'Today · just now', kind, site: 'HQ Bengaluru' },
      ...current,
    ]);
    setInOffice((value) => !value);
    if (inOffice) setSeconds(0);
    notify.success(inOffice ? 'Punched out' : 'Punched in');
  };

  return (
    <TeamLeadScreen
      title="Punch In / Out"
      description="Your own attendance. The site check uses the HQ geofence."
      actions={
        <Button onClick={punch}>
          <Fingerprint aria-hidden /> {inOffice ? 'Punch out' : 'Punch in'}
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TeamLeadStat
          label="Today"
          value={formatClock(seconds)}
          footnote={inOffice ? 'Timer running' : 'Not punched in'}
          icon={Fingerprint}
          tone={inOffice ? 'success' : 'primary'}
        />
        <TeamLeadStat
          label="Shift"
          value="General"
          footnote="10:00 AM – 7:40 PM"
          icon={Fingerprint}
        />
        <TeamLeadStat
          label="This week"
          value="32.5 h"
          footnote="4 of 5 days marked"
          icon={Fingerprint}
          tone="info"
        />
      </div>

      <SectionCard title="Site check" description="Selfie is stored with the punch for audit.">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-sm">
            <MapPin className="size-4 text-primary" aria-hidden /> HQ Bengaluru · inside the fence
          </p>
          <StatusBadge label={inOffice ? 'In' : 'Out'} tone={inOffice ? 'success' : 'neutral'} />
        </div>
      </SectionCard>

      <SectionCard title="Recent punches">
        <ul className="divide-y">
          {punches.map((punchRow) => (
            <li
              key={punchRow.id}
              className="flex items-center justify-between gap-3 py-2.5 text-sm"
            >
              <span>
                <span className="font-medium">{punchRow.kind}</span>
                <span className="text-muted-foreground"> · {punchRow.at}</span>
              </span>
              <span className="text-muted-foreground">{punchRow.site}</span>
            </li>
          ))}
        </ul>
      </SectionCard>
    </TeamLeadScreen>
  );
}
