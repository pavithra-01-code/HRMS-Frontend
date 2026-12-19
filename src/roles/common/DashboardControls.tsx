import { LayoutGrid } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useT } from '@/i18n/useTranslate';

import { DASHBOARD_PERIODS, type DashboardPeriod } from './dashboardKit';

export interface DashboardCard<T extends string> {
  id: T;
  label: string;
}

/** Popover checklist of the cards on a role home. */
export function ManageCards<T extends string>({
  cards,
  hidden,
  onToggle,
}: {
  cards: readonly DashboardCard<T>[];
  hidden: readonly T[];
  onToggle: (id: T, visible: boolean) => void;
}) {
  const prefix = useId();
  const t = useT();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button className="h-10 px-4">
          <LayoutGrid /> {t('Manage Cards')}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64">
        <p className="mb-3 text-sm font-medium">{t('Show on your home')}</p>
        <ul className="space-y-2">
          {cards.map((card) => {
            const fieldId = `${prefix}-${card.id}`;
            return (
              <li key={card.id} className="flex items-center gap-2">
                <Checkbox
                  id={fieldId}
                  checked={!hidden.includes(card.id)}
                  onCheckedChange={(checked) => onToggle(card.id, checked === true)}
                />
                <Label htmlFor={fieldId} className="font-normal">
                  {card.label}
                </Label>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export function PeriodSelect({
  value,
  onChange,
}: {
  value: DashboardPeriod;
  onChange: (value: DashboardPeriod) => void;
}) {
  const t = useT();
  return (
    <Select value={value} onValueChange={(next) => onChange(next as DashboardPeriod)}>
      <SelectTrigger className="h-10 w-[160px]" aria-label="Period">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {DASHBOARD_PERIODS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {t(option.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Period and Manage Cards, right-aligned in the page header. */
export function DashboardActions<T extends string>({
  period,
  onPeriodChange,
  cards,
  hidden,
  onToggle,
}: {
  period: DashboardPeriod;
  onPeriodChange: (value: DashboardPeriod) => void;
  cards: readonly DashboardCard<T>[];
  hidden: readonly T[];
  onToggle: (id: T, visible: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-start justify-end gap-2">
      <PeriodSelect value={period} onChange={onPeriodChange} />
      <ManageCards cards={cards} hidden={hidden} onToggle={onToggle} />
    </div>
  );
}
