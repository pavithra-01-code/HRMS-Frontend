import { CalendarClock } from 'lucide-react';

import { TONE_STYLES } from '@/components/common/tones';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { ANNOUNCEMENT_CATEGORY_META } from '../constants/communications.constants';
import type { Announcement } from '../types/communications.types';

export function ScheduledCard({ announcements }: { announcements: Announcement[] }) {
  const format = useFormatters();
  const scheduled = announcements
    .filter((item) => item.status === 'SCHEDULED')
    .sort((a, b) => a.publishAt.localeCompare(b.publishAt));

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Coming up</CardTitle>
        <CardDescription className="text-[13px]">Scheduled to go out automatically</CardDescription>
      </CardHeader>
      <CardContent>
        {scheduled.length ? (
          <ul className="space-y-3">
            {scheduled.map((item) => {
              const tone = ANNOUNCEMENT_CATEGORY_META[item.category].tone;
              return (
                <li key={item.id} className="flex gap-3">
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-lg',
                      TONE_STYLES[tone].soft,
                    )}
                  >
                    <CalendarClock className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {format.dateTime(item.publishAt)} · {item.audience}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[13px] text-muted-foreground">Nothing scheduled.</p>
        )}
      </CardContent>
    </Card>
  );
}
