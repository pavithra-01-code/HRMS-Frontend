import { differenceInCalendarDays, parseISO, subDays } from 'date-fns';
import { CreditCard, Landmark, type LucideIcon } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { ProgressBar } from '@/components/common/ProgressBar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';

import {
  BILLING_CYCLE_LABELS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethodType,
} from '../constants/billing.constants';
import type { BillingPlan, SeatLine } from '../types/billing.types';
import { annualSubtotal } from '../utils/billingMath';

const PAYMENT_ICONS: Record<PaymentMethodType, LucideIcon> = {
  CARD: CreditCard,
  NACH: Landmark,
};

/** Renewal reminders start this many days before the term ends. */
const RENEWAL_NOTICE_DAYS = 60;

export function PlanCard({ plan, seats }: { plan: BillingPlan; seats: readonly SeatLine[] }) {
  const format = useFormatters();
  const renewal = parseISO(plan.renewalDate);
  const termDays = differenceInCalendarDays(renewal, parseISO(plan.termStart));
  const daysLeft = Math.max(0, differenceInCalendarDays(renewal, new Date()));
  const elapsed = termDays ? ((termDays - daysLeft) / termDays) * 100 : 0;
  const PaymentIcon = PAYMENT_ICONS[plan.paymentMethod.type];

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardDescription className="text-[13px]">Current plan</CardDescription>
          <CardTitle className="text-xl">{plan.name}</CardTitle>
          <p className="text-xs text-muted-foreground">{BILLING_CYCLE_LABELS[plan.cycle]}</p>
        </div>
        <StatusBadge tone="success" label="Active" />
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-xl border p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[13px] font-medium">Renews {format.date(plan.renewalDate)}</p>
            <StatusBadge
              tone={daysLeft <= RENEWAL_NOTICE_DAYS ? 'warning' : 'neutral'}
              label={`${daysLeft} days left`}
              dot={false}
            />
          </div>
          <ProgressBar className="mt-2" value={elapsed} label="Subscription term elapsed" />
          <p className="mt-2 text-xs text-muted-foreground">
            Term {format.date(plan.termStart)} – {format.date(subDays(renewal, 1))}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-card">
            <PaymentIcon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">
              {plan.paymentMethod.provider} {PAYMENT_METHOD_LABELS[plan.paymentMethod.type]}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              •••• {plan.paymentMethod.last4} · {plan.paymentMethod.reference}
            </p>
          </div>
        </div>

        <DetailList
          className="sm:grid-cols-1 2xl:grid-cols-2"
          items={[
            {
              label: 'Annual contract value',
              value: `${format.currency(annualSubtotal(seats))} + GST`,
            },
            { label: 'GSTIN', value: plan.gstin },
            {
              label: 'Billing contact',
              value: `${plan.billingContact.name} · ${plan.billingContact.email}`,
            },
            { label: 'Account manager', value: plan.accountManager },
          ]}
        />
      </CardContent>
    </Card>
  );
}
