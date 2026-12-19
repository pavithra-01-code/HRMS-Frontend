import { Clock, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNow } from '@/hooks/common/useNow';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { SectionCard } from '../components/SectionCard';

/** Right-rail attendance for Team Lead home (clocked-in state). */
export function TeamLeadHomeAttendanceCard({ onOpen }: { onOpen?: () => void }) {
  const now = useNow();
  const format = useFormatters();
  const [note, setNote] = useState('');

  return (
    <SectionCard
      title="My attendance"
      description="General shift · Chennai office"
      onOpen={onOpen}
      action={
        <Button variant="link" size="sm" className="h-auto p-0 text-[13px] font-semibold" asChild>
          <Link to="/me/attendance">Details</Link>
        </Button>
      }
      className="h-full"
    >
      <div className="flex flex-col gap-4">
        <div className="flex h-10 items-center justify-between rounded-lg bg-muted/60 px-3 text-[13px]">
          <span className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="size-4 shrink-0" aria-hidden />
            Head Office · Guindy
          </span>
          <span className="font-semibold tabular-nums">In office</span>
        </div>
        <div className="flex flex-col items-center gap-2 py-2 text-center">
          <p className="text-xs text-muted-foreground">
            {format.pattern(now, 'EEEE, d MMMM yyyy')}
          </p>
          <p
            className="w-full text-[40px] leading-none font-bold tracking-tight tabular-nums"
            aria-live="off"
          >
            {format.pattern(now, 'HH : mm : ss')}
          </p>
          <StatusBadge tone="success" label="Clocked in at 09:12 AM" className="mx-auto" />
        </div>
        <Input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Add notes for today…"
          aria-label="Attendance note"
          className="h-10"
        />
        <Button type="button" className="h-11 w-full" asChild>
          <Link to="/me/attendance/punch">
            <Clock aria-hidden />
            Clock out — 07:00 PM
          </Link>
        </Button>
      </div>
    </SectionCard>
  );
}
