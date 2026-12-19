import { Cake, Gift } from 'lucide-react';
import { useState } from 'react';

import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { celebrationLabel, dayHeading } from './celebrationCopy';
import { CelebrationsWishDialog } from './CelebrationsWishDialog';
import type { CelebrationItem } from './celebrationTypes';
import { useCelebrations, useSendCelebrationWish } from './useCelebrations';

export function CelebrationsInbox() {
  const query = useCelebrations();
  const send = useSendCelebrationWish();
  const [selected, setSelected] = useState<CelebrationItem | null>(null);
  const items = [...(query.data?.today ?? []), ...(query.data?.upcoming ?? [])].slice(0, 8);

  if (query.isLoading) {
    return <p className="px-1 py-4 text-center text-sm text-muted-foreground">Loading celebrations…</p>;
  }

  if (query.isError) {
    return (
      <p className="px-1 py-4 text-center text-sm text-destructive">{getErrorMessage(query.error)}</p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="px-1 py-4 text-center">
        <p className="text-sm font-medium">You are all caught up</p>
        <p className="mt-1 text-xs text-muted-foreground">Upcoming birthdays and anniversaries will show here.</p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-1.5">
        {items.map((item) => {
          const Icon = item.kind === 'Birthday' ? Cake : Gift;
          return (
            <li key={item.eventId}>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-accent"
                onClick={() => setSelected(item)}
              >
                <PersonAvatar
                  name={item.employeeName}
                  src={item.photoUrl ?? undefined}
                  size="sm"
                  previewable={false}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.employeeName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {celebrationLabel(item.kind)} · {item.isToday ? 'Today' : dayHeading(item.eventDate)}
                  </p>
                </div>
                <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
      <CelebrationsWishDialog
        item={selected}
        pending={send.isPending}
        onOpenChange={(open) => !open && setSelected(null)}
        onSend={(message) => {
          if (!selected) return;
          send.mutate(
            {
              eventId: selected.eventId,
              employeeId: selected.employeeId,
              kind: selected.kind,
              eventDate: selected.eventDate,
              message,
            },
            { onSuccess: () => setSelected(null) },
          );
        }}
      />
    </>
  );
}
