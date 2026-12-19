import { Check, Copy, History, Lock, Minus, Save, Undo2 } from 'lucide-react';
import { useId, useState } from 'react';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useFormatters } from '@/hooks/ui/useFormatters';
import type { Permission } from '@/permissions/permission.types';
import { cn } from '@/utils/cn';

import { ROLE_KIND_META } from '../../constants/accessControl.constants';
import type { AccessRole } from '../../types/accessControl.types';
import {
  diffSize,
  groupSelection,
  PERMISSION_CATALOGUE,
  PERMISSION_GROUPS,
  permissionDiff,
  permissionLabel,
  roleLevelLabel,
  selectionChecked,
  setPermission,
  toggleGroup,
  type GroupSelection,
} from '../../utils/permissionMatrix';

/** The shared checkbox only draws a tick, so the partial state gets a dash here. */
const TRI_STATE_CHECKBOX = cn(
  'relative data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary',
  'data-[state=indeterminate]:[&_svg]:hidden',
  "data-[state=indeterminate]:after:absolute data-[state=indeterminate]:after:inset-x-[3px] data-[state=indeterminate]:after:top-1/2 data-[state=indeterminate]:after:h-0.5 data-[state=indeterminate]:after:-translate-y-1/2 data-[state=indeterminate]:after:rounded-full data-[state=indeterminate]:after:bg-primary-foreground data-[state=indeterminate]:after:content-['']",
);
const DIFF_PREVIEW = 8;
const HISTORY_PREVIEW = 4;

function ReadOnlyMark({ selection }: { selection: GroupSelection }) {
  return (
    <span
      className={cn(
        'flex size-4 shrink-0 items-center justify-center rounded-[4px] border',
        selection === 'NONE'
          ? 'border-input text-transparent'
          : 'border-primary/40 bg-primary/12 text-primary',
      )}
      aria-hidden
    >
      {selection === 'ALL' && <Check className="size-3" />}
      {selection === 'SOME' && <Minus className="size-3" />}
    </span>
  );
}

function DiffList({ diff }: { diff: ReturnType<typeof permissionDiff> }) {
  const rows = [
    ...diff.added.map((permission) => ({ permission, added: true })),
    ...diff.removed.map((permission) => ({ permission, added: false })),
  ];
  const hidden = rows.length - DIFF_PREVIEW;
  return (
    <div
      className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs"
      role="status"
    >
      <p className="font-semibold">
        Unsaved: {diff.added.length} added, {diff.removed.length} removed
      </p>
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
        {rows.slice(0, DIFF_PREVIEW).map(({ permission, added }) => (
          <li key={permission} className={added ? 'text-success' : 'text-destructive'}>
            {added ? '+' : '−'} {permissionLabel(permission)}
          </li>
        ))}
        {hidden > 0 && <li className="text-muted-foreground">and {hidden} more</li>}
      </ul>
    </div>
  );
}

interface PermissionMatrixProps {
  role: AccessRole;
  permissions: Permission[];
  editable: boolean;
  canDuplicate: boolean;
  saving: boolean;
  onChange: (permissions: Permission[]) => void;
  onDiscard: () => void;
  onSave: () => void;
  onDuplicate: () => void;
}

