import { Check, Download, Star, Trash2 } from 'lucide-react';
import { useId } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  ADD_ON_CATEGORY_META,
  MODULE_ICON_META,
  PUBLISHER_META,
} from '../../constants/addOns.constants';
import type { AddOn } from '../../types/addOns.types';

interface AddOnCardProps {
  addOn: AddOn;
  canManage: boolean;
  toggling: boolean;
  onInstall: (addOn: AddOn) => void;
  onUninstall: (addOn: AddOn) => void;
  onToggle: (addOn: AddOn) => void;
}

export function AddOnCard({
  addOn,
  canManage,
  toggling,
  onInstall,
  onUninstall,
  onToggle,
}: AddOnCardProps) {
  const format = useFormatters();
  const switchId = useId();
  const category = ADD_ON_CATEGORY_META[addOn.category];
  const Icon = MODULE_ICON_META[addOn.icon].icon;

  return (
    <Card className={cn('h-full', addOn.installed && !addOn.enabled && 'bg-muted/30')}>
      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'flex size-11 shrink-0 items-center justify-center rounded-xl',
              TONE_STYLES[category.tone].soft,
            )}
          >
            <Icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-[15px] font-semibold">{addOn.name}</h3>
              {addOn.installed && (
                <StatusBadge
                  tone={addOn.enabled ? 'success' : 'neutral'}
                  label={addOn.enabled ? 'Installed' : 'Switched off'}
                  className="h-5 text-[11px]"
                />
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {category.label} · {addOn.publisherName}
            </p>
          </div>
        </div>

        <p className="line-clamp-3 text-[13px] text-muted-foreground">{addOn.description}</p>

        <ul className="space-y-1">
          {addOn.highlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-1.5 text-xs">
              <Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
              {highlight}
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="size-3.5 fill-warning text-warning" aria-hidden />
            <span className="font-semibold text-foreground tabular-nums">
              {addOn.rating.toFixed(1)}
            </span>
            <span className="tabular-nums">({format.number(addOn.reviewCount)})</span>
          </span>
          <StatusBadge
            tone={PUBLISHER_META[addOn.publisher].tone}
            label={PUBLISHER_META[addOn.publisher].label}
            dot={false}
            className="h-5 text-[11px]"
          />
        </div>
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-3 border-t">
        <p className="text-sm">
          <span className="font-semibold tabular-nums">
            {format.currency(addOn.pricePerEmployee)}
          </span>
          <span className="text-xs text-muted-foreground"> / employee / month</span>
        </p>
        {addOn.installed ? (
          <div className="flex items-center gap-2">
            {canManage && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Uninstall ${addOn.name}`}
                title="Uninstall"
                onClick={() => onUninstall(addOn)}
              >
                <Trash2 aria-hidden />
              </Button>
            )}
            <label htmlFor={switchId} className="text-xs text-muted-foreground">
              {addOn.enabled ? 'On' : 'Off'}
            </label>
            <Switch
              id={switchId}
              checked={addOn.enabled}
              disabled={!canManage || toggling}
              onCheckedChange={() => onToggle(addOn)}
              aria-label={`${addOn.enabled ? 'Switch off' : 'Switch on'} ${addOn.name}`}
            />
          </div>
        ) : (
          canManage && (
            <Button size="sm" onClick={() => onInstall(addOn)}>
              <Download aria-hidden />
              Install
            </Button>
          )
        )}
      </CardFooter>
    </Card>
  );
}
