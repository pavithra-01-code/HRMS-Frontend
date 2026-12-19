import { Cake, Check, Gift } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { cn } from '@/utils/cn';

import { celebrationLabel, celebrationYearsLabel, dayHeading, groupCelebrations } from './celebrationCopy';
import type { CelebrationItem, CelebrationKind } from './celebrationTypes';

export function CelebrationsList({
  items,
  onOpen,
  grouped = true,
}: {
  items: CelebrationItem[];
  onOpen: (item: CelebrationItem) => void;
  grouped?: boolean;
}) {
  if (!grouped) {
    return (
      <ul className="space-y-2">
        {items.map((item) => (
          <CelebrationRow key={item.eventId} item={item} onOpen={() => onOpen(item)} />
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-3">
      {groupCelebrations(items).map(([date, people]) => (
        <section key={date} className="space-y-1.5">
          <h3 className="text-[12px] font-semibold text-muted-foreground">{dayHeading(date)}</h3>
          <ul className="space-y-1.5">
            {people.map((item) => (
              <CelebrationRow key={item.eventId} item={item} onOpen={() => onOpen(item)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function CelebrationRow({ item, onOpen }: { item: CelebrationItem; onOpen: () => void }) {
  const Icon = item.kind === 'Birthday' ? Cake : Gift;
  return (
    <li>
      <div
        className={cn(
          'flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors hover:border-primary/25 hover:bg-accent/40',
          item.isToday ? 'border-primary/30 bg-primary/8' : 'bg-card/40',
        )}
      >
        <PersonAvatar
          name={item.employeeName}
          src={item.photoUrl ?? undefined}
          size="sm"
          employeeId={item.employeeId}
          code={item.employeeCode}
          designation={item.designation ?? undefined}
        />
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onOpen}>
          <p className="truncate text-sm font-semibold">{item.employeeName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {celebrationLabel(item.kind as CelebrationKind)}
            {' · '}
            {item.isToday ? 'Today' : dayHeading(item.eventDate)}
            {` · ${celebrationYearsLabel(item)}`}
          </p>
        </button>
        <StatusBadge
          label={item.kind === 'Birthday' ? 'Birthday' : 'Anniversary'}
          tone={item.kind === 'Birthday' ? 'success' : 'primary'}
          className="hidden shrink-0 sm:inline-flex"
        />
        <Button
          type="button"
          size="sm"
          variant={item.wished || item.isSelf ? 'outline' : 'default'}
          className="h-7 shrink-0 px-2.5 text-xs"
          onClick={onOpen}
        >
          {item.wished ? <Check className="size-3.5" aria-hidden /> : <Icon className="size-3.5" aria-hidden />}
          {item.wished ? 'Sent' : item.isSelf ? 'You' : 'Wish'}
        </Button>
      </div>
    </li>
  );
}
