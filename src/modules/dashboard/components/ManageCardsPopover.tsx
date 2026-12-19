import { LayoutGrid } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useT } from '@/i18n/useTranslate';
import { useUiStore } from '@/stores/ui/ui.store';

import type { PlacedWidget } from '../hooks/useDashboardLayout';

/** Lets the user hide or show the cards of their home; remembered on this device. */
export function ManageCardsPopover({ widgets }: { widgets: PlacedWidget[] }) {
  const hidden = useUiStore((state) => state.hiddenDashboardWidgets);
  const setHidden = useUiStore((state) => state.setDashboardWidgetHidden);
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
          {widgets.map(({ extension }) => {
            const id = `card-${extension.key}`;
            return (
              <li key={extension.key} className="flex items-center gap-2">
                <Checkbox
                  id={id}
                  checked={!hidden.includes(extension.key)}
                  onCheckedChange={(checked) => setHidden(extension.key, checked !== true)}
                />
                <Label htmlFor={id} className="font-normal">
                  {extension.title ?? extension.key}
                </Label>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