/** Every permission group as a row: tri-state "select all" plus one checkbox per action. */
export function PermissionMatrix({
  role,
  permissions,
  editable,
  canDuplicate,
  saving,
  onChange,
  onDiscard,
  onSave,
  onDuplicate,
}: PermissionMatrixProps) {
  const format = useFormatters();
  const idPrefix = useId();
  const [search, setSearch] = useState('');
  const [grantedOnly, setGrantedOnly] = useState(false);

  const granted = new Set(permissions);
  const diff = permissionDiff(role.permissions, permissions);
  const dirty = diffSize(diff) > 0;
  const kind = ROLE_KIND_META[role.builtIn ? 'BUILT_IN' : 'CUSTOM'];
  const needle = search.trim().toLowerCase();
  const groups = PERMISSION_GROUPS.filter(
    (group) =>
      (!needle ||
        group.label.toLowerCase().includes(needle) ||
        group.actions.some((action) => action.label.toLowerCase().includes(needle))) &&
      (!grantedOnly || groupSelection(granted, group) !== 'NONE'),
  );

  return (
    <Card>
      <CardHeader className="gap-3 border-b">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{role.name}</h2>
              <StatusBadge tone={kind.tone} label={kind.label} dot={false} />
              {role.level !== null && (
                <StatusBadge tone="primary" label={roleLevelLabel(role.level)} dot={false} />
              )}
              {dirty && <StatusBadge tone="danger" label="Unsaved edits" />}
            </div>
            <p className="text-sm text-muted-foreground">{role.description}</p>
            <p className="text-xs text-muted-foreground">
              {role.userCount} {role.userCount === 1 ? 'user' : 'users'} · {permissions.length} of{' '}
              {PERMISSION_CATALOGUE.length} permissions · v{role.version} by {role.updatedBy},{' '}
              {format.date(role.updatedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {editable && dirty && (
              <Button variant="ghost" onClick={onDiscard} disabled={saving}>
                <Undo2 aria-hidden />
                Discard
              </Button>
            )}
            {editable && (
              <Button onClick={onSave} disabled={!dirty || saving}>
                <Save aria-hidden />
                Save
              </Button>
            )}
            {role.builtIn && canDuplicate && (
              <Button variant="outline" onClick={onDuplicate}>
                <Copy aria-hidden />
                Duplicate to customise
              </Button>
            )}
          </div>
        </div>
        {role.builtIn && (
          <p className="flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            <Lock className="mt-px size-3.5 shrink-0" aria-hidden />
            Built-in roles are maintained by the product and stay read-only so upgrades never break
            them. Duplicate one to start a custom role from its permissions.
          </p>
        )}
        {dirty && <DiffList diff={diff} />}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput onSearch={setSearch} placeholder="Filter permissions" />
          <div className="flex items-center gap-2">
            <Switch
              id={`${idPrefix}-granted`}
              checked={grantedOnly}
              onCheckedChange={setGrantedOnly}
            />
            <Label htmlFor={`${idPrefix}-granted`} className="text-[13px] font-normal">
              Granted only
            </Label>
          </div>
        </div>

        {groups.length ? (
          <ul className="divide-y rounded-lg border">
            {groups.map((group) => {
              const selection = groupSelection(granted, group);
              const count = group.actions.filter((action) => granted.has(action.permission)).length;
              const groupId = `${idPrefix}-${group.resource}`;
              return (
                <li
                  key={group.resource}
                  className="grid gap-3 p-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-start"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {editable ? (
                      <Checkbox
                        id={groupId}
                        checked={selectionChecked(selection)}
                        onCheckedChange={() => onChange(toggleGroup(permissions, group))}
                        className={TRI_STATE_CHECKBOX}
                      />
                    ) : (
                      <ReadOnlyMark selection={selection} />
                    )}
                    <Label htmlFor={editable ? groupId : undefined} className="min-w-0 text-[13px]">
                      <span className="truncate">{group.label}</span>
                    </Label>
                    <span className="ml-auto text-xs text-muted-foreground tabular-nums sm:ml-1">
                      {count}/{group.actions.length}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {group.actions.map((action) => {
                      const on = granted.has(action.permission);
                      const actionId = `${groupId}-${action.permission}`;
                      return (
                        <div key={action.permission} className="flex items-center gap-2">
                          {editable ? (
                            <Checkbox
                              id={actionId}
                              checked={on}
                              onCheckedChange={(checked) =>
                                onChange(
                                  setPermission(permissions, action.permission, checked === true),
                                )
                              }
                            />
                          ) : (
                            <ReadOnlyMark selection={on ? 'ALL' : 'NONE'} />
                          )}
                          <Label
                            htmlFor={editable ? actionId : undefined}
                            title={action.permission}
                            className={cn(
                              'text-[13px] font-normal',
                              !editable && !on && 'text-muted-foreground',
                            )}
                          >
                            {action.label}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed p-6 text-center text-[13px] text-muted-foreground">
            No permissions match. Clear the filter or switch off “Granted only”.
          </p>
        )}

        {!role.builtIn && role.history.length > 0 && (
          <section aria-labelledby={`${idPrefix}-history`} className="space-y-2">
            <h3
              id={`${idPrefix}-history`}
              className="flex items-center gap-1.5 text-[13px] font-semibold"
            >
              <History className="size-4 text-muted-foreground" aria-hidden />
              Version history
            </h3>
            <ol className="space-y-1.5">
              {role.history.slice(0, HISTORY_PREVIEW).map((change) => (
                <li
                  key={change.version}
                  className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs"
                  title={[
                    ...change.added.map((permission) => `+ ${permissionLabel(permission)}`),
                    ...change.removed.map((permission) => `− ${permissionLabel(permission)}`),
                  ].join('\n')}
                >
                  <span className="font-semibold tabular-nums">v{change.version}</span>
                  <span className="text-muted-foreground">
                    {change.savedBy} · {format.dateTime(change.savedAt)}
                  </span>
                  <span className="text-success tabular-nums">+{change.added.length}</span>
                  <span className="text-destructive tabular-nums">−{change.removed.length}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
