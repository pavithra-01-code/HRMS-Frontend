import { Headset, Ticket } from 'lucide-react';
import { Link } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { MetricCard } from '@/components/common/MetricCard';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/useTranslate';
import { cn } from '@/utils/cn';

/** Placeholder ticketing widget — live Helpdesk counts can plug in later. */
export function TicketingCard({
  className,
  onOpen,
}: {
  className?: string;
  onOpen?: () => void;
}) {
  const t = useT();

  return (
    <ChartCard
      className={cn(className)}
      title={t('Ticketing')}
      description={t('Helpdesk updates will appear here')}
      onOpen={onOpen}
      action={
        <Button type="button" variant="ghost" size="sm" className="h-8 text-[13px]" asChild>
          <Link to="/ops/workplace/helpdesk">{t('Open helpdesk')}</Link>
        </Button>
      }
    >
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          { label: t('Open'), value: '—' },
          { label: t('In progress'), value: '—' },
          { label: t('Closed'), value: '—' },
        ].map((item) => (
          <MetricCard
            key={item.label}
            label={item.label}
            value={item.value}
            tone="neutral"
            className="text-center"
            onClick={onOpen}
          />
        ))}
      </div>
      <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-dashed px-3 py-3 text-sm text-muted-foreground">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
          <Ticket className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-medium text-foreground">{t('Ticketing coming soon')}</p>
          <p className="mt-0.5 text-xs leading-snug">
            {t('Open, assigned and resolved tickets will show here once Helpdesk is connected to this card.')}
          </p>
        </div>
        <Headset className="mt-1 size-4 shrink-0 opacity-50" aria-hidden />
      </div>
    </ChartCard>
  );
}
