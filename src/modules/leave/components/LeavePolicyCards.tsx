import { RefreshCcw, Wallet } from 'lucide-react';

import { TONE_STYLES } from '@/components/common/tones';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import {
  ACCRUAL_FREQUENCY_LABELS,
  DEFAULT_LEAVE_TYPE_ICON,
  LEAVE_TYPE_ICONS,
} from '../constants/leave.constants';
import type { LeavePolicy } from '../types/leave.types';
import { formatDays, monthlyCredit } from '../utils/leaveBalances';

export function LeavePolicyCards({ policies }: { policies: readonly LeavePolicy[] }) {
  return (
    <div className="grid auto-rows-fr gap-4 sm:grid-cols-2">
      {policies.map((policy) => {
        const Icon = LEAVE_TYPE_ICONS[policy.code] ?? DEFAULT_LEAVE_TYPE_ICON;
        return (
          <Card key={policy.code} className="h-full gap-0 py-0">
            <CardContent className="flex h-full flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      'flex size-9 shrink-0 items-center justify-center rounded-lg',
                      TONE_STYLES[policy.tone].soft,
                    )}
                  >
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      <span className="truncate">{policy.name}</span>
                      <span
                        className={cn(
                          'shrink-0 rounded px-1 text-[10px] leading-4 font-bold',
                          TONE_STYLES[policy.tone].soft,
                        )}
                      >
                        {policy.code}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ACCRUAL_FREQUENCY_LABELS[policy.accrual]}
                      {policy.accrual === 'MONTHLY' && ` · ${formatDays(monthlyCredit(policy))}`}
                    </p>
                  </div>
                </div>
                <p className="shrink-0 text-right">
                  <span className="text-xl leading-7 font-semibold tabular-nums">
                    {policy.annualQuota}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">days a year</span>
                </p>
              </div>
              <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <RefreshCcw className="size-3.5" aria-hidden />
                  {policy.carryForwardMax
                    ? `Carry forward up to ${formatDays(policy.carryForwardMax)}`
                    : 'Lapses at year end'}
                </span>
                <span className="flex items-center gap-1.5">
                  <Wallet className="size-3.5" aria-hidden />
                  {policy.encashable ? 'Encashable' : 'Not encashable'}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
