import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useT } from '@/i18n/useTranslate';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import { CELEBRATION_PREVIEW_LIMIT, previewCelebrations } from './celebrationCopy';
import { CelebrationsList } from './CelebrationsList';
import { CelebrationsWishDialog } from './CelebrationsWishDialog';
import type { CelebrationItem } from './celebrationTypes';
import { useCelebrations, useSendCelebrationWish } from './useCelebrations';

type FilterId = 'all' | 'today' | 'birthday' | 'anniversary';

export function CelebrationsCard({
  organizationId,
  className,
  onExpand,
}: {
  organizationId?: string;
  className?: string;
  /** When set, Browse / View all opens this instead of the local dialog (e.g. dashboard drawer). */
  onExpand?: () => void;
}) {
  const t = useT();
  const query = useCelebrations(organizationId);
  const send = useSendCelebrationWish(organizationId);
  const [selected, setSelected] = useState<CelebrationItem | null>(null);
  const [browse, setBrowse] = useState(false);
  const [filter, setFilter] = useState<FilterId>('all');
  const [params, setParams] = useSearchParams();

  const today = query.data?.today ?? [];
  const upcoming = query.data?.upcoming ?? [];
  const items = query.data?.items ?? [...today, ...upcoming];
  const preview = previewCelebrations(items);

  useEffect(() => {
    const eventId = params.get('celebration');
    if (!eventId || items.length === 0) return;
    const match = items.find((item) => item.eventId === eventId);
    if (match) setSelected(match);
  }, [items, params]);

  const visible = useMemo(() => {
    if (filter === 'today') return today;
    if (filter === 'birthday') return items.filter((item) => item.kind === 'Birthday');
    if (filter === 'anniversary') return items.filter((item) => item.kind === 'WorkAnniversary');
    return items;
  }, [filter, items, today]);

  const filters: { id: FilterId; label: string; count: number }[] = [
    { id: 'all', label: t('All'), count: items.length },
    { id: 'today', label: t('Today'), count: today.length },
    { id: 'birthday', label: t('Birthdays'), count: items.filter((item) => item.kind === 'Birthday').length },
    {
      id: 'anniversary',
      label: t('Anniversaries'),
      count: items.filter((item) => item.kind === 'WorkAnniversary').length,
    },
  ];

  const closeSelected = (open: boolean) => {
    if (open) return;
    setSelected(null);
    if (params.get('celebration')) {
      const next = new URLSearchParams(params);
      next.delete('celebration');
      setParams(next, { replace: true });
    }
  };

  const sendWish = (message: string) => {
    if (!selected) return;
    send.mutate(
      {
        eventId: selected.eventId,
        employeeId: selected.employeeId,
        kind: selected.kind,
        eventDate: selected.eventDate,
        message,
      },
      { onSuccess: () => closeSelected(false) },
    );
  };

  return (
    <ChartCard
      className={cn(className)}
      onOpen={onExpand}
      title={t('Celebrations')}
      description={
        items.length
          ? t('{today} today · {upcoming} coming up', { today: today.length, upcoming: upcoming.length })
          : t('Birthdays and work anniversaries')
      }
      action={
        items.length > 0 || onExpand ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-[13px]"
            onClick={() => (onExpand ? onExpand() : setBrowse(true))}
          >
            {onExpand
              ? t('Details')
              : items.length > CELEBRATION_PREVIEW_LIMIT
                ? t('View all')
                : t('Browse')}
          </Button>
        ) : null
      }
    >
      {query.isLoading || (query.isFetching && items.length === 0 && !query.isError) ? (
        <LoadingState rows={3} />
      ) : query.isError ? (
        <p className="text-sm text-destructive">{getErrorMessage(query.error)}</p>
      ) : items.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          {t('No birthdays or anniversaries in the next 90 days.')}
        </p>
      ) : (
        <div className="min-h-0 max-h-56 overflow-y-auto pr-0.5">
          <CelebrationsList items={preview} onOpen={setSelected} grouped={false} />
        </div>
      )}

      <Dialog open={browse} onOpenChange={setBrowse}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Birthdays & anniversaries</DialogTitle>
            <DialogDescription>Send a wish to the colleague celebrating that day.</DialogDescription>
          </DialogHeader>
          <div
            className="inline-flex flex-wrap gap-1 rounded-xl border bg-card/70 p-1"
            role="tablist"
            aria-label="Celebration filters"
          >
            {filters.map((option) => {
              const active = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )}
                  onClick={() => setFilter(option.id)}
                >
                  {option.label}
                  <span className="ml-1 tabular-nums opacity-80">{option.count}</span>
                </button>
              );
            })}
          </div>
          <div className="max-h-[min(28rem,60vh)] overflow-y-auto pr-1">
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nothing in this view.</p>
            ) : (
              <CelebrationsList items={visible} onOpen={setSelected} />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <CelebrationsWishDialog
        item={selected}
        pending={send.isPending}
        onOpenChange={closeSelected}
        onSend={sendWish}
      />
    </ChartCard>
  );
}
