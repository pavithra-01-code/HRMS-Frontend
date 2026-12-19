import { Eye, MoreHorizontal, Pencil, Trash2, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { usePermission } from '@/hooks/auth/usePermission';
import type { Permission } from '@/permissions/permission.types';
import { cn } from '@/utils/cn';

export interface RowAction {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  permission?: Permission;
  destructive?: boolean;
}

const STANDARD_ICONS: Record<string, LucideIcon> = {
  view: Eye,
  open: Eye,
  details: Eye,
  edit: Pencil,
  update: Pencil,
  delete: Trash2,
  remove: Trash2,
};

function resolveIcon(action: RowAction): LucideIcon | undefined {
  if (action.icon) return action.icon;
  const key = action.label.trim().toLowerCase();
  return STANDARD_ICONS[key];
}

function isStandardTrio(actions: RowAction[]) {
  if (actions.length === 0 || actions.length > 3) return false;
  return actions.every((action) => Boolean(resolveIcon(action)));
}

/** Row actions as Eye / Pencil / Trash icon buttons (overflow menu only for extras). */
export function DataTableRowActions({ actions, label }: { actions: RowAction[]; label: string }) {
  const { can } = usePermission();
  const allowed = actions.filter((action) => !action.permission || can(action.permission));

  if (allowed.length === 0) return null;

  if (isStandardTrio(allowed)) {
    return (
      <div
        className="flex justify-end gap-2"
        onClick={(event) => event.stopPropagation()}
      >
        {allowed.map((action) => {
          const Icon = resolveIcon(action)!;
          return (
            <Button
              key={action.label}
              type="button"
              size="icon-sm"
              variant="outline"
              title={action.label}
              aria-label={`${action.label} ${label}`}
              className={cn(action.destructive && 'text-destructive')}
              onClick={() => action.onSelect()}
            >
              <Icon />
            </Button>
          );
        })}
      </div>
    );
  }

  const primary = allowed.filter((action) => Boolean(resolveIcon(action)));
  const overflow = allowed.filter((action) => !resolveIcon(action));

  return (
    <div className="flex justify-end gap-2" onClick={(event) => event.stopPropagation()}>
      {primary.map((action) => {
        const Icon = resolveIcon(action)!;
        return (
          <Button
            key={action.label}
            type="button"
            size="icon-sm"
            variant="outline"
            title={action.label}
            aria-label={`${action.label} ${label}`}
            className={cn(action.destructive && 'text-destructive')}
            onClick={() => action.onSelect()}
          >
            <Icon />
          </Button>
        );
      })}
      {overflow.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`More actions for ${label}`}
              onClick={(event) => event.stopPropagation()}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
            {overflow.map(({ label: actionLabel, icon: Icon, onSelect, destructive }) => (
              <DropdownMenuItem
                key={actionLabel}
                onSelect={onSelect}
                variant={destructive ? 'destructive' : 'default'}
              >
                {Icon ? <Icon aria-hidden /> : null}
                {actionLabel}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
