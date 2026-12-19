import { useFormContext, useWatch } from 'react-hook-form';

import { ProgressBar } from '@/components/common/ProgressBar';
import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { BUDGET_WARNING_PERCENT } from '../constants/aiPolicies.constants';
import type { AiPolicyInput } from '../schemas/aiPolicies.schema';
import { forecastMonthEnd, formatTokens } from '../utils/aiBudget';

interface UsageLimitsCardProps {
  tokensUsed: number;
  disabled: boolean;
}

export function UsageLimitsCard({ tokensUsed, disabled }: UsageLimitsCardProps) {
  const format = useFormatters();
  const { control } = useFormContext<AiPolicyInput>();
  const budget = useWatch({ control, name: 'limits.monthlyTokenBudget' });
  const validBudget = typeof budget === 'number' && budget > 0;
  const forecast = validBudget ? forecastMonthEnd(tokensUsed, budget) : null;
  const warn =
    forecast !== null &&
    (forecast.usedPercent >= BUDGET_WARNING_PERCENT || forecast.projectedPercent > 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Usage limits</CardTitle>
        <CardDescription className="text-[13px]">
          When the budget runs out the assistant pauses until the 1st; admins are emailed at{' '}
          {BUDGET_WARNING_PERCENT}%.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            name="limits.monthlyTokenBudget"
            label="Monthly token budget"
            type="number"
            required
            disabled={disabled}
          />
          <TextField
            name="limits.dailyMessageCap"
            label="Messages per user per day"
            type="number"
            required
            disabled={disabled}
          />
        </div>
        {forecast && (
          <div className="rounded-xl border p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[13px] font-medium">Used this month</p>
              <p className="text-sm tabular-nums">
                <span className="text-xl font-semibold">{formatTokens(tokensUsed)}</span>
                <span className="text-muted-foreground"> / {formatTokens(budget)} tokens</span>
              </p>
            </div>
            <ProgressBar
              className="mt-2"
              value={forecast.usedPercent}
              label="Monthly token budget used"
              barClassName={warn ? 'bg-warning' : undefined}
            />
            <p
              className={cn(
                'mt-2 text-xs',
                forecast.exhaustsOn ? 'font-medium text-destructive' : 'text-muted-foreground',
              )}
            >
              {forecast.exhaustsOn
                ? `At this rate the budget runs out on ${format.date(forecast.exhaustsOn)}.`
                : `Forecast for month end: ${formatTokens(forecast.projected)} (${forecast.projectedPercent}% of budget).`}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
