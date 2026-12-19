import { Plus } from 'lucide-react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { TONE_STYLES } from '@/components/common/tones';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  MONTHS_PER_YEAR,
  SEAT_PRODUCT_META,
  SEAT_WARNING_PERCENT,
  type SeatProduct,
} from '../constants/billing.constants';
import type { SeatLine } from '../types/billing.types';
import { maxPurchasable, seatUsagePercent } from '../utils/billingMath';

interface SeatLicencesCardProps {
  seats: readonly SeatLine[];
  canBuy: boolean;
  onBuy: (product: SeatProduct) => void;
}

export function SeatLicencesCard({ seats, canBuy, onBuy }: SeatLicencesCardProps) {
  const format = useFormatters();

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Seat licences</CardTitle>
        <CardDescription className="text-[13px]">
          Core HR plus add-on modules. Prices are per seat per month, excluding GST.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {seats.map((line) => {
            const meta = SEAT_PRODUCT_META[line.product];
            const usage = seatUsagePercent(line);
            const free = Math.max(0, line.licensed - line.active);
            const canAdd = canBuy && maxPurchasable(line.product, seats) > 0;
            return (
              <div key={line.product} className="flex min-w-0 flex-col rounded-xl border p-4">
                <p className="flex items-center gap-2 text-[13px] font-semibold">
                  <span
                    aria-hidden
                    className={cn('size-2 rounded-full', TONE_STYLES[meta.tone].solid)}
                  />
                  {meta.label}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{meta.description}</p>
                <p className="mt-3 text-2xl font-semibold tabular-nums">
                  {line.active}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    / {line.licensed} seats
                  </span>
                </p>
                <ProgressBar
                  className="mt-2"
                  value={usage}
                  label={`${meta.label} seat usage`}
                  barClassName={usage >= SEAT_WARNING_PERCENT ? 'bg-warning' : undefined}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  {usage}% used · {free} free
                </p>
                <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-4">
                  <div className="text-xs">
                    <p className="font-medium tabular-nums">
                      {format.currency(line.monthlyPrice)}{' '}
                      <span className="font-normal text-muted-foreground">{meta.unit} / mo</span>
                    </p>
                    <p className="text-muted-foreground tabular-nums">
                      {format.currency(line.licensed * line.monthlyPrice * MONTHS_PER_YEAR)} a year
                    </p>
                  </div>
                  {canAdd && (
                    <Button size="sm" variant="outline" onClick={() => onBuy(line.product)}>
                      <Plus aria-hidden />
                      Seats
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
