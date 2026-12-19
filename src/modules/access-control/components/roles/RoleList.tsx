import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import { ROLE_KIND_META } from '../../constants/accessControl.constants';
import type { AccessRole } from '../../types/accessControl.types';
import { PERMISSION_CATALOGUE, roleLevelLabel } from '../../utils/permissionMatrix';

const BADGE = 'h-5 px-2 text-[11px]';

interface RoleListProps {
  roles: readonly AccessRole[];
  selectedId: string | undefined;
  /** Roles with permission edits in this browser that are not saved yet. */
  unsavedIds: ReadonlySet<string>;
  onSelect: (role: AccessRole) => void;
}

export function RoleList({ roles, selectedId, unsavedIds, onSelect }: RoleListProps) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b py-4">
        <CardTitle>Roles</CardTitle>
        <CardDescription>
          Built-in roles ship with the product; custom roles are yours to shape.
        </CardDescription>
      </CardHeader>
      <ul className="divide-y">
        {roles.map((role) => {
          const selected = role.id === selectedId;
          const kind = ROLE_KIND_META[role.builtIn ? 'BUILT_IN' : 'CUSTOM'];
          return (
            <li key={role.id}>
              <button
                type="button"
                onClick={() => onSelect(role)}
                aria-current={selected || undefined}
                className={cn(
                  'w-full space-y-1.5 border-l-2 border-transparent px-4 py-3 text-left transition-colors hover:bg-muted/50',
                  selected && 'border-l-primary bg-primary/5 hover:bg-primary/5',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{role.name}</p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{role.description}</p>
                  </div>
                  <StatusBadge
                    tone={kind.tone}
                    label={kind.label}
                    dot={false}
                    className={cn(BADGE, 'shrink-0')}
                  />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                  <span className="font-medium text-foreground">{roleLevelLabel(role.level)}</span>
                  <span>
                    {role.userCount} {role.userCount === 1 ? 'user' : 'users'}
                  </span>
                  <span>
                    {role.permissions.length} of {PERMISSION_CATALOGUE.length} permissions
                  </span>
                </div>
                {unsavedIds.has(role.id) && (
                  <StatusBadge tone="danger" label="Unsaved edits" dot={false} className={BADGE} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
